const ROOT = new URL(self.registration.scope);
const CACHE_PREFIX = 'economiasocial-taskflow-lite-shell-';
const CACHE = CACHE_PREFIX + '__REVISION__';
const FILES = __PRECACHE__;
const assets = new Set(FILES.map(path => new URL(path, ROOT).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    [...assets].map(url => new Request(url, { cache: 'reload' }))
  )));
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(CACHE_PREFIX) && /^[a-f0-9]{16}$/.test(key.slice(CACHE_PREFIX.length)) && key !== CACHE) {
        await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;
  const isShell = url.pathname === ROOT.pathname || url.pathname === ROOT.pathname + 'index.html';
  const key = isShell && request.mode === 'navigate' ? new URL('index.html', ROOT).href : url.href;
  if (!assets.has(key)) return;
  event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(key)) || fetch(request)));
});
