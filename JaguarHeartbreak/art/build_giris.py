"""Bonus intro art (2 Dec 2026 night fix round): cuts the five raw pages into game files. No API call; re-runnable.
   raw/giris_{fifth,serpent,night}_v1.png -> game/assets/art/giris/<kind>.webp      (scene plates, 1280x720)
   raw/giris_adlar_v1.png                -> game/assets/art/giris/ad_<kind>.webp     (painted titles; rows split by alpha)
                                            + ad_fs.webp ("FREE SPINS")
   raw/giris_rakam_v1.png                -> game/assets/art/giris/rakam.webp + rakam.json (kit atlas format: line, glyphs{x,y,w,adv})
   python art/build_giris.py"""
import os, json
from PIL import Image
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, 'gen', 'raw')
OUT = os.path.join(ROOT, '..', 'game', 'assets', 'art', 'giris')
os.makedirs(OUT, exist_ok=True)


def runs(mask, min_gap, min_len):
    """[start, end) runs of True in a 1-D mask, joining gaps shorter than min_gap"""
    out, s = [], None
    for i, v in enumerate(list(mask) + [False]):
        if v and s is None: s = i
        if not v and s is not None: out.append([s, i]); s = None
    j = []
    for r in out:
        if j and r[0] - j[-1][1] < min_gap: j[-1][1] = r[1]
        else: j.append(r)
    return [r for r in j if r[1] - r[0] >= min_len]


def trim(im, pad=6):
    a = np.array(im.split()[-1]) > 8
    ys, xs = np.where(a)
    return im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + 1 + pad), min(im.height, ys.max() + 1 + pad)))


# 1. plates
for k in ('fifth', 'serpent', 'night'):
    im = Image.open(os.path.join(RAW, 'giris_%s_v1.png' % k)).convert('RGB').resize((1280, 720), Image.LANCZOS)
    im.save(os.path.join(OUT, k + '.webp'), quality=84, method=6)
    print('plate', k, im.size)

# 2. titles: four rows
im = Image.open(os.path.join(RAW, 'giris_adlar_v1.png')).convert('RGBA')
a = np.array(im.split()[-1]) > 8
rows = runs(a.any(axis=1), 12, 30)
names = ['fifth', 'serpent', 'night', 'fs']
assert len(rows) == 4, 'expected 4 title rows, got %d %s' % (len(rows), rows)
for n, (y0, y1) in zip(names, rows):
    t = trim(im.crop((0, max(0, y0 - 4), im.width, min(im.height, y1 + 4))))
    t.save(os.path.join(OUT, 'ad_' + n + '.webp'), quality=90, method=6)
    print('title', n, t.size)

# 3. digits: one row of ten, split by alpha columns
im = Image.open(os.path.join(RAW, 'giris_rakam_v1.png')).convert('RGBA')
im = trim(im, 2)
a = np.array(im.split()[-1]) > 24
cols = runs(a.any(axis=0), 1, 20)
if len(cols) != 10:
    # glyphs touch: split at the ten deepest valleys of the alpha column profile
    prof = (np.array(im.split()[-1]) > 24).sum(axis=0).astype(float)
    w = im.width / 10.0
    cuts = [0]
    for i in range(1, 10):
        c = int(i * w); lo, hi = int(c - w * 0.3), int(c + w * 0.3)
        cuts.append(lo + int(np.argmin(prof[lo:hi])))
    cuts.append(im.width)
    cols = [[cuts[i], cuts[i + 1]] for i in range(10)]
print('digit columns', len(cols))
glyphs = []
for x0, x1 in cols:
    g = im.crop((x0, 0, x1, im.height))
    ga = np.array(g.split()[-1]) > 8
    ys = np.where(ga.any(axis=1))[0]
    glyphs.append((g, ys.min(), ys.max()))
top = min(g[1] for g in glyphs); bot = max(g[2] for g in glyphs)
line = int(bot - top + 1 + 8)
pad = 4
W = sum(g[0].width for g in glyphs) + pad * 11
sheet = Image.new('RGBA', (W, line), (0, 0, 0, 0))
meta = {'image': 'rakam.webp', 'width': W, 'height': line, 'line': line, 'mode': 'paint', 'glyphs': {}}
x = pad
ws = [g[0].width for g in glyphs]
adv = int(round(np.median(ws) * 0.9))
for d, (g, y0, y1) in enumerate(glyphs):
    sheet.paste(g.crop((0, top - 4, g.width, top - 4 + line)), (x, 0))
    meta['glyphs'][str(d)] = {'x': int(x), 'y': 0, 'w': int(g.width), 'adv': int(adv)}
    x += g.width + pad
meta['glyphs'][' '] = {'adv': int(adv * 0.5)}
sheet.save(os.path.join(OUT, 'rakam.webp'), quality=92, method=6)
json.dump(meta, open(os.path.join(OUT, 'rakam.json'), 'w'), indent=1)
print('digits', sheet.size, 'line', line, 'adv', adv)

# 4. bonus total titles (kit 0.3.3 count scene): three rows "TOTAL WIN" in the three bonus materials
p = os.path.join(RAW, 'toplam_adlar_v1.png')
if os.path.exists(p):
    im = Image.open(p).convert('RGBA')
    a = np.array(im.split()[-1]) > 8
    rows = runs(a.any(axis=1), 12, 30)
    assert len(rows) == 3, 'expected 3 total title rows, got %d %s' % (len(rows), rows)
    for n, (y0, y1) in zip(['fifth', 'serpent', 'night'], rows):
        t = trim(im.crop((0, max(0, y0 - 4), im.width, min(im.height, y1 + 4))))
        t.save(os.path.join(OUT, 'toplam_' + n + '.webp'), quality=90, method=6)
        print('total title', n, t.size)
