"""شكل ملفات أسعار المتاجر data/books/<متجر>.json (الإصدار ٢، 2-1-2027):
    {"v": 2, "s": "<متجر>", "base": "https://…", "d": "<أكتر تاريخ متكرر>", "k": ["t", "a", …], "r": [[…], …]}
- كل كتاب صف (r) من غير أسماء الحقول، بترتيب k. القيمة null = الحقل مش موجود (نفس معنى slim في split_books.py).
- «s» مش في الصفوف (هو اسم الملف)، و«d» بيتكتب بس لو مختلف عن d بتاع الملف.
- الرابط اللي بيبدأ بـbase بيتكتب من غيره (بيبدأ بـ«/»)، والحروف العربي المشفّرة (%D8%A7…) بتتكتب حروف عادية.
السبب: الملفات كانت ٣٢ ميجا، والموبايل بياخد ثواني يقراها (طلب عمر: صفحة الأسعار تفتح في ثانية أو اتنين).
أي حد بيقرا الملفات دي في Python يستخدم load() من هنا. الموقع بيقرا الشكلين (القديم قايمة، والجديد ده) في ensureBooks في js/app.js."""
import json, re
from collections import Counter

_ESC = re.compile(r"(?:%[89A-Fa-f][0-9A-Fa-f])+")


def _unescape_utf8(u):
    """%D8%A7%D9%84 ← «ال»: بس الحروف غير الإنجليزي (بايتات ≥ 0x80)، والعلامات زي %20 و%2F بتفضل زي ما هي."""
    def one(m):
        try: return bytes.fromhex(m.group(0).replace("%", "")).decode("utf-8")
        except UnicodeDecodeError: return m.group(0)
    return _ESC.sub(one, u)


def encode(sid, base, books):
    """books: قايمة dicts بعد slim(). بيرجّع dict الملف بالشكل الجديد."""
    base = (base or "").rstrip("/")
    d0 = (Counter(b.get("d") for b in books if b.get("d")).most_common(1) or [[None]])[0][0]
    cnt = Counter(k for b in books for k in b if k != "s")
    keys = [k for k, _ in cnt.most_common()]
    rows = []
    for b in books:
        b = dict(b); b.pop("s", None)
        if b.get("d") == d0: b.pop("d", None)
        u = b.get("u")
        if isinstance(u, str):
            u = _unescape_utf8(u)
            if base and (u == base or u.startswith(base + "/")): u = u[len(base):] or "/"
            b["u"] = u
        r = [b.get(k) for k in keys]
        while r and r[-1] is None: r.pop()
        rows.append(r)
    return {"v": 2, "s": sid, "base": base, "d": d0, "k": keys, "r": rows}


def load(path):
    """بيقرا ملف متجر (القديم أو الجديد) ويرجّع قايمة dicts زي القديم بالظبط (ومعاها s)."""
    j = json.load(open(path, encoding="utf-8"))
    if isinstance(j, list): return j
    K, base, d0, sid, out = j.get("k", []), j.get("base", ""), j.get("d"), j.get("s"), []
    for r in j.get("r", []):
        b = {K[i]: v for i, v in enumerate(r) if i < len(K) and v is not None}
        b["s"] = sid
        if isinstance(b.get("u"), str) and b["u"].startswith("/"): b["u"] = base + b["u"]
        if d0 and "d" not in b: b["d"] = d0
        out.append(b)
    return out
