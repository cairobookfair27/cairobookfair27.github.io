#!/usr/bin/env python3
"""بيجيب قوايم كتب الكتّاب من صفحاتهم على أبجد (abjjad.com)، علشان نربطها بكتب المتاجر اللي من غير مؤلف.
بيشتغل من .github/workflows/author-books.yml، وبيكتب في tools/authors_src/abjjad.jsonl، وبعده tools/build_author_books.py.

- صفحات الكتّاب: اللي المهمة المجدولة لقتها (سطور found.jsonl اللي src فيها abjjad)، وكل صفحة بتتحدّث مرة كل 7 أيام.
- كتّاب قايمة الانتظار (tools/authors_src/queue.json): بيدوّر عليهم في بحث أبجد نفسه، ولو البحث ممنوع في robots.txt
  أو مش شغال، بيوقف البحث ويكمّل الصفحات المعروفة بس.
- نفس قواعد السحب: بيحترم robots.txt، وصفحة واحدة في الثانية، وبيقول مين هو في الـUser-Agent، ومفيش أي تحايل على حماية.
  لو أبجد رفض (403 أو 429) بيقف خالص."""
import argparse, json, os, re, sys, time
from urllib.parse import urljoin, quote, urlparse, unquote

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scrape_books as SB                    # Polite (robots.txt + طلب في الثانية) وlog
import fill_authors as F
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools/authors_src")
BOOK_RX = re.compile(r"/book/\d+/")
AUTH_RX = re.compile(r"/author/(\d+)/")


def jl(p):
    return [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()] if os.path.exists(p) else []


def titles_in(html, base):
    """عناوين الكتب في صفحة كاتب: نص لينك الكتاب، ولو فاضي ناخد الاسم من الرابط نفسه."""
    soup = BeautifulSoup(html, "html.parser"); out = []
    for a in soup.find_all("a", href=True):
        h = a["href"]
        if not BOOK_RX.search(h): continue
        t = a.get_text(" ", strip=True)
        if not t or len(t) > 200:
            seg = [s for s in urlparse(h).path.split("/") if s]
            t = unquote(seg[2]).replace("-", " ") if len(seg) > 2 else ""
        t = re.sub(r"\s*\((?:كتاب إلكتروني|كتاب صوتي)\)\s*", " ", t).strip()
        if t and t not in out: out.append(t)
    return out, soup


