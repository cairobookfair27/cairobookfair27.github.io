/* فرفشة 🎉: عجلة «اختارلي كتاب»، بنجو المعرض، «ملخص زيارتي» (صورة تتشارك)، ألقاب المشي، اختبار «إنت قارئ إيه؟»،
   ومفاجآت مستخبية في البحث («عايز أروّح» / «جعان» / «تُهت»).
   كله على موبايل الزائر بس (localStorage بمفاتيح fun_*). العجلة بتختار المتجر الأول بالتساوي وبعدين كتاب منه، عشان مفيش دار تتقدم على دار.
   بيتحمّل بعد tools.js وبيستخدم دوال app.js. أي نص جاي من البيانات بيعدّي على esc() أو textContent. */
(function(){
'use strict';
if(typeof store==='undefined'||typeof $!=='function')return;
const nf=n=>Number(n).toLocaleString('ar-EG');
const say=m=>{try{toast(m)}catch(_){}};
const RM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){return false}};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const rnd=n=>Math.floor(Math.random()*n);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- CSS ---------- */
const css=document.createElement('style');
css.textContent=`
.fun-sec{margin:14px 0 4px}
.fun-qa{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:6px 0 12px}
.fun-qa .qbtn{min-height:52px}
.fwheel{position:relative;width:220px;height:220px;margin:8px auto 4px}
.fwheel .disc{width:100%;height:100%;border-radius:50%;border:4px solid var(--ink,#222);box-sizing:border-box;
  background:conic-gradient(#f2c94c 0 45deg,#0d7a8c 0 90deg,#eb5757 0 135deg,#27ae60 0 180deg,#9b51e0 0 225deg,#f2994a 0 270deg,#2d9cdb 0 315deg,#e84393 0 360deg);
  display:flex;align-items:center;justify-content:center;font-size:44px;transition:transform 2.4s cubic-bezier(.17,.67,.2,1)}
.fwheel .pin{position:absolute;top:-6px;left:50%;transform:translateX(-50%);font-size:28px;line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.4))}
@media (prefers-reduced-motion:reduce){.fwheel .disc{transition:none}}
.fbook{border:1px solid var(--line);border-radius:12px;padding:10px;margin:8px 0;background:var(--card)}
.fbook h4{margin:0 0 2px;font-size:16px}.fbook .row{margin-top:4px}
.fsum{font-weight:800;margin:8px 0;line-height:1.7}
.fbingo{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:8px 0}
.fbingo button{min-height:78px;padding:4px;border-radius:10px;border:1.5px solid var(--line);background:var(--card);color:inherit;font:inherit;font-size:12.5px;line-height:1.35;cursor:pointer}
.fbingo button[aria-pressed=true]{background:#1f6b36;border-color:#1f6b36;color:#fff;font-weight:700}
.fbingo button.ln{box-shadow:0 0 0 3px #f2c94c inset}
.fbadges{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.fbadge{border:1.5px solid #f2c94c;background:#fff8db;color:#5c4400;border-radius:99px;padding:4px 10px;font-weight:700;font-size:13px}
.fbadge.off{opacity:.45;filter:grayscale(1)}
.fwr{border-radius:16px;padding:14px;background:linear-gradient(160deg,#0d7a8c,#1f3b73);color:#fff;line-height:1.8}
.fwr .big{font-size:26px;font-weight:900;display:block}
.fwr .it{display:flex;gap:8px;align-items:baseline;margin:4px 0}
.fq .opt{display:block;width:100%;text-align:start;margin:5px 0;min-height:48px}
.fq .prog{font-size:13px;color:var(--mute);margin-bottom:4px}
.fres{font-size:22px;font-weight:900;margin:6px 0}
.fegg{background:#fff8db!important;color:#5c4400!important}
.fconf{position:fixed;top:-40px;z-index:9999;pointer-events:none;font-size:24px;animation:fconf 1.9s ease-in forwards}
@keyframes fconf{to{transform:translateY(110vh) rotate(540deg);opacity:.6}}
`;
document.head.appendChild(css);

