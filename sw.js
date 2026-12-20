/* Cap 1252 — service worker : met en cache le PROGRAMME uniquement (page, icônes, Chart.js).
   Tes données restent dans le stockage du navigateur ; elles ne passent jamais par ce fichier.
   Les cours (Bitvavo, market_feed.json, etc.) ne sont jamais mis en cache. */
const CACHE = 'cap1252-v8.4.7';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const CHART = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.js';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('cap1252-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin && /market_feed\.json$/.test(url.pathname)) return;             // flux de cours : toujours réseau
  if (sameOrigin) {
    // programme : réseau d'abord (les mises à jour arrivent), cache en secours hors ligne
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; }).catch(() => caches.match(req).then(m => m || caches.match('./index.html'))));
    return;
  }
  if (req.url === CHART) {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; })));
  }
  // tout le reste (API de cours, CORS relays, Firebase) : réseau direct, rien en cache
});
