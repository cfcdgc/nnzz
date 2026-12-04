"""bar-boya.py: Porcelain Panic's own painted bar (chief, 2 Dec 2026: the AsteraBurst kit bar got "Poor bet UI bar" x3 on Pachinko).
   python tools/bar-boya.py
   1. cuts the two painted sheets (art/raw/bar-plates.png, art/raw/bar-buttons.png; gpt-image-2.6-sunburst, art/prompts/bar-*.txt)
      by connected parts (never by columns) into game/gorunum/boya/: panel, cam, cam-kare, tus, madalyon, sekme, charge, charge-koyu,
      pelerin, halka, halka-on (webp)
   2. paints the numeral atlas and the BIG / MEGA / EPIC / MAX / TOTAL WIN titles from the kit font (Saira Semi Condensed, OFL; the image
      model never draws a digit or a letter): upright, a two-tone porcelain face (cream over warm gold, hard split, no gradient),
      a dark walnut contour and a hard red-lacquer shadow. rakam.json use = price, moment (bar v2, Tur 3: the bar values are live Saira, crisper in the small windows).
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
RAW = os.path.join(ROOT, 'art', 'raw')
OUT = os.path.join(ROOT, 'game', 'gorunum', 'boya')
TTF = os.path.normpath(os.path.join(ROOT, '..', '..', '..', 'studio-kit', 'kits', 'asteraburst-ui', 'v1', 'tools', 'ttf'))
os.makedirs(OUT, exist_ok=True)


def parts(src, names, dil=8, minarea=800, maxw=None):
    im = Image.open(os.path.join(RAW, src)).convert('RGBA'); a = np.array(im)
    m = a[..., 3] > 24
    lab, n = ndi.label(ndi.binary_dilation(m, iterations=dil))
    gs = []
    for i in range(1, n + 1):
        mm = (lab == i) & m
        if mm.sum() < minarea: continue
        ys, xs = np.where(mm); gs.append((ys.min(), xs.min(), ys.max() + 1, xs.max() + 1, lab == i))
    # reading order: rows by vertical overlap, then x
    gs.sort(key=lambda g: g[0]); rows = []
    for g in gs:
        cy = (g[0] + g[2]) / 2
        for r in rows:
            if r[0] <= cy <= r[1]: r[2].append(g); r[0] = min(r[0], g[0]); r[1] = max(r[1], g[2]); break
        else: rows.append([g[0], g[2], [g]])
    order = [g for r in rows for g in sorted(r[2], key=lambda g: g[1])]
    if len(order) != len(names): sys.exit('%s: %d parts, expected %d %s' % (src, len(order), len(names), [(g[1], g[0]) for g in order]))
    for (y0, x0, y1, x1, mk), nm in zip(order, names):
        b = a.copy(); b[..., 3] = np.where(mk, b[..., 3], 0)
        p = Image.fromarray(b).crop((max(0, x0 - 2), max(0, y0 - 2), x1 + 2, y1 + 2))
        if maxw and p.width > maxw: p = p.resize((maxw, round(p.height * maxw / p.width)), Image.LANCZOS)
        p.save(os.path.join(OUT, nm + '.webp'), 'WEBP', quality=90, alpha_quality=95, method=6)
        print(nm, p.size)


def font(size, w='700'):
    return ImageFont.truetype(os.path.join(TTF, 'saira-sc-%s.ttf' % w), size)


WALNUT = (42, 20, 8, 255)


def paint(text, f, H, base, face, top, shadow, sw, sh, top_share=.48, cap=None):
    adv = f.getlength(text); pad = sw + max(sh) + 4; W = int(adv + 2 * pad + 4)
    def mask(stroke):
        m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).text((pad, base), text, font=f, fill=255, anchor='ls', stroke_width=stroke, stroke_fill=255)
        return np.array(m).astype(np.float32) / 255
    fill, cont = mask(0), mask(sw)
    shad = np.roll(np.roll(cont, sh[1], axis=0), sh[0], axis=1)
    if cap is None: cap = -f.getbbox('H', anchor='ls')[1]
    split = base - cap * (1 - top_share)
    rgb = np.zeros((H, W, 4), np.float32)
    def over(col, al):
        al = al[..., None] * (col[3] / 255)
        rgb[..., :3] = rgb[..., :3] * (1 - al) + np.array(col[:3], np.float32) * al
        rgb[..., 3:] = rgb[..., 3:] * (1 - al) + al * 255
    over(shadow, shad); over(WALNUT, cont)
    yy = np.arange(H)[:, None]
    over(top, fill * (yy < split)); over(face, fill * (yy >= split))
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGBA')


def trim_x(im, keep=1):
    a = np.array(im)[..., 3]; cols = np.where(a.max(axis=0) > 8)[0]
    l, r = max(0, cols[0] - keep), min(im.size[0], cols[-1] + 1 + keep)
    return im.crop((l, 0, r, im.size[1]))


def atlas():
    L = 192; base = int(L * .80)
    f = font(int(L * .84)); sw, sh = int(L * .05), (int(L * .02), int(L * .055))
    cap = -f.getbbox('0', anchor='ls')[1]
    chars = '0123456789.,×%$€£¥GCS'
    cells, glyphs, x = [], {}, 4
    for ch in chars:
        im = trim_x(paint(ch, f, L, base, (246, 190, 72, 255), (255, 246, 222, 255), (150, 28, 18, 255), sw, sh, cap=cap))
        adv = f.getlength(ch) + (sw * .8 if ch not in '.,' else sw * .5)
        cells.append((im, x)); glyphs[ch] = {'x': x, 'y': 0, 'w': im.size[0], 'adv': int(round(min(adv, im.size[0])))}
        x += im.size[0] + 6
    glyphs[' '] = {'adv': int(L * .24)}
    W = x + 4; out = Image.new('RGBA', (W, L), (0, 0, 0, 0))
    for im, px in cells: out.alpha_composite(im, (px, 0))
    out.save(os.path.join(OUT, 'rakam.webp'), quality=92, method=6)
    json.dump({'image': 'rakam.webp', 'width': W, 'height': L, 'line': L, 'mode': 'paint', 'use': ['price', 'moment'], 'glyphs': glyphs},
              open(os.path.join(OUT, 'rakam.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    d = [glyphs[c]['adv'] for c in '0123456789']; print('rakam', W, 'x', L, 'mean digit adv / line', round(sum(d) / len(d) / L, 3))


TIERS = {'big': ('BIG WIN', (246, 190, 72, 255), (255, 246, 222, 255), (150, 28, 18, 255)),
         'mega': ('MEGA WIN', (255, 140, 70, 255), (255, 228, 200, 255), (120, 16, 30, 255)),
         'epic': ('EPIC WIN', (120, 170, 255, 255), (232, 240, 255, 255), (22, 48, 130, 255)),
         'max': ('MAX WIN', (255, 222, 120, 255), (255, 255, 255, 255), (170, 20, 16, 255)),
         'total': ('TOTAL WIN', (246, 190, 72, 255), (255, 246, 222, 255), (22, 48, 130, 255))}


def titles():
    H = 590; f = font(int(H * .78)); base = int(H * .86); sw, sh = int(H * .045), (int(H * .02), int(H * .06)); out = {}
    for k, (text, face, top, shadow) in TIERS.items():
        im = trim_x(paint(text, f, H, base, face, top, shadow, sw, sh), keep=2)
        a = np.array(im)[..., 3]; rows = np.where(a.max(axis=1) > 8)[0]
        im = im.crop((0, max(0, rows[0] - 2), im.size[0], min(H, rows[-1] + 3)))
        im.save(os.path.join(OUT, 'baslik-%s.webp' % k), quality=92, method=6)
        out[k] = {'src': 'boya/baslik-%s.webp' % k, 'w': im.size[0], 'h': im.size[1]}
    json.dump(out, open(os.path.join(OUT, 'basliklar.json'), 'w'), indent=1); print('basliklar', {k: (v['w'], v['h']) for k, v in out.items()})


if __name__ == '__main__':
    parts('bar-plates.png', ['panel', 'cam', 'cam-kare', 'tus', 'madalyon', 'sekme'], maxw=1100)
    parts('bar-buttons.png', ['charge-koyu', 'pelerin', 'charge', 'halka', 'halka-on'], maxw=700)
    atlas(); titles()