def next_pages(soup, url):
    """لينكات الصفحات التانية لنفس الكاتب (?page=2 …)."""
    aid = AUTH_RX.search(url); out = []
    for a in soup.find_all("a", href=True):
        u = urljoin(url, a["href"])
        if aid and f"/author/{aid.group(1)}/" in u and re.search(r"[?&]page=\d+", u) and u not in out: out.append(u)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="https://www.abjjad.com")
    ap.add_argument("--search", default="/search?q={q}", help="شكل رابط البحث في أبجد")
    ap.add_argument("--budget", type=int, default=600, help="ثواني")
    ap.add_argument("--max-search", type=int, default=60)
    ap.add_argument("--src", default=SRC)
    a = ap.parse_args()
    t0 = time.time(); src = a.src
    stp = os.path.join(src, "abjjad_state.json")
    try: state = json.load(open(stp, encoding="utf-8"))
    except (OSError, ValueError): state = {}
    state.setdefault("fetched", {}); state.setdefault("searched", {})
    http = SB.Polite(a.base)
    if http.rp is not None and not http.rp.can_fetch(SB.UA, a.base + "/author/1/x/books"):
        SB.log("أبجد: صفحات الكتّاب ممنوعة في robots.txt، مش هنسحب حاجة"); return
    rows = jl(os.path.join(src, "found.jsonl")) + jl(os.path.join(src, "abjjad.jsonl"))
    pages = {}                                          # رابط صفحة الكاتب ← اسمه عندنا
    for r in rows:
        u = r.get("url", "")
        if "abjjad.com/author/" in u or (a.base in u and "/author/" in u): pages.setdefault(u, r.get("a"))
    new_rows = []; stop = False

    def fetch_author(url, name):
        nonlocal stop
        got = []; todo = [url]; seen = set()
        while todo and len(seen) < 15 and time.time() - t0 < a.budget:
            u = todo.pop(0)
            if u in seen: continue
            seen.add(u)
            r = http.get(u)
            if r is None:
                if any(k in http.bad for k in ("HTTP 403", "HTTP 429")): stop = True
                break
            ts, soup = titles_in(r.text, u)
            got += [t for t in ts if t not in got]
            todo += [x for x in next_pages(soup, u) if x not in seen]
        state["fetched"][url] = time.time()
        if got: new_rows.append({"a": name, "src": "abjjad", "url": url, "books": got, "added": time.strftime("%Y-%m-%d"), "by": "actions"})
        SB.log(f"   {name}: {len(got)} كتاب ← {url}")

    # 1) صفحات معروفة ماتحدّثتش من 7 أيام
    for url, name in pages.items():
        if stop or time.time() - t0 > a.budget: break
        if time.time() - state["fetched"].get(url, 0) < 7 * 86400: continue
        fetch_author(url, name)
    # 2) كتّاب قايمة الانتظار: بحث أبجد
    try: queue = json.load(open(os.path.join(src, "queue.json"), encoding="utf-8")).get("q", [])
    except (OSError, ValueError): queue = []
    known = {F.akey(n) for n in pages.values() if n}
    n = 0; misses = 0
    for name in queue:
        if stop or n >= a.max_search or time.time() - t0 > a.budget: break
        k = F.akey(name)
        if k in known or time.time() - state["searched"].get(name, 0) < 30 * 86400: continue
        n += 1; state["searched"][name] = time.time()
        r = http.get(urljoin(a.base, a.search.format(q=quote(name))))
        if r is None:
            why = http.summary()
            if "robots" in why or "HTTP 404" in why or "HTTP 403" in why or "HTTP 429" in why:
                SB.log(f"أبجد: البحث مش متاح ({why})، هنكمّل بالصفحات المعروفة بس"); break
            continue
        soup = BeautifulSoup(r.text, "html.parser"); hits = []; seen_names = []
        for x in soup.find_all("a", href=True):
            m = AUTH_RX.search(x["href"])
            if not m: continue
            seg = [z for z in urlparse(x["href"]).path.split("/") if z]
            slug = unquote(seg[2]).replace("-", " ") if len(seg) > 2 else ""
            txt = x.get_text(" ", strip=True)
            if len(seen_names) < 4: seen_names.append(txt[:40] or slug[:40])
            if F.akey(txt) == k or F.akey(slug) == k:          # الاسم في اللينك نفسه أو في الرابط
                u = urljoin(a.base, x["href"].split("?")[0].rstrip("/"))
                u = u if u.endswith("/books") else u + "/books"
                if u not in hits: hits.append(u)
        if not hits and misses < 5:
            misses += 1; SB.log(f"   {name}: مالقيتش صفحة بنفس الاسم بالظبط" + (f" (الكتّاب في النتايج: {' | '.join(seen_names)})" if seen_names else " (مفيش كتّاب في النتايج)"))
        for u in hits[:2]:                                # لو فيه اتنين بنفس الاسم: build_author_books بيختار اللي كتبه في المتاجر
            if time.time() - t0 > a.budget: break
            fetch_author(u, name); known.add(k)
    with open(os.path.join(src, "abjjad.jsonl"), "a", encoding="utf-8") as f:
        for r in new_rows: f.write(json.dumps(r, ensure_ascii=False) + "\n")
    with open(stp, "w", encoding="utf-8") as f: json.dump(state, f, ensure_ascii=False)
    SB.log(f"أبجد: {len(new_rows)} كاتب، {sum(len(r['books']) for r in new_rows)} عنوان" + (f" — {http.summary()}" if http.bad else "") + (" — وقفنا عشان أبجد رفض" if stop else ""))


if __name__ == "__main__":
    main()
