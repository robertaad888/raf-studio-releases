// RAF Studio pe telefon: service worker simplu.
// - pagina (index.html): mereu din rețea, cu copie de rezervă când nu e semnal;
// - fișierele din assets/ (au hash în nume, nu se schimbă): din cache;
// - datele (Supabase) nu trec prin cache.
const CACHE = 'raf-studio-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('./', c)); return r; })
      .catch(() => caches.match('./')));
    return;
  }
  if (url.pathname.includes('/assets/') || /\.(png|webmanifest|woff2?)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; })));
  }
});
// click pe notificare: deschide aplicația pe ruta dată
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const route = e.notification.data?.route || '';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { c.postMessage({ type: 'navigate', route }); return c.focus(); }
    return self.clients.openWindow('./#/' + route);
  })());
});
