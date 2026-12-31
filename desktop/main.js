const {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  Menu,
  Tray,
  desktopCapturer,
  ipcMain,
  nativeImage,
  net,
  Notification,
  protocol,
  safeStorage,
  session,
  shell,
  systemPreferences
} = require("electron");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const PUBLIC_DIR = path.resolve(__dirname, "..", "public");
const BIO_STORE_FILE = () => path.join(app.getPath("userData"), "veil-bio.json");
const DESKTOP_PREFS_FILE = () => path.join(app.getPath("userData"), "veil-prefs.json");
const OTA_ROOT_DIR = () => path.join(app.getPath("userData"), "veil-ota");
const OTA_ACTIVE_DIR = () => path.join(OTA_ROOT_DIR(), "active");
const OTA_STAGING_DIR = () => path.join(OTA_ROOT_DIR(), "staging");
const OTA_STATE_FILE = () => path.join(OTA_ROOT_DIR(), "state.json");
const DEFAULT_OTA_ORIGIN = "https://veil-chat.ayanpratap5.workers.dev";
const OTA_PUBLIC_SPKI_B64 =
  "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAErGmGIeoa8k84FbVYOPYx86W+pWLCPU0008YYX7NJSVzLIAHHfOO3gfefWWJqG9LcrQyYuG12hL6OSj8CYBTScA==";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".wav": "audio/wav"
};

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "connect-src 'self' wss: ws: https:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'none'"
].join("; ");

protocol.registerSchemesAsPrivileged([
  {
    scheme: "app",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true
    }
  }
]);

let mainWindow = null;
let tray = null;
let isQuitting = false;
let pendingDeepLink = null;

function extractVeilDeepLink(argv) {
  if (!Array.isArray(argv)) return null;
  return argv.find((arg) => typeof arg === "string" && (arg.startsWith("veil://") || arg.startsWith("hussh://"))) || null;
}

function sendDeepLinkToWindow(url) {
  if (!url) return;
  if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isLoading()) {
    mainWindow.webContents.send("veil:deep-link", url);
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  } else {
    pendingDeepLink = url;
  }
}

function createTrayIcon() {
  // 18x18 monochrome striped orb mark as macOS template icon
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="none" stroke="#ffffff" stroke-width="2"/><path d="M4.5 9c4 2.5 11 5.5 15 4M3.5 13c4.5 2.5 11 5 16 3.5M7 5.5c3.5 2 8.5 4.2 12 3.2" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  const img = nativeImage.createFromDataURL(`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`);
  if (process.platform === "darwin") {
    img.setTemplateImage(true);
  }
  return img;
}

function createAppIcon() {
  const pngPath = path.join(__dirname, "icon.png");
  if (fs.existsSync(pngPath)) {
    const img = nativeImage.createFromPath(pngPath);
    if (!img.isEmpty()) return img;
  }
  const pubPngPath = path.join(PUBLIC_DIR, "icon.png");
  if (fs.existsSync(pubPngPath)) {
    const img = nativeImage.createFromPath(pubPngPath);
    if (!img.isEmpty()) return img;
  }
  return createTrayIcon();
}

