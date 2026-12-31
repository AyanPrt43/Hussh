/**
 * Veil Native Platform Bridge
 * Unifies Web PWA, Capacitor (iOS / Android), and Electron (macOS / Windows / Linux)
 * around a single ES-module frontend in ./public.
 */

export const DEFAULT_RELAY_ORIGIN = "https://veil-chat.ayanpratap5.workers.dev";

export function isCapacitorNative() {
  const cap = typeof window !== "undefined" ? window.Capacitor : null;
  if (!cap) return false;
  if (typeof cap.isNativePlatform === "function") return Boolean(cap.isNativePlatform());
  return Boolean(cap.isNative);
}

export function isElectronDesktop() {
  return typeof window !== "undefined" && Boolean(window.veilDesktop && window.veilDesktop.isElectron);
}

export function isMacDesktop() {
  return isElectronDesktop() && window.veilDesktop.platform === "darwin";
}

export function isWindowsDesktop() {
  return isElectronDesktop() && window.veilDesktop.platform === "win32";
}

export function getDevicePlatformKind() {
  if (isMacDesktop()) return "macos";
  if (isWindowsDesktop()) return "windows";
  if (isCapacitorNative()) {
    const p = typeof window.Capacitor?.getPlatform === "function" ? window.Capacitor.getPlatform() : "";
    if (p === "ios") return "ios";
    if (p === "android") return "android";
  }
  const ua = (navigator.userAgent || "").toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return "ios";
  if (/android/.test(ua)) return "android";
  if (/win/.test(ua)) return "windows";
  if (/mac/.test(ua)) return "macos";
  return "web";
}

export function isStandaloneApp() {
  return isCapacitorNative() || isElectronDesktop();
}

export function getPublicWebOrigin() {
  const override = typeof localStorage !== "undefined" ? (localStorage.getItem("veil_relay_origin") || "").trim() : "";
  if (override) {
    try {
      return new URL(override).origin;
    } catch {
      // Ignore invalid override
    }
  }
  if (
    isStandaloneApp() ||
    location.protocol === "file:" ||
    location.protocol === "app:" ||
    location.protocol === "capacitor:"
  ) {
    return DEFAULT_RELAY_ORIGIN;
  }
  return location.origin;
}

export function getRelayWsBase() {
  const webOrigin = getPublicWebOrigin();
  const parsed = new URL(webOrigin);
  const wsProto = parsed.protocol === "https:" ? "wss:" : "ws:";
  return `${wsProto}//${parsed.host}`;
}

