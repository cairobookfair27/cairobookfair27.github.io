/* الميزة 5: طباعة / حفظ PDF و«صورة للمشاركة» لجولتي وقائمتي.
   ملف مستقل بيتحمّل بعد app.js وبيستخدم: tourOrdered, standCenter, mPerPx, nearestDoor, wish, GROUPS, best, fairPubs, fmt, storeOf, ensureBooks, esc, toast. */
(function(){
'use strict';
const nf=n=>Number(n).toLocaleString('ar-EG');
const SITE=()=>location.origin+location.pathname.replace(/[^/]*$/,'');
const NOTE_P='حسب الأسعار المنقولة وقابلة للتغيّر';
const DISC='هذا الموقع غير رسمي وغير حكومي';
const todayTxt=()=>new Date().toLocaleDateString('ar-EG',{year:'numeric',month:'long',day:'numeric'});

// ---- CSS (طباعة + أزرار) ----
const st=document.createElement('style');
st.textContent=`
.cbp-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.cbp-btns .btn{min-height:44px;min-width:44px;justify-content:center}
#cb-print{display:none}
@media print{
 @page{size:A4;margin:14mm}
 body.cbp>*:not(#cb-print){display:none!important}
 body.cbp #cb-print{display:block!important;direction:rtl;color:#000;background:#fff;font:13px/1.7 Tahoma,Arial,sans-serif}
 #cb-print h1{font-size:20px;margin:0 0 4px}
 #cb-print h2{font-size:15px;margin:0;padding:4px 6px;background:#eee;border:1px solid #000}
 #cb-print table{width:100%;border-collapse:collapse;margin:0 0 12px;break-inside:auto}
 #cb-print th,#cb-print td{border:1px solid #000;padding:4px 6px;text-align:right;vertical-align:top}
 #cb-print th{background:#ddd}
 #cb-print tr{break-inside:avoid}
 #cb-print .n{font-size:12px}
 #cb-print footer{margin-top:14px;border-top:2px solid #000;padding-top:6px;font-size:12px}
}`;
document.head.appendChild(st);

// ---- بيانات الجولة (مع مسافة مشي تقريبية بنفس منطق الخريطة) ----
function tourRows(){
  const o=tourOrdered(),out=[];let prev=null;
  for(const {p,i} of o){
    let m=null;
    try{
      const c=standCenter(p.hall,p.stand);
      if(c){
        let from=null;
        if(prev&&prev.hall===p.hall){from=standCenter(prev.hall,prev.stand)}
        else{const d=nearestDoor(p.hall,c);if(d)from=[d.x,d.y]}
        if(from){const k=mPerPx(p.hall);m=Math.max(5,Math.round((Math.abs(c[0]-from[0])+Math.abs(c[1]-from[1]))*k/5)*5)}
      }
    }catch(_){}
    out.push({i,p,m,first:!prev||prev.hall!==p.hall});prev=p;
  }
  return out;
}
const walkTxt=r=>r.m==null?'—':(r.first?'من الباب: ':'من اللي قبله: ')+'حوالي '+nf(r.m)+' م';
function wishRows(){
  return wish.map((w,idx)=>{
    const g=GROUPS.get(w.k);let a='',price='غير متاح دلوقتي',store='—';
    if(g){const b=best(g);a=g[0].a||'';price=fmt(b.p,b.c);store=storeOf(b.s).name}
    return {n:idx+1,t:w.t,a,price,store};
  });
}
async function wishReady(){ if(wish.length&&typeof ensureBooks==='function'){try{await ensureBooks()}catch(_){}} }

// ---- طباعة ----
function footerHTML(){return `<footer><div>الموقع: <bdi dir="ltr">${esc(SITE())}</bdi></div><div>تاريخ الطباعة: ${esc(todayTxt())}</div><div>${DISC}</div></footer>`}
function doPrint(html){
  let box=document.getElementById('cb-print');
  if(!box){box=document.createElement('div');box.id='cb-print';box.setAttribute('dir','rtl');document.body.appendChild(box)}
  box.innerHTML=html+footerHTML();document.body.classList.add('cbp');
  const done=()=>{document.body.classList.remove('cbp');box.innerHTML='';removeEventListener('afterprint',done)};
  addEventListener('afterprint',done);
  setTimeout(()=>window.print(),60);
}
function printTour(){
  const rows=tourRows();if(!rows.length){toast('الجولة فاضية');return}
  let h=`<h1>🧭 جولتي · معرض القاهرة الدولي للكتاب 2027</h1><p class="n">${nf(rows.length)} محطة. المسافات تقريبية من الخريطة.</p>`,open=false,lh=0;
  for(const r of rows){
    if(r.p.hall!==lh){if(open)h+='</tbody></table>';lh=r.p.hall;h+=`<h2>قاعة ${nf(lh)}</h2><table><thead><tr><th>المحطة</th><th>الدار</th><th>القاعة</th><th>الجناح</th><th>المشي</th></tr></thead><tbody>`;open=true}
    h+=`<tr><td>${nf(r.i)}</td><td>${esc(r.p.name)}</td><td>${nf(r.p.hall)}</td><td><bdi dir="ltr">${esc(r.p.stand)}</bdi></td><td>${walkTxt(r)}</td></tr>`;
  }
  doPrint(h+'</tbody></table>');
}
async function printWish(){
  if(!wish.length){toast('القايمة فاضية');return}
  await wishReady();const rows=wishRows();
  let h=`<h1>📒 قائمتي · معرض القاهرة الدولي للكتاب 2027</h1><p class="n">${nf(rows.length)} كتاب. الأسعار ${NOTE_P}.</p><table><thead><tr><th>#</th><th>الكتاب</th><th>المؤلف</th><th>أقل سعر مُعلن</th><th>المتجر</th></tr></thead><tbody>`;
  for(const r of rows)h+=`<tr><td>${nf(r.n)}</td><td>${esc(r.t)}</td><td>${esc(r.a)}</td><td>${esc(r.price)}</td><td>${esc(r.store)}</td></tr>`;
  doPrint(h+`</tbody></table><p class="n">أقل سعر: ${NOTE_P}.</p>`);
}

// ---- صورة للمشاركة (canvas) ----
const FONT='"Noto Naskh Arabic","Noto Sans Arabic",Tahoma,Arial,sans-serif';
function wrap(ctx,text,maxW){
  const words=String(text).split(/\s+/),lines=[];let cur='';
  for(const w of words){const t=cur?cur+' '+w:w;if(cur&&ctx.measureText(t).width>maxW){lines.push(cur);cur=w}else cur=t}
  if(cur)lines.push(cur);return lines.length?lines:[''];
}
function drawCard(title,sub,blocks,note){
  // blocks: [{head?:string, items:[{t:string,s?:string}]}]
  const W=1080,PAD=48,IW=W-PAD*2,MAXITEMS=40;
  const c=document.createElement('canvas'),x=c.getContext('2d');
  const setF=(sz,bold)=>{x.font=(bold?'bold ':'')+sz+'px '+FONT;x.direction='rtl';x.textAlign='right';x.textBaseline='alphabetic'};
  // مرحلة القياس
  c.width=W;c.height=10;let y=0,ops=[];
  const add=(txt,sz,bold,color,lh,indent=0,bg)=>{setF(sz,bold);const ls=wrap(x,txt,IW-indent);for(const l of ls){y+=lh;ops.push({l,sz,bold,color,y,indent,bg})}};
  y=PAD;add(title,44,true,'#0d7a8c',64);add(sub,28,false,'#333',44);y+=10;
  let count=0,more=0;
  for(const b of blocks){
    if(b.head){y+=14;add(b.head,32,true,'#000',50)}
    for(const it of b.items){
      if(count>=MAXITEMS){more++;continue}count++;
      add(it.t,30,true,'#111',46,0);if(it.s)add(it.s,25,false,'#444',38,0);y+=8;
    }
  }
  if(more)add('+ '+nf(more)+' كمان في الموقع',26,false,'#333',42);
  y+=14;const lineY=y;y+=10;
  add(note,24,false,'#333',38);add('الموقع: \u2066'+SITE()+'\u2069',24,false,'#000',36);add('تاريخ الإنشاء: '+todayTxt(),24,false,'#000',36);add(DISC,26,true,'#000',42);
  const H=y+PAD;
  c.width=W;c.height=H;
  x.fillStyle='#fff';x.fillRect(0,0,W,H);
  x.fillStyle='#0d7a8c';x.fillRect(0,0,W,12);
  x.fillStyle='#000';x.fillRect(PAD,lineY,IW,2);
  for(const o of ops){setF(o.sz,o.bold);x.fillStyle=o.color;x.fillText(o.l,W-PAD-o.indent,o.y)}
  return c;
}
async function shareImage(kind){
  let canvas;
  if(kind==='tour'){
    const rows=tourRows();if(!rows.length){toast('الجولة فاضية');return}
    const blocks=[];let lh=0,cur=null;
    for(const r of rows){if(r.p.hall!==lh){lh=r.p.hall;cur={head:'قاعة '+nf(lh),items:[]};blocks.push(cur)}
      cur.items.push({t:nf(r.i)+'. '+r.p.name,s:'الجناح '+r.p.stand+(r.m!=null?' · '+walkTxt(r):'')})}
    canvas=drawCard('🧭 جولتي في معرض القاهرة للكتاب 2027',nf(rows.length)+' محطة. المسافات تقريبية.',blocks,'المسافات تقريبية من الخريطة.');
  }else{
    if(!wish.length){toast('القايمة فاضية');return}
    await wishReady();const rows=wishRows();
    canvas=drawCard('📒 قائمتي في معرض القاهرة للكتاب 2027',nf(rows.length)+' كتاب.',[{items:rows.map(r=>({t:nf(r.n)+'. '+r.t+(r.a?' — '+r.a:''),s:r.price+(r.store!=='—'?' · '+r.store:'')}))}],'أقل سعر: '+NOTE_P+'.');
  }
  const blob=await new Promise(res=>canvas.toBlob(res,'image/png'));
  if(!blob){toast('مقدرتش أعمل الصورة');return}
  const file=new File([blob],kind==='tour'?'my-tour-cibf27.png':'my-list-cibf27.png',{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:kind==='tour'?'جولتي':'قائمتي'});return}catch(e){if(e&&e.name==='AbortError')return}
  }
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);toast('الصورة اتحمّلت على جهازك ✓');
}

