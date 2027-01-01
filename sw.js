// يخلي الموقع يشتغل من غير نت جوه المعرض: أول فتحة بتحفظ الخرايط والدور على الموبايل
<<<<<<< HEAD
const C = 'cibf27-9c484db8', P = 'cibf27-prices';   // P: أسعار المتاجر المحمّلة للاستخدام من غير نت (ما بتتمسحش مع تحديث النسخة)
const CORE = ['./', 'index.html', 'fonts/cairo-arabic-400.woff2', 'fonts/cairo-arabic-600.woff2', 'fonts/cairo-arabic-700.woff2', 'fonts/cairo-arabic-800.woff2', 'fonts/cairo-latin-400.woff2', 'fonts/cairo-latin-600.woff2', 'fonts/cairo-latin-700.woff2', 'fonts/cairo-latin-800.woff2', 'js/frame.js', 'js/theme-early.js', 'js/app.js', 'js/meetpoint.js', 'js/planner.js', 'js/tools.js', 'js/print.js', 'js/a11y.js', 'js/simple.js', 'js/simple-early.js', 'css/simple.css', 'js/install.js', 'js/onboarding.js', 'js/sw-register.js', 'js/offline.js', 'js/search.js', 'js/suggest.js', 'js/feedback.js', 'js/delight.js', 'js/fun.js', 'js/assistant.js', 'js/hours.js', 'js/ui.js', 'data/fair-hours.json', 'js/family.js', 'js/awards.js', 'js/awards-plus.js', 'data/pub_awards.json', 'data/intl_authors.json', 'js/releases.js', 'js/pubbooks.js', 'js/newbooks.js', 'data/awards.json', 'data/new-releases.json', 'data/pub-books.json', 'data/goodreads.json', 'js/budget.js', 'js/wishroute.js', 'data/events.json', 'data/halls.json', 'data/publishers.json', 'data/books-index.json', 'icon-192.png', 'manifest.json'];
=======
const C = 'cibf27-b4bacc56', P = 'cibf27-prices';   // P: أسعار المتاجر المحمّلة للاستخدام من غير نت (ما بتتمسحش مع تحديث النسخة)
const CORE = ['./', 'index.html', 'fonts/cairo-arabic-400.woff2', 'fonts/cairo-arabic-600.woff2', 'fonts/cairo-arabic-700.woff2', 'fonts/cairo-arabic-800.woff2', 'fonts/cairo-latin-400.woff2', 'fonts/cairo-latin-600.woff2', 'fonts/cairo-latin-700.woff2', 'fonts/cairo-latin-800.woff2', 'js/frame.js', 'js/theme-early.js', 'js/app.js', 'js/meetpoint.js', 'js/planner.js', 'js/tools.js', 'js/print.js', 'js/a11y.js', 'js/simple.js', 'js/simple-early.js', 'css/simple.css', 'js/install.js', 'js/onboarding.js', 'js/sw-register.js', 'js/offline.js', 'js/search.js', 'js/suggest.js', 'js/feedback.js', 'js/delight.js', 'js/fun.js', 'js/assistant.js', 'js/hours.js', 'js/ui.js', 'data/fair-hours.json', 'js/family.js', 'js/awards.js', 'js/awards-plus.js', 'js/awards-more.js', 'data/pub_awards.json', 'data/intl_authors.json', 'js/releases.js', 'js/pubbooks.js', 'js/newbooks.js', 'data/awards.json', 'data/new-releases.json', 'data/pub-books.json', 'data/goodreads.json', 'js/budget.js', 'js/wishroute.js', 'data/events.json', 'data/halls.json', 'data/publishers.json', 'data/books-index.json', 'icon-192.png', 'manifest.json'];
>>>>>>> b77a7a6 (كتب الجوايز: 🔥 في المنافسة دلوقتي (الشيخ زايد 2027 والبوكر 2027 وساويرس 22)، وندوات كتّاب الجوايز، وفلتر بالقاعة وقسم في صفحة القاعة، وكتب أطفال فايزة في ركن الأسرة، وردود المساعد عن الجوايز، وطباعة القايمة بالقاعة، ودور نشر 126 عمل زيادة، و555 كتاب جوايز في قايمة جودريدز)
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== P).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const mine = u.origin === location.origin;
  if (!mine) return;
  // النت الأول عشان الأسعار والبيانات تبقى محدّثة. لو النت بطيء (أكتر من 5 ثواني) أو مقطوع نستخدم النسخة المحفوظة
  const cached = () => caches.match(r, { ignoreSearch: true });
  const net = fetch(new Request(r, { cache: 'no-cache' })).then(res => {
    if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(/\/data\/books\//.test(u.pathname) ? P : C).then(c => c.put(r, cp)); }
    return res; });
  const slow = new Promise(res => setTimeout(() => res(null), 5000));
  e.respondWith(Promise.race([net, slow]).then(res => res || cached().then(m => m || net))
    .catch(() => cached().then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : undefined))));
});
