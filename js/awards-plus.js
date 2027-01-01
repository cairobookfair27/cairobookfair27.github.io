/* ➕ إضافات كتب الجوايز (بيتحمّل بعد awards.js، وبيستخدم window.AWX):
   - في كارت كل كتاب: أضف لقائمتي، واتساب، كل جوايز الكاتب، كتبه في الأسعار، ضيف أماكنه لجولتي.
   - فوق النتايج: «جولة الجوايز» (ضيف أماكن الكتب المتختارة لجولتي)، و«نوّر أماكنها على الخريطة»، وصفحة الكاتب لما النتايج كلها لكاتب واحد.
   - تحت النتايج: كتّاب عالميين حاصلين على نوبل وبوكر وغيرهم (data/intl_authors.json)، ودور نشر فازت كناشر (data/pub_awards.json).
   - على الخريطة: الأجنحة اللي عندها كتب جوايز بتنوّر (زرار في صفحة القاعة). 🏅 جنب الدار اللي فازت كناشر، وقسم في صفحة الدار.
   مفيش ترتيب لدار قبل دار: كل القوايم بالسنة أو بالاسم. */
(function(){
const X=window.AWX;if(!X)return;
const css=document.createElement('style');
css.textContent=`.aw-x{border-top:1px dashed var(--line);padding-top:6px}
.aw-x .act,.aw-x .ic{min-height:40px;font-size:13px}
.aw-top{background:var(--card);border:1.5px solid #c99a2e;border-radius:14px;padding:10px 12px;margin:6px 0 10px}
.aw-top .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center}
.aw-top .btn{min-height:44px}
.aw-ia{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 10px;margin:0 0 6px}
.aw-ia.hi{border-color:#c99a2e;box-shadow:0 0 0 2px #f6d36599}
.aw-ia b{font-size:15px}.aw-ia .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;align-items:center}
.awpm{font-size:13px;margin-inline-start:3px}
.st.awhl polygon{stroke:#c99a2e;stroke-width:3;filter:drop-shadow(0 0 3px rgba(201,154,46,.95))}
#msvg.awon .st:not(.awhl):not(.sel){opacity:.35}
.aw-hlb{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;min-height:44px;margin:0 0 8px;padding:6px 12px;border:1.5px solid #c99a2e;background:var(--card);color:var(--ink);border-radius:12px;font:inherit;font-weight:700;cursor:pointer;text-align:right}
.aw-hlb[aria-pressed=true]{background:#fff4d6;color:#5a3d00}`;
document.head.appendChild(css);

const IP={nobel:'نوبل للآداب',intl_booker:'بوكر الدولية',booker:'البوكر',goncourt:'جونكور',pulitzer:'بوليتزر للرواية'};
const ST=st=>st==='winner'?'فاز':st==='shortlist'?'القائمة القصيرة':'القائمة الطويلة';
let PA=[],PAB=new Map(),IA=[],intlOpen='',paOpen=false,iaOpen=false;
const pj=u=>fetch(u).then(r=>r.ok?r.json():null).catch(()=>null);
const paP=pj('data/pub_awards.json').then(j=>{PA=(j&&j.awards)||[];PA.forEach(a=>a.pid.forEach(id=>{if(!PAB.has(id))PAB.set(id,[]);PAB.get(id).push(a)}))});
const iaP=pj('data/intl_authors.json').then(j=>{IA=((j&&j.authors)||[]).map(a=>({...a,_n:a.ar.map(n=>norm(n))}))});

/* أماكن العمل في المعرض: الدار الأصلية + الدور والمكتبات اللي بتبيعه */
function standsOf(it,i){const m=new Map();(it.pid||[]).forEach(id=>{const p=BYID[id];if(p&&!p.zone)m.set(p.id,p)});X.sell(i).forEach(({p})=>m.set(p.id,p));return [...m.values()]}
function addToTour(ps){let n=0;ps.forEach(p=>{if(!tour.includes(p.id)){tour.push(p.id);n++}});saveTour();toast(n?`اتضاف ${n.toLocaleString('ar-EG')} جناح لجولتك ✓`:'الأماكن دي في جولتك أصلاً')}
const siteUrl=()=>location.origin+location.pathname;

/* 1) في كارت كل كتاب */
window.awCardExtra=function(it,i){
  X.ensure();
  const k=X.key(it.t),on=wish.some(w=>w.k===k),ps=standsOf(it,i),b=X.price(i);
  const wa='https://wa.me/?text='+encodeURIComponent(`🏆 ${it.t}${it.a?' - '+it.a:''}\n${X.lbl(it)}${it.cat?' ('+it.cat+')':''}${it.pub?'\n🏢 الناشر الأصلي: '+it.pub:''}${ps.length?'\n📍 في معرض القاهرة 2027: '+ps.slice(0,3).map(p=>p.name+' (قاعة '+p.hall+' · جناح '+p.stand+')').join('، '):''}${b?'\n💸 أونلاين من '+fmt(b.p,b.c)+' (السعر ممكن يتغيّر)':''}\n${siteUrl()}#awards`);
  let h=`<div class="row aw-x">${wishBtn(k,it.t,on)}<button class="act" data-leave="${esc(wa)}" aria-label="إرسال إلى واتساب: ${esc(it.t)}">💬 واتساب</button>`;
  if(ps.length)h+=`<button class="ic" data-awtour="${i}" aria-label="ضيف أماكن ${esc(it.t)} لجولتي">🧭 ضيف أماكنه لجولتي</button>`;
  if(it.a)h+=`<button class="ic" data-go="awards" data-awq="${esc(it.a)}" aria-label="كل جوايز ${esc(it.a)}">✍️ كل جوايز الكاتب</button><button class="ic" data-author="${esc(it.a)}" aria-label="كتب ${esc(it.a)} في الكتب وأسعارها">📚 كتبه في الأسعار</button>`;
  return h+'</div>';
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-awtour]');if(!b)return;const it=X.items()[+b.dataset.awtour];if(it)addToTour(standsOf(it,+b.dataset.awtour))});

/* 2) فوق النتايج: جولة الجوايز، ونوّر على الخريطة، وصفحة الكاتب */
let HL=null;   // أجنحة متنوّرة على الخريطة: null = كل كتب الجوايز
try{HL=JSON.parse(localStorage.getItem('aw_hl')||'null')}catch(_){}
let HLON=false;try{HLON=localStorage.getItem('aw_hlon')==='1'}catch(_){}
const saveHL=()=>{try{localStorage.setItem('aw_hl',JSON.stringify(HL));localStorage.setItem('aw_hlon',HLON?'1':'0')}catch(_){}};
window.awListExtra=function(L){
  X.ensure();if(!L.length)return '';
  const all=X.items().length,m=new Map();L.forEach(([it,i])=>standsOf(it,i).forEach(p=>m.set(p.id,p)));
  let h='<div class="aw-top">';
  const au=[...new Set(L.map(([x])=>norm(x.a)).filter(Boolean))];
  if(au.length===1&&L.length<all){   // صفحة الكاتب
    const a=L[0][0].a,w=L.filter(([x])=>x.st==='winner').length,ps=new Set(L.map(([x])=>x.p));
    const ia=IA.find(x=>x._n.some(n=>n===au[0]));
    h+=`<b>✍️ ${esc(a)}</b><div class="sm">${L.length.toLocaleString('ar-EG')} ترشيح في ${ps.size.toLocaleString('ar-EG')} جايزة${w?'، منهم '+w.toLocaleString('ar-EG')+' فوز':''}${ia?' · 🌍 '+ia.h.map(x=>IP[x.p]+' '+x.y).join('، '):''}</div><div class="row"><button class="ic" data-author="${esc(a)}">📚 كل كتبه في الكتب وأسعارها</button></div>`;
  }
  if(m.size){
    const n=m.size.toLocaleString('ar-EG'),big=m.size>40;
    h+=`<div class="row"><button class="btn ok" data-awtourall ${big?'disabled':''}>🧭 جولة الجوايز: ضيف ${n} جناح لجولتي</button><button class="btn g" data-awhlset>🗺️ نوّر الـ${n} جناح على الخريطة</button></div>`;
    h+=`<p class="sm" style="margin:4px 0 0">${big?'الأماكن كتير على جولة واحدة. اختار نوع أو جايزة أو سنة الأول (أقل من 40 جناح)، وبعدين ضيفهم.':'الأماكن دي هي الدار الأصلية والدور والمكتبات اللي بتبيع الكتب دي على مواقعها. «جولتي» بترتّبهم بأقصر طريق.'}</p>`;
  }
  return h+'</div>';
};
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-awtourall],[data-awhlset]');if(!t)return;
  const m=new Map();X.last().forEach(([it,i])=>standsOf(it,i).forEach(p=>m.set(p.id,p)));
  if(t.hasAttribute('data-awtourall'))addToTour([...m.values()]);
  else{HL=[...m.keys()];HLON=true;saveHL();const ps=[...m.values()].sort((a,b)=>a.hall-b.hall);toast('افتح القاعة وهتلاقي أماكنها منوّرة 🏆');if(ps[0])go('hall-'+ps[0].hall)}
});

