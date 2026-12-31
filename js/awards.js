/* 🏆 روايات الجوايز: القوايم الطويلة والقصيرة والفايزين في الجوايز العربية (2017-2026) من data/awards.json.
   بيتحمّل بعد family.js. كل عمل مكتوب بمصدره في الملف. الربط بالمعرض: دار النشر (pid من tools/build_awards.py)،
   والسعر أونلاين من نفس كتب صفحة الأسعار (نفس العنوان، ولازم المؤلف أو الدار يطابقوا). الترتيب بالسنة والجايزة بس، مش ترشيح. */
(function(){
const SHORT={ipaf:'البوكر العربية',katara:'كتارا',zayed:'الشيخ زايد',multaqa:'الملتقى للقصة',mahfouz:'نجيب محفوظ',sawiris:'ساويرس'};
const STG={winner:'🏆 فاز',shortlist:'القائمة القصيرة',longlist:'القائمة الطويلة'};
const css=document.createElement('style');
css.textContent=`.aw-card{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;min-height:64px;margin:0 0 14px;padding:12px 14px;border:2px solid #c99a2e;background:var(--card);color:var(--ink);border-radius:16px;font:inherit;text-align:right;cursor:pointer}
.aw-card .sm{font-size:12.5px;color:var(--mute);display:block}
.aw-f{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.aw-f .tag[aria-pressed=true]{border-color:var(--acc);background:var(--acc2);color:var(--acc);font-weight:700}
.aw-f select{min-height:44px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font:inherit;padding:4px 10px}
.aw-it{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin:0 0 8px}
.aw-it h4{margin:0;font-size:16px;overflow-wrap:anywhere}
.aw-it .sm{color:var(--mute);font-size:13px;overflow-wrap:anywhere}
.aw-it .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center}
.aw-st{border-radius:99px;padding:1px 10px;font-size:12.5px;font-weight:700;background:var(--acc2);color:var(--acc)}
.aw-st.w{background:#f6d365;color:#5a3d00}
.aw-pr{font-weight:800;color:var(--acc)}`;
document.head.appendChild(css);

let AW=null,awP=null,f={p:'',st:'',y:0,fair:false,price:false},lim=60,PRICE=null;
function load(){return awP||(awP=fetch('data/awards.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{AW=j}).catch(()=>{AW={items:[],prizes:[]}}))}
const key=s=>norm(String(s||'').replace(/\(.*?\)|\[.*?\]/g,''));
const toks=s=>norm(s).split(' ').filter(w=>w.length>=3);

/* أرخص سعر أونلاين للعمل: نفس العنوان + (مؤلف مشترك أو متجر الدار نفسها) */
function priceOf(it){
  if(!booksReady||!GROUPS)return null;
  const g=GROUPS.get(key(it.t));if(!g||!g.length)return null;
  const at=toks(it.a),own=new Set();
  (it.pid||[]).forEach(id=>{const p=BYID[id];if(p)STORES.forEach(s=>{if((s.publishers||[]).includes(p.name))own.add(s.id)})});
  const ok=g.filter(b=>b.p>0&&b.st!==false&&(own.has(b.s)||(b.a&&at.some(w=>toks(b.a).includes(w)))));
  if(!ok.length)return null;
  return ok.reduce((m,b)=>b.p<m.p?b:m);
}
function computePrices(){PRICE=new Map();(AW.items||[]).forEach((it,i)=>{const b=priceOf(it);if(b)PRICE.set(i,b)})}

function card(it,i){
  const pubs=(it.pid||[]).map(id=>BYID[id]).filter(Boolean),b=PRICE&&PRICE.get(i),s=b&&STORES.find(x=>x.id===b.s);
  let h=`<div class="aw-it"><h4>${esc(it.t)}</h4><div class="sm">${it.a?'✍️ '+esc(it.a):''}${it.cty?' · '+esc(it.cty):''}${it.pub?' · '+esc(it.pub):''}</div>`;
  h+=`<div class="row"><span class="aw-st${it.st==='winner'?' w':''}">${STG[it.st]||''}</span><span class="sm">${esc(SHORT[it.p]||it.p)} ${it.y}${it.cat?' · '+esc(it.cat):''}</span></div>`;
  if(pubs.length||b){
    h+=`<div class="row">`;
    pubs.forEach(p=>{h+=`<button class="ic" data-go="hall-${p.hall}-${esc(p.stand)}" aria-label="مكان ${esc(p.name)} على خريطة قاعة ${p.hall}">📍 قاعة ${p.hall} · <bdi dir="ltr">${esc(p.stand)}</bdi></button>`});
    if(b)h+=`<span class="aw-pr">${fmt(b.p,b.c)}</span><button class="ic" data-utm data-leave="${esc(b.u)}" aria-label="تصفّح ${esc(it.t)} على موقع ${esc(s?s.name:'')}">🌐 ${esc(s?s.name:'الموقع')}</button>`;
    h+=`</div>`;
  }
  return h+`</div>`;
}

function renderAwards(){
  const v=$('v-awards');if(!v)return;
  if(!AW){v.innerHTML='<div class="empty">بحمّل قوايم الجوايز…</div>';load().then(renderAwards);return}
  if(!booksReady){ensureBooks().then(()=>{if(curView==='awards'){PRICE=null;renderAwards()}})}
  else if(!PRICE)computePrices();
  const all=(AW.items||[]).map((it,i)=>[it,i]);
  const years=[...new Set(all.map(([x])=>x.y))].sort((a,b)=>b-a);
  const L=all.filter(([x,i])=>(!f.p||x.p===f.p)&&(!f.st||x.st===f.st)&&(!f.y||x.y===f.y)&&(!f.fair||(x.pid&&x.pid.length))&&(!f.price||(PRICE&&PRICE.has(i))));
  const nf=all.filter(([x])=>x.pid&&x.pid.length).length,np=PRICE?PRICE.size:0;
  let h=`<h2>🏆 روايات الجوايز</h2><p class="lead">الأعمال اللي وصلت القوايم الطويلة والقصيرة أو فازت في ${AW.prizes.length.toLocaleString('ar-EG')} جوايز عربية للأدب والرواية من ${years[years.length-1]||2017} لـ ${years[0]||2026}: ${all.length.toLocaleString('ar-EG')} عمل، منهم ${nf.toLocaleString('ar-EG')} دارهم في المعرض${PRICE?' و'+np.toLocaleString('ar-EG')+' ليهم سعر أونلاين':''}.</p>`;
  h+=`<div class="aw-f" role="group" aria-label="الجايزة"><button class="tag" data-awp="" aria-pressed="${!f.p}">كل الجوايز</button>${AW.prizes.map(p=>`<button class="tag" data-awp="${esc(p.id)}" aria-pressed="${f.p===p.id}">${esc(SHORT[p.id]||p.name)}</button>`).join('')}</div>`;
  h+=`<div class="aw-f" role="group" aria-label="المرحلة"><button class="tag" data-aws="" aria-pressed="${!f.st}">كل المراحل</button>${Object.entries(STG).map(([k,t])=>`<button class="tag" data-aws="${k}" aria-pressed="${f.st===k}">${t}</button>`).join('')}</div>`;
  h+=`<div class="aw-f"><select id="aw-y" aria-label="السنة"><option value="0">كل السنين</option>${years.map(y=>`<option value="${y}"${f.y===y?' selected':''}>${y}</option>`).join('')}</select><button class="tag" data-awt="fair" aria-pressed="${f.fair}">📍 دارها في المعرض</button><button class="tag" data-awt="price" aria-pressed="${f.price}"${booksReady?'':' disabled'}>💸 ليها سعر أونلاين${booksReady?'':' (بيحمّل…)'}</button></div>`;
  h+=`<p class="sm" style="margin:4px 0 10px">${cn(L.length,'book')} بالاختيارات دي.</p>`;
  h+=L.length?L.slice(0,lim).map(([x,i])=>card(x,i)).join(''):'<div class="empty">مفيش أعمال بالاختيارات دي. جرّب تشيل فلتر.</div>';
  if(L.length>lim)h+=`<button class="btn g" id="aw-more" style="width:100%">عرض ${Math.min(60,L.length-lim).toLocaleString('ar-EG')} كمان</button>`;
  h+=`<p class="note">الترتيب بالسنة والجايزة والمرحلة بس، مش ترشيح لدار معيّنة. القوايم من مواقع الجوايز الرسمية والصحافة، وكل عمل ليه مصدره في <bdi dir="ltr">data/awards.json</bdi>. السعر بيظهر بس لو نفس العنوان لقيناه بنفس المؤلف أو في متجر الدار نفسها، وممكن يكون طبعة تانية. الجوايز: البوكر العربية، وكتارا (الروايات المنشورة)، والشيخ زايد (الآداب وأدب الطفل)، والملتقى للقصة القصيرة، ونجيب محفوظ، وساويرس (الرواية والقصة).</p>`;
  v.innerHTML=h;
}
window.renderAwards=renderAwards;

document.addEventListener('click',e=>{
  const t=e.target.closest('[data-awp],[data-aws],[data-awt],#aw-more');if(!t||curView!=='awards')return;
  if(t.id==='aw-more'){lim+=60;renderAwards();return}
  if(t.dataset.awp!==undefined)f.p=t.dataset.awp;
  else if(t.dataset.aws!==undefined)f.st=t.dataset.aws;
  else if(t.dataset.awt)f[t.dataset.awt]=!f[t.dataset.awt];
  lim=60;renderAwards();
});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='aw-y'){f.y=+e.target.value||0;lim=60;renderAwards()}});

const sec=document.createElement('section');sec.className='view';sec.id='v-awards';
(document.querySelector('main')||$('v-home').parentNode).appendChild(sec);
const after=document.querySelector('#v-home .fam-card')||document.querySelector('#v-home .acts');
if(after){const b=document.createElement('button');b.className='aw-card';b.setAttribute('data-go','awards');b.innerHTML='<span style="font-size:30px" aria-hidden="true">🏆</span><span style="flex:1"><b>روايات الجوايز</b><span class="sm">البوكر وكتارا والشيخ زايد وغيرها: فين دارها في المعرض وسعرها أونلاين</span></span><span aria-hidden="true">←</span>';after.insertAdjacentElement('afterend',b)}
if(location.hash==='#awards'&&typeof route==='function')route();
})();
