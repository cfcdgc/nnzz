# Chroma-key and connected-component helpers (copied from the Underdog art build; pure functions, no file layout knowledge).
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def key_green(im, t_bg=95, hole_min=30, gmin=140, hole_dom=140):
    """RGB sheet painted on flat chroma green -> RGBA with a soft, despilled edge.
    Background = strongly green pixels connected to the sheet border, plus enclosed green holes (inside letters, between bars).
    Green-ish object pixels (lime, jade) survive because they are far less dominant than the key colour."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    dom = g - np.maximum(r, b)                                  # ~200+ on the key colour, < 90 on any painted green
    hard = (dom > t_bg) & (g > gmin)
    lab, n = ndi.label(hard)
    bg = np.zeros(hard.shape, bool)
    if n:
        border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
        area = ndi.sum(hard, lab, np.arange(1, n + 1))
        mean = ndi.mean(dom, lab, np.arange(1, n + 1))
        keep = np.zeros(n + 1, bool)
        keep[border[border > 0]] = True
        keep[1:] |= (area >= hole_min) & (mean > hole_dom)           # enclosed holes
        bg = keep[lab]
    # soft band: pixels next to the background are mixtures of object and key colour
    near = ndi.binary_dilation(bg, iterations=3) & ~bg
    mix = np.clip((dom - 12) / 170.0, 0, 1)                     # share of key colour in the pixel
    alpha = np.ones(hard.shape, np.float32)
    alpha[near] = 1 - mix[near]
    alpha[bg] = 0
    # despill: no pixel near the edge may stay greener than its other channels
    spill = ndi.binary_dilation(bg, iterations=5) & ~bg
    lim = np.maximum(r, b) + 6
    g2 = np.where(spill & (g > lim), lim, g)
    out = np.dstack([r, g2, b, alpha * 255]).clip(0, 255).astype(np.uint8)
    out[..., :3][bg] = 0
    return Image.fromarray(out, 'RGBA')


def key_black(im, gain=1.25, floor=10):
    """Glow sprite painted on black -> RGBA whose alpha is the brightness (for add / screen style effects), colour un-premultiplied."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    mx = a.max(-1)
    alpha = np.clip((mx - floor) * gain / (255 - floor), 0, 1)
    rgb = np.where(alpha[..., None] > 0.02, a / np.maximum(alpha[..., None], 0.02), 0).clip(0, 255)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')


def comps(rgba, min_area=120, join=4, thr=40):
    """Connected parts of an RGBA sheet. `join` px of dilation glues sparks and loose bits to their owner.
    Returns [{box:(x0,y0,x1,y1), area, cx, cy, mask}] sorted by area, largest first."""
    al = np.asarray(rgba)[..., 3] > thr
    grown = ndi.binary_dilation(al, iterations=join) if join else al
    lab, n = ndi.label(grown)
    out = []
    for i, sl in enumerate(ndi.find_objects(lab)):
        m = (lab[sl] == i + 1) & al[sl]
        ar = int(m.sum())
        if ar < min_area:
            continue
        ys, xs = np.nonzero(m)
        y0, x0 = sl[0].start, sl[1].start
        out.append(dict(box=(x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1), area=ar,
                        cx=x0 + xs.mean(), cy=y0 + ys.mean(), lab=i + 1))
    out.sort(key=lambda c: -c['area'])
    return out, lab


def take(rgba, lab, items, pad=2):
    """Cut the union of the given components out of the sheet (other components inside the box are masked away)."""
    arr = np.asarray(rgba)
    x0 = max(0, min(c['box'][0] for c in items) - pad); y0 = max(0, min(c['box'][1] for c in items) - pad)
    x1 = min(arr.shape[1], max(c['box'][2] for c in items) + pad); y1 = min(arr.shape[0], max(c['box'][3] for c in items) + pad)
    sub = arr[y0:y1, x0:x1].copy()
    own = np.isin(lab[y0:y1, x0:x1], [c['lab'] for c in items])
    sub[..., 3] = np.where(own, sub[..., 3], 0)
    sub[..., :3][sub[..., 3] == 0] = 0
    return Image.fromarray(sub, 'RGBA'), (int(x0), int(y0), int(x1), int(y1))


def trim(im, thr=8):
    a = np.asarray(im)[..., 3] > thr
    ys, xs = np.nonzero(a)
    if not len(xs):
        return im, (0, 0, im.width, im.height)
    box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    return im.crop(box), box


def on_bg(im, color):
    bg = Image.new('RGBA', im.size, color + (255,))
    bg.alpha_composite(im)
    return bg.convert('RGB')


def hue_shift(im, deg, sat_min=0.28, sat_mul=1.0, val_mul=1.0, mix_white=0.0):
    """Rotate the hue of the saturated pixels only (the enamel face), leaving iron rims and rivets alone."""
    a = np.asarray(im).astype(np.float32)
    rgb = a[..., :3] / 255
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    w = np.clip((sat - sat_min) / 0.15, 0, 1)[..., None]
    hsv = np.asarray(Image.fromarray(a[..., :3].astype(np.uint8), 'RGB').convert('HSV')).astype(np.float32)
    hsv[..., 0] = (hsv[..., 0] + deg * 255 / 360) % 255
    hsv[..., 1] = np.clip(hsv[..., 1] * sat_mul, 0, 255)
    hsv[..., 2] = np.clip(hsv[..., 2] * val_mul, 0, 255)
    sh = np.asarray(Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB')).astype(np.float32)
    sh = sh + (255 - sh) * mix_white
    out = a.copy()
    out[..., :3] = a[..., :3] * (1 - w) + sh * w
    return Image.fromarray(out.clip(0, 255).astype(np.uint8), 'RGBA')
