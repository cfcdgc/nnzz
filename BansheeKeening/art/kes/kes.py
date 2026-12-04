"""Cut the Stage B sheets into game textures (webp) under game/assets/art/. Run from the game folder: python art/kes/kes.py"""
import os, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
R = 'art/gen/raw/'
O = 'game/assets/art/'
def save(im, name, maxw=None, maxh=None, q=88):
    p = O + name + '.webp'; os.makedirs(os.path.dirname(p), exist_ok=True)
    if maxw or maxh:
        w, h = im.size; s = min((maxw or w) / w, (maxh or h) / h, 1)
        if s < 1: im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
    im.save(p, 'WEBP', quality=q, method=6); print(name, im.size)
    return im
def tight(im, thr=10, pad=4):
    a = np.array(im)[..., 3]; ys, xs = np.where(a > thr)
    if not len(xs): return im
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(im.width, xs.max() + 1 + pad), max(0, ys.min() - pad), min(im.height, ys.max() + 1 + pad)
    return im.crop((x0, y0, x1, y1))
def biggest(im, thr=20):
    """keep only the largest alpha blob (+ things within 6 px of it)"""
    arr = np.array(im); a = arr[..., 3] > thr
    lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=6))
    if n <= 1: return im
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); k = int(np.argmax(sizes)) + 1
    arr[..., 3] = np.where(lab == k, arr[..., 3], 0)
    return Image.fromarray(arr)
def cell(src, cols, rows, c, r, inset=0):
    W, H = src.size; cw, ch = W / cols, H / rows
    return src.crop((round(c * cw) + inset, round(r * ch) + inset, round((c + 1) * cw) - inset, round((r + 1) * ch) - inset))
def bbox(src, x0, y0, x1, y1): return src.crop((x0, y0, x1, y1))

# --- high symbols sheet (4x3 grid of 384)
s3 = Image.open(R + 's3_yuksek.png').convert('RGBA')
names = [['H4', 'H4_clapper', 'H2', 'H1'], ['H3', 'H3_flame', 'W', 'S'], ['S_medallion', 'S_comb', 'rose', 'badge']]
for r in range(3):
    for c in range(4):
        n = names[r][c]
        im = tight(biggest(cell(s3, 4, 3, c, r)))
        folder = 'fx/' if n in ('rose', 'badge') else 'sym/'
        save(im, folder + n, 320, 320)
# letters from the K2 cut
for L in ['L1', 'L2', 'L3', 'L4', 'L5']:
    save(tight(Image.open('art/k2/sym/' + L + '.png').convert('RGBA')), 'sym/' + L, 300, 300)

# --- mascot (3x3)
m1 = Image.open(R + 'm1_banshee.png').convert('RGBA')
mn = [['hair', 'head', 'head_scream'], ['dress', 'shawl', 'sleeveR'], ['sleeveL', 'armL', 'armR']]
for r in range(3):
    for c in range(3):
        save(tight(biggest(cell(m1, 3, 3, c, r))), 'maskot/' + mn[r][c], 420, 420)

# --- background
save(Image.open(R + 'b1_arka_land.png').convert('RGB'), 'bg/far_land', 1536, 864, 84)
save(Image.open(R + 'b2_arka_port.png').convert('RGB'), 'bg/far_port', 864, 1536, 84)
b3 = Image.open(R + 'b3_katman.png').convert('RGBA')
bn = [['ruin_l', 'ruin_r', 'hawthorn'], ['cloud_a', 'cloud_b', 'mist']]
for r in range(2):
    for c in range(3):
        save(tight(biggest(cell(b3, 3, 2, c, r))), 'bg/' + bn[r][c], 512, 512)

# --- board frame, keen column, logo, lettering
save(tight(Image.open(R + 't1_kemer.png').convert('RGBA')), 'board/arch', 1024, 1024)
save(tight(Image.open(R + 'w1_keen.png').convert('RGBA')), 'fx/keen_column', 300, 1400)
lg = tight(Image.open(R + 'l1_logo.png').convert('RGBA'))
save(lg, 'logo/logo', 1024, 700); save(lg, 'logo/logo_512', 512, 400)
n1 = Image.open(R + 'n1_yazi.png').convert('RGBA')
for (y0, y1), n in zip([(50, 320), (325, 560), (570, 805), (815, 1010)], ['wake', 'storm', 'lastkeen', 'freespins']):
    save(tight(biggest(bbox(n1, 0, y0, 1024, y1))), 'bonus/ad_' + n, 800, 260)

# --- procedural glows / sparks
def glow(name, rgb, size=256, power=2.2):
    y, x = np.mgrid[0:size, 0:size]; d = np.hypot(x - size / 2 + .5, y - size / 2 + .5) / (size / 2)
    a = np.clip(1 - d, 0, 1) ** power
    arr = np.zeros((size, size, 4), np.uint8); arr[..., 0], arr[..., 1], arr[..., 2] = rgb; arr[..., 3] = (a * 255).astype(np.uint8)
    save(Image.fromarray(arr), 'fx/' + name)
glow('glow_white', (255, 255, 255))
glow('glow_soft', (255, 255, 255), 256, 1.2)
def spark(name, size=128):
    y, x = np.mgrid[0:size, 0:size]; cx = size / 2 - .5
    dx, dy = np.abs(x - cx) / cx, np.abs(y - cx) / cx
    a = np.clip(1 - np.hypot(dx, dy) * 1.6, 0, 1) ** 2 + np.clip(1 - dx * 1.1, 0, 1) ** 6 * np.clip(1 - dy * 9, 0, 1) + np.clip(1 - dy * 1.1, 0, 1) ** 6 * np.clip(1 - dx * 9, 0, 1)
    arr = np.zeros((size, size, 4), np.uint8); arr[..., :3] = 255; arr[..., 3] = (np.clip(a, 0, 1) * 255).astype(np.uint8)
    save(Image.fromarray(arr), 'fx/' + name)
spark('spark')
def ray(name, w=64, h=512):
    y, x = np.mgrid[0:h, 0:w]; dx = np.abs(x - w / 2 + .5) / (w / 2)
    a = np.clip(1 - dx, 0, 1) ** 1.5 * np.clip(1 - y / h, 0, 1) ** 0.7 * np.clip(y / (h * 0.08), 0, 1)
    arr = np.zeros((h, w, 4), np.uint8); arr[..., :3] = 255; arr[..., 3] = (a * 255).astype(np.uint8)
    save(Image.fromarray(arr), 'fx/' + name)
ray('ray')
