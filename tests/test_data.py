#!/usr/bin/env python3
"""فحص سلامة البيانات (من غير متصفح). بيتشغّل: python tests/test_data.py"""
import sys as _s, os as _o; _s.path.insert(0, _o.path.join(_o.path.dirname(_o.path.dirname(_o.path.abspath(__file__))), "scraper")); import books_fmt
import json, os, re, sys
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = lambda *p: os.path.join(ROOT, "data", *p)
load = lambda *p: json.load(open(D(*p), encoding="utf-8"))
fails = []
def check(ok, msg):
    if not ok: fails.append(msg)

pubs, halls, idx = load("publishers.json"), load("halls.json"), load("books-index.json")
stores = json.load(open(os.path.join(ROOT, "scraper", "stores.json"), encoding="utf-8"))

# الدور: ids فريدة، قاعة 1..6، الجناح موجود على الخريطة (ماعدا المناطق)، لينكات https
ids = [p["id"] for p in pubs]
check(len(ids) == len(set(ids)), "في دور بنفس الـid")
for p in pubs:
    check(1 <= p.get("hall", 0) <= 6, f"قاعة غلط: {p.get('id')}")
    check(bool(p.get("name", "").strip()), f"اسم فاضي: {p.get('id')}")
    check(not re.search(r"[<>]", p.get("name", "")), f"رموز HTML في اسم الدار {p.get('id')}")
    if not p.get("zone"):
        check(p.get("stand") in halls["stands"].get(str(p.get("hall")), {}), f"جناح مالوش خريطة: {p.get('id')} {p.get('hall')}/{p.get('stand')}")
    for k, u in (p.get("links") or {}).items():
        check(str(u).startswith("https://") or str(u).startswith("http://"), f"لينك مش http(s): {p['id']} {k}")
        check(not str(u).lower().startswith("javascript:"), f"لينك javascript: {p['id']}")

# أسعار القرّاء (data/reader-prices.json، «اشتريته بكام؟»): بتتضاف بعد المراجعة بس، والدار لازم تكون في المعرض بنفس الاسم
import datetime as _dt
_rp = load("reader-prices.json")
check(isinstance(_rp.get("r"), list), "reader-prices.json: لازم فيه قايمة r")
_fairn = {p["name"] for p in pubs if not p.get("zone")}
for _i, _x in enumerate(_rp.get("r") or []):
    check(bool(str(_x.get("k", "")).strip()) and bool(str(_x.get("t", "")).strip()), f"reader-prices: سطر {_i} من غير مفتاح أو عنوان")
    check(_x.get("pub") in _fairn, f"reader-prices: الدار مش في المعرض بنفس الاسم: {_x.get('pub')}")
    check(isinstance(_x.get("p"), (int, float)) and 1 <= _x["p"] <= 20000, f"reader-prices: سعر مش منطقي في سطر {_i}")
    try: _dt.date.fromisoformat(str(_x.get("d")))
    except ValueError: check(False, f"reader-prices: تاريخ غلط في سطر {_i}")
    check(not re.search(r"[<>]", json.dumps(_x, ensure_ascii=False)), f"reader-prices: رموز HTML في سطر {_i}")

# الخرايط: كل قاعة ليها أجنحة وحدود عرض
for h in "123456":
    check(len(halls["stands"].get(h, {})) > 10, f"قاعة {h} أجنحتها قليلة")
    check(h in halls["vb"], f"قاعة {h} من غير viewBox")

# المتاجر: ملف لكل متجر في الفهرس، والرابط على نفس الدومين
fair = {p["name"] for p in pubs if not p.get("zone")}
by_id = {s["id"]: s for s in stores}
for s in idx["stores"]:
    check(any(n in fair for n in s.get("publishers", [])), f"متجر مش مربوط بدار في المعرض: {s['id']}")
    check(str(s.get("base", "")).startswith("https://"), f"متجر base مش https: {s['id']}")
