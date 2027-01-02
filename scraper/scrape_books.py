#!/usr/bin/env python3
"""
جامع أسعار الكتب لدليل معرض القاهرة للكتاب 2027
--------------------------------------------------
يزور مواقع المتاجر المكتوبة في stores.json ويجمع: اسم الكتاب، المؤلف، السعر،
السعر قبل الخصم، التوفر، ورابط الشراء. ويكتب النتيجة في books.json
اللي ترفعه في صفحة «الأسعار» في الموقع.

التشغيل:
    pip install requests beautifulsoup4
    python scrape_books.py                 # كل المتاجر
    python scrape_books.py --only diwan    # متجر واحد
    python scrape_books.py --max 3000      # أقصى عدد كتب لكل متجر (الافتراضي 2000)

طريقة العمل لكل متجر (بالترتيب، وأول طريقة تنجح هي المستخدمة):
  1) Shopify:      /products.json
  2) WooCommerce:  /wp-json/wc/store/v1/products
  3) Sitemap:      sitemap.xml ← صفحات المنتجات ← بيانات JSON-LD (Product) أو og:price
  4) صفحات القوائم: روابط "start" في stores.json ← روابط الكتب ← نفس قراءة الصفحة

السكربت مهذب: طلب واحد كل ثانية تقريبًا لكل موقع، ويحترم robots.txt.
"""
import argparse, html as _html, json, re, sys, time, urllib.robotparser, zlib
from urllib.parse import urljoin, urlparse, unquote, quote
from xml.etree import ElementTree as ET

try:
    import requests
    from bs4 import BeautifulSoup
except ImportError:
    sys.exit("ثبّت المكتبات الأول:  pip install requests beautifulsoup4")

POP = {}         # ترتيب الكتب الأكثر مبيعًا في كل متجر (لو المتجر بيقدّمه)
NEW = {}         # ترتيب أحدث الإصدارات في كل متجر
RATES = {}       # جنيه لكل وحدة عملة
STATE = {}       # مكان ما وقفنا في كل متجر، عشان كل تشغيل يكمّل من بعد اللي قبله
STORE_HOST = {}  # دومين كل متجر، عشان نرفض أي رابط كتاب بيروح موقع تاني
SAFE_RX = re.compile(r"[\x00-\x1f\x7f<>]")
FORCE_CUR = set()   # متاجر عملتها ثابتة ومعروفة، فبنتجاهل العملة اللي بتظهر في الصفحة
STORE_CUR = {}   # عملة المتجر لو معروفة (من stores.json أو من المتجر نفسه)
UA = "Mozilla/5.0 (compatible; CIBF2027-PriceGuide/1.0; personal non-commercial)"
DELAY = 1.0
import threading
from collections import Counter
_tl = threading.local()
class _S:
    """جلسة لكل خيط، عشان المتاجر تشتغل في نفس الوقت من غير ما تتلخبط."""
    def get(self, *a, **k):
        if not hasattr(_tl, "s"):
            _tl.s = requests.Session(); _tl.s.headers.update({"User-Agent": UA, "Accept-Language": "ar,en;q=0.8", "Accept-Encoding": "gzip, deflate"})   # من غير br: requests مش بتفكّه
        return _tl.s.get(*a, **k)
S = _S()


_LOCK = threading.Lock() if 'threading' in globals() else None
def log(*a):
    buf = getattr(_tl, "buf", None) if '_tl' in globals() else None
    if buf is not None: buf.append(" ".join(str(x) for x in a)); return
    print(*a, file=sys.stderr, flush=True)


class Polite:
    def __init__(self, base):
        self.last = 0; self.bad = {}; self.diag = {}; self.sitemaps = []
        self.rp = urllib.robotparser.RobotFileParser()
        try:
            r = S.get(urljoin(base, "/robots.txt"), timeout=20)
            if r.status_code == 200:
                self.rp.parse(r.text.splitlines())
                self.sitemaps = [u.strip() for u in (self.rp.site_maps() or []) if u and u.strip()]   # سطور «Sitemap:» في robots.txt
            elif r.status_code >= 500: self.rp.disallow_all = True; log(f"   robots.txt رجع {r.status_code}")
            else: self.rp = None          # زي جوجل: لو robots.txt مش موجود يبقى مفيش قيود
        except requests.RequestException:
            self.rp = None

    def get(self, url, **kw):
        if self.rp and not self.rp.can_fetch(UA, url):
            self._note("ممنوع في robots.txt"); return None
        wait = DELAY - (time.time() - self.last)
        if wait > 0: time.sleep(wait)
        self.last = time.time()
        try:
            r = S.get(url, timeout=25, **kw)
            if r.status_code != 200: self._note(f"HTTP {r.status_code}")
            if (r.encoding or "").lower() in ("iso-8859-1", "latin-1", ""): r.encoding = "utf-8"
            return r if r.status_code == 200 else None
        except requests.RequestException as e:
            self._note(type(e).__name__); log("   خطأ:", url, str(e)[:160]); return None

    def _note(self, why):
        self.bad[why] = self.bad.get(why, 0) + 1

    def summary(self):
        return "، ".join(f"{k}×{v}" for k, v in self.bad.items())


def num(x):
    if x is None: return None
    if isinstance(x, (int, float)): return float(x)
    s = str(x).translate(str.maketrans("٠١٢٣٤٥٦٧٨٩٫٬", "0123456789.,"))
    m = re.search(r"\d[\d,]*(?:\.\d+)?", s)
    if not m: return None
    e = re.match(r"(\d{1,3}(?:\.\d{3})+|\d+),(\d{2})(?![\d,])", s[m.start():])   # فاصلة عشرية («$ 10,00» = 10، مش 1000؛ و«1.250,00» = 1250)
    if e: return float(e.group(1).replace(".", "") + "." + e.group(2))
    return float(m.group(0).replace(",", ""))


CUR = [("EGP", r"ج\.?\s?م|جني[هة]|EGP|\bL\.?E\b|E£"), ("SAR", r"ر\.?\s?س|ريال سعودي|SAR"), ("AED", r"د\.?\s?إ|درهم|AED"),
       ("KWD", r"د\.?\s?ك|دينار كويتي|KWD"), ("QAR", r"ر\.?\s?ق|ريال قطري|QAR"), ("JOD", r"دينار أردني|JOD|JD\b"),
       ("GBP", r"£|GBP"), ("EUR", r"€|EUR"), ("INR", r"₹|INR|Rs\.?"), ("USD", r"\$|USD|دولار")]


def cur_of(text):
    t = str(text or "")
    for code, rx in CUR:
        if re.search(rx, t): return code
    return None


def rec(store, title, url, price, old=None, author="", publisher="", stock=None, img="", cur=None, catalog=False):
    """سجل كتاب. catalog=True: المصدر بيقول صراحةً إنها صفحة كتاب/منتج (JSON-LD Product/Book، أو og:type كتاب أو منتج،
    أو API المتجر نفسه)، فبنسجّله حتى لو مالوش سعر («السعر غير متاح»). من غير catalog: لازم سعر.
    والكتاب النافد (stock=False) بيتسجّل كمان بـst: false، والموقع بيكتب جنبه «غير متوفر حاليًا»."""
    if not title or not url: return None
    try: price = float(price) if price not in (None, "") else None
    except (ValueError, TypeError): price = None
    if price is not None and price <= 0: price = None                   # سعر صفر = السعر مش منشور
    if price is None and not catalog: return None
    # حماية من بيانات متسمّمة: الرابط لازم يكون على دومين المتجر، والسعر والنصوص جوه حدود منطقية
    try:
        u = urlparse(str(url)); host = (u.hostname or "").lower()
        if u.scheme not in ("http", "https") or not host: return None
        base = STORE_HOST.get(store)
        if base and not (host == base or host.endswith("." + base) or base.endswith("." + host)): return None
    except (ValueError, TypeError): return None
    if price is not None and not (0 < price <= 200000): return None
    title = SAFE_RX.sub(" ", str(title)).strip()[:300]; author = SAFE_RX.sub(" ", str(author or "")).strip()[:150]
    publisher = SAFE_RX.sub(" ", str(publisher or "")).strip()[:150]
    if not title: return None
    try: old = float(old) if old and price and float(old) > price else None
    except (ValueError, TypeError): old = None
    return {"t": title.strip(), "a": (author or "").strip(), "pub": (publisher or "").strip(),
            "s": store, "p": round(price, 2) if price else None, "o": round(old, 2) if old else None,
            "st": stock, "u": url, "c": (STORE_CUR.get(store) if store in FORCE_CUR else None) or cur or STORE_CUR.get(store)}


# ---------- المؤلف (من البيانات اللي بنجيبها أصلًا، من غير طلبات زيادة) ----------
AU_LABEL = r"(?:اسم\s+ال?مؤل[ّ]?فة?|ال?مؤل[ّ]?فة?|المؤلفون|تأليف|تاليف|ال?كاتبة?|بقلم|authors?|written\s+by|المؤلف)"
AU_TAG = re.compile(r"^\s*" + AU_LABEL + r"\s*[:：_|\-–]\s*(.{2,120}?)\s*$", re.I)            # وسم زي «تأليف: جورج أريون» أو author:Name
AU_TXT = re.compile(r"(?<![\w\u0600-\u06FF])(?<!عن )(?<!عن ال)" + AU_LABEL + r"\s*[:：]\s*([^\n\r|]{2,120})", re.I)   # «اسم المؤلف : أحمد مراد» في الوصف
AU_STOP = re.compile(r"\s*(?:[|؛;•]|\s[-–]\s|(?<!\w)(?:ال)?(?:مترجم|ترجمة|تعريب|الناشر|دار النشر|الرسوم|رسوم|رسم|تحقيق|مراجعة|تقديم|عدد الصفحات|الصفحات|سنة النشر|الطبعة|ISBN|Publisher|Translat\w*|Illustrat\w*|Pages)(?!\w)\s*[:：]?).*$", re.I)
AU_BAD = re.compile(r"(?:^|\s)(?:ال)?(?:دار|مكتبة|مكتبات|للنشر|النشر|للطباعة|والتوزيع|مؤسسة|مركز|شركة|منشورات|مجموعة\s+مؤلفين|مؤلفين|المؤلفون|الرسامين|الرسامون|الفعاليات|غير\s+معروف|متنوع|متنوعة|روايات|سلسلة|قصص)(?:\s|$)|publish|press\b|books?\b|\bteam\b|series\b|collection\b|various|unknown|my store|\bltd\b|\binc\b|https?:|www\.", re.I)
AU_ATTR = re.compile(r"author|writer|mualef|moalef|muallif|almualif|al-?mo?allif|كاتب|مؤلف|تأليف|%d9%85%d8%a4%d9%84%d9%81|%d9%83%d8%a7%d8%aa%d8%a8|%d8%aa%d8%a3%d9%84%d9%8a%d9%81", re.I)
AU_NOT = re.compile(r"translat|ترجم|مترجم|illustrat|رسوم|رسام|publisher|ناشر|نشر|%d8%aa%d8%b1%d8%ac%d9%85", re.I)


def _nm(s):
    return re.sub(r"[\s\u0640\u064B-\u0652()\-_.،,]+", " ", str(s or "")).strip().lower().replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ة", "ه").replace("ى", "ي")


def clean_author(a, st=None):
    """اسم مؤلف نظيف، أو "" لو شكله اسم ناشر أو قسم أو مترجم."""
    a = SAFE_RX.sub(" ", BeautifulSoup(str(a or ""), "html.parser").get_text(" ") if "<" in str(a or "") else str(a or ""))
    a = re.sub(r":::\d+$", "", a)                                  # Goodword: «Saniyasnain Khan:::100001»
    a = AU_STOP.sub("", a).strip(" \t:：.،,-–\u200f\u200e")
    a = re.sub(r"\s+", " ", a)
    if not (2 <= len(a) <= 80) or len(a.split()) > 8 or AU_BAD.search(a) or not re.search(r"[A-Za-z\u0600-\u06FF]", a): return ""
    if re.search(r"\d{3,}", a): return ""
    if st:
        n = _nm(a)
        for x in [st.get("name", "")] + list(st.get("publishers") or []):
            y = _nm(re.sub(r"\(.*?\)", "", x))
            if y and (n == y or n in y or y in n): return ""
    return a


