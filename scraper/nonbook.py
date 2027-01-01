#!/usr/bin/env python3
"""منتجات مش كتب بتتشال من ملفات الموقع (split_books.py)، في كل المتاجر: اشتراكات (أبجد، اقرألي، اشتراك سنوي في
إصدارات دار)، وأدوات مكتبية بماركتها، وبازل بعدد قطع، وأجندات ونوت بوك بسنة أو مقاس، ولعب خشب.
الفلتر ضيّق عن قصد: كل قاعدة لازم تبقى مش ممكن تطابق عنوان كتاب حقيقي («The Time Machine» و«One Piece» و«Pen Control Workbook»
و«باقة» كتب دار العين وروايات مصرية بيفضلوا). الفلتر الواسع NONBOOK في scrape_books.py لسه للمتاجر المختلطة بس (mixed).
اختبار: python scraper/nonbook.py  ← بيطبع كل اللي هيتشال."""
import re

# دايمًا مش كتاب
HARD = re.compile(
    r"^\s*[إا]شتراك(?:\s|$)"                                        # «اشتراك أبجد سنوي» (مش «الاشتراك اللفظي في القرآن»)
    r"|[إا]شتراك\s+(?:سنوي|شهري|نصف\s+سنوي|ربع\s+سنوي|\d|[٠-٩]|سنة|شهر|ورقي|الكتروني|إلكتروني)"
    r"|(?:^|\s)أوديوهات(?:\s|$)|\bsubscription\b|\bmembership\b|gift\s*cards?|كارت\s+هدية|بطاقة\s+هدية|\be-?voucher\b"
    r"|\b(?:staedtler|faber[\s-]?castell|stabilo|pelikan|maped|rotring|pentel|uni-?ball|parker|sharpie)\b"
    r"|^\s*نوت\s*بوك(?:\s|$)|\bpencil\s+case\b|\bpen\s+set\b|(?:^|\s)بلانر(?:\s|$)|(?:^|\s)مادلية(?:\s|$)|(?:^|\s)طقم\s+الصلاة"
    r"|^\s*(?:حقيبة|شنطة)\s+(?:قماش|قماشية|كتف|ظهر)|\btote\s*bags?\b|^\s*كوب\s+(?:شفاف|سيراميك|حراري)|^\s*غلاف\s+كتاب\s+(?:قماش|جلد|أخضر|أحمر|أزرق|أسود|بني|بيج|\S+ي)\s*$"
    r"|^\s*(?:بوكمارك|فواصل\s+كتب|فاصل\s+كتب|فاصل\s+قراءة)(?:\s|$)|\b(?:planner|agenda|diary)\s+(?:20\d\d|a[3-6]\b)|\b(?:20\d\d|a[3-6])\s+(?:planner|agenda|diary)\b|\bplanner\s+20\d\d|\bagenda\s+20\d\d|\bhardcover\s+agenda\b",
    re.I)
# مش كتاب، إلا لو العنوان نفسه بيقول إنه كتاب («Usborne Book and Jigsaw» و«Skill Sharpeners» و«20 قطعة من اللباد - ورق مقوى»)
SOFT = re.compile(
    r"\d+\s*(?:×\s*\d+\s*)?(?:pcs|pieces?|قطعة|قطع)\b|\d+pc\b|\d+\s*pc\b(?=.*puzzle)|\bjigsaw\s+puzzles?\b|\bwooden\s+(?:puzzle|toys?)\b|\bpuzzle\s*bag\b"
    r"|^\s*puzzle\s*\d|\bpuzzle\s*[-_]?\s*\d+\s*(?:pcs|pieces)|\bplay[\s-]?set\b|\bsharpeners?\b|\berasers?\b"
    r"|^(?!the\s)(?!.*(?:'|’)s\s)[^:]{0,40}\bnotebook\s*$",                           # «One Piece Notebook» (مش «The Notebook» ولا «Director’s Notebook»)
    re.I)
BOOK_WORD = re.compile(r"\b(?:books?|bks|storybooks?|board\s+book|workbook|skill\s+sharpeners|klutz|atlas)\b|كتاب|كتب|ورق\s*م|غلاف|مجلد", re.I)


# تبرعات وإعلانات المتجر نفسه (ساعات بتيجي منتجات بسعر صفر): من الرابط أو العنوان
DONATE_URL = re.compile(r"donat|تبرع|%d8%aa%d8%a8%d8%b1%d8%b9", re.I)
NOTICE = re.compile(r"^\s*(?:تبرع|تبرّع)(?:\s|$)|^\s*رابط\s+دفع|^\s*كفالة\s+شاملة|^\s*ال?تسجيل\s+.{0,25}\bدورة\b|^\s*ONYX\b|متواجدون\s+في\s+الجناح|^\s*معرض\s+\S+.*\bللكتاب\b.*\d{4}", re.I)


def not_book(title, url=""):
    t = str(title or "")
    return bool(HARD.search(t) or NOTICE.search(t) or DONATE_URL.search(str(url or "")) or (SOFT.search(t) and not BOOK_WORD.search(t)))


if __name__ == "__main__":
    import json, collections, sys
    d = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "data/books.json", encoding="utf-8"))
    hits = [b for b in d["books"] if isinstance(b.get("p"), (int, float)) and b["p"] > 0 and not_book(b.get("t"))]
    for b in hits: print(f"{b['s']:22} | {b['t'][:80]} | {b['p']} {b.get('c') or ''}")
    print(len(hits), dict(collections.Counter(b["s"] for b in hits).most_common()))