for sid, n in idx["counts"].items():
    f = D("books", sid + ".json")
    check(os.path.exists(f), f"ملف المتجر ناقص: {sid}")
    if os.path.exists(f):
        bk = books_fmt.load(f)   # الشكل القديم أو الجديد (scraper/books_fmt.py)
        check(len(bk) == n, f"عدد كتب {sid} مش مطابق للفهرس")
        base = urlparse(by_id.get(sid, {}).get("base", "")).hostname or ""
        base = base[4:] if base.startswith("www.") else base
        bad = 0
        for b in bk:
            h = (urlparse(b.get("u", "")).hostname or "").lower()
            if b.get("m"): h = base   # قوائم أسعار يدوية من الدار (بدون رابط)
            if base and not (h == base or h.endswith("." + base) or base.endswith("." + h)): bad += 1
            if "p" in b and not (0 < float(b["p"]) <= 200000) or not b.get("t"): bad += 1   # من غير "p" = «السعر غير متاح» (مسموح)
            if "p" not in b and not b.get("u"): bad += 1
            if "f" in b and not re.fullmatch(r"\d{4}-\d\d-\d\d", str(b["f"])): bad += 1   # أول ظهور
            if "fair" in b and b["fair"] != 1: bad += 1                                     # قسم المعرض
        check(bad == 0, f"{sid}: {bad} كتاب برابط غريب أو سعر مش منطقي")
check(not idx.get("f0") or re.fullmatch(r"\d{4}-\d\d-\d\d", str(idx["f0"])), "f0 مش تاريخ")
check(isinstance(idx.get("fair_src", {}), dict), "fair_src مش قاموس")
check(sum(idx["counts"].values()) > 1000, "عدد الكتب قليل جدًا")

# الدار اللي ليها أكتر من جناح: أي لينك (موقع أو فيسبوك) عند جناح لازم يكون عند كل أجنحتها (python tools/sync_links.py بيكمّلها)
from collections import defaultdict
_by = defaultdict(list)
for p in pubs:
    if p.get("name"): _by[(p["name"], p.get("country") or "")].append(p)
for (nm, _), L in _by.items():
    for k in ("web", "fb", "fb2", "ig"):
        have = [p for p in L if (p.get("links") or {}).get(k)]
        check(not have or len(have) == len(L), f"«{nm}»: لينك {k} ناقص في جناح من أجنحتها (شغّل tools/sync_links.py)")

# كتب الدور من غير أسعار: اسم الدار مطابق للجداول، وكل كتاب ليه عنوان ومايتكررش
try:
    PBK = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "pub-books.json"), encoding="utf-8")).get("pubs", {})
except FileNotFoundError:
    PBK = {}
for nm, v in PBK.items():
    check(nm in {p.get("name") for p in pubs}, f"كتب الدور: «{nm}» موجودة في publishers.json بنفس الاسم")
    ts = [it.get("t", "").strip() for it in v.get("items", [])]
    check(all(ts) and len(ts) == len(set(ts)), f"كتب الدور: كل كتب «{nm}» ليها عنوان ومفيش تكرار")

# العملة: مفيش متجر أسعاره (بالجنيه) 8 أضعاف نفس الكتب في متاجر الجنيه أو أكتر (زي ديير لما اتسجلت دولار بدل جنيه)
import re as _re, statistics as _stat
_BK = []
_bdir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "books")
for _f in os.listdir(_bdir):
    if _f.endswith(".json"): _BK += books_fmt.load(os.path.join(_bdir, _f))
_IX = json.load(open(os.path.join(_bdir, "..", "books-index.json"), encoding="utf-8"))
_FX = {"USD": 54.2, "SAR": 14.45, "AED": 14.76, "QAR": 14.89, "KWD": 176.5, "JOD": 76.4, "OMR": 140.8, "BHD": 143.8, "TRY": 1.2, "LYD": 9.8, "GBP": 68.5, "EUR": 58.5, "INR": 0.63}
_FX.update(_IX.get("rates") or {})
_eg = lambda b: b["p"] * (1 if (b.get("c") or "EGP") in ("EGP", "LE") else _FX.get(b.get("c"), 1))
def _tk(t):
    t = _re.sub(r"\(.*?\)|\[.*?\]", "", str(t)); t = _re.sub("[إأآا]", "ا", t).replace("ى", "ي").replace("ة", "ه")
    return " ".join(_re.sub(r"[^\w\s]", " ", t).split())
