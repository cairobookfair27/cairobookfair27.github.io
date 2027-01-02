/* 👥 عدّاد الزوار (طلب عمر 2-1-2027): «زار الدليل» (كل الأجهزة اللي فتحته) و«فاتحينه دلوقتي».
   العدّ بالجهاز مش بالـIP: كود عشوائي (32 حرف hex) بيتعمل مرة على الموبايل في localStorage، ومالوش أي علاقة بالشخص.
   العدّاد على Cloudflare Worker بتاعنا (counter/worker.js)، ومابيحفظش IP ولا أي بيانات عن الجهاز.
   لو المتصفح طالب عدم التتبع (Global Privacy Control أو Do Not Track) مابنبعتش الكود، وبنعرض الأرقام بس.
   الإشارة بتتبعت أول ما الصفحة تتفتح، وبعدين كل دقيقة والصفحة قدام الزائر بس (مش في الخلفية). */
(function(){
'use strict';
// لينك العدّاد بعد نشره (counter.yml). طول ما هو فاضي الميزة مقفولة. ولازم الدومين يتضاف لـconnect-src في CSP بتاع index.html
const URL_='https://cibf27-counter.omarusama69.workers.dev';
if(!URL_||!/^https:\/\//.test(URL_))return;
if(navigator.webdriver)return;   // المتصفحات الآلية (زي اختبارات الموقع) مابتتعدّش
const box=document.getElementById('visits');
const noTrack=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
function vid(){
  try{let v=localStorage.getItem('cibf27_vid');if(v&&/^[0-9a-f]{32}$/.test(v))return v;
    const a=new Uint8Array(16);crypto.getRandomValues(a);v=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem('cibf27_vid',v);return v}catch(_){return null}
}
const n=x=>Number(x||0).toLocaleString('ar-EG');
function show(d){
  if(!box||!d||typeof d.total!=='number')return;
  box.textContent='';
  const a=document.createElement('span');a.textContent='👥 زار الدليل ';const b=document.createElement('b');b.textContent=n(d.total);
  const c=document.createElement('span');c.textContent=' جهاز، وفاتحينه دلوقتي ';const e=document.createElement('b');e.textContent=n(Math.max(1,d.live||0));
  box.append(a,b,c,e);box.hidden=false;
}
let busy=false;
async function ping(){
  if(busy||!navigator.onLine||document.visibilityState!=='visible')return;busy=true;
  try{
    const id=noTrack?null:vid();
    const r=id?await fetch(URL_+'/hit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id}),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true})
              :await fetch(URL_+'/stats',{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
    if(r.ok)show(await r.json());
  }catch(_){}finally{busy=false}
}
const start=()=>{ping();setInterval(ping,60000)};
if(document.readyState==='complete')setTimeout(start,800);else addEventListener('load',()=>setTimeout(start,800));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')ping()});
addEventListener('online',ping);
})();
