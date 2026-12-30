/* صفحة حالة الدليل: بتقرا data/health.json وبتعرضه بـtextContent بس (من غير innerHTML) */
(async function(){
  const $=id=>document.getElementById(id),nf=n=>Number(n).toLocaleString('ar-EG');
  const el=(t,txt,cls)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
  let h;try{h=await (await fetch('data/health.json',{cache:'no-cache'})).json()}catch(_){$('sum').textContent='تقرير الصحة لسه ماطلعش. بيظهر بعد أول تحديث للأسعار.';return}
  const sum=$('sum');sum.textContent='';
  const bad=(h.problems||[]).length;
  sum.append(el('div',bad?'⚠️ فيه '+nf(bad)+' ملاحظة':'✅ كل حاجة تمام',bad?'bad':'ok'),
    el('div','إجمالي الكتب بأسعار: '+nf(h.total||0)+' · متاجر: '+nf(Object.keys(h.stores||{}).length)),
    el('div','آخر تحديث للأسعار: '+(h.books_generated?new Date(h.books_generated).toLocaleString('ar-EG'):'—'),'mute'));
  if(bad){const p=$('prob');p.hidden=false;h.problems.forEach(x=>p.append(el('div','• '+x)))}
  const tb=$('tb').tBodies[0];
  Object.entries(h.stores||{}).sort((a,b)=>b[1].count-a[1].count).forEach(([id,s])=>{
    const tr=el('tr');tr.append(el('td',s.name||id),el('td',nf(s.count),s.count?'':'bad'),el('td',s.last_seen||'—'));tb.append(tr)});
})();
