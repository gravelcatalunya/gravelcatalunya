// Service worker de l’app de sortides.
// Primer intenta la xarxa (així sempre es veu la versió nova) i, si no hi ha
// connexió, mostra la darrera còpia guardada. No guarda mai dades de Supabase.
const CACHE = 'gc-sortides-v62';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/config.js', 'js/app.js', 'js/track.js',
  'js/data-supabase.js', 'js/data-demo.js', 'manifest.webmanifest', 'icons/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const net = fetch(req, { cache: 'no-cache' }).then(async (res) => {
      if (res.ok && res.type === 'basic') { const c = await caches.open(CACHE); await c.put(req, res.clone()); }
      return res;
    });
    e.waitUntil(net.catch(() => null));
    try {
      // Si la xarxa va lenta (més de 3 s) i ja hi ha una còpia, s’ensenya la còpia
      // i la versió nova queda guardada per a la propera vegada
      const cached = await caches.match(req, { ignoreSearch: true });
      if (!cached) return await net;
      return await Promise.race([net, new Promise((r) => setTimeout(() => r(cached), 3000))]);
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') return (await caches.match('index.html')) || (await caches.match('./'));
      throw err;
    }
  })());
});
