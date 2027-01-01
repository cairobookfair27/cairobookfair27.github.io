#!/usr/bin/env python3
"""فحص سلامة البيانات (من غير متصفح). بيتشغّل: python tests/test_data.py"""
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
        bk = json.load(open(f, encoding="utf-8"))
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
    for k in ("web", "fb"):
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
