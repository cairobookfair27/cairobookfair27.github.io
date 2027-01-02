#!/usr/bin/env python3
"""دار النشر العربية لأعمال «🌍 أدب من حول العالم» اللي مالهاش دار (طلب عمر)، من صفحات الكتب على أبجد.
بيشتغل من .github/workflows/worldlit-pubs.yml، وبيكتب في tools/worldlit_src/abjjad_pubs.jsonl، وبعده tools/build_worldlit.py
بيكمّل بيه `pub` للعمل اللي الدار بتاعته فاضية بس (مابيغيّرش دار متسجلة بمصدر).

بحث أبجد مش شغال من السكريبت (بيرجّع نفس النتايج مهما كان الاسم)، فبنلاقي الصفحات كده:
  1) لو مصدر العمل نفسه (src/psrc) صفحة كتاب على أبجد: بنفتحها على طول.
  2) الـsitemaps اللي أبجد نفسه معلن عنها في robots.txt: بندوّر فيها على رابط كاتب (/author/<رقم>/<اسم>) اسمه مطابق
     لاسم الكاتب، أو رابط كتاب (/book/<رقم>/<عنوان>) عنوانه مطابق للعنوان. مكان الوقوف بيتحفظ في abjjad_pubs_state.json.
  3) صفحة الكاتب ← كتاب عنوانه مطابق ← صفحة الكتاب.
في صفحة الكتاب: الدار من JSON-LD (publisher) أو خانة «الناشر/دار النشر». بتتاخد بس لو العنوان مطابق واسم الكاتب
بيشترك في كلمة مع الكاتب عندنا. نفس قواعد السحب: robots.txt، وصفحة في الثانية، وUser-Agent واضح، ولو أبجد رفض (403/429) بنقف."""
import argparse, gzip, io, json, os, re, sys, time
from urllib.parse import urljoin, urlparse, unquote

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scrape_books as SB
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "tools", "worldlit_src", "abjjad_pubs.jsonl")
STATE = os.path.join(ROOT, "tools", "worldlit_src", "abjjad_pubs_state.json")
BASE = "https://www.abjjad.com"
def is_abjjad(u):
    """الرابط على أبجد نفسه بس (abjjad.com أو www.abjjad.com)، مش أي دومين آخره أو فيه abjjad.com"""
    try: h = (urlparse(u).hostname or "").lower()
    except ValueError: return False
    return urlparse(u).scheme == "https" and h in ("abjjad.com", "www.abjjad.com")
BOOK_RX = re.compile(r"/book/(\d+)/([^/?#]+)")
AUTH_RX = re.compile(r"/author/(\d+)/([^/?#]+)")


def norm(s):
    s = re.sub(r"\(.*?\)|\[.*?\]", " ", str(s or "")).lower()
    s = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", s)
    for a, b in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ى", "ي"), ("ة", "ه"), ("ؤ", "و"), ("ئ", "ي")):
        s = s.replace(a, b)
    s = re.sub(r"^(ال)?(روايه|ديوان)\s+", "", re.sub(r"[^\w\s]", " ", s).replace("_", " ").strip())
    return " ".join(s.split())


def slug(u, rx):
    m = rx.search(urlparse(u).path)
    return norm(unquote(m.group(2)).replace("-", " ")) if m else ""


def toks(s):
    return {w for w in norm(s).split() if len(w) >= 3}


def jl(p):
    return [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()] if os.path.exists(p) else []


def missing():
    """الأعمال اللي مالهاش دار في data/world-lit.json ولسه مالقيناش ليها سطر."""
    d = json.load(open(os.path.join(ROOT, "data", "world-lit.json"), encoding="utf-8"))
    done = {(r["t"], r["a"]) for r in jl(OUT)}
    out = []
    for r in d["regions"]:
        for c in r["countries"]:
            for w in c["works"]:
                if w.get("pub") or (w["t"], w["a"]) in done: continue
                out.append({"t": w["t"], "a": w["a"], "c": c["id"], "src": [u for u in (w.get("src"), w.get("psrc")) if u]})
    return out


