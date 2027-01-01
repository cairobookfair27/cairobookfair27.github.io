#!/usr/bin/env python3
"""يعمل صفحة مستقلة لكل دار نشر في dar/<id>.html (ليها عنوان ووصف وصورة معاينة للواتساب)،
وsitemap.xml. الصفحة بتعرض بيانات الدار، وفيها زرار يفتحها جوه الدليل. شغّله بعد أي تعديل في data/publishers.json:
    python tools/build_pub_pages.py"""
import json, os, html, re
from urllib.parse import urlparse
BASE = "https://cairobookfair27.github.io/"
P = json.load(open("data/publishers.json", encoding="utf-8"))
H = json.load(open("data/halls.json", encoding="utf-8"))
TAGS = H.get("tags", {})
try: NR = json.load(open("data/new-releases.json", encoding="utf-8")).get("pubs", {})
except FileNotFoundError: NR = {}
try: PBK = json.load(open("data/pub-books.json", encoding="utf-8")).get("pubs", {})
except FileNotFoundError: PBK = {}
os.makedirs("dar", exist_ok=True)
e = lambda s: html.escape(str(s or ""), quote=True)
def safe(u):
    try:
        x = urlparse(u); return u if x.scheme in ("https", "http") and x.netloc else ""
    except Exception: return ""