function readBioStore() {
  try {
    const raw = fs.readFileSync(BIO_STORE_FILE(), "utf8");
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeBioStore(store) {
  fs.mkdirSync(path.dirname(BIO_STORE_FILE()), { recursive: true });
  fs.writeFileSync(BIO_STORE_FILE(), JSON.stringify(store, null, 2), { mode: 0o600 });
}

function readDesktopPrefs() {
  try {
    return JSON.parse(fs.readFileSync(DESKTOP_PREFS_FILE(), "utf8"));
  } catch {
    return {};
  }
}

function writeDesktopPrefs(next) {
  fs.mkdirSync(path.dirname(DESKTOP_PREFS_FILE()), { recursive: true });
  fs.writeFileSync(DESKTOP_PREFS_FILE(), JSON.stringify(next, null, 2), { mode: 0o600 });
}

function getDefaultMediaSaveDir() {
  const prefs = readDesktopPrefs();
  if (prefs.mediaSaveDir && typeof prefs.mediaSaveDir === "string") {
    return prefs.mediaSaveDir;
  }
  return path.join(app.getPath("downloads"), "Hussh");
}

function isTouchIdAvailable() {
  return (
    process.platform === "darwin" &&
    typeof systemPreferences.canPromptTouchID === "function" &&
    systemPreferences.canPromptTouchID() &&
    safeStorage.isEncryptionAvailable()
  );
}

function getDesktopOtaPlatform() {
  if (process.platform === "darwin") return "macos";
  if (process.platform === "win32") return "windows";
  return "linux";
}

function readOtaState() {
  try {
    const state = JSON.parse(fs.readFileSync(OTA_STATE_FILE(), "utf8"));
    if (state && state.appVersion === app.getVersion() && fs.existsSync(path.join(OTA_ACTIVE_DIR(), "index.html"))) {
      return state;
    }
  } catch {
    // Ignore missing or corrupt state
  }
  return { version: 0, bundleHash: "", appVersion: app.getVersion() };
}

function verifyManifestSignature(manifest) {
  if (!manifest || typeof manifest !== "object" || !manifest.files || !manifest.signature) return false;
  const platform = getDesktopOtaPlatform();
  if (manifest.platform !== platform) return false;
  const sortedPaths = Object.keys(manifest.files).sort();
  const canonicalLines = sortedPaths.map((p) => `${p}:${manifest.files[p].sha256}`).join("\n");
  const computedBundleHash = crypto.createHash("sha256").update(canonicalLines, "utf8").digest("hex");
  if (computedBundleHash !== manifest.bundleHash) return false;

  const msg = `veil-ota-v1:${manifest.platform}:${manifest.version}:${manifest.bundleHash}`;
  const pubKey = crypto.createPublicKey({
    key: Buffer.from(OTA_PUBLIC_SPKI_B64, "base64"),
    format: "der",
    type: "spki"
  });
  return crypto.verify("sha256", Buffer.from(msg, "utf8"), pubKey, Buffer.from(manifest.signature, "base64"));
}

let otaInFlight = null;
let otaPendingReload = false;

async function checkAndDownloadDesktopOta(baseUrl = DEFAULT_OTA_ORIGIN) {
  if (otaInFlight) return otaInFlight;
  otaInFlight = (async () => {
    const origin = (baseUrl || DEFAULT_OTA_ORIGIN).replace(/\/+$/, "");
    const platform = getDesktopOtaPlatform();
    const state = readOtaState();

    const manifestRes = await net.fetch(`${origin}/ota/${platform}/manifest.json`, {
      cache: "no-store"
    });
    if (!manifestRes.ok) {
      return { updated: false, platform, version: state.version || 0, reason: `HTTP ${manifestRes.status}` };
    }
    const manifest = await manifestRes.json();
    if (!verifyManifestSignature(manifest)) {
      throw new Error("OTA manifest signature verification failed.");
    }
    if (Number(manifest.version) <= Number(state.version || 0)) {
      return { updated: false, platform, version: state.version || 0 };
    }

    const staging = OTA_STAGING_DIR();
    fs.rmSync(staging, { recursive: true, force: true });
    fs.mkdirSync(staging, { recursive: true });

    const fileEntries = Object.entries(manifest.files);
    for (const [relPath, meta] of fileEntries) {
      const target = path.resolve(staging, relPath);
      if (target !== staging && !target.startsWith(staging + path.sep)) {
        throw new Error(`Unsafe OTA path: ${relPath}`);
      }
      const encodedRel = relPath.split("/").map(encodeURIComponent).join("/");
      const fileRes = await net.fetch(`${origin}/ota/${platform}/files/${encodedRel}`, {
        cache: "no-store"
      });
      if (!fileRes.ok) {
        throw new Error(`Failed downloading ${relPath} (HTTP ${fileRes.status})`);
      }
      const buf = Buffer.from(await fileRes.arrayBuffer());
      const actualHash = crypto.createHash("sha256").update(buf).digest("hex");
      if (actualHash !== meta.sha256) {
        throw new Error(`SHA-256 mismatch for ${relPath}`);
      }
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, buf);
    }

    const active = OTA_ACTIVE_DIR();
    const backup = path.join(OTA_ROOT_DIR(), "backup");
    fs.rmSync(backup, { recursive: true, force: true });
    if (fs.existsSync(active)) {
      fs.renameSync(active, backup);
    }
    fs.renameSync(staging, active);
    fs.rmSync(backup, { recursive: true, force: true });

    fs.mkdirSync(OTA_ROOT_DIR(), { recursive: true });
    fs.writeFileSync(
      OTA_STATE_FILE(),
      JSON.stringify(
        {
          platform,
          version: manifest.version,
          bundleHash: manifest.bundleHash,
          appVersion: app.getVersion(),
          updatedAt: new Date().toISOString()
        },
        null,
        2
      )
    );

    otaPendingReload = true;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("veil:ota-ready", { platform, version: manifest.version });
    }
    return { updated: true, platform, version: manifest.version };
  })();

  try {
    return await otaInFlight;
  } finally {
    otaInFlight = null;
  }
}