/* ---------- نافذة (زي tools.js) ---------- */
function dlg(id,title){
  let d=$(id);
  if(!d){
    d=document.createElement('dialog');d.id=id;d.className='tdlg';d.setAttribute('aria-labelledby',id+'-t');
    const h=document.createElement('h3');h.id=id+'-t';h.style.margin='0 0 8px';h.textContent=title;
    const b=document.createElement('div');b.className='tb';
    const x=document.createElement('button');x.type='button';x.className='btn g';x.style.cssText='width:100%;margin-top:10px';x.textContent='إغلاق';x.onclick=()=>d.close();
    d.append(h,b,x);document.body.appendChild(d);
    d.addEventListener('click',e=>{if(e.target.closest('[data-go]'))d.close()});
  }
  return d;
}
const openD=d=>{try{d.showModal()}catch(_){}};
const tb=d=>d.querySelector('.tb');
function btn(txt,cls,fn){const b=document.createElement('button');b.type='button';b.className='btn '+(cls||'');b.textContent=txt;if(fn)b.onclick=fn;return b}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}

function confetti(){
  if(RM())return;
  const E=['🎉','📚','✨','🎊','📖','⭐'];
  for(let i=0;i<36;i++){
    const s=el('span','fconf',E[rnd(E.length)]);
    s.style.left=rnd(100)+'vw';s.style.animationDelay=(Math.random()*.6).toFixed(2)+'s';s.style.fontSize=(18+rnd(16))+'px';
    document.body.appendChild(s);setTimeout(()=>s.remove(),2800);
  }
}

/* ---------- ١) عجلة «اختارلي كتاب» ---------- */
const AR_D='٠١٢٣٤٥٦٧٨٩';
const toNum=v=>{const n=parseFloat(String(v||'').replace(/[٠-٩]/g,d=>AR_D.indexOf(d)).replace(/[٫,]/g,'.').replace(/[^0-9.]/g,''));return isFinite(n)&&n>0?n:0};
const SPUN=new Set();
function wheelPick(budget){
  const by=new Map();
  for(const [k,g] of GROUPS){
    if(SPUN.has(k)||!g[0].t||g[0].t.length<3)continue;
    const b=best(g);if(!b||!(b.p>0)||b.p>budget||b.st===false)continue;
    let a=by.get(b.s);if(!a)by.set(b.s,a=[]);a.push(g);
  }
  const stores=shuffle([...by.keys()].filter(s=>storeStands(s).length));   // متاجر دور ليها جناح في المعرض
  const out=[];let rem=budget;
  for(let pass=0;pass<2&&out.length<3;pass++){                     // لفة أولى: كل كتاب من متجر مختلف
    for(const s of stores){
      if(out.length>=3)break;
      if(pass===0&&out.some(x=>x.b.s===s))continue;
      const cap=pass===0?Math.min(rem,rem/(3-out.length)*1.5):rem;   // نسيب مكان للكتب الجاية
      const c=by.get(s).filter(g=>best(g).p<=cap&&!out.some(x=>x.g===g));
      if(!c.length)continue;
      const g=c[rnd(c.length)],b=best(g);out.push({g,b});rem-=b.p;
    }
  }
  return {out,rem};
}
function bookCard(g,b){
  const c=el('div','fbook');
  c.append(el('h4',null,g[0].t));
  if(g[0].a)c.append(el('div','sm',g[0].a));
  const p=el('p');p.style.margin='4px 0';p.innerHTML=`<b>${esc(fmt(b.p,b.c))}</b> في ${esc(storeOf(b.s).name)}`;c.append(p);
  fairPubs(g).slice(0,2).forEach(x=>{const r=el('div','row');
    r.innerHTML=`<div class="grow"><b>${esc(shortName(x.name))}</b><span class="sm">قاعة ${esc(x.hall)} · جناح <bdi dir="ltr">${esc(x.stand)}</bdi></span></div><button class="ic" type="button" data-go="hall-${esc(x.hall)}-${esc(x.stand)}" aria-label="وريني الجناح">📍</button>`;c.append(r)});
  const on=wish.some(w=>w.k===g[0]._k);
  const add=btn(on?'❤️ في قايمتك':'🤍 ضيفه لقايمتي','g',()=>{if(!wish.some(x=>x.k===g[0]._k)){wish.push({k:g[0]._k,t:g[0].t,a:g[0].a||''});saveWish();try{renderWish();refreshHearts()}catch(_){}}add.textContent='❤️ في قايمتك';add.disabled=true;say('اتضاف لقايمتك ✓')});
  add.disabled=on;add.style.marginTop='6px';c.append(add);
  return c;
}
function openWheel(){
  const d=dlg('d-wheel','🎡 اختارلي كتاب'),b=tb(d);b.textContent='';
  const lab=el('label','tfield');lab.append(el('span',null,'معاك كام جنيه؟'));
  const i=document.createElement('input');i.type='text';i.inputMode='decimal';i.placeholder='مثال: 300';i.autocomplete='off';i.setAttribute('aria-label','الميزانية بالجنيه');
  const last=store.get('fun_wheel',0)||store.get('budget',0);if(toNum(last))i.value=String(toNum(last));
  lab.append(i);
  const wh=el('div','fwheel'),pin=el('span','pin','▼'),disc=el('div','disc','📚');wh.append(pin,disc);wh.setAttribute('aria-hidden','true');
  const msg=el('p','sm');msg.setAttribute('role','status');const out=el('div');
  let deg=0,busy=false;
  const spin=()=>{
    if(busy)return;const bud=toNum(i.value);
    if(bud<20){msg.textContent='اكتب ميزانية الأول (20 جنيه على الأقل) 🙂';return}
    store.set('fun_wheel',bud);busy=true;out.textContent='';msg.textContent='العجلة بتلف… 🎡';
    deg+=1440+rnd(360);disc.style.transform=`rotate(${deg}deg)`;
    Promise.all([ensureBooks(),new Promise(r=>setTimeout(r,RM()?50:2450))]).then(()=>{
      busy=false;const {out:ps,rem}=wheelPick(bud);
      if(!ps.length){msg.textContent=`ملقيتش كتب بأقل من ${nf(bud)} جنيه 😅 زوّد الميزانية شوية.`;return}
      ps.forEach(x=>SPUN.add(x.g[0]._k));
      msg.textContent='';
      const tot=ps.reduce((a,x)=>a+x.b.p,0);
      out.append(el('div','fsum',`🎉 ${['','كتاب واحد','كتابين','٣ كتب'][ps.length]} بـ ${nf(Math.round(tot))} جنيه، وفاضلك ${nf(Math.round(rem))} جنيه${rem>=30?' (تكفي ساندوتش فول وكوباية شاي ☕)':''}`));
      ps.forEach(x=>out.append(bookCard(x.g,x.b)));
      out.append(el('p','sm','الكتب بتتختار عشوائي، كل متجر ليه نفس الفرصة. الأسعار من مواقع الدور، والسعر على الجناح ممكن يختلف.'));
      if(ps.length===3)confetti();
    }).catch(()=>{busy=false;msg.textContent='مقدرتش أحمّل الأسعار. جرّب تاني.'});
  };
  i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();spin()}});
  b.append(lab,wh,btn('🎡 لفّ العجلة','ok',spin),msg,out);
  openD(d);
}

