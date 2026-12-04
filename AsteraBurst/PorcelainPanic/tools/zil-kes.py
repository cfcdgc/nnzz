"""zil-kes.py: the brass bell hangs from the bull's collar inside every head picture (art/build.py cuts the head with it).
The stage swings the bell on its own, so this script lifts it out:
  game/assets/art/rig/head-<expr>.webp   the head without the bell body (the ring stays on the collar)
  game/assets/art/rig/bell.webp          the bell body (from the 'determined' head)
  game/assets/art/rig/zil.json           per head: where the ring holds the bell (head px) + the bell's own pivot
Re-run it whenever the art agent exports the heads again:  python tools/zil-kes.py
"""
import os, json, shutil
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'game', 'assets', 'art', 'bull')
OUT = os.path.join(ROOT, 'game', 'assets', 'art', 'rig')
HEADS = ['determined', 'steam', 'furious', 'joy', 'dazed']
os.makedirs(OUT, exist_ok=True)


def bell_mask(arr):
    """mask of the bell body: the lowest large gold blob of the picture, widened row by row to take its dark outline"""
    r, g, b, a = [arr[..., i].astype(int) for i in range(4)]
    gold = (a > 200) & (r > 140) & (g > 90) & (b < 110) & (r - b > 70)
    lab, k = ndi.label(ndi.binary_dilation(gold, iterations=3))
    H, W = a.shape
    best = None
    for i in range(1, k + 1):
        m = (lab == i) & gold
        n = int(m.sum())
        if n < 1500: continue
        ys, xs = np.where(m)
        if ys.min() < H * 0.65: continue
        if best is None or ys.min() > best[1]: best = (m, ys.min(), ys.max(), xs.min(), xs.max())
    if best is None: raise SystemExit('no bell found')
    m, top, bot, x0, x1 = best
    out = np.zeros_like(m)
    last = None
    for y in range(top, min(H, bot + 8)):
        xs = np.where(m[y])[0] if y <= bot else np.array([])
        if len(xs): last = (xs.min(), xs.max())
        if last is None: continue
        pad = 6 if y > top + 6 else 3
        out[y, max(0, last[0] - pad):min(W, last[1] + pad + 1)] = True
    out &= a > 8
    return out, top, (x0 + x1) / 2


info = {}
bell_saved = False
for n in HEADS:
    p = os.path.join(SRC, 'bull-head-' + n + '.webp')
    im = Image.open(p).convert('RGBA'); arr = np.array(im)
    m, top, cx = bell_mask(arr)
    if not bell_saved:
        b = arr.copy(); b[..., 3] = np.where(m, b[..., 3], 0)
        ys, xs = np.where(m); bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        Image.fromarray(b).crop((bx0, by0, bx1, by1)).save(os.path.join(OUT, 'bell.webp'), 'WEBP', quality=90, alpha_quality=95, method=6)
        info['bell'] = {'w': int(bx1 - bx0), 'h': int(by1 - by0), 'pivot': [float(cx - bx0), 2.0]}
        bell_saved = True
    h = arr.copy(); h[..., 3] = np.where(m, 0, h[..., 3])
    # the bell hangs in free space: below its top every faint edge pixel in its columns goes too (no ghost outline)
    ys, xs = np.where(m); c0, c1 = max(0, xs.min() - 14), xs.max() + 15
    reg = h[top + 8:, c0:c1, 3]; h[top + 8:, c0:c1, 3] = np.where(reg < 170, 0, reg)      # faint ghost; opaque fur stays
    # leftovers of the bell's outline float free of the head: keep only pieces joined to the largest part (head + steam)
    lab, k = ndi.label(h[..., 3] > 8)
    if k > 1:
        sizes = ndi.sum(np.ones_like(lab), lab, range(1, k + 1)); keep = np.zeros(k + 1, bool)
        for i, sz in enumerate(sizes, 1): keep[i] = sz >= 0.02 * sizes.max()
        win = np.zeros_like(lab, bool); win[top + 8:, c0:c1] = True
        h[..., 3] = np.where(win & ~keep[lab], 0, h[..., 3])
    Image.fromarray(h).save(os.path.join(OUT, 'head-' + n + '.webp'), 'WEBP', quality=90, alpha_quality=95, method=6)
    info[n] = {'hold': [float(cx), float(top + 2)], 'size': [int(im.width), int(im.height)]}
    print(n, 'bell at', round(cx), top, 'removed px', int(m.sum()))
with open(os.path.join(OUT, 'zil.json'), 'w') as f: json.dump(info, f, indent=1)
# the art agent's rig (art/qa/rig.json) is copied next to it: the game loads it from game/assets/art/rig/
shutil.copyfile(os.path.join(ROOT, 'art', 'qa', 'rig.json'), os.path.join(OUT, 'rig.json'))
print('->', OUT)
