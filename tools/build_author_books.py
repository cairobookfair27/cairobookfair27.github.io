#!/usr/bin/env python3
"""يبني data/author-books.json (قايمة كتب كل كاتب) من اللي اتجمع في tools/authors_src/found.jsonl وabjjad.jsonl.

كل سطر في found.jsonl وabjjad.jsonl: {"a": اسم الكاتب زي ما هو في المتاجر, "src": "abjjad"|"goodreads"|"web",
  "url": صفحة المصدر, "books": [عناوين], "added": تاريخ, "by": "claude" (المهمة المجدولة) أو "actions" (سكريبت أبجد)}.
المهمة المجدولة بتكتب سطر حتى لو مالقيتش حاجة ("books": [])، علشان الكاتب يخرج من قايمة الانتظار.
بيكتبه مصدرين: المهمة المجدولة (بحث الويب + قراية صفحة الكاتب على أبجد)، وscraper/abjjad_authors.py في GitHub Actions.

القايمة بتتاخد بس لو فيها كتاب واحد على الأقل موجود في متجر وعليه اسم الكاتب ده (علشان لو فيه كاتبين بنفس الاسم،
زي «علاء عبد الحميد» صاحب «فرد أمن»، مانخلطش بينهم). fill_authors.py بيستخدم الملف ده لكتب المتاجر اللي من غير مؤلف.
وكمان بيحدّث tools/authors_src/queue.json: الكتّاب اللي لسه مادورناش عليهم، الأكتر كتبًا الأول.
تشغيل: python tools/build_author_books.py"""
import json, os, re, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scraper"))
import fill_authors as F

SRC = os.path.join(ROOT, "tools/authors_src")


def load_books():
    """كتب المتاجر زي ما الموقع بيشوفها (بعد تكميل المؤلف من المصادر التانية)."""
    d = json.load(open(os.path.join(ROOT, "data/books.json"), encoding="utf-8"))
    bs = [dict(b) for b in d.get("books", []) if isinstance(b.get("p"), (int, float)) and b["p"] > 0 and b.get("t")]
    F.fill(bs, d.get("stores"), use_author_books=False)
    return bs


def main():
    books = load_books()
    by_author = defaultdict(set)                  # مفتاح الاسم ← مفاتيح عناوين كتبه في المتاجر
    count = defaultdict(int); disp = {}
    for b in books:
        if b.get("a"):
            k = F.akey(b["a"]); by_author[k].update(F.tkeys(b["t"])); count[k] += 1; disp.setdefault(k, b["a"])
    rows = []
    for fn in ("found.jsonl", "abjjad.jsonl"):       # found: المهمة المجدولة، abjjad: سكريبت أبجد في Actions
        p = os.path.join(SRC, fn)
        if os.path.exists(p): rows += [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()]
    merged = defaultdict(lambda: {"books": set(), "src": set()})
    done = set()
    for r in rows:
        k = F.akey(r.get("a", ""))
        if r.get("by") == "claude": done.add(k)       # قايمة الانتظار بتاعة المهمة المجدولة (سكريبت أبجد ليه سجله في abjjad_state.json)
        if not k or not r.get("books"): continue
        keys = {kk for t in r["books"] for kk in F.tkeys(t)}
        if not (keys & by_author.get(k, set())):  # مفيش ولا كتاب مشترك مع كتب الكاتب ده في المتاجر: ممكن يكون كاتب تاني بنفس الاسم
            continue
        m = merged[k]; m["books"].update(str(t).strip() for t in r["books"] if str(t).strip()); m["src"].add(r.get("url", ""))
    out = {disp.get(k, k): {"books": sorted(v["books"]), "src": sorted(x for x in v["src"] if x)} for k, v in sorted(merged.items())}
    with open(os.path.join(ROOT, "data/author-books.json"), "w", encoding="utf-8") as f:
        f.write('{"note": "قوايم كتب الكتّاب من أبجد وجودريدز (من بحث الويب وصفحة الكاتب على أبجد). بيتولد من tools/build_author_books.py، ماتعدّلهوش بإيدك.",\n"authors": {\n')
        f.write(",\n".join(json.dumps(a, ensure_ascii=False) + ": " + json.dumps(v, ensure_ascii=False) for a, v in out.items()))
        f.write("\n}}\n")
    # قايمة الانتظار: الكتّاب العرب اللي لسه مادورناش عليهم، الأكتر كتبًا الأول
    q = [disp[k] for k in sorted(count, key=lambda k: (-count[k], k))
         if k not in done and F.AR_RX.search(disp[k]) and not F.BAD_AU.search(disp[k]) and len(k.split()) >= 2]
    with open(os.path.join(SRC, "queue.json"), "w", encoding="utf-8") as f:
        json.dump({"note": "الكتّاب اللي لسه مادورناش على قايمة كتبهم، الأكتر كتبًا على الموقع الأول. بيتولد من tools/build_author_books.py.", "q": q}, f, ensure_ascii=False, indent=0)
    # كام كتاب من غير مؤلف هيتربط
    test = [dict(b) for b in json.load(open(os.path.join(ROOT, "data/books.json"), encoding="utf-8"))["books"] if b.get("t")]
    n0 = sum(1 for b in test if b.get("a")); F.fill(test, None)
    print(f"{len(rows)} سطر ← {len(out)} كاتب ليهم قايمة ({sum(len(v['books']) for v in out.values())} عنوان)، "
          f"والكتب اللي ليها مؤلف {n0} ← {sum(1 for b in test if b.get('a'))}. فاضل في الانتظار {len(q)} كاتب")


if __name__ == "__main__":
    main()
