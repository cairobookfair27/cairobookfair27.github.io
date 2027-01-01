/* 🤖 مساعد المعرض: شات بيرد من بيانات الموقع نفسه (الدور، الأجنحة، الأبواب، الأسعار، معلومات الزيارة).
   مفيش ذكاء اصطناعي خارجي ولا سيرفر: الأسئلة مابتخرجش من الموبايل، وبيشتغل من غير نت بعد أول فتحة.
   بيتحمّل بعد app.js وsearch.js، وبيستخدم: PUBS, HALLS, BOOKS, ensureBooks, storeOf, storeStands, standPubs,
   standCenter, nearestDoor, doorTxt, stepDirections, toggleTour, tour, linkBtns, fmt, norm, esc, go, searchBooks, HALLNOTE. */
(function(){
'use strict';
const SS=window.__smartSearch; if(!SS)return;
const N=s=>norm(s);
const has=(t,re)=>re.test(t);

/* ---------- شكل الشات ---------- */
const css=`
#asst-fab{position:fixed;z-index:31;inset-inline-start:8px;bottom:calc(70px + env(safe-area-inset-bottom));width:46px;height:58px;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#asst-fab .rd-wrap{display:block;width:100%;height:100%}
#asst-fab .rd-wrap.pop{animation:rd-pop .55s cubic-bezier(.3,1.6,.5,1)}
@keyframes rd-pop{0%{transform:scale(.2) rotate(-12deg);opacity:0}100%{transform:none;opacity:1}}
#asst header .rd-mwrap{display:flex}
#asst-fab svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 3px 4px rgba(0,0,0,.28))}
#asst-fab:focus-visible{outline:3px solid #ffbf47;outline-offset:2px;border-radius:14px}
#asst-fab .bub{position:absolute;bottom:46px;inset-inline-start:34px;white-space:nowrap;background:var(--card,#fff);color:var(--ink,#1f2a2e);border:2px solid var(--acc,#0b6b7b);border-radius:14px;border-end-start-radius:4px;padding:4px 9px;font:inherit;font-size:12px;font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,.18);visibility:hidden;transform:translateY(6px) scale(.9);transition:visibility .25s,transform .25s;pointer-events:none}
#asst-fab.talk .bub,#asst-fab:hover .bub,#asst-fab:focus-visible .bub{visibility:visible;transform:none}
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
#asst header{display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--acc,#0b6b7b);color:#fff}
#asst header b{flex:1;font-size:16px}
#asst header button{background:rgba(255,255,255,.18);color:#fff;border:0;border-radius:10px;min-width:40px;min-height:40px;font-size:18px;cursor:pointer}
#asst-log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}
#asst .m{max-width:88%;padding:9px 12px;border-radius:14px;line-height:1.65;font-size:15px;overflow-wrap:anywhere}
#asst .m.u{align-self:flex-end;background:var(--acc,#0b6b7b);color:#fff;border-end-end-radius:4px}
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
#asst form button{border:0;border-radius:12px;background:var(--acc,#0b6b7b);color:#fff;font:inherit;font-weight:800;padding:0 16px;min-height:44px;cursor:pointer}
#asst #asst-mic{padding:0 12px;font-size:20px;background:var(--acc2,#e3f2f4);color:var(--ink,#1f2a2e);border:1px solid var(--line,#ccd)}#asst #asst-mic.rec{background:#c62828;color:#fff;border-color:#c62828}
#asst header #asst-say[aria-pressed=true]{background:#fff;color:var(--acc,#0b6b7b)}
#asst .m.b .rd{font:inherit;font-size:12.5px;border:1px solid var(--line,#ccd);background:var(--card,#fff);color:inherit;border-radius:99px;padding:4px 10px;min-height:32px;margin-top:6px;cursor:pointer}
#asst .typing{opacity:.7;font-style:italic}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* الشخصيات: بتتغيّر عشوائي كل 5 دقايق. كلها مرسومة هنا، مش مأخوذة من أي شخصية معروفة */
const CHARS=[
 {k:'boy',n:'ولد صغير',sc:.8,skin:'#e0a676',cl:'#f08c00',lg:'#1c4f8a',hair:'boy',hi:['أنا بحب القصص! 📚','اسألني على أي كتاب','عايز تروح أنهي دار؟']},
 {k:'man',n:'راجل',sc:1,skin:'#d9976a',cl:'#0d7a8c',lg:'#2d3a63',hair:'man',gl:1,hi:['عندك سؤال؟ 📚','أوصّلك لأي دار 🧭','تايه؟ قولي جناحك']},
 {k:'oldman',n:'شيخ كبير',sc:.97,skin:'#c98b5e',cl:'#6b4f3a',lg:'#4a3b2e',hair:'oldman',gl:1,beard:1,hi:['أهلاً وسهلاً 🌿','دوّر معايا على كتابك','اسألني عن أي دار']},
 {k:'girl',f:1,n:'بنت صغيرة',sc:.8,skin:'#e8b48a',cl:'#e64980',lg:'#e64980',hair:'girl',dress:1,hi:['تعالى نقرا سوا! 📖','عندك سؤال؟','أوريك القاعات؟']},
 {k:'woman',f:1,n:'ست',sc:1,skin:'#d9976a',cl:'#5f3dc4',lg:'#343a40',hair:'hijab',hj:'#9775fa',dress:1,hi:['أهلاً بيك 🌸','اسألني عن سعر أي كتاب','عايز توصل لدار معيّنة؟']},
 {k:'oldwoman',f:1,n:'ست كبيرة',sc:.95,skin:'#e0a676',cl:'#862e9c',lg:'#495057',hair:'oldwoman',gl:1,dress:1,hi:['نوّرت المعرض 🌷','قولي عايز تقرا إيه','أساعدك تلاقي كتابك']}
];
function hairBack(c){
  if(c.hair==='girl')return `<circle cx="15.5" cy="17" r="4.2" fill="#2b1d14"/><circle cx="44.5" cy="17" r="4.2" fill="#2b1d14"/><path d="M12.5 13.5 l4 2 l-4 2z M47.5 13.5 l-4 2 l4 2z" fill="#ff8fab"/>`;
  if(c.hair==='hijab')return `<path d="M30 4.5 C45 4.5 47 18 45.5 27 C45 34 40 37 30 38 C20 37 15 34 14.5 27 C13 18 15 4.5 30 4.5Z" fill="${c.hj}"/>`;
  if(c.hair==='oldwoman')return `<circle cx="30" cy="6.5" r="5" fill="#e9ecef"/>`;
  return '';
}
function hairFront(c){
  switch(c.hair){
    case 'boy':return `<path d="M17.4 18 Q17 6.5 30 6.5 Q43 6.5 42.6 18 Q41 12 37 11 L35 14 L33 10.5 L30 13.5 L27 10.5 L24.5 13.5 Q19.5 12.5 17.4 18Z" fill="#2b1d14"/>`;
    case 'man':return `<path d="M17.2 19 Q16 6 30 6 Q44 6 42.8 19 Q40 11 33 11.5 Q27 9 22 13 Q18.5 15 17.2 19Z" fill="#3b2a20"/>`;
    case 'oldman':return `<path d="M17.3 22 Q16.5 13 20 12 Q19 18 19.5 22Z M42.7 22 Q43.5 13 40 12 Q41 18 40.5 22Z" fill="#f1f3f5"/>`;
    case 'girl':return `<path d="M17.4 19 Q17 6.5 30 6.5 Q43 6.5 42.6 19 Q39 12 30 12.5 Q21 12 17.4 19Z" fill="#2b1d14"/>`;
    case 'oldwoman':return `<path d="M17.3 20 Q16.5 7.5 30 7.5 Q43.5 7.5 42.7 20 Q40 12.5 30 12.5 Q20 12.5 17.3 20Z" fill="#e9ecef"/>`;
  }
  return '';
}
const READER=(mini,c)=>{c=c||CHARS[curC];const kid=c.sc<.9,face=c.hair==='hijab'?11:13;
return `<svg viewBox="${mini?'9 2 42 42':'0 0 60 80'}" aria-hidden="true" focusable="false"${mini?' class="rd-mini"':''}>
${mini?'<circle cx="30" cy="23" r="20.5" fill="#fff"/>':''}<g class="rd-all"><g transform="${mini?'':`translate(30 76) scale(${c.sc}) translate(-30 -76)`}">
${mini?'':'<ellipse cx="30" cy="77" rx="15" ry="2.6" fill="#000" opacity=".18"/>'}
${mini?'':`<rect x="22" y="${c.dress?62:58}" width="6.5" height="${c.dress?11:15}" rx="3" fill="${c.dress?c.skin:c.lg}"/><rect x="31.5" y="${c.dress?62:58}" width="6.5" height="${c.dress?11:15}" rx="3" fill="${c.dress?c.skin:c.lg}"/>
<ellipse cx="24.5" cy="74" rx="5" ry="2.6" fill="${c.dress?c.lg:'#3b2a20'}"/><ellipse cx="35.5" cy="74" rx="5" ry="2.6" fill="${c.dress?c.lg:'#3b2a20'}"/>`}
${c.dress?`<path d="M19 33 Q30 30 41 33 L47 65 Q30 69 13 65Z" fill="${c.cl}"/>`:`<rect x="15" y="33" width="30" height="28" rx="11" fill="${c.cl}"/>`}
${c.hair==='hijab'?'':`<path d="M24 33 L30 40 L36 33" fill="#fff" opacity=".9"/>`}
<g class="rd-arm"><path d="M43 38 Q51 44 44 50" stroke="${c.cl}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="43.5" cy="50" r="3.4" fill="${c.skin}"/></g>
<path d="M17 38 Q9 44 16 50" stroke="${c.cl}" stroke-width="6" fill="none" stroke-linecap="round"/>
<g class="rd-book">
<path d="M14 43 L30 46 L30 57 L14 54 Z" fill="#e8590c"/><path d="M46 43 L30 46 L30 57 L46 54 Z" fill="#c2410c"/>
<path d="M15.5 43.2 L30 45.6 L30 55.6 L15.5 53 Z" fill="#fffaf0"/><path d="M44.5 43.2 L30 45.6 L30 55.6 L44.5 53 Z" fill="#fff3dc"/>
<path d="M18 46.5 L27 48 M18 49 L27 50.5 M33 48 L42 46.5 M33 50.5 L42 49" stroke="#c9b48a" stroke-width=".9"/>
<path class="rd-page" d="M30 45.6 L42.5 43.6 L42.5 53.4 L30 55.6 Z" fill="#fffdf6" stroke="#e6d6b0" stroke-width=".5"/>
</g>
<circle cx="16" cy="50" r="3.4" fill="${c.skin}"/>
<g class="rd-head">
${hairBack(c)}
<circle cx="30" cy="${c.hair==='hijab'?21:20}" r="${face}" fill="${c.skin}"/>
${c.hair==='hijab'?'':`<circle cx="17.5" cy="22" r="2.2" fill="${c.skin}"/><circle cx="42.5" cy="22" r="2.2" fill="${c.skin}"/>`}
${hairFront(c)}
${c.beard?`<path d="M19 24 Q20 36 30 37 Q40 36 41 24 Q37 30 30 30.5 Q23 30 19 24Z" fill="#f1f3f5"/>`:''}
<g class="rd-eyes"><g class="rd-lid"><circle cx="25.2" cy="21" r="${kid?2:1.7}" fill="#1f2a2e"/>${kid?'<circle cx="25.8" cy="20.3" r=".6" fill="#fff"/>':''}</g><g class="rd-lid"><circle cx="34.8" cy="21" r="${kid?2:1.7}" fill="#1f2a2e"/>${kid?'<circle cx="35.4" cy="20.3" r=".6" fill="#fff"/>':''}</g></g>
${c.gl?`<circle cx="25.2" cy="21" r="4.3" fill="none" stroke="#1f2a2e" stroke-width="1.3"/><circle cx="34.8" cy="21" r="4.3" fill="none" stroke="#1f2a2e" stroke-width="1.3"/><path d="M29.5 21 L30.5 21" stroke="#1f2a2e" stroke-width="1.3"/>`:''}
${c.beard?'':`<circle cx="21.5" cy="26" r="1.8" fill="#f08a8a" opacity=".55"/><circle cx="38.5" cy="26" r="1.8" fill="#f08a8a" opacity=".55"/>`}
${c.beard?`<path d="M25 27 Q30 25.5 35 27" stroke="#dee2e6" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M27.5 30 Q30 31.5 32.5 30" stroke="#7a3b2a" stroke-width="1.2" fill="none" stroke-linecap="round"/>`:`<path d="M26.5 27.5 Q30 30.5 33.5 27.5" stroke="#7a3b2a" stroke-width="1.4" fill="none" stroke-linecap="round"/>`}
${c.hair==='oldwoman'||c.hair==='oldman'?'<path d="M21 16.5 q2-1 4 0 M35 16.5 q2-1 4 0" stroke="#adb5bd" stroke-width=".9" fill="none"/>':''}
</g>
${mini?'':'<text class="rd-spark" x="47" y="40" font-size="8">✨</text>'}
</g></g></svg>`};
let curC=Math.floor(Math.random()*CHARS.length);
/* الكلام عن نفسه بيمشي مع الشخصية: مساعد للولد والراجل والشيخ، ومساعدة للبنت والست والست الكبيرة */
const G=(m,f)=>CHARS[curC].f?f:m;
const TITLE=()=>G('مساعد','مساعدة')+' المعرض';
const fab=document.createElement('button');
fab.id='asst-fab';fab.type='button';fab.setAttribute('aria-label','افتح '+TITLE());fab.setAttribute('aria-haspopup','dialog');
fab.innerHTML='<span class="rd-wrap">'+READER(false)+'</span><span class="bub">عندك سؤال؟ 📚</span>';
document.body.appendChild(fab);

const box=document.createElement('section');
box.id='asst';box.setAttribute('role','dialog');box.setAttribute('aria-label',TITLE());
box.innerHTML=`<header><span class="rd-mwrap">${READER(true)}</span><b id="asst-title">${TITLE()}</b><button type="button" id="asst-say" aria-pressed="false" aria-label="اقرأ الردود بصوت عالي" title="اقرأ الردود بصوت">🔈</button><button type="button" id="asst-clear" aria-label="ابدأ محادثة جديدة" title="محادثة جديدة">🧹</button><button type="button" id="asst-x" aria-label="اقفل المساعد">✕</button></header>
<div id="asst-log" role="log" aria-live="polite"></div>
<div class="asst-chips" id="asst-chips"></div>
<form id="asst-f" autocomplete="off"><input id="asst-q" type="text" enterkeyhint="send" maxlength="200" placeholder="اكتب اسم دار، أو كتاب، أو رقم جناح…" aria-label="اكتب سؤالك"><button type="button" id="asst-mic" aria-label="اسأل بصوتك" title="اسأل بصوتك">🎤</button><button type="submit">ابعت</button></form>`;
document.body.appendChild(box);

const log=box.querySelector('#asst-log'),q=box.querySelector('#asst-q'),chips=box.querySelector('#asst-chips');
/* الأسئلة المقترحة بتتغيّر عشوائي كل ما المساعد يتفتح (مفيش دار أو كتاب ثابت يتقدم على غيره).
   الدار بتتختار بالتساوي من كل دور المعرض، والكتاب: متجر عشوائي بالتساوي الأول وبعدين كتاب منه (زي عجلة «اختارلي كتاب»). */
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function randPub(){const ps=PUBS.filter(p=>!p.zone&&p.name&&p.name!=='Kids Area'&&!(p.tags||[]).includes('gov')&&p.name.length<=45);return ps.length?pick(ps):null}
function randStand(){for(let k=0;k<10;k++){const h=1+Math.floor(Math.random()*6),codes=Object.keys((HALLS.stands||{})[h]||{}).filter(c=>standPubs(h,c).length);if(codes.length)return pick(codes)}return null}
function randBook(){if(!BOOKS.length)return null;const st=[...new Set(BOOKS.map(b=>b.s))];
  for(let k=0;k<8;k++){const sid=pick(st),bs=BOOKS.filter(b=>b.s===sid&&b.t&&b.t.length<=38);if(bs.length)return pick(bs)}return null}
const INFO_Q=['المعرض بيفتح امتى؟','التذكرة بكام؟','إزاي أروح المعرض؟','مين ضيف الشرف؟','فين جدول الندوات؟','المعرض بيقفل الساعة كام؟'];
const TOOL_Q=['رشحلي كتاب','عندي 300 جنيه أشتري إيه؟','تهت، أعمل إيه؟','جولتي فيها إيه؟','عايز أقارن سعر الجناح بالأونلاين'];
function chipList(){
  const out=[],p=randPub(),c=randStand(),b=randBook();
  if(p)out.push(`فين ${p.name}؟`);
  if(c)out.push(`جناح ${c} فيه مين؟`);
  out.push(`قاعة ${1+Math.floor(Math.random()*6)} فيها إيه؟`);
  if(b){out.push(Math.random()<.5||!b.a?`سعر كتاب ${b.t}`:`كتب ${b.a}`)}else out.push(pick(TOOL_Q));
  const p2=randPub();if(p2&&p2!==p)out.push(`ضيف ${p2.name} لجولتي`);
  const D=NRD();if(D){const rp=Object.keys(D).filter(n=>D[n].items&&D[n].items.length&&pubsByName(n).length);if(rp.length)out.push(`إيه الجديد عند ${pick(rp)}؟`)}
  out.push(pick(INFO_Q));out.push(pick(TOOL_Q.filter(x=>!out.includes(x))));
  return shuffle([...new Set(out)]).slice(0,7);
}
function renderChips(){chips.innerHTML=chipList().map(c=>`<button type="button" data-asq="${esc(c)}">${esc(c)}</button>`).join('');chips.scrollLeft=0}


function add(cls,html){const d=document.createElement('div');d.className='m '+cls;d.innerHTML=html;log.appendChild(d);log.scrollTop=cls==='b'&&d.offsetHeight>log.clientHeight?d.offsetTop-log.offsetTop-8:log.scrollHeight;return d}
function hello(){log.innerHTML='';renderChips();add('b',`أهلاً بيك 👋 أنا ${TITLE()}. أقدر أقولك:<ul><li>📍 الدار أو الجناح فين، وتروحله إزاي من أقرب باب</li><li>💸 سعر كتاب أونلاين، وتلاقيه عند أنهي جناح</li><li>🏛️ كل قاعة فيها إيه</li><li>🧭 أضيف دار لجولتك</li><li>ℹ️ المواعيد والتذاكر وإزاي تروح المعرض</li></ul><span class="sub">بردّ من بيانات الدليل بس، والأسئلة مابتخرجش من موبايلك.</span>`)}
let started=false;
function open(){document.body.classList.add('asst-open');if(!started){started=true;hello()}else renderChips();setTimeout(()=>q.focus(),50)}
function close(){document.body.classList.remove('asst-open');try{window.a11yVoice&&a11yVoice.stop()}catch(_){}fab.focus()}
fab.onclick=open;
/* العينين بتبص ناحية الصباع/الماوس، والفقاعة بتسلّم مرة في الزيارة */
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
let raf=0,px=0,py=0;
if(!RM)addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY;if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(document.body.classList.contains('asst-open'))return;
  const eyes=fab.querySelector('.rd-eyes');if(!eyes)return;
  const r=fab.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height*.25,dx=px-cx,dy=py-cy,d=Math.hypot(dx,dy)||1,k=Math.min(1,d/160)*1.6;
  eyes.setAttribute('transform',`translate(${(dx/d*k).toFixed(2)} ${(dy/d*k).toFixed(2)})`)})},{passive:true});
let hiN=0;
function talk(){if(document.body.classList.contains('asst-open'))return;const H=CHARS[curC].hi;fab.querySelector('.bub').textContent=H[hiN++%H.length];fab.classList.add('talk');clearTimeout(talk._);talk._=setTimeout(()=>fab.classList.remove('talk'),4200)}
function setChar(n){curC=n;const w=fab.querySelector('.rd-wrap');w.innerHTML=READER(false);box.querySelector('.rd-mwrap').innerHTML=READER(true);
  fab.dataset.char=CHARS[n].k;const t=TITLE();box.querySelector('#asst-title').textContent=t;box.setAttribute('aria-label',t);fab.setAttribute('aria-label','افتح '+t);w.classList.remove('pop');void w.offsetWidth;w.classList.add('pop');hiN=0;talk()}
fab.dataset.char=CHARS[curC].k;
/* فقاعة كلام من بره (زي تنبيه مواعيد القفل في hours.js) */
window.asstSay=(txt,ms)=>{const b=fab.querySelector('.bub');b.textContent=txt;fab.classList.add('talk');clearTimeout(talk._);talk._=setTimeout(()=>fab.classList.remove('talk'),ms||9000)};
window.asstSetChar=k=>{const n=CHARS.findIndex(c=>c.k===k);if(n>=0)setChar(n)};
/* كل 5 دقايق شخصية تانية عشوائي (مش نفس اللي قبلها) */
setInterval(()=>{if(document.hidden)return;let n;do n=Math.floor(Math.random()*CHARS.length);while(n===curC);setChar(n)},5*60*1000);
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
 'للمؤلف مؤلف المؤلف الكاتب كاتب لـ ضيف ضيفلي اضف ضيفي جولتي جولتى جوله للجوله لجولتي '+
 'طب طيب يعني ضيفها ضيفهم حطها حطهم عندهم عنده عندكم ليهم بتاعتهم بتاعهم تاني كمان غير كده الدار دي جديد الجديد جديده جديدة اصدار اصدارات الاصدارات اصداراتها اصداراتهم صدر حديثا نزل نزلت نازل هتنزل طالع معرض').split(' ').map(N));
function entity(raw){
  let t=N(raw).split(' ').filter(Boolean).map(w=>w.length>3&&w[0]==='و'&&FILL.has(w.slice(1))?w.slice(1):w)
    .map(w=>w.startsWith('لل')&&w.length>4?'ال'+w.slice(2):w.startsWith('لدار')?w.slice(1):w.length>4&&w.startsWith('لا')?w.slice(1):w);
  t=t.filter(w=>!FILL.has(w)&&!/^\d$/.test(w)&&!/^20\d\d$/.test(w)&&!/^[a-z]\d{1,3}$/.test(w));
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
  const top=list[0],p=top.p;ctxPub=p;ctxRelOff=0;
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
  if(/امتي|امتى|مواعيد|ميعاد|يفتح|بيفتح|يقفل|بيقفل|الساعه|ساعات|تاريخ|يبدا|يبتدي|يخلص|اخر يوم|اول يوم/.test(t)){if(window.fairHoursText){const h=window.fairHoursText();if(h)parts.push('⏰ '+esc(h))}const a=infoBlock('المواعيد'),b=infoBlock('ساعات');if(a)parts.push('📅 '+a);if(b)parts.push('🕙 '+b)}
  if(/تذكر|تذاكر|حجز|احجز|دخول|بكام الدخول/.test(t)){const a=infoBlock('التذاكر');if(a)parts.push('🎟️ '+a)}
  if(/عنوان|مكان المعرض|المعرض فين|فين المعرض|اروح المعرض|اوصل المعرض|مواصلات|اتوبيس|مترو|عربيه|ركن|باركينج|التجمع/.test(t)){const a=infoBlock('المكان'),b=infoBlock('إزاي أروح');if(a)parts.push('📍 '+a);if(b)parts.push('🚌 '+b)}
  if(/ضيف الشرف|شعار|شخصيه المعرض|الدوره/.test(t)){const a=infoBlock('الدورة');if(a)parts.push('⭐ '+a)}
  if(/ندوه|ندوات|فعاليات|فعاليه|توقيع|حفل/.test(t))parts.push('🎤 برنامج الندوات وحفلات التوقيع في صفحة الفعاليات.<div class="btns"><button class="ic" data-go="events">📅 جدول الفعاليات</button></div>');
  if(!parts.length)return '';
  return parts.join('<br><br>')+'<div class="btns"><button class="ic" data-go="info">ℹ️ كل معلومات الزيارة</button></div><span class="sub">المعلومات دي من منشورات صحفية وممكن تتغير، فاتأكد من موقع الهيئة.</span>';
}
const stemAl=w=>w.replace(/^ال/,'');
function bookHits(text,ids){
  const ks=N(text).split(' ').filter(k=>k.length>1);if(!ks.length)return[];
  const POOL=ids?BOOKS.filter(b=>ids.has(b.s)):BOOKS;
  let hits=POOL.filter(b=>ks.every(k=>b._n.includes(k)));
  if(!hits.length){
    hits=POOL.filter(b=>{const w=b._w||(b._w=b._n.split(' ').map(stemAl));return ks.every(k=>{k=stemAl(k);return w.some(x=>x.startsWith(k))})})}
  const groups=new Map();hits.forEach(b=>{if(!groups.has(b._k))groups.set(b._k,[]);groups.get(b._k).push(b)});
  const nq=N(text),rank=g=>g[0]._n.startsWith(nq)?2:g[0]._n.includes(nq)?1:0;
  return [...groups.values()].sort((a,b)=>rank(b)-rank(a)||b.length-a.length||Math.min(...a.map(x=>x.p))-Math.min(...b.map(x=>x.p)));
}
function standsOfStore(sid){const ps=storeStands(sid);return ps.length?ps.slice(0,2).map(p=>`<button class="ic" data-pub="${p.id}">📍 ${esc(p.name)} · ${p.hall}/${esc(p.stand)}</button>`).join(' '):'<span class="sub">مالوش جناح مسجل</span>'}
function answerBooks(text,ids){
  const gs=bookHits(text,ids);
  if(!gs.length)return '';
  const shown=gs.slice(0,3).map(g=>{
    const offers=[...g].sort((a,b)=>a.p-b.p),best=offers[0],seen=new Set(),uniq=offers.filter(o=>!seen.has(o.s)&&seen.add(o.s));
    return `📚 <b>${esc(best.t)}</b>${best.a?` <span class="sub">— ${esc(best.a)}</span>`:''}<br>أرخص سعر أونلاين: <b>${fmt(best.p,best.c)}</b> عند ${esc(storeOf(best.s).name)}${uniq.length>1?` <span class="sub">(وفيه كمان ${cn(uniq.length-1,'site')})</span>`:''}`+
      uniq.slice(0,2).map(o=>`<div class="offer">${esc(storeOf(o.s).name)}: <b>${fmt(o.p,o.c)}</b><div class="btns">${standsOfStore(o.s)}${/^https:\/\//.test(o.u||'')?`<button class="ic" data-leave="${esc(o.u)}">🔗 صفحة الكتاب</button>`:''}</div></div>`).join('');
  }).join('<hr>');
  return (gs.length>3?`لقيت ${cn(gs.length,'book')}. دول أقربهم:<br>`:'')+shown+
    `<div class="btns"><button class="ic" data-asb="${esc(text)}">💸 قارن كل الأسعار</button></div><span class="sub">الأسعار من المواقع الرسمية للدور والمكتبات، واتأكد من السعر في الجناح نفسه.</span>`;
}
/* ---------- إصدارات 2027 (من releases.js) + سياق «الدار دي» ---------- */
let ctxPub=null,ctxRelOff=0;   // آخر دار اتكلمنا عنها، وفين وقفنا في إصداراتها
const NRD=()=>(window.nrAll&&window.nrAll())||null;
const relOf=p=>{const D=NRD();return D&&D[p.name]&&D[p.name].items&&D[p.name].items.length?D[p.name]:null};
const pubsByName=name=>PUBS.filter(p=>!p.zone&&p.name===name).sort((a,b)=>a.hall-b.hall);
function relLine(p,it){const b=window.nrOnline?window.nrOnline(p,it):null;
  return `<div class="offer">📖 <b>${esc(it.t)}</b>${it.a?` <span class="sub">— ${esc(it.a)}</span>`:''}${it.d?`<br><span class="sub">${esc(it.d)}</span>`:''}<br>${b?`💸 <b>${fmt(b.p,b.c)}</b> على موقع الدار`:'<span class="sub">💬 السعر لسه مش منشور، اسأل عليه في الجناح.</span>'}</div>`}
