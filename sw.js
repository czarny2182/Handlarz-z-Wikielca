/* Handlowiec Simulator — service worker (offline). Zmień wersję po każdej aktualizacji gry! */
const CACHE = 'handlowiec-v5';
const FILES = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/data.js',
  './js/state.js',
  './js/icons.js',
  './js/dom.js',
  './js/models.js',
  './js/game.js',
  './js/carsvg.js',
  './js/ui.js',
  './js/main.js',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Stale-while-revalidate: gra startuje od razu z cache (działa offline),
// a w tle pobiera nowszą wersję plików — będzie widoczna przy następnym uruchomieniu.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(e.request, { ignoreSearch: true }).then(cached => {
        const net = fetch(e.request)
          .then(res => { if (res && res.ok) cache.put(e.request, res.clone()); return res; })
          .catch(() => cached || cache.match('./index.html'));
        return cached || net;
      })
    )
  );
});
