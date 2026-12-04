"""Digit atlas from raw/s_digits.png: 3 rows x 13 glyphs (0-9 x . K). Glyphs touch, so each row is split at the 12 lowest
columns of the alpha profile (min spacing). Writes art/parca/rakam/<tier>/<g>.png, art/parca/rakam/atlas_<tier>.png + .json
(frames: x, y, w, h, baseline-aligned; all glyphs in a tier share the same height). python rakam.py"""
import os, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(H, '..', 'parca', 'rakam')
NAMES = list('0123456789') + ['x', 'dot', 'K']
TIERS = ['dusuk', 'orta', 'kilpayi']
a = np.asarray(Image.open(os.path.join(H, 'raw', 's_digits.png')).convert('RGBA'))
al = a[..., 3]
# row bands from the alpha row profile
rp = (al > 40).sum(1); rows = []; on = False
for y, v in enumerate(rp):
    if v > 3 and not on: on, s = True, y
    if v <= 3 and on: on = False; rows.append((s, y))
rows = [r for r in rows if r[1] - r[0] > 80]
assert len(rows) == 3, rows
for tier, (y0, y1) in zip(TIERS, rows):
    band = al[y0:y1]
    p = ndi.uniform_filter1d((band > 128).sum(0).astype(float), 5)
    xs = np.where(p > 0)[0]; L, R = xs[0], xs[-1]
    if tier == 'kilpayi':   # gold glow fills the gaps: search only near the ivory row's cuts (same column layout)
        p = ndi.uniform_filter1d((band > 235).sum(0).astype(float), 5)
        cuts = [min(range(c - 28, c + 29), key=lambda x: p[x]) for c in prev[1:-1]]
    else:
        cand = sorted(range(L + 30, R - 30), key=lambda x: p[x])
        cuts = []
        for x in cand:
            if all(abs(x - c) > 42 for c in cuts): cuts.append(x)
            if len(cuts) == 12: break
    cuts = [L - 1] + sorted(cuts) + [R + 2]; prev = cuts
    od = os.path.join(OUT, tier); os.makedirs(od, exist_ok=True)
    frames = {}; tiles = []
    for k, nm in enumerate(NAMES):
        x0, x1 = cuts[k], cuts[k + 1]
        g = a[max(0, y0 - 8):y1 + 8, x0:x1].copy()
        # drop alpha bits that belong to neighbours (a column cut can leave slivers): keep components touching the glyph core
        m = g[..., 3] > 24; lab, n = ndi.label(m)
        if n > 1:
            sizes = ndi.sum(m, lab, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = sizes > 0.02 * sizes.max()
            g[..., 3] = np.where(keep[lab], g[..., 3], 0)
        # soft-fade the glow/outline 6..12 px outside the glyph body so column cuts leave no straight seam
        dcore = ndi.distance_transform_edt(g[..., 3] < 200)
        g[..., 3] = (g[..., 3] * np.clip((12 - dcore) / 6, 0, 1)).astype(np.uint8)
        xs2 = np.where((g[..., 3] > 8).any(0))[0]; g = g[:, xs2[0]:xs2[-1] + 1]
        Image.fromarray(g).save(os.path.join(od, nm + '.png'), optimize=True)
        tiles.append((nm, g))
    hh = max(t[1].shape[0] for t in tiles); W = sum(t[1].shape[1] + 4 for t in tiles)
    at = np.zeros((hh, W, 4), np.uint8); x = 0
    for nm, g in tiles:
        at[:g.shape[0], x:x + g.shape[1]] = g; frames[nm] = {'x': x, 'y': 0, 'w': int(g.shape[1]), 'h': int(g.shape[0])}; x += g.shape[1] + 4
    Image.fromarray(at).save(os.path.join(OUT, 'atlas_' + tier + '.png'), optimize=True)
    json.dump({'image': 'atlas_' + tier + '.png', 'glyphHeight': hh, 'frames': frames, 'cuts': [int(c) for c in cuts]},
              open(os.path.join(OUT, 'atlas_' + tier + '.json'), 'w'), indent=1)
    print(tier, (y0, y1), 'widths', [frames[n]['w'] for n in NAMES])