export function parseInviteFromUrlOrToken(raw) {
  const s = (raw || "").trim();
  if (!s) return null;
  if (s.includes("#inv=")) {
    return s.split("#inv=")[1].split("&")[0].trim() || null;
  }
  if (s.startsWith("veil://inv/")) {
    return s.slice("veil://inv/".length).split(/[?#&]/)[0].trim() || null;
  }
  if (s.startsWith("hussh://inv/")) {
    return s.slice("hussh://inv/".length).split(/[?#&]/)[0].trim() || null;
  }
  if (s.startsWith("veil://") || s.startsWith("hussh://")) {
    try {
      const u = new URL(s);
      const q = u.searchParams.get("inv");
      if (q) return q.trim();
      const parts = u.pathname.split("/").filter(Boolean);
      if (u.hostname === "inv" && parts[0]) return parts[0].trim();
      if (parts[0] === "inv" && parts[1]) return parts[1].trim();
    } catch {
      // Fallback to raw token handling below
    }
  }
  const cleanCode = s.replace(/\s+/g, "");
  if (/^[a-zA-Z0-9]{5}$/.test(cleanCode)) {
    return cleanCode.toUpperCase();
  }
  return s;
}

export function isDesktopDevice() {
  if (isElectronDesktop()) return true;
  if (isCapacitorNative()) return false;
  return !/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
}

export function hasModernAudioRoute() {
  const plugin = window.Capacitor?.Plugins?.VeilAudio;
  return isCapacitorNative() && typeof plugin?.setAudioRoute === "function";
}

export async function listNativeAudioRoutes() {
  const plugin = window.Capacitor?.Plugins?.VeilAudio;
  if (!isCapacitorNative() || !plugin) return null;
  if (typeof plugin.listAudioRoutes === "function") {
    try {
      return await plugin.listAudioRoutes();
    } catch {}
  }
  return {
    supported: typeof plugin.setSpeakerphoneOn === "function",
    currentRoute: "earpiece",
    hasBluetooth: false,
    bluetoothName: "",
    routes: [
      { id: "earpiece", label: "Phone Earpiece", kind: "earpiece" },
      { id: "speaker", label: "Speaker", kind: "speaker" }
    ]
  };
}

export async function setNativeAudioRoute(route) {
  const plugin = window.Capacitor?.Plugins?.VeilAudio;
  if (!isCapacitorNative() || !plugin) {
    return { supported: false, route, speakerOn: route === "speaker" };
  }
  if (typeof plugin.setAudioRoute === "function") {
    try {
      const res = await plugin.setAudioRoute({ route: String(route || "earpiece") });
      return {
        supported: res?.supported !== false,
        route: res?.route || route,
        speakerOn: typeof res?.speakerOn === "boolean" ? res.speakerOn : route === "speaker",
        hasBluetooth: Boolean(res?.hasBluetooth),
        bluetoothName: res?.bluetoothName || "",
        native: true
      };
    } catch {}
  }
  return setNativeSpeakerMode(route === "speaker");
}

export async function setNativeProximityEnabled(enabled) {
  const plugin = window.Capacitor?.Plugins?.VeilAudio;
  if (!isCapacitorNative() || !plugin || typeof plugin.setProximityEnabled !== "function") return;
  try {
    await plugin.setProximityEnabled({ enabled: Boolean(enabled) });
  } catch {}
}

export async function setNativeSpeakerMode(enabled) {
  const plugin = window.Capacitor?.Plugins?.VeilAudio;
  if (!isCapacitorNative() || !plugin || typeof plugin.setSpeakerphoneOn !== "function") {
    return { supported: false, speakerOn: Boolean(enabled) };
  }
  try {
    const res = await plugin.setSpeakerphoneOn({ enabled: Boolean(enabled) });
    return {
      supported: res?.supported !== false,
      speakerOn: typeof res?.speakerOn === "boolean" ? res.speakerOn : Boolean(enabled),
      native: true
    };
  } catch {
    return { supported: false, speakerOn: Boolean(enabled) };
  }
}

export async function resetNativeAudioRoute() {
  const plugin = window.Capacitor?.Plugins?.VeilAudio;
  if (!isCapacitorNative() || !plugin || typeof plugin.resetAudioRoute !== "function") return;
  try {
    await plugin.resetAudioRoute();
  } catch {
    // Ignore cleanup errors
  }
}

export function triggerHaptic(style = "medium") {
  try {
    const plugin = window.Capacitor?.Plugins?.VeilAudio;
    if (isCapacitorNative() && plugin && typeof plugin.hapticFeedback === "function") {
      plugin.hapticFeedback({ style }).catch(() => {});
    }
  } catch {}
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      const pattern = style === "error" ? [45, 50, 75] : style === "heavy" ? 35 : style === "light" ? 16 : 24;
      navigator.vibrate(pattern);
    }
  } catch {}
}

export async function getNativeNotificationPermissionStatus() {
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilAudio?.getNotificationPermissionStatus) {
    try {
      const res = await window.Capacitor.Plugins.VeilAudio.getNotificationPermissionStatus();
      return res?.status || "default";
    } catch {
      return "default";
    }
  }
  if (isElectronDesktop()) return "granted";
  if (typeof Notification !== "undefined") return Notification.permission;
  return "unsupported";
}

export async function requestNativeNotificationPermission() {
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilAudio?.requestNotificationPermission) {
    try {
      const res = await window.Capacitor.Plugins.VeilAudio.requestNotificationPermission();
      return res?.granted ? "granted" : "denied";
    } catch {
      return "default";
    }
  }
  if (isElectronDesktop()) {
    return "granted";
  }
  if (typeof Notification !== "undefined") {
    if (Notification.permission === "default") {
      try {
        return await Notification.requestPermission();
      } catch {
        return Notification.permission;
      }
    }
    return Notification.permission;
  }
  return "unsupported";
}

export function showSystemNotification({ id = "", title = "Hussh", body = "", contactId = null, isCall = false } = {}) {
  const nid = String(id || (isCall ? `call_${contactId || "peer"}` : `msg_${contactId || Date.now()}`));
  if (isElectronDesktop() && typeof window.veilDesktop?.notify === "function") {
    try {
      window.veilDesktop.notify({ id: nid, title, body, contactId, isCall });
      return true;
    } catch {
      // Fallback below
    }
  }
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilAudio?.showNotification) {
    try {
      window.Capacitor.Plugins.VeilAudio.showNotification({
        id: nid,
        title,
        body,
        contactId: contactId ? String(contactId) : "",
        isCall: Boolean(isCall)
      }).catch(() => {});
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof Notification !== "undefined" && Notification.permission === "granted") {
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready
        .then((reg) => reg.showNotification(title, { body, icon: "/icon.png", tag: nid, requireInteraction: Boolean(isCall) }))
        .catch(() => new Notification(title, { body, tag: nid }));
    } else {
      new Notification(title, { body, tag: nid });
    }
    return true;
  }
  return false;
}

