#!/usr/bin/env python3
"""مراجعة الأسعار المتسجلة (طلب عمر 1-1-2027): لكل متجر بناخد عينة كتب من data/books.json ونفتح صفحة كل كتاب،
ونقارن السعر المتسجل عندنا بالسعر اللي المتجر نفسه كاتبه للكتاب ده:
  1) البيانات المنظمة: JSON-LD (Product/Book) أو og/product:price أو itemprop=price، وفي Shopify كمان /products/<handle>.js.
  2) لو مفيش بيانات منظمة: الأرقام اللي في الجزء بتاع الكتاب من الصفحة بس (من العنوان لحد «كتب مشابهة/منتجات ذات صلة»).
  وبنشوف كمان لو الصفحة بتقول إن الكتاب مش متاح وإحنا عارضينه متاح.
نفس قواعد السحب: robots.txt، وصفحة في الثانية لكل موقع (Polite من scrape_books.py)، وهويتنا الحقيقية.
مابيغيّرش أي بيانات: بيكتب تقرير audit/report.json وaudit/report.md، وصفحات الكتب اللي فيها مشكلة في audit/pages/.
تشغيل: python scraper/audit_prices.py --per 6 --out audit [--ids a,b]"""
import argparse, json, os, random, re, sys, threading, time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scrape_books as SB
from bs4 import BeautifulSoup
SB.DELAY = 1.5   # أبطأ من السحب شوية، للاحتياط

RELATED = re.compile(r"ذات صلة|مشابهة|قد يعجبك|قد يهمك|ربما يعجبك|شاهد أيضا|شاهد أيضًا|اشترى أيضا|اشترى أيضًا|منتجات أخرى|كتب أخرى|الأكثر مبيع|وصل حديث|"
                     r"Related|You may also like|Similar|Recently viewed|Customers also|More from", re.I)
OUT = re.compile(r"غير متوفر|غير متاحة?|نفذت? الكمية|نفدت? الكمية|نفد من المخزون|أعلمني عند|أخبرني عند|Out of stock|Sold out|Unavailable", re.I)
NUM = re.compile(r"\d[\d,\.٬٫]*")
AR_DIG = str.maketrans("٠١٢٣٤٥٦٧٨٩٫٬", "0123456789.,")
LOCK = threading.Lock()


def nums(text):
    out = set()
    for m in NUM.findall(text.translate(AR_DIG)):
        m = m.strip(".,")
        v = SB.num(m)
        if v: out.add(round(float(v), 2))
    return out


def close(a, b):
    return a is not None and b is not None and abs(float(a) - float(b)) <= max(0.51, 0.01 * float(b))


def structured(html, soup):
    """الأسعار اللي المتجر كاتبها صراحةً لكتاب الصفحة: [(المصدر، السعر، العملة، متاح؟)]."""
    out = []
    for tag in soup.find_all("script", type="application/ld+json"):
        try: data = json.loads(tag.string or "")
        except Exception: continue
        stack = data if isinstance(data, list) else [data]
        while stack:
            d = stack.pop()
            if isinstance(d, list): stack.extend(d); continue
            if not isinstance(d, dict): continue
            if "@graph" in d: stack.extend(d["@graph"])
            typ = d.get("@type"); typ = typ if isinstance(typ, list) else [typ]
            if "Product" in typ or "Book" in typ:
                off = d.get("offers") or {}
                if isinstance(off, list): off = off[0] if off else {}
                if not isinstance(off, dict): off = {}
                p = off.get("lowPrice") if off.get("@type") == "AggregateOffer" else off.get("price")
                av = str(off.get("availability", ""))
                out.append(("json-ld", SB.num(p) if p not in (None, "") else None, off.get("priceCurrency"),
                            None if not av else ("InStock" in av or "PreOrder" in av)))
    g = lambda p: (soup.find("meta", attrs={"property": p}) or soup.find("meta", attrs={"name": p}) or {}).get("content")
    p = g("product:price:amount") or g("og:price:amount")
    if p: out.append(("og", SB.num(p), g("product:price:currency") or g("og:price:currency"), None))
    ip = soup.find(attrs={"itemprop": "price"})
    if ip: out.append(("itemprop", SB.num(ip.get("content") or ip.get_text()), None, None))
    return out


def main_text(soup):
    """نص الجزء بتاع الكتاب: من الـh1 لحد أول عنوان «كتب مشابهة/ذات صلة» (أو 80 نص)."""
    h1 = soup.find("h1")
    if not h1: return "", False
    parts = [h1.get_text(" ", strip=True)]
    cut = False
    for el in h1.find_all_next(string=True, limit=400):
        par = el.parent
        if par is None or par.name in ("script", "style", "option", "title", "noscript"): continue
        t = el.strip()
        if not t: continue
        if par.name in ("h2", "h3", "h4", "h5", "span", "div", "p", "strong") and len(t) < 60 and RELATED.search(t): cut = True; break
        parts.append(t)
        if len(parts) > 80: break
    return " ".join(parts), cut


