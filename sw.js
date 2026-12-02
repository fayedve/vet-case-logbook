/* Offline cache for the case logbook. Bump CACHE_VERSION when the app files change. */
const CACHE_VERSION = 'v1';
const CACHE = 'daftar-al-halat-' + CACHE_VERSION;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS.map(function (p) { return new URL(p, self.registration.scope).href; }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('daftar-al-halat-') === 0 && k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var indexUrl = new URL('./index.html', self.registration.scope).href;
  if (req.mode === 'navigate') {
    // Pages: network first so a new version reaches the phone, cached copy when offline.
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) caches.open(CACHE).then(function (c) { c.put(indexUrl, res.clone()); });
        return res;
      }).catch(function () {
        return caches.match(indexUrl, { ignoreSearch: true });
      })
    );
    return;
  }
  // Icons, manifest and other files: cache first, then network.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req);
    })
  );
});