/* ---------- ٢) بنجو المعرض ---------- */
const BINGO=['شلت شنطة أتقل من 5 كيلو','لقيت كتاب أغلى من 1000 جنيه','تُهت في قاعة 2','قريت أول صفحة وأنا واقف',
  'قلت هشتري كتاب واحد واشتريت 7','اتصورت مع كومة كتب','فاصلت في سعر كتاب','قابلت حد أعرفه صدفة',
  'شربت شاي في الزحمة','حضرت ندوة أو حفلة توقيع','اشتريت كتاب عشان غلافه حلو','لقيت كتاب كنت بدوّر عليه من سنين',
  'رجليا وجعتني 🦶','الموبايل فصل شحن','نسيت أنا ركنت فين','اشتريت كتاب لحد غيري'];
const LINES=(()=>{const L=[];for(let r=0;r<4;r++)L.push([0,1,2,3].map(c=>r*4+c));for(let c=0;c<4;c++)L.push([0,1,2,3].map(r=>r*4+c));L.push([0,5,10,15],[3,6,9,12]);return L})();
function bingoState(){
  let s=store.get('fun_bingo',null);
  if(!s||!Array.isArray(s.o)||s.o.length!==16||s.o.some(x=>!(x>=0&&x<16))){s={o:shuffle([...Array(16).keys()]),on:[]}}
  if(!Array.isArray(s.on))s.on=[];return s;
}
function openBingo(){
  const d=dlg('d-bingo','🎯 بنجو المعرض'),b=tb(d);b.textContent='';
  const s=bingoState(),grid=el('div','fbingo'),msg=el('p','fsum');msg.setAttribute('role','status');
  const lines=()=>LINES.filter(L=>L.every(i=>s.on.includes(i)));
  const draw=(fresh)=>{
    grid.textContent='';const done=lines(),inLine=new Set(done.flat());
    s.o.forEach((ti,i)=>{const on=s.on.includes(i),c=document.createElement('button');c.type='button';c.textContent=BINGO[ti];
      c.setAttribute('aria-pressed',on);if(inLine.has(i))c.classList.add('ln');
      c.onclick=()=>{const before=lines().length;s.on=on?s.on.filter(x=>x!==i):[...s.on,i];store.set('fun_bingo',s);draw(lines().length>before)};
      grid.append(c)});
    const n=done.length;
    msg.textContent=s.on.length===16?'🏆 بنجو كامل! إنت رسميًا أسطورة المعرض.':n?`🎉 بنجو! كمّلت ${nf(n)} ${n===1?'صف':'صفوف'}.`:`علّم اللي حصلك النهارده (${nf(s.on.length)}/١٦). كمّل صف أو عمود أو قطر.`;
    if(fresh)confetti();
  };
  draw(false);
  const reset=btn('🔄 كارت جديد','g',()=>{const n=bingoState();n.o=shuffle([...Array(16).keys()]);n.on=[];Object.assign(s,n);store.set('fun_bingo',s);draw(false)});
  reset.style.marginTop='6px';
  b.append(msg,grid,reset);openD(d);
}

