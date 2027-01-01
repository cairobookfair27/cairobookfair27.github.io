#!/usr/bin/env python3
"""بيكتب عدد دور النشر الحقيقي في وصف index.html (meta) من data/publishers.json بدل رقم مكتوب بإيد.
العدد = دور بأسماء مختلفة (الاسم + البلد)، من غير الأجنحة اللي اسمها مش واضح في الخريطة الرسمية (zone).
    python tools/sync_counts.py          (بيعدّل الملف لو الرقم اتغيّر)
    python tools/sync_counts.py --check  (بيفشل لو الرقم قديم، بيستخدمه tests/test_data.py)"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def pub_count():
    P = json.load(open(os.path.join(ROOT, "data", "publishers.json"), encoding="utf-8"))
    P = P if isinstance(P, list) else P.get("publishers", [])
    return len({(p["name"], p.get("country") or "") for p in P if p.get("name") and not p.get("zone")})

RX = re.compile(r'(<meta name="description" content="[^"]*?أماكن )(\d+)( دار نشر)')

def main():
    path = os.path.join(ROOT, "index.html"); html = open(path, encoding="utf-8").read()
    m = RX.search(html); n = pub_count()
    if not m: print("مفيش رقم دور في الوصف"); return 1
    if int(m.group(2)) == n: print(f"الرقم سليم: {n}"); return 0
    if "--check" in sys.argv: print(f"رقم الدور في الوصف {m.group(2)} والحقيقي {n} (شغّل tools/sync_counts.py)"); return 1
    open(path, "w", encoding="utf-8").write(RX.sub(lambda x: f"{x.group(1)}{n}{x.group(3)}", html, 1)); print(f"اتحدّث: {m.group(2)} ← {n}"); return 0

if __name__ == "__main__": sys.exit(main())
