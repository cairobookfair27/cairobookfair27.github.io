#!/usr/bin/env python3
"""«اشتريته بكام؟»: بيضيف الردود اللي اتراجعت من شيت جوجل فورمز لـ data/reader-prices.json.
    python tools/reader_prices.py <ملف الردود.csv> <أرقام الصفوف اللي اتوافق عليها...>
أرقام الصفوف بتبدأ من 1 = أول رد تحت العناوين. الأعمدة بتتعرف من كلمة في عنوانها:
كود → k، الكتاب → t، المؤلف → a، الدار → pub، السعر/دفعت → p، تاريخ الشراء → d (عمود «الطابع الزمني/Timestamp» بيتساب).
الدار لازم تطابق اسمها في data/publishers.json بالظبط، والسعر من 1 لـ 20000 جنيه. المكرر (نفس الكتاب والدار والسعر والتاريخ) بيتساب."""
import csv, datetime, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "reader-prices.json")
COLS = [("k", ("كود",)), ("t", ("الكتاب", "العنوان")), ("a", ("المؤلف",)), ("pub", ("الدار",)), ("p", ("السعر", "دفعت")), ("d", ("تاريخ الشراء", "التاريخ"))]
AR = str.maketrans("٠١٢٣٤٥٦٧٨٩٫", "0123456789.")


def colmap(head):
    m = {}
    for i, h in enumerate(head):
        if re.search(r"timestamp|الطابع", h, re.I): continue
        for f, keys in COLS:
            if f not in m and any(k in h for k in keys): m[f] = i; break
    miss = [f for f, _ in COLS if f not in m and f != "a"]
    if miss: sys.exit(f"مالقيتش أعمدة: {miss} في {head}")
    return m


def main():
    if len(sys.argv) < 3: sys.exit(__doc__)
    rows = list(csv.reader(open(sys.argv[1], encoding="utf-8-sig")))
    m, data = colmap(rows[0]), rows[1:]
    fair = {p["name"] for p in json.load(open(os.path.join(ROOT, "data", "publishers.json"), encoding="utf-8")) if not p.get("zone")}
    doc = json.load(open(OUT, encoding="utf-8"))
    seen = {(x["k"], x["pub"], x["p"], x["d"]) for x in doc["r"]}
    added = 0
    for n in map(int, sys.argv[2:]):
        r = data[n - 1]; g = lambda f: r[m[f]].strip() if f in m and m[f] < len(r) else ""
        try: p = float(g("p").translate(AR).replace(",", ""))
        except ValueError: print(f"صف {n}: السعر مش رقم ({g('p')})، اتساب"); continue
        p = int(p) if p == int(p) else round(p, 2)
        d = g("d")
        try: d = datetime.date.fromisoformat(d).isoformat()
        except ValueError: print(f"صف {n}: التاريخ غلط ({d})، اتساب"); continue
        x = {"k": g("k"), "t": g("t"), "pub": g("pub"), "p": p, "d": d}
        if g("a"): x["a"] = g("a")
        if x["pub"] not in fair: print(f"صف {n}: الدار مش في المعرض بنفس الاسم ({x['pub']})، اتساب"); continue
        if not (1 <= p <= 20000) or not x["k"] or not x["t"] or re.search(r"[<>]", json.dumps(x, ensure_ascii=False)):
            print(f"صف {n}: بيانات مش سليمة، اتساب"); continue
        key = (x["k"], x["pub"], x["p"], x["d"])
        if key in seen: print(f"صف {n}: مكرر، اتساب"); continue
        seen.add(key); doc["r"].append(x); added += 1
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2); f.write("\n")
    print(f"اتضاف {added}، والإجمالي {len(doc['r'])}")


if __name__ == "__main__":
    main()