keep = set(); urls = [BASE]
for p in P:
    if p.get("zone") and not p.get("name"): continue
    pid = int(p["id"]); fn = f"{pid}.html"; keep.add(fn)
    name, hall, stand = p["name"], p["hall"], p["stand"]
    mates = [q["name"] for q in P if q["hall"] == hall and q["stand"] == stand and q["id"] != pid]
    L = p.get("links") or {}
    desc = f"{name} في معرض القاهرة الدولي للكتاب 2027: قاعة {hall}، جناح {stand}" + (f" ({p['area']} م²)" if p.get("area") else "") + "."
    links = "".join(f'<a class="b" href="{e(safe(u))}" rel="noopener" target="_blank">{t}</a>' for u, t in ((L.get("web"), "🌐 الموقع"), (L.get("fb"), "📘 فيسبوك"), (L.get("fb2"), "📘 فيسبوك ٢"), (L.get("ig"), "📸 إنستجرام")) if safe(u))
    app = f"../#pub-{pid}"
    nr = (NR.get(name) or {}).get("items", [])
    nrh = (f'<h2 style="font-size:18px;margin:18px 0 6px">🆕 إصدارات 2027 ({len(nr)})</h2><p class="sm">حسب {e((NR.get(name) or {}).get("src") or "إعلان الدار")}.</p>' + "".join(
        f'<div class="nr"><b>{e(it["t"])}</b>' + (f'<div class="sm">{e(it["sub"])}</div>' if it.get("sub") else "") + (f'<div class="sm">{e(it["cr"])}</div>' if it.get("cr") else "") + (f'<div class="sm">{e(it["ed"])}</div>' if it.get("ed") else "") + '</div>' for it in nr)) if nr else ""
    pbk = (PBK.get(name) or {}).get("items", [])
    nrh += (f'<h2 style="font-size:18px;margin:18px 0 6px">📚 كتب الدار ({len(pbk)})</h2><p class="sm">الأسعار مش منشورة، فاتأكد من سعر أي كتاب مع الدار في الجناح.</p><ul class="pbk">' + "".join(
        f'<li><b>{e(it["t"])}</b>' + (f'<span class="sm"> · {e(it["cr"])}</span>' if it.get("cr") else "") + '</li>' for it in sorted(pbk, key=lambda x: x["t"])) + '</ul>') if pbk else ""
    page = f'''<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'">
<title>{e(name)} · قاعة {hall} جناح {e(stand)} · دليل معرض الكتاب 2027</title>
<meta name="description" content="{e(desc)}"><link rel="canonical" href="{BASE}dar/{fn}">
<meta property="og:type" content="website"><meta property="og:url" content="{BASE}dar/{fn}">
<meta property="og:title" content="{e(name)} · قاعة {hall} جناح {e(stand)}"><meta property="og:description" content="{e(desc)} افتح الخريطة وشوف مكان الجناح.">
<meta property="og:image" content="{BASE}og.jpg"><meta property="og:locale" content="ar_EG"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../icon-192.png"><meta name="theme-color" content="#0d7a8c"><script src="../js/dar-prefs.js"></script>
<style>body{{font-family:system-ui,"Segoe UI",Tahoma,sans-serif;margin:0;background:#f5f2ea;color:#1b2327}}.w{{max-width:640px;margin:0 auto;padding:18px}}
.h{{background:#0d7a8c;color:#fff;padding:14px 18px}}.h a{{color:#fff;text-decoration:none;font-weight:700}}h1{{font-size:24px;margin:16px 0 8px}}
.bd{{display:inline-block;background:#fff;border:1px solid #ddd5c4;border-radius:10px;padding:4px 10px;margin:3px 0 3px 6px;font-weight:700}}
.b{{display:inline-block;background:#fff;border:1px solid #b7dcc2;color:#0d5c6a;border-radius:12px;padding:10px 14px;margin:6px 0 0 6px;text-decoration:none;font-weight:700}}
.nr{{background:#fff;border:1px solid #ddd5c4;border-radius:12px;padding:10px 12px;margin:6px 0}}html[data-theme=dark] .nr{{background:#283237;border-color:#3a484e}}@media (prefers-color-scheme:dark){{html:not([data-theme]) .nr{{background:#283237;border-color:#3a484e}}}}
.go{{display:block;text-align:center;background:#0d7a8c;color:#fff;border-radius:14px;padding:14px;margin:18px 0;text-decoration:none;font-weight:800;font-size:17px}}.sm{{color:#5d6b70;font-size:13px}}
@media (prefers-color-scheme:dark){{html:not([data-theme]) body{{background:#1d2528;color:#e3e9eb}}html:not([data-theme]) .bd,html:not([data-theme]) .b{{background:#283237;border-color:#3a484e;color:#e3e9eb}}html:not([data-theme]) .sm{{color:#a2b0b5}}html:not([data-theme]) .h{{background:#116b7a}}}}
html[data-theme=dark] body{{background:#1d2528;color:#e3e9eb}}html[data-theme=dark] .bd,html[data-theme=dark] .b{{background:#283237;border-color:#3a484e;color:#e3e9eb}}html[data-theme=dark] .sm{{color:#a2b0b5}}html[data-theme=dark] .h{{background:#116b7a}}
html[data-theme=soft] body{{background:#e7e2d4}}</style>
</head><body><div class="h"><a href="../">🧭 بوصلة المعرض · دليل غير رسمي لمعرض القاهرة للكتاب 2027</a></div><main class="w">
<h1>{e(name)}</h1>
<div><span class="bd">قاعة {hall}</span><span class="bd" dir="ltr">{e(stand)}</span>{f'<span class="bd">{p["area"]} م²</span>' if p.get("area") else ""}{f'<span class="bd">{e(p["country"])}</span>' if p.get("country") else ""}</div>
<a class="go" href="{e(app)}">🗺️ افتح الدار على خريطة القاعة</a>
{f'<div>{links}</div>' if links else ""}
{nrh}
{f'<p class="sm">معاها على نفس الجناح: {e("، ".join(mates[:8]))}</p>' if mates else ""}
<p class="sm">من 20 يناير لحد 2 فبراير 2027 · مركز مصر للمعارض الدولية، التجمع الخامس.</p>
<p class="sm">هذا الموقع غير رسمي وغير حكومي، وهو مجرد دليل لمعرض الكتاب. أماكن الأجنحة مأخوذة من خرائط وجداول الهيئة المصرية العامة للكتاب الرسمية.</p>
<p class="sm">أنشأه: عمر أسامة. © 2026، جميع الحقوق محفوظة للكود والتصميم. البيانات متاحة للاستخدام غير التجاري مع ذكر المصدر، وأسماء الكتب وأسعارها ملك المتاجر ودور النشر.</p>
</main></body></html>
'''
    open(os.path.join("dar", fn), "w", encoding="utf-8").write(page)
    urls.append(f"{BASE}dar/{fn}")
for fn in os.listdir("dar"):
    if fn.endswith(".html") and fn not in keep: os.remove(os.path.join("dar", fn))
with open("sitemap.xml", "w", encoding="utf-8") as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{e(u)}</loc></url>\n" for u in urls) + "</urlset>\n")
print(len(keep), "pages")