export function cancelSystemNotification(id) {
  if (!id) return;
  if (isElectronDesktop() && typeof window.veilDesktop?.cancelNotify === "function") {
    try {
      window.veilDesktop.cancelNotify(String(id));
    } catch {}
  }
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilAudio?.cancelNotification) {
    try {
      window.Capacitor.Plugins.VeilAudio.cancelNotification({ id: String(id) }).catch(() => {});
    } catch {}
  }
}

export async function syncBackgroundWatchers(config) {
  if (!isCapacitorNative()) return false;
  const plugin = window.Capacitor?.Plugins?.VeilAudio;
  if (!plugin || typeof plugin.syncBackgroundWatchers !== "function") return false;
  try {
    await plugin.syncBackgroundWatchers(config || { enabled: false, watchers: [] });
    return true;
  } catch {
    return false;
  }
}

export async function clearBackgroundWatchers() {
  if (!isCapacitorNative()) return;
  const plugin = window.Capacitor?.Plugins?.VeilAudio;
  if (!plugin || typeof plugin.clearBackgroundWatchers !== "function") return;
  try {
    await plugin.clearBackgroundWatchers();
  } catch {}
}

export async function consumePendingNotificationContact() {
  if (!isCapacitorNative()) return null;
  const plugin = window.Capacitor?.Plugins?.VeilAudio;
  if (!plugin || typeof plugin.consumePendingNotificationContact !== "function") return null;
  try {
    const res = await plugin.consumePendingNotificationContact();
    return res?.contactId || null;
  } catch {
    return null;
  }
}

export function onSystemNotificationClick(callback) {
  if (typeof callback !== "function") return;
  if (isElectronDesktop() && typeof window.veilDesktop?.onNotifClick === "function") {
    window.veilDesktop.onNotifClick(callback);
  }
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilAudio?.addListener) {
    window.Capacitor.Plugins.VeilAudio.addListener("notifClick", (ev) => {
      if (ev?.contactId) callback({ contactId: ev.contactId });
    });
  }
}

export function hasNativeBiometricBridge() {
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilBiometric) return true;
  if (isElectronDesktop() && window.veilDesktop?.biometric) return true;
  return false;
}

export async function isNativeBiometricAvailable() {
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilBiometric) {
    try {
      const res = await window.Capacitor.Plugins.VeilBiometric.isAvailable();
      return Boolean(res?.available);
    } catch {
      return false;
    }
  }
  if (isElectronDesktop() && window.veilDesktop?.biometric) {
    try {
      return Boolean(await window.veilDesktop.biometric.isAvailable());
    } catch {
      return false;
    }
  }
  return false;
}

export async function enrollNativeBiometric(profileId, passcode) {
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilBiometric) {
    await window.Capacitor.Plugins.VeilBiometric.enroll({ profileId, passcode });
    return { kind: "capacitor" };
  }
  if (isElectronDesktop() && window.veilDesktop?.biometric) {
    await window.veilDesktop.biometric.enroll(profileId, passcode);
    return { kind: "electron" };
  }
  throw new Error("Native biometric bridge unavailable.");
}

export async function unlockNativeBiometric(profileId) {
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilBiometric) {
    const res = await window.Capacitor.Plugins.VeilBiometric.unlock({ profileId });
    if (!res?.passcode) throw new Error("Biometric unlock did not return a passcode.");
    return res.passcode;
  }
  if (isElectronDesktop() && window.veilDesktop?.biometric) {
    const passcode = await window.veilDesktop.biometric.unlock(profileId);
    if (!passcode) throw new Error("Biometric unlock did not return a passcode.");
    return passcode;
  }
  throw new Error("Native biometric bridge unavailable.");
}

export async function verifyNativeBiometric(reason = "Verify identity to unlock") {
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilBiometric?.verify) {
    const res = await window.Capacitor.Plugins.VeilBiometric.verify({ reason });
    return Boolean(res?.verified);
  }
  if (isElectronDesktop() && window.veilDesktop?.biometric?.verify) {
    return Boolean(await window.veilDesktop.biometric.verify(reason));
  }
  return null;
}

