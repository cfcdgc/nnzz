"""Cut the symbol sheet into single transparent symbols by alpha islands (K2 draft cut, not the final game cut)."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.normpath(os.path.join(HERE, '..', '..'))
src = os.path.join(ART, 'gen', 'raw', 'sembol_v1.png'); out = os.path.join(ART, 'k2', 'sembol')
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert('RGBA'); a = np.asarray(im)[..., 3] > 24
lab, n = ndi.label(ndi.binary_dilation(a, iterations=3))
sizes = ndi.sum(a, lab, range(1, n + 1)); cm = ndi.center_of_mass(a, lab, range(1, n + 1))
seeds = [i for i in range(n) if sizes[i] > 15000]
owner = {}
for i in range(n):
    if sizes[i] < 30: continue
    if i in seeds: owner[i] = i; continue
    d = [((cm[i][0] - cm[j][0]) ** 2 + (cm[i][1] - cm[j][1]) ** 2, j) for j in seeds]
    dist, j = min(d)
    if dist ** 0.5 < 260: owner[i] = j
A = np.asarray(im)
groups = []
for j in seeds:
    m = np.isin(lab, [i + 1 for i, o in owner.items() if o == j]) & a
    ys, xs = np.where(m); groups.append((cm[j][0], cm[j][1], m, ys.min(), ys.max(), xs.min(), xs.max()))
groups.sort(key=lambda g: g[0])
rows_ = [groups[0:4], groups[4:8], groups[8:11]]
groups = [g for r in rows_ for g in sorted(r, key=lambda g: g[1])]
names = ['contract', 'hourglass', 'sack', 'inkpot', 'wild', 'bonus', 'A', 'K', 'Q', 'J', '10']
print('symbols', len(groups))
for g, nm in zip(groups, names):
    cy, cx, m, y0, y1, x0, x1 = g
    sub = A[y0:y1 + 1, x0:x1 + 1].copy(); sub[..., 3] = np.where(ndi.binary_dilation(m, iterations=2)[y0:y1 + 1, x0:x1 + 1], sub[..., 3], 0)
    Image.fromarray(sub).save(os.path.join(out, nm + '.png')); print(nm, x1 - x0 + 1, y1 - y0 + 1)
