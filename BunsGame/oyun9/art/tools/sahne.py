"""BG28 scene art: lamp board frame, layered background, scene props, fx, logo, bonus cards; plus a 1280x720 layout preview.
  python art/tools/sahne.py
Writes game/assets/art/{sahne,fx,logo,bonus}/*.webp, game/assets/art/sahne/sahne.json (design-pixel placements, 1280x720)
and art/sahne-onizleme.png. Sheets are cut by connected alpha islands (kesim.py)."""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kesim
import maskot as M

HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.normpath(os.path.join(HERE, '..'))
GAME = os.path.normpath(os.path.join(ART, '..')); RAW = os.path.join(ART, 'gen', 'raw')
OUT = os.path.join(GAME, 'game', 'assets', 'art')
FONT = os.path.normpath(os.path.join(GAME, '..', 'kit', 'v3', 'fonts', 'lilita-one-400-latin.woff2'))
W, H = 1280, 720
CELL, OPEN = 84, 504
OX, OY = 388, 66                      # board opening top-left (design px)
TEXK = 1.5                            # scene textures are written at 1.5x design size

# lamp v3 source measurements (art/gen/raw/lamba_v3.png, 1536x864)
L_OPEN = (427, 193, 1043, 753)        # plum opening (6 columns)
SX_MID = OPEN / (L_OPEN[2] - L_OPEN[0]); SY = OPEN / (L_OPEN[3] - L_OPEN[1]); SX_SIDE = 0.74
SOCKETS_SRC = [(117, 307), (101, 469), (101, 631)]
SPOUT_TIP_SRC = (1535, 650)


def save(im, rel, q=90):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, 'WEBP', quality=q, method=6); return rel.replace('\\', '/')


def rs(im, k):
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def mapx(sx):
    if sx <= L_OPEN[0]: return OX - (L_OPEN[0] - sx) * SX_SIDE
    if sx <= L_OPEN[2]: return OX + (sx - L_OPEN[0]) * SX_MID
    return OX + OPEN + (sx - L_OPEN[2]) * SX_SIDE


def mapy(sy):
    return OY + (sy - L_OPEN[1]) * SY


def build_lamp():
    src = Image.open(os.path.join(RAW, 'lamba_v3.png')).convert('RGBA')
    h = round(src.height * SY * TEXK)
    col = src.resize((src.width, h), Image.LANCZOS)
    def hs(x0, x1, k): return col.crop((x0, 0, x1, h)).resize((max(1, round((x1 - x0) * k * TEXK)), h), Image.LANCZOS)
    ps = [hs(0, L_OPEN[0], SX_SIDE), hs(L_OPEN[0], L_OPEN[2], SX_MID), hs(L_OPEN[2], src.width, SX_SIDE)]
    lamp = Image.new('RGBA', (sum(p.width for p in ps), h)); x = 0
    for p in ps: lamp.alpha_composite(p, (x, 0)); x += p.width
    # paint the opening a clean flat plum (seams kept): the generated velvet is already flat; leave as is
    pos = (mapx(0), mapy(0))
    rel = save(lamp, 'sahne/lamp.webp', 92)
    return lamp, pos, rel


def islands_by_box(name, boxes, big=3000, join=2, attach=120):
    ps = kesim.islands(Image.open(os.path.join(RAW, name + '.png')), big=big, join=join, attach=attach)
    out = {}
    for nm, (x, y) in boxes.items():
        p = min(ps, key=lambda p: (p['c'][0] - x) ** 2 + (p['c'][1] - y) ** 2); out[nm] = p
    return out


