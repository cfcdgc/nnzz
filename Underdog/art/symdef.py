# Reel symbols: which cut-outs make each symbol, how the parts sit at rest, and how big the symbol is in its 256 px cell.
# Local frame of an assembled symbol = pixels of the s2 sheet, origin at the top-left of the first ("body") part.
# FILL = long side of the finished symbol / cell. Card ranks share ONE scale (same letter height); every other symbol is
# normalised by its long side (karar: ajan — the sheet objects differ too much in aspect for a single scale: BONUS is 391 px wide,
# J is 234 px tall; one scale would leave the ranks at 59 % of the cell).
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

CUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cut')
CELL = 256
ORDER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S', 'B1', 'B2', 'B3', 'B4']
LABEL = {'L1': '10', 'L2': 'J', 'L3': 'Q', 'L4': 'K', 'L5': 'A', 'H4': 'soul lantern', 'H3': 'lyre', 'H2': 'coin purse', 'H1': 'helmet',
         'W': 'WILD', 'S': 'BONUS bowl', 'B1': 'bone x2-x5', 'B2': 'bone x10-x25', 'B3': 'bone x50-x100', 'B4': 'bone x250-x500'}
LOW_WIDEST = 0.94                                             # the widest rank ("10") spans 94 % of the cell; the others follow at the same scale
FILL = {'H1': 0.94, 'H2': 0.95, 'H3': 0.92, 'H4': 0.92, 'W': 0.96, 'S': 0.98, 'B1': 0.86, 'B2': 0.90, 'B3': 0.93, 'B4': 0.99}
# recolours done in code so that every symbol owns its hue (K was the same purple as the purse, J the same green as the lyre)
RECOLOUR = {'L2': dict(deg=-30, sat_mul=1.28, val_mul=1.20), 'L4': dict(deg=-14, sat_mul=0.62, val_mul=1.16, mix_white=0.10), 'H3': dict(deg=22, sat_mul=1.05)}


def cut(name):
    page = 's1' if name in ('L1', 'L2', 'L3', 'L4', 'L5', 'W', 'B1', 'H1', 'H2', 'H3', 'H4', 'S') else 's2'
    return Image.open(os.path.join(CUT, page, name + '.png')).convert('RGBA')


def s2(name):
    return Image.open(os.path.join(CUT, 's2', name + '.png')).convert('RGBA')


