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

# الموقع بيعرض الأرقام بالعربي ٠١٢٣ (js/ui.js)، فالنصوص بتتقارن بعد ما نرجّع الأرقام لاتيني
AD = str.maketrans("٠١٢٣٤٥٦٧٨٩٬٫", "0123456789,.")
ad = lambda s: (s or "").translate(AD)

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
        for h in ["halls", "hall-1", "hall-3-A1", "hall-6", "tour", "info", "list", "tag-kids", "pub-5", "prices", "mybooks", "awards"]:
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
        # مساعد المعرض (js/assistant.js)
        def asst(qq):
            n = pg.locator("#asst .m.b:not(.typing)").count()
            pg.fill("#asst-q", qq); pg.press("#asst-q", "Enter")
            wait_until(pg, f"document.querySelectorAll('#asst .m.b:not(.typing)').length>{n}&&!document.querySelector('#asst .typing')", 60)
            return pg.locator("#asst .m.b").last.inner_text()

        # الواجهة (js/ui.js): ترتيب الرئيسية، الأرقام العربي، شريط التنقل، الخريطة
        pg.evaluate("location.hash='home'"); pg.wait_for_timeout(400)
        order = pg.evaluate("[...document.querySelector('#v-home').children].map(e=>e.id||e.className)")
        check(order.index("home-halls") < order.index("hcards") < order.index("fun"), "الرئيسية: القاعات فوق الكروت، والفرفشة تحت")
        check(pg.locator("#v-home .hcards .aw-card").count() == 1, "الرئيسية: كروت الأقسام في شبكة واحدة")
        check(not any(c in pg.inner_text("#home-halls") for c in "0123456789"), "الأرقام بالعربي في كروت القاعات")
        check(pg.inner_text(".nav [data-go=prices]").strip().endswith("الأسعار") and pg.get_attribute(".nav [data-go=prices]", "aria-label") == "الكتب وأسعارها", "شريط التنقل: اسم قصير واسم كامل لقارئ الشاشة")
        pg.evaluate("location.hash='hall-1'"); pg.wait_for_timeout(1200)
        check(pg.evaluate("document.getElementById('msvg').classList.contains('hn1')"), "الخريطة: من بعيد أرقام الأجنحة بس")
        check(pg.evaluate("[...document.querySelectorAll('#hbar button')].every(b=>b.getBoundingClientRect().right<=innerWidth+1&&b.getBoundingClientRect().left>=-1)"), "الخريطة: القاعات الست ظاهرة من غير سحب")
        pg.evaluate("location.hash='prices'"); pg.wait_for_timeout(400)
        check(pg.evaluate("getComputedStyle(document.getElementById('preset')).position") != "fixed", "الأسعار: «ابدأ من جديد» مش عايم")
        check(pg.locator("#v-prices details.pnote summary").count() == 1, "الأسعار: الملاحظة بتتفتح وعنوانها فيه إن السعر ممكن يختلف")
        pg.evaluate("location.hash='new'"); pg.wait_for_timeout(600)
        check(pg.evaluate("!/[٠-٩]\\s*·|·\\s*[٠-٩]/.test(document.querySelector('.view.on').innerText)"), "مفيش نقطة «·» جنب رقم عربي (بتتقري صفر)")
        check(pg.locator(".nr-d1 summary .nr-cnt").count() > 0, "إصدارات 2027: عدد الكتب في شارة لوحده")
        pg.evaluate("location.hash='home'"); pg.wait_for_timeout(300)
        # زرار المساعد بيختفي وإنت نازل في الصفحة (عشان مايغطيش المحتوى) وبيرجع لما تطلع (js/ui.js)
        pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(250)
        pg.evaluate("scrollTo(0,1400)"); pg.wait_for_timeout(400)
        check(pg.evaluate("document.getElementById('asst-fab').classList.contains('away')"), "المساعد: الزرار بيختفي وإنت نازل")
        pg.evaluate("scrollTo(0,0)"); pg.wait_for_timeout(400)
        check(not pg.evaluate("document.getElementById('asst-fab').classList.contains('away')"), "المساعد: الزرار بيرجع لما تطلع")
        pg.click("#asst-fab"); pg.wait_for_selector("#asst", state="visible", timeout=5000)
        a = asst("فين دار الشروق؟")
        check("قاعة" in a and "جناح" in a and "الشروق" in a, "المساعد: بيقول الدار فين")
        a = asst("جناح A1 فيه مين؟")
        check("A1" in a and "قاعة" in a, "المساعد: بيقول الجناح فيه مين")
        a = asst("التذكرة بكام؟")
        check("جنيه" in a, "المساعد: بيرد على التذاكر من معلومات الزيارة")
        a = asst("سعر رواية أولاد حارتنا")
        check("ج.م" in a or "مالقيتش" in a, "المساعد: بيدوّر في الأسعار")
        a = asst('<img src=x onerror=alert(1)>')
        check(pg.locator("#asst img").count() == 0, "المساعد: الكلام اللي بيتكتب مابيتحوّلش HTML")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
        check(not pg.evaluate("document.body.classList.contains('asst-open')"), "المساعد: Escape بيقفله")
        c1 = pg.eval_on_selector_all("#asst-chips button", "e=>e.map(x=>x.textContent).join('|')")
        seen = {c1}
        for _ in range(4):
            pg.click("#asst-fab"); pg.wait_for_timeout(150)
            seen.add(pg.eval_on_selector_all("#asst-chips button", "e=>e.map(x=>x.textContent).join('|')"))
            pg.keyboard.press("Escape"); pg.wait_for_timeout(100)
        check(len(seen) > 1, "المساعد: الأسئلة المقترحة بتتغيّر كل ما يتفتح")
        pg.click("#asst-fab"); pg.wait_for_timeout(150)
        a = asst("إيه الجديد عند دار غراب؟")
        check("إصدارات 2027" in ad(a) and "غراب" in a, "المساعد: بيرد من إصدارات 2027 للدار")
        a = asst("وإيه تاني؟")
        check("كمان من إصدارات" in a, "المساعد: بيكمّل على نفس الدار في السؤال اللي بعده")
        a = asst("طب أروحلها إزاي؟")
        check("غراب" in a and "قاعة" in a, "المساعد: «أروحلها» بيفهم إنها نفس الدار")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(100)
        # تنبيه مواعيد القفل (js/hours.js) — مسودة لحد ما المواعيد الرسمية تتأكد
        check(pg.locator("#hrs-bar.on").count() == 0, "مواعيد القفل: مفيش تنبيه طول ما المواعيد مش مؤكدة")
        r = pg.evaluate("""async()=>{const c=await fetch('data/fair-hours.json').then(r=>r.json());const S=__fairHours.status;
          return [S(new Date('2027-01-21T13:00:00Z'),c)?.text, S(new Date('2027-01-20T17:00:00Z'),c)?.text, S(new Date('2027-02-03T12:00:00Z'),c)]}""")
        check(bool(r[0]) and "باقي" in r[0] and bool(r[1]) and "ساعة" in r[1] and r[2] is None, "مواعيد القفل: حساب الوقت الباقي بتوقيت القاهرة وأيام المعرض بس")
        # فرفشة (js/fun.js)
        check(pg.locator("#fun .qbtn").count() == 4, "فرفشة: عجلة / بنجو / ملخص / اختبار في الرئيسية")
        pg.locator("#fun .qbtn").nth(0).click(); pg.wait_for_selector("#d-wheel[open]", timeout=5000)
        pg.fill("#d-wheel input", "300"); pg.click("#d-wheel .btn.ok")
        wait_until(pg, "document.querySelectorAll('#d-wheel .fbook').length>0||/ملقيتش|مقدرتش/.test(document.querySelector('#d-wheel').innerText)", 60)
        check(pg.evaluate("[...document.querySelectorAll('#d-wheel .fbook p b')].reduce((a,b)=>a+parseFloat(b.textContent.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫','.').replace(/[^0-9.]/g,'')),0)<=300") and pg.locator("#d-wheel .fbook").count() >= 1, "العجلة: كتب في حدود الميزانية")
        pg.evaluate("document.querySelectorAll(\"dialog[open]\").forEach(d=>d.close())")
        pg.locator("#fun .qbtn").nth(1).click(); pg.wait_for_selector("#d-bingo[open]", timeout=5000)
        for i in range(4): pg.locator("#d-bingo .fbingo button").nth(i).click()
        check(pg.locator("#d-bingo .ln").count() == 4 and "بنجو" in pg.inner_text("#d-bingo .fsum"), "البنجو: صف كامل بيتعلّم")
        pg.evaluate("document.querySelectorAll(\"dialog[open]\").forEach(d=>d.close())")
        pg.locator("#fun .qbtn").nth(3).click(); pg.wait_for_selector("#d-quiz[open]", timeout=5000)
        for i in range(5): pg.locator("#d-quiz .opt").nth(1).click()
        check(pg.locator("#d-quiz .fres").count() == 1 and pg.locator("#d-quiz [data-go^=tag-]").count() == 1, "الاختبار: نتيجة ورابط للمجال")
        pg.evaluate("document.querySelectorAll(\"dialog[open]\").forEach(d=>d.close())")
        pg.locator("#fun .qbtn").nth(2).click(); pg.wait_for_selector("#d-wrap[open]", timeout=5000)
        check(pg.locator("#d-wrap .fbadge").count() >= 5, "ملخص زيارتي: الملخص والألقاب")
        pg.evaluate("document.querySelectorAll(\"dialog[open]\").forEach(d=>d.close())")
        pg.fill("#gq", "جعان"); pg.dispatch_event("#gq", "input"); pg.wait_for_timeout(600)
        check(pg.locator("#gdrop .fegg").count() == 1, "البحث: مفاجأة مستخبية («جعان»)")
        pg.fill("#gq", ""); pg.dispatch_event("#gq", "input")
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

        # بروفايل الدار: من غير تصنيف، وفيه قايمة كل كتب الدار على موقعها (30 كتاب في كل مرة)
        pid = pg.evaluate("(()=>{const p=PUBS.find(p=>!p.zone&&pubStores(p).some(s=>BOOKS.filter(b=>b.s===s.id).length>70));return p?p.id:0})()")
        check(bool(pid), "فيه دار ليها أكتر من 70 كتاب على موقعها")
        if pid:
            pg.evaluate("i=>location.hash='pub-'+i", pid); pg.wait_for_selector("[data-pball]", timeout=10000)
            check(pg.locator("#pub-card .badges .bd").count() <= 4 and not pg.evaluate("/المجال|رواية|أدب|أكاديمي/.test(document.querySelector('#pub-card .badges').textContent)"), "بروفايل الدار: مفيش تصنيف")
            n0 = pg.locator("[data-pball] .offer").count()
            check(n0 == 30, "قايمة كتب الدار بتبدأ بـ30 كتاب")
            pg.click("[data-pbmore]"); pg.wait_for_timeout(200)
            check(pg.locator("[data-pball] .offer").count() == 60, "«اعرض كمان» بتضيف 30 كتاب")
            check("معروض" in pg.inner_text("[data-pbcnt]"), "عدّاد الكتب المعروضة")
            check(pg.locator("[data-pball] .offer [data-wish]").count() >= 60, "كل كتاب في القايمة ليه زرار قائمتي")
        # اقتراحات خانات البحث (js/suggest.js): الكتب حسب الحروف + البحث القديم
        pg.evaluate("location.hash='prices'"); pg.wait_for_selector("#pinfo b", timeout=30000)
        pg.evaluate("localStorage.removeItem('cibf27_recent_q');localStorage.removeItem('cibf27_recent_dar')")
        pg.click("#pq"); pg.fill("#pq", "الما"); pg.wait_for_timeout(600)
        check(pg.locator("#srch-sugg.on [role=option][data-sv]").count() > 0, "قارن الأسعار: اقتراحات كتب حسب الحروف")
        check(pg.get_attribute("#pq", "role") == "combobox" and pg.get_attribute("#pq", "aria-expanded") == "true", "قارن الأسعار: الخانة combobox ومفتوحة")
        first = pg.get_attribute("#srch-sugg [data-sv]", "data-sv")
        pg.keyboard.press("ArrowDown"); pg.wait_for_timeout(100)
        check(pg.get_attribute("#pq", "aria-activedescendant") == "sg-0", "الأسهم بتختار اقتراح (aria-activedescendant)")
        pg.keyboard.press("Enter"); pg.wait_for_timeout(500)
        check(pg.input_value("#pq") == first and len(pg.inner_text("#pres")) > 5 and not pg.locator("#srch-sugg.on").count(), "اختيار الاقتراح بيبحث عنه ويقفل القايمة")
        pg.evaluate("location.hash='home'"); pg.wait_for_timeout(300); pg.evaluate("location.hash='prices'"); pg.wait_for_timeout(400)
        pg.fill("#pq", ""); pg.click("#pq"); pg.type("#pq", first[:3]); pg.wait_for_timeout(500)
        check(pg.locator("#srch-sugg.on [data-sv]").first.get_attribute("data-sv") == first and "قبل كده" in pg.inner_text("#srch-sugg"), "البحث القديم بيظهر أول اقتراح بعد كام حرف")
        pg.fill("#pq", ""); pg.wait_for_timeout(300)
        check("امسح سجل البحث" in pg.inner_text("#srch-sugg"), "الخانة الفاضية: آخر بحث + مسح السجل")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(100)
        check(not pg.locator("#srch-sugg.on").count(), "Escape بيقفل الاقتراحات")
        # خانة الدار: الدار اللي اتختارت بتظهر في البحث القديم
        sname = pg.evaluate("(()=>{const c={};BOOKS.forEach(b=>c[b.s]=(c[b.s]||0)+1);const s=STORES.find(s=>c[s.id]>5);pickStore(s.id);pickStore(s.id);return s.name})()")
        pg.click("#pstq"); pg.wait_for_timeout(300)
        check(sname in pg.inner_text("#srch-sugg"), "خانة الدار: الدار اللي اخترتها في البحث القديم")
        pg.click(f"#srch-sugg [data-sv]"); pg.wait_for_timeout(300)
        check(pg.evaluate("!!storeSel"), "اختيار دار من البحث القديم بيختارها")
        pg.evaluate("pickStore(storeSel)")
        # إصدارات 2027 (js/releases.js): قسم في صفحة الدار + صفحة #new + البحث العام + قائمتي
        pg.evaluate("location.hash='pub-87'"); pg.wait_for_selector(".nr-box .nr-it", timeout=15000)
        check(pg.locator(".nr-box .nr-it").count() == 8, "صفحة الدار: 8 إصدارات 2027 عند تبصير")
        check(pg.locator(".nr-box").evaluate("e=>!!e.nextElementSibling") , "قسم الإصدارات قبل كتب المتجر")
        pg.evaluate("location.hash='pub-649'"); pg.wait_for_selector(".nr-box .nr-it", timeout=15000)
        check(pg.locator(".nr-box .nr-it").count() == 8, "الإصدارات بتظهر في الجناح التاني للدار كمان")
        k = pg.locator(".nr-box [data-wish^='nr:']").first
        if k.count():
            t = k.get_attribute("data-wish"); k.click(); pg.wait_for_timeout(200)
            pg.evaluate("location.hash='mybooks'"); pg.wait_for_timeout(400)
            check("إصدار 2027" in ad(pg.inner_text("#mb-list")) and "B40" in pg.inner_text("#mb-list"), "قائمتي: إصدار من غير سعر بيعرض مكان الدار")
            pg.evaluate("k=>{wish=wish.filter(w=>w.k!==k);saveWish();renderWish()}", t)
        pg.evaluate("location.hash='new'"); pg.wait_for_selector("#v-new details.nr-d1", timeout=10000)
        check(pg.locator("#v-new details.nr-d1").count() >= 3 and pg.locator("#v-new details[open]").count() == 0, "صفحة #new: قايمة الدور مقفولة في الأول")
        pg.locator("#v-new details.nr-d1 summary").first.click(); pg.wait_for_timeout(200)
        check(pg.locator("#v-new details[open] .nr-it").count() >= 1, "صفحة #new: الدوسة على الدار بتفتح إصداراتها")
        pg.locator("#v-new details[open] summary").first.click(); pg.wait_for_timeout(200)
        check(pg.locator("#v-new details[open]").count() == 0, "صفحة #new: الدوسة تاني بتقفلها")
        pg.click("[data-nrall='1']"); pg.wait_for_timeout(200)
        check(pg.locator("#v-new .nr-it").count() >= 8, "صفحة #new: «افتح الكل» بيعرض كل الإصدارات")
        pg.click("[data-nrall='0']"); pg.wait_for_timeout(100)
        check(pg.locator("#v-home .nr-card").count() == 1, "كارت إصدارات 2027 في الرئيسية")
        pg.evaluate("location.hash='home'"); pg.wait_for_timeout(300)
        pg.fill(".gs input", "مناعة إيمانية"); pg.wait_for_timeout(500)
        check("إصدارات 2027" in ad(pg.inner_text("#gdrop")), "البحث العام بيلاقي إصدارات 2027")
        pg.fill(".gs input", ""); pg.keyboard.press("Escape")
        # مساعد المعرض بالصوت: 🎤 بيسأل بالكلام، والرد بيتقري (بنبدّل الميكروفون والسماعة بنسخة اختبار)
        pg.evaluate("location.hash='home'"); pg.wait_for_timeout(300)
        pg.evaluate("""()=>{window.__spoken=[];const v=window.a11yVoice;v.canListen=true;v.canSpeak=true;
          v.speak=t=>window.__spoken.push(t);v.listen=cb=>setTimeout(()=>cb('قاعة 2 فيها إيه'),50)}""")
        if not pg.evaluate("document.body.classList.contains('asst-open')"): pg.click("#asst-fab"); pg.wait_for_timeout(300)
        check(pg.get_attribute("#asst-mic", "aria-label") == "اسأل بصوتك", "المساعد: زرار 🎤 اسأل بصوتك")
        n0 = pg.locator("#asst .m.u").count()
        pg.click("#asst-mic")
        wait_until(pg, f"document.querySelectorAll('#asst .m.u').length>{n0}&&window.__spoken.length>0", 20)
        check("قاعة 2" in ad(pg.locator("#asst .m.u").last.inner_text()), "المساعد: السؤال بالصوت بيظهر مكتوب في الشات")
        sp = pg.evaluate("window.__spoken.join(' ')")
        check("قاعة" in sp and "اسمع الرد" not in sp, "المساعد: الرد على سؤال الصوت بيتقري بصوت (من غير نص الزراير)")
        check(pg.locator("#asst .m.b").last.locator(".rd").count() == 1, "المساعد: زرار «🔊 اسمع الرد» تحت الرد")
        pg.evaluate("window.__spoken=[]"); pg.click("#asst .m.b >> nth=-1 >> .rd"); pg.wait_for_timeout(100)
        check(pg.evaluate("window.__spoken.length")==1, "المساعد: «اسمع الرد» بيقرا الرد")
        pg.click("#asst-say"); check(pg.get_attribute("#asst-say","aria-pressed")=="true", "المساعد: «اقرأ الردود» بيتشغل")
        pg.click("#asst-say"); check(pg.get_attribute("#asst-say","aria-pressed")=="false", "المساعد: «اقرأ الردود» بيتقفل")
        pg.click("#asst-x"); pg.wait_for_timeout(200)
        # الخصوصية: الخط من الموقع نفسه، ومفيش ولا طلب لـGoogle Fonts
        check(not any("fonts.googleapis" in r or "fonts.gstatic" in r for r in reqs), "مفيش طلبات لـGoogle Fonts")
        check(any("/fonts/cairo-arabic" in r for r in reqs), "خط Cairo بيتحمّل من الموقع نفسه")
        check(pg.evaluate("document.fonts.check('700 16px Cairo','قاعة')"), "خط Cairo اتحمّل فعلًا")
        # كتب الدار من غير أسعار (js/pubbooks.js): نماء للبحوث والدراسات
        pg.evaluate("location.hash='pub-326'"); pg.wait_for_selector(".pbk-box .pbk-it", timeout=15000)
        check(pg.locator(".pbk-box .pbk-it").count() == 30 and "256" in pg.inner_text(".pbk-box .sec").translate(str.maketrans("٠١٢٣٤٥٦٧٨٩","0123456789")), "كتب الدار: 30 من 256 كتاب")
        check(pg.locator(".pbk-box .pbk-it").first.locator(".pbk-pr").count() == 1, "كتب الدار: «اتأكد من السعر» جنب كل كتاب")
        pg.click(".pbk-more"); pg.wait_for_timeout(150)
        check(pg.locator(".pbk-box .pbk-it").count() == 60, "كتب الدار: «اعرض كمان» بتضيف 30")
        pg.fill(".pbk-q", "الطيب بوعزة"); pg.wait_for_timeout(400)
        check(pg.locator(".pbk-box .pbk-it").count() == 8, "كتب الدار: البحث جوه القايمة (8 كتب للطيب بوعزة)")
        k = pg.get_attribute(".pbk-box .pbk-it [data-wish]", "data-wish"); pg.click(".pbk-box .pbk-it [data-wish] >> nth=0"); pg.wait_for_timeout(200)
        pg.evaluate("location.hash='mybooks'"); pg.wait_for_timeout(400)
        check("اتأكد من السعر" in pg.inner_text("#mb-list") and "F33" in pg.inner_text("#mb-list"), "قائمتي: كتاب الدار بيعرض مكانها وإن السعر في الجناح")
        pg.evaluate("k=>{wish=wish.filter(w=>w.k!==k);saveWish();renderWish()}", k)
        pg.evaluate("location.hash='home'"); pg.wait_for_timeout(300)
        pg.fill(".gs input", "هيراقليط"); pg.wait_for_timeout(500)
        check("كتب الدور" in pg.inner_text("#gdrop"), "البحث العام بيلاقي كتب الدور")
        pg.fill(".gs input", ""); pg.keyboard.press("Escape")
        # الكتب وأسعارها: الناشر الأصلي الأول، والباقي من الأرخص للأغلى
        pg.evaluate("location.hash='prices'"); pg.wait_for_selector("#pinfo b", timeout=30000)
        info = pg.evaluate("""()=>{for(const g of GROUPS.values()){if(g.length<3)continue;const o=origOffer(g);if(!o||o.st===false)continue;const m=best(g);if(m.p<o.p)return {t:g[0].t,o:storeOf(o.s).name,n:g.length}}return null}""")
        check(bool(info), "فيه كتاب عند ناشره وعند مكتبات أرخص (للاختبار)")
        if info:
            html = pg.evaluate("t=>{const g=[...GROUPS.values()].find(g=>g[0].t===t);return groupCard(g)}", info["t"])
            pg.evaluate("h=>{const d=document.createElement('div');d.id='t-gc';d.innerHTML=h;document.body.appendChild(d)}", html)
            first = pg.inner_text("#t-gc .book > .offer")
            check("الناشر الأصلي" in first and info["o"] in first, "كارت الكتاب: الناشر الأصلي بيظهر الأول بسعره")
            ps = pg.evaluate("""[...document.querySelectorAll('#t-gc .restoffers .offer')].filter(o=>!o.querySelector('.oos')).map(o=>{const p=o.querySelector('.pr').cloneNode(true);p.querySelectorAll('.old,.disc').forEach(x=>x.remove());return +p.textContent.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,]/g,'').replace(/[^0-9.]+/g,' ').trim().split(' ')[0]})""")
            check(all(ps[i] <= ps[i+1] for i in range(len(ps)-1)), "كارت الكتاب: باقي المكتبات من الأرخص للأغلى")
            check("أرخص" in pg.inner_text("#t-gc .moreb"), "زرار الخيارات بيقول أرخص سعر عند مكتبة تانية")
            pg.evaluate("document.getElementById('t-gc').remove()")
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
