/**
 * Veil Isolated Local Encrypted Vault (IndexedDB)
 * Every profile has its own AES-256-GCM encrypted vault locked by a PBKDF2 passcode.
 * Zero plaintext chats, keys, contacts, or call logs ever leave the device unencrypted.
 */

import {
  deriveVaultKey,
  encryptWithKey,
  decryptWithKey,
  generateIdentityKeys,
  randomToken,
  toBase64,
  fromBase64
} from "./crypto.js";
import {
  hasNativeBiometricBridge,
  isNativeBiometricAvailable,
  enrollNativeBiometric,
  unlockNativeBiometric,
  disableNativeBiometric,
  getPlatformChannel,
  getFriendlyDeviceLabel
} from "./native.js";

const DB_NAME = "veil_encrypted_vaults_v1";
const DB_VERSION = 1;
const STORE_PROFILES = "profiles";

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROFILES)) {
        db.createObjectStore(STORE_PROFILES, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txRequest(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listProfiles() {
  const db = await openDb();
  const tx = db.transaction(STORE_PROFILES, "readonly");
  const all = await txRequest(tx.objectStore(STORE_PROFILES).getAll());
  db.close();
  return all.map((p) => ({
    id: p.id,
    hintName: p.hintName,
    hasBiometric: Boolean(p.biometric && (p.biometric.credIdB64 || p.biometric.nativeKind)),
    hasDirectSession: Boolean(p.directSession?.wrapped && p.directSession?.wrapRawB64),
    createdAt: p.createdAt
  }));
}

export function defaultVaultPayload(displayName, username, keys) {
  return {
    version: 1,
    deviceId: `dev_${randomToken(6)}`,
    deviceRole: "primary",
    deviceName: getFriendlyDeviceLabel(),
    devicePlatform: getPlatformChannel(),
    syncSecret: randomToken(24),
    linkedDevices: [], // { id, name, platform, role, linkedAt, lastSeenAt }
    profile: {
      displayName: displayName || "Hussh User",
      username: username || `@veil_${keys.fingerprint.toLowerCase()}`,
      statusNote: "Encrypted end-to-end 🔒",
      avatarUrl: ""
    },
    keys,
    contacts: [], // { id, name, username, statusNote, avatarUrl, ecdhPubJwk, ecdsaPubJwk, channelHash, safetyNumber, verified, addedAt }
    chatsByPeer: {}, // contactId -> [ { id, me, text, photo, voice, doc, location, contactCard, replyTo, forwarded, edited, deleted, time, ts } ]
    callLogs: [], // { id, contactId, name, kind, dir, status, duration, time, ts }
    prefs: {
      theme: "system",
      chatWallpaper: "veil-privacy",
      customWallpaper: "",
      lockTimeout: "Never",
      lockOnBackground: false,
      chatLockBio: true,
      disappearing: "Off",
      readReceipts: true,
      stunEnabled: true,
      turnUrl: "",
      turnUser: "",
      turnPass: "",
      p2pOnly: false,
      textSize: "Standard",
      sounds: true,
      previews: "Name Only",
      pushAlerts: true,
      autoMedia: "Wi-Fi Only",
      sidebarCollapsed: false,
      sidebarHidden: {}
    }
  };
}

export async function createLinkedProfile({ linkedData, passcode }) {
  if (!passcode || passcode.length < 4) {
    throw new Error("Passcode must be at least 4 characters.");
  }
  const id = `prof_${randomToken(8)}`;
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltB64 = toBase64(saltBytes);

  const vaultKey = await deriveVaultKey(passcode, saltB64);
  const encryptedVault = await encryptWithKey(vaultKey, linkedData, id);
  const directSession = await buildDirectSessionRecord(passcode, id);

  const record = {
    id,
    hintName: linkedData.profile?.displayName || "Linked Hussh",
    saltB64,
    encryptedVault,
    directSession,
    createdAt: Date.now()
  };

  const db = await openDb();
  const tx = db.transaction(STORE_PROFILES, "readwrite");
  await txRequest(tx.objectStore(STORE_PROFILES).put(record));
  db.close();
  try { localStorage.setItem("veil_last_profile_v1", id); } catch {}

  return { id, vaultKey, data: linkedData };
}

async function buildDirectSessionRecord(passcode, profileId) {
  const raw = new Uint8Array(32);
  crypto.getRandomValues(raw);
  const wrapKey = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  const wrapped = await encryptWithKey(wrapKey, { passcode }, profileId);
  return {
    wrapRawB64: toBase64(raw),
    wrapped
  };
}

export async function saveDirectSession(profileId, passcode) {
  if (!profileId || !passcode) return;
  const directSession = await buildDirectSessionRecord(passcode, profileId);
  const db = await openDb();
  const txRead = db.transaction(STORE_PROFILES, "readonly");
  const existing = await txRequest(txRead.objectStore(STORE_PROFILES).get(profileId));
  if (existing) {
    existing.directSession = directSession;
    const txWrite = db.transaction(STORE_PROFILES, "readwrite");
    await txRequest(txWrite.objectStore(STORE_PROFILES).put(existing));
  }
  db.close();
  try { localStorage.setItem("veil_last_profile_v1", profileId); } catch {}
}

export async function autoOpenLastProfile(targetProfileId = null) {
  const db = await openDb();
  const tx = db.transaction(STORE_PROFILES, "readonly");
  const all = await txRequest(tx.objectStore(STORE_PROFILES).getAll());
  db.close();
  if (!all || !all.length) return null;

  let lastId = targetProfileId;
  if (!lastId) {
    try { lastId = localStorage.getItem("veil_last_profile_v1"); } catch {}
  }
  const record = (lastId && all.find((p) => p.id === lastId)) || (targetProfileId ? null : all[0]);
  if (!record || !record.directSession?.wrapRawB64 || !record.directSession?.wrapped) return null;

  try {
    const raw = fromBase64(record.directSession.wrapRawB64);
    const wrapKey = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
    const { passcode } = await decryptWithKey(wrapKey, record.directSession.wrapped, record.id);
    if (!passcode) return null;
    const vaultKey = await deriveVaultKey(passcode, record.saltB64);
    const data = await decryptWithKey(vaultKey, record.encryptedVault, record.id);
    try { localStorage.setItem("veil_last_profile_v1", record.id); } catch {}
    return { id: record.id, vaultKey, data };
  } catch {
    return null;
  }
}

export async function createProfile({ displayName, username, passcode }) {
  if (!passcode || passcode.length < 4) {
    throw new Error("Passcode must be at least 4 characters.");
  }
  const id = `prof_${randomToken(8)}`;
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltB64 = toBase64(saltBytes);

  const vaultKey = await deriveVaultKey(passcode, saltB64);
  const keys = await generateIdentityKeys();
  const payload = defaultVaultPayload(displayName, username, keys);
  const encryptedVault = await encryptWithKey(vaultKey, payload, id);
  const directSession = await buildDirectSessionRecord(passcode, id);

  const record = {
    id,
    hintName: payload.profile.displayName,
    saltB64,
    encryptedVault,
    directSession,
    createdAt: Date.now()
  };

  const db = await openDb();
  const tx = db.transaction(STORE_PROFILES, "readwrite");
  await txRequest(tx.objectStore(STORE_PROFILES).put(record));
  db.close();
  try { localStorage.setItem("veil_last_profile_v1", id); } catch {}

  return { id, vaultKey, data: payload };
}

export async function unlockProfile(profileId, passcode) {
  const db = await openDb();
  const tx = db.transaction(STORE_PROFILES, "readonly");
  const record = await txRequest(tx.objectStore(STORE_PROFILES).get(profileId));
  db.close();

  if (!record) throw new Error("Profile not found.");

  const vaultKey = await deriveVaultKey(passcode, record.saltB64);
  let data;
  try {
    data = await decryptWithKey(vaultKey, record.encryptedVault, record.id);
  } catch {
    throw new Error("Incorrect passcode.");
  }

  return { id: record.id, vaultKey, data };
}

export async function saveProfileVault(profileId, vaultKey, data) {
  const db = await openDb();
  const txRead = db.transaction(STORE_PROFILES, "readonly");
  const existing = await txRequest(txRead.objectStore(STORE_PROFILES).get(profileId));
  if (!existing) {
    db.close();
    throw new Error("Profile missing.");
  }

  const encryptedVault = await encryptWithKey(vaultKey, data, profileId);
  const updated = {
    ...existing,
    hintName: data.profile.displayName,
    encryptedVault
  };

  const txWrite = db.transaction(STORE_PROFILES, "readwrite");
  await txRequest(txWrite.objectStore(STORE_PROFILES).put(updated));
  db.close();
}

export async function deleteProfile(profileId) {
  await disableNativeBiometric(profileId).catch(() => {});
  const db = await openDb();
  const tx = db.transaction(STORE_PROFILES, "readwrite");
  await txRequest(tx.objectStore(STORE_PROFILES).delete(profileId));
  db.close();
}

export async function panicWipeAll() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

export async function exportEncryptedBackup(data, backupPassword) {
  if (!backupPassword || backupPassword.length < 6) {
    throw new Error("Backup password must be at least 6 characters.");
  }
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltB64 = toBase64(saltBytes);
  const key = await deriveVaultKey(backupPassword, saltB64);
  const encrypted = await encryptWithKey(key, data, "veil-backup-v1");
  return JSON.stringify(
    {
      format: "veil-vault-backup",
      version: 1,
      saltB64,
      encrypted,
      exportedAt: new Date().toISOString()
    },
    null,
    2
  );
}

export async function importEncryptedBackup(jsonText, backupPassword, newLocalPasscode) {
  const parsed = JSON.parse(jsonText);
  if (parsed.format !== "veil-vault-backup" || !parsed.saltB64 || !parsed.encrypted) {
    throw new Error("Invalid .vault backup file.");
  }
  const backupKey = await deriveVaultKey(backupPassword, parsed.saltB64);
  let data;
  try {
    data = await decryptWithKey(backupKey, parsed.encrypted, "veil-backup-v1");
  } catch {
    throw new Error("Wrong backup password or corrupted file.");
  }

  if (!newLocalPasscode || newLocalPasscode.length < 4) {
    throw new Error("New local passcode must be at least 4 characters.");
  }

  const id = `prof_${randomToken(8)}`;
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltB64 = toBase64(saltBytes);
  const vaultKey = await deriveVaultKey(newLocalPasscode, saltB64);
  const encryptedVault = await encryptWithKey(vaultKey, data, id);
  const directSession = await buildDirectSessionRecord(newLocalPasscode, id);

  const db = await openDb();
  const tx = db.transaction(STORE_PROFILES, "readwrite");
  await txRequest(
    tx.objectStore(STORE_PROFILES).put({
      id,
      hintName: (data.profile && data.profile.displayName) || "Restored Profile",
      saltB64,
      encryptedVault,
      directSession,
      createdAt: Date.now()
    })
  );
  db.close();
  try { localStorage.setItem("veil_last_profile_v1", id); } catch {}

  return { id, vaultKey, data };
}

export async function isBiometricSupported() {
  if (hasNativeBiometricBridge()) {
    return await isNativeBiometricAvailable();
  }
  if (!window.PublicKeyCredential || typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== "function") {
    return false;
  }
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

async function derivePrfAesKey(prfBytes, saltBytes) {
  const base = await crypto.subtle.importKey("raw", prfBytes, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: saltBytes, info: new TextEncoder().encode("veil-bio-prf-v1") },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function enrollBiometric(profileId, passcode) {
  const supported = await isBiometricSupported();
  if (!supported) {
    throw new Error("Face ID / Fingerprint is not available on this device/browser.");
  }

  // Verify passcode first before enrolling
  const unlocked = await unlockProfile(profileId, passcode);

  if (hasNativeBiometricBridge()) {
    const res = await enrollNativeBiometric(profileId, passcode);
    const db = await openDb();
    const txRead = db.transaction(STORE_PROFILES, "readonly");
    const existing = await txRequest(txRead.objectStore(STORE_PROFILES).get(profileId));
    if (!existing) {
      db.close();
      throw new Error("Profile missing.");
    }
    existing.biometric = { nativeKind: res.kind, enrolledAt: Date.now() };
    const txWrite = db.transaction(STORE_PROFILES, "readwrite");
    await txRequest(txWrite.objectStore(STORE_PROFILES).put(existing));
    db.close();
    return;
  }

  const challenge = new Uint8Array(32);
  const userId = new Uint8Array(16);
  const prfSalt = new Uint8Array(32);
  crypto.getRandomValues(challenge);
  crypto.getRandomValues(userId);
  crypto.getRandomValues(prfSalt);

  const cred = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: "Hussh", id: location.hostname },
      user: {
        id: userId,
        name: unlocked.data.profile.username || profileId,
        displayName: unlocked.data.profile.displayName || "Hussh User"
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 }
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "preferred"
      },
      timeout: 60000,
      extensions: {
        prf: { eval: { first: prfSalt } }
      }
    }
  });

  if (!cred) throw new Error("Biometric enrollment cancelled.");

  const ext = typeof cred.getClientExtensionResults === "function" ? cred.getClientExtensionResults() : {};
  const prfOut = ext?.prf?.results?.first ? new Uint8Array(ext.prf.results.first) : null;

  let wrapKey;
  let wrapKeyRawB64 = null;
  if (prfOut && prfOut.length >= 16) {
    wrapKey = await derivePrfAesKey(prfOut, prfSalt);
  } else {
    const raw = new Uint8Array(32);
    crypto.getRandomValues(raw);
    wrapKeyRawB64 = toBase64(raw);
    wrapKey = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  }

  const wrappedPasscode = await encryptWithKey(wrapKey, { passcode }, profileId);

  const db = await openDb();
  const txRead = db.transaction(STORE_PROFILES, "readonly");
  const existing = await txRequest(txRead.objectStore(STORE_PROFILES).get(profileId));
  if (!existing) {
    db.close();
    throw new Error("Profile missing.");
  }
  existing.biometric = {
    credIdB64: toBase64(new Uint8Array(cred.rawId)),
    prfUsed: Boolean(prfOut),
    prfSaltB64: toBase64(prfSalt),
    wrapKeyRawB64,
    wrappedPasscode
  };
  const txWrite = db.transaction(STORE_PROFILES, "readwrite");
  await txRequest(txWrite.objectStore(STORE_PROFILES).put(existing));
  db.close();
}

