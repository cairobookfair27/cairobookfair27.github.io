/* 🧭 وصّلني: طريق حقيقي في الممرات لحد الجناح، من أقرب باب أو من جناح إنت واقف عنده.
   الحساب كله على الموبايل من بيانات الخرايط (halls.json)، من غير أي مكتبة أو خدمة برا الموقع.
   الطريقة: القاعة بتتقسم لشبكة مربعات (G وحدة)، والأجنحة حواجز، وأقصر طريق بـDijkstra،
   وبعدين الخط بيتبسّط لشوية خطوط مستقيمة. الشبكة والطرق بتتحفظ في الذاكرة بعد أول حساب. */
(function(){
'use strict';
const G=4,GR={},PC=new Map();
let WAY=null;   // {h,to,from}  from: null (أقرب باب) | 'd<رقم>' | رمز جناح
const $=id=>document.getElementById(id);
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CODE=/^[A-Z]\d{1,3}$/;

function inPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
function grid(h){
  if(GR[h])return GR[h];
  const [fx,fy,fw,fh]=HALLS.vb[h],W=Math.ceil(fw/G),R=Math.ceil(fh/G),N=W*R;
  const own=new Int16Array(N).fill(-1),codes=[],O=[[0,0],[-1.7,-1.7],[1.7,-1.7],[-1.7,1.7],[1.7,1.7]];
  for(const code in HALLS.stands[h]){const ci=codes.push(code)-1;
    for(const P of HALLS.stands[h][code]){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of P){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
      const i0=Math.max(0,Math.floor((x0-fx-2)/G)),i1=Math.min(W-1,Math.floor((x1-fx+2)/G)),j0=Math.max(0,Math.floor((y0-fy-2)/G)),j1=Math.min(R-1,Math.floor((y1-fy+2)/G));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*W+i;if(own[k]>=0)continue;const cx=fx+(i+.5)*G,cy=fy+(j+.5)*G;
        for(const [ox,oy] of O)if(inPoly(cx+ox,cy+oy,P)){own[k]=ci;break}}}}
  const near=new Uint8Array(N);   // خانة لازقة في جناح = أغلى شوية، عشان الطريق يمشي في نص الممر
  for(let j=0;j<R;j++)for(let i=0;i<W;i++){const k=j*W+i;if(own[k]>=0)continue;
    for(let dj=-1;dj<=1&&!near[k];dj++)for(let di=-1;di<=1;di++){const a=i+di,b=j+dj;if(a<0||b<0||a>=W||b>=R||own[b*W+a]>=0){near[k]=1;break}}}
  return GR[h]={fx,fy,W,R,own,codes,near,ci:Object.fromEntries(codes.map((c,i)=>[c,i]))};
}
const cellPt=(g,k)=>[g.fx+(k%g.W+.5)*G,g.fy+(Math.floor(k/g.W)+.5)*G];
function around(g,code){   // الخانات الفاضية اللي لازقة في الجناح
  const ci=g.ci[code],out=[];if(ci==null)return out;
  for(let r=1;r<=3&&!out.length;r++)for(let k=0;k<g.own.length;k++){if(g.own[k]>=0)continue;const i=k%g.W,j=(k-i)/g.W;let hit=false;
    for(let dj=-r;dj<=r&&!hit;dj++)for(let di=-r;di<=r;di++){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<g.W&&b<g.R&&g.own[b*g.W+a]===ci){hit=true;break}}
    if(hit)out.push(k)}
  return out;
}
function nearestFree(g,[x,y]){
  let i=Math.min(g.W-1,Math.max(0,Math.floor((x-g.fx)/G))),j=Math.min(g.R-1,Math.max(0,Math.floor((y-g.fy)/G)));
  for(let r=0;r<40;r++){let b=-1,bd=1e9;for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){if(Math.max(Math.abs(di),Math.abs(dj))!==r)continue;const a=i+di,c=j+dj;if(a<0||c<0||a>=g.W||c>=g.R)continue;const k=c*g.W+a;if(g.own[k]<0){const d=di*di+dj*dj;if(d<bd){bd=d;b=k}}}if(b>=0)return b}
  return -1;
}
function dijkstra(g,src,goal){
  const N=g.own.length,D=new Float64Array(N).fill(Infinity),P=new Int32Array(N).fill(-1),isG=new Uint8Array(N);goal.forEach(k=>isG[k]=1);
  const hk=[],hd=[];const push=(k,d)=>{hk.push(k);hd.push(d);let i=hk.length-1;while(i){const p=(i-1)>>1;if(hd[p]<=hd[i])break;[hk[p],hk[i]]=[hk[i],hk[p]];[hd[p],hd[i]]=[hd[i],hd[p]];i=p}};
  const pop=()=>{const k=hk[0],d=hd[0],lk=hk.pop(),ld=hd.pop();if(hk.length){hk[0]=lk;hd[0]=ld;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hk.length&&hd[l]<hd[m])m=l;if(r<hk.length&&hd[r]<hd[m])m=r;if(m===i)break;[hk[m],hk[i]]=[hk[i],hk[m]];[hd[m],hd[i]]=[hd[i],hd[m]];i=m}}return[k,d]};
  src.forEach(k=>{D[k]=0;push(k,0)});
  const NB=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
  while(hk.length){const [k,d]=pop();if(d>D[k])continue;if(isG[k]){const path=[];for(let c=k;c>=0;c=P[c])path.push(c);return path.reverse()}
    const i=k%g.W,j=(k-i)/g.W;
    for(const [di,dj,w] of NB){const a=i+di,b=j+dj;if(a<0||b<0||a>=g.W||b>=g.R)continue;const n=b*g.W+a;if(g.own[n]>=0)continue;
      if(di&&dj&&(g.own[j*g.W+a]>=0||g.own[b*g.W+i]>=0))continue;   // مانقصّش ركن جناح
      const nd=d+w*(g.near[n]?1.8:1);if(nd<D[n]){D[n]=nd;P[n]=k;push(n,nd)}}}
  return null;
}
function clear(g,a,b){   // الخط المستقيم بين نقطتين مابيعدّيش على جناح
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(G/2));
  for(let s=1;s<n;s++){const x=a[0]+(b[0]-a[0])*s/n,y=a[1]+(b[1]-a[1])*s/n,i=Math.floor((x-g.fx)/G),j=Math.floor((y-g.fy)/G);if(i<0||j<0||i>=g.W||j>=g.R||g.own[j*g.W+i]>=0)return false}
  return true;
}
function simplify(g,pts){
  if(pts.length<3)return pts;const out=[pts[0]];let i=0;
  while(i<pts.length-1){let j=i+1;while(j+1<pts.length&&clear(g,pts[i],pts[j+1]))j++;out.push(pts[j]);i=j}
  return out;
}
/* الطريق: from = {pt:[x,y]} أو {code}. النتيجة نقط على الخريطة، أو null لو مفيش طريق */
function path(h,from,to){
  const key=h+'|'+(from.code||from.pt.join(','))+'|'+to;if(PC.has(key))return PC.get(key);
  const g=grid(h),goal=around(g,to);let src;
  if(from.code)src=around(g,from.code);else{const k=nearestFree(g,from.pt);src=k>=0?[k]:[]}
  let res=null;
  if(goal.length&&src.length){const c=dijkstra(g,src,goal);if(c){let pts=c.map(k=>cellPt(g,k));if(from.pt)pts.unshift(from.pt);res=simplify(g,pts)}}
  if(PC.size>300)PC.clear();PC.set(key,res);return res;
}
window.wayPath=path;

