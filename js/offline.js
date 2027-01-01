// تحميل الأسعار للاستخدام من غير نت جوه المعرض (النت هناك ضعيف عادةً)
(()=>{
  if(!('caches' in window))return;
  const KEY='cibf27_offpack',PC='cibf27-prices',$=id=>document.getElementById(id);
  const ar=n=>Number(n).toLocaleString('ar-EG');
  const get=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch(_){return null}};
  const when=t=>new Date(t).toLocaleString('ar-EG',{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'});
  let busy=false;
  function view(extra){
    const el=$('offcard');if(!el)return;
    const s=get();
    el.innerHTML=`<div class="datainfo" style="margin-top:10px"><b>📥 الأسعار من غير نت</b>
      <p class="sm" style="margin:6px 0">النت جوه المعرض ممكن يبقى ضعيف. حمّل الأسعار مرة واحدة، وتفضل شغالة بعد كده من غير نت.</p>
      ${s?`<p class="sm" style="margin:6px 0">✅ محمّلة على جهازك: ${ar(s.n)} متجر (${ar(s.mb)} ميجا)، آخر تحميل ${esc(when(s.t))}. الأسعار حسب الموقع الرسمي وقت التحميل، وممكن تختلف.</p>`:''}
      ${extra?`<p class="sm" role="status" aria-live="polite" style="margin:6px 0;font-weight:700">${extra}</p>`:''}
      <button class="btn ok" id="offgo" style="width:100%"${busy?' disabled':''}>${busy?'بيحمّل…':s?'🔄 حدّث الأسعار المحمّلة':'📥 حمّل الأسعار للاستخدام من غير نت'}</button></div>`;
    const b=$('offgo');if(b&&!busy)b.onclick=download;
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  async function download(){
    if(busy)return;busy=true;view('بيجهّز القايمة…');
    try{
      const idx=await (await fetch('data/books-index.json',{cache:'no-cache'})).json();
      const ids=Object.keys(idx.counts||{}).filter(k=>idx.counts[k]>0);
      const c=await caches.open(PC);let done=0,bytes=0,fail=0,q=ids.slice();
      const worker=async()=>{while(q.length){const id=q.shift(),u='data/books/'+id+'.json';
        try{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw 0;bytes+=(await r.clone().arrayBuffer()).byteLength;await c.put(u,r)}catch(_){fail++}
        done++;view(`بيحمّل ${ar(done)} من ${ar(ids.length)}…`)}};
      await Promise.all([worker(),worker(),worker(),worker()]);
      await c.put('data/books-index.json',await fetch('data/books-index.json',{cache:'no-cache'}));
      // ملفات البحث والإضافات: من غيرها البحث بالعنوان والمؤلف مايشتغلش من غير نت
      for(const u of ['data/search-titles.json','data/price-drops.json','data/pubmap.json','data/facilities.json']){
        try{const r=await fetch(u,{cache:'no-cache'});if(r.ok){bytes+=(await r.clone().arrayBuffer()).byteLength;await c.put(u,r)}}catch(_){}}
      busy=false;
      if(fail){view(`⚠️ ${ar(fail)} متجر ماتحمّلوش. جرّب تاني لما النت يبقى أحسن.`)}
      else{localStorage.setItem(KEY,JSON.stringify({t:Date.now(),n:ids.length,mb:Math.max(1,Math.round(bytes/1048576))}));view('تم التحميل ✓')}
    }catch(_){busy=false;view('⚠️ التحميل ماكملش. اتأكد من النت وجرّب تاني.')}
  }
  // شريط بيظهر لما النت يقطع
  function bar(){let b=$('offbar');if(!b){b=document.createElement('div');b.id='offbar';b.setAttribute('role','status');b.style.cssText='display:none;background:#8a4b00;color:#fff;font-size:13px;text-align:center;padding:6px 10px;position:sticky;top:0;z-index:60';document.body.prepend(b)}
    const s=get();b.textContent='📴 إنت من غير نت. الخرايط شغالة، والأسعار '+(s?'من آخر تحميل ('+when(s.t)+')':'ممكن ماتكونش ظاهرة')+'.';b.style.display=navigator.onLine?'none':'block'}
  addEventListener('online',bar);addEventListener('offline',bar);
  addEventListener('DOMContentLoaded',()=>{view();bar()});
  if(document.readyState!=='loading'){view();bar()}
})();
