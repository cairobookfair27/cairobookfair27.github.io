#!/usr/bin/env python3
"""كتابة data/new-releases.json بنفس الشكل (كل كتاب في سطر)، عشان الـdiff يفضل صغير.
الاستخدام من بايثون:  from tools.nr_dump import load, save
أو من السطر:        python tools/nr_dump.py   (بيعيد ترتيب الملف بس)"""
import json, os
PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "new-releases.json")
def dump(D):
    J = lambda o: json.dumps(o, ensure_ascii=False)
    out = ['{', f'  "note": {J(D["note"])},', '  "pubs": {']
    ps = list(D['pubs'].items())
    for i, (k, v) in enumerate(ps):
        out.append(f'    {J(k)}: {{')
        for f in [x for x in v if x != 'items']: out.append(f'      {J(f)}: {J(v[f])},')
        out.append('      "items": [')
        out += [f'        {J(it)}' + (',' if j < len(v['items']) - 1 else '') for j, it in enumerate(v['items'])]
        out.append('      ]'); out.append('    }' + (',' if i < len(ps) - 1 else ''))
    out += ['  }', '}']
    return '\n'.join(out) + '\n'
def load(): return json.load(open(PATH, encoding='utf-8'))
def save(D):
    s = dump(D)
    with open(PATH, 'w', encoding='utf-8') as f: f.write(s)
if __name__ == '__main__': save(load())
