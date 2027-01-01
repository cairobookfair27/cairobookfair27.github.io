/* 🆕 الجديد على مواقع الدور:
   - صفحة الدار: «أحدث ما نزل على موقع الدار» (حسب ترتيب «الأحدث» على موقع الدار نفسه، خانة new)،
     و«من قسم المعرض على موقعهم» (الكتب اللي الدار حاطاها في قسم المعرض، خانة fair).
   - صفحة #week: الكتب اللي ظهرت لأول مرة (خانة f) في آخر 7 أيام بتوقيت القاهرة، بعد بداية التتبّع (f0).
     ترتيب الدور عشوائي في كل مرة عشان مفيش دار تتقدم على دار.
   - علامة «🎪 قسم المعرض على موقع الدار» جنب أي كتاب fair=1 (بتغلّف offerRow).
   لو الخانات دي لسه مش موجودة في البيانات: الأقسام بتستخبى، وصفحة #week بتقول «لسه بنجمع البيانات». */
(function(){
const PAGE=30,NEW_TOP=10,NEW_MAX=30;
const num=n=>Number(n).toLocaleString('ar-EG');
const cairoDay=(d)=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(d||new Date())}catch(_){return (d||new Date()).toISOString().slice(0,10)}};
const minusDays=(day,n)=>{const t=new Date(day+'T12:00:00Z');t.setUTCDate(t.getUTCDate()-n);return t.toISOString().slice(0,10)};
const F0=()=>(typeof BIDX!=='undefined'&&BIDX&&typeof BIDX.f0==='string')?BIDX.f0:null;
const FSRC=()=>(typeof BIDX!=='undefined'&&BIDX&&BIDX.fair_src&&typeof BIDX.fair_src==='object')?BIDX.fair_src:{};
const fairTitle=s=>{const a=FSRC()[s];return Array.isArray(a)&&a.length?'القسم على موقع الدار: '+a.map(String).join('، '):'الدار حاطة الكتاب ده في قسم المعرض على موقعها'};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

const CSS=document.createElement('style');
CSS.textContent=`.nb-box{margin-top:14px}.nb-sub{margin:10px 0 4px;font-weight:800}
.nb-fair{display:inline-block;margin:2px 0;padding:1px 8px;border-radius:999px;font-size:12px;font-weight:700;background:var(--card);color:var(--ink);border:1.5px solid var(--acc);cursor:help}
.wk-q{width:100%;box-sizing:border-box;min-height:44px;margin:6px 0;padding:8px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font:inherit}
.wk-st{margin:16px 0 4px;font-weight:800}.wk-tog{display:flex;align-items:center;gap:8px;min-height:44px;margin:4px 0;font-weight:700;cursor:pointer}
.wk-tog input{width:20px;height:20px;accent-color:var(--acc)}.wk-lbl{margin:10px 0 2px;font-weight:700;font-size:14px}
.wk-card{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:64px;margin:0 0 14px;padding:12px 14px;border:2px solid var(--acc);background:var(--card);color:var(--ink);border-radius:16px;font:inherit;text-align:start;cursor:pointer}
.wk-card .sm{font-size:12.5px;color:var(--mute);display:block}`;
document.head.appendChild(CSS);

