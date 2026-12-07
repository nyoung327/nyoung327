// Pokrillion service worker: makes the site installable and fast. Bump VERSION when you deploy changes.
const VERSION = 'pokrillion-v31';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'sprites.png', 'trainers.png', 'data.json', 'dex.json',
  'js/shared.js', 'js/core.js', 'js/fx.js', 'js/net.js', 'js/shop.js', 'js/dex.js', 'js/duel.js', 'js/reef.js', 'js/party.js', 'js/origin.js', 'js/boss.js', 'js/eggs.js', 'js/extras.js', 'js/live.js', 'js/main.js', 'og.png', 'fonts/pixelify-sans-latin-400-normal.woff2', 'fonts/pixelify-sans-latin-500-normal.woff2', 'fonts/pixelify-sans-latin-600-normal.woff2', 'fonts/pixelify-sans-latin-700-normal.woff2', 'fonts/silkscreen-latin-400-normal.woff2', 'fonts/silkscreen-latin-700-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/ws/')) return;
  // code and pages: network first so an update shows up on the very next load; cache only when offline.
  // big unchanging files (sprites, fonts, data): cache first, refreshed in the background.
  const big = /\.(png|woff2|json|webmanifest)$/.test(u.pathname);
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request);
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (big && hit) { net.catch(() => {}); return hit; }
    try { return await net; } catch (err) { return hit || Response.error(); }
  }));
});
