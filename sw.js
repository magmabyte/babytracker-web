// Offline-Betrieb: Netz zuerst, damit Updates sofort ankommen; ohne Netz aus dem Cache.
const CACHE = 'babytracker-2';
const FILES = [
  './', 'css/app.css', 'css/room.css', 'fonts/nunito.woff2', 'icons/icon.svg', 'icons/icon-192.png', 'manifest.webmanifest',
  'js/app.js', 'js/extras.js', 'js/feeding.js', 'js/format.js', 'js/health.js', 'js/icons.js', 'js/milestones.js', 'js/model.js',
  'js/room.js', 'js/scene.js', 'js/store.js', 'js/view-album.js', 'js/view-feeding.js', 'js/view-health.js', 'js/wishes.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('babytracker-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
        }
        return res;
      })
      .catch(async () => (await caches.match(e.request)) ?? Response.error()),
  );
});