/* ---------- تسجيل الزيارات (للملخص والألقاب) ---------- */
// المحطة اللي الزائر وصلها في «جولتي» أو الجناح اللي كتبه في «أنا واقف عند جناح…»: {يوم: [[قاعة، جناح، id الدار]]}
function visits(){const v=store.get('fun_visits',{});return v&&typeof v==='object'?v:{}}
function addVisit(h,code,pid){
  if(!h||!code)return;const v=visits(),t=today(),a=Array.isArray(v[t])?v[t]:[];
  const last=a[a.length-1];if(last&&last[0]===h&&last[1]===code)return;
  if(a.length>=300)return;
  const before=badges().filter(x=>x.on).map(x=>x.id);
  a.push([h,code,pid||'']);v[t]=a;
  const ks=Object.keys(v).sort();while(ks.length>20)delete v[ks.shift()];   // آخر 20 يوم بس
  store.set('fun_visits',v);
  const nw=badges().filter(x=>x.on&&!before.includes(x.id));
  if(nw.length){setTimeout(()=>say(`🏅 لقب جديد: ${nw[0].t}`),900);confetti()}
}
function dayMeters(a){
  let m=0;
  for(let i=0;i<a.length;i++){
    const [h,code]=a[i],c=standCenter(h,code);if(!c)continue;
    const k=mPerPx(h);
    if(i===0||a[i-1][0]!==h){const d=nearestDoor(h,c);if(d)m+=(Math.abs(d.x-c[0])+Math.abs(d.y-c[1]))*k;
      if(i>0){const [ph,pc]=a[i-1],p=standCenter(ph,pc),pd=p&&nearestDoor(ph,p);if(p&&pd)m+=(Math.abs(pd.x-p[0])+Math.abs(pd.y-p[1]))*mPerPx(ph);m+=150}}   // حوالي 150 متر بين قاعتين
    else{const p=standCenter(h,a[i-1][1]);if(p)m+=(Math.abs(p[0]-c[0])+Math.abs(p[1]-c[1]))*k}
  }
  return m;
}
const pubsOfDay=a=>new Set(a.map(x=>x[2]||(standPubs(x[0],x[1])[0]||{}).id).filter(Boolean));
function stats(){
  const v=visits(),t=today(),a=v[t]||[];
  let tot=0,halls=new Set(),maxDay=0;
  for(const d in v){const x=v[d]||[];try{tot+=dayMeters(x)}catch(_){}x.forEach(y=>halls.add(+y[0]));maxDay=Math.max(maxDay,pubsOfDay(x).size)}
  let todayM=0;try{todayM=dayMeters(a)}catch(_){}
  return {a,todayM,tot,halls,maxDay,todayPubs:pubsOfDay(a).size};
}