def author_from_tags(tags, st=None):
    if isinstance(tags, str): tags = tags.split(",")
    for t in tags or []:
        t = t.get("name", "") if isinstance(t, dict) else str(t)
        m = AU_TAG.match(t)
        if m and not AU_NOT.search(t.split(m.group(1))[0]):
            a = clean_author(m.group(1), st)
            if a: return a
    return ""


def author_from_text(html, st=None):
    if not html: return ""
    txt = BeautifulSoup(str(html), "html.parser").get_text("\n") if "<" in str(html) else str(html)
    for m in AU_TXT.finditer(txt):
        a = clean_author(m.group(1), st)
        if a: return a
    return ""


def shopify_author(p, st):
    """المؤلف في Shopify: وسم صريح (author:/تأليف:)، وبعدين «المؤلف:» في الوصف، وبعدين vendor بس لو المتجر بيستخدمه للمؤلف (vendor_author في stores.json)."""
    a = author_from_tags(p.get("tags"), st) or author_from_text(p.get("body_html"), st)
    if not a and st.get("vendor_author"): a = clean_author(p.get("vendor"), st)
    return a


def woo_author(p, st):
    """المؤلف في WooCommerce Store API: خاصية (pa_author/المؤلف/الكاتب)، وبعدين وسم «تأليف: …»، وبعدين «المؤلف:» في الوصف المختصر."""
    for at in p.get("attributes") or []:
        key = f"{at.get('name', '')} {at.get('taxonomy', '')}"
        if AU_ATTR.search(key) and not AU_NOT.search(key):
            names = [clean_author(t.get("name", ""), st) for t in (at.get("terms") or []) if isinstance(t, dict)]
            names = [n for n in names if n]
            if names: return "، ".join(dict.fromkeys(names))[:150]
    return author_from_tags(p.get("tags"), st) or author_from_text(p.get("short_description"), st) or author_from_text(p.get("description"), st)


def author_in_page(soup, st):
    """صفحة الكتاب: خانة مكتوب جنبها «المؤلف» أو «تأليف» (جدول أو قايمة)، قريب من عنوان الكتاب بس
    (علشان مانخدش مؤلف كتاب مقترح تحت الصفحة)."""
    h1 = soup.find("h1")
    if h1 is None: return ""
    for el in h1.find_all_next(["th", "td", "dt", "span", "label", "strong", "b", "li", "div", "p"], limit=400):
        if el.find(["div", "li", "p", "table", "ul"]): continue
        t = el.get_text(" ", strip=True)
        if not t or len(t) > 100: continue
        if re.fullmatch(AU_LABEL + r"\s*[:：]?", t, re.I):
            nxt = el.find_next_sibling()
            if nxt is not None:
                a = clean_author(nxt.get_text(" ", strip=True), st)
                if a: return a[:150]
        elif AU_TXT.search(t):
            a = author_from_text(t, st)
            if a: return a[:150]
    return ""


def author_hint(st, items, kind):
    """لو أول صفحة مفيهاش ولا مؤلف: سطر في السجل فيه شكل أول منتجين (الوسوم والـvendor وبداية الوصف)،
    علشان نعرف المؤلف مكتوب فين في المتجر ده ونضيف قاعدته. من البيانات اللي اتجابت أصلًا، من غير أي طلب زيادة."""
    if not items or st["id"] in AU_HINTED: return
    AU_HINTED.add(st["id"])
    for p in items[:2]:
        if kind == "shopify":
            f = {"tags": p.get("tags"), "vendor": p.get("vendor"), "type": p.get("product_type"), "desc": p.get("body_html")}
        else:
            f = {"attrs": [a.get("name") for a in p.get("attributes") or []], "tags": [t.get("name") for t in p.get("tags") or [] if isinstance(t, dict)],
                 "desc": p.get("short_description") or p.get("description")}
        d = f.get("desc") or ""
        f["desc"] = re.sub(r"\s+", " ", BeautifulSoup(str(d), "html.parser").get_text(" ") if "<" in str(d) else str(d)).strip()[:220]
        log("   تشخيص المؤلف (مفيش مؤلف في أول صفحة): " + str(p.get("name") or p.get("title") or "")[:60] + " ← " + json.dumps(f, ensure_ascii=False)[:500])


AU_HINTED = set()


# ---------- 1) Shopify ----------
def shopify(st, http, mx):
    out, seen = [], set()
    first = True
    sst = STATE.setdefault(st["id"], {}); start = int(sst.get("page") or 1)
    page = start - 1
    while True:
        page += 1
        if time.time() - http.t0 > BUDGET: sst["page"] = page; log("   وقت المتجر خلص، هنكمّل من هنا المرة الجاية"); break
        r = http.get(urljoin(st["base"], f"/products.json?limit=250&page={page}"))
        if not r: sst["page"] = 1; sst["full"] = time.time(); break
        try: items = r.json().get("products", [])
        except ValueError: break
        if not items:
            sst["page"] = 1; sst["full"] = time.time()                                       # خلّصنا المتجر كله، المرة الجاية نبدأ من الأول
            if start > 1 and not out: start = 1; page = 0; continue
            break
        if first:
            first = False
            m = http.get(urljoin(st["base"], "/meta.json"))
            try: STORE_CUR.setdefault(st["id"], (m.json() or {}).get("currency")) if m else None
            except ValueError: pass
        new = 0
        for p in items:
            vs = p.get("variants") or [{}]
            v = next((x for x in vs if x.get("available")), vs[0])         # أول نسخة متاحة (لو الأولى نفدت والتانية موجودة الكتاب متوفر)
            x = rec(st["id"], p.get("title"), urljoin(st["base"], "/products/" + p.get("handle", "")),
                    num(v.get("price")), num(v.get("compare_at_price")), shopify_author(p, st), p.get("vendor", ""), v.get("available"), catalog=True)
            if x and x["u"] not in seen: seen.add(x["u"]); out.append(x); new += 1
        if not new: sst["page"] = 1; sst["full"] = time.time(); break
        if not any(x.get("a") for x in out): author_hint(st, items, "shopify")
        log(f"   Shopify صفحة {page}: {len(out)}")
        if len(out) >= mx: sst["page"] = page + 1; break
    return out


# ---------- 2) WooCommerce Store API ----------
# متاجر مختلطة (زي ديوان بتبيع قرطاسية وألعاب وكتب): بنسيب الكتب بس
NONBOOK = re.compile(r"\b(pens?|pencils?|ballpoint|rollerball|gel ink|markers?|highlighters?|erasers?|sharpeners?|envelopes?|tote bags?|backpacks?|mugs?|puzzles?|jigsaw|lego|toys?|stickers?|coasters?|candles?|lamps?|staplers?|scissors|glue|crayons?|craft kit|board game|playing cards?|pouch|pencil case|keychain|magnets?|mousepad|rulers?|folders?|binders?|tarot|oracle|stationery|gsm|lined|dotted|greeting cards?|bag|sketchbook|gift box|year gift|gift voucher|voucher|card game|sticky notes?|wet wipes|wipes|pcs|pdq|wind[- ]?up|inflatable|jenga|tower game|monitor|journal(?:ing)? notes?|journaling|sheets?|bubble|labubu plush|plush|figure|figurine|stamp|stamps|slime|clay|playdough|beads|bracelet|necklace|earrings?|socks?|t-?shirt|hoodie|cap|umbrella|bottle|lunch box|water bottle|pillow|blanket|poster|frame|clock|calendar|hat|scarf|gloves|ages? \d+\+?|\d+\+ ages?|playset|p\/b car|alloy|to do 20\d\d|bookmark|machine|console|drawing board|rolling|wired|projection|robotic|flying catcher|\bcars?\b|trucks?|balls?\b)\b|\(\s*(?=[A-Z0-9\/-]*[-A-Z])[A-Z0-9\/-]*\d[A-Z0-9\/-]*\s*\)|\d+\s*[x×*]\s*\d+\s*(cm|mm)|\bpieces?\b|\b(diary|planner|agenda|notebook|journal)\b.*\b(20\d\d|a[3-6]|\d+\s*pages?|hardcover|softcover|cm)\b|\b(20\d\d|a[3-6])\b.*\b(diary|planner|agenda|notebook|journal)\b", re.I)


def wapi(st, rest):
    """رابط الـStore API. rest_route في stores.json: موقع ووردبريس من غير permalinks (زي مكتبة آدم: ?product=22023)،
    فـ/wp-json/ بترجع 404 والـAPI بيتفتح من index.php?rest_route=/wc/store/v1/…"""
    if st.get("rest_route"):
        path, _, q = rest.partition("?")
        return urljoin(st["base"], "/index.php?rest_route=" + path[len("/wp-json"):] + ("&" + q if q else ""))
    return urljoin(st["base"], rest)


def wq(st):
    """تصنيف واحد نطلبه من الـ Store API (زي ديوان: «Arabic Books»)، علشان الحد اللي المتجر حاطه (أول 2000 منتج) يبقى كله كتب عربية.
    ده مش بيعدّي حد المتجر: نفس عدد الصفحات المسموح، بس بنختار القسم."""
    c = st.get("woo_category")
    return f"&category={c}" if c else ""


WOO_CATS = {}   # تصنيفات كل متجر ووكومرس اللي اتجابت في التشغيلة دي


def woo_book_cats(st, http):
    """أرقام تصنيف «الكتب» وكل التصنيفات اللي تحته (من الـ Store API) علشان نسيب الكتب بس في المتاجر المختلطة."""
    slug = st.get("books_cat")
    if not slug: return None
    cats = {}
    for page in range(1, 30):
        r = http.get(wapi(st, f"/wp-json/wc/store/v1/products/categories?per_page=100&page={page}"))
        if not r: break
        try: items = r.json()
        except ValueError: break
        if not isinstance(items, list) or not items: break
        for c in items: cats[c.get("id")] = c
        if len(items) < 100: break
    if cats: WOO_CATS[st["id"]] = cats                          # بنستخدمها تاني في كشف قسم المعرض من غير طلبات زيادة
    keep = {i for i, c in cats.items() if str(c.get("slug", "")).lower() == slug.lower() or str(c.get("name", "")).strip().lower() == slug.lower()}
    if not keep: log(f"   مالقيتش تصنيف «{slug}»، هنفلتر بالاسم"); return None
    grow = True
    while grow:
        grow = False
        for i, c in cats.items():
            if i not in keep and c.get("parent") in keep: keep.add(i); grow = True
    log(f"   تصنيفات الكتب: {len(keep)} من {len(cats)}")
    return keep


