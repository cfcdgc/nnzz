"""AW27 bonus intro scenes (2 Dec 2026 night, owner: "the bonus intro screen looks very amateur"): cuts the painted pages into
game/assets/art/giris/.
  plates   g1_bell / g2_full / g3_unh (1536x864, opaque)          -> giris/bg_bell|bg_full|bg_unh.webp
  names    n2_adlar: four rows (CURFEW BELL, FULL MOON, UNHINGED, FREE SPINS), split by empty rows of the alpha
                                                                  -> giris/ad_bell|ad_full|ad_unh|ad_fs.webp
  digits   n3_rakam: 0-4 / 5-9, connected parts in reading order   -> giris/rakam.webp (one strip) + giris/rakam.json
python art/tools/giris.py
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(ROOT, 'art', 'gen', 'raw')
OUT = os.path.join(ROOT, 'game', 'assets', 'art', 'giris')
os.makedirs(OUT, exist_ok=True)


def tight(im, pad=6):
    a = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(a > 12)
    return im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad + 1), min(im.height, ys.max() + pad + 1)))


def plates():
    for k in ('bell', 'full', 'unh'):
        src = {'bell': 'g1_bell', 'full': 'g2_full', 'unh': 'g3_unh'}[k]
        im = Image.open(os.path.join(RAW, src + '.png')).convert('RGB')
        im.save(os.path.join(OUT, 'bg_' + k + '.webp'), quality=86, method=6)
        print('bg_' + k, im.size)


def names():
    im = Image.open(os.path.join(RAW, 'n2_adlar.png')).convert('RGBA')
    a = np.asarray(im)[..., 3] > 20
    rows = a.any(axis=1)
    bands, y = [], 0
    while y < len(rows):
        if rows[y]:
            y0 = y
            while y < len(rows) and rows[y]:
                y += 1
            if y - y0 > 30:
                bands.append((y0, y))
        y += 1
    assert len(bands) == 4, 'expected 4 rows of lettering, got %d %s' % (len(bands), bands)
    for k, (y0, y1) in zip(('bell', 'full', 'unh', 'fs'), bands):
        t = tight(im.crop((0, y0, im.width, y1)))
        if t.width > 960:
            t = t.resize((960, round(t.height * 960 / t.width)), Image.LANCZOS)
        t.save(os.path.join(OUT, 'ad_' + k + '.webp'), quality=92, method=6)
        print('ad_' + k, t.size)


def digits():
    im = Image.open(os.path.join(RAW, 'n3_rakam.png')).convert('RGBA')
    arr = np.asarray(im)
    lab, n = nd.label(arr[..., 3] > 20)
    objs = [(s, (lab[s] > 0).sum()) for s in nd.find_objects(lab)]
    big = [s for s, area in objs if area > 4000]
    # two touching digits make one wide part: split it at the thinnest column of its middle third (never a fixed line)
    med = sorted(s[1].stop - s[1].start for s in big)[len(big) // 2]
    for s in list(big):
        w = s[1].stop - s[1].start
        if w > 1.6 * med:
            col = (arr[s[0], s[1], 3] > 20).sum(axis=0)
            a0, a1 = w // 3, 2 * w // 3
            cut = s[1].start + a0 + int(np.argmin(col[a0:a1]))
            big.remove(s); big += [(s[0], slice(s[1].start, cut)), (s[0], slice(cut, s[1].stop))]
            print('split a wide part at x', cut)
    assert len(big) == 10, 'expected 10 digits, got %d' % len(big)
    # reading order: two rows (by centre y), left to right
    big.sort(key=lambda s: ((s[0].start + s[0].stop) / 2 > im.height / 2, s[1].start))
    H = max(s[0].stop - s[0].start for s in big) + 12
    glyphs, x, tiles = {}, 0, []
    for d, s in enumerate(big):
        g = tight(im.crop((s[1].start, s[0].start, s[1].stop, s[0].stop)), pad=4)
        tiles.append(g)
    W = sum(t.width for t in tiles) + 8 * len(tiles)
    strip = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for d, t in enumerate(tiles):
        strip.alpha_composite(t, (x, H - t.height - 6))       # bottom-aligned (same baseline)
        glyphs[str(d)] = {'x': x, 'y': 0, 'w': t.width, 'h': H}
        x += t.width + 8
    k = 200 / H                                               # 200 texture px tall (a digit is ~130 design px at most)
    strip = strip.resize((round(W * k), 200), Image.LANCZOS)
    glyphs = {d: {'x': round(g['x'] * k, 1), 'y': 0, 'w': round(g['w'] * k, 1), 'h': 200} for d, g in glyphs.items()}
    H = 200
    strip.save(os.path.join(OUT, 'rakam.webp'), quality=92, method=6)
    json.dump({'line': H, 'glyphs': glyphs}, open(os.path.join(OUT, 'rakam.json'), 'w'), indent=1)
    print('rakam', strip.size, [glyphs[str(d)]['w'] for d in range(10)])


if __name__ == '__main__':
    plates(); names(); digits()
