/* لمسات ودّية واستمرارية: شريط تقدّم الجولة، كارت «كمّل من حيث وقفت»، حالات الفراغ، رسالة التحميل.
   ملف مستقل: بيلفّ دوال app.js (renderTourNav / renderResume) من غير ما يعدّل منطقها، وبيعتمد على نفس مفاتيح التخزين ('last' و 'stop'). */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AR=n=>Number(n).toLocaleString('ar-EG');
const say=m=>{try{toast(m)}catch(_){}};

/* ---------- CSS ---------- */
const css=`
.dl-prog{display:flex;flex-direction:column;gap:6px}
.dl-bar{height:8px;border-radius:99px;background:#cfe8d6;overflow:hidden}
.dl-bar>i{display:block;height:100%;background:#1f6b36;border-radius:99px;transition:width .35s}
.dl-msg{font-size:14px;line-height:1.6;font-weight:700;margin:0}
.dl-fin{background:#fff8db;border:1.5px solid #f2c94c;color:#5c4400;border-radius:12px;padding:10px 12px;font-weight:700;line-height:1.7}
@media (prefers-reduced-motion:no-preference){.dl-fin b{display:inline-block;animation:dlpop .9s ease-out 1}}
@keyframes dlpop{0%{transform:scale(.4) rotate(-20deg)}60%{transform:scale(1.3) rotate(8deg)}100%{transform:scale(1) rotate(0)}}
.tournav button{min-height:44px}.tn-dots button{min-width:44px!important;padding:0 6px!important}.tn-x{min-width:44px!important}
.dl-card{background:var(--card);border:2px solid var(--acc);border-radius:16px;padding:14px;margin:0 0 12px;color:var(--ink)}
.dl-card h3{margin:0 0 4px;font-size:18px}.dl-card p{margin:0 0 10px;line-height:1.7}
.dl-row{display:flex;flex-wrap:wrap;gap:8px}
.dl-card .btn,.dl-empty .btn{min-height:44px;flex:1 1 140px}
.dl-card .dl-mini{flex:0 1 auto;background:none;border:0;color:var(--mute);text-decoration:underline;min-height:44px;padding:0 10px;cursor:pointer;font:inherit}
.dl-card .dl-conf{background:var(--acc2);border-radius:12px;padding:10px;margin-top:10px}
.dl-empty{text-align:center;padding:6px 4px}
.dl-empty .em{font-size:40px;line-height:1.3;display:block}
.dl-empty p{margin:4px 0 12px;line-height:1.7}
.dl-empty .dl-row{justify-content:center}
.dl-load{display:flex;align-items:center;gap:8px;font-weight:700;margin:0 0 8px;color:var(--mute)}
.dl-load .spin{width:16px;height:16px;border:3px solid var(--line);border-top-color:var(--acc);border-radius:50%;animation:bspin .8s linear infinite;flex:none}
@media (prefers-reduced-motion:reduce){.dl-load .spin,.dl-bar>i{animation:none;transition:none}}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- (a) تقدّم الجولة ---------- */
function enhanceNav(){
  try{
    const el=$('tournav');if(!el||typeof TOUR_ON==='undefined'||!TOUR_ON)return;
    const o=tourOrdered();if(!o.length)return;
    const n=stopIdx+1,t=o.length,rem=t-n,top=el.querySelector('.tn-top');if(!top)return;
    const last=rem===0;
    const msg=last?'':(n===1?'يلا بينا! ':'ماشي تمام. ')+'فاضل '+cn(rem,'stop');
    const box=document.createElement('div');box.className='dl-prog';
    box.innerHTML=`<div class="dl-bar" role="progressbar" aria-label="تقدّم الجولة" aria-valuemin="1" aria-valuemax="${t}" aria-valuenow="${n}" aria-valuetext="محطة ${AR(n)} من ${AR(t)}"><i style="width:${Math.round(n/t*100)}%"></i></div>`+
      (last?`<div class="dl-fin" role="status"><b aria-hidden="true">🎉</b> وصلت آخر محطة! عاش يا بطل، جولتك خلصت. ألف مبروك، واستمتع بالكتب اللي هتشتريها 📚</div>`:`<p class="dl-msg">محطة ${AR(n)} من ${AR(t)} · ${E(msg)}</p>`);
    top.after(box);
  }catch(e){}
}
function hookNav(){
  if(typeof renderTourNav!=='function'||renderTourNav._dl)return;
  const orig=renderTourNav;
  window.renderTourNav=function(){const r=orig.apply(this,arguments);enhanceNav();return r};
  window.renderTourNav._dl=1;
}

/* ---------- (b) كمّل من حيث وقفت ---------- */
function lastInfo(){
  const h=store.get('last',null);if(typeof h!=='string')return null;let m;
  if((m=h.match(/^hall-([1-6])(?:-([A-Z]\d{1,3}))?$/))){
    if(m[2]){const ps=(typeof standPubs==='function'?standPubs(+m[1],m[2]):[]);return{h,stand:1,label:'جناح '+m[2]+' في قاعة '+m[1]+(ps[0]?' ('+ps[0].name+')':'')}}
    return{h,label:'قاعة '+m[1]}}
  if((m=h.match(/^pub-(\d+)$/))&&BYID[m[1]])return{h,label:BYID[m[1]].name};
  if(h==='tour')return{h,label:'جولتي'};if(h==='prices')return{h,label:'الكتب وأسعارها'};if(h==='mybooks')return{h,label:'قائمتي'};
  return null;
}
function tourProg(){
  try{const o=tourOrdered(),i=+store.get('stop',0)||0;if(o.length&&i>0&&i<o.length)return{i,o,t:o[i]};}catch(_){}
  return null;
}
function renderCard(){
  const el=$('resume');if(!el)return;el.textContent='';
  const L=lastInfo(),T=tourProg();if(!L&&!T)return;
  const card=document.createElement('section');card.className='dl-card';card.setAttribute('aria-labelledby','dl-rt');
  let body='',btns='';
  // لو آخر مكان هو نفس محطة الجولة الحالية نعرضها كمحطة
  const sameStop=T&&L&&L.h==='hall-'+T.t.p.hall+'-'+T.t.p.stand;
  if(T&&(sameStop||!L||L.h==='tour')){
    body=`أنت واقف عند <b>محطة ${AR(T.i+1)} من ${AR(T.o.length)}</b>: ${E(T.t.p.name)} (جناح <bdi dir="ltr">${E(T.t.p.stand)}</bdi>).`;
    btns=`<button class="btn" id="dl-go">كمّل الجولة ◀</button>`;
  }else{
    body=`آخر حاجة كنت بتتفرج عليها: <b>${E(L.label)}</b>.`;
    btns=`<button class="btn" id="dl-go">كمّل ◀</button>`+(T?`<button class="btn g" id="dl-tour">كمّل الجولة (محطة ${AR(T.i+1)} من ${AR(T.o.length)})</button>`:'');
  }
  card.innerHTML=`<h3 id="dl-rt">↩ كمّل من حيث وقفت</h3><p>${body}</p><div class="dl-row">${btns}<button class="dl-mini" id="dl-reset" aria-expanded="false">ابدأ من الأول</button></div><div id="dl-confbox" aria-live="polite"></div>`;
  el.appendChild(card);
  const go=$('dl-go');go&&(go.onclick=()=>{if(T&&(sameStop||!L||L.h==='tour'))goStop(T.i);else location.hash=L.h});
  const gt=$('dl-tour');gt&&(gt.onclick=()=>goStop(T.i));
  $('dl-reset').onclick=function(){
    const cb=$('dl-confbox');this.setAttribute('aria-expanded','true');
    cb.innerHTML=`<div class="dl-conf" role="alertdialog" aria-labelledby="dl-ct"><p id="dl-ct" style="margin:0 0 8px"><b>متأكد؟</b> هنمسح آخر مكان وقفت عنده وتقدّم الجولة. جولتك وقايمتك نفسهم هيفضلوا زي ما هما.</p><div class="dl-row"><button class="btn" id="dl-yes">أيوه، ابدأ من الأول</button><button class="btn g" id="dl-no">لأ، كمّل</button></div></div>`;
    $('dl-no').onclick=()=>{cb.textContent='';this.setAttribute('aria-expanded','false');this.focus()};
    $('dl-yes').onclick=()=>{
      store.set('last',null);store.set('stop',0);
      try{stopIdx=0;TOUR_ON=false}catch(_){}
      el.textContent='';el.tabIndex=-1;el.focus();say('تمام، بدأنا من الأول 👌');
    };
    $('dl-no').focus();
  };
}
function hookResume(){
  if(typeof renderResume!=='function'||renderResume._dl)return;
  window.renderResume=function(){renderCard()};window.renderResume._dl=1;
  // لو الصفحة الرئيسية اترسمت قبل ما الملف ده يشتغل
  const hh=$('home-halls');if(hh&&!hh.querySelector('.sk')&&hh.children.length)renderCard();
}

/* ---------- (c) حالات الفراغ ---------- */
const B=(txt,attr,cls)=>`<button class="btn ${cls||''}" ${attr}>${txt}</button>`;
function emptyFor(id){
  if(id==='tour-list')return{em:'🧭',p:'جولتك لسه فاضية، ولا يهمك. اختار القاعة واكتب اسم الدار من فوق، أو افتح القاعات وضيف اللي يعجبك.',b:B('🔎 دوّر على دار','data-dl="sugg"')+B('🗺️ افتح القاعات','data-go="halls"','g')};
  if(id==='mb-list')return{em:'📒',p:'قايمتك فاضية لحد دلوقتي. أي كتاب يعجبك هتحطه هنا وترجع له بعدين.',b:B('🔎 دوّر على كتاب','data-go="prices"')+B('🏷️ تصفّح الدور','data-go="list"','g')};
  return null;
}
function fixEmpty(c){
  const d=c.querySelector(':scope > .empty:not([data-dl])');if(!d)return;
  d.dataset.dl='1';
  if(c.id==='pres'){
    // مفيش نتيجة بحث: جملة ودّية + زرار يمسح البحث، وبنسيب روابط المتاجر زي ما هي
    const x=document.createElement('div');x.className='dl-empty';
    x.innerHTML=`<span class="em" aria-hidden="true">🔎</span><p>مالقيناش حاجة بالاسم ده 😅 جرّب كلمة أقصر، أو اسم المؤلف، أو اكتب من غير همزات.</p><div class="dl-row">${B('✏️ جرّب كلمة تانية','data-dl="clearq"')}</div>`;
    d.before(x);return;
  }
  const f=emptyFor(c.id);if(!f)return;
  d.classList.add('dl-empty');d.innerHTML=`<span class="em" aria-hidden="true">${f.em}</span><p>${f.p}</p><div class="dl-row">${f.b}</div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-dl]');if(!b)return;
  if(b.dataset.dl==='clearq'){const q=$('pq');if(q){q.value='';const o=$('pres');o&&(o.textContent='');q.focus()}}
  if(b.dataset.dl==='sugg'){const s=$('tour-find');if(s){const q=$('tour-q');q&&setTimeout(()=>q.focus({preventScroll:true}),400);s.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});}}
});
['tour-list','mb-list','pres'].forEach(id=>{
  const c=$(id);if(!c)return;
  new MutationObserver(()=>fixEmpty(c)).observe(c,{childList:true});fixEmpty(c);
});

