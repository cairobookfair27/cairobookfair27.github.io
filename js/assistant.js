/* 🤖 مساعد المعرض: شات بيرد من بيانات الموقع نفسه (الدور، الأجنحة، الأبواب، الأسعار، معلومات الزيارة).
   مفيش ذكاء اصطناعي خارجي ولا سيرفر: الأسئلة مابتخرجش من الموبايل، وبيشتغل من غير نت بعد أول فتحة (قرار عمر).
   بيتحمّل بعد app.js وsearch.js، وبيستخدم: PUBS, HALLS, BOOKS, ensureBooks, storeOf, storeStands, standPubs,
   standCenter, nearestDoor, doorTxt, stepDirections, toggleTour, tour, linkBtns, fmt, norm, esc, go, searchBooks, HALLNOTE. */
(function(){
'use strict';
const SS=window.__smartSearch; if(!SS)return;
const N=s=>norm(s);
const has=(t,re)=>re.test(t);

/* ---------- شكل الشات ---------- */
const css=`
#asst-fab{position:fixed;z-index:31;inset-inline-start:8px;bottom:calc(72px + env(safe-area-inset-bottom));width:70px;height:88px;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#asst-fab svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 4px 6px rgba(0,0,0,.28))}
#asst-fab:focus-visible{outline:3px solid #ffbf47;outline-offset:2px;border-radius:14px}
#asst-fab .bub{position:absolute;bottom:72px;inset-inline-start:52px;white-space:nowrap;background:var(--card,#fff);color:var(--ink,#1f2a2e);border:2px solid var(--acc,#0d7a8c);border-radius:14px;border-end-start-radius:4px;padding:5px 10px;font:inherit;font-size:13px;font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,.18);opacity:0;transform:translateY(6px) scale(.9);transition:opacity .25s,transform .25s;pointer-events:none}
#asst-fab.talk .bub,#asst-fab:hover .bub,#asst-fab:focus-visible .bub{opacity:1;transform:none}
#asst-fab .rd-all{transform-origin:30px 76px;animation:rd-bob 3.2s ease-in-out infinite}
#asst-fab .rd-head{transform-origin:30px 30px;transition:transform .3s}
#asst-fab:hover .rd-head,#asst-fab.talk .rd-head{transform:rotate(-8deg)}
#asst-fab .rd-lid{transform-origin:center;transform-box:fill-box;animation:rd-blink 4.6s infinite}
#asst-fab .rd-page{transform-origin:30px 46px;transform-box:view-box;animation:rd-flip 5.5s ease-in-out infinite}
#asst-fab .rd-arm{transform-origin:43px 38px;transform-box:view-box}
#asst-fab:hover .rd-arm,#asst-fab.talk .rd-arm{animation:rd-wave .9s ease-in-out 2}
#asst-fab:active .rd-all{animation:none;transform:scale(.94)}
#asst-fab .rd-spark{opacity:0;animation:rd-spark 5.5s infinite}
@keyframes rd-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2.5px)}}
@keyframes rd-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes rd-flip{0%,55%{transform:scaleX(1);opacity:1}75%{transform:scaleX(-1);opacity:1}76%,98%{transform:scaleX(1);opacity:0}100%{transform:scaleX(1);opacity:1}}
@keyframes rd-wave{0%,100%{transform:rotate(0)}30%{transform:rotate(-28deg)}65%{transform:rotate(-10deg)}}
@keyframes rd-spark{0%,62%{opacity:0;transform:translateY(0)}68%{opacity:1}85%{opacity:0;transform:translateY(-6px)}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){#asst-fab *{animation:none!important;transition:none!important}}
#asst header .rd-mini{width:30px;height:30px;flex:none}
body.asst-open #asst-fab{display:none}
#asst{position:fixed;z-index:41;inset-inline:8px;bottom:calc(70px + env(safe-area-inset-bottom));max-width:460px;margin-inline-end:auto;height:min(72vh,620px);background:var(--card,#fff);color:var(--ink,#1f2a2e);border:1px solid var(--line,#ddd);border-radius:18px;box-shadow:0 14px 44px rgba(0,0,0,.3);display:none;flex-direction:column;overflow:hidden}
body.asst-open #asst{display:flex}
#asst header{display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--acc,#0d7a8c);color:#fff}
#asst header b{flex:1;font-size:16px}
#asst header button{background:rgba(255,255,255,.18);color:#fff;border:0;border-radius:10px;min-width:40px;min-height:40px;font-size:18px;cursor:pointer}
#asst-log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}
#asst .m{max-width:88%;padding:9px 12px;border-radius:14px;line-height:1.65;font-size:15px;overflow-wrap:anywhere}
#asst .m.u{align-self:flex-end;background:var(--acc,#0d7a8c);color:#fff;border-end-end-radius:4px}
#asst .m.b{align-self:flex-start;background:var(--bg,#f3f6f7);border:1px solid var(--line,#e2e8ea);border-end-start-radius:4px}
#asst .m.b .sub{font-size:13px;opacity:.8}
#asst .m.b ul{margin:4px 0;padding-inline-start:18px}
#asst .m.b .btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
#asst .m.b .ic,#asst .asst-chips button{font:inherit;font-size:13px;border:1px solid var(--line,#ccd);background:var(--card,#fff);color:inherit;border-radius:99px;padding:6px 10px;min-height:36px;cursor:pointer}
#asst .offer{border-top:1px dashed var(--line,#ccd);padding-top:5px;margin-top:5px}
#asst .asst-chips{display:flex;flex-wrap:nowrap;flex:none;margin:0;gap:6px;overflow-x:auto;padding:6px 12px;border-top:1px solid var(--line,#e2e8ea);scrollbar-width:none}
#asst .asst-chips button{white-space:nowrap;flex:none}
#asst form{display:flex;gap:6px;padding:8px 10px calc(8px + env(safe-area-inset-bottom));border-top:1px solid var(--line,#e2e8ea)}
#asst input{flex:1;min-width:0;font:inherit;font-size:16px;border:1px solid var(--line,#ccd);border-radius:12px;padding:10px 12px;background:var(--bg,#fff);color:inherit}
#asst form button{border:0;border-radius:12px;background:var(--acc,#0d7a8c);color:#fff;font:inherit;font-weight:800;padding:0 16px;min-height:44px;cursor:pointer}
#asst .typing{opacity:.7;font-style:italic}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const READER=(mini)=>`<svg viewBox="${mini?'9 2 42 42':'0 0 60 80'}" aria-hidden="true" focusable="false"${mini?' class="rd-mini"':''}>
${mini?'<circle cx="30" cy="23" r="20.5" fill="#fff"/>':''}<g class="rd-all">
${mini?'':'<ellipse cx="30" cy="77" rx="15" ry="2.6" fill="#000" opacity=".18"/>'}
${mini?'':`<rect x="22" y="58" width="6.5" height="15" rx="3" fill="#2d3a63"/><rect x="31.5" y="58" width="6.5" height="15" rx="3" fill="#2d3a63"/>
<ellipse cx="24.5" cy="74" rx="5" ry="2.6" fill="#3b2a20"/><ellipse cx="35.5" cy="74" rx="5" ry="2.6" fill="#3b2a20"/>`}
<rect x="15" y="33" width="30" height="28" rx="11" fill="#0d7a8c"/>
<path d="M24 33 L30 40 L36 33" fill="#fff" opacity=".9"/>
<g class="rd-arm"><path d="M43 38 Q51 44 44 50" stroke="#0d7a8c" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="43.5" cy="50" r="3.4" fill="#d9976a"/></g>
<path d="M17 38 Q9 44 16 50" stroke="#0d7a8c" stroke-width="6" fill="none" stroke-linecap="round"/>
<g class="rd-book">
<path d="M14 43 L30 46 L30 57 L14 54 Z" fill="#e8590c"/><path d="M46 43 L30 46 L30 57 L46 54 Z" fill="#c2410c"/>
<path d="M15.5 43.2 L30 45.6 L30 55.6 L15.5 53 Z" fill="#fffaf0"/><path d="M44.5 43.2 L30 45.6 L30 55.6 L44.5 53 Z" fill="#fff3dc"/>
<path d="M18 46.5 L27 48 M18 49 L27 50.5 M33 48 L42 46.5 M33 50.5 L42 49" stroke="#c9b48a" stroke-width=".9"/>
<path class="rd-page" d="M30 45.6 L42.5 43.6 L42.5 53.4 L30 55.6 Z" fill="#fffdf6" stroke="#e6d6b0" stroke-width=".5"/>
</g>
<circle cx="16" cy="50" r="3.4" fill="#d9976a"/>
<g class="rd-head">
<circle cx="30" cy="20" r="13" fill="#e0a676"/>
<path d="M17.2 19 Q16 6 30 6 Q44 6 42.8 19 Q40 11 33 11.5 Q27 9 22 13 Q18.5 15 17.2 19Z" fill="#3b2a20"/>
<circle cx="18" cy="22" r="2.2" fill="#d9976a"/><circle cx="42" cy="22" r="2.2" fill="#d9976a"/>
<g class="rd-eyes"><g class="rd-lid"><circle cx="25.2" cy="21" r="1.7" fill="#1f2a2e"/></g><g class="rd-lid"><circle cx="34.8" cy="21" r="1.7" fill="#1f2a2e"/></g></g>
<circle cx="25.2" cy="21" r="4.3" fill="none" stroke="#1f2a2e" stroke-width="1.3"/><circle cx="34.8" cy="21" r="4.3" fill="none" stroke="#1f2a2e" stroke-width="1.3"/><path d="M29.5 21 L30.5 21" stroke="#1f2a2e" stroke-width="1.3"/>
<circle cx="21.5" cy="26" r="1.8" fill="#f08a8a" opacity=".55"/><circle cx="38.5" cy="26" r="1.8" fill="#f08a8a" opacity=".55"/>
<path d="M26.5 27.5 Q30 30.5 33.5 27.5" stroke="#7a3b2a" stroke-width="1.4" fill="none" stroke-linecap="round"/>
</g>
${mini?'':'<text class="rd-spark" x="47" y="40" font-size="8">✨</text>'}
</g></svg>`;
const fab=document.createElement('button');
fab.id='asst-fab';fab.type='button';fab.setAttribute('aria-label','افتح مساعد المعرض');fab.setAttribute('aria-haspopup','dialog');
fab.innerHTML=READER(false)+'<span class="bub">عندك سؤال؟ 📚</span>';
document.body.appendChild(fab);

const box=document.createElement('section');
box.id='asst';box.setAttribute('role','dialog');box.setAttribute('aria-label','مساعد المعرض');
box.innerHTML=`<header>${READER(true)}<b>مساعد المعرض</b><button type="button" id="asst-clear" aria-label="ابدأ محادثة جديدة" title="محادثة جديدة">🧹</button><button type="button" id="asst-x" aria-label="اقفل المساعد">✕</button></header>
<div id="asst-log" role="log" aria-live="polite"></div>
<div class="asst-chips" id="asst-chips"></div>
<form id="asst-f" autocomplete="off"><input id="asst-q" type="text" enterkeyhint="send" maxlength="200" placeholder="اسألني: فين دار الشروق؟ سعر رواية كذا؟" aria-label="اكتب سؤالك"><button type="submit">ابعت</button></form>`;
document.body.appendChild(box);

const log=box.querySelector('#asst-log'),q=box.querySelector('#asst-q'),chips=box.querySelector('#asst-chips');
const CHIPS=['فين دار الشروق؟','سعر رواية أولاد حارتنا','كتب نجيب محفوظ','جناح A1 فيه مين؟','قاعة 5 فيها إيه؟','المعرض بيفتح امتى؟','التذكرة بكام؟','إزاي أروح المعرض؟'];
chips.innerHTML=CHIPS.map(c=>`<button type="button" data-asq="${esc(c)}">${esc(c)}</button>`).join('');

function add(cls,html){const d=document.createElement('div');d.className='m '+cls;d.innerHTML=html;log.appendChild(d);log.scrollTop=cls==='b'&&d.offsetHeight>log.clientHeight?d.offsetTop-log.offsetTop-8:log.scrollHeight;return d}
function hello(){log.innerHTML='';add('b',`أهلاً بيك 👋 أنا مساعد المعرض. أقدر أقولك:<ul><li>📍 الدار أو الجناح فين، وتروحله إزاي من أقرب باب</li><li>💸 سعر كتاب أونلاين، وتلاقيه عند أنهي جناح</li><li>🏛️ كل قاعة فيها إيه</li><li>🧭 أضيف دار لجولتك</li><li>ℹ️ المواعيد والتذاكر وإزاي تروح المعرض</li></ul><span class="sub">بردّ من بيانات الدليل بس، والأسئلة مابتخرجش من موبايلك.</span>`)}
let started=false;
function open(){document.body.classList.add('asst-open');if(!started){started=true;hello()}setTimeout(()=>q.focus(),50)}
function close(){document.body.classList.remove('asst-open');fab.focus()}
fab.onclick=open;
/* العينين بتبص ناحية الصباع/الماوس، والفقاعة بتسلّم مرة في الزيارة */
const eyes=fab.querySelector('.rd-eyes'),RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
let raf=0,px=0,py=0;
if(eyes&&!RM)addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY;if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(document.body.classList.contains('asst-open'))return;
  const r=fab.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height*.25,dx=px-cx,dy=py-cy,d=Math.hypot(dx,dy)||1,k=Math.min(1,d/160)*1.6;
  eyes.setAttribute('transform',`translate(${(dx/d*k).toFixed(2)} ${(dy/d*k).toFixed(2)})`)})},{passive:true});
const HI=['عندك سؤال؟ 📚','اسألني على أي كتاب','تايه؟ قولي جناحك','أوصّلك لأي دار 🧭'];
let hiN=0;
function talk(){if(document.body.classList.contains('asst-open'))return;fab.querySelector('.bub').textContent=HI[hiN++%HI.length];fab.classList.add('talk');setTimeout(()=>fab.classList.remove('talk'),4200)}
let seenHi=false;try{seenHi=!!sessionStorage.getItem('asst_hi')}catch(_){}
if(!seenHi)setTimeout(()=>{talk();try{sessionStorage.setItem('asst_hi','1')}catch(_){}},2500);
setInterval(()=>{if(!started&&!document.hidden)talk()},60000);
box.querySelector('#asst-x').onclick=close;
box.querySelector('#asst-clear').onclick=()=>{hello();q.focus()};
box.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
window.openAssistant=t=>{open();if(t){q.value=t;ask()}};

/* ---------- فهم السؤال ---------- */
const AR_NUM=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const FILL=new Set(('انا انت عايز عاوز عايزه عاوزه محتاج ممكن لو سمحت سمحتي من فضلك قولي قوللي قلي عرفني اعرف ابغي ابغى اريد ابي بدي '+
 'هو هي فين وين مكان مكانه موجود موجوده الاقي القي الاقيه القاه القاها اروح اروحلها اوصل اوصلها ازاي ازاى ازي كيف طريق طريقه امشي '+
 'سعر اسعار بكام بكم كام ثمن ارخص تمن كتاب كتب الكتاب الكتب روايه روايات الروايه بتاع بتاعه بتاعت جناح الجناح في فى من علي على الي الى عن مع '+
 'يا ده دي دا دى اللي الي ايه إيه اي إي ايوه طيب بس كده كمان برضه برده عند عندها عندهم بيبيع بيبيعو تبيع يبيع ممكن تقولي ابحث دور دورلي دوّرلي هات '+
 'للمؤلف مؤلف المؤلف الكاتب كاتب لـ ضيف ضيفلي اضف ضيفي جولتي جولتى جوله للجوله لجولتي').split(' ').map(N));
function entity(raw){
  let t=N(raw).split(' ').filter(Boolean).map(w=>w.length>3&&w[0]==='و'&&FILL.has(w.slice(1))?w.slice(1):w)
    .map(w=>w.startsWith('لل')&&w.length>4?'ال'+w.slice(2):w.startsWith('لدار')?w.slice(1):w.length>4&&w.startsWith('لا')?w.slice(1):w);
  t=t.filter(w=>!FILL.has(w)&&!/^\d$/.test(w)&&!/^[a-z]\d{1,3}$/.test(w));
  return t.join(' ');
}
const GEN=new Set(['موسسه','ناشرون','ناشرين','وموزعون','موزعون','للطبع','والنشر','والترجمه','للترجمه','الترجمه','للاستثمارات','الثقافيه','الدوليه','للكتب','الكتب','العربيه'].map(N));
const _pt=new Map();
function pubT(p){if(_pt.has(p.id))return _pt.get(p.id);const T=SS.prep(p.name.replace(/\([^()]*\)/g,' ').replace(/\s-\s.*$/,' '));const t=T.t.filter(w=>!GEN.has(w));if(t.length){T.t=t;T.n=t.join(' ')}_pt.set(p.id,T);return T}
function findPubs(text){
  const qt=SS.toks(text);if(!qt.length)return[];
  return PUBS.filter(p=>!p.zone||p.name).map(p=>{const T=pubT(p),sc=SS.score(qt,T,true);return{p,s:sc&&sc+0.3*Math.min(1,qt.length/Math.max(1,T.t.length))}}).filter(r=>r.s>0).sort((a,b)=>b.s-a.s||(b.p.area||0)-(a.p.area||0));
}
const STAND_RE=/(?:^|[^A-Za-z])([A-Za-z])\s*-?\s*(\d{1,3})(?![\d])/;
function standCodes(raw){const m=AR_NUM(raw).match(STAND_RE);if(!m)return[];const code=m[1].toUpperCase()+(+m[2]);const out=[];for(let h=1;h<=6;h++)if(HALLS.stands[h]&&HALLS.stands[h][code])out.push({h,code});return out}
const where=p=>`قاعة <b>${p.hall}</b> · جناح <b dir="ltr">${esc(p.stand)}</b>`;
const pubBtns=p=>`<div class="btns"><button class="ic" data-pub="${p.id}">🗺️ على الخريطة</button><button class="ic" data-add="${p.id}">${tour.includes(p.id)?'✓ في جولتي':'+ جولتي'}</button>${typeof linkBtns==='function'?linkBtns(p,true):''}</div>`;

/* ---------- الردود ---------- */
function answerPub(list,raw){
  const top=list[0],p=top.p;
  let h=`<b>${esc(p.name)}</b><br>📍 ${where(p)}${p.country?` · ${esc(p.country)}`:''}`;
  if(p.zone)h+=`<br><span class="sub">جهة رسمية</span>`;
  const from=standCodes(raw).find(s=>s.code!==p.stand||s.h!==p.hall);
  let dir='';
  try{dir=from?stepDirections([{p:{hall:from.h,stand:from.code,name:''}},{p}],1):stepDirections([{p}],0)}catch(_){}
  if(dir)h+=`<br>🧭 ${dir}`;
  if(typeof pubStores==='function'&&pubStores(p).length)h+=`<br><span class="sub">🛒 الدار دي ليها أسعار أونلاين. اسألني عن أي كتاب ليها.</span>`;
  h+=pubBtns(p);
  const near=list.slice(1).filter(r=>r.s>=top.s-0.35),same=near.filter(r=>r.p.name===p.name),others=near.filter(r=>r.p.name!==p.name).slice(0,3);
  const bl=a=>`<div class="btns">${a.map(r=>`<button class="ic" data-pub="${r.p.id}">${r.p.name===p.name?'':esc(r.p.name)+' · '}قاعة ${r.p.hall} · ${esc(r.p.stand)}</button>`).join('')}</div>`;
  if(same.length)h+=`<div class="offer"><span class="sub">الدار دي ليها كمان جناح في:</span>${bl(same)}</div>`;
  if(others.length)h+=`<div class="offer"><span class="sub">ممكن تقصد كمان:</span>${bl(others)}</div>`;
  return h;
}
function answerStand(ss,raw){
  const door=/باب|اخرج|مخرج|اطلع|اروح|امشي|روح|مدخل/.test(N(raw));
  return ss.map(({h,code})=>{const ps=standPubs(h,code);let t=`جناح <b dir="ltr">${esc(code)}</b> في قاعة <b>${h}</b>: `+(ps.length?ps.map(p=>`<button class="ic" data-pub="${p.id}">${esc(p.name)}</button>`).join(' '):'مفيش دار مسجلة فيه.');
    if(door){const c=standCenter(h,code),d=c&&nearestDoor(h,c);t+=`<br>🚪 أقرب باب ليك: ${doorTxt(d)}.`}
    return t+`<div class="btns"><button class="ic" data-go="hall-${h}-${esc(code)}">🗺️ افتح الجناح على الخريطة</button></div>`}).join('<hr>');
}
function answerHall(n){
  const ps=PUBS.filter(p=>p.hall===n&&!p.zone);
  return `🏛️ <b>قاعة ${n}</b>: ${esc(HALLNOTE[n]||'')}<br>فيها ${cn(ps.length,'dar')}.${(HALLS.doors&&HALLS.doors[n]&&HALLS.doors[n].length)?'':'<br><span class="sub">الخريطة الرسمية للقاعة دي مفيهاش أبواب، فالاتجاهات تقريبية.</span>'}<div class="btns"><button class="ic" data-go="hall-${n}">🗺️ افتح خريطة القاعة</button></div>`;
}
function infoBlock(title){const el=[...document.querySelectorAll('#v-info .ib')].find(x=>{const b=x.querySelector(':scope > b');return b&&b.textContent.includes(title)});const p=el&&el.querySelector('p');return p?esc(p.textContent.trim()):''}
function answerInfo(t){
  const parts=[];
  if(/امتي|امتى|مواعيد|ميعاد|يفتح|بيفتح|يقفل|بيقفل|الساعه|ساعات|تاريخ|يبدا|يبتدي|يخلص|اخر يوم|اول يوم/.test(t)){const a=infoBlock('المواعيد'),b=infoBlock('ساعات');if(a)parts.push('📅 '+a);if(b)parts.push('🕙 '+b)}
  if(/تذكر|تذاكر|حجز|احجز|دخول|بكام الدخول/.test(t)){const a=infoBlock('التذاكر');if(a)parts.push('🎟️ '+a)}
  if(/عنوان|مكان المعرض|المعرض فين|فين المعرض|اروح المعرض|اوصل المعرض|مواصلات|اتوبيس|مترو|عربيه|ركن|باركينج|التجمع/.test(t)){const a=infoBlock('المكان'),b=infoBlock('إزاي أروح');if(a)parts.push('📍 '+a);if(b)parts.push('🚌 '+b)}
  if(/ضيف الشرف|شعار|شخصيه المعرض|الدوره/.test(t)){const a=infoBlock('الدورة');if(a)parts.push('⭐ '+a)}
  if(/ندوه|ندوات|فعاليات|فعاليه|توقيع|حفل/.test(t))parts.push('🎤 برنامج الندوات وحفلات التوقيع في صفحة الفعاليات.<div class="btns"><button class="ic" data-go="events">📅 جدول الفعاليات</button></div>');
  if(!parts.length)return '';
  return parts.join('<br><br>')+'<div class="btns"><button class="ic" data-go="info">ℹ️ كل معلومات الزيارة</button></div><span class="sub">المعلومات دي من منشورات صحفية وممكن تتغير، فاتأكد من موقع الهيئة.</span>';
}
const stemAl=w=>w.replace(/^ال/,'');
function bookHits(text){
  const ks=N(text).split(' ').filter(k=>k.length>1);if(!ks.length)return[];
  let hits=BOOKS.filter(b=>ks.every(k=>b._n.includes(k)));
  if(!hits.length){
    hits=BOOKS.filter(b=>{const w=b._w||(b._w=b._n.split(' ').map(stemAl));return ks.every(k=>{k=stemAl(k);return w.some(x=>x.startsWith(k))})})}
  const groups=new Map();hits.forEach(b=>{if(!groups.has(b._k))groups.set(b._k,[]);groups.get(b._k).push(b)});
  const nq=N(text),rank=g=>g[0]._n.startsWith(nq)?2:g[0]._n.includes(nq)?1:0;
  return [...groups.values()].sort((a,b)=>rank(b)-rank(a)||b.length-a.length||Math.min(...a.map(x=>x.p))-Math.min(...b.map(x=>x.p)));
}
function standsOfStore(sid){const ps=storeStands(sid);return ps.length?ps.slice(0,2).map(p=>`<button class="ic" data-pub="${p.id}">📍 ${esc(p.name)} · ${p.hall}/${esc(p.stand)}</button>`).join(' '):'<span class="sub">مالوش جناح مسجل</span>'}
function answerBooks(text){
  const gs=bookHits(text);
  if(!gs.length)return '';
  const shown=gs.slice(0,3).map(g=>{
    const offers=[...g].sort((a,b)=>a.p-b.p),best=offers[0],seen=new Set(),uniq=offers.filter(o=>!seen.has(o.s)&&seen.add(o.s));
    return `📚 <b>${esc(best.t)}</b>${best.a?` <span class="sub">— ${esc(best.a)}</span>`:''}<br>أرخص سعر أونلاين: <b>${fmt(best.p,best.c)}</b> عند ${esc(storeOf(best.s).name)}${uniq.length>1?` <span class="sub">(وفيه كمان ${cn(uniq.length-1,'site')})</span>`:''}`+
      uniq.slice(0,2).map(o=>`<div class="offer">${esc(storeOf(o.s).name)}: <b>${fmt(o.p,o.c)}</b><div class="btns">${standsOfStore(o.s)}${/^https:\/\//.test(o.u||'')?`<button class="ic" data-leave="${esc(o.u)}">🔗 صفحة الكتاب</button>`:''}</div></div>`).join('');
  }).join('<hr>');
  return (gs.length>3?`لقيت ${cn(gs.length,'book')}. دول أقربهم:<br>`:'')+shown+
    `<div class="btns"><button class="ic" data-asb="${esc(text)}">💸 قارن كل الأسعار</button></div><span class="sub">الأسعار من المواقع الرسمية للدور والمكتبات، واتأكد من السعر في الجناح نفسه.</span>`;
}
function answerTour(){
  if(!tour.length)return 'جولتك لسه فاضية. قولي مثلاً «ضيف دار الشروق لجولتي».<div class="btns"><button class="ic" data-go="tour">🧭 افتح جولتي</button></div>';
  const ps=tour.map(id=>BYID[id]).filter(Boolean);
  return `في جولتك ${cn(ps.length,'dar')}:<ul>${ps.slice(0,8).map(p=>`<li>${esc(p.name)} · ${p.hall}/${esc(p.stand)}</li>`).join('')}</ul>${ps.length>8?'…':''}<div class="btns"><button class="ic" data-go="tour">🧭 افتح جولتي ورتّبها</button></div>`;
}
const HELP='أقدر أساعدك في: مكان أي دار أو جناح، والطريق ليه، وأسعار الكتب أونلاين، والقاعات، وجولتك، والمواعيد والتذاكر. جرّب تسأل: «فين دار الشروق؟» أو «سعر رواية أولاد حارتنا».';

