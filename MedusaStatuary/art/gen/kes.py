"""Shared cutting helpers for Medusa Statuary final art (run the build scripts from the game folder).

Pieces are cut by connected alpha islands (never by straight grid lines through a neighbour), trimmed, and saved as
lossless-alpha WebP. Every helper is deterministic: re-running the build gives the same files.
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

RAW = 'art/gen/raw/'
OUT = 'game/assets/art/'


def rgba(path):
    return Image.open(path).convert('RGBA')


def islands(img, thr=24, join=6, min_area=150):
    """Connected alpha islands (after a small dilation so a symbol's own sparkles stay with it). Returns list of (mask, bbox)."""
    a = np.asarray(img)[..., 3] > thr
    lab, n = ndi.label(ndi.binary_dilation(a, iterations=join) if join else a)
    out = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        m = (lab == i) & a
        if m.sum() < min_area:
            continue
        ys, xs = np.nonzero(m)
        out.append((m, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)))
    return out


def piece(img, mask, bbox, pad=2):
    """Crop one island with a transparent margin; pixels of other islands are cleared."""
    x0, y0, x1, y1 = bbox
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(img.size[0], x1 + pad), min(img.size[1], y1 + pad)
    a = np.asarray(img).copy()
    a[..., 3] = np.where(mask, a[..., 3], 0)
    return Image.fromarray(a[y0:y1, x0:x1])


def grid_pieces(img, cols, rows, join=0, min_area=40, **kw):
    """One piece per grid slot: the island whose centre lies in the slot (largest if several). Returns list row-major."""
    w, h = img.size
    sw, sh = w / cols, h / rows
    isl = islands(img, join=join, min_area=min_area, **kw)
    slots = [[] for _ in range(cols * rows)]
    for m, bb in isl:
        cx, cy = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
        k = min(rows - 1, int(cy // sh)) * cols + min(cols - 1, int(cx // sw))
        slots[k].append((m, bb))
    res = []
    for k, lst in enumerate(slots):
        if not lst:
            res.append(None)
            continue
        lst.sort(key=lambda t: -t[0].sum())
        m = lst[0][0].copy()
        for m2, _ in lst[1:]:
            m |= m2           # small extras in the same slot (chips, sparks) stay with the piece
        ys, xs = np.nonzero(m)
        res.append(piece(img, m, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)))
    return res


def clean_alpha(img, lo=8):
    """Zero near-transparent fringe and unpremultiply-safe: kill colour under alpha < lo."""
    a = np.asarray(img).copy()
    a[a[..., 3] < lo] = 0
    return Image.fromarray(a)


def fit(img, longest):
    s = longest / max(img.size)
    if s >= 1:
        return img
    return img.resize((max(1, round(img.size[0] * s)), max(1, round(img.size[1] * s))), Image.LANCZOS)


def save(img, rel, longest=None, q=92):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if longest:
        img = fit(img, longest)
    img = clean_alpha(img)
    if path.endswith('.webp'):
        img.save(path, 'WEBP', quality=q, method=6, exact=False)
    elif path.endswith('.jpg'):
        img.convert('RGB').save(path, 'JPEG', quality=q, optimize=True)
    else:
        img.save(path, optimize=True)
    return img