function registerAppProtocol() {
  protocol.handle("app", async (request) => {
    const reqUrl = new URL(request.url);
    let relPath = decodeURIComponent(reqUrl.pathname || "/");
    if (relPath === "/" || relPath === "") relPath = "/index.html";

    const state = readOtaState();
    const otaActive = OTA_ACTIVE_DIR();
    let resolved = null;

    if (state.version > 0) {
      const candidate = path.resolve(otaActive, "." + relPath);
      if ((candidate === otaActive || candidate.startsWith(otaActive + path.sep)) && fs.existsSync(candidate)) {
        resolved = candidate;
      }
    }

    if (!resolved) {
      const candidate = path.resolve(PUBLIC_DIR, "." + relPath);
      if (candidate !== PUBLIC_DIR && !candidate.startsWith(PUBLIC_DIR + path.sep)) {
        return new Response("Forbidden", { status: 403 });
      }
      resolved = candidate;
    }

    try {
      const data = await fs.promises.readFile(resolved);
      const ext = path.extname(resolved).toLowerCase();
      return new Response(data, {
        status: 200,
        headers: {
          "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
          "Cache-Control": "no-store, no-cache, must-revalidate",
          "Content-Security-Policy": CSP_HEADER,
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer"
        }
      });
    } catch {
      return new Response("Not Found", { status: 404 });
    }
  });
}

function configurePermissions() {
  const allowed = new Set([
    "media",
    "microphone",
    "camera",
    "speaker-selection",
    "geolocation",
    "notifications",
    "display-capture",
    "fullscreen"
  ]);

  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(allowed.has(permission));
  });

  if (typeof session.defaultSession.setDisplayMediaRequestHandler === "function") {
    session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
      try {
        const sources = await desktopCapturer.getSources({ types: ["screen", "window"] });
        callback(sources[0] ? { video: sources[0] } : {});
      } catch {
        callback({});
      }
    });
  }
}