// 🎪 علامة قسم المعرض على أي صف كتاب
const _row=window.offerRow;
if(typeof _row==='function')window.offerRow=function(b){let h=_row.apply(this,arguments);try{
  if(b&&b.fair==1){const tag=`<span class="nb-fair" title="${esc(fairTitle(b.s))}" aria-label="${esc('قسم المعرض على موقع الدار. '+fairTitle(b.s))}">🎪 قسم المعرض على موقع الدار</span> `;
    h=h.replace(/(<div class="st[^"]*">)/,'$1'+tag)}
}catch(e){console.warn(e)}return h};

// قايمة بتتعرض حتة حتة بزرار «اعرض كمان»
function pager(box,list,step,max){
  const L=max?list.slice(0,max):list;let n=0;
  const body=box.querySelector('.nb-list'),more=box.querySelector('.nb-more');
  const draw=()=>{const nx=Math.min(L.length,n+(n?step.next:step.first));body.insertAdjacentHTML('beforeend',L.slice(n,nx).map(b=>offerRow(b,true,true)).join(''));n=nx;
    more.hidden=n>=L.length;if(!more.hidden)more.textContent=`⬇️ اعرض كمان (${num(Math.min(step.next,L.length-n))})`};
  more.onclick=draw;draw();
}

// صفحة الدار
const _pub=window.renderPub;
if(typeof _pub==='function')window.renderPub=function(p){const r=_pub.apply(this,arguments);try{
  const c=$('pub-card');if(!c||!BOOKS.length)return r;
  const ss=pubStores(p);if(!ss.length)return r;
  const box=document.createElement('div');box.className='nb-box';let h='',parts=[];
  const newest=ss.map(s=>({s,L:BOOKS.filter(b=>b.s===s.id&&+b.new>0).sort((a,b)=>a.new-b.new)})).filter(x=>x.L.length);
  if(newest.length){
    h+=`<div class="sec">🆕 أحدث ما نزل على موقع الدار</div><p class="sm">حسب ترتيب "الأحدث" على موقع الدار نفسه.</p>`;
    newest.forEach((x,i)=>{h+=`<div data-nbn="${i}">${newest.length>1?`<div class="nb-sub">${esc(x.s.name)}</div>`:''}<div class="nb-list"></div><button class="btn g nb-more" type="button" hidden></button></div>`;parts.push(['n',i,x.L])});
  }
  const fair=BOOKS.filter(b=>b.fair==1&&ss.some(s=>s.id===b.s)).sort((a,b)=>String(a.t).localeCompare(String(b.t),'ar'));
  if(fair.length){
    h+=`<div class="sec" style="margin-top:14px">🎪 من قسم المعرض على موقعهم (${num(fair.length)})</div><p class="sm">الكتب اللي الدار نفسها حاطاها في قسم المعرض على موقعها.</p><div data-nbf="0"><div class="nb-list"></div><button class="btn g nb-more" type="button" hidden></button></div>`;
    parts.push(['f',0,fair]);
  }
  if(!h)return r;
  box.innerHTML=h;
  const nr=c.querySelector('.nr-box'),pb=c.querySelector('.pbk-box'),at=c.querySelector('.aw-pub')||c.querySelector('.shop');
  if(nr)nr.after(box);else if(pb)pb.parentNode.insertBefore(box,pb);else if(at)at.parentNode.insertBefore(box,at);else c.appendChild(box);
  for(const [k,i,L] of parts){const el=box.querySelector(`[data-nb${k}="${i}"]`);if(k==='n')pager(el,L,{first:NEW_TOP,next:NEW_TOP},NEW_MAX);else pager(el,L,{first:10,next:PAGE})}
}catch(e){console.warn(e)}return r};

// 📅 صفحة «اتضاف الأسبوع ده»
const W={hall:0,fld:new Set(),q:'',fair:false,order:null,n:PAGE};
const sec=document.createElement('section');sec.className='view';sec.id='v-week';(document.querySelector('main')||$('v-home').parentNode).appendChild(sec);
function weekBooks(){
  const f0=F0();if(!f0)return null;
  const today=cairoDay(),from=minusDays(today,6);
  return BOOKS.filter(b=>typeof b.f==='string'&&b.f>f0&&b.f>=from&&b.f<=today);
}
window.renderWeek=function(){
  const v=$('v-week');if(!v)return;
  let h='<h2 class="t">📅 اتضاف الأسبوع ده</h2><p class="sm">الكتب اللي ظهرت لأول مرة على مواقع دور النشر في آخر ٧ أيام. ترتيب الدور عشوائي.</p>';
  if(!booksReady){v.innerHTML=h+'<div class="empty">بيحمّل…</div>';ensureBooks().then(()=>{if(curView==='week')renderWeek()});return}
  const all=weekBooks();
  if(!all){v.innerHTML=h+'<div class="empty">⏳ لسه بنجمع البيانات. ارجع بعد كام يوم وهتلاقي هنا الكتب اللي نزلت جديد على مواقع الدور.</div>';return}
  if(!all.length){v.innerHTML=h+'<div class="empty">📭 مفيش كتب جديدة اتضافت على مواقع الدور في آخر ٧ أيام. ارجع تاني بعد كام يوم.</div>';return}
  const hasFair=all.some(b=>b.fair==1);if(!hasFair)W.fair=false;
  const inHall=s=>!W.hall||storeStands(s).some(p=>p.hall===W.hall);
  const inFld=s=>!W.fld.size||[...W.fld].some(t=>(STORE_TAGS[s]||new Set()).has(t));
  const base=all.filter(b=>inHall(b.s)&&(!W.fair||b.fair==1));
  const fc={};Object.keys(TAGS).forEach(t=>fc[t]=base.filter(b=>(STORE_TAGS[b.s]||new Set()).has(t)).length);
  h+=`<div class="wk-lbl">القاعة</div><div class="stores" id="wk-halls">${[0,1,2,3,4,5,6].map(x=>`<button type="button" data-wkh="${x}" aria-pressed="${W.hall===x}">${x?'قاعة '+x:'كل القاعات'}</button>`).join('')}</div>`+
    `<div class="wk-lbl">المجال</div><div class="stores" id="wk-fields">${Object.entries(TAGS).filter(([t])=>fc[t]>0||W.fld.has(t)).map(([t,l])=>`<button type="button" class="tag" data-wkf="${t}" aria-pressed="${W.fld.has(t)}">${TAGI[t]||''} ${esc(l)} <span class="sm">${num(fc[t])}</span></button>`).join('')}</div>`+
    (hasFair?`<label class="wk-tog"><input type="checkbox" id="wk-fair"${W.fair?' checked':''}> 🎪 قسم المعرض بس</label>`:'')+
    `<input type="search" class="wk-q" id="wk-q" placeholder="دوّر في الكتب الجديدة…" aria-label="دوّر في الكتب الجديدة" value="${esc(W.q)}" autocomplete="off"><div id="wk-res"></div>`;
  v.innerHTML=h;
  W.order=shuffle([...new Set(all.map(b=>b.s))]);W.n=PAGE;   // ترتيب جديد عشوائي في كل مرة الصفحة بتترسم
  drawRes();
};
function weekList(){
  const all=weekBooks()||[],q=norm(W.q);
  const L=all.filter(b=>(!W.hall||storeStands(b.s).some(p=>p.hall===W.hall))&&(!W.fld.size||[...W.fld].some(t=>(STORE_TAGS[b.s]||new Set()).has(t)))&&(!W.fair||b.fair==1)&&(!q||b._n.includes(q)));
  const by=new Map();L.forEach(b=>{if(!by.has(b.s))by.set(b.s,[]);by.get(b.s).push(b)});
  const out=[];for(const s of W.order||[])if(by.has(s))out.push(...by.get(s).sort((a,b)=>b.f.localeCompare(a.f)||String(a.t).localeCompare(String(b.t),'ar')));
  return out;
}
function drawRes(){
  const el=$('wk-res');if(!el)return;const L=weekList();
  if(!L.length){el.innerHTML='<div class="empty">مفيش كتب جديدة بالاختيارات دي. جرّب تشيل فلتر.</div>';return}
  const nS=new Set(L.map(b=>b.s)).size;let h=`<p class="sm" role="status" aria-live="polite">${cn(L.length,'book')} عند ${cn(nS,'dar')} · معروض ${num(Math.min(W.n,L.length))}</p>`,cur=null;
  for(const b of L.slice(0,W.n)){if(b.s!==cur){cur=b.s;const s=storeOf(b.s),ps=storeStands(b.s);
      h+=`<div class="wk-st">🏢 ${esc(s.name)}${ps.length?` · <a href="#pub-${ps[0].id}">صفحة الدار</a>`:''}</div>`}
    h+=offerRow(b,true,true)}
  if(L.length>W.n)h+=`<button class="btn g" type="button" id="wk-more" style="width:100%">⬇️ اعرض ${num(Math.min(PAGE,L.length-W.n))} كتاب كمان</button>`;
  el.innerHTML=h;
}
document.addEventListener('click',e=>{if(curView!=='week')return;
  const h=e.target.closest('[data-wkh]');if(h){W.hall=+h.dataset.wkh;renderWeek();return}
  const f=e.target.closest('[data-wkf]');if(f){const t=f.dataset.wkf;W.fld.has(t)?W.fld.delete(t):W.fld.add(t);renderWeek();return}
  if(e.target.closest('#wk-more')){W.n+=PAGE;const y=scrollY;drawRes();scrollTo(0,y)}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='wk-fair'){W.fair=e.target.checked;renderWeek()}});
let tq=0;document.addEventListener('input',e=>{if(!e.target||e.target.id!=='wk-q')return;clearTimeout(tq);tq=setTimeout(()=>{W.q=e.target.value;W.n=PAGE;drawRes()},150)});

// كارت في الرئيسية جنب كارت إصدارات 2027
function homeCard(){
  if(document.querySelector('#v-home .wk-card'))return;
  const after=document.querySelector('#v-home .nr-card')||document.querySelector('#v-home .aw-card')||document.querySelector('#v-home .acts');if(!after)return;
  const b=document.createElement('button');b.type='button';b.className='wk-card';b.setAttribute('data-go','week');
  b.innerHTML=`<span style="font-size:30px" aria-hidden="true">📅</span><span style="flex:1"><b>اتضاف الأسبوع ده</b><span class="sm">${F0()?'الكتب اللي نزلت جديد على مواقع دور النشر في آخر ٧ أيام':'الكتب اللي بتنزل جديد على مواقع الدور (لسه بنجمع البيانات)'}</span></span><span aria-hidden="true">←</span>`;
  after.parentNode.insertBefore(b,after.nextSibling);
}
const tryCard=(n)=>{if(typeof PUBS!=='undefined'&&PUBS.length&&document.querySelector('#v-home .acts')){homeCard();return}if(n<80)setTimeout(()=>tryCard(n+1),150)};
tryCard(0);
if(location.hash==='#week'&&typeof curView!=='undefined'&&curView!=='week'&&typeof route==='function')setTimeout(()=>{if(curView!=='week')route()},0);
if(typeof curView!=='undefined'&&curView==='pub'&&booksReady){const m=location.hash.match(/pub-(\d+)/);if(m&&BYID[m[1]])renderPub(BYID[m[1]])}
})();
