"""build.py: Snow Shaker art -> game/assets/art (3 Dec 2026). python art/build.py [hepsi|sayfalar|titles]
   Sheets (art/raw, gpt-image-2.6-sunburst, prompts in art/prompts, reference K2-stil-karesi.jpg) are cut by connected alpha regions
   (never by columns) and named in reading order. houses-lit.png is an edit of houses-dark.png (same layout): it is cut with the
   dark sheet's boxes and masks, so every lit house sits exactly on its dark twin (the window light is a cross-fade)."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
H = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(H, 'raw'); OUT = os.path.join(H, '..', 'game', 'assets', 'art')
os.makedirs(OUT, exist_ok=True)
PARCA = sys.argv[1:] or ['hepsi']

def comps(a, dil, minpx):
    m = a[..., 3] > 20
    lab, n = ndi.label(ndi.binary_dilation(m, iterations=dil)); objs = ndi.find_objects(lab); gs = []
    for i, sl in enumerate(objs, 1):
        if sl is None: continue
        mm = (lab[sl] == i) & m[sl]
        if mm.sum() < minpx: continue
        ys, xs = np.where(mm); y0, x0 = sl[0].start + ys.min(), sl[1].start + xs.min(); y1, x1 = sl[0].start + ys.max() + 1, sl[1].start + xs.max() + 1
        gs.append([y0, x0, y1, x1, i, (y0 + y1) / 2])
    return lab, gs
def save(im, nm, maxw=None):
    if maxw and im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    os.makedirs(os.path.dirname(os.path.join(OUT, nm)), exist_ok=True); im.save(os.path.join(OUT, nm + '.webp'), quality=90, method=6); print(nm, im.size)
def cut(sheet, rows, names, dil=8, minpx=2500, maxw=None, ikiz=None):
    a = np.array(Image.open(os.path.join(RAW, sheet)).convert('RGBA')); lab, gs = comps(a, dil, minpx)
    out = []
    for r0, r1 in rows: out += sorted([g for g in gs if r0 <= g[5] < r1], key=lambda g: g[1])
    assert len(out) == len(names), (sheet, len(out), len(names), [(int(g[5]), g[1]) for g in gs])
    b = np.array(Image.open(os.path.join(RAW, ikiz[0])).convert('RGBA')) if ikiz else None
    for nm, (y0, x0, y1, x1, i, _) in zip(names, out):
        p = 4; sl = (slice(max(0, y0 - p), y1 + p), slice(max(0, x0 - p), x1 + p)); keep = lab[sl] == i
        c = a[sl].copy(); c[..., 3] = np.where(keep, c[..., 3], 0); save(Image.fromarray(c), nm, maxw)
        if ikiz is not None:
            # the twin: same box; its alpha limited to the dark sprite's own alpha (a little grown), so the lit haze never shows
            d = b[sl].copy(); lim = ndi.grey_dilation(np.where(keep, a[sl][..., 3], 0), size=(5, 5))
            d[..., 3] = np.minimum(d[..., 3], lim).astype(np.uint8); save(Image.fromarray(d), nm.replace(*ikiz[1]), maxw)
def cut_lines(sheet, names, dil=22, maxw=1000):
    a = np.array(Image.open(os.path.join(RAW, sheet)).convert('RGBA')); m = a[..., 3] > 20
    rows = np.where(ndi.binary_dilation(m, iterations=dil).any(axis=1))[0]
    bands = []; s = rows[0]
    for i in range(1, len(rows)):
        if rows[i] != rows[i - 1] + 1: bands.append((s, rows[i - 1] + 1)); s = rows[i]
    bands.append((s, rows[-1] + 1))
    assert len(bands) == len(names), (sheet, len(bands), bands)
    for nm, (y0, y1) in zip(names, bands):
        sub = m[y0:y1]; xs = np.where(sub.any(axis=0))[0]; ys = np.where(sub.any(axis=1))[0]
        save(Image.fromarray(a[y0 + ys[0] - 4:y0 + ys[-1] + 5, xs[0] - 4:xs[-1] + 5]), nm, maxw)

if 'hepsi' in PARCA or 'sayfalar' in PARCA:
    cut('houses-dark.png', [(0, 330), (330, 640), (640, 1024)],
        ['town/ev-0', 'town/ev-1', 'town/ev-2', 'town/ev-3', 'town/ev-4', 'town/ev-5', 'town/ev-6', 'town/ev-7', 'town/kule', 'town/agac', 'town/kopru'],
        dil=3, ikiz=('houses-lit.png', ('town/', 'town/lit-')))
    cut('props.png', [(0, 330), (330, 640), (640, 1024)],
        ['props/base', 'props/hill', 'props/flake-gold', 'props/flake', 'props/star', 'props/gust', 'props/key'], dil=6)
    cut('logo.png', [(0, 1024)], ['ui/logo'], dil=24, maxw=900)
    for nm, w in [('bg-land', 1600), ('bg-port', 1100)]:
        im = Image.open(os.path.join(RAW, nm + '.jpg')).convert('RGB'); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        os.makedirs(os.path.join(OUT, 'world'), exist_ok=True); im.save(os.path.join(OUT, 'world', nm + '.webp'), quality=86, method=6); print(nm, im.size)
if 'hepsi' in PARCA or 'titles' in PARCA:
    cut_lines('titles.png', ['ui/title-blizzard', 'ui/title-music', 'ui/title-big', 'ui/title-mega', 'ui/title-epic', 'ui/title-max', 'ui/title-total'], dil=6)
