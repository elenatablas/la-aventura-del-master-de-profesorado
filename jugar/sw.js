/* Para que la app funcione sin conexión cuando se instala desde la web (iPhone y iPad). */
'use strict';
const SELLO = "7ab5b4ebf9", FIJOS = ["index.html", "arranque.js", "puerta.css", "manifest.webmanifest", "medios.json", "LICENCIA.txt", "cerrado/65f7ff111066930435e0.bin", "cerrado/sobres.js", "iconos/180.png", "iconos/192.png", "iconos/512.png"], CASA = 'aventura-' + SELLO, MEDIOS = 'aventura-medios';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CASA).then(c => c.addAll(FIJOS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const n of await caches.keys()) if (n.startsWith('aventura-') && n !== CASA && n !== MEDIOS) await caches.delete(n);
    const lista = await (await (await caches.open(CASA)).match('medios.json')).json(), valen = new Set(lista.map(x => new URL('cerrado/' + x[0], self.registration.scope).href));
    const c = await caches.open(MEDIOS);
    for (const p of await c.keys()) if (!valen.has(p.url)) await c.delete(p);          // voces e historias de versiones viejas
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || e.request.headers.has('range') || !u.href.startsWith(self.registration.scope)) return;      // los trozos sueltos los guarda arranque.js
  const medio = u.pathname.includes('/cerrado/') && !FIJOS.some(f => u.pathname.endsWith(f));
  e.respondWith((async () => {
    const c = await caches.open(medio ? MEDIOS : CASA), pide = u.pathname.endsWith('/') ? 'index.html' : e.request;
    const hay = await c.match(pide, { ignoreSearch: !medio });
    if (hay) return hay;
    const r = await fetch(e.request);
    if (medio && r.status === 200) await c.put(e.request, r.clone()).catch(() => null);
    return r;
  })());
});
