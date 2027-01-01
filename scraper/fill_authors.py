#!/usr/bin/env python3
"""بيكمّل اسم المؤلف للكتب اللي المتجر ماكتبهوش، عشان البحث باسم الكاتب يجيب كل كتبه من كل المتاجر.
بيشتغل جوه split_books.py على الملفات اللي الموقع بيقراها بس، وdata/books.json نفسه مابيتعدلش.

المصادر بالترتيب:
  1) data/manual/authors.json: كتب اتأكدنا من مؤلفها (بمصدر). بتغلب أي مصدر تاني، والعنوان لازم يطابق عنوان المتجر كله،
     ولو فيها "s" بتتطبق على المتجر ده بس.
  2) data/new-releases.json: إصدارات الدار، على متاجر الدار نفسها بس.
  3) نفس العنوان في متجر تاني كاتب المؤلف.
  4) data/awards.json: كتب الجوايز.
  4ب) data/author-books.json: قوايم كتب الكتّاب من أبجد وجودريدز (tools/build_author_books.py).
  5) tools/goodreads_src/candidates.jsonl: نتايج بحث جودريدز المحفوظة («العنوان by المؤلف» و«Author of العنوان»).
المصادر اللي بالعنوان بس (3-5) بتتاخد لو العنوان مميز (كلمتين و7 حروف على الأقل،
ومايبدأش بكلمة زي شرح/تفسير/ديوان)، وكل المصادر متفقة على كاتب واحد. ولو مختلفين، الكتاب بيفضل من غير مؤلف.
وكمان اسم الكاتب بيتوحّد (علاء عبدالحميد = علاء عبد الحميد) على أكتر كتابة مستخدمة في المتاجر."""
import json, os, re
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GENERIC = re.compile(r'^(شرح|مختصر|حاشيه|تفسير|ديوان|مجموعه|كتاب|قصص|حكايات|مذكرات|اعمال|الاعمال|تاريخ|معجم|قاموس|دليل|موسوعه|مقدمه|مدخل|اصول|مبادي|فقه|سيره|تحقيق|رساله|رسائل|سلسله|المجموعه|ملخص|الف ليله|اختبارات|تدريبات|كراسه|منهج|the complete|complete|a guide|guide|introduction|dictionary|history of|the history|the art of|stories|tales|collected|selected|poems)\b')
AR_RX = re.compile(r'[\u0600-\u06FF]')
# اسم ناشر أو جهة مش مؤلف (زي clean_author في scrape_books.py)
BAD_AU = re.compile(r'(?:^|\s)(?:ال)?(?:دار|مكتبة|مكتبات|للنشر|النشر|للطباعة|والتوزيع|مؤسسة|مركز|شركة|منشورات|مجموعة|مؤلفين|بدون\s+مؤلف|غير\s+معروف|مجهول|متنوع|روايات|سلسلة|وزارة|هيئة|جامعة)(?:\s|$)|publish|press\b|books?\b|\bpty\b|\bltd\b|\binc\b|\bteam\b|series\b|collection\b|various|unknown|anonymous|editors?\b|staff\b|https?:|www\.|\d{3,}', re.I)