function setupTray() {
  tray = new Tray(createTrayIcon());
  tray.setToolTip("Hussh — E2EE Private Messenger");

  const rebuildMenu = () =>
    Menu.buildFromTemplate([
      {
        label: "Open Hussh",
        click: () => {
          if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show();
            mainWindow.focus();
          }
        }
      },
      { type: "separator" },
      {
        label: "Quit Hussh",
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ]);

  tray.setContextMenu(rebuildMenu());
  tray.on("click", () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) {
      mainWindow.focus();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 760,
    minWidth: 380,
    minHeight: 600,
    backgroundColor: "#000000",
    title: "Hussh",
    icon: createAppIcon(),
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    trafficLightPosition: process.platform === "darwin" ? { x: 16, y: 16 } : undefined,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: "deny" };
  });

  mainWindow.webContents.on("did-finish-load", () => {
    if (pendingDeepLink) {
      const link = pendingDeepLink;
      pendingDeepLink = null;
      mainWindow.webContents.send("veil:deep-link", link);
    }
  });

  mainWindow.on("minimize", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("veil:app-minimized");
    }
  });

  mainWindow.on("hide", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("veil:app-minimized");
    }
  });

  mainWindow.on("close", (e) => {
    if (!isQuitting && process.platform === "darwin") {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.loadURL("app://veil/index.html");
}

function setupIpc() {
  ipcMain.handle("veil:copy-text", (_ev, text) => {
    clipboard.writeText(String(text || ""));
    return true;
  });

  ipcMain.handle("veil:bio-available", () => isTouchIdAvailable());

  ipcMain.handle("veil:bio-enroll", async (_ev, profileId, passcode) => {
    if (!isTouchIdAvailable()) {
      throw new Error("Touch ID is unavailable on this desktop device.");
    }
    if (!profileId || !passcode) {
      throw new Error("Missing profileId or passcode.");
    }
    await systemPreferences.promptTouchID("Enable Touch ID unlock for your Hussh vault");
    const store = readBioStore();
    store[profileId] = safeStorage.encryptString(String(passcode)).toString("base64");
    writeBioStore(store);
    return true;
  });

  ipcMain.handle("veil:bio-unlock", async (_ev, profileId) => {
    if (!isTouchIdAvailable()) {
      throw new Error("Touch ID is unavailable on this desktop device.");
    }
    const store = readBioStore();
    const encB64 = store[profileId];
    if (!encB64) {
      throw new Error("Touch ID is not enrolled for this profile.");
    }
    await systemPreferences.promptTouchID("Unlock your Hussh vault");
    return safeStorage.decryptString(Buffer.from(encB64, "base64"));
  });

  ipcMain.handle("veil:bio-verify", async (_ev, reason) => {
    if (!isTouchIdAvailable()) {
      throw new Error("Touch ID is unavailable on this desktop device.");
    }
    await systemPreferences.promptTouchID(String(reason || "Verify Touch ID to unlock"));
    return true;
  });

  ipcMain.handle("veil:bio-disable", (_ev, profileId) => {
    const store = readBioStore();
    if (profileId && store[profileId]) {
      delete store[profileId];
      writeBioStore(store);
    }
    return true;
  });

  ipcMain.on("veil:set-badge", (_ev, count) => {
    const n = Math.max(0, Number(count) || 0);
    if (typeof app.setBadgeCount === "function") {
      app.setBadgeCount(n);
    }
    if (tray) {
      tray.setToolTip(n > 0 ? `Hussh (${n} unread)` : "Hussh — E2EE Private Messenger");
    }
  });

  const activeDesktopNotifs = new Map();
  ipcMain.on("veil:notify", (_ev, payload) => {
    try {
      if (!Notification.isSupported()) return;
      const nid = String(payload?.id || `n_${Date.now()}`);
      if (activeDesktopNotifs.has(nid)) {
        try {
          activeDesktopNotifs.get(nid).close();
        } catch {}
        activeDesktopNotifs.delete(nid);
      }
      const n = new Notification({
        title: String(payload?.title || "Hussh"),
        body: String(payload?.body || "New encrypted message"),
        icon: createAppIcon(),
        urgency: payload?.isCall ? "critical" : "normal",
        silent: false
      });
      n.on("click", () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.show();
          mainWindow.focus();
          mainWindow.webContents.send("veil:notif-click", {
            contactId: payload?.contactId || null,
            isCall: Boolean(payload?.isCall)
          });
        }
      });
      n.on("close", () => {
        activeDesktopNotifs.delete(nid);
      });
      activeDesktopNotifs.set(nid, n);
      n.show();
      if (payload?.isCall && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.flashFrame(true);
        if (process.platform === "darwin" && app.dock) {
          app.dock.bounce("critical");
        }
      }
    } catch {
      // Ignore unsupported OS notification error
    }
  });

  ipcMain.on("veil:cancel-notify", (_ev, id) => {
    const nid = String(id || "");
    if (nid && activeDesktopNotifs.has(nid)) {
      try {
        activeDesktopNotifs.get(nid).close();
      } catch {}
      activeDesktopNotifs.delete(nid);
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.flashFrame(false);
    }
  });

  ipcMain.handle("veil:ota-status", () => {
    const state = readOtaState();
    return {
      platform: getDesktopOtaPlatform(),
      version: state.version || 0,
      appVersion: app.getVersion(),
      pendingReload: otaPendingReload
    };
  });

  ipcMain.handle("veil:ota-fetch-manifest", async (_ev, baseUrl) => {
    const origin = (baseUrl || DEFAULT_OTA_ORIGIN).replace(/\/+$/, "");
    const platform = getDesktopOtaPlatform();
    const res = await net.fetch(`${origin}/ota/${platform}/manifest.json?_t=${Date.now()}`, {
      cache: "no-store"
    });
    if (!res.ok) {
      throw new Error(`Manifest fetch failed (HTTP ${res.status})`);
    }
    const manifest = await res.json();
    return { baseUrl: origin, channel: platform, manifest };
  });

  ipcMain.handle("veil:ota-check", async (_ev, baseUrl) => {
    try {
      return await checkAndDownloadDesktopOta(baseUrl || DEFAULT_OTA_ORIGIN);
    } catch (err) {
      return { updated: false, platform: getDesktopOtaPlatform(), error: err?.message || "OTA check failed" };
    }
  });

  ipcMain.handle("veil:ota-apply", async () => {
    otaPendingReload = false;
    await session.defaultSession.clearCache().catch(() => {});
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.reloadIgnoringCache();
    }
    return true;
  });

  ipcMain.handle("veil:media-get-dir", () => {
    const dirPath = getDefaultMediaSaveDir();
    try {
      fs.mkdirSync(dirPath, { recursive: true });
    } catch {}
    return { dirPath };
  });

  ipcMain.handle("veil:media-pick-dir", async () => {
    const curDir = getDefaultMediaSaveDir();
    const res = await dialog.showOpenDialog(mainWindow || undefined, {
      title: "Select Hussh Media Download Folder",
      defaultPath: curDir,
      properties: ["openDirectory", "createDirectory"]
    });
    if (res.canceled || !res.filePaths || res.filePaths.length === 0) {
      return { canceled: true, dirPath: curDir };
    }
    const chosen = res.filePaths[0];
    const prefs = readDesktopPrefs();
    prefs.mediaSaveDir = chosen;
    writeDesktopPrefs(prefs);
    try {
      fs.mkdirSync(chosen, { recursive: true });
    } catch {}
    return { canceled: false, dirPath: chosen };
  });

  ipcMain.handle("veil:media-save", async (_ev, payload) => {
    const dataUrl = String(payload?.dataUrl || "");
    if (!dataUrl.startsWith("data:") || !dataUrl.includes(",")) {
      throw new Error("Invalid media payload");
    }
    const comma = dataUrl.indexOf(",");
    const header = dataUrl.slice(5, comma);
    const mime = (header.split(";")[0] || "application/octet-stream").toLowerCase();
    const buf = Buffer.from(dataUrl.slice(comma + 1), "base64");
    const type = payload?.type === "video" || mime.startsWith("video/") ? "video" : "photo";
    const ext = type === "video" ? (mime.includes("webm") ? "webm" : "mp4") : (mime.includes("png") ? "png" : "jpg");
    const safeMsgId = String(payload?.msgId || Date.now()).replace(/[^a-zA-Z0-9_-]/g, "");
    const dateStamp = new Date().toISOString().slice(0, 10);
    const baseDir = String(payload?.dirPath || getDefaultMediaSaveDir());
    fs.mkdirSync(baseDir, { recursive: true });
    const fileName = `Hussh_${type}_${dateStamp}_${safeMsgId}.${ext}`;
    const filePath = path.join(baseDir, fileName);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, buf);
    }
    return { saved: true, filePath, dirPath: baseDir, type, mime };
  });

  ipcMain.handle("veil:media-check", (_ev, payload) => {
    const paths = Array.isArray(payload?.paths) ? payload.paths : [];
    const results = {};
    for (const p of paths) {
      if (typeof p === "string" && p) {
        results[p] = fs.existsSync(p);
      }
    }
    return { results };
  });

  ipcMain.handle("veil:media-read", (_ev, payload) => {
    const fp = String(payload?.filePath || "");
    if (!fp || !fs.existsSync(fp)) {
      return { exists: false };
    }
    const ext = path.extname(fp).toLowerCase();
    const mime =
      payload?.mime ||
      (ext === ".png"
        ? "image/png"
        : ext === ".webm"
          ? "video/webm"
          : ext === ".mp4"
            ? "video/mp4"
            : ext === ".mov"
              ? "video/quicktime"
              : "image/jpeg");
    const buf = fs.readFileSync(fp);
    return { exists: true, dataUrl: `data:${mime};base64,${buf.toString("base64")}` };
  });
}

