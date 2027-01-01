#!/usr/bin/env python3
"""عدد الكتب اللي الزائر يقدر يشوفها ويختارها فعلاً على الموقع (قرار عمر: ده الرقم الوحيد اللي بيتقال في أي تقرير).
بيفتح الموقع من النسخة المحلية في متصفح حقيقي ويقرا BOOKS بعد فلاتر app.js نفسها
(مش كتاب، متجر مش مربوط بدار في المعرض، لينك مش آمن، عملة مالهاش سعر صرف). الكتب اللي من غير سعر والنافدة (CATALOG) بتظهر بملاحظة، وبتتعد لوحدها.
الاستخدام: python tools/visible_books.py   (اختياري: CHROME_PATH لمتصفح موجود)"""
import os, sys, json, time, socket, subprocess, contextlib
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with contextlib.closing(socket.socket()) as s: s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        kw = {"headless": True, "args": ["--no-sandbox"]}
        if os.environ.get("CHROME_PATH"): kw["executable_path"] = os.environ["CHROME_PATH"]
        br = p.chromium.launch(**kw); pg = br.new_page()
        pg.add_init_script("try{localStorage.setItem('cibf27_onb','1')}catch(e){}")
        pg.goto(f"http://127.0.0.1:{port}/index.html"); pg.wait_for_selector("#home-halls button", timeout=30000)
        r = pg.evaluate("""async()=>{await ensureBooks();
          const st=new Set(BOOKS.map(b=>b.s)), fair=new Set(PUBS.filter(p=>!p.zone).map(p=>p.name));
          const pubs=new Set(STORES.filter(s=>st.has(s.id)).flatMap(s=>(s.publishers||[]).filter(n=>fair.has(n))));
          const cst=new Set(CATALOG.map(b=>b.s));return {books:BOOKS.length, titles:GROUPS.size, stores:st.size, publishers:pubs.size, no_price:CATALOG.filter(b=>!(b.p>0)).length, out_of_stock:CATALOG.filter(b=>b.st===false).length, all_stores:new Set([...st,...cst]).size}}""")
        print(json.dumps(r, ensure_ascii=False))
        print(f"الظاهر على الموقع: {r['books']:,} كتاب ({r['titles']:,} عنوان مختلف) من {r['stores']} موقع، لـ{r['publishers']} دار في المعرض")
        print(f"ومعاهم من غير سعر أو نافدين (بيظهروا بملاحظة): {r['no_price']:,} من غير سعر، و{r['out_of_stock']:,} نافد")
finally:
    srv.kill()