def woo(st, http, mx):
    out, seen = [], set()
    keep = woo_book_cats(st, http); seen_all = set(); skipped = 0
    sst = STATE.setdefault(st["id"], {}); start = int(sst.get("page") or 1)
    page = start - 1
    while True:
        page += 1
        if time.time() - http.t0 > BUDGET: sst["page"] = page; log("   وقت المتجر خلص، هنكمّل من هنا المرة الجاية"); break
        r = http.get(wapi(st, f"/wp-json/wc/store/v1/products?per_page=100&page={page}" + wq(st)))
        if not r:
            sst["page"] = 1; sst["full"] = time.time()
            if start > 1 and not out: start = 1; page = 0; continue
            break
        try: items = r.json()
        except ValueError: break
        if not isinstance(items, list) or not items:
            sst["page"] = 1; sst["full"] = time.time()
            if start > 1 and not out: start = 1; page = 0; continue
            break
        new = 0
        for p in items:
            u0 = p.get("permalink")
            if u0 in seen_all: continue
            seen_all.add(u0); new += 1                       # بنعد كل منتج جديد (حتى لو مش كتاب) علشان الصفحات متقفلش بدري
            pr = p.get("prices") or {}
            minor = int(pr.get("currency_minor_unit", 2) or 0)
            f = lambda v: (int(v) / (10 ** minor)) if v not in (None, "") else None
            name = BeautifulSoup(p.get("name", ""), "html.parser").get_text()
            if keep is not None:
                if not ({c.get("id") for c in (p.get("categories") or [])} & keep): skipped += 1; continue
            elif st.get("mixed") and NONBOOK.search(name) and not re.search(r"\b(books?|novel|stories|story|cookbook|handbook)\b", name, re.I): skipped += 1; continue
            x = rec(st["id"], name, p.get("permalink"), f(pr.get("price")), f(pr.get("regular_price")),
                    woo_author(p, st), "", p.get("is_in_stock"), cur=pr.get("currency_code"), catalog=True)
            if x and x["u"] not in seen: seen.add(x["u"]); out.append(x)
        if not new: sst["page"] = 1; sst["full"] = time.time(); break
        if out and not any(x.get("a") for x in out): author_hint(st, items, "woo")
        log(f"   WooCommerce صفحة {page}: {len(out)} كتاب" + (f" (اتخطّى {skipped} منتج مش كتاب)" if skipped else ""))
        if len(out) >= mx: sst["page"] = page + 1; break
    return out


# ---------- 3/4) صفحات المنتجات (JSON-LD / og) ----------
def parse_product(st, url, html):
    soup = BeautifulSoup(html, "html.parser")
    ld = None
    for tag in soup.find_all("script", type="application/ld+json"):
        try: data = json.loads(tag.string or "")
        except Exception: continue
        stack = data if isinstance(data, list) else [data]
        while stack:
            d = stack.pop()
            if isinstance(d, dict):
                if "@graph" in d: stack.extend(d["@graph"])
                typ = d.get("@type"); typ = typ if isinstance(typ, list) else [typ]
                if "Product" in typ or "Book" in typ:
                    off = d.get("offers") or {}
                    if not off:                                    # Book أحيانًا بيحط العرض جوه workExample
                        we = d.get("workExample"); we = we[0] if isinstance(we, list) and we else we
                        if isinstance(we, dict): off = we.get("offers") or {}
                    if isinstance(off, list): off = off[0] if off else {}
                    if not isinstance(off, dict): off = {}
                    if off.get("@type") == "AggregateOffer": price = num(off.get("lowPrice"))
                    else: price = num(off.get("price"))
                    au = d.get("author") or ""
                    if isinstance(au, list): au = "، ".join(a.get("name", "") if isinstance(a, dict) else str(a) for a in au)
                    elif isinstance(au, dict): au = au.get("name", "")
                    br = d.get("brand") or d.get("publisher") or ""
                    if isinstance(br, dict): br = br.get("name", "")
                    av = str(off.get("availability", ""))
                    stock = None if not av else ("InStock" in av or "PreOrder" in av)
                    if stock is False: OUT_PAGES.add(url)                 # للسجل بس: الصفحة اتشالت علشان الكتاب نفد
                    if price: return rec(st["id"], d.get("name"), url, price, salla_old(html, off), au or author_in_page(soup, st), br, stock, cur=off.get("priceCurrency"))
                    if stock is False:                                      # نافد ومن غير سعر: بيتسجّل «غير متوفر»
                        return rec(st["id"], d.get("name"), url, None, None, au or author_in_page(soup, st), br, False, cur=off.get("priceCurrency"), catalog=True)
                    ld = ld or (d.get("name"), au, br)                # JSON-LD من غير سعر (زي الربيع): نكمّل ندوّر على السعر في الصفحة
    # ld_only: المتجر بيكتب سعر الكتاب في JSON-LD دايمًا، فلو مفيش سعر هناك (زي بيت الكتب: 0 للكتاب «غير متاح»)
    # مانكمّلش ندوّر في الصفحة، لأن أول سعر تحت العنوان بيبقى سعر كتاب تاني من «كتب مشابهة». بيتسجّل «السعر غير متاح».
    if st.get("ld_only") and ld and isinstance(ld[0], str) and ld[0].strip():
        box = soup.select_one(st.get("ld_box") or ".single-product-details")          # بيانات الكتاب نفسه (من غير «كتب مشابهة»)
        out = False if box and re.search(r"غير متاحة?|أعلمني عند توفر", box.get_text(" ")) else None   # «غير متاح» = نافد («غير متوفر حاليًا»)
        x = rec(st["id"], ld[0], url, None, None, ld[1] or author_in_page(soup, st), ld[2], out, catalog=True)
        if x: CATALOG_PAGES.add(url)
        return x
    # بديل: بيانات JSON جوه الصفحة (مواقع Next.js / Nuxt وغيرها)
    x = dokuzsoft_product(st, url, soup) if st.get("platform") == "dokuzsoft" else None   # منصة Dokuzsoft التركية (زي الدار الشامية)
    if x: return x
    x = json_in_scripts(st, url, soup)
    if x:
        if not x["a"]: x["a"] = author_in_page(soup, st)[:150]
        return x
    # بديل: وسوم og / product
    g = lambda p: (soup.find("meta", attrs={"property": p}) or {}).get("content")
    price = num(g("product:price:amount") or g("og:price:amount"))
    old = box = None; box_out = False
    if not price:
        ip = soup.find(attrs={"itemprop": "price"})
        if ip: price = num(ip.get("content") or ip.get_text())
    tsel = st.get("title_sel")                                     # عنوان الكتاب مش في h1 (زي دار الآداب: h2): السعر بيتقري كنص بعده على طول، من غير تخمين الـclass أو «السعر» وجنبها عنصر
    if not price and not tsel:
        box = price_box(soup, url, st)
        if box:
            ins, dl = box.find("ins") or box.select_one(".price-new"), box.find("del") or box.select_one(".price-old")   # price-new/price-old: OpenCart
            price = num((ins or box).get_text(" ")); old = num(dl.get_text(" ")) if dl else None
            h1b = soup.find("h1")
            nxt = [t.strip() for t in box.find_all_next(string=True, limit=30) if t.strip()]
            near = near_out(h1b, box) if h1b else bool(OUT_TXT.search(" ".join(nxt)) or any(OUT_WORD.match(t) for t in nxt))
            if price and near: box_out = True                          # مكتوب «غير متوفر» جنب السعر: بيتسجّل نافد («غير متوفر حاليًا»)
    if not price and not tsel:                                     # جدول فيه «السعر» وجنبه الرقم (زي دار الساقي)
        lab = soup.find(lambda t: t.name in ("th", "td", "dt", "span", "label", "strong", "b") and t.get_text(strip=True).rstrip(":：").strip() in ("السعر", "Price", "سعر الكتاب"))
        if lab:
            nxt = lab.find_next_sibling() or lab.find_next(["td", "th", "dd", "span"])
            if nxt: price = num(nxt.get_text(" ")); box = nxt
    h1 = (soup.select_one(tsel) if tsel else None) or soup.find("h1")
    from_text = False
    if not price and h1:                                           # آخر حل: أول سعر مكتوب بعملة بعد عنوان الكتاب (زي «315ج.م» أو «220EGP»)
        price, old, box = text_price(h1, CUR_WORD if tsel else CUR_TXT); from_text = bool(price)
        if price and near_out(h1, box):                                  # الكتاب مش متوفر (بنبص جنب السعر بس، مش الصفحة كلها)، ومن النص بس فمابناخدش الرقم ده
            OUT_TXT_PAGES.add(url)
            if ld and isinstance(ld[0], str) and ld[0].strip():           # بس الصفحة صفحة كتاب صريحة (JSON-LD): بيتسجّل نافد من غير سعر
                return rec(st["id"], ld[0], url, None, None, ld[1] or author_in_page(soup, st), ld[2], False, catalog=True)
            return None
    title = (ld[0] if ld and isinstance(ld[0], str) and ld[0].strip() else None) or g("og:title") or (h1.get_text(" ", strip=True) if h1 else "") or (soup.title.string if soup.title else "")
    if st.get("title_h1") and h1 and h1.get_text(strip=True): title = h1.get_text(" ", strip=True)   # og:title فيه اسم الموقع في الآخر (زي «… — وعد»)، فالعنوان من الـh1 (أو title_sel)
    if st.get("title_strip") and title: title = re.sub(st["title_strip"], "", str(title)).strip()   # اسم الموقع في آخر العنوان (زي «… | دار خطى»)
    cur = g("product:price:currency") or g("og:price:currency") or (cur_of(box.get_text(" ")) if box else None)
    au, br = (ld[1], ld[2]) if ld else ("", "")
    x = rec(st["id"], title, url, price, old, au or author_in_page(soup, st), br, False if box_out else None, cur=cur) if price else None
    if x and from_text: FROM_TEXT.add(url)
    if not x:                                                       # صفحة كتاب صريحة من غير سعر منشور: بتتسجّل «السعر غير متاح»
        ogt = str(g("og:type") or "").lower()
        if ld and isinstance(ld[0], str) and ld[0].strip():
            x = rec(st["id"], ld[0], url, None, None, au or author_in_page(soup, st), br, cur=cur, catalog=True)
        elif (ogt in ("product", "book", "books.book", "product.item") or ogt == "book detail") and title:   # «book detail»: المركز العربي للأبحاث (SharePoint)
            x = rec(st["id"], title, url, None, None, au or author_in_page(soup, st), br, cur=cur, catalog=True)
        if x: CATALOG_PAGES.add(url)
    return x


# صناديق أسعار مش بتاعة الكتاب نفسه: «كتب مشابهة»، والكتاب اللي قبله/بعده، والسلايدرز، والسلة، والقوايم الجانبية
NOT_OWN = re.compile(r"related|upsell|up-sells|cross-?sell|similar|recommend|pagination|(?<![a-z])(?:prev|next)(?![a-z])|owl-|carousel|slider|swiper|splide|slick|"
                     r"widget|sidebar|mini-?cart|recent|viewed", re.I)
PRICE_SEL = ".summary .price, .product-info .price, .product__price, .price-box, .product-price, [class*=price]"


def price_box(soup, url=None, st=None):
    """أول صندوق سعر بعد عنوان الكتاب (h1) ومش جوه «كتب مشابهة» أو «اللي قبله/بعده» أو سلايدر.
    (بيت الكتب: الكتاب «غير متاح» مالوش سعر، وأول سعر في الصفحة كان لكتاب في «كتب مشابهة»؛
    قنديل: أول سعر كان للكتاب اللي قبله في أسهم «السابق/القادم».)"""
    here = unquote(urlparse(url or "").path).rstrip("/")
    h1 = soup.find("h1")
    def other_book(p):                                             # كارت لكتاب تاني: فيه رابط صفحة كتاب غير الصفحة دي (زي «كتب أخرى للمؤلف» في الأنجلو)
        for a in p.find_all("a", href=True, limit=12):
            u = urljoin(url or "", a["href"]); pth = unquote(urlparse(u).path).rstrip("/")
            if not pth or pth == here or (url and not same_site(u, url)): continue
            if (st and st.get("link_rx") and is_link(st, u)) or (st and st.get("product_rx") and re.search(st["product_rx"], u)) or PRODUCT_HINT.search(pth):
                return True
        return False
    def own(el):
        for i, p in enumerate([el] + list(el.parents)):
            if p.name in ("body", "html", "[document]"): break
            tag = " ".join(p.get("class") or []) + " " + (p.get("id") or "")
            if NOT_OWN.search(tag) or p.name in ("nav", "aside"): return False
            if h1 is not None and (p is h1 or h1 in p.descendants): break   # وصلنا لجزء الكتاب نفسه (فيه العنوان)
            if i <= 6 and url and h1 is not None and other_book(p): return False   # من غير h1 مانعرفش فين جزء الكتاب، فبنكتفي بالـclass
        return True
    cands = [b for b in soup.select(PRICE_SEL) if own(b)]
    if not cands: return None
    if h1:
        after = [b for b in cands if h1 in b.find_all_previous("h1")]
        top = [b for b in after if not any(o is not b and o in b.parents for o in after) and num(b.get_text(" "))]
        if len(top) > 3: return None                                # صفحة قايمة (أسعار كتب كتير)، مش صفحة كتاب
        return after[0] if after else None
    return cands[0]


