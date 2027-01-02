#!/usr/bin/env python3
"""بيجيب قوايم كتب الكتّاب من صفحاتهم على أبجد (abjjad.com)، علشان نربطها بكتب المتاجر اللي من غير مؤلف.
بيشتغل من .github/workflows/author-books.yml، وبيكتب في tools/authors_src/abjjad.jsonl، وبعده tools/build_author_books.py.

- صفحات الكتّاب: اللي المهمة المجدولة لقتها (سطور found.jsonl اللي src فيها abjjad). الجديدة الأول، وبعدين الباقي بالدور،
  وبيكتب العناوين الجديدة بس (مفيش سطر جديد لو الصفحة ماتغيرتش).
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


def find_search(http, base):
    """رابط البحث من فورم البحث في الصفحة الرئيسية لأبجد نفسها (GET بس)، بدل ما نخمّنه. بيرجع شكل الرابط فيه {q} أو None."""
    r = http.get(urljoin(base, "/"))
    if r is None: return None
    soup = BeautifulSoup(r.text, "html.parser")
    for f in soup.find_all("form"):
        if (f.get("method") or "get").lower() != "get": continue
        inp = f.find("input", attrs={"type": "search"}) or next((i for i in f.find_all("input", attrs={"name": True})
                  if (i.get("type") or "text").lower() in ("text", "search") and re.search(r"q|search|keyword|term|query|بحث", i["name"] + " " + (i.get("placeholder") or ""), re.I)), None)
        if inp is None or not inp.get("name"): continue
        act = urljoin(base, f.get("action") or "/")
        extra = "".join(f"&{quote(i['name'])}={quote(i.get('value') or '')}" for i in f.find_all("input", attrs={"type": "hidden", "name": True}))
        return act + ("&" if "?" in act else "?") + quote(inp["name"]) + "={q}" + extra
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="https://www.abjjad.com")
    ap.add_argument("--search", default="auto", help="شكل رابط البحث في أبجد ({q} مكان الاسم)، أو auto = من فورم البحث في الصفحة الرئيسية")
    ap.add_argument("--budget", type=int, default=600, help="ثواني")
    ap.add_argument("--max-search", type=int, default=60)
    ap.add_argument("--src", default=SRC)
    ap.add_argument("--per-run", type=int, default=15, help="كام صفحة كاتب قديمة تقريبًا في كل تشغيلة (علشان الدور يلف)")
    a = ap.parse_args()
    t0 = time.time(); src = a.src
    stp = os.path.join(src, "abjjad_state.json")
    try: state = json.load(open(stp, encoding="utf-8"))
    except (OSError, ValueError): state = {}
    state.pop("fetched", None); state.setdefault("searched", {}); state0 = json.dumps(state, sort_keys=True)
    http = SB.Polite(a.base)
    if http.rp is not None and not http.rp.can_fetch(SB.UA, a.base + "/author/1/x/books"):
        SB.log("أبجد: صفحات الكتّاب ممنوعة في robots.txt، مش هنسحب حاجة"); return
    mine = jl(os.path.join(src, "abjjad.jsonl"))
    rows = jl(os.path.join(src, "found.jsonl")) + mine
    have = {}                                           # رابط ← العناوين اللي اتسجلت قبل كده (علشان نكتب الجديد بس)
    for r in mine: have.setdefault(r.get("url", ""), set()).update(r.get("books") or [])
    pages = {}                                          # رابط صفحة الكاتب ← اسمه عندنا
    for r in rows:
        u = r.get("url", "")
        try: pu = urlparse(u)
        except ValueError: continue
        if pu.scheme == "https" and (pu.hostname or "").lower() in ("abjjad.com", "www.abjjad.com", (urlparse(a.base).hostname or "").lower()) and pu.path.startswith("/author/"):   # صفحات كتّاب على أبجد بس
            pages.setdefault(u, r.get("a"))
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
        fresh = [t for t in got if t not in have.get(url, set())]
        if fresh:
            new_rows.append({"a": name, "src": "abjjad", "url": url, "books": fresh, "added": time.strftime("%Y-%m-%d"), "by": "actions"})
            have.setdefault(url, set()).update(fresh)
        SB.log(f"   {name}: {len(got)} كتاب" + (f" ({len(fresh)} جديد)" if fresh else "") + f" ← {url}")

    # 1) صفحات الكتّاب: الجديدة (اللي لسه مااتقرتش) الأول، وبعدين الباقي بالدور. من غير سجل بيترفع كل مرة:
    #    كل تشغيلة (كل 5 دقايق) بتبدأ من مكان مختلف في القايمة حسب الوقت، فكل الصفحات بتتحدّث بالتتابع.
    urls = sorted(pages)
    new = [u for u in urls if u not in have]
    old = [u for u in urls if u in have]
    if old:
        off = (int(time.time() // 300) * a.per_run) % len(old)
        old = old[off:] + old[:off]
    for url in new + old:
        if stop or time.time() - t0 > a.budget: break
        fetch_author(url, pages[url])
    # 2) كتّاب قايمة الانتظار: بحث أبجد
    try: queue = json.load(open(os.path.join(src, "queue.json"), encoding="utf-8")).get("q", [])
    except (OSError, ValueError): queue = []
    known = {F.akey(n) for n in pages.values() if n}
    n = 0; misses = 0
    search = a.search if a.search != "auto" else find_search(http, a.base)
    SB.log(f"أبجد: رابط البحث: {search or 'مالقيناش فورم بحث، هنكمّل بالصفحات المعروفة بس'}")
    tried = []; results_seen = {}                                   # لو نتايج البحث هي هي مهما كان الاسم، يبقى البحث مش شغال
    for name in ([] if not search else queue):
        if stop or n >= a.max_search or time.time() - t0 > a.budget: break
        k = F.akey(name)
        if k in known or time.time() - state["searched"].get(name, 0) < 30 * 86400: continue
        n += 1; state["searched"][name] = time.time(); tried.append(name)
        r = http.get(urljoin(a.base, search.format(q=quote(name))))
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
        sig = tuple(sorted({AUTH_RX.search(x["href"]).group(1) for x in soup.find_all("a", href=True) if AUTH_RX.search(x["href"])}))
        results_seen[sig] = results_seen.get(sig, 0) + 1
        if n >= 5 and len(results_seen) == 1:
            SB.log("أبجد: نتايج البحث هي هي مهما كان الاسم، يعني البحث مش شغال بالشكل ده. وقفنا البحث"); 
            for nm in tried: state["searched"].pop(nm, None)
            break
        if not hits and misses < 5:
            misses += 1; SB.log(f"   {name}: مالقيتش صفحة بنفس الاسم بالظبط" + (f" (الكتّاب في النتايج: {' | '.join(seen_names)})" if seen_names else " (مفيش كتّاب في النتايج)"))
        for u in hits[:2]:                                # لو فيه اتنين بنفس الاسم: build_author_books بيختار اللي كتبه في المتاجر
            if time.time() - t0 > a.budget: break
            fetch_author(u, name); known.add(k)
    with open(os.path.join(src, "abjjad.jsonl"), "a", encoding="utf-8") as f:
        for r in new_rows: f.write(json.dumps(r, ensure_ascii=False) + "\n")
    if json.dumps(state, sort_keys=True) != state0:
        with open(stp, "w", encoding="utf-8") as f: json.dump(state, f, ensure_ascii=False)
    SB.log(f"أبجد: {len(new_rows)} كاتب، {sum(len(r['books']) for r in new_rows)} عنوان" + (f" — {http.summary()}" if http.bad else "") + (" — وقفنا عشان أبجد رفض" if stop else ""))


if __name__ == "__main__":
    main()
