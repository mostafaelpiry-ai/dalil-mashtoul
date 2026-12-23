/* دليل مشتول — service worker
   بيحفظ هيكل التطبيق والبيانات للأوفلاين. غيّر CACHE_VERSION مع كل نشر. */
const CACHE_PREFIX = 'dalil-mashtoul-';
const CACHE_VERSION = 'dalil-mashtoul-v9-admin-safe';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './data.json',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(SHELL))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const appRoot = new URL(self.registration.scope);
  const appRootPath = appRoot.pathname;
  const appIndexPath = new URL('index.html', appRoot).pathname;
  const appDataURL = new URL('data.json', appRoot);
  const isAppNavigation = url.pathname === appRootPath || url.pathname === appIndexPath;

  // Cache only this app's own page as index.html. Let a data.json navigation
  // continue to its dedicated handler below; it must never replace the app shell.
  if (req.mode === 'navigate' && isAppNavigation) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(new URL('index.html', appRoot).href, copy));
          }
          return res;
        })
        .catch(() => caches.match(new URL('index.html', appRoot).href).then((hit) => hit || caches.match(appRoot.href)))
    );
    return;
  }
  if (req.mode === 'navigate' && url.pathname !== appDataURL.pathname) return;

  // data.json: new from the network, last cached copy if offline.
  if (url.pathname === appDataURL.pathname) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(appDataURL.href, copy));
          }
          return res;
        })
        .catch(() => caches.match(appDataURL.href))
    );
    return;
  }

  // Other in-scope assets are cache-first.
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
