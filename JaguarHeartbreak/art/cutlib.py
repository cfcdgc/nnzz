"""Cutting helpers for Jaguar Heartbreak sheets (transparent or flat-keyed backdrops).

A sprite = every connected component whose centroid falls in its grid slot, so a piece that leans into a neighbouring slot
is kept whole and neighbours are masked out of the crop (no straight column cuts).
"""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def rgba(path):
    return np.asarray(Image.open(path).convert('RGBA')).astype(np.float32)


def black_key(a):
    """Black backdrop (additive fx) -> RGBA with alpha = brightness, colour un-premultiplied."""
    rgb = a[..., :3]
    al = rgb.max(-1)
    al = np.where(al < 10, 0, al)
    un = np.where(al[..., None] > 0, rgb * 255.0 / np.maximum(al[..., None], 1), 0)
    return np.dstack([un.clip(0, 255), al])


def clean_alpha(a, lo=8):
    a = a.copy()
    a[..., 3] = np.where(a[..., 3] < lo, 0, a[..., 3])
    return a


def components(a, thr=24, bridge=3, min_area=150):
    solid = a[..., 3] > thr
    grown = ndi.binary_dilation(solid, iterations=bridge) if bridge else solid
    lab, n = ndi.label(grown)
    lab = np.where(a[..., 3] > 4, lab, 0)          # labels restricted to visible pixels (incl. soft edges)
    out = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        if sl is None:
            continue
        m = lab[sl] == i
        area = int((a[sl][..., 3][m] > thr).sum())
        if area < min_area:
            continue
        ys, xs = np.nonzero(m)
        out.append(dict(id=i, sl=sl, area=area, cy=sl[0].start + ys.mean(), cx=sl[1].start + xs.mean()))
    return lab, out


def grid_slots(names, cols, rows, W, H, box=(0, 0, 1, 1)):
    x0, y0, x1, y1 = box
    s = {}
    for i, n in enumerate(names):
        if n is None:
            continue
        c, r = i % cols, i // cols
        s[n] = (W * (x0 + (x1 - x0) * c / cols), H * (y0 + (y1 - y0) * r / rows),
                W * (x0 + (x1 - x0) * (c + 1) / cols), H * (y0 + (y1 - y0) * (r + 1) / rows))
    return s


def cut_slots(a, slots, **kw):
    """slots {name: (x0,y0,x1,y1) px}. Returns {name: (PIL RGBA trimmed, bbox in sheet)}; the biggest component decides,
    other components of the same slot are kept when they are at least 3% of it (detached glints, drops)."""
    lab, comps = components(a, **kw)
    res = {}
    for n, (x0, y0, x1, y1) in slots.items():
        mine = [c for c in comps if x0 <= c['cx'] < x1 and y0 <= c['cy'] < y1]
        if not mine:
            print('  !! empty slot', n)
            continue
        big = max(c['area'] for c in mine)
        keep = [c['id'] for c in mine if c['area'] >= 0.03 * big]
        m = np.isin(lab, keep)
        ys, xs = np.nonzero(m)
        by0, by1, bx0, bx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        crop = a[by0:by1, bx0:bx1].copy()
        crop[..., 3] *= m[by0:by1, bx0:bx1]
        res[n] = (Image.fromarray(crop.clip(0, 255).astype(np.uint8), 'RGBA'), (int(bx0), int(by0), int(bx1), int(by1)))
    return res


def biggest(a, **kw):
    lab, comps = components(a, **kw)
    c = max(comps, key=lambda c: c['area'])
    return c


def fit(im, side):
    s = side / max(im.size)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)


def scale(im, k):
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def pack(images, max_w=2048, pad=4):
    """Shelf packer. images {name: PIL}. Returns (atlas PIL, {name: [x,y,w,h]})."""
    items = sorted(images.items(), key=lambda kv: -kv[1].height)
    x = y = sh = 0
    pos = {}
    W = min(max_w, max(im.width for _, im in items) + 2 * pad)
    W = max(W, max_w)
    for n, im in items:
        if x + im.width + pad > W:
            x, y, sh = 0, y + sh + pad, 0
        pos[n] = [x + pad, y + pad, im.width, im.height]
        x += im.width + pad
        sh = max(sh, im.height + pad)
    H = y + sh + pad
    used_w = max(p[0] + p[2] for p in pos.values()) + pad
    at = Image.new('RGBA', (used_w, H))
    for n, im in images.items():
        p = pos[n]
        at.paste(im, (p[0], p[1]))
    return at, pos
