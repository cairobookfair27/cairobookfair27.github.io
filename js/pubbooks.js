/* 📚 كتب الدار من غير أسعار (data/pub-books.json، بيتولد من tools/build_pub_books.py):
   قوايم كتب الدور اللي مالهاش أسعار منشورة. بتظهر في صفحة الدار (كل أجنحتها) تحت إصدارات 2027،
   30 كتاب في كل مرة، وفيها خانة بحث، وجنب كل كتاب «اتأكد من السعر مع الدار في الجناح».
   مابتدخلش صفحة الأسعار. «أضف إلى قائمتي» بمفتاح pb:… (window.pbInfo)، وقائمتي بتعرض مكان الدار.
   وفي البحث العام مجموعة «كتب الدور» (window.pubBookSearch). */
(function(){
let PB=null;
const PAGE=30;
const keyOf=(name,t)=>'pb:'+norm(name)+'|'+norm(t);
const pubsNamed=name=>PUBS.filter(p=>!p.zone&&p.name===name).sort((a,b)=>a.hall-b.hall);
window.pbInfo=function(k){if(!PB||!String(k).startsWith('pb:'))return null;for(const [name,v] of Object.entries(PB))for(const it of v.items)if(keyOf(name,it.t)===k)return{it,name,pubs:pubsNamed(name),label:'📚 من قائمة كتب الدار',price:'اتأكد من السعر مع الدار في الجناح'};return null};
const row=(name,it)=>{const k=keyOf(name,it.t),on=wish.some(w=>w.k===k);
  return `<div class="pbk-it"><div class="grow"><b>${esc(it.t)}</b> ${grBook(it.t,it.a||'')}${it.cr?`<div class="sm">${esc(it.cr)}</div>`:''}<div class="sm pbk-pr">💬 اتأكد من السعر مع الدار في الجناح</div></div>${wishBtn(k,it.t,on)}</div>`};
const CSS=document.createElement('style');
CSS.textContent=`.pbk-box{margin-top:14px}.pbk-it{display:flex;flex-direction:column;gap:6px;padding:10px 0;border-bottom:1px solid var(--line,#ddd)}.pbk-it .grow{min-width:0}.pbk-it>[data-wish]{align-self:flex-start;width:auto;flex:none}.pbk-it b{font-size:15px}.pbk-pr{color:var(--mute)}
.pbk-q{width:100%;box-sizing:border-box;min-height:44px;margin:6px 0 4px;padding:8px 12px;border:1px solid var(--line,#ccd);border-radius:12px;background:var(--card);color:var(--ink);font:inherit}`;
document.head.appendChild(CSS);
function mount(box,name,all){
  let L=all,n=0;
  const list=box.querySelector('.pbk-list'),cnt=box.querySelector('.pbk-cnt'),more=box.querySelector('.pbk-more'),q=box.querySelector('.pbk-q');
  const draw=(reset)=>{if(reset){n=0;list.innerHTML=''}const nx=Math.min(L.length,n+PAGE);list.insertAdjacentHTML('beforeend',L.slice(n,nx).map(it=>row(name,it)).join(''));n=nx;
    cnt.textContent=L.length?`معروض ${n.toLocaleString('ar-EG')} من ${L.length.toLocaleString('ar-EG')}`:'مفيش كتاب بالاسم ده في قائمة الدار.';
    more.hidden=n>=L.length;if(!more.hidden)more.textContent=`⬇️ اعرض ${Math.min(PAGE,L.length-n).toLocaleString('ar-EG')} كتاب كمان`};
  more.onclick=()=>draw(false);
  let t=0;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{const s=norm(q.value);L=s?all.filter(it=>norm(it.t+' '+(it.cr||'')).includes(s)):all;draw(true)},150)};
  draw(true);
}
const _pub=window.renderPub;
if(typeof _pub==='function')window.renderPub=function(p){const r=_pub.apply(this,arguments);try{
  const v=PB&&PB[p.name];if(!v||!v.items.length)return r;
  const all=v.items.slice().sort((a,b)=>String(a.t).localeCompare(String(b.t),'ar'));
  const box=document.createElement('div');box.className='pbk-box';
  box.innerHTML=`<div class="sec">📚 كتب الدار (${all.length.toLocaleString('ar-EG')})</div><p class="sm">حسب ${esc(v.src||'قائمة كتب الدار')}. الأسعار مش منشورة، فاتأكد من سعر أي كتاب مع الدار في الجناح.</p>
    <input type="search" class="pbk-q" placeholder="دوّر في كتب الدار…" aria-label="دوّر في كتب الدار"><div class="pbk-list"></div>
    <p class="sm pbk-cnt" role="status" aria-live="polite"></p><button class="btn g pbk-more" type="button"></button>`;
  const c=$('pub-card'),at=c&&(c.querySelector('.aw-pub')||c.querySelector('.shop'));
  const nr=c&&c.querySelector('.nr-box');
  if(nr)nr.after(box);else if(at)at.parentNode.insertBefore(box,at);else if(c)c.appendChild(box);
  mount(box,p.name,all);
}catch(e){console.warn(e)}return r};
window.pubBookSearch=function(q){if(!PB)return '';const n=norm(q);if(n.length<3)return '';const out=[];
  for(const [name,v] of Object.entries(PB)){const ps=pubsNamed(name);if(!ps.length)continue;
    for(const it of v.items){if(norm(it.t+' '+(it.a||'')+' '+(it.tr||'')).includes(n))out.push({it,name,p:ps[0]});if(out.length>=5)break}}
  return out.length?'<div class="grp">كتب الدور</div>'+out.map(({it,name,p})=>`<button data-go="pub-${p.id}">📚 <b>${esc(it.t)}</b><div class="sub">${esc(name)} · قاعة ${p.hall} · جناح <bdi dir="ltr">${esc(p.stand)}</bdi> · السعر في الجناح</div></button>`).join(''):''};
fetch('data/pub-books.json').then(r=>r.ok?r.json():null).then(d=>{if(!d)return;PB=d.pubs||{};
  if(typeof curView!=='undefined'){if(curView==='pub'){const m=location.hash.match(/pub-(\d+)/);if(m&&BYID[m[1]])renderPub(BYID[m[1]])}if(curView==='mybooks')renderWish()}
}).catch(()=>{});
})();
