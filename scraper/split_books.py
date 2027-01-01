#!/usr/bin/env python3
"""يقسّم data/books.json لملف صغير لكل متجر + فهرس، عشان الموقع مايحمّلش 9 ميجا أول ما يفتح.
الناتج: data/books-index.json (المتاجر والعملات وعدد الكتب) و data/books/<متجر>.json
بيتشغل بعد السحب في نفس الـworkflow. data/books.json نفسه مابيتعدلش."""
import books_fmt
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
# المتاجر اللي عملتها ثابتة ومعروفة (force_currency في stores.json): العملة بتتطبق على كل كتبها، حتى اللي اتسحبت قبل الإعداد
# (زي ديير: الموقع بيعرض «EGP 270,00» والسحب القديم كان مسجّلها دولار، فالسعر بقى ~14 ألف جنيه)
try:
    _S = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "stores.json"), encoding="utf-8"))
    _FC = {s["id"]: s["currency"] for s in _S if s.get("force_currency") and s.get("currency")}
    _nfc = 0
    for i, b in enumerate(books):
        c = _FC.get(b.get("s"))
        if c and (b.get("c") or "EGP") != c: books[i] = dict(b, c=c); _nfc += 1
    print(f"force_currency: صلّحنا عملة {_nfc} كتاب")
except Exception as e:
    print("force_currency: skipped:", e)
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
# أسعار غلط واضحة (طلب عمر بعد «أنا يوسف» عند ديير): السعر بيتشال والموقع بيكتب «السعر غير متاح، اتأكد من الجناح»
#  (أ) نفس العنوان عند متاجر تانية، والسعر هنا (بالجنيه) 8 أضعاف متوسطهم أو أكتر وفوق 2000 جنيه
#  (ب) السعر فوق 5000 جنيه و20 ضعف متوسط أسعار المتجر نفسه، والعنوان مش مكتوب فيه صراحةً إنه مجموعة
#      (عدد مجلدات/أجزاء/كتب، أو 1-12، أو Box/Set/Collection). «الجزء الثاني» أو «موسوعة» لوحدهم مش مجموعة.
try:
    import statistics
    _FX = {"USD": 54.2, "SAR": 14.45, "AED": 14.76, "QAR": 14.89, "KWD": 176.5, "JOD": 76.4, "OMR": 140.8, "BHD": 143.8, "TRY": 1.2, "LYD": 9.8, "GBP": 68.5, "EUR": 58.5, "INR": 0.63}
    _FX.update(d.get("rates") or {})
    _egp = lambda b: b["p"] * (1 if (b.get("c") or "EGP") in ("EGP", "LE") else _FX.get(b.get("c"), 1))
    def _k(t):
        t = re.sub(r"\(.*?\)|\[.*?\]", "", str(t)); t = re.sub("[إأآا]", "ا", t); t = t.replace("ى", "ي").replace("ة", "ه")
        return " ".join(re.sub(r"[^\w\s]", " ", t).split())
    _SET = re.compile(r"\d+\s*[-–]?\s*(?:مجلد|مجلدات|جزء|أجزاء|اجزاء|كتب|كتاب|قصة|قصص|عدد|books?|book\s+pack|stories|volumes?|vols?)|\d+\s*[-–/:]\s*\d+|الأعداد|الاعداد|"
                      r"(?:ثلاث|أربع|اربع|خمس|ست|سبع|ثماني|ثمان|تسع|عشر)[ةه]?\s+(?:مجلدات|أجزاء|اجزاء|كتب)|مجلدين|جزئين|جزأين|"
                      r"\bbox\b|box-?set|\bset\b|collection|\bpack\b|volumes|طقم|مجموعة كاملة|الأعمال الكاملة|الاعمال الكاملة|كامل[اةه]?\b", re.I)
    _byk, _bys = {}, {}
    for b in books:
        if isinstance(b.get("p"), (int, float)) and b["p"] > 0:
            _byk.setdefault(_k(b["t"]), []).append(b); _bys.setdefault(b.get("s"), []).append(_egp(b))
    _med = {s: statistics.median(v) for s, v in _bys.items()}
    _bad = 0
    for i, b in enumerate(books):
        if not (isinstance(b.get("p"), (int, float)) and b["p"] > 0): continue
        e, kk = _egp(b), _k(b["t"])
        oth = [_egp(x) for x in _byk.get(kk, []) if x.get("s") != b.get("s")]
        _set = bool(_SET.search(str(b["t"])))
        a = len(kk) >= 6 and oth and e > 2000 and e >= 8 * statistics.median(oth) and not _set
        bb = e > 5000 and e > 20 * _med.get(b.get("s"), e) and not _set
        if a or bb:
            books[i] = dict(b, p=None); books[i].pop("o", None); _bad += 1
    print(f"prices: شلنا {_bad} سعر غلط واضح")
except Exception as e:
    print("prices: check skipped:", e)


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
_BASE = {str(x.get("id")): x.get("base", "") for x in (d.get("stores") or []) if isinstance(x, dict)}
keep = set()
for s, lst in by.items():
    keep.add(s + ".json")
    with open(os.path.join(OUT, "books", s + ".json"), "w", encoding="utf-8") as f:   # الشكل الجديد (الإصدار ٢): scraper/books_fmt.py
        json.dump(books_fmt.encode(s, _BASE.get(s, ""), [slim(b) for b in lst]), f, ensure_ascii=False, separators=(",", ":"))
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
