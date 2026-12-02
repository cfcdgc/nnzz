"""Static 1280x720 mock of the game screen from the final art (layout check only; the real scene is the merge agent's job).
python art/onizle_oyun.py out.png   -> also prints board+frame height %, symbol fill on the board."""
import os, sys, json, math
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import maskot
HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(os.path.dirname(HERE), 'game', 'assets', 'art')
P = json.load(open(os.path.join(HERE, 'parcalar.json'), encoding='utf-8'))
def img(rel): return Image.open(os.path.join(A, rel)).convert('RGBA')
def rs(im, s): return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
W, H = 1280, 720
scr = img('sahne/arka_uzak.jpg').resize((W, H), Image.LANCZOS)
# mid layer: lamps + shafts, pipe + stream
shaft = img('efekt/isik_huzmesi.webp'); lamp = img('sahne/lamp.webp')
for x in (236, 1040):
    sh = rs(shaft, 0.55); scr.alpha_composite(sh, (x - sh.width // 2, 70))
    lp = rs(lamp, 0.36); scr.alpha_composite(lp, (x - lp.width // 2, 0))
pipe = rs(img('sahne/pipe.webp'), 0.36); scr.alpha_composite(pipe, (10, 430))
st = rs(img('sahne/stream.webp'), 0.4); scr.alpha_composite(st, (70, 500))
near = img('sahne/arka_yakin.webp'); k = W / (near.width - 2 * P['sahne']['near_pad_px'])
near = rs(near, k); top = round(P['sahne']['walkway_top_pct'] / 100 * H) - 2
scr.alpha_composite(near, (-round(P['sahne']['near_pad_px'] * k), top))
boat = rs(img('sahne/boat.webp'), 0.28); scr.alpha_composite(boat, (180, H - boat.height + 6))
coins = rs(img('sahne/coins.webp'), 0.22); scr.alpha_composite(coins, (8, top + 4))
# mascot behind the frame (z <= 3) and in front of it (z > 3)
T = P['tahta']; fr = rs(img(T['file']), 0.5); BX, BY = T['k2_position_1280']
Wm = maskot.solve(); MS = 0.38
behind = {n for n, d in Wm.items() if d['z'] <= 3}; front = {n for n, d in Wm.items() if d['z'] > 3 and not d['ex'].get('hide')}
full, box = maskot.render(Wm, MS, bg=(0, 0, 0, 0))
d = Wm['armL_lo']; claw = d['w'] + maskot.R(d['rot']) @ ((np.array([40, 95]) - d['piv']) * d['sc'])
cx = (claw[0] - box[0]) * MS; cy = (claw[1] - box[1]) * MS
MX, MY = round(BX + fr.width - 30 - cx), round(4 - (box[1] - box[1]) * MS)  # ears touch the top, claws on the right post
def part_layer(names):
    can, _ = maskot.render(Wm, MS, bg=(0, 0, 0, 0), only=(list(names), [n for n in Wm if n not in names])); return can
# knot + rope (behind the board's right post, hanging down the right side)
kn = img('dugum/knot.webp'); ks = 0.42; knot = rs(kn, ks); KX, KY = 1105, 560
tseg = img('dugum/tail_seg.webp')
tr = Wm['torso']; troot = tr['w'] + maskot.R(tr['rot']) @ ((np.array([300, 395]) - tr['piv']) * tr['sc'])
r0 = np.array([MX + (troot[0] - box[0]) * MS, MY + (troot[1] - box[1]) * MS]); r1 = np.array([KX, KY - 30])
n = 4
for i in range(n):
    a = r0 + (r1 - r0) * (i / n); b = r0 + (r1 - r0) * ((i + 1) / n); L = np.linalg.norm(b - a) * 1.15
    sg = tseg.resize((max(1, round(L)), max(1, round(tseg.height * 0.22))), Image.LANCZOS)
    ang = math.degrees(math.atan2(*(b - a)[::-1])); sg = sg.rotate(-ang, resample=Image.BICUBIC, expand=True)
    m = (a + b) / 2; scr.alpha_composite(sg, (round(m[0] - sg.width / 2), round(m[1] - sg.height / 2)))
scr.alpha_composite(part_layer(behind), (MX, MY))
for gname, ang in (('gang1', 10), ('gang2', 170), ('gang3', 230)):
    pass
# board: floor, frame, column bars, symbols
hd = T['hole_design']; ix0, iy0, ix1, iy1 = BX + hd[0], BY + hd[1], BX + hd[2], BY + hd[3]
dr = ImageDraw.Draw(scr); dr.rectangle([ix0 - 3, iy0 - 3, ix1 + 3, iy1 + 3], fill=(38, 42, 51, 255))
scr.alpha_composite(fr, (BX, BY))
cell = min((ix1 - ix0) / 7, (iy1 - iy0) / 6); gx0 = (ix0 + ix1) / 2 - cell * 3.5; gy0 = (iy0 + iy1) / 2 - cell * 3
bar = img('tahta/izgara_cubuk.webp'); bar = bar.resize((max(3, round(bar.width * (iy1 - iy0) / bar.height * 0.55)), round(iy1 - iy0)), Image.LANCZOS)
for c in range(1, 7):
    scr.alpha_composite(bar, (round(gx0 + c * cell - bar.width / 2), round(iy0)))
grid = ['LK L10 H1 LJ LA LQ H2', 'LQ H3 H3 LA L10 S LK', 'LJ H3 W H3 H4 L10 LA', 'H4 L10 H3 LK LJ H2 LQ',
        'LA LJ LQ H1 L10 LK LJ', 'L10 H2 LK LA H4 LJ L10']
for r, row in enumerate(grid):
    for c, nm in enumerate(row.split()):
        s = img(f'semboller/{nm}.webp').resize((round(cell), round(cell)), Image.LANCZOS)
        scr.alpha_composite(s, (round(gx0 + c * cell), round(gy0 + r * cell)))
scr.alpha_composite(part_layer(front), (MX, MY))
# knot with three gang rats + tag x4 in front of the frame's lower right
dg = P['dugum']; O = np.array([KX, KY])
scr.alpha_composite(knot, (round(KX - dg['knot_centroid'][0] * ks), round(KY - dg['knot_centroid'][1] * ks)))
for gname in ('gang1', 'gang2', 'gang3', 'gang4'):
    sx, sy = dg['slots'][gname]; g = rs(img(f'dugum/{gname}.webp'), ks * dg['rat_scale'])
    scr.alpha_composite(g, (round(KX + sx * ks - g.width / 2), round(KY + sy * ks + g.height * 0.18 - g.height / 2)))
tx, ty = dg['slots']['tag']; tg = rs(img('dugum/tag.webp'), ks * dg['tag_scale'])
tgx, tgy = round(KX + tx * ks - tg.width / 2), round(KY + ty * ks - tg.height * 0.08); scr.alpha_composite(tg, (tgx, tgy))
gx = tgx + tg.width * 0.18
for ch in ('x', '4'):
    g = img(f'glif/{ch}.webp'); g = rs(g, tg.height * 0.42 / g.height); scr.alpha_composite(g, (round(gx), round(tgy + tg.height * 0.36))); gx += g.width * 0.92
lg = img('logo.webp'); lg = rs(lg, 262 / lg.width); scr.alpha_composite(lg, (14, 12))
out = sys.argv[1]; scr.convert('RGB').save(out, quality=88)
bh = (BY + fr.height) - BY
print(json.dumps(dict(board_frame_h_pct=round(fr.height / H * 100, 1), board_bottom_pct=round((BY + fr.height) / H * 100, 1),
                      board_w_pct=round(fr.width / W * 100, 1), cell_px=round(cell, 1), mascot_at=[MX, MY], mascot_scale=MS)))
