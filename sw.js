const CACHE = 'timeforing-v6';
const ASSETS = ['./index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-180.png'];

self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE).then(function(c) {
      return Promise.all(ASSETS.map(function(url) {
        return fetch(url, { cache: 'reload' }).then(function(res) { return c.put(url, res); });
      }));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.filter(function(k) { return k !== CACHE; }).map(function(k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

// Nettverk først for HTML-siden selv, slik at oppdateringer alltid vises med en gang
// det finnes internett. Cachen brukes kun som reserve når nettet er nede.
self.addEventListener('fetch', function(e) {
  if (e.request.method !== 'GET') return;
  var isNavigation = e.request.mode === 'navigate' || e.request.destination === 'document';

  if (isNavigation) {
    e.respondWith(
      fetch(e.request.url, { cache: 'no-store' }).then(function(res) {
        var clone = res.clone();
        caches.open(CACHE).then(function(c) { c.put(e.request, clone); });
        return res;
      }).catch(function() { return caches.match(e.request); })
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(function(cached) {
      var fetchPromise = fetch(e.request).then(function(res) {
        var clone = res.clone();
        caches.open(CACHE).then(function(c) { c.put(e.request, clone); });
        return res;
      }).catch(function() { return cached; });
      return cached || fetchPromise;
    })
  );
});