/* ---------- الكلام ---------- */
const meters=(h,a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])*mPerPx(h);
const rm=m=>Math.max(5,Math.round(m/5)*5);
const INW={bottom:[0,-1],top:[0,1],left:[1,0],right:[-1,0]};
function turn(u,v){const c=u[0]*v[1]-u[1]*v[0],d=u[0]*v[0]+u[1]*v[1],a=Math.abs(Math.atan2(c,d))*180/Math.PI;return{a,side:c>0?'يمين':'شمال'}}
const dir=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return[x/l,y/l]};
function merge(h,pts){   // نلم الخطوط اللي اتجاهها قريب (أقل من ٢٥ درجة) ونشيل القصيرة أوي
  const out=[pts[0]];
  for(let i=1;i<pts.length-1;i++){const a=out[out.length-1],b=pts[i],c=pts[i+1];if(turn(dir(a,b),dir(b,c)).a<25||meters(h,a,b)<3)continue;out.push(b)}
  out.push(pts[pts.length-1]);return out;
}
function landmark(h,pt,skip){   // أقرب جناح للنقطة دي
  let best=null,bd=1e9;for(const c in HALLS.stands[h]){if(c===skip)continue;const s=standCenter(h,c);if(!s)continue;const d=Math.hypot(s[0]-pt[0],s[1]-pt[1]);if(d<bd){bd=d;best=c}}return best;
}
const MAPD=v=>Math.abs(v[0])>Math.abs(v[1])?(v[0]>0?'اليمين':'الشمال'):(v[1]>0?'تحت':'فوق');
function steps(h,pts,to,fromTxt,door){
  const P=merge(h,pts),S=[];let total=0;for(let i=1;i<P.length;i++)total+=meters(h,P[i-1],P[i]);
  if(P.length<2||total<6){S.push(`${fromTxt}. الجناح <b dir="ltr">${E(to)}</b> جنبك تقريبًا، بص حواليك.`);return{S,total}}
  const v0=dir(P[0],P[1]),m0=rm(meters(h,P[0],P[1]));
  if(door){const t=turn(INW[door.side]||[0,-1],v0);S.push(`${fromTxt}، و${t.a<45?'امشي لقدام':`أول ما تدخل لف ${t.side}`} حوالي ${m0} متر.`)}
  else S.push(`${fromTxt}، وامشي ناحية ${MAPD(v0)} في الخريطة (اتبع الخط) حوالي ${m0} متر.`);
  for(let i=1;i<P.length-1;i++){const t=turn(dir(P[i-1],P[i]),dir(P[i],P[i+1])),lm=landmark(h,P[i],to),m=rm(meters(h,P[i],P[i+1]));
    const verb=t.a>150?'ارجع لورا':t.a<60?`ميّل ${t.side}`:`لف ${t.side}`;
    S.push(`${lm?`عند جناح <b dir="ltr">${E(lm)}</b> `:''}${verb}، وامشي حوالي ${m} متر.`)}
  const e=P[P.length-1],c=standCenter(h,to),t=c?turn(dir(P[P.length-2],e),dir(e,c)):{a:0};
  const side=t.a<35?'قدامك':t.a>145?'وراك':`على إيدك ال${t.side}`;
  const ps=standPubs(h,to).filter(p=>!p.zone).map(p=>E(p.name));
  S.push(`وصلت 🎉 ${ps.length?`<b>${ps.slice(0,2).join('، و')}</b> `:''}في جناح <b dir="ltr">${E(to)}</b> ${side}.`);
  return{S,total};
}

