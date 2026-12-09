#!/usr/bin/env python3
"""Remove CSS declarations that are always overridden by a later rule with the exact same selector,
in the same @media/@supports context, same property, same or stronger !important.
Usage: cssdup.py in.css out.css  -> prints stats. Conservative: skips fallbacks (dvh/svh/lvh/color-mix/env/-webkit-)
and later selectors with :has( / :is( / :where( (an old browser would drop the whole later rule)."""
import sys, re

src = open(sys.argv[1], encoding='utf8').read()
N = len(src)

def skip_comment(i):
    j = src.find('*/', i + 2); return N if j < 0 else j + 2

def skip_string(i):
    q = src[i]; i += 1
    while i < N and src[i] != q:
        i += 2 if src[i] == '\\' else 1
    return i + 1

def find_block_end(i):
    """i at '{' -> index after matching '}'"""
    d = 0
    while i < N:
        c = src[i]
        if c == '/' and src.startswith('/*', i): i = skip_comment(i); continue
        if c in '"\'': i = skip_string(i); continue
        if c == '{': d += 1
        elif c == '}':
            d -= 1
            if d == 0: return i + 1
        i += 1
    return N

rules = []  # dict(ctx, sels, start, bstart, bend, end, decls)
LEAF_AT = ('@keyframes', '@-webkit-keyframes', '@font-face', '@page', '@property', '@counter-style')

def parse(i, end, ctx):
    while i < end:
        c = src[i]
        if c.isspace() or c == ';': i += 1; continue
        if c == '/' and src.startswith('/*', i): i = skip_comment(i); continue
        if c == '}': i += 1; continue
        # read prelude up to { or ;
        j = i
        while j < end and src[j] not in '{;':
            if src[j] == '/' and src.startswith('/*', j): j = skip_comment(j); continue
            if src[j] in '"\'': j = skip_string(j); continue
            j += 1
        if j >= end: break
        pre = re.sub(r'/\*.*?\*/', '', src[i:j], flags=re.S).strip()
        if src[j] == ';': i = j + 1; continue
        be = find_block_end(j)
        if pre.startswith('@'):
            if pre.lower().startswith(LEAF_AT):
                pass
            else:
                parse(j + 1, be - 1, ctx + (re.sub(r'\s+', ' ', pre),))
        else:
            sels = [re.sub(r'\s+', ' ', s.strip()) for s in split_top(pre, ',')]
            rules.append(dict(ctx=ctx, sels=sels, start=i, bstart=j + 1, bend=be - 1, end=be, decls=decls(j + 1, be - 1)))
        i = be

def split_top(s, sep):
    out, d, cur, k = [], 0, '', 0
    while k < len(s):
        ch = s[k]
        if ch in '"\'':
            q = ch; e = k + 1
            while e < len(s) and s[e] != q: e += 2 if s[e] == '\\' else 1
            cur += s[k:e + 1]; k = e + 1; continue
        if ch in '([': d += 1
        elif ch in ')]': d -= 1
        if ch == sep and d == 0: out.append(cur); cur = ''
        else: cur += ch
        k += 1
    out.append(cur); return out

def decls(a, b):
    out = []; i = a; st = a; d = 0
    while i <= b:
        c = src[i] if i < b else ';'
        if i < b and c == '/' and src.startswith('/*', i): i = skip_comment(i); continue
        if i < b and c in '"\'': i = skip_string(i); continue
        if c == '(': d += 1
        elif c == ')': d -= 1
        if (c == ';' and d == 0) or i == b:
            txt = src[st:i]; clean = re.sub(r'/\*.*?\*/', '', txt, flags=re.S).strip()
            if ':' in clean:
                p, v = clean.split(':', 1); p = p.strip().lower(); v = v.strip()
                imp = bool(re.search(r'!\s*important\s*$', v, re.I))
                out.append(dict(p=p, v=v, imp=imp, s=st, e=min(i + 1, b)))
            st = i + 1
        i += 1
    return out

parse(0, N, ())
RISKY_V = re.compile(r'dvh|svh|lvh|dvw|svw|lvw|color-mix|env\(|-webkit-|-moz-|cqw|cqh|cqi|anchor|@', re.I)
RISKY_S = re.compile(r':has\(|:is\(|:where\(|::-webkit|:-webkit|::-moz|:focus-visible|@')

# index: (ctx, sel, prop) -> list of (rule_idx, imp)
later = {}
for ri in range(len(rules) - 1, -1, -1):
    r = rules[ri]
    r['dead'] = set()
    for di, d in enumerate(r['decls']):
        if d['p'].startswith('--'): pass
        ok = True
        for s in r['sels']:
            hits = later.get((r['ctx'], s, d['p']))
            if not hits or not any(imp or not d['imp'] for imp in hits): ok = False; break
        if ok and not RISKY_V.search(d['v']): r['dead'].add(di)
    for d in r['decls']:
        if RISKY_V.search(d['v']) or any(RISKY_S.search(s) for s in r['sels']): continue
        for s in r['sels']:
            later.setdefault((r['ctx'], s, d['p']), []).append(d['imp'])

# build output
cuts = []
nd = nr = 0
for r in rules:
    if not r['dead']: continue
    if len(r['dead']) == len(r['decls']):
        cuts.append((r['start'], r['end'])); nr += 1; nd += len(r['decls'])
    else:
        for di in r['dead']:
            d = r['decls'][di]; cuts.append((d['s'], d['e'])); nd += 1
cuts.sort()
out = []; pos = 0
for a, b in cuts:
    if a < pos: continue
    out.append(src[pos:a]); pos = b
out.append(src[pos:])
res = ''.join(out)
# tidy: empty "{ }" leftovers and ";;"
res = re.sub(r'\{\s*;+', '{', res); res = re.sub(r';\s*;', ';', res)
open(sys.argv[2], 'w', encoding='utf8').write(res)
print('rules', len(rules), 'dead declarations', nd, 'whole rules removed', nr, 'bytes', N, '->', len(res))