SALLA_RX = re.compile(r"cdn\.salla\.(?:sa|network)|cdn\.files\.salla\.network|<salla-")


def salla_old(html, off):
    """متاجر «سلة»: السعر قبل الخصم في JSON-LD جوه offers.priceSpecification بنوع StrikethroughPrice
    (زي دار أثر: price 10 والمشطوب 20). بيشتغل على صفحات سلة بس، وأي متجر تاني يفضل زي ما هو (None)."""
    if not SALLA_RX.search(html[:400000]): return None
    ps = off.get("priceSpecification")
    for s in (ps if isinstance(ps, list) else [ps]):
        if isinstance(s, dict) and "Strikethrough" in str(s.get("priceType", "")): return num(s.get("price"))
    return None


OUT_TXT = re.compile(r"غير متوفر|نفذت? الكمية|نفدت? الكمية|أخبرني عند التوفر|أعلمني عند توفر|Out of stock|Sold out", re.I)
OUT_WORD = re.compile(r"^(?:غير متاحة?|غير متاح حاليًا|غير متاح حاليا)$")   # «غير متاح» لوحدها بس (مش «الاسترجاع غير متاح…»)


def near_out(h1, box, after=12):
    """«غير متوفر» قريب من السعر؟ بنقرا النص من الـh1 لحد السعر و12 نص بعده بس،
    علشان كلمة زي دي في كتب مقترحة أو فروع تحت الصفحة ماتشيلش الكتاب كله."""
    left = None; parts = []
    for el in h1.find_all_next(string=True, limit=150):
        par = el.parent
        if par is None or par.name in ("script", "style", "option", "title"): continue
        t = el.strip()
        if t: parts.append(t)
        if left is None and box is not None and (par is box or box in par.parents or el in box.descendants): left = after
        elif left is not None:
            left -= 1
            if left <= 0: break
    return bool(OUT_TXT.search(" ".join(parts))) or any(OUT_WORD.match(t) for t in parts)
OUT_PAGES = set()   # روابط كتب اتشالت علشان مش متوفرة (علشان السجل يفرّق بين «نفد» و«مالقيناش سعر»)
CATALOG_PAGES = set()   # صفحات كتب اتسجلت من غير سعر («السعر غير متاح»)، للسجل بس
OUT_TXT_PAGES = set()   # كتب نافدة حسب نص الصفحة بس (من غير بيانات منظمة): بتتشال زي الأول
FROM_TEXT = set()   # روابط الكتب اللي سعرها جه من النص المكتوب (مش من بيانات منظمة)
PRICE_TXT = re.compile(r"^\s*[^\d٠-٩]{0,16}[\d٠-٩][\d٠-٩,]*(?:[.٫][\d٠-٩]+)?\s*[^\d٠-٩]{0,14}$")
_lat = lambda a: (r"(?<![A-Za-z])" if a[:1].isascii() and a[:1].isalpha() else "") + a + (r"(?![A-Za-z])" if a.rstrip("?.\\b")[-1:].isascii() and a.rstrip("?.\\b")[-1:].isalpha() else "")
CUR_TXT = re.compile("|".join(_lat(a) for _, rx in CUR for a in rx.split("|")) + r"|جنية", re.I)   # «جنية» غلطة إملائية منتشرة في المتاجر؛ الرموز اللاتيني لازم تبقى كلمة لوحدها (عشان rs في Authors ماتتحسبش روبية)


CUR_WORD = re.compile(r"(?<![\u0621-\u064A])(?:" + CUR_TXT.pattern + r")(?![\u0621-\u064A])", re.I)   # العملة كلمة لوحدها، عشان «رقم الإيداع: 978…» ماتتقريش ريال قطري (ر.ق). بتستخدم مع title_sel بس


def text_price(h1, cur_rx=CUR_TXT):
    """يدوّر بعد الـh1 على أول عنصر نصه سعر وعملة بس. لو قبله أو جنبه سعر مشطوب (del/s/strike) يبقى ده السعر القديم."""
    STRUCK = ("del", "s", "strike")
    old = None
    for el in h1.find_all_next(string=True, limit=150):
        t = el.strip(); par = el.parent
        if not t or len(t) > 30 or par is None or par.name in ("script", "style", "option", "title"): continue
        full = par.get_text(" ", strip=True); holder = par
        if not cur_rx.search(full) and par.parent is not None:      # الرقم والعملة في عنصرين جنب بعض: <span>315</span><span>ج.م</span>
            holder = par.parent; full = holder.get_text(" ", strip=True)
        if len(full) > 36 or not PRICE_TXT.match(full) or not cur_rx.search(full): continue
        v = num(full)
        if not v: continue
        if par.name in STRUCK or par.find_parent(list(STRUCK)) is not None:
            old = old or v; continue                               # السعر القديم، نكمّل للسعر الحالي
        return v, old, holder
    return None, None, None


MINOR = {"price_minor": 100, "sale_price_minor": 100, "price_cents": 100, "sale_price_cents": 100}
PRICE_KEYS = ("sale_price_minor", "price_minor", "sale_price_cents", "price_cents", "price", "sale_price", "final_price", "selling_price", "price_after_discount", "discount_price", "special_price")
OLD_KEYS = ("compare_price_minor", "regular_price", "old_price", "original_price", "price_before_discount", "compare_at_price", "list_price")
NAME_KEYS = ("name", "title", "name_ar", "title_ar", "book_name")


def json_in_scripts(st, url, soup):
    """يدوّر على أول عنصر فيه اسم وسعر في أي JSON جوه الصفحة."""
    slug = urlparse(url).path.rstrip("/").split("/")[-1]
    best = own = None
    for tag in soup.find_all("script"):
        txt = (tag.string or "").strip()
        if not txt or len(txt) > 3_000_000: continue
        if tag.get("id") != "__NEXT_DATA__" and not txt.startswith(("{", "[")): continue
        try: data = json.loads(txt)
        except Exception: continue
        stack = [data]
        while stack:
            d = stack.pop()
            if isinstance(d, list): stack.extend(d[:500]); continue
            if not isinstance(d, dict): continue
            name = next((d[k] for k in NAME_KEYS if isinstance(d.get(k), str) and d[k].strip()), None)
            if name and own is None and slug and d.get("slug") == slug and any(k in d for k in PRICE_KEYS):
                own = (name, d.get("is_available"), d.get("currency") if isinstance(d.get("currency"), str) else None)   # الكتاب نفسه (حتى لو سعره 0)
            pk = next((k for k in PRICE_KEYS if d.get(k) not in (None, "", 0) and not isinstance(d.get(k), (dict, list)) and num(d.get(k))), None)
            price = num(d[pk]) / MINOR.get(pk, 1) if pk else None
            if name and price:
                old = next((num(d[k]) / MINOR.get(k, 1) for k in OLD_KEYS if d.get(k) not in (None, "") and not isinstance(d.get(k), (dict, list))), None)
                if pk.startswith("sale_") and not old:
                    base = pk[5:]; old = num(d.get(base)) / MINOR.get(base, 1) if num(d.get(base)) else None
                score = 2 if slug and slug in json.dumps(d, ensure_ascii=False)[:5000] else 1
                au = d.get("author"); au = au.get("name", "") if isinstance(au, dict) else au if isinstance(au, str) else ""
                cur = d.get("currency") if isinstance(d.get("currency"), str) else None
                if not best or score > best[0]: best = (score, name, price, old, au, cur, d.get("is_available"))
                if score == 2: break
            stack.extend(v for v in d.values() if isinstance(v, (dict, list)))
        if best and best[0] == 2: break
    if own and not (best and best[0] == 2):                       # عنصر الكتاب نفسه (slug) سعره 0 أو فاضي: «السعر غير متاح»، مش سعر كتاب تاني
        return rec(st["id"], own[0], url, None, None, "", "", False if own[1] is False else None, cur=own[2], catalog=True)
    if best and best[0] < 2:                                       # الـslug مش في العنصر: ممكن يكون كتاب تاني في الصفحة («كتب مشابهة»، ويدجت جانبي)
        g = lambda p: (soup.find("meta", attrs={"property": p}) or {}).get("content") or ""
        h1 = soup.find("h1")
        page_t = " ".join([g("og:title"), h1.get_text(" ", strip=True) if h1 else "", soup.title.string if soup.title and soup.title.string else ""])
        nk = lambda t: re.sub(r"\W+", " ", str(t)).strip()
        if not nk(best[1]) or nk(best[1]) not in nk(page_t): return None   # بناخده بس لو اسمه هو عنوان الصفحة نفسها
    return rec(st["id"], best[1], url, best[2], best[3], best[4], "", best[6], cur=best[5]) if best else None


def clean_url(st, u):
    """رابط جاهز للطلب: «&amp;» الحرفية (لو الموقع كاتبها مرتين أو الرابط جاي من نص خام) بتبقى «&»،
    ولو المتجر محدد keep_params (زي OpenCart: route وproduct_id) بنسيب البارامترات دي بس،
    علشان نفس الكتاب مايتكررش بروابط مختلفة (path=60&product_id=… و path=61&product_id=…)."""
    u = str(u or "").strip()
    while "&amp;" in u: u = u.replace("&amp;", "&")
    u = u.split("#")[0]
    kp = st.get("keep_params")
    if kp:
        from urllib.parse import parse_qsl, urlencode, urlunparse
        p = urlparse(u); q = parse_qsl(p.query, keep_blank_values=True)
        if is_link(st, u):
            q = sorted((x for x in q if x[0] in kp), key=lambda x: kp.index(x[0]))
            u = urlunparse(p._replace(query=urlencode(q, safe="/")))
    return u


def is_link(st, u):
    """رابط كتاب؟ link_rx بيتطابق على المسار بس، إلا لو link_full (زي OpenCart: index.php?route=product/product&product_id=…)."""
    p = urlparse(u)
    if st.get("link_rx"): return bool(re.search(st["link_rx"], p.path + ("?" + p.query if p.query else "") if st.get("link_full") else p.path))
    return bool(PRODUCT_HINT.search(p.path))


DOKUZ_JS = re.compile(r"window\.(GENERATED_\w+)\s*=\s*")


