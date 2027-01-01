#!/usr/bin/env python3
"""بيشيل التكرار الحقيقي من ملفات الموقع (split_books.py): نفس الكتاب في نفس المتجر اتسجل أكتر من مرة.
 1) نفس صفحة الكتاب بلغتين: /products/x و/en/products/x (زي مركز الأدب العربي وجامعة الإمام).
 2) المتجر نفسه كاتب المنتج مرتين: نفس العنوان ونفس السعر، والرابط بيفرق بـ -2 / -3 بس (زي مكتبة البحر الأحمر).
الكتاب بنفس العنوان بس بسعر تاني أو صفحة مختلفة (طبعة تانية، غلاف مقوّى) بيفضل زي ما هو.
بنسيب نسخة واحدة: اللي رابطها من غير /en/ ومن غير -رقم، ولو تساووا أول واحدة.
اختبار: python scraper/dedupe.py ← بيطبع عدد اللي هيتشال لكل متجر."""
import re
from urllib.parse import urlparse, unquote

LANG = re.compile(r"^/(?:en|ar|fr|eng|ara)(?=/)", re.I)
SUFFIX = re.compile(r"-\d{1,2}$")


def _words(x):
    x = re.sub(r"[\u064B-\u065F\u0640]", "", str(x or "")).translate(str.maketrans("أإآىة", "اااىه"))
    return {w for w in re.split(r"[^\w]+", x.lower()) if len(w) > 1}


def _core(u, title=""):
    p = urlparse(str(u or ""))
    path = LANG.sub("", unquote(p.path).rstrip("/"))
    slug = path.rsplit("/", 1)[-1]
    if _words(slug.replace("-", " ")) & _words(title):              # «-2» بيتشال بس لو الرابط نفسه بيقول نفس العنوان (مش «fear-3» وعنوانه اسم كاتب)
        path = SUFFIX.sub("", path)
    q = "&".join(sorted(x for x in p.query.split("&") if x and not x.lower().startswith(("lang=", "language=", "currency="))))
    q = re.sub(r"((?:product|p)=[^&]*?)-\d{1,2}(?=&|$)", r"\1", q)
    return (p.netloc.lower().replace("www.", ""), path, q)


def _rank(b):
    p = urlparse(str(b.get("u") or ""))
    path = unquote(p.path).rstrip("/")
    return (bool(LANG.match(path)), bool(SUFFIX.search(path) or re.search(r"-\d{1,2}(?=&|$)", p.query)), len(str(b.get("u") or "")))


def dedupe(books):
    """بترجع (الكتب من غير التكرار، عدد اللي اتشال لكل متجر)."""
    groups, order = {}, []
    for b in books:
        if not b.get("u"):                                     # من ملف يدوي من غير رابط: مانلمسوش
            order.append(("", id(b))); groups[("", id(b))] = [b]; continue
        k = (b.get("s"), re.sub(r"\s+", " ", str(b.get("t") or "")).strip().lower(), b.get("p"), _core(b["u"], b.get("t")))
        if k not in groups: groups[k] = []; order.append(k)
        groups[k].append(b)
    out, gone = [], {}
    for k in order:
        g = groups[k]
        keep = min(g, key=_rank) if len(g) > 1 else g[0]
        out.append(keep)
        if len(g) > 1: gone[keep.get("s")] = gone.get(keep.get("s"), 0) + len(g) - 1
    return out, gone


if __name__ == "__main__":
    import json, sys
    d = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "data/books.json", encoding="utf-8"))
    bs = [b for b in d["books"] if b.get("t")]
    out, gone = dedupe(bs)
    print(len(bs), "←", len(out), dict(sorted(gone.items(), key=lambda x: -x[1])))
