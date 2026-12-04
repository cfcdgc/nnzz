"""build.py: Moonskip art -> game/assets/art (3 Dec 2026). python art/build.py
   Sheets (art/raw, gpt-image-2.6-sunburst, prompts in art/prompts, reference K2-stil-karesi.jpg) are cut by connected alpha regions
   (never by columns) and named in reading order. Backgrounds: bg-land 1536x1024 -> 1600x1066 jpg-quality webp; bg-port likewise."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
H = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(H, 'raw'); OUT = os.path.join(H, '..', 'game', 'assets', 'art')
os.makedirs(OUT, exist_ok=True)

def cut(sheet, rows, names, dil=8, minpx=2500, maxw=None):
    a = np.array(Image.open(os.path.join(RAW, sheet)).convert('RGBA')); m = a[..., 3] > 20
    lab, n = ndi.label(ndi.binary_dilation(m, iterations=dil)); gs = []
    for i in range(1, n + 1):
        mm = (lab == i) & m
        if mm.sum() < minpx: continue
        ys, xs = np.where(mm); gs.append([ys.min(), xs.min(), ys.max() + 1, xs.max() + 1, i, (ys.min() + ys.max()) / 2])
    out = []
    for r0, r1 in rows: out += sorted([g for g in gs if r0 <= g[5] < r1], key=lambda g: g[1])
    assert len(out) == len(names), (sheet, len(out), len(names), [(int(g[5]), g[1]) for g in gs])
    for nm, (y0, x0, y1, x1, i, _) in zip(names, out):
        p = 4; c = a[max(0, y0 - p):y1 + p, max(0, x0 - p):x1 + p].copy(); keep = lab[max(0, y0 - p):y1 + p, max(0, x0 - p):x1 + p] == i
        c[..., 3] = np.where(keep, c[..., 3], 0); im = Image.fromarray(c)
        if maxw and im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
        d = os.path.join(OUT, os.path.dirname(nm)); os.makedirs(d, exist_ok=True)
        im.save(os.path.join(OUT, nm + '.webp'), quality=90, method=6); print(nm, im.size)

import sys
PARCA = sys.argv[1:] or ['hepsi']
if 'hepsi' in PARCA or 'sayfalar' in PARCA:
    cut('props.png', [(0, 330), (330, 640), (640, 1024)],
        ['props/stone', 'props/stone-edge', 'props/bud', 'props/lily', 'props/lily-gold',
         'props/reeds', 'props/rock', 'props/wave', 'props/post', 'props/lantern',
         'props/arch', 'props/splash', 'props/pad', 'props/firefly'], dil=10)
    cut('fg.png', [(0, 520), (520, 1024)], ['world/fg-branch-l', 'world/fg-branch-r', 'world/fg-shore-l', 'world/fg-shore-r'], dil=14)
    cut('logo.png', [(0, 1024)], ['ui/logo'], dil=20, maxw=900)
    for nm, w in [('bg-land', 1600), ('bg-port', 1100)]:
        im = Image.open(os.path.join(RAW, nm + '.jpg')).convert('RGB'); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        os.makedirs(os.path.join(OUT, 'world'), exist_ok=True); im.save(os.path.join(OUT, 'world', nm + '.webp'), quality=86, method=6); print(nm, im.size)

# painted titles (art/prompts/titles.txt, reference raw/logo.png): one word group per line, top to bottom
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
        c = a[y0 + ys[0] - 4:y0 + ys[-1] + 5, xs[0] - 4:xs[-1] + 5]; im = Image.fromarray(c)
        if im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, nm + '.webp'), quality=90, method=6); print(nm, im.size)
if 'hepsi' in PARCA or 'titles' in PARCA:
    cut_lines('titles.png', ['ui/title-lantern', 'ui/title-moon', 'ui/title-big', 'ui/title-mega', 'ui/title-epic', 'ui/title-max', 'ui/title-total'])