def dokuzsoft_product(st, url, soup):
    """منصة Dokuzsoft (dokuzyazilim): الصفحة تطبيق JS، والبيانات في سكريبت فيه window.GENERATED_XXX = {...}.
    بنقرا الـJSON ده، وبناخد بس العنصر اللي الـslug بتاعه هو نفس آخر جزء في الرابط (علشان مانخدش كتاب مقترح)،
    والعملة من GENERATED_CURRENCIES (زي 365845 = TL)."""
    slug = unquote(urlparse(url).path.rstrip("/").split("/")[-1])
    if not slug: return None
    blobs, dec = {}, json.JSONDecoder()
    for tag in soup.find_all("script"):
        txt = tag.string or ""
        if "GENERATED_" not in txt or len(txt) > 5_000_000: continue
        for m in DOKUZ_JS.finditer(txt):
            try: blobs[m.group(1)], _ = dec.raw_decode(txt, m.end())
            except ValueError: continue
    if not blobs: return None
    curs = blobs.get("GENERATED_CURRENCIES"); curs = curs if isinstance(curs, list) else list(curs.values()) if isinstance(curs, dict) else []
    cmap = {c.get("id"): ("TRY" if str(c.get("iso_code") or c.get("code") or "").upper() in ("TL", "TRY") else str(c.get("iso_code") or c.get("code") or "").upper() or None) for c in curs if isinstance(c, dict)}
    opt = blobs.get("GENERATED_OPTIONS") if isinstance(blobs.get("GENERATED_OPTIONS"), dict) else {}
    sale_id, list_id = opt.get("sale_price"), opt.get("list_price")
    def own(d):                                                     # العنصر نفسه (أو ترجمته) الـslug بتاعه هو الرابط
        for t in [d] + [x for x in (d.get("translations") or []) if isinstance(x, dict)]:
            for k in ("slug", "url", "post_slug"):
                v = t.get(k)
                if isinstance(v, str) and v.strip("/") and (v.strip("/") == slug or v.rstrip("/").endswith("/" + slug)): return t
        return None
    def price_of(d):
        pk = next((k for k in PRICE_KEYS if d.get(k) not in (None, "", 0) and not isinstance(d.get(k), (dict, list)) and num(d.get(k))), None)
        if pk:
            old = next((num(d[k]) for k in OLD_KEYS if d.get(k) not in (None, "") and not isinstance(d.get(k), (dict, list))), None)
            return num(d[pk]) / MINOR.get(pk, 1), old, cmap.get(d.get("currency_id"))
        ps = d.get("prices"); ps = list(ps.values()) if isinstance(ps, dict) else ps if isinstance(ps, list) else []
        got = {}
        for e in ps:
            if not isinstance(e, dict): continue
            v = next((num(e[k]) for k in ("value", "price", "amount") if e.get(k) not in (None, "") and not isinstance(e.get(k), (dict, list))), None)
            if not v: continue
            ids = {e.get(k) for k in ("price_id", "field_id", "type_id", "option_id", "id")}
            kind = "sale" if sale_id in ids else "list" if list_id in ids else "other"
            got.setdefault(kind, (v, cmap.get(e.get("currency_id"))))
        sale, lst = got.get("sale"), got.get("list") or got.get("other")
        if sale: return sale[0], (lst[0] if lst else None), sale[1]
        if lst: return lst[0], None, lst[1]
        return None, None, None
    for name_, data in blobs.items():
        if name_ in ("GENERATED_CURRENCIES", "GENERATED_OPTIONS", "GENERATED_THEME", "GENERATED_PAGES"): continue
        stack = [data]
        while stack:
            d = stack.pop()
            if isinstance(d, list): stack.extend(d[:2000]); continue
            if not isinstance(d, dict): continue
            t = own(d)
            if t is not None:
                name = next((x[k] for x in (t, d) for k in NAME_KEYS if isinstance(x.get(k), str) and x[k].strip()), None)
                price, old, cur = price_of(d)
                if name and price: return rec(st["id"], name, url, price, old, "", "", None, cur=cur)
            stack.extend(v for v in d.values() if isinstance(v, (dict, list)))
    return None


IMG = re.compile(r"\.(jpe?g|png|webp|gif|svg|pdf|mp4|zip)$|/wp-content/uploads/", re.I)
PRODUCT_HINT = re.compile(r"/(product|products|book|books|item|p|product-page)/|/\d{3,}", re.I)   # product-page: متاجر Wix
# منصة سلة ("platform": "salla" في stores.json): صفحة المنتج شكلها /<slug>/p123 أو /-/p123 أو /ar/<slug>/p123،
# وفي sitemap المنتجات (sitemap-2...) بتيجي كرابط مختصر /ar/XzwKEz. صفحات /p/<اسم> («من نحن» والسياسات) و/category/ و/redirect/ مش منتجات.
SALLA_PROD = re.compile(r"/p\d{5,}/?$")
SALLA_SHORT = re.compile(r"^/(?:[a-z]{2}/)?(?!(?:offers|brands|blogs?|cart|search|login|wishlist|orders|profile|landing|pages|categories|products|reviews|faqs|contact|about)/?$)[A-Za-z0-9]{5,8}/?$", re.I)   # sitemap بس: كود من 5-8 حروف (زي /ar/XzwKEz أو /ar/zapzyx)، من غير صفحات سلة الثابتة
SALLA_TXT = re.compile(r"https?:(?:\\?/){2}[^\s\"'<>]+?/p\d{5,}(?![\d\w])")   # روابط منتجات جوه JSON-LD أو scripts (متاجر سلة الجديدة مفيهاش <a> للمنتجات)
# سلة بالـAPI («salla_api» في stores.json): متاجر سلة الجديدة صفحاتها مافيهاش الكتب، الصفحة بتجيبها بجافاسكريبت من api.salla.dev.
# بنطلب نفس الطلب اللي صفحة المتجر بتعمله في متصفح أي زائر، بهويتنا الحقيقية، وبنحترم robots.txt بتاع api.salla.dev، وطلب في الثانية.
# {"store": <رقم المتجر من twilight::init>, "source": "categories", "value": [<رقم القسم>]}
SALLA_API = "https://api.salla.dev/store/v1/products"
def salla_api_urls(sa, pages=1):
    vals = "&".join(f"source_value[]={v}" for v in sa.get("value", []))
    return [f"{SALLA_API}?source={sa.get('source', 'categories')}&{vals}&page={n}" for n in range(1, pages + 2)]
def salla_api_headers(sa, st):
    return {"Store-Identifier": str(sa["store"]), "Accept-Language": "ar", "Currency": st.get("currency", "SAR"), "Accept": "application/json"}
def is_salla(st): return st.get("platform") == "salla"


def same_site(url, base_url):
    """نفس شرط rec(): الرابط على دومين المتجر أو دومين فرعي منه."""
    try: h = (urlparse(url).hostname or "").lower(); b = (urlparse(base_url).hostname or "").lower()
    except ValueError: return False
    if b.startswith("www."): b = b[4:]
    return bool(h and b) and (h == b or h.endswith("." + b) or b.endswith("." + h))


SM_MAX = 20 * 1024 * 1024     # حد أقصى للـsitemap بعد فك الضغط (حماية من ملف ضغط ضخم)
SM_ENT = re.compile(r"&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)")
SM_LOC = re.compile(r"<((?:\w+:)?loc)\b[^>]*>\s*(?:<!\[CDATA\[)?\s*(.*?)\s*(?:\]\]>)?\s*</(?:\w+:)?loc>", re.I | re.S)


def sm_unzip(raw):
    """يفك gzip لو المحتوى مضغوط فعلًا (بنبص على أول بايتين، مش على الاسم ولا الـheader)."""
    if raw[:2] != b"\x1f\x8b": return raw
    try: return zlib.decompressobj(16 + zlib.MAX_WBITS).decompress(raw, SM_MAX)
    except zlib.error: return b""


def sm_text(raw):
    """نص XML نضيف: من غير BOM ولا أي حاجة قبل أول وسم، ومن غير سطر <?xml ...?> (علشان ET يقرا النص كما هو)."""
    enc = "utf-8"
    for bom, e in ((b"\xef\xbb\xbf", "utf-8-sig"), (b"\xff\xfe", "utf-16"), (b"\xfe\xff", "utf-16")):
        if raw.startswith(bom): enc = e; break
    else:
        m = re.search(rb"<\?xml[^>]*encoding=[\"']([\w.-]+)", raw[:500])
        if m: enc = m.group(1).decode("ascii", "ignore")
    try: t = raw.decode(enc, "replace")
    except LookupError: t = raw.decode("utf-8", "replace")
    t = t.lstrip("\ufeff")
    i = t.find("<?xml")
    if i >= 0:
        j = t.find("?>", i); t = t[j + 2:] if j > 0 else t[i:]
    else:
        i = min([j for j in (t.find("<urlset"), t.find("<sitemapindex")) if j >= 0] or [max(t.find("<"), 0)]); t = t[i:]
    return t.strip()


def sm_locs(raw):
    """روابط <loc> من الـsitemap: [(tag, url)]. السليم بيتقرا زي الأول بالظبط؛ البايظ بنصلّحه، ولو لسه بايظ بنرجع لـregex. None لو مفيش ولا رابط."""
    raw = sm_unzip(raw)
    if not raw: return None
    def pick(root): return [(e.tag, e.text.strip()) for e in root.iter() if isinstance(e.tag, str) and e.tag.endswith("loc") and e.text and e.text.strip()]
    try: return pick(ET.fromstring(raw))
    except ET.ParseError: pass
    t = sm_text(raw)
    try: return pick(ET.fromstring(SM_ENT.sub("&amp;", t)))
    except ET.ParseError:
        out = [(m.group(1), _html.unescape(m.group(2)).strip()) for m in SM_LOC.finditer(t)]          # image:loc بيفضل باسمه علشان نستبعده
        return [x for x in out if x[1]] or None


DOKUZ_HINT = re.compile(r"/(?:[a-z]{2}/)?(?:urun|product)/[^/]+/?$", re.I)   # Dokuzsoft: صفحة المنتج /urun/<slug> (وبالإنجليزي /product/<slug>)


def sitemap_urls(st, http, mx):
    if st.get("no_sitemap"): return []          # المتجر فيه كتب دور تانية: بنسحب من صفحات start/follow_rx بس (زي منشورات حياة)
    guess = [urljoin(st["base"], "/sitemap.xml"), urljoin(st["base"], "/sitemap_index.xml")]
    robots = getattr(http, "sitemaps", []) or []
    foreign = [u for u in robots if not same_site(u, st["base"])]
    if foreign: http.diag["sm_foreign"] = sorted({urlparse(u).hostname or u for u in foreign})[:3]
    queue = list(dict.fromkeys([u for u in robots if same_site(u, st["base"])][:3] + guess))   # اللي في robots.txt الأول (أول 3 بس علشان الوقت)، بعدين التخمين
    # «sitemaps» في stores.json: sitemap المتجر في مكان غير المعتاد (زي جرير: /sitemap_sa_ar.xml من robots.txt).
    # ومعاه product_rx بيبقى هو اختبار صفحة الكتاب بدل PRODUCT_HINT (روابط جرير /arabic-books-jrb123.html مفيهاش /product/ ولا /123).
    own = bool(st.get("sitemaps"))
    if own: queue = [urljoin(st["base"], u) for u in st["sitemaps"]]
    own_rx = re.compile(st["product_rx"]) if own and st.get("product_rx") else None
    seen, urls = set(), []
    while queue and len(urls) < mx:
        sm = queue.pop(0)
        if sm in seen: continue
        seen.add(sm)
        r = http.get(sm)
        if not r: continue
        locs = sm_locs(r.content)
        if locs is None: http.diag["sm_bad"] = http.diag.get("sm_bad", 0) + 1; continue
        http.diag["sm"] = http.diag.get("sm", 0) + 1
        for tag, u in locs:
            u = clean_url(st, u)                                     # لو الـsitemap كاتبها &amp;amp; بتفضل &amp; فبنصلّحها
            http.diag["locs"] = http.diag.get("locs", 0) + 1
            ex = http.diag.setdefault("ex", [])
            is_sm = re.search(r"\.xml(\.gz)?$", u, re.I)
            if len(ex) < 3 and not is_sm: ex.append(unquote(urlparse(u).path)[:60])
            if not same_site(u, st["base"]): continue                    # rec() بيرفض أي رابط برا دومين المتجر، فمنتعبش نفسنا
            if is_sm or "sitemap" in u.lower():
                if re.search(r"product|book|item|sitemap(_index)?\.xml(\.gz)?$|sitemap-\d", u, re.I): queue.append(u)
            elif "image" in tag: continue
            elif own_rx:
                if own_rx.search(u) and not IMG.search(urlparse(u).path): urls.append(u)
            elif st.get("platform") == "dokuzsoft":
                if DOKUZ_HINT.search(urlparse(u).path): urls.append(u)          # Dokuzsoft: /urun/<slug>
            elif is_salla(st):
                pth = urlparse(u).path
                if SALLA_PROD.search(pth) or SALLA_SHORT.match(pth): urls.append(u)   # سلة: المنتجات بس
            elif PRODUCT_HINT.search(urlparse(u).path) and not IMG.search(urlparse(u).path):
                urls.append(u)                                     # من غير الصور والملفات
    if st.get("product_rx"): urls = [u for u in urls if re.search(st["product_rx"], u)]   # صفحات الكتب بس (من غير صفحات المؤلفين والأقسام)
    salla = [u for u in urls if re.search(r"/p\d{4,}(?:$|[/?])", u)]
    if salla and not is_salla(st): urls = salla                                              # متاجر سلة: صفحات المنتجات شكلها /اسم-الكتاب/p12345
    return urls[:mx]