// ---- الأزرار ----
const btnsHTML=k=>`<button class="btn g" data-cbp="print-${k}" aria-label="اطبع أو احفظ ${k==='tour'?'الجولة':'القايمة'} كملف PDF">🖨️ اطبع أو احفظ PDF</button><button class="btn g" data-cbp="img-${k}" aria-label="اعمل صورة للمشاركة لـ${k==='tour'?'الجولة':'القايمة'}">📤 صورة للمشاركة</button>`;
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-cbp]');if(!b)return;
  const [a,k]=b.dataset.cbp.split('-');
  (a==='print'?(k==='tour'?printTour:printWish):()=>shareImage(k))();
});
function inject(){
  const t=document.getElementById('tour-share');
  if(t&&!document.getElementById('cbp-tour')){const d=document.createElement('div');d.className='cbp-btns';d.id='cbp-tour';d.innerHTML=btnsHTML('tour');t.closest('.btns').insertAdjacentElement('afterend',d)}
  const w=document.getElementById('wishshare');
  if(w&&!document.getElementById('cbp-wish')){const d=document.createElement('div');d.className='cbp-btns';d.id='cbp-wish';d.innerHTML=btnsHTML('wish');w.closest('.btns').insertAdjacentElement('afterend',d)}
}
inject();
new MutationObserver(inject).observe(document.body,{childList:true,subtree:true});
window.cbPrint={printTour,printWish,shareImage};
})();
