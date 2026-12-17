const C = 'wyspa-3d-v3';
const F = ['./', 'index.html', 'core.js', 'game3d.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'assets/vo1/vo.json', ...['ui_panel','ui_tag','ui_btng','ui_btny'].map(n => 'assets/' + n + '.webp')];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// nagrania lektora się nie zmieniają: najpierw pamięć podręczna
// reszta: najpierw sieć (aktualizacje), bez sieci – kopia z pamięci
self.addEventListener('fetch', e => {
  const put = r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; };
  if (e.request.url.includes('/assets/vo1/') && !e.request.url.endsWith('.json')) e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(put)));
  else e.respondWith(fetch(e.request).then(put).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
