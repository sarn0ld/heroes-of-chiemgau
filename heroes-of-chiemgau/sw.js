// Heroes of Chiemgau – Service Worker: offline spielbar + Push „Du bist dran“
const CACHE = 'hoc-v9';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './badge-96.png'];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // Server-Anfragen nie cachen
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/') || url.pathname.endsWith('.webmanifest')) {
    // Spiel selbst: immer die neueste Fassung (unter festem Schlüssel, ohne Links mit Zugangsdaten),
    // bei schlechtem Netz nach 5 s die gespeicherte
    const key = url.pathname.endsWith('.webmanifest') ? './manifest.webmanifest' : './index.html';
    // immer beim Server nachfragen (der Browser-Zwischenspeicher hält die Seite sonst bis zu 10 Minuten)
    const net = fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(key, c)); } return r; });
    const cached = () => caches.match(key).then(r => r || caches.match('./index.html'));
    // Fehlerseite (404/5xx, z. B. „There isn't a GitHub Pages site here“) nie statt des Spiels zeigen:
    // dann die gespeicherte Fassung, nur ohne gespeicherte Fassung die Fehlerseite
    const good = net.then(r => r.ok ? r : cached().then(c => c || r));
    const slow = new Promise(res => setTimeout(res, 5000)).then(cached);
    e.respondWith(Promise.race([good.catch(cached), slow.then(r => r || good)]).then(r => r || good));
    return;
  }
  // Bilder & Co.: sofort aus dem Speicher. Mit Prüfsumme (?h=…) ändert sich ein Bild nie – dann nicht nachladen
  // (früher holte jeder Start alle ~150 Bilder im Hintergrund neu; auf älteren iPhones spürbar langsam)
  const fixed = /[?&]h=/.test(url.search);
  e.respondWith(caches.match(req, { cacheName: CACHE }).then(hit => {
    if (hit && fixed) return hit;
    const net = fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(async x => {
        // ältere Fassungen desselben Bildes (andere ?h=-Prüfsumme) entfernen
        if (url.search) for (const k of await x.keys()) { const u = new URL(k.url); if (u.pathname === url.pathname && u.search !== url.search) await x.delete(k); }
        await x.put(req, c);
      }); }
      return r;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});

self.addEventListener('push', e => {
  let m = null; try { m = e.data && e.data.json(); } catch (x) {}/* ohne Text: „Du bist dran“ */
  const end = !!(m && m.t === 'end');
  e.waitUntil(self.registration.showNotification('Heroes of Chiemgau', {
    body: end ? '🏁 Die Partie ist zu Ende – schau dir das Ergebnis an!' : '⚔️ Du bist dran!', icon: 'icon-192.png', badge: 'badge-96.png' /* Android: nur die Umrisse zählen (weiß auf durchsichtig), sonst weißes Quadrat */, tag: end ? 'end' : 'turn', renotify: true,
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const list = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => new URL(c.url).pathname.startsWith(new URL(self.registration.scope).pathname));
    for (const c of list) { if ('focus' in c) { c.postMessage({ type: 'turn' }); return c.focus(); } }
    return self.clients.openWindow('./?push=1');
  })());
});
