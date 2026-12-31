/* اقتراحات خانات البحث (غير البحث العام اللي فوق، ده ليه قايمته في search.js):
   1) البحث القديم اللي فيه الحروف اللي اتكتبت (متخزّن على الموبايل بس في localStorage، ومابيتبعتش لأي مكان)
   2) الكتب والمؤلفين الموجودين في الدليل حسب الحروف (في خانة «قارن أسعار الكتب»)
   خانة الدار في الأسعار: البحث القديم بالدور اللي اخترتها، والدور نفسها بتظهر تحتها حسب الحروف زي ما هي.
   خانات كتب الدار وكتب الجوايز: البحث القديم، والنتايج نفسها بتتعرض تحت الخانة حرف بحرف.
   القايمة combobox/listbox: الأسهم وEnter وEscape شغالين، وعدد الاقتراحات بيتقري لقارئ الشاشة. */
(function(){
const DAR='recent_dar', REC='recent_q';
const hist=k=>store.get(k,[]);
function remember(k,q){q=String(q||'').trim();if(q.length<2)return;if(k===REC&&window.rememberSearch)return rememberSearch(q);const n=norm(q);store.set(k,[q,...hist(k).filter(x=>norm(x)!==n)].slice(0,30))}
function match(k,q,n){const t=norm(q);if(!t)return hist(k).slice(0,n);return hist(k).filter(x=>{const v=norm(x);return v!==t&&(v.startsWith(t)||v.includes(' '+t)||(t.length>=2&&v.includes(t)))}).slice(0,n)}

// الكتب اللي ينفع تظهر في «قارن أسعار الكتب» حسب الدار/القاعة/المجال المختارين (عشان مانقترحش كتاب مش هيطلع)
let okSig='',okT=null,okA=null;
function okFn(){
  if(typeof storeOn==='undefined'||!storeOn||!BOOKS.length||storeOn.size>=new Set(BOOKS.map(b=>b.s)).size)return null;
  const sig=[...storeOn].sort().join(',');
  if(sig!==okSig){okSig=sig;okT=new Set();okA=new Set();for(const b of BOOKS)if(storeOn.has(b.s)){okT.add(norm(b.t));if(b.a)okA.add(norm(b.a))}}
  return (v,isA)=>(isA?okA:okT).has(norm(v));
}

const FIELDS={
  pq:{key:REC,data:true,
    pick(inp,v){inp.value=v;remember(REC,v);if(typeof searchBooks==='function')searchBooks(v)}},
  pstq:{key:DAR,
    pick(inp,v){const s=STORES.find(x=>x.name===v);
      if(s&&BOOKS.some(b=>b.s===s.id)){if(storeSel!==s.id)pickStore(s.id)}
      else{inp.value=v;quiet=true;inp.dispatchEvent(new Event('input',{bubbles:true}));quiet=false}}},
  'aw-q':{key:REC},
  pbq:{key:REC}
};
const cfg=inp=>inp&&inp.type==='search'&&inp.id!=='gq'?(FIELDS[inp.id]||(inp.classList.contains('pbq')?FIELDS.pbq:null)):null;

// الدار اللي اتختارت في الأسعار (من الاقتراحات أو القايمة) بتتسجل في البحث القديم
if(typeof pickStore==='function'){const o=pickStore;window.pickStore=function(id){const r=o.apply(this,arguments);try{if(storeSel)remember(DAR,storeOf(storeSel).name)}catch(_){}return r}}
const pf=$('pf');if(pf)pf.addEventListener('submit',()=>remember(REC,$('pq').value),true);

const box=document.createElement('div');box.className='drop srch-sugg';box.id='srch-sugg';box.setAttribute('role','listbox');box.setAttribute('aria-label','اقتراحات البحث');
box.style.cssText='position:fixed;z-index:60;inset-inline:auto;right:auto;top:0;left:0;max-height:50vh';
const live=document.createElement('div');live.className='sr-only';live.setAttribute('role','status');live.setAttribute('aria-live','polite');
live.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
document.body.append(box,live);
box.addEventListener('mousedown',e=>e.preventDefault());

let cur=null,sel=-1,tmr=0,liveT=0,lastN=-1,quiet=false;
function place(){
  if(!cur||!box.classList.contains('on'))return;
  if(!cur.isConnected){hide();return}
  const r=cur.getBoundingClientRect(),vh=(window.visualViewport&&visualViewport.height)||innerHeight;
  box.style.left=r.left+'px';box.style.width=r.width+'px';
  const below=vh-r.bottom-10;
  if(below<150&&r.top>below){box.style.top='';box.style.bottom=(innerHeight-r.top+4)+'px';box.style.maxHeight=Math.max(120,r.top-10)+'px'}
  else{box.style.bottom='';box.style.top=(r.bottom+4)+'px';box.style.maxHeight=Math.max(120,below)+'px'}
}
function hide(){box.classList.remove('on');box.innerHTML='';sel=-1;lastN=-1;if(cur){cur.setAttribute('aria-expanded','false');cur.removeAttribute('aria-activedescendant')}}
function attach(inp){
  if(inp.dataset.sugg)return;inp.dataset.sugg='1';
  inp.setAttribute('role','combobox');inp.setAttribute('aria-autocomplete','list');inp.setAttribute('aria-controls','srch-sugg');inp.setAttribute('aria-expanded','false');
  if(!inp.getAttribute('aria-label')&&inp.placeholder)inp.setAttribute('aria-label',inp.placeholder);
  inp.addEventListener('change',()=>{const c=cfg(inp);if(c&&c.key===REC)remember(REC,inp.value)});   // بعد ما الزائر يخلّص كتابة ويسيب الخانة
}
const opt=(i,v,ic,sub,attr)=>`<button type="button" role="option" id="sg-${i}" aria-selected="false" ${attr}="${esc(v)}">${ic} <b>${esc(v)}</b>${sub?`<div class="sub">${sub}</div>`:''}</button>`;
function render(){
  if(!cur)return;const c=cfg(cur);if(!c){hide();return}
  const q=cur.value.trim();let h='',i=0;
  const old=match(c.key,q,q?4:6);
  if(old.length)h+=`<div class="grp" role="presentation">${q?'بحثت عنها قبل كده':'آخر بحث'}</div>`+old.map(v=>opt(i++,v,'🕘','','data-sv')).join('');
  let loading=false;
  if(c.data&&q.length>=2&&window.__smartSearch&&__smartSearch.suggest){
    const r=__smartSearch.suggest(q,8,okFn());
    if(r===null){loading=true;const p=__smartSearch.loadTitles&&__smartSearch.loadTitles();if(p&&p.then)p.then(()=>{if(document.activeElement===cur)render()})}
    else{
      const had=new Set(old.map(norm)),rr=r.filter(x=>!had.has(norm(x.v))),a=rr.filter(x=>x.k==='a'),b=rr.filter(x=>x.k==='b');   // اللي في البحث القديم مايتكررش
      if(a.length)h+='<div class="grp" role="presentation">مؤلفين</div>'+a.map(x=>opt(i++,x.v,'✍️',cn(x.n,'book'),'data-sv')).join('');
      if(b.length)h+='<div class="grp" role="presentation">كتب</div>'+b.map(x=>opt(i++,x.v,'📚','','data-sv')).join('');
    }
  }
  if(loading)h+='<div class="sub" role="presentation" style="padding:6px 12px">⏳ بيحمّل أسماء الكتب…</div>';
  if(old.length&&!q)h+=`<button type="button" role="option" id="sg-${i++}" aria-selected="false" data-clr="${c.key}" class="sub">🗑️ امسح سجل البحث</button>`;
  if(!h){hide();return}
  box.innerHTML=h;sel=-1;box.classList.add('on');cur.setAttribute('aria-expanded','true');cur.removeAttribute('aria-activedescendant');place();
  const n=box.querySelectorAll('[data-sv]').length;
  if(n!==lastN){lastN=n;clearTimeout(liveT);liveT=setTimeout(()=>{live.textContent=n?`${n.toLocaleString('ar-EG')} ${n===1?'اقتراح':n===2?'اقتراحين':n<=10?'اقتراحات':'اقتراح'}. استخدم الأسهم للاختيار.`:''},500)}
}
function choose(b){
  if(!b||!cur)return;const c=cfg(cur),inp=cur;
  if(b.dataset.clr){store.set(b.dataset.clr,[]);hide();toast('اتمسح سجل البحث ✓');inp.focus();return}
  const v=b.dataset.sv;hide();
  if(c.pick)c.pick(inp,v);
  else{inp.value=v;remember(c.key,v);quiet=true;inp.dispatchEvent(new Event('input',{bubbles:true}));quiet=false}
}
document.addEventListener('focusin',e=>{const t=e.target;if(!cfg(t))return;attach(t);cur=t;render()});
document.addEventListener('focusout',e=>{if(e.target===cur)setTimeout(()=>{if(document.activeElement!==cur)hide()},200)});
document.addEventListener('input',e=>{if(quiet||e.target!==cur||!cfg(cur))return;clearTimeout(tmr);tmr=setTimeout(render,150)});
document.addEventListener('keydown',e=>{
  if(e.target!==cur||!box.classList.contains('on'))return;
  const bs=[...box.querySelectorAll('[role=option]')];
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!bs.length)return;sel=(sel+(e.key==='ArrowDown'?1:-1)+bs.length)%bs.length;
    bs.forEach((b,i)=>{b.classList.toggle('kb',i===sel);b.setAttribute('aria-selected',String(i===sel))});cur.setAttribute('aria-activedescendant',bs[sel].id);bs[sel].scrollIntoView({block:'nearest'})}
  else if(e.key==='Enter'&&sel>=0){e.preventDefault();e.stopPropagation();choose(bs[sel])}
  else if(e.key==='Enter'){hide()}
  else if(e.key==='Escape'){e.preventDefault();hide()}
},true);
box.addEventListener('click',e=>choose(e.target.closest('[role=option]')));
addEventListener('scroll',place,{passive:true,capture:true});addEventListener('resize',place);
if(window.visualViewport){visualViewport.addEventListener('resize',place);visualViewport.addEventListener('scroll',place)}
addEventListener('hashchange',hide);
})();
