"""يبني data/goodreads.json من نتايج بحث جودريدز في tools/goodreads_src/candidates.jsonl.
كل سطر هناك: عمل من كتب الجوايز أو من أشهر كتب المتاجر (موجود في أكتر من متجر أو من أول 5 في «الأكثر مبيعًا») (t, a) وأول نتايج بحث الويب على goodreads.com (books, authors) زي ما رجعت.
بناخد لينك الكتاب بس لو العنوان مطابق والمؤلف مطابق. كتب المتاجر اللي من غير مؤلف (السطر فيه "s" = المتاجر): العنوان مطابق بالظبط ومميز (كلمتين و7 حروف)، وكل نتايج جودريدز اللي بنفس العنوان لكاتب واحد، واللينك بيتحفظ للعنوان في المتجر ده بس ("s" في الملف) (بالعربي أو بالحروف اللاتيني)، ولينك الكاتب بس لو الاسم كله مطابق.
مابنفتحش صفحات جودريدز نفسها. تشغيل: python tools/build_goodreads.py"""
import json,re,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def an(s):
    s=re.sub(r'[\u064B-\u065F\u0670\u0640]','',str(s or ''))
    s=s.translate(str.maketrans('أإآٱىةؤئ','اااايهوي'))
    s=re.sub(r'[^\w\s]',' ',s); s=re.sub(r'\s+',' ',s).strip().lower()
    return re.sub(r'^رواي[هة] ','',s)
AR={'ب':'b','ت':'t','ط':'t','ث':'t','ج':'j','ح':'h','ه':'h','خ':'k','د':'d','ض':'d','ذ':'z','ز':'z','ظ':'z','ر':'r','س':'s','ص':'s','ش':'s','غ':'g','ف':'f','ق':'k','ك':'k','ل':'l','م':'m','ن':'n'}
def sk_ar(w):
    w=re.sub(r'^(ال|ل)(?=..)','',w) if len(w)>4 else w
    s=''.join(AR.get(c,'') for c in w); return re.sub(r'(.)\1+',r'\1',s)
def sk_la(w):
    w=w.lower(); w=re.sub(r'^(al|el)[-\s]?(?=...)','',w)
    for a,b in (('kh','k'),('sh','s'),('th','t'),('gh','g'),('dh','z'),('ph','f'),('ch','s'),('ou','u')): w=w.replace(a,b)
    w=w.replace('q','k').replace('c','k').replace('g','j').replace('x','ks')
    s=re.sub(r'[aeiouyw\'`’\-]','',w); return re.sub(r'(.)\1+',r'\1',s)
def jfix(s): return s.replace('g','j')
def words_ar(a): return [w for w in an(a).split() if w not in ('بن','ابن','بنت','عبد','د','ابو','ام')]
def amatch(ar_author, other, need):
    """other: author name from goodreads (Arabic or Latin). need = minimum matching words"""
    A=words_ar(ar_author)
    if not A: return False
    if re.search(r'[\u0600-\u06FF]',other):
        O=set(words_ar(other)); m=sum(1 for w in A if w in O)
    else:
        O=[sk_la(w) for w in re.split(r'[\s\-\.]+',re.sub(r'\(.*','',other)) if w]
        O=[o for o in O if len(o)>=2]
        m=0
        for w in A:
            s=jfix(sk_ar(w)).replace('j','j')
            if len(s)>=2 and any(o==s for o in O): m+=1
    return m>=min(need,len(A))
def tmain(rt):
    rt=re.sub(r'\s+by\s+.*$','',rt); rt=re.sub(r'\(.*?\)','',rt).replace('…','').strip()
    return rt
def tmatch(t,rt):
    a=an(t); m=tmain(rt); cands={an(m),an(m.split(':')[0]),an(re.split(r'[:\-–]',m)[0])}
    return a in cands or an(t.split(':')[0]) in cands
def byauth(rt):
    m=re.search(r'\sby\s+(.*)$',rt); return m.group(1).replace('…','').strip() if m else ''
