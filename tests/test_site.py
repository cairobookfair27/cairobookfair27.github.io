#!/usr/bin/env python3
"""اختبار دخاني للموقع بمتصفح حقيقي (موبايل). بيتشغّل: python tests/test_site.py
متغيرات: CHROME_PATH لمتصفح موجود عندك (في GitHub بيستخدم متصفح playwright)."""
import os, subprocess, sys, time, socket, contextlib
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def free_port():
    with contextlib.closing(socket.socket()) as s: s.bind(("127.0.0.1", 0)); return s.getsockname()[1]
PORT = free_port(); BASE = f"http://127.0.0.1:{PORT}/index.html"
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.2)
fails, notes = [], []
def check(ok, msg):
    (notes if ok else fails).append(("✅ " if ok else "❌ ") + msg)

def wait_until(pg, expr, timeout=20):
    # wait_for_function بيستخدم eval والـCSP بتاعتنا بتمنعه، فبنسأل بـevaluate كل شوية
    end = time.time() + timeout
    while time.time() < end:
        if pg.evaluate(expr): return True
        time.sleep(0.25)
    raise TimeoutError("استنينا كتير: " + expr)

NOISE = ("ERR_", "Failed to load resource", "fonts.g")   # الفونت من جوجل ممكن مايكونش متاح في بيئة الاختبار
try:
    with sync_playwright() as p:
        kw = {"headless": True, "args": ["--no-sandbox"]}
        if os.environ.get("CHROME_PATH"): kw["executable_path"] = os.environ["CHROME_PATH"]
        br = p.chromium.launch(**kw)
        ctx = br.new_context(viewport={"width": 390, "height": 800}, is_mobile=True, has_touch=True)
        ctx.add_init_script("try{localStorage.setItem('cibf27_onb','1')}catch(e){}")   # الجولة التعريفية بتحجب الضغطات
        pg = ctx.new_page(); errs, dialogs = [], []
        pg.on("pageerror", lambda e: errs.append("JS: " + str(e)))
        pg.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" and not any(n in m.text for n in NOISE) else None)
        pg.on("dialog", lambda d: (dialogs.append(d.message), d.dismiss()))

        pg.goto(BASE); pg.wait_for_selector("#home-halls button", timeout=20000)
        check(pg.locator("#home-halls button").count() == 6, "الرئيسية: 6 قاعات")
        reqs = []
        pg.on("request", lambda r: reqs.append(r.url))

        # كل الصفحات الأساسية بتفتح من غير أخطاء
        for h in ["halls", "hall-1", "hall-3-A1", "hall-6", "tour", "info", "list", "tag-kids", "pub-5", "prices", "mybooks"]:
            pg.evaluate("h=>location.hash=h", h); pg.wait_for_timeout(350)
            check(pg.evaluate("document.querySelector('.view.on')!==null"), f"صفحة #{h} بتتعرض")
        check(pg.locator("#msvg").count() >= 0, "الخريطة")
        pg.evaluate("location.hash='hall-2'"); pg.wait_for_selector("#msvg g.st", timeout=10000)
        check(pg.locator("#msvg g.st").count() > 20, "خريطة قاعة 2 فيها أجنحة")

        # الأسعار بتتحمّل لما نفتحها بس
        pg.evaluate("location.hash='prices'"); pg.wait_for_selector("#pinfo b", timeout=30000)
        check(any("data/books/" in r for r in reqs), "ملفات الأسعار اتحمّلت عند فتح الأسعار")

        # البحث العام
        pg.evaluate("location.hash='home'"); pg.wait_for_timeout(300)
        pg.fill(".gs input", "الشروق"); pg.wait_for_timeout(500)
        check(pg.locator("#gdrop.on").count() == 1 and len(pg.inner_text("#gdrop")) > 10, "البحث العام بيرجع نتايج")

        # المظهر
        pg.click("#theme-btn"); th = pg.evaluate("document.documentElement.dataset.theme")
        check(th in ("light", "soft", "dark"), f"زرار المظهر اشتغل ({th})")

        # مخطط الزيارة
        ids = pg.evaluate("[1,2,3].flatMap(h=>PUBS.filter(p=>p.hall===h&&!p.zone).slice(0,4).map(p=>p.id))")
        pg.evaluate("ids=>localStorage.setItem('cibf27_tour',JSON.stringify(ids))", ids)
        pg.evaluate("location.hash='tour'"); pg.reload(); pg.wait_for_selector("#home-halls button", state="attached", timeout=20000); pg.wait_for_timeout(1500)
        wait_until(pg, "!!document.querySelector('#plan-card .plan')")
        check("محطة" in pg.inner_text("#plan-card") and pg.locator("#tour-list li").count() == len(ids), "مخطط الزيارة بيعرض الخطة")

        # محاولات حقن في الـURL والبحث ما بتنفّذش كود
        for h in ["<img src=x onerror=alert(1)>", "pub-1\"><script>alert(1)</script>", "hall-3-A1';alert(1)//", "javascript:alert(1)", "t-1.2.<svg onload=alert(1)>"]:
            pg.evaluate("h=>location.hash=h", h); pg.wait_for_timeout(250)
        for q in ["<img src=x onerror=alert(1)>", "\"><svg onload=alert(1)>"]:
            pg.evaluate("location.hash='home'"); pg.fill(".gs input", q); pg.wait_for_timeout(250)
        check(not dialogs, "الحقن في الـURL والبحث مابينفّذش كود")
        check(not [e for e in errs if "Content Security Policy" in e], "مفيش مخالفات CSP")
        # أدوات يوم المعرض (js/tools.js)
        pg.evaluate("location.hash='home'"); pg.wait_for_timeout(300)
        check(pg.locator("#quick .qbtn").count() == 4, "أزرار أنا هنا / قارن سعر / رشّح لي كتاب / ركنتي في الرئيسية")
        pg.locator("#quick .qbtn").nth(0).click(); pg.wait_for_selector("#d-here[open]", timeout=5000)
        pg.fill("#d-here input", "a1"); pg.press("#d-here input", "Enter"); pg.wait_for_timeout(500)
        check("جناح A1" in pg.inner_text("#d-here"), "«أنا هنا»: بيعرف الجناح ويعرض اللي حواليه")
        pg.fill("#d-here input", "<img src=x onerror=alert(1)>"); pg.press("#d-here input", "Enter"); pg.wait_for_timeout(300)
        check("مفيش جناح" in pg.inner_text("#d-here") and not dialogs, "«أنا هنا»: مدخل غريب مرفوض بدون تنفيذ")
        pg.evaluate("document.querySelectorAll(\"dialog[open]\").forEach(d=>d.close())")
        pg.locator("#quick .qbtn").nth(1).click(); pg.wait_for_selector("#d-pc[open]", timeout=5000)
        pg.fill("#d-pc input[type=search]", "ا"); pg.press("#d-pc input[type=search]", "Enter"); pg.wait_for_timeout(300)
        check("اكتب اسم الكتاب" in pg.inner_text("#d-pc"), "قارن سعر: بيطلب اسم الكتاب")
        pg.evaluate("document.querySelectorAll(\"dialog[open]\").forEach(d=>d.close())")
        pg.locator("#quick .qbtn").nth(2).click(); pg.wait_for_selector("#d-pick h4", timeout=60000)
        check(pg.locator("#d-pick [data-go]").count() >= 1, "رشّح لي كتاب: بيعرض كتاب ومكانه في المعرض")
        check(pg.locator("#d-pick [role=group] button[aria-pressed]").count() >= 8 and pg.locator("#d-pick button[aria-pressed=true]").count() == 1, "رشّح لي كتاب: شرائح التصنيف بـ aria-pressed")
        pg.locator("#d-pick button[data-cat=kids]").click(); pg.wait_for_timeout(1500)
        check(pg.locator("#d-pick button[data-cat=kids]").get_attribute("aria-pressed") == "true" and pg.evaluate("localStorage.getItem('cibf27_pickcat')") == '"kids"', "رشّح لي كتاب: اختيار التصنيف بيتحفظ")
        check(pg.locator("#d-pick h4").count() >= 1 or "مالقيتش" in pg.inner_text("#d-pick"), "رشّح لي كتاب: التصنيف بيرجّع كتاب أو رسالة واضحة")
        pg.locator("#d-pick button[data-cat=all]").click(); pg.wait_for_timeout(800)
        pg.evaluate("document.querySelectorAll(\"dialog[open]\").forEach(d=>d.close())")
        pg.locator("#quick .qbtn").nth(3).click(); pg.wait_for_selector("#d-park[open]", timeout=5000)
        pg.fill("#d-park input[type=text]", "بوابة 3"); pg.dispatch_event("#d-park input[type=text]", "change"); pg.wait_for_timeout(200)
        check("بوابة 3" in pg.evaluate("localStorage.getItem('cibf27_park')||''"), "ركنتي: الملاحظة بتتحفظ")
        pg.evaluate("document.querySelectorAll(\"dialog[open]\").forEach(d=>d.close())")
        check(pg.evaluate("typeof shareSpot==='function'") and pg.evaluate("(()=>{const c=document.createElement('canvas');return !!c.getContext})()"), "مشاركة المكان جاهزة")

        # تنبيه الأسعار: بيتحفظ محلي وبيظهر في الرئيسية بعد إعادة التحميل
        pg.evaluate("ensureBooks()"); wait_until(pg, "booksReady", 60)
        kk = pg.evaluate("(()=>{const g=[...GROUPS.values()][5];wish=[{k:g[0]._k,t:g[0].t,a:''}];saveWish();store.set('alerts',{[g[0]._k]:{t:g[0].t,target:best(g).p+50}});return g[0]._k})()")
        pg.evaluate("location.hash='mybooks'"); pg.reload(); pg.wait_for_selector("#mb-list .al-btn", timeout=15000); pg.wait_for_timeout(1500)
        check(pg.locator(".alert-bar").count() >= 1, "تنبيه الأسعار: ظهر في «كتبي» لما السعر وصل للهدف")
        pg.evaluate("location.hash='home'"); pg.reload(); pg.wait_for_selector("#quick", timeout=15000)
        wait_until(pg, "document.querySelector('.alert-bar')!==null", 40)
        check(True, "تنبيه الأسعار: ظهر في الرئيسية بعد إعادة التحميل")
        pg.evaluate("localStorage.removeItem('cibf27_alerts');localStorage.removeItem('cibf27_wish')")

        # صورة خطة الجولة
        pg.evaluate("location.hash='tour'"); pg.wait_for_timeout(500)
        check(pg.locator("#pl-img").count() == 1 and pg.locator("#pl-print").count() == 1, "الجولة: زرار صورة الخطة وزرار الطباعة موجودين")
        dim = pg.evaluate("(()=>{const c=planCanvas();return [c.width,c.height]})()")
        check(dim[0] == 1080 and dim[1] > 500, "صورة الخطة: عرض 1080 وطول معقول")
        pg.evaluate("document.getElementById('toast').textContent=''")
        pg.click("#pl-img"); pg.wait_for_timeout(1200)
        check("الخطة" in pg.inner_text("#toast"), "صورة الخطة: إعلان بالتوست بعد الضغط")

        # أغلفة الكتب في صفحة الدار: ماركب الصورة، تحقق الدومين، والـfallback عند الفشل (من غير إنترنت: الصور هتفشل فعلاً)
        pg.evaluate("ensureBooks()"); wait_until(pg, "booksReady", 60)
        cv = pg.evaluate("""(()=>{
          const p=PUBS.find(x=>!x.zone&&pubStores(x).length&&BOOKS.some(b=>b.s===pubStores(x)[0].id)); if(!p) return null;
          const s=pubStores(p)[0], host=new URL(s.base).hostname;
          const mk=(t,i)=>({t,a:'',pub:'',s:s.id,p:50,o:100,st:true,u:s.base+'/p/'+t,c:'EGP',i,_n:'غلافتست'+t,_k:'غلافتست'+t});
          BOOKS.unshift(mk('good','/uploads/good.jpg'),mk('cdn','https://cdn.shopify.com/s/c.jpg'),mk('evil','https://evil.example/a.jpg'),mk('js','javascript:alert(1)'),mk('http','http://'+host+'/a.jpg'),mk('quote','/a.jpg"onerror="alert(1)'));
          return {id:p.id,host:host,u:coverUrl(BOOKS[0]),e:coverUrl(BOOKS[2]),j:coverUrl(BOOKS[3]),h:coverUrl(BOOKS[4])};
        })()""")
        if cv:
            check(cv["u"].startswith("https://" + cv["host"] + "/uploads/good.jpg") and cv["e"] == "" and cv["j"] == "" and cv["h"] == "", "غلاف: بيقبل دومين المتجر وCDN معروف بس، ويرفض غيرهم و javascript: و http")
            pg.evaluate("location.hash='home'"); pg.wait_for_timeout(200)
            imgs0 = pg.evaluate("document.querySelectorAll('img.cv').length")
            check(imgs0 == 0, "غلاف: مفيش صور غلاف في الرئيسية")
            pg.evaluate("id=>location.hash='pub-'+id", cv["id"]); pg.wait_for_selector("#pub-card .offer", timeout=15000); pg.wait_for_timeout(800)
            m = pg.evaluate("[...document.querySelectorAll('#pub-card img.cv')].map(i=>({l:i.loading,d:i.decoding,w:i.width,h:i.height,a:i.getAttribute('alt'),r:i.referrerPolicy,s:i.getAttribute('src'),bad:i.hasAttribute('data-bad')}))")
            check(len(m) >= 1 and all(x["l"] == "lazy" and x["d"] == "async" and x["w"] == 48 and x["h"] == 68 and x["a"] == "" and x["r"] == "no-referrer" and x["s"].startswith("https://") for x in m), "غلاف: وسوم lazy/async/width/height/alt فاضي/no-referrer وروابط https بس")
            check(not any("evil.example" in (x["s"] or "") or "javascript" in (x["s"] or "") for x in m), "غلاف: الروابط الغريبة ماتعرضتش")
            check(any(x["bad"] for x in m), "غلاف: الصورة اللي فشلت اتخبّت (fallback) من غير handler جوه الـHTML")
            check(pg.evaluate("document.querySelectorAll('#pub-card img.cv[onerror]').length") == 0 and not dialogs, "غلاف: مفيش inline handler ولا تنفيذ كود")
        else:
            check(False, "غلاف: ماقدرناش نلاقي دار ليها متجر للاختبار")
        # إمكانية الوصول للأدوات الجديدة: أسماء، فوكس، Escape، إعلان النتايج
        pg.evaluate("location.hash='home'"); pg.wait_for_selector("#quick", timeout=15000)
        check(pg.get_attribute("#quick", "role") == "group" and bool(pg.get_attribute("#quick", "aria-label")), "الأزرار السريعة: مجموعة ليها اسم")
        check(pg.evaluate("[...document.querySelectorAll('#quick .qi')].every(e=>e.getAttribute('aria-hidden')==='true')"), "الأزرار السريعة: الإيموجي مخفي عن قارئ الشاشة")
        check(pg.evaluate("[...document.querySelectorAll('#quick .qbtn')].every(e=>e.getBoundingClientRect().height>=44)"), "الأزرار السريعة: ٤٤px على الأقل")
        for i, did in enumerate(["d-here", "d-pc", "d-pick", "d-park"]):
            pg.locator("#quick .qbtn").nth(i).focus(); pg.keyboard.press("Enter"); pg.wait_for_selector(f"#{did}[open]", timeout=5000)
            nm = pg.evaluate(f"(()=>{{const d=document.getElementById('{did}');const t=document.getElementById(d.getAttribute('aria-labelledby'));return t?[t.textContent.trim(),t.querySelector('[aria-hidden]')?1:0]:null}})()")
            check(nm is not None and len(nm[0]) > 3, f"{did}: aria-labelledby بيشاور على عنوان")
            check(nm is not None and nm[1] == 1, f"{did}: الإيموجي في العنوان مخفي عن قارئ الشاشة")
            check(pg.evaluate(f"document.getElementById('{did}').contains(document.activeElement)"), f"{did}: الفوكس جوه النافذة بعد الفتح")
            check(pg.evaluate(f"[...document.querySelectorAll('#{did} input')].filter(i=>i.type!='file').every(i=>i.getAttribute('aria-label')||i.closest('label'))"), f"{did}: كل مدخل ليه اسم")
            pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
            check(not pg.evaluate(f"document.getElementById('{did}').open"), f"{did}: Escape بيقفل النافذة")
            check(pg.evaluate(f"document.activeElement===document.querySelectorAll('#quick .qbtn')[{i}]"), f"{did}: الفوكس بيرجع للزرار اللي فتحها")
        pg.locator("#quick .qbtn").nth(0).click(); pg.wait_for_selector("#d-here[open]", timeout=5000)
        check(pg.get_attribute("#d-here [role=alert]", "role") == "alert" and pg.locator("#d-here [role=status]").count() >= 1, "«أنا هنا»: منطقة أخطاء role=alert ومنطقة نتايج role=status")
        pg.fill("#d-here input", "zz999"); pg.press("#d-here input", "Enter"); pg.wait_for_timeout(200)
        check("مفيش جناح" in pg.inner_text("#d-here [role=alert]"), "«أنا هنا»: رسالة الخطأ جوه role=alert")
        pg.fill("#d-here input", "a1"); pg.press("#d-here input", "Enter"); pg.wait_for_timeout(400)
        check(pg.evaluate("document.activeElement&&document.activeElement.closest('#d-here .sec')!==null"), "«أنا هنا»: الفوكس بيروح لعنوان النتيجة")
        pg.evaluate("document.querySelectorAll(\"dialog[open]\").forEach(d=>d.close())")
        pg.locator("#quick .qbtn").nth(1).click(); pg.wait_for_selector("#d-pc[open]", timeout=5000)
        check(pg.locator("#d-pc [role=status]").count() >= 2, "قارن سعر: رسالة الحالة والنتيجة role=status")
        pg.evaluate("document.querySelectorAll(\"dialog[open]\").forEach(d=>d.close())")
        # القراءة باللمس مع الأزرار السريعة: دوسة تقرأ، التانية تنفّذ
        pg.click("#a11y-open"); pg.click("#a-touch"); pg.click("#a-x"); pg.wait_for_timeout(300)
        pg.locator("#quick .qbtn").nth(3).click(); pg.wait_for_timeout(300)
        check(not pg.evaluate("document.getElementById('d-park').open") and pg.locator("#quick .a11y-focus").count() == 1, "القراءة باللمس: الدوسة الأولى على زرار سريع بتقرأ بس")
        pg.locator("#quick .qbtn").nth(3).click(); pg.wait_for_selector("#d-park[open]", timeout=5000)
        check(True, "القراءة باللمس: الدوسة التانية بتفتح الأداة")
        pg.evaluate("document.querySelectorAll(\"dialog[open]\").forEach(d=>d.close())")
        pg.evaluate("document.getElementById('a11y').showModal()"); pg.click("#a-touch"); pg.click("#a-x"); pg.wait_for_timeout(200)
        check(not pg.evaluate("JSON.parse(localStorage.getItem('cibf27_a11y')||'{}').touch"), "القراءة باللمس: اتقفلت تاني بعد الاختبار")
        pg.click("#a11y-open"); pg.click("#a-read"); pg.wait_for_timeout(300)
        check(not pg.evaluate("document.getElementById('a11y').open"), "«اقرأ الصفحة» شغّال مع صف الأزرار السريعة")

        check(not errs, "مفيش أخطاء JavaScript" + (": " + "; ".join(errs[:3]) if errs else ""))
        # أهداف اللمس مش صغيرة أوي
        small = pg.evaluate("[...document.querySelectorAll('.nav button,.hbtn')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<40).length")
        check(small == 0, "أزرار التنقل الرئيسية 40px على الأقل")
        br.close()
finally:
    srv.terminate()

print("\n".join(notes + fails))
if fails: print(f"\n❌ فشل {len(fails)} فحص"); sys.exit(1)
print(f"\n✅ كل الفحوصات نجحت ({len(notes)})")
