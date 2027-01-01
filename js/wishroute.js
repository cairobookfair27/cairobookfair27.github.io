/* ترتيب قائمتي بمسار الزيارة: زرار «🧭 رتّب حسب مسار الجولة» بيرتّب الكتب جوه كل مجموعة في «قائمتي» (لسه هتشتريهم / اشتريتهم)
   قاعة بقاعة وبأقصر مسار ماشي بين الأجنحة (نفس خوارزمية js/planner.js). الترتيب شكل عرض بس، مابيغيّرش القايمة المحفوظة.
   بيتحمّل بعد budget.js عشان بيركب فوق renderWish بعده. الاختيار محفوظ على الموبايل (cibf27_wish_route). */
(function(){
  if(typeof renderWish!=='function'||typeof store==='undefined')return;
  const orig=renderWish;
  const css=document.createElement('style');
  css.textContent='.wroute{min-height:44px;width:100%;margin:8px 0 0}.wroute[aria-pressed=true]{background:var(--acc);color:#fff;border-color:var(--acc)}.wpos{display:inline-block;font-weight:800;color:var(--acc);margin-inline-end:4px}';
  document.head.appendChild(css);
  const on=()=>store.get('wish_route',false)===true;
  function rank(){
    const el=document.getElementById('mb-list');if(!el||typeof window.routeOrder!=='function')return;
    const wrap=el.querySelector('.wish');if(!wrap)return;
    const rows=[...wrap.querySelectorAll('.wrow')];
    const pubsOf=r=>[...r.querySelectorAll('a[href^="#pub-"]')].map(a=>+a.getAttribute('href').slice(5)).filter(Boolean);
    const all=rows.flatMap(pubsOf);
    if(!all.length)return;
    const pos=new Map(window.routeOrder(all).map((id,i)=>[id,i]));
    const rk=r=>{const a=pubsOf(r).map(id=>pos.get(id)).filter(v=>v!==undefined);return a.length?Math.min(...a):1e9};
    wrap.querySelectorAll('.wgrp').forEach(g=>{
      const list=[...g.querySelectorAll('.wrow')].map((r,i)=>({r,i,k:rk(r)})).sort((a,b)=>a.k-b.k||a.i-b.i);
      list.forEach(x=>g.appendChild(x.r));
    });
    // رقم الترتيب جنب اسم الكتاب (اللي ليهم جناح بس)، عشان قارئ الشاشة يسمع الترتيب
    wrap.querySelectorAll('.wrow').forEach(r=>{const b=r.querySelector('.grow>b');if(!b||b.querySelector('.wpos'))return;const k=rk(r);if(k<1e9){const s=document.createElement('span');s.className='wpos';s.textContent='محطة '+(k+1).toLocaleString('ar-EG')+' ·';s.setAttribute('aria-label','المحطة رقم '+(k+1).toLocaleString('ar-EG')+' في المسار،');b.prepend(s)}});
  }
  function enhance(){
    const el=document.getElementById('mb-list');if(!el)return;
    const wrap=el.querySelector('.wish');if(!wrap||!wrap.querySelector('a[href^="#pub-"]')||typeof window.routeOrder!=='function')return;
    const btn=document.createElement('button');btn.type='button';btn.className='btn g wroute';btn.id='wroute';
    const paint=()=>{btn.setAttribute('aria-pressed',on());btn.textContent=on()?'✅ مرتّبة حسب مسار الجولة · رجّعها زي ما كانت':'🧭 رتّب حسب مسار الجولة'};
    paint();btn.onclick=()=>{store.set('wish_route',!on());renderWish();const b=document.getElementById('wroute');if(b)b.focus();toast(on()?'اترتّبت بأقصر مسار بين الأجنحة':'رجعت زي ما كانت')};
    const anchor=wrap.querySelector('.btns');anchor?wrap.insertBefore(btn,anchor):wrap.appendChild(btn);
    if(on())rank();
  }
  renderWish=function(){orig.apply(this,arguments);try{enhance()}catch(e){console.error(e)}};
})();
