"""مطابقة اسم الناشر المكتوب في متاجر الكتب مع دور النشر اللي في المعرض."""
import re, unicodedata
STOP = {'دار','مكتبه','مكتبات','للنشر','النشر','والتوزيع','التوزيع','للطباعه','والطباعه','الطباعه','شركه','مؤسسه','مركز','و','لل','ال',
        'publishing','publishers','publisher','house','press','books','book','the','co','pub','for','and','dar','al','el','ltd','inc','group','editions','editeur','éditeur','library','bookstore','bookstores'}
def norm(s):
    s = str(s or '').lower()
    s = re.sub(r'[\u064B-\u065F\u0670\u0640]', '', s)
    s = re.sub('[أإآٱ]', 'ا', s).replace('ى', 'ي').replace('ة', 'ه').replace('ؤ', 'و').replace('ئ', 'ي')
    s = re.sub(r'\(.*?\)', ' ', s)
    s = re.sub(r'[^\w\s]', ' ', s, flags=re.U)
    return re.sub(r'\s+', ' ', s).strip()
def strip(t):
    if len(t) > 4 and t.startswith('ال'): return t[2:]
    if len(t) > 4 and t[:3] in ('وال', 'بال'): return t[3:]
    return t
def toks(s): return [x for x in (strip(t) for t in norm(s).split() if t not in STOP and not t.isdigit()) if x not in STOP and x not in ('نشر','توزيع','طباعه','ترجمه','دراسات')]
AR = {'ب':'b','ت':'t','ث':'t','ج':'g','ح':'h','خ':'k','د':'d','ذ':'z','ر':'r','ز':'z','س':'s','ش':'s','ص':'s','ض':'d','ط':'t','ظ':'z','غ':'g','ف':'f','ق':'k','ك':'k','ل':'l','م':'m','ن':'n','ه':'h'}
def sk_ar(t): return ''.join(AR.get(c, '') for c in t)
def sk_la(t):
    t = t.lower()
    for a, b in (('sh','s'),('ch','s'),('kh','k'),('th','t'),('dh','t'),('gh','g'),('ph','f')): t = t.replace(a, b)
    t = re.sub('[qc]', 'k', t).replace('j', 'g')
    t = re.sub(r'[aeiouyw\W\d_]', '', t)
    return re.sub(r'(.)\1+', r'\1', t)
def key(s):
    """مفتاح مقارنة: الحروف الساكنة لكل كلمة (عربي أو إنجليزي)"""
    out = []
    for t in toks(s):
        out.append(sk_la(t) if re.fullmatch(r'[a-z0-9éèà]+', t) else re.sub(r'(.)\1+', r'\1', sk_ar(t)))
    return [x for x in out if len(x) >= 2]
def score(a, b):
    ka, kb = key(a), key(b)
    if not ka or not kb: return 0
    hit = sum(1 for x in ka if any(x == y or (len(x) >= 4 and (y.startswith(x) or x.startswith(y))) for y in kb))
    return hit / max(len(ka), len(kb))
