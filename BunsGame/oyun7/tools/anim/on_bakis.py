# Fast authoring look (no browser): every symbol's clip as one row of frames, drawn in PIL from the pose dumps.
#   python tools/anim/on_bakis.py win [n=10] [scale=0.45] -> qa/tmp/on-bakis-<clip>.jpg
import os, sys, json, subprocess
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cizim
ROOT = cizim.ROOT
IDS = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S', 'N']
clip = sys.argv[1] if len(sys.argv) > 1 else 'win'
n = int(sys.argv[2]) if len(sys.argv) > 2 else 10
scale = float(sys.argv[3]) if len(sys.argv) > 3 else 0.45
tmp = os.path.join(ROOT, 'qa', 'tmp')
rows = []
for sid in IDS:
    out = os.path.join(tmp, 'poz-%s.json' % sid)
    subprocess.run(['node', os.path.join(ROOT, 'tools', 'anim', 'poz.js'), os.path.join(ROOT, 'game', 'anim', 'semboller', sid + '.json'), clip, out, '--n', str(n)], check=True)
    d = json.load(open(out))
    p = os.path.join(tmp, 'row-%s.jpg' % sid)
    cizim.sheet(d, p, scale, 0.16, (20, 11, 42))
    rows.append(Image.open(p)); os.remove(out)
W = max(r.width for r in rows)
cv = Image.new('RGB', (W, sum(r.height for r in rows)), (0, 0, 0))
y = 0
for r in rows:
    cv.paste(r, (0, y)); y += r.height
for sid in IDS:
    os.remove(os.path.join(tmp, 'row-%s.jpg' % sid))
o = os.path.join(tmp, 'on-bakis-%s.jpg' % clip)
cv.save(o, quality=86)
print(o, cv.size)