export async function disableNativeBiometric(profileId) {
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilBiometric) {
    await window.Capacitor.Plugins.VeilBiometric.disable({ profileId }).catch(() => {});
    return;
  }
  if (isElectronDesktop() && window.veilDesktop?.biometric) {
    await window.veilDesktop.biometric.disable(profileId).catch(() => {});
  }
}

export function initDeepLinkListener(onUrl) {
  if (typeof onUrl !== "function") return;
  if (isCapacitorNative() && window.Capacitor?.Plugins?.App) {
    const AppPlugin = window.Capacitor.Plugins.App;
    AppPlugin.getLaunchUrl?.()
      .then((res) => {
        if (res?.url) onUrl(res.url);
      })
      .catch(() => {});
    AppPlugin.addListener?.("appUrlOpen", (event) => {
      if (event?.url) onUrl(event.url);
    });
  }
  if (isElectronDesktop() && typeof window.veilDesktop.onDeepLink === "function") {
    window.veilDesktop.onDeepLink((url) => {
      if (url) onUrl(url);
    });
  }
}

export function onDesktopLockRequest(cb) {
  if (isElectronDesktop() && typeof window.veilDesktop.onLockVault === "function") {
    window.veilDesktop.onLockVault(cb);
  }
}

export function onDesktopMinimize(cb) {
  if (isElectronDesktop() && typeof window.veilDesktop.onAppMinimized === "function") {
    window.veilDesktop.onAppMinimized(cb);
  }
}

export function setAppBadgeCount(count) {
  const n = Math.max(0, Number(count) || 0);
  if (isElectronDesktop() && typeof window.veilDesktop.setBadgeCount === "function") {
    window.veilDesktop.setBadgeCount(n);
  } else if (typeof navigator !== "undefined" && typeof navigator.setAppBadge === "function") {
    if (n > 0) navigator.setAppBadge(n).catch(() => {});
    else navigator.clearAppBadge?.().catch(() => {});
  }
}

export function getPlatformChannel() {
  if (isCapacitorNative()) {
    const p = window.Capacitor?.getPlatform?.();
    if (p === "ios" || p === "android") return p;
  }
  if (isElectronDesktop()) {
    const p = window.veilDesktop.platform;
    if (p === "darwin") return "macos";
    if (p === "win32") return "windows";
    return "linux";
  }
  return "web";
}

export function getFriendlyDeviceLabel() {
  const ch = getPlatformChannel();
  if (ch === "macos") return "MacBook / macOS";
  if (ch === "windows") return "Windows PC";
  if (ch === "linux") return "Linux Desktop";
  if (ch === "ios") return "iPhone / iPad";
  if (ch === "android") return "Android Phone";
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  if (/iPhone|iPad/i.test(ua)) return "iOS Web";
  if (/Android/i.test(ua)) return "Android Web";
  if (/Mac/i.test(ua)) return "Mac Browser";
  if (/Win/i.test(ua)) return "Windows Browser";
  return "Web Browser";
}

export function parseDeviceLinkInput(raw) {
  const s = (raw || "").trim();
  if (!s) return null;
  if (s.includes("#link=")) {
    return s.split("#link=")[1].split("&")[0].trim() || null;
  }
  if (s.startsWith("veil://link/")) {
    return s.slice("veil://link/".length).split(/[?#&]/)[0].trim() || null;
  }
  if (s.startsWith("link_")) return s;
  return null;
}

export async function getOtaStatus() {
  const platform = getPlatformChannel();
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilOta?.getStatus) {
    try {
      return await window.Capacitor.Plugins.VeilOta.getStatus();
    } catch {
      return { platform, version: 0 };
    }
  }
  if (isElectronDesktop() && window.veilDesktop?.ota?.status) {
    try {
      return await window.veilDesktop.ota.status();
    } catch {
      return { platform, version: 0 };
    }
  }
  return { platform, version: 0 };
}

export async function checkRemoteOtaManifest() {
  const baseUrl = getPublicWebOrigin().replace(/\/+$/, "");
  const channel = isStandaloneApp() ? getPlatformChannel() : "macos";
  if (isElectronDesktop() && window.veilDesktop?.ota?.fetchManifest) {
    try {
      const ipcRes = await window.veilDesktop.ota.fetchManifest(baseUrl);
      if (ipcRes?.manifest) return ipcRes;
    } catch {}
  }
  const url = `${baseUrl}/ota/${channel}/manifest.json?_t=${Date.now()}`;
  const res = await fetch(url, { cache: "no-store", mode: "cors" });
  if (!res.ok) throw new Error(`Manifest fetch failed (HTTP ${res.status})`);
  const manifest = await res.json();
  return { baseUrl, channel, manifest };
}

export async function checkAndDownloadPlatformOta() {
  const baseUrl = getPublicWebOrigin();
  const platform = getPlatformChannel();
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilOta?.checkAndDownload) {
    return await window.Capacitor.Plugins.VeilOta.checkAndDownload({ baseUrl });
  }
  if (isElectronDesktop() && window.veilDesktop?.ota?.check) {
    return await window.veilDesktop.ota.check(baseUrl);
  }
  return { updated: false, platform, version: 0 };
}