/* 3) تحت النتايج: كتّاب عالميين، ودور نشر فازت كناشر */
function intlHTML(){
  if(!IA.length)return '';
  const rows=IA.slice().sort((a,b)=>Math.max(...b.h.map(x=>x.y))-Math.max(...a.h.map(x=>x.y))||a.ar[0].localeCompare(b.ar[0],'ar')).map(a=>{
    const found=new Map();   // ترجماته اللي لقيناها في متاجر دور المعرض
    if(booksReady)a.tt.forEach(t=>{const g=GROUPS.get(X.key(t));if(g)g.forEach(b=>storeStands(b.s).forEach(p=>found.set(p.id,{p,t:b.t})))});
    const hon=a.h.slice().sort((x,y)=>y.y-x.y).map(x=>`${IP[x.p]||x.p} ${x.y}${x.st!=='winner'?' ('+ST(x.st)+')':''}${x.w?' · «'+esc(x.w)+'»':''}`).join('، ');
    return `<div class="aw-ia${intlOpen===a.en?' hi':''}" id="aw-ia-${esc(a.en.replace(/[^A-Za-z0-9]/g,''))}"><b>${esc(a.ar[0])}</b> <span class="sm" dir="ltr">${esc(a.en)}</span><div class="sm">🌍 ${hon}</div>${a.tt.length?`<div class="sm">📖 من ترجماته للعربي: ${a.tt.slice(0,4).map(esc).join('، ')}</div>`:''}<div class="row">${[...found.values()].slice(0,5).map(({p})=>`<button class="ic" data-go="hall-${p.hall}-${esc(p.stand)}" aria-label="${esc(p.name)}، قاعة ${p.hall} جناح ${esc(p.stand)}">📍 ${esc(shortName(p.name))} · ق${p.hall} <bdi dir="ltr">${esc(p.stand)}</bdi></button>`).join('')}<button class="ic" data-author="${esc(a.ar[0])}">📚 دوّر على كتبه في الأسعار</button></div></div>`}).join('');
  return `<details class="aw-d" id="aw-dia"${iaOpen||intlOpen?' open':''}><summary>🌍 كتّاب عالميين حاصلين على نوبل وبوكر وجونكور وبوليتزر <span class="sm">· ${IA.length.toLocaleString('ar-EG')} كاتب مترجم للعربي</span></summary><p class="sm">أسامي الكتّاب بالعربي زي ما الدور بتكتبها. «📍» معناها إن واحدة من ترجماته المعروفة موجودة في متجر دار أو مكتبة في المعرض. ودوس «دوّر على كتبه» عشان تلاقي باقي ترجماته بأي اسم.</p>${rows}</details>`;
}
function paHTML(){
  if(!PA.length)return '';
  const by=new Map();PA.forEach(a=>a.pid.forEach(id=>{if(!by.has(id))by.set(id,[]);by.get(id).push(a)}));
  const rows=[...by.entries()].map(([id,L])=>[BYID[id],L]).filter(([p])=>p).sort((a,b)=>a[0].name.localeCompare(b[0].name,'ar')).map(([p,L])=>`<div class="aw-ia"><b>${esc(p.name)}</b><div class="sm">🏅 ${L.slice().sort((x,y)=>y.y-x.y).map(a=>esc(a.pn)+' '+a.y+(a.st!=='winner'?' ('+ST(a.st)+')':'')+(a.cat&&a.p!=='zayed_pub'&&!a.pn.includes(a.cat)?' · '+esc(a.cat):'')).join('، ')}</div><div class="row"><button class="ic" data-go="hall-${p.hall}-${esc(p.stand)}">📍 قاعة ${p.hall} · <bdi dir="ltr">${esc(p.stand)}</bdi></button><button class="ic" data-go="pub-${p.id}">ℹ︎ صفحة الدار</button></div></div>`).join('');
  return `<details class="aw-d" id="aw-dpa"${paOpen?' open':''}><summary>🏢 دور نشر في المعرض فازت بجوايز كناشر <span class="sm">· ${by.size.toLocaleString('ar-EG')} دار</span></summary><p class="sm">جوايز اتدّت للدار نفسها: أفضل ناشر في معارض القاهرة والشارقة والرياض، وفرع «النشر والتقنيات» في جايزة الشيخ زايد، وغيرها. مرتبة بالاسم.</p>${rows}</details>`;
}
window.awPageExtra=()=>intlHTML()+paHTML();
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.id==='aw-dia'){iaOpen=d.open;if(!d.open)intlOpen=''}if(d&&d.id==='aw-dpa')paOpen=d.open},true);
Promise.all([paP,iaP]).then(()=>{X.rerender();try{if(curView==='hall'&&typeof drawMap==='function')drawMap()}catch(_){}});

