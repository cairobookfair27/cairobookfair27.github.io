/* ركن الأسرة والأطفال + مرافق القاعات (من data/facilities.json لو موجود فقط).
   بيتحمّل بعد app.js. كل البيانات من publishers.json الموجود (مجال «أطفال» + جناح Kids Area الرسمي)، ومفيش حاجة متألفة. */
(function(){
const OFFICIAL_KIDS='Kids Area';   // اسم الجناح حرفياً زي ما هو في خريطة المعرض
const FTYPES={prayer:['🕌','مصلى'],toilet:['🚻','دورات مياه'],food:['🍽️','مطاعم وكافيهات'],rest:['🪑','أماكن راحة'],aid:['⛑️','إسعاف']};
const css=document.createElement('style');
css.textContent=`.fam-card{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:64px;margin:0 0 14px;padding:12px 14px;border:2px solid var(--acc);background:var(--acc2);color:var(--ink);border-radius:16px;font:inherit;text-align:right;cursor:pointer}
.fam-card .sm{font-size:12.5px;color:var(--mute);display:block}
.fam-row{display:flex;align-items:center;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:8px 10px;margin:0 0 8px}
.fam-row .grow{flex:1;min-width:0;overflow-wrap:anywhere}
.fam-row .nm{display:block;min-height:44px;width:100%;text-align:right;background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:4px 0}
.fam-row .nm b{display:block}
.fam-row .ic,.fam-btns button{min-width:44px;min-height:44px}
.fam-btns{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.fam-btns button{padding:8px 14px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-weight:700;cursor:pointer}
.fam-off{border-color:var(--acc);background:var(--acc2)}
.fac-box{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin:10px 0;font-size:14px}
.fac-box ul{margin:6px 0 0;padding-inline-start:18px}.fac-box li{margin:2px 0}
.fac-pin circle{fill:#fff;stroke:#0d7a8c;stroke-width:1.5}.fac-pin text{font-size:9px;text-anchor:middle;dominant-baseline:central}`;
document.head.appendChild(css);

const isKids=p=>(p.tags||[]).includes('kids')||p.name===OFFICIAL_KIDS;
const kidsPubs=()=>PUBS.filter(isKids).sort(standSort);

function renderFamily(){
  const v=$('v-family');if(!v)return;
  const L=kidsPubs(),off=L.filter(p=>p.name===OFFICIAL_KIDS),rest=L.filter(p=>p.name!==OFFICIAL_KIDS);
  const row=p=>`<div class="fam-row${p.name===OFFICIAL_KIDS?' fam-off':''}"><div class="grow"><button class="nm" data-pub="${p.id}"><b>${esc(p.name)}</b><span class="sm">قاعة ${p.hall} · جناح <bdi dir="ltr">${esc(p.stand)}</bdi>${p.country?' · '+esc(p.country):''}</span></button></div><button class="ic" data-go="hall-${p.hall}-${esc(p.stand)}" aria-label="مكان ${esc(p.name)} على خريطة قاعة ${p.hall}">📍 الخريطة</button></div>`;
  let h=`<h2>👨‍👩‍👧 ركن الأسرة والأطفال</h2><p class="lead">دور النشر والأجنحة اللي في قاعة الطفل (قاعة 5)، والدور اللي اسمها بيقول إنها للأطفال في القاعات التانية، وكل واحدة بتفتح مكانها على خريطة القاعة. العدد: ${L.length.toLocaleString('ar-EG')}.</p>`;
  h+=`<div class="fam-btns"><button data-fam-prices>💸 أسعار كتب الأطفال</button><button data-go="tag-kids">🏷️ كل دور مجال الأطفال</button></div>`;
  if(off.length)h+=`<div class="sec">الجناح الرسمي</div>`+off.map(row).join('');
  h+=[1,2,3,4,5,6].map(n=>{const g=rest.filter(p=>p.hall===n);return g.length?`<div class="sec">قاعة ${n} (${g.length.toLocaleString('ar-EG')})</div>`+g.map(row).join(''):''}).join('');
  h+=`<p class="note">الترتيب حسب القاعة ورقم الجناح فقط، مش ترشيح لدار معيّنة. الأسماء زي ما هي في بيانات المعرض.</p>`;
  h+=`<div class="sec">مرافق القاعات</div><div id="fam-fac"></div>`;
  v.innerHTML=h; renderFacAll();
}
window.renderFamily=renderFamily;

// بيانات المرافق: اختيارية، من data/facilities.json بس. لو مش موجودة مبنقولش أي مكان.
let FAC=[];
const facReady=fetch('data/facilities.json').then(r=>r.ok?r.json():null).then(j=>{
  const a=j&&Array.isArray(j.facilities)?j.facilities:[];
  FAC=a.filter(f=>f&&Number.isInteger(f.hall)&&f.hall>=1&&f.hall<=6&&typeof f.label==='string'&&f.label).map(f=>({hall:f.hall,type:FTYPES[f.type]?f.type:'',label:f.label,x:Number.isFinite(f.x)?f.x:null,y:Number.isFinite(f.y)?f.y:null,note:typeof f.note==='string'?f.note:''}));
}).catch(()=>{});
const fIcon=f=>f.type?FTYPES[f.type][0]:'📌';
function facList(items){return '<ul>'+items.map(f=>`<li>${fIcon(f)} <b>${esc(f.label)}</b>${f.type?' ('+FTYPES[f.type][1]+')':''}${f.note?' · '+esc(f.note):''}</li>`).join('')+'</ul>'}
function renderFacAll(){
  const el=$('fam-fac');if(!el)return;
  facReady.then(()=>{
    if(!FAC.length){el.innerHTML='<div class="fac-box">لا توجد معلومات متوفرة لدينا عن أماكن المصليات ودورات المياه والمطاعم وأماكن الراحة. هتلاقيها على الخريطة الرسمية للمعرض أو من لافتات التوجيه جوه القاعات.</div>';return}
    el.innerHTML=[1,2,3,4,5,6].map(n=>{const g=FAC.filter(f=>f.hall===n);return g.length?`<div class="fac-box"><b>قاعة ${n}</b>${facList(g)}</div>`:''}).join('');
  });
}

/* على خرائط القاعات: قايمة + علامات (لو في إحداثيات) بس لو في مرافق مسجّلة للقاعة دي */
function facBox(){let b=$('fac-hall');if(!b){b=document.createElement('div');b.id='fac-hall';b.className='fac-box';b.hidden=true;const t=$('hall-list-t');t.parentNode.insertBefore(b,t)}return b}
function facHall(){
  facReady.then(()=>{
    const b=facBox(),g=FAC.filter(f=>f.hall===H);
    // لو مفيش بيانات مرافق للقاعة دي، بنقولها صراحة بدل ما نسيب الزائر يفتكر إن مفيش مرافق
    b.hidden=false; b.innerHTML=g.length?'<b>مرافق القاعة '+H+'</b>'+facList(g):'<b>مرافق القاعة '+H+'</b><p class="sm" style="margin:6px 0 0">لا توجد معلومات متوفرة لدينا عن أماكن المصليات ودورات المياه والمطاعم في القاعة دي. هتلاقيها من لافتات التوجيه جوه القاعات.</p>';
  });
}
function facMarks(){
  const svg=$('msvg');if(!svg||!FAC.length)return;
  const g=FAC.filter(f=>f.hall===H&&f.x!==null&&f.y!==null);
  if(g.length)svg.insertAdjacentHTML('beforeend',g.map(f=>`<g class="fac-pin"><title>${esc(f.label)}</title><circle cx="${f.x}" cy="${f.y}" r="8"/><text x="${f.x}" y="${f.y}">${fIcon(f)}</text></g>`).join(''));
}
const _open=window.openHall, _draw=window.drawMap;
if(typeof _draw==='function')window.drawMap=function(){const r=_draw.apply(this,arguments);try{facMarks()}catch(_){}return r};
if(typeof _open==='function')window.openHall=function(){const r=_open.apply(this,arguments);try{facHall()}catch(_){}return r};
facReady.then(()=>{if(FAC.length&&typeof curView!=='undefined'&&curView==='hall'){try{drawMap();facHall()}catch(_){}}});

/* الربط بالصفحة: قسم ركن الأسرة + زرار الصفحة الرئيسية + فلتر الأسعار */
const sec=document.createElement('section');sec.className='view';sec.id='v-family';
(document.querySelector('main')||$('v-home').parentNode).appendChild(sec);
const acts=document.querySelector('#v-home .acts');
if(acts){const b=document.createElement('button');b.className='fam-card';b.setAttribute('data-go','family');b.innerHTML='<span style="font-size:30px" aria-hidden="true">👨‍👩‍👧</span><span style="flex:1"><b>ركن الأسرة والأطفال</b><span class="sm">دور وأجنحة كتب الأطفال ومكانها على الخريطة</span></span><span aria-hidden="true">←</span>';acts.insertAdjacentElement('afterend',b)}
document.addEventListener('click',e=>{
  if(!e.target.closest('[data-fam-prices]'))return;
  fieldSel.clear();fieldSel.add('kids');priceHall=0;try{store.set('priceHall',0)}catch(_){}
  storeSel=null;recomputeOn();go('prices');
  const t0=Date.now(),iv=setInterval(()=>{if((curView==='prices'&&booksReady&&$('pgo'))||Date.now()-t0>6000){clearInterval(iv);if(curView==='prices'&&booksReady){try{renderChips();$('pgo').click()}catch(_){}}}},200);
});
})();
