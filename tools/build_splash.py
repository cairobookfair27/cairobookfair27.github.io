#!/usr/bin/env python3
"""صور شاشة البداية للآيفون (apple-touch-startup-image): آيفون مابيعملش شاشة بداية لوحده زي أندرويد،
فبنصوّر شاشة #splash نفسها (index.html?splash=preview) بكل مقاس، عشان الشكل يبقى واحد بالظبط.
بيكتب splash/ios-<W>x<H>.png وبيحدّث سطور <link rel="apple-touch-startup-image"> في index.html بين العلامتين.
    CHROME_PATH=<متصفح> python tools/build_splash.py
شغّله تاني لو اتغيّر اللوجو أو كلام شاشة البداية أو لونها."""
import contextlib, os, re, socket, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# (عرض CSS, طول CSS, كثافة) — الآيفونات من SE لـ16 Pro Max، وكام آيباد
DEVICES = [(440,956,3),(402,874,3),(430,932,3),(393,852,3),(428,926,3),(390,844,3),(375,812,3),(414,896,3),(414,896,2),(414,736,3),(375,667,2),(320,568,2),
           (1024,1366,2),(834,1194,2),(820,1180,2),(768,1024,2)]
def free_port():
    with contextlib.closing(socket.socket()) as s: s.bind(("127.0.0.1", 0)); return s.getsockname()[1]
port = free_port()
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); os.makedirs(os.path.join(ROOT, "splash"), exist_ok=True); links = []
try:
    with sync_playwright() as p:
        kw = {"headless": True, "args": ["--no-sandbox"]}
        if os.environ.get("CHROME_PATH"): kw["executable_path"] = os.environ["CHROME_PATH"]
        br = p.chromium.launch(**kw)
        for w, h, d in DEVICES:
            ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=d, is_mobile=w < 700)
            ctx.add_init_script("try{localStorage.setItem('cibf27_onb','1')}catch(e){}")
            pg = ctx.new_page(); pg.goto(f"http://127.0.0.1:{port}/index.html?splash=preview", wait_until="domcontentloaded")
            pg.add_style_tag(content="#splash{animation:none!important}")   # الاختفاء التلقائي بعد ٥ ثواني مايأثرش على الصورة
            pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(300)
            name = f"splash/ios-{w*d}x{h*d}.png"
            pg.screenshot(path=os.path.join(ROOT, name))
            links.append(f'<link rel="apple-touch-startup-image" media="screen and (device-width: {w}px) and (device-height: {h}px) and (-webkit-device-pixel-ratio: {d}) and (orientation: portrait)" href="{name}">')
            ctx.close(); print("اتعمل", name)
        br.close()
finally:
    srv.terminate()
try:
    from PIL import Image
    for f in os.listdir(os.path.join(ROOT, "splash")):
        fp = os.path.join(ROOT, "splash", f); im = Image.open(fp).convert("RGB")
        im.quantize(colors=64, method=Image.Quantize.MEDIANCUT).save(fp, optimize=True)   # ألوان قليلة = ملف صغير
except ImportError: pass
idx = os.path.join(ROOT, "index.html"); s = open(idx, encoding="utf-8").read()
block = "<!-- splash:start (tools/build_splash.py) -->\n" + "\n".join(links) + "\n<!-- splash:end -->"
if "<!-- splash:start" in s: s = re.sub(r"<!-- splash:start.*?<!-- splash:end -->", lambda m: block, s, flags=re.S)
else: s = s.replace('<link rel="apple-touch-icon" href="apple-touch-icon.png">', '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n' + block, 1)
open(idx, "w", encoding="utf-8").write(s); print("اتحدّث index.html:", len(links), "مقاس")
