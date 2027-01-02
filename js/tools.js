/* أدوات يوم المعرض: «أنا واقف عند جناح…»، مقارنة سعر الجناح بالأونلاين، مشاركة المكان كصورة، ركنة العربية،
   تصدير فعالياتي للتقويم، وكتب مشابهة لقايمتك. بيتحمّل بعد app.js وبيستخدم دوالّه. كل النصوص بتعدّي على esc() */
(function(){
const nf=n=>Number(n).toLocaleString('ar-EG');
const AR_D='٠١٢٣٤٥٦٧٨٩';
const normCode=s=>String(s||'').toUpperCase().replace(/[٠-٩]/g,d=>AR_D.indexOf(d)).replace(/[\s\-_.]/g,'');
// الإيموجي في أول النص بيتخبّى عن قارئ الشاشة عشان الاسم يبقى كلام بس
function emoText(el,t){el.textContent='';const m=String(t).match(/^((?:\p{Extended_Pictographic}\uFE0F?\s*)+)(.*)$/su);
  if(m&&m[2]){const e=document.createElement('span');e.setAttribute('aria-hidden','true');e.textContent=m[1];el.append(e,document.createTextNode(m[2]))}else el.textContent=t}
const live=(role,cls)=>{const p=document.createElement('p');p.className=cls||'sm';p.setAttribute('role',role);return p};
function focusEl(e){if(!e)return;e.setAttribute('tabindex','-1');try{e.focus({preventScroll:false})}catch(_){}}
function dlg(id,title){
  let d=$(id);
  if(!d){
    d=document.createElement('dialog');d.id=id;d.className='tdlg';d.setAttribute('aria-labelledby',id+'-t');
    const h=document.createElement('h3');h.id=id+'-t';h.style.margin='0 0 8px';emoText(h,title);
    const b=document.createElement('div');b.className='tb';
    const x=document.createElement('button');x.className='btn g';x.style.cssText='width:100%;margin-top:10px';x.textContent='إغلاق';x.onclick=()=>d.close();
    d.append(h,b,x);document.body.appendChild(d);
    d.addEventListener('click',e=>{if(e.target.closest('[data-go]'))d.close()});   // التنقل بيقفل النافذة
    d.addEventListener('close',()=>{const o=d._op;d._op=null;if(o&&o.isConnected&&!o.closest('[hidden]')){try{o.focus()}catch(_){}}});   // الفوكس يرجع للزرار اللي فتح النافذة
  }
  return d;
}
const open=d=>{d._op=document.activeElement&&document.activeElement!==document.body?document.activeElement:d._op;try{d.showModal()}catch(_){}};
const tb=d=>d.querySelector('.tb');
function field(label,input){const l=document.createElement('label');l.className='tfield';const s=document.createElement('span');s.textContent=label;l.append(s,input);return l}
function inp(type,ph,extra){const i=document.createElement('input');i.type=type;i.placeholder=ph||'';i.autocomplete='off';Object.assign(i,extra||{});return i}
function btn(txt,cls,fn){const b=document.createElement('button');b.type='button';b.className='btn '+(cls||'');b.textContent=txt;if(fn)b.onclick=fn;return b}

/* ---------- ١) أنا واقف عند جناح ---------- */
function findStand(code){for(const h of [1,2,3,4,5,6]){if(HALLS.stands[h]&&HALLS.stands[h][code])return h}return 0}
function nextStop(h,code){
  const here=standCenter(h,code),o=tourOrdered().map(x=>x&&x.p?x:{p:x}).filter(x=>x.p&&!(x.p.hall===h&&x.p.stand===code));
  if(!o.length||!here)return null;
  const same=o.filter(t=>t.p.hall===h);
  if(same.length){
    let best=null,bd=1e18;same.forEach(t=>{const c=standCenter(h,t.p.stand);if(!c)return;const d=Math.abs(c[0]-here[0])+Math.abs(c[1]-here[1]);if(d<bd){bd=d;best=t}});
    if(best)return {t:best,txt:legTxt(h,here,standCenter(h,best.p.stand))};
  }
  const t=o[0],d=nearestDoor(h,here);
  return {t,txt:`المحطة الجاية في <b>قاعة ${t.p.hall}</b>. اخرج من ${doorTxt(d)} واتبع اليافطات.`};
}
function renderHere(code,h,out){
  out.textContent='';
  const ps=standPubs(h,code),box=document.createElement('div');
  const hd=document.createElement('div');hd.className='sec';emoText(hd,`📍 جناح ${code} · قاعة ${h}`);
  const nm=document.createElement('p');nm.className='sm';nm.textContent=ps.length?ps.map(p=>p.name).join('، '):'مفيش دار مسجلة على الجناح ده';
  box.append(hd,nm);
  const ns=nextStop(h,code);
  if(ns){const n=document.createElement('div');n.className='tn-dir';n.innerHTML=`<span aria-hidden="true">🧭</span> المحطة الجاية في جولتك: <b>${esc(ns.t.p.name)}</b> (قاعة ${ns.t.p.hall} · جناح <bdi dir="ltr">${esc(ns.t.p.stand)}</bdi>)<br>${ns.txt}`;box.append(n);
    const g=btn('','',()=>go(`hall-${ns.t.p.hall}-${ns.t.p.stand}`));emoText(g,'📍 وريني المحطة الجاية');g.setAttribute('data-go','');g.dataset.go=`hall-${ns.t.p.hall}-${ns.t.p.stand}`;g.onclick=null;box.append(g)}
  else if(tour.length===0){const p=document.createElement('p');p.className='sm';p.textContent='ضيف دور لجولتك وهقولك المحطة الجاية من مكانك.';box.append(p)}
  const wrap=document.createElement('div');wrap.innerHTML=ringHTML(h,code);box.append(wrap);
  // كتب قايمتك عند الدور اللي حواليك
  const ww=document.createElement('div');box.append(ww);
  if(wish.length)ensureBooks().then(()=>{
    const c=standCenter(h,code),k=mPerPx(h),res=[];
    for(const w of wish){const g=GROUPS.get(w.k);if(!g)continue;
      fairPubs(g).filter(p=>p.hall===h).forEach(p=>{const d=standCenter(h,p.stand);if(d&&c)res.push({w,p,m:Math.hypot(d[0]-c[0],d[1]-c[1])*k})})}
    res.sort((a,b)=>a.m-b.m);
    if(!res.length)return;
    const s=document.createElement('div');s.className='sec';s.style.marginTop='12px';emoText(s,'📒 من قايمتك وقريب منك');ww.append(s);
    res.slice(0,5).forEach(({w,p,m})=>{const r=document.createElement('div');r.className='row';
      r.innerHTML=`<div class="grow"><b>${esc(w.t)}</b><span class="sm">${esc(shortName(p.name))} · جناح <bdi dir="ltr">${esc(p.stand)}</bdi> · حوالي ${nf(Math.max(5,Math.round(m/5)*5))} متر</span></div><button class="ic" data-go="hall-${h}-${esc(p.stand)}" aria-label="وريني جناح ${esc(p.stand)} على الخريطة">📍</button>`;ww.append(r)});
  });
  const sh=btn('','g',()=>shareSpot(h,code));emoText(sh,'📤 شارك مكاني (صورة + رابط)');sh.style.marginTop='10px';box.append(sh);
  out.append(box);
}
// الدور اللي ورا اللي قدامك: بنسيب أقرب 6 (شايفهم بعينك) وناخد 3-4 في كل اتجاه على الخريطة
function ringHTML(h,code){
  const c=standCenter(h,code);if(!c)return '';
  const k=typeof mPerPx==='function'?mPerPx(h):0.5,all=[];
  for(const sc in HALLS.stands[h]){if(sc===code)continue;const d=standCenter(h,sc);if(!d)continue;const ps=standPubs(h,sc).filter(p=>!p.zone);if(!ps.length)continue;
    all.push({sc,ps,dx:d[0]-c[0],dy:d[1]-c[1],m:Math.hypot(d[0]-c[0],d[1]-c[1])*k})}
  all.sort((a,b)=>a.m-b.m);
  const far=all.slice(6).filter(x=>x.m<=90);
  const D=[['⬆️','قدّامك (ناحية فوق الخريطة)',x=>-x.dy>=Math.abs(x.dx)],['⬇️','وراك (ناحية تحت الخريطة)',x=>x.dy>=Math.abs(x.dx)],['➡️','على يمينك (يمين الخريطة)',x=>x.dx>Math.abs(x.dy)],['⬅️','على شمالك (شمال الخريطة)',x=>-x.dx>Math.abs(x.dy)]];
  let html=`<div class="sec" style="margin-top:12px"><span aria-hidden="true">👀 </span>اللي أبعد شوية حواليك</div><p class="sm">سيبنا أقرب ${nf(Math.min(6,all.length))} أجنحة لأنك شايفهم بعينك. الاتجاهات حسب الخريطة لو مسكتها وفوقها قدّامك.</p>`;
  let any=false;
  for(const [ic,t,f] of D){const L=far.filter(f).slice(0,4);if(!L.length)continue;any=true;
    html+=`<div class="sm" style="font-weight:700;margin-top:8px"><span aria-hidden="true">${ic} </span>${t}</div>`+L.map(x=>`<div class="row"><div class="grow"><b>${esc(x.ps.map(p=>p.name).join('، '))}</b><span class="sm">جناح <bdi dir="ltr">${esc(x.sc)}</bdi> · حوالي ${nf(Math.max(5,Math.round(x.m/5)*5))} متر</span></div><button class="ic" data-go="hall-${h}-${esc(x.sc)}" aria-label="وريني جناح ${esc(x.sc)} على الخريطة">📍</button></div>`).join('')}
  if(!any)html+=`<p class="sm">مفيش دور تانية قريبة في القاعة دي.</p>`;
  return html;
}
// البحث بالاسم أو رقم الجناح، في قاعة معيّنة أو في كل القاعات
function findPlaces(q,hall){
  // القاعة اختيارية وبتقدّم نتايجها الأول. لو مفيش حاجة فيها، بنرجّع اللي في القاعات التانية ومعاه other:true
  // (رقم الجناح بيحدد القاعة لوحده: A–C قاعة ١، D–F قاعة ٢…)، عشان اختيار قاعة غلط مايوقفش البحث
  const all=(h0)=>{const code=normCode(q),res=[],seen=new Set();
    if(/^[A-Z]\d{1,3}$/.test(code))for(const h of [1,2,3,4,5,6]){if(h0&&h!==h0)continue;if(HALLS.stands[h]&&HALLS.stands[h][code]){const ps=standPubs(h,code).filter(p=>!p.zone);res.push({h,code,label:ps.length?ps.map(p=>p.name).join('، '):'جناح '+code});seen.add(h+code)}}
    const n=norm(q);if(n.length>=2)for(const p of PUBS){if(p.zone||!p.stand||!p.hall)continue;if(h0&&p.hall!==h0)continue;if(!norm(p.name).includes(n))continue;const key=p.hall+p.stand;if(seen.has(key))continue;seen.add(key);res.push({h:p.hall,code:p.stand,label:p.name})}
    return res.slice(0,8)};
  const L=all(hall);if(L.length||!hall)return L;
  return all(0).map(x=>Object.assign({other:true},x));
}
function hallLetters(h){const L=[...new Set(Object.keys((HALLS.stands||{})[h]||{}).map(c=>c[0]))].sort();return L.length?L.join(' أو '):''}
function hallSel(id,lbl){const s=document.createElement('select');s.id=id;s.setAttribute('aria-label',lbl);s.className='tsel';
  s.innerHTML='<option value="">كل القاعات (مش لازم تختار)</option>'+[1,2,3,4,5,6].map(h=>`<option value="${h}">قاعة ${h}</option>`).join('');return s}
function placePicker(d,{hallId,inpId,ph,onPick,errTxt}){
  const wrap=document.createElement('div'),hs=hallSel(hallId,'القاعة');
  const i=inp('text',ph);i.id=inpId;i.setAttribute('aria-label','اسم الدار أو رقم الجناح');
  const sug=document.createElement('div');sug.className='tsug';const err=live('alert');
  const hint=document.createElement('p');hint.className='sm';hint.style.margin='2px 0 0';
  const setHint=()=>{const h=+hs.value||0,l=h&&hallLetters(h);hint.textContent=l?`أجنحة قاعة ${h} بتبدأ بـ ${l}`:''};
  const show=()=>{const L=findPlaces(i.value,+hs.value||0);sug.textContent='';
    if(L.length&&L[0].other){const n=document.createElement('p');n.className='sm';n.textContent=`مش في قاعة ${hs.value}، بس لقيته هنا:`;sug.append(n)}
    L.forEach(x=>{const b=btn('','g',()=>{sug.textContent='';err.textContent='';hs.value=String(x.h);setHint();onPick(x)});b.style.cssText='width:100%;text-align:right;margin:3px 0';b.innerHTML=`<b>${esc(x.label)}</b> <span class="sm">· قاعة ${x.h} · جناح <bdi dir="ltr">${esc(x.code)}</bdi></span>`;sug.append(b)});return L};
  const enter=()=>{const L=findPlaces(i.value,+hs.value||0);
    if(!L.length){sug.textContent='';err.textContent=errTxt;return}
    err.textContent='';if(L.length===1||normCode(i.value)===L[0].code){sug.textContent='';hs.value=String(L[0].h);setHint();onPick(L[0])}else show()};
  i.addEventListener('input',()=>{err.textContent='';if(i.value.trim().length>=2)show();else sug.textContent=''});
  i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();enter()}});hs.addEventListener('change',()=>{setHint();if(i.value.trim())show()});
  const l1=document.createElement('label');l1.className='tfield';const s1=document.createElement('span');s1.textContent='القاعة (اختياري)';l1.append(s1,hs);
  // resolve: بيرجّع المكان لو واضح (نتيجة واحدة أو رقم جناح مطابق)، وإلا بيعرض الاختيارات ويرجّع null
  const resolve=()=>{const L=findPlaces(i.value,+hs.value||0);if(!i.value.trim()||!L.length){sug.textContent='';err.textContent=i.value.trim()?errTxt:'اكتب اسم الدار أو رقم الجناح.';return null}
    err.textContent='';if(L.length===1||normCode(i.value)===L[0].code){sug.textContent='';hs.value=String(L[0].h);setHint();return L[0]}show();err.textContent='اختار من القايمة اللي تحت.';return null};
  l1.append(hint);wrap.append(l1,field('اسم الدار أو رقم الجناح',i),sug,err);wrap.enter=enter;wrap.resolve=resolve;wrap.input=i;wrap.hall=hs;return wrap;
}
function openHere(){
  const d=dlg('d-here','🧭 وصّلني'),b=tb(d);
  if(d.dataset.built){open(d);return}   // نفس الشباك باللي كان مكتوب فيه، لحد ما الزائر يدوس «ابدأ من جديد»
  b.textContent='';d.dataset.built='1';
  const s1=document.createElement('div');s1.className='sec';emoText(s1,'١ · إنت فين دلوقتي؟');
  const out=document.createElement('div');out.setAttribute('role','status');
  const act=document.createElement('div');act.hidden=true;act.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';
  const res=document.createElement('div');
  let HERE=null,DEST=null;
  // الخانتين بيبدأوا فاضيين دايمًا (مفيش دار مختارة مسبقًا، عشان مايبقاش فيه انحياز)
  const setHere=x=>{HERE=x;store.set('here',x.code);out.textContent='';res.textContent='';here.input.value=x.label;
    const hd=document.createElement('div');hd.className='sec';emoText(hd,`📍 جناح ${x.code} · قاعة ${x.h}`);
    const nm=document.createElement('p');nm.className='sm';const ps=standPubs(x.h,x.code);nm.textContent=ps.length?ps.map(p=>p.name).join('، '):'مفيش دار مسجلة على الجناح ده';
    out.append(hd,nm);act.hidden=false;focusEl(hd)};   // مفيش انتقال لوحده: «وصّلني» بس هو اللي بيودّي   // الفوكس على المكان اللي اتعرف (قارئ الشاشة بيقراه)، والخانة التانية تحته على طول
  const here=placePicker(d,{hallId:'here-hall',inpId:'here-q',ph:'مثال: الشروق أو B12',errTxt:'مفيش جناح ولا دار بالاسم ده. الجناح بيبقى حرف ورقم زي A12، أو اكتب جزء من اسم الدار.',onPick:setHere});
  here.input.addEventListener('input',()=>{HERE=null;act.hidden=true;out.textContent=''});
  const bA=btn('','ok',()=>{if(!HERE)return;res.textContent='';renderHere(HERE.code,HERE.h,res);const bx=res.firstElementChild;if(bx){const f=bx.querySelector('.sec'),n=f&&f.nextElementSibling;if(f)f.remove();if(n&&n.tagName==='P')n.remove()}const hd=res.querySelector('.sec');if(hd)focusEl(hd)});emoText(bA,'👀 إيه اللي حواليا');
  act.append(bA);
  const s2=document.createElement('div');s2.className='sec';emoText(s2,'٢ · عايز تروح فين؟');
  const way=document.createElement('div');way.setAttribute('role','status');
  const dest=placePicker(d,{hallId:'dest-hall',inpId:'dest-q',ph:'اسم الدار أو رقم الجناح اللي رايحه',errTxt:'مش لاقي الدار أو الجناح ده. جرّب جزء من الاسم.',onPick:x=>{DEST=x;dest.input.value=x.label;way.textContent=`✓ رايح: ${x.label} (قاعة ${x.h}، جناح ${x.code})`+(HERE?'. دوس «🧭 وصّلني».':'. فاضل تكتب إنت فين دلوقتي (الخانة اللي فوق).');(HERE?goB:here.input).focus()}});
  dest.input.addEventListener('input',()=>{DEST=null;way.textContent=''});
  function goWay(){
    if(!HERE||!DEST)return;
    if(DEST.h===HERE.h&&DEST.code===HERE.code){way.textContent='إنت واقف عنده فعلاً 🎉';return}
    // قاعة تانية: الخطوة الأولى (اخرج من قاعتك) بتظهر فوق الطريق جوه قاعة الدار (wayfind.js)
    window.WAY_PRE=DEST.h===HERE.h?null:{h:HERE.h,code:HERE.code,to:DEST.h+'-'+DEST.code};
    try{sessionStorage.setItem('cibf27_waypre',JSON.stringify(window.WAY_PRE))}catch(_){}
    const tgt=DEST.h===HERE.h?`go-${DEST.h}-${DEST.code}-${HERE.code}`:`go-${DEST.h}-${DEST.code}`;
    try{d.close()}catch(_){}
    if(location.hash==='#'+tgt&&typeof route==='function')route();else go(tgt);
  }
  const goB=btn('','ok',()=>{const x=HERE||here.resolve(),y=DEST||dest.resolve();
    if(y){DEST=y;dest.input.value=y.label}
    if(!x){here.input.focus();return}
    if(!HERE)setHere(x);
    if(!y){dest.input.focus();return}goWay()});
  emoText(goB,'🧭 وصّلني');goB.style.cssText='width:100%;margin-top:10px;min-height:48px;font-size:17px';
  const rst=btn('','g',()=>{delete d.dataset.built;window.keepForget&&keepForget('d:d-here');try{sessionStorage.removeItem('cibf27_waypre')}catch(_){}openHere();const q=$('here-q');if(q)q.focus()});emoText(rst,'↺ ابدأ من جديد');rst.style.cssText='width:100%;margin-top:8px';
  b.append(s1,here,out,act,s2,dest,way,goB,rst,res);
  open(d);
}

