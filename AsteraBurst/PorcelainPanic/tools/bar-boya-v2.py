"""bar-boya-v2.py: the bar v2 parts (Tur 3, 2 Dec 2026; chief: "betbar yine cok kotu").
   python tools/bar-boya-v2.py
   Cuts art/raw/bar-v2.png (gpt-image-2.6-sunburst, art/prompts/bar-v2.txt) by connected parts (never by columns) into
   game/gorunum/boya/: plaka (dark mahogany pill, one thin gold line; nine-sliced in skin.css), pencere (dark glass window, one thin
   gold bezel; nine-sliced), dugme / dugme-on (small round mahogany key, gold rim; the lit one for "on"), kuyu (round dark glass well,
   the temper faces' tray seat). Also a small copy of the stage's red cape for the FEATURES key (pelerin-k).
   Prints each part's size and the gold line's inner edge (the nine-slice numbers in skin.css come from these).
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
RAW = os.path.join(ROOT, 'art', 'raw')
OUT = os.path.join(ROOT, 'game', 'gorunum', 'boya')

im = Image.open(os.path.join(RAW, 'bar-v2.png')).convert('RGBA'); a = np.array(im)
m = a[..., 3] > 24
lab, n = ndi.label(ndi.binary_dilation(m, iterations=6))
gs = []
for i in range(1, n + 1):
    mm = (lab == i) & m
    if mm.sum() < 800: continue
    ys, xs = np.where(mm); gs.append((ys.min(), xs.min(), ys.max() + 1, xs.max() + 1, lab == i))
gs.sort(key=lambda g: (round(g[0] / 120), g[1]))
names = ['plaka', 'pencere', 'dugme', 'kuyu', 'dugme-on']
# reading order: plate (top), window (middle), then the bottom row left to right: key, lit key, well
bottom = sorted([g for g in gs if g[0] > 600], key=lambda g: g[1])
order = [g for g in gs if g[0] < 200] + [g for g in gs if 300 < g[0] < 600] + bottom
if len(order) != 5: sys.exit('expected 5 parts, got %d' % len(order))
for (y0, x0, y1, x1, mk), nm in zip(order, ['plaka', 'pencere', 'dugme', 'dugme-on', 'kuyu']):
    b = a.copy(); b[..., 3] = np.where(mk, b[..., 3], 0)
    p = Image.fromarray(b).crop((x0, y0, x1, y1))
    if nm.startswith('dugme') or nm == 'kuyu':
        p = p.resize((160, round(p.height * 160 / p.width)), Image.LANCZOS)
    p.save(os.path.join(OUT, nm + '.webp'), 'WEBP', quality=90, alpha_quality=95, method=6)
    q = np.array(p); mid = q[:, q.shape[1] // 2]
    # the gold line: the first bright row from the top along the middle column
    gold = [i for i in range(len(mid)) if mid[i, 3] > 200 and mid[i, 0] > 180 and mid[i, 1] > 110]
    print(nm, p.size, 'gold rows', (gold[0], gold[-1]) if gold else None)

# the FEATURES key's cape: the stage's own red cape, small
cape = Image.open(os.path.join(ROOT, 'game', 'assets', 'art', 'props', 'red-cape.webp')).convert('RGBA')
cape = cape.crop(cape.getbbox()); cape.thumbnail((160, 160), Image.LANCZOS)
cape.save(os.path.join(OUT, 'pelerin-k.webp'), 'WEBP', quality=90, alpha_quality=95, method=6)
print('pelerin-k', cape.size)
