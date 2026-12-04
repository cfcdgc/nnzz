"""giris-kes.py: the bonus intro art (2 Dec 2026 night fix) from art/gen/raw/ to game/assets/art/giris/.
   python art/giris-kes.py   (from the game folder)
   - giris_<kind>.png (16:9 scene plates) -> giris/<kind>.webp 1536x864
   - ad_<kind>.png (painted bonus names, transparent) -> trimmed giris/ad_<kind>.webp (max 1100 px wide)
   - rakam.png (digits 0-9 on the top row, FREE SPINS below) -> giris/rakam.webp + rakam.json (kit atlas format:
     { line, glyphs: { ch: { x, y, w, adv } } }, read by Sahne.Efekt.sayiAtlas) and giris/free_spins.webp
   Digits are cut by the alpha column profile of their row (gaps), never by a fixed grid; touching digits are split at the
   thinnest column of the widest piece until there are ten."""
import json, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw')
OUT = os.path.join(HERE, '..', 'game', 'assets', 'art', 'giris')
os.makedirs(OUT, exist_ok=True)


def trim(im, pad=6):
    a = np.array(im)[:, :, 3]
    ys, xs = np.where(a > 8)
    return im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad + 1), min(im.height, ys.max() + pad + 1)))


for k in ('river', 'arms', 'stacked'):
    im = Image.open(os.path.join(RAW, 'giris_' + k + '.png')).convert('RGB').resize((1536, 864), Image.LANCZOS)
    im.save(os.path.join(OUT, k + '.webp'), quality=84, method=6)
    ad = trim(Image.open(os.path.join(RAW, 'ad_' + k + '.png')).convert('RGBA'))
    if ad.width > 1100:
        ad = ad.resize((1100, round(ad.height * 1100 / ad.width)), Image.LANCZOS)
    ad.save(os.path.join(OUT, 'ad_' + k + '.webp'), quality=90, method=6)
    print(k, 'scene 1536x864, name', ad.size)
# the painted TOTAL WIN of the bonus total scene (kit 0.3.3)
ad = trim(Image.open(os.path.join(RAW, 'ad_toplam.png')).convert('RGBA'))
if ad.width > 1100:
    ad = ad.resize((1100, round(ad.height * 1100 / ad.width)), Image.LANCZOS)
ad.save(os.path.join(OUT, 'ad_toplam.webp'), quality=90, method=6); print('toplam name', ad.size)

im = Image.open(os.path.join(RAW, 'rakam.png')).convert('RGBA')
A = np.array(im)[:, :, 3] > 30
rows = A.sum(1)
# the two rows of the sheet: bands of non-empty lines
bands, y = [], 0
while y < len(rows):
    if rows[y] > 0:
        y0 = y
        while y < len(rows) and rows[y] > 0:
            y += 1
        if y - y0 > 40:
            bands.append((y0, y))
    y += 1
assert len(bands) >= 2, bands
(d0, d1), (f0, f1) = bands[0], bands[1]
cols = A[d0:d1].sum(0)
segs, x = [], 0
while x < len(cols):
    if cols[x] > 0:
        x0 = x
        while x < len(cols) and cols[x] > 0:
            x += 1
        if x - x0 > 8:
            segs.append([x0, x])
    x += 1
while len(segs) < 10:                       # touching digits: split the widest piece at its thinnest inner column
    i = max(range(len(segs)), key=lambda j: segs[j][1] - segs[j][0])
    a, b = segs[i]
    w = b - a
    inner = range(a + w // 4, b - w // 4)
    m = min(inner, key=lambda c: cols[c])
    segs[i:i + 1] = [[a, m], [m, b]]
assert len(segs) == 10, segs
glyphs, tiles = {}, []
from scipy import ndimage
for n, (a, b) in enumerate(segs):
    t = im.crop((a, d0, b, d1))
    # (audit 2 Dec night: a red splinter stood left of "8" and "9") keep only the digit: connected pieces of the tile that are big
    # (>= 15 % of the largest); slivers of the neighbouring digit at the tile's edges are cleared
    ta = np.array(t); lab, nl = ndimage.label(ta[:, :, 3] > 30)
    if nl > 1:
        boy = ndimage.sum(np.ones_like(lab), lab, range(1, nl + 1)); keep = [i + 1 for i, v in enumerate(boy) if v >= 0.15 * boy.max()]
        ta[~np.isin(lab, keep) & (lab > 0), 3] = 0
        # soft edge pixels (alpha <= 30) next to removed pieces: clear what is not near a kept piece
        near = ndimage.binary_dilation(np.isin(lab, keep), iterations=3); ta[~near, 3] = 0
        t = Image.fromarray(ta)
    tiles.append(t)
H = d1 - d0
atlas = Image.new('RGBA', (sum(t.width + 8 for t in tiles) + 8, H), (0, 0, 0, 0))
x = 8
for n, t in enumerate(tiles):
    atlas.paste(t, (x, 0))
    glyphs[str(n)] = {'x': x, 'y': 0, 'w': t.width, 'adv': round(t.width * 0.84)}
    x += t.width + 8
atlas.save(os.path.join(OUT, 'rakam.webp'), quality=90, method=6)
json.dump({'image': 'rakam.webp', 'width': atlas.width, 'height': H, 'line': H, 'mode': 'paint', 'glyphs': glyphs}, open(os.path.join(OUT, 'rakam.json'), 'w'))
fs = trim(im.crop((0, f0, im.width, f1)))
fs.save(os.path.join(OUT, 'free_spins.webp'), quality=90, method=6)
print('digits', [g['w'] for g in glyphs.values()], 'line', H, 'free spins', fs.size)
