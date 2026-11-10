"""Helpers for turning generated art (art/gen/src) into game files.
split(): cut a transparent sprite sheet into its separate sprites, reading order.
fit_square(): centre a sprite in a square canvas.  nine(): 9-slice resize."""
import numpy as np
from PIL import Image


def _runs(mask, min_gap):
    """[start, end) runs of True in a 1D mask; runs closer than min_gap are merged."""
    idx = np.nonzero(mask)[0]
    if not len(idx):
        return []
    runs, s, p = [], idx[0], idx[0]
    for i in idx[1:]:
        if i - p > min_gap:
            runs.append((s, p + 1))
            s = i
        p = i
    runs.append((s, p + 1))
    return runs


def split(im, rows, min_gap=4, alpha=120, min_size=60, pad=6):
    """Sprites of a sheet with `rows` rows: rows are found first (largest empty bands), then columns per row."""
    a = np.asarray(im.convert('RGBA'))[:, :, 3] > alpha
    bands = [r for r in _runs(a.any(axis=1), min_gap) if r[1] - r[0] >= min_size]
    while len(bands) > rows:  # merge the two bands with the smallest gap
        g = [bands[i + 1][0] - bands[i][1] for i in range(len(bands) - 1)]
        i = int(np.argmin(g))
        bands[i:i + 2] = [(bands[i][0], bands[i + 1][1])]
    out = []
    for y0, y1 in bands:
        for x0, x1 in _runs(a[y0:y1].any(axis=0), min_gap):
            if x1 - x0 < min_size:
                continue
            ys = np.nonzero(a[y0:y1, x0:x1].any(axis=1))[0]
            # solid pixels find the sprite; the pad keeps its soft edge
            out.append(im.crop((max(0, x0 - pad), max(0, y0 + ys[0] - pad), min(im.width, x1 + pad), min(im.height, y0 + ys[-1] + 1 + pad))))
    return out


def clean(im, alpha_floor=10):
    """Drop near-invisible haze so sprites have clean edges."""
    d = np.asarray(im.convert('RGBA')).copy()
    d[d[:, :, 3] < alpha_floor] = 0
    return Image.fromarray(d)


def fit_square(im, size, fill=0.94, dy=0):
    """Scale the sprite to `fill` of a size x size canvas and centre it."""
    s = size * fill / max(im.size)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    c = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    c.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2 + dy))
    return c


def nine(im, src, dst_size, dst):
    """9-slice: src=(l,t,r,b) inner rectangle in the source, dst=(l,t,r,b) where it must land in a dst_size image."""
    W, H = dst_size
    xs, ys = [0, src[0], src[2], im.width], [0, src[1], src[3], im.height]
    xd, yd = [0, dst[0], dst[2], W], [0, dst[1], dst[3], H]
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for i in range(3):
        for j in range(3):
            w, h = xd[i + 1] - xd[i], yd[j + 1] - yd[j]
            if w > 0 and h > 0:
                out.paste(im.crop((xs[i], ys[j], xs[i + 1], ys[j + 1])).resize((w, h), Image.LANCZOS), (xd[i], yd[j]))
    return out