/* ---------- ٤) ألقاب المشي ---------- */
function badges(){
  let s;try{s=stats()}catch(_){s={tot:0,halls:new Set(),maxDay:0,a:[]}}
  const first=s.a.length?s.a[0][0]:([...s.halls][0]||1);
  return [
    {id:'tour1',t:`🧳 سائح القاعة ${nf(first)}`,on:s.halls.size>=1,how:'أول محطة في أي قاعة'},
    {id:'km1',t:'👟 أول كيلو',on:s.tot>=1000,how:'امشي 1 كم'},
    {id:'km5',t:'🐪 رحّالة المعرض',on:s.tot>=5000,how:'امشي 5 كم'},
    {id:'h3',t:'🧭 مستكشف',on:s.halls.size>=3,how:'زور 3 قاعات'},
    {id:'h6',t:'👑 فاتح القاعات الست',on:[1,2,3,4,5,6].every(h=>s.halls.has(h)),how:'زور القاعات الست'},
    {id:'p30',t:'📚 مدمن الأرفف',on:s.maxDay>=30,how:'30 دار في يوم واحد'},
  ];
}

/* ---------- ٣) ملخص زيارتي ---------- */
// «قارن سعر الجناح» بيسجّل هنا (من tools.js): {مفتاح الكتاب: [سعر الجناح، أرخص أونلاين]}
window.funLogPC=(k,fair,online)=>{if(!k||!(fair>0)||!(online>0))return;const m=store.get('fun_pc',{})||{};m[k]=[Math.round(fair),Math.round(online)];
  const ks=Object.keys(m);if(ks.length>200)delete m[ks[0]];store.set('fun_pc',m)};
function summary(){
  const s=stats(),bought=(store.get('bought',[])||[]).filter(k=>wish.some(w=>w.k===k)).length;
  const pc=Object.values(store.get('fun_pc',{})||{}).filter(x=>Array.isArray(x));
  const save=pc.reduce((a,[f,o])=>a+Math.abs(f-o),0);
  const nb=bought||wish.length;
  return {km:s.todayM/1000,pubs:s.todayPubs,halls:new Set(s.a.map(x=>x[0])).size,bought,nb,kg:nb*0.45,pc:pc.length,save,badges:badges().filter(x=>x.on)};
}
const kmTxt=km=>km>=0.1?nf(Math.round(km*10)/10)+' كم':nf(Math.round(km*1000))+' متر';
function lines(S){
  const L=[];
  L.push(['🚶',`مشيت حوالي ${kmTxt(S.km)}`]);
  L.push(['🏛️',S.pubs?`زرت ${nf(S.pubs)} دار في ${nf(S.halls)} ${S.halls===1?'قاعة':'قاعات'}`:'لسه مازرتش دور النهارده']);
  L.push(['📚',S.bought?`اشتريت ${nf(S.bought)} كتاب، وزنهم حوالي ${nf(Math.round(S.kg*10)/10)} كيلو 💪`:S.nb?`في قايمتك ${nf(S.nb)} كتاب، يعني حوالي ${nf(Math.round(S.kg*10)/10)} كيلو لو اشتريتهم كلهم 😅`:'قايمتك لسه فاضية']);
  if(S.pc)L.push(['💸',`قارنت ${nf(S.pc)} كتاب، ولو اشتريت كل واحد من المكان الأرخص توفّر حوالي ${nf(S.save)} جنيه`]);
  return L;
}
function wrapCanvas(S){
  const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#0d7a8c');g.addColorStop(1,'#1f3b73');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.direction='rtl';x.textAlign='right';x.fillStyle='#fff';
  const F='"Cairo","Tajawal","Noto Sans Arabic",system-ui,sans-serif';
  x.font=`900 64px ${F}`;x.fillText('ملخص زيارتي 📊',W-80,150);
  x.font=`600 36px ${F}`;x.globalAlpha=.85;x.fillText('معرض القاهرة الدولي للكتاب 2027',W-80,210);x.globalAlpha=1;
  let y=330;
  const wrap=(t,max)=>{const w=t.split(' '),out=[];let cur='';for(const s of w){const n=cur?cur+' '+s:s;if(x.measureText(n).width>max&&cur){out.push(cur);cur=s}else cur=n}if(cur)out.push(cur);return out};
  lines(S).forEach(([e,t])=>{x.font=`80px ${F}`;x.fillText(e,W-80,y+20);x.font=`700 46px ${F}`;
    wrap(t,W-300).forEach((ln,i)=>x.fillText(ln,W-200,y+i*62));y+=Math.max(1,wrap(t,W-300).length)*62+70});
  if(S.badges.length){x.font=`800 44px ${F}`;x.fillText('🏅 ألقابي',W-80,y+10);y+=80;x.font=`600 40px ${F}`;
    S.badges.slice(0,4).forEach(b=>{x.fillText(b.t,W-120,y);y+=60})}
  x.font=`600 34px ${F}`;x.globalAlpha=.8;x.fillText('cairobookfair27.github.io',W-80,H-70);
  return c;
}
async function shareWrap(S){
  let c;try{c=wrapCanvas(S)}catch(_){say('مقدرتش أعمل الصورة');return}
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob){say('مقدرتش أعمل الصورة');return}
  const file=new File([blob],'ملخص-زيارتي.png',{type:'image/png'}),url=location.origin+location.pathname;
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:'ملخص زيارتي لمعرض الكتاب 📚\n'+url});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='ملخص-زيارتي.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  say('اتحفظت الصورة ✓');
}
function openWrap(){
  const d=dlg('d-wrap','📊 ملخص زيارتي'),b=tb(d);b.textContent='';
  const S=summary(),card=el('div','fwr');
  card.append(el('span','big','النهارده في المعرض'));
  lines(S).forEach(([e,t])=>{const r=el('div','it');r.append(el('span',null,e),el('span',null,t));card.append(r)});
  b.append(card);
  b.append(el('h4',null,'🏅 ألقابك'));
  const bs=el('div','fbadges');badges().forEach(x=>{const s=el('span','fbadge'+(x.on?'':' off'),x.t);s.title=x.how;if(!x.on)s.setAttribute('aria-label',x.t+' (لسه: '+x.how+')');bs.append(s)});b.append(bs);
  b.append(el('p','sm','المشي محسوب تقريبًا من المحطات اللي وصلتها في «جولتي» والأجنحة اللي كتبتها في «أنا واقف عند جناح…». الكتب من «كتبي» (اللي علّمت عليها «اشتريته»)، والفرق في السعر من «قارن سعر الجناح». كل ده على موبايلك بس.'));
  const sh=btn('📤 شارك الملخص كصورة','ok',()=>shareWrap(S));sh.style.width='100%';b.append(sh);
  openD(d);
}