/* ---------- الواجهة ---------- */
const css=document.createElement('style');
css.textContent=`
#msvg .wayb{fill:none;stroke:#fff;stroke-width:7;stroke-linecap:round;stroke-linejoin:round;opacity:.9;pointer-events:none}
#msvg .wayl{fill:none;stroke:#c2410c;stroke-width:3.6;stroke-dasharray:7 5;stroke-linecap:round;stroke-linejoin:round;pointer-events:none;animation:wdash .9s linear infinite}
#msvg .way0{fill:#0b6b7b;stroke:#fff;stroke-width:2;pointer-events:none}
#msvg .wayp{fill:none;stroke:#c2410c;stroke-width:2.5;pointer-events:none;transform-box:fill-box;transform-origin:center;animation:wpulse 1.6s ease-out infinite}
#msvg polyline.leg{fill:none;stroke-linejoin:round}
@keyframes wdash{to{stroke-dashoffset:-12}}
@keyframes wpulse{0%{transform:scale(.6);opacity:1}100%{transform:scale(1.6);opacity:0}}
#way{margin:10px 0;padding:12px;border:2px solid #c2410c;border-radius:14px;background:var(--card,#fff)}
#way[hidden]{display:none}
#way .wh{display:flex;gap:8px;align-items:center;justify-content:space-between}
#way .wh b{font-size:16px}
#way .wf{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}
#way select,#way input{font:inherit;padding:7px 9px;border-radius:10px;border:1px solid var(--line,#c9d1d3);background:var(--card,#fff);color:inherit;min-height:40px}
#way input{width:7em}
#way .ws{font-weight:800;margin:6px 0}
#way ol{margin:6px 0;padding-inline-start:22px;line-height:1.9}
#way .wa{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
#way .wa button,#way .wf button{min-height:40px}
@media (prefers-reduced-motion:reduce){#msvg .wayl,#msvg .wayp{animation:none}}`;
document.head.appendChild(css);

