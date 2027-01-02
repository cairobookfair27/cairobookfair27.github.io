// جولة تعريفية من ٣ خطوات أول زيارة بس، وتتفتح تاني من صفحة المعلومات
(()=>{
  const KEY='cibf27_onb',$=id=>document.getElementById(id);
  const seen=()=>{try{return !!localStorage.getItem(KEY)}catch(_){return true}};
  const mark=()=>{try{localStorage.setItem(KEY,'1')}catch(_){}};
  const css=document.createElement('style');
  css.textContent=`#onbdlg{width:calc(100% - 24px);max-width:420px;max-height:calc(100dvh - 24px);overflow:auto;font-size:16px;line-height:1.7;box-sizing:border-box}
#onbdlg h3{margin:0 0 6px;font-size:20px}#onbdlg h3:focus{outline:none}
#onbdlg .onb-n{margin:0 0 8px;font-size:16px;color:var(--ink);opacity:.8}
#onbdlg .onb-l{display:grid;gap:8px;margin:10px 0}
#onbdlg .onb-l button,#onbdlg .onb-f button{min-height:48px;font-size:16px;font-family:inherit;text-align:start;justify-content:flex-start}
#onbdlg .onb-f{display:grid;gap:8px;margin-top:12px}
#onbdlg .onb-tip{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--acc2);color:var(--ink);margin:10px 0}
#onbdlg .onb-skip{background:transparent;color:var(--acc);border:1.5px solid var(--line);justify-content:center!important;text-align:center!important}`;
  document.head.appendChild(css);
  const dlg=document.createElement('dialog');dlg.id='onbdlg';dlg.setAttribute('aria-labelledby','onb-t');
  document.body.appendChild(dlg);
  const CH=[
    {k:'book',e:'📖',t:'كتاب معيّن',h:'prices'},
    {k:'pub',e:'🏪',t:'دار نشر معيّنة',h:'halls'},   // الدار: صفحتها ومكانها على الخريطة (من البحث اللي فوق)، مش الأسعار
    {k:'hall',e:'🗺️',t:'قاعة أو جناح معيّن',h:'halls'},
    {k:'tour',e:'🚶',t:'أتفرّج وأعمل جولة',h:'tour'},
    {k:'kids',e:'🧒',t:'كتب لأطفالي',h:'prices'}
  ];
  let step=1,pick=null,opener=null;
  const render=()=>{
    const n=`<p class="onb-n" aria-hidden="true">الخطوة ${['١','٢','٣'][step-1]} من ٣</p>`;
    const skip='<button class="btn g onb-skip" data-onb="skip">تخطّي</button>';
    if(step===1)dlg.innerHTML=`${n}<h3 id="onb-t" tabindex="-1">أهلاً بيك في بوصلة المعرض 🧭</h3><p style="margin:0">دليل غير رسمي بيساعدك تلاقي مكان الدار اللي بتدوّر عليها، وتشوف الأسعار المنشورة على مواقع الدور والمتاجر. هنسألك سؤال واحد بس وتبدأ.</p><div class="onb-f"><button class="btn" data-onb="next">يلا نبدأ</button>${skip}</div>`;
    else if(step===2)dlg.innerHTML=`${n}<h3 id="onb-t" tabindex="-1">بتدوّر على إيه؟</h3><div class="onb-l" role="group" aria-label="اختار واحد">${CH.map(c=>`<button class="btn g" data-pick="${c.k}">${c.e} ${c.t}</button>`).join('')}</div><div class="onb-f">${skip}</div>`;
    else dlg.innerHTML=`${n}<h3 id="onb-t" tabindex="-1">نصيحة قبل ما تمشي 💡</h3><p class="onb-tip" style="margin:0">النت جوه المعرض ممكن يبقى ضعيف. نزّل التطبيق على موبايلك وحمّل الأسعار مرة واحدة، وهتشتغل بعد كده من غير نت.</p><div class="onb-f"><button class="btn ok" data-onb="go">${pick&&pick.k==='kids'?'وريني كتب الأطفال':pick&&pick.k==='pub'?'دوّر على الدار':pick&&pick.k==='hall'?'وريني القاعات':pick&&pick.k==='book'?'دوّر على الكتاب':'يلا نبدأ'}</button><button class="btn g" data-onb="install"${$('installbar')&&!$('installbar').hidden?'':' hidden'}>📲 طريقة تثبيت التطبيق</button><button class="btn g" data-onb="offline">📥 تحميل الأسعار من غير نت</button></div>`;
    const t=$('onb-t');if(t)t.focus();
  };
  const finish=()=>{mark();try{dlg.close()}catch(_){dlg.removeAttribute('open')}
    if(opener&&opener.isConnected&&!pick)try{opener.focus()}catch(_){}};
  const wait=(fn,n)=>{let i=0;const iv=setInterval(()=>{if(fn()||++i>(n||30))clearInterval(iv)},150)};
  function navigate(c){
    if(location.hash==='#'+c.h)dispatchEvent(new HashChangeEvent('hashchange'));else location.hash=c.h;
    if(c.k==='book')wait(()=>{const q=$('pq');if(q&&q.offsetParent){q.focus();return 1}});
    else if(c.k==='pub'){let ok=0;wait(()=>{const q=$('gq');if(!q||!q.getClientRects().length||curView!=='halls')return 0;if(document.activeElement===q&&++ok>=3)return 1;if(document.activeElement!==q){ok=0;q.focus()}return 0})}   // بنستنى الفوكس يفضل على الخانة شوية، لأن a11yShown بيحط الفوكس على عنوان الصفحة بعد ما تفتح   // البحث العام: اسم الدار بيفتح صفحتها، ورقم الجناح بيفتح الخريطة
    else if(c.k==='kids')wait(()=>{const b=document.querySelector('#pfields [data-fld="kids"]');if(b&&b.offsetParent){if(b.getAttribute('aria-pressed')!=='true')b.click();b.focus();return 1}},40);
    if(c.k==='kids')setTimeout(()=>{if(!document.querySelector('#pfields [data-fld="kids"]'))location.hash='list'},6500);
  }
  dlg.addEventListener('click',e=>{
    const p=e.target.closest('[data-pick]'),a=e.target.closest('[data-onb]');
    if(p){pick=CH.find(c=>c.k===p.dataset.pick);step=3;render();return}
    if(!a)return;const v=a.dataset.onb;
    if(v==='next'){step=2;render()}
    else if(v==='skip'){pick=null;finish()}
    else if(v==='go'){const c=pick;finish();if(c)navigate(c)}
    else if(v==='install'){finish();const b=$('installbar');if(b)b.click()}
    else if(v==='offline'){finish();location.hash='prices';wait(()=>{const o=$('offcard');if(o&&o.offsetParent){o.scrollIntoView({block:'center'});return 1}})}
  });
  dlg.addEventListener('cancel',()=>{pick=null;mark()});   // Esc = تخطّي
  dlg.addEventListener('close',()=>{mark()});
  function open(){
    if(dlg.open)return;step=1;pick=null;opener=document.activeElement;render();
    try{dlg.showModal()}catch(_){dlg.setAttribute('open','')}
    const t=$('onb-t');if(t)t.focus();
  }
  window.openOnboarding=open;
  // زرار إعادة الفتح في صفحة المعلومات
  const g=document.querySelector('#v-info .infog');
  if(g){const d=document.createElement('div');d.className='ib';d.innerHTML='<span class="e">🧭</span><b>جولة تعريفية سريعة</b><p>٣ خطوات بتوريك تبدأ منين.</p><button class="btn g" id="onb-reopen">🧭 شغّل الجولة التعريفية</button>';g.prepend(d);$('onb-reopen').onclick=open}
  // أول زيارة بس، ومن غير ما نقاطع واحد جاي برابط جولة/دار
  const h=location.hash.replace('#','');
  if(!seen()&&(h===''||h==='home'))setTimeout(()=>{if(!seen())open()},900);
})();
