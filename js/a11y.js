/* ---------------- إمكانية الوصول: صوت، لمس، تباين، حجم خط ---------------- */
(function(){
const A=Object.assign({touch:false,hc:false,fs:1,vib:false,theme:'auto'},store.get('a11y',{}));
A.theme=store.get('theme',A.theme)||'auto';
const keep=()=>{store.set('a11y',A);store.set('theme',A.theme)};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition, SS=window.speechSynthesis;
const SIZES=[1,1.15,1.3];
let voice=null,warned=false;
function pickVoice(){if(!SS)return;const v=SS.getVoices();voice=v.find(x=>/^ar[-_]EG/i.test(x.lang))||v.find(x=>/^ar/i.test(x.lang))||null}
if(SS){pickVoice();SS.onvoiceschanged=pickVoice}
const clean=t=>String(t||'').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F\u2190-\u21FF]/gu,' ').replace(/\s+/g,' ').trim();
function haptic(p){if(A.vib&&navigator.vibrate)try{navigator.vibrate(p||18)}catch(_){}}
/* القراءة بالصوت. في كروم وسفاري لو عملنا cancel() وبعدها speak() على طول، الكلام بيضيع ومبيتقراش حاجة.
   عشان كده بنستنى لحظة بعد الإلغاء، وبنفتح الصوت من أول لمسة، وبنمسك الـutterance عشان مايتمسحش من الذاكرة. */
const keepU=new Set();let unlocked=false,spkTok=0,readyAt=0,warnedSilent=false;
function unlockSpeech(){
  if(unlocked||!SS)return;unlocked=true;
  try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;SS.speak(u)}catch(_){}
}
['pointerdown','touchstart','click','keydown'].forEach(ev=>document.addEventListener(ev,unlockSpeech,{capture:true,passive:true}));
function speak(text,queue){
  if(!SS){toast('جهازك مش بيدعم القراءة بالصوت');return}
  const t=clean(text); if(!t)return;
  const parts=[];
  t.replace(/([.!؟?،:؛])\s+/g,'$1\n').split('\n').forEach(s=>{while(s.length>170){let i=s.lastIndexOf(' ',170);if(i<50)i=170;parts.push(s.slice(0,i));s=s.slice(i)}if(s.trim())parts.push(s)});
  if(!parts.length)return;
  const my=queue?spkTok:++spkTok;
  const run=()=>{
    if(my!==spkTok)return;
    try{SS.resume()}catch(_){}
    let started=false;
    parts.forEach((x,i)=>{
      const u=new SpeechSynthesisUtterance(x);u.lang='ar-EG';if(voice)u.voice=voice;u.rate=.95;
      keepU.add(u);
      u.onstart=()=>{started=true};
      u.onend=()=>keepU.delete(u);
      u.onerror=ev=>{keepU.delete(u);if(ev.error&&ev.error!=='canceled'&&ev.error!=='interrupted'&&!warnedSilent){warnedSilent=true;toast('الجهاز مش قادر يقرأ بالصوت. اتأكد إن الصوت مفتوح وإن فيه صوت عربي متثبت في إعدادات الجهاز')}};
      SS.speak(u);
    });
    setTimeout(()=>{if(!started&&my===spkTok&&!SS.speaking&&!warnedSilent){warnedSilent=true;toast('مفيش صوت خرج. اتأكد إن الصوت مفتوح وإن فيه صوت عربي متثبت في إعدادات الجهاز')}},4000);
  };
  if(queue){setTimeout(run,Math.max(0,readyAt-Date.now()))}
  else if(SS.speaking||SS.pending){try{SS.cancel()}catch(_){}readyAt=Date.now()+150;setTimeout(run,150)}
  else run();
  if(!voice&&!warned){warned=true;toast('لو الصوت مش عربي، نزّل صوت عربي من إعدادات الجهاز')}
}
function readPage(){const v=document.querySelector('.view.on');if(!v)return;if(!A.touch)toast('بقرأ الصفحة…');speak(v.innerText.slice(0,2500))}