/* ---------- ٢) مقارنة سعر الجناح بالأونلاين ---------- */
function openPriceCheck(){
  const d=dlg('d-pc','💸 قارن سعر الجناح بالأونلاين'),b=tb(d);
  if(d.dataset.built){open(d);return}   // نفس الكتاب والسعر والنتيجة لحد «ابدأ من جديد»
  b.textContent='';d.dataset.built='1';
  const t=inp('search','اسم الكتاب (أو جزء منه)'),p=inp('number','السعر على الجناح بالجنيه',{inputMode:'decimal',min:'0'});
  t.setAttribute('aria-label','اسم الكتاب');p.setAttribute('aria-label','السعر اللي على الجناح');
  const out=document.createElement('div'),msg=live('status');out.setAttribute('role','status');let tm=0;
  let pick=null;
  const verdict=g=>{
    const price=parseFloat(String(p.value).replace(',','.'));
    if(!(price>0)){return '<p class="sm">اكتب السعر اللي على الجناح عشان أقارنه.</p>'}
    const bst=best(g),o=bst.p,diff=(price-o)/o*100,sName=esc(storeOf(bst.s).name);
    try{window.funLogPC&&window.funLogPC(g[0]._k,price,o)}catch(_){}   // لـ«ملخص زيارتي» في fun.js
    let cls,txt;
    if(diff<=-5){cls='🟢';txt=`سعر الجناح <b>أرخص</b> من أرخص سعر أونلاين (${nf(Math.round(o))} ج.م في ${sName}) بحوالي ${nf(Math.round(-diff))}٪`}
    else if(diff<5){cls='🟡';txt=`سعر الجناح <b>تقريبًا زي</b> الأونلاين (${nf(Math.round(o))} ج.م في ${sName})`}
    else{cls='🔴';txt=`سعر الجناح <b>أغلى</b> بحوالي ${nf(Math.round(diff))}٪ (${nf(Math.round(price-o))} ج.م) من أرخص سعر أونلاين: ${nf(Math.round(o))} ج.م في ${sName}`}
    return `<div class="pwarn" style="border-color:var(--acc)"><span aria-hidden="true">${cls}</span> ${txt}.<br><span class="sm">الأونلاين غالبًا فيه مصاريف شحن، والأسعار بتتحدّث كل ساعة تقريبًا، فاتأكد قبل ما تقرر.</span></div>`;
  };
  const show=g=>{pick=g;out.innerHTML=`<h4 style="margin:8px 0 2px">${esc(g[0].t)}</h4>${g[0].a?`<div class="sm">${esc(g[0].a)}</div>`:''}${verdict(g)}`+
    [...g].filter(x=>x.st!==false).sort((a,b)=>a.p-b.p).slice(0,3).map(x=>offerRow(x,false)).join('')};
  const run=()=>{
    out.textContent='';pick=null;const q=norm(t.value);
    if(q.length<2){msg.textContent='اكتب اسم الكتاب الأول.';return}
    msg.textContent='بدوّر…';
    ensureBooks().then(()=>{
      const ks=q.split(' ').filter(Boolean),seen=new Map();
      BOOKS.forEach(x=>{if(ks.every(k=>x._n.includes(k))&&!seen.has(x._k))seen.set(x._k,GROUPS.get(x._k))});
      const gs=[...seen.values()].slice(0,6);
      if(!gs.length){msg.textContent='ملقيتش الكتاب ده في الأسعار. جرّب كلمة تانية من اسمه.';return}
      msg.textContent=gs.length>1?'لقيت أكتر من كتاب، اختار الصح:':'';
      if(gs.length===1){show(gs[0]);return}
      gs.forEach(g=>{const c=btn(`${g[0].t}${g[0].a?' · '+g[0].a:''}`,'g',()=>{msg.textContent='';show(g);focusEl(out.querySelector('h4'))});c.style.cssText='display:block;width:100%;margin:4px 0;text-align:start';out.append(c)});
    });
  };
  p.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(()=>{if(pick)show(pick)},700)});   // تأخير بسيط عشان القارئ مايعلّقش على كل رقم
  t.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();run()}});
  const rst=btn('','g',()=>{delete d.dataset.built;window.keepForget&&keepForget('d:d-pc');openPriceCheck()});emoText(rst,'↺ ابدأ من جديد');
  b.append(field('الكتاب',t),field('سعره على الجناح (ج.م)',p),btn('قارن','ok',run),msg,out,rst);
  open(d);
}

