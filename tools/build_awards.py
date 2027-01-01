"""يجمّع قوايم الجوايز العربية (2005-2026) في data/awards.json ويربط دار نشر كل عمل بالدار في المعرض لو موجودة.
المدخل: ملفات البحث في tools/awards_src (أو فولدر تاني كأول باراميتر). كل عمل مكتوب بمصدره، ومفيش حاجة متألفة:
بنشيل اللي من غير عنوان، واللي عنوانه اتكتب بالعربي من ترجمة إنجليزي (مش متأكدين منه)."""
import json, re, sys, os, glob
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "awards_src")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBS = json.load(open(os.path.join(ROOT, "data/publishers.json")))
PM = json.load(open(os.path.join(ROOT, "data/pubmap.json")))

def norm(s):
    s = str(s or "").lower()
    s = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", s)
    for a, b in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ٱ", "ا"), ("ى", "ي"), ("ة", "ه"), ("ؤ", "و"), ("ئ", "ي")):
        s = s.replace(a, b)
    s = re.sub(r"[^\w\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()

STOP = set(norm(w) for w in "دار منشورات مكتبه مكتبة مؤسسه مؤسسة شركه شركة للنشر والنشر النشر والتوزيع للتوزيع التوزيع للطباعه للطباعة والطباعة والترجمه والترجمة للترجمة ناشرون ش م م الثقافيه الثقافية".split())
def core(s):
    s = re.sub(r"\(.*?\)", " ", str(s or ""))
    return " ".join(w for w in norm(s).split() if w not in STOP)

by_core = {}
for p in PUBS:
    if p.get("zone"): continue
    c = core(p["name"])
    if len(c) >= 3: by_core.setdefault(c, set()).add(p["id"])
pm = {norm(k): v for k, v in PM.items()}
pm_core = {}
for k, v in PM.items():
    c = core(k)
    if len(c) >= 3: pm_core.setdefault(c, set()).update(v)

# أسماء بتطابق أكتر من دار: الدار المقصودة (بالاسم زي ما هو في publishers.json)
FIX = {"دار الآداب للنشر والتوزيع": "دار الآداب للطباعة والنشر والتوزيع (بيروت)", "دار الآداب": "دار الآداب للطباعة والنشر والتوزيع (بيروت)"}
BYNAME = {}
for p in PUBS: BYNAME.setdefault(p["name"], []).append(p["id"])
def match(pub):
    if not pub: return []
    if pub in FIX: return sorted(BYNAME.get(FIX[pub], []))
    n = norm(pub)
    if n in pm: return sorted(pm[n])
    c = core(pub)
    if not c or len(c) < 3: return []
    ids = by_core.get(c) or pm_core.get(c) or set()
    return sorted(ids) if 0 < len(ids) <= 2 else []

# دور نشر ناقصة من القوايم الرسمية، متجمعة من الأخبار ومواقع الجوايز والدور، كل واحدة بمصدرها
FILL = {(e["title"], e["author"]): e for e in json.load(open(os.path.join(SRC, "pub_fill.json")))["entries"]}
prizes, items, dropped = [], [], {"no_title": 0, "approx_arabic": 0, "dup": 0}
ORDER = {"winner": 0, "shortlist": 1, "longlist": 2}
GENRES = ("novel", "story", "poetry", "drama", "kids", "study", "translation", "memoir", "essay", "screenplay", "other")
def genre(pid, e):
    """النوع: من الملف لو مكتوب، وإلا من الجايزة والفرع (الملفات القديمة 2017+ مافيهاش النوع)."""
    g = e.get("genre")
    if g in GENRES: return g
    c = e.get("category") or ""
    if "طفل" in c or "ناشئ" in c or "فتيان" in c: return "kids"
    if "قص" in c: return "story"
    if "رواي" in c: return "novel"
    if "سيناريو" in c: return "screenplay"
    if "مسرح" in c: return "drama"
    if "نقد" in c or "دراس" in c: return "study"
    if "ترجم" in c: return "translation"
    return {"ipaf": "novel", "katara": "novel", "mahfouz": "novel", "multaqa": "story"}.get(pid, "other")
def approx(e):
    """عنوان اتكتب بالعربي من ترجمة (مش من مصدر عربي): بيتشال. القديم كان بيعلّم ده بأي note، والجديد بـ"approx"."""
    n = str(e.get("note") or "")
    return "approx" in n or "مُعاد" in n or "معاد" in n or "غودريدز" in n
FILES = [os.path.join(SRC, f + ".json") for f in ("ipaf", "katara", "zayed", "others")] + sorted(glob.glob(os.path.join(SRC, "more", "*.json")))
PZ, seen = {}, {}
for path in FILES:
    d = json.load(open(path))
    for P in (d["prizes"] if "prizes" in d else [d]):
        if P["prize_id"] not in PZ:
            PZ[P["prize_id"]] = {"id": P["prize_id"], "name": P["prize"], "url": P.get("url", ""), "cty": P.get("country", "")}
            if P.get("short"): PZ[P["prize_id"]]["short"] = P["short"]
            prizes.append(PZ[P["prize_id"]])
        elif P.get("country") and not PZ[P["prize_id"]]["cty"]: PZ[P["prize_id"]]["cty"] = P["country"]
        for e in P["entries"]:
            if not (e.get("title") or "").strip(): dropped["no_title"] += 1; continue
            if approx(e): dropped["approx_arabic"] += 1; continue
            if e.get("stage") not in ORDER: continue
            pub = (e.get("publisher") or "").strip(); pub_en = (e.get("publisher_en") or "").strip()
            it = {"p": P["prize_id"], "y": int(e["year"]), "st": e["stage"], "t": e["title"].strip(), "a": (e.get("author") or "").strip(), "g": genre(P["prize_id"], e)}
            if e.get("category"): it["cat"] = e["category"]
            if (e.get("translator") or "").strip(): it["tr"] = e["translator"].strip()
            fill = FILL.get((it["t"], it["a"])) if not pub and not pub_en else None
            if fill: pub = fill["publisher"]; it["psrc"] = fill["source"]
            if pub: it["pub"] = pub
            elif pub_en: it["pub"] = pub_en
            if e.get("country"): it["cty"] = e["country"]
            if e.get("rank"): it["r"] = e["rank"]
            ids = fill["pid"] if fill and "pid" in fill else match(pub)
            if ids: it["pid"] = ids
            if e.get("source"): it["src"] = e["source"]
            k = (it["p"], it["y"], norm(it["t"]))                   # نفس العمل في نفس الجايزة والسنة: مرة واحدة بأعلى مرحلة
            if k in seen:
                dropped["dup"] += 1; old = seen[k]
                if ORDER[it["st"]] < ORDER[old["st"]]:
                    for f2 in ("pub", "pid", "cty", "src", "psrc"):
                        if f2 in old and f2 not in it: it[f2] = old[f2]
                    items[items.index(old)] = it; seen[k] = it
                else:
                    for f2 in ("pub", "pid", "cty"):
                        if f2 in it and f2 not in old: old[f2] = it[f2]
                continue
            seen[k] = it; items.append(it)
items.sort(key=lambda x: (-x["y"], x["p"], x.get("cat", ""), ORDER[x["st"]], x.get("r", 9), x["t"]))
YEARS = [min(x["y"] for x in items), max(x["y"] for x in items)]
out = {"note": "قوايم الجوايز العربية من مواقعها الرسمية والصحافة، كل عمل بمصدره (src). stage: winner/shortlist/longlist، وكل عمل مكتوب مرة واحدة في السنة بأعلى مرحلة وصلها. g = النوع.",
       "years": YEARS, "prizes": prizes, "items": items,
       "live": [{"p": x["prize_id"], "y": int(x["year"]), "status": x.get("status", ""), "next": x.get("next", ""), "src": x.get("source", "")} for x in json.load(open(os.path.join(SRC, "live.json")))["live"]]}   # دورات لسه شغالة
json.dump(out, open(os.path.join(ROOT, "data/awards.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(len(items), "عمل،", sum(1 for x in items if x.get("pid")), "مربوط بدار في المعرض؛ اتشال:", dropped)

# جوايز دور النشر نفسها (أفضل ناشر في المعارض، والشيخ زايد «النشر والتقنيات») ← data/pub_awards.json، مربوطة بالدار في المعرض
PA = json.load(open(os.path.join(SRC, "intl", "publisher_awards.json")))
PNAME = {"zayed_pub": "الشيخ زايد · النشر والتقنيات", "cairo_fair_pub": "معرض القاهرة · أفضل ناشر", "sharjah_fair_pub": "معرض الشارقة · جوايز الناشرين", "abudhabi_fair_pub": "معرض أبوظبي · تكريم رواد النشر", "riyadh_fair_pub": "معرض الرياض · التميّز في النشر", "other": "جوايز ناشرين تانية"}
PFIX = {"كلمات": "مجموعة كلمات (الإمارات)"}   # الشيخ زايد 2017: مجموعة كلمات الإماراتية
BYID = {p["id"]: p["name"] for p in PUBS}
pa = []
for a in PA["awards"]:
    ids = sorted(BYNAME.get(PFIX[a["publisher"]], [])) if a.get("publisher") in PFIX else match(a.get("publisher", ""))
    if not ids or len({BYID[i] for i in ids}) > 1: continue          # اسم بيطابق أكتر من دار مختلفة: مانحطّش الجايزة على الغلط
    x = {"pid": ids, "p": a["prize_id"], "pn": PNAME.get(a["prize_id"], a.get("prize", "")), "y": int(a["year"]), "st": a["stage"], "pub": a["publisher"]}
    if a.get("category"): x["cat"] = a["category"]
    if a.get("source"): x["src"] = a["source"]
    pa.append(x)
pa.sort(key=lambda x: (-x["y"], x["p"]))
json.dump({"note": "جوايز اتدّت لدور النشر نفسها، كل واحدة بمصدرها (src). pid = الدار في المعرض.", "awards": pa}, open(os.path.join(ROOT, "data/pub_awards.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(len(pa), "جايزة ناشر مربوطة بدار في المعرض من", len(PA["awards"]))

# كتّاب عالميين خدوا جوايز كبيرة (نوبل، بوكر الدولية، بوكر، جونكور، بوليتزر) بأساميهم العربي زي ما الدور بتكتبها ← data/intl_authors.json
IA = json.load(open(os.path.join(SRC, "intl", "intl_authors.json")))
ia = []
for a in IA["authors"]:
    ar = [n for n in a.get("ar", []) if n and len(norm(n)) >= 4]
    if not ar: continue
    ia.append({"en": a["name_en"], "ar": ar, "h": [{"p": h["prize"], "y": int(h["year"]), "st": h["stage"], "w": h.get("work_ar") or h.get("work_en") or ""} for h in a.get("honors", [])], "src": a.get("ar_source", ""),
               "tt": sorted({t["title"].strip() for t in a.get("arabic_translations", []) if (t.get("title") or "").strip()})})   # عناوين ترجماته العربي اللي ليها مصدر
json.dump({"note": "أسامي الكتّاب بالعربي من مصادرها (src). h = الجوايز: nobel/intl_booker/booker/goncourt/pulitzer.", "authors": ia}, open(os.path.join(ROOT, "data/intl_authors.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(len(ia), "كاتب عالمي ليه اسم عربي")
