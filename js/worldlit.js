/* 🌍 أدب من حول العالم (#world، طلب عمر):
   المناطق ← البلاد («أدب مصري»، «أدب ياباني»…) ← أعمال مختارة: الأشهر والكلاسيكيات واللي ليها جوايز.
   البيانات من data/world-lit.json (بيبنيه tools/build_worldlit.py). كل عمل ليه مصدر منشور (src).
   العربي بعنوانه الأصلي، والمترجم بعنوان ترجمته العربية المنشورة.
   مين بيبيعه في المعرض: نفس العنوان في متاجر الدور (GROUPS/CGROUPS)، ولو المتجر كاتب مؤلف لازم يشترك في اسم مع الكاتب،
   ولو مش كاتب مؤلف لازم العنوان يكون مميز (زي قاعدة كتب الجوايز)، عشان العناوين القصيرة المتكررة ماتتلخبطش.
   الترتيب: البلاد بترتيب المناطق، والأعمال عشوائي جوه كل بلد (مرة في كل فتحة للموقع) عشان مفيش عمل أو دار تتقدّم. */
(function(){
let WL=null,wlP=null;
const num=n=>Number(n).toLocaleString('ar-EG');
const nW=n=>n===1?'عمل واحد':n===2?'عملين':n<=10?num(n)+' أعمال':num(n)+' عمل';
const S={r:'',why:'',fair:false,q:'',mix:false};const OPEN=new Set();let ORDER=new Map(),MIX=null;
const WHY={famous:'⭐ من الأشهر',classic:'📜 كلاسيكي',award:'🏆 جوايز',selected:'✨ مختارات'};
const GEN={story:'قصص',poetry:'شعر',drama:'مسرح',memoir:'سيرة',other:'أدب'};
const flag=c=>/^[a-z]{2}$/.test(c)?String.fromCodePoint(...[...c.toUpperCase()].map(x=>0x1F1E6+x.charCodeAt(0)-65)):'';
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const bkey=t=>kFix(norm(String(t||'').replace(/\(.*?\)|\[.*?\]/g,'')));
const toks=s=>norm(s).split(' ').filter(w=>w.length>=3);
const distinct=k=>{const w=k.split(' ');return (w.length>=2&&k.length>=7)||(w.length===1&&k.length>=8)};
const label=c=>'أدب '+(c.adj||c.name);
function load(){return wlP||(wlP=fetch('data/world-lit.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{WL=j;
  (WL.regions||[]).forEach(r=>r.countries.forEach(c=>{c.r=r;c.works.forEach(w=>{w.c=c;w._k=bkey(w.t);w._n=norm(w.t+' '+w.a+' '+(w.ot||'')+' '+c.name+' '+label(c)+' '+(w.pub||[]).map(p=>p.n).join(' ')+' '+(w.tr||''))})}))}).catch(()=>{WL={regions:[]}}))}
const countries=()=>(WL?WL.regions:[]).flatMap(r=>r.countries);
const works=()=>countries().flatMap(c=>c.works);
/* نسخ العمل في متاجر الدور (ليها سعر، أو من غير سعر) */
function copies(w){
  if(typeof booksReady==='undefined'||!booksReady)return [];
  const at=toks(w.a),ok=b=>b.a?at.some(x=>toks(b.a).includes(x)):distinct(w._k);
  return [...(GROUPS.get(w._k)||[]),...((typeof CGROUPS!=='undefined'&&CGROUPS.get(w._k))||[])].filter(ok);
}
function sellers(w){const L=copies(w),m=new Map();L.forEach(b=>storeStands(b.s).forEach(p=>{if(!m.has(p.id))m.set(p.id,p)}));return [...m.values()]}
/* أجنحة الدار اللي نشرت العمل بالعربي (لو ممثلة في المعرض): من الجداول الرسمية، مش محتاجة الأسعار */
const pubStands=w=>(w.pub||[]).flatMap(p=>(p.id||[]).map(id=>BYID[id]).filter(Boolean));
const inFair=w=>pubStands(w).length>0||sellers(w).length>0;
const wkey=w=>{const g=GROUPS.get(w._k);return g&&copies(w).some(b=>g.includes(b))?w._k:'wl:'+w._k};
// للملفات التانية (js/worldlit-plus.js: الاختصار والشارات وصفحة الدار)
window.WLX={load,ready:()=>!!WL,works,countries,copies,sellers,pubStands,label,flag,bkey,toks,distinct};
window.wlInfo=function(k){if(!WL||!String(k).startsWith('wl:'))return null;const w=works().find(x=>'wl:'+x._k===k);
  return w?{it:{t:w.t,a:w.a},pubs:[...new Map([...pubStands(w),...sellers(w)].map(p=>[p.id,p])).values()],label:'🌍 '+label(w.c),price:'اسأل عليه في الجناح'}:null};

const CSS=document.createElement('style');
CSS.textContent=`.wl-card{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:64px;margin:0 0 14px;padding:12px 14px;border:2px solid #2d6fa3;background:var(--card);color:var(--ink);border-radius:16px;font:inherit;text-align:start;cursor:pointer}
.wl-card .sm{font-size:12.5px;color:var(--mute);display:block}
.wl-lbl{margin:10px 0 2px;font-weight:700;font-size:14px}.wl-q{width:100%;box-sizing:border-box;min-height:44px;margin:6px 0;padding:8px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font:inherit}
.wl-tog{display:flex;align-items:center;gap:8px;min-height:44px;margin:4px 0;font-weight:700;cursor:pointer}.wl-tog input{width:20px;height:20px;accent-color:var(--acc)}
.wl-reg{margin:18px 0 6px;font-size:18px}
details.wl-c{border:1.5px solid var(--line);border-radius:14px;margin:6px 0;background:var(--card)}
details.wl-c>summary{display:flex;align-items:center;gap:8px;min-height:48px;padding:8px 12px;cursor:pointer;font-weight:800;list-style:none}
details.wl-c>summary::-webkit-details-marker{display:none}details.wl-c>summary .wl-n{font-weight:600;font-size:13px;color:var(--mute);margin-inline-start:auto}
details.wl-c>summary::after{content:'▾';font-size:18px}details.wl-c[open]>summary::after{content:'▴'}
.wl-body{padding:0 12px 10px}
.wl-w{border-top:1px solid var(--line);padding:10px 0}.wl-w b.wt{font-size:16px}
.wl-b{display:inline-block;margin:3px 0 0 4px;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:700;border:1.5px solid var(--line);background:var(--bg)}
.wl-b.aw{border-color:#c99a2e}
.wl-where{margin-top:4px}.wl-pub{margin-top:4px}.linkish{border:0;background:none;color:var(--acc);text-decoration:underline;font:inherit;cursor:pointer;padding:0;min-height:0}.wl-w .act{margin-top:6px}`;
document.head.appendChild(CSS);

const sec=document.createElement('section');sec.className='view';sec.id='v-world';(document.querySelector('main')||$('v-home').parentNode).appendChild(sec);

function workRow(w,showC){
  const L=copies(w),ps=sellers(w),pr=L.filter(b=>b.p>0&&b.st!==false),b=pr.length?pr.reduce((m,x)=>x.p<m.p?x:m):null;
  const k=wkey(w),on=wish.some(x=>x.k===k),meta=[w.ot?`<bdi>${esc(w.ot)}</bdi>`:'',w.y?num(w.y).replace(/٬/g,''):'',w.g?GEN[w.g]||'':''].filter(Boolean).join('، ');
  let h=`<div class="wl-w"><b class="wt">${esc(w.t)}</b> ${typeof grBook==='function'?grBook(w.t,w.a):''}`+
    `<div class="sm">✍️ ${esc(w.a)}${w.tr?'، ترجمة: '+esc(w.tr):''}${showC?`، ${flag(w.c.id)} ${esc(label(w.c))}`:''}</div>`+
    (meta?`<div class="sm">${meta}</div>`:'')+
    `<div>${(w.why||[]).filter(x=>x!=='award').map(x=>`<span class="wl-b">${WHY[x]}</span>`).join('')}${w.aw?`<span class="wl-b aw">🏆 ${esc(w.aw)}</span>`:''}</div>`;
  const st=(p)=>`<a href="#pub-${p.id}">${esc(p.name)}</a> (<a href="#hall-${p.hall}-${p.stand}">قاعة ${p.hall}، جناح <bdi dir="ltr">${esc(p.stand)}</bdi></a>)`;
  if(w.pub&&w.pub.length){h+=`<div class="sm wl-pub">🏢 ${w.ot?'الترجمة العربية صادرة عن':'الناشر'}: ${w.pub.map(p=>{const ss=(p.id||[]).map(id=>BYID[id]).filter(Boolean);return esc(p.n)+(p.c?` (${esc(p.c)})`:'')+(ss.length?`، 📍 في المعرض: ${ss.map(st).join('، ')}`:'')}).join(' / ')}${w.psrc?` <button class="linkish" type="button" data-leave="${esc(w.psrc)}" aria-label="مصدر دار النشر">(المصدر)</button>`:''}</div>`}
  const pset=new Set(pubStands(w).map(p=>p.id)),others=ps.filter(p=>!pset.has(p.id));
  if(!booksReady)h+='<div class="sm wl-where">⏳ بندوّر عليه في متاجر دور المعرض…</div>';
  else if(others.length||(ps.length&&!pset.size))h+=`<div class="sm wl-where">📍 ${pset.size?'ومتاح كمان عند':'موجود في المعرض عند'}: ${(pset.size?others:ps).slice(0,4).map(st).join('، ')}${(pset.size?others:ps).length>4?` و${num((pset.size?others:ps).length-4)} كمان`:''}</div>`+
    (b?`<div class="sm">💸 أرخص سعر أونلاين: <b>${fmt(b.p,b.c)}</b></div>`:'<div class="sm">السعر غير متاح أونلاين، اتأكد من الجناح</div>');
  else if(b)h+=`<div class="sm">💸 أرخص سعر أونلاين: <b>${fmt(b.p,b.c)}</b></div>`;
  h+=`<div>${wishBtn(k,w.t,on)} <button class="act" data-leave="${esc(w.src)}" aria-label="مصدر المعلومة عن ${esc(w.t)}">📰 المصدر</button></div></div>`;
  return h;
}
function match(w){
  if(S.why&&!(w.why||[]).includes(S.why))return false;
  if(S.q){const q=norm(S.q);if(!w._n.includes(q))return false}
  if(S.fair&&!inFair(w))return false;
  return true;
}
const ordered=c=>{if(!ORDER.has(c.id))ORDER.set(c.id,shuffle(c.works.slice()));return ORDER.get(c.id)};
window.renderWorld=function(){
  const v=$('v-world');if(!v)return;
  let h='<h2 class="t">🌍 أدب من حول العالم</h2><p class="sm">أشهر الأعمال الأدبية والكلاسيكيات واللي خدت جوايز، من كل بلد. الأدب العربي بعنوانه الأصلي، والأجنبي بعنوان ترجمته العربية. جنب كل عمل فين تلاقيه في المعرض وأرخص سعر أونلاين لو موجود عند دار في المعرض، ومصدر المعلومة.</p>';
  if(!WL){v.innerHTML=h+'<div class="empty">بيحمّل…</div>';load().then(()=>{if(curView==='world')renderWorld()});return}
  if(!booksReady)ensureBooks().then(()=>{if(curView==='world')renderWorld()}).catch(()=>{});
  const R=WL.regions||[];
  if(!R.length){v.innerHTML=h+'<div class="empty">مقدرتش أحمّل القايمة. جرّب تاني.</div>';return}
  const nC=countries().length,nWk=works().length;
  h+=`<p class="sm">${nW(nWk)} من ${num(nC)} بلد.</p>`+
    `<input type="search" class="wl-q" id="wl-q" placeholder="دوّر بالعنوان أو الكاتب أو البلد…" aria-label="دوّر في أدب من حول العالم" value="${esc(S.q)}" autocomplete="off">`+
    `<div class="wl-lbl">المنطقة</div><div class="stores" id="wl-reg">${[['','كل العالم','🗺️'],...R.map(r=>[r.id,r.name,r.icon])].map(([id,n,i])=>`<button type="button" data-wlr="${id}" aria-pressed="${S.r===id}"><span aria-hidden="true">${i}</span> ${esc(n)}</button>`).join('')}</div>`+
    `<div class="wl-lbl">نوع الاختيار</div><div class="stores" id="wl-why">${[['','الكل'],['famous',WHY.famous],['classic',WHY.classic],['award','🏆 حاصلة على جوايز'],['selected',WHY.selected]].map(([k,n])=>`<button type="button" data-wlw="${k}" aria-pressed="${S.why===k}">${n}</button>`).join('')}</div>`+
    `<label class="wl-tog"><input type="checkbox" id="wl-fair"${S.fair?' checked':''}> 📍 موجودة في المعرض بس</label>`+
    `<div class="btns" style="margin:6px 0"><button class="btn ok" type="button" id="wl-mix">🎲 تشكيلة من بلاد مختلفة</button>${S.mix?'<button class="btn g" type="button" id="wl-mixoff">⬅️ ارجع للبلاد</button>':''}<button class="btn g" type="button" data-wlall="1">⬇️ افتح الكل</button><button class="btn g" type="button" data-wlall="0">⬆️ اقفل الكل</button></div>`+
    '<div id="wl-res" aria-live="polite"></div>';
  v.innerHTML=h;draw();
};
function draw(){
  const el=$('wl-res');if(!el)return;
  if(S.mix){
    if(!MIX){const cs=shuffle(countries().filter(c=>!S.r||c.r.id===S.r));MIX=cs.slice(0,12).map(c=>{const L=c.works.filter(match);return L.length?L[Math.floor(Math.random()*L.length)]:null}).filter(Boolean)}
    el.innerHTML=MIX.length?`<h3 class="wl-reg">🎲 تشكيلة: عمل من كل بلد</h3><p class="sm">${nW(MIX.length)} من ${num(MIX.length)} بلد مختلف، اختيار عشوائي. دوس «تشكيلة من بلاد مختلفة» تاني لتشكيلة جديدة.</p><div class="wl-body" style="padding:0">${MIX.map(w=>workRow(w,true)).join('')}</div>`:'<div class="empty">مفيش أعمال بالاختيارات دي.</div>';
    return;
  }
  let h='',tot=0;const searching=!!(S.q||S.why||S.fair);
  for(const r of WL.regions){
    if(S.r&&r.id!==S.r)continue;
    const cs=r.countries.map(c=>({c,L:ordered(c).filter(match)})).filter(x=>x.L.length);if(!cs.length)continue;
    h+=`<h3 class="wl-reg"><span aria-hidden="true">${r.icon}</span> ${esc(r.name)}</h3>`;
    for(const {c,L} of cs){tot+=L.length;
      const nf=L.filter(w=>inFair(w)).length,open=OPEN.has(c.id)||(searching&&L.length<=6);
      h+=`<details class="wl-c" data-wlc="${c.id}"${open?' open':''}><summary><span aria-hidden="true">${flag(c.id)}</span> ${esc(label(c))}<span class="wl-n">${nW(L.length)}${nf?`، ${num(nf)} في المعرض`:''}</span></summary><div class="wl-body">${open?L.map(w=>workRow(w)).join(''):''}</div></details>`}
  }
  el.innerHTML=h||'<div class="empty">مفيش أعمال بالاختيارات دي. جرّب تشيل فلتر.</div>';
  if(h&&(S.q||S.why||S.fair))el.insertAdjacentHTML('afterbegin',`<p class="sm">${nW(tot)} بالاختيارات دي.</p>`);
}
function fill(d){const c=countries().find(x=>x.id===d.dataset.wlc);const b=d.querySelector('.wl-body');if(c&&b&&!b.children.length)b.innerHTML=ordered(c).filter(match).map(w=>workRow(w)).join('')}
document.addEventListener('toggle',e=>{const d=e.target;if(!d||!d.matches||!d.matches('details.wl-c'))return;if(d.open){OPEN.add(d.dataset.wlc);fill(d)}else OPEN.delete(d.dataset.wlc)},true);
document.addEventListener('click',e=>{if(curView!=='world')return;
  const r=e.target.closest('[data-wlr]');if(r){S.r=r.dataset.wlr;MIX=null;renderWorld();return}
  const w=e.target.closest('[data-wlw]');if(w){S.why=w.dataset.wlw;MIX=null;renderWorld();return}
  if(e.target.closest('#wl-mix')){S.mix=true;MIX=null;renderWorld();return}
  if(e.target.closest('#wl-mixoff')){S.mix=false;renderWorld();return}
  const a=e.target.closest('[data-wlall]');if(a){const on=a.dataset.wlall==='1';document.querySelectorAll('#v-world details.wl-c').forEach(d=>{d.open=on;if(on){OPEN.add(d.dataset.wlc);fill(d)}else OPEN.delete(d.dataset.wlc)})}
});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='wl-fair'){S.fair=e.target.checked;MIX=null;draw()}});
let tq=0;document.addEventListener('input',e=>{if(!e.target||e.target.id!=='wl-q')return;clearTimeout(tq);tq=setTimeout(()=>{S.q=e.target.value.trim();MIX=null;draw()},200)});
// من البحث العام: يفتح الصفحة على العمل ده
document.addEventListener('click',e=>{const b=e.target.closest('[data-wlq]');if(!b)return;S.q=b.dataset.wlq;S.r='';S.why='';S.fair=false;S.mix=false;if(curView==='world')renderWorld()},true);

