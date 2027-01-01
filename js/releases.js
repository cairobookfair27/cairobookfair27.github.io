/* 🆕 إصدارات 2027: الجديد عند كل دار زي ما الدار نفسها أعلنت عنه، من data/new-releases.json.
   - صفحة الدار: قسم «🆕 إصدارات 2027» فوق كتب الجوايز وكتب المتجر (بيغلّف renderPub)، في كل أجنحة الدار.
   - لو الكتاب موجود على الموقع الرسمي للدار (نفس بداية العنوان في متجرها) بيظهر سعره وزرار «تصفّح على الموقع الرسمي».
     وإلا «أضف إلى قائمتي» بمفتاح nr:… وقائمتي بتعرض مكان الدار في المعرض (window.nrInfo).
   - صفحة #new فيها كل الإصدارات، وكارت في الرئيسية، ومجموعة في البحث العام (window.releaseSearch). */
(function(){
let NR=null;   // اسم الدار ← {src,added,items}
const keyOf=(name,t)=>'nr:'+norm(name)+'|'+norm(t);
const pubsNamed=name=>PUBS.filter(p=>!p.zone&&p.name===name).sort((a,b)=>a.hall-b.hall);
function online(p,it){
  if(!BOOKS.length)return null;const ids=new Set(pubStores(p).map(s=>s.id)),k=norm(it.t);
  const L=BOOKS.filter(b=>ids.has(b.s)&&norm(b.t).startsWith(k));
  return L.length?L.reduce((m,x)=>(x.st!==false&&x.p<m.p)||m.st===false?x:m):null;
}
window.nrAll=()=>NR;window.nrOnline=(p,it)=>online(p,it);   // للمساعد (assistant.js)
window.nrInfo=function(k){if(!NR)return null;for(const [name,v] of Object.entries(NR))for(const it of v.items)if(keyOf(name,it.t)===k)return{it,name,pubs:pubsNamed(name)};return null};
const where=ps=>ps.map(p=>`<a href="#hall-${p.hall}-${p.stand}">قاعة ${p.hall} · جناح <bdi dir="ltr">${esc(p.stand)}</bdi></a>`).join(' / ');
function card(p,name,it){
  const b=online(p,it),k=b?b._k:keyOf(name,it.t),on=wish.some(w=>w.k===k);
  return `<div class="book nr-it"><div class="bh"><div><h4>${esc(it.t)} ${grBook(it.t,it.a)}</h4>${it.sub?`<div class="sm nr-sub">${esc(it.sub)}</div>`:''}
    ${it.cr?`<div class="sm">✍️ ${esc(it.cr)}</div>`:''}${it.ed?`<span class="bd nr-ed">📘 ${esc(it.ed)}</span>`:''}${it.d?`<p class="nr-d">${esc(it.d)}</p>`:''}${it.src?`<div class="sm">📰 المصدر: ${esc(it.src)}</div>`:''}</div></div>
    ${b?offerRow(b,false,false):`<p class="sm">💬 السعر لسه مش منشور على الموقع الرسمي للدار. اسأل عليه في الجناح.</p>`}
    <div class="bact">${wishBtn(k,it.t,on)}</div></div>`;
}
const CSS=document.createElement('style');
CSS.textContent=`.nr-box{margin-top:14px}.nr-it h4{margin:0 0 2px}.nr-sub{font-weight:700;margin-bottom:4px}.nr-d{margin:6px 0 4px;font-size:14px;line-height:1.7}.nr-ed{display:inline-block;margin:4px 0}
.nr-card{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:64px;margin:0 0 14px;padding:12px 14px;border:2px solid var(--acc);background:var(--card);color:var(--ink);border-radius:16px;font:inherit;text-align:start;cursor:pointer}
.nr-card .sm{font-size:12.5px;color:var(--mute);display:block}.nr-pub{margin:16px 0 6px}`;
CSS.textContent+=`.nr-acc{display:flex;flex-direction:column;gap:8px;margin-top:8px}
.nr-d1{border:1px solid var(--line);border-radius:14px;background:var(--card)}
.nr-d1>summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:1fr auto;align-items:center;gap:6px 10px;padding:12px 14px;min-height:48px;box-sizing:border-box}.nr-d1>summary .nr-nm{grid-column:1;grid-row:1}.nr-d1>summary .nr-row{grid-column:1;grid-row:2;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 10px}.nr-d1>summary .nr-ar{grid-column:2;grid-row:1/3}
.nr-d1>summary::-webkit-details-marker{display:none}
.nr-d1>summary:focus-visible{outline:3px solid #ffbf47;outline-offset:2px;border-radius:14px}
.nr-nm{font-weight:800}.nr-meta{font-size:13px;color:var(--mute)}.nr-cnt{font-size:14.5px;font-weight:800;color:var(--ink);background:var(--acc2);border-radius:99px;padding:1px 10px}
.nr-ar{margin-inline-start:auto;font-size:18px;transition:transform .2s}.nr-d1[open]>summary .nr-ar{transform:rotate(180deg)}
.nr-d1[open]>summary{border-bottom:1px solid var(--line)}
.nr-body{padding:8px 12px 12px}.nr-where{margin:4px 0 8px}.nr-close{margin-top:6px}
@media (prefers-reduced-motion:reduce){.nr-ar{transition:none}}`;
document.head.appendChild(CSS);

const _pub=window.renderPub;
if(typeof _pub==='function')window.renderPub=function(p){const r=_pub.apply(this,arguments);try{
  const v=NR&&NR[p.name];if(!v||!v.items.length)return r;
  const box=document.createElement('div');box.className='nr-box';
  box.innerHTML=`<div class="sec">🆕 إصدارات 2027 (${v.items.length.toLocaleString('ar-EG')})</div><p class="sm">حسب ${esc(v.src||'إعلان الدار')}. الأسعار من الموقع الرسمي للدار لو منشورة، وممكن تختلف في الجناح.</p>`+v.items.map(it=>card(p,p.name,it)).join('');
  const c=$('pub-card'),at=c&&(c.querySelector('.aw-pub')||c.querySelector('.shop'));if(at)at.parentNode.insertBefore(box,at);else if(c)c.appendChild(box);
}catch(e){console.warn(e)}return r};

window.releaseSearch=function(q){if(!NR)return '';const n=norm(q);if(n.length<2)return '';const out=[];
  for(const [name,v] of Object.entries(NR)){const ps=pubsNamed(name);if(!ps.length)continue;
    for(const it of v.items)if(norm(it.t+' '+(it.sub||'')+' '+(it.cr||'')).includes(n)||norm(name).includes(n))out.push({it,name,p:ps[0]})}
  return out.length?'<div class="grp">إصدارات 2027</div>'+out.slice(0,5).map(({it,name,p})=>`<button data-go="pub-${p.id}">🆕 <b>${esc(it.t)}</b><div class="sub">${esc(name)} · قاعة ${p.hall} · جناح <bdi dir="ltr">${esc(p.stand)}</bdi></div></button>`).join(''):''};

let NEW_ORDER=null;const NEW_OPEN=new Set();   // الترتيب العشوائي بيتعمل مرة في كل فتحة للموقع، والمفتوح بيفضل مفتوح لو الصفحة اترسمت تاني (زي لما الأسعار تتحمّل)
// «وجناح تاني» بدل «(+١)» اللي ممكن تتقري غلط جنب رقم الجناح
const moreStands=n=>!n?'':n===1?' وجناح تاني':n===2?' وجناحين تانيين':n<=10?` و${n} أجنحة تانية`:` و${n} جناحًا تانيًا`;
window.renderNew=function(){
  const v=$('v-new');if(!v)return;
  if(!NR){v.innerHTML='<h2 class="t">🆕 إصدارات 2027</h2><div class="empty">بيحمّل…</div>';return}
  const list=Object.entries(NR).filter(([name,x])=>x.items&&x.items.length&&pubsNamed(name).length);
  if(!NEW_ORDER||NEW_ORDER.length!==list.length){const a=list.map(([n])=>n);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}NEW_ORDER=a}   // ترتيب الدور عشوائي عشان مفيش دار تتقدم على دار
  const total=list.reduce((n,[,x])=>n+x.items.length,0);
  let h=`<h2 class="t">🆕 إصدارات 2027</h2><p class="sm">الجديد عند دور النشر زي ما الدور نفسها أعلنت عنه: ${cn(total,'book')} عند ${cn(list.length,'dar')}. دوس على اسم الدار تشوف إصداراتها، ودوس تاني تقفلها. ترتيب الدور عشوائي.</p>`;
  if(!list.length){v.innerHTML=h+'<div class="empty">لسه مفيش إصدارات متسجلة.</div>';return}
  h+=`<div class="btns nr-tools"><button type="button" class="ic" data-nrall="1">⬇️ افتح الكل</button><button type="button" class="ic" data-nrall="0">⬆️ اقفل الكل</button></div><div class="nr-acc">`;
  for(const name of NEW_ORDER){const x=NR[name],ps=pubsNamed(name);if(!x||!ps.length)continue;
    h+=`<details class="nr-d1" data-nr="${esc(name)}"${NEW_OPEN.has(name)?' open':''}><summary><span class="nr-nm">${esc(name)}</span><span class="nr-row"><span class="nr-meta">قاعة ${ps[0].hall}، جناح <bdi dir="ltr">${esc(ps[0].stand)}</bdi>${moreStands(ps.length-1)}</span><b class="nr-cnt">${cn(x.items.length,'book')}</b></span><span class="nr-ar" aria-hidden="true">▾</span></summary><div class="nr-body"></div></details>`}
  v.innerHTML=h+'</div>';
  const fill=d=>{const b=d.querySelector('.nr-body');if(b.childElementCount)return;const name=d.dataset.nr,x=NR[name],ps=pubsNamed(name);
    b.innerHTML=`<div class="sm nr-where">📍 ${where(ps)} · <a href="#pub-${ps[0].id}">🏢 صفحة الدار</a></div>`+x.items.map(it=>card(ps[0],name,it)).join('')+`<button type="button" class="ic nr-close">⬆️ اقفل ${esc(name)}</button>`};
  v.querySelectorAll('details.nr-d1').forEach(d=>{if(d.open)fill(d);d.addEventListener('toggle',()=>{const n=d.dataset.nr;if(d.open){NEW_OPEN.add(n);fill(d)}else NEW_OPEN.delete(n)})});
};
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-nrall]');if(a){const on=a.dataset.nrall==='1';document.querySelectorAll('#v-new details.nr-d1').forEach(d=>{d.open=on});return}
  const c=e.target.closest('.nr-close');if(c){const d=c.closest('details');if(d){d.open=false;d.querySelector('summary').scrollIntoView({block:'nearest',behavior:'smooth'});d.querySelector('summary').focus()}}
});