def parse_book(html):
    """العنوان والكتّاب والدار من صفحة كتاب على أبجد."""
    soup = BeautifulSoup(html, "html.parser")
    title, authors, pub = "", [], ""
    for s in soup.find_all("script", attrs={"type": "application/ld+json"}):
        try: data = json.loads(s.string or "")
        except Exception: continue
        for o in (data if isinstance(data, list) else [data]):
            if not isinstance(o, dict) or "Book" not in str(o.get("@type")): continue
            title = title or str(o.get("name") or "")
            au = o.get("author") or []
            for a in (au if isinstance(au, list) else [au]):
                n = a.get("name") if isinstance(a, dict) else a
                if n: authors.append(str(n))
            p = o.get("publisher")
            p = p.get("name") if isinstance(p, dict) else p
            if p and not pub: pub = str(p)
    if not title:
        h = soup.find("h1"); title = h.get_text(" ", strip=True) if h else ""
    if not authors:
        authors = [a.get_text(" ", strip=True) for a in soup.find_all("a", href=AUTH_RX)][:4]
    if not pub:
        for lab in soup.find_all(string=re.compile(r"^\s*(دار النشر|الناشر)\s*:?\s*$")):
            el = lab.parent
            nxt = el.find_next("a") or el.find_next(string=True)
            v = (nxt.get_text(" ", strip=True) if hasattr(nxt, "get_text") else str(nxt or "")).strip(" :")
            if v and len(v) < 80: pub = v; break
    return title.strip(), authors, pub.strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--budget", type=int, default=480, help="ثواني")
    a = ap.parse_args()
    t0 = time.time(); left = lambda: a.budget - (time.time() - t0)
    todo = missing()
    SB.log(f"أبجد/دور النشر: {len(todo)} عمل من غير دار")
    if not todo: return
    http = SB.Polite(BASE)
    if http.rp is not None and not http.rp.can_fetch(SB.UA, BASE + "/book/1/x"):
        SB.log("أبجد: صفحات الكتب ممنوعة في robots.txt، مش هنسحب حاجة"); return
    st = json.load(open(STATE, encoding="utf-8")) if os.path.exists(STATE) else {}
    st.setdefault("done_maps", []); st.setdefault("books", {}); st.setdefault("authors", {})
    want_t = {norm(w["t"]): w for w in todo}
    want_a = {}
    for w in todo: want_a.setdefault(norm(w["a"]), []).append(w)
    found, stop = [], False

    def refused():
        return any(k in http.bad for k in ("HTTP 403", "HTTP 429"))

    def try_book(url, w):
        r = http.get(url)
        if r is None: return False
        t, au, pub = parse_book(r.text)
        ok_t = norm(t) == norm(w["t"]) or norm(t).startswith(norm(w["t"]) + " ")
        ok_a = bool(toks(" ".join(au)) & toks(w["a"]))
        SB.log(f"   {w['t']}: «{t}» / {' و'.join(au) or '?'} / الدار: {pub or '?'} {'✓' if ok_t and ok_a and pub else '✗'}")
        if ok_t and ok_a and pub:
            found.append({"t": w["t"], "a": w["a"], "c": w["c"], "pub": pub, "url": url, "abt": t, "aba": au})
            return True
        return False

    # 1) مصدر العمل نفسه صفحة كتاب على أبجد
    for w in list(todo):
        if left() < 20 or refused(): break
        u = next((x for x in w["src"] if is_abjjad(x) and BOOK_RX.search(x)), None)
        if u and try_book(u, w): todo.remove(w)

    # 2) الـsitemaps المعلنة في robots.txt: روابط كتّاب وكتب بأسامي مطابقة
    maps = [m for m in http.sitemaps if is_abjjad(m)][:5]
    queue = [m for m in maps if m not in st["done_maps"]]
    SB.log(f"أبجد: sitemaps في robots.txt: {len(maps)}، فاضل: {len(queue)}")
    while queue and left() > 60 and not refused():
        m = queue.pop(0)
        r = http.get(m)
        if r is None: st["done_maps"].append(m); continue
        body = r.content
        if m.endswith(".gz") or body[:2] == b"\x1f\x8b":
            try: body = gzip.decompress(body)
            except Exception: pass
        locs = re.findall(rb"<loc>\s*([^<\s]+)\s*</loc>", body)
        locs = [l.decode("utf-8", "ignore") for l in locs]
        kids = [l for l in locs if re.search(r"sitemap|\.xml", l, re.I) and is_abjjad(l)]
        if kids:
            queue = [k for k in kids if k not in st["done_maps"]] + queue
        for l in locs:
            s = slug(l, BOOK_RX)
            if s and s in want_t: st["books"].setdefault(s, l)
            s = slug(l, AUTH_RX)
            if s and s in want_a: st["authors"].setdefault(s, re.sub(r"(/author/\d+/[^/?#]+).*", r"\1", l))
        st["done_maps"].append(m)
        SB.log(f"   {m}: {len(locs)} رابط (كتب مطابقة لحد دلوقتي {len(st['books'])}، كتّاب {len(st['authors'])})")

    # 3) صفحات الكتب المطابقة، وبعدين صفحات الكتّاب
    for w in list(todo):
        if left() < 15 or refused(): break
        u = st["books"].get(norm(w["t"]))
        if u and try_book(u, w): todo.remove(w)
    for w in list(todo):
        if left() < 15 or refused(): break
        au = st["authors"].get(norm(w["a"]))
        if not au: continue
        r = http.get(au.rstrip("/") + "/books")
        if r is None: continue
        soup = BeautifulSoup(r.text, "html.parser")
        for x in soup.find_all("a", href=BOOK_RX):
            txt = norm(x.get_text(" ", strip=True)) or slug(x["href"], BOOK_RX)
            if txt == norm(w["t"]) or txt.startswith(norm(w["t"]) + " "):
                if try_book(urljoin(au, x["href"]), w): todo.remove(w)
                break

    if found:
        with open(OUT, "a", encoding="utf-8") as fh:
            for f in found: fh.write(json.dumps(f, ensure_ascii=False) + "\n")
    with open(STATE, "w", encoding="utf-8") as fh:
        json.dump(st, fh, ensure_ascii=False, indent=0)
    SB.log(f"أبجد/دور النشر: لقينا الدار لـ{len(found)} عمل" + (f" — {http.summary()}" if http.bad else "") + (" — وقفنا عشان أبجد رفض" if refused() else ""))


if __name__ == "__main__":
    main()
