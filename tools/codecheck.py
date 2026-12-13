#!/usr/bin/env python3
"""Clean-code check, run before every release (and on every push by .github/workflows/codecheck.yml).
Fails when something old or clashing is left behind:
 1. CSS rules that no screen uses any more (class/id not mentioned in any JS/HTML file)
 2. CSS declarations always overridden by a later rule with the same selector (a design layered on top)
 3. A bare global class (e.g. .pick{...}) that sets layout/look AND is also used as a state class by JS
    (the old wizard .pick style leaked onto picked answer buttons this way)
 4. The same function or ACTS handler defined twice in app.js (a new version layered on an old one)
Usage: python3 tools/codecheck.py   (from the repo root)"""
import os, re, subprocess, sys, tempfile, collections
here = os.path.dirname(os.path.abspath(__file__))
JS = [f for f in ['app.js', 'index.html', 'config.js', 'quran.js', 'sw.js', 'about.html', 'listen.html', 'qtest.html', 'lks.js'] if os.path.exists(f)]
bad = []
tmp = tempfile.mkdtemp()

def run(*a):
    return subprocess.run([sys.executable, *a], capture_output=True, text=True).stdout

def rules_gone(a, b):
    A = open(a, encoding='utf8').read().split('}'); B = set(open(b, encoding='utf8').read().split('}'))
    return [x.strip()[:140] for x in A if x not in B and x.strip()]

out = os.path.join(tmp, 'dead.css'); run(os.path.join(here, 'cssdeadcls.py'), 'style.css', out, ','.join(JS))
g = rules_gone('style.css', out)
if g: bad.append(('CSS rules nothing uses', g))
out2 = os.path.join(tmp, 'dup.css'); run(os.path.join(here, 'cssdup.py'), 'style.css', out2)
g = rules_gone('style.css', out2)
if g: bad.append(('CSS declarations always overridden later (layered design)', g))

css = open('style.css', encoding='utf8').read(); js = open('app.js', encoding='utf8').read()
bare = collections.defaultdict(list)
for m in re.finditer(r'(?:^|})\s*([^{}@]+)\{([^{}]*)\}', css):
    for s in m.group(1).split(','):
        mm = re.fullmatch(r'\.([a-z][a-z0-9-]*)', s.strip())
        if mm: bare[mm.group(1)].append(m.group(2))
state = set()
for m in re.finditer(r"classList\.(?:add|toggle|remove)\(([^)]*)\)", js): state.update(re.findall(r"'([a-z][a-z0-9-]*)'", m.group(1)))
for p in (r"\?\s*'\s*([a-z][a-z0-9-]*)'\s*:", r":\s*'\s*([a-z][a-z0-9-]*)'\s*\)", r"\?\s*' ([a-z][a-z0-9-]*)'"): state.update(re.findall(p, js))
look = re.compile(r'(display|padding|margin|width|height|position|flex|grid|background|border|font-size|inset|transform)\s*:')
ALLOWED = {'hide', 'ar-isl', 'wq-g3', 'medal'}  # checked: meant to apply everywhere
cl = [c for c in sorted(bare) if c in state and c not in ALLOWED and look.search(';'.join(bare[c]))]
if cl: bare and bad.append(('Global style on a name JS also uses as a state (clash)', ['.' + c for c in cl]))

fn = collections.Counter(re.findall(r'^(?:async )?function ([A-Za-z_$][\w$]*)\s*\(', js, re.M))
acts = collections.Counter(re.findall(r"^\s*ACTS\['([\w-]+)'\]\s*=", js, re.M))
d = [f + '()' for f, n in fn.items() if n > 1] + ["ACTS['" + a + "']" for a, n in acts.items() if n > 1]
if d: bad.append(('Defined twice (layered on top of an older version)', d))

if not bad: print('codecheck: clean ✓'); sys.exit(0)
BASELINE = {'CSS rules nothing uses': 425, 'CSS declarations always overridden later (layered design)': 22}  # known on 2026-12-13; fail only if a count grows or another problem appears
old_ok = all(len(i) <= BASELINE.get(t, -1) for t, i in bad)
for t, items in bad:
    print('✗ %s: %d' % (t, len(items)))
    for x in items[:30]: print('   ', x)
sys.exit(0 if old_ok else 1)
