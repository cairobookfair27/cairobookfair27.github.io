#!/usr/bin/env python3
"""بيفحص روابط مواقع دور النشر (مرة في الأسبوع) ويسجّل النتيجة في data/link-report.json.
مابيطلبش غير صفحة واحدة من كل موقع، وبيعرّف نفسه، ومابيعتبرش 403/429 (حماية ضد البرامج) رابط ميت.
python scraper/check_links.py [--force]"""
import argparse, json, os, sys, time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "link-report.json")
ap = argparse.ArgumentParser(); ap.add_argument("--force", action="store_true"); ap.add_argument("--days", type=float, default=7)
a = ap.parse_args()
try: prev = json.load(open(OUT, encoding="utf-8"))
except Exception: prev = {}
if not a.force and prev.get("generated"):
    age = (datetime.now(timezone.utc) - datetime.fromisoformat(prev["generated"].replace("Z", "+00:00"))).total_seconds() / 86400
    if age < a.days: print(f"آخر فحص من {age:.1f} يوم، هنعدّي"); sys.exit(0)

pubs = json.load(open(os.path.join(ROOT, "data", "publishers.json"), encoding="utf-8"))
todo = [(p["id"], p["links"]["web"]) for p in pubs if (p.get("links") or {}).get("web", "").startswith("http")]
UA = {"User-Agent": "cibf27-link-check/1.0 (+https://cairobookfair27.github.io)"}

def check(item):
    pid, url = item
    status = None
    try:
        r = requests.get(url, headers=UA, timeout=15, allow_redirects=True, stream=True)
        status = r.status_code; r.close()
    except requests.RequestException:
        status = None
    time.sleep(0.2)
    return pid, url, status

with ThreadPoolExecutor(max_workers=10) as ex: res = list(ex.map(check, todo))
results = {}
for pid, url, st in res:
    bad = st is None or st in (404, 410) or st >= 500
    old = (prev.get("results") or {}).get(str(pid), {})
    results[str(pid)] = {"url": url, "status": st, "fails": (old.get("fails", 0) + 1) if bad else 0}
out = {"generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "checked": len(results), "results": results}
json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"اتفحص {len(results)} رابط، بايظ دلوقتي: {sum(1 for r in results.values() if r['fails'])}")
