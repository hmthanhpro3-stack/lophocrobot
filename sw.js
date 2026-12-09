/* Vỏ ứng dụng được lưu để mở nhanh và dùng được khi mạng yếu/mất mạng. Luôn thử mạng trước (bản mới), quá 4 giây mới dùng bản đã lưu. */
const CACHE = 'lop-hoc-robot-v6';
const SHELL = ['./', 'index.html', 'style.css', 'data.js', 'curriculum.js', 'robot.js', 'ai.js', 'voice.js', 'music.js', 'app.js', 'offline-data.js', 'brain.js', 'speech.js', 'manifest.webmanifest', 'bg.jpg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil((async () => { const ks = await caches.keys(); await Promise.all(ks.filter(k => k.startsWith('lop-hoc-robot-') && k !== CACHE).map(k => caches.delete(k))); await self.clients.claim(); })()); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/.netlify/')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const net = fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()).catch(() => {}); return res; });
    const hit = await c.match(r, { ignoreSearch: true });
    if (!hit) return net;
    const timer = new Promise(res => setTimeout(() => res(hit), u.pathname.startsWith('/songs/') ? 1500 : 4000));
    return Promise.race([net.catch(() => hit), timer]);
  })());
});
