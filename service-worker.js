const CACHE_NAME = 'himeno-v1';
const ASSETS = [
  '/himeno-dashboard/',
  '/himeno-dashboard/index.html',
  '/himeno-dashboard/app.js',
  '/himeno-dashboard/icon.png',
  '/himeno-dashboard/manifest.json',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(res => res || fetch(e.request))
  );
});
