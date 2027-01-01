try{var _t=JSON.parse(localStorage.getItem("cibf27_theme"));if(_t&&_t!=="auto")document.documentElement.setAttribute("data-theme",_t)}catch(e){}

// التطبيق المتثبّت (أندرويد/آيفون) بيعرض شاشة البداية #splash، و?splash=preview للتجربة في المتصفح
try{if(navigator.standalone||matchMedia("(display-mode: standalone)").matches||/[?&]splash=preview\b/.test(location.search))document.documentElement.classList.add("app-sa")}catch(e){}