/* ---------- (d) التحميل ---------- */
(function(){
  const bl=$('bload');
  if(bl){const sp=bl.querySelector('.spin');bl.textContent='';if(sp)bl.appendChild(sp);bl.appendChild(document.createTextNode(' ثانية واحدة، بنجهّز الأسعار 📚'))}
  const hh=$('home-halls');
  if(hh&&hh.querySelector('.sk')){
    const p=document.createElement('p');p.className='dl-load';p.setAttribute('role','status');
    p.innerHTML='<span class="spin" aria-hidden="true"></span> ثانية واحدة، بنجهّز لك القاعات والخرايط…';
    hh.before(p);
    new MutationObserver((_,ob)=>{if(!hh.querySelector('.sk')){p.remove();ob.disconnect()}}).observe(hh,{childList:true});
  }
  // لو تحميل البيانات فشل: رسالة ودّية وزرار إعادة المحاولة
  new MutationObserver((ms,ob)=>{for(const m of ms)for(const n of m.addedNodes){
    if(n.nodeType===1&&n.tagName==='P'&&/حصل خطأ في تحميل البيانات/.test(n.textContent)){
      n.setAttribute('role','alert');n.innerHTML='😕 النت تقيل شوية ومقدرناش نحمّل البيانات.<br>اتأكد من الاتصال وجرّب تاني.<br><button class="btn" style="min-height:44px;margin-top:10px" id="dl-retry">🔄 جرّب تاني</button>';
      $('dl-retry').onclick=()=>location.reload();ob.disconnect();
    }}}).observe(document.body,{childList:true});
})();

hookNav();hookResume();
})();