def main():
    J = {'design': [W, H], 'texture_scale': TEXK, 'note': 'x,y,w,h = suggested design-pixel placement (1280x720 landscape). Textures are TEXK x design size.', 'layers': {}}
    L = J['layers']

    # ---------- far: wall ----------
    wall = Image.open(os.path.join(RAW, 'arka_v2.png')).convert('RGB')
    far = wall.resize((round(W * TEXK), round(H * TEXK)), Image.LANCZOS)
    L['bg_far'] = dict(file=save(far.convert('RGBA'), 'sahne/bg_far.webp', 86), x=0, y=0, w=W, h=H, z=0, note='wall + its own dark cushion strip (bottom 13%)')
    # portrait background: centre crop of the wall, cushion stays at the bottom
    cw = round(wall.height * 720 / 1280); x0 = (wall.width - cw) // 2
    port = wall.crop((x0, 0, x0 + cw, wall.height)).resize((round(720 * TEXK), round(1280 * TEXK)), Image.LANCZOS)
    L['bg_port'] = dict(file=save(port.convert('RGBA'), 'sahne/bg_port.webp', 86), x=0, y=0, w=720, h=1280, z=0, note='portrait 720x1280')
    # near: the cushion strip, drawn in front of the lamp foot
    ny = round(wall.height * 0.865)
    strip = wall.crop((0, ny, wall.width, wall.height)).convert('RGBA')
    near = strip.resize((round(W * TEXK), round(strip.height * W / wall.width * TEXK)), Image.LANCZOS)
    nh = near.height / TEXK
    L['bg_near'] = dict(file=save(near, 'sahne/bg_near.webp', 88), x=0, y=round(H - nh, 1), w=W, h=round(nh, 1), z=6,
                        note='cushion + plinth in front of the lamp foot; the bar islands sit on it')

    # ---------- lamp board frame ----------
    lamp, (lx, ly), rel = build_lamp()
    L['lamp'] = dict(file=rel, x=round(lx, 1), y=round(ly, 1), w=round(lamp.width / TEXK, 1), h=round(lamp.height / TEXK, 1), z=4,
                     opening=[OX, OY, OX + OPEN, OY + OPEN], cell=CELL,
                     sockets=[[round(mapx(x), 1), round(mapy(y), 1)] for x, y in SOCKETS_SRC],
                     spout_tip=[round(mapx(SPOUT_TIP_SRC[0]) - 6, 1), round(mapy(SPOUT_TIP_SRC[1]), 1)],
                     note='top is cut by the screen edge (lid knob off-screen, K2 decision); foot hidden behind bg_near')

    # ---------- scene props (mid layer) ----------
    P = islands_by_box('sahne_v1', {'curtainL': (150, 430), 'curtainR': (1380, 430), 'lantern': (430, 250), 'smoke_big': (760, 230),
                                     'smoke_small': (1110, 170), 'carpet_cat': (770, 670)}, big=8000)
    place = {'curtainL': (-20, -6, 175), 'curtainR': (1280 - 175 + 20, -6, 175), 'lantern': (1010, -4, 70), 'smoke_big': (1000, 150, 200),
             'smoke_small': (1150, 40, 110), 'carpet_cat': (1290, 70, 200)}
    zz = {'curtainL': 1, 'curtainR': 1, 'lantern': 2, 'smoke_big': 1, 'smoke_small': 1, 'carpet_cat': 3}
    props = {}
    for n, p in P.items():
        x, y, w = place[n]; im = p['img']; h = im.height * w / im.width
        t = rs(im, w * TEXK / im.width); props[n] = (im, x, y, w, h)
        L[n] = dict(file=save(t, 'sahne/' + n + '.webp'), x=x, y=y, w=w, h=round(h, 1), z=zz[n])
    L['curtainL']['note'] = L['curtainR']['note'] = 'mid layer behind the lamp (visible at the screen sides, wide screens and portrait): slow sway, pivot top centre'
    L['lantern']['note'] = 'hangs from the chain ring (pivot top centre) between the lamp and the genie: slow pendulum 4-6 s'
    L['carpet_cat']['note'] = 'passer: every 7-12 s glides in from the right screen edge at y 40-120, right to left behind the genie, bobbing, and disappears behind the lamp right cheek (flip horizontally for that direction)'
    L['smoke_big']['note'] = L['smoke_small']['note'] = 'mid layer: drift slowly sideways, gentle scale breathing'

    # ---------- fx ----------
    F = islands_by_box('fx_v1', {'seal_off': (190, 195), 'seal_on': (573, 196), 'sparkle': (959, 195), 'puff': (1338, 202),
                                 'flame': (157, 571), 'smoke_ring': (503, 575), 'coin': (861, 576), 'smoke_ribbon': (1267, 572)})
    fx = {}
    for n, p in F.items():
        im = p['img']; side = 256 if n != 'smoke_ribbon' else 512
        t = rs(im, side / max(im.size)); fx[n] = im
        J['layers']['fx_' + n] = dict(file=save(t, 'fx/' + n + '.webp'), z=None)
    seal_d = 100
    J['seals'] = dict(off='fx/seal_off.webp', on='fx/seal_on.webp', diameter=seal_d, centres=L['lamp']['sockets'],
                      note='blank seals; the multiplier (x2/x5/x10, bonus x25/x50/x100) is written by code in Lilita One, cream with black outline')

    # ---------- logo ----------
    lg = kesim.islands(Image.open(os.path.join(RAW, 'logo_v2.png')), big=3000, join=2, attach=200)[0]['img']
    lw = 228; lh = lg.height * lw / lg.width
    L['logo'] = dict(file=save(rs(lg, 2 * lw / lg.width), 'logo/logo.webp', 92), x=10, y=4, w=lw, h=round(lh, 1), z=8,
                     note='texture 2x design; top-left; must not cover the top seal (y >= 119)')

    # ---------- bonus intro cards ----------
    B = kesim.grid_order(kesim.islands(Image.open(os.path.join(RAW, 'bonus_v1.png')), big=8000, join=2, attach=60), 1)
    bnames = ['one_wish', 'three_wishes', 'master_wish', 'mystery_lamp', 'unbottled']
    J['bonus_cards'] = {}
    for n, p in zip(bnames, B):
        J['bonus_cards'][n] = save(rs(p['img'], 600 / p['img'].height), 'bonus/' + n + '.webp', 90)
    J['bonus_light'] = {'one_wish': '#18D6E0', 'three_wishes': '#FF4FB0', 'master_wish': '#FFC21A', 'mystery_lamp': '#8A3CFF', 'unbottled': '#FF2E63'}

    # ---------- genie placement ----------
    parts = M.load_parts()
    can, org = M.render(parts, pad=0)
    gk = 0.40
    # anchor: the waist (torso pivot) of the genie
    gx, gy = 1112, 352
    J['genie'] = dict(scale_from_sheet=gk, texture_scale=M.S, waist=[gx, gy], z=7,
                      note='place torso pivot (waist) here; draw scale = gk / texture_scale; tail tip curls toward the spout tip')
    json.dump(J, open(os.path.join(OUT, 'sahne', 'sahne.json'), 'w'), indent=1)

    # ---------- preview 1280x720 ----------
    sc = Image.new('RGBA', (W, H)); sc.alpha_composite(far.resize((W, H), Image.LANCZOS).convert('RGBA'))
    def paste_clip(dst, im, x, y):
        cx0, cy0 = max(0, -x), max(0, -y); dst.alpha_composite(im.crop((cx0, cy0, im.width, im.height)), (max(0, x), max(0, y)))
    def put(im, x, y, w=None, h=None):
        if w: im = im.resize((max(1, round(w)), max(1, round(h if h else im.height * w / im.width))), Image.LANCZOS)
        paste_clip(sc, im, round(x), round(y))
    for n in ['smoke_big', 'smoke_small']:
        im, x, y, w, h = props[n]; put(im, x, y, w, h)
    for n in ['curtainL', 'curtainR', 'lantern']:
        im, x, y, w, h = props[n]; put(im, x, y, w, h)
    im, x, y, w, h = props['carpet_cat']; put(im.transpose(Image.FLIP_LEFT_RIGHT), 1080, 20, 170, h * 170 / w)
    put(lamp, lx, ly, lamp.width / TEXK, lamp.height / TEXK)
    # symbols on the board
    sym = os.path.join(OUT, 'sym')
    GRID = [['ring', 'A', 'potion', '10', 'K', 'carpet'], ['Q', 'briefcase', 'J', 'hourglass', 'A', 'K'],
            ['carpet', '10', 'wild', 'Q', 'ring', 'J'], ['K', 'hourglass', 'A', 'bonus', '10', 'potion'],
            ['J', 'Q', 'ring', 'K', 'briefcase', 'A'], ['potion', 'carpet', '10', 'J', 'Q', 'hourglass']]
    for r in range(6):
        for c in range(6):
            t = Image.open(os.path.join(sym, GRID[r][c] + '.webp')).convert('RGBA').resize((CELL, CELL), Image.LANCZOS)
            sc.alpha_composite(t, (OX + c * CELL, OY + r * CELL))
    # seals (top two lit) + code numbers
    f = ImageFont.truetype(FONT, 36)
    d = ImageDraw.Draw(sc)
    for i, ((cx, cy), lab) in enumerate(zip(L['lamp']['sockets'], ['x2', 'x5', 'x10'])):
        s = fx['seal_on' if i < 2 else 'seal_off']; s = rs(s, seal_d / max(s.size)) if i >= 2 else rs(s, seal_d * 1.18 / max(s.size))
        sc.alpha_composite(s, (round(cx - s.width / 2), round(cy - s.height / 2)))
        d.text((cx, cy + 2), lab, font=f, anchor='mm', fill=(255, 244, 214, 255) if i < 2 else (200, 150, 170, 255), stroke_width=4, stroke_fill=(20, 10, 30, 255))
    # genie: render puppet, scale, place waist at (gx, gy)
    g = rs(can, gk); wx, wy = org[0] * gk, org[1] * gk
    gpos = (gx - wx, gy - wy)
    # smoke ribbon from finger along a path (rough preview of the code-drawn ribbon)
    put(g, gpos[0], gpos[1])
    put(near, 0, H - nh, W, nh)
    put(lg, 10, 4, lw, lh)
    sc.convert('RGB').save(os.path.join(ART, 'sahne-onizleme.png'))
    # numbers
    la = np.asarray(sc)  # not used further
    m = np.asarray(lamp)[..., 3] > 30; ys, xs = np.where(m)
    frame_top = max(0, ly + ys.min() / TEXK); frame_bot = min(H - nh + 4, ly + ys.max() / TEXK)
    J['measure'] = dict(frame_top=round(frame_top, 1), frame_visible_bottom=round(frame_bot, 1),
                        frame_h_pct=round((frame_bot - frame_top) / H * 100, 1), near_top=round(H - nh, 1),
                        genie_box=[round(gpos[0]), round(gpos[1]), round(gpos[0] + g.width), round(gpos[1] + g.height)])
    json.dump(J, open(os.path.join(OUT, 'sahne', 'sahne.json'), 'w'), indent=1)
    print(json.dumps(J['measure'])); print(json.dumps(L['lamp']))


if __name__ == '__main__':
    main()
