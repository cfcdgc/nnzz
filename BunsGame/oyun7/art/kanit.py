# K4 proofs for Roll Model (BG7), rendered with PIL from the same tables that write parcalar.json.
#   python art/kanit.py [out_dir]     -> BG7-semboller.jpg, BG7-maskot.jpg, BG7-duzen.jpg (+ qa/tmp/k4_misc.jpg, duzen.png)
import os, sys, json, math
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cutlib as C
import assemble as A

ROOT = A.ROOT
KANIT = sys.argv[1] if len(sys.argv) > 1 else os.path.normpath(os.path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit'))
TMP = os.path.join(ROOT, 'qa', 'tmp')
L = A.LAND
ROWS = [['L4', 'L1', 'H1', 'L2', 'L5', 'H4'],
        ['L3', 'H2', 'L5', 'L5', 'L1', 'S'],
        ['L2', 'W', 'L5', 'L4', 'H3', 'L3'],
        ['H4', 'L1', 'L5', 'N', 'H1', 'H2'],
        ['S', 'L4', 'L3', 'H3', 'L2', 'L1']]


def paste(cv, im, x, y, w=None, h=None, flip=False, anchor='bl'):
    """Paste scaled sprite; anchor bl = (x, y) is the bottom-left, tl = top-left, bc = bottom-centre."""
    if w or h:
        s = (w / im.width) if w else (h / im.height)
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if anchor == 'bl':
        y -= im.height
    elif anchor == 'bc':
        x -= im.width / 2; y -= im.height
    A._safe(cv, im, x, y)
    return im.size


def symbols_sheet():
    flats = {s: A.sym_flat(s) for s in A.ORDER}
    fills = {}
    for s, f in flats.items():
        b = f.getbbox(); fills[s] = max(b[2] - b[0], b[3] - b[1]) / A.CELL
    med = float(np.median(list(fills.values())))
    W = 12 * 174 + 20
    cv = Image.new('RGBA', (W, 174 + 87 + 60 + 96), A.BOARD + (255,))
    d = ImageDraw.Draw(cv)
    y = 22
    for size in (174, 87, 60):
        for i, s in enumerate(A.ORDER):
            x = 10 + i * size
            d.rectangle([x, y, x + size, y + size], outline=(46, 32, 84))
            cv.alpha_composite(flats[s].resize((size, size), Image.LANCZOS), (x, y))
            if size == 174:
                d.text((x + 4, 6), '%s %s  %.0f%%' % (s, A.SYMBOLS[s][0], fills[s] * 100), fill=(255, 235, 120))
        d.text((10 + 12 * size + 8, y + 4), '%d px' % size, fill=(255, 235, 120))
        y += size + 24
    d.text((10, cv.height - 16), 'fill = long side / square cell, measured on the 256 px export; median %.1f%% (rule >= 84%%)' % (med * 100), fill=(255, 255, 255))
    cv.convert('RGB').save(os.path.join(KANIT, 'BG7-semboller.jpg'), quality=90)
    return fills, med


def mascot_sheet(gl, met):
    bgc = (150, 96, 196, 255)
    rest = A.mascot_flat()
    W = A.MW + 300 + 4 * 0 + 640
    cv = Image.new('RGBA', (A.MW + 320 + 640, A.MH + 40), bgc)
    d = ImageDraw.Draw(cv)
    d.rectangle([0, A.GROUND + 14, A.MW + 320, cv.height], fill=(58, 52, 70, 255))                     # the road beam
    cv.alpha_composite(rest, (0, 20))
    ball = A.ball_flat(300, 'x8', gl, met, stickers=[('L5', -2.4, 0.62, -20), ('H2', 0.5, 0.66, 25), ('H4', 2.3, 0.6, 12)])
    cv.alpha_composite(ball, (A.MW - 40, A.GROUND + 20 - 296))
    d.text((6, 4), 'rest pose, built from parts (parcalar.json), full size %dx%d + ball x8 with stuck symbols' % (A.MW, A.MH), fill=(255, 255, 0))
    poses = [('glasses up + laugh + fist', dict(show=('eyes',), over={'glasses': {'at': (8, -138)}}, swaps={'mouth': 'mouth_laugh', 'handNear': 'hand_fist'})),
             ('bonus: shells open, wings', dict(show=('eyes', 'shellL', 'shellR', 'wingL'), over={'glasses': {'at': (8, -138)}, 'armFarU': {'rot': -95}, 'armFarL': {'rot': -20}, 'handFar': {'rot': 0}, 'armNearU': {'rot': 20}},
                                                swaps={'mouth': 'mouth_laugh', 'handNear': 'hand_gun', 'eyes': 'eyes_wide'})),
             ('strain: grit + push + sweat', dict(show=('sweat',), swaps={'mouth': 'mouth_grit', 'handNear': 'hand_push'}, over={'handNear': {'rot': -60}})),
             ('no win: shrug + o + cool eyes', dict(show=('eyes',), over={'glasses': {'at': (8, -138)}, 'armNearU': {'rot': 60}, 'armNearL': {'rot': -95}},
                                                    swaps={'mouth': 'mouth_o', 'handNear': 'hand_shrug', 'eyes': 'eyes_cool'}))]
    for i, (lab, kw) in enumerate(poses):
        im = A.mascot_flat(**kw).resize((310, 260), Image.LANCZOS)
        x, y = A.MW + 330 + (i % 2) * 315, 20 + (i // 2) * 270
        cv.alpha_composite(im, (x, y)); d.text((x + 4, y), lab, fill=(255, 255, 0))
    cv.convert('RGB').save(os.path.join(KANIT, 'BG7-maskot.jpg'), quality=90)
    return rest.getbbox()


def layout(gl, met, bg_name='bg', out='BG7-duzen.jpg'):
    P = json.load(open(os.path.join(A.ART, 'parcalar.json'), encoding='utf-8'))
    W, H = L['w'], L['h']
    cv = Image.open(os.path.join(A.OUT, 'bg', bg_name + '.jpg')).convert('RGBA').resize((W, H), Image.LANCZOS)
    S = lambda n: A.load(*n)
    sk = C.trim(S(('props', 'skyline')))[0]
    paste(cv, sk, 6, 531, w=330)
    paste(cv, C.trim(S(('props', 'cloud')))[0], 960, 250, w=250)
    paste(cv, C.trim(S(('props', 'saguaro')))[0], 62, 612, h=230)
    paste(cv, C.trim(S(('props', 'saguaro')))[0], 1178, 600, h=165, flip=True)
    paste(cv, C.trim(S(('props', 'barrel')))[0], 285, 668, w=66)
    paste(cv, C.trim(S(('props', 'post')))[0], 1020, 664, h=74)
    # board panel + frame
    g = L['grid']; c = L['cell']
    d = ImageDraw.Draw(cv)
    d.rectangle([g[0] - 3, g[1] - 3, g[2] + 3, g[3] + 3], fill=A.BOARD + (255,))
    for i in range(1, L['cols']):
        d.line([g[0] + i * c, g[1] + 4, g[0] + i * c, g[3] - 4], fill=(40, 26, 74, 255), width=1)
    flats = {s: A.sym_flat(s).resize((c, c), Image.LANCZOS) for s in A.ORDER}
    for r, row in enumerate(ROWS):
        for q, s in enumerate(row):
            cv.alpha_composite(flats[s], (g[0] + q * c, g[1] + r * c))
    fd = P['cerceve']['design']
    fr = Image.open(os.path.join(A.OUT, 'cerceve.webp')).convert('RGBA')
    fr = fr.resize((round(fd['w']), round(fd['h'])), Image.LANCZOS)
    A._safe(cv, fr, fd['x'], fd['y'])
    beam = fd['beam_top_y']
    # foreground props over the truss legs (bar zone keeps the scene going)
    rd = C.trim(S(('props', 'ridge')))[0]
    paste(cv, rd, -60, 730, w=520); paste(cv, rd, 830, 732, w=520, flip=True)
    paste(cv, C.trim(S(('props', 'shrub')))[0], 150, 712, w=150)
    paste(cv, C.trim(S(('props', 'shrub')))[0], 1090, 716, w=128, flip=True)
    paste(cv, C.trim(S(('props', 'rock')))[0], 930, 706, w=124)
    paste(cv, C.trim(S(('props', 'tumbleweed')))[0], 318, 706, w=64)
    # marquee win sign at the right end of the beam
    mq = C.trim(Image.open(os.path.join(A.CUT, 'frame', 'marquee.png')).convert('RGBA'))[0]
    a = np.asarray(mq).copy(); ai = a.astype(int); a[(ai[..., 1] > ai[..., 0] + 45) & (ai[..., 1] > ai[..., 2] + 45), 3] = 0
    paste(cv, Image.fromarray(a, 'RGBA'), 752, beam + 6, w=158)
    # mascot on the beam, ball at his hands
    rest = A.mascot_flat(); bb = rest.getbbox()
    mh = 176; s = mh / (A.GROUND + 2 - bb[1])
    m = rest.resize((round(A.MW * s), round(A.MH * s)), Image.LANCZOS)
    feet = beam + 11
    mx = 372 - bb[0] * s; my = feet - (A.GROUND + 2) * s
    bd = 104
    ball = A.ball_flat(280, 'x8', gl, met, stickers=[('L5', -2.4, 0.62, -20), ('H2', 0.5, 0.66, 25), ('H4', 2.3, 0.6, 12)]).resize((bd, bd), Image.LANCZOS)
    bx = mx + bb[2] * s - 16
    A._safe(cv, ball, bx, feet - 2 - bd)
    A._safe(cv, m, mx, my)
    paste(cv, C.trim(A.load('ballfx', 'coin_tilt'))[0], bx + bd + 6, feet + 1, w=22)
    # logo
    lg = C.trim(A.logo_fixed())[0]
    paste(cv, lg, 20, 16, w=246, anchor='tl')
    cv = cv.convert('RGB')
    cv.save(os.path.join(TMP, 'duzen.png'))
    cv.save(os.path.join(KANIT, out), quality=92)
    outer = [round(fd['x']), round(beam), round(fd['x'] + fd['w']), round(g[3] + 22)]
    info = dict(outer=outer, inner=list(g), mascot_top=round(my + bb[1] * s), mascot_h=mh, mascot_pct=round(mh / H * 100, 1),
                mascot_plus_ball_top=round(min(my + bb[1] * s, feet - bd)), beam_top=beam, feet=feet, ball_d=bd,
                frame_w_pct=round(fd['w'] / W * 100, 1), board_bottom_pct=round(g[3] / H * 100, 1), logo_w_pct=round(246 / W * 100, 1))
    return info


def misc(gl, met):
    cv = Image.new('RGBA', (1700, 1180), (224, 60, 190, 255))
    d = ImageDraw.Draw(cv); d.rectangle([0, 600, 1700, 1180], fill=A.BOARD + (255,))
    fr = Image.open(os.path.join(A.OUT, 'cerceve.webp')).convert('RGBA')
    cv.alpha_composite(fr.resize((round(fr.width * 0.62), round(fr.height * 0.62)), Image.LANCZOS), (8, 8))
    lg = C.trim(A.logo_fixed())[0]
    cv.alpha_composite(lg.resize((420, round(lg.height * 420 / lg.width)), Image.LANCZOS), (630, 8))
    for i, nm in enumerate(('title_on_a_roll', 'title_high_roller')):
        t = C.trim(A.load('logo', nm))[0]
        cv.alpha_composite(t.resize((400, round(t.height * 400 / t.width)), Image.LANCZOS), (1080, 20 + i * 150))
    hero = Image.open(os.path.join(A.OUT, 'hero.webp')).convert('RGBA')
    cv.alpha_composite(hero.resize((round(hero.width * 0.66), round(hero.height * 0.66)), Image.LANCZOS), (1300, 300))
    y = 612
    for txt, h in (('NIGHT DRIVE', 70), ('HIGH ROLLER SUITE', 70), ('GOLDEN MILE  ONE BIG ROLL', 60), ('MYSTERY RIDE  x250  +3', 60), ('0123456789 x500 1,234.50', 60)):
        t = A.write_text(txt, gl, met, h); cv.alpha_composite(t, (16, y)); y += h + 22
    sk = C.trim(A.load('props', 'skyline'))[0]
    cv.alpha_composite(sk.resize((900, round(sk.height * 900 / sk.width)), Image.LANCZOS), (380, 330))
    x = 16
    for nm in ('cloud', 'ridge'):
        t = C.trim(A.load('props', nm))[0]; t = t.resize((420, round(t.height * 420 / t.width)), Image.LANCZOS)
        cv.alpha_composite(t, (x, 1010)); x += 440
    mq = Image.open(os.path.join(A.OUT, 'sahne.webp')).convert('RGBA'); js = json.load(open(os.path.join(A.OUT, 'sahne.json')))
    for nm in ('marquee', 'roadsign'):
        b = js[nm]; t = mq.crop((b[0], b[1], b[0] + b[2], b[1] + b[3])); t = t.resize((round(t.width * 0.55), round(t.height * 0.55)), Image.LANCZOS)
        cv.alpha_composite(t, (x, 960)); x += t.width + 20
    for gold in (False, True):
        cv.alpha_composite(A.ball_flat(200, 'x500' if gold else 'x35', gl, met, gold=gold), (x, 960)); x += 210
    cv.convert('RGB').save(os.path.join(TMP, 'k4_misc.jpg'), quality=86)


if __name__ == '__main__':
    os.makedirs(KANIT, exist_ok=True)
    gl, met, _ = A.glyph_set(120)
    fills, med = symbols_sheet()
    print('fill', {k: round(v * 100, 1) for k, v in fills.items()}, 'median', round(med * 100, 1))
    print('mascot bbox', mascot_sheet(gl, met))
    info = layout(gl, met)
    print('layout', json.dumps(info))
    misc(gl, met)
    json.dump(dict(fills=fills, median=med, layout=info), open(os.path.join(TMP, 'kanit.json'), 'w'), indent=1)
