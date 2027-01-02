/* «اشتريته بكام؟»: لما الزائر يعلّم ✓ «اشتريته» في قائمتي، بتظهر نافذة اختيارية تسأله اشتراه من جناح أنهي دار وبكام.
   مفيش أي حاجة بتتبعت من الموقع نفسه: زرار «ابعت» بيفتح نموذج جوجل فورمز (بعد نافذة «هتخرج من الدليل») والخانات متملية،
   والزائر هو اللي بيدوس «إرسال» هناك. مفيش اسم ولا رقم ولا إيميل. الأسعار بتظهر على الموقع بس بعد المراجعة،
   من data/reader-prices.json: {"v":1,"r":[{"k":مفتاح الكتاب,"t":العنوان,"pub":اسم الدار زي publishers.json,"p":السعر بالجنيه,"d":"YYYY-MM-DD"}]}.
   بيتحمّل بعد budget.js (زرار [data-bought]) وبيغلّف groupCard. كل النصوص بتعدّي على esc(). */
(function(){
'use strict';
if(typeof store==='undefined'||typeof groupCard!=='function')return;
// لينك النموذج وأرقام الخانات (entry.<رقم>) من «الحصول على رابط معبأ مسبقًا» في جوجل فورمز. النافذة مابتظهرش للزوار لحد ما يتملوا كلهم.
const RP={form:'https://docs.google.com/forms/d/e/1FAIpQLSenWjLgFRa2kFmTTd7LAB58nYWXby9Znx-zWV0TvgvLlahY8w/viewform',e:{k:'entry.1887156556',t:'entry.905670872',a:'entry.1335523783',pub:'entry.1143687944',stand:'entry.143493954',p:'entry.373889364',d:'entry.1372419079'}};
const FORM_OK=/^https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]+\/viewform$/.test(RP.form)&&Object.values(RP.e).every(v=>/^entry\.\d+$/.test(v));
const PREVIEW=/[?&]rp=preview\b/.test(location.search);
const AR='٠١٢٣٤٥٦٧٨٩';
const num=v=>{const s=String(v||'').replace(/[٠-٩]/g,d=>AR.indexOf(d)).replace(/[٫,]/g,'.').replace(/[،\s]/g,'');return /^\d+(\.\d{1,2})?$/.test(s)?parseFloat(s):0};
const today=()=>{const d=new Date(Date.now()+2*36e5);return d.toISOString().slice(0,10)};   // تاريخ القاهرة تقريبًا (UTC+2)
const pubName=n=>{n=String(n||'').trim();if(!n)return null;const k=norm(n);const p=PUBS.find(x=>!x.zone&&(x.name===n||norm(x.name)===k));return p?p.name:null};
const standsOf=n=>PUBS.filter(x=>x.name===n&&!x.zone).map(x=>'قاعة '+x.hall+'، جناح '+x.stand);

/* ---------- ١) عرض أسعار القرّاء اللي اتراجعت ---------- */
let RPM=new Map();
const dFmt=d=>{const t=Date.parse(d);return isFinite(t)?new Date(t).toLocaleDateString('ar-EG',{day:'numeric',month:'long'}):''};
function rpLine(k){
  const L=RPM.get(k);if(!L||!L.length)return '';
  return L.slice(0,2).map(r=>{const st=standsOf(r.pub),dd=dFmt(r.d);
    return `<div class="rp-line">🧾 قارئ شارك إنه اشتراه من جناح ${esc(r.pub)}${st.length?'، '+esc(st.slice(0,2).join(' و'))+'،':''} بـ <b>${esc(fmt(r.p,'EGP'))}</b>${dd?' يوم '+esc(dd):''}. ده مش سعر رسمي، اتأكد من الجناح.</div>`}).join('')+
    (L.length>2?`<div class="sm">و${(L.length-2).toLocaleString('ar-EG')} مشاركة تانية من القرّاء</div>`:'');
}
const origCard=groupCard;
groupCard=function(g){const h=origCard.apply(this,arguments);try{const l=rpLine(g&&g[0]&&g[0]._k);return l?h.replace(/<\/div>$/,l+'</div>'):h}catch(_){return h}};
window.readerPriceLine=rpLine;
fetch('data/reader-prices.json').then(r=>r.ok?r.json():null).then(d=>{
  if(!d||!Array.isArray(d.r)||!d.r.length)return;const m=new Map();
  d.r.forEach(x=>{if(!x||!x.k||!(x.p>0)||!x.pub)return;if(!m.has(x.k))m.set(x.k,[]);m.get(x.k).push(x)});
  m.forEach(L=>L.sort((a,b)=>String(b.d).localeCompare(String(a.d))));RPM=m;
  try{if(typeof renderPrices==='function'&&document.querySelector('#v-prices:not([hidden]) .book'))renderPrices()}catch(_){}
}).catch(()=>{});

/* ---------- ٢) النافذة بعد «اشتريته» ---------- */
const css=document.createElement('style');
css.textContent='.rp-line{margin-top:8px;padding:8px 10px;border-radius:10px;background:var(--card);border:1px dashed var(--line);font-size:14px;line-height:1.6}'+
  '#rp-dlg select{width:100%;box-sizing:border-box;min-height:44px;padding:8px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:inherit}'+
  '#rp-dlg .rp-err{color:#c0392b;font-weight:700;min-height:1em;margin:4px 0}#rp-dlg .btns{display:flex;flex-direction:column;gap:8px;margin-top:10px}#rp-dlg .btn{width:100%}';
document.head.appendChild(css);
function el(t,cls,txt){const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
let dl=null;
function allPubsList(){if(dl)return dl;dl=el('datalist');dl.id='rp-pubs';[...new Set(PUBS.filter(p=>!p.zone&&p.name!=='Kids Area').map(p=>p.name))].sort((a,b)=>a.localeCompare(b,'ar')).forEach(n=>{const o=el('option');o.value=n;dl.appendChild(o)});document.body.appendChild(dl);return dl}
function openRP(k,opener){
  const w=(typeof wish!=='undefined'?wish:[]).find(x=>x.k===k);if(!w)return;
  const g=GROUPS.get(k);let cand=[];
  try{if(g){const fp=fairPubs(g),a=fp instanceof Map?[...fp.values()]:(fp||[]);cand=[...new Set(a.filter(p=>!p.zone).map(p=>p.name))]}}catch(_){}
  if(!cand.length&&window.extInfo){try{const ni=extInfo(k);if(ni&&ni.pubs)cand=[...new Set(ni.pubs.filter(p=>!p.zone).map(p=>p.name))]}catch(_){}}
  let d=$('rp-dlg');if(d)d.remove();
  d=el('dialog','tdlg');d.id='rp-dlg';d.setAttribute('aria-labelledby','rp-t');
  const h=el('h3',null,'🎉 مبروك الكتاب!');h.id='rp-t';h.style.margin='0 0 6px';
  const p=el('p','sm','تحب تقول لباقي القرّاء اشتريت «'+w.t+'» من جناح أنهي دار وبكام؟ بعد ما نراجع السعر بنعرضه تحت الكتاب عشان غيرك يستفيد. ده اختياري خالص.');
  // الدار
  const f1=el('label','tfield');f1.append(el('span',null,'اشتريته من جناح دار:'));
  const sel=el('select');sel.setAttribute('data-nokeep','');
  cand.forEach(n=>{const o=el('option',null,n+(standsOf(n).length?' – '+standsOf(n).slice(0,2).join(' و'):''));o.value=n;sel.appendChild(o)});
  const oth=el('option',null,'دار تانية…');oth.value='';sel.appendChild(oth);
  const other=el('input');other.type='text';other.autocomplete='off';other.placeholder='اكتب اسم الدار واختاره من القايمة';other.setAttribute('list',allPubsList().id);other.setAttribute('data-nokeep','');other.setAttribute('aria-label','اسم الدار اللي اشتريت منها');
  const f1b=el('label','tfield');f1b.append(el('span',null,'اسم الدار:'),other);f1b.hidden=!!cand.length;
  sel.onchange=()=>{f1b.hidden=!!sel.value;if(!sel.value)other.focus()};
  f1.append(sel);if(!cand.length)f1.hidden=true;
  // السعر
  const f2=el('label','tfield');const pr=el('input');pr.type='text';pr.inputMode='decimal';pr.autocomplete='off';pr.placeholder='مثلاً ٢٥٠';pr.setAttribute('data-nokeep','');
  f2.append(el('span',null,'دفعت كام؟ (بالجنيه)'),pr);
  const err=el('p','rp-err');err.setAttribute('role','alert');
  const note=el('p','sm','لما تدوس «ابعت» هيتفتح نموذج على جوجل فورمز والبيانات دي مكتوبة فيه، وإنت اللي بتدوس «إرسال» هناك. مش هنطلب اسمك ولا رقمك ولا إيميلك. جوجل بيشوف إنك فتحت النموذج زي أي موقع.');
  const box=el('div','btns');
  const send=el('button','btn','📨 ابعت السعر');send.type='button';
  const later=el('button','btn g','مش دلوقتي');later.type='button';later.onclick=()=>d.close();
  const never=el('button','btn g','ماتسألنيش تاني');never.type='button';never.onclick=()=>{store.set('rp_never',1);d.close();toast('تمام، مش هنسألك تاني')};
  if(!FORM_OK){send.disabled=true;send.textContent='📨 ابعت السعر (لسه بيتجهّز)'}
  send.onclick=()=>{
    const pn=sel.value?sel.value:pubName(other.value),v=num(pr.value);err.textContent='';
    if(!pn){err.textContent='اختار اسم الدار من القايمة.';(f1b.hidden?sel:other).focus();return}
    if(!(v>=1&&v<=20000)){err.textContent='اكتب السعر بالأرقام بس، مثلاً ٢٥٠.';pr.focus();return}
    if(!FORM_OK)return;
    const u=new URL(RP.form);u.searchParams.set('usp','pp_url');
    const vals={k:k,t:w.t||'',a:w.a||'',pub:pn,stand:standsOf(pn).join(' و'),p:String(v),d:today()};
    Object.entries(RP.e).forEach(([f,id])=>u.searchParams.set(id,String(vals[f]).slice(0,300)));
    const sent=store.get('rp_sent',[]);if(Array.isArray(sent)&&!sent.includes(k)){sent.push(k);store.set('rp_sent',sent)}
    d.close();
    const a=el('button');a.hidden=true;a.dataset.leave=u.toString();document.body.appendChild(a);a.click();a.remove();   // نفس نافذة «هتخرج من الدليل»
  };
  box.append(send,later,never);
  d.append(h,p,f1,f1b,f2,err,note,box);document.body.appendChild(d);
  d.addEventListener('close',()=>{setTimeout(()=>{if(opener&&opener.isConnected){try{opener.focus()}catch(_){}}else{const nb=document.querySelector('[data-bought="'+(window.CSS&&CSS.escape?CSS.escape(k):k)+'"]');if(nb)try{nb.focus()}catch(_){}}},0)});
  try{d.showModal()}catch(_){return}
  setTimeout(()=>{try{(cand.length?pr:other).focus()}catch(_){}},80);
}
window.openReaderPrice=openRP;
// بعد ما budget.js يعلّم الكتاب «اشتريته» (الـlistener بتاعه قبلنا)
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-bought]');if(!b)return;
  if(!FORM_OK&&!PREVIEW)return;
  if(store.get('rp_never',0))return;
  const k=b.dataset.bought,bought=store.get('bought',[]);if(!Array.isArray(bought)||!bought.includes(k))return;   // لو كان بيلغي العلامة
  const sent=store.get('rp_sent',[]);if(Array.isArray(sent)&&sent.includes(k))return;
  setTimeout(()=>openRP(k,null),350);   // بعد ما القايمة تترسم تاني والرسالة الصغيرة تظهر
});
})();
