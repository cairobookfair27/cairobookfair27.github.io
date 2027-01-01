#!/usr/bin/env python3
"""يقسّم data/books.json لملف صغير لكل متجر + فهرس، عشان الموقع مايحمّلش 9 ميجا أول ما يفتح.
الناتج: data/books-index.json (المتاجر والعملات وعدد الكتب) و data/books/<متجر>.json
بيتشغل بعد السحب في نفس الـworkflow. data/books.json نفسه مابيتعدلش."""
import json, os, re, sys

SRC = sys.argv[1] if len(sys.argv) > 1 else "data/books.json"
OUT = os.path.dirname(SRC) or "."
d = json.load(open(SRC, encoding="utf-8"))
books_all = d.get("books", [])
# الموقع أصلًا بيتجاهل أي كتاب من غير سعر صالح، فمفيش داعي نحمّله للزوار
# الكتب اللي ليها سعر صالح، ومعاها الكتب اللي السحب سجّلها من غير سعر (p = null) من صفحة كتاب صريحة:
# الموقع بيعرضها «السعر غير متاح، اتأكد من الجناح». الكتاب النافد (st: false) بيفضل بسعره الأخير.
def _ok(b):
    if b.get("p") == 0: b["p"] = None                          # سعر صفر = السعر مش منشور
    p = b.get("p")
    return bool(b.get("t")) and ((p is None and bool(b.get("u"))) or (isinstance(p, (int, float)) and 0 < p <= 200000))
books = [b for b in books_all if _ok(b)]
# منتجات مش كتب (اشتراكات، بازل بعدد قطع، أجندات، أدوات مكتبية بماركتها): nonbook.py، في ملفات الموقع بس
try:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import nonbook
    _nb = len(books); books = [b for b in books if not nonbook.not_book(b.get("t"), b.get("u"))]
    print(f"nonbook: شلنا {_nb - len(books)} منتج مش كتاب")
except Exception as e:
    print("nonbook: skipped:", e)
# التكرار الحقيقي (نفس الصفحة بلغتين، أو المتجر كاتب المنتج مرتين بنفس السعر): dedupe.py، في ملفات الموقع بس
try:
    import dedupe
    books, _gone = dedupe.dedupe(books)
    print(f"dedupe: شلنا {sum(_gone.values())} نسخة مكررة", dict(sorted(_gone.items(), key=lambda x: -x[1])[:6]))
except Exception as e:
    print("dedupe: skipped:", e)
# المؤلف الناقص من المصادر الموثوقة (fill_authors.py)، في ملفات الموقع بس
try:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import fill_authors
    books = [dict(b) for b in books]
    _n0 = sum(1 for b in books if b.get("a"))
    _st = fill_authors.fill(books, d.get("stores"))
    print(f"authors: {_n0} -> {sum(1 for b in books if b.get('a'))}", dict(_st))
except Exception as e:                                     # لو حصل أي خطأ، الملفات تطلع زي الأول
    print("authors: fill skipped:", e)
def slim(b):
    """بيشيل الحقول الفاضية أو الافتراضية عشان الملفات تبقى أخف (الموقع بيفترض: عملة EGP، متوفر، من غير خصم)."""
    b = dict(b)
    for k, dv in (("o", None), ("a", ""), ("pub", ""), ("st", True), ("c", "EGP"), ("m", None), ("p", None)):
        if k in b and (b[k] == dv or b[k] is None): del b[k]
    if b.get("f") and F0 and b["f"] <= F0: del b["f"]           # f قبل/يوم بداية التسجيل مالوش معنى (كل الكتب القديمة)، فبنوفّر حجمه
    if not b.get("fair"): b.pop("fair", None)
    return b
F0 = str(d.get("f0") or "")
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
        json.dump([slim(b) for b in lst], f, ensure_ascii=False, separators=(",", ":"))
for fn in os.listdir(os.path.join(OUT, "books")):          # شيل ملفات متاجر اتشالت
    if fn.endswith(".json") and fn not in keep:
        os.remove(os.path.join(OUT, "books", fn))
idx = {k: v for k, v in d.items() if k != "books"}
idx["counts"] = {s: len(l) for s, l in by.items()}
with open(os.path.join(OUT, "books-index.json"), "w", encoding="utf-8") as f:
    json.dump(idx, f, ensure_ascii=False, separators=(",", ":"))
print(f"split: {len(books)} books ({sum(1 for b in books if b.get('p') is None)} من غير سعر، {sum(1 for b in books if b.get('st') is False)} نافد، {len(books_all) - len(books)} اتشالوا) -> {len(by)} stores")

# فهرس خفيف للبحث التلقائي (عناوين ومؤلفين فقط) عشان الاقتراحات تشتغل من غير تحميل كل الأسعار
seen, au = {}, {}
for b in books:
    t = re.sub(r"\(.*?\)|\[.*?\]", "", str(b["t"])).strip()
    if t and t.lower() not in seen: seen[t.lower()] = t[:90]
    a = str(b.get("a") or "").strip()
    if a: au[a] = au.get(a, 0) + 1
with open(os.path.join(OUT, "search-titles.json"), "w", encoding="utf-8") as f:
    json.dump({"t": list(seen.values()), "a": [[a, n] for a, n in au.items() if len(a) <= 60]}, f, ensure_ascii=False, separators=(",", ":"))
print(f"search-titles: {len(seen)} عنوان، {len(au)} مؤلف")