def lantern_back(cage):
    """Dark glass behind the bars: the filled silhouette of the cage, so the flame has something to glow against."""
    a = np.asarray(cage)[..., 3] > 128
    fill = ndi.binary_fill_holes(ndi.binary_closing(a, iterations=6))
    fill = ndi.binary_erosion(fill, iterations=5)
    h, w = a.shape
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.hypot((xx - w * 0.5) / (w * 0.42), (yy - h * 0.62) / (h * 0.40))
    g = np.clip(1 - d, 0, 1)[..., None]
    rgb = np.array([18, 40, 120]) * (1 - g) + np.array([70, 150, 255]) * g
    out = np.dstack([rgb, fill * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA').filter(ImageFilter.GaussianBlur(0.8))


def lantern_halo(cage, pad=14):
    a = np.asarray(cage)[..., 3] > 128
    fill = ndi.binary_fill_holes(ndi.binary_closing(a, iterations=6))
    big = np.pad(fill, pad).astype(np.float32)
    glow = ndi.gaussian_filter(ndi.binary_dilation(big > 0.5, iterations=5).astype(np.float32), 5)
    out = np.zeros(big.shape + (4,), np.float32)
    out[..., 0], out[..., 1], out[..., 2] = 60, 130, 255
    out[..., 3] = np.clip(glow * 1.15, 0, 1) * 215
    return Image.fromarray(out.astype(np.uint8), 'RGBA')


def bowl_front(bowl, cx, cy, rx, ry):
    """Front wall of the bowl: everything below the lower arc of the opening, so the steak can sit INSIDE the bowl."""
    a = np.asarray(bowl).copy()
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    t = np.clip(1 - ((xx - cx) / rx) ** 2, 0, None)
    arc = cy + ry * np.sqrt(t)
    inside = (np.abs(xx - cx) < rx) & (yy < arc)
    soft = np.clip((yy - arc) / 2.0 + 1, 0, 1)
    a[..., 3] = np.where(np.abs(xx - cx) < rx, a[..., 3] * soft, a[..., 3]).astype(np.uint8)
    a[..., 3][inside & (yy < arc - 2)] = 0
    return Image.fromarray(a, 'RGBA')


def string_sprite(length, width=5):
    """One lyre string: a thin golden rod with a bright core (the game plucks five copies of it)."""
    im = Image.new('RGBA', (width + 4, length), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([1, 0, width + 2, length - 1], radius=3, fill=(120, 78, 18, 255))
    d.rounded_rectangle([2, 1, width + 1, length - 2], radius=2, fill=(236, 190, 70, 255))
    d.line([(width // 2 + 2, 3), (width // 2 + 2, length - 4)], fill=(255, 240, 170, 255), width=1)
    return im


def crossbar(w, h=13):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=6, fill=(104, 66, 14, 255))
    d.rounded_rectangle([2, 2, w - 3, h - 4], radius=4, fill=(226, 176, 60, 255))
    d.rounded_rectangle([5, 3, w - 6, 5], radius=1, fill=(255, 232, 150, 255))
    return im


def assemblies():
    """name -> list of layers {part, im, x, y, z, piv, [static]} in the local frame (body top-left = 0,0)."""
    A = {}
    hb, cr = s2('H1_body'), s2('H1_crest')
    A['H1'] = [dict(part='crest', im=cr, x=22, y=-74, z=0, piv=(0.42, 0.80), note='root runs under the steel dome; scale y from the pivot, never rotate past 6 degrees'),
               dict(part='body', im=hb, x=0, y=0, z=1, piv=(0.5, 1.0))]
    cage, fl = s2('H4_cage'), s2('H4_flame')
    fl = fl.resize((round(fl.width * 0.98), round(fl.height * 0.78)), Image.LANCZOS)
    A['H4'] = [dict(part='halo', im=lantern_halo(cage), x=-14, y=-14, z=-1, piv=(0.5, 0.5), static=True, note='soft cobalt light around the iron so the dark cage never melts into the dark board'),
               dict(part='glass', im=lantern_back(cage), x=0, y=0, z=0, piv=(0.5, 1.0), static=True),
               dict(part='flame', im=fl, x=round(cage.width / 2 - fl.width / 2), y=round(cage.height * 0.875 - fl.height), z=1, piv=(0.5, 0.97), note='pivot at the flame base; flicker = scale y / x'),
               dict(part='body', im=cage, x=0, y=0, z=2, piv=(0.5, 1.0))]
    pb = s2('H2_body')
    coins = [s2('H2_coin%d' % i) for i in (1, 2, 3)]
    coins = [c.resize((round(c.width * 0.60), round(c.height * 0.60)), Image.LANCZOS) for c in coins]
    A['H2'] = [dict(part='body', im=pb, x=0, y=0, z=0, piv=(0.5, 1.0)),
               dict(part='coinBackL', im=coins[1], x=84, y=-12, z=1, piv=(0.5, 0.5), static=True),
               dict(part='coinBackR', im=coins[2], x=160, y=-14, z=1.1, piv=(0.5, 0.5), static=True),
               dict(part='coinBackM', im=coins[0], x=122, y=-30, z=1.2, piv=(0.5, 0.5), static=True),
               dict(part='coin1', im=coins[0], x=92, y=8, z=2, piv=(0.5, 0.5), note='hops straight up, 6 px'),
               dict(part='coin2', im=coins[2], x=154, y=10, z=2.1, piv=(0.5, 0.5)),
               dict(part='coin3', im=coins[1], x=124, y=-4, z=2.2, piv=(0.5, 0.5))]
    lb = s2('H3_body')
    L = [dict(part='body', im=lb, x=0, y=0, z=1, piv=(0.5, 1.0))]
    w, h = lb.size
    bar = crossbar(round(w * 0.50))
    L.append(dict(part='bar', im=bar, x=round(w * 0.25), y=round(h * 0.215), z=0.5, piv=(0.5, 0.5), static=True))
    st = string_sprite(round(h * 0.50))
    for i in range(5):
        L.append(dict(part='string%d' % (i + 1), im=st, x=round(w * (0.345 + 0.0775 * i) - st.width / 2), y=round(h * 0.235), z=0.6 + i * 0.01, piv=(0.5, 0.0),
                      note='pluck = a short x shake that dies out; ends stay under the bar and the base'))
    A['H3'] = L
    bowl, steak = s2('S_bowl'), s2('S_steak')
    steak = steak.resize((round(steak.width * 0.86), round(steak.height * 0.86)), Image.LANCZOS)
    A['S'] = [dict(part='body', im=bowl, x=0, y=0, z=0, piv=(0.5, 1.0)),
              dict(part='steak', im=steak, x=round(bowl.width / 2 - steak.width / 2), y=-66, z=1, piv=(0.5, 0.9), note='bottom third hidden behind the bowl front; hops straight up'),
              dict(part='front', im=bowl_front(bowl, bowl.width * 0.5, bowl.height * 0.185, bowl.width * 0.385, bowl.height * 0.13), x=0, y=0, z=2, piv=(0.5, 1.0), static=True)]
    return A


def flatten(layers, pad=0):
    x0 = min(l['x'] for l in layers); y0 = min(l['y'] for l in layers)
    x1 = max(l['x'] + l['im'].width for l in layers); y1 = max(l['y'] + l['im'].height for l in layers)
    c = Image.new('RGBA', (x1 - x0 + 2 * pad, y1 - y0 + 2 * pad), (0, 0, 0, 0))
    for l in sorted(layers, key=lambda l: l['z']):
        c.alpha_composite(l['im'], (l['x'] - x0 + pad, l['y'] - y0 + pad))
    return c, (x0 - pad, y0 - pad)