export async function applyPlatformOtaUpdate() {
  if (isCapacitorNative() && window.Capacitor?.Plugins?.VeilOta?.applyUpdate) {
    return await window.Capacitor.Plugins.VeilOta.applyUpdate();
  }
  if (isElectronDesktop() && window.veilDesktop?.ota?.apply) {
    return await window.veilDesktop.ota.apply();
  }
  if (typeof window !== "undefined") {
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update?.().catch(() => {});
        if (reg?.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
      }
    } catch {}
    window.location.reload();
    return true;
  }
  return false;
}

export function onElectronOtaReady(cb) {
  if (isElectronDesktop() && window.veilDesktop?.ota?.onReady) {
    window.veilDesktop.ota.onReady(cb);
  }
}

export function hasNativeGalleryBridge() {
  return Boolean(isCapacitorNative() && window.Capacitor?.Plugins?.VeilGallery);
}

export async function requestNativeGalleryPermission() {
  const g = window.Capacitor?.Plugins?.VeilGallery;
  if (!isCapacitorNative() || !g?.checkAndRequestPermission) return "unsupported";
  try {
    const res = await g.checkAndRequestPermission();
    return res?.status || "denied";
  } catch {
    return "denied";
  }
}

export async function fetchNativeGalleryAlbums() {
  const g = window.Capacitor?.Plugins?.VeilGallery;
  if (!isCapacitorNative() || !g?.listAlbums) return { albums: [], status: "unsupported" };
  try {
    return await g.listAlbums();
  } catch {
    return { albums: [], status: "denied" };
  }
}

export async function fetchNativeGalleryMedia({ albumId = "recents", offset = 0, limit = 60 } = {}) {
  const g = window.Capacitor?.Plugins?.VeilGallery;
  if (!isCapacitorNative() || !g?.listMedia) return { items: [], hasMore: false, total: 0, status: "unsupported" };
  try {
    return await g.listMedia({ albumId, offset, limit });
  } catch {
    return { items: [], hasMore: false, total: 0, status: "denied" };
  }
}

export async function readNativeGalleryMediaFile(id, hd = true) {
  const g = window.Capacitor?.Plugins?.VeilGallery;
  if (!isCapacitorNative() || !g?.getMediaFile) throw new Error("Native gallery unavailable");
  return await g.getMediaFile({ id, hd: Boolean(hd) });
}

export function canSaveNativeGalleryMedia() {
  return Boolean(isCapacitorNative() && window.Capacitor?.Plugins?.VeilGallery?.saveMediaToGallery);
}

export async function saveNativeMediaToGallery({ dataUrl, type = "photo" }) {
  const g = window.Capacitor?.Plugins?.VeilGallery;
  if (!isCapacitorNative() || !g?.saveMediaToGallery) return { saved: false };
  return await g.saveMediaToGallery({ dataUrl, type });
}

export async function checkNativeMediaExists(ids) {
  const g = window.Capacitor?.Plugins?.VeilGallery;
  if (!isCapacitorNative() || !g?.checkMediaExists || !Array.isArray(ids) || ids.length === 0) {
    return null;
  }
  try {
    const res = await g.checkMediaExists({ ids });
    return res?.results || null;
  } catch {
    return null;
  }
}

export function canManageDesktopMediaFolder() {
  return Boolean(isElectronDesktop() && window.veilDesktop?.media?.saveMedia);
}

export async function getDesktopMediaSaveDir() {
  if (!isElectronDesktop() || !window.veilDesktop?.media?.getSaveDir) return "";
  try {
    const res = await window.veilDesktop.media.getSaveDir();
    return res?.dirPath || "";
  } catch {
    return "";
  }
}