res={}
rows=[json.loads(l) for l in open(os.path.join(ROOT,'tools/goodreads_src/candidates.jsonl'),encoding='utf-8')]
stat={'book':0,'auth':0,'title':0}
SO=set()
# عناوين بيكتبها أكتر من مؤلف (شروح وتفاسير ودواوين وقواميس…): مابناخدهاش بالعنوان بس
GENERIC=re.compile(r'^(شرح|مختصر|حاشيه|تفسير|ديوان|مجموعه|كتاب|قصص|حكايات|مذكرات|اعمال|الاعمال|تاريخ|معجم|قاموس|دليل|موسوعه|مقدمه|مدخل|اصول|مبادي|فقه|سيره|تحقيق|رساله|رسائل|the complete|complete|a guide|guide|introduction|dictionary|history of|the history|the art of|stories|tales|collected|selected|poems)\b')
for r in rows:
    t,a=r['t'],r['a']; g={}
    for b in r['books']:
        mm=re.search(r'/book/show/(\d+)',b['url'])
        if not mm or not tmatch(t,b['title']): continue
        ba=byauth(b['title'])
        if a and ba and amatch(a,ba,2) or (a and ba and len(words_ar(a))>=2 and amatch(a,ba,1) and len(an(t))>=8):
            g['b']='https://www.goodreads.com/book/show/'+mm.group(1); g['bt']=b['title']; break
    for x in r['authors']:
        mm=re.search(r'/author/show/(\d+)',x['url'])
        name=re.sub(r'\s*[\(\'’]s? ?(Author|Blog).*$','',x['title']).replace("'s Blog",'').strip()
        name=re.sub(r"['’]s$",'',name)
        COMMON={'محمد','احمد','علي','محمود','ابراهيم','حسن','حسين','عمر','مصطفي','عبد','الله','خالد','سعيد','يوسف','عادل','نادي'}
        A=words_ar(a)
        if re.search(r'[\u0600-\u06FF]',name): full=sorted(words_ar(name))==sorted(A)
        else:
            O=[sk_la(w) for w in re.split(r'[\s\-\.]+',name) if w]; O=[o for o in O if len(o)>=2]
            full=len(O)==len(A) and all(any(o==jfix(sk_ar(w)) for o in O) for w in A)
        if mm and a and len(A)>=2 and full and not set(A)<=COMMON:
            g['au']='https://www.goodreads.com/author/show/'+mm.group(1); g['at']=x['title']; break
    if not a and r.get('s'):   # كتاب متجر من غير مؤلف (قرار عمر): العنوان مطابق بالظبط ومميز، وكل النتايج اللي بنفس العنوان لكاتب واحد بس
        n=an(t); w=n.split(); ids=[]; aus=set()
        if len(w)>=2 and len(n)>=7 and not GENERIC.match(n):
            for b in r['books']:
                mm=re.search(r'/book/show/(\d+)',b['url'])
                if mm and an(tmain(b['title']))==n: ids.append(mm.group(1)); aus.add(an(byauth(b['title'])))
        if ids and len(aus)==1 and '' not in aus:
            for st in r['s']: SO.add((t,st,ids[0]))
            stat['title']+=1
    if 'b' in g: stat['book']+=1
    if 'au' in g: stat['auth']+=1
    res[t+'\t'+a]=g
B=sorted({(k.split('	')[0],k.split('	')[1],v['b'].rsplit('/',1)[1]) for k,v in res.items() if 'b' in v})
from collections import Counter
_ac=Counter((k.split('	')[1],v['au'].rsplit('/',1)[1]) for k,v in res.items() if 'au' in v)
_best={}
for (n,i),c in sorted(_ac.items(),key=lambda x:(-x[1],x[0])): _best.setdefault(n,i)   # الكاتب اللي ليه أكتر من صفحة: ناخد اللي ظهر أكتر
A=sorted(_best.items())
json.dump({"note":"لينكات جودريدز المباشرة لكتب الجوايز وأشهر كتب المتاجر. بيتولد من tools/build_goodreads.py، ماتعدّلهوش بإيدك.","b":[list(x) for x in B],"a":[list(x) for x in A],"s":[list(x) for x in sorted(SO)]},open(os.path.join(ROOT,'data/goodreads.json'),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(len(rows),'عمل ←',len(B),'لينك كتاب،',len(A),'لينك كاتب،',len(SO),'لينك كتاب متجر بالعنوان بس (',stat['title'],'عنوان)')
