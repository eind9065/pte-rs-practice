const C = 'pte-rs-v2';
self.addEventListener('install', e => e.waitUntil(caches.open(C)
  .then(c => c.addAll(['RepeatSentence.html', 'manifest.json', 'icon.svg'].map(u => new Request(u, { cache: 'reload' }))))
  .then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('pte-rs-') && k !== C).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));

async function audio(req) {
  const c = await caches.open(C);
  let r = await c.match(req.url);
  if (!r) {
    r = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
    if (r.status !== 200) return r;
    await c.put(req.url, r.clone()).catch(() => {});
  }
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m) return r;
  const buf = await r.arrayBuffer(), size = buf.byteLength;
  const from = +m[1], to = m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (from >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(buf.slice(from, to + 1), { status: 206, headers: {
    'Content-Type': r.headers.get('Content-Type') || 'audio/mpeg', 'Accept-Ranges': 'bytes',
    'Content-Length': String(to - from + 1), 'Content-Range': `bytes ${from}-${to}/${size}` } });
}
async function page(req) {
  try {
    const r = await fetch(req, { cache: 'no-cache' });
    if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(req, copy)); }
    return r;
  } catch (err) {
    const hit = await caches.match(req);
    if (hit) return hit;
    throw err;
  }
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.pathname.endsWith('.mpeg')) e.respondWith(audio(e.request));
  else if (u.origin === location.origin) e.respondWith(page(e.request));
});
