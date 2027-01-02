const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HC=['','#0b6b7b','#7a4fb0','#9a5f0c','#287a40','#b83262','#3b64c4'];   // ألوان القاعات: كلها بتباين ٤٫٥:١ على الأقل مع النص الأبيض
const HALLNOTE={1:'دور مصرية كبرى وأكاديمي',2:'دور مصرية وعربية وكتب أجنبية',3:'ناشرين عرب (لبنان، سوريا، الخليج…) وجناح ضيف الشرف',4:'الأزهر ودور التراث والكتب الدينية',5:'كتب الأطفال والنشء',6:'دور نشر مصرية جديدة'};
const KIDS_NAME=/طفل|أطفال|اطفال|الصغير|الصغار|صغار|براعم|ناشئ|النشء|حكاي|حدوت|حواديت|قصص/;   // «وما شابهها»
const TAGI={lit:'📖',kids:'🧸',rel:'🕌',acad:'🎓',thought:'💭',trans:'🔁',foreign:'🌍',selfdev:'🌱',sci:'🔬',art:'🎨',gen:'📚',arab:'🏙️',gov:'🏛️'};   // المجالات: الدار بتعرّف نفسها بيها (tools/build_fields.py)، والباقي «مجالات عامة»
const store={get(k,d){try{const v=localStorage.getItem('cibf27_'+k);return v?JSON.parse(v):d}catch(_){return d}},set(k,v){try{localStorage.setItem('cibf27_'+k,JSON.stringify(v))}catch(_){}}};
// توحيد الحروف للبحث (التشكيل، الهمزات، ى/ي، ة/ه، الأرقام العربي، الرموز ← مسافة). نفس نتيجة الطريقة القديمة بالظبط (١٠ regex)، بس في لفة واحدة
const norm=(()=>{
  // نفس نتيجة النسخة القديمة (١٠ regex) بس في لفة واحدة على النص: جدول لكل حرف بيتحسب مرة واحدة، والنتيجة بتتبني في مصفوفة أرقام
  const T=new Int32Array(65536).fill(-2);             // -2: لسه مااتحسبش، -1: يتشال، 0: مسافة، غير كده: كود الحرف بعد التوحيد
  const MAP={0x623:0x627,0x625:0x627,0x622:0x627,0x671:0x627,0x649:0x64A,0x629:0x647,0x624:0x648,0x626:0x64A};
  const LN=/[\p{L}\p{N}]/u,SP=/\s/;
  const cls=c=>{if((c>=0x64B&&c<=0x65F)||c===0x670||c===0x640)return -1;if(MAP[c])return MAP[c];if(c>=0x660&&c<=0x669)return 48+c-0x660;
    if(c>=0xD800&&c<=0xDFFF)return -3;const ch=String.fromCharCode(c);return SP.test(ch)?0:LN.test(ch)?c:0};
  let B=new Uint16Array(256);
  return s=>{s=String(s||'').toLowerCase();const L=s.length;if(B.length<L*2+2)B=new Uint16Array(L*2+2);let n=0,sp=false;
    for(let i=0;i<L;i++){const c=s.charCodeAt(i);let v=T[c];if(v===-2)v=T[c]=cls(c);
      if(v>0){if(sp&&n)B[n++]=32;sp=false;B[n++]=v;continue}
      if(v===0){sp=true;continue}if(v===-1)continue;
      const cp=s.codePointAt(i);if(cp>0xFFFF){i++;if(LN.test(String.fromCodePoint(cp))){if(sp&&n)B[n++]=32;sp=false;B[n++]=s.charCodeAt(i-1);B[n++]=s.charCodeAt(i)}else sp=true}else sp=true}   // حروف برا BMP (إيموجي وغيرها)
    let o='';for(let k=0;k<n;k+=4096)o+=String.fromCharCode.apply(null,B.subarray(k,Math.min(n,k+4096)));return o}})();
// عدد + معدود بالقواعد الصحيحة: 1 مفرد، 2 مثنى، 3–10 جمع، 11–99 تمييز منصوب، 100+ مفرد مجرور
const WD={book:['كتاب واحد','كتابان','كتب','كتاباً','كتاب'],dar:['دار واحدة','داران','دور','داراً','دار'],stop:['محطة واحدة','محطتان','محطات','محطةً','محطة'],site:['موقع واحد','موقعان','مواقع','موقعاً','موقع'],opt:['خيار آخر','خياران آخران','خيارات أخرى','خياراً آخر','خيار آخر']};
function cn(n,k){const w=WD[k],f=n.toLocaleString('ar-EG');if(n===0)return 'لا '+(k==='book'?'كتب':k==='dar'?'دور':k==='stop'?'محطات':k==='site'?'مواقع':'خيارات أخرى');
  if(n===1)return w[0];if(n===2)return w[1];const r=n%100;
  return f+' '+(r>=3&&r<=10?w[2]:r>=11?w[3]:w[4])}
const toast=m=>{const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast._);toast._=setTimeout(()=>t.classList.remove('on'),1800)};

let BIDX=null,booksReady=false,booksP=null,PUBMAP={};
let SHOPSET=new Set();   // الدور اللي ليها متجر إلكتروني (سلة ودفع) — من scraper/stores.json
fetch('scraper/stores.json').then(r=>r.ok?r.json():[]).then(a=>{SHOPSET=new Set(a.filter(x=>x.shop).map(x=>x.id));if(typeof renderChips==='function'&&STORES.length&&!storeSel)try{renderChips()}catch(_){}}).catch(()=>{});
let PUBS=[],BYID={},HALLS=null,TAGS={},BOOKS=[],STORES=[],GEN=null,GROUPS=new Map(),CATALOG=[],CGROUPS=new Map();
let wish=store.get('wish',[]); // [{k,t,a}]
let tour=store.get('tour',[]);         // ids
const TOUR_TAGS=['lit','kids','rel','trans','arab','gov'];   // المجالات اللي بتظهر في «جولتي»
let interests=store.get('interests',[]).filter(t=>TOUR_TAGS.includes(t));

