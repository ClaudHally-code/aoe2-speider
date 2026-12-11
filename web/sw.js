/* AoE2 Speider – service worker. Byggeskriptet setter inn versjon og filliste. */
var VERSION = '__VERSION__';
var CACHE = 'aoe2speider-' + VERSION;
var FILES = __FILES__;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('aoe2speider-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* Alt er versjonert sammen, så vi svarer fra lageret og lar service workeren
   selv bytte ut hele pakken når en ny versjon publiseres. */
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    if (req.mode === 'navigate') return caches.match('index.html').then(function (i) { return i || fetch(req); });
    return fetch(req);
  }));
});
