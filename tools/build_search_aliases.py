#!/usr/bin/env python3
"""يبني data/search-aliases.json لقاموس البحث (طلب عمر):
  lat: [اسم/عنوان بالحروف اللاتيني (lowercase من غير علامات), الكتابة العربية, a=كاتب / b=كتاب] — عشان «Murakami» أو «One Hundred Years of Solitude»
       يلاقي الكتب العربية. المصادر: tools/search_src/aliases.json (latin)، والعناوين الأصلية (ot) في data/world-lit.json،
       وأسامي الكتّاب العالميين في data/intl_authors.json.
  var: مجموعات طرق كتابة عربية لنفس الاسم (ماركيز/ماركث…) من aliases.json وكمان من intl_authors.json (ar فيها أكتر من كتابة).
  tr:  [المترجم, عدد ترجماته في أدب من حول العالم] — عشان البحث بالمترجم.
تشغيل: python tools/build_search_aliases.py"""
import json, os, re, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding="utf-8"))


def lat(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    return " ".join(re.sub(r"[^a-z0-9]+", " ", s).split())


def main():
    src = J("tools", "search_src", "aliases.json")
    L = {}
    for k, v in src["latin"].items():
        if lat(k): L.setdefault(lat(k), (v, "a"))
    wl = J("data", "world-lit.json")
    tr = {}
    for r in wl["regions"]:
        for c in r["countries"]:
            for w in c["works"]:
                ot = w.get("ot") or ""
                if ot and not re.search(r"[\u0600-\u06FF]", ot) and len(lat(ot)) >= 4: L.setdefault(lat(ot), (w["t"], "b"))
                for t in re.split(r"\s*[،,/&]\s*", w.get("tr") or ""):
                    t = t.strip()
                    if len(t) >= 5: tr[t] = tr.get(t, 0) + 1
    ia = J("data", "intl_authors.json")
    V = [list(g) for g in src["variants"]]
    for a in ia.get("authors", []):
        ar = [x for x in a.get("ar") or [] if x]
        if a.get("en") and ar: L.setdefault(lat(a["en"]), (ar[0], "a"))
        if len(ar) > 1: V.append(ar)
    out = {"lat": sorted([k, v, kd] for k, (v, kd) in L.items()), "var": V, "tr": sorted(([k, n] for k, n in tr.items()), key=lambda x: -x[1])}
    with open(os.path.join(ROOT, "data", "search-aliases.json"), "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"search-aliases: {len(out['lat'])} اسم لاتيني، {len(V)} مجموعة كتابة، {len(out['tr'])} مترجم")


if __name__ == "__main__":
    main()
