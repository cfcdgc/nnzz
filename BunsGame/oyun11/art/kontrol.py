"""Single control page for the BG32 final art: python art/kontrol.py <out.jpg>  (needs art/onizle_oyun.py output path as 2nd arg)."""
import os, sys, json, math
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import maskot
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); A = os.path.join(ROOT, 'game', 'assets', 'art')
P = json.load(open(os.path.join(HERE, 'parcalar.json'), encoding='utf-8'))
def img(rel): return Image.open(os.path.join(A, rel)).convert('RGBA')
def rs(im, s): return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
def fitbox(im, w, h): s = min(w / im.width, h / im.height); return rs(im, s)
def on(im, col): b = Image.new('RGBA', im.size, col); b.alpha_composite(im); return b
def label(im, t):
    d = ImageDraw.Draw(im); d.rectangle([0, 0, 7 * len(t) + 6, 13], fill=(0, 0, 0)); d.text((3, 1), t, fill=(255, 255, 0)); return im
PANEL = (38, 42, 51, 255); GREY = (120, 128, 136, 255)
Wd = 1600; rows = []
# row 1: game mock + 3:4 tile
mock = Image.open(sys.argv[2]).convert('RGBA'); mock = rs(mock, 1120 / mock.width)
bg = Image.open(os.path.join(ROOT, 'store', 'bg-3x4.png')).convert('RGBA'); fg = Image.open(os.path.join(ROOT, 'store', 'fg-3x4.png')).convert('RGBA')
bg.alpha_composite(fg); tile = rs(bg, 630 / bg.height)
r = Image.new('RGBA', (Wd, 630), (30, 30, 30, 255)); r.alpha_composite(label(mock, 'layout mock 1280x720 (art only)'), (0, 0))
r.alpha_composite(label(tile, 'store 3:4 bg+fg'), (1128, 0)); rows.append(r)
# row 2: symbols at 136 on the board floor + 60 px strip
order = ['H1', 'H2', 'H3', 'H4', 'L10', 'LJ', 'LQ', 'LK', 'LA', 'W', 'S']
r = Image.new('RGBA', (Wd, 136 + 76), PANEL)
for i, s in enumerate(order):
    r.alpha_composite(img(f'semboller/{s}.webp').resize((136, 136), Image.LANCZOS), (8 + i * 144, 0))
    r.alpha_composite(img(f'semboller/{s}.webp').resize((60, 60), Image.LANCZOS), (8 + i * 66, 146))
label(r, 'symbols 136 px + 60 px strip'); rows.append(r)
# row 3: story parts revealed (hidden aux parts shown, a few offsets applied)
def sym(ID, over=None, show_hidden=True, size=136):
    d = P['semboller'][ID]; can = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    for p in sorted(d['parts'], key=lambda p: p['z']):
        if p.get('hide') and not show_hidden: continue
        o = (over or {}).get(p['name'], {}); t = img(p['tex'] + '.webp').resize(tuple(p['size']), Image.LANCZOS)
        if 'sx' in o: t = rs(t, o['sx'])
        rot = p['rot'] + o.get('rot', 0); w, h = t.size; fx, fy = p['pivot']
        pad = max(w, h) * 2; big = Image.new('RGBA', (pad * 2, pad * 2), (0, 0, 0, 0)); big.alpha_composite(t, (int(pad - fx * w), int(pad - fy * h)))
        big = big.rotate(-rot, resample=Image.BICUBIC, center=(pad, pad))
        maskot.paste(can, big, int(128 + p['x'] + o.get('x', 0) - pad), int(128 + p['y'] + o.get('y', 0) - pad))
    return can.resize((size, size), Image.LANCZOS)
demo = [('H1', {}), ('H2', {'coin': {'y': -40}}), ('H3', {'coin': {'y': -60, 'sx': 1.2}}), ('H4', {'coins': {'y': -30}}),
        ('W', {'crown': {'y': -50, 'rot': -14}}), ('S', {'lid': {'y': 40, 'x': 30, 'rot': 22}})]
