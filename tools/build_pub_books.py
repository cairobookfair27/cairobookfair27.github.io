#!/usr/bin/env python3
"""قوايم كتب الدور من غير أسعار (tools/pubbooks_src/*.tsv) → data/pub-books.json.
الكتب دي بتتعرض في صفحة الدار «📚 كتب الدار» ومعاها «اتأكد من السعر مع الدار في الجناح»، ومابتدخلش صفحة الأسعار.
    python tools/build_pub_books.py"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "pubbooks_src")
OUT = os.path.join(ROOT, "data", "pub-books.json")
# تصليح كسور النسخ من الجداول (حروف اتفصلت أو قوسين اتقلبوا) من غير ما نغيّر الكلام نفسه
FIX = [(r"ال\s*([\u064B-\u0652]+)ن", "الن"),          # «ال ِّنسوي» ← «النسوي»
       (r"\s+([\u064B-\u0652]+)(\S)", r" \2\1"),       # تشكيل لوحده بعد مسافة بيرجع على الحرف بتاعه: «ابن ُكلاب» ← «ابن كُلاب»
       (r"المصطل ح", "المصطلح"),
       (r"\)\s*ت\.?\s*(\d+)\s*ه\s*\(", r"(ت. \1هـ)"),   # «)ت.606ه(» ← «(ت. 606هـ)»
       (r"ليورهاليفي", "ليور هاليفي"),
       (r"\s{2,}", " ")]
def clean(s):
    s = (s or "").strip()
    for a, b in FIX: s = re.sub(a, b, s)
    s = re.sub(r"\s*-\s*", " - ", s) if " - " in s or re.search(r"\S-\S", s) and not re.search(r"\d-\d", s) else s
    return s.strip(" ;؛")
def credits(a, tr, other):
    parts = []
    if a: parts.append("تأليف: " + a)
    if tr:
        m = re.match(r"^عن (\S+):\s*(.+)$", tr)
        if m: parts.append(f"ترجمة عن {m.group(1)}: {m.group(2)}"); tr = ""
    o = other
    if tr:
        if o and ":" not in o and re.search(r"ترجم", o):   # «ترجمة وتقديم» / «ترجمه عن التركية» = وصف دور المترجم نفسه
            lab = o.replace("ترجمه", "ترجمة").replace("وقدم له", "وتقديم")
            parts.append(f"{lab}: {tr}"); o = ""
        else: parts.append("ترجمة: " + tr)
    if o: parts += [x.strip() for x in re.split(r"[؛;]", o) if x.strip()]
    return " · ".join(parts)
def main():
    idx = json.load(open(os.path.join(SRC, "index.json"), encoding="utf-8"))
    pubs = {p["name"] for p in json.load(open(os.path.join(ROOT, "data", "publishers.json"), encoding="utf-8"))}
    out = {}
    for fn, meta in idx["files"].items():
        assert meta["pub"] in pubs, meta["pub"]
        items, seen = [], set()
        for i, line in enumerate(open(os.path.join(SRC, fn), encoding="utf-8")):
            c = (line.rstrip("\n").split("\t") + [""] * 5)[:5]
            if i == 0 or not c[1].strip(): continue
            t, a, tr, o = clean(c[1]), clean(c[2]), clean(c[3]), clean(c[4])
            if t in seen: continue
            seen.add(t)
            it = {"t": t}
            if a: it["a"] = a
            if tr: it["tr"] = tr
            cr = credits(a, tr, o)
            if cr: it["cr"] = cr
            items.append(it)
        out[meta["pub"]] = {"src": meta["src"], "added": meta["added"], "items": items}
    body = ["{", '  "note": ' + json.dumps("كتب الدور اللي مالهاش أسعار منشورة (بيتولد من tools/build_pub_books.py، ماتعدّلهوش بإيدك)", ensure_ascii=False) + ",", '  "pubs": {']
    ps = list(out.items())
    for k, (name, v) in enumerate(ps):
        body.append(f'    {json.dumps(name, ensure_ascii=False)}: {{"src": {json.dumps(v["src"], ensure_ascii=False)}, "added": "{v["added"]}", "items": [')
        body.append(",\n".join("      " + json.dumps(i, ensure_ascii=False) for i in v["items"]))
        body.append("    ]}" + ("," if k < len(ps) - 1 else ""))
    body += ["  }", "}"]
    open(OUT, "w", encoding="utf-8").write("\n".join(body) + "\n")
    print({n: len(v["items"]) for n, v in out.items()})
if __name__ == "__main__": main()