function panel(){
  let p=$('way');if(p)return p;
  p=document.createElement('section');p.id='way';p.hidden=true;p.setAttribute('aria-labelledby','way-t');
  const mb=$('mb');if(mb)mb.insertAdjacentElement('afterend',p);return p;
}
function doorsList(h){return(HALLS.doors&&HALLS.doors[h]||[]).map((d,i)=>({d,i})).filter(x=>x.d.kind==='door'||x.d.kind==='entrance')}
function solve(){   // بيرجّع {pts, fromTxt, door} أو {need:true}
  const {h,to,from}=WAY,c=standCenter(h,to);if(!c)return null;
  if(from&&CODE.test(from)&&HALLS.stands[h][from])return{pts:path(h,{code:from},to),fromTxt:`من جناح <b dir="ltr">${E(from)}</b>`,door:null};
  const ds=doorsList(h);if(!ds.length)return{need:true};
  let pick=null;
  if(from&&/^d\d+$/.test(from))pick=ds.find(x=>'d'+x.i===from);
  if(!pick){let best=null,bm=1e9;for(const x of ds){const p=path(h,{pt:[x.d.x,x.d.y]},to);if(!p)continue;let m=0;for(let i=1;i<p.length;i++)m+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(m<bm){bm=m;best=x}}pick=best||ds[0]}
  WAY.door=pick.i;
  return{pts:path(h,{pt:[pick.d.x,pick.d.y]},to),fromTxt:`ادخل <b>قاعة ${h}</b> من ${doorTxt(pick.d)}`,door:pick.d};
}
function hashOf(){return`go-${WAY.h}-${WAY.to}${WAY.from?'-'+WAY.from:''}`}
function render(){
  const p=panel();if(!WAY||WAY.h!==H){p.hidden=true;return}
  const {h,to}=WAY,ps=standPubs(h,to).filter(x=>!x.zone),nm=ps.length?ps[0].name:'جناح '+to,r=solve();
  const ds=doorsList(h),fromStand=WAY.from&&CODE.test(WAY.from);
  const opts=(ds.length?[`<option value=""${!WAY.from?' selected':''}>🚪 أقرب باب</option>`].concat(ds.map((x,n)=>{const same=ds.filter(y=>y.d.side===x.d.side),k=same.indexOf(x)+1;return`<option value="d${x.i}"${WAY.from==='d'+x.i?' selected':''}>🚪 ${E(doorTxt(x.d))}${same.length>1?` (${k} من ${same.length})`:''}</option>`})):[])
    .concat(`<option value="st"${fromStand||!ds.length?' selected':''}>📍 أنا واقف عند جناح…</option>`).join('');
  let body='';
  if(!r||r.need)body=`<p>${ds.length?'':'الخريطة الرسمية للقاعة دي مافيهاش أبواب، فاكتب رقم الجناح اللي إنت واقف عنده. '}مكتوب على يافطة كل جناح.</p>`;
  else if(!r.pts)body=`<p>مش لاقي طريق في الممرات للجناح ده على الخريطة. جرّب تبدأ من باب تاني، أو اسأل المنظمين.</p>`;
  else{const {S,total}=steps(h,r.pts,to,r.fromTxt,r.door),min=Math.max(1,Math.round(total/50));
    let pre=window.WAY_PRE;if(!pre)try{pre=window.WAY_PRE=JSON.parse(sessionStorage.getItem('cibf27_waypre')||'null')}catch(_){}
    if(pre&&pre.to&&pre.to!==h+'-'+to)pre=null;   // الخطوة دي بتاعة الطريق ده بس، وبتفضل لو رجع له تاني   // جاي من قاعة تانية (من «🧭 وصّلني» في الرئيسية): الخطوة الأولى إنه يخرج من قاعته
    if(pre&&pre.h!==h&&!fromStand){const pc=standCenter(pre.h,pre.code),pd=pc&&nearestDoor(pre.h,pc);
      S.unshift(`من جناح <b dir="ltr">${E(pre.code)}</b> اخرج من <b>قاعة ${E(pre.h)}</b> من ${pd?E(doorTxt(pd)):'أقرب باب'}، وامشي لحد <b>قاعة ${E(h)}</b> (اتبع اليافطات بين القاعات).`)}
    body=`<p class="ws">حوالي ${rm(total)} متر، ${min===1?'دقيقة':min===2?'دقيقتين':min+' دقايق'} مشي</p><ol>${S.map(s=>`<li>${s}</li>`).join('')}</ol>
    <div class="wa">${window.a11yVoice&&(typeof a11yVoice.canSpeak==='function'?a11yVoice.canSpeak():a11yVoice.canSpeak!==false)?'<button class="btn" data-waysay>🔊 اسمع الطريق</button>':''}<button class="btn" data-wayfit>🔍 شوف الطريق كله</button><button class="btn" data-wayshare>💬 ابعت الطريق على واتساب</button></div>`}
  p.innerHTML=`<div class="wh"><b id="way-t">🧭 الطريق لـ${E(nm)}</b><button class="ic" data-wayx aria-label="اقفل الطريق">✕</button></div>
  <div class="wf"><label for="way-from">هتبدأ منين؟</label><select id="way-from">${opts}</select>
  <span id="way-st"${fromStand||!ds.length?'':' hidden'}><input id="way-code" dir="ltr" maxlength="4" autocomplete="off" aria-label="رقم الجناح اللي إنت عنده" placeholder="B12" value="${fromStand?E(WAY.from):''}"> <button class="btn" data-waygo>ابدأ</button></span></div>
  <div aria-live="polite">${body}</div>`;
  p.hidden=false;
}
function lineEl(cls,pts,extra){const e=document.createElementNS('http://www.w3.org/2000/svg','polyline');e.setAttribute('class',cls);e.setAttribute('points',pts.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' '));if(extra)for(const k in extra)e.setAttribute(k,extra[k]);return e}
function circ(cls,[x,y],r){const e=document.createElementNS('http://www.w3.org/2000/svg','circle');e.setAttribute('class',cls);e.setAttribute('cx',x);e.setAttribute('cy',y);e.setAttribute('r',r);return e}
let lastPts=null;
function overlay(){
  const svg=$('msvg');if(!svg)return;lastPts=null;
  // الجولة: الخط بيمشي في الممرات بدل ما يقطع فوق الأجنحة
  const ro=svg.querySelector('polyline.route');
  if(ro&&typeof tourOrdered==='function'){try{
    const here=tourOrdered().filter(t=>t.p.hall===H),legs=[];
    const e=entryPoint(H,here[0].p);let prev={pt:e};
    for(const t of here){const p=prev.code===t.p.stand?null:path(H,prev,t.p.stand);legs.push(p);prev={code:t.p.stand}}
    if(legs.every(Boolean)){const all=legs.reduce((a,l)=>a.concat(a.length?l.slice(1):l),[]);ro.setAttribute('points',all.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' '));
      const lg=svg.querySelector('line.leg');
      if(lg){const ax=+lg.getAttribute('x1'),ay=+lg.getAttribute('y1'),cs=[e].concat(here.map(t=>standCenter(H,t.p.stand)));const ci=cs.findIndex(c=>c&&Math.abs(c[0]-ax)<.01&&Math.abs(c[1]-ay)<.01);
        if(ci>=0&&legs[ci]){const pl=lineEl('leg',ci===0?legs[0]:[cs[ci]].concat(legs[ci]),{'marker-end':'url(#arw)'});lg.replaceWith(pl)}}}
  }catch(_){}}
  if(!WAY||WAY.h!==H)return;
  const r=solve();if(!r||!r.pts)return;
  const pts=r.pts.slice(),c=standCenter(H,WAY.to);
  if(r.door===null&&WAY.from){const s=standCenter(H,WAY.from);if(s)pts.unshift(s)}
  svg.appendChild(lineEl('wayb',pts));svg.appendChild(lineEl('wayl',pts,{'marker-end':'url(#arw)'}));
  svg.appendChild(circ('way0',pts[0],4.5));if(c)svg.appendChild(circ('wayp',c,9));
  lastPts=pts;
}
function fitWay(){if(lastPts&&lastPts.length>1){const c=standCenter(H,WAY.to),[x0,y0,x1,y1]=bbox([lastPts.concat(c?[c]:[])]),W=bw(),k=W/imgW();st.s=Math.min(5,Math.max(1,Math.min(W*.85/((x1-x0+20)*k),bh()*.85/((y1-y0+20)*k))));const [vx,vy]=VB();st.x=W/2-(((x0+x1)/2-vx)*k)*st.s;st.y=bh()/2-(((y0+y1)/2-vy)*k)*st.s;apply()}}

