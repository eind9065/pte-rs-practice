// Caches the app shell, and each question's audio after it is first played.
const C = 'pte-rs-v1';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['RepeatSentence.html', 'manifest.json', 'icon.svg'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok && (r.type === 'basic' || /\.mpeg$/.test(e.request.url))) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); }
    return r;
  })));
});
