/* Jeu jouable hors ligne (version web). Réseau d'abord : en ligne, on a toujours la dernière version ; le cache ne sert que sans connexion. */
const C = 'plushfort-1', key = u => { const x = new URL(u); return x.origin + x.pathname; };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('plushfort-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data && e.data.keep) e.waitUntil(caches.open(C).then(c => Promise.all(e.data.keep.map(u => fetch(u).then(r => r.ok && c.put(key(u), r)).catch(() => {}))))); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(r).then(x => { if (x.ok) { const y = x.clone(); e.waitUntil(caches.open(C).then(c => c.put(key(r.url), y))); } return x; }).catch(() => caches.match(key(r.url)).then(x => x || Response.error())));
});
