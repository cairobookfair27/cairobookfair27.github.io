/* 🏆 كتب الجوايز: القوايم الطويلة والقصيرة والفايزين في الجوايز العربية والمصرية (2005-2026، كل الأنواع) من data/awards.json.
   بيتحمّل بعد family.js. كل عمل مكتوب بمصدره في الملف. الربط بالمعرض: دار النشر (pid من tools/build_awards.py)،
   والسعر أونلاين من نفس كتب صفحة الأسعار (نفس العنوان، ولازم المؤلف أو الدار يطابقوا). الترتيب بالسنة والجايزة بس، مش ترشيح. */
(function(){
const SHORT={ipaf:'البوكر العربية',katara:'كتارا',zayed:'الشيخ زايد',multaqa:'الملتقى للقصة',mahfouz:'نجيب محفوظ',sawiris:'ساويرس',cairo_fair:'معرض القاهرة',eg_state:'الدولة التشجيعية (مصر)',kshalaby:'خيري شلبي',yidris:'يوسف إدريس',ihsan:'إحسان عبد القدوس',fnegm:'أحمد فؤاد نجم',ati:'الهيئة العربية للمسرح',tayeb_zain:'الطيب صالح العالمية',tayeb_mirghani:'الطيب صالح (ميرغني)',hamad:'الشيخ حمد للترجمة',babtain:'البابطين للشعر',mbr:'محمد بن راشد للغة العربية',kw_state:'الدولة التشجيعية (الكويت)',ae_novel:'الإمارات للرواية',ae_owais_creative:'العويس للإبداع',ps_kanafani:'غسان كنفاني',sy_khalifa:'خالد خليفة',iq_creative:'الإبداع العراقي',ma_book:'المغرب للكتاب',dz_djebar:'آسيا جبار',dz_maachi:'علي معاشي',tn_comar:'كومار الذهبي',battuta:'ابن بطوطة لأدب الرحلة',shoman_kids:'شومان لأدب الأطفال',sharjah_creative:'الشارقة للإبداع العربي',etisalat:'اتصالات لأدب الطفل',sharjah_drama:'الشارقة للتأليف المسرحي',arab_book:'الكتاب العربي (قطر)',kabdulaziz_book:'الملك عبدالعزيز للكتاب',sharjah_kids:'الشارقة لكتاب الطفل',acbp_kids:'الملتقى العربي لناشري كتب الأطفال',intl_booker:'بوكر الدولية',intl_banipal:'بانيبال للترجمة',intl_ima:'الأدب العربي (معهد العالم العربي)',intl_nba:'الكتاب الوطني الأمريكية (مترجم)'};
const GEN={novel:'📖 رواية',story:'✍️ قصة',poetry:'🪶 شعر',drama:'🎭 مسرح',kids:'🧸 أطفال وناشئة',study:'🔎 دراسات ونقد',translation:'🌐 ترجمة',memoir:'🧳 سيرة ورحلات',essay:'📰 مقالات',screenplay:'🎬 سيناريو',other:'📚 كتب تانية'};
const CN=c=>String(c||'').replace('الإمارات العربية المتحدة','الإمارات').replace('سورية','سوريا').trim()||'عربية';
const STG={winner:'🏆 فاز',shortlist:'القائمة القصيرة',longlist:'القائمة الطويلة'};
const css=document.createElement('style');
css.textContent=`.aw-card{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:64px;margin:0 0 14px;padding:12px 14px;border:2px solid #c99a2e;background:var(--card);color:var(--ink);border-radius:16px;font:inherit;text-align:right;cursor:pointer}
.aw-card .sm{font-size:12.5px;color:var(--mute);display:block}
.aw-f{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.aw-d{margin:6px 0;border:1.5px solid var(--line);border-radius:12px;padding:2px 10px;background:var(--card)}.aw-d summary{cursor:pointer;min-height:40px;display:flex;align-items:center;gap:4px;font-weight:700}.aw-g{display:inline-block;font-size:12px;border:1px solid var(--line);border-radius:999px;padding:0 7px;margin-inline-end:2px}
.aw-f .tag{padding:6px 10px;font-size:13.5px;min-height:38px}
.aw-f .tag[aria-pressed=true]{border-color:var(--acc);background:var(--acc2);color:var(--acc);font-weight:700}
.aw-f select{min-height:44px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font:inherit;padding:4px 10px}
.aw-it{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin:0 0 8px}
.aw-it h4{margin:0;font-size:16px;overflow-wrap:anywhere}
.aw-it .sm{color:var(--mute);font-size:13px;overflow-wrap:anywhere}
.aw-it .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center}
.aw-st{border-radius:99px;padding:1px 10px;font-size:12.5px;font-weight:700;background:var(--acc2);color:var(--acc)}
.aw-st.w{background:#f6d365;color:#5a3d00}
.aw-pr{font-weight:800;color:var(--acc)}.aw-it .sl-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center}
.awb{display:inline-flex;align-items:center;gap:4px;margin:3px 0 0;border:1px solid #c99a2e;background:#fff4d6;color:#5a3d00;border-radius:99px;padding:2px 10px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;min-height:32px}
html[data-theme=dark] .awb{background:#3a3020;color:#f6d77a}@media (prefers-color-scheme:dark){:root:not([data-theme]) .awb{background:#3a3020;color:#f6d77a}}
.aw-chip{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;min-height:48px;margin:0 0 12px;padding:8px 12px;border:1.5px solid #c99a2e;background:var(--card);color:var(--ink);border-radius:14px;font:inherit;font-weight:700;text-align:right;cursor:pointer}
.aw-chip .sm{font-weight:400;font-size:12.5px;color:var(--mute)}
@media (max-width:600px){.aw-chip .sm{display:none}.aw-chip{min-height:44px;width:auto;display:inline-flex;padding:6px 12px}}
.awm{font-size:13px;margin-inline-start:4px}
.aw-q{width:100%;box-sizing:border-box;font:inherit;border:1.5px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--card);color:var(--ink);min-height:44px}`;
document.head.appendChild(css);

let AW=null,awP=null,f={p:[],st:[],y:[],g:[],c:[],fair:false,price:false,q:''},openP=false,openY=false,openC=false,lim=60,PRICE=null,BYKEY=new Map(),BYPUB=new Map();
let PC={};
let _awRes;const awLoaded=new Promise(r=>_awRes=r);   // بيخلص لما الجوايز تتحمّل (من غير ما يبدأ التحميل)
function load(){if(awP)return awP;awP=fetch('data/awards.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{AW=j;PC={};(AW.prizes||[]).forEach(p=>{PC[p.id]=CN(p.cty);if(p.short&&!SHORT[p.id])SHORT[p.id]=p.short});index()}).catch(()=>{AW={items:[],prizes:[]}});awP.then(()=>_awRes());return awP}
const key=s=>norm(String(s||'').replace(/\(.*?\)|\[.*?\]/g,''));
const toks=s=>norm(s).split(' ').filter(w=>w.length>=3);
const ORD={winner:0,shortlist:1,longlist:2};
function index(){(AW.items||[]).forEach((it,i)=>{it._i=i;const k=key(it.t);if(!BYKEY.has(k))BYKEY.set(k,[]);BYKEY.get(k).push(it);(it.pid||[]).forEach(id=>{if(!BYPUB.has(id))BYPUB.set(id,[]);BYPUB.get(id).push(it)})})}
/* الكتاب ده اترشح لجايزة؟ نفس العنوان، ولو الاتنين ليهم مؤلف لازم يشتركوا في اسم (عشان العناوين القصيرة المتكررة) */
function awardsFor(t,a){
  if(!AW)return [];const k=key(t),L=BYKEY.get(k);if(!L)return [];
  const at=toks(a);
  return L.filter(it=>at.length&&it.a?at.some(w=>toks(it.a).includes(w)):k.length>=6).sort((x,y)=>ORD[x.st]-ORD[y.st]||y.y-x.y);
}
const lbl=it=>`${it.st==='winner'?'🏆 فاز':it.st==='shortlist'?'🏅 القائمة القصيرة':'📜 القائمة الطويلة'} · ${SHORT[it.p]||it.p} ${it.y}`;
/* شارة صغيرة جنب الكتاب في أي قايمة: بتفتح صفحة الجوايز على الكتاب ده */
window.awardTag=function(t,a){const L=awardsFor(t,a);if(!L.length)return '';
  return `<button type="button" class="awb" data-go="awards" data-awq="${esc(t)}" aria-label="${esc(t)}: ${esc(lbl(L[0]))}${L.length>1?' و'+(L.length-1)+' كمان':''}">${esc(lbl(L[0]))}${L.length>1?' +'+(L.length-1).toLocaleString('ar-EG'):''}</button>`};
/* في البحث العام */
window.awardSearch=function(q){if(!AW)return '';const n=norm(q);if(n.length<2)return '';
  const r=(AW.items||[]).filter(it=>norm(it.t+' '+it.a).includes(n)).sort((x,y)=>ORD[x.st]-ORD[y.st]||y.y-x.y).slice(0,4);
  return r.length?'<div class="grp">كتب الجوايز</div>'+r.map(it=>`<button data-go="awards" data-awq="${esc(it.t)}">🏆 <b>${esc(it.t)}</b><div class="sub">${esc(it.a)} · ${esc(lbl(it))}</div></button>`).join(''):''};

/* مين بيبيع العمل ده من دور ومكتبات المعرض (من متاجرهم الأونلاين اللي في الأسعار)، مش الدار الأصلية بس.
   نفس العنوان، وبعدين: متجر الدار الأصلية، أو مؤلف مشترك لو الكتاب في المتجر مكتوب معاه مؤلف،
   أو لو مفيش مؤلف: العنوان لازم يكون مميز (كلمتين و7 حروف، أو كلمة واحدة 8 حروف) عشان العناوين العامة ماتتلخبطش. */
const distinct=k=>{const w=k.split(' ');return (w.length>=2&&k.length>=7)||(w.length===1&&k.length>=8)};
function sellersOf(it){
  if(!booksReady||!GROUPS)return [];
  const k=key(it.t),g=GROUPS.get(k);if(!g||!g.length)return [];
  const at=toks(it.a),own=new Set();
  (it.pid||[]).forEach(id=>{const p=BYID[id];if(p)STORES.forEach(s=>{if((s.publishers||[]).includes(p.name))own.add(s.id)})});
  return g.filter(b=>b.p>0&&(own.has(b.s)||(b.a?at.some(w=>toks(b.a).includes(w)):distinct(k))));
}
let BYSELL=new Map();
let ALLP=new Map();
function computePrices(){PRICE=new Map();SELL=new Map();BYSELL=new Map();ALLP=new Map();(AW.items||[]).forEach((it,i)=>{
  const bs=sellersOf(it);if(!bs.length)return;ALLP.set(i,bs);
  const ok=bs.filter(b=>b.st!==false),best=(ok.length?ok:bs).reduce((m,b)=>b.p<m.p?b:m);PRICE.set(i,best);
  const orig=new Set(it.pid||[]),stands=new Map();
  bs.forEach(b=>storeStands(b.s).forEach(p=>{if(!orig.has(p.id)&&!stands.has(p.id))stands.set(p.id,{p,b})}));
  SELL.set(i,[...stands.values()]);
  [...orig,...stands.keys()].forEach(id=>{if(!BYSELL.has(id))BYSELL.set(id,[]);BYSELL.get(id).push(it)});
})}
let SELL=null;
const fairOf=(it,i)=>(it.pid&&it.pid.length)||(SELL&&SELL.get(i)&&SELL.get(i).length);

function card(it,i){
  const pubs=(it.pid||[]).map(id=>BYID[id]).filter(Boolean),b=PRICE&&PRICE.get(i),s=b&&STORES.find(x=>x.id===b.s),sel=(SELL&&SELL.get(i))||[];
  const st=p=>`<button class="ic" data-go="hall-${p.hall}-${esc(p.stand)}" aria-label="مكان ${esc(p.name)} على خريطة قاعة ${p.hall}">📍 قاعة ${p.hall} · <bdi dir="ltr">${esc(p.stand)}</bdi></button>`;
  const gb=window.grBook||(()=>''),ga=window.grAuthor||(()=>'');
  let h=`<div class="aw-it"><h4>${esc(it.t)} ${gb(it.t,it.a)}</h4><div class="sm">${GEN[it.g]?'<span class="aw-g">'+GEN[it.g]+'</span> ':''}${it.a?'✍️ '+esc(it.a)+' '+ga(it.a):''}${it.tr?' · 🌐 ترجمة: '+esc(it.tr):''}${it.cty?' · '+esc(it.cty):''}</div>`;
  h+=`<div class="row"><span class="aw-st${it.st==='winner'?' w':''}">${STG[it.st]||''}</span><span class="sm">${esc(SHORT[it.p]||it.p)} ${it.y}${it.cat?' · '+esc(it.cat):''}</span></div>`;
  h+=`<div class="row"><span class="sm">🏢 الناشر الأصلي: <b>${it.pub?esc(it.pub):'مش مكتوب في قايمة الجايزة'}</b>${it.pub&&!pubs.length?' (مش في المعرض أو مالقيناهاش)':''}</span>${pubs.map(st).join('')}</div>`;
  if(sel.length)h+=`<div class="row"><span class="sm">🛍️ متاح كمان في المعرض عند:</span>${sel.slice(0,6).map(({p})=>`<button class="ic" data-go="hall-${p.hall}-${esc(p.stand)}" aria-label="${esc(p.name)}، قاعة ${p.hall} جناح ${esc(p.stand)}">${esc(shortName(p.name))} · ق${p.hall} <bdi dir="ltr">${esc(p.stand)}</bdi></button>`).join('')}${sel.length>6?`<span class="sm">و${(sel.length-6).toLocaleString('ar-EG')} كمان</span>`:''}</div>`;
  if(b&&window.sellerLinks)h+=sellerLinks(ALLP.get(i)||[b],it.t);   // كل متجر أونلاين عنده الكتاب بسعره
  if(window.awCardExtra)h+=awCardExtra(it,i);
  return h+`</div>`;
}

let LAST=[];
function renderAwards(){
  const v=$('v-awards');if(!v)return;
  if(!AW){v.innerHTML='<div class="empty">بحمّل قوايم الجوايز…</div>';load().then(renderAwards);return}
  if(!booksReady){ensureBooks().then(()=>{if(curView==='awards'){PRICE=null;renderAwards()}})}
  else if(!PRICE)computePrices();
  const all=(AW.items||[]).map((it,i)=>[it,i]);
  const years=[...new Set(all.map(([x])=>x.y))].sort((a,b)=>b-a);
  const nq=norm(f.q),L=all.filter(([x,i])=>(!window.awExtraFilter||awExtraFilter(x,i))&&(!nq||norm(x.t+' '+x.a+' '+(x.pub||'')).includes(nq))&&(!f.p.length||f.p.includes(x.p))&&(!f.g.length||f.g.includes(x.g))&&(!f.c.length||f.c.includes(PC[x.p]))&&(!f.st.length||f.st.includes(x.st))&&(!f.y.length||f.y.includes(x.y))&&(!f.fair||fairOf(x,i))&&(!f.price||(PRICE&&PRICE.has(i))));
  const nf=all.filter(([x,i])=>fairOf(x,i)).length,np=PRICE?PRICE.size:0;
  let h=`<h2>🏆 كتب الجوايز</h2><p class="lead">الكتب اللي وصلت القوايم الطويلة والقصيرة أو فازت في ${AW.prizes.length.toLocaleString('ar-EG')} جايزة مصرية وعربية (رواية، قصة، شعر، مسرح، أطفال، دراسات، ترجمة…) من ${years[years.length-1]||2017} لـ ${years[0]||2026}: ${all.length.toLocaleString('ar-EG')} عمل، منهم ${nf.toLocaleString('ar-EG')} موجودين في المعرض (عند الدار الأصلية أو دار أو مكتبة تانية)${booksReady?'':' (بنحسب المكتبات…)'}${PRICE?' و'+np.toLocaleString('ar-EG')+' ليهم سعر أونلاين':''}.</p>`;
  h+=`<input class="aw-q" id="aw-q" type="search" placeholder="دوّر باسم الكتاب أو المؤلف أو الدار" autocomplete="off" aria-label="دوّر في كتب الجوايز" value="${esc(f.q)}">`;
  const tg=(attr,v,on,txt)=>`<button class="tag" data-${attr}="${esc(String(v))}" aria-pressed="${on}">${txt}</button>`;
  const gens=Object.keys(GEN).filter(g=>all.some(([x])=>x.g===g)),ctys=[...new Set(AW.prizes.map(p=>PC[p.id]))];
  h+=`<div class="aw-lb">🥇 المنافسة</div><div class="aw-f" role="group" aria-label="المنافسة"><button class="tag" data-aws="" aria-pressed="${!f.st.length}">كل المراحل</button>${Object.entries(STG).map(([k,t])=>`<button class="tag" data-aws="${k}" aria-pressed="${f.st.includes(k)}">${t}</button>`).join('')}</div>`;
  const shownP=AW.prizes.filter(p=>!f.c.length||f.c.includes(PC[p.id]));
  h+=`<details class="aw-d" id="aw-dp"${openP?' open':''}><summary>🏆 جايزة معيّنة${f.p.length?' ('+f.p.length.toLocaleString('ar-EG')+' مختارة)':''} <span class="sm">· ${shownP.length.toLocaleString('ar-EG')} جايزة</span></summary><div class="aw-f" role="group" aria-label="الجايزة">${tg('awp','',!f.p.length,'كل الجوايز')}${shownP.map(p=>tg('awp',p.id,f.p.includes(p.id),esc(SHORT[p.id]||p.name))).join('')}</div></details>`;
  h+=`<div class="aw-f" role="group" aria-label="النوع">${tg('awg','',!f.g.length,'كل الأنواع')}${gens.map(g=>tg('awg',g,f.g.includes(g),GEN[g])).join('')}</div>`;
  h+=`<details class="aw-d" id="aw-dc"${openC?' open':''}><summary>🌍 بلد الجايزة${f.c.length?': '+esc(f.c.join('، ')):' (كل البلاد)'}</summary><div class="aw-f" role="group" aria-label="بلد الجايزة">${tg('awc','',!f.c.length,'كل البلاد')}${ctys.map(c=>tg('awc',c,f.c.includes(c),esc(c))).join('')}</div></details>`;
  h+=`<details class="aw-d" id="aw-dy"${openY?' open':''}><summary>📅 السنة${f.y.length?': '+f.y.slice().sort().join('، '):' (كل السنين)'}</summary><div class="aw-f" role="group" aria-label="السنة">${tg('awy','',!f.y.length,'كل السنين')}${years.map(y=>tg('awy',y,f.y.includes(y),y)).join('')}</div></details>`;
  h+=`<p class="sm" style="margin:2px 0 6px">تقدر تختار أكتر من نوع أو بلد أو جايزة أو مرحلة أو سنة مع بعض.</p>`;
  h+=`<div class="aw-f"><button class="tag" data-awt="fair" aria-pressed="${f.fair}">📍 موجودة في المعرض</button><button class="tag" data-awt="price" aria-pressed="${f.price}"${booksReady?'':' disabled'}>💸 ليها سعر أونلاين${booksReady?'':' (بيحمّل…)'}</button></div>`;
  const none=!f.q&&!f.p.length&&!f.st.length&&!f.y.length&&!f.g.length&&!f.c.length&&!f.fair&&!f.price&&!(window.awHallOn&&awHallOn());
  if(none){LAST=[];h+=`<p class="sm" id="aw-hint" role="status" style="margin:10px 0">اختار من الفلاتر اللي فوق، أو دوّر باسم، وهتظهر الكتب هنا.</p>`}
  else{
  h+=`<p class="sm" style="margin:4px 0 10px">${cn(L.length,'book')} بالاختيارات دي.</p>`;
  LAST=L;if(window.awListExtra)h+=awListExtra(L);
  h+=L.length?L.slice(0,lim).map(([x,i])=>card(x,i)).join(''):'<div class="empty">مفيش أعمال بالاختيارات دي. جرّب تشيل فلتر.</div>';
  if(L.length>lim)h+=`<button class="btn g" id="aw-more" style="width:100%">عرض ${Math.min(60,L.length-lim).toLocaleString('ar-EG')} كمان</button>`;
  }
  if(window.awPageExtra&&!none)h+=awPageExtra();
  h+=`<p class="note">الترتيب بالسنة والجايزة والمرحلة بس، مش ترشيح لدار معيّنة. القوايم من مواقع الجوايز الرسمية والصحافة. «متاح كمان في المعرض عند» معناها إن الدار أو المكتبة دي بتبيع نفس العنوان على موقعها الأونلاين، فغالبًا هتلاقيه في جناحها، بس اتأكد منهم. ده من متاجر الدور اللي الدليل بيسحب أسعارها بس، فممكن تلاقيه كمان عند دور تانية. نفس العنوان لازم يطابق، ولو المتجر كاتب المؤلف لازم يكون هو، وممكن تكون طبعة تانية. كل الجوايز موجودة في «🏆 جايزة معيّنة».</p>`;
  const had=document.activeElement&&document.activeElement.id==='aw-q';v.innerHTML=h;
  if(had){const q=$('aw-q');q.focus();q.setSelectionRange(q.value.length,q.value.length)}
}
window.renderAwards=renderAwards;
/* لـ awards-plus.js: القوايم والأماكن والأسعار */
window.awSetFilter=o=>{f={p:[],st:[],y:[],g:[],c:[],fair:false,price:false,q:'',...o};lim=60;if(curView==='awards')renderAwards();else go('awards')};
window.AWX={loaded:()=>awLoaded,ready:()=>!!AW,live:()=>(AW&&AW.live)||[],items:()=>(AW&&AW.items)||[],load,key,toks,lbl,SHORT,STG,ORD,byKey:k=>BYKEY.get(k)||[],byPub:id=>BYPUB.get(id)||[],bySell:id=>BYSELL.get(id)||[],
  ensure:()=>{if(AW&&booksReady&&!PRICE)computePrices();return !!PRICE},sell:i=>(SELL&&SELL.get(i))||[],price:i=>PRICE&&PRICE.get(i),last:()=>LAST,rerender:()=>{if(curView==='awards')renderAwards()}};

document.addEventListener('click',e=>{
  const t=e.target.closest('[data-awp],[data-aws],[data-awy],[data-awg],[data-awc],[data-awt],#aw-more');if(!t||curView!=='awards')return;
  if(t.id==='aw-more'){lim+=60;renderAwards();return}
  const tog=(k,v)=>{if(v==='')f[k]=[];else{const a=f[k],i=a.indexOf(v);if(i>=0)a.splice(i,1);else a.push(v)}};   // اختيار متعدد: الدوسة بتضيف أو بتشيل، و«كل…» بتمسح
  if(t.dataset.awp!==undefined)tog('p',t.dataset.awp);
  else if(t.dataset.aws!==undefined)tog('st',t.dataset.aws);
  else if(t.dataset.awg!==undefined)tog('g',t.dataset.awg);
  else if(t.dataset.awc!==undefined)tog('c',t.dataset.awc);
  else if(t.dataset.awy!==undefined)tog('y',t.dataset.awy===''?'':+t.dataset.awy);
  else if(t.dataset.awt)f[t.dataset.awt]=!f[t.dataset.awt];
  lim=60;renderAwards();
});
let qt=0;document.addEventListener('input',e=>{if(e.target&&e.target.id==='aw-q'){clearTimeout(qt);qt=setTimeout(()=>{f.q=e.target.value;lim=60;renderAwards()},200)}});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.id==='aw-dp')openP=d.open;if(d&&d.id==='aw-dy')openY=d.open;if(d&&d.id==='aw-dc')openC=d.open},true);
// شارة كتاب أو نتيجة بحث: افتح الصفحة على الكتاب ده بس
document.addEventListener('click',e=>{const b=e.target.closest('[data-awq]');if(!b)return;f={p:[],st:[],y:[],g:[],c:[],fair:false,price:false,q:b.dataset.awq};lim=60;if(curView==='awards')renderAwards()},true);

const sec=document.createElement('section');sec.className='view';sec.id='v-awards';
(document.querySelector('main')||$('v-home').parentNode).appendChild(sec);
const after=document.querySelector('#v-home .fam-card')||document.querySelector('#v-home .acts');
if(after){const b=document.createElement('button');b.className='aw-card';b.setAttribute('data-go','awards');b.innerHTML='<span style="font-size:30px" aria-hidden="true">🏆</span><span style="flex:1"><b>كتب الجوايز</b><span class="sm">روايات وشعر ومسرح وأطفال ودراسات من 33 جايزة مصرية وعربية: فين دارها في المعرض وسعرها أونلاين</span></span><span aria-hidden="true">←</span>';after.insertAdjacentElement('afterend',b)}

/* اختصار «كتب الجوايز» في كل الصفحات الرئيسية */
const chip=()=>{const b=document.createElement('button');b.type='button';b.className='aw-chip';b.setAttribute('data-go','awards');b.innerHTML='<span aria-hidden="true" style="font-size:22px">🏆</span><span style="flex:1">كتب الجوايز <span class="sm">· البوكر وكتارا والشيخ زايد ومعرض القاهرة وغيرها</span></span><span aria-hidden="true">←</span>';return b};
[['v-halls','h2'],['v-list','h2'],['v-tour','h2'],['v-mybooks','h2'],['v-prices','h2'],['v-hall','#hall-list-t']].forEach(([v,sel])=>{const s=$(v);if(!s)return;const t=s.querySelector(sel);if(!t)return;
  if(sel==='h2')t.insertAdjacentElement('afterend',chip());else t.parentNode.insertBefore(chip(),t)});

/* 🏆 جنب الدار اللي ليها كتب في الجوايز (القاعات، كل الدور، جولتي) */
const _pbox=window.pbox;
if(typeof _pbox==='function')window.pbox=function(p){const h=_pbox.apply(this,arguments);const n=BYPUB.get(p.id);return n?h.replace(/<\/button>$/,`<span class="awm" title="ليها ${n.length} كتاب في الجوايز" aria-label="ليها كتب في قوايم الجوايز">🏆</span></button>`):h};
function markTour(){document.querySelectorAll('#v-tour .pbox').forEach(el=>{if(el.querySelector('.awm'))return;const a=el.querySelector('[data-add]');const id=a&&+a.dataset.add;const n=id&&BYPUB.get(id);if(n){const nm=el.querySelector('.nm');if(nm)nm.insertAdjacentHTML('beforeend',' <span class="awm" aria-label="ليها كتب في قوايم الجوايز">🏆</span>')}})}
const _tour=window.renderTour;
if(typeof _tour==='function')window.renderTour=function(){const r=_tour.apply(this,arguments);try{markTour()}catch(_){}return r};

/* صفحة الدار: كتبها اللي في الجوايز */
const _pub=window.renderPub;
if(typeof _pub==='function')window.renderPub=function(p){const r=_pub.apply(this,arguments);try{
  if(AW&&booksReady&&!PRICE)computePrices();
  const L=[...new Set([...(BYPUB.get(p.id)||[]),...(BYSELL.get(p.id)||[])])].sort((x,y)=>y.y-x.y||ORD[x.st]-ORD[y.st]);if(!L.length)return r;
  const mine=new Set(BYPUB.get(p.id)||[]);
  const box=document.createElement('div');box.className='aw-pub';
  box.innerHTML=`<div class="sec" style="margin-top:14px">🏆 كتب جوايز عند الدار دي (${L.length.toLocaleString('ar-EG')})</div>`+L.slice(0,8).map(it=>`<div class="aw-it"><h4>${esc(it.t)}</h4><div class="sm">${it.a?'✍️ '+esc(it.a):''} · ${mine.has(it)?'من نشر الدار دي':'🏢 الناشر الأصلي: '+esc(it.pub||'مش مكتوب')}</div><div class="row"><span class="aw-st${it.st==='winner'?' w':''}">${STG[it.st]}</span><span class="sm">${esc(SHORT[it.p]||it.p)} ${it.y}${it.cat?' · '+esc(it.cat):''}</span></div></div>`).join('')+`<button class="ic" data-go="awards" data-awq="">كل روايات الجوايز ←</button>`;
  const c=$('pub-card'),sh=c&&c.querySelector('.shop');if(sh)sh.parentNode.insertBefore(box,sh);else if(c)c.appendChild(box);
}catch(_){}return r};

/* لما القوايم تتحمّل بعد ما الصفحة اترسمت: نعيد رسم الصفحة الحالية من غير ما نغيّر مكان الزائر */
// الملف كبير (حوالي ١٫٢ ميجا) والرئيسية مش محتاجاه: بيتحمّل بعد ما الرئيسية تهدى، أو على طول لو الزائر فتح صفحة تانية أو داس على البحث
const awStart=new Promise(res=>{
  const now=()=>res(),home=()=>!location.hash||location.hash==='#home'||location.hash==='#';
  if(!home())return now();
  addEventListener('hashchange',()=>{if(!home())now()});
  document.addEventListener('focusin',e=>{if(e.target&&e.target.matches&&e.target.matches('input,textarea'))now()});
  const idle=window.requestIdleCallback||(f=>setTimeout(f,1));
  const later=()=>setTimeout(()=>idle(now,{timeout:3000}),3000);
  if(document.readyState==='complete')later();else addEventListener('load',later,{once:true});
});
awStart.then(load).then(()=>{const y=scrollY;try{
  if(curView==='prices'&&typeof renderPrices==='function'){const pq=$('pq');if(pq&&pq.value&&typeof searchBooks==='function')searchBooks(pq.value)}
  else if(curView==='mybooks')renderWish();else if(curView==='tour')renderTour();
  else if(['hall','list','pub'].includes(curView)&&typeof route==='function')route();
}catch(_){}scrollTo(0,y)});
if(location.hash==='#awards'&&typeof route==='function')route();
})();
