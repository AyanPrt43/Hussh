const CACHE_NAME = "veil-shell-v60";
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/styles.css?v=15",
  "/manifest.webmanifest",
  "/icon.png",
  "/icon-192.png",
  "/js/jsqr.js?v=15",
  "/js/release.js",
  "/js/crypto.js",
  "/js/native.js",
  "/js/ota-public-key.json",
  "/js/vault.js",
  "/js/wallpapers.js",
  "/js/mobile_ui.js",
  "/js/games/catalog.js",
  "/js/games/client.js",
  "/js/games/ui_lobby.js",
  "/js/games/ui_play.js",
  "/js/qr.js",
  "/js/webrtc.js",
  "/js/app.js?v=15"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/ws/") || url.pathname === "/health" || event.request.method !== "GET") {
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res.ok && url.origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow("/");
    })
  );
});
