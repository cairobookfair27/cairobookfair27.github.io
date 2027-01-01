#!/usr/bin/env python3
"""يبني data/world-lit.json («🌍 أدب من حول العالم») من ملفات البحث في tools/worldlit_src/*.json.
كل ملف = منطقة بحث ({"region","countries":[{id,name,adj,works:[...]}]}، الشكل في SPEC.md).
هنا بيتحدد ترتيب المناطق والبلاد في الموقع، وبيتشال أي عمل ناقصه عنوان أو كاتب أو مصدر، وأي عمل مكرر.
تشغيل: python tools/build_worldlit.py"""
import json, os, re, glob, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "worldlit_src")
OUT = os.path.join(ROOT, "data", "world-lit.json")

# المناطق زي ما بتظهر في الموقع، والبلاد بالترتيب ده (أي بلد مش هنا بيتحط في آخر منطقته حسب ملف البحث)
REGIONS = [
    ("arab", "الوطن العربي", "🌙", ["eg", "sd", "ly", "tn", "dz", "ma", "mr", "sa", "qa", "om", "ye", "ae", "kw", "bh",
                                  "iq", "sy", "lb", "jo", "ps", "so", "dj", "km"]),
    ("africa", "أفريقيا", "🌍", ["ng", "cm", "gh", "za", "ke", "sn", "tz", "zw", "et", "er", "ug", "rw", "cd", "cg", "mz", "ao",
                              "ml", "gn", "ci", "td", "ss", "bw", "mg", "bf", "bj", "tg", "ne", "zm", "mw", "na", "ls", "sl", "lr", "gm", "cv", "ga"]),
    ("easia", "شرق آسيا", "🏯", ["jp", "cn", "tw", "kr", "kp", "mn", "vn", "th", "kh", "la", "mm", "my", "sg", "id", "ph"]),
    ("asia", "آسيا", "🕌", ["in", "pk", "bd", "lk", "np", "af", "ir", "tr", "az", "ge", "am", "kz", "kg", "uz", "tj", "tm"]),
    ("europe", "أوروبا", "🏰", ["gb", "ie", "fr", "be", "nl", "lu", "ch", "de", "at", "it", "mt", "es", "pt", "ru", "ua", "by",
                               "pl", "cz", "sk", "hu", "ro", "md", "bg", "rs", "hr", "ba", "si", "me", "mk", "al", "xk", "gr", "cy",
                               "se", "no", "dk", "fi", "is", "ee", "lv", "lt"]),
    ("namerica", "أمريكا الشمالية", "🗽", ["us", "ca", "mx"]),
    ("samerica", "أمريكا الوسطى والجنوبية والكاريبي", "🌎", ["cu", "do", "ht", "pr", "jm", "tt", "lc", "ag", "bb", "gt", "sv", "hn", "ni",
                                                          "cr", "pa", "co", "ve", "ec", "pe", "bo", "py", "cl", "ar", "uy", "br"]),
    ("oceania", "أوقيانوسيا", "🏝️", ["au", "nz", "pg", "fj", "ws"]),
]
FILE_REGION = {"arab1": "arab", "arab2": "arab", "africa": "africa", "europe": "europe"}   # asia وamericas بيتقسموا بالبلد
MIN = 1   # قرار عمر: أي بلد ليه ولو عمل واحد مترجم للعربي بمصدر بيظهر
GENRES = {"novel", "story", "poetry", "drama", "memoir", "other"}
WHY = {"famous", "award", "classic", "selected"}
ARABIC = re.compile(r"[\u0600-\u06FF]")


def tkey(t):
    t = re.sub(r"\(.*?\)|\[.*?\]", "", str(t))
    t = re.sub("[إأآا]", "ا", t).replace("ى", "ي").replace("ة", "ه").replace("ئ", "ي").replace("ؤ", "و")
    t = re.sub(r"[\u064B-\u0652\u0640]", "", t)
    return " ".join(re.sub(r"[^\w\s]", " ", t).split())


def norm(s):
    s = str(s or "").lower()
    s = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", s)
    for a, b in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ٱ", "ا"), ("ى", "ي"), ("ة", "ه"), ("ؤ", "و"), ("ئ", "ي")):
        s = s.replace(a, b)
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", " ", s)).strip()


