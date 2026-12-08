# Puts the raw takes the master rejected only as "too peaky" (at most 8 dB short) back into ham/ for the events that
# carry "peaky": true in istem.json (4 Dec, no credits left).   python ses/kaynak/_peaky.py
import json, os, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); HAM = os.path.join(HERE, 'ham'); RET = os.path.join(HAM, 'ret')
ev = json.load(open(os.path.join(HERE, 'istem.json'), encoding='utf8'))['events']
meta = json.load(open(os.path.join(HERE, 'master-meta.json'), encoding='utf8'))
last = {}
for r in meta.get('rejected', []): last[r.get('raw')] = r
n = 0
for raw, r in last.items():
    why = r.get('why', '')
    if not why.startswith('too peaky') or not ev.get(r.get('event'), {}).get('peaky'): continue
    if float(why.split(': ')[1].split(' dB')[0]) > 8.0: continue
    src = os.path.join(RET, r.get('moved') or raw); dst = os.path.join(HAM, raw)
    if os.path.exists(src) and not os.path.exists(dst): shutil.copy2(src, dst); n += 1; print('back', raw, why[:40])
print(n, 'peaky takes back in ham/')
