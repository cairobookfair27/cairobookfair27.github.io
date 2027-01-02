#!/usr/bin/env python3
"""فحص متاجر بعينها: بيجيب robots.txt والصفحة الرئيسية وأول الـsitemaps وكام صفحة شكلها صفحة كتاب، ويحفظهم
علشان نعرف نكتب قراية صح للمتاجر اللي بتطلّع صفر. بيتشغل يدوي من .github/workflows/probe.yml، والعينات بتتحفظ
في فرع لوحدها (probe-…) مش في main.
نفس قواعد السحب: robots.txt (من Polite في scrape_books.py)، وصفحة في الثانية، وهويتنا الحقيقية. مابيجيبش
غير حوالي 12 صفحة من كل متجر.
تشغيل: python scraper/probe.py --ids alminhaj,dartaybaa --out probe_out"""
import argparse, json, os, re, sys
from urllib.parse import urljoin, urlparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scrape_books as SB

LINK_HINT = re.compile(r"/(product|products|p|book|books|kitab|kotob|item|shop|store|ar/p|livre|libri)[/-]?|/p\d+|[?&](id|product_id)=", re.I)
BAD_HINT = re.compile(r"(login|signup|register|cart|account|policy|privacy|terms|about|contact|faq|blog|news|من-نحن|سياسة|الشروط|اتصل|\.pdf$|\.jpe?g$|\.png$|\.webp$)", re.I)


# مفاتيح API بتاعة المواقع نفسها (زي Google Maps/Firebase في صفحاتهم): بتتشال قبل الحفظ،
# عشان فرع الفحص Public وGitHub بيطلّع عليها تنبيه «Secret scanning»، ومش محتاجينها في التشخيص
SECRET_RX = re.compile(r"AIza[0-9A-Za-z_\-]{35}|sk_live_[0-9A-Za-z]{16,}|ghp_[0-9A-Za-z]{36}|xox[abprs]-[0-9A-Za-z-]{10,}")


def save(d, name, text):
    os.makedirs(d, exist_ok=True)
    text = SECRET_RX.sub("[مفتاح-اتشال]", text)
    with open(os.path.join(d, name), "w", encoding="utf-8") as f: f.write(text)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids", required=True)
    ap.add_argument("--stores", default="scraper/stores.json")
    ap.add_argument("--out", default="probe_out")
    ap.add_argument("--pages", type=int, default=4)
    ap.add_argument("--urls", default="", help="روابط بعينها نجيبها كمان (مفصولة بمسافة)، على دومين المتجر بس")
    a = ap.parse_args()
    S = {s["id"]: s for s in json.load(open(a.stores, encoding="utf-8"))}
    for sid in [x.strip() for x in a.ids.split(",") if x.strip()]:
        st = S.get(sid)
        if not st: print("مش موجود:", sid); continue
        d = os.path.join(a.out, sid); base = st["base"]; meta = {"id": sid, "base": base, "fetched": []}
        print(f"== {sid} {base}", flush=True)
        try:
            rr = SB.S.get(urljoin(base, "/robots.txt"), timeout=20)
            save(d, "robots.txt", f"# HTTP {rr.status_code}\n" + rr.text[:20000]); meta["robots_status"] = rr.status_code
        except Exception as e:
            save(d, "robots.txt", f"# خطأ: {type(e).__name__}: {e}"); meta["robots_error"] = f"{type(e).__name__}: {str(e)[:300]}"
        http = SB.Polite(base)

        def get(u, name):
            r = http.get(u)
            meta["fetched"].append({"url": u, "ok": r is not None, "status": getattr(r, "status_code", None),
                                    "final": getattr(r, "url", None), "ctype": (r.headers.get("content-type") if r is not None else None),
                                    "server": (r.headers.get("server") if r is not None else None), "why": http.summary()})
            if r is not None: save(d, name, f"<!-- {u} -->\n" + r.text[:300000])
            return r

        home = get(base.rstrip("/") + "/", "home.html")
        sms = []
        try:
            txt = open(os.path.join(d, "robots.txt"), encoding="utf-8").read()
            sms = re.findall(r"(?im)^\s*sitemap:\s*(\S+)", txt)
        except OSError: pass
        sms = list(dict.fromkeys(sms + [urljoin(base, "/sitemap.xml"), urljoin(base, "/sitemap_index.xml")]))[:4]
        links = []
        for i, u in enumerate(sms):
            r = get(u, f"sitemap{i}.xml")
            if r is None: continue
            locs = re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", r.text)
            subs = [x for x in locs if re.search(r"sitemap|\.xml", x, re.I)]
            for j, x in enumerate([x for x in subs if re.search(r"product|book|منتج", x, re.I)][:2]):
                r2 = get(x, f"sitemap{i}_{j}.xml")
                if r2 is not None: locs += re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", r2.text)
            links += [x for x in locs if not re.search(r"\.xml", x, re.I)]
        if home is not None:
            links += [urljoin(base, h) for h in re.findall(r'href="([^"#]+)"', home.text)]
        host = urlparse(base).netloc.replace("www.", "")
        cand = [u for u in dict.fromkeys(links) if urlparse(u).netloc.replace("www.", "") == host and LINK_HINT.search(u) and not BAD_HINT.search(u)]
        meta["candidates"] = cand[:40]
        extra = [u for u in a.urls.split() if urlparse(u).netloc.replace("www.", "") == host][:8]
        for k, u in enumerate(extra + cand[:a.pages]):
            get(u, f"page{k}.html")
        sa = st.get("salla_api")                                    # متاجر سلة اللي كتبها بتتحمّل بجافاسكريبت: نفس طلب صفحة المتجر في متصفح الزائر
        if sa:
            try:
                ar = SB.S.get("https://api.salla.dev/robots.txt", timeout=20)
                save(d, "api-robots.txt", f"# HTTP {ar.status_code}\n" + ar.text[:20000])
            except Exception as e: save(d, "api-robots.txt", f"# خطأ: {type(e).__name__}: {e}")
            ah = SB.Polite("https://api.salla.dev")
            for n, u in enumerate(SB.salla_api_urls(sa)[:2]):
                r = ah.get(u, headers=SB.salla_api_headers(sa, st))
                meta["fetched"].append({"url": u, "ok": r is not None, "status": getattr(r, "status_code", None), "why": ah.summary()})
                if r is not None: save(d, f"api{n}.json", r.text[:300000])
        save(d, "meta.json", json.dumps(meta, ensure_ascii=False, indent=1))
        print("   ", json.dumps({x["url"][-60:]: x["status"] or x["why"] for x in meta["fetched"]}, ensure_ascii=False)[:600], flush=True)


if __name__ == "__main__":
    main()
