/* ميزانيتي — إجمالي قايمتي + ميزانية اختيارية + «اشتريته». بتتركّب فوق renderWish من غير ما تغيّر شكل التخزين:
   cibf27_wish كما هي، وcibf27_bought (مفاتيح الكتب المشتراة) وcibf27_budget (رقم الميزانية) مفاتيح منفصلة. */
(function(){
  if(typeof renderWish!=='function'||typeof store==='undefined')return;
  const orig=renderWish;
  const AR='٠١٢٣٤٥٦٧٨٩',NOTE='الأرقام حسب الأسعار المنقولة من مواقع الدور وقابلة للتغيّر، والسعر في المعرض ممكن يختلف.';
  const css=document.createElement('style');
  css.textContent='.bgt{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px;margin:8px 0}'+
  '.bgt label{display:block;font-weight:700;margin-bottom:4px}.bgt input{width:100%;box-sizing:border-box;min-height:44px;font-size:16px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg,#fff);color:inherit}'+
  '.bgt .bl{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:3px 0;font-size:14px}.bgt .bl b{font-size:16px}'+
  '.bgt .bar{height:12px;border-radius:8px;background:var(--line);overflow:hidden;margin:8px 0 4px}.bgt .bar i{display:block;height:100%;background:#2f8a4a;transition:width .2s}.bgt .bar.over i{background:#c0392b}'+
  '.bgt .msg{font-weight:800;font-size:15px;margin-top:4px}.bgt .msg.over{color:#c0392b}.bgt .msg.ok{color:#2f8a4a}'+
  '.wgrp{margin:10px 0 0}.wgrp h3{font-size:15px;margin:8px 0 2px}.wbought{min-height:44px;min-width:44px;margin-top:6px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:inherit;font:inherit;font-size:14px;cursor:pointer}'+
  '.wbought[aria-pressed=true]{background:#2f8a4a;border-color:#2f8a4a;color:#fff;font-weight:700}.wrow.done b{text-decoration:line-through;opacity:.75}';
  document.head.appendChild(css);
  const num=v=>{const s=String(v||'').replace(/[٠-٩]/g,d=>AR.indexOf(d)).replace(/[٫,]/g,'.').replace(/[،\s]/g,'').replace(/[^0-9.]/g,'');const n=parseFloat(s);return isFinite(n)&&n>0?n:0};
  const money=n=>'حوالي '+fmt(Math.round(n*100)/100);
  const getBought=()=>{const a=store.get('bought',[]);return Array.isArray(a)?a:[]};

  function enhance(){
    const el=$('mb-list'); if(!el)return;
    let bought=getBought().filter(k=>wish.some(w=>w.k===k));
    if(bought.length!==getBought().length)store.set('bought',bought);
    const wrap=el.querySelector('.wish'); if(!wrap||!wish.length)return;
    const rows=[...wrap.querySelectorAll('.wrow')];
    const priced=[],nop=[],done=[];let S=0,R=0;
    rows.forEach(r=>{
      const ub=r.querySelector('[data-unwish]'); if(!ub)return;
      const k=ub.dataset.unwish,g=GROUPS.get(k);let p=0;
      try{if(g&&g.length){const b=best(g);p=Number(b.p)>0&&isFinite(b.p)?Number(b.p):0}}catch(_){}
      const isB=bought.includes(k);
      const grow=r.querySelector('.grow');
      const t=(wish.find(w=>w.k===k)||{}).t||'';
      const btn=document.createElement('button');btn.type='button';btn.className='wbought';btn.dataset.bought=k;btn.setAttribute('aria-pressed',isB);
      btn.textContent=isB?'✓ اشتريته · إلغاء':'اشتريته؟ علّم ✓';
      btn.setAttribute('aria-label',(isB?'شيل علامة الشراء: ':'علّم إنك اشتريت: ')+t);
      if(grow)grow.appendChild(btn);
      if(isB){r.classList.add('done');done.push(r);if(p)S+=p}
      else if(p){priced.push(r);R+=p}else nop.push(r);
      if(isB&&!p){/* مشتري من غير سعر: مش داخل في الحساب */}
    });
    const groups=[['ls','لسه هتشتريهم',priced],['np','من غير سعر دلوقتي (مش داخلين في الإجمالي)',nop],['dn','اشتريتهم ✓',done]];
    rows.forEach(r=>r.remove());
    const anchor=wrap.querySelector('.btns');
    groups.forEach(([id,h,list])=>{if(!list.length)return;const d=document.createElement('div');d.className='wgrp';d.innerHTML=`<h3>${h} (${list.length.toLocaleString('ar-EG')})</h3>`;list.forEach(r=>d.appendChild(r));wrap.insertBefore(d,anchor)});
    // لوحة الميزانية
    const panel=document.createElement('div');panel.className='bgt';
    panel.innerHTML=`<label for="bgt-in">ميزانيتي (اختياري)</label><input id="bgt-in" inputmode="decimal" autocomplete="off" placeholder="اكتب المبلغ بالجنيه، مثلاً ١٥٠٠"><div id="bgt-out" aria-live="polite"></div><p class="sm" style="margin:6px 0 0">${NOTE}</p>`;
    const tot=wrap.querySelector('.tot'); tot.insertAdjacentElement('afterend',panel);
    const inp=panel.querySelector('#bgt-in'),out=panel.querySelector('#bgt-out');
    const B0=Number(store.get('budget',0))||0; if(B0>0)inp.value=B0.toLocaleString('ar-EG',{useGrouping:false});
    const upd=()=>{
      const B=num(inp.value),T=S+R;let h='';
      h+=`<div class="bl"><span>لسه هتشتري (${cn(priced.length,'book')})</span><b>${money(R)}</b></div>`;
      if(done.length)h+=`<div class="bl"><span>اشتريت (${cn(done.length,'book')})</span><b>${money(S)}</b></div>`;
      if(nop.length)h+=`<div class="sm">${cn(nop.length,'book')} من غير سعر، مش محسوبين.</div>`;
      if(B>0){
        const left=B-T,over=left<0,pct=Math.min(100,Math.round(T/B*100));
        h+=`<div class="bar${over?' over':''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="نسبة المستخدم من الميزانية" aria-valuetext="${pct.toLocaleString('ar-EG')}٪ من الميزانية"><i style="width:${pct}%"></i></div>`;
        h+=`<div class="msg ${over?'over':'ok'}">${over?'عدّيت الميزانية بـ '+money(-left):'فاضلك '+money(left)+' من الميزانية'}</div><div class="sm">${pct.toLocaleString('ar-EG')}٪ من ميزانية ${fmt(B)} (بحساب اللي اشتريته واللي لسه).</div>`;
      }
      out.innerHTML=h;
    };
    inp.addEventListener('input',()=>{const B=num(inp.value);store.set('budget',B>0?B:0);upd()});
    upd();
  }
  renderWish=function(){orig.apply(this,arguments);try{enhance()}catch(e){console.error(e)}};
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-bought]'); if(!b)return;
    const k=b.dataset.bought,a=getBought(),i=a.indexOf(k);
    if(i>=0){a.splice(i,1);toast('رجعته لـ «لسه هتشتريهم»')}else{a.push(k);toast('اتعلّم إنك اشتريته ✓')}
    store.set('bought',a);renderWish();
    const nb=document.querySelector('[data-bought="'+(window.CSS&&CSS.escape?CSS.escape(k):k)+'"]');if(nb)nb.focus();
  });
})();
