#!/usr/bin/env python3
"""يقسّم data/books.json لملف صغير لكل متجر + فهرس، عشان الموقع مايحمّلش 9 ميجا أول ما يفتح.
الناتج: data/books-index.json (المتاجر والعملات وعدد الكتب) و data/books/<متجر>.json
بيتشغل بعد السحب في نفس الـworkflow. data/books.json نفسه مابيتعدلش."""
import gzip, json, os, re, sys
from urllib.parse import urlparse

SRC = sys.argv[1] if len(sys.argv) > 1 else "data/books.json"
OUT = os.path.dirname(SRC) or "."
d = json.load(open(SRC, encoding="utf-8"))
books_all = d.get("books", [])
# الموقع أصلًا بيتجاهل أي كتاب من غير سعر صالح، فمفيش داعي نحمّله للزوار
books = [b for b in books_all if isinstance(b.get("p"), (int, float)) and 0 < b["p"] <= 200000 and b.get("t")]
def slim(b):
    """بيشيل الحقول الفاضية أو الافتراضية عشان الملفات تبقى أخف (الموقع بيفترض: عملة EGP، متوفر، من غير خصم)."""
    b = dict(b)
    for k, dv in (("o", None), ("a", ""), ("pub", ""), ("st", True), ("c", "EGP"), ("m", None)):
        if k in b and (b[k] == dv or b[k] is None): del b[k]
    return b
# ---- صور الغلاف (حقل i الاختياري) ----
# التكلفة: رابط الصورة بيزوّد حجم الملف جدًا (حوالي 90 بايت × 89 ألف كتاب). علشان ملفات المتاجر ماتكبرش أكتر من
# IMG_MAX_GROWTH (جزء من حجم الـgzip من غير صور): 1) لو الصورة على دومين المتجر نفسه بنخزّن المسار بس (بيبدأ بـ/)
# والموقع بيركّب الرابط من base المتجر، 2) بنسيب الصور لعدد محدود من الكتب في كل متجر (اللي عليها خصم الأول لأنها
# اللي بتظهر في صفحة الدار) والعدد بيتحدد بقياس الـgzip الفعلي.
IMG_MAX_GROWTH = 0.20
BASES = {}
for st in d.get("stores", []):
    try: h = (urlparse(st.get("base", "")).hostname or "").lower()
    except ValueError: h = ""
    if h: BASES[st.get("id")] = h
def short_img(sid, u):
    try: x = urlparse(u)
    except ValueError: return None
    h = (x.hostname or "").lower(); base = BASES.get(sid, "")
    if x.scheme != "https" or not h or len(u) > 300: return None
    if base and (h == base or h == "www." + base or "www." + h == base):
        return (x.path or "/") + ("?" + x.query if x.query else "") if (x.path or "/").startswith("/") and not x.path.startswith("//") else None
    return u                                                # CDN: بنسيب الرابط كامل، والموقع بيتحقق من الدومين
def gz(lst): return len(gzip.compress(json.dumps(lst, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), 6))
def with_images(sid, lst):
    """بيرجّع قائمة الكتب بعد تقصير/تحديد حقل i حسب ميزانية الحجم."""
    base_lst = [{k: v for k, v in slim(b).items() if k != "i"} for b in lst]
    cand = []
    for n, b in enumerate(lst):
        i = short_img(sid, b["i"]) if isinstance(b.get("i"), str) else None
        if i: cand.append((0 if b.get("o") and b["o"] > b["p"] else 1, n, i))
    if not cand: return base_lst, 0, 0, gz(base_lst)
    cand.sort(); g0 = gz(base_lst); limit = g0 * (1 + IMG_MAX_GROWTH)
    def build(k):
        out = [dict(b) for b in base_lst]
        for _, n, i in cand[:k]: out[n]["i"] = i
        return out
    full = build(len(cand))
    if gz(full) <= limit: return full, len(cand), len(cand), g0
    lo, hi = 0, len(cand)
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if gz(build(mid)) <= limit: lo = mid
        else: hi = mid - 1
    return build(lo), lo, len(cand), g0
by = {}
for b in books:
    s = str(b.get("s", ""))
    if re.fullmatch(r"[A-Za-z0-9_-]{1,60}", s):          # اسم ملف آمن بس
        by.setdefault(s, []).append(b)
os.makedirs(os.path.join(OUT, "books"), exist_ok=True)
keep = set()
for s, lst in by.items():
    keep.add(s + ".json")
    out_lst, kept, have, g0 = with_images(s, lst)
    if have: print(f"  صور {s}: {kept}/{have} كتاب (gzip من غير صور {g0} بايت)")
    with open(os.path.join(OUT, "books", s + ".json"), "w", encoding="utf-8") as f:
        json.dump(out_lst, f, ensure_ascii=False, separators=(",", ":"))
for fn in os.listdir(os.path.join(OUT, "books")):          # شيل ملفات متاجر اتشالت
    if fn.endswith(".json") and fn not in keep:
        os.remove(os.path.join(OUT, "books", fn))
idx = {k: v for k, v in d.items() if k != "books"}
idx["counts"] = {s: len(l) for s, l in by.items()}
with open(os.path.join(OUT, "books-index.json"), "w", encoding="utf-8") as f:
    json.dump(idx, f, ensure_ascii=False, separators=(",", ":"))
print(f"split: {len(books)} books ({len(books_all) - len(books)} من غير سعر اتشالوا) -> {len(by)} stores")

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