/* شارة 🌍 جنب كتاب كاتبه عالمي (لو المتجر كاتب اسم المؤلف أو العنوان من ترجماته المعروفة) */
function intlFor(t,a){if(!IA.length)return null;const na=norm(a),k=X.key(t);
  return IA.find(x=>(na&&x._n.some(n=>na.includes(n)))||(k&&x.tt.some(tt=>X.key(tt)===k)))||null}
const _tag=window.awardTag;
window.awardTag=function(t,a){const h=_tag?_tag(t,a):'';if(h)return h;const x=intlFor(t,a);if(!x)return '';const top=x.h.slice().sort((p,q)=>(p.st==='winner'?0:1)-(q.st==='winner'?0:1)||q.y-p.y)[0];
  return `<button type="button" class="awb" data-go="awards" data-awintl="${esc(x.en)}" aria-label="${esc(x.ar[0])}: ${esc(IP[top.p])} ${top.y}">🌍 ${esc(IP[top.p])} ${top.y} · ${esc(x.ar[0])}</button>`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-awintl]');if(!b)return;intlOpen=b.dataset.awintl;
  setTimeout(()=>{const el=document.getElementById('aw-ia-'+intlOpen.replace(/[^A-Za-z0-9]/g,''));if(el)el.scrollIntoView({block:'center'})},600)},true);

