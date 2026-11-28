# Roll Model (BG7): colour regrade of the one painted background plate (no new art).
#   python art/bg_regrade.py          -> game/assets/bg/*.jpg (main + bonus scenes), updates the "arkaplan" entry of parcalar.json
# Why: the plate was a violet dusk, the same palette as BG6 (purple pawn shop). Main scene is now a turquoise -> orange sunset
# over warm terracotta sand; bonus scenes are the same plate with other palettes (navy night, red velvet, gold).
# How: the sky of the plate is a banded gradient whose HUE runs blue -> violet -> pink -> red -> orange -> yellow from the top to
# the horizon. That hue is unwrapped to a scalar u and used to index a new gradient (a gradient map); painted detail (bands,
# clouds, outlines) is kept by multiplying with the local brightness ratio. Unsaturated pixels (moon, stars) are left alone.
# Ground = dark violet pixels (mesas, dunes, road) and everything below the horizon line: hue is moved to a warm clay/sand.
import os, sys, json
import numpy as np
from PIL import Image, ImageFilter
ART = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(ART), 'game', 'assets', 'bg')
HORIZON = 0.705                      # horizon line of the plate (fraction of its height)


def hx(s):
    s = s.lstrip('#')
    return [int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)]


# sky gradient stops: u (unwrapped hue, 0 = top of the sky, 190 = horizon glow) -> colour
PALETTES = {
    'bg': dict(sky=[(0, '#0b86a2'), (17, '#0c98a8'), (47, '#14b2a8'), (85, '#4fceae'), (104, '#ecd08a'), (120, '#ffa844'), (150, '#f96a2a'), (173, '#f8842a'), (192, '#ffb630')],
               ground=dict(h=(12, 28), s=(0.74, 0.52), v=0.84, gamma=0.86), gain=0.775),
    'bg_night': dict(sky=[(0, '#070d33'), (17, '#0a1444'), (47, '#0f2460'), (85, '#173a80'), (104, '#24589a'), (120, '#2f78aa'), (150, '#3f97b4'), (173, '#62b8c0'), (192, '#a5dccd')],
                     ground=dict(h=(232, 214), s=(0.62, 0.48), v=0.82, gamma=1.0), gain=0.95),
    'bg_suite': dict(sky=[(0, '#2c0410'), (17, '#48071a'), (47, '#780b22'), (85, '#a51428'), (104, '#cc2a2c'), (120, '#e45a34'), (150, '#f08a3a'), (173, '#f6b446'), (192, '#ffd76e')],
                     ground=dict(h=(348, 356), s=(0.78, 0.62), v=0.80, gamma=1.0), gain=0.92),
    'bg_gold': dict(sky=[(0, '#6b1f3a'), (17, '#8e2f34'), (47, '#b8502a'), (85, '#dc8420'), (104, '#f2b230'), (120, '#ffd04e'), (150, '#ffdc70'), (173, '#ffe796'), (192, '#fff2c0')],
                    ground=dict(h=(26, 44), s=(0.80, 0.62), v=1.0, gamma=0.85), gain=0.80),
}


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def hsv(a):
    mx, mn = a.max(-1), a.min(-1)
    d = mx - mn
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    dd = np.maximum(d, 1e-6)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return np.where(d < 1e-6, 0, h) % 360, s, mx


def hsv2rgb(h, s, v):
    h = (h % 360) / 60
    i = np.floor(h)
    f = h - i
    p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
    i = i.astype(int) % 6
    r = np.choose(i, [v, q, p, p, t, v])
    g = np.choose(i, [t, v, v, q, p, p])
    b = np.choose(i, [p, p, t, v, v, q])
    return np.stack([r, g, b], -1)