function answerReleases(p,more){
  ctxPub=p;const v=relOf(p);
  if(!v){ctxRelOff=0;return `مفيش إصدارات 2027 متسجلة عندي لـ<b>${esc(p.name)}</b> لسه.${pubStores(p).length?' بس الدار ليها كتب بأسعار على موقعها، اسألني عن أي كتاب منها.':''}<div class="btns"><button class="ic" data-pub="${p.id}">🏢 صفحة الدار</button><button class="ic" data-go="new">🆕 كل إصدارات 2027</button></div>`}
  const from=more?ctxRelOff:0,items=v.items.slice(from,from+5);
  if(!items.length){ctxRelOff=0;return `ده كل اللي عندي من إصدارات <b>${esc(p.name)}</b> 2027 (${cn(v.items.length,'book')}).<div class="btns"><button class="ic" data-pub="${p.id}">🏢 صفحة الدار</button></div>`}
  ctxRelOff=from+items.length;
  let h=from?`كمان من إصدارات <b>${esc(p.name)}</b> 2027:`:`🆕 <b>${esc(p.name)}</b> (${where(p)}) ليها ${cn(v.items.length,'book')} في إصدارات 2027:`;
  h+=items.map(it=>relLine(p,it)).join('');
  if(ctxRelOff<v.items.length)h+=`<span class="sub">فيه كمان ${cn(v.items.length-ctxRelOff,'book')}. اسألني «وإيه تاني؟».</span>`;
  return h+`<div class="btns"><button class="ic" data-pub="${p.id}">🏢 كل إصداراتها في صفحة الدار</button><button class="ic" data-add="${p.id}">${tour.includes(p.id)?'✓ في جولتي':'+ جولتي'}</button></div><span class="sub">حسب ${esc(v.src||'إعلان الدار')}.</span>`;
}
function findReleases(text){
  const D=NRD();if(!D)return[];const k=N(text);if(k.length<3)return[];const out=[];
  for(const [name,v] of Object.entries(D)){const ps=pubsByName(name);if(!ps.length)continue;
    for(const it of v.items||[]){const tt=N(it.t),aa=N(it.a||'');if(tt===k||tt.includes(k)||(tt.length>=4&&k.includes(tt))||(aa&&aa===k))out.push({name,ps,it})}}
  return out;
}
function answerRelHits(hits){
  ctxPub=hits[0].ps[0];ctxRelOff=0;
  return hits.slice(0,4).map(({name,ps,it})=>`🆕 من إصدارات 2027 عند <b>${esc(name)}</b> (${ps.map(where).join(' / ')})`+relLine(ps[0],it)+`<div class="btns"><button class="ic" data-pub="${ps[0].id}">🏢 صفحة الدار</button></div>`).join('<hr>')+(hits.length>4?`<span class="sub">وفيه ${cn(hits.length-4,'book')} تانية.</span>`:'');
}
function answerRelAll(){
  const D=NRD();if(!D)return 'الإصدارات لسه بتتحمّل، جرّب تاني كمان ثانية.';
  const L=Object.entries(D).filter(([n,v])=>v.items&&v.items.length&&pubsByName(n).length);
  if(!L.length)return 'لسه مفيش إصدارات 2027 متسجلة.';
  const nb=L.reduce((s,[,v])=>s+v.items.length,0),pick3=shuffle(L).slice(0,4);
  return `🆕 عندي ${cn(nb,'book')} من إصدارات 2027 عند ${cn(L.length,'dar')}. اسألني عن دار بالاسم، مثلاً:<div class="btns">${pick3.map(([n])=>`<button class="ic" data-asq="${esc('إيه الجديد عند '+n+'؟')}">${esc(n)}</button>`).join('')}<button class="ic" data-go="new">🆕 كل الإصدارات</button></div><span class="sub">الدور دي متختارة عشوائي.</span>`;
}
function answerTour(){
  if(!tour.length){const rp=randPub();return `جولتك لسه فاضية. قولي مثلاً «ضيف ${esc(rp?rp.name:'اسم الدار')} لجولتي».<div class="btns"><button class="ic" data-go="tour">🧭 افتح جولتي</button></div>`}
  const ps=tour.map(id=>BYID[id]).filter(Boolean);
  return `في جولتك ${cn(ps.length,'dar')}:<ul>${ps.slice(0,8).map(p=>`<li>${esc(p.name)} · ${p.hall}/${esc(p.stand)}</li>`).join('')}</ul>${ps.length>8?'…':''}<div class="btns"><button class="ic" data-go="tour">🧭 افتح جولتي ورتّبها</button></div>`;
}
const HELP='أقدر أساعدك في: مكان أي دار أو جناح، والطريق ليه، وأسعار الكتب أونلاين، والقاعات، وجولتك، والمواعيد والتذاكر. جرّب تكتب اسم دار، أو اسم كتاب أو مؤلف، أو رقم جناح، أو اختار سؤال من الاقتراحات اللي تحت.';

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
  if(window.asstAwards){const r=await window.asstAwards(raw,t);if(r)return r}   // كتب الجوايز (awards-plus.js)
  if(/تهت|توهت|انا فين|مش عارف انا فين/.test(t)&&!standCodes(raw).length)
    return 'ولا يهمك 🙂 قولي إنت واقف عند جناح كام (الرقم مكتوب على الجناح، زي B12)، وأنا أقولك مين حواليك وأقرب باب. أو افتح الأداة دي:<div class="btns"><button class="ic" data-asfn="openHere">📍 أنا واقف عند جناح…</button></div>';
  if(/قارن سعر الجناح|سعر الجناح|ارخص من الاونلاين|السعر في الجناح/.test(t))
    return '<div class="btns"><button class="ic" data-asfn="openPriceCheck">💸 قارن سعر الجناح بالأونلاين</button></div>';

  const wantTour=/جولت|جوله|ضيف|ضيفي|اضف|اضيف/.test(t),wantPrice=/سعر|اسعار|بكام|بكم|ثمن|تمن|ارخص|كام/.test(t),wantBook=wantPrice||/كتاب|كتب|روايه|روايات|ديوان|مؤلف|الكاتب|للكاتب/.test(t);
  const wantPlace=/فين|وين|مكان|اروح|اوصل|ازاي|ازاى|طريق|امشي|الاقي|القي/.test(t),wantDar=/دار|مكتبه|مؤسسه|شركه|مركز|منشورات|ناشر/.test(t);

  // معلومات الزيارة (مواعيد، تذاكر، مواصلات)
  if(!wantBook||/تذكر|تذاكر|الدخول|المعرض/.test(t)){const inf=answerInfo(t);if(inf&&(!ent||ent.split(' ').length<=3||/المعرض/.test(t)))return inf}

  const wantNew=/جديد|اصدار|صدر حديثا|نزلت|هتنزل|جديده/.test(t);
  const ps0=ent?findPubs(ent):[];
  const newPub=ps0.length&&ps0[0].s>=2.2;

  // متابعة على نفس الدار: «وعندهم إيه تاني؟»، «طب أروحلها إزاي؟»، «وسعر كتاب كذا عندهم؟»
  const pron=/عندهم|عندها|عنده|ليهم|بتاعتهم|بتاعها|الدار دي|نفس الدار|اروحلها|اروحلهم|اوصلها|اوصلهم|فينها|فينهم|ضيفها|ضيفهم|حطها|حطهم/.test(t);
  const follow=pron||/ايه تاني|حاجه تانيه|غير كده/.test(t)||(/^و/.test(t)&&t.split(' ').length<=4);
  if(ctxPub&&follow&&(pron?!(newPub&&/دار|مكتبه|مؤسسه|شركه|منشورات/.test(t.replace(/الدار دي|نفس الدار/g,''))):!newPub)){
    const p=ctxPub;
    if(wantTour){if(!tour.includes(p.id))toggleTour(p.id);return `✓ ضفت <b>${esc(p.name)}</b> (${where(p)}) لجولتك.<div class="btns"><button class="ic" data-go="tour">🧭 افتح جولتي</button></div>`}
    if(wantPlace)return answerPub([{p,s:9}],raw);
    if(wantBook&&ent){const msg=add('b typing','⏳ بدوّر في كتب الدار…');try{await ensureBooks()}catch(_){}msg.remove();
      const ids=new Set(pubStores(p).map(x=>x.id));if(!ids.size)return `<b>${esc(p.name)}</b> مالهاش أسعار أونلاين عندنا. اسأل عليه في الجناح (${where(p)}).`;
      return answerBooks(ent,ids)||`مالقيتش «${esc(ent)}» في كتب <b>${esc(p.name)}</b> على موقعها.`}
    if(wantNew||/ايه تاني|حاجه تانيه|غير كده|كمان/.test(t)||!ent)return answerReleases(p,/تاني|تانيه|غير كده|كمان/.test(t));
  }

  // إصدارات 2027
  if(wantNew){
    if(ps0.length&&ps0[0].s>=1.8)return answerReleases(ps0[0].p,false);
    const rh=ent?findReleases(ent):[];if(rh.length)return answerRelHits(rh);
    if(!ent||/المعرض|2027/.test(t))return answerRelAll();
  }

  // الجولة
  if(wantTour){
    const ps=ent?findPubs(ent):[];
    if(ps.length&&ps[0].s>=1.8&&/ضيف|اضف|اضيف|حط|زود/.test(t)){const p=ps[0].p;if(!tour.includes(p.id))toggleTour(p.id);return `✓ ضفت <b>${esc(p.name)}</b> (${where(p)}) لجولتك.<div class="btns"><button class="ic" data-go="tour">🧭 افتح جولتي</button></div>`}
    if(!ent||!ps.length)return answerTour();
  }

  // جناح بالكود (A12) أو قاعة برقمها
  const ss=standCodes(raw);
  if(ss.length&&!(ps0.length&&ps0[0].s>=1.8&&(wantPlace||wantDar)))return answerStand(ss,raw);
  const hm=AR_NUM(t).match(/(?:قاعه|القاعه|صاله|هول)\s*(\d)/);
  if(hm&&+hm[1]>=1&&+hm[1]<=6&&(!ent||!ps0.length||ps0[0].s<2.4))return answerHall(+hm[1]);

  // دار نشر
  const strongPub=ps0.length&&ps0[0].s>=2.2;
  if(!wantBook&&strongPub)return answerPub(ps0,raw);
  if(!wantBook&&ps0.length&&ps0[0].s>=1.8&&(wantPlace||wantDar))return answerPub(ps0,raw);

  // كتب وأسعار
  const relHits=ent?findReleases(ent):[];
  if(relHits.length&&!wantPrice)return answerRelHits(relHits);
  if(ent){
    const msg=add('b typing','⏳ بدوّر في الأسعار…');
    try{await ensureBooks()}catch(_){}
    msg.remove();
    const b=answerBooks(ent);
    if(b)return b;
    if(relHits.length)return answerRelHits(relHits);
    if(ps0.length&&ps0[0].s>=1.8)return answerPub(ps0,raw);
    if(wantBook)return `مالقيتش «${esc(ent)}» في الأسعار اللي عندنا. ممكن الكتاب مش متاح أونلاين، أو مكتوب بشكل تاني. جرّب كلمة واحدة مميزة من العنوان، أو اسم المؤلف.<div class="btns"><button class="ic" data-asb="${esc(ent)}">💸 دوّر في صفحة الأسعار</button></div>`;
  }
  return 'مش '+G('متأكد','متأكدة')+' إني فهمتك 🙏 '+HELP;
}

