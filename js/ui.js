/* تحسينات الواجهة العامة (بيتحمّل آخر حاجة بعد كل الملفات اللي بتضيف كروت للرئيسية):
   1) ترتيب الرئيسية: القاعات والأدوات السريعة فوق، وكروت «الأسرة/الجوايز/إصدارات 2027/الأسبوع» في شبكة صغيرة، و«شوية فرفشة» تحت.
      الترتيب بيتعمل في الـDOM نفسه (مش CSS order) عشان قارئ الشاشة يقرا بنفس الترتيب اللي بيتشاف.
   2) كارت «النهارده في المعرض» في أيام المعرض بس (أو ?fairday=preview للتجربة): اليوم، ووقت القفل لو اتأكد، والمحطة الجاية في الجولة.
   3) زرار المساعد العايم بيختفي وإنت نازل في الصفحة وبيرجع لما تطلع، عشان مايغطيش المحتوى.
   4) الأرقام في النصوص الظاهرة بالأرقام العربية ٠١٢٣. مابتتغيّرش: أرقام الأجنحة (B12)، والروابط، والنص اللاتيني، والخانات. */
(function(){
const $=id=>document.getElementById(id);
const css=document.createElement('style');
css.textContent=`
.hcards{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 14px}
.hcards>button{margin:0!important;min-height:92px!important;flex-direction:column;align-items:flex-start!important;justify-content:flex-start;gap:4px!important;padding:10px 12px!important;text-align:start}
.hcards>button>span:first-child{font-size:24px!important;line-height:1}
.hcards>button>span:last-child:not(:first-child):not(:only-child){display:none}
.hcards>button .sm{display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12px!important}
.hcards>button b,.hcards>button strong{font-size:14.5px}
.today{background:var(--accb);color:#fff;border-radius:18px;padding:14px 16px;margin:12px 0}
.today h2{margin:0 0 4px;font-size:19px}.today p{margin:4px 0;line-height:1.7}
.today .btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.today .btn{min-height:44px;background:#fff;color:#0b3d45;border:0;border-radius:12px;padding:8px 14px;font:inherit;font-weight:800;cursor:pointer}
.today .nx{background:rgba(0,0,0,.22);border-radius:12px;padding:8px 10px;margin-top:8px}
#asst-fab{transition:transform .25s ease,visibility .25s}
#asst-fab.away{transform:translateY(90px);visibility:hidden;pointer-events:none}
@media (prefers-reduced-motion:reduce){#asst-fab{transition:none}}
`;
document.head.appendChild(css);

/* ---------- 0) شاشة البداية: بتختفي أول ما القاعات تترسم (وتفضل على الأقل ثانية عشان الاسم يتقري) ---------- */
(()=>{const sp=$('splash');if(!sp||!document.documentElement.classList.contains('app-sa'))return;
  const t0=performance.now(),MIN=1100;
  const done=()=>{const w=Math.max(0,MIN-(performance.now()-t0));setTimeout(()=>{sp.classList.add('out');setTimeout(()=>sp.remove(),450)},w)};
  const ready=()=>document.querySelector('#home-halls button')||location.hash&&location.hash!=='#home';
  if(ready())done();else{const iv=setInterval(()=>{if(ready()||performance.now()-t0>4000){clearInterval(iv);done()}},80)}})();

/* ---------- 1) ترتيب الرئيسية ---------- */
const home=$('v-home');
function tagSecs(){
  if(!home)return;
  const hh=$('home-halls'),ht=$('home-tags');
  if(hh&&hh.previousElementSibling&&hh.previousElementSibling.classList.contains('sec')&&!hh.previousElementSibling.id)hh.previousElementSibling.id='sec-halls';
  if(ht&&ht.previousElementSibling&&ht.previousElementSibling.classList.contains('sec')&&!ht.previousElementSibling.id)ht.previousElementSibling.id='sec-tags';
  if(ht&&ht.nextElementSibling&&ht.nextElementSibling.matches('p.note')&&!ht.nextElementSibling.id)ht.nextElementSibling.id='tags-note';
}
const CARDS='.fam-card,.aw-card,.wl-card,.nr-card,.wk-card';
let grid=null,busy=false;
function layout(){
  if(!home||busy)return;busy=true;
  try{
    tagSecs();
    if(!grid){grid=document.createElement('div');grid.className='hcards';grid.setAttribute('role','group');grid.setAttribute('aria-label','أقسام الدليل');}
    // الكروت اللي اتضافت برا الشبكة (أو قبل ما الشبكة تتعمل) بتدخلها بالترتيب ده
    const order=['fam-card','aw-card','wl-card','nr-card','wk-card'];
    [...home.querySelectorAll(':scope > '+CARDS.split(',').join(',:scope > '))].forEach(c=>grid.appendChild(c));
    [...grid.children].sort((a,b)=>order.findIndex(k=>a.classList.contains(k))-order.findIndex(k=>b.classList.contains(k))).forEach(c=>grid.appendChild(c));
    const pick=s=>home.querySelector(':scope > '+s);
    const want=['#sh','#simple-on','#today','.hero','#cdown','#resume','#sec-halls','#home-halls','#quick','.acts',grid,'#installbar','#offcard-home','.infobar[data-go="info"]','#sec-tags','#home-tags','#tags-note','.fun-sec','#fun'].map(s=>typeof s==='string'?pick(s):(s.children.length?s:null)).filter(Boolean);
    const rest=[...home.children].filter(e=>!want.includes(e)&&e.id!=='feedback'&&e!==grid);
    const fb=$('feedback');
    const final=[...want,...rest,...(fb?[fb]:[])];
    const cur=[...home.children];
    if(final.length!==cur.length||final.some((e,i)=>cur[i]!==e)){
      const a=document.activeElement;
      final.forEach(e=>home.appendChild(e));
      if(a&&a!==document.activeElement&&home.contains(a))a.focus({preventScroll:true});
    }
    if(!grid.children.length&&grid.parentNode)grid.remove();
  }finally{busy=false}
}
if(home){
  layout();
  new MutationObserver(ms=>{if(busy)return;if(ms.some(m=>m.target===home&&[...m.addedNodes].some(n=>n.nodeType===1)))layout()}).observe(home,{childList:true});
}

/* ---------- 2) النهارده في المعرض ---------- */
const preview=/[?&]fairday=preview\b/.test(location.search);
const inFair=()=>{try{const n=Date.now();return preview||(n>=FAIR_START.getTime()&&n<=FAIR_END.getTime())}catch(_){return false}};
const esc2=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderToday(){
  if(!home||!inFair())return;
  let el=$('today');
  if(!el){el=document.createElement('section');el.id='today';el.className='today';el.setAttribute('aria-labelledby','today-t');home.prepend(el);layout()}
  const hero=home.querySelector(':scope > .hero'),cd=$('cdown');
  if(hero)hero.hidden=true; if(cd)cd.hidden=true;
  let day='';try{const d=Math.floor((Date.now()-FAIR_START.getTime())/864e5)+1;if(d>=1&&d<=14)day=`اليوم ${d} من ١٤`}catch(_){}
  const hrs=(window.fairHoursText&&fairHoursText())||'';
  let nx='',btn='<button class="btn" type="button" data-go="tour">🧭 اعمل جولتك</button>';
  try{
    const o=typeof tourOrdered==='function'?tourOrdered():[];
    // لو الجولة ابتدت، كارت «كمّل من حيث وقفت» (delight.js) بيعرض المحطة، فمانكررهاش هنا
    if(o.length){const i=Math.max(0,Math.min(o.length-1,+(store.get('stop',0))||0)),t=o[i];
      if(!i)nx=`<div class="nx">➡️ المحطة الجاية (${i+1} من ${o.length}): <b>${esc2(t.p.name)}</b> · قاعة ${t.p.hall} · جناح <bdi dir="ltr">${esc2(t.p.stand)}</bdi></div>`;
      btn=`<button class="btn" type="button" id="today-go" data-i="${i}">🧭 ${i?'كمّل':'ابدأ'} جولتي</button>`}
  }catch(_){}
  el.innerHTML=`<h2 id="today-t">🎉 النهارده في المعرض</h2>${day||hrs?`<p>${[day,hrs].filter(Boolean).map(esc2).join(' · ')}</p>`:''}${nx}<div class="btns">${btn}<button class="btn" type="button" data-go="halls">🗺️ القاعات</button></div>`;
  const g=$('today-go');if(g)g.onclick=()=>{try{goStop(+g.dataset.i)}catch(_){location.hash='tour'}};
}
renderToday();
addEventListener('hashchange',()=>{if(!location.hash||location.hash==='#home')setTimeout(renderToday,50)});
if(inFair())setInterval(renderToday,5*60*1000);

/* ---------- 3) المساعد بيختفي وإنت نازل ---------- */
let lastY=scrollY,tick=false;
addEventListener('scroll',()=>{if(tick)return;tick=true;requestAnimationFrame(()=>{tick=false;
  const f=$('asst-fab'),y=scrollY;if(!f)return;
  const open=$('asst')&&$('asst').classList.contains('on');
  if(!open&&y>lastY+8&&y>120)f.classList.add('away');else if(y<lastY-8||y<120)f.classList.remove('away');
  lastY=y})},{passive:true});
// الكيبورد وقارئ الشاشة: أول ما الزرار ياخد فوكس يرجع يظهر
document.addEventListener('focusin',e=>{if(e.target&&e.target.id==='asst-fab')e.target.classList.remove('away')});

/* ---------- 5) الخريطة حادة بعد الزوم ---------- */
(()=>{const mb=$('mb');if(!mb)return;let t=0;
  const on=()=>{clearTimeout(t);mb.classList.add('mv')},off=()=>{clearTimeout(t);t=setTimeout(()=>mb.classList.remove('mv'),180)};
  mb.addEventListener('pointerdown',on,{passive:true});addEventListener('pointerup',off,{passive:true});addEventListener('pointercancel',off,{passive:true});
  mb.addEventListener('wheel',()=>{on();off()},{passive:true});})();

/* ---------- 6) تجهيز الأسعار في الخلفية ---------- */
// بعد ما الرئيسية تفتح وتهدى، بنبدأ نحمّل ونجهّز الأسعار بهدوء، فلما الزائر يفتح «الكتب وأسعارها» يلاقيها جاهزة.
// مابنعملش كده لو الموبايل على «توفير البيانات» أو النت 2G، ولا لو الزائر طلب كده قبل كده (cibf27_noprefetch).
(()=>{try{
  const c=navigator.connection||{};
  if(c.saveData||/(^|-)2g$/.test(c.effectiveType||'')||store.get('noprefetch',false))return;
  const go=()=>{if(typeof ensureBooks==='function'&&!booksReady)ensureBooks().catch(()=>{})};
  const idle=window.requestIdleCallback||(f=>setTimeout(f,1));
  const start=()=>setTimeout(()=>idle(go,{timeout:4000}),1500);
  if(document.readyState==='complete')start();else addEventListener('load',start,{once:true});
}catch(_){}})();

/* ---------- 4) أرقام عربية في النصوص الظاهرة ---------- */
const AR='٠١٢٣٤٥٦٧٨٩';
const SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','INPUT','SELECT','CODE','PRE','NOSCRIPT','TITLE']);
const LAT=/[A-Za-z]/,ARB=/[\u0600-\u06FF]/;
const NUM=/(^|[^A-Za-z0-9_])([0-9](?:[0-9.,:]*[0-9])?)(?![A-Za-z0-9_])/g;
// النقطة الوسطانية «·» جنب رقم عربي بتتقري صفر («قاعة ١ · جناح» = «قاعة ١٠ جناح»)، فبتبقى فاصلة «،»
const DOT_AFTER=/([٠-٩])\s*·\s*/g,DOT_BEFORE=/\s*·\s*(?=[٠-٩])/g;
const fixDots=t=>t.indexOf('·')<0?t:t.replace(DOT_AFTER,'$1، ').replace(DOT_BEFORE,'، ');
function conv(t){
  if(!/[0-9]/.test(t))return fixDots(t);
  if(LAT.test(t)&&!ARB.test(t))return t;                 // نص لاتيني (عنوان إنجليزي مثلاً) بيفضل زي ما هو
  return fixDots(t.replace(NUM,(m,p,n)=>p+n.replace(/[0-9]/g,d=>AR[d]).replace(/,(?=[٠-٩])/g,'٬').replace(/\.(?=[٠-٩])/g,'٫')));
}
// النقطة في أول أو آخر نص والرقم في العنصر اللي جنبه (زي <b>٥</b> · …)
const sib=(n,dir)=>{const s=dir<0?n.previousSibling:n.nextSibling;return s?s.textContent||'':''};
function edgeDots(n){let v=n.nodeValue;
  if(/^\s*·/.test(v)&&/[٠-٩0-9]\s*$/.test(sib(n,-1)))v=v.replace(/^\s*·\s*/,'، ');
  if(/·\s*$/.test(v)&&/^\s*[٠-٩0-9]/.test(sib(n,1)))v=v.replace(/\s*·\s*$/,'، ');
  return v}
window.arDigits=conv;
function skip(n){const e=n.parentElement;return !e||SKIP.has(e.tagName)||!!e.closest('[data-latin],.url,[contenteditable]')}
function walk(root){
  const one=n=>{if(skip(n))return;let v=n.nodeValue;if(/[0-9·]/.test(v))v=conv(v);n.nodeValue!==v&&(n.nodeValue=v);if(v.indexOf('·')>=0){const e=edgeDots(n);if(e!==n.nodeValue)n.nodeValue=e}};
  if(root.nodeType===3){one(root);return}
  if(root.nodeType!==1||SKIP.has(root.tagName))return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode()))one(n);
}
let pend=new Set(),sch=false;
const flush=()=>{sch=false;const a=[...pend];pend.clear();a.forEach(n=>{if(n.isConnected)walk(n)})};
new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')pend.add(m.target);else m.addedNodes.forEach(n=>pend.add(n))}
  if(!sch&&pend.size){sch=true;queueMicrotask(flush)}}).observe(document.body,{childList:true,subtree:true,characterData:true});
walk(document.body);
})();
