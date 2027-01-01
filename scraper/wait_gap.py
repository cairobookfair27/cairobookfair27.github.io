#!/usr/bin/env python3
"""بيستنى لحد ما سحب الأسعار (update-prices.yml، job اسمه scrape) يخلص، عشان المراجعة ماتطلبش من نفس الموقع
في نفس الوقت مع السحب (حد صفحة في الثانية لكل موقع). بعد السحب فيه حوالي 25 دقيقة راحة (job «next»)،
فبنبدأ بس لو السحب خلص من أقل من MAX_AGE دقيقة، عشان المراجعة تخلص قبل التشغيلة اللي بعدها."""
import json, os, sys, time, urllib.request
from datetime import datetime, timezone

REPO = os.environ["GITHUB_REPOSITORY"]; TOKEN = os.environ["GH_TOKEN"]
MAX_AGE = float(os.environ.get("MAX_AGE", "6")); LIMIT = time.time() + 60 * float(os.environ.get("WAIT_MIN", "75"))


def api(path):
    req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/{path}", headers={"Authorization": f"Bearer {TOKEN}", "Accept": "application/vnd.github+json"})
    return json.load(urllib.request.urlopen(req, timeout=30))


def state():
    runs = api("actions/workflows/update-prices.yml/runs?per_page=3")["workflow_runs"]
    last_end = None
    for r in runs:
        for j in api(f"actions/runs/{r['id']}/jobs")["jobs"]:
            if j["name"] != "scrape": continue
            if j["status"] != "completed": return "running", None
            end = datetime.fromisoformat(j["completed_at"].replace("Z", "+00:00"))
            last_end = max(last_end, end) if last_end else end
    return "idle", last_end


while time.time() < LIMIT:
    s, end = state()
    age = (datetime.now(timezone.utc) - end).total_seconds() / 60 if end else 999
    print(f"السحب: {s}، آخر سحب خلص من {age:.0f} دقيقة", flush=True)
    if s == "idle" and age <= MAX_AGE: sys.exit(0)
    time.sleep(60)
print("ماينفعش نبدأ دلوقتي (السحب شغال أو مفيش وقت كفاية قبل التشغيلة الجاية)"); sys.exit(1)