CARD = "li.product, div.product, .product-item, .product-card, .grid-product, .product-grid-item, .card-product, .book-item, .product-single-hover"   # product-single-hover: متاجر 6valley (زي نور العلم)


def cards(st, base_url, soup):
    """يقرا الكتب والأسعار من صفحة القايمة مباشرة (أسرع من فتح كل كتاب)."""
    out = []
    for c in soup.select(st.get("card") or CARD):                  # card: شكل كارت الكتاب لو مختلف (زي OpenCart وأراب جروب: .product-thumb)
        a = next((a for a in c.find_all("a", href=True) if PRODUCT_HINT.search(urlparse(urljoin(base_url, a["href"])).path)
                  or (st.get("link_full") and is_link(st, clean_url(st, urljoin(base_url, a["href"]))))), None)
        if not a: continue
        t = c.select_one(st.get("card_title") or "h2, h3, h4, .woocommerce-loop-product__title, .product-title, .title, .name, .single-product-details a[href]")   # card_title: مكان العنوان لو الـh2 فيه حاجة تانية (زي شركة المطبوعات: h2 = المؤلف)
        title = (t.get_text(" ", strip=True) if t else "") or a.get("title") or a.get_text(" ", strip=True)
        if st.get("card_title"): title = " : ".join(y.get_text(" ", strip=True) for y in c.select(st["card_title"]) if y.get_text(strip=True)) or title   # العنوان + العنوان الفرعي
        if not title and st.get("card"):                           # أول رابط صورة من غير نص: العنوان في رابط تاني لنفس الكتاب أو في alt الصورة
            title = next((y.get_text(" ", strip=True) for y in c.find_all("a", href=True) if y["href"] == a["href"] and y.get_text(strip=True)), "")
            im = a.find("img"); title = title or (im.get("alt") or im.get("title") or "" if im else "")
        pb = c.select_one(".price, .product-price, .price-item, [class*=price]")
        if not pb: continue
        ins, dl = pb.find("ins") or pb.select_one(".price-new"), pb.find("del") or pb.select_one(".price-old")   # price-new/price-old: OpenCart
        price = num((ins or pb).get_text(" ")); old = num(dl.get_text(" ")) if dl else None
        if ins is None and dl is not None:                         # <del>350</del><span>315</span> من غير <ins> (زي 6valley): السعر هو اللي برا الـdel
            rest = num(" ".join(x for x in pb.find_all(string=True) if x.find_parent("del") is None))
            if rest: price = rest
        if ins is None and dl is None:
            ps = [num(x) for x in re.findall(r"\d[\d,٠-٩]*(?:[.٫]\d+)?", pb.get_text(" "))]
            ps = [x for x in ps if x]
            if len(ps) >= 2: price, old = min(ps), max(ps)
        stock = False if c.select_one(".out-of-stock, .outofstock, .sold-out, .soldout") or "outofstock" in " ".join(c.get("class", [])) else None
        x = rec(st["id"], title, clean_url(st, urljoin(base_url, a["href"])), price, old, "", "", stock, cur=cur_of(pb.get_text(" ")))
        if x: out.append(x)
    return out


def listing_urls(st, http, mx):
    sst = STATE.setdefault(st["id"], {})
    first_pages = [clean_url({}, u) for u in st.get("start", [])] or [urljoin(st["base"], p) for p in ("/shop/", "/products/", "/books/", "/")]
    urls, found, pages = [], {}, [clean_url({}, u) for u in sst.get("pending") or []] or first_pages
    host = urlparse(st["base"]).netloc
    seen = set()
    while pages and len(urls) < mx and len(found) < mx and len(seen) < 300:
        el = time.time() - getattr(http, 't0', time.time())
        if el > BUDGET: break
        if el > BUDGET / 2 and urls and not found: break           # القوايم مفيهاش أسعار: نسيب نص الوقت لصفحات الكتب نفسها (زي دار أصالة)
        pg = pages.pop(0)
        if pg in seen: continue
        seen.add(pg)
        r = http.get(pg)
        if not r: continue
        soup = BeautifulSoup(r.text, "html.parser")
        before = len(found)
        for x in cards(st, pg, soup): found.setdefault(x["u"], x)
        for a in soup.find_all("a", href=True):
            u = clean_url(st, urljoin(pg, a["href"]))
            if urlparse(u).netloc != host: continue
            if re.search(st.get("page_rx") or r"[?&]page=\d+|/page/\d+", u) or (st.get("follow_rx") and re.search(st["follow_rx"], u)):   # page_rx: صفحات الترقيم اللي نمشي وراها بس (من غير فلاتر الأقسام)
                if u not in seen and u not in pages: pages.append(u)
            elif (is_link(st, u) if (st.get("link_rx") or not is_salla(st)) else SALLA_PROD.search(urlparse(u).path)) and u not in urls and u not in first_pages: urls.append(u)
        if is_salla(st):                                           # سلة: روابط المنتجات اللي في JSON-LD/scripts كمان، ومنتج واحد لكل رقم (الرابط بالعربي وبالـ%XX نفس المنتج)
            for m in SALLA_TXT.finditer(r.text):
                u = urljoin(pg, m.group(0).replace("\\/", "/")).split("#")[0]
                if urlparse(u).netloc == host and re.search(st.get("link_rx") or SALLA_PROD, urlparse(u).path) and u not in urls and u not in first_pages: urls.append(u)
            pids = set(); keep = []
            for u in urls:
                k = SALLA_PROD.search(urlparse(u).path); k = k.group(0).strip("/") if k else u
                if k not in pids: pids.add(k); keep.append(u)
            urls = keep
        if len(found) > before and len(seen) % 10 == 0: log(f"   قوايم: {len(seen)} صفحة ← {len(found)} كتاب")
    sst["pending"] = pages[:300]                                 # الصفحات اللي لسه ماوصلنالهاش
    if not pages: sst["full"] = time.time()
    return urls[:mx], list(found.values())[:mx]


def popular(st, http, kind):
    """أكتر 100 كتاب مبيعًا وأحدث 100 إصدار في المتجر (من ترتيب المتجر نفسه)."""
    for store_, label, sh, wo in ((POP, "الأكثر مبيعًا", "best-selling", "popularity"), (NEW, "الأحدث", "created-descending", "date")):
        ranks = {}
        try:
            if kind == "Shopify":
                r = http.get(urljoin(st["base"], f"/collections/all/products.json?sort_by={sh}&limit=100"))
                for i, p in enumerate((r.json().get("products") or []) if r else [], 1):
                    ranks[urljoin(st["base"], "/products/" + p.get("handle", ""))] = i
            else:
                r = http.get(wapi(st, f"/wp-json/wc/store/v1/products?orderby={wo}&order=desc&per_page=100" + wq(st)))
                for i, p in enumerate((r.json() if r else []) or [], 1):
                    if isinstance(p, dict) and p.get("permalink"): ranks[p["permalink"]] = i
        except Exception as e:
            log(f"   مقدرتش أجيب {label}:", e)
        if ranks: store_[st["id"]] = ranks; log(f"   {label}: {len(ranks)} كتاب")


# ---------- قسم المعرض / إصدارات 2027 اللي المتجر نفسه عامله ----------
FAIR = {}       # متجر ← (روابط الكتب اللي في أقسام المعرض، الكشف خلص كله؟)
FAIR_SRC = {}   # متجر ← أسماء الأقسام
FAIR_RX = re.compile(r"معرض|(?<![\d٠-٩])(?:2027|٢٠٢٧)(?![\d٠-٩])|book[\s_-]?fair|cibf", re.I)
Y27 = re.compile(r"(?<![\d٠-٩])(?:2027|٢٠٢٧)(?![\d٠-٩])")
# سنة قديمة من غير 2027، أو معرض في بلد تاني من غير القاهرة، أو أجندات وتقويم: مش قسم معرضنا
OLD_Y = re.compile(r"(?<![\d٠-٩])(?:20[01]\d|202[0-6]|٢٠[٠١][٠-٩]|٢٠٢[٠-٦])(?![\d٠-٩])")
OTHER_FAIR = re.compile(r"الرياض|الشارقة|أبو ?ظبي|الكويت|عمّ?ان|الدوحة|مسقط|جدة|بيروت|تونس|الجزائر|الرباط|بغداد|أربيل|البحرين|riyadh|sharjah|abu ?dhabi|kuwait|amman|doha|muscat|jeddah|beirut|tunis|algiers|rabat|baghdad|frankfurt|london|istanbul", re.I)
FAIR_NB = re.compile(r"تقويم|نتيجة|أجند|بلانر|calendar|agenda|planner|diary|notebook", re.I)
FAIR_YES = re.compile(Y27.pattern + r"|القاهرة|cairo|cibf", re.I)   # للترتيب: الأقسام دي الأول
FAIR_BIG = 1000   # قسم فيه أكتر من كده غالبًا «كل الكتب» مش قسم معرض، فبنسيبه


def fair_name(*xs):
    t = " ".join(_html.unescape(unquote(str(x or ""))) for x in xs)
    if not FAIR_RX.search(t) or FAIR_NB.search(t): return False
    if OLD_Y.search(t) and not Y27.search(t): return False
    return not OTHER_FAIR.search(t) or bool(re.search(r"القاهرة|cairo|cibf", t, re.I))


def fair_detect(st, http, kind):
    """أقسام المتجر اللي اسمها عن المعرض أو إصدارات 2027: بحد أقصى 3 أقسام وصفحتين لكل قسم (حوالي 9 طلبات)، وفي وقت المتجر بس."""
    late = lambda: time.time() - http.t0 > BUDGET
    if late(): return
    hits, names, ok = set(), [], True
    try:
        if kind == "Shopify":
            cols = []
            for page in (1, 2):
                r = http.get(urljoin(st["base"], f"/collections.json?limit=250&page={page}"))
                if not r: ok = False; break
                items = (r.json() or {}).get("collections") or []
                cols += items
                if len(items) < 250: break
            pick = [c for c in cols if fair_name(c.get("title"), c.get("handle")) and 0 < int(c.get("products_count") or 1) <= FAIR_BIG]
            pick.sort(key=lambda c: not FAIR_YES.search(str(c.get("title")) + str(c.get("handle"))))   # اللي فيه 2027 أو القاهرة الأول
            for c in pick[:3]:
                n0 = len(hits)
                for page in (1, 2):
                    if late(): ok = False; break
                    r = http.get(urljoin(st["base"], f"/collections/{quote(str(c.get('handle', '')), safe='')}/products.json?limit=250&page={page}"))
                    if not r: ok = False; break
                    ps = (r.json() or {}).get("products") or []
                    hits.update(urljoin(st["base"], "/products/" + p.get("handle", "")) for p in ps if p.get("handle"))
                    if len(ps) < 250: break
                if len(hits) > n0: names.append(str(c.get("title") or c.get("handle"))[:80])
        else:
            cats = WOO_CATS.get(st["id"])
            if cats is None:                                      # المتجر مالوش books_cat، فبنجيب القايمة هنا (3 صفحات بالكتير)
                cats = {}
                for page in (1, 2, 3):
                    r = http.get(wapi(st, f"/wp-json/wc/store/v1/products/categories?per_page=100&page={page}"))
                    if not r: ok = False; break
                    items = r.json()
                    if not isinstance(items, list): ok = False; break
                    for c in items: cats[c.get("id")] = c
                    if len(items) < 100: break
            wc = str(st.get("woo_category") or "")
            pick = [c for c in cats.values() if fair_name(c.get("name"), c.get("slug")) and 0 < int(c.get("count") or 1) <= FAIR_BIG]
            pick.sort(key=lambda c: not FAIR_YES.search(str(c.get("name")) + str(c.get("slug"))))
            for c in pick[:3]:
                n0 = len(hits)
                for page in (1, 2):
                    if late(): ok = False; break
                    r = http.get(wapi(st, f"/wp-json/wc/store/v1/products?category={c.get('id')}&per_page=100&page={page}"))
                    if not r: ok = False; break
                    ps = r.json()
                    if not isinstance(ps, list): ok = False; break
                    for p in ps:
                        if not isinstance(p, dict) or not p.get("permalink"): continue
                        # woo_category: بنعلّم بس الكتب اللي في قسم المتجر اللي بنسحب منه (بنفلتر هنا بدل category مكرر في الرابط)
                        if wc and not any(wc in (str(k.get("id")), str(k.get("slug"))) for k in p.get("categories") or []): continue
                        hits.add(p["permalink"])
                    if len(ps) < 100: break
                if len(hits) > n0: names.append(_html.unescape(str(c.get("name") or c.get("slug")))[:80])
    except (ValueError, TypeError, AttributeError) as e:
        log("   مقدرتش أقرا أقسام المعرض:", e); ok = False
    FAIR[st["id"]] = (hits, ok); FAIR_SRC[st["id"]] = names
    if hits: log(f"   قسم المعرض: {'، '.join(names)} ({len(hits)} كتاب)")


