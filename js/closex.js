/* زرار ✕ فوق في أي نافذة (dialog) بتتفتح، ثابت وإنت بتسكرول، عشان ماتنزلش لآخرها عشان تقفلها */
(function(){
'use strict';
function addX(d){
  if(!d||d.querySelector(':scope > .dlg-x'))return;
  const b=document.createElement('button');b.type='button';b.className='dlg-x';b.setAttribute('aria-label','إغلاق');b.textContent='✕';
  b.addEventListener('click',()=>{try{d.close()}catch(_){}});
  d.insertBefore(b,d.firstChild);
}
const P=HTMLDialogElement&&HTMLDialogElement.prototype;if(!P)return;
['showModal','show'].forEach(m=>{const o=P[m];if(typeof o!=='function')return;P[m]=function(){try{addX(this)}catch(_){}return o.apply(this,arguments)}});
document.querySelectorAll('dialog[open]').forEach(addX);
})();
