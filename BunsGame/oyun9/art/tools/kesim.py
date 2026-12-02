"""Shared cutting helpers for BG28 art: split a transparent (or keyed) sheet into parts by connected alpha islands.
Small islands (sparkles, tassels) join the nearest big island; nothing is cut along straight lines."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def islands(rgba, big=8000, join=3, attach=220, thr=24):
    A = np.asarray(rgba.convert('RGBA'))
    a = A[..., 3] > thr
    lab, n = ndi.label(ndi.binary_dilation(a, iterations=join))
    idx = range(1, n + 1)
    sizes = ndi.sum(a, lab, idx); cm = ndi.center_of_mass(a, lab, idx)
    seeds = [i for i in range(n) if sizes[i] > big]
    owner = {}
    for i in range(n):
        if sizes[i] < 20: continue
        if i in seeds: owner[i] = i; continue
        d = min(((cm[i][0] - cm[j][0]) ** 2 + (cm[i][1] - cm[j][1]) ** 2, j) for j in seeds)
        if d[0] ** 0.5 < attach: owner[i] = d[1]
    out = []
    for j in seeds:
        m = np.isin(lab, [i + 1 for i, o in owner.items() if o == j]) & a
        ys, xs = np.where(m)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        sub = A[y0:y1, x0:x1].copy()
        keep = ndi.binary_dilation(m, iterations=2)[y0:y1, x0:x1]
        sub[..., 3] = np.where(keep, sub[..., 3], 0)
        out.append({'img': Image.fromarray(sub), 'box': (int(x0), int(y0), int(x1), int(y1)),
                    'c': (float(cm[j][1]), float(cm[j][0])), 'area': int(sizes[j])})
    return out


def grid_order(parts, rows):
    """Sort parts into reading order given the number of rows."""
    ps = sorted(parts, key=lambda p: p['c'][1])
    k = len(ps) / rows; res = []
    for r in range(rows):
        row = ps[round(r * k):round((r + 1) * k)]
        res += sorted(row, key=lambda p: p['c'][0])
    return res


def fit(im, side):
    s = side / max(im.size)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)


def square(im, side, fill):
    """Centre the sprite on a square transparent canvas; its long side = fill * side."""
    f = fit(im, side * fill); c = Image.new('RGBA', (side, side))
    c.alpha_composite(f, ((side - f.width) // 2, (side - f.height) // 2)); return c
