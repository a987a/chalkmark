// Keeps a copy of Chalkmark on the phone so it opens with no signal.
// Built by scripts/finish-web.mjs, which fills in VERSION and FILES. A new VERSION makes the phone fetch the new app.
// This only stores the app itself. Your log lives in the browser's storage and is never touched here.
const VERSION = '__VERSION__';
const FILES = __FILES__;
const BASE = new URL('./', self.location).pathname;
const CACHE = 'chalkmark-app-' + VERSION;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => BASE + f))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('chalkmark-app-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // Newest app when online; the saved copy when offline or after 4 s of bad gym signal.
    e.respondWith(
      withTimeout(fetch(BASE, { cache: 'no-cache' }), 4000)
        .then(r => (r.ok ? r : Promise.reject(new Error(r.status))))
        .catch(() => caches.match(BASE).then(hit => hit || fetch(req))),
    );
    return;
  }
  // Everything else has a content hash in its name, so a saved copy is always right.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
