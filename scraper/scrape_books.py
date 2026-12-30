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
import argparse, json, re, sys, time, urllib.robotparser
from urllib.parse import urljoin, urlparse
from xml.etree import ElementTree as ET

try:
    import requests
    from bs4 import BeautifulSoup
except ImportError:
    sys.exit("ثبّت المكتبات الأول:  pip install requests beautifulsoup4")

UA = "Mozilla/5.0 (compatible; CIBF2027-PriceGuide/1.0; personal non-commercial)"
DELAY = 1.0
S = requests.Session()
S.headers.update({"User-Agent": UA, "Accept-Language": "ar,en;q=0.8"})


def log(*a):
    print(*a, file=sys.stderr, flush=True)


class Polite:
    def __init__(self, base):
        self.last = 0
        self.rp = urllib.robotparser.RobotFileParser()
        try:
            self.rp.set_url(urljoin(base, "/robots.txt")); self.rp.read()
        except Exception:
            self.rp = None

    def get(self, url, **kw):
        if self.rp and not self.rp.can_fetch(UA, url):
            return None
        wait = DELAY - (time.time() - self.last)
        if wait > 0: time.sleep(wait)
        self.last = time.time()
        try:
            r = S.get(url, timeout=25, **kw)
            return r if r.status_code == 200 else None
        except requests.RequestException as e:
            log("   خطأ:", url, e); return None


def num(x):
    if x is None: return None
    if isinstance(x, (int, float)): return float(x)
    s = str(x).translate(str.maketrans("٠١٢٣٤٥٦٧٨٩٫", "0123456789."))
    m = re.search(r"\d[\d,]*(?:\.\d+)?", s)
    return float(m.group(0).replace(",", "")) if m else None


def rec(store, title, url, price, old=None, author="", publisher="", stock=None, img=""):
    if not title or price is None or not url: return None
    price = float(price)
    old = float(old) if old and float(old) > price else None
    return {"t": title.strip(), "a": (author or "").strip(), "pub": (publisher or "").strip(),
            "s": store, "p": round(price, 2), "o": round(old, 2) if old else None,
            "st": stock, "u": url}


# ---------- 1) Shopify ----------
def shopify(st, http, mx):
    out, seen = [], set()
    for page in range(1, 200):
        r = http.get(urljoin(st["base"], f"/products.json?limit=250&page={page}"))
        if not r: break
        try: items = r.json().get("products", [])
        except ValueError: break
        if not items: break
        new = 0
        for p in items:
            v = (p.get("variants") or [{}])[0]
            x = rec(st["id"], p.get("title"), urljoin(st["base"], "/products/" + p.get("handle", "")),
                    num(v.get("price")), num(v.get("compare_at_price")), "", p.get("vendor", ""), v.get("available"))
            if x and x["u"] not in seen: seen.add(x["u"]); out.append(x); new += 1
        if not new: break
        log(f"   Shopify صفحة {page}: {len(out)}")
        if len(out) >= mx: break
    return out


# ---------- 2) WooCommerce Store API ----------
def woo(st, http, mx):
    out, seen = [], set()
    for page in range(1, 500):
        r = http.get(urljoin(st["base"], f"/wp-json/wc/store/v1/products?per_page=100&page={page}"))
        if not r: break
        try: items = r.json()
        except ValueError: break
        if not isinstance(items, list) or not items: break
        new = 0
        for p in items:
            pr = p.get("prices") or {}
            minor = int(pr.get("currency_minor_unit", 2) or 0)
            f = lambda v: (int(v) / (10 ** minor)) if v not in (None, "") else None
            name = BeautifulSoup(p.get("name", ""), "html.parser").get_text()
            x = rec(st["id"], name, p.get("permalink"), f(pr.get("price")), f(pr.get("regular_price")),
                    "", "", p.get("is_in_stock"))
            if x and x["u"] not in seen: seen.add(x["u"]); out.append(x); new += 1
        if not new: break
        log(f"   WooCommerce صفحة {page}: {len(out)}")
        if len(out) >= mx: break
    return out


# ---------- 3/4) صفحات المنتجات (JSON-LD / og) ----------
def parse_product(st, url, html):
    soup = BeautifulSoup(html, "html.parser")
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
                    if isinstance(off, list): off = off[0] if off else {}
                    if off.get("@type") == "AggregateOffer": price = num(off.get("lowPrice"))
                    else: price = num(off.get("price"))
                    au = d.get("author") or ""
                    if isinstance(au, list): au = "، ".join(a.get("name", "") if isinstance(a, dict) else str(a) for a in au)
                    elif isinstance(au, dict): au = au.get("name", "")
                    br = d.get("brand") or d.get("publisher") or ""
                    if isinstance(br, dict): br = br.get("name", "")
                    av = str(off.get("availability", ""))
                    stock = None if not av else ("InStock" in av or "PreOrder" in av)
                    return rec(st["id"], d.get("name"), url, price, None, au, br, stock)
    # بديل: وسوم og / product
    g = lambda p: (soup.find("meta", attrs={"property": p}) or {}).get("content")
    price = num(g("product:price:amount") or g("og:price:amount"))
    title = g("og:title") or (soup.title.string if soup.title else "")
    return rec(st["id"], title, url, price) if price else None