def blur(x, r, scale=255.0):
    return np.asarray(Image.fromarray(np.clip(x * scale, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / scale


def regrade(im, pal):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    H, W, _ = a.shape
    h, s, v = hsv(a)
    yy = (np.arange(H, dtype=np.float32) / H)[:, None] * np.ones((1, W), np.float32)
    # --- ground mask: below the horizon, or dark violet above it (mesas)
    below = sstep(HORIZON - 0.012, HORIZON + 0.012, yy)
    violet = ((h > 225) & (h < 345)).astype(np.float32)
    dark = (1 - sstep(0.50, 0.60, v)) * violet * sstep(0.42, 0.52, yy)
    mesa = ((h > 225) & (h < 322)).astype(np.float32) * sstep(0.515, 0.545, yy)       # near the horizon the painted sky is red/orange: violet there is rock
    dark = np.maximum(dark, mesa)
    G = blur(np.clip(np.maximum(below, dark), 0, 1), 1.2)
    # --- sky: gradient map on the unwrapped hue
    u = (h - 215) % 360
    u = np.where(u > 250, 0, u)                                              # greens/cyans do not occur; clamp to the top colour
    us = blur(u, 1.0, 1.0)
    stops = pal['sky']
    xs = [p[0] for p in stops]
    cs = np.array([hx(p[1]) for p in stops], np.float32)
    sky = np.stack([np.interp(us, xs, cs[:, k]) for k in range(3)], -1)
    vb = blur(v, 14)
    detail = np.clip(v / np.maximum(vb, 0.05), 0.35, 1.22)[..., None]
    sky = np.clip(sky * detail, 0, 1)
    keep = (1 - sstep(0.22, 0.42, s))[..., None]                             # moon, stars, pale cloud edges stay as painted
    sky = sky * (1 - keep) + a * keep
    # --- ground: hue to the palette clay/sand, darker = first hue, lighter = second
    g = pal['ground']
    k = sstep(0.25, 0.75, v)
    gh = g['h'][0] + (g['h'][1] - g['h'][0]) * k
    gs = np.clip((g['s'][0] + (g['s'][1] - g['s'][0]) * k) * np.clip(s / 0.6, 0.55, 1.15), 0, 1)
    gv = np.clip(np.power(v, g['gamma']) * g['v'], 0, 1)
    grd = hsv2rgb(gh, gs, gv)
    yel = (((h > 38) & (h < 70) & (s > 0.5) & (v > 0.7)).astype(np.float32) * below)[..., None]   # road markings stay yellow
    grd = grd * (1 - yel) + a * yel
    out = sky * (1 - G[..., None]) + grd * G[..., None]
    out = np.clip(out * pal['gain'], 0, 1)
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8))


def build(raw=None):
    raw = raw or Image.open(os.path.join(ART, 'gen', 'raw', 'bg.png')).convert('RGB')
    bgs = {k: regrade(raw, p) for k, p in PALETTES.items()}
    d = np.asarray(bgs['bg']).astype(np.float32) * np.array([0.58, 0.58, 0.62], np.float32)        # One Big Roll: main scene 40 % darker
    bgs['bg_dark'] = Image.fromarray(np.clip(d, 0, 255).astype(np.uint8))
    return bgs


NOTE = ('one painted plate, regraded in code (art/bg_regrade.py, gradient map on the sky hue + clay ground): bg = turquoise -> orange sunset over '
        'terracotta sand; bg_night = navy night; bg_suite = red velvet; bg_gold = gold; bg_dark = bg 40 % darker. No new plates.')

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for nm, im in build().items():
        im.save(os.path.join(OUT, nm + '.jpg'), quality=86, optimize=True)
        print(nm, im.size, os.path.getsize(os.path.join(OUT, nm + '.jpg')))
    for f, kw in ((os.path.join(ART, 'parcalar.json'), dict(indent=1)), (os.path.join(os.path.dirname(OUT), 'parcalar.json'), dict(separators=(',', ':')))):
        P = json.load(open(f, encoding='utf-8'))
        P['arkaplan']['note'] = NOTE
        P['arkaplan']['grade'] = 'bg_regrade.py'
        P['arkaplan']['horizon_y'] = HORIZON
        json.dump(P, open(f, 'w', encoding='utf-8'), ensure_ascii=False, **kw)
