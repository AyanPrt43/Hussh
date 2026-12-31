/**
 * Veil Native Web Crypto Engine
 * - Identity Signatures: ECDSA (P-256 / SHA-256)
 * - Key Agreement: ECDH (P-256)
 * - Key Derivation: HKDF-SHA256
 * - Authenticated Encryption: AES-256-GCM (random 96-bit IV + AAD)
 * - Local Vault & Backup KDF: PBKDF2-SHA256 (310,000 iterations)
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function toBase64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < arr.length; i += chunk) {
    bin += String.fromCharCode(...arr.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function fromBase64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function toHex(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomToken(byteLength = 24) {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return toBase64(buf).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256Bytes(input) {
  const data = typeof input === "string" ? textEncoder.encode(input) : input;
  return new Uint8Array(await crypto.subtle.digest("SHA-256", data));
}

export async function sha256Hex(input) {
  return toHex(await sha256Bytes(input));
}

export function canonicalPubKey(jwk) {
  return `${jwk.crv}:${jwk.x}:${jwk.y}`;
}

export async function generateIdentityKeys() {
  const ecdh = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"]
  );
  const ecdsa = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );

  const ecdhPubJwk = await crypto.subtle.exportKey("jwk", ecdh.publicKey);
  const ecdhPrivJwk = await crypto.subtle.exportKey("jwk", ecdh.privateKey);
  const ecdsaPubJwk = await crypto.subtle.exportKey("jwk", ecdsa.publicKey);
  const ecdsaPrivJwk = await crypto.subtle.exportKey("jwk", ecdsa.privateKey);
  const fpHex = await sha256Hex(canonicalPubKey(ecdhPubJwk));

  return {
    ecdhPubJwk,
    ecdhPrivJwk,
    ecdsaPubJwk,
    ecdsaPrivJwk,
    fingerprint: fpHex.slice(0, 8).toUpperCase()
  };
}

export async function deriveVaultKey(passcode, saltB64) {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(passcode),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: fromBase64(saltB64),
      iterations: 310000,
      hash: "SHA-256"
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptWithKey(aesKey, obj, aadStr = "") {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const plaintext = textEncoder.encode(JSON.stringify(obj));
  const params = { name: "AES-GCM", iv };
  if (aadStr) params.additionalData = textEncoder.encode(aadStr);

  const cipher = await crypto.subtle.encrypt(params, aesKey, plaintext);
  return {
    iv: toBase64(iv),
    ct: toBase64(new Uint8Array(cipher))
  };
}

export async function decryptWithKey(aesKey, envelope, aadStr = "") {
  const iv = fromBase64(envelope.iv);
  const ct = fromBase64(envelope.ct);
  const params = { name: "AES-GCM", iv };
  if (aadStr) params.additionalData = textEncoder.encode(aadStr);

  const plain = await crypto.subtle.decrypt(params, aesKey, ct);
  return JSON.parse(textDecoder.decode(plain));
}

export async function signString(ecdsaPrivJwk, messageStr) {
  const privKey = await crypto.subtle.importKey(
    "jwk",
    ecdsaPrivJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    privKey,
    textEncoder.encode(messageStr)
  );
  return toBase64(new Uint8Array(sig));
}

export async function verifyString(ecdsaPubJwk, messageStr, sigB64) {
  const pubKey = await crypto.subtle.importKey(
    "jwk",
    ecdsaPubJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["verify"]
  );
  return crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    pubKey,
    fromBase64(sigB64),
    textEncoder.encode(messageStr)
  );
}

export async function computeSafetyNumber(pubJwkA, pubJwkB) {
  const list = [canonicalPubKey(pubJwkA), canonicalPubKey(pubJwkB)].sort();
  const digest = await sha256Hex(`safety:${list[0]}|${list[1]}`);
  const hexGroups = digest.slice(0, 16).toUpperCase().match(/.{1,4}/g).join(" · ");
  const emojis = ["🔑", "🛡️", "🌊", "🔥", "🌙", "⚡", "🌿", "💎", "🧭", "🪐", "🔒", "🕊️", "⭐", "❄️", "🍀", "🎯"];
  const emo = [0, 2, 4, 6].map((i) => emojis[parseInt(digest.slice(i, i + 2), 16) % emojis.length]).join(" ");
  return `${emo}  |  ${hexGroups}`;
}

export async function derivePairSession(myEcdhPrivJwk, peerEcdhPubJwk, myEcdhPubJwk) {
  const privKey = await crypto.subtle.importKey(
    "jwk",
    myEcdhPrivJwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveBits"]
  );
  const pubKey = await crypto.subtle.importKey(
    "jwk",
    peerEcdhPubJwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );

  const sharedBits = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: pubKey }, privKey, 256)
  );

  const sorted = [canonicalPubKey(myEcdhPubJwk), canonicalPubKey(peerEcdhPubJwk)].sort();
  const salt = await sha256Bytes(`pair-salt:${sorted[0]}|${sorted[1]}`);

  const hkdfBase = await crypto.subtle.importKey("raw", sharedBits, "HKDF", false, ["deriveBits", "deriveKey"]);

  const channelHashBytes = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: "HKDF",
        hash: "SHA-256",
        salt,
        info: textEncoder.encode("veil-channel-id-v1")
      },
      hkdfBase,
      256
    )
  );
  const channelHash = toHex(channelHashBytes);

  const messageKey = await crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt,
      info: textEncoder.encode(`veil-msg-aes-v1:${channelHash}`)
    },
    hkdfBase,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  const messageKeyRawB64 = toBase64(new Uint8Array(await crypto.subtle.exportKey("raw", messageKey)));

  const mediaFrameKeyRaw = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: "HKDF",
        hash: "SHA-256",
        salt,
        info: textEncoder.encode(`veil-media-frame-v1:${channelHash}`)
      },
      hkdfBase,
      256
    )
  );

  const safetyNumber = await computeSafetyNumber(myEcdhPubJwk, peerEcdhPubJwk);

  return {
    channelHash,
    messageKey,
    messageKeyRawB64,
    mediaFrameKeyRaw,
    safetyNumber
  };
}

export async function deriveSyncSession(syncSecret, fingerprint) {
  const syncChannelHash = await sha256Hex(`veil-sync-room-v1:${fingerprint}:${syncSecret}`);
  const baseKey = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(`${syncSecret}:${fingerprint}`),
    "HKDF",
    false,
    ["deriveKey"]
  );
  const syncKey = await crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: await sha256Bytes(`veil-sync-salt-v1:${syncChannelHash}`),
      info: textEncoder.encode("veil-sync-aes-v1")
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  return { syncChannelHash, syncKey };
}
