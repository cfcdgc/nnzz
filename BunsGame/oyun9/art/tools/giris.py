"""Bonus intro art (2 Dec 2026 night round): cuts the painted names and the painted digit row, scales the three scene
backgrounds. Input art/gen/raw/{giris_three_v1, giris_master_v1, giris_unbottled_v1, giris_ad_v1, rakam_v1}.png
Output game/assets/art/giris/: bg_three.webp, bg_master.webp, bg_unbottled.webp (1600x900), ad_three|ad_master|ad_unbottled|
ad_freespins.webp (trimmed, transparent), rakam.webp + rakam.json (one row atlas: glyph boxes and advances, 0-9).
python art/tools/giris.py"""
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
RAW = os.path.join(ROOT, 'art', 'gen', 'raw')
OUT = os.path.join(ROOT, 'game', 'assets', 'art', 'giris')
os.makedirs(OUT, exist_ok=True)


def bands(profile, min_gap, min_len):
    """runs of non-empty positions in a 1D profile, split where at least min_gap empty positions follow each other"""
    on = profile > 0
    runs, start, gap = [], None, 0
    for i, v in enumerate(on):
        if v:
            if start is None:
                start = i
            gap = 0
        elif start is not None:
            gap += 1
            if gap >= min_gap:
                runs.append((start, i - gap + 1)); start = None; gap = 0
    if start is not None:
        runs.append((start, len(on) - gap))
    return [r for r in runs if r[1] - r[0] >= min_len]


def trim(im, pad=6):
    a = np.array(im)[:, :, 3]
    ys, xs = np.nonzero(a > 8)
    box = (max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + 1 + pad), min(im.height, ys.max() + 1 + pad))
    return im.crop(box)


def clean(im):
    """drop faint alpha noise of the transparent sheet"""
    a = np.array(im)
    a[:, :, 3][a[:, :, 3] < 10] = 0
    return Image.fromarray(a)


# 1. backgrounds
for k in ['three', 'master', 'unbottled']:
    im = Image.open(os.path.join(RAW, 'giris_%s_v1.png' % k)).convert('RGB').resize((1600, 900), Image.LANCZOS)
    im.save(os.path.join(OUT, 'bg_%s.webp' % k), quality=86, method=6)

# 2. names: four rows
sheet = clean(Image.open(os.path.join(RAW, 'giris_ad_v1.png')).convert('RGBA'))
A = np.array(sheet)[:, :, 3]
rows = bands((A > 40).sum(axis=1) > 3, 12, 40)
assert len(rows) == 4, 'expected 4 rows of words, got %d %s' % (len(rows), rows)
names = ['three', 'master', 'unbottled', 'freespins']
meta = {}
for (y0, y1), n in zip(rows, names):
    part = trim(sheet.crop((0, max(0, y0 - 8), sheet.width, min(sheet.height, y1 + 8))))
    if part.width > 900:
        part = part.resize((900, round(part.height * 900 / part.width)), Image.LANCZOS)
    part.save(os.path.join(OUT, 'ad_%s.webp' % n), quality=90, method=6)
    meta[n] = list(part.size)
    edge = np.array(part)[:, :, 3]
    meta[n + '_kenar'] = int(max(edge[0].max(), edge[-1].max(), edge[:, 0].max(), edge[:, -1].max()))   # >0 = touches the crop edge

# 3. digits: ten glyphs in one row
dg = clean(Image.open(os.path.join(RAW, 'rakam_v1.png')).convert('RGBA'))
D = np.array(dg)[:, :, 3]
prof = (D > 40).sum(axis=0).astype(float)
xs_on = np.nonzero(prof > 2)[0]
L, R = int(xs_on.min()), int(xs_on.max()) + 1
# the painted shadows of neighbouring digits touch: cut at the thinnest column near each expected boundary
sm = np.convolve(prof, np.ones(5) / 5, mode='same')
cuts = [L]
for i in range(1, 10):
    e = L + (R - L) * i / 10
    w0, w1 = int(e - 55), int(e + 55)
    cuts.append(w0 + int(np.argmin(sm[w0:w1])))
cuts.append(R)
cols = [(cuts[i], cuts[i + 1]) for i in range(10)]
ys = np.nonzero((D > 40).sum(axis=1) > 2)[0]
y0, y1 = max(0, ys.min() - 6), min(dg.height, ys.max() + 7)
H = 160
k = H / (y1 - y0)
glyphs, x = {}, 0
cells = []
for i, (a, b) in enumerate(cols):
    g = dg.crop((a, y0, b, y1))
    g = g.resize((max(1, round(g.width * k)), H), Image.LANCZOS)
    cells.append((str(i), g))
W = sum(g.width for _, g in cells) + 4 * len(cells)
atlas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for ch, g in cells:
    atlas.paste(g, (x, 0))
    glyphs[ch] = {'x': x, 'y': 0, 'w': g.width, 'adv': round(g.width * 0.86)}
    x += g.width + 4
atlas.save(os.path.join(OUT, 'rakam.webp'), quality=92, method=6)
# the kits' painted-number atlas format (ui/gorunum/boya/rakam.json), so Sahne.Efekt.sayiAtlas reads it as it is
json.dump({'image': 'rakam.webp', 'width': W, 'height': H, 'line': H, 'mode': 'paint', 'source': 'rakam_v1', 'glyphs': glyphs}, open(os.path.join(OUT, 'rakam.json'), 'w'), indent=1)
meta['rakam'] = [W, H]
print(json.dumps(meta))
