#!/usr/bin/env python3
"""فحص إمكانية الوصول الآلي بـaxe-core (WCAG 2.1 A/AA) على الصفحات الأساسية بمتصفح موبايل.
axe-core بيتنزّل وقت الاختبار بس (npm install --no-save axe-core@4.10.2) ومابيتشحنش مع الموقع.
الفحص الآلي بيمسك جزء من المشاكل بس؛ قارئ الشاشة الحقيقي (TalkBack/VoiceOver) لازم يتجرّب بإيد.
بيتشغّل: python tests/test_a11y.py     (CHROME_PATH لمتصفح موجود عندك)
بيفشل لو فيه مخالفة خطورتها serious أو critical، وبيطبع الباقي تنبيهات."""
import os, subprocess, sys, time, socket, contextlib, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AXE = os.path.join(ROOT, "node_modules", "axe-core", "axe.min.js")
if not os.path.exists(AXE):
    print("⏭️  axe-core مش متنزّل (شغّل: npm install --no-save axe-core@4.10.2)، الفحص اتخطّى"); sys.exit(0)
axe_src = open(AXE, encoding="utf-8").read()
def free_port():
    with contextlib.closing(socket.socket()) as s: s.bind(("127.0.0.1", 0)); return s.getsockname()[1]
PORT = free_port(); BASE = f"http://127.0.0.1:{PORT}/index.html"
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.2)
PAGES = ["home", "halls", "hall-1", "tour", "prices", "mybooks", "info", "list", "awards", "events"]
bad, warn = [], []
try:
    with sync_playwright() as p:
        kw = {"headless": True, "args": ["--no-sandbox"]}
        if os.environ.get("CHROME_PATH"): kw["executable_path"] = os.environ["CHROME_PATH"]
        br = p.chromium.launch(**kw)
        for theme in ("light", "dark"):
            ctx = br.new_context(viewport={"width": 390, "height": 800}, is_mobile=True, has_touch=True, color_scheme=theme)
            ctx.add_init_script("try{localStorage.setItem('cibf27_onb','1')}catch(e){}")
            pg = ctx.new_page(); pg.goto(BASE); pg.wait_for_selector("#home-halls button", timeout=20000)
            pg.evaluate(axe_src)   # evaluate مش بيتعطّل بالـCSP زي الـscript tag
            for h in PAGES:
                pg.evaluate("h=>location.hash=h", h); pg.wait_for_timeout(700)
                res = pg.evaluate("""()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})
                    .then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,n:v.nodes.length,ex:v.nodes.slice(0,2).map(n=>n.target.join(' '))})))""")
                for v in res:
                    line = f"[{theme}] #{h}: {v['id']} ({v['impact']}) ×{v['n']} — {v['help']} — مثال: {' | '.join(v['ex'])}"
                    (bad if v["impact"] in ("serious", "critical") else warn).append(line)
            ctx.close()
        br.close()
finally:
    srv.terminate()
for w in sorted(set(warn)): print("⚠️ ", w)
for b in sorted(set(bad)): print("❌", b)
print(f"\nالنتيجة: {len(set(bad))} مخالفة خطيرة، {len(set(warn))} تنبيه")
sys.exit(1 if bad else 0)