/* ---------------- data ---------------- */
async function load(){
  const [p,h,b]=await Promise.all([fetch('data/publishers.json').then(r=>r.json()),fetch('data/halls.json').then(r=>r.json()),fetch('data/books-index.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>null)]);
  PUBS=p; HALLS=h; TAGS=h.tags; PUBS.forEach(x=>{const t0=x.tags||[],k=x.name!=='Kids Area'&&(x.hall===5||KIDS_NAME.test(x.name));x.tags=k?(t0.includes('kids')?t0:[...t0,'kids']):t0.filter(t=>t!=='kids')});   // مجال «أطفال» = قاعة الطفل (5) + الدور اللي اسمها فيه طفل وما شابهها
  PUBS.forEach(x=>{BYID[x.id]=x;x._n=norm(x.name+' '+(x.alt||''))});   // alt = الصيغة الصحيحة لو اسم الهيئة فيه خطأ إملائي، عشان البحث يلاقي الاتنين
  if(b){BIDX=b;setBooks({stores:b.stores,generated:b.generated,rates:b.rates,books:[]},false)}else{BIDX=null;setBooks({books:[],stores:[]},false)}
  try{localStorage.removeItem('cibf27_books')}catch(_){}
  tour=tour.filter(id=>BYID[id]);
}
/* الأسعار بتتحمّل أول ما حد يفتحها بس (ملف لكل متجر)، فالصفحة الرئيسية تفتح فوري */
// ملف متجر بالشكل الجديد (scraper/books_fmt.py): {v:2,s,base,d,k:[أسماء الحقول],r:[[صف لكل كتاب]]} ← نفس الكتب زي الشكل القديم (قايمة)
function unpackBooks(id,j){
  if(Array.isArray(j))return j;
  if(!j||!Array.isArray(j.r))return [];
  const K=j.k||[],base=j.base||'',d0=j.d,s=j.s||id,n=K.length,out=new Array(j.r.length);
  for(let i=0;i<j.r.length;i++){const r=j.r[i],o={s};for(let c=0;c<n&&c<r.length;c++){const v=r[c];if(v!==null)o[K[c]]=v}
    if(typeof o.u==='string'&&o.u.charCodeAt(0)===47)o.u=base+o.u;if(d0&&o.d===undefined)o.d=d0;out[i]=o}
  return out;
}
function ensureBooks(){
  if(booksReady)return Promise.resolve();
  if(booksP)return booksP;
  const ids=BIDX&&BIDX.counts?Object.keys(BIDX.counts):[];
  const get=BIDX?Promise.all(ids.map(id=>fetch('data/books/'+id+'.json').then(r=>r.ok?r.json():[]).then(j=>unpackBooks(id,j)).catch(()=>[]))).then(a=>[].concat(...a))
    :fetch('data/books.json').then(r=>r.json()).then(d=>d.books||[]);
  booksP=Promise.all([get,fetch('data/pubmap.json').then(r=>r.ok?r.json():{}).catch(()=>({}))]).then(([all,pm])=>{PUBMAP=pm||{};setBooks({stores:STORES.length?undefined:(BIDX&&BIDX.stores),generated:BIDX&&BIDX.generated,rates:BIDX&&BIDX.rates,books:all},false);booksReady=true}).catch(()=>{booksReady=true;toast('الأسعار ماتحمّلتش. اتأكد من النت وجرّب تاني')});
  return booksP;
}
function setBooks(d,persist){
  // بنعرض بس المتاجر المربوطة بدار عندها جناح فعلي في المعرض، وأي موقع تاني بيتشال
  const fairNames=new Set(PUBS.filter(x=>!x.zone).map(x=>x.name));
  STORES=(d.stores||STORES).filter(st=>(st.publishers||[]).some(n=>fairNames.has(n)));
  const okStore=new Set(STORES.map(st=>st.id));
  const MIXED=new Set(['diwan']);   // متاجر بتبيع قرطاسية وألعاب مع الكتب
  const NONBOOK=/\b(pens?|pencils?|ballpoint|rollerball|gel ink|markers?|highlighters?|erasers?|sharpeners?|envelopes?|tote bags?|backpacks?|mugs?|puzzles?|jigsaw|lego|toys?|stickers?|coasters?|candles?|lamps?|staplers?|scissors|glue|crayons?|craft kit|board game|playing cards?|pouch|pencil case|keychain|magnets?|mousepad|rulers?|folders?|binders?|tarot|oracle|stationery|gsm|lined|dotted|greeting cards?|bag|sketchbook|gift box|year gift|gift voucher|voucher|card game|sticky notes?|wet wipes|wipes|pcs|pdq|wind[- ]?up|inflatable|jenga|tower game|monitor|journal(?:ing)? notes?|journaling|sheets?|bubble|labubu plush|plush|figure|figurine|stamp|stamps|slime|clay|playdough|beads|bracelet|necklace|earrings?|socks?|t-?shirt|hoodie|cap|umbrella|bottle|lunch box|water bottle|pillow|blanket|poster|frame|clock|calendar|hat|scarf|gloves|ages? \d+\+?|\d+\+ ages?|playset|p\/b car|alloy|to do 20\d\d|bookmark|machine|console|drawing board|rolling|wired|projection|robotic|flying catcher|\bcars?\b|trucks?|balls?\b)\b|\(\s*(?=[A-Z0-9\/-]*[-A-Z])[A-Z0-9\/-]*\d[A-Z0-9\/-]*\s*\)|\d+\s*[x×*]\s*\d+\s*(cm|mm)|\bpieces?\b|\b(diary|planner|agenda|notebook|journal)\b.*\b(20\d\d|a[3-6]|\d+\s*pages?|hardcover|softcover|cm)\b|\b(20\d\d|a[3-6])\b.*\b(diary|planner|agenda|notebook|journal)\b/i;
  const SAYSBOOK=/\b(books?|novel|stories|story|cookbook|handbook)\b/i;
  const notBook=x=>MIXED.has(x.s)&&NONBOOK.test(x.t)&&!SAYSBOOK.test(x.t);
  const ALLB=(d.books||[]).filter(x=>x&&x.t&&(x.m||/^https:\/\//.test(x.u))&&okStore.has(x.s)&&!notBook(x));
  BOOKS=ALLB.filter(x=>x.p!=null&&x.p>0&&x.st!==false);   // الكتب اللي ليها سعر ومتوفرة: دي اللي في الأسعار والأرخص والميزانية والعجلة
  CATALOG=ALLB.filter(x=>!(x.p!=null&&x.p>0)||x.st===false);   // من غير سعر أو نافدة: بتظهر في البحث وكتب المتجر بس، وجنبها «السعر غير متاح» أو «غير متوفر حاليًا»
  GEN=d.generated||null;
  // كل الأسعار بالجنيه: أي سعر بعملة تانية بيتحوّل بسعر الصرف (من آخر تحديث، أو تقريبي لو مش موجود)
  const R=Object.assign({},FX0,d.rates||{});
  const toEGP=x=>{let c=(x.c||'EGP').toUpperCase().replace(/[^A-Z]/g,'');if(c==='LE'||c==='EGP'||c==='EGYPT')c='EGP';if(c==='EGP'){x.c='EGP';return true}const r=R[c];if(!r)return false;
    x.c0=c;x.p0=x.p;x.p=Math.round(x.p*r);if(x.o)x.o=Math.round(x.o*r);x.c='EGP~';return true};
  BOOKS=BOOKS.filter(toEGP);
  CATALOG.forEach(x=>{if(x.p!=null&&x.p>0&&!toEGP(x)){x.p=null;x.o=null}});   // نافد بعملة مالهاش سعر صرف: بيفضل من غير سعر
  // norm(عنوان+' '+مؤلف) = norm(عنوان) + ' ' + norm(مؤلف)، فالعنوان بيتحسب مرة واحدة، والمؤلفين المتكررين من الذاكرة
  const AUN=new Map(),aun=a=>{if(!a)return '';let v=AUN.get(a);if(v===undefined){v=norm(a);AUN.set(a,v)}return v};
  const prep=x=>{const nt=norm(x.t),na=aun(x.a);x._n=nt&&na?nt+' '+na:nt||na;const t=String(x.t);x._k=kFix(/[(\[]/.test(t)?norm(t.replace(/\(.*?\)|\[.*?\]/g,'')):nt)};
  BOOKS.forEach(prep);CATALOG.forEach(prep);
  CGROUPS=new Map(); CATALOG.forEach(b=>{const g=CGROUPS.get(b._k);g?g.push(b):CGROUPS.set(b._k,[b])});   // دورة واحدة في الجدول بدل ٣
  GROUPS=new Map(); BOOKS.forEach(b=>{const g=GROUPS.get(b._k);g?g.push(b):GROUPS.set(b._k,[b])});
  migrateKeys();
  STORES.forEach(st=>{const n=new Set(st.publishers||[]);STORE_TAGS[st.id]=new Set(PUBS.filter(p=>!p.zone&&n.has(p.name)).flatMap(p=>p.tags||[]))});
}
// «الحب و الخوف» و«الحب والخوف» نفس الكتاب: حرف العطف بيتلزق في اللي بعده في مفتاح الكتاب
const kFix=k=>k.replace(/ و (?=\S)/g,' و');
// قوايم اتحفظت بالمفتاح القديم (فيه «و » منفصلة) بتتنقل للمفتاح الجديد من غير ما تضيع، وبتتشال التكرارات
function migrateKeys(){
  const skip=k=>/^(nr|pb):/.test(k),fix=k=>skip(k)?k:kFix(k);
  let ch=false;
  const seen=new Set(),w2=[];
  for(const w of wish){const k=fix(w.k);if(k!==w.k)ch=true;if(seen.has(k)){ch=true;continue}seen.add(k);w2.push(k===w.k?w:Object.assign({},w,{k}))}
  if(ch){wish=w2;saveWish()}
  const b=store.get('bought',[]);if(Array.isArray(b)){const b2=[...new Set(b.map(fix))];if(b2.length!==b.length||b2.some((k,i)=>k!==b[i]))store.set('bought',b2)}
}
const storeOf=id=>STORES.find(s=>s.id===id)||{id,name:id,base:''};
const storeStands=id=>{const n=new Set(storeOf(id).publishers||[]);return PUBS.filter(p=>!p.zone&&n.has(p.name))};
const pubStores=p=>STORES.filter(s=>(s.publishers||[]).includes(p.name));
const ar=p=>p.area?p.area+' م²':(p.zone?'جهة رسمية':'');
const standPubs=(h,code)=>PUBS.filter(p=>p.hall===h&&p.stand===code);

/* ---------------- router ---------------- */
let curView='home';
function go(h){location.hash=h}
const NEEDS_BOOKS=/^(prices|mybooks|week|pub-\d+)$/;
function route(){
  let h;try{h=decodeURIComponent(location.hash.slice(1))||'home'}catch(_){h='home'}
  let m;
  if(NEEDS_BOOKS.test(h)&&!booksReady){
    const bl=$('bload');bl.classList.add('on');
    ensureBooks().then(()=>{bl.classList.remove('on');route()});
    return;
  }
  if(h!=='home'&&/^(hall-[1-6](-[A-Z]\d{1,3})?|pub-\d+|tour|prices|mybooks)$/.test(h))store.set('last',h);
  closeSheet(); try{$('leave').open&&$('leave').close()}catch(_){}
  if((m=h.match(/^hall-([1-6])(?:-([A-Z]\d{1,3}))?$/))) {show('hall');openHall(+m[1],m[2]||null);return}
  if((m=h.match(/^pub-(\d+)$/))&&BYID[m[1]]) {show('pub');renderPub(BYID[m[1]]);return}
  if((m=h.match(/^go-([1-6])-([A-Z]\d{1,3})(?:-([A-Z]\d{1,3}|d\d{1,2}))?$/))&&typeof openWay==='function'){show('hall');openWay(+m[1],m[2],m[3]);return}   // 🧭 وصّلني (wayfind.js)
  if((m=h.match(/^tag-([a-z]+)$/))) {show('list');renderList(m[1]);return}
  if((m=h.match(/^t-([\d.]+)$/))){importTour(m[1]);return}
  if(h==='family'&&typeof renderFamily==='function'){show('family');renderFamily();return}
  if(h==='awards'&&typeof renderAwards==='function'){show('awards');renderAwards();return}
  if(h==='new'&&typeof renderNew==='function'){show('new');renderNew();return}
  if(h==='world'&&typeof renderWorld==='function'){show('world');renderWorld();return}
  if(h==='week'&&typeof renderWeek==='function'){show('week');renderWeek();return}
  if(h==='events'){show('events');renderEvents();return}
  if(['home','halls','tour','prices','list','info','mybooks'].includes(h)){show(h); if(h==='mybooks')renderWish(); if(h==='tour')renderTour(); if(h==='prices')renderPrices(); if(h==='list')renderList(''); return}
  show('home');
}
function show(v){
  curView=v; document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('.nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.go===v||(v==='hall'&&b.dataset.go==='halls')));
  scrollTo(0,0);
  try{a11yShown(v)}catch(_){}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){go(b.dataset.go)}});
$('brand').onclick=()=>go('home');

/* ---------------- extras: countdown, share tour, events, author ---------------- */
const FAIR_START=new Date('2027-01-20T10:00:00+02:00'), FAIR_END=new Date('2027-02-02T22:00:00+02:00');
function renderCountdown(){
  const el=$('cdown'); if(!el) return; const now=new Date();
  let t;
  if(now<FAIR_START){const d=Math.ceil((FAIR_START-now)/864e5);t=`⏳ باقي <b>${d.toLocaleString('ar-EG')}</b> ${d===1?'يوم':d<=10?'أيام':'يوم'} على افتتاح المعرض`}
  else if(now<=FAIR_END){const d=Math.floor((now-FAIR_START)/864e5)+1,left=Math.ceil((FAIR_END-now)/864e5);t=`🎉 المعرض شغال دلوقتي · اليوم ${d.toLocaleString('ar-EG')} من ١٤ · باقي ${left.toLocaleString('ar-EG')} يوم`}
  else t='📚 المعرض خلص. نشوفك في الدورة الجاية!';
  el.innerHTML=`${t} <button class="ic" data-go="info">🚌 إزاي أروح</button>`;
}
// مشاركة الجولة كرابط: #t-51.52.60
function tourLink(){return location.origin+location.pathname.replace(/[^/]*$/,'')+'tour.html?t='+tourOrdered().map(t=>t.p.id).join('.')}
function importTour(str){
  const ids=[...new Set(str.split('.').map(Number).filter(id=>BYID[id]))];
  history.replaceState(null,'','#tour');
  if(!ids.length){go('tour');return}
  const same=ids.length===tour.length&&ids.every(id=>tour.includes(id));
  if(!same&&(!tour.length||confirm(`صاحبك بعتلك جولة فيها ${ids.length} دار. تحب تحطها مكان جولتك (${tour.length} دار)؟\n\nلو دوست «إلغاء» هتتضاف على جولتك.`))) tour=ids;
  else if(!same) ids.forEach(id=>{if(!tour.includes(id))tour.push(id)});
  saveTour(); show('tour'); renderTour(); toast('الجولة اتحمّلت ✓');
}
document.addEventListener('click',async e=>{
  if(!e.target.closest('#tour-link')) return;
  if(!tour.length){toast('ضيف دور لجولتك الأول');return}
  const u=tourLink();
  if(navigator.share){try{await navigator.share({title:'جولتي في معرض الكتاب',text:'دي جولتي في معرض القاهرة للكتاب 2027 🧭',url:u});return}catch(_){}}
  try{await navigator.clipboard.writeText(u);toast('اتنسخ الرابط ✓ ابعته لصحابك')}catch(_){prompt('انسخ الرابط ده:',u)}
});
// كتب كاتب معين
document.addEventListener('click',e=>{const b=e.target.closest('[data-author]');if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.author;
  const run=()=>{$('pq').value=a;searchBooks(a);const r=$('pres');if(r&&r.scrollIntoView)r.scrollIntoView({behavior:'smooth',block:'start'})};
  if(curView!=='prices'){go('prices');setTimeout(run,350)}else run()});
// الفعاليات
let EVENTS=null,evDay=null,myEv=store.get('myev',[]);
function renderEvents(){
  const el=$('ev-list');
  if(!EVENTS){el.innerHTML='<div class="empty">بيحمّل…</div>';fetch('data/events.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>{EVENTS=d;renderEvents()}).catch(()=>{EVENTS={events:[]};renderEvents()});return}
  const evs=EVENTS.events||[];
  if(!evs.length){$('ev-days').innerHTML='';el.innerHTML=`<div class="empty">📅 برنامج ندوات وفعاليات دورة 2027 لسه ما اتنشرش.<br>الهيئة بتعلنه قبل الافتتاح بأيام، وأول ما يتنشر هيظهر هنا بالمواعيد والأماكن.</div>`;return}
  const days=[...new Set(evs.map(x=>x.day))].sort(); if(!evDay||(evDay!=='mine'&&!days.includes(evDay))) evDay=days.find(d=>d>=new Date().toISOString().slice(0,10))||days[0];
  const fd=d=>new Date(d+'T12:00:00').toLocaleDateString('ar-EG',{weekday:'short',day:'numeric',month:'short'});
  $('ev-days').innerHTML=days.map(d=>`<button data-evd="${d}" aria-pressed="${evDay===d}">${fd(d)}</button>`).join('')+`<button data-evd="mine" aria-pressed="${evDay==='mine'}">⭐ فعالياتي (${myEv.length})</button>`;
  const list=evs.filter(x=>evDay==='mine'?myEv.includes(x.id):x.day===evDay).sort((a,b)=>(a.day+a.time).localeCompare(b.day+b.time));
  el.innerHTML=list.length?list.map(x=>`<div class="row"><div class="grow"><b>${esc(x.title)}</b><span class="sm">${evDay==='mine'?fd(x.day)+' · ':''}${esc(x.time||'')}${x.place?' · '+esc(x.place):''}${x.people?'<br>'+esc(x.people):''}</span></div><button class="ic${myEv.includes(x.id)?' on':''}" data-ev="${esc(x.id)}">${myEv.includes(x.id)?'⭐ محفوظة':'☆ احفظ'}</button></div>`).join(''):'<div class="empty">مفيش فعاليات هنا.</div>';
  if(EVENTS.source) el.innerHTML+=`<p class="note">المصدر: ${esc(EVENTS.source)}</p>`;
}
document.addEventListener('click',e=>{const d=e.target.closest('[data-evd]');if(d){evDay=d.dataset.evd;renderEvents();return}
  const b=e.target.closest('[data-ev]');if(!b)return;const id=b.dataset.ev;myEv=myEv.includes(id)?myEv.filter(x=>x!==id):[...myEv,id];store.set('myev',myEv);renderEvents()});

/* ---------------- home & halls ---------------- */
function hallBox(h){
  const n=PUBS.filter(p=>p.hall===h).length;
  return `<button class="hbox" style="background:${HC[h]}" data-go="hall-${h}"><span class="c">${cn(n,'dar')}</span><div class="l">قاعة</div><div class="n">${h}</div><div class="k">${HALLNOTE[h]}</div></button>`;
}
function renderResume(){
  const el=$('resume');if(!el)return;el.textContent='';
  const h=store.get('last',null);let m,label='';
  if(typeof h!=='string')return;
  if((m=h.match(/^hall-([1-6])(?:-([A-Z]\d{1,3}))?$/)))label='قاعة '+m[1]+(m[2]?' · جناح '+m[2]:'');
  else if((m=h.match(/^pub-(\d+)$/))&&BYID[m[1]])label=BYID[m[1]].name;
  else if(h==='tour')label='جولتي';else if(h==='prices')label='الكتب وأسعارها';else if(h==='mybooks')label='قائمتي';
  if(!label)return;
  const b=document.createElement('button');b.className='btn g';b.style.cssText='width:100%;margin:0 0 12px';b.textContent='↩ كمّل من حيث وقفت: '+label;b.onclick=()=>go(h);el.appendChild(b);
}
function renderHome(){
  renderResume(); renderCountdown();
  $('info-halls').innerHTML=[1,2,3,4,5,6].map(h=>`<button data-go="hall-${h}" style="background:${HC[h]}">${h}</button>`).join('');
  const PUBN=new Set(PUBS.filter(x=>x.name&&!x.zone).map(x=>x.name+'|'+(x.country||''))).size;   // دور بأسماء مختلفة (من غير الأجنحة اللي اسمها مش واضح في الخريطة)
  $('cnt-pubs').textContent=PUBN+' دار نشر';
  $('cnt-pubs2').textContent=PUBN+' دار نشر في القاعات الست · تصفّحها وفلترها بالمجال';
  const g=[1,2,3,4,5,6].map(hallBox).join(''); $('home-halls').innerHTML=g; $('halls-grid').innerHTML=g;
  $('home-tags').innerHTML=Object.entries(TAGS).map(([k,v])=>`<button class="tag" data-go="tag-${k}">${TAGI[k]} ${v}</button>`).join('');
}

/* ---------------- map ---------------- */
let H=1,selCode=null,letter=null;
const st={s:1,x:0,y:0};
const mb=$('mb'),stage=$('stage');
function bw(){return mb.clientWidth} function bh(){return mb.clientHeight}
function VB(h){h=h??H;const v=HALLS.vb[h],p=((HALLS.doors||{})[h]||[]).length?26:6;return[v[0]-p,v[1]-p,v[2]+2*p,v[3]+2*p]}
function imgW(){return VB()[2]} function imgH(){return VB()[3]}
let ZC='';
function apply(){
  const W=bw(),Hh=bh(),sw=W*st.s,sh=W*imgH()/imgW()*st.s;
  st.x=sw<=W?0:Math.min(0,Math.max(st.x,W-sw)); st.y=sh<=Hh?(Hh-sh)/2:Math.min(0,Math.max(st.y,Hh-sh));
  stage.style.width=W+'px'; stage.style.transform=`translate(${st.x}px,${st.y}px) scale(${st.s})`;
  // الاسم بيظهر بس لما يبقى مقروء (٨ بكسل على الأقل على الشاشة)، وقبلها رقم الجناح لوحده بخط كبير
  const ms=$('msvg');if(ms){const vb=ms.viewBox.baseVal,r=ms.getBoundingClientRect(),k=vb&&vb.width&&r.width?r.width/vb.width:st.s;   // بكسل لكل وحدة بعد الزوم
    ms.classList.toggle('hn1',2.2*k<8);ms.classList.toggle('hn2',3*k<8);ms.classList.toggle('hn3',4*k<8)}
  const eff=st.s*W/imgW(), z=eff>=2.2?'z3':eff>=1.15?'z2':'z1';
  if(z!==ZC){const sv=$('msvg');sv.classList.remove('z1','z2','z3');sv.classList.add(z);ZC=z}
}
function zoomAt(f,cx,cy){const n=Math.min(8,Math.max(1,st.s*f)),k=n/st.s;st.x=cx-(cx-st.x)*k;st.y=cy-(cy-st.y)*k;st.s=n;apply()}
function fit(full){const W=bw();if(!full&&W<600){st.s=2.3;st.x=W-W*2.3;st.y=0}else{st.s=1;st.x=0;st.y=0}apply()}
function bbox(polys){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;polys.forEach(p=>p.forEach(([x,y])=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}));return[x0,y0,x1,y1]}
function focus(polys,zoom){
  const [x0,y0,x1,y1]=bbox(polys),W=bw(),Hh=bh(),k=W/imgW(),[vx,vy]=VB();
  st.s=zoom||Math.min(5,Math.max(2.6,W*0.4/((x1-x0)*k)));
  st.x=W/2-(((x0+x1)/2-vx)*k)*st.s; st.y=Hh/2-(((y0+y1)/2-vy)*k)*st.s; apply();
}
function centroid(polys){const [x0,y0,x1,y1]=bbox(polys);return[(x0+x1)/2,(y0+y1)/2]}
const lum=hex=>{const n=parseInt(hex.slice(1),16);return(0.299*(n>>16)+0.587*(n>>8&255)+0.114*(n&255))/255};
const shortName=n=>n.replace(/\s*\((?:[^()]*)\)\s*$/,'').replace(/\s+(?:لل|ل)(?:طباعة|طبع|نشر|توزيع|ترجمة)(?:\s*(?:و\s*)?(?:ال)?(?:طباعة|طبع|نشر|توزيع|ترجمة|التسويق))*\s*$/,'').replace(/\s*-\s*$/,'').trim()||n;
function wrap(t,cpl,maxL){const w=t.split(' '),L=[];let c='';for(const x of w){if((c+' '+x).trim().length<=cpl)c=(c+' '+x).trim();else{if(c)L.push(c);c=x}}if(c)L.push(c);if(L.length>maxL){L.length=maxL;L[maxL-1]=L[maxL-1].slice(0,Math.max(1,cpl-1))+'…'}return L.map(l=>l.length>cpl?l.slice(0,cpl-1)+'…':l)}
function standSVG(h,code,cls,withText){
  const polys=HALLS.stands[h][code],fill=(HALLS.colors[h]||{})[code]||'#d2d3d5',ps=standPubs(h,code);
  let g=`<g class="st ${cls}" data-code="${code}">`+polys.map(p=>`<polygon points="${p.map(q=>q.join(',')).join(' ')}" fill="${fill}"/>`).join('');
  if(withText){
    // label inside the largest piece
    const big=polys.map(p=>bbox([p])).sort((a,b)=>(b[2]-b[0])*(b[3]-b[1])-(a[2]-a[0])*(a[3]-a[1]))[0];
    let [x0,y0,x1,y1]=big,w=x1-x0,hh=y1-y0,cx=(x0+x1)/2,cy=(y0+y1)/2,rot=hh>w*1.6;
    if(rot)[w,hh]=[hh,w];
    const ink=lum(fill)>0.55?'#1b2327':'#fff';
    const fs=Math.max(3,Math.min(hh*0.4,w/(code.length*0.62),8));
    const nm=ps.length?ps[0].name+(ps.length>1?` +${ps.length-1}`:''):'';   // الاسم كامل زي ما هو مكتوب في جداول الهيئة، بدون اختصار
    // بنصغّر الخط لحد ما الاسم كله يتحط في الجناح، ولو مفيش مكان بنقطعه في آخر حاجة
    let nf=Math.max(2.2,Math.min(fs*0.62,4.2)),cpl,maxL,lines=[];
    if(nm){
      for(let f=nf;f>=1.5;f-=0.2){
        const c=Math.max(4,Math.floor(w*0.92/(f*0.52))),m=Math.max(0,Math.floor((hh-fs*1.25)/(f*1.18)));
        nf=f;cpl=c;maxL=m;
        if(m&&nm.split(' ').every(x=>x.length<=c)){const all=wrap(nm,c,99);if(all.length<=m){lines=all;break}}
      }
      if(!lines.length&&maxL)lines=wrap(nm,cpl,maxL);
    }
    const tot=fs+lines.length*nf*1.18, top=-tot/2;
    let t=`<text class="cd" y="${(top+fs*0.8).toFixed(1)}" font-size="${fs.toFixed(1)}" fill="${ink}">${code}</text>`;
    lines.forEach((l,i)=>t+=`<text class="nm" y="${(top+fs*1.05+nf*(i+0.95)*1.18).toFixed(1)}" font-size="${nf.toFixed(1)}" fill="${ink}">${esc(l)}</text>`);
    // من بعيد (زوم قليل) بيظهر رقم الجناح لوحده بخط أكبر في النص، والأسامي بتظهر لما تقرّب (.zo على الخريطة)
    const f0=Math.max(fs,Math.min(hh*0.62,w/(code.length*0.6),13));
    t+=`<text class="cd0" y="${(f0*0.35).toFixed(1)}" font-size="${f0.toFixed(1)}" fill="${ink}">${code}</text>`;
    g+=`<g class="lb nb${nf<2.6?1:nf<3.4?2:3}" transform="translate(${cx} ${cy})${rot?' rotate(-90)':''}">${t}</g>`;   // nb1..3: حجم خط الاسم، عشان نعرف من أنهي زوم يبقى مقروء
  }
  return g+'</g>';
}
const DOORK={door:'باب',entrance:'مدخل',loading:'باب تحميل'};
function doorsSVG(h){
  return ((HALLS.doors||{})[h]||[]).map(d=>{
    const v=d.side==='left'||d.side==='right',w=v?6:18,hh=v?18:6,lx=d.side==='left'?d.x-6:d.side==='right'?d.x+6:d.x,ly=d.side==='top'?d.y-7:d.side==='bottom'?d.y+8:d.y;
    return `<g class="door ${d.kind}"><rect x="${d.x-w/2}" y="${d.y-hh/2}" width="${w}" height="${hh}" rx="2"/><text x="${lx}" y="${ly}" ${v?`transform="rotate(${d.side==='left'?-90:90} ${lx} ${ly})"`:''}>🚪 ${DOORK[d.kind]||'باب'}</text></g>`}).join('');
}
function hallSVG(h,opt){
  const [vx,vy,vw,vh]=HALLS.vb[h];
  let s=`<rect class="floor" x="${vx}" y="${vy}" width="${vw}" height="${vh}" rx="10"/>`+doorsSVG(h);
  for(const [[x,y,w,hh],c] of (HALLS.extra[h]||[])) s+=`<rect class="xtra" x="${x}" y="${y}" width="${w}" height="${hh}" fill="${c}"/>`;
  for(const code in HALLS.stands[h]) s+=standSVG(h,code,opt.cls(code),opt.text);
  return s;
}
function drawMap(){
  const svg=$('msvg'),[vx,vy,vw,vh]=VB(); svg.setAttribute('viewBox',`${vx} ${vy} ${vw} ${vh}`);
  const tourCodes=new Map(tourOrdered().filter(t=>t.p.hall===H).map(t=>[t.p.stand,t.i]));
  let s=hallSVG(H,{text:true,cls:code=>(standPubs(H,code).length?'has':'')+(letter&&code[0]!==letter?' dim':'')+(tourCodes.has(code)?' tour':'')+(code===selCode?' sel':'')});
  const here=tourOrdered().filter(t=>t.p.hall===H);
  if(here.length){
    const pts=[entryPoint(H,here[0].p)].concat(here.map(t=>standCenter(H,t.p.stand)).filter(Boolean));
    const cur=TOUR_ON?tourOrdered()[stopIdx]:null,ci=cur&&cur.p.hall===H?here.findIndex(t=>t.i===cur.i):-1;
    s+=`<polyline class="route" points="${pts.map(p=>p.join(',')).join(' ')}"/>`;
    if(ci>=0){const a=pts[ci],b=pts[ci+1];s+=`<line class="leg" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" marker-end="url(#arw)"/><circle class="here" cx="${a[0]}" cy="${a[1]}" r="4"/>`}
  }
  for(const [code,i] of tourCodes){const S=HALLS.stands[H][code];if(!S)continue;const [x0,y0]=bbox(S),cur=TOUR_ON&&tourOrdered()[stopIdx];s+=`<g class="pin${cur&&cur.i===i?' now':''}"><circle cx="${x0+3}" cy="${y0+3}" r="5.5"/><text x="${x0+3}" y="${y0+3}">${i}</text></g>`}
  s='<defs><marker id="arw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#e8590c"/></marker></defs>'+s;
  svg.innerHTML=s; ZC='';
}
function openHall(h,code){
  const changed=h!==H||!$('msvg').innerHTML; H=h; selCode=code; if(changed) letter=null;
  $('hbar').innerHTML=[1,2,3,4,5,6].map(i=>`<button data-go="hall-${i}" aria-current="${i===h}" style="${i===h?'background:'+HC[i]:''}">قاعة ${i}</button>`).join('');
  const letters=[...new Set(Object.keys(HALLS.stands[h]).map(c=>c[0]))].sort();
  $('legend').innerHTML=`<button data-l="" aria-pressed="${!letter}">الكل</button>`+letters.map(l=>`<button data-l="${l}" aria-pressed="${letter===l}">${l}</button>`).join('');
  hideTip(); drawMap();
  requestAnimationFrame(()=>{ if(code&&HALLS.stands[h][code]){focus(HALLS.stands[h][code],TOUR_ON?2.2:undefined); if(!TOUR_ON) openStand(code)} else if(changed) fit(); else apply(); });
  renderTourNav();
  const list=PUBS.filter(p=>p.hall===h&&(!letter||p.stand[0]===letter)).sort(standSort);
  $('hall-list-t').textContent=`دور النشر في القاعة ${h} (${list.length})`;
  $('hall-list').innerHTML=list.map(pbox).join('');
}
$('legend').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;letter=b.dataset.l||null;openHall(H,null);history.replaceState(null,'','#hall-'+H)});
function standSort(a,b){return a.hall-b.hall||a.stand.charCodeAt(0)-b.stand.charCodeAt(0)||(+a.stand.slice(1))-(+b.stand.slice(1))||a.id-b.id}
function pbox(p){return `<button class="pbox${tour.includes(p.id)?' in':''}" data-pub="${p.id}"><span class="s">${p.stand}${p.hall!==H||curView!=='hall'?' · ق'+p.hall:''}</span><span class="nm">${esc(p.name)}</span>${p.country?`<span class="cy">${esc(p.country)}</span>`:''}</button>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pub]');if(b&&!e.target.closest('[data-add]'))go('pub-'+b.dataset.pub)});

/* hover tooltip */
const tip=$('tip');let hovG=null;
function hideTip(){tip.classList.remove('on');if(hovG){hovG.classList.remove('hov');hovG=null}}
function showTip(g,cx,cy){
  const code=g.dataset.code,ps=standPubs(H,code);
  if(hovG!==g){if(hovG)hovG.classList.remove('hov');hovG=g;g.classList.add('hov');
    tip.style.borderTopColor=(HALLS.colors[H]||{})[code]||'var(--acc)';
    tip.innerHTML=`<span class="c">${esc(code)}</span> · قاعة ${H}<br>`+(ps.length?ps.map(p=>`<b>${esc(p.name)}</b><br><span class="sm">${ar(p)}${p.country?' · '+esc(p.country):''}${p.note?' · ⚠️ '+esc(p.note):''}${tour.includes(p.id)?' · ✓ في جولتك':''}${p.links?' · 🌐':''}</span>`).join('<br>'):'<span class="sm">مفيش دار مسجلة</span>')+(ps.length?'<br><span class="sm">اضغط للتفاصيل</span>':'');}
  const r=mb.getBoundingClientRect();let x=cx-r.left+14,y=cy-r.top+14;
  tip.classList.add('on');const tw=tip.offsetWidth,th=tip.offsetHeight;
  if(x+tw>r.width-6)x=cx-r.left-tw-14; if(y+th>r.height-6)y=cy-r.top-th-14;
  tip.style.left=Math.max(6,x)+'px';tip.style.top=Math.max(6,y)+'px';
}
mb.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||e.buttons){return}
  const g=e.target.closest&&e.target.closest('.st'); if(g) showTip(g,e.clientX,e.clientY); else hideTip();
});
mb.addEventListener('pointerleave',hideTip);
mb.addEventListener('pointerdown',()=>{if(tip.classList.contains('on'))tip.classList.remove('on')},true);

/* pan / pinch / tap */
const ptr=new Map();let lastD=0,down=null,moved=false;
mb.addEventListener('pointerdown',e=>{if(e.target.closest('.ctrl'))return;mb.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);lastD=0;if(ptr.size===1){down=[e.clientX,e.clientY];moved=false}else moved=true});
let scrollMode=false;
$('zs').onclick=()=>{scrollMode=!scrollMode;mb.classList.toggle('scrollmode',scrollMode);$('zs').setAttribute('aria-pressed',scrollMode);toast(scrollMode?'وضع التمرير: اسحب لتنزّل الصفحة، واستخدم + و − للتكبير':'رجعنا لتحريك الخريطة بإصبع واحد')};
mb.addEventListener('pointermove',e=>{
  if(!ptr.has(e.pointerId))return; const p=ptr.get(e.pointerId),n=[e.clientX,e.clientY];
  if(ptr.size===1){ if(scrollMode&&e.pointerType==='touch')return; if(down&&Math.hypot(n[0]-down[0],n[1]-down[1])>6) moved=true; st.x+=n[0]-p[0];st.y+=n[1]-p[1];ptr.set(e.pointerId,n);apply(); }
  else if(ptr.size===2){ptr.set(e.pointerId,n);const [a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(lastD){const r=mb.getBoundingClientRect();zoomAt(d/lastD,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top)}lastD=d}
});
const up=e=>{
  if(!ptr.has(e.pointerId))return; ptr.delete(e.pointerId); lastD=0;
  if(ptr.size===0&&!moved&&down){ mb.releasePointerCapture?.(e.pointerId); const el=document.elementFromPoint(e.clientX,e.clientY); const pg=el&&el.closest&&el.closest('[data-code]'); if(pg) tapStand(pg.dataset.code); }
  if(ptr.size===0) down=null;
};
mb.addEventListener('pointerup',up); mb.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);down=null});
mb.addEventListener('wheel',e=>{e.preventDefault();const r=mb.getBoundingClientRect();zoomAt(e.deltaY<0?1.18:1/1.18,e.clientX-r.left,e.clientY-r.top)},{passive:false});
$('zi').onclick=()=>zoomAt(1.5,bw()/2,bh()/2); $('zo').onclick=()=>zoomAt(1/1.5,bw()/2,bh()/2); $('zr').onclick=()=>fit(true);
addEventListener('resize',()=>{if(curView==='hall')apply()});
function tapStand(code){selCode=code;drawMap();history.replaceState(null,'',`#hall-${H}-${code}`);openStand(code)}

/* ---------------- sheet ---------------- */
function openStand(code){
  code=/^[A-Z]\d{1,3}$/.test(String(code))?String(code):'';   // رمز الجناح حرف وأرقام بس
  const ps=standPubs(H,code);
  let h=`<h3>جناح <bdi dir="ltr">${esc(code)}</bdi> · قاعة ${H}</h3>`;
  if(!ps.length) h+=`<p class="sm">مفيش دار نشر مسجلة على الجناح ده في البيانات اللي عندنا.</p>`;
  else h+=ps.map(p=>`<div class="row"><div class="grow"><b>${esc(p.name)}</b><span class="sm">${ar(p)}${p.country?' · '+esc(p.country):''}${pubStores(p).length?' · 🛒 ليها متجر أونلاين':''}${p.note?'<br>⚠️ '+esc(p.note):''}</span></div><button class="ic${tour.includes(p.id)?' on':''}" data-add="${p.id}">${tour.includes(p.id)?'✓ في جولتي':'+ جولتي'}</button><button class="ic" data-go="pub-${p.id}">تفاصيل</button></div>${(p.links&&(p.links.web||p.links.fb||p.links.ig))?`<div class="btns" style="margin:-4px 0 8px">${linkBtns(p,true)}</div>`:''}`).join('');
  h+=nearbyHTML(H,code);
  $('sheetc').innerHTML=h; $('sheet').classList.add('on'); $('scrim').classList.add('on');
}
// الدور اللي جنب الجناح ده (الأقرب على الخريطة)، واللي في مجالاتك بتتعلّم ⭐
function nearbyHTML(h,code){
  const c=standCenter(h,code); if(!c) return '';
  const k=(typeof mPerPx==='function'?mPerPx(h):0.5),out=[];
  for(const sc in HALLS.stands[h]){ if(sc===code) continue; const d=standCenter(h,sc); if(!d) continue;
    standPubs(h,sc).filter(p=>!p.zone).forEach(p=>out.push({p,m:Math.hypot(d[0]-c[0],d[1]-c[1])*k})) }
  out.sort((a,b)=>a.m-b.m); const near=out.slice(0,6);
  if(!near.length) return '';
  return `<div class="sec" style="margin-top:12px">📍 دور جنبك</div>`+near.map(({p,m})=>{const fav=interests.some(t=>(p.tags||[]).includes(t));
    return `<div class="row"><div class="grow"><b>${fav?'⭐ ':''}${esc(p.name)}</b><span class="sm">جناح <bdi dir="ltr">${p.stand}</bdi> · حوالي ${Math.max(5,Math.round(m/5)*5)} متر</span></div><button class="ic" data-go="hall-${h}-${p.stand}">📍</button><button class="ic${tour.includes(p.id)?' on':''}" data-add="${p.id}">${tour.includes(p.id)?'✓':'+ جولتي'}</button></div>`}).join('')+(interests.length?'<p class="sm">⭐ = في مجالاتك</p>':'');
}
function closeSheet(){$('sheet').classList.remove('on');$('scrim').classList.remove('on')}
$('scrim').onclick=closeSheet; $('sheetx').onclick=closeSheet;

/* ---------------- tour ---------------- */
function saveTour(){store.set('tour',tour);$('nav-tc').textContent=tour.length?`(${tour.length})`:''}
function toggleTour(id){id=+id;const i=tour.indexOf(id);if(i>=0){tour.splice(i,1);toast('اتشالت من جولتك')}else{tour.push(id);toast('اتضافت لجولتك ✓')}saveTour()}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-add]'); if(!b)return; e.stopPropagation(); toggleTour(b.dataset.add);
  const on=tour.includes(+b.dataset.add); b.classList.toggle('on',on); if(b.classList.contains('ic')) b.textContent=on?'✓ في جولتي':'+ جولتي';
  if(curView==='hall') drawMap(); if(curView==='tour') renderTour(); if(curView==='pub') renderPub(BYID[b.dataset.add]);
});
// ترتيب الجولة: القاعات بالترتيب، وجوه كل قاعة نبدأ من المدخل (تحت الخريطة) ونروح للأقرب فالأقرب
function standCenter(h,code){const S=HALLS.stands[h][code];return S?centroid(S):null}
function tourOrdered(){return typeof planOrder==='function'?planOrder():tourOrderedBasic()}   // الترتيب الذكي في js/planner.js
function tourOrderedBasic(){
  const ps=tour.map(id=>BYID[id]).filter(Boolean),out=[];
  for(const h of [...new Set(ps.map(p=>p.hall))].sort((a,b)=>a-b)){
    let left=ps.filter(p=>p.hall===h),[vx,vy,vw,vh]=HALLS.vb[h],cur=[vx+vw/2,vy+vh];
    while(left.length){
      let bi=0,bd=1e18;
      left.forEach((p,i)=>{const c=standCenter(h,p.stand)||cur,d=(c[0]-cur[0])**2+(c[1]-cur[1])**2;if(d<bd){bd=d;bi=i}});
      const p=left.splice(bi,1)[0]; out.push(p); cur=standCenter(h,p.stand)||cur;
    }
  }
  return out.map((p,i)=>({p,i:i+1}));
}
let tourHall=+(store.get('tourHall',0))||0;
document.addEventListener('click',e=>{const b=e.target.closest('[data-th]');if(!b)return;tourHall=+b.dataset.th;store.set('tourHall',tourHall);renderTour()});
// الخطوة اللي بتنوّر هي اللي إنت دوست عليها أو واقف عندها في الصفحة، مش حسب اللي مختاره
let curStep='st0',stepLock=0;
function setStep(id){curStep=id;document.querySelectorAll('.steps [data-jump]').forEach(b=>b.classList.toggle('on',b.id===id))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-jump]');if(!b)return;setStep(b.id);stepLock=Date.now();const el=$(b.dataset.jump);if(el)el.scrollIntoView({behavior:'smooth',block:'start'})});
addEventListener('scroll',()=>{if(curView!=='tour'||Date.now()-stepLock<900)return;let best=null;
  document.querySelectorAll('.steps [data-jump]').forEach(b=>{const el=$(b.dataset.jump);if(el&&el.getBoundingClientRect().top<innerHeight*0.45)best=b.id});setStep(best||'st0')},{passive:true});
function renderTour(){
  $('tour-halls').innerHTML=[0,1,2,3,4,5,6].map(h=>`<button data-th="${h}" aria-pressed="${tourHall===h}">${h?'قاعة '+h:'كل القاعات'}</button>`).join('');
  setStep(curStep);
  renderTourFind();
  const ord=tourOrdered(); $('tour-count').textContent=ord.length;
  if(!ord.length) $('tour-list').innerHTML='<div class="empty">جولتك لسه فاضية. ضيف دور من الاقتراحات أو من الخريطة.</div>';
  else{
    let html='',lastH=0;
    for(const {p,i} of ord){
      if(p.hall!==lastH){if(lastH)html+='</ol>';html+=`<div class="hallhdr"><i style="background:${HC[p.hall]}"></i>قاعة ${p.hall}</div><ol class="tl">`;lastH=p.hall}
      html+=`<li><span class="num">${i}</span><div class="grow"><b>${esc(p.name)}</b><div class="hl">جناح ${p.stand}${p.area?" · "+p.area+" م²":""}</div>${typeof stopInfoHTML==='function'?stopInfoHTML(p):''}</div><button class="ic" data-go="hall-${p.hall}-${p.stand}">📍</button><button class="ic" data-add="${p.id}" aria-label="شيل">✕</button></li>`;
    }
    $('tour-list').innerHTML=html+'</ol>';
  }
  if(typeof renderPlan==='function')renderPlan();
}
// «اختار الدار»: بعد ما تختار القاعة، تكتب اسم الدار أو رقم الجناح وتضيفها لجولتك (قرار عمر 2-1-2027: مفيش اقتراحات ولا مجالات هنا)
function renderTourFind(){
  const inp=$('tour-q'),out=$('tour-res');if(!inp||!out)return;
  inp.placeholder=tourHall?`اكتب اسم الدار أو رقم الجناح في قاعة ${tourHall}`:'اكتب اسم الدار أو رقم الجناح';
  const q=inp.value.trim();
  if(!q){out.innerHTML=`<p class="sm">${tourHall?`اكتب اسم الدار اللي عايزها في قاعة ${tourHall}`:'اكتب اسم الدار اللي عايزها'}، وضيفها لجولتك.</p>`;return}
  const ks=norm(q).split(' ').filter(Boolean),code=q.replace(/\s+/g,'').toUpperCase().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const L=PUBS.filter(p=>!p.zone&&(!tourHall||p.hall===tourHall)&&(p.stand.toUpperCase()===code||ks.every(k=>p._n.includes(k))))
    .sort((a,b)=>(b.stand.toUpperCase()===code)-(a.stand.toUpperCase()===code)||a.hall-b.hall||a.name.localeCompare(b.name,'ar'));
  const card=p=>`<div class="pbox${tour.includes(p.id)?' in':''}" style="cursor:default"><span class="s">ق${p.hall}، ${p.stand}</span><span class="nm">${esc(p.name)}</span><span style="display:flex;gap:6px;margin-top:4px"><button class="ic${tour.includes(p.id)?' on':''}" data-add="${p.id}">${tour.includes(p.id)?'✓ في جولتي':'+ جولتي'}</button><button class="ic" data-go="pub-${p.id}">تفاصيل</button></span></div>`;
  out.innerHTML=L.length?`<p class="sm" role="status">${cn(L.length,'dar')}${tourHall?' في قاعة '+tourHall:''}</p><div class="boxes" style="margin-top:4px">${L.slice(0,30).map(card).join('')}</div>${L.length>30?'<p class="sm">اكتب حروف أكتر علشان تلاقي الدار أسرع.</p>':''}`
    :`<p class="sm" role="status">مالقيتش دار بالاسم ده${tourHall?' في قاعة '+tourHall+'. جرّب «كل القاعات»':''}.</p>`;
}
{let t=0;$('tour-q').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(renderTourFind,150)})}
$('tour-clear').onclick=()=>{if(!tour.length)return;tour=[];saveTour();renderTour()};
$('tour-go').onclick=()=>{const o=tourOrdered();if(!o.length){toast('ضيف دور الأول');return}stopIdx=0;goStop(0)};
$('tour-share').onclick=async()=>{
  const o=tourOrdered(); if(!o.length){toast('الجولة فاضية');return}
  let t='🧭 جولتي في معرض القاهرة للكتاب 2027\n',lh=0;
  o.forEach(({p,i})=>{if(p.hall!==lh){t+=`\n— قاعة ${p.hall} —\n`;lh=p.hall}t+=`${i}. ${p.name} (جناح ${p.stand})\n`});
  try{await navigator.clipboard.writeText(t);toast('اتنسخت ✓ ابعتها لصحابك')}catch(_){$('tour-msg').textContent=t}
};
let stopIdx=+(store.get('stop',0))||0, TOUR_ON=false;
// مقياس تقريبي للمتر من مساحات الأجنحة الرسمية مقابل مساحتها على الخريطة
const _scale={};
function mPerPx(h){
  if(_scale[h]) return _scale[h];
  const r=[];
  for(const code in HALLS.stands[h]){const ps=standPubs(h,code),m2=ps.reduce((a,p)=>a+(p.area||0),0);if(!m2||ps.some(p=>p.zone))continue;
    const px=HALLS.stands[h][code].reduce((a,P)=>a+Math.abs(P.reduce((t,[x,y],i)=>{const [X,Y]=P[(i+1)%P.length];return t+x*Y-X*y},0))/2,0);if(px>20)r.push(m2/px)}
  r.sort((a,b)=>a-b); return _scale[h]=Math.sqrt(r.length?r[r.length>>1]:0.5);
}
const SIDE={left:'الشمال',right:'اليمين',top:'فوق',bottom:'تحت'};
function doorsOf(h,kinds){return ((HALLS.doors||{})[h]||[]).filter(d=>!kinds||kinds.includes(d.kind))}
function nearestDoor(h,pt){const ds=doorsOf(h,['entrance','door']);let b=null,bd=1e18;for(const d of ds){const k=(d.x-pt[0])**2+(d.y-pt[1])**2;if(k<bd){bd=k;b=d}}return b}
function entryPoint(h,p){const c=standCenter(h,p.stand),d=c&&nearestDoor(h,c);if(d)return[d.x,d.y];const [vx,vy,vw,vh]=HALLS.vb[h];return[vx+vw/2,vy+vh]}
function doorTxt(d){return d?`${DOORK[d.kind]==='مدخل'?'المدخل':'الباب'} اللي ${d.side==='top'||d.side==='bottom'?'':'على '}${SIDE[d.side]} في الخريطة`:'أقرب باب'}
function legTxt(h,a,b){
  const k=mPerPx(h),dx=(b[0]-a[0])*k,dy=(b[1]-a[1])*k,parts=[];
  const ax=Math.abs(dx),ay=Math.abs(dy);
  if(Math.hypot(dx,dy)<6) return 'الجناح جنبك تقريبًا، بص حواليك.';
  const H1=ax>=4?`${dx>0?'يمين':'شمال'} حوالي ${Math.max(5,Math.round(ax/5)*5)} متر`:'',V1=ay>=4?`${dy>0?'لتحت':'لفوق'} حوالي ${Math.max(5,Math.round(ay/5)*5)} متر`:'';
  const first=ay>ax?[V1,H1]:[H1,V1];
  return 'امشي '+first.filter(Boolean).join('، وبعدين ')+' (الاتجاهات حسب الخريطة).';
}
function stepDirections(o,i){
  const t=o[i],p=t.p,c=standCenter(p.hall,p.stand),prev=o[i-1],out=[];
  if(!prev){const d=c&&nearestDoor(p.hall,c);out.push(`ادخل <b>قاعة ${p.hall}</b> من ${doorTxt(d)}.`);if(d&&c)out.push(legTxt(p.hall,[d.x,d.y],c));}
  else if(prev.p.hall!==p.hall){const pc=standCenter(prev.p.hall,prev.p.stand),ed=pc&&nearestDoor(prev.p.hall,pc),d=c&&nearestDoor(p.hall,c);
    out.push(`اخرج من <b>قاعة ${prev.p.hall}</b> من ${doorTxt(ed)}، وروح على <b>قاعة ${p.hall}</b> (اتبع اليافطات بين القاعات).`);
    out.push(`ادخل من ${doorTxt(d)}.`); if(d&&c)out.push(legTxt(p.hall,[d.x,d.y],c));}
  else{const pc=standCenter(prev.p.hall,prev.p.stand);out.push(`من جناح <b>${prev.p.stand}</b>: `+(pc&&c?legTxt(p.hall,pc,c):''));}
  out.push(`هتلاقي <b>${esc(p.name)}</b> في جناح <b dir="ltr">${p.stand}</b>.`);
  return out.join(' ');
}
function goStop(i){
  const o=tourOrdered(); if(!o.length)return; stopIdx=Math.max(0,Math.min(o.length-1,i)); store.set('stop',stopIdx); TOUR_ON=true;
  const t=o[stopIdx];
  if(curView!=='hall'||H!==t.p.hall){go(`hall-${t.p.hall}-${t.p.stand}`);return}
  history.replaceState(null,'',`#hall-${t.p.hall}-${t.p.stand}`);
  selCode=t.p.stand; drawMap(); focus(HALLS.stands[H][t.p.stand],2.2); renderTourNav();
}
function renderTourNav(){
  const o=tourOrdered(),el=$('tournav'); if(!o.length){el.classList.remove('on');return}
  if(stopIdx>=o.length)stopIdx=o.length-1;
  const here=o.filter(t=>t.p.hall===H);
  if(!TOUR_ON){
    el.innerHTML=`<div class="tn-top"><span>🧭 جولتك فيها ${cn(o.length,'stop')}${here.length?`، منها ${here.length.toLocaleString('ar-EG')} في القاعة دي`:''}</span><button class="tn-go" id="tn-start">${stopIdx?'كمّل الجولة':'ابدأ الجولة'} ◀</button></div>`;
    $('tn-start').onclick=()=>goStop(stopIdx);
  }else{
    const t=o[stopIdx];
    el.innerHTML=`<div class="tn-top"><span class="tn-n">محطة ${stopIdx+1} من ${o.length}</span><span class="tn-pub">${esc(t.p.name)} · <b dir="ltr">${t.p.stand}</b>${t.p.hall!==H?` · قاعة ${t.p.hall}`:''}</span><button class="tn-x" id="tn-x" aria-label="قفل الجولة">✕</button></div>
      <div class="tn-dir">🗺️ ${stepDirections(o,stopIdx)}</div>
      <div class="tn-btns"><button id="tn-prev" ${stopIdx?'':'disabled'}>▶ المحطة السابقة</button><button id="tn-next" class="tn-go" ${stopIdx<o.length-1?'':'disabled'}>المحطة التالية ◀</button></div>
      <div class="tn-dots">${o.map((x,i)=>`<button data-stop="${i}" class="${i===stopIdx?'on':i<stopIdx?'done':''}" title="${esc(x.p.name)}">${i+1}</button>`).join('')}</div>`;
    $('tn-prev').onclick=()=>goStop(stopIdx-1); $('tn-next').onclick=()=>goStop(stopIdx+1);
    $('tn-x').onclick=()=>{TOUR_ON=false;drawMap();renderTourNav()};
    el.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>goStop(+b.dataset.stop));
  }
  el.classList.add('on');
}

