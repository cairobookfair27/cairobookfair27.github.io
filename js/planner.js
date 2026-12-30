/* مخطط الزيارة الذكي: أقصر مسار ماشي بين الأجنحة، وقت ومسافة تقديرية، ميزانية وقت، طباعة، وكتب «كتبي» في كل محطة.
   بيتحمّل بعد app.js وبيستخدم دوالّه (tourOrdered وstandCenter وmPerPx وdoorsOf...). */
(function(){
const PL=Object.assign({dwell:5,budget:0,startHall:0},store.get('plan',{}));
const keep=()=>store.set('plan',{dwell:PL.dwell,budget:PL.budget,startHall:PL.startHall});
const WALK=50;        // متر في الدقيقة وسط زحمة المعرض
const HALL_MOVE=6;    // دقايق بين قاعتين
const nf=n=>Number(n).toLocaleString('ar-EG');
const man=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);   // الممرات شبكية، فالمسافة بالـManhattan أقرب للواقع
const pathLen=(s,pts)=>{let d=0,c=s;for(const q of pts){d+=man(c,q);c=q}return d};
function fmtMin(m){m=Math.round(m);const h=Math.floor(m/60),r=m%60;return (h?nf(h)+' ساعة':'')+(h&&r?' و':'')+((r||!h)?nf(r)+' دقيقة':'')}

// أحسن ترتيب جوه قاعة واحدة: أقرب جار + تحسين 2-opt، وبنجرّب كل باب كبداية وناخد الأقصر
function orderHall(h,ps){
  const items=ps.map(p=>({p,c:standCenter(h,p.stand)||[0,0]}));
  let starts=doorsOf(h,['entrance','door']).map(d=>[d.x,d.y]);
  if(!starts.length){const [vx,vy,vw,vh]=HALLS.vb[h];starts=[[vx+vw/2,vy+vh]]}
  let best=null;
  for(const s of starts){
    let left=items.slice(),cur=s,seq=[];
    while(left.length){let bi=0,bd=1e18;left.forEach((it,i)=>{const d=man(cur,it.c);if(d<bd){bd=d;bi=i}});const it=left.splice(bi,1)[0];seq.push(it);cur=it.c}
    let improved=true,guard=0;
    while(improved&&guard++<60){
      improved=false;
      for(let i=0;i<seq.length-1;i++)for(let j=i+1;j<seq.length;j++){
        const cand=seq.slice(0,i).concat(seq.slice(i,j+1).reverse(),seq.slice(j+1));
        if(pathLen(s,cand.map(x=>x.c))<pathLen(s,seq.map(x=>x.c))-1e-6){seq=cand;improved=true}
      }
    }
    const L=pathLen(s,seq.map(x=>x.c));
    if(!best||L<best.L)best={L,seq,s};
  }
  const k=mPerPx(h),legs=[];let c=best.s;
  for(const it of best.seq){legs.push(man(c,it.c)*k);c=it.c}
  return {seq:best.seq.map(x=>x.p),legs,meters:best.L*k};
}

let _ck='',_cv=null;
function plan(){
  const key=tour.join(',')+'|'+PL.startHall+'|'+PL.dwell;
  if(key===_ck&&_cv)return _cv;
  const ps=tour.map(id=>BYID[id]).filter(Boolean);
  let hs=[...new Set(ps.map(p=>p.hall))].sort((a,b)=>a-b);
  const si=hs.indexOf(PL.startHall); if(si>0)hs=hs.slice(si).concat(hs.slice(0,si));
  const order=[],halls=[];let t=0,meters=0,n=0;
  hs.forEach((h,hi)=>{
    const r=orderHall(h,ps.filter(p=>p.hall===h));
    if(hi)t+=HALL_MOVE;
    r.seq.forEach((p,i)=>{t+=r.legs[i]/WALK;n++;order.push({p,i:n,eta:Math.round(t)});t+=PL.dwell});
    halls.push({h,stops:r.seq.length,meters:Math.round(r.meters)});meters+=r.meters;
  });
  const walk=meters/WALK,dwell=n*PL.dwell,move=Math.max(0,hs.length-1)*HALL_MOVE;
  _ck=key;_cv={order,halls,st:{n,meters:Math.round(meters),walk:Math.round(walk),dwell,move,total:Math.round(walk+dwell+move),nh:hs.length}};
  return _cv;
}
window.planOrder=()=>plan().order.map(({p,i})=>({p,i}));

// كتب قايمتك اللي ممكن تلاقيها عند الدار دي
function wishAt(p){
  if(!wish.length||!booksReady)return [];
  const out=[];for(const w of wish){const g=GROUPS.get(w.k);if(g&&fairPubs(g).some(x=>x.id===p.id))out.push(w.t)}
  return out;
}
window.stopInfoHTML=function(p){
  const it=plan().order.find(x=>x.p.id===p.id),w=wishAt(p);
  return (it?`<div class="sm">⏱️ توصل بعد حوالي ${fmtMin(it.eta)} من أول الجولة</div>`:'')+
    (w.length?`<div class="sm">📒 من قايمتك: ${w.slice(0,3).map(esc).join('، ')}${w.length>3?' +'+nf(w.length-3):''}</div>`:'');
};

// قيمة الدار عند صاحب الجولة (لما نقصّ الجولة على وقته): كتب قايمته الأول، وبعدها مجالاته، وبعدها المساحة
function value(p){return wishAt(p).length*100+(p.tags.some(t=>interests.includes(t))?30:0)+Math.min(p.area||0,200)/10}
function trim(){
  const b=PL.budget*60;if(!b)return 0;let removed=0;
  while(tour.length>1&&plan().st.total>b){
    let worst=null,wv=1e18;tour.forEach(id=>{const p=BYID[id];if(!p)return;const v=value(p);if(v<wv){wv=v;worst=id}});
    tour=tour.filter(x=>x!==worst);removed++;_ck='';
  }
  return removed;
}

window.renderPlan=function(){
  let el=$('plan-card');
  if(!el){el=document.createElement('div');el.id='plan-card';const l=$('tour-list');l.parentNode.insertBefore(el,l)}
  if(!tour.length){el.innerHTML='';return}
  if(wish.length&&!booksReady&&!renderPlan._l){renderPlan._l=1;ensureBooks().then(()=>{renderPlan._l=0;if(curView==='tour')renderTour()})}
  const pl=plan(),s=pl.st,over=PL.budget&&s.total>PL.budget*60;
  const opt=(v,cur,txt)=>`<option value="${v}"${v==cur?' selected':''}>${txt}</option>`;
  const hallsIn=pl.halls.map(x=>x.h);
  el.innerHTML=`<div class="plan"><h4>🧭 خطتك الذكية</h4>
  <div class="pgrid"><div><b>${nf(s.n)}</b><span>محطة</span></div><div><b>${nf(s.nh)}</b><span>قاعة</span></div><div><b>${nf(s.meters)}</b><span>متر مشي</span></div><div><b>${fmtMin(s.total)}</b><span>الوقت المتوقع</span></div></div>
  <p class="sm" style="margin:6px 0">مشي ${fmtMin(s.walk)} + وقوف ${fmtMin(s.dwell)}${s.move?` + انتقال بين القاعات ${fmtMin(s.move)}`:''}. الأرقام تقريبية، والمسار مترتّب أوتوماتيك من أقصر طريق.</p>
  <div class="prow"><label>الوقت عند كل دار <select id="pl-dwell">${[3,5,10,15].map(v=>opt(v,PL.dwell,nf(v)+' دقيقة')).join('')}</select></label>
  <label>وقتي المتاح <select id="pl-budget">${opt(0,PL.budget,'مفتوح')}${[1,2,3,4,6].map(v=>opt(v,PL.budget,nf(v)+(v<3?' ساعة':' ساعات'))).join('')}</select></label>
  ${hallsIn.length>1?`<label>أبدأ من قاعة <select id="pl-start">${opt(0,PL.startHall,'تلقائي')}${hallsIn.map(h=>opt(h,PL.startHall,nf(h))).join('')}</select></label>`:''}</div>
  ${over?`<div class="pwarn" role="alert">⚠️ جولتك أطول من وقتك بحوالي ${fmtMin(s.total-PL.budget*60)}. <button class="ic" id="pl-trim">✂️ قصّها على وقتي</button></div>`:''}
  <div class="btns" style="margin-top:8px"><button class="btn g" id="pl-print">🖨️ اطبع الخطة / PDF</button></div></div>`;
};
document.addEventListener('change',e=>{
  const t=e.target;if(!t.closest||!t.closest('#plan-card'))return;
  if(t.id==='pl-dwell')PL.dwell=+t.value;else if(t.id==='pl-budget')PL.budget=+t.value;else if(t.id==='pl-start')PL.startHall=+t.value;else return;
  keep();_ck='';renderTour();
});
document.addEventListener('click',e=>{
  if(e.target.closest('#pl-trim')){
    const before=tour.length,saved=tour.slice();
    const n=trim();
    if(!n){toast('الجولة جوه وقتك');return}
    if(!confirm(`هتتشال ${nf(n)} دار الأقل أهمية بالنسبة لك (من ${nf(before)}) عشان الجولة تناسب وقتك. نكمّل؟`)){tour=saved;_ck='';return}
    saveTour();renderTour();toast('الجولة اتقصّت ✓');
  }
  if(e.target.closest('#pl-print'))printPlan();
});

// نسخة للطباعة أو حفظ PDF من المتصفح (Ctrl+P أو «مشاركة > طباعة» في الموبايل)
function printPlan(){
  const pl=plan(),s=pl.st,o=tourOrdered();if(!o.length){toast('الجولة فاضية');return}
  let box=$('printplan');if(!box){box=document.createElement('div');box.id='printplan';document.body.appendChild(box)}
  let h=`<h1>🧭 خطة زيارتي · معرض القاهرة الدولي للكتاب 2027</h1><p>${nf(s.n)} محطة في ${nf(s.nh)} قاعة · مشي حوالي ${nf(s.meters)} متر · الوقت المتوقع ${fmtMin(s.total)}</p>`;
  let lh=0;
  o.forEach(({p,i},idx)=>{
    if(p.hall!==lh){if(lh)h+='</ol>';h+=`<h2>قاعة ${nf(p.hall)}</h2><ol>`;lh=p.hall}
    const w=wishAt(p);
    h+=`<li value="${i}"><b>☐ ${esc(p.name)}</b> · جناح <bdi dir="ltr">${esc(p.stand)}</bdi>${p.area?' · '+nf(p.area)+' م²':''}<div class="pd">${stepDirections(o,idx)}</div>${w.length?`<div class="pd">📒 ${w.map(esc).join('، ')}</div>`:''}</li>`;
  });
  box.innerHTML=h+'</ol><p class="pd">الدليل غير رسمي: cairobookfair27.github.io</p>';
  setTimeout(()=>window.print(),50);
}
// لو البيانات وصلت وصفحة الجولة اتعرضت قبل ما الملف ده يخلّص تحميل، نعيد رسمها عشان الخطة تظهر
try{if(typeof HALLS!=='undefined'&&HALLS&&curView==='tour')renderTour()}catch(_){}
})();
