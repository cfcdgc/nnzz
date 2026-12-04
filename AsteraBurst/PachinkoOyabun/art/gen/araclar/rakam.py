"""Digit font sheet -> per-glyph PNGs + one atlas per material (png + json).
The glyph outlines touch on the sheet, so glyphs are separated by their bright cores (seeds) and every opaque pixel goes
to the nearest core (no straight-line slicing). python rakam.py <oyun klasoru>"""
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
G = sys.argv[1]
A = np.asarray(Image.open(os.path.join(G, 'art/gen/raw/rakam_atlas.png')).convert('RGBA')).copy()
al = A[..., 3] > 24; V = A[..., :3].max(2)
ROWS = [('celik', 170, 360), ('cam', 425, 615), ('neon', 680, 870)]
NAMES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', 'dot', 'K']
out = os.path.join(G, 'art/parca/rakam'); os.makedirs(out, exist_ok=True)
for mat, y0, y1 in ROWS:
    sub = A[y0:y1]; a = al[y0:y1]
    core = ndi.binary_opening(a & (V[y0:y1] > 120), iterations=2)
    lab, n = ndi.label(core); sizes = ndi.sum(core, lab, range(1, n + 1))
    big = [i + 1 for i in range(n) if sizes[i] > 300]
    big.sort(key=lambda i: ndi.find_objects((lab == i).astype(np.int8))[0][1].start)
    assert len(big) == 13, (mat, len(big))
    seeds = np.zeros(lab.shape, np.int32)
    for k, i in enumerate(big): seeds[lab == i] = k + 1
    _, (iy, ix) = ndi.distance_transform_edt(seeds == 0, return_indices=True)
    owner = seeds[iy, ix]
    glyphs = []
    for k, nm in enumerate(NAMES):
        m = (owner == k + 1) & (sub[..., 3] > 0)
        g = sub.copy(); g[..., 3] = np.where(m, g[..., 3], 0); g[g[..., 3] < 8] = 0
        im = Image.fromarray(g, 'RGBA'); bb = im.getbbox(); im = im.crop(bb)
        # baseline info: glyph top/bottom relative to the row so the scene can align digits on one baseline
        glyphs.append((nm, im, bb[1], bb[3]))
        im.save(os.path.join(out, f'{mat}_{nm}.png'), optimize=True)
    # atlas: one strip, 4 px gaps, shared baseline (row-relative y kept)
    top = min(g[2] for g in glyphs); bot = max(g[3] for g in glyphs)
    W = sum(g[1].width for g in glyphs) + 4 * (len(glyphs) + 1); H = bot - top + 8
    atl = Image.new('RGBA', (W, H)); frames = {}; x = 4
    for nm, im, t, b in glyphs:
        atl.alpha_composite(im, (x, 4 + t - top))
        frames[nm] = {'x': x, 'y': 4 + t - top, 'w': im.width, 'h': im.height}
        x += im.width + 4
    atl.save(os.path.join(out, f'atlas_{mat}.png'), optimize=True)
    json.dump({'image': f'atlas_{mat}.png', 'lineHeight': H - 8, 'baseline': max(g[3] for g in glyphs if g[0] not in ('x', 'dot')) - top,
               'frames': frames}, open(os.path.join(out, f'atlas_{mat}.json'), 'w'), indent=1)
    print(mat, atl.size)