/* البحث العام: مجموعة «أدب من حول العالم» */
window.worldSearch=function(q){if(!WL){load();return ''}const n=norm(q);if(n.length<3)return '';
  const out=works().filter(w=>w._n.includes(n)).slice(0,5);
  return out.length?'<div class="grp">أدب من حول العالم</div>'+out.map(w=>`<button data-go="world" data-wlq="${esc(w.t)}">🌍 <b>${esc(w.t)}</b><div class="sub">${esc(w.a)}، ${esc(label(w.c))}</div></button>`).join(''):''};

// كارت في الرئيسية بعد كارت كتب الجوايز
function homeCard(){
  if(document.querySelector('#v-home .wl-card'))return;
  const after=document.querySelector('#v-home .aw-card')||document.querySelector('#v-home .acts');if(!after)return;
  const b=document.createElement('button');b.type='button';b.className='wl-card';b.setAttribute('data-go','world');
  b.innerHTML='<span style="font-size:30px" aria-hidden="true">🌍</span><span style="flex:1"><b>أدب من حول العالم</b><span class="sm">أشهر الأعمال الأدبية من الوطن العربي وأفريقيا وآسيا وأوروبا والأمريكتين: فين تلاقيها في المعرض</span></span><span aria-hidden="true">←</span>';
  after.parentNode.insertBefore(b,after.nextSibling);
}
const tryCard=n=>{if(typeof PUBS!=='undefined'&&PUBS.length&&document.querySelector('#v-home .acts')){homeCard();return}if(n<80)setTimeout(()=>tryCard(n+1),150)};
tryCard(0);
if(location.hash==='#world'&&typeof curView!=='undefined'&&curView!=='world'&&typeof route==='function')setTimeout(()=>{if(curView!=='world')route()},0);
})();
