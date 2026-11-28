/* Proeléctricos Popayán · service worker
   Guarda el sitio para que abra rápido y funcione sin señal. Para forzar una actualización en todos los
   equipos, cambia el número de VERSION cada vez que subas cambios. */
const VERSION = 'pe-v1';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest',
  'css/base.css', 'css/medallon.css', 'css/movil.css', 'css/admin.css',
  'js/app.js', 'js/menu-hero.js', 'js/data.js', 'js/admin.js', 'js/pwa.js',
  'assets/img/logo-medallon.webp', 'assets/img/favicon.webp', 'assets/img/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Responde desde la copia guardada y la actualiza en segundo plano (solo archivos del propio sitio). */
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => {
    const net = fetch(r).then(res => {
      if (res && res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => hit || (r.mode === 'navigate' ? caches.match('index.html') : undefined));
    return hit || net;
  }));
});
