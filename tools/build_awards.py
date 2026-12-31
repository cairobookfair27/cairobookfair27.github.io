"""يجمّع قوايم الجوايز العربية (2017-2026) في data/awards.json ويربط دار نشر كل عمل بالدار في المعرض لو موجودة.
المدخل: ملفات البحث في tools/awards_src (أو فولدر تاني كأول باراميتر). كل عمل مكتوب بمصدره، ومفيش حاجة متألفة:
بنشيل اللي من غير عنوان، واللي عنوانه اتكتب بالعربي من ترجمة إنجليزي (مش متأكدين منه)."""
import json, re, sys, os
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
prizes, items, dropped = [], [], {"no_title": 0, "approx_arabic": 0}
ORDER = {"winner": 0, "shortlist": 1, "longlist": 2}
for f in ("ipaf", "katara", "zayed", "others"):
    d = json.load(open(os.path.join(SRC, f + ".json")))
    for P in (d["prizes"] if "prizes" in d else [d]):
        prizes.append({"id": P["prize_id"], "name": P["prize"], "url": P.get("url", "")})
        for e in P["entries"]:
            if not (e.get("title") or "").strip(): dropped["no_title"] += 1; continue
            if e.get("note"): dropped["approx_arabic"] += 1; continue
            if e.get("stage") not in ORDER: continue
            pub = (e.get("publisher") or "").strip(); pub_en = (e.get("publisher_en") or "").strip()
            it = {"p": P["prize_id"], "y": int(e["year"]), "st": e["stage"], "t": e["title"].strip(), "a": (e.get("author") or "").strip()}
            if e.get("category"): it["cat"] = e["category"]
            fill = FILL.get((it["t"], it["a"])) if not pub and not pub_en else None
            if fill: pub = fill["publisher"]; it["psrc"] = fill["source"]
            if pub: it["pub"] = pub
            elif pub_en: it["pub"] = pub_en
            if e.get("country"): it["cty"] = e["country"]
            if e.get("rank"): it["r"] = e["rank"]
            ids = fill["pid"] if fill and "pid" in fill else match(pub)
            if ids: it["pid"] = ids
            if e.get("source"): it["src"] = e["source"]
            items.append(it)
items.sort(key=lambda x: (-x["y"], x["p"], x.get("cat", ""), ORDER[x["st"]], x.get("r", 9), x["t"]))
out = {"note": "قوايم الجوايز من مواقعها الرسمية والصحافة، كل عمل بمصدره (src). stage: winner/shortlist/longlist، وكل عمل مكتوب مرة واحدة في السنة بأعلى مرحلة وصلها.",
       "years": [2017, 2026], "prizes": prizes, "items": items}
json.dump(out, open(os.path.join(ROOT, "data/awards.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(len(items), "عمل،", sum(1 for x in items if x.get("pid")), "مربوط بدار في المعرض؛ اتشال:", dropped)
