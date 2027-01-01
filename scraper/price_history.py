#!/usr/bin/env python3
"""بيقارن أسعار books.json الجديدة بآخر نسخة اتحفظت في git (HEAD) ويسجّل التغييرات بس.
الناتج: data/price-history.json (آخر 30 يوم، تغييرات فقط) + data/price-drops.json (أسعار نزلت 5٪ أو أكتر في آخر 7 أيام).
مابيعدّلش books.json. لو ملقاش نسخة قديمة بيكمّل من غير ما يسجّل تغييرات."""
import json, subprocess, sys, datetime as dt, os
NEW = sys.argv[1] if len(sys.argv) > 1 else "data/books.json"
HIST, DROPS = "data/price-history.json", "data/price-drops.json"
KEEP_DAYS, DROP_DAYS, MIN_DROP, MAX_PTS, MAX_DROPS = 30, 7, 0.05, 12, 60
today = dt.date.today().isoformat()

def key(b): return f"{b.get('s')}|{b.get('u') or b.get('t')}"
def ok(b):
    p = b.get("p"); return isinstance(p, (int, float)) and 0 < p <= 200000 and b.get("t") and not b.get("m") and b.get("st") is not False   # النافد مايدخلش «أسعار نزلت»
def load_new():
    return {key(b): b for b in json.load(open(NEW, encoding="utf-8")).get("books", []) if ok(b)}
def load_old():
    try:
        raw = subprocess.run(["git", "show", f"HEAD:{NEW}"], capture_output=True, check=True).stdout
        return {key(b): b for b in json.loads(raw).get("books", []) if ok(b)}
    except Exception as e:
        print("price_history: مفيش نسخة قديمة للمقارنة:", type(e).__name__); return None

new, old = load_new(), load_old()
hist = json.load(open(HIST, encoding="utf-8")) if os.path.exists(HIST) else {}
cut = (dt.date.today() - dt.timedelta(days=KEEP_DAYS)).isoformat()
if old:
    for k, b in new.items():
        o = old.get(k)
        if not o or o["p"] == b["p"] or b.get("c") != o.get("c"): continue
        h = hist.setdefault(k, {"t": b["t"][:120], "s": b["s"], "h": [[(o.get("d") or today)[:10], o["p"]]]})
        if h["h"][-1][0] != today: h["h"].append([today, b["p"]])
        else: h["h"][-1][1] = b["p"]
for k in list(hist):                      # تنضيف: قديم أو كتاب اتشال من المتجر
    h = hist[k]; h["h"] = [x for x in h["h"] if x[0] >= cut][-MAX_PTS:]
    if len(h["h"]) < 2 or k not in new: del hist[k]
since = (dt.date.today() - dt.timedelta(days=DROP_DAYS)).isoformat()
drops = []
for k, h in hist.items():
    pts = [x for x in h["h"] if x[0] >= since]
    if len(pts) < 2: pts = h["h"][-2:] if h["h"][-1][0] >= since else []
    if len(pts) < 2: continue
    hi, last = max(x[1] for x in pts[:-1]), pts[-1][1]
    if hi > 0 and (hi - last) / hi >= MIN_DROP:
        b = new[k]; drops.append({"t": b["t"][:120], "a": (b.get("a") or "")[:60], "s": b["s"], "u": b.get("u", ""), "c": b.get("c", "EGP"), "old": hi, "p": last, "d": pts[-1][0]})
drops.sort(key=lambda x: (x["old"] - x["p"]) / x["old"], reverse=True)
def dump(path, obj):
    s = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    if not os.path.exists(path) or open(path, encoding="utf-8").read() != s: open(path, "w", encoding="utf-8").write(s)
dump(HIST, hist); dump(DROPS, {"generated": today, "drops": drops[:MAX_DROPS]})
print(f"price_history: {len(hist)} كتاب اتغيّر سعره، {len(drops)} نزلوا")