/* ---------- ٥) إنت قارئ إيه؟ ---------- */
const QZ=[
  ['بتقرا فين أكتر؟',[['في المترو والمواصلات 🚇',{lit:2,trans:1}],['في السرير قبل النوم 🛏️',{lit:1,kids:2}],['على المكتب ومعايا قلم وهايلايتر 🖍️',{acad:3}],['أنا بشتري بس، القراية دي مرحلة تانية 😅',{arab:2,foreign:1}]]],
  ['آخر كتاب خلّصته؟',[['امبارح، أنا مابقفش 🔥',{lit:2,trans:1}],['من شهر كده',{rel:1,arab:1}],['لسه في صفحة 40 من 2019 📖',{acad:1,kids:1}],['كتاب تلوين ينفع؟ 🖍️',{kids:3}]]],
  ['في المعرض بتروح فين الأول؟',[['ركن الروايات طبعًا',{lit:3}],['الدور العربية والضيوف 🌍',{arab:2,foreign:1}],['كتب التراث والفكر 📜',{rel:3}],['ركن الأطفال (عشان العيال… أو عشاني) 🧸',{kids:3}]]],
  ['كتابك المثالي…',[['رواية مترجمة من آخر الدنيا',{trans:3}],['كتاب تاريخ أو فلسفة تقيل',{acad:2,rel:1}],['حكاية فيها رسومات حلوة',{kids:2,lit:1}],['أي حاجة بالإنجليزي عشان أتمرّن',{foreign:3}]]],
  ['صاحبك سألك ترشّحله كتاب، بتعمل إيه؟',[['أبعتله لستة 20 كتاب 📜',{lit:1,acad:2}],['أقوله اقرا الأصل مش الترجمة',{arab:2,rel:1}],['أديله رواية وأقوله ماتحرقليش النهاية',{lit:2,trans:1}],['أقوله تعالى المعرض نلف سوا 🚶',{kids:1,arab:1,foreign:1}]]],
];
const TYPES={
  lit:['🕵️ صياد الروايات','بتعدّي على الرواية زي ما الناس بتعدّي على الفول الصبح: كل يوم ومن غير نقاش.'],
  trans:['🧳 رحّالة الترجمات','بتلف العالم وإنت قاعد على الكنبة، وجواز سفرك كتاب مترجم.'],
  acad:['🛋️ فيلسوف الكنبة','عندك هامش لكل صفحة ورأي في كل فكرة، وحاطط علامة في 7 كتب في نفس الوقت.'],
  rel:['📜 حارس التراث','بتحب الكتب اللي عمرها أكبر من عمر جدك، وبتعرف الطبعة من ريحتها.'],
  kids:['🧸 الطفل اللي جوّاك','بتحب الحكايات والرسومات، ومحدش يقدر يقنعك إن كتب الأطفال للأطفال بس.'],
  arab:['🏙️ ابن الضاد','بتدوّر على الكتب العربية من كل البلاد، وبتعرف الدار من شعارها.'],
  foreign:['🌍 المواطن العالمي','رفّك فيه لغات أكتر من شنطة سفر، وبتدوّر على الكتب الأجنبية الأول.'],
};
function topHalls(tag){const c={};PUBS.forEach(p=>{if(!p.zone&&(p.tags||[]).includes(tag))c[p.hall]=(c[p.hall]||0)+1});return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([h])=>+h)}
function openQuiz(){
  const d=dlg('d-quiz','🔮 إنت قارئ إيه؟'),b=tb(d);
  let i=0;const sc={};
  const step=()=>{
    b.textContent='';const w=el('div','fq');
    if(i<QZ.length){
      w.append(el('div','prog',`سؤال ${nf(i+1)} من ${nf(QZ.length)}`),el('h4',null,QZ[i][0]));
      QZ[i][1].forEach(([t,pts])=>{const o=btn(t,'g opt',()=>{for(const k in pts)sc[k]=(sc[k]||0)+pts[k];i++;step()});w.append(o)});
      b.append(w);const f=w.querySelector('button');if(f)try{f.focus()}catch(_){}return;
    }
    const mx=Math.max(...Object.values(sc)),top=shuffle(Object.keys(sc).filter(k=>sc[k]===mx))[0]||'lit',[name,desc]=TYPES[top];
    store.set('fun_quiz',top);
    w.append(el('div','sm','إنت…'),el('div','fres',name),el('p',null,desc));
    const hs=topHalls(top);
    if(hs.length){const p=el('p');p.innerHTML=`أكتر قاعات هتلاقي فيها مجال «${esc(TAGS[top]||'')}»: `+hs.map(h=>`<button type="button" class="btn g" data-go="hall-${h}" style="min-height:44px;margin:2px">قاعة ${nf(h)}</button>`).join(' ');w.append(p)}
    const go1=btn(`${TAGI[top]||'📚'} شوف كل دور ${TAGS[top]||'المجال ده'}`,'ok');go1.setAttribute('data-go','tag-'+top);go1.style.width='100%';w.append(go1);
    const again=btn('🔄 جرّب تاني','g',()=>{i=0;for(const k in sc)delete sc[k];step()});again.style.cssText='width:100%;margin-top:6px';w.append(again);
    b.append(w);confetti();
  };
  step();openD(d);
}