/* ---------- ٣) مشاركة المكان كصورة ---------- */
function spotCanvas(h,code){
  const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const css=getComputedStyle(document.documentElement),col=n=>css.getPropertyValue(n).trim()||'#000';
  x.fillStyle='#ffffff';x.fillRect(0,0,W,H);
  const hc=HC[h]||'#0d7a8c';x.fillStyle=hc;x.fillRect(0,0,W,230);
  x.direction='rtl';x.textAlign='center';x.fillStyle='#fff';
  x.font='800 76px Cairo,Tahoma,sans-serif';x.fillText('قابلني هنا 📍',W/2,105);
  x.font='700 46px Cairo,Tahoma,sans-serif';x.fillText(`جناح ${code} · قاعة ${h}`,W/2,180);
  const [vx,vy,vw,vh]=HALLS.vb[h],pad=50,aw=W-2*pad,ah=800,s=Math.min(aw/vw,ah/vh),ox=pad+(aw-vw*s)/2-vx*s,oy=290+(ah-vh*s)/2-vy*s;
  const P=pt=>[ox+pt[0]*s,oy+pt[1]*s];
  x.fillStyle='#f4f1e8';x.fillRect(pad,280,aw,ah+20);
  x.lineWidth=1.5;
  for(const k in HALLS.stands[h]){
    const sel=k===code;x.fillStyle=sel?'#e2552d':'#d9d5c8';x.strokeStyle=sel?'#7a1f08':'#a8a393';x.lineWidth=sel?4:1.2;
    HALLS.stands[h][k].forEach(poly=>{x.beginPath();poly.forEach((pt,i)=>{const [a,b]=P(pt);i?x.lineTo(a,b):x.moveTo(a,b)});x.closePath();x.fill();x.stroke()});
  }
  ((HALLS.doors||{})[h]||[]).forEach(dr=>{const [a,b]=P([dr.x,dr.y]);x.fillStyle='#2f8a4a';x.beginPath();x.arc(a,b,9,0,7);x.fill()});
  const ct=standCenter(h,code);
  if(ct){const [a,b]=P(ct);x.strokeStyle='#e2552d';x.lineWidth=7;x.beginPath();x.arc(a,b,46,0,7);x.stroke();x.lineWidth=3;x.beginPath();x.arc(a,b,70,0,7);x.stroke()}
  const ps=standPubs(h,code).map(p=>p.name);
  x.fillStyle='#1f2a2e';x.font='800 50px Cairo,Tahoma,sans-serif';
  const line=(ps.join('، ')||'جناح '+code);let ln=line;while(x.measureText(ln).width>W-100&&ln.length>8)ln=ln.slice(0,-2);if(ln!==line)ln+='…';
  x.fillText(ln,W/2,1180);
  x.fillStyle='#5d6a6f';x.font='600 34px Cairo,Tahoma,sans-serif';x.fillText('دليل معرض القاهرة الدولي للكتاب 2027 · cairobookfair27.github.io',W/2,1270);
  return c;
}
async function shareSpot(h,code){
  const url=location.origin+location.pathname+`#hall-${h}-${code}`,text=`قابلني عند جناح ${code} في قاعة ${h} 📍`;
  toast('بجهّز صورة المكان…');let c;try{c=spotCanvas(h,code)}catch(_){toast('مقدرتش أعمل الصورة');return}
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  if(blob){
    const file=new File([blob],`جناح-${code}.png`,{type:'image/png'});
    try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:text+'\n'+url});toast('اتشارك المكان ✓');return}}catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`جناح-${code}.png`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  }
  try{await navigator.clipboard.writeText(text+'\n'+url);toast('اتحفظت الصورة واتنسخ الرابط ✓')}catch(_){toast('اتحفظت الصورة ✓')}
}
// زرار «شارك المكان» في ورقة تفاصيل الجناح
const sheetObs=new MutationObserver(()=>{
  const sc=$('sheetc');if(!sc||sc.querySelector('#spot-share')||!sc.firstElementChild||typeof selCode==='undefined'||!selCode)return;
  const m=sc.querySelector('h3 bdi');const code=m&&normCode(m.textContent);if(!code||!/^[A-Z]\d{1,3}$/.test(code))return;
  const h=findStand(code);if(!h)return;
  const b=btn('','g',()=>shareSpot(h,code));emoText(b,'📤 شارك المكان');b.id='spot-share';b.style.margin='8px 0';sc.appendChild(b);
});
sheetObs.observe($('sheetc'),{childList:true});