let busy=false;
/* الصوت: 🎤 يسأل بصوته (نفس لوحة «بسمعك» اللي بتظهر الكلام مكتوب وهو بيتقال، للصم كمان)،
   والرد بيتقري بصوت لو السؤال اتسأل بالصوت، أو لو «🔈 اقرأ الردود» شغال، أو بزرار «🔊 اسمع الرد» تحت كل رد. */
const V=()=>window.a11yVoice;
let sayOn=!!store.get('asst_say',false);
const sayBtn=box.querySelector('#asst-say'),mic=box.querySelector('#asst-mic');
function syncSay(){sayBtn.setAttribute('aria-pressed',String(sayOn));sayBtn.textContent=sayOn?'🔊':'🔈';sayBtn.setAttribute('aria-label',sayOn?'وقّف قراءة الردود بالصوت':'اقرأ الردود بصوت عالي')}
syncSay();
function speakable(d){const c=d.cloneNode(true);c.querySelectorAll('button,.rd,svg').forEach(x=>x.remove());return (V()?V().clean:String)(c.innerText||c.textContent||'').slice(0,900)}
function readMsg(d){const v=V();if(!v||!v.canSpeak){toast('جهازك مش بيدعم القراءة بالصوت');return}v.speak(speakable(d))}
sayBtn.addEventListener('click',()=>{sayOn=!sayOn;store.set('asst_say',sayOn);syncSay();if(!sayOn&&V())V().stop();toast(sayOn?'🔊 هقرأ الردود بصوت عالي':'🔈 وقفت قراءة الردود')});
mic.addEventListener('click',()=>{const v=V();if(!v||!v.canListen){toast('المتصفح ده مش بيدعم التعرف على الصوت. جرّب Chrome');return}
  if(busy)return;mic.classList.add('rec');v.listen(txt=>{mic.classList.remove('rec');q.value=txt;ask(true)});setTimeout(()=>mic.classList.remove('rec'),12000)});
