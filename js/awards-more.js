/* ➕➕ كتب الجوايز، الجزء التالت (بيتحمّل بعد awards-plus.js):
   🔥 في المنافسة دلوقتي (AW.live)، 🎤 ندوات كتّاب الجوايز (data/events.json)، فلتر بالقاعة وقسم «كتب جوايز في القاعة دي»،
   كتب الأطفال الفايزة في ركن الأسرة، ردود مساعد المعرض عن الجوايز، وطباعة القايمة مرتبة بالقاعة. */
(function(){
const X=window.AWX;if(!X)return;
const css=document.createElement('style');
css.textContent=`.aw-live{background:var(--card);border:2px solid #e8590c;border-radius:14px;padding:10px 12px;margin:8px 0}
.aw-live .it{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}
.aw-fire{display:inline-block;border-radius:99px;padding:1px 9px;font-size:12.5px;font-weight:800;background:#ffe3d3;color:#8a2a00}
html[data-theme=dark] .aw-fire{background:#4a2516;color:#ffc2a3}@media (prefers-color-scheme:dark){:root:not([data-theme]) .aw-fire{background:#4a2516;color:#ffc2a3}}
.aw-ev{font-size:13px;margin-top:4px}
.aw-hb{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.aw-hb .tag[aria-pressed=true]{border-color:var(--acc);background:var(--acc2);color:var(--acc);font-weight:700}
#aw-print{display:none}
@media print{body.awp>*:not(#aw-print){display:none!important}body.awp #aw-print{display:block!important;direction:rtl;color:#000;background:#fff;font:12.5px/1.6 Tahoma,Arial,sans-serif}
#aw-print h1{font-size:18px;margin:0 0 4px}#aw-print h2{font-size:14px;margin:10px 0 4px;padding:3px 6px;background:#eee;border:1px solid #000}
#aw-print table{width:100%;border-collapse:collapse}#aw-print th,#aw-print td{border:1px solid #000;padding:3px 5px;text-align:right;vertical-align:top}#aw-print tr{break-inside:avoid}}`;
document.head.appendChild(css);
const S=X.SHORT,key=X.key;
const liveOf=it=>X.live().find(l=>l.p===it.p&&l.y===it.y);
function standsOf(it,i){X.ensure();const m=new Map();(it.pid||[]).forEach(id=>{const p=BYID[id];if(p&&!p.zone)m.set(p.id,p)});X.sell(i).forEach(({p})=>m.set(p.id,p));return [...m.values()]}

/* 🎤 الندوات: الكاتب اسمه في «people» أو عنوان الفعالية (الاسم كله، كلمتين على الأقل) */
let EV=[];fetch('data/events.json').then(r=>r.ok?r.json():null).then(j=>{EV=((j&&j.events)||[]).map(e=>({...e,_n:norm((e.people||'')+' '+(e.title||''))}));if(EV.length)X.rerender()}).catch(()=>{});
const evFor=a=>{const n=norm(a);if(!n||n.split(' ').length<2)return [];return EV.filter(e=>e._n.includes(n))};
const fd=d=>{try{return new Date(d+'T12:00:00').toLocaleDateString('ar-EG',{weekday:'short',day:'numeric',month:'short'})}catch(_){return d}};

/* 1) الكارت: 🔥 لسه في المنافسة + الندوات */
const _ce=window.awCardExtra;
window.awCardExtra=function(it,i){
  let h='';const l=liveOf(it);
  if(l&&it.st!=='winner')h+=`<div class="row"><span class="aw-fire">🔥 لسه في المنافسة</span><span class="sm">${esc(l.next||l.status||'')}</span></div>`;
  evFor(it.a).slice(0,3).forEach(e=>{h+=`<div class="aw-ev">🎤 ${esc(it.a)} في المعرض: <b>${esc(e.title)}</b> · ${esc(fd(e.day))} ${esc(e.time||'')}${e.place?' · '+esc(e.place):''} <button class="ic" data-ev="${esc(e.id)}">⭐ احفظ الفعالية</button></div>`});
  return h+(_ce?_ce(it,i):'');
};

/* 2) فوق النتايج: 🔥 الدورات الشغالة، وفلتر القاعة، وزرار الطباعة */
let HALL=0;
window.awHallOn=()=>!!HALL;
window.awExtraFilter=(it,i)=>!HALL||standsOf(it,i).some(p=>p.hall===HALL);
const _le=window.awListExtra;
window.awListExtra=function(L){
  let h='';const lv=X.live();
  if(lv.length&&L.length>=X.items().length*0.9){
    h+=`<div class="aw-live"><b>🔥 في المنافسة دلوقتي</b><div class="sm">دورات اتعلنت قوايمها وفايزها لسه، فالكتب دي الكلام كله عليها قبل المعرض وأثناؤه.</div>`+lv.map(l=>{const n=X.items().filter(x=>x.p===l.p&&x.y===l.y).length;return n?`<div class="it"><b>${esc(S[l.p]||l.p)} ${l.y}</b><span class="sm">${esc(l.status)}${l.next?' · الجاي: '+esc(l.next):''}</span><button class="ic" data-awlive="${esc(l.p)}|${l.y}">اعرض الـ${n.toLocaleString('ar-EG')} كتاب</button></div>`:''}).join('')+`</div>`;
  }
  h+=`<div class="aw-hb" role="group" aria-label="القاعة"><button class="tag" data-awh="0" aria-pressed="${!HALL}">كل القاعات</button>${[1,2,3,4,5,6].map(n=>`<button class="tag" data-awh="${n}" aria-pressed="${HALL===n}">قاعة ${n}</button>`).join('')}<button class="tag" data-awprint>🖨️ اطبع القايمة مرتبة بالقاعة</button></div>`;
  return h+(_le?_le(L):'');
};
document.addEventListener('click',e=>{
  const h=e.target.closest('[data-awh]');if(h){HALL=+h.dataset.awh;X.rerender();return}
  const l=e.target.closest('[data-awlive]');if(l){const [p,y]=l.dataset.awlive.split('|');window.awSetFilter({p:[p],y:[+y]});return}
  if(e.target.closest('[data-awprint]'))printList();
});

/* 3) الطباعة: كل كتاب تحت القاعة بتاعة أول مكان ليه */
function printList(){
  const L=X.last().slice(0,400);if(!L.length){toast('مفيش كتب بالاختيارات دي');return}
  const by=new Map(),none=[];
  L.forEach(([it,i])=>{const ps=standsOf(it,i).sort((a,b)=>a.hall-b.hall||standSort(a,b));if(!ps.length){none.push([it,ps]);return}const hh=ps[0].hall;if(!by.has(hh))by.set(hh,[]);by.get(hh).push([it,ps])});
  const row=([it,ps])=>`<tr><td><b>${esc(it.t)}</b><br>${esc(it.a||'')}</td><td>${esc(S[it.p]||it.p)} ${it.y} · ${esc(X.STG[it.st]||'')}</td><td>${ps.slice(0,4).map(p=>esc(shortName(p.name))+' (ق'+p.hall+' '+esc(p.stand)+')').join('<br>')||'—'}</td><td style="width:22px"></td></tr>`;
  const tb=rows=>`<table><tr><th>الكتاب</th><th>الجايزة</th><th>فين في المعرض</th><th>✓</th></tr>${rows.map(row).join('')}</table>`;
  let h=`<h1>🏆 كتب الجوايز اللي هدوّر عليها · معرض القاهرة للكتاب 2027</h1><p>${cn(L.length,'book')}. الأماكن حسب مواقع الدور، فاتأكد من الجناح.</p>`;
  [...by.keys()].sort().forEach(k=>{h+=`<h2>قاعة ${k}</h2>`+tb(by.get(k).sort((a,b)=>standSort(a[1][0],b[1][0])))});
  if(none.length)h+=`<h2>مالهاش مكان معروف في المعرض</h2>`+tb(none);
  let box=$('aw-print');if(!box){box=document.createElement('div');box.id='aw-print';document.body.appendChild(box)}
  box.innerHTML=h;document.body.classList.add('awp');
  const done=()=>{document.body.classList.remove('awp');window.removeEventListener('afterprint',done)};window.addEventListener('afterprint',done);
  setTimeout(()=>{try{window.print()}catch(_){}setTimeout(done,1500)},50);
}

/* 4) صفحة القاعة: كتب جوايز عند دور القاعة دي */
const _open=window.openHall;
if(typeof _open==='function')window.openHall=function(h){const r=_open.apply(this,arguments);try{hallBox(h)}catch(_){}return r};
function hallBox(h){
  const lst=$('hall-list');if(!lst||!X.ready())return;
  let b=$('aw-hall');if(!b){b=document.createElement('details');b.id='aw-hall';b.className='aw-d';lst.parentNode.insertBefore(b,lst.nextSibling)}
  const L=X.items().map((it,i)=>[it,i]).filter(([it,i])=>standsOf(it,i).some(p=>p.hall===h)).sort((a,b)=>b[0].y-a[0].y||X.ORD[a[0].st]-X.ORD[b[0].st]);
  if(!L.length){b.hidden=true;return}b.hidden=false;
  b.innerHTML=`<summary>🏆 كتب جوايز عند دور القاعة دي (${L.length.toLocaleString('ar-EG')})</summary>`+L.slice(0,25).map(([it,i])=>{const ps=standsOf(it,i).filter(p=>p.hall===h);return `<div class="aw-it"><b>${esc(it.t)}</b><div class="sm">${esc(it.a||'')} · ${esc(X.lbl(it))}</div><div class="row">${ps.slice(0,3).map(p=>`<button class="ic" data-go="hall-${h}-${esc(p.stand)}">📍 ${esc(shortName(p.name))} · <bdi dir="ltr">${esc(p.stand)}</bdi></button>`).join('')}</div></div>`}).join('')+`<button class="ic" data-awhall="${h}">كل كتب الجوايز في قاعة ${h} ←</button>`+(booksReady?'':'<p class="sm">لما الأسعار تتحمّل، بتظهر كمان الكتب اللي بتبيعها مكتبات القاعة.</p>');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-awhall]');if(!b)return;HALL=+b.dataset.awhall;window.awSetFilter({})});
(X.loaded?X.loaded():X.load()).then(()=>{try{if(curView==='hall')hallBox(H)}catch(_){}});   // مابيبدأش التحميل، بيستنى awards.js

/* 5) ركن الأسرة: كتب أطفال فازت بجوايز */
const _fam=window.renderFamily;
if(typeof _fam==='function')window.renderFamily=function(){const r=_fam.apply(this,arguments);try{famBox()}catch(_){}return r};
function famBox(){
  const v=$('v-family');if(!v)return;if(!X.ready()){X.load().then(famBox);return}
  const L=X.items().map((it,i)=>[it,i]).filter(([it])=>it.g==='kids'&&it.st==='winner').map(([it,i])=>[it,i,standsOf(it,i)]).filter(x=>x[2].length).sort((a,b)=>b[0].y-a[0].y);
  if(!L.length||$('aw-fam'))return;
  const d=document.createElement('div');d.id='aw-fam';
  d.innerHTML=`<div class="sec">🏆 كتب أطفال فازت بجوايز وموجودة في المعرض (${L.length.toLocaleString('ar-EG')})</div>`+L.slice(0,8).map(([it,i,ps])=>`<div class="fam-row"><div class="grow"><b>${esc(it.t)}</b><span class="sm" style="display:block">${esc(it.a||'')} · ${esc(X.lbl(it))}</span></div>${ps.slice(0,2).map(p=>`<button class="ic" data-go="hall-${p.hall}-${esc(p.stand)}">📍 ق${p.hall} <bdi dir="ltr">${esc(p.stand)}</bdi></button>`).join('')}</div>`).join('')+`<button class="ic" data-awkids>كل كتب الأطفال في الجوايز ←</button>`;
  const btns=v.querySelector('.fam-btns');if(btns)btns.insertAdjacentElement('afterend',d);else v.appendChild(d);
}
document.addEventListener('click',e=>{if(e.target.closest('[data-awkids]'))window.awSetFilter({g:['kids']})});

/* 6) مساعد المعرض: «إيه روايات البوكر اللي في المعرض؟» «مين كسب كتارا 2025؟» */
const PK=[['ipaf',/بوكر|البوكر|العالميه للروايه/],['katara',/كتارا/],['zayed',/زايد/],['sawiris',/ساويرس/],['mahfouz',/نجيب محفوظ/],['multaqa',/الملتقي/],['etisalat',/اتصالات/],['cairo_fair',/جوائز المعرض|جايزه المعرض|جوايز المعرض/],['hamad',/الشيخ حمد/],['shoman_kids',/شومان/]];
window.asstAwards=async function(raw,t){
  if(!/جايز|جوايز|جوائز|بوكر|كتارا|زايد|ساويرس|نجيب محفوظ|الملتقي|فاز|فازت|كسب|كسبت|مرشح|ترشح|القايمه القصيره|القائمه القصيره|القايمه الطويله/.test(t))return null;
  await X.load();
  const ps=PK.filter(([,rx])=>rx.test(t)).map(([p])=>p),ym=AR_Y(raw),win=/فاز|فازت|كسب|كسبت|الفايز|الفائز/.test(t),live=/دلوقتي|الحاليه|السنه دي|2027|المنافسه/.test(t);
  if(!ps.length&&!/جايز|جوايز|جوائز/.test(t))return null;
  if(!booksReady)await ensureBooks();X.ensure();
  let L=X.items().map((it,i)=>[it,i]).filter(([it])=>(!ps.length||ps.includes(it.p))&&(!ym||it.y===ym)&&(!win||it.st==='winner')&&(!live||liveOf(it)));
  if(!ym&&!live&&L.length){const y=Math.max(...L.map(([it])=>it.y));if(win||ps.length)L=L.filter(([it])=>it.y>=y-(win?4:0))}
  const inFair=L.map(([it,i])=>[it,i,standsOf(it,i)]).filter(x=>x[2].length);
  if(!L.length)return 'مالقيتش كتب في الجوايز بالسؤال ده. جرّب اسم الجايزة والسنة، زي «مين كسب البوكر 2024؟».';
  const show=(inFair.length?inFair:L.map(([it,i])=>[it,i,[]])).sort((a,b)=>b[0].y-a[0].y||X.ORD[a[0].st]-X.ORD[b[0].st]).slice(0,5);
  const title=ps.length?ps.map(p=>S[p]||p).join(' و'):'الجوايز';
  let h=`🏆 ${esc(title)}${ym?' '+ym:''}${win?' (الفايزين)':''}: ${cn(L.length,'book')}، منهم ${inFair.length.toLocaleString('ar-EG')} ليهم مكان في المعرض.<ul>`+show.map(([it,i,st])=>`<li><b>${esc(it.t)}</b> · ${esc(it.a||'')} <span class="sub">(${esc(X.lbl(it))})</span><br>${st.length?st.slice(0,2).map(p=>`<button class="ic" data-pub="${p.id}">📍 ${esc(shortName(p.name))} · ${p.hall}/${esc(p.stand)}</button>`).join(' '):'<span class="sub">مالوش مكان معروف في المعرض</span>'}</li>`).join('')+'</ul>';
  h+=`<div class="btns"><button class="ic" data-go="awards" data-awq="">🏆 افتح كتب الجوايز</button></div>`;
  return h;
};
const AR_Y=s=>{const m=String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/\b(20[0-2]\d)\b/);return m?+m[1]:0};

/* 7) شارة 🔥 جنب الكتاب اللي لسه في المنافسة (في الأسعار وقائمتي) */
const _tag=window.awardTag;
window.awardTag=function(t,a){const h=_tag?_tag(t,a):'';if(!h)return h;const L=X.byKey(key(t)).filter(it=>liveOf(it)&&it.st!=='winner');return L.length&&!h.includes('🌍')?h.replace('class="awb"','class="awb" title="لسه في المنافسة"').replace(/">/, '">🔥 '):h};
})();
document.addEventListener('click',e=>{const b=e.target.closest('#v-awards [data-ev]');if(b)setTimeout(()=>toast('اتحفظت في فعالياتي ⭐'),0)});
