var CACHE = 'patient-tracker-shell-v24';
var SHELL = ['./', './index.html', './shared.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './heic2any.min.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  /* The ward's database and image links are never served from the cache:
     the app asks the network for them and falls back to its own local copy. */
  var url = e.request.url;
  if (url.indexOf('/rest/v1/') >= 0 || url.indexOf('/auth/v1/') >= 0 || url.indexOf('/storage/v1/') >= 0) return;
  /* Opening the app asks the network for a fresh page, so a new version
     reaches the phone instead of a page the browser kept from before. */
  var nav = e.request.mode === 'navigate';
  e.respondWith(
    fetch(e.request, nav ? { cache: 'reload' } : undefined).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () {
      return caches.match(e.request).then(function (m) {
        if (m) return m;
        if (nav && /\/shared(\.html)?$/.test(new URL(e.request.url).pathname)) return caches.match('./shared.html');
        return caches.match('./index.html');
      });
    })
  );
});
