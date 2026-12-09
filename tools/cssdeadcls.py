# cssdeadcls.py in.css out.css js1,js2,... [cov.json]  -> removes rules whose every selector needs a class/id that no JS/HTML mentions
import sys,re,json
sys.argv_css=sys.argv[1]
exec(open(''+__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'cssdup.py')+'').read().split("parse(0, N, ())")[0].replace("src = open(sys.argv[1], encoding='utf8').read()","src = open(sys.argv_css, encoding='utf8').read()"))
parse(0, N, ())
text=''.join(open(f,encoding='utf8').read() for f in sys.argv[3].split(','))
used_cov=None
if len(sys.argv)>4:
    cov=json.load(open(sys.argv[4])); rng=[]
    for k in cov: rng+=cov[k]['css']
    rng=sorted([list(x) for x in rng]); used_cov=rng
import bisect
U16=[0]
for ch in src: U16.append(U16[-1]+(2 if ord(ch)>0xFFFF else 1))
def covered(a,b):
    if used_cov is None: return False
    a=U16[a]; b=U16[b]
    i=bisect.bisect_left(used_cov,[a,0])
    for s,e in used_cov[max(0,i-3):i+3]:
        if s<b and e>a: return True
    return False
cache={}
def ref(name):
    if name not in cache:
        ok=bool(re.search(r'(?<![\w-])'+re.escape(name)+r'(?![\w-])',text))
        if not ok:
            pres=set([re.sub(r'\d+$','',name)])
            for i,ch in enumerate(name):
                if ch=='-': pres.add(name[:i+1])
            for pre in pres:
                if pre and pre!=name and (re.search(r"['\"`]"+re.escape(pre)+r"['\"]\s*\+",text) or re.search(r"(?<![\w-])"+re.escape(pre)+r"\$\{",text) or re.search(r"[ '\"]"+re.escape(pre)+r"['\"]\s*\+",text)):
                    ok=True; break
        cache[name]=ok
    return cache[name]
def sel_dead(s):
    s2=re.sub(r':(?:not|is|where|has)\((?:[^()]|\([^()]*\))*\)','',s)
    names=re.findall(r'[.#]([a-zA-Z_][\w-]*)',re.sub(r'url\([^)]*\)','',s2))
    return any(not ref(n) for n in names)
cuts=[];n=0
for r in rules:
    if all(sel_dead(s) for s in r['sels']) and not covered(r['start'],r['end']):
        cuts.append((r['start'],r['end'])); n+=1
    elif any(sel_dead(s) for s in r['sels']) and len(r['sels'])>1:
        pass  # partial lists left alone
out=[];pos=0
for a,b in sorted(cuts):
    if a<pos: continue
    out.append(src[pos:a]); pos=b
out.append(src[pos:]); res=''.join(out)
# drop @media blocks left empty
for _ in range(3): res=re.sub(r'@media[^{}]*\{\s*\}','',res)
open(sys.argv[2],'w',encoding='utf8').write(res)
print('dead rules',n,'bytes',N,'->',len(res))