if(typeof drawMap==='function'){const D=drawMap;window.drawMap=function(){const r=D.apply(this,arguments);try{overlay()}catch(e){console.error(e)}return r}}
window.openWay=function(h,to,from){
  if(!HALLS.stands[h]||!HALLS.stands[h][to]){go('hall-'+h);return}
  WAY={h,to,from:from||null};
  if(typeof TOUR_ON!=='undefined')try{TOUR_ON=false}catch(_){}
  openHall(h,null);selCode=to;drawMap();render();
  requestAnimationFrame(()=>{fitWay();const p=$('way');if(p&&!p.hidden&&innerWidth<900)setTimeout(()=>{try{$('mb').scrollIntoView({block:'start'})}catch(_){}},60)});
};
addEventListener('hashchange',()=>{if(!/^#go-/.test(location.hash)&&WAY){WAY=null;const p=$('way');if(p)p.hidden=true}});
function re(){history.replaceState(null,'','#'+hashOf());drawMap();render();requestAnimationFrame(fitWay)}
document.addEventListener('change',e=>{if(e.target.id!=='way-from'||!WAY)return;const v=e.target.value;
  if(v==='st'){const s=$('way-st');if(s){s.hidden=false;$('way-code').focus()}return}
  WAY.from=v||null;re()});
function useCode(){const i=$('way-code');if(!i)return;const v=i.value.trim().toUpperCase().replace(/\s+/g,'');
  if(!CODE.test(v)||!HALLS.stands[WAY.h][v]){if(typeof toast==='function')toast('مش لاقي الجناح ده في القاعة دي');i.focus();return}
  if(v===WAY.to){if(typeof toast==='function')toast('إنت واقف عند الجناح نفسه 🎉');return}
  WAY.from=v;re()}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='way-code'){e.preventDefault();useCode()}});