/* 4) قائمتي: كتاب جوايز مالوش سعر أونلاين بيتحفظ باسمه ومكان داره */
window.awInfo=function(k){const L=X.byKey(k);if(!L.length)return null;const it=L[0],pubs=(it.pid||[]).map(id=>BYID[id]).filter(p=>p&&!p.zone);
  return {it,pubs,label:'🏆 '+X.lbl(it),price:'السعر في الجناح'}};

/* 5) الخريطة: نوّر أجنحة كتب الجوايز */
function hlSet(){X.ensure();if(HL&&HL.length)return new Set(HL);const s=new Set();X.items().forEach((it,i)=>standsOf(it,i).forEach(p=>s.add(p.id)));return s}
function hlCodes(h){const s=hlSet(),c=new Set();PUBS.forEach(p=>{if(p.hall===h&&s.has(p.id))c.add(p.stand)});return c}
const _draw=window.drawMap;
if(typeof _draw==='function')window.drawMap=function(){const r=_draw.apply(this,arguments);try{
  const svg=$('msvg');svg.classList.toggle('awon',HLON);
  if(HLON){const c=hlCodes(H);svg.querySelectorAll('.st').forEach(g=>g.classList.toggle('awhl',c.has(g.dataset.code)))}
  hlBtn();
}catch(_){}return r};
function hlBtn(){
  const v=$('v-hall');if(!v)return;let b=$('aw-hlb');
  if(!b){b=document.createElement('button');b.type='button';b.id='aw-hlb';b.className='aw-hlb';const mb=$('mb');if(!mb)return;mb.parentNode.insertBefore(b,mb);
    b.onclick=()=>{if(HLON&&HL){HL=null}else HLON=!HLON;saveHL();drawMap()}}
  const n=HLON?hlCodes(H).size:0;
  b.setAttribute('aria-pressed',HLON);
  b.innerHTML=HLON?`🏆 منوّر: ${n.toLocaleString('ar-EG')} جناح ${HL?'من اختيارك في كتب الجوايز (دوس ترجع لكل كتب الجوايز)':'عندهم كتب جوايز (دوس تقفل)'}`:'🏆 نوّر الأجنحة اللي عندها كتب جوايز';
}

/* 6) 🏅 جنب الدار اللي فازت كناشر، وقسم في صفحة الدار */
const _pbox=window.pbox;
if(typeof _pbox==='function')window.pbox=function(p){const h=_pbox.apply(this,arguments);const n=PAB.get(p.id);return n?h.replace(/<\/button>$/,`<span class="awpm" title="فازت بجايزة كناشر" aria-label="فازت بجايزة كناشر">🏅</span></button>`):h};
const _pub=window.renderPub;
if(typeof _pub==='function')window.renderPub=function(p){const r=_pub.apply(this,arguments);try{
  const L=(PAB.get(p.id)||[]).slice().sort((x,y)=>y.y-x.y);if(!L.length)return r;
  const c=$('pub-card'),bd=c&&c.querySelector('.badges');if(!bd)return r;
  bd.insertAdjacentHTML('afterend',`<div class="aw-ia" style="margin-top:8px"><b>🏅 جوايز الدار كناشر</b><div class="sm">${L.map(a=>esc(a.pn)+' '+a.y+(a.st!=='winner'?' ('+ST(a.st)+')':'')+(a.cat&&a.p!=='zayed_pub'&&!a.pn.includes(a.cat)?' · '+esc(a.cat):'')).join('، ')}</div></div>`);
}catch(_){}return r};
})();
