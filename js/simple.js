/* الصفحة المبسّطة: للزوار الأكبر سناً أو اللي مش متعودين على التطبيقات. بتتشغّل من الرئيسية أو من لوحة ♿، ومتسجلة على الجهاز (cibf27_simple) */
(function(){
const root=document.documentElement;
let on=!!store.get('simple',false),more=false;
const main=document.querySelector('main.wrap'),home=$('v-home');
const hint=$('maphint'),hintTxt=hint?hint.textContent:'';

/* شريط الرجوع للصفحة الكاملة (أول كل صفحة) */
const bar=document.createElement('div');bar.id='simple-bar';bar.setAttribute('role','region');bar.setAttribute('aria-label','الصفحة المبسّطة');
bar.innerHTML='<span class="sb-t">إنت في الصفحة المبسّطة</span><button type="button" id="simple-off">↩ الرجوع للصفحة الكاملة</button>';
main.insertBefore(bar,main.firstChild);

/* الرئيسية المبسّطة: ٤ أزرار بس */
const sh=document.createElement('div');sh.id='sh';sh.className='sh-only';
sh.innerHTML='<h1 class="sh-t">أهلاً بيك في معرض القاهرة للكتاب</h1><p class="sh-d">من 20 يناير لـ 2 فبراير 2027. اختار اللي عايزه:</p><div class="sh-grid">'
 +'<button type="button" class="sh-b" id="sh-search"><span class="i" aria-hidden="true">🔎</span><span><b>ابحث عن دار</b><span class="s">اكتب اسم الدار ونقولك هي فين</span></span></button>'
 +'<button type="button" class="sh-b" data-go="halls"><span class="i" aria-hidden="true">🗺️</span><span><b>خريطة القاعات</b><span class="s">شوف القاعات الست وأماكن الدور</span></span></button>'
 +'<button type="button" class="sh-b" data-go="prices"><span class="i" aria-hidden="true">💸</span><span><b>الكتب وأسعارها</b><span class="s">قارن سعر الكتاب في المتاجر</span></span></button>'
 +'<button type="button" class="sh-b" data-go="tour"><span class="i" aria-hidden="true">🧭</span><span><b>جولتي</b><span class="s">رتّب الدور اللي هتزورها</span></span></button></div>';
home.insertBefore(sh,home.firstChild);
const sOn=document.createElement('button');sOn.type='button';sOn.id='simple-on';
sOn.innerHTML='🔰 الصفحة المبسّطة: أزرار أكبر وكلام أسهل';
sOn.setAttribute('aria-label','افتح الصفحة المبسّطة: أزرار أكبر وكلام أسهل');
home.insertBefore(sOn,sh.nextSibling);

/* «خيارات أكتر»: بنعلّم الفلاتر والترتيبات المتقدمة بـ adv وبنحط زرار قبلها */
const prev=(el)=>el&&el.previousElementSibling&&el.previousElementSibling.classList.contains('sec')?el.previousElementSibling:null;
function mark(list){list.filter(Boolean).forEach(e=>e.classList.add('adv'))}
function addToggle(before){
  if(!before)return;
  const b=document.createElement('button');b.type='button';b.className='simple-tg';b.setAttribute('aria-expanded','false');
  before.parentNode.insertBefore(b,before);return b;
}
const toggles=[];
const pf=$('pfilt'),psort=document.querySelector('#v-prices .sortrow');
if($('phalls')){
  const first=prev($('phalls'));
  mark([first,$('phalls'),prev($('pfields')),$('pfields'),$('pfields').nextElementSibling,pf,prev(psort),psort]);
  // سطر الشرح اللي قبل «الدار» بيتكلم عن القاعة والمجال، فبنخفيه مع الخيارات
  const darSec=prev($('pstq'));if(darSec&&darSec.previousElementSibling&&darSec.previousElementSibling.classList.contains('sm'))darSec.previousElementSibling.classList.add('adv');
  toggles.push(addToggle(first));
}
if($('list-tags')){mark([$('list-tags')]);toggles.push(addToggle($('list-tags')))}
if($('legend')){mark([$('legend'),$('tournav')]);toggles.push(addToggle($('legend')))}
const tgs=toggles.filter(Boolean);
function paintMore(){root.classList.toggle('simple-more',more);document.body.classList.toggle('simple-more',more);
  tgs.forEach(b=>{b.setAttribute('aria-expanded',more);b.textContent=more?'⚙️ إخفاء الخيارات الزيادة':'⚙️ خيارات أكتر'})}
tgs.forEach(b=>b.onclick=()=>{more=!more;paintMore()});

/* زرار في لوحة ♿ (بنستخدم نفس اللوحة بدل ما نكرّر الإعدادات) */
const list=document.querySelector('#a11y .a11y-list');
const aS=document.createElement('button');aS.type='button';aS.className='btn';aS.id='a-simple';
if(list)list.insertBefore(aS,list.firstChild);

function apply(announce){
  root.classList.toggle('simple',on);document.body.classList.toggle('simple',on);
  aS.setAttribute('aria-pressed',on);aS.textContent='🔰 الصفحة المبسّطة: '+(on?'مفتوحة (دوس للرجوع للكاملة)':'مقفولة');
  if(hint)hint.textContent=on?'اضغط على أي جناح تعرف مين فيه. كبّر الخريطة بزراير + و −':hintTxt;
  more=false;paintMore();
  if(announce)toast(on?'فتحت الصفحة المبسّطة':'رجعت للصفحة الكاملة');
}
function set(v){on=v;store.set('simple',on);apply(true);try{$('a11y').close()}catch(_){}
  if(on&&(location.hash.slice(1)||'home')==='home')scrollTo(0,0)}
sOn.onclick=()=>set(true);
$('simple-off').onclick=()=>set(false);
aS.onclick=()=>set(!on);
$('sh-search').onclick=()=>{const g=$('gq');scrollTo(0,0);if(g){g.focus();toast('اكتب اسم الدار فوق')}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('simple-more')&&!document.querySelector('dialog[open]')){more=false;paintMore()}});
apply(false);
})();