/* المظهر: تلقائي / فاتح / مريح للعين / غامق */
const THEMES=[['auto','تلقائي (زي الجهاز)','🌗','#0d7a8c'],['light','فاتح','☀️','#0d7a8c'],['soft','مريح للعين','🌤️','#0b6a7a'],['dark','غامق هادي','🌙','#1d2528']];
function applyTheme(announce){
  const t=THEMES.find(x=>x[0]===A.theme)||THEMES[0];
  if(t[0]==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',t[0]);
  const tb=$('theme-btn');tb.textContent=t[2];tb.setAttribute('aria-label','المظهر: '+t[1]+'. دوس لتغيير المظهر');tb.title='المظهر: '+t[1];
  $('a-theme').textContent='🎨 المظهر: '+t[1];
  const m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',t[3]);
  if(announce)say('المظهر: '+t[1]);
}
function nextTheme(){const i=THEMES.findIndex(x=>x[0]===A.theme);A.theme=THEMES[(i+1)%THEMES.length][0];keep();applyTheme(true)}
$('theme-btn').onclick=nextTheme;$('a-theme').onclick=nextTheme;

/* حجم الخط + التباين */
function apply(){
  document.body.style.zoom=A.fs===1?'':A.fs;
  $('a11y').style.maxHeight=(82/A.fs)+'vh';
  document.documentElement.classList.toggle('hc',A.hc);
  const set=(id,on,txt)=>{const b=$(id);b.setAttribute('aria-pressed',on);b.textContent=txt+(on?'مفتوح':'مقفول')};
  set('a-touch',A.touch,'👆 القراءة باللمس: ');set('a-hc',A.hc,'🌓 تباين عالي: ');set('a-vib',A.vib,'📳 اهتزاز للتأكيد: ');
  $('a-fs').textContent='حجم الخط '+Math.round(A.fs*100)+'٪'.replace('٪','%');
  $('a-fm').disabled=A.fs<=SIZES[0];$('a-fp').disabled=A.fs>=SIZES[SIZES.length-1];
}
$('a11y-open').onclick=()=>{try{$('a11y').showModal()}catch(_){}};
$('a-x').onclick=()=>$('a11y').close();
$('a-read').onclick=()=>{$('a11y').close();readPage()};
$('a-stop').onclick=()=>{spkTok++;SS&&SS.cancel()};
$('a-voice').onclick=()=>{$('a11y').close();voiceCommand()};
$('a-touch').onclick=()=>{A.touch=!A.touch;keep();apply();if(A.touch)speak('القراءة باللمس مفتوحة. دوسة تقرأ العنصر ودوسة تانية على نفسه تنفّذه')};
$('a-hc').onclick=()=>{A.hc=!A.hc;keep();apply()};
$('a-vib').onclick=()=>{A.vib=!A.vib;keep();apply();haptic([60,40,60])};
$('a-fm').onclick=()=>{A.fs=SIZES[Math.max(0,SIZES.indexOf(A.fs)-1)]||1;keep();apply()};
$('a-fp').onclick=()=>{A.fs=SIZES[Math.min(SIZES.length-1,SIZES.indexOf(A.fs)+1)]||1.15;keep();apply()};
$('skip').onclick=e=>{e.preventDefault();const h=document.querySelector('.view.on h2');if(h){h.setAttribute('tabindex','-1');h.focus()}};
const br=$('brand');br.setAttribute('role','button');br.setAttribute('tabindex','0');br.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go('home')}});

/* إعلان تغيير الصفحة */
window.a11yShown=function(v){const h=document.querySelector('#v-'+v+' h2');if(!h)return;h.setAttribute('tabindex','-1');setTimeout(()=>{try{h.focus({preventScroll:true})}catch(_){}},60);if(A.touch)speak(h.innerText)};

/* اهتزاز + قراءة رسائل التأكيد */
new MutationObserver(()=>{const t=$('toast').textContent;if(!t)return;haptic([30,40,30]);if(A.touch)speak(t,true)}).observe($('toast'),{childList:true,characterData:true,subtree:true});
document.addEventListener('click',e=>{if(e.target.closest('button,a,[data-go]'))haptic(12)},true);

/* القراءة باللمس: دوسة تقرأ، دوسة تانية على نفس العنصر تنفّذ */
let lastEl=null,lastT=0;
const ACT='button,a,[data-go],[data-pub],[data-wish],[data-st]';
function labelOf(el){
  if(el.matches('[data-wish]')){return el.getAttribute('aria-label')||''}
  let t=el.getAttribute('aria-label')||el.innerText||el.textContent||'';
  t=clean(t).slice(0,el.matches(ACT)?200:420);
  if(el.matches('a')) t+='، رابط'; else if(el.matches('button,[data-go],[data-pub]')) t+='، زرار';
  const pr=el.getAttribute('aria-pressed'); if(pr==='true')t+='، مختار'; 
  return t;
}
document.addEventListener('click',e=>{
  if(!A.touch)return;
  if(e.target.closest('#a11y,#leave'))return;
  const el=e.target.closest('button,a,[data-go],[data-pub],.book,.offer,.wrow,.ib,.pbox,li,h2,h3,h4,.sec,.note,.empty');
  if(!el||/^(INPUT|SELECT|TEXTAREA|LABEL)$/.test(el.tagName))return;
  const act=el.matches(ACT)||!!el.closest(ACT);
  const now=Date.now();
  if(act&&el===lastEl&&now-lastT<9000){lastEl=null;document.querySelectorAll('.a11y-focus').forEach(x=>x.classList.remove('a11y-focus'));return}
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  lastEl=el;lastT=now;haptic(15);
  document.querySelectorAll('.a11y-focus').forEach(x=>x.classList.remove('a11y-focus'));el.classList.add('a11y-focus');
  speak(labelOf(el)+(act?'. دوس تاني للتنفيذ':''));
},true);