def an(s):
    s = re.sub(r'[\u064B-\u065F\u0670\u0640]', '', str(s or ''))
    s = s.translate(str.maketrans('أإآٱىةؤئ', 'اااايهوي'))
    s = re.sub(r'[^\w\s]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip().lower()


def tkey(t):
    """مفتاح العنوان: من غير الأقواس ولا كلمة «رواية» في الأول."""
    t = re.sub(r'\(.*?\)|\[.*?\]', ' ', str(t or ''))
    return re.sub(r'^رواي[هة] ', '', an(t))


def tkeys(t):
    """العنوان كله، والجزء اللي قبل «:» أو « - » (العنوان من غير الفرعي)."""
    k = tkey(t); out = [k] if k else []
    m = re.split(r'\s*[:：]\s*|\s[-–]\s', re.sub(r'\(.*?\)|\[.*?\]', ' ', str(t or '')), maxsplit=1)
    if len(m) > 1:
        k2 = tkey(m[0])
        if k2 and k2 != k: out.append(k2)
    return out


def distinct(k):
    return len(k.split()) >= 2 and len(k) >= 7 and not GENERIC.match(k)


def akey(a):
    """مفتاح الاسم: «عبد ال…» و«أبو …» لازقين، ومن غير د./الدكتور."""
    s = an(a)
    s = re.sub(r'^(د|دكتور|الدكتور|الشيخ|dr)\s+', '', s)
    s = re.sub(r'\b(عبد|ابو) (?=\S)', r'\1', s)
    return s


def same_author(k1, k2):
    if k1 == k2: return True
    w1, w2 = set(k1.split()), set(k2.split())
    return len(w1 & w2) >= 2 and (w1 <= w2 or w2 <= w1)     # «نجيب محفوظ» و«نجيب محفوظ عبد العزيز»


def _load(p, dv):
    try:
        with open(os.path.join(ROOT, p), encoding='utf-8') as f:
            return json.load(f) if p.endswith('.json') else [json.loads(l) for l in f if l.strip()]
    except (OSError, ValueError):
        return dv


def _byauth(rt):
    m = re.search(r'\sby\s+(.*)$', rt)
    return m.group(1).replace('…', '').strip() if m else ''


def _tmain(rt):
    return re.sub(r'\s+by\s+.*$', '', rt).replace('…', '').strip()


# دور تاني غير التأليف مكتوب في خانة المؤلف: بنشيل من أول «ترجمة/تحقيق/…» لآخر الاسم، ولو الاسم بادئ بيه يبقى مفيش مؤلف
ROLE_RX = re.compile(r"(?:\s*[-–—_،,|/(]\s*|\s+|_)(?:ب?ترجم(?:ة|ه)|تعريب|تحقيق|تقديم|مراجعة|تدقيق|إعداد|اعداد|رسوم|translated)(?=[\s:_\-،,.)]|$).*$", re.I)
ROLE_START = re.compile(r"^\s*(?:ب?ترجم(?:ة|ه)|تعريب|تحقيق|تقديم|مراجعة|تدقيق|إعداد|اعداد|رسوم)(?:\s|[:_-]|$)")
def strip_roles(a):
    a = str(a or '').strip()
    if ROLE_START.match(a): return ''
    return ROLE_RX.sub('', a).strip(' -–—_:،,')

def fill(books, stores=None, use_author_books=True):
    """بيعدّل books في مكانها (الحقل "a") ويرجّع إحصائية."""
    stores = stores or []
    st_pubs = {s.get('id'): {an(p) for p in (s.get('publishers') or [])} for s in stores}
    # أكتر كتابة للاسم في المتاجر = اللي هيظهر
    disp = defaultdict(Counter)
    for b in books:
        if b.get('a'): disp[akey(b['a'])][str(b['a']).strip()] += 1

    def show(a):
        """من الكتابات المستخدمة: اللي من غير لقب (د./الشيخ) الأول، وبعدين الأكتر، وبعدين اللي فيها همزات."""
        k = akey(a); c = disp.get(k)
        if not c: return str(a).strip()
        return max(c, key=lambda n: (not re.match(r'^\s*(د\s*\.|دكتور|الدكتور|الشيخ|dr\b)', n, re.I), c[n], len(re.findall('[أإآى]', n)), sum(ch.isupper() for ch in n), n))

    scoped = {}                          # (متجر، عنوان) ← مؤلف
    title = defaultdict(dict)            # عنوان ← {مفتاح الاسم: الاسم}

    def add(t, a, src_store=None):
        a = str(a or '').strip()
        if not a or not (2 <= len(a) <= 80) or BAD_AU.search(a): return
        for k in tkeys(t):
            if src_store: scoped.setdefault((src_store, k), a)
            elif distinct(k) and (AR_RX.search(a) or not AR_RX.search(k)):   # اسم لاتيني لكتاب عربي مانحطوش
                title[k].setdefault(akey(a), a)

    manual = {}                          # (متجر أو ""، العنوان كله) ← مؤلف: بيغلب أي مصدر تاني
    man = _load('data/manual/authors.json', {})
    for x in man.get('books', []) if isinstance(man, dict) else []:
        a = str(x.get('a') or '').strip(); k = tkey(x.get('t'))
        if a and k: manual.setdefault((x.get('s') or '', k), a)
    ab = defaultdict(dict)               # قوايم كتب الكتّاب (data/author-books.json): عنوان ← {مفتاح الاسم: الاسم}
    if use_author_books:
        for a, v in ((_load('data/author-books.json', {}) or {}).get('authors') or {}).items():
            for t in v.get('books') or []:
                for k in tkeys(t):
                    if distinct(k): ab[k].setdefault(akey(a), a)
    rel = _load('data/new-releases.json', {})
    for pub, v in (rel.get('pubs') or {}).items() if isinstance(rel, dict) else []:
        sids = [s for s, ps in st_pubs.items() if an(pub) in ps]
        for it in v.get('items', []):
            for s in sids: add(it.get('t'), it.get('a'), s)
    for b in books:
        if b.get('a'): add(b['t'], b['a'])
    aw = _load('data/awards.json', {})
    for it in aw.get('items', []) if isinstance(aw, dict) else []:
        add(it.get('t'), it.get('a'))
    for r in _load('tools/goodreads_src/candidates.jsonl', []):
        if r.get('a'): add(r.get('t'), r['a'])
        # نتايج البحث بتجيب كتب تانية مالهاش علاقة بالعنوان اللي اتدوّر عليه (بحث «رأيت يوسف» جاب «أنا يوسف» لأيمن العتوم،
        # واتحط غلط على «أنا يوسف» لآية سمير عند ديير). النتيجة اللي عنوانها كلمتين أو أقل (عناوين بتتكرر بين كتب مختلفة)
        # بناخدها بس لو هي نفس العنوان اللي اتدوّر عليه، والعناوين الأطول بناخدها زي الأول
        qk = set(tkeys(r.get('t')))
        short = lambda t: len(tkey(t).split()) <= 2
        for x in r.get('books') or []:
            rt = str(x.get('title', ''))
            if qk and short(_tmain(rt)) and not (set(tkeys(_tmain(rt))) & qk): continue
            add(_tmain(rt), _byauth(rt))
        for x in r.get('authors') or []:
            m = re.match(r'^(.*?)\s*\((?:Author|Editor) of (.+)\)\s*$', str(x.get('title', '')))
            if m and (not qk or not short(m.group(2)) or set(tkeys(m.group(2))) & qk): add(m.group(2), m.group(1))

    def resolve(k):
        names = title.get(k)
        if not names: return ''
        ks = list(names)
        base = max(ks, key=lambda z: (sum(disp.get(z, Counter()).values()), len(z)))
        if all(same_author(base, z) for z in ks): return names[base]
        return ''

    st = Counter()
    for b in books:
        if b.get('a'):                                   # «فلوبير - ترجمة: نجيب محفوظ» ← «فلوبير»، و«تحقيق فلان» مش مؤلف
            c = strip_roles(b['a'])
            if c != b['a']: b['a'] = c; st['roles'] += 1
        if b.get('a') and (len(akey(b['a'])) < 2 or BAD_AU.search(str(b['a']))):   # «-» أو «بدون مؤلف» مكان المؤلف
            b['a'] = ''; st['junk'] += 1
        if b.get('a'):
            n = show(b['a'])
            if n != b['a']: b['a'] = n; st['unified'] += 1
            continue
        s = b.get('s'); k0 = tkey(b.get('t'))
        a = manual.get((s, k0)) or manual.get(('', k0)) or ''
        if a: st['manual'] += 1
        for k in ([] if a else tkeys(b.get('t'))):
            a = scoped.get((s, k)) or ''
            if a: st['store'] += 1; break
        if not a:
            for k in tkeys(b.get('t')):
                c = ab.get(k)
                if c and all(same_author(list(c)[0], z) for z in c): a = list(c.values())[0]; st['author_books'] += 1; break
        if not a:
            for k in tkeys(b.get('t')):
                a = resolve(k)
                if a: st['title'] += 1; break
        if a: b['a'] = show(a)
    return st


if __name__ == '__main__':
    import sys
    d = json.load(open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data/books.json'), encoding='utf-8'))
    bs = d.get('books', []); before = sum(1 for b in bs if b.get('a'))
    s = fill(bs, d.get('stores'))
    print(f"المؤلف: {before} ← {sum(1 for b in bs if b.get('a'))} من {len(bs)} كتاب", dict(s))