const sec=document.createElement('section');sec.className='view';sec.id='v-new';(document.querySelector('main')||$('v-home').parentNode).appendChild(sec);
fetch('data/new-releases.json').then(r=>r.ok?r.json():null).then(d=>{if(!d)return;NR=d.pubs||{};
  const n=Object.values(NR).reduce((s,x)=>s+(x.items||[]).length,0);
  const after=document.querySelector('#v-home .aw-card')||document.querySelector('#v-home .acts');
  if(n&&after){const b=document.createElement('button');b.type='button';b.className='nr-card';b.setAttribute('data-go','new');
    b.innerHTML=`<span style="font-size:30px" aria-hidden="true">🆕</span><span style="flex:1"><b>إصدارات 2027</b><span class="sm">${cn(n,'book')} جديدة أعلنت عنها دور النشر، ومكان كل دار في المعرض</span></span><span aria-hidden="true">←</span>`;
    after.parentNode.insertBefore(b,after.nextSibling)}
  if(location.hash==='#new'&&typeof curView!=='undefined'&&curView!=='new'&&typeof route==='function'){route();return}   // فتح اللينك #new على طول: الراوتر كان اشتغل قبل الملف ده
  if(typeof curView!=='undefined'){if(curView==='pub'){const m=location.hash.match(/pub-(\d+)/);if(m&&BYID[m[1]])renderPub(BYID[m[1]])}if(curView==='new')renderNew();if(curView==='mybooks')renderWish()}
}).catch(()=>{});
})();
