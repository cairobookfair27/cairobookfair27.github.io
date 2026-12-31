"""مجالات الدور (طلب عمر): الدار تاخد مجال بس لو هي اللي بتعرّف نفسها بيه، والباقي «مجالات عامة» (gen).
مصدرين بس:
  1. اسم الدار نفسه، لو فيه المجال صريح (زي «للكتب القانونية»، «للتراث الإسلامي»، «للترجمة»، «للطفل»).
  2. تعريف الدار لنفسها على موقعها الرسمي: tools/fields_src/site_self.json (الجملة نفسها مكتوبة في quote).
مابنستخدمش القاعة ولا الكتب المعروضة ولا التخمين. «ناشرين عرب» (arab) و«جهات رسمية وصحف» (gov) مش مجالات، دول حقايق
عن الدار (البلد/نوع الجهة) وبيفضلوا زي ما هما. مجال «أطفال» بيتحسب في الموقع نفسه (قاعة 5 + الاسم، قرار عمر في app.js).
تشغيل: python tools/build_fields.py  ← بيعدّل tags في data/publishers.json وأسماء المجالات في data/halls.json"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PJ, HJ = os.path.join(ROOT, "data/publishers.json"), os.path.join(ROOT, "data/halls.json")
P = json.load(open(PJ, encoding="utf-8"))
H = json.load(open(HJ, encoding="utf-8"))
SITE = {e["id"]: e for e in json.load(open(os.path.join(ROOT, "tools/fields_src/site_self.json"), encoding="utf-8"))["entries"]}

NAMES = {   # الترتيب = ترتيب الأزرار في الموقع
    "lit": "أدب وروايات", "kids": "أطفال", "rel": "ديني وتراث", "acad": "أكاديمي وتعليمي وقانون",
    "thought": "فكر وعلوم إنسانية", "trans": "ترجمات", "foreign": "كتب أجنبية", "selfdev": "تنمية بشرية",
    "sci": "علوم", "art": "فنون", "gen": "مجالات عامة", "arab": "ناشرين عرب", "gov": "جهات رسمية وصحف",
}
CONTENT = ("lit", "rel", "acad", "thought", "trans", "foreign", "selfdev", "sci", "art")
# كلمات صريحة في اسم الدار (مش أي كلمة: «دار الفكر» أو «دار العلوم» أسماء، مش تعريف مجال)
NAME_RX = {
    "lit": r"للأدب|الأدبية|أدبية|للرواية|روايات|للقصة|للشعر|الشعرية",
    "rel": r"إسلام|الاسلام|للتراث|التراث|تراث|الأزهر|القرآن|للقرآن|السنة النبوية|الشريعة|الشرعية|الفقه|الدعوة|كنيس|بطريركية|قبطي|الأقباط|مسيحي|الكتاب المقدس|مدارس الأحد|الإنجيلية|الأسقفية|الأوقاف",
    "acad": r"أكاديم|الأكاديمي|جامعي|الجامعية|للكتب القانونية|القانونية|القانون|المناهج|التعليمية|للتعليم|التعليم|الطبية|الهندسية|للكتاب الجامعي|العلمية للنشر|البحث العلمي",
    "trans": r"ترجم",
    "thought": r"للدراسات|الدراسات|للأبحاث|الأبحاث|للبحوث|البحوث|الفكر الإسلامي|للعلوم الإنسانية|الاستراتيجية|السياسات",
    "selfdev": r"التنمية البشرية|تطوير الذات|للتدريب",
    "foreign": r"\b(?:English|International Book|Foreign Books)\b",
}
KIDS_NAME = re.compile(r"طفل|أطفال|اطفال|الصغير|الصغار|صغار|براعم|ناشئ|النشء|حكاي|حدوت|حواديت|قصص")   # نفس اللي في app.js
def by_name(n):
    return {k for k, rx in NAME_RX.items() if re.search(rx, n or "")}

# نفس الدار في أكتر من جناح: تعريفها واحد (لو موقع واحد فيهم ليه مجالات، بيتاخد للكل)
BYNAME = {}
for e in SITE.values():
    if e.get("fields"): BYNAME.setdefault(e["name"], set()).update(e["fields"])
stat = {"site": 0, "name": 0, "gen": 0}
for p in P:
    if p.get("zone"): continue
    old = p.get("tags") or []
    keep = [t for t in old if t in ("arab", "gov")]
    if p["name"] != "Kids Area" and (p.get("hall") == 5 or KIDS_NAME.search(p["name"])): keep.append("kids")   # نفس قاعدة app.js (قرار عمر)
    f = by_name(p["name"])
    s = SITE.get(p["id"])
    sf = BYNAME.get(p["name"])
    if sf: f |= {x for x in sf if x in CONTENT}; stat["site"] += 1     # «أطفال» من القاعدة بس (قرار عمر)، مش من الموقع
    if (f - {"kids"}) and not sf: stat["name"] += 1
    tags = sorted(set(keep) | f, key=list(NAMES).index)
    if not any(t in CONTENT or t == "kids" for t in tags): tags.insert(0, "gen"); stat["gen"] += 1
    p["tags"] = sorted(tags, key=list(NAMES).index)

H["tags"] = {k: v for k, v in NAMES.items() if any(k in (p.get("tags") or []) for p in P) or k == "kids"}
with open(PJ, "w", encoding="utf-8") as fo:                      # نفس شكل الملف: دار في كل سطر
    fo.write("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False) for p in P) + "\n]\n")
json.dump(H, open(HJ, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
from collections import Counter
print(stat, Counter(t for p in P for t in p.get("tags", [])).most_common())
