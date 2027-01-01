/* بحث ذكي فوري: دور النشر، الأجنحة، المؤلفين، والكتب. بيفهم الهمزات والتاء المربوطة والغلط البسيط في الكتابة والأسماء بالإنجليزي. */
(function(){
const STOP=new Set(['دار','مكتبه','مكتبات','للنشر','النشر','والتوزيع','التوزيع','للطباعه','والطباعه','الطباعه','شركه','مؤسسه','مركز','و','لل','ال','publishing','house','press','books','the']);
const strip=t=>t.length>4&&t.startsWith('ال')?t.slice(2):t.length>4&&(t.startsWith('وال')||t.startsWith('بال'))?t.slice(3):t;
const toks=s=>norm(s).split(' ').filter(t=>t&&!STOP.has(t)).map(strip);
// هيكل الحروف الساكنة، عشان «shorouk» يلاقي «الشروق»
const AR={'ب':'b','ت':'t','ث':'t','ج':'g','ح':'h','خ':'k','د':'d','ذ':'z','ر':'r','ز':'z','س':'s','ش':'s','ص':'s','ض':'d','ط':'t','ظ':'z','غ':'g','ف':'f','ق':'k','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','ة':'h'};
const skAr=t=>[...t].map(c=>AR[c]||'').join('');
const skLa=t=>t.toLowerCase().replace(/sh|ch/g,'s').replace(/kh/g,'k').replace(/th|dh/g,'t').replace(/gh/g,'g').replace(/ph/g,'f').replace(/[qc]/g,'k').replace(/j/g,'g').replace(/[aeiouyw\W\d_]/g,'').replace(/(.)\1+/g,'$1');
const isLat=t=>/^[a-z0-9]+$/.test(t);
function lev(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];let mn=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));mn=Math.min(mn,c[j])}if(mn>max)return max+1;p=c}return p[b.length]}
// درجة تطابق كلمة من البحث مع كلمات الهدف
function tokScore(q,T,fuzzy){
  let best=0;
  for(const t of T.t){
    if(t===q){best=3;break}
    if(t.startsWith(q))best=Math.max(best,q.length>=2?2.4:1.5);
    else if(q.length>=3&&t.includes(q))best=Math.max(best,1.8);
    else if(fuzzy&&q.length>=4&&t.length>=3){const d=lev(q,t,q.length>=7?2:1);if(d<=(q.length>=7?2:1))best=Math.max(best,1.4-0.2*d)}
  }
  if(!best&&isLat(q)&&q.length>=3&&T.k){const s=skLa(q);if(s.length>=2&&T.k.includes(s))best=1.6}
  return best;
}
function score(qt,T,fuzzy){
  let sum=0,miss=0;
  for(const q of qt){const s=tokScore(q,T,fuzzy);if(!s)miss++;sum+=s}
  if(miss>(qt.length>=3?1:0))return 0;
  return sum/qt.length+(T.n.startsWith(qt[0])?0.5:0);
}
const prep=s=>{const t=toks(s);return{t,n:t.join(' '),k:t.map(skAr).join(' ')}};
let PI=null,AI=null,BI=null,bLen=-1;
function pubIndex(){if(!PI)PI=PUBS.filter(p=>!p.zone||p.name).map(p=>({p,T:prep(p.name)}));return PI}
let TT=null,TTp=null;
function loadTitles(){if(TT||TTp)return TTp;TTp=fetch('data/search-titles.json').then(r=>r.ok?r.json():null).then(d=>{TT=d;TTp=null;return d}).catch(()=>{TTp=null});return TTp}
function bookIndex(){
  if(!BOOKS.length&&TT){if(BI&&bLen===-1)return;bLen=-1;
    BI=TT.t.map(t=>({t,T:{t:toks(t),n:''}}));BI.forEach(v=>v.T.n=v.T.t.join(' '));AI=TT.a.map(([a,n])=>({a,n,T:prep(a)}));return}
  const CB=typeof CATALOG!=='undefined'?CATALOG:[];           // ومعاهم الكتب اللي من غير سعر أو نافدة (بتظهر في البحث بملاحظة)
  if(BI&&bLen===BOOKS.length+CB.length)return;
  bLen=BOOKS.length+CB.length;const seen=new Map(),au=new Map();
  for(const b of BOOKS.concat(CB)){if(!seen.has(b._k))seen.set(b._k,{t:b.t,T:{t:toks(b.t),n:''}});if(b.a){const k=norm(b.a);if(k&&!au.has(k))au.set(k,{a:b.a,n:0,T:prep(b.a)});if(k)au.get(k).n++}}
  for(const v of seen.values())v.T.n=v.T.t.join(' ');
  BI=[...seen.values()];AI=[...au.values()];
}
const REC='recent_q';
function recent(){return store.get(REC,[])}
// سجل البحث على الموبايل بس (localStorage)، مشترك بين خانات البحث، ومابيتبعتش لأي مكان
function remember(q){q=String(q||'').trim();if(q.length<2)return;const n=norm(q);store.set(REC,[q,...recent().filter(x=>norm(x)!==n)].slice(0,30))}
window.rememberSearch=remember;
// البحث القديم اللي فيه الحروف اللي اتكتبت (أول كلمة بتبدأ بيها أو جوه الكلام)
function recentMatch(q,n){const k=norm(q);if(!k)return recent().slice(0,n);return recent().filter(x=>{const v=norm(x);return v!==k&&(v.startsWith(k)||v.includes(' '+k)||(k.length>=2&&v.includes(k)))}).slice(0,n)}
window.recentMatch=recentMatch;
const gq=$('gq'),gd=$('gdrop');
if(!gq||!gd)return;
// شيل الـ listeners القديمة: بنستبدل العنصر بنسخة منه
const nq=gq.cloneNode(true);gq.parentNode.replaceChild(nq,gq);
const ngd=gd.cloneNode(false);gd.parentNode.replaceChild(ngd,gd);
nq.placeholder='دوّر على دار، كتاب، مؤلف، أو جناح (B12)…';
let tmr=0,sel=-1;
function render(){
  const q=nq.value.trim();sel=-1;
  if(!q){const r=recent().slice(0,6);if(r.length){ngd.innerHTML='<div class="grp">آخر بحث</div>'+r.map(x=>`<button data-q="${esc(x)}">🕘 ${esc(x)}</button>`).join('')+'<button data-clr="1" class="sub">🗑️ امسح سجل البحث</button>';ngd.classList.add('on')}else ngd.classList.remove('on');return}
  let h='';
  const old=recentMatch(q,4);if(old.length)h+='<div class="grp">بحثت عنها قبل كده</div>'+old.map(x=>`<button data-q="${esc(x)}">🕘 ${esc(x)}</button>`).join('');
  const m=q.toUpperCase().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/^([A-Z])\s*-?\s*(\d{1,3})$/);
  if(m){const code=m[1]+(+m[2]);for(let hh=1;hh<=6;hh++)if(HALLS.stands[hh][code]){const ps=standPubs(hh,code);h+=`<div class="grp">جناح</div><button data-go="hall-${hh}-${esc(code)}"><b dir="ltr">${esc(code)}</b> · قاعة ${hh}<div class="sub">${ps.map(p=>esc(p.name)).join('، ')||'بدون دار مسجلة'}</div></button>`}}
  const qt=toks(q); if(!qt.length&&!h){ngd.classList.remove('on');return}
  if(qt.length){
    const ps=pubIndex().map(x=>({x,s:score(qt,x.T,true)})).filter(r=>r.s>0).sort((a,b)=>b.s-a.s||b.x.p.area-a.x.p.area).slice(0,6);
    if(ps.length)h+='<div class="grp">دور نشر</div>'+ps.map(({x})=>`<button data-go="pub-${x.p.id}"><b>${esc(x.p.name)}</b><div class="sub">قاعة ${x.p.hall} · جناح <bdi dir="ltr">${esc(x.p.stand)}</bdi></div></button>`).join('');
    if(BOOKS.length||TT){
      bookIndex();
      const as=AI.map(x=>({x,s:score(qt,x.T,true)})).filter(r=>r.s>=1.4).sort((a,b)=>b.s-a.s||b.x.n-a.x.n).slice(0,4);
      if(as.length)h+='<div class="grp">مؤلفين</div>'+as.map(({x})=>`<button data-book="${esc(x.a)}">✍️ <b>${esc(x.a)}</b><div class="sub">${x.n.toLocaleString('ar-EG')} كتاب · قارن الأسعار</div></button>`).join('');
      const bs=[];for(const x of BI){const s=score(qt,x.T,false);if(s>0){bs.push({x,s});if(bs.length>400)break}}
      bs.sort((a,b)=>b.s-a.s||a.x.t.length-b.x.t.length);
      if(bs.length)h+='<div class="grp">كتب</div>'+bs.slice(0,6).map(({x})=>`<button data-book="${esc(x.t)}">📚 <b>${esc(x.t)}</b><div class="sub">قارن الأسعار</div></button>`).join('');
    }else h+='<div class="grp">كتب</div><div class="sub" style="padding:6px 12px">⏳ بيحمّل الكتب…</div>';
  }
  if(qt.length&&window.releaseSearch)h+=releaseSearch(q);
  if(qt.length&&window.pubBookSearch)h+=pubBookSearch(q);
  if(qt.length&&window.awardSearch)h+=awardSearch(q);
  if(qt.length&&window.worldSearch)h+=worldSearch(q);
  h+=`<div class="grp">أسعار</div><button data-book="${esc(q)}">💸 دوّر على «${esc(q)}» في كل المتاجر</button>`;
  ngd.innerHTML=h;ngd.classList.add('on');
}
nq.addEventListener('focus',render);   // مابنحمّلش الأسعار بمجرد الضغط على البحث، بس لما الزائر يكتب حرفين
let ldq=0;
nq.addEventListener('input',()=>{clearTimeout(tmr);tmr=setTimeout(render,120);if(!booksReady&&!TT&&!ldq&&nq.value.trim().length>=2){ldq=1;loadTitles().then(()=>{ldq=0;if(document.activeElement===nq)render()})}});
nq.addEventListener('blur',()=>setTimeout(()=>ngd.classList.remove('on'),200));
ngd.addEventListener('mousedown',e=>e.preventDefault());
ngd.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.clr){store.set(REC,[]);ngd.classList.remove('on');toast('اتمسح سجل البحث ✓');return}
  if(b.dataset.q){nq.value=b.dataset.q;render();return}
  remember(nq.value);ngd.classList.remove('on');nq.blur();
  if(b.dataset.book){const v=b.dataset.book;const run=()=>{$('pq').value=v;searchBooks(v)};if(curView==='prices')run();else{go('prices');setTimeout(run,400)}}
  else if(b.dataset.go)go(b.dataset.go)});