export async function pickDesktopMediaSaveDir() {
  if (!isElectronDesktop() || !window.veilDesktop?.media?.pickSaveDir) return null;
  return await window.veilDesktop.media.pickSaveDir();
}

export async function saveDesktopMediaFile(payload) {
  if (!isElectronDesktop() || !window.veilDesktop?.media?.saveMedia) return { saved: false };
  return await window.veilDesktop.media.saveMedia(payload);
}

export async function checkDesktopMediaExists(paths) {
  if (!isElectronDesktop() || !window.veilDesktop?.media?.checkExists || !Array.isArray(paths) || paths.length === 0) {
    return null;
  }
  try {
    const res = await window.veilDesktop.media.checkExists(paths);
    return res?.results || null;
  } catch {
    return null;
  }
}

export async function readDesktopMediaFile(filePath, mime = "") {
  if (!isElectronDesktop() || !window.veilDesktop?.media?.readMedia || !filePath) return { exists: false };
  try {
    return await window.veilDesktop.media.readMedia(filePath, mime);
  } catch {
    return { exists: false };
  }
}

export function hasNativeCameraBridge() {
  return Boolean(isCapacitorNative() && window.Capacitor?.Plugins?.VeilCamera);
}

export async function nativeCamStart(opts) {
  const c = window.Capacitor?.Plugins?.VeilCamera;
  if (!c?.start) throw new Error("Native camera unavailable");
  return await c.start(opts || {});
}

export async function nativeCamStop() {
  const c = window.Capacitor?.Plugins?.VeilCamera;
  if (!c?.stop) return;
  try {
    await c.stop();
  } catch {}
}

export async function nativeCamUpdateFrame(opts) {
  const c = window.Capacitor?.Plugins?.VeilCamera;
  if (!c?.updateFrame) return;
  try {
    await c.updateFrame(opts || {});
  } catch {}
}

export async function nativeCamFlip(facing) {
  const c = window.Capacitor?.Plugins?.VeilCamera;
  if (!c?.flip) return { ok: false };
  return await c.flip({ facing });
}

export async function nativeCamSetZoom(zoom) {
  const c = window.Capacitor?.Plugins?.VeilCamera;
  if (!c?.setZoom) return;
  try {
    await c.setZoom({ zoom });
  } catch {}
}

export async function nativeCamSetFlashMode(flashMode) {
  const c = window.Capacitor?.Plugins?.VeilCamera;
  if (!c?.setFlashMode) return;
  try {
    await c.setFlashMode({ flashMode });
  } catch {}
}

export async function nativeCamSetMode(mode) {
  const c = window.Capacitor?.Plugins?.VeilCamera;
  if (!c?.setMode) return;
  try {
    await c.setMode({ mode });
  } catch {}
}

export async function nativeCamFocusAt(x, y) {
  const c = window.Capacitor?.Plugins?.VeilCamera;
  if (!c?.focusAt) return;
  try {
    await c.focusAt({ x, y });
  } catch {}
}

export async function nativeCamCapturePhoto() {
  const c = window.Capacitor?.Plugins?.VeilCamera;
  if (!c?.capturePhoto) throw new Error("Native photo capture unavailable");
  return await c.capturePhoto();
}

export async function nativeCamStartRecording() {
  const c = window.Capacitor?.Plugins?.VeilCamera;
  if (!c?.startRecording) throw new Error("Native video capture unavailable");
  return await c.startRecording();
}

export async function nativeCamStopRecording() {
  const c = window.Capacitor?.Plugins?.VeilCamera;
  if (!c?.stopRecording) throw new Error("Native stop recording unavailable");
  return await c.stopRecording();
}

export function onAppActiveChange(callback) {
  if (typeof callback !== "function") return;
  if (isCapacitorNative() && window.Capacitor?.Plugins?.App?.addListener) {
    window.Capacitor.Plugins.App.addListener("appStateChange", (state) => {
      callback(Boolean(state?.isActive));
    });
  }
}

export function initHardwareBackListener(onBack) {
  if (typeof onBack !== "function") return;
  if (isCapacitorNative() && window.Capacitor?.Plugins?.App?.addListener) {
    const AppPlugin = window.Capacitor.Plugins.App;
    AppPlugin.addListener("backButton", () => {
      const handled = Boolean(onBack());
      if (!handled) {
        AppPlugin.minimizeApp?.().catch(() => {});
      }
    });
  }
}