async function reply(raw){
  const t=N(raw),ent=entity(raw);
  if(!t)return HELP;
  if(/^(شكرا|شكرًا|ميرسي|تسلم|تسلمي|متشكر|thanks?)/.test(t))return 'العفو 🌷 لو محتاج حاجة تانية أنا هنا.';
  if(/^(اهلا|أهلا|هاي|هلو|السلام|سلام|مرحبا|صباح|مساء|ازيك|ازيكم|عامل ايه|hi|hello)/.test(t)&&ent.split(' ').length<=2)return 'أهلاً بيك 👋 '+HELP;
  if(/بتعمل ايه|تقدر تعمل|ممكن تساعد|ساعدني|مساعده|help/.test(t)&&!ent)return HELP;
  if(/حمام|حمامات|دوره مياه|دورات المياه|تواليت|مطعم|مطاعم|اكل|كافيه|قهوه|مصلي|مسجد|اصلي|صراف|atm|اسعاف|عياده|شاحن/.test(t))
    return 'الخرايط الرسمية اللي عندنا فيها القاعات والأجنحة والأبواب بس، ومفيهاش أماكن الخدمات (الحمامات والأكل والمصلى…). اسأل أي حد من المنظمين أو اتبع اليافطات جوه المعرض.';
  if(/رشح|رشحلي|ترشيح|اقترح|اقترحلي|اختارلي|اختار لي|ميزاني|عندي \d+|معايا \d+|اشتري ايه|اقرا ايه/.test(t))
    return 'عندي أداتين تساعدك تختار من غير ما أميل لدار على حساب التانية:<div class="btns"><button class="ic" data-asfn="openWheel">🎡 اختارلي كتاب (بميزانية)</button><button class="ic" data-asfn="openPick">🎲 رشّح لي كتاب (بالتصنيف)</button></div>';
  if(/تهت|توهت|انا فين|مش عارف انا فين/.test(t)&&!standCodes(raw).length)
    return 'ولا يهمك 🙂 قولي إنت واقف عند جناح كام (الرقم مكتوب على الجناح، زي B12)، وأنا أقولك مين حواليك وأقرب باب. أو افتح الأداة دي:<div class="btns"><button class="ic" data-asfn="openHere">📍 أنا واقف عند جناح…</button></div>';
  if(/قارن سعر الجناح|سعر الجناح|ارخص من الاونلاين|السعر في الجناح/.test(t))
    return '<div class="btns"><button class="ic" data-asfn="openPriceCheck">💸 قارن سعر الجناح بالأونلاين</button></div>';

  const wantTour=/جولت|جوله|ضيف|ضيفي|اضف|اضيف/.test(t),wantPrice=/سعر|اسعار|بكام|بكم|ثمن|تمن|ارخص|كام/.test(t),wantBook=wantPrice||/كتاب|كتب|روايه|روايات|ديوان|مؤلف|الكاتب|للكاتب/.test(t);
  const wantPlace=/فين|وين|مكان|اروح|اوصل|ازاي|ازاى|طريق|امشي|الاقي|القي/.test(t),wantDar=/دار|مكتبه|مؤسسه|شركه|مركز|منشورات|ناشر/.test(t);

  // معلومات الزيارة (مواعيد، تذاكر، مواصلات)
  if(!wantBook||/تذكر|تذاكر|الدخول/.test(t)){const inf=answerInfo(t);if(inf&&(!ent||ent.split(' ').length<=3||/المعرض/.test(t)))return inf}

  // الجولة
  if(wantTour){
    const ps=ent?findPubs(ent):[];
    if(ps.length&&ps[0].s>=1.8&&/ضيف|اضف|اضيف|حط|زود/.test(t)){const p=ps[0].p;if(!tour.includes(p.id))toggleTour(p.id);return `✓ ضفت <b>${esc(p.name)}</b> (${where(p)}) لجولتك.<div class="btns"><button class="ic" data-go="tour">🧭 افتح جولتي</button></div>`}
    if(!ent||!ps.length)return answerTour();
  }

  // جناح بالكود (A12) أو قاعة برقمها
  const ss=standCodes(raw);
  const ps0=ent?findPubs(ent):[];
  if(ss.length&&!(ps0.length&&ps0[0].s>=1.8&&(wantPlace||wantDar)))return answerStand(ss,raw);
  const hm=AR_NUM(t).match(/(?:قاعه|القاعه|صاله|هول)\s*(\d)/);
  if(hm&&+hm[1]>=1&&+hm[1]<=6&&(!ent||!ps0.length||ps0[0].s<2.4))return answerHall(+hm[1]);

  // دار نشر
  const strongPub=ps0.length&&ps0[0].s>=2.2;
  if(!wantBook&&strongPub)return answerPub(ps0,raw);
  if(!wantBook&&ps0.length&&ps0[0].s>=1.8&&(wantPlace||wantDar))return answerPub(ps0,raw);

  // كتب وأسعار
  if(ent){
    const msg=add('b typing','⏳ بدوّر في الأسعار…');
    try{await ensureBooks()}catch(_){}
    msg.remove();
    const b=answerBooks(ent);
    if(b)return b;
    if(ps0.length&&ps0[0].s>=1.8)return answerPub(ps0,raw);
    if(wantBook)return `مالقيتش «${esc(ent)}» في الأسعار اللي عندنا. ممكن الكتاب مش متاح أونلاين، أو مكتوب بشكل تاني. جرّب كلمة واحدة مميزة من العنوان، أو اسم المؤلف.<div class="btns"><button class="ic" data-asb="${esc(ent)}">💸 دوّر في صفحة الأسعار</button></div>`;
  }
  return 'مش متأكد إني فهمتك 🙏 '+HELP;
}

let busy=false;
async function ask(){
  const v=q.value.trim();if(!v||busy)return;
  busy=true;q.value='';add('u',esc(v));
  let h;try{h=await reply(v)}catch(e){h='حصلت مشكلة وأنا بدوّر. جرّب تاني.'}
  add('b',h);busy=false;
}
box.querySelector('#asst-f').addEventListener('submit',e=>{e.preventDefault();ask()});
box.addEventListener('click',e=>{
  const c=e.target.closest('[data-asq]');if(c){q.value=c.dataset.asq;ask();return}
  const s=e.target.closest('[data-asb]');if(s){const v=s.dataset.asb;close();const run=()=>{$('pq').value=v;searchBooks(v)};if(curView==='prices')run();else{go('prices');ensureBooks().then(()=>setTimeout(run,200))}return}
  const f=e.target.closest('[data-asfn]');if(f){const fn=window[f.dataset.asfn];if(typeof fn==='function'){close();if(curView!=='home'&&/^open(Wheel|Pick)$/.test(f.dataset.asfn))go('home');setTimeout(fn,150)}return}
  const nav=e.target.closest('[data-pub],[data-go]');if(nav&&matchMedia('(max-width:899px)').matches)setTimeout(close,0);
});
})();
