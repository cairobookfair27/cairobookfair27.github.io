(function(){
var b=document.getElementById('installbar'),dlg=document.getElementById('installdlg');if(!b||!dlg)return;
var standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(standalone)return;                                   // متثبّت فعلاً
var ua=navigator.userAgent,ios=/iphone|ipad|ipod/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
var samsung=/SamsungBrowser/i.test(ua),ev=null,tab=ios?'ios':'android';
var STEPS={
 ios:['افتح الموقع في <b><bdi dir="ltr">Safari</bdi></b> (مش من جوه واتساب أو فيسبوك). لو فتحته من رابط، دوس على <b>⋯</b> أو أيقونة البوصلة واختار «فتح في <bdi dir="ltr">Safari</bdi>».',
      'دوس على زرار <b>المشاركة ⬆️</b> (المربع اللي فيه سهم لفوق) في الشريط اللي تحت، أو من قايمة <b>⋯</b>.',
      'اسحب القايمة لتحت وادوس <b>«إضافة إلى الشاشة الرئيسية»</b> <bdi dir="ltr">(Add to Home Screen)</bdi>.',
      'دوس <b>«إضافة»</b> فوق على اليمين. هتلاقي أيقونة «معرض الكتاب» على شاشتك، ويفتح زي أي تطبيق.'],
 android:['افتح الموقع في <b><bdi dir="ltr">Chrome</bdi></b>.',
      'دوس على <b>النقط التلاتة ⋮</b> فوق على الشمال أو اليمين.',
      'اختار <b>«تثبيت التطبيق»</b> <bdi dir="ltr">(Install app)</bdi> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.',
      'دوس <b>«تثبيت»</b> أو «إضافة». الأيقونة هتظهر على شاشتك، ويفتح زي أي تطبيق.'],
 samsung:['افتح الموقع في <b><bdi dir="ltr">Samsung Internet</bdi></b>.','دوس على <b>☰</b> (القايمة) تحت على اليمين.','اختار <b>«إضافة صفحة إلى»</b> وبعدها <b>«الشاشة الرئيسية»</b>.','دوس <b>«إضافة»</b>. الأيقونة هتظهر على شاشتك.']
};
function render(){
  var key=tab==='android'&&samsung?'samsung':tab;
  document.getElementById('inst-ios').setAttribute('aria-pressed',tab==='ios');
  document.getElementById('inst-and').setAttribute('aria-pressed',tab==='android');
  document.getElementById('inst-steps').innerHTML=STEPS[key].map(function(t){return '<li>'+t+'</li>'}).join('');
  var nb=document.getElementById('inst-native');nb.hidden=!(ev&&tab==='android');
}
b.hidden=false;
document.getElementById('installsub').textContent='دوس هنا وهنوريك الخطوات واحدة واحدة';
addEventListener('beforeinstallprompt',function(e){e.preventDefault();ev=e;render()});
b.addEventListener('click',function(){render();try{dlg.showModal()}catch(_){dlg.setAttribute('open','')}});
document.getElementById('inst-ios').onclick=function(){tab='ios';render()};
document.getElementById('inst-and').onclick=function(){tab='android';render()};
document.getElementById('inst-x').onclick=function(){dlg.close()};
document.getElementById('inst-native').onclick=function(){if(!ev)return;ev.prompt();ev.userChoice.then(function(){ev=null;dlg.close();b.hidden=true})};
addEventListener('appinstalled',function(){b.hidden=true;try{dlg.close()}catch(_){}});
render();
})();
