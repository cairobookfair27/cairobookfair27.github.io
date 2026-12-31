/* ⏰ تنبيه «باقي كام ساعة والمعرض يقفل» (طلب عمر).
   بيشتغل بس في أيام المعرض، وبس لو data/fair-hours.json فيه confirmed: true (المواعيد الرسمية اتأكدت).
   لحد ما ده يحصل الميزة مسودة ومش بتظهر للزوار. للتجربة: ?hours=preview في اللينك بيشغّلها بالمواعيد اللي في الملف.
   التنبيه بيظهر على رأس كل ساعة وقت ما المعرض فاتح، وكمان قبل القفل بنص ساعة وربع ساعة: شريط صغير فوق شريط التنقل، جنب شخصية المساعد. */
(function(){
'use strict';
const DAYK=['sun','mon','tue','wed','thu','fri','sat'];
const AR_DAY={sun:'الحد',mon:'الاتنين',tue:'التلات',wed:'الأربع',thu:'الخميس',fri:'الجمعة',sat:'السبت'};
let CFG=null;
const preview=/[?&]hours=preview\b/.test(location.search);

// الوقت بتوقيت القاهرة مهما كان توقيت الموبايل
function cairo(d,tz){
  const f=new Intl.DateTimeFormat('en-CA',{timeZone:tz||'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',weekday:'short'});
  const o={};f.formatToParts(d).forEach(p=>o[p.type]=p.value);
  return {date:`${o.year}-${o.month}-${o.day}`,min:(+o.hour)*60+(+o.minute),day:o.weekday.slice(0,3).toLowerCase()};
}
const toMin=s=>{const m=/^(\d{1,2}):(\d{2})$/.exec(s||'');return m?(+m[1])*60+(+m[2]):null};
function clock(min){const h=Math.floor(min/60)%24,m=min%60,h12=h%12||12,per=h<12?'الصبح':h<15?'الضهر':h<18?'العصر':h<20?'المغرب':'بالليل';
  return `${h12}${m?':'+String(m).padStart(2,'0'):''} ${per}`}
function dayHours(c,cfg){
  if(c.date<cfg.start||c.date>cfg.end)return null;
  const h=Object.assign({},cfg.hours,(cfg.weekdays||{})[c.day],(cfg.dates||{})[c.date]);
  if(h.closed)return null;
  const o=toMin(h.open),cl=toMin(h.close);return o==null||cl==null?null:{open:o,close:cl};
}
const hrs=n=>n===1?'ساعة':n===2?'ساعتين':n<=10?`${n} ساعات`:`${n} ساعة`;
function left(mins){if(mins>=60){const h=Math.floor(mins/60),m=mins%60;return hrs(h)+(m>=30?' ونص':m>=15?' وربع':'')}return mins===1?'دقيقة':mins===2?'دقيقتين':mins<=10?`${mins} دقايق`:`${mins} دقيقة`}

/* الحالة في لحظة معيّنة: بيرجع نص التنبيه، أو null */
function status(d,cfg){
  cfg=cfg||CFG;if(!cfg)return null;
  const c=cairo(d,cfg.tz),h=dayHours(c,cfg);if(!h)return null;
  if(c.min<h.open)return {open:false,text:`المعرض بيفتح النهارده الساعة ${clock(h.open)}، وبيقفل الساعة ${clock(h.close)}.`};
  if(c.min>=h.close)return {open:false,text:`المعرض قفل النهارده الساعة ${clock(h.close)}.`};
  const rem=h.close-c.min;
  return {open:true,rem,close:h.close,min:c.min,text:`باقي ${left(rem)} والمعرض يقفل (الساعة ${clock(h.close)}).`};
}
function active(){return CFG&&(CFG.confirmed===true||preview)}

/* ---------- الشكل ---------- */
const st=document.createElement('style');st.textContent=`
#hrs-bar{position:fixed;z-index:32;inset-inline-start:62px;inset-inline-end:10px;bottom:calc(76px + env(safe-area-inset-bottom));margin:0 auto;max-width:420px;display:none;align-items:center;gap:8px;background:#1f2a2e;color:#fff;border-radius:14px;padding:9px 12px;font-size:14px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,.3)}
#hrs-bar.on{display:flex;animation:hrs-in .35s ease-out}
#hrs-bar.urgent{background:#c92a2a}
#hrs-bar #hrs-txt{flex:1}
#hrs-bar button{background:rgba(255,255,255,.18);color:#fff;border:0;border-radius:10px;min-width:36px;min-height:36px;font-size:16px;cursor:pointer}
#hrs-bar .pv{font-size:11px;opacity:.8;font-weight:400}
@keyframes hrs-in{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){#hrs-bar.on{animation:none}}
body.asst-open #hrs-bar{display:none}`;
document.head.appendChild(st);
const bar=document.createElement('div');bar.id='hrs-bar';bar.setAttribute('role','status');bar.setAttribute('aria-live','polite');
bar.innerHTML='<span aria-hidden="true">⏰</span><span id="hrs-txt"></span><button type="button" aria-label="اقفل التنبيه">✕</button>';
document.body.appendChild(bar);
bar.querySelector('button').onclick=()=>bar.classList.remove('on');
let hideT=0;
function show(s){
  const txt=s.text+(preview&&!CFG.confirmed?' (تجربة: المواعيد لسه مش رسمية)':'');
  bar.querySelector('#hrs-txt').textContent=txt;bar.classList.toggle('urgent',s.rem<=30);bar.classList.add('on');
  clearTimeout(hideT);hideT=setTimeout(()=>bar.classList.remove('on'),s.rem<=30?30000:15000);
}

/* ---------- المواعيد: رأس كل ساعة + قبل القفل بنص ساعة وربع ---------- */
const seen=new Set();
function tick(){
  if(!active()||document.hidden)return;
  const s=status(new Date());if(!s||!s.open)return;
  const m=s.min%60,due=(m===0&&s.rem>=60)||s.rem===30||s.rem===15;
  const key=cairo(new Date(),CFG.tz).date+'@'+s.min;
  if(due&&!seen.has(key)){seen.add(key);show(s)}
}
fetch('data/fair-hours.json').then(r=>r.ok?r.json():null).then(j=>{CFG=j;if(!active())return;
  tick();setInterval(tick,20000);
  // أول ما الصفحة تفتح وقت المعرض: تنبيه واحد بالوقت الباقي
  setTimeout(()=>{const s=status(new Date());if(s&&s.open)show(s)},4000);
}).catch(()=>{});

/* للمساعد («المعرض بيقفل امتى؟») وللاختبارات */
window.fairHoursText=()=>{if(!active())return '';const s=status(new Date());return s?s.text:''};
window.__fairHours={status,cairo,clock,left,setCfg:c=>{CFG=c}};
})();
