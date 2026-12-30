#!/usr/bin/env python3
"""يربط اسم الناشر المكتوب جنب كل كتاب في المتاجر (زي «AUC Press» أو «دار الشروق») بدار النشر اللي في المعرض.
الناتج data/pubmap.json: {"اسم الناشر في المتجر": [أرقام الدور في المعرض]}.
المصادر: tools/pub_aliases.json (ربط يدوي متراجع) + مطابقة تلقائية لما الاسم يبقى نفس اسم دار واحدة بالظبط."""
import json, sys, os, collections
sys.path.insert(0, os.path.dirname(__file__))
from pubmatch import toks
P = [p for p in json.load(open("data/publishers.json", encoding="utf-8")) if not p.get("zone")]
byname = collections.defaultdict(list)
for p in P: byname[p["name"]].append(p["id"])
idname = {p["id"]: p["name"] for p in P}
A = json.load(open(os.path.join(os.path.dirname(__file__), "pub_aliases.json"), encoding="utf-8"))
def ids_for(v):
    out = set()
    for x in v:
        nm = idname.get(x) if isinstance(x, int) else x
        out.update(byname.get(nm, []))                 # كل أجنحة الدار اللي بنفس الاسم
    return sorted(out)
# مفتاح تلقائي: كلمات الاسم من غير «دار/للنشر/والتوزيع…» ومن غير البلد اللي بين قوسين
auto = collections.defaultdict(set)
for p in P:
    k = " ".join(sorted(toks(p["name"])))
    if k: auto[k].add(p["name"])
books = json.load(open("data/books.json", encoding="utf-8")).get("books", [])
pubs = collections.Counter((b.get("pub") or "").strip() for b in books if (b.get("pub") or "").strip())
out = {}
for s in pubs:
    if s in A: out[s] = ids_for(A[s]); continue
    k = " ".join(sorted(toks(s)))
    names = auto.get(k)
    if k and names and len(names) == 1 and len(k) >= 3: out[s] = ids_for(list(names))
json.dump(out, open("data/pubmap.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
n = sum(pubs[s] for s in out)
print(f"pubmap: {len(out)} ناشر متربط، {n} كتاب من {sum(pubs.values())} عليهم اسم ناشر")