_egpk = {}
for b in _BK:
    if b.get("p") and (b.get("c") or "EGP") in ("EGP", "LE"): _egpk.setdefault(_tk(b["t"]), []).append((b["s"], b["p"]))
_rat = {}
for b in _BK:
    if not b.get("p"): continue
    k = _tk(b["t"]); o = [p for s, p in _egpk.get(k, []) if s != b["s"]]
    if len(k) >= 6 and o: _rat.setdefault(b["s"], []).append(_eg(b) / _stat.median(o))
_badcur = sorted(s for s, v in _rat.items() if len(v) >= 3 and _stat.median(v) >= 8)
check(not _badcur, f"العملة: أسعار المتاجر دي 8 أضعاف نفس الكتب في متاجر تانية (غالبًا العملة غلط): {_badcur}")
_ay = [b for b in _BK if b.get("s") == "deerbooks" and b["t"].strip() == "أنا يوسف"]
check(all(b.get("a") == "آية سمير" and _eg(b) < 1000 for b in _ay), "«أنا يوسف» عند ديير: لآية سمير وسعرها بالجنيه")

# 🌍 أدب من حول العالم: كل عمل ليه عنوان عربي وكاتب ومصدر، ومفيش مكرر جوه البلد
_wlp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "world-lit.json")
if os.path.exists(_wlp):
    _wl = json.load(open(_wlp, encoding="utf-8"))
    _ws = [(c["id"], w) for r in _wl["regions"] for c in r["countries"] for w in c["works"]]
    check(len(_ws) >= 100, f"أدب من حول العالم: الأعمال قليلة ({len(_ws)})")
    check(all(w.get("t") and w.get("a") and str(w.get("src", "")).startswith("http") and (re.search("[\u0600-\u06FF]", w["t"]) or w["t"].isdigit()) for _, w in _ws), "أدب من حول العالم: عمل ناقصه عنوان عربي أو كاتب أو مصدر")
    check(all(("award" in w.get("why", [])) == bool(w.get("aw")) for _, w in _ws), "أدب من حول العالم: «جوايز» من غير اسم الجايزة")
    _pids = {p["id"] for p in json.load(open(os.path.join(os.path.dirname(_wlp), "publishers.json"), encoding="utf-8"))}
    check(all(i in _pids for _, w in _ws for p in w.get("pub", []) for i in p.get("id", [])), "أدب من حول العالم: دار ناشرة مربوطة بجناح مش موجود")
    _cid = [c["id"] for r in _wl["regions"] for c in r["countries"]]
    check(len(_cid) == len(set(_cid)), "أدب من حول العالم: بلد مكرر في منطقتين")

# إصدارات 2027: اسم الدار لازم يكون مطابق للجداول الرسمية، وكل كتاب ليه عنوان
try:
    NR = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "new-releases.json"), encoding="utf-8")).get("pubs", {})
except FileNotFoundError:
    NR = {}
names = {p.get("name") for p in pubs}
for nm, v in NR.items():
    check(nm in names, f"إصدارات 2027: الدار «{nm}» موجودة في publishers.json بنفس الاسم")
    check(all(isinstance(it.get("t"), str) and it["t"].strip() for it in v.get("items", [])), f"إصدارات 2027: كل كتب «{nm}» ليها عنوان")

# رقم الدور في وصف الصفحة لازم يطابق البيانات (python tools/sync_counts.py)
import subprocess
_r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "sync_counts.py"), "--check"], capture_output=True, text=True)
check(_r.returncode == 0, "رقم الدور في index.html قديم: " + _r.stdout.strip())

# الكاش: رقم النسخة من الكود وكل سكريبت في index.html موجود في CORE (python tools/build_sw.py)
_r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build_sw.py"), "--check"], capture_output=True, text=True)
check(_r.returncode == 0, "sw.js: " + _r.stdout.strip().replace("\n", " | "))

if fails:
    print("❌ فشل", len(fails), "فحص:"); [print(" -", f) for f in fails[:40]]; sys.exit(1)
print(f"✅ البيانات سليمة: {len(pubs)} دار، {len(idx['counts'])} متجر، {sum(idx['counts'].values())} كتاب")