def check(st, books, per, rnd, out_dir):
    res = {"id": st["id"], "name": st["name"], "books": []}
    pr = [x for x in books if x.get("p") and x.get("u")]
    if not pr: res["note"] = "مفيش كتب بسعر"; return res
    top = Counter(x["p"] for x in pr).most_common(1)[0][0]
    rep = [x for x in pr if x["p"] == top]
    pick = rnd.sample(rep, min(2, len(rep)))
    rest = [x for x in pr if x not in pick]
    pick += rnd.sample(rest, min(per - len(pick), len(rest)))
    http = SB.Polite(st["base"])
    for x in pick:
        r = http.get(x["u"])
        if r is None and not http.bad.get("ممنوع في robots.txt"): time.sleep(5); r = http.get(x["u"])     # مرة تانية لو الموقع بطيء
        e = {"t": x["t"], "u": x["u"], "p": x["p"], "o": x.get("o"), "c": x.get("c"), "st": x.get("st"), "d": x.get("d")}
        if r is None:
            e["v"] = "fetch_fail"; e["why"] = http.summary(); res["books"].append(e); continue
        html = r.text
        soup = BeautifulSoup(html, "html.parser")
        s = structured(html, soup)
        if "/products/" in urlparse(x["u"]).path and (st.get("shop") is not False):
            j = http.get(x["u"].split("?")[0].rstrip("/") + ".js")
            try:
                jd = j.json() if j is not None else None
                if jd and jd.get("variants"):
                    v = next((v for v in jd["variants"] if v.get("available")), jd["variants"][0])
                    s.append(("shopify.js", (v.get("price") or 0) / 100, None, bool(v.get("available"))))
            except Exception: pass
        mt, cut = main_text(soup)
        mn = nums(mt)
        e["struct"] = s
        e["in_main"] = any(close(x["p"], v) for v in mn)
        body = soup.body.get_text(" ") if soup.body else ""
        e["in_page"] = any(close(x["p"], v) for v in nums(body))
        e["related_cut"] = cut
        e["page_out"] = bool(OUT.search(mt))
        sp = [v for (_, v, _, _) in s if v]
        zero = bool(s) and all((v is None or v == 0) for (_, v, _, _) in s)
        avail = [a for (_, _, _, a) in s if a is not None]
        if sp and any(close(x["p"], v) for v in sp): e["v"] = "ok_struct"
        elif sp and x.get("o") and any(close(x["o"], v) for v in sp): e["v"] = "ok_old"      # المتسجل قبل الخصم؟ بيتراجع
        elif sp: e["v"] = "mismatch"
        elif zero: e["v"] = "no_price_on_page"                                              # زي بيت الكتب: المتجر بيقول صراحةً مفيش سعر
        elif e["in_main"]: e["v"] = "ok_text"
        else: e["v"] = "not_found"
        if x.get("st") is not False and ((avail and not any(avail)) or (e["page_out"] and not avail)): e["out_flag"] = True
        if e["v"] not in ("ok_struct", "ok_text"):
            d = os.path.join(out_dir, "pages", st["id"]); os.makedirs(d, exist_ok=True)
            with open(os.path.join(d, f"{len(os.listdir(d))}.html"), "w", encoding="utf-8") as f: f.write(f"<!-- {x['u']} -->\n" + html[:300000])
        res["books"].append(e)
    c = Counter(b["v"] for b in res["books"])
    res["summary"] = dict(c)
    res["out_flags"] = sum(1 for b in res["books"] if b.get("out_flag"))
    fails = {k: v for k, v in http.bad.items()}
    with LOCK: print(f"== {st['id']}: {dict(c)} | متاح عندنا ونافد عندهم: {res['out_flags']} | {fails or ''}", flush=True)
    os.makedirs(os.path.join(out_dir, "stores"), exist_ok=True)
    json.dump(res, open(os.path.join(out_dir, "stores", st["id"] + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--per", type=int, default=6)
    ap.add_argument("--ids", default="")
    ap.add_argument("--out", default="audit")
    ap.add_argument("--workers", type=int, default=25)
    ap.add_argument("--seed", type=int, default=2027)
    a = ap.parse_args()
    stores = [s for s in json.load(open("scraper/stores.json", encoding="utf-8")) if not s.get("skip")]
    if a.ids: want = {x.strip() for x in a.ids.split(",")}; stores = [s for s in stores if s["id"] in want]
    by = defaultdict(list)
    for x in json.load(open("data/books.json", encoding="utf-8"))["books"]: by[x["s"]].append(x)
    os.makedirs(a.out, exist_ok=True)
    rnd = random.Random(a.seed)
    jobs = [(s, by.get(s["id"], []), random.Random(rnd.random())) for s in stores if by.get(s["id"])]
    with ThreadPoolExecutor(a.workers) as ex:
        def safe(j):
            try: return check(j[0], j[1], a.per, j[2], a.out)
            except Exception as e: print("خطأ في", j[0]["id"], type(e).__name__, e, flush=True); return {"id": j[0]["id"], "note": f"خطأ: {type(e).__name__}"}
        rs = list(ex.map(safe, jobs))
    json.dump(rs, open(os.path.join(a.out, "report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    lines = ["| المتجر | النتيجة | متاح عندنا ونافد عندهم |", "|---|---|---|"]
    for r in sorted(rs, key=lambda r: -sum(v for k, v in r.get("summary", {}).items() if k not in ("ok_struct", "ok_text"))):
        lines.append(f"| {r['id']} | {r.get('summary', r.get('note'))} | {r.get('out_flags', 0)} |")
    open(os.path.join(a.out, "report.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")


if __name__ == "__main__":
    main()
