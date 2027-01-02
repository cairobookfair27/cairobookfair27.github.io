/* 🌍 أدب من حول العالم في كل الصفحات (طلب عمر، زي «كتب الجوايز»):
   - اختصار «أدب من حول العالم» جنب اختصار «كتب الجوايز» (القاعات، كل الدور، جولتي، قائمتي، الكتب وأسعارها، صفحة القاعة).
   - شارة «🌍 أدب ياباني» جنب الكتاب في الأسعار وصفحة الدار وقائمتي (بتركب على window.awardTag)، وبتفتح #world على العمل ده.
   - 🌍 جنب الدار في القوايم لو نشرت أو بتبيع عمل من القايمة، وقسم «أدب من حول العالم عند الدار دي» في صفحة الدار.
   نفس قواعد worldlit.js في الربط: نفس العنوان، ولو الاتنين ليهم مؤلف لازم يشتركوا في اسم، ولو مفيش مؤلف العنوان لازم يكون مميز.
   الملف (حوالي ٦٠ كيلو بعد الضغط) بيتحمّل بعد ما الرئيسية تهدى، أو على طول لو الزائر في صفحة تانية. بيتحمّل بعد worldlit.js وawards*.js. */
(function(){
const X=window.WLX;if(!X)return;
const num=n=>Number(n).toLocaleString('ar-EG');
const css=document.createElement('style');
css.textContent=`.wl-chip{display:inline-flex;align-items:center;gap:8px;box-sizing:border-box;min-height:44px;margin:0 6px 12px 0;padding:6px 12px;border:1.5px solid #2d6fa3;background:var(--card);color:var(--ink);border-radius:14px;font:inherit;font-weight:700;cursor:pointer}
.wl-chip:focus-visible,.wlb:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.wlb{display:inline-flex;align-items:center;gap:4px;margin:3px 4px 0 0;border:1px solid #2d6fa3;background:#e6f0f8;color:#123f63;border-radius:99px;padding:2px 10px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;min-height:32px}
html[data-theme=dark] .wlb{background:#1c3347;color:#b9dcf6}@media (prefers-color-scheme:dark){:root:not([data-theme]) .wlb{background:#1c3347;color:#b9dcf6}}
.wlm{font-size:13px;margin-inline-start:4px}
.chiprow{display:flex;gap:8px;margin:0 0 12px;align-items:stretch}.chiprow>.aw-chip,.chiprow>.wl-chip{flex:1 1 0;min-width:0;margin:0!important;justify-content:center;width:auto!important;display:inline-flex!important;padding:6px 8px;font-size:14px;gap:6px}
.chiprow>* span[aria-hidden]{font-size:18px!important}.chiprow>.aw-chip .sm{display:none}.chiprow>*>span:last-child[aria-hidden]{display:none}
.wl-pubx .wl-it{border-top:1px solid var(--line);padding:8px 0}.wl-pubx h4{margin:0;font-size:15px}`;
document.head.appendChild(css);

/* ---------- الاختصار ---------- */
const chip=()=>{const b=document.createElement('button');b.type='button';b.className='wl-chip';b.setAttribute('data-go','world');
  b.innerHTML='<span aria-hidden="true" style="font-size:22px">🌍</span><span>أدب من حول العالم</span><span aria-hidden="true">←</span>';return b};
function chips(){
  [['v-halls','h2'],['v-list','h2'],['v-tour','h2'],['v-mybooks','h2'],['v-prices','h2'],['v-hall','#hall-list-t']].forEach(([v,sel])=>{
    const s=document.getElementById(v);if(!s||s.querySelector('.wl-chip'))return;
    const aw=s.querySelector('.aw-chip');
    if(aw){const row=document.createElement('div');row.className='chiprow';aw.parentNode.insertBefore(row,aw);row.append(aw,chip());return}   // الاختصارين جنب بعض في سطر واحد
    const t=s.querySelector(sel);if(!t)return;if(sel==='h2')t.insertAdjacentElement('afterend',chip());else t.parentNode.insertBefore(chip(),t)});
}
chips();

/* ---------- الربط بالكتب ---------- */
let BYK=null,BYPUB=null,BYPUB_BOOKS=false;
function index(){
  if(BYK||!X.ready())return;BYK=new Map();
  X.works().forEach(w=>{const L=BYK.get(w._k);L?L.push(w):BYK.set(w._k,[w])});
}
const same=(w,a)=>{if(a&&w.a){const at=X.toks(w.a),bt=X.toks(a);return at.some(x=>bt.includes(x))}return X.distinct(w._k)};
function workFor(t,a){index();if(!BYK)return null;const L=BYK.get(X.bkey(t));if(!L)return null;return L.find(w=>same(w,a))||null}
function pubMap(){
  if(!X.ready())return new Map();
  const br=typeof booksReady!=='undefined'&&booksReady;
  if(BYPUB&&BYPUB_BOOKS===br)return BYPUB;
  BYPUB=new Map();BYPUB_BOOKS=br;
  X.works().forEach(w=>{const ids=new Set([...X.pubStands(w),...(br?X.sellers(w):[])].map(p=>p.id));
    ids.forEach(id=>{const L=BYPUB.get(id);L?L.push(w):BYPUB.set(id,[w])})});
  return BYPUB;
}

/* ---------- الشارة جنب الكتاب ---------- */
const _tag=window.awardTag;
window.awardOnlyTag=_tag;   // شارة الجوايز لوحدها (من غير شارة الأدب العالمي)، لـ«رشّح لي كتاب: كتب الجوائز»
window.awardTag=function(t,a){const h=_tag?_tag(t,a):'';let w=null;try{w=workFor(t,a)}catch(_){}
  if(!w)return h;
  const lb=X.label(w.c);
  return h+`<button type="button" class="wlb" data-go="world" data-wlq="${esc(w.t)}" aria-label="${esc(w.t)}: ${esc(lb)}، من أدب من حول العالم"><span aria-hidden="true">${X.flag(w.c.id)||'🌍'}</span> ${esc(lb)}</button>`};

/* ---------- 🌍 جنب الدار في القوايم ---------- */
const mark=n=>`<span class="wlm" title="ليها ${num(n)} من أدب من حول العالم" aria-label="ليها أعمال من أدب من حول العالم">🌍</span>`;
const _pbox=window.pbox;
if(typeof _pbox==='function')window.pbox=function(p){const h=_pbox.apply(this,arguments);const L=pubMap().get(p.id);return L?h.replace(/<\/button>$/,mark(L.length)+'</button>'):h};
function markTour(){const M=pubMap();document.querySelectorAll('#v-tour .pbox').forEach(el=>{if(el.querySelector('.wlm'))return;const a=el.querySelector('[data-add]');const id=a&&+a.dataset.add;const L=id&&M.get(id);if(L){const nm=el.querySelector('.nm');if(nm)nm.insertAdjacentHTML('beforeend',' '+mark(L.length))}})}
const _tour=window.renderTour;
if(typeof _tour==='function')window.renderTour=function(){const r=_tour.apply(this,arguments);try{markTour()}catch(_){}return r};

/* ---------- صفحة الدار ---------- */
const _pub=window.renderPub;
if(typeof _pub==='function')window.renderPub=function(p){const r=_pub.apply(this,arguments);try{
  const L=(pubMap().get(p.id)||[]).slice();if(!L.length)return r;
  const mine=new Set(X.pubStands?L.filter(w=>X.pubStands(w).some(x=>x.id===p.id)):[]);
  L.sort((a,b)=>(mine.has(b)-mine.has(a))||String(a.c.name).localeCompare(String(b.c.name),'ar'));
  const box=document.createElement('div');box.className='wl-pubx';
  box.innerHTML=`<div class="sec" style="margin-top:14px">🌍 أدب من حول العالم عند الدار دي (${num(L.length)})</div>`+L.slice(0,8).map(w=>
    `<div class="wl-it"><h4>${esc(w.t)}</h4><div class="sm">✍️ ${esc(w.a)}، ${X.flag(w.c.id)} ${esc(X.label(w.c))}، ${mine.has(w)?(w.ot?'الترجمة العربية من الدار دي':'من نشر الدار دي'):'متاح عندها على موقعها'}</div>`+
    `<button type="button" class="linkish" data-go="world" data-wlq="${esc(w.t)}">اعرضه في أدب من حول العالم ←</button></div>`).join('')+
    (L.length>8?`<p class="sm">و${num(L.length-8)} كمان في صفحة «أدب من حول العالم».</p>`:'');
  const c=document.getElementById('pub-card');if(!c)return r;
  const aw=c.querySelector('.aw-pub'),sh=c.querySelector('.shop');
  if(aw)aw.insertAdjacentElement('afterend',box);else if(sh)sh.parentNode.insertBefore(box,sh);else c.appendChild(box);
}catch(_){}return r};

/* ---------- التحميل ---------- */
const home=()=>!location.hash||location.hash==='#home'||location.hash==='#';
const rerender=()=>{const y=scrollY;try{chips();
  if(curView==='prices'){const pq=document.getElementById('pq');if(pq&&pq.value&&typeof searchBooks==='function')searchBooks(pq.value)}
  else if(curView==='mybooks')renderWish();else if(curView==='tour')renderTour();
  else if(['hall','list','pub','halls'].includes(curView)&&typeof route==='function')route();
}catch(_){}scrollTo(0,y)};
let started=false;
const start=()=>{if(started)return;started=true;X.load().then(()=>{BYK=null;BYPUB=null;rerender()})};
if(!home())start();
addEventListener('hashchange',()=>{chips();if(!home())start()});
document.addEventListener('focusin',e=>{if(e.target&&e.target.matches&&e.target.matches('input,textarea'))start()});
const idle=window.requestIdleCallback||(f=>setTimeout(f,1));
const later=()=>setTimeout(()=>idle(start,{timeout:3000}),3200);
if(document.readyState==='complete')later();else addEventListener('load',later,{once:true});
// الأسعار لما تخلص تحميل: البياعين اتعرفوا، فالعلامة جنب الدور بتتحسب تاني
const iv=setInterval(()=>{if(typeof booksReady!=='undefined'&&booksReady&&X.ready()){clearInterval(iv);BYPUB=null;if(!home())rerender()}},1000);
setTimeout(()=>clearInterval(iv),120000);
})();
