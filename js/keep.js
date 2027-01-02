/* الخانات اللي الزائر كتب فيها مابتتمسحش لوحدها (طلب عمر 2-1-2027):
   لو الصفحة اترسمت تاني (زي صفحة الدار لما يرجع لها، أو بعد تحميل الأسعار) أو الموقع اتفتح تاني في نفس الجلسة،
   الكلام اللي كان مكتوب في خانات البحث والاختيارات بيرجع زي ما هو، والنتايج بتترسم تاني.
   المسح بيحصل بس لما الزائر نفسه يمسح الخانة أو يدوس «ابدأ من جديد».
   التخزين في sessionStorage على الموبايل بس (بيتمسح لما المتصفح يتقفل)، ومابيتبعتش لأي مكان.
   الخانات اللي عليها data-nokeep أو type=password بتتساب. */
(function(){
'use strict';
const K='cibf27_keep',SEL='input[type=search],input[type=text],input[type=number],input:not([type]),select,textarea';
let M={};try{M=JSON.parse(sessionStorage.getItem(K)||'{}')||{}}catch(_){M={}}
const save=()=>{try{sessionStorage.setItem(K,JSON.stringify(M))}catch(_){}};
function ctx(el){   // الخانة تبع أنهي صفحة أو شباك
  const d=el.closest('dialog');if(d&&d.id)return 'd:'+d.id;
  const v=el.closest('.view');if(!v)return null;
  if(v.id==='v-pub'){const m=location.hash.match(/^#pub-(\d+)/);return m?'pub:'+m[1]:null}
  return 'v:'+v.id;
}
function ident(el){
  if(el.id)return '#'+el.id;
  if(el.dataset.store)return '.'+el.className.split(' ')[0]+'['+el.dataset.store+']';
  const c=(el.className||'').split(' ')[0];if(!c)return null;
  const sc=el.closest('[data-keepscope]');return '.'+c+(sc?'@'+sc.dataset.keepscope:'');
}
function keyOf(el){
  if(!el.matches||!el.matches(SEL)||el.dataset.nokeep!==undefined||el.type==='password'||el.closest('[data-nokeep]'))return null;
  const c=ctx(el),i=ident(el);return c&&i?c+'|'+i:null;
}
document.addEventListener('input',e=>remember(e.target),true);
document.addEventListener('change',e=>remember(e.target),true);
function remember(el){if(el._keepRestoring)return;const k=keyOf(el);if(!k)return;const v=el.value;if(v===''||v==null)delete M[k];else M[k]=String(v).slice(0,200);save()}
function restore(el){
  const k=keyOf(el);if(!k||!(k in M))return;
  if(el.value!==''&&!(el.tagName==='SELECT'))return;          // فيه كلام اتكتب بالفعل: مانلمسوش
  if(el.tagName==='SELECT'){if(el.value===M[k]||![...el.options].some(o=>o.value===M[k]))return}
  el._keepRestoring=true;el.value=M[k];
  setTimeout(()=>{el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));el._keepRestoring=false},0);
}
const scan=root=>{if(root.matches&&root.matches(SEL))restore(root);if(root.querySelectorAll)root.querySelectorAll(SEL).forEach(restore)};
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1)scan(n)}).observe(document.body,{childList:true,subtree:true});
addEventListener('hashchange',()=>setTimeout(()=>scan(document.querySelector('.view.on')||document.body),50));
setTimeout(()=>scan(document.body),0);
window.keepForget=prefix=>{for(const k of Object.keys(M))if(k.startsWith(prefix))delete M[k];save()};   // «ابدأ من جديد»
})();