SAMPLES = {}
KNOWN = set()   # المتاجر اللي ليها كتب محفوظة من تشغيلات قبل كده
def page_hint(u, html):
    """وصف قصير لصفحة مالقيناش فيها سعر (في السجل بس، من غير مانحفظ الصفحة نفسها)."""
    soup = BeautifulSoup(html, "html.parser")
    lds = []
    for tag in soup.find_all("script", type="application/ld+json"):
        try: d = json.loads(tag.string or "")
        except Exception: lds.append("?"); continue
        for y in (d if isinstance(d, list) else d.get("@graph", [d]) if isinstance(d, dict) else []):
            if isinstance(y, dict): lds.append(str(y.get("@type")))
    h1 = soup.find("h1"); txt = soup.get_text(" ", strip=True)
    m = next((x for x in CUR_TXT.finditer(txt) if re.search(r"[\d٠-٩]", txt[max(0, x.start() - 12):x.end() + 12])), None) or CUR_TXT.search(txt)   # أول عملة جنبها رقم
    near = re.sub(r"\s+", " ", txt[max(0, m.start() - 40):m.end() + 15]) if m else "-"
    og = (soup.find("meta", attrs={"property": "og:type"}) or {}).get("content", "-")
    return (f"{u} | {len(html)} حرف | h1: {(h1.get_text(' ', strip=True)[:40] if h1 else 'مفيش')} | JSON-LD: {','.join(lds[:5]) or 'مفيش'}"
            f" | og:type: {og} | عملة في النص: {len(CUR_TXT.findall(txt))} ({near[:80]}) | غير متوفر: {'أيوه' if OUT_TXT.search(txt) else 'لأ'} (في الصفحة كلها)"
            f" | الكتاب نفسه مش متوفر: {'أيوه' if u in OUT_PAGES else 'لأ'}")
def by_pages(st, http, mx, urls):
    out = []
    sst = STATE.setdefault(st["id"], {}); k = int(sst.get("idx") or 0) % max(1, len(urls))
    urls = urls[k:] + urls[:k]; done = 0                          # نبدأ من مكان ما وقفنا المرة اللي فاتت
    for i, u in enumerate(urls, 1):
        done = i - 1
        lim = 200 if st["id"] in KNOWN else 30                   # متجر طلّع كتب قبل كده (زي مكتبات الشروق): ممكن يبقى فيه 30 كتاب ورا بعض مش متوفرين
        if i == lim + 1 and not out: log(f"   أول {lim} صفحة مفيهاش أسعار، وقفنا"); break
        if time.time() - getattr(http, 't0', time.time()) > BUDGET:
            log("   وقت المتجر خلص، كمّلنا للي بعده"); break
        r = http.get(u)
        if r:
            if is_salla(st) and SALLA_PROD.search(urlparse(r.url).path): u = r.url   # سلة: الرابط المختصر بيحوّل لرابط المنتج الكامل، فبنحفظ الكامل (من غير تكرار)
            x = parse_product(st, u, r.text)
            if x: out.append(x)
            elif len(SAMPLES.setdefault(st["id"], [])) < 2: SAMPLES[st["id"]].append((u, r.text[:400000]))
        if i % 25 == 0: log(f"   صفحات: {i}/{len(urls)} ← {len(out)} كتاب")
    else: done = len(urls)
    nout = sum(1 for u in urls[:done] if u in OUT_PAGES)
    ntxt = sum(1 for u in urls[:done] if u in OUT_TXT_PAGES)
    ncat = sum(1 for u in urls[:done] if u in CATALOG_PAGES)
    if nout: log(f"   منهم {nout} كتاب نافد (بيتسجّل «غير متوفر حاليًا»)")
    if ntxt: log(f"   و{ntxt} صفحة مكتوب فيها إن الكتاب مش متوفر جنب السعر (مابتتسجّلش)")
    if ncat: log(f"   و{ncat} كتاب من غير سعر منشور (بيتسجّل «السعر غير متاح»)")
    if not out and SAMPLES.get(st["id"]): log("   شكل أول صفحة: " + page_hint(*SAMPLES[st["id"]][0]))
    ft = [x for x in out if x["u"] in FROM_TEXT]                   # لو أغلب الأسعار اللي من النص رقم واحد، يبقى مش سعر الكتاب (شحن/تقييم…)
    if len(ft) >= 10:
        top = max(Counter(x["p"] for x in ft).values())
        if top / len(ft) > 0.5:
            log(f"   شلنا {len(ft)} سعر من النص لأن {top} منهم نفس الرقم (غالبًا مش سعر الكتاب)")
            out = [x for x in out if x["u"] not in FROM_TEXT]
    if urls:
        if k + done >= len(urls): sst["full"] = time.time()      # لفّينا المتجر كله
        sst["idx"] = (k + done) % len(urls)
    return out


def salla_api(st, mx):
    """كتب متجر سلة من api.salla.dev (نفس طلب صفحة المتجر في متصفح الزائر). التقليب بـcursor.next لحد آخر صفحة."""
    sa = st["salla_api"]; http = Polite("https://api.salla.dev"); http.t0 = time.time()
    url, out, seen, pages = salla_api_urls(sa)[0], [], set(), 0
    while url and len(out) < mx and time.time() - http.t0 < BUDGET and pages < 400:
        if urlparse(url).hostname != "api.salla.dev": break
        r = http.get(url, headers=salla_api_headers(sa, st)); pages += 1
        if not r: break
        try: j = r.json()
        except ValueError: log("   API سلة: الرد مش JSON"); break
        items = j.get("data") or []
        new = 0
        for p in items:
            if not isinstance(p, dict) or p.get("type") not in (None, "product", "book", "digital"): continue
            reg, pr, sale = num(p.get("regular_price")), num(p.get("price")), num(p.get("sale_price"))
            price = sale if (p.get("is_on_sale") and sale) else pr
            old = reg if reg and price and reg > price else None
            stock = False if (p.get("is_out_of_stock") or p.get("is_available") is False) else True
            x = rec(st["id"], p.get("name"), p.get("url"), price, old, "", "", stock, cur=p.get("currency") or st.get("currency"), catalog=True)
            if x and x["u"] not in seen: seen.add(x["u"]); out.append(x); new += 1
        if not new: break                                          # صفحة مكررة أو فاضية: خلصنا
        url = ((j.get("cursor") or {}).get("next")) or None
    log(f"   API سلة: {pages} صفحة ← {len(out)} كتاب" + (f" (السبب: {http.summary()})" if http.bad else ""))
    return out


BUDGET = 480
def scrape(st, mx):
    log(f"\n== {st['name']} ({st['base']})")
    if st.get("salla_api"):                                       # سلة الجديدة: الكتب من API المنصة (صفحات المتجر مافيهاش كتب)
        res = salla_api(st, mx)
        if res: log(f"   تم بطريقة API سلة: {len(res)} كتاب")
        else: log("   لم أستطع قراءة هذا المتجر (السبب: API سلة مارجعش كتب)")
        return res
    http = Polite(st["base"]); http.t0 = time.time()
    for name, fn in (("Shopify", shopify), ("WooCommerce", woo)):
        res = fn(st, http, mx)
        if res:
            popular(st, http, name)
            fair_detect(st, http, name)
            log(f"   تم بطريقة {name}: {len(res)} كتاب"); return res
    urls = sitemap_urls(st, http, mx)
    if not urls or st.get("start"):
        lu, found = listing_urls(st, http, mx)
        if len(found) >= 5:
            log(f"   تم من صفحات القوايم: {len(found)} كتاب"); return found
        if st.get("cards_only"):                                  # صفحة الكتاب فيها أسعار كتب تانية قبل سعره (زي المجموعة العربية): القوايم بس
            log(f"   تم من صفحات القوايم: {len(found)} كتاب" if found else "   لم أستطع قراءة هذا المتجر (السبب: القوايم مفيهاش أسعار، وصفحات الكتب مقفولة بـcards_only)"); return found
        urls = urls or lu
    if st.get("url_param"):                                       # نسخة واحدة من كل كتاب بعملة ثابتة (زي ?currency=egp)
        urls = list(dict.fromkeys(u.split("?")[0] + "?" + st["url_param"] for u in urls))
    log(f"   روابط منتجات: {len(urls)}")
    if not urls and http.diag:                                     # علشان نعرف ليه مالقيناش صفحات كتب
        d = http.diag
        log(f"   تشخيص: sitemap اتقرا {d.get('sm', 0)} (بايظ {d.get('sm_bad', 0)})، فيه {d.get('locs', 0)} رابط، أمثلة: {' | '.join(d.get('ex', []))}" + (f"، sitemap في robots.txt على دومين تاني واتساب: {' | '.join(d['sm_foreign'])}" if d.get('sm_foreign') else ""))
    res = by_pages(st, http, mx, urls)
    if res: log(f"   تم: {len(res)} كتاب")
    else: log("   لم أستطع قراءة هذا المتجر" + (f" (السبب: {http.summary()})" if http.bad else ""))
    return res


def full_day(sst):
    """تاريخ آخر مرة لفّينا فيها المتجر كله (أو None لو لسه مالفّيناش)"""
    return time.strftime("%Y-%m-%d", time.gmtime(sst["full"])) if sst.get("full") else None

def manual_books(stores, folder=None):
    """قوائم أسعار اتبعتت من الدور نفسها (data/manual/<معرّف المتجر>.tsv: العنوان، المؤلف، السعر). بدون رابط شراء (m=1).
    تاريخ القائمة من أول سطر اختياري '#date=YYYY-MM-DD' أو تاريخ تعديل الملف."""
    import os, csv
    folder = folder or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "manual")
    out = []
    for st in stores:
        for fn in ("%s.tsv" % st["id"],):
            f = os.path.join(folder, fn)
            if os.path.exists(f): break
        else:
            continue
        date = time.strftime("%Y-%m-%d", time.gmtime(os.path.getmtime(f)))
        for r in csv.reader(open(f, encoding="utf-8"), delimiter="\t", quotechar=None):
            if r and r[0].startswith("#date="): date = r[0][6:].strip(); continue
            if len(r) < 3 or not r[0].strip(): continue
            try: p = float(r[2])
            except ValueError: continue
            if not 0 < p <= 200000: continue
            x = {"t": r[0].strip(), "a": r[1].strip(), "pub": (st.get("publishers") or [st["name"]])[0], "s": st["id"], "p": p, "c": "EGP", "st": True, "m": 1, "d": date}
            for i, k in ((3, "cat"), (4, "y"), (5, "dep"), (6, "isbn")):   # أعمدة اختيارية من قائمة الدار: التصنيف، سنة الإصدار، رقم الإيداع، ISBN
                v = SAFE_RX.sub(" ", r[i]).strip()[:80] if len(r) > i else ""
                if v: x[k] = v
            out.append(x)
    return out