/* ---------- ٤) ركنة العربية ---------- */
function openParking(){
  const d=dlg('d-park','🚗 ركنتي'),b=tb(d);let cur=store.get('park',null);
  const paint=refocus=>{
    const had=refocus||(b.contains(document.activeElement)?document.activeElement.dataset.pk:'');
    b.textContent='';
    const note=inp('text','مثال: بوابة 3، جنب عمود 14',{value:cur&&cur.note||''});note.setAttribute('aria-label','ملاحظة عن مكان الركنة');
    const info=document.createElement('p');info.className='sm';info.textContent='المعلومات دي بتتحفظ على موبايلك بس، ومابتتبعتش لأي حد.';
    const save=()=>{cur=Object.assign({},cur||{},{note:note.value.slice(0,120),at:Date.now()});store.set('park',cur)};
    const gps=btn('','g',()=>{
      if(!navigator.geolocation){toast('الجهاز مش بيدعم تحديد الموقع');return}
      emoText(gps,'بحدد موقعك…');gps.setAttribute('aria-busy','true');toast('بحدد موقعك…');
      navigator.geolocation.getCurrentPosition(pos=>{cur=Object.assign({},cur||{},{lat:+pos.coords.latitude.toFixed(6),lng:+pos.coords.longitude.toFixed(6),note:note.value.slice(0,120),at:Date.now()});store.set('park',cur);paint('gps');toast('اتسجّل مكان الركنة ✓')},
        ()=>{emoText(gps,'📍 سجّل موقعي الحالي');gps.removeAttribute('aria-busy');toast('مقدرتش أحدد موقعك. اسمح للموقع بالوصول للموقع من إعدادات المتصفح')},{enableHighAccuracy:true,timeout:15000});
    });
    const ph=document.createElement('input');ph.type='file';ph.accept='image/*';ph.setAttribute('capture','environment');ph.hidden=true;
    ph.onchange=()=>{const f=ph.files&&ph.files[0];if(!f)return;const im=new Image();im.onload=()=>{
      const k=Math.min(1,720/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      try{cur=Object.assign({},cur||{},{photo:c.toDataURL('image/jpeg',.6),note:note.value.slice(0,120),at:Date.now()});store.set('park',cur);paint('pb')}catch(_){toast('الصورة كبيرة، جرّب تاني')}URL.revokeObjectURL(im.src)};im.src=URL.createObjectURL(f)};
    const pb=btn('','g',()=>ph.click());emoText(pb,'📷 صوّر المكان');emoText(gps,'📍 سجّل موقعي الحالي');
    note.addEventListener('change',()=>{if(note.value||cur){save();toast('اتحفظت الملاحظة ✓')}});
    note.dataset.pk='note';gps.dataset.pk='gps';pb.dataset.pk='pb';
    b.append(field('ملاحظة',note),info,gps,pb,ph);
    gps.style.margin=pb.style.margin='6px 6px 0 0';
    if(cur&&(cur.lat!=null||cur.photo||cur.note)){
      const s=document.createElement('div');s.className='tn-dir';s.style.marginTop='10px';
      s.setAttribute('role','status');s.append(document.createTextNode((cur.note||'ركنتك')+(cur.at?' · '+new Date(cur.at).toLocaleString('ar-EG',{weekday:'short',hour:'numeric',minute:'2-digit'}):'')));
      if(cur.photo&&/^data:image\/jpeg;base64,/.test(cur.photo)){const im=document.createElement('img');im.src=cur.photo;im.alt='صورة مكان الركنة';im.style.cssText='display:block;max-width:100%;border-radius:10px;margin-top:8px';s.append(im)}
      b.append(s);
      if(cur.lat!=null){const m=btn('','ok');emoText(m,'🗺️ وصّلني للعربية على الخريطة');m.setAttribute('data-leave',`https://www.google.com/maps/dir/?api=1&destination=${cur.lat},${cur.lng}&travelmode=walking`);m.style.marginTop='8px';b.append(m)}
      const del=btn('مسح معلومات الركنة','g',()=>{if(confirm('تمسح معلومات الركنة؟')){cur=null;store.set('park',null);paint('note');toast('اتمسحت معلومات الركنة ✓')}});del.style.marginTop='8px';b.append(del);
    }
    if(had){const t=b.querySelector(`[data-pk="${had}"]`);if(t)t.focus()}
  };
  paint();open(d);
}

/* ---------- ٥) تصدير فعالياتي للتقويم (.ics) ---------- */
function icsEsc(s){return String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/[,;]/g,m=>'\\'+m)}
function exportEvents(){
  const evs=(EVENTS&&EVENTS.events||[]).filter(x=>myEv.includes(x.id));
  if(!evs.length){toast('احفظ فعالية الأول بـ«☆ احفظ»');return}
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//cibf27//ar','CALSCALE:GREGORIAN'];
  evs.forEach(x=>{
    const day=String(x.day||'').replace(/-/g,''),tm=String(x.time||'').match(/(\d{1,2}):(\d{2})(?:\s*[-–—]\s*(\d{1,2}):(\d{2}))?/);
    if(!/^\d{8}$/.test(day))return;
    const p2=n=>String(n).padStart(2,'0');
    L.push('BEGIN:VEVENT',`UID:${icsEsc(x.id)}@cairobookfair27.github.io`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').slice(0,15)}Z`);
    if(tm){L.push(`DTSTART:${day}T${p2(tm[1])}${tm[2]}00`);const eh=tm[3]!=null?tm[3]:String(+tm[1]+1),em=tm[3]!=null?tm[4]:tm[2];L.push(`DTEND:${day}T${p2(eh)}${em}00`)}
    else{L.push(`DTSTART;VALUE=DATE:${day}`)}
    L.push(`SUMMARY:${icsEsc(x.title)}`);if(x.place)L.push(`LOCATION:${icsEsc(x.place)}`);if(x.people)L.push(`DESCRIPTION:${icsEsc(x.people)}`);
    L.push('BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:فعالية في معرض الكتاب','END:VALARM','END:VEVENT');
  });
  L.push('END:VCALENDAR');
  const blob=new Blob([L.join('\r\n')],{type:'text/calendar'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='فعالياتي-معرض-الكتاب.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('اتنزّل ملف التقويم ✓');
}
(function(){
  const l=$('ev-list');if(!l)return;
  const b=btn('','g',exportEvents);emoText(b,'📅 ضيف فعالياتي للتقويم');b.id='ev-ics';b.style.margin='8px 0';b.hidden=true;l.parentNode.insertBefore(b,l);
  const upd=()=>{b.hidden=!(typeof myEv!=='undefined'&&myEv.length&&EVENTS&&(EVENTS.events||[]).length)};
  new MutationObserver(upd).observe(l,{childList:true});
})();

/* ---------- ٦) كتب مشابهة لقايمتك (نفس المؤلف) ---------- */
window.renderSimilar=function(){
  let el=$('mb-sim');const list=$('mb-list');if(!list)return;
  if(!el){el=document.createElement('div');el.id='mb-sim';list.parentNode.insertBefore(el,list.nextSibling)}
  el.textContent='';if(!wish.length||!booksReady)return;
  const have=new Set(wish.map(w=>w.k)),auth=new Set();
  wish.forEach(w=>{const g=GROUPS.get(w.k);if(g&&g[0].a)auth.add(norm(g[0].a))});
  if(!auth.size)return;
  const out=[];
  for(const [k,g] of GROUPS){if(have.has(k)||!g[0].a||!auth.has(norm(g[0].a)))continue;if(g.some(x=>x.st!==false))out.push(g);if(out.length>=40)break}
  if(!out.length)return;
  out.sort((a,b)=>best(a).p-best(b).p);
  const h=document.createElement('div');h.className='sec';h.style.marginTop='14px';emoText(h,'✨ ممكن يعجبك (نفس مؤلفي قايمتك)');h.setAttribute('role','heading');h.setAttribute('aria-level','3');el.append(h);
  out.slice(0,6).forEach(g=>{const r=document.createElement('div');r.className='row';
    r.innerHTML=`<div class="grow"><b>${esc(g[0].t)}</b><span class="sm">${esc(g[0].a)} · من ${nf(Math.round(best(g).p))} ج.م</span></div>${wishBtn(g[0]._k,g[0].t,false)}`;el.append(r)});
};

const _rw=renderWish;
renderWish=function(){_rw.apply(this,arguments);try{window.renderSimilar()}catch(_){}};
/* ---------- أسعار نزلت (من scraper/price_history.py) ---------- */
let DROPS=null;
function renderDrops(){
  const pi=$('pinfo');if(!pi)return;let el=$('pdrops');
  if(!el){el=document.createElement('div');el.id='pdrops';pi.parentNode.insertBefore(el,pi.nextSibling)}
  const paint=()=>{
    el.textContent='';const d=DROPS&&DROPS.drops||[];if(!d.length)return;
    const dt=document.createElement('details');dt.className='wish';const sm=document.createElement('summary');sm.innerHTML=`<b><span aria-hidden="true">📉</span> أسعار نزلت الأسبوع ده (${nf(d.length)})</b>`;dt.append(sm);
    d.slice(0,15).forEach(x=>{
      if(!(x.old>0&&x.p>0))return;const r=document.createElement('div');r.className='row';
      const g=document.createElement('div');g.className='grow';const b=document.createElement('b');b.textContent=x.t;g.append(b);
      const s=document.createElement('span');s.className='sm';s.textContent=`${x.a?x.a+' · ':''}${storeOf(x.s).name} · من ${nf(Math.round(x.old))} إلى ${nf(Math.round(x.p))} ${x.c==='EGP'?'ج.م':x.c} (−${nf(Math.round((x.old-x.p)/x.old*100))}٪)`;g.append(s);r.append(g);
      if(/^https:\/\//.test(x.u||'')){const a=document.createElement('button');a.className='ic';a.textContent='↗';a.setAttribute('aria-label',`افتح ${x.t} في ${storeOf(x.s).name}`);a.setAttribute('data-leave',x.u);r.append(a)}
      dt.append(r)});
    el.append(dt);
  };
  if(DROPS){paint();return}
  fetch('data/price-drops.json').then(r=>r.ok?r.json():null).then(j=>{DROPS=j||{drops:[]};paint()}).catch(()=>{DROPS={drops:[]}});
}
const _rp=renderPrices;
renderPrices=function(){_rp.apply(this,arguments);try{renderDrops()}catch(_){}};

/* ---------- تنبيه أسعار (محلي على الجهاز، من غير حساب) ---------- */
let AL=store.get('alerts',{});if(!AL||typeof AL!=='object'||Array.isArray(AL))AL={};
const saveAL=()=>store.set('alerts',AL);
const egp=p=>nf(Math.round(p))+' ج.م';
function checkAlerts(){
  if(!booksReady)return;
  const hits=[];let ch=0;
  for(const k of Object.keys(AL)){
    if(!wish.some(w=>w.k===k)){delete AL[k];ch++;continue}      // الكتاب اتشال من «كتبي»
    const g=GROUPS.get(k),a=AL[k];if(!g||!(a.target>0))continue;
    const b=best(g);if(b&&b.p<=a.target)hits.push({k,t:a.t,target:a.target,p:b.p,s:b.s})
  }
  if(ch)saveAL();
  document.querySelectorAll('.alert-bar').forEach(e=>e.remove());
  if(!hits.length)return;
  const mk=()=>{const d=document.createElement('div');d.className='alert-bar';d.setAttribute('role','region');d.setAttribute('aria-label','تنبيه سعر');
    hits.forEach(h=>{const r=document.createElement('div');r.textContent=`${h.t}: بقى ${egp(h.p)} في ${storeOf(h.s).name} (هدفك ${egp(h.target)})`;d.append(r)});
    const b=btn('افتح كتبي','',()=>go('mybooks'));b.style.marginTop='6px';d.append(b);return d};
  const q=$('quick'),mb=$('mb-list');
  if(q)q.parentNode.insertBefore(mk(),q);
  if(mb)mb.parentNode.insertBefore(mk(),mb);
  if(!checkAlerts._t){checkAlerts._t=1;toast(`تنبيه: ${hits.length} كتاب وصل لسعرك المستهدف`)}
}
const refocusAl=k=>{const b=[...document.querySelectorAll('.al-btn')].find(x=>x._k===k);if(b)b.focus()};
function openAlert(k,title){
  const d=dlg('d-al','🔔 نبّهني لما السعر ينزل'),b=tb(d);b.textContent='';
  const g=GROUPS.get(k),cur=g?best(g).p:0,a=AL[k];
  const h=document.createElement('p');h.style.margin='0 0 6px';h.textContent=title;h.id='d-al-bk';
  const n=document.createElement('p');n.className='sm';n.textContent=cur?`أرخص سعر دلوقتي: ${egp(cur)}`:'مفيش سعر متاح دلوقتي';
  const i=inp('number','السعر اللي عايزه (ج.م)',{inputMode:'decimal',min:'1',value:a?String(a.target):(cur?String(Math.floor(cur*0.9)):'')});i.setAttribute('aria-label','السعر المستهدف بالجنيه');i.setAttribute('aria-describedby','d-al-bk');
  const info=document.createElement('p');info.className='sm';info.textContent='التنبيه بيظهر لك لما تفتح الموقع. الموقع مابيبعتش إشعارات، والبيانات بتفضل على جهازك.';
  const save=btn('احفظ التنبيه','ok',()=>{const v=parseFloat(String(i.value).replace(',','.'));if(!(v>0&&v<200000)){toast('اكتب سعر صحيح');i.focus();return}
    AL[k]={t:String(title).slice(0,120),target:v};saveAL();d.close();renderWish();checkAlerts();refocusAl(k);toast('اتسجّل التنبيه ✓')});
  b.append(h,n,field('عايزه بكام أو أقل؟',i),save);
  if(a){const rm=btn('إلغاء التنبيه','g',()=>{delete AL[k];saveAL();d.close();renderWish();refocusAl(k);toast('اتلغى التنبيه ✓')});rm.style.marginTop='6px';b.append(rm)}
  b.append(info);open(d);
}
function decorateWish(){
  document.querySelectorAll('#mb-list .wrow').forEach(r=>{
    if(r.querySelector('.al-btn'))return;const u=r.querySelector('[data-unwish]');if(!u)return;
    const k=u.dataset.unwish,tt=(r.querySelector('b')||{}).textContent||'';
    const a=AL[k],bt=document.createElement('button');bt.type='button';bt.className='ic al-btn';
    bt.textContent=a?'🔔':'🔕';bt.title=a?`تنبيه عند ${egp(a.target)} أو أقل`:'نبّهني لما السعر ينزل';bt.setAttribute('aria-haspopup','dialog');
    bt.setAttribute('aria-label',a?`تنبيه مفعّل لـ${tt} عند ${egp(a.target)} أو أقل. اضغط للتعديل`:`اضبط تنبيه سعر لـ${tt}`);
    bt._k=k;bt.onclick=()=>openAlert(k,tt);u.parentNode.insertBefore(bt,u);
  });
}
const _rw2=renderWish;
renderWish=function(){_rw2.apply(this,arguments);try{decorateWish();checkAlerts()}catch(_){}};
// لو فيه تنبيهات، حمّل الأسعار في وقت فراغ المتصفح عشان نتأكد من الأسعار أول ما الزائر يفتح الموقع
if(Object.keys(AL).length){const run=()=>ensureBooks().then(checkAlerts).catch(()=>{});setTimeout(()=>{try{window.requestIdleCallback?window.requestIdleCallback(run):run()}catch(_){run()}},3000)}

/* ---------- رشّح لي كتاب ---------- */
const PICKED=new Set();
/* تصنيفات «رشّح لي كتاب». الكتب مالهاش حقل تصنيف، فبنعتمد على tags الدار (tags في publishers.json) كإشارة أساسية،
   وكلمات مفتاحية متحفّظة في العنوان/المؤلف (بعد norm) كإشارة تانية. المطابقة بأول الكلمة (مش أي مكان جوّا الكلمة) عشان نتجنّب نتايج غلط.
   tag: لو الدار عندها التاج ده يتقبل الكتاب. kw: كلمات/عبارات. الأصناف اللي من غير tag (تنمية/تاريخ/علوم) بتعتمد على الكلمات بس. */
const PICK_CATS=[
  {k:'all',l:'الكل'},
  {k:'lit',l:'روايات وأدب',tag:'lit',kw:['رواية','روايات','ديوان','قصائد','الشعر','قصص','قصة','مسرحية','خواطر']},
  {k:'kids',l:'أطفال',tag:'kids',kw:['للأطفال','أطفال','الأطفال','حكايات','الصغار','طفلي']},
  {k:'rel',l:'دين وتراث',tag:'rel',kw:['الإسلام','الإسلامي','القرآن','تفسير','الفقه','فقه','أحاديث','السيرة','النبي','الصحابة','العقيدة','دعاء','الأذكار']},
  {k:'dev',l:'تنمية بشرية',kw:['تنمية','تطوير الذات','النجاح','عادات','الثقة بالنفس','الذكاء العاطفي','السعادة','إدارة الوقت','التفكير الإيجابي','الإنتاجية','القيادة']},
  {k:'hist',l:'تاريخ وسياسة',kw:['تاريخ','التاريخ','حضارة','حضارات','الحرب','ثورة','سياسة','السياسة','السياسي','الدولة','إمبراطورية','الاستعمار','الاحتلال','الفراعنة','الخلافة','الديمقراطية']},
  {k:'sci',l:'علوم وفكر',kw:['علم النفس','علم الاجتماع','العلوم','علوم','الفلسفة','فلسفة','الفيزياء','الكيمياء','الرياضيات','الفلك','الكون','التطور','الذكاء الاصطناعي','الدماغ','المنطق']},
  {k:'acad',l:'تعليمي وأكاديمي',tag:'acad',kw:['القانون','المحاسبة','الإحصاء','الهندسة','الثانوية','المنهج','مراجعة نهائية','دليل المعلم']},
  {k:'foreign',l:'كتب أجنبية',tag:'foreign',kw:[]},
  {k:'aw',l:'🏆 كتب الجوائز',award:true},                      // اترشحت أو فازت بجايزة (نفس قاعدة شارة الجوايز awardTag)
  {k:'other',l:'مجالات أخرى',other:true}                        // مش داخل في ولا تصنيف من اللي فوق
].map(c=>Object.assign(c,{_kw:(c.kw||[]).map(norm).filter(Boolean)}));
function pickCat(){const k=store.get('pickcat','all');return PICK_CATS.some(c=>c.k===k)?k:'all'}
function catKw(c,text){const t=' '+text+' ';return c._kw.some(w=>t.includes(' '+w))}
/* الحد الأقصى للسعر (ج.م، أرخص سعر أونلاين). 0 = من غير حد */
function pickMax(){const v=+store.get('pickmax',0);return v>0?v:0}
const OTHER_TAGS=PICK_CATS.filter(c=>c.tag).map(c=>c.tag),KW_CATS=PICK_CATS.filter(c=>c._kw.length);
let AW_KEYS=null;                                                // مفاتيح كتب الجوايز اللي ليها نسخة في المتاجر (بتتحسب مرة واحدة)
function awKeys(){if(AW_KEYS)return AW_KEYS;const T=window.awardOnlyTag||window.awardTag;if(!T||!(window.AWX&&AWX.ready()))return null;
  AW_KEYS=[];for(const [k,g] of GROUPS)if(g[0].t&&T(g[0].t,g[0].a))AW_KEYS.push(k);return AW_KEYS}   // الجوايز بس، من غير شارة الأدب العالمي
function pickBook(){
  const auth=new Set(wish.map(w=>{const g=GROUPS.get(w.k);return g&&g[0].a?norm(g[0].a):''}).filter(Boolean));
  const have=new Set(wish.map(w=>w.k)),pool=[];
  const cat=PICK_CATS.find(c=>c.k===pickCat())||PICK_CATS[0],filt=cat.k!=='all',mx=pickMax();
  const all=cat.award?(awKeys()||[]).map(k=>[k,GROUPS.get(k)]).filter(e=>e[1]):[...GROUPS.entries()];
  const maxTry=filt||mx?3000:600,want=filt?40:Infinity,t0=performance.now();
  for(let n=0;n<maxTry&&all.length&&pool.length<want;n++){            // عينة عشوائية: حساب مكان كل كتاب تقيل لو عملناه على الكل
    if((n&7)===0&&pool.length&&performance.now()-t0>220)break;       // ميزانية وقت لكل ترشيح (fairPubs تقيلة)
    const [k,g]=all[Math.floor(Math.random()*all.length)];
    if(have.has(k)||PICKED.has(k)||!g[0].t||g[0].t.length<3)continue;
    const b=best(g);if(!b||!(b.p>0)||(mx&&b.p>mx))continue;           // السعر الأول: رخيص، وبيستبعد اللي فوق الحد
    const txt=norm(g[0].t+' '+(g[0].a||''));
    if(cat.other&&KW_CATS.some(c=>catKw(c,txt)))continue;
    const kwHit=filt&&cat._kw.length&&catKw(cat,txt);
    if(filt&&!kwHit&&!cat.tag&&!cat.other&&!cat.award)continue;         // أصناف بالكلمات بس: رخيص، نستبعد قبل fairPubs التقيلة
    const fp=fairPubs(g);if(!fp.length)continue;                      // لازم يكون عند دار ليها جناح في المعرض
    if(cat.other&&fp.some(p=>(p.tags||[]).some(x=>OTHER_TAGS.includes(x))))continue;
    if(filt&&cat.tag&&!kwHit&&!fp.some(p=>(p.tags||[]).includes(cat.tag)))continue;
    let sc=Math.random()*3;
    if(g[0].a&&auth.has(norm(g[0].a)))sc+=4;                           // نفس مؤلفي قايمتك
    if(interests.length&&fp.some(p=>interests.some(t=>(p.tags||[]).includes(t))))sc+=2.5;   // اهتماماتك في «جولتي»
    pool.push({g,fp,b,sc});
  }
  pool.sort((a,b)=>b.sc-a.sc);return pool[0]||null;
}
function openPick(){
  const d=dlg('d-pick','🎲 رشّح لي كتاب'),b=tb(d);
  b.textContent='';
  const cg=document.createElement('div');cg.setAttribute('role','group');cg.setAttribute('aria-label','اختار نوع الكتب');
  cg.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px';
  const rc=document.createElement('div');rc.setAttribute('aria-live','polite');
  const mw=document.createElement('div');mw.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:10px';
  mw.innerHTML='<label for="pick-max" style="font-weight:700">💰 أقصى سعر</label><input id="pick-max" aria-label="أقصى سعر للكتاب بالجنيه" type="number" inputmode="numeric" min="0" step="10" placeholder="أي سعر" style="width:7.5em;font:inherit;border:1.5px solid var(--line);border-radius:10px;padding:6px 8px;min-height:44px;background:var(--card);color:var(--ink)"><span>ج.م</span>';
  const mi=mw.querySelector('input');if(pickMax())mi.value=pickMax();
  let mt=0;mi.oninput=()=>{clearTimeout(mt);mt=setTimeout(()=>{const v=Math.max(0,Math.round(+mi.value||0));store.set('pickmax',v);PICKED.clear();show()},500)};
  b.append(cg,mw,rc);
  const chips=PICK_CATS.map(ct=>{const x=document.createElement('button');x.type='button';x.className='btn g';x.style.cssText='padding:4px 10px;min-height:44px';
    x.textContent=ct.l;x.dataset.cat=ct.k;x.onclick=()=>{store.set('pickcat',ct.k);sync();show()};cg.append(x);return x});
  const sync=()=>{const cur=pickCat();chips.forEach(x=>{const on=x.dataset.cat===cur;x.setAttribute('aria-pressed',on);x.classList.toggle('ok',on);x.classList.toggle('g',!on)})};
  const show=(again)=>{
    const b=rc;b.textContent='';
    // ملف كتب الجوايز بيتحمّل متأخر (awards.js)، فلو اتختار التصنيف قبل ما يخلص نبدأ التحميل ونرشّح بعده
    const cc=PICK_CATS.find(c=>c.k===pickCat());
    if(cc&&cc.award&&again!==true&&!awKeys()&&window.AWX&&AWX.load){b.setAttribute('aria-live','polite');b.textContent='⏳ ثانية، بنجهّز كتب الجوائز…';
      Promise.resolve(AWX.load()).then(()=>{if(pickCat()===cc.k&&rc.isConnected)show(true)},()=>{b.textContent='مقدرتش أحمّل كتب الجوائز دلوقتي. جرّب تاني.'});return}
    const r=pickBook()||(pickCat()==='all'?pickBook()||pickBook():null);
    if(!r){b.textContent=pickMax()?'مالقيتش كتاب بالسعر ده أو أقل في التصنيف ده. جرّب تزوّد أقصى سعر أو تختار تصنيف تاني.':pickCat()==='all'?'مفيش كتب كفاية دلوقتي. جرّب بعد ما الأسعار تتحمّل.':'مالقيتش كتب في التصنيف ده دلوقتي. جرّب «الكل» أو تصنيف تاني.';return}
    PICKED.add(r.g[0]._k);const g=r.g,bk=r.b;
    const c=document.createElement('div');
    const t=document.createElement('h4');t.style.margin='4px 0';t.textContent=g[0].t;c.append(t);focusEl(t);
    if(g[0].a){const a=document.createElement('div');a.className='sm';a.textContent=g[0].a;c.append(a)}
    if(window.awardTag){const h=awardTag(g[0].t,g[0].a);if(h){const x=document.createElement('div');x.innerHTML=h;c.append(x)}}
    const w=[];if(g[0].a&&wish.some(x=>{const h=GROUPS.get(x.k);return h&&h[0].a&&norm(h[0].a)===norm(g[0].a)}))w.push('من نفس مؤلفي قايمتك');
    if(w.length){const x=document.createElement('div');x.className='sm';emoText(x,'✨ '+w.join(' · '));c.append(x)}
    const pr=document.createElement('p');pr.innerHTML=`أرخص سعر: <b>${nf(Math.round(bk.p))} ج.م</b> في ${esc(storeOf(bk.s).name)}`;c.append(pr);
    const lo=document.createElement('div');lo.className='sm';emoText(lo,'📍 هتلاقيه عند:');c.append(lo);
    r.fp.slice(0,3).forEach(p=>{const row=document.createElement('div');row.className='row';
      row.innerHTML=`<div class="grow"><b>${esc(shortName(p.name))}</b><span class="sm">قاعة ${esc(p.hall)} · جناح <bdi dir="ltr">${esc(p.stand)}</bdi></span></div><button class="ic" data-go="hall-${esc(p.hall)}-${esc(p.stand)}" aria-label="وريني الجناح">📍</button>`;c.append(row)});
    const act=document.createElement('div');act.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin-top:10px';
    const add=btn('','ok',()=>{if(!wish.some(x=>x.k===g[0]._k)){wish.push({k:g[0]._k,t:g[0].t,a:g[0].a||''});saveWish();renderWish();refreshHearts()}toast('اتضاف لقايمتك ✓');add.disabled=true;nx.focus()});
    emoText(add,'❤️ ضيفه لقايمتي');const nx=btn('','g',show);emoText(nx,'🎲 رشّح تاني');act.append(add,nx);c.append(act);b.append(c);
  };
  sync();rc.textContent='بدوّر على كتاب يعجبك…';open(d);
  const aw=window.AWX&&AWX.load?AWX.load().catch(()=>{}):Promise.resolve();   // الجوايز لتصنيف «كتب الجوائز» والشارة
  Promise.all([ensureBooks(),aw]).then(show).catch(()=>{rc.textContent='مقدرتش أحمّل الأسعار. جرّب تاني.'});
}
window.openPick=openPick;

/* ---------- أزرار سريعة في الرئيسية ---------- */
(function(){
  const r=$('resume');if(!r)return;
  const q=document.createElement('div');q.id='quick';q.className='qa';q.setAttribute('role','group');q.setAttribute('aria-label','أدوات سريعة ليوم المعرض');
  [['🧭','وصّلني',openHere],['💸','قارن سعر الجناح',openPriceCheck],['🎲','رشّح لي كتاب',openPick],['🚗','ركنتي',openParking]].forEach(([i,t,f])=>{
    const b=document.createElement('button');b.type='button';b.className='qbtn';const a=document.createElement('span');a.className='qi';a.setAttribute('aria-hidden','true');a.textContent=i;const s=document.createElement('span');s.textContent=t;b.append(a,s);b.onclick=f;q.append(b)});
  r.parentNode.insertBefore(q,r);
})();
window.openHere=openHere;window.openPriceCheck=openPriceCheck;window.shareSpot=shareSpot;
})();