STOP = set(norm(w) for w in "دار منشورات مكتبه مكتبة مؤسسه مؤسسة شركه شركة للنشر والنشر النشر والتوزيع للتوزيع التوزيع للطباعه للطباعة والطباعة والترجمه والترجمة للترجمة ناشرون ش م م الثقافيه الثقافية".split())
CTY = {"مصر": "", "القاهرة": "", "الإسكندرية": "", "عمان": "سلطنة عمان", "عُمان": "سلطنة عمان", "مسقط": "سلطنة عمان",
       "بيروت": "لبنان", "ميلانو": "إيطاليا", "دمشق": "سوريا", "بغداد": "العراق", "الرياض": "السعودية", "جدة": "السعودية",
       "الشارقة": "الإمارات", "أبوظبي": "الإمارات", "دبي": "الإمارات", "الدوحة": "قطر", "تونس العاصمة": "تونس", "الجزائر العاصمة": "الجزائر"}
# دور ليها فروع في أكتر من بلد بنفس الاسم: الجناح بيبيع كتب الفروع كلها، فالبلد مابيفرقش
GROUPS = {"التنوير", "المتوسط", "المدي", "الساقي", "الجمل", "ممدوح عدوان", "مسكلياني"}
cty = lambda c: CTY.get((c or "").strip(), (c or "").strip())


def core(s):
    return " ".join(w for w in norm(re.sub(r"\(.*?\)", " ", str(s or ""))).split() if w not in STOP)


def pub_matcher():
    """اسم الدار الناشرة ← أجنحتها في المعرض. لازم دار واحدة بالظبط (نفس الاسم، ولو فيه بلد لازم يطابق)، وإلا مفيش ربط."""
    P = [p for p in json.load(open(os.path.join(ROOT, "data", "publishers.json"), encoding="utf-8")) if not p.get("zone")]
    byid = {p["id"]: p for p in P}
    PM = json.load(open(os.path.join(ROOT, "data", "pubmap.json"), encoding="utf-8"))
    by_core, pm = {}, {norm(k): set(v) for k, v in PM.items()}
    for p in P:
        c = core(p["name"])
        if len(c) >= 3: by_core.setdefault(c, set()).add(p["id"])

    def match(name, cty_):
        ids = pm.get(norm(name)) or by_core.get(core(name)) or set()
        ids = [i for i in ids if i in byid]
        if cty_ is not None and not any(g in core(name).split() or core(name) == g for g in GROUPS):
            want = cty(cty_)
            ids = [i for i in ids if cty(byid[i].get("country")) == want]
        return sorted(ids) if len({byid[i]["name"] for i in ids}) == 1 else []
    return match


