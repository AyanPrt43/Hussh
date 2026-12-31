const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("veilDesktop", {
  isElectron: true,
  platform: process.platform,
  biometric: {
    isAvailable: () => ipcRenderer.invoke("veil:bio-available"),
    enroll: (profileId, passcode) => ipcRenderer.invoke("veil:bio-enroll", profileId, passcode),
    unlock: (profileId) => ipcRenderer.invoke("veil:bio-unlock", profileId),
    verify: (reason) => ipcRenderer.invoke("veil:bio-verify", reason),
    disable: (profileId) => ipcRenderer.invoke("veil:bio-disable", profileId)
  },
  ota: {
    status: () => ipcRenderer.invoke("veil:ota-status"),
    fetchManifest: (baseUrl) => ipcRenderer.invoke("veil:ota-fetch-manifest", baseUrl),
    check: (baseUrl) => ipcRenderer.invoke("veil:ota-check", baseUrl),
    apply: () => ipcRenderer.invoke("veil:ota-apply"),
    onReady: (cb) => {
      ipcRenderer.on("veil:ota-ready", (_ev, info) => cb(info));
    }
  },
  media: {
    getSaveDir: () => ipcRenderer.invoke("veil:media-get-dir"),
    pickSaveDir: () => ipcRenderer.invoke("veil:media-pick-dir"),
    saveMedia: (payload) => ipcRenderer.invoke("veil:media-save", payload),
    checkExists: (paths) => ipcRenderer.invoke("veil:media-check", { paths }),
    readMedia: (filePath, mime) => ipcRenderer.invoke("veil:media-read", { filePath, mime })
  },
  setBadgeCount: (count) => ipcRenderer.send("veil:set-badge", count),
  copyText: (text) => ipcRenderer.invoke("veil:copy-text", text),
  notify: (payload) => ipcRenderer.send("veil:notify", payload),
  cancelNotify: (id) => ipcRenderer.send("veil:cancel-notify", id),
  onNotifClick: (cb) => {
    ipcRenderer.on("veil:notif-click", (_ev, info) => cb(info));
  },
  onDeepLink: (cb) => {
    ipcRenderer.on("veil:deep-link", (_ev, url) => cb(url));
  },
  onLockVault: (cb) => {
    ipcRenderer.on("veil:lock-vault", () => cb());
  },
  onAppMinimized: (cb) => {
    ipcRenderer.on("veil:app-minimized", () => cb());
  }
});
