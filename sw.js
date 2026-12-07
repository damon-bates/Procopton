/* Procopton service worker: keeps the app working without signal.
   Bump VERSION whenever the app's files change so phones pick up the update. */
const VERSION = "procopton-v1.3.1";
const FILES = [
  "./", "./index.html", "./manifest.webmanifest", "./css/app.css",
  "./js/content.js", "./js/core.js", "./js/ui.js", "./js/checkins.js", "./js/reset.js", "./js/habits.js", "./js/plan.js", "./js/soul.js", "./js/voice.js", "./js/app.js",
  "./fonts/archivo.woff2", "./fonts/archivo-italic.woff2",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/reset-96.png", "./icons/catch-96.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

/* Network first for the page itself (so updates land), cache first for everything else. */
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put("./index.html", copy)); return res; })
      .catch(() => caches.match("./index.html")));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res; })));
});