document.addEventListener('click',e=>{
  if(!WAY)return;const t=e.target.closest('[data-wayx],[data-waygo],[data-wayfit],[data-waysay],[data-wayshare]');if(!t)return;
  if(t.hasAttribute('data-wayx')){const h=WAY.h,c=WAY.to;WAY=null;$('way').hidden=true;go(`hall-${h}-${c}`);return}
  if(t.hasAttribute('data-waygo'))return useCode();
  if(t.hasAttribute('data-wayfit'))return fitWay();
  if(t.hasAttribute('data-waysay')){const li=[...document.querySelectorAll('#way li')].map(x=>x.textContent).join('. ');try{a11yVoice.speak(li)}catch(_){}return}
  if(t.hasAttribute('data-wayshare')){   // نص الطريق بس على واتساب، من غير أي لينك للموقع
    const nm=$('way-t')?$('way-t').textContent.replace('🧭 ','').replace(/^الطريق لـ/,''):'',sel=$('way-from');
    const from=sel&&sel.value==='st'&&WAY.from?'جناح '+WAY.from:(sel&&sel.selectedOptions[0]?sel.selectedOptions[0].textContent.replace(/^[^\p{L}\p{N}]+/u,'').trim():'أقرب باب');
    const li=[...document.querySelectorAll('#way li')].map((x,n)=>(n+1)+'. '+x.textContent.trim()),ws=(document.querySelector('#way .ws')||{}).textContent||'';
    const txt=`🧭 الطريق لـ${nm} (قاعة ${WAY.h})\n📍 من: ${from}${ws?'\n🚶 '+ws.trim():''}\n\n${li.join('\n')}`;
    const lc=$('leave-c'),lg=$('leave-go');
    if(lc&&lg){lc.innerHTML='<b>إرسال الطريق إلى واتساب</b>';lg.href='https://wa.me/?text='+encodeURIComponent(txt);try{$('leave').showModal();return}catch(_){}}
    if(navigator.clipboard)navigator.clipboard.writeText(txt).then(()=>typeof toast==='function'&&toast('اتنسخ الطريق ✓'),()=>{});}
});