/* ---------------- publisher links ---------------- */
function linkBtns(p,small){
  const L=p.links||{},cls=small?'ic':'btn g';
  let h='';
  if(L.web) h+=`<button class="${cls}" data-leave="${esc(L.web)}">🌐 الموقع</button>`;
  if(L.fb) h+=`<button class="${cls}" data-leave="${esc(L.fb)}">📘 فيسبوك</button>`;
  if(L.fb2) h+=`<button class="${cls}" data-leave="${esc(L.fb2)}">📘 فيسبوك ٢</button>`;
  if(L.ig) h+=`<button class="${cls}" data-leave="${esc(L.ig)}">📸 إنستجرام</button>`;
  return h;
}

/* ---------------- publisher page ---------------- */
const PB_PAGE=30;
function renderPub(p){
  const pbLists=[];
  H=p.hall; const S=HALLS.stands[p.hall][p.stand]; const ss=pubStores(p); const inT=tour.includes(p.id);
  const mates=standPubs(p.hall,p.stand).filter(x=>x.id!==p.id);
  let h=`<h2>${esc(p.name)}</h2><div class="badges"><span class="bd big">قاعة ${p.hall}</span><span class="bd big" dir="ltr">${p.stand}</span>${p.area?`<span class="bd">${p.area} م²</span>`:""}${p.note?`<span class="bd">⚠️ ${esc(p.note)}</span>`:""}${p.country?`<span class="bd">${esc(p.country)}</span>`:''}</div>
  <div class="btns"><button class="btn ok" data-add="${p.id}">${inT?'✓ في جولتي':'+ أضف لجولتي'}</button><button class="btn" data-go="hall-${p.hall}-${p.stand}">📍 وريني على الخريطة</button><button class="btn g" id="pub-share">🔗 شارك صفحة الدار</button></div>
  ${(p.links&&(p.links.web||p.links.fb||p.links.ig))?`<div class="sec" style="margin-top:14px">على الإنترنت</div><div class="btns">${linkBtns(p,false)}</div>`:''}
  <div class="mini" data-go="hall-${p.hall}-${p.stand}"><div class="stage" id="mstage"><svg viewBox="${VB(p.hall).join(' ')}">${hallSVG(p.hall,{text:true,cls:c=>c===p.stand?'sel':'mute'})}</svg></div></div>
  ${mates.length?`<p class="sm">معاها على نفس الجناح: ${mates.map(m=>`<a href="#pub-${m.id}">${esc(m.name)}</a>`).join('، ')}</p>`:''}
  <div class="shop">`;
  if(!ss.length&&p.links&&p.links.web) h+=`<div class="none">🌐 الدار ليها موقع رسمي، بس أسعار كتبها لسه مش موجودة في الدليل.</div>`;
  else if(!ss.length) h+=`<div class="none">🏷️ <b>جناح المعرض فقط</b>: مفيش متجر أونلاين متسجل للدار دي في الدليل. ممكن تلاقي كتبها في متاجر تانية من صفحة <a href="#prices">الأسعار</a>.</div>`;
  else for(const s of ss){
    const bs=BOOKS.filter(b=>b.s===s.id), cat=CATALOG.filter(b=>b.s===s.id), offers=bs.filter(b=>b.o&&b.o>b.p).sort((a,b)=>(b.o-b.p)/b.o-(a.o-a.p)/a.o);
    const man=BOOKS.concat(CATALOG).some(b=>b.s===s.id&&b.m);   // قائمة أسعار الدار نفسها (data/manual)، مش موقعها
    // مفيش كتب خالص من الموقع ده (الموقع بيرفض السحب أو لسه ماتسحبش): زرار الموقع بس، من غير «متجر» ولا «لسه»
    if(!bs.length&&!cat.length){if(!man&&/^https?:\/\//.test(s.base)&&!/facebook\.com|instagram\.com/.test(s.base))h+=`<div class="sec">🌐 موقع ${esc(s.name)}</div><div class="none">كتب الدار وأسعارها على موقعها الرسمي، واتأكد من السعر في الجناح. <button class="ic" data-leave="${esc(s.base)}">افتح موقع ${esc(s.name)}</button></div>`;continue}
    const noPrice=!man&&!bs.length;   // كل كتب الموقع من غير سعر منشور أو نافدة (زي دوّن: السعر بيظهر جوه مصر بس)
    h+=man?`<div class="sec">🏷️ أسعار كتب ${esc(s.name)}</div><p class="sm">أسعار الكتب دي حسب ما شاركته معنا الدار.</p>`:noPrice?`<div class="sec">📚 كتب ${esc(s.name)} على موقعها</div>`:`<div class="sec">🛒 متجر ${esc(s.name)} الأونلاين</div>`;
    if(bs.length||cat.length) h+=`<input class="pbq" data-store="${esc(s.id)}" type="search" placeholder="دوّر على كتاب في ${esc(s.name)} وضيفه لقائمتي" autocomplete="off" style="width:100%;font:inherit;border:1.5px solid var(--line);border-radius:10px;padding:8px;background:var(--card);color:var(--ink);margin:6px 0"><div class="pbres" data-store-res="${esc(s.id)}"></div>`;
    {
      h+=noPrice?`<p class="sm">${cn(cat.length,'book')} على موقع الدار، ${cat.every(b=>b.st===false)?'وكلها غير متوفرة حاليًا عليه':cat.some(b=>b.st===false)?'من غير سعر منشور أو غير متوفرة حاليًا عليه':'وأسعارها مش منشورة عليه دلوقتي'}. اسأل على السعر في الجناح.</p>`:man?`<p class="sm">${cn(bs.length,'book')} بسعر${cat.length?`، و${cn(cat.length,'book')} من غير سعر`:''}${offers.length?`، منهم ${offers.length.toLocaleString('ar-EG')} بخصم`:''}</p>`+(offers.length?offers.slice(0,12).map(b=>offerRow(b,true,true)).join(''):''):`<p class="sm">${cn(bs.length,'book')} بسعر${cat.length?` · ${cn(cat.length,'book')} من غير سعر أو نافدة`:''} · ${offers.length.toLocaleString('ar-EG')} بخصم (حسب الموقع الرسمي)</p>`+(offers.length?offers.slice(0,12).map(b=>offerRow(b,true,true)).join(''):'<p class="sm">مفيش كتب عليها خصم دلوقتي.</p>');
      // قائمة كل الكتب المعروضة على موقع الدار (بالترتيب الأبجدي، 30 كتاب في كل مرة)
      const all=bs.concat(cat).sort((a,b)=>String(a.t).localeCompare(String(b.t),'ar')),i=pbLists.push(all)-1,n0=Math.min(all.length,PB_PAGE);
      h+=`<div class="sec" style="margin-top:14px">📖 ${man?'كل الكتب في قائمة أسعار':'كل الكتب المعروضة على موقع'} ${esc(s.name)} (${all.length.toLocaleString('ar-EG')})</div><div data-pball="${i}" data-n="${n0}">${all.slice(0,n0).map(b=>offerRow(b,true,true)).join('')}</div>`+
        `<p class="sm" role="status" aria-live="polite" data-pbcnt="${i}">معروض ${n0.toLocaleString('ar-EG')} من ${all.length.toLocaleString('ar-EG')}</p>`+
        (all.length>n0?`<button class="btn g" type="button" data-pbmore="${i}">⬇️ اعرض ${Math.min(PB_PAGE,all.length-n0).toLocaleString('ar-EG')} كتاب كمان</button>`:'');
    }
  }
  // كتب الدار دي اللي بتتباع في مكتبات تانية (من اسم الناشر المكتوب جنب الكتاب في المتجر)
  const own=new Set(ss.map(s=>s.id)), sold=BOOKS.filter(b=>!own.has(b.s)&&b.pub&&(PUBMAP[b.pub]||[]).includes(p.id));
  if(sold.length){
    const by=new Map();sold.forEach(b=>{if(!by.has(b.s))by.set(b.s,0);by.set(b.s,by.get(b.s)+1)});
    const g=new Map();sold.forEach(b=>{if(!g.has(b._k))g.set(b._k,[]);g.get(b._k).push(b)});
    h+=`<div class="sec">📚 كتب الدار دي في مكتبات أونلاين</div><p class="sm">${cn(g.size,'book')} من كتب ${esc(shortName(p.name))} متاحة في: ${[...by.entries()].sort((a,b)=>b[1]-a[1]).map(([sid,n])=>esc(storeOf(sid).name)+' ('+n.toLocaleString('ar-EG')+')').join('، ')}</p>
    <input class="pbq" data-store="__pub" type="search" placeholder="دوّر على كتاب من ${esc(shortName(p.name))}" autocomplete="off" style="width:100%;font:inherit;border:1.5px solid var(--line);border-radius:10px;padding:8px;background:var(--card);color:var(--ink);margin:6px 0"><div class="pbres" data-store-res="__pub"></div>`+
    [...g.values()].sort((a,b)=>b.length-a.length||Math.min(...a.map(x=>x.pop||999))-Math.min(...b.map(x=>x.pop||999))).slice(0,8).map(groupCard).join('');
  }
  h+='</div>';
  $('pub-card').innerHTML=h;
  document.querySelectorAll('.pbq').forEach(inp=>inp.oninput=()=>{
    const q=norm(inp.value), box=document.querySelector(`[data-store-res="${inp.dataset.store}"]`);
    if(q.length<2){box.innerHTML='';return}
    const r=(inp.dataset.store==='__pub'?sold:BOOKS.concat(CATALOG).filter(b=>b.s===inp.dataset.store)).filter(b=>b._n.includes(q)).slice(0,20);
    box.innerHTML=r.length?r.map(b=>offerRow(b,true,true)).join(''):'<p class="sm">مفيش نتيجة بالاسم ده.</p>';
  });
  document.querySelectorAll('[data-pbmore]').forEach(btn=>btn.onclick=()=>{
    const i=+btn.dataset.pbmore,all=pbLists[i],box=document.querySelector(`[data-pball="${i}"]`),cnt=document.querySelector(`[data-pbcnt="${i}"]`);
    if(!all||!box)return;
    const cur=+box.dataset.n,nx=Math.min(all.length,cur+PB_PAGE);
    box.insertAdjacentHTML('beforeend',all.slice(cur,nx).map(b=>offerRow(b,true,true)).join(''));box.dataset.n=nx;
    cnt.textContent=`معروض ${nx.toLocaleString('ar-EG')} من ${all.length.toLocaleString('ar-EG')}`;
    if(nx>=all.length){btn.remove();cnt.focus&&cnt.setAttribute('tabindex','-1');cnt.focus()}else btn.textContent=`⬇️ اعرض ${Math.min(PB_PAGE,all.length-nx).toLocaleString('ar-EG')} كتاب كمان`;
  });
  $('pub-share').onclick=async()=>{const u=location.origin+location.pathname.replace(/[^/]*$/,'')+'dar/'+p.id+'.html';if(navigator.share){try{await navigator.share({title:p.name,text:`${p.name} · قاعة ${p.hall} جناح ${p.stand} في معرض الكتاب 2027`,url:u});return}catch(_){}}try{await navigator.clipboard.writeText(u);toast('اتنسخ رابط صفحة الدار ✓')}catch(_){toast(u)}};
  requestAnimationFrame(()=>{const box=$('mstage').parentElement,W=box.clientWidth,Hh=box.clientHeight,[x0,y0,x1,y1]=bbox(S),[vx,vy,vw]=VB(p.hall),k=W/vw,sc=Math.min(5,Math.max(2.4,W*0.35/((x1-x0)*k)));$('mstage').style.width=W+'px';$('mstage').style.transform=`translate(${W/2-(((x0+x1)/2-vx)*k)*sc}px,${Hh/2-(((y0+y1)/2-vy)*k)*sc}px) scale(${sc})`});
}

/* ---------------- list by tag ---------------- */
function renderList(t){
  $('list-tags').innerHTML=`<button class="tag" data-go="list" aria-pressed="${!t}">الكل</button>`+Object.entries(TAGS).map(([k,v])=>`<button class="tag" data-go="tag-${k}" aria-pressed="${t===k}">${TAGI[k]} ${v}</button>`).join('');
  const l=PUBS.filter(p=>!t||p.tags.includes(t)).sort(standSort);
  $('list-boxes').innerHTML=l.map(pbox).join('');
  $('list-note').textContent=`${cn(l.length,'dar')}. التصنيف تقريبي، معمول من اسم الدار والقاعة.`;
}

/* ---------------- prices ---------------- */
let hallAuto=null;   // لما اختيار الدار يحط القاعة أوتوماتيك: {prev,val} عشان نرجّعها لو اتلغت الدار
let storeOn=null, storeSel=null, fieldSel=new Set(), shown=false, priceHall=+(store.get('priceHall',0))||0;
const STORE_TAGS={};
// أشهر الدور المصرية بالترتيب. بنعرض أول 10 منهم عندهم كتب محمّلة فعلاً، والباقي في قايمة «دور تانية».
const TOPPUB=['shorouk','nahdetmisr','almasriah','diwan','aseer','dardawen','elainpublishinghouse','alkarmabooks','battana','kotobkhan','kayanpublishing','riwaq','angloegyptian','alarabipublishing','noonpublishing','albalsam','eabcbooks'];
function recomputeOn(){
  let ids=storeSel?[storeSel]:STORES.map(s=>s.id);
  if(fieldSel.size) ids=ids.filter(id=>[...fieldSel].some(t=>(STORE_TAGS[id]||new Set()).has(t)));
  if(priceHall&&!storeSel) ids=ids.filter(id=>storeStands(id).some(p=>p.hall===priceHall));
  storeOn=new Set(ids);
}
// خيارات الترتيب «الأشهر/الأحدث» ما بتظهرش للدار اللي موقعها مش بينشر الترتيب ده
function syncSortOptions(){
  const sel=$('psort');if(!sel)return;
  const has=k=>!storeSel||!BOOKS.length||BOOKS.some(b=>b.s===storeSel&&b[k]);
  for(const k of ['pop','new']){const o=sel.querySelector(`option[value="${k}"]`);if(!o)continue;const on=has(k);o.hidden=!on;o.disabled=!on}
  if(sel.selectedOptions[0]&&sel.selectedOptions[0].disabled){sel.value='az'}
}
function setStoreSel(id){storeSel=id||null;recomputeOn();syncSortOptions()}
function utm(u){try{const x=new URL(u);x.searchParams.set('utm_source','cibf2027_hub');return x.toString()}catch(_){return u}}
function loc(sid,bare){const a=storeStands(sid).slice(0,2);if(!a.length)return '';return (bare?'':' · ')+'📍 جناح الدار في المعرض: '+a.map(p=>`<a href="#hall-${p.hall}-${p.stand}">ق${p.hall} ${p.stand}</a>`).join(' / ')}
const wishBtn=(k,title,on)=>`<button class="act${on?' on':''}" data-wish="${esc(k)}" aria-pressed="${on}" aria-label="${on?'شيل من قائمتي: ':'أضف إلى قائمتي: '}${esc(title)}">${on?'❤️ في قائمتي · إزالة':'🤍 أضف إلى قائمتي'}</button>`;
function offerRow(b,showTitle,heart){
  const s=storeOf(b.s),d=b.o&&b.o>b.p?Math.round((b.o-b.p)/b.o*100):0;
  const age=b.d?Math.floor((Date.now()-Date.parse(b.d))/864e5):0,old=b.m?` <span class="sm">· السعر بتاريخ ${esc(new Date(b.d).toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'}))}</span>`:age>=2&&b.p>0?` <span class="sm">· السعر بتاريخ ${esc(new Date(b.d).toLocaleDateString('ar-EG',{day:'numeric',month:'long'}))}</span>`:'';   // لو الموقع الرسمي ماتحدّثش من كام يوم نوضّح تاريخ آخر سعر عندنا
  const info=[b.cat?'التصنيف: '+esc(b.cat):'',b.y?'سنة الإصدار: '+esc(b.y):'',b.dep?'رقم الإيداع: <span data-latin dir="ltr">'+esc(b.dep)+'</span>':'',b.isbn?'ISBN: <span data-latin dir="ltr">'+esc(b.isbn)+'</span>':''].filter(Boolean).join('، ');   // تفاصيل من قائمة الدار (m=1)
  return `<div class="offer"><div class="st${showTitle?' wide':''}">${showTitle?'<b class="ot">'+esc(b.t)+'</b> '+grBook(b.t,b.a,b.s)+(window.awardTag?awardTag(b.t,b.a):'')+'<div class="sm">'+esc(s.name)+loc(b.s)+'</div>':esc(s.name)+'<div class="sm">'+loc(b.s,true)+'</div>'}${b.st===false?' <span class="oos">· غير متوفر حاليًا على موقع الدار، اتأكد من الجناح</span>':''}${old}${info?`<div class="sm binfo">${info}</div>`:''}</div>${d?`<span class="disc">-${d}%</span>`:''}${b.p!=null&&b.p>0?`${b.o&&b.o>b.p?`<span class="old">${fmt(b.o,b.c)}</span>`:''}<span class="pr">${fmt(b.p,b.c)}</span>`:'<span class="np">السعر غير متاح، اتأكد من الجناح</span>'}${b.u?`<button class="btn go" data-utm data-leave="${esc(b.u)}" aria-label="تصفّح الكتاب على الموقع الرسمي لـ${esc(s.name)}"><span class="gi">🌐</span> تصفّح على الموقع الرسمي</button>`:'<span class="sm mlist">السعر حسب ما شاركته معنا الدار، اتأكد من الجناح</span>'}${heart?`<div class="oact">${wishBtn(b._k,b.t,wish.some(w=>w.k===b._k))}</div>`:''}</div>`;
}
const FX0={USD:54.2,SAR:14.45,AED:14.76,QAR:14.89,KWD:176.5,JOD:76.4,OMR:140.8,BHD:143.8,TRY:1.2,LYD:9.8,GBP:68.5,EUR:58.5,INR:0.63};   // جنيه لكل وحدة، تقريبي (ديسمبر 2026)
const CURL={EGP:'ج.م',SAR:'ريال سعودي',AED:'درهم',KWD:'دينار كويتي',QAR:'ريال قطري',JOD:'دينار أردني',OMR:'ريال عماني',USD:'دولار',GBP:'جنيه إسترليني',EUR:'يورو',INR:'روبية'};
const fmt=(n,c)=>(c==='EGP~'?'≈ ':'')+Number(n).toLocaleString('ar-EG',{maximumFractionDigits:2})+' ج.م';
// لينك كل متجر أونلاين عنده نسخة ليها سعر (الأرخص لكل متجر، من الأرخص للأغلى). من غير سعر أو من غير لينك = مابيظهرش
window.sellerLinks=function(bs,title,max){
  const by=new Map();for(const b of bs||[]){if(!(b.p>0)||b.st===false||!b.u||!/^https:\/\//.test(b.u))continue;const o=by.get(b.s);if(!o||b.p<o.p)by.set(b.s,b)}
  const L=[...by.values()].sort((a,b)=>a.p-b.p),m=max||6;if(!L.length)return '';
  return `<div class="sl-row"><span class="sm">🌐 على مواقع الدور والمكتبات:</span>${L.slice(0,m).map(b=>{const s=STORES.find(x=>x.id===b.s),n=s?s.name:'الموقع';
    return `<button class="ic sl" data-utm data-leave="${esc(b.u)}" aria-label="${esc(title)} على موقع ${esc(n)}، ${esc(fmt(b.p,b.c))}">${esc(shortName(n))}: <b>${esc(fmt(b.p,b.c))}</b></button>`}).join('')}${L.length>m?`<span class="sm">و${(L.length-m).toLocaleString('ar-EG')} كمان</span>`:''}</div>`};
const egp=b=>true;   // كله بقى بالجنيه
const priced=x=>x.p!=null&&x.p>0&&x.st!==false;              // ليه سعر ومتوفر (الكتب اللي من CATALOG لأ)
const pv=x=>priced(x)?x.p:1e12;                                // للترتيب: اللي من غير سعر أو نافد في الآخر
const best=g=>{let a=g.filter(priced);if(!a.length)a=g.filter(x=>x.st!==false);a=a.length?a:g;return a.reduce((m,x)=>pv(x)<pv(m)?x:m)};
const disc=b=>b.o&&b.o>b.p?(b.o-b.p)/b.o:0;
// جودريدز: لينك مباشر لصفحة الكتاب/الكاتب لو موجود في data/goodreads.json (كتب الجوايز وأشهر كتب المتاجر، متراجعة بالعنوان والمؤلف؛ وكتب المتاجر اللي من غير مؤلف بالعنوان + المتجر بس)، وإلا بحث جودريدز بالعنوان والكاتب
const GR='https://www.goodreads.com/',grA=a=>String(a||'').split(/[،,؛;&]| و /)[0].trim();
let GRB=new Map(),GRAU=new Map(),GRS=new Map();   // GRS: كتب متاجر من غير مؤلف، بالعنوان + المتجر بس
fetch('data/goodreads.json').then(r=>r.ok?r.json():null).then(d=>{if(!d)return;
  const cnt=new Map();(d.b||[]).forEach(([t])=>cnt.set(norm(t),(cnt.get(norm(t))||0)+1));
  (d.b||[]).forEach(([t,a,id])=>{const k=norm(t)+'|'+norm(grA(a));if(!GRB.has(k))GRB.set(k,id);
    const n=norm(t),w=n.split(' ');if(cnt.get(n)===1&&((w.length>=2&&n.length>=7)||n.length>=8))GRB.set(n+'|',id)});   // من غير مؤلف: العنوان لازم يكون مميز ومايتكررش (نفس قاعدة روايات الجوايز)
  (d.a||[]).forEach(([a,id])=>{const k=norm(a);if(!GRAU.has(k))GRAU.set(k,id)});
  (d.s||[]).forEach(([t,s,id])=>GRS.set(norm(t)+'|'+s,id));
  document.querySelectorAll('.gr[data-grt]').forEach(b=>{const id=GRB.get(b.dataset.grt)||grS(b.dataset.grt,b.dataset.grs);if(id){b.dataset.leave=GR+'book/show/'+id;b.title='صفحة الكتاب على جودريدز'}});
  document.querySelectorAll('.gr[data-gra]').forEach(b=>{const id=GRAU.get(b.dataset.gra);if(id){b.dataset.leave=GR+'author/show/'+id;b.title='صفحة الكاتب على جودريدز'}});
}).catch(()=>{});
const grS=(k,ss)=>{if(!ss||!k.endsWith('|'))return;for(const s of String(ss).split(' ')){const id=GRS.get(k+s);if(id)return id}};
function grBook(t,a,ss){if(!t)return '';ss=[].concat(ss||[]).filter(Boolean).join(' ');const k=norm(t)+'|'+norm(grA(a)),id=GRB.get(k)||grS(k,ss);
  const u=id?GR+'book/show/'+id:GR+'search?q='+encodeURIComponent((t+' '+grA(a)).trim());
  return `<button class="gr" type="button" data-grt="${esc(k)}"${ss?` data-grs="${esc(ss)}"`:''} data-leave="${esc(u)}" aria-label="${esc(t)} على جودريدز" title="${id?'صفحة الكتاب على جودريدز':'ابحث عن الكتاب على جودريدز'}"><svg class="gri" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.2C4.2 2.4 6.3 2.6 8 3.8V13.6C6.3 12.4 4.2 12.2 2 13Z" fill="var(--acc)"/><path d="M14 3.2C11.8 2.4 9.7 2.6 8 3.8V13.6C9.7 12.4 11.8 12.2 14 13Z" fill="var(--acc2)" stroke="var(--acc)" stroke-width="1"/></svg><span lang="en" dir="ltr">Goodreads</span><svg class="gri gra" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3H3v10h10v-3M9 3h4v4M13 3L7 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`}
function grAuthor(a){a=grA(a);if(!a)return '';const k=norm(a),id=GRAU.get(k);
  const u=id?GR+'author/show/'+id:GR+'search?q='+encodeURIComponent(a)+'&search_type=books&search%5Bfield%5D=author';
  return `<button class="gr" type="button" data-gra="${esc(k)}" data-leave="${esc(u)}" aria-label="${esc(a)} على جودريدز" title="${id?'صفحة الكاتب على جودريدز':'ابحث عن الكاتب على جودريدز'}"><svg class="gri" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.2C4.2 2.4 6.3 2.6 8 3.8V13.6C6.3 12.4 4.2 12.2 2 13Z" fill="var(--acc)"/><path d="M14 3.2C11.8 2.4 9.7 2.6 8 3.8V13.6C9.7 12.4 11.8 12.2 14 13Z" fill="var(--acc2)" stroke="var(--acc)" stroke-width="1"/></svg><span lang="en" dir="ltr">Goodreads</span><svg class="gri gra" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3H3v10h10v-3M9 3h4v4M13 3L7 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`}
function waLink(g){const b=best(g);return 'https://wa.me/?text='+encodeURIComponent(`📚 ${g[0].t}${g[0].a?' - '+g[0].a:''}\n`+(priced(b)?`💸 ${fmt(b.p,b.c)} ${b.m?'حسب ما شاركته معنا':'على موقع'} ${storeOf(b.s).name} (السعر ممكن يتغيّر)`:`🏢 على موقع ${storeOf(b.s).name} · ${b.st===false?'غير متوفر حاليًا':'السعر غير متاح'}، اتأكد من الجناح`)+`${b.u?'\n'+b.u:''}`)}
// الناشر الأصلي: لو الكتاب عند أكتر من متجر، متجر الدار اللي نشرته بيظهر الأول بسعره،
// والباقي ورا السهم من الأرخص للأغلى. الدار الأصلية = متجر اسم داره (أو اسمه) هو نفس «الناشر» المكتوب على الكتاب
// في أي متجر (b.pub)، بعد شيل الكلام العام زي دار/للنشر/والتوزيع. «مكتبات/للمكتبات» مابتتشالش، عشان سلسلة المكتبات ماتتحسبش ناشر.
const PUB_STOP=new Set(['دار','الدار','للنشر','النشر','نشر','والنشر','و','والتوزيع','التوزيع','للتوزيع','وتوزيع','توزيع','للطباعه','الطباعه','والطباعه','طباعه','شركه','مؤسسه','ش','م','publishing','publishers','publisher','house','press','dar','el','al','the','and']);
const pcore=x=>norm(String(x||'').replace(/\(.*?\)|\[.*?\]/g,' ').replace(/[-–_.,،]/g,' ')).split(/\s+/).filter(w=>w&&!PUB_STOP.has(w)).join(' ');
const STORE_CORES=new Map();
function storeCores(id){if(!STORE_CORES.has(id)){const st=storeOf(id);STORE_CORES.set(id,new Set([st.name,...(st.publishers||[])].map(pcore).filter(Boolean)))}return STORE_CORES.get(id)}
function origOffer(g){
  // كل المتاجر اللي كاتبة ناشر لازم تتفق على ناشر واحد (الأسامي اللاتيني بتتساب لو فيه عربي)، وإلا مانحددش ناشر أصلي
  let gp=new Set(g.map(x=>pcore(x.pub)).filter(c=>c&&c.length>2));const ar=[...gp].filter(c=>/[\u0600-\u06FF]/.test(c));if(ar.length)gp=new Set(ar);
  if(gp.size!==1)return null;
  const o=g.filter(x=>{for(const c of storeCores(x.s))if(gp.has(c))return true;return false});
  if(!o.length||o.length===g.length)return null;          // لو كل النسخ عند الناشر نفسه مفيش داعي للتمييز
  return o.sort((a,b)=>(a.st===false)-(b.st===false)||pv(a)-pv(b))[0];
}
function groupCard(g){
  g=[...g].sort((a,b)=>(a.st===false)-(b.st===false)||pv(a)-pv(b)); let min=best(g);const k=g[0]._k,on=wish.some(w=>w.k===k);
  const org=g.length>1?origOffer(g):null,head=org||min;
  if(org&&priced(org)&&(!priced(min)||org.p<=min.p))min=org;          // لو سعر الناشر هو الأرخص (أو زيه)، هو اللي بياخد «الأرخص»
  g=[head,...g.filter(x=>x!==head)];                      // الناشر الأصلي الأول (لو معروف)، وإلا الأرخص؛ والباقي ورا سهم من الأرخص للأغلى
  const tag=b=>(b===org?'<span class="orig">🏢 الناشر الأصلي</span> ':'')+(b===min&&g.length>1&&priced(min)&&g.filter(priced).length>1?'<span class="cheap">الأرخص</span> ':'');
  const row=b=>offerRow(b,false).replace('<div class="st">','<div class="st">'+tag(b));
  const rest=g.slice(1),n=rest.length.toLocaleString('ar-EG'),lbl=cn(rest.length,'opt')+(org&&min!==org&&priced(min)?` · أرخص ${fmt(min.p,min.c)}`:'');
  const more=rest.length?`<button class="moreb" type="button" aria-expanded="false" data-more data-lbl="${lbl}"><span class="ar">▾</span> <span class="ml">${lbl}</span></button><div class="restoffers" hidden>${rest.map(row).join('')}</div>`:'';
  return `<div class="book"><div class="bh"><div><h4>${esc(g[0].t)} ${grBook(g[0].t,g[0].a,g.map(x=>x.s))}</h4>${window.awardTag?awardTag(g[0].t,g[0].a):''}${g[0].a?`<div class="au"><button class="aulink" data-author="${esc(g[0].a)}" title="كل كتب ${esc(g[0].a)}">✍️ ${esc(g[0].a)}</button> ${grAuthor(g[0].a)}</div>`:''}</div></div><div class="bact">${wishBtn(k,g[0].t,on)}<button class="act" data-leave="${esc(waLink(g))}" aria-label="إرسال إلى واتساب: ${esc(g[0].t)}">💬 إرسال إلى واتساب</button></div>${row(head)}${more}</div>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-more]');if(!b)return;
  const r=b.nextElementSibling,open=r.hidden;r.hidden=!open;b.setAttribute('aria-expanded',open);
  b.querySelector('.ar').textContent=open?'▴':'▾';b.querySelector('.ml').textContent=open?'إخفاء الخيارات':b.dataset.lbl});
// الدار في المعرض اللي بتبيع الكتاب ده (من المتجر أو اسم الناشر)
function fairPubs(g){
  const out=new Map();
  for(const b of g){
    for(const n of (storeOf(b.s).publishers||[])) PUBS.filter(p=>p.name===n).forEach(p=>out.set(p.id,p));
    if(b.pub){const k=norm(b.pub);PUBS.filter(p=>!p.zone&&(p._n.includes(k)||k.includes(norm(shortName(p.name))))).slice(0,2).forEach(p=>out.set(p.id,p))}
  }
  return [...out.values()].slice(0,3);
}
function saveWish(){store.set('wish',wish);const nc=$('nav-wc');if(nc)nc.textContent=wish.length?`(${wish.length})`:''}
// كتب من غير سعر أونلاين (إصدارات 2027 من releases.js، وقوايم كتب الدور من pubbooks.js)
// كتاب من غير سعر أو نافد في متجر الدار (CATALOG): قائمتي بتعرض مكان الدار و«السعر غير متاح»
window.catInfo=k=>{const g=!GROUPS.has(k)&&CGROUPS.get(k);if(!g)return null;const b=g[0],s=storeOf(b.s);
  return{it:{t:b.t,a:b.a||''},pubs:fairPubs(g),label:`📚 على موقع ${esc(s.name)}`,price:g.some(x=>x.st===false)?'غير متوفر حاليًا على موقع الدار، اتأكد من الجناح':'السعر غير متاح، اتأكد من الجناح'}};
window.extInfo=k=>(window.nrInfo&&window.nrInfo(k))||(window.pbInfo&&window.pbInfo(k))||window.catInfo(k)||(window.awInfo&&window.awInfo(k))||(window.wlInfo&&window.wlInfo(k))||null;
function renderWish(){
  const nc=$('nav-wc'); if(nc) nc.textContent=wish.length?`(${wish.length})`:'';
  const pw=$('pwish'); if(pw) pw.innerHTML=wish.length?`<div class="wish"><a href="#mybooks"><b>📒 قائمتي (${wish.length})</b> · افتح القايمة</a></div>`:'';
  const el=$('mb-list'); if(!el) return;
  if(!wish.length){el.innerHTML='<div class="empty">القايمة فاضية. افتح صفحة أي دار نشر، دوّر على الكتاب، وادوس «أضف إلى قائمتي» يتضاف هنا.</div>';return}
  let miss=0,rows='';const pubIds=new Set();
  for(const w of wish){
    const g=GROUPS.get(w.k);
    const ni=!g&&window.extInfo?extInfo(w.k):null;   // إصدار 2027 لسه سعره مش منشور: نعرض مكان الدار
    if(ni&&ni.pubs.length){ni.pubs.forEach(p=>pubIds.add(p.id));rows+=`<div class="wrow"><div class="grow"><b>${esc(w.t)}</b>${ni.it.a?`<div class="sm">${esc(ni.it.a)}</div>`:''}<div class="sm">${ni.label||'🆕 إصدار 2027'} · 📍 ${ni.pubs.map(p=>`<a href="#pub-${p.id}">${esc(p.name)}</a> (<a href="#hall-${p.hall}-${p.stand}">ق${p.hall} ${p.stand}</a>)`).join(' / ')} · ${ni.price||'السعر في الجناح'}</div></div><button class="ic" data-unwish="${esc(w.k)}" aria-label="شيل من قائمتي: ${esc(w.t)}">✕</button></div>`;continue}
    if(!g){miss++;rows+=`<div class="wrow"><div class="grow"><b>${esc(w.t)}</b><div class="sm">مش لاقيه في الأسعار دلوقتي</div></div><button class="ic" data-unwish="${esc(w.k)}">✕</button></div>`;continue}
    const b=best(g), fp=fairPubs(g); fp.forEach(p=>pubIds.add(p.id));
    rows+=`<div class="wrow"><div class="grow"><b>${esc(w.t)}</b>${window.awardTag?awardTag(w.t,g[0].a):''}${g[0].a?`<div class="sm">${esc(g[0].a)}</div>`:''}<div class="sm">${fp.length?'📍 '+fp.map(p=>`<a href="#pub-${p.id}">${esc(p.name)}</a> (<a href="#hall-${p.hall}-${p.stand}">ق${p.hall} ${p.stand}</a>)`).join(' / ')+' · ':''}بحوالي ${fmt(b.p,b.c)} أونلاين</div></div><button class="ic" data-unwish="${esc(w.k)}" aria-label="شيل">✕</button></div>`;
  }
  el.innerHTML=`<div class="wish"><span class="tot">${cn(wish.length,'book')} في قايمتي</span>${miss?`<p class="sm">${cn(miss,'book')} بدون سعر متاح دلوقتي.</p>`:''}${rows}
  <div class="btns" style="margin-top:8px">${pubIds.size?`<button class="btn ok" id="wish2tour">🧭 ضيف دور النشر لجولتي (${pubIds.size})</button>`:''}<button class="btn g" id="wishshare" aria-label="إرسال القايمة إلى واتساب">💬 إرسال إلى واتساب</button><button class="btn g" id="wishclear">مسح القايمة</button></div></div>`;
  const wt=$('wish2tour'); if(wt) wt.onclick=()=>{pubIds.forEach(id=>{if(!tour.includes(id))tour.push(id)});saveTour();toast('اتضافت لجولتك ✓')};
  $('wishclear').onclick=()=>{if(!confirm('تمسح القايمة كلها؟'))return;wish=[];saveWish();renderWish();refreshHearts()};
  $('wishshare').onclick=()=>{let t='📒 كتب عايز أدوّر عليها في معرض القاهرة للكتاب 2027\n';wish.forEach((w,i)=>{const g=GROUPS.get(w.k),ni=!g&&window.extInfo?extInfo(w.k):null,fp=g?fairPubs(g):ni?ni.pubs:[],b=g?best(g):null;   // لكل كتاب: الاسم، وبعدين الدار والقاعة والجناح، وبعدين السعر على الموقع
    t+=`\n${i+1}. ${w.t}`;fp.forEach(p=>{t+=`\n   🏢 ${p.name} · قاعة ${p.hall} · جناح ${p.stand}`});
    if(b)t+=`\n   💸 السعر على الموقع الإلكتروني: ${fmt(b.p,b.c)}`;t+='\n'});
    t+='\nالأسعار مأخوذة من المواقع الرسمية لدور النشر والمكتبات وقت آخر تحديث، وممكن تختلف في المعرض.';$('leave-c').innerHTML='<b>إرسال القايمة إلى واتساب</b>';$('leave-go').href='https://wa.me/?text='+encodeURIComponent(t);try{$('leave').showModal()}catch(_){}};
}
function refreshHearts(){document.querySelectorAll('[data-wish]').forEach(b=>{const on=wish.some(w=>w.k===b.dataset.wish);b.classList.toggle('on',on);b.textContent=on?'❤️ في قائمتي · إزالة':'🤍 أضف إلى قائمتي';b.setAttribute('aria-pressed',on);{const g=GROUPS.get(b.dataset.wish);b.setAttribute('aria-label',(on?'شيل من قائمتي: ':'أضف إلى قائمتي: ')+(g?g[0].t:''))}})}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-wish]'),u=e.target.closest('[data-unwish]');
  if(b){const k=b.dataset.wish,i=wish.findIndex(w=>w.k===k);if(i>=0){wish.splice(i,1);toast('اتشال من قايمتك')}else{const g=GROUPS.get(k),ni=!g&&window.extInfo?extInfo(k):null;wish.push({k,t:g?g[0].t:ni?ni.it.t:k,a:g?g[0].a:ni?ni.it.a||'':''});toast('اتضاف لقايمتك ❤️')}saveWish();refreshHearts();renderWish()}
  if(u){wish=wish.filter(w=>w.k!==u.dataset.unwish);saveWish();refreshHearts();renderWish()}
});
let browseN=30;
function renderBrowse(){
  syncSortOptions();
  const sort=$('psort').value,max=+$('pmax').value||0,onlyOff=$('poffer').checked;
  let gs=[];
  for(const g0 of GROUPS.values()){
    const g=g0.filter(b=>storeOn.has(b.s)); if(!g.length)continue;
    const b=best(g); if(max&&(!egp(b)||b.p>max))continue; const d=Math.max(...g.map(disc)); if((onlyOff||sort==='disc')&&!d)continue;   // أكبر خصم: الكتب اللي عليها خصم فعلاً بس
    gs.push({g,p:b.p,d,t:g[0].t,e:egp(b)});
  }
  const rk=(g,k)=>Math.min(...g.map(b=>b[k]||1e9));
  gs.sort(sort==='pop'?(a,b)=>rk(a.g,'pop')-rk(b.g,'pop')||b.g.length-a.g.length||b.d-a.d:sort==='new'?(a,b)=>rk(a.g,'new')-rk(b.g,'new')||b.g.length-a.g.length:sort==='low'?(a,b)=>b.e-a.e||a.p-b.p:sort==='high'?(a,b)=>b.e-a.e||b.p-a.p:sort==='az'?(a,b)=>a.t.localeCompare(b.t,'ar'):(a,b)=>b.d-a.d||a.p-b.p);
  $('poffers').innerHTML=!BOOKS.length?'<div class="empty">الكتب هتظهر هنا أول ما الأسعار تتحمّل من المتاجر.</div>':!gs.length&&sort!=='disc'?`<div class="empty">${storeSel&&fieldSel.size?'لا توجد معلومات متوفرة لدينا عن وجود هذا المجال ('+[...fieldSel].map(t=>esc(TAGS[t])).join(' أو ')+') في هذه الدار.':'مفيش كتب بالاختيارات دي. جرّب تشيل مجال أو تغيّر الاختيار.'}</div>`:
    ((sort==='pop'||sort==='new')&&gs.length&&!gs.some(x=>x.g.some(b=>b[sort]))?`<p class="note" role="status">${sort==='pop'?'الأشهر':'الأحدث إصدارًا'}: موقع الدار/المتجر ده مش بينشر الترتيب ده، فمقدرناش نرتّب بيه. النتايج دي مرتّبة حسب الأكتر تواجدًا في المواقع ثم الأكبر خصمًا. جرّب «أبجدي» أو «الأرخص».</p>`:'')+
    (sort==='disc'&&!gs.length?'<div class="empty">مفيش كتب عليها خصم في اختيارك ده على المواقع الرسمية.</div>':'')+`<p class="sm">${cn(gs.length,'book')}${sort==='disc'?' بخصم':''}</p>`+gs.slice(0,browseN).map(x=>groupCard(x.g)).join('')+(gs.length>browseN?`<button class="btn g" id="pmore" style="width:100%">عرض المزيد</button>`:'');
  const m=$('pmore'); if(m) m.onclick=()=>{browseN+=30;renderBrowse()};
}

function renderChips(){
  if(!storeOn) setStoreSel(null);
  const cnt={};BOOKS.forEach(b=>cnt[b.s]=(cnt[b.s]||0)+1);
  const nm=s=>shortName(s.name).length<3?s.name:shortName(s.name);
  const q=norm($('pstq').value), ks=q.split(' ').filter(Boolean);
  let h='';
  if(storeSel){const s=STORES.find(x=>x.id===storeSel)||{name:storeSel};h+=`<button data-st="" aria-pressed="true">✓ الدار: ${esc(nm(s))} ✕ <span class="sm">إلغاء</span></button>`}
  if(ks.length){
    const m=STORES.filter(s=>cnt[s.id]&&s.id!==storeSel&&ks.every(k=>norm(s.name).includes(k)||norm(nm(s)).includes(k))).slice(0,8);
    h+=m.length?m.map(s=>`<button data-st="${s.id}" aria-pressed="false">${esc(nm(s))} <span class="sm">${cnt[s.id]}</span></button>`).join(''):'<span class="sm">مفيش دار بالاسم ده فيها كتب متحمّلة.</span>';
  }
  // مفيش اقتراحات دور: عشان مايبقاش فيه انحياز لدار عن دار، الدار بتتختار بالبحث بالاسم بس
  $('pstores').innerHTML=h;
  const all=STORES.filter(s=>cnt[s.id]&&(!priceHall||s.id===storeSel||storeStands(s.id).some(p=>p.hall===priceHall))&&(!fieldSel.size||s.id===storeSel||[...fieldSel].some(t=>(STORE_TAGS[s.id]||new Set()).has(t)))).sort((x,y)=>cnt[y.id]-cnt[x.id]||x.name.localeCompare(y.name,'ar'));   // كل الدور، من الأكتر كتباً أونلاين للأقل
  $('pstsel').innerHTML=`<option value="">📋 كل الدور (${all.length.toLocaleString('ar-EG')})${priceHall?' في قاعة '+priceHall:''}: من الأكتر كتباً أونلاين للأقل</option>`+all.map(s=>`<option value="${esc(s.id)}"${s.id===storeSel?' selected':''}>${esc(nm(s))} (${cnt[s.id].toLocaleString('ar-EG')})</option>`).join('');
  $('phalls').innerHTML=[0,1,2,3,4,5,6].map(x=>`<button data-ph="${x}" aria-pressed="${priceHall===x}">${x?'قاعة '+x:'كل القاعات'}</button>`).join('');
  const fc={};Object.keys(TAGS).forEach(t=>fc[t]=STORES.filter(st=>!storeSel||st.id===storeSel).reduce((n,st)=>n+((STORE_TAGS[st.id]||new Set()).has(t)?(cnt[st.id]||0):0),0));
  $('pfields').innerHTML=Object.entries(TAGS).filter(([t])=>fc[t]>0||fieldSel.has(t)).map(([t,v])=>`<button class="tag" data-fld="${t}" aria-pressed="${fieldSel.has(t)}">${TAGI[t]} ${esc(v)} <span class="sm">${fc[t].toLocaleString('ar-EG')}</span></button>`).join('');
  const n=BOOKS.filter(b=>storeOn.has(b.s)).length, who=storeSel?'الدار: '+nm(STORES.find(s=>s.id===storeSel)||{name:storeSel}):(priceHall?'كل الدور في قاعة '+priceHall:'كل الدور');
  $('psum').textContent=`${who}${storeSel&&priceHall?' · قاعة '+priceHall:''}${fieldSel.size?' · المجالات: '+[...fieldSel].map(t=>TAGS[t]).join('، '):''} ← عدد الكتب الجاهزة للعرض: ${n.toLocaleString('ar-EG')}`;
}
function markStale(){ if(shown) $('pstale').hidden=false }
function renderPrices(){
  shown=false; $('pstale').hidden=true;
  renderChips();
  $('poffers').innerHTML=BOOKS.length?'':'<div class="empty">الكتب هتظهر هنا أول ما الأسعار تتحمّل من المتاجر.</div>';
  renderWish();
  $('pinfo').innerHTML=BOOKS.length?`📦 فيه <b>${cn(BOOKS.length,'book')}</b> من ${cn(new Set(BOOKS.map(b=>b.s)).size,'site')}${GEN?` · آخر تحديث ${esc(new Date(GEN).toLocaleDateString('ar-EG'))}`:''}. الأسعار والتوفر حسب آخر تحديث، وممكن يتغيّروا على المواقع الرسمية في أي وقت.`:'📦 الأسعار بتتجمع من مواقع دور النشر والمتاجر الرسمية. لو لسه مش ظاهرة، ارجع بعد شوية.';
  if($('pq').value) searchBooks($('pq').value);
}
$('pgo').onclick=()=>{
  if(!storeSel&&!fieldSel.size&&!priceHall){           // مفيش اختيار خالص: منعرضش حاجة ونطلب اختيار
    shown=false;$('pstale').hidden=true;
    $('poffers').innerHTML='<div class="empty" role="alert">⚠️ اختار حاجة الأول: <b>القاعة</b> أو <b>المجال</b> أو <b>الدار</b>، وبعدين دوس «اعرض الكتب».</div>';
    toast('اختار القاعة أو المجال أو الدار الأول');
    const o=$('poffers');if(o.scrollIntoView)o.scrollIntoView({behavior:'smooth',block:'nearest'});
    return}
  shown=true;$('pstale').hidden=true;browseN=30;renderBrowse();const o=$('poffers');if(o.scrollIntoView)o.scrollIntoView({behavior:'smooth',block:'start'})};
function pickStore(id){setStoreSel(id&&storeSel!==id?id:null);
  if(storeSel){                                   // القاعة بتتحط أوتوماتيك من جناح الدار (لو في قاعة واحدة)، والمجالات المختارة بتفضل
    const hs=[...new Set(storeStands(storeSel).map(p=>p.hall))];
    if(hs.length===1){if(!hallAuto)hallAuto={prev:priceHall};hallAuto.val=hs[0];priceHall=hs[0]}
    else if(hallAuto){priceHall=hallAuto.prev;hallAuto=null}
  }else if(hallAuto){if(priceHall===hallAuto.val)priceHall=hallAuto.prev;hallAuto=null}
  recomputeOn();$('pstq').value='';renderChips();
  if(storeSel){shown=true;$('pstale').hidden=true;browseN=30;renderBrowse();const o=$('poffers');if(o.scrollIntoView)o.scrollIntoView({behavior:'smooth',block:'start'})}   // اختيار الدار بيعرض كتبها فوراً
  else{shown=false;$('pstale').hidden=true;$('poffers').innerHTML=''}}
$('pstores').addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(b)pickStore(b.dataset.st)});
$('pstsel').addEventListener('change',e=>{const id=e.target.value;if(id)pickStore(id);else if(storeSel)pickStore(null)});
$('pstq').addEventListener('input',()=>renderChips());
$('phalls').addEventListener('click',e=>{const b=e.target.closest('[data-ph]');if(!b)return;priceHall=+b.dataset.ph;store.set('priceHall',priceHall);hallAuto=null;if(storeSel){setStoreSel(null);$('poffers').innerHTML='';shown=false}else recomputeOn();renderChips();markStale()});
$('pfields').addEventListener('click',e=>{const b=e.target.closest('[data-fld]');if(!b)return;const t=b.dataset.fld;
  fieldSel.has(t)?fieldSel.delete(t):fieldSel.add(t);recomputeOn();renderChips();
  if(storeSel){shown=true;$('pstale').hidden=true;browseN=30;renderBrowse()}else markStale()});   // مع الدار: النتايج بتتحدّث فوراً
// بحث متسامح مع الأخطاء الإملائية: الكلمة تتطابق لو بتبدأ بيها، أو بينها وبين كلمة في العنوان فرق حرف (أو 2 للكلمات الطويلة)
function lev(a,b,max){
  if(Math.abs(a.length-b.length)>max)return max+1;
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const cur=[i];let mn=i;
    for(let j=1;j<=b.length;j++){const v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));cur[j]=v;if(v<mn)mn=v}
    if(mn>max)return max+1;prev=cur}
  return prev[b.length];
}
const stemAl=w=>w.replace(/^ال/,'');
function fuzzyHit(ks,b){
  const w=b._w||(b._w=b._n.split(' ').map(stemAl));
  return ks.every(k=>{k=stemAl(k);const t=k.length<4?0:k.length<8?1:2;return w.some(x=>x.startsWith(k)||(t&&lev(x,k,t)<=t))});
}
function searchBooks(q){
  const ks=norm(q).split(' ').filter(Boolean),out=$('pres');
  if(!ks.length){out.innerHTML='';return}
  const POOL=BOOKS.concat(CATALOG);                             // ومعاهم الكتب اللي من غير سعر أو نافدة (بتظهر بملاحظة)
  let hits=POOL.filter(b=>storeOn.has(b.s)&&ks.every(k=>b._n.includes(k))),fuzzy=false;
  if(!hits.length){hits=POOL.filter(b=>storeOn.has(b.s)&&fuzzyHit(ks,b));fuzzy=hits.length>0}
  const groups=new Map(); hits.forEach(b=>{if(!groups.has(b._k))groups.set(b._k,[]);groups.get(b._k).push(b)});
  const nq=norm(q),rank=g=>g[0]._n.startsWith(nq)?2:g[0]._n.includes(nq)?1:0;       // العنوان اللي بيبدأ بالبحث الأول، بعدين اللي فيه العبارة كلها
  const gs=[...groups.values()].sort((a,b)=>rank(b)-rank(a)||b.length-a.length||Math.min(...a.map(pv))-Math.min(...b.map(pv))).slice(0,30);
  const links=STORES.filter(s=>storeOn.has(s.id)&&s.base).map(s=>{let host='';try{host=new URL(s.base).host}catch(_){}return `<button class="ic" data-leave="https://www.google.com/search?q=${encodeURIComponent(q+' site:'+host)}">🔎 ${esc(s.name)}</button>`}).join('');
  out.innerHTML=(fuzzy?'<p class="sm" role="status">مفيش نتيجة بالكتابة دي بالظبط. دي نتايج قريبة منها:</p>':'')+(gs.length?gs.map(groupCard).join(''):`<div class="empty">${BOOKS.length?'مفيش نتيجة في الأسعار المتحمّلة.':'لسه مفيش أسعار متحمّلة.'} تقدر تدوّر على الكتاب ده في مواقع المتاجر:</div>`)+
    `<div class="qlinks">${links}</div>`;
}
$('pf').addEventListener('submit',e=>{e.preventDefault();searchBooks($('pq').value)});
['pmax'].forEach(id=>$(id).addEventListener('input',markStale));
['psort','poffer'].forEach(id=>$(id).addEventListener('change',()=>{if(shown){$('pstale').hidden=true;browseN=30;renderBrowse()}else markStale()}));   // تغيير الترتيب أو «عليه خصم» بيحدّث النتايج فوراً
$('preset').onclick=()=>{                          // زرار «ابدأ من جديد»: يمسح البحث وكل الفلاتر ويرجّع الصفحة زي أول مرة
  $('pq').value='';$('pres').innerHTML='';$('pstq').value='';
  $('pmax').value='';$('poffer').checked=false;$('psort').value='pop';
  fieldSel.clear();priceHall=0;store.set('priceHall',0);hallAuto=null;setStoreSel(null);
  shown=false;$('pstale').hidden=true;$('poffers').innerHTML='';browseN=30;
  renderChips();window.scrollTo({top:0,behavior:'smooth'});toast('اتمسح كل حاجة ✓ ابدأ من الأول');
};

/* safe link */
/* بنفتح بس مواقع المتاجر ودور النشر المسجّلة عندنا + بحث جوجل وفيسبوك وواتساب، وأي رابط تاني بيتتجاهل */
const FIXED_HOSTS=['goodreads.com','google.com','facebook.com','wa.me','instagram.com','x.com','twitter.com','youtube.com','tiktok.com','linkedin.com','github.com'];
let _okh=null;
function hostOf(u){try{return new URL(u).hostname.toLowerCase().replace(/^www\./,'')}catch(_){return ''}}
function hostOK(u){
  if(!_okh){
    _okh=new Set(FIXED_HOSTS);
    STORES.forEach(s=>{const h=hostOf(s.base);if(h)_okh.add(h)});
    PUBS.forEach(p=>Object.values(p.links||{}).forEach(l=>{const h=hostOf(l);if(h)_okh.add(h)}));
  }
  const h=hostOf(u);if(!h)return false;
  for(const o of _okh){if(h===o||h.endsWith('.'+o))return true}
  return false;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-leave]'); if(!b)return; e.preventDefault();
  const u=b.dataset.leave; if(!/^https?:\/\//.test(u))return; const plain=/^http:/.test(u);
  if(!hostOK(u)){toast('الرابط ده مش من المواقع المعتمدة في الدليل');return} let host='';try{host=new URL(u).host}catch(_){return}
  $('leave-c').innerHTML=`<b>هتخرج من الدليل</b><p class="sm" style="margin:6px 0 0">هيفتح موقع:</p><p dir="ltr" style="margin:2px 0;font-weight:800">${esc(host)}</p><p class="sm">الأسعار في الدليل حسب آخر تحديث من الموقع الرسمي، وللمقارنة والتصفح بس. ممكن تختلف على الموقع نفسه وفي المعرض.</p>${plain?'<p class="sm" role="alert">⚠️ الموقع ده مش مشفّر (http)، ماتكتبش عليه بيانات حساسة.</p>':''}`;
  $('leave-go').href=b.hasAttribute('data-utm')?utm(u):u;
  try{$('leave').showModal()}catch(_){window.location.href=$('leave-go').href}
});
$('leave-x').onclick=()=>$('leave').close(); $('leave-go').addEventListener('click',()=>setTimeout(()=>$('leave').close(),50));

/* ---------------- global search ---------------- */
const gq=$('gq'),gd=$('gdrop');
gq.addEventListener('focus',()=>{ensureBooks()},{once:true});
gq.addEventListener('input',()=>{
  const q=gq.value.trim(); if(!q){gd.classList.remove('on');return}
  let h='';
  const m=q.toUpperCase().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/^([A-Z])\s*-?\s*(\d{1,3})$/);
  if(m){const code=m[1]+(+m[2]);for(let hh=1;hh<=6;hh++)if(HALLS.stands[hh][code]){const ps=standPubs(hh,code);h+=`<div class="grp">جناح</div><button data-go="hall-${hh}-${esc(code)}"><b dir="ltr">${esc(code)}</b> · قاعة ${hh}<div class="sub">${ps.map(p=>esc(p.name)).join('، ')||'بدون دار مسجلة'}</div></button>`}}
  const ks=norm(q).split(' ').filter(Boolean);
  const ps=PUBS.filter(p=>ks.every(k=>p._n.includes(k))).slice(0,8);
  if(ps.length) h+=`<div class="grp">دور نشر</div>`+ps.map(p=>`<button data-go="pub-${p.id}"><b>${esc(p.name)}</b><div class="sub">قاعة ${p.hall} · جناح ${p.stand}</div></button>`).join('');
  const bs=BOOKS.length?[...new Set(BOOKS.filter(b=>ks.every(k=>b._n.includes(k))).map(b=>b.t))].slice(0,5):[];
  if(bs.length) h+=`<div class="grp">كتب</div>`+bs.map(t=>`<button data-book="${esc(t)}"><b>${esc(t)}</b><div class="sub">قارن الأسعار</div></button>`).join('');
  h+=`<div class="grp">أسعار</div><button data-book="${esc(q)}">💸 دوّر على «${esc(q)}» في المتاجر</button>`;
  gd.innerHTML=h; gd.classList.add('on');
});
gd.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;gd.classList.remove('on');gq.blur();if(b.dataset.book){$('pq').value=b.dataset.book;if(curView==='prices')searchBooks(b.dataset.book);else go('prices')}});
gq.addEventListener('keydown',e=>{if(e.key==='Enter'){const f=gd.querySelector('button');if(f)f.click()}if(e.key==='Escape')gd.classList.remove('on')});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.gs'))gd.classList.remove('on')});

/* ---------------- start ---------------- */
load().then(()=>{renderHome();saveTour();saveWish();addEventListener('hashchange',route);route()}).catch(err=>{document.body.insertAdjacentHTML('afterbegin',`<p style="padding:20px">حصل خطأ في تحميل البيانات.</p>`);console.error(err)});
