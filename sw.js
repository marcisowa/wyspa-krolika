const C = 'wyspa-v4';
const F = ['./', 'index.html', 'game.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', ...['bunny_f','bunny_s','bunny_b','fox','owl','frog','sq','gull','house','stall','boat','board','tree','apple','cedar','rock','bush','flowers','bridge','waterfall','pier','ui_panel','ui_tag','ui_btng','ui_btny'].map(n => 'assets/' + n + '.webp'), ...['t_grass','t_sand','t_path','t_water'].map(n => 'assets/' + n + '.jpg')];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// najpierw sieć (aktualizacje), bez sieci – kopia z pamięci
self.addEventListener('fetch', e => e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))));