r = Image.new('RGBA', (Wd, 140), PANEL)
for i, (ID, ov) in enumerate(demo): r.alpha_composite(sym(ID, ov), (8 + i * 144, 2))
# mascot head variants at the right of this row
Wm = maskot.solve()
for j, (show, hide) in enumerate(((['lidN', 'lidF'], []), (['jaw_laugh'], ['jaw']))):
    c, box = maskot.render(Wm, 0.3, only=(show, hide)); hb = c.crop((0, 0, c.width, int(c.height * 0.42)))
    r.alpha_composite(fitbox(hb, 300, 136), (900 + j * 340, 2))
label(r, 'story parts revealed (coin/coins/crown/lid) + blink, laugh'); rows.append(r)
# row 4: mascot full + knot preview
m = Image.open(os.path.join(HERE, 'maskot-birlesik.png')).convert('RGBA'); m = on(fitbox(m, 620, 640), GREY)
k = Image.open(os.path.join(HERE, 'dugum-birlesik.png')).convert('RGBA'); k = fitbox(k, 640, 600)
r = Image.new('RGBA', (Wd, 640), GREY); r.alpha_composite(label(m, 'maskot-birlesik (rest, full puppet)'), (0, 0)); r.alpha_composite(label(k, 'knot + 8 gang rats + tag'), (640, 0))
lg = img('logo.webp'); lg = fitbox(lg, 320, 240); r.alpha_composite(on(lg, PANEL), (1280, 0))
gl = [img(f'glif/{c}.webp') for c in ['x'] + [str(i) for i in range(10)]]
x = 1280; y = 250
for g in gl:
    g = fitbox(g, 60, 48); r.alpha_composite(on(g, PANEL), (x, y)); x += g.width + 2
    if x > Wd - 50: x = 1280; y += 52
fxs = [img(f'efekt/{n}.webp') for n in ('coin', 'sparkle', 'splash', 'dust', 'coin_burst')]
x = 1280; y = 370
for f in fxs:
    f = fitbox(f, 60, 60); r.alpha_composite(on(f, PANEL), (x, y)); x += 64
pr = [img(f'sahne/{n}.webp') for n in ('lamp', 'pipe', 'stream', 'boat', 'coins')] + [img('tahta/izgara_cubuk.webp')]
x = 1280; y = 450
for f in pr:
    f = fitbox(f, 52, 150); r.alpha_composite(f, (x, y)); x += f.width + 4
rows.append(r)
# row 5: 16:9 store + bonus emblems + bonus background tints
bg = Image.open(os.path.join(ROOT, 'store', 'bg-16x9.png')).convert('RGBA'); fg = Image.open(os.path.join(ROOT, 'store', 'fg-16x9.png')).convert('RGBA')
bg.alpha_composite(fg); t16 = rs(bg, 480 / bg.width)
r = Image.new('RGBA', (Wd, 280), (30, 30, 30, 255)); r.alpha_composite(label(t16, 'store 16:9 bg+fg'), (0, 0))
for i, n in enumerate(['gutter_run', 'big_squeak', 'rat_race', 'sewer_court', 'mystery_grate', 'king_drains']):
    e = fitbox(img(f'bonus/{n}.webp'), 130, 130); r.alpha_composite(e, (490 + i * 136, 0))
for i, n in enumerate(['uzak', 'rat_race', 'sewer_court', 'king_drains', 'mystery_grate', 'big_squeak']):
    b = rs(img(f'sahne/arka_{n}.jpg'), 180 / 1536); r.alpha_composite(label(b, n), (490 + i * 184, 150))
rows.append(r)
H = sum(x.height for x in rows) + 6 * len(rows); page = Image.new('RGB', (Wd, H), (20, 20, 20)); y = 0
for x in rows: page.paste(x.convert('RGB'), (0, y)); y += x.height + 6
page.save(sys.argv[1], quality=80); print(sys.argv[1], page.size)
