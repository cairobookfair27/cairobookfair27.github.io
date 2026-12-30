#!/usr/bin/env python3
"""يقسّم data/books.json لملف صغير لكل متجر + فهرس، عشان الموقع مايحمّلش 9 ميجا أول ما يفتح.
الناتج: data/books-index.json (المتاجر والعملات وعدد الكتب) و data/books/<متجر>.json
بيتشغل بعد السحب في نفس الـworkflow. data/books.json نفسه مابيتعدلش."""
import json, os, re, sys

SRC = sys.argv[1] if len(sys.argv) > 1 else "data/books.json"
OUT = os.path.dirname(SRC) or "."
d = json.load(open(SRC, encoding="utf-8"))
books = d.get("books", [])
by = {}
for b in books:
    s = str(b.get("s", ""))
    if re.fullmatch(r"[A-Za-z0-9_-]{1,60}", s):          # اسم ملف آمن بس
        by.setdefault(s, []).append(b)
os.makedirs(os.path.join(OUT, "books"), exist_ok=True)
keep = set()
for s, lst in by.items():
    keep.add(s + ".json")
    with open(os.path.join(OUT, "books", s + ".json"), "w", encoding="utf-8") as f:
        json.dump(lst, f, ensure_ascii=False, separators=(",", ":"))
for fn in os.listdir(os.path.join(OUT, "books")):          # شيل ملفات متاجر اتشالت
    if fn.endswith(".json") and fn not in keep:
        os.remove(os.path.join(OUT, "books", fn))
idx = {k: v for k, v in d.items() if k != "books"}
idx["counts"] = {s: len(l) for s, l in by.items()}
with open(os.path.join(OUT, "books-index.json"), "w", encoding="utf-8") as f:
    json.dump(idx, f, ensure_ascii=False, separators=(",", ":"))
print(f"split: {len(books)} books -> {len(by)} stores")
