// يخلي الموقع يشتغل من غير نت جوه المعرض: أول فتحة بتحفظ الخرايط والدور على الموبايل
const C = 'cibf27-v8';
const CORE = ['./', 'index.html', 'js/app.js', 'js/search.js', 'js/feedback.js', 'js/a11y.js', 'js/install.js', 'js/sw-register.js', 'data/halls.json', 'data/publishers.json', 'data/books-index.json', 'icon-192.png', 'manifest.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const mine = u.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!mine && !font) return;
  // النت الأول عشان الأسعار والبيانات تبقى محدّثة، ولو مفيش نت نستخدم النسخة المحفوظة
  e.respondWith(fetch(mine ? new Request(r, { cache: 'no-cache' }) : r).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : undefined))));
});
