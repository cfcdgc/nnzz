# Extra textures for the animation definitions, made IN CODE from the exported art (no generation):
#   L1_one / L1_zero  the two characters of the "10" as overlay cut-outs (they sit exactly on the whole "10" and move on top of it)
#   neck_soft         the neck tube with its top edge feathered away, so it grows out of the shoulder mass without a cut line
#   soft_dot, spark4  white soft light and a four-point sparkle (tinted by the part that uses them; never a hard-edged shape)
# Writes game/anim/doku/*.webp and game/anim/doku/olcu.json (geometry the generator needs).   python game/anim/araclar/kirp.py
import os, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.normpath(os.path.join(HERE, '..', '..', 'assets'))
OUT = os.path.normpath(os.path.join(HERE, '..', 'doku'))
os.makedirs(OUT, exist_ok=True)
G = {}


def save(name, im):
    im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=92, method=4)
    G[name] = {'size': list(im.size)}


def cut(src, mask, name, pad=2):
    a = np.asarray(src).copy().astype(np.float32)
    a[..., 3] *= mask
    ys, xs = np.nonzero(a[..., 3] > 6)
    x0, y0, x1, y1 = max(0, xs.min() - pad), max(0, ys.min() - pad), min(a.shape[1], xs.max() + 1 + pad), min(a.shape[0], ys.max() + 1 + pad)
    im = Image.fromarray(a.astype(np.uint8), 'RGBA').crop((x0, y0, x1, y1))
    save(name, im)
    G[name]['box'] = [int(x0), int(y0), int(x1), int(y1)]            # where the crop sits in the 256 px symbol picture


# ---- "10": the zero is a rounded shape around its own hole; the one is everything left of the zero
ten = Image.open(os.path.join(ASSETS, 'sym', 'L1.webp')).convert('RGBA')
al = np.asarray(ten)[..., 3] > 128
holes = ndi.binary_fill_holes(al) & ~al
lab, n = ndi.label(holes)
big = 1 + int(np.argmax(ndi.sum(holes, lab, range(1, n + 1))))
hy, hx = np.nonzero(lab == big)
ys, xs = np.nonzero(al)
cx, cy = hx.mean(), (ys.min() + ys.max()) / 2
rx, ry = xs.max() - cx + 1.5, (ys.max() - ys.min()) / 2 + 1.5
yy, xx = np.mgrid[0:256, 0:256].astype(np.float32)
d = (np.abs((xx - cx) / rx) ** 3.2 + np.abs((yy - cy) / ry) ** 3.2) ** (1 / 3.2)
seam = cx - rx + 14                                                # x where the one ends under the zero
zero = np.maximum(np.clip((1 - d) * rx / 2.0, 0, 1), np.clip((xx - seam) / 2.0 + 1, 0, 1))   # the rounded zero (2 px soft edge) + everything right of the seam
cut(ten, zero, 'L1_zero')
one = np.clip((seam + 3 - xx) / 3.0, 0, 1)                         # left of the seam, 3 px feather that hides under the zero
cut(ten, one, 'L1_one')
G['L1_zero']['centre'] = [float(cx), float(cy)]

# ---- neck with a feathered top (grows out of the shoulders)
neck = Image.open(os.path.join(ASSETS, 'dog', 'neck.webp')).convert('RGBA')
a = np.asarray(neck).copy().astype(np.float32)
h = a.shape[0]
ramp = np.clip((np.arange(h) / h - 0.04) / 0.30, 0, 1)
a[..., 3] *= (ramp * ramp * (3 - 2 * ramp))[:, None]
save('neck_soft', Image.fromarray(a.astype(np.uint8), 'RGBA'))

# ---- soft white light and a four-point sparkle
S = 96
yy, xx = (np.mgrid[0:S, 0:S].astype(np.float32) - (S - 1) / 2) / (S / 2)
r = np.hypot(xx, yy)
dot = np.clip(1 - r, 0, 1) ** 2.2
im = np.zeros((S, S, 4), np.float32); im[..., :3] = 255; im[..., 3] = dot * 255
save('soft_dot', Image.fromarray(im.astype(np.uint8), 'RGBA'))
star = np.clip(1 - (np.abs(xx) ** 0.5 + np.abs(yy) ** 0.5) ** 2 / 1.0, 0, 1) ** 1.3
star = np.clip(star + dot * 0.35 * (r < 0.5), 0, 1)
im = np.zeros((S, S, 4), np.float32); im[..., :3] = 255; im[..., 3] = star * 255
save('spark4', Image.fromarray(im.astype(np.uint8), 'RGBA'))

json.dump(G, open(os.path.join(OUT, 'olcu.json'), 'w'), indent=1)
print(json.dumps(G))