/* الأوامر والبحث بالصوت */
const mics=[$('mic-top'),$('mic-pq')];
if(!SR) mics.forEach(m=>m.title='التعرف على الصوت مش متاح في المتصفح ده (جرّب Chrome)');
function rec(on){mics.forEach(m=>m.classList.toggle('rec',on))}
/* لوحة الاستماع: بتقول «بسمعك»، وبتظهر الكلام وهو بيتقال، وبتبدأ البحث لما تسكت أو تدوس «خلصت» */
const vb=$('vbox'),vtx=$('vtx'),vst=$('vst'),vgo=$('v-go'),vx=$('v-x');
let cur=null;
function vshow(mode,msg){vb.classList.add('on');vb.classList.remove('hear','work');if(mode)vb.classList.add(mode);vst.textContent=msg}
function vhide(){vb.classList.remove('on','hear','work');vtx.textContent=''}
function vtext(fin,itm){
  vtx.textContent='';
  if(fin){const m=document.createElement('mark');m.textContent=fin;vtx.appendChild(m)}
  if(itm){const s=document.createElement('span');s.className='vi';s.textContent=(fin?' ':'')+itm;vtx.appendChild(s)}
}
vx.onclick=()=>{if(cur)cur.cancel();else vhide()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&vb.classList.contains('on'))vx.onclick()});
function listen(cb){
  if(!SR){toast('المتصفح ده مش بيدعم التعرف على الصوت. جرّب Chrome');return}
  if(cur)cur.cancel();
  let fin='',itm='',done=false,started=false,heard=false,r=null,tSil=0,tMax=0,tStart=0,tEnd=0;
  const clear=()=>{clearTimeout(tSil);clearTimeout(tMax);clearTimeout(tStart);clearTimeout(tEnd);rec(false);cur=null};
  function retryUI(msg){
    vshow('',msg);vtx.textContent='';vgo.textContent='🎤 جرّب تاني';vgo.onclick=()=>listen(cb);
  }
  function fail(msg){if(done)return;done=true;clear();retryUI(msg);speak(msg)}
  function finish(){
    if(done)return;done=true;
    const txt=(fin+' '+itm).trim().replace(/\s+/g,' ');clear();
    if(!txt){const m='ماسمعتش حاجة، جرّب تاني';retryUI(m);speak(m);return}
    vtext(txt,'');vshow('work','بدوّر على: «'+txt+'»');haptic(25);
    try{cb(txt)}finally{setTimeout(vhide,1200)}
  }
  function stop(){
    if(done)return;
    vst.textContent='ثانية… بجهّز كلامك';clearTimeout(tSil);clearTimeout(tMax);
    try{r.stop()}catch(_){finish();return}
    tEnd=setTimeout(finish,1500);   // لو المتصفح ماقفلش لوحده
  }
  const armSil=()=>{clearTimeout(tSil);tSil=setTimeout(stop,1700)};   // سكتّ؟ يبدأ البحث
  function begin(){
    if(done||started)return;started=true;
    try{r.start()}catch(_){fail('التعرف على الصوت مش شغال دلوقتي')}
  }
  r=new SR();r.lang='ar-EG';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
  r.onstart=()=>{vshow('hear','بسمعك… اتكلم');rec(true);haptic(25);tMax=setTimeout(()=>{if(!heard)stop()},9000)};
  r.onresult=e=>{
    heard=true;fin='';itm='';
    for(let i=0;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)fin+=(fin?' ':'')+t.trim();else itm+=(itm?' ':'')+t.trim()}
    vtext(fin,itm);vst.textContent='سامعك… كمّل، ولما تخلص اسكت أو دوس «خلصت»';armSil();
  };
  r.onerror=e=>{
    if(done||e.error==='aborted')return;
    const m=e.error==='not-allowed'||e.error==='service-not-allowed'?'اسمح للموقع باستخدام الميكروفون من إعدادات المتصفح':e.error==='no-speech'?'ماسمعتش حاجة، جرّب تاني':e.error==='network'?'مفيش نت، التعرف على الصوت محتاج إنترنت':'التعرف على الصوت مش شغال دلوقتي';
    fail(m);
  };
  r.onend=()=>{if(!done)finish()};
  cur={stop,cancel:()=>{if(done){clear();vhide();return}done=true;clear();try{r.abort()}catch(_){}vhide()}};
  vgo.textContent='✔ خلصت كلام، ابحث';vgo.onclick=()=>{if(heard||fin||itm)stop();else vst.textContent='لسه ماسمعتش حاجة… اتكلم'};
  vtx.textContent='';vshow('','بسمعك… اتكلم');haptic(25);
  // بنقول «بسمعك» بصوت عالي الأول، وبعدين نفتح الميكروفون عشان صوت الجهاز مايدخلش في التسجيل
  try{SS&&SS.cancel()}catch(_){}
  if(SS){
    try{const u=new SpeechSynthesisUtterance('بسمعك، اتكلم');u.lang='ar-EG';if(voice)u.voice=voice;u.rate=1;u.onend=u.onerror=()=>setTimeout(begin,120);SS.speak(u);tStart=setTimeout(begin,2200)}catch(_){begin()}
  }else begin();
}
const NUMS={واحد:1,اول:1,اتنين:2,اثنين:2,تاني:2,ثاني:2,ثلاثه:3,تلاته:3,تالت:3,ثالث:3,اربعه:4,ربعه:4,رابع:4,خمسه:5,خامس:5,سته:6,ستا:6,سادس:6};
function say(m){toast(m);speak(m)}
function searchBooksVoice(q){q=q.trim();if(!q){say('قول اسم الكتاب');return}go('prices');setTimeout(()=>{$('pq').value=q;searchBooks(q);setTimeout(()=>speak(clean(($('pres').innerText||'').slice(0,320))||'ملقيتش نتايج'),400)},250)}
function command(raw){
  const t=norm(raw);let m;
  if(/(^| )(وقف|اسكت|كفايه|ستوب)( |$)/.test(t)){spkTok++;SS&&SS.cancel();return}
  if(/(^| )(اقرا|اقرالي|اقرا لي|اسمعني)/.test(t)){readPage();return}
  if(/(ساعدني|مساعده|الاوامر|اوامر)/.test(t)){say('تقدر تقول: الرئيسية، القاعات، قاعة ثلاثة، جولتي، قائمتي، الكتب وأسعارها، ابحث عن اسم كتاب، دار الشروق، أو اقرأ الصفحة');return}
  if((m=t.match(/قاعه\s*(\d|[^\s]+)/))){const n=/^\d$/.test(m[1])?+m[1]:NUMS[m[1]];if(n>=1&&n<=6){go('hall-'+n);say('قاعة '+n);return}}
  if((m=raw.match(/(?:ابحث عن|دور على|دورلي على|دور لي على|عايز|عاوز|كتاب)\s+(.+)/))){searchBooksVoice(m[1]);return}
  if((m=t.match(/(?:^| )دار\s+(.+)/))){
    const ks=norm(m[1]).split(' ').filter(Boolean),ps=PUBS.filter(p=>ks.every(k=>p._n.includes(k)));
    if(!ps.length){say('ملقيتش دار بالاسم ده');return}
    if(ps.length===1){go('pub-'+ps[0].id);say(ps[0].name+'، قاعة '+ps[0].hall+'، جناح '+ps[0].stand);return}
    gq.value=m[1];gq.dispatchEvent(new Event('input'));say('لقيت '+ps.length+' دور. أول ثلاثة: '+ps.slice(0,3).map(p=>p.name+' قاعة '+p.hall+' جناح '+p.stand).join('، '));return}
  if(/(مظهر|ثيم|دارك مود|الوضع)/.test(t)){nextTheme();return}
  if(/رئيسي/.test(t)){go('home');return}
  if(/(قاعات|خريط)/.test(t)){go('halls');return}
  if(/جول/.test(t)){go('tour');return}
  if(/(كتبي|قايمتي|قايمه)/.test(t)){go('mybooks');return}
  if(/(اسعار|مقارنه)/.test(t)){go('prices');return}
  searchBooksVoice(raw);   // أي كلام تاني نعتبره اسم كتاب
}
function voiceCommand(){listen(t=>{toast('«'+t+'»');command(t)})}
$('mic-top').onclick=voiceCommand;
$('mic-pq').onclick=()=>listen(t=>{const q=t.replace(/[.،؟?]+$/,'');$('pq').value=q;searchBooks(q);setTimeout(()=>speak(clean(($('pres').innerText||'').slice(0,320))),400)});
applyTheme(false);
apply();
// لمساعد المعرض (assistant.js): نفس القراءة بالصوت والتعرّف على الصوت ولوحة «بسمعك» اللي بتظهر الكلام وهو بيتقال
window.a11yVoice={speak,listen,stop:()=>{spkTok++;try{SS&&SS.cancel()}catch(_){}},canListen:!!SR,canSpeak:!!SS,clean};
})();