/* زراير «🧭 وصّلني» */
const btn=(h,c,cls)=>`<button class="${E(cls||'btn')}" data-go="go-${E(h)}-${E(c)}">🧭 وصّلني</button>`;   // الرمز متأكد منه بـCODE، والـesc زيادة أمان
if(typeof renderPub==='function'){const R=renderPub;window.renderPub=function(p){const r=R.apply(this,arguments);try{
  const a=document.querySelector(`#v-pub [data-go="hall-${p.hall}-${p.stand}"]`);if(a&&!document.querySelector('#v-pub [data-go^="go-"]'))a.insertAdjacentHTML('afterend',' '+btn(p.hall,p.stand,a.className||'btn'))}catch(_){}return r}}
if(typeof openStand==='function'){const O=openStand;window.openStand=function(code){const r=O.apply(this,arguments);try{
  if(CODE.test(String(code))&&!(WAY&&WAY.to===code&&!WAY.from)){const h3=document.querySelector('#sheetc h3');if(h3)h3.insertAdjacentHTML('afterend',`<p>${btn(H,code)}${WAY&&WAY.h===H&&WAY.to!==code?` <button class="btn" data-go="go-${E(H)}-${E(WAY.to)}-${E(code)}">🧭 من هنا لـ${E(WAY.to)}</button>`:''}</p>`)}}catch(_){}return r}}
// خطوات الجولة: لينك للطريق خطوة بخطوة تحت اتجاهات المحطة الحالية
if(typeof renderTourNav==='function'){const T=renderTourNav;window.renderTourNav=function(){const r=T.apply(this,arguments);try{
  const d=document.querySelector('#tournav .tn-dir'),o=tourOrdered(),t=o[stopIdx];if(d&&t&&TOUR_ON&&!d.querySelector('[data-go^="go-"]')){const pv=o[stopIdx-1],from=pv&&pv.p.hall===t.p.hall?'-'+pv.p.stand:'';
    d.insertAdjacentHTML('beforeend',` <button class="btn" data-go="go-${t.p.hall}-${t.p.stand}${from}">🧭 خطوة بخطوة</button>`)}}catch(_){}return r}}

// لو اللينك اتفتح على طول (#go-…) قبل ما الملف ده يتحمّل
if(/^#go-/.test(location.hash)&&typeof route==='function'&&typeof HALLS!=='undefined'&&HALLS)setTimeout(route,0);
})();
