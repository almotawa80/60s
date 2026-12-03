import re
V='ًٌٍَُِ'   # tanween + short vowels
SUK='ْ'; SH='ّ'
AR=re.compile(r'[ء-يٱ]')
def waqf_word(w):
    # strip trailing vowels/tanween (keep shadda), then decide sukun
    m=re.match(r'^(.*?)([%s%s%s]*)$'%(V,SH,SUK),w)
    base,tail=m.group(1),m.group(2)
    if not base or not AR.search(base[-1]): return w
    tanfath='ً' in tail
    sh=SH if SH in tail else ''
    last=base[-1]
    if last in 'اىوي' and not sh:
        return base
    if last=='ة' or last=='ء' and False: return base+sh
    return base+sh+(SUK if not sh else '')
TOK=re.compile(r'(\S+)')
STOP=re.compile(r'^(\.\.\.|…|[؟،:.!»﴾﴿«]+)$')
def waqf(t):
    parts=re.split(r'(\s+|\.\.\.|…|[؟،:.!»«﴾﴿()]+)',t)
    out=parts[:]
    def is_word(x): return x and AR.search(x)
    for i,p in enumerate(parts):
        if not is_word(p): continue
        # next non-space token
        j=i+1
        while j<len(parts) and parts[j]!='' and parts[j].isspace() or (j<len(parts) and parts[j]==''): j+=1
        nxt=parts[j] if j<len(parts) else None
        if nxt is None or (not is_word(nxt) and nxt.strip()!=''):
            if nxt is None or re.match(r'^(\.\.\.|…|[؟،:.!»﴿﴾()]+)$',nxt.strip()):
                out[i]=waqf_word(p)
    return ''.join(out)
if __name__=='__main__':
    for t in ['الْقَدَمَ','الْكَسَلَ','الْغَضَبِ','مَالًا','نَغْسِلُ مَوْضِعَ النَّجَاسَةِ حَتَّى ... مِنْ نَظَافَتِهِ.','كَمْ أَرْكَانُ الْإِسْلَامِ؟','الْحَقِّ','صَلَاةٌ','عَلَيْهِ السَّلَامُ','مُحَمَّدٌ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ','«الطُّهُورُ شَطْرُ ...»','عَالٍ','إِلَى','لِلهِ']:
        print(t,'→',waqf(t))

def spoken(t):
    t=re.sub(r'\u064Bا(?=\s*(?:$|[.…؟،:!»﴾﴿]))','\u064Eا',t)
    return re.sub(r'[«»﴿﴾]','',t).replace('…','...').strip()
