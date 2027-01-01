#!/usr/bin/env python3
"""الدار اللي ليها أكتر من جناح بنفس الاسم بالظبط: لينك الموقع الرسمي (web) وفيسبوك (fb) بيتنقلوا لكل أجنحتها
(قرار عمر: الموقع يظهر جنب فيسبوك في كل جناح للدار). مابنخمّنش لينك جديد، بس بنكمّل الناقص من جناح تاني لنفس الدار.
لو جناحين بنفس الاسم ليهم لينكين مختلفين، السكريبت مابيلمسهمش وبيطبعهم للمراجعة.
    python tools/sync_links.py   ثم   python tools/build_pub_pages.py"""
import json
from collections import defaultdict
F = "data/publishers.json"
P = json.load(open(F, encoding="utf-8"))
by = defaultdict(list)
for p in P:
    if p.get("name"): by[(p["name"], p.get("country") or "")].append(p)
changed, clash = [], []
for (name, _), L in by.items():
    if len(L) < 2: continue
    for k in ("web", "fb", "fb2", "ig"):
        vals = {(p.get("links") or {}).get(k) for p in L} - {None, ""}
        if len(vals) > 1: clash.append((name, k, sorted(vals))); continue
        if not vals: continue
        v = vals.pop()
        for p in L:
            if not (p.get("links") or {}).get(k):
                if not isinstance(p.get("links"), dict): p["links"] = {}
                p["links"][k] = v
                changed.append((p["id"], p["hall"], p["stand"], name, k, v))
if changed:
    with open(F, "w", encoding="utf-8") as f:   # نفس شكل الملف: كل دار في سطر
        f.write("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False) for p in P) + "\n]\n")
for c in changed: print("➕", *c)
for c in clash: print("⚠️ لينكات مختلفة لنفس الدار:", *c)
print(len(changed), "لينك اتضاف")