/* ---------- ٦) مفاجآت مستخبية في البحث ---------- */
const EGGS=[
  {rx:/^(عايز|عاوز|عايزه|عاوزه|نفسي)\s*(ا|أ)?روح$|^(ا|أ)?روح$|^(عايز|عاوز)\s*(امشي|أمشي)$|^مروح$/,t:'🏠 عايز تروّح؟ وريني أقرب باب',fn:()=>goHome()},
  {rx:/^(جعان|جعانه|جوعان|جوعانه|ميت من الجوع|عايز (اكل|آكل)|اكل|أكل)$/,t:'🍔 جعان؟ أنا كمان (مجازًا)',fn:()=>hungry()},
  {rx:/^(تهت|توهت|تايه|تايهه|انا تايه|أنا تايه|ضعت|ضايع)$/,t:'🧭 تُهت؟ قولّي إنت واقف عند جناح إيه',fn:()=>{if(typeof openHere==='function')openHere()}},
];
const eggNorm=s=>String(s||'').trim().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[؟?!.،]+/g,'').replace(/\s+/g,' ').replace(/[ُ]/g,'');
function goHome(){
  const code=store.get('here',''),h=code&&typeof HALLS!=='undefined'&&HALLS?[1,2,3,4,5,6].find(x=>HALLS.stands[x]&&HALLS.stands[x][code]):0;
  const d=dlg('d-egg','🏠 يلا نروّح'),b=tb(d);b.textContent='';
  if(!h){b.append(el('p',null,'مش عارف إنت فين 🙈 قولّي رقم الجناح اللي واقف عنده وأقولك أقرب باب.'),btn('📍 أنا واقف عند جناح…','ok',()=>{d.close();if(typeof openHere==='function')openHere()}));openD(d);return}
  const c=standCenter(h,code),dr=c&&nearestDoor(h,c),p=el('p');
  p.innerHTML=`من جناح <b dir="ltr">${esc(code)}</b> في قاعة ${nf(h)}: أقرب طريق للخروج ${esc(doorTxt(dr))}. `+(dr&&c?esc(legTxt(h,c,[dr.x,dr.y])):'');
  const S=summary();
  b.append(p,el('p','sm',S.km>0.05?`وبالمناسبة، إنت مشيت النهارده حوالي ${kmTxt(S.km)} 👏 تستاهل تروّح.`:'ماتنساش الكتب 📚 ولا مكان الركنة 🚗'));
  const g=btn('🗺️ وريني على الخريطة','ok');g.setAttribute('data-go',`hall-${h}-${code}`);g.style.width='100%';b.append(g);
  const s=btn('📊 ملخص زيارتي قبل ما تمشي','g',()=>{d.close();openWrap()});s.style.cssText='width:100%;margin-top:6px';b.append(s);
  openD(d);
}
function hungry(){
  const d=dlg('d-egg','🍔 جعان'),b=tb(d);b.textContent='';
  b.append(el('p',null,'الخرايط الرسمية للقاعات مافيهاش أماكن الأكل للأسف 😢 فمقدرش أقولك مكانها بالظبط.'),
    el('p',null,'اسأل أي حد من المنظمين أو الأمن عند باب القاعة، وهيدلّك على أقرب مكان للأكل والمشروبات.'),
    el('p','sm','نصيحة مجربة: كُل قبل ما تبدأ الجولة، شيل الكتب على معدة فاضية صعب 😄'));
  openD(d);
}
(function(){
  const gq=$('gq'),gd=$('gdrop');if(!gq||!gd)return;
  const put=()=>{
    const q=eggNorm(gq.value),e=q&&EGGS.find(x=>x.rx.test(q));
    const old=gd.querySelector('.fegg');
    if(!e){if(old)old.remove();return}
    if(old&&old.dataset.t===e.t)return;if(old)old.remove();
    const b=document.createElement('button');b.type='button';b.className='fegg';b.dataset.t=e.t;b.innerHTML=`<b>${esc(e.t)}</b><div class="sub">🎁 لقيت مفاجأة مستخبية!</div>`;
    b.addEventListener('click',()=>{setTimeout(e.fn,50)});
    gd.prepend(b);gd.classList.add('on');
  };
  new MutationObserver(put).observe(gd,{childList:true});
  gq.addEventListener('input',()=>setTimeout(put,160));
})();