PRODUCT_HINT = re.compile(r"/(product|products|book|books|item|p)/|/\d{3,}", re.I)


def sitemap_urls(st, http, mx):
    seen, urls, queue = set(), [], [urljoin(st["base"], "/sitemap.xml"), urljoin(st["base"], "/sitemap_index.xml")]
    while queue and len(urls) < mx:
        sm = queue.pop(0)
        if sm in seen: continue
        seen.add(sm)
        r = http.get(sm)
        if not r: continue
        try: root = ET.fromstring(r.content)
        except ET.ParseError: continue
        for loc in root.iter():
            if not loc.tag.endswith("loc") or not loc.text: continue
            u = loc.text.strip()
            if u.endswith(".xml") or "sitemap" in u.lower():
                if re.search(r"product|book|item|sitemap(_index)?\.xml$|sitemap-\d", u, re.I): queue.append(u)
            elif PRODUCT_HINT.search(urlparse(u).path):
                urls.append(u)
    return urls[:mx]


def listing_urls(st, http, mx):
    urls, pages = [], list(st.get("start", []))
    host = urlparse(st["base"]).netloc
    seen = set()
    while pages and len(urls) < mx and len(seen) < 300:
        pg = pages.pop(0)
        if pg in seen: continue
        seen.add(pg)
        r = http.get(pg)
        if not r: continue
        soup = BeautifulSoup(r.text, "html.parser")
        for a in soup.find_all("a", href=True):
            u = urljoin(pg, a["href"]).split("#")[0]
            if urlparse(u).netloc != host: continue
            if PRODUCT_HINT.search(urlparse(u).path) and u not in urls: urls.append(u)
            elif re.search(r"[?&]page=\d+|/page/\d+", u) and u not in seen: pages.append(u)
    return urls[:mx]


def by_pages(st, http, mx, urls):
    out = []
    for i, u in enumerate(urls, 1):
        if time.time() - getattr(http, 't0', time.time()) > BUDGET:
            log("   وقت المتجر خلص، كمّلنا للي بعده"); break
        r = http.get(u)
        if r:
            x = parse_product(st, u, r.text)
            if x: out.append(x)
        if i % 25 == 0: log(f"   صفحات: {i}/{len(urls)} ← {len(out)} كتاب")
    return out


BUDGET = 480
def scrape(st, mx):
    log(f"\n== {st['name']} ({st['base']})")
    http = Polite(st["base"]); http.t0 = time.time()
    for name, fn in (("Shopify", shopify), ("WooCommerce", woo)):
        res = fn(st, http, mx)
        if res:
            log(f"   تم بطريقة {name}: {len(res)} كتاب"); return res
    urls = sitemap_urls(st, http, mx) or listing_urls(st, http, mx)
    log(f"   روابط منتجات: {len(urls)}")
    res = by_pages(st, http, mx, urls)
    log(f"   تم: {len(res)} كتاب" if res else "   لم أستطع قراءة هذا المتجر — ابعت اسمه وهنظبط له طريقة خاصة")
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stores", default="stores.json")
    ap.add_argument("--only", help="معرّف متجر واحد مثل diwan")
    ap.add_argument("--max", type=int, default=2000)
    ap.add_argument("--out", default="books.json")
    ap.add_argument("--budget", type=int, default=480, help="أقصى ثواني لكل متجر")
    a = ap.parse_args()
    global BUDGET; BUDGET = a.budget
    stores = json.load(open(a.stores, encoding="utf-8"))
    if a.only: stores = [s for s in stores if s["id"] == a.only]
    import os
    prev = {}
    if os.path.exists(a.out):
        try:
            for x in json.load(open(a.out, encoding="utf-8")).get("books", []): prev.setdefault(x["s"], []).append(x)
        except Exception: pass
    got, report = {}, {}
    def save():
        books = []
        for st in stores:
            books += got.get(st["id"]) or prev.get(st["id"], [])   # لو المتجر فشل المرة دي، نحتفظ بآخر أسعار ليه
        uniq = {(x["s"], x["u"]): x for x in books}
        data = {"generated": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
                "stores": [{k: s[k] for k in ("id", "name", "base", "publishers")} for s in stores],
                "books": list(uniq.values())}
        tmp = a.out + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f: json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(tmp, a.out)
    for st in stores:
        try: res = scrape(st, a.max)
        except Exception as e:
            log("   خطأ غير متوقع:", e); res = []
        report[st["id"]] = len(res); got[st["id"]] = res
        save()                                                     # نحفظ بعد كل متجر
    log("\nالنتيجة:", report, "→", a.out)


if __name__ == "__main__":
    main()