// Preserve existing local vault & Touch ID store across Veil -> Hussh rename
try {
  const legacyUserData = path.join(app.getPath("appData"), "Veil");
  if (fs.existsSync(legacyUserData)) {
    app.setPath("userData", legacyUserData);
  }
} catch {}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  if (process.defaultApp && process.argv.length >= 2) {
    app.setAsDefaultProtocolClient("veil", process.execPath, [path.resolve(process.argv[1])]);
    app.setAsDefaultProtocolClient("hussh", process.execPath, [path.resolve(process.argv[1])]);
  } else {
    app.setAsDefaultProtocolClient("veil");
    app.setAsDefaultProtocolClient("hussh");
  }

  const initialLink = extractVeilDeepLink(process.argv);
  if (initialLink) pendingDeepLink = initialLink;

  app.on("second-instance", (_event, argv) => {
    const link = extractVeilDeepLink(argv);
    if (link) {
      sendDeepLinkToWindow(link);
    } else if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.on("open-url", (event, url) => {
    event.preventDefault();
    sendDeepLinkToWindow(url);
  });

  app.whenReady().then(async () => {
    await session.defaultSession.clearCache().catch(() => {});
    registerAppProtocol();
    configurePermissions();
    setupIpc();
    setupTray();
    createMainWindow();

    app.on("activate", () => {
      if (!mainWindow || mainWindow.isDestroyed()) {
        createMainWindow();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  });

  app.on("before-quit", () => {
    isQuitting = true;
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
}