/* ---------- تسجيل الزيارات من «جولتي» و«أنا واقف عند جناح…» ---------- */
if(typeof renderTourNav==='function'){
  const orig=renderTourNav;
  window.renderTourNav=function(){const r=orig.apply(this,arguments);
    try{if(typeof TOUR_ON!=='undefined'&&TOUR_ON){const o=tourOrdered(),t=o[stopIdx];if(t)addVisit(t.p.hall,t.p.stand,t.p.id)}}catch(_){}
    return r};
}
document.addEventListener('close',e=>{
  if(!e.target||e.target.id!=='d-here')return;
  try{const code=store.get('here','');const h=[1,2,3,4,5,6].find(x=>HALLS.stands[x]&&HALLS.stands[x][code]);if(h)addVisit(h,code,(standPubs(h,code)[0]||{}).id)}catch(_){}
},true);

/* ---------- أزرار في الرئيسية ---------- */
(function(){
  const anchor=$('quick')||$('resume');if(!anchor)return;
  const sec=el('div','sec fun-sec','🎉 شوية فرفشة');
  const q=el('div','qa fun-qa');q.id='fun';
  [['🎡','اختارلي كتاب',openWheel],['🎯','بنجو المعرض',openBingo],['📊','ملخص زيارتي',openWrap],['🔮','إنت قارئ إيه؟',openQuiz]].forEach(([i,t,f])=>{
    const b=document.createElement('button');b.type='button';b.className='qbtn';b.append(el('span','qi',i),el('span',null,t));b.onclick=f;q.append(b)});
  anchor.parentNode.insertBefore(q,anchor.nextSibling);anchor.parentNode.insertBefore(sec,q);
})();
Object.assign(window,{openWheel,openBingo,openWrap,openQuiz});
})();
