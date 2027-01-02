#!/usr/bin/env python3
"""مراقبة صحة السحب: بيحسب كتب كل متجر، ويكتشف المتاجر اللي وقفت أو نزلت، ويطلّع data/health.json
وتقرير Issue لو فيه مشكلة.   python scraper/health.py [--issue ملف.md] [--data-test ملف-نتيجة-الاختبار]"""
import argparse, json, os, sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = lambda *p: os.path.join(ROOT, "data", *p)
ap = argparse.ArgumentParser()
ap.add_argument("--issue"); ap.add_argument("--data-test")
a = ap.parse_args()

def load(path, default):
    try: return json.load(open(path, encoding="utf-8"))
    except Exception: return default

src = load(D("books.json"), {"books": []})
prev = load(D("health.json"), {})
stores_cfg = {s["id"]: s for s in load(os.path.join(ROOT, "scraper", "stores.json"), [])}
books = src.get("books", [])
now = datetime.now(timezone.utc)

stores, priceless = {}, 0
for b in books:
    s = stores.setdefault(str(b.get("s")), {"count": 0, "last_seen": ""})
    ok = isinstance(b.get("p"), (int, float)) and b["p"] > 0
    if not ok: priceless += 1; continue
    s["count"] += 1
    s["last_seen"] = max(s["last_seen"], str(b.get("d") or ""))
for sid, cfg in stores_cfg.items():
    stores.setdefault(sid, {"count": 0, "last_seen": ""})
for sid, s in stores.items():
    s["name"] = stores_cfg.get(sid, {}).get("name", sid)
    ps = prev.get("stores", {}).get(sid) or {}
    cfg = stores_cfg.get(sid, {})
    rk = cfg.get("peak_reset") or cfg.get("reset")   # «reset» أو «peak_reset» جديد = الكتب القديمة اتشالت عن قصد، فنبدأ العدّ من جديد
    if rk: s["rk"] = rk
    s["peak"] = s["count"] if rk and ps.get("rk") != rk else max(s["count"], ps.get("peak", 0))

total = sum(s["count"] for s in stores.values())
problems = []
gen = src.get("generated")
try:
    g = datetime.fromisoformat(str(gen).replace("Z", "+00:00"))
    if g.tzinfo is None: g = g.replace(tzinfo=timezone.utc)
    age = (now - g).total_seconds() / 3600
    if age > 8: problems.append(f"آخر تحديث للأسعار من {age:.0f} ساعة (المفروض كل ساعة)")
except Exception:
    problems.append("ملف الأسعار مفيهوش تاريخ تحديث صالح")
if prev.get("total") and total < prev["total"] * 0.85:
    problems.append(f"إجمالي الكتب نزل من {prev['total']} لـ{total} (أكتر من 15%)")
for sid, s in sorted(stores.items()):
    if s["peak"] >= 20 and s["count"] == 0:
        problems.append(f"متجر «{s['name']}» ({sid}) كان فيه {s['peak']} كتاب وبقى صفر")
    elif s["peak"] >= 50 and s["count"] < s["peak"] * 0.5:
        problems.append(f"متجر «{s['name']}» ({sid}) نزل من {s['peak']} لـ{s['count']} كتاب")
if a.data_test and os.path.exists(a.data_test):
    t = open(a.data_test, encoding="utf-8").read()
    if "❌" in t: problems.append("اختبار سلامة البيانات فشل:\n```\n" + t.strip()[:1500] + "\n```")

dead = []
lr = load(D("link-report.json"), {})
for pid, r in (lr.get("results") or {}).items():
    if r.get("fails", 0) >= 2: dead.append((pid, r))

health = {"books_generated": gen, "total": total, "priceless": priceless,
          "stores": {k: stores[k] for k in sorted(stores)}, "problems": problems}
old = {k: v for k, v in prev.items() if k != "generated"}
if old != health:                                      # منكتبش الملف لو مفيش تغيير فعلي، عشان مايبقاش فيه commit كل ساعة
    health["generated"] = now.strftime("%Y-%m-%dT%H:%M:%SZ")
    json.dump(health, open(D("health.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"كتب: {total} | من غير سعر: {priceless} | متاجر: {len(stores)} | مشاكل: {len(problems)} | روابط ميتة: {len(dead)}")

if a.issue:
    if problems or dead:
        md = ["# ⚠️ مراقبة الموقع والسحب", "", f"آخر فحص: {now:%Y-%m-%d %H:%M} UTC", ""]
        if problems: md += ["## السحب والبيانات"] + [f"- {p}" for p in problems] + [""]
        if dead:
            md += [f"## روابط دور نشر مش بتفتح ({len(dead)})", "(فشلت في فحصين متتاليين على الأقل)", ""]
            md += [f"- دار #{pid}: {r.get('url')} ← {r.get('status') or 'مفيش رد'}" for pid, r in dead[:40]]
            if len(dead) > 40: md.append(f"- و{len(dead) - 40} كمان…")
        md += ["", "_البلاغ ده بيتحدّث ويتقفل لوحده لما المشاكل تخلص._"]
        open(a.issue, "w", encoding="utf-8").write("\n".join(md))
        print("HAS_PROBLEMS")
    elif os.path.exists(a.issue): os.remove(a.issue)