AR = re.compile(r"[\u0600-\u06FF]")

def keep_old(d, fullday, cutoff):
    """الكتاب بيتشال بس لو عدّى عليه أكتر من keep-days وماظهرش، ولفّينا المتجر كله بعد آخر مرة اتشاف فيها
    (يعني اتأكدنا إنه اتشال من موقع الدار). لو موقع الدار وقع أو قفل السحب ومالفّيناش، البيانات القديمة بتفضل زي ما هي."""
    return d >= cutoff or not (fullday and d < fullday)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stores", default="stores.json")
    ap.add_argument("--only", help="معرّف متجر واحد مثل diwan")
    ap.add_argument("--max", type=int, default=0, help="أقصى عدد كتب لكل متجر (0 = بدون حد)")
    ap.add_argument("--out", default="books.json")
    ap.add_argument("--budget", type=int, default=480, help="أقصى ثواني لكل متجر")
    ap.add_argument("--debug-dir", help="فولدر لعينات صفحات المتاجر اللي فشلت")
    ap.add_argument("--state", help="ملف بيحفظ مكان ما وقفنا في كل متجر")
    ap.add_argument("--keep-days", type=int, default=14, help="نشيل الكتاب لو ماشفناهوش من المدة دي")
    ap.add_argument("--rest", type=float, default=0, help="ساعات راحة للمتجر بعد ما نخلّصه كله قبل ما نرجعله")
    ap.add_argument("--workers", type=int, default=12, help="كام متجر في نفس الوقت")
    a = ap.parse_args()
    global BUDGET; BUDGET = a.budget
    stores = json.load(open(a.stores, encoding="utf-8"))
    for s_ in stores:
        if s_.get("currency"): STORE_CUR[s_["id"]] = s_["currency"]
        if s_.get("currency") and s_.get("force_currency"): FORCE_CUR.add(s_["id"])
        h_ = (urlparse(s_.get("base", "")).hostname or "").lower()
        if h_: STORE_HOST[s_["id"]] = h_[4:] if h_.startswith("www.") else h_
    if a.only: stores = [s for s in stores if s["id"] == a.only]
    skipped = [s["id"] for s in stores if not s.get("publishers")]
    if skipped: log("تم تجاهل متاجر مش مربوطة بدار في المعرض (publishers فاضية):", skipped)
    stores = [s for s in stores if s.get("publishers")]   # بنجمع بس من متاجر الدور اللي ليها جناح في المعرض
    import os
    if a.state and os.path.exists(a.state):
        try: STATE.update(json.load(open(a.state, encoding="utf-8")))
        except Exception: pass
    today = time.strftime("%Y-%m-%d")
    cutoff = time.strftime("%Y-%m-%d", time.gmtime(time.time() - a.keep_days * 86400))
    prev, top = {}, {}
    if os.path.exists(a.out):
        try:
            top = json.load(open(a.out, encoding="utf-8"))
            for x in top.get("books", []): prev.setdefault(x["s"], []).append(x)
        except Exception: top = {}
    f0 = top.get("f0") or today                                   # يوم ما بدأنا نسجّل «أول ظهور»: بيتكتب مرة واحدة ومابيتغيرش
    fair_prev = top.get("fair_src") if isinstance(top.get("fair_src"), dict) else {}
    top = None
    KNOWN.update(k for k, v in prev.items() if v)
    got, report = {}, {}
    mprev = {("m|" + x["t"] + "|" + x.get("a", "") + "|" + str(x["p"])): x.get("f") for v in prev.values() for x in v if x.get("m") and x.get("f")}
    def save():
        uniq, fair_src = {}, {}
        for st in stores:                                          # الكتب القديمة + الجديدة، والجديد بيحدّث سعر القديم
            prx = re.compile(st["product_rx"]) if st.get("product_rx") else None
            if st.get("reset") and STATE.setdefault(st["id"], {}).get("reset") != st["reset"]:
                prev[st["id"]] = []; STATE[st["id"]]["reset"] = st["reset"]   # مسح كتب المتجر القديمة مرة واحدة (بيانات غلط اتسحبت قبل كده)
            for x in prev.get(st["id"], []):
                if x.get("m"): continue                                    # الكتب اليدوية بتتقرا من data/manual كل مرة
                if prx and not prx.search(x["u"]): continue                # شيل أي صفحة مش صفحة كتاب
                if st.get("arabic_only") and not AR.search(x.get("t", "")): continue   # متجر بنعرض منه الكتب العربية بس (زي ديوان)
                if st.get("url_param") and not x["u"].endswith("?" + st["url_param"]): continue   # النسخ التانية من نفس الكتاب (عملة تانية)
                x.setdefault("d", today); x.setdefault("f", today)          # f: أول يوم شفنا فيه الكتاب ده في المتجر ده
                if keep_old(x["d"], full_day(STATE.get(st["id"], {})), cutoff): uniq[(x["s"], x["u"])] = x
            for x in got.get(st["id"], []):
                if st.get("arabic_only") and not AR.search(x.get("t", "")): continue
                o = uniq.get((x["s"], x["u"]))
                if not x.get("a") and o and o.get("a"): x["a"] = o["a"]      # السحب الجديد مالقاش مؤلف: نسيب المؤلف اللي كان محفوظ
                if x.get("p") is None and x.get("st") is not False and o and isinstance(o.get("p"), (int, float)) and o["p"] > 0:
                    continue                                               # السعر ماتقراش المرة دي (الموقع غيّر شكله؟): نسيب السعر القديم لحد ما keep_old يشيله
                x["f"] = (o or {}).get("f") or x.get("f") or today           # أول ظهور بيفضل زي ما هو
                if o and o.get("fair"): x["fair"] = 1                        # علامة المعرض بتفضل لحد ما الكشف يقول غير كده
                x["d"] = today; uniq[(x["s"], x["u"])] = x
            if st["id"] in FAIR:                                     # قسم المعرض من المتجر نفسه في التشغيلة دي
                hits, ok = FAIR[st["id"]]
                for (sid, u), x in uniq.items():
                    if sid != st["id"]: continue
                    if u in hits: x["fair"] = 1
                    elif ok: x.pop("fair", None)                           # الكشف خلص كله والكتاب مابقاش في القسم
                names = list(FAIR_SRC.get(st["id"]) or []) if ok else list(dict.fromkeys(list(fair_prev.get(st["id"]) or []) + list(FAIR_SRC.get(st["id"]) or [])))
                if names: fair_src[st["id"]] = names
            elif fair_prev.get(st["id"]): fair_src[st["id"]] = fair_prev[st["id"]]
            for key, src in (("pop", POP), ("new", NEW)):            # الترتيب الجديد بيحل محل القديم
                if st["id"] not in src: continue
                for (sid, u), x in uniq.items():
                    if sid == st["id"]:
                        rk = src[st["id"]].get(u)
                        if rk: x[key] = rk
                        else: x.pop(key, None)
        for x in manual_books(stores):                              # قوائم الأسعار اليدوية من الدور
            k = "m|" + x["t"] + "|" + x.get("a", "") + "|" + str(x["p"]); x["f"] = mprev.get(k) or today; uniq[(x["s"], k)] = x
        data = {"generated": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "rates": RATES,
                "stores": [{k: s[k] for k in ("id", "name", "base", "publishers", "shop") if k in s} for s in stores],
                "f0": f0, "fair_src": fair_src,
                "books": list(uniq.values())}
        tmp = a.out + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f: json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(tmp, a.out)
        # ملف صغير للرئيسية: أكبر الخصومات (كتابين بالكتير من كل متجر)
        deals, per = [], {}
        for x in sorted((x for x in data["books"] if x.get("o") and x["p"] > 0 and x.get("st") is not False and x["o"] > x["p"] * 1.1),
                        key=lambda x: (x["p"] / x["o"], x.get("pop") or 999)):
            if per.get(x["s"], 0) >= 2: continue
            per[x["s"]] = per.get(x["s"], 0) + 1; deals.append({k: x.get(k) for k in ("t", "a", "s", "p", "o", "c", "u")})
            if len(deals) >= 24: break
        hl = os.path.join(os.path.dirname(a.out) or ".", "highlights.json")
        with open(hl, "w", encoding="utf-8") as f:
            json.dump({"generated": data["generated"], "rates": RATES, "names": {s_["id"]: s_["name"] for s_ in stores}, "deals": deals}, f, ensure_ascii=False, separators=(",", ":"))
        if a.state:
            with open(a.state, "w", encoding="utf-8") as f: json.dump(STATE, f, ensure_ascii=False)
    global RATES                                                  # أسعار الصرف بالجنيه، عشان الموقع يعرض كل الأسعار بالجنيه
    try:
        j = requests.get("https://open.er-api.com/v6/latest/EGP", timeout=20).json()
        RATES = {k: round(1 / v, 4) for k, v in (j.get("rates") or {}).items() if v and k in ("USD", "SAR", "AED", "QAR", "KWD", "JOD", "OMR", "BHD", "TRY", "LYD", "GBP", "EUR", "INR")}
        log("أسعار الصرف:", RATES)
    except Exception as e:
        log("مقدرتش أجيب أسعار الصرف:", e)
    from concurrent.futures import ThreadPoolExecutor, as_completed
    lock = threading.Lock()
    def one(st):
        sst = STATE.get(st["id"], {})
        if a.rest and sst.get("full") and time.time() - sst["full"] < a.rest * 3600 and prev.get(st["id"]):
            with lock:                                             # المتجر ده خلّصناه من قريب، نريّحه شوية
                print(f"\n== {st['name']}: خلّصناه من {round((time.time() - sst['full']) / 3600, 1)} ساعة، هنرجعله بعد {a.rest} ساعات", file=sys.stderr, flush=True)
                report[st["id"]] = len(prev.get(st["id"], []))
            return
        if st.get("skip"):                                         # متجر متفقين مانسحبش منه (حماية ضد البرامج الآلية)
            with lock:
                print(f"\n== {st['name']}: مش بنسحب منه ({st['skip']})", file=sys.stderr, flush=True)
                report[st["id"]] = len(prev.get(st["id"], []))
            return
        _tl.buf = []
        try: res = scrape(st, a.max or 10**9)
        except Exception as e:
            log("   خطأ غير متوقع:", e); res = []
        lines, _tl.buf = _tl.buf, None
        with lock:                                                 # نطبع سجل المتجر كله مرة واحدة ونحفظ
            print("\n".join(lines), file=sys.stderr, flush=True)
            report[st["id"]] = len(res); got[st["id"]] = res
            save()
    # كل متجر لوحده بطلب واحد في الثانية، بس كذا متجر في نفس الوقت
    with ThreadPoolExecutor(max_workers=a.workers) as ex:
        for f in as_completed([ex.submit(one, st) for st in stores]): f.result()
    if a.debug_dir:                                               # عينات من صفحات المتاجر اللي فشلت، علشان نعرف نصلّحها
        os.makedirs(a.debug_dir, exist_ok=True)
        for f in os.listdir(a.debug_dir): os.remove(os.path.join(a.debug_dir, f))
        for sid, smp in SAMPLES.items():
            if report.get(sid): continue
            for j, (u, html) in enumerate(smp):
                with open(os.path.join(a.debug_dir, f"{sid}-{j}.html"), "w", encoding="utf-8") as f: f.write(f"<!-- {u} -->\n" + html)
    total = len(json.load(open(a.out, encoding="utf-8"))["books"])
    log("\nالنتيجة:", report, "→", a.out, "| إجمالي الكتب المحفوظة:", total)


if __name__ == "__main__":
    main()