nq.addEventListener('keydown',e=>{const bs=[...ngd.querySelectorAll('button')];
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!bs.length)return;sel=(sel+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length;bs.forEach((b,i)=>b.classList.toggle('kb',i===sel));bs[sel].scrollIntoView({block:'nearest'})}
  if(e.key==='Enter'){e.preventDefault();(bs[sel]||bs.find(b=>!b.dataset.q)||bs[0])?.click()}
  if(e.key==='Escape'){ngd.classList.remove('on');nq.blur()}});
// اقتراحات الكتب والمؤلفين حسب الحروف (لخانة «قارن أسعار الكتب» وغيرها). بترجع null لو الكتب لسه بتتحمّل
function suggest(q,n,ok){const qt=toks(q);if(!qt.length)return [];
  if(!BOOKS.length&&!TT){loadTitles();return null}
  bookIndex();const out=[];
  const as=AI.map(x=>({x,s:score(qt,x.T,true)})).filter(r=>r.s>=1.4).sort((a,b)=>b.s-a.s||b.x.n-a.x.n);
  for(const {x} of as){if(out.length>=3)break;if(!ok||ok(x.a,true))out.push({v:x.a,k:'a',n:x.n})}
  const bs=[];for(const x of BI){const s=score(qt,x.T,false);if(s>0&&(!ok||ok(x.t,false))){bs.push({x,s});if(bs.length>400)break}}
  bs.sort((a,b)=>b.s-a.s||a.x.t.length-b.x.t.length);
  const seen=new Set(out.map(o=>norm(o.v)));for(const {x} of bs){if(out.length>=n)break;const k=norm(x.t);if(seen.has(k))continue;seen.add(k);out.push({v:x.t,k:'b'})}
  return out}
window.__smartSearch={toks,score,prep,skLa,skAr,suggest,loadTitles};
})();
