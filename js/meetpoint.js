/* مكاننا / نتقابل هنا — علامة واحدة شخصية (قاعة + كود جناح) محفوظة على الجهاز بس.
   من غير GPS ومن غير أي بيانات بتخرج من الجهاز. بتتربط بالخريطة وورقة الجناح عن طريق لفّ drawMap/openStand. */
(function(){
  'use strict';
  const KEY='meet', CODE=/^[A-Z]\d{1,3}$/;
  const css=document.createElement('style');
  css.textContent=
    '.mp-pin{pointer-events:none}.mp-pin path{fill:#c2185b;stroke:#fff;stroke-width:1.4}.mp-pin circle{fill:#fff}'+
    '.legend .mp-leg{direction:rtl;border-color:#c2185b;color:#c2185b;background:var(--card)}'+
    '.mp-box{margin:12px 0 4px;padding:10px;border:1.5px dashed #c2185b;border-radius:14px}'+
    '.mp-box .sm{display:block;margin-bottom:8px}'+
    '.mp-chip{display:flex;gap:6px;margin:0 0 12px}'+
    '.mp-chip button{min-height:44px;border:1.5px solid #c2185b;background:var(--card);color:#c2185b;border-radius:12px;padding:6px 14px;font-weight:700;cursor:pointer;font-family:inherit;font-size:15px}'+
    '.mp-chip .mp-go{flex:1;text-align:start}.mp-chip .mp-x{min-width:44px}'+
    '.hc .mp-chip button,.hc .legend .mp-leg{background:#000;color:#ffd400;border-color:#ffd400}';
  document.head.appendChild(css);

  const get=()=>{const m=store.get(KEY,null);return m&&Number.isInteger(m.h)&&m.h>=1&&m.h<=6&&CODE.test(String(m.c))?{h:m.h,c:String(m.c)}:null};
  const set=m=>{store.set(KEY,m)};
  const link=m=>location.origin+location.pathname.replace(/[^/]*$/,'')+'#hall-'+m.h+'-'+m.c;
  const msg=m=>'نتقابل عند جناح '+m.c+' في قاعة '+m.h;

  function refreshAll(){
    if(typeof curView!=='undefined'&&curView==='hall'&&typeof drawMap==='function')drawMap();
    renderChip();
  }
  function setMark(h,c){set({h,c});refreshAll();if($('sheet').classList.contains('on'))openStand(c);toast('اتعلّم مكانكم ✓ جناح '+c+' · قاعة '+h)}
  function clearMark(){set(null);refreshAll();if($('sheet').classList.contains('on')&&typeof H!=='undefined'&&selCode)openStand(selCode);toast('اتمسحت علامة المكان')}
  async function shareMark(m){
    const u=link(m);
    if(navigator.share){try{await navigator.share({title:'نتقابل هنا',text:msg(m)+' 📍',url:u});return}catch(e){if(e&&e.name==='AbortError')return}}
    try{await navigator.clipboard.writeText(msg(m)+'\n'+u);toast('اتنسخ الرابط ✓ ابعته لصحابك')}catch(_){prompt('انسخ الرابط ده:',msg(m)+'\n'+u)}
  }

  /* الخريطة: دبوس + عنصر في الليجند */
  const _draw=window.drawMap;
  window.drawMap=function(){
    const r=_draw.apply(this,arguments);
    try{
      const m=get(),svg=$('msvg'),lg=$('legend');
      lg.querySelectorAll('.mp-leg').forEach(n=>n.remove());
      if(m){
        const lab=document.createElement('button');lab.type='button';lab.className='mp-leg';
        if(m.h===H){lab.textContent='📍 مكاننا: '+m.c;lab.setAttribute('aria-label','مكاننا: جناح '+m.c+' في قاعة '+m.h+'، اضغط للتركيز عليه');lab.dataset.go='hall-'+m.h+'-'+m.c}
        else{lab.textContent='📍 مكاننا في قاعة '+m.h;lab.dataset.go='hall-'+m.h+'-'+m.c}
        lg.appendChild(lab);
        const S=m.h===H&&HALLS.stands[H][m.c];
        if(S){const [x0,y0,x1,y1]=bbox(S),cx=(x0+x1)/2,cy=(y0+y1)/2;
          svg.insertAdjacentHTML('beforeend',`<g class="mp-pin" role="img" aria-label="مكاننا: جناح ${m.c} في قاعة ${m.h}" transform="translate(${cx} ${cy}) scale(1.25)"><title>مكاننا: جناح ${m.c}</title><path d="M0 0C-5-7-8-10-8-14a8 8 0 1 1 16 0C8-10 5-7 0 0z"/><circle cx="0" cy="-14" r="3"/></g>`)}
      }
    }catch(_){}
    return r;
  };

  /* ورقة الجناح */
  const _open=window.openStand;
  window.openStand=function(code){
    const r=_open.apply(this,arguments);
    try{
      code=/^[A-Z]\d{1,3}$/.test(String(code))?String(code):'';if(!code)return r;
      const m=get(),here=m&&m.h===H&&m.c===code,box=document.createElement('div');box.className='mp-box';
      if(here)box.innerHTML='<span class="sm">📍 ده مكانكم اللي علّمته. تقدر تبعته لصحابك أو تمسحه.</span><div class="btns"><button type="button" class="btn ok" data-mp="share">🔗 شارك مكان اللقاء</button><button type="button" class="btn g" data-mp="clear">مسح العلامة</button></div>';
      else box.innerHTML='<span class="sm">'+(m?'علامة مكانكم دلوقتي على جناح '+m.c+' في قاعة '+m.h+'. تعليم الجناح ده هينقلها هنا.':'علّم الجناح ده كمكان تتقابلوا فيه (بيتحفظ على جهازك بس).')+'</span><div class="btns"><button type="button" class="btn ok" data-mp="mark">📍 علّم ده مكاننا</button>'+(m?'<button type="button" class="btn g" data-mp="clear">مسح العلامة</button>':'')+'</div>';
      box.dataset.h=H;box.dataset.c=code;
      $('sheetc').appendChild(box);
    }catch(_){}
    return r;
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-mp]');if(!b)return;
    const box=b.closest('.mp-box'),k=b.dataset.mp;
    if(k==='mark'&&box)setMark(+box.dataset.h,box.dataset.c);
    else if(k==='clear')clearMark();
    else if(k==='share'){const m=get();if(m)shareMark(m)}
    else if(k==='chipx')clearMark();
  });

  /* تبويب القاعات: شيب «مكاننا» */
  function renderChip(){
    const host=$('v-halls'),grid=$('halls-grid');if(!host||!grid)return;
    let c=$('mp-chip');const m=get();
    if(!m){if(c)c.remove();return}
    if(!c){c=document.createElement('div');c.id='mp-chip';c.className='mp-chip';grid.parentNode.insertBefore(c,grid)}
    c.innerHTML=`<button type="button" class="mp-go" data-go="hall-${m.h}-${m.c}" aria-label="مكاننا: جناح ${m.c} في قاعة ${m.h}، اضغط للرجوع له">📍 مكاننا: قاعة ${m.h} · جناح <bdi dir="ltr">${m.c}</bdi></button><button type="button" class="mp-x" data-mp="chipx" aria-label="مسح علامة مكاننا">✕</button>`;
  }
  renderChip();
  addEventListener('storage',e=>{if(e.key==='cibf27_'+KEY)refreshAll()});
})();