async function ask(byVoice){
  const v=q.value.trim();if(!v||busy)return;
  busy=true;q.value='';add('u',esc(v));
  let h;try{h=await reply(v)}catch(e){h='حصلت مشكلة وأنا بدوّر. جرّب تاني.'}
  const d=add('b',h);busy=false;
  if(V()&&V().canSpeak){const r=document.createElement('button');r.type='button';r.className='rd';r.textContent='🔊 اسمع الرد';r.setAttribute('aria-label','اسمع الرد بصوت');r.onclick=()=>readMsg(d);d.appendChild(r)}
  if(byVoice===true||sayOn)readMsg(d);
}
box.querySelector('#asst-f').addEventListener('submit',e=>{e.preventDefault();ask()});
box.addEventListener('click',e=>{
  const c=e.target.closest('[data-asq]');if(c){q.value=c.dataset.asq;ask();return}
  const s=e.target.closest('[data-asb]');if(s){const v=s.dataset.asb;close();const run=()=>{$('pq').value=v;searchBooks(v)};if(curView==='prices')run();else{go('prices');ensureBooks().then(()=>setTimeout(run,200))}return}
  const f=e.target.closest('[data-asfn]');if(f){const fn=window[f.dataset.asfn];if(typeof fn==='function'){close();if(curView!=='home'&&/^open(Wheel|Pick)$/.test(f.dataset.asfn))go('home');setTimeout(fn,150)}return}
  const nav=e.target.closest('[data-pub],[data-go]');if(nav&&matchMedia('(max-width:899px)').matches)setTimeout(close,0);
});
})();
