// يحوّل tour.html?t=51.52 إلى الصفحة الرئيسية #t-51.52 (الأرقام فقط)
(function(){
  var m=/[?&]t=([\d.]+)/.exec(location.search),h=m?'#t-'+m[1]:'';
  var u='./'+h;document.getElementById('go').href=u;location.replace(u);
})();
