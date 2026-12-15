const ROOT = new URL(self.registration.scope);
const CACHE_PREFIX = 'economiasocial-taskflow-lite-shell-';
const CACHE = CACHE_PREFIX + '8b88c5693a41aa47';
const FILES = [
  "assets/CommandPalette-DBahAiRg.js",
  "assets/CommandPalette-DF1IyiXD.css",
  "assets/OrdersWorkspace-DW-zxHvL.css",
  "assets/OrdersWorkspace-DnRiwaZY.js",
  "assets/TodoAgenda-C4mzPnU7.js",
  "assets/TodoAgenda-sB0NN1U_.css",
  "assets/TodoBoardView-AAanWJdi.css",
  "assets/TodoBoardView-D29IcsF2.js",
  "assets/TodoCalendar-C6Svs34T.css",
  "assets/TodoCalendar-COh2bpfO.js",
  "assets/TodoPlanTask-CKIir9EF.js",
  "assets/TodoPlanningCategory-C8hhrDGe.css",
  "assets/TodoPlanningCategory-ffOPkBLj.js",
  "assets/TodoWeekCalendar-C6i-tU0H.css",
  "assets/TodoWeekCalendar-CtjmgLji.js",
  "assets/index-CCcnKMr9.js",
  "assets/index-DK9ocV4c.css",
  "favicon.ico",
  "fonts/OFL.txt",
  "fonts/outfit-latin.woff2",
  "index.html",
  "manifest.json",
  "og-taskflow.png",
  "react192.png",
  "react512.png"
];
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
