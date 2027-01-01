#!/usr/bin/env python3
"""رقم نسخة الكاش في sw.js بيتحسب من محتوى ملفات الكود (مش بإيد)، وبيتأكد إن كل سكريبت وستايل في index.html موجود في CORE.
ملفات data/ مش بتدخل في الحساب (السحب بيغيّرها طول الوقت، والـsw بيجيبها من النت الأول).
    python tools/build_sw.py          (بيحدّث الرقم لو الكود اتغيّر)
    python tools/build_sw.py --check  (بيفشل لو الرقم قديم أو ملف ناقص من CORE، بيستخدمه tests/test_data.py)"""
import hashlib, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = lambda *p: os.path.join(ROOT, *p)
VER = re.compile(r"const C = 'cibf27-[^']*'")

def core(sw):
    m = re.search(r"const CORE = \[(.*?)\];", sw, re.S)
    return re.findall(r"'([^']+)'", m.group(1)) if m else []

def digest(sw, files):
    h = hashlib.sha256(VER.sub("", sw).encode())
    for f in sorted(x for x in files if not x.startswith("data/") and x != "./"):
        try: h.update(f.encode() + open(R(f), "rb").read())
        except FileNotFoundError: h.update(f.encode() + b"<missing>")
    return h.hexdigest()[:8]

def main():
    sw = open(R("sw.js"), encoding="utf-8").read(); files = core(sw); bad = []
    for f in files:
        if f != "./" and not os.path.exists(R(f)): bad.append(f"ملف في CORE مش موجود: {f}")
    idx = open(R("index.html"), encoding="utf-8").read()
    for s in re.findall(r'<script[^>]+src="([^"]+)"', idx) + re.findall(r'<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"', idx):
        if not s.startswith("http") and s not in files: bad.append(f"مذكور في index.html وناقص من CORE (مش هيشتغل من غير نت): {s}")
    for f in ["sw.js", "index.html"] + [x for x in files if x.endswith((".js", ".html", ".css"))]:   # علامات تعارض git منسية بتبوّظ الموقع أو الكاش
        try: txt = open(R(f), encoding="utf-8").read()
        except (FileNotFoundError, UnicodeDecodeError): continue
        if re.search(r"(?m)^(<{7}|>{7}) |^={7}$", txt): bad.append(f"علامات تعارض git في {f}: حلّ التعارض الأول")
    new = "const C = 'cibf27-" + digest(sw, files) + "'"
    cur = VER.search(sw).group(0)
    if "--check" in sys.argv:
        if cur != new: bad.append(f"رقم الكاش قديم ({cur} بدل {new}): شغّل python tools/build_sw.py")
        for b in bad: print(b)
        return 1 if bad else 0
    for b in bad: print("تنبيه:", b)
    if any("علامات تعارض" in b for b in bad): return 1
    if cur != new: open(R("sw.js"), "w", encoding="utf-8").write(VER.sub(new, sw, 1)); print("اتحدّث:", cur, "←", new)
    else: print("الرقم سليم:", cur)
    return 0

if __name__ == "__main__": sys.exit(main())