def main():
    pmatch = pub_matcher()
    global ABJ
    ap = os.path.join(SRC, "abjjad_pubs.jsonl")
    ABJ = {(r["t"], r["a"]): r for r in (json.loads(l) for l in open(ap, encoding="utf-8") if l.strip())} if os.path.exists(ap) else {}
    where = {}
    for rid, _, _, cc in REGIONS:
        for c in cc: where[c] = rid
    countries, problems = {}, []
    for f in sorted(g for g in glob.glob(os.path.join(SRC, "*.json")) if not g.endswith("_state.json")):
        try:
            d = json.load(open(f, encoding="utf-8"))
        except Exception as e:
            problems.append(f"{os.path.basename(f)}: JSON غلط ({e})"); continue
        base = os.path.splitext(os.path.basename(f))[0]
        for c in d.get("countries") or []:
            cid = str(c.get("id") or "").lower().strip()
            if not cid or not c.get("name"): problems.append(f"{base}: بلد من غير id/اسم"); continue
            rid = where.get(cid) or FILE_REGION.get(base)
            if not rid:
                rid = "asia" if base == "asia" else "samerica" if base == "americas" else None
            if not rid: problems.append(f"{base}/{cid}: منطقة مش معروفة"); continue
            cur = countries.setdefault(cid, {"id": cid, "name": c["name"].strip(), "adj": (c.get("adj") or "").strip(), "r": rid, "works": [], "_k": set()})
            for w in c.get("works") or []:
                t, a, src = (w.get("t") or "").strip(), (w.get("a") or "").strip(), (w.get("src") or "").strip()
                if not (t and a and src.startswith("http")): problems.append(f"{cid}: «{t or '?'}» ناقصه عنوان/كاتب/مصدر"); continue
                if not (ARABIC.search(t) or t.isdigit()): problems.append(f"{cid}: «{t}» العنوان مش بالعربي"); continue
                k = tkey(t) + "|" + tkey(a).split(" ")[-1]
                if k in cur["_k"]: continue
                cur["_k"].add(k)
                why = [x for x in (w.get("why") or []) if x in WHY]
                aw = (w.get("aw") or "").strip()
                if aw and "award" not in why: why.append("award")
                if "award" in why and not aw: why.remove("award")
                it = {"t": t, "a": a, "src": src}
                if (w.get("ot") or "").strip(): it["ot"] = w["ot"].strip()
                if isinstance(w.get("y"), int) and 0 < w["y"] <= 2027: it["y"] = w["y"]
                g = w.get("g") if w.get("g") in GENRES else "other"
                if g != "novel": it["g"] = g
                if why: it["why"] = why
                if aw: it["aw"] = aw
                if (w.get("tr") or "").strip(): it["tr"] = w["tr"].strip()
                pubs = w.get("pub") or []
                if not pubs and (t, a) in ABJ:                       # الدار من صفحة الكتاب على أبجد (scraper/abjjad_pubs.py)
                    pubs = [ABJ[(t, a)]["pub"]]; w = dict(w, psrc=ABJ[(t, a)]["url"], pcty="")
                pubs = [pubs] if isinstance(pubs, str) else pubs
                ctys = w.get("pcty") or []
                ctys = [ctys] if isinstance(ctys, str) else ctys
                pl = []
                for i, pn in enumerate(x.strip() for x in pubs if isinstance(x, str)):
                    if not pn: continue
                    cy = ctys[i] if i < len(ctys) and isinstance(ctys[i], str) and ctys[i].strip() else None
                    e = {"n": pn}
                    if cy: e["c"] = cy.strip()
                    ids = pmatch(pn, cy)
                    if ids: e["id"] = ids
                    pl.append(e)
                if pl: it["pub"] = pl
                if (w.get("psrc") or "").strip().startswith("http"): it["psrc"] = w["psrc"].strip()
                cur["works"].append(it)
    out = []
    for rid, name, icon, order in REGIONS:
        low = [c for c in countries.values() if c["r"] == rid and 0 < len(c["works"]) < MIN]
        for c in low: problems.append(f"{c['id']}: {len(c['works'])} عمل بس (أقل من {MIN})، مش هيظهر")
        cs = [c for c in countries.values() if c["r"] == rid and len(c["works"]) >= MIN]
        cs.sort(key=lambda c: (order.index(c["id"]) if c["id"] in order else 99, c["name"]))
        if not cs: continue
        out.append({"id": rid, "name": name, "icon": icon, "countries": [{k: v for k, v in c.items() if k not in ("r", "_k")} for c in cs]})
    n = sum(len(c["works"]) for r in out for c in r["countries"])
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump({"regions": out}, fh, ensure_ascii=False, separators=(",", ":"))
    npub = sum(1 for r in out for c in r["countries"] for w in c["works"] if w.get("pub"))
    nfair = sum(1 for r in out for c in r["countries"] for w in c["works"] if any(p.get("id") for p in w.get("pub", [])))
    print(f"world-lit: دار النشر معروفة لـ{npub} عمل، منهم {nfair} دارهم في المعرض")
    print(f"world-lit: {n} عمل من {sum(len(r['countries']) for r in out)} بلد في {len(out)} منطقة")
    for r in out:
        print(" ", r["name"] + ":", "، ".join(f"{c['name']} {len(c['works'])}" for c in r["countries"]))
    for p in problems[:60]: print("  ⚠️", p)
    if len(problems) > 60: print(f"  ⚠️ … و{len(problems) - 60} كمان")


if __name__ == "__main__":
    main()