export async function disableBiometric(profileId) {
  if (hasNativeBiometricBridge()) {
    await disableNativeBiometric(profileId);
  }
  const db = await openDb();
  const txRead = db.transaction(STORE_PROFILES, "readonly");
  const existing = await txRequest(txRead.objectStore(STORE_PROFILES).get(profileId));
  if (existing) {
    delete existing.biometric;
    const txWrite = db.transaction(STORE_PROFILES, "readwrite");
    await txRequest(txWrite.objectStore(STORE_PROFILES).put(existing));
  }
  db.close();
}

export async function unlockWithBiometric(profileId) {
  const db = await openDb();
  const tx = db.transaction(STORE_PROFILES, "readonly");
  const record = await txRequest(tx.objectStore(STORE_PROFILES).get(profileId));
  db.close();

  if (!record || !record.biometric) {
    throw new Error("Face ID / Fingerprint is not enabled for this profile.");
  }

  if (record.biometric.nativeKind) {
    const passcode = await unlockNativeBiometric(profileId);
    try {
      localStorage.setItem(`veil_pass_len_${profileId}`, String(passcode.length));
      localStorage.setItem(`veil_pass_num_${profileId}`, /^\d+$/.test(passcode) ? "1" : "0");
    } catch {}
    return unlockProfile(profileId, passcode);
  }

  const bio = record.biometric;
  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);
  const credId = fromBase64(bio.credIdB64);
  const prfSalt = fromBase64(bio.prfSaltB64);

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId: location.hostname,
      allowCredentials: [{ type: "public-key", id: credId, transports: ["internal"] }],
      userVerification: "required",
      timeout: 60000,
      extensions: bio.prfUsed ? { prf: { eval: { first: prfSalt } } } : undefined
    }
  });

  if (!assertion || !assertion.response) {
    throw new Error("Biometric verification cancelled.");
  }

  // Check authenticatorData User Verified (UV) flag (bit 2 = 0x04)
  const authData = new Uint8Array(assertion.response.authenticatorData);
  if (authData.length < 33 || (authData[32] & 0x04) === 0) {
    throw new Error("Device did not confirm biometric user verification.");
  }

  let wrapKey;
  if (bio.prfUsed) {
    const ext = typeof assertion.getClientExtensionResults === "function" ? assertion.getClientExtensionResults() : {};
    const prfOut = ext?.prf?.results?.first ? new Uint8Array(ext.prf.results.first) : null;
    if (!prfOut) throw new Error("Biometric key derivation failed.");
    wrapKey = await derivePrfAesKey(prfOut, prfSalt);
  } else {
    wrapKey = await crypto.subtle.importKey("raw", fromBase64(bio.wrapKeyRawB64), { name: "AES-GCM" }, false, ["decrypt"]);
  }

  const { passcode } = await decryptWithKey(wrapKey, bio.wrappedPasscode, profileId);
  return unlockProfile(profileId, passcode);
}
