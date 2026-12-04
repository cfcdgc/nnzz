# AW37 Ogre Tenderizer - final art build (4 Dec 2026, Aşama B agent).
# Cuts every painted sheet in art/gen/raw by connected components (never by straight grid lines), lays the board out in code
# and writes game/assets/art/** + art/out/layout.json + store/ cover layers.
# Run from the game root:  python art/tools/build.py [section ...]
#   sections: sym frame board bg props scale logo bonus fx mascot store (default: all)
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from keylib import comps, take, trim  # noqa: E402

ART = os.path.dirname(HERE)
ROOT = os.path.dirname(ART)
RAW = os.path.join(ART, 'gen', 'raw')
OUT = os.path.join(ROOT, 'game', 'assets', 'art')
STORE = os.path.join(ROOT, 'store')
PROOF = os.path.join(ART, 'out')
for d in (OUT, STORE, PROOF):
    os.makedirs(d, exist_ok=True)
TEX = 1.5                      # texture px per design px

# ---------------------------------------------------------------- layout (design px of the 1280 x 720 scene, "group" px)
CELL, COLS, ROWS = 88, 6, 5
GRID_W, GRID_H = COLS * CELL, ROWS * CELL          # 528 x 440
GX = (1280 - GRID_W) // 2                          # 376
PAD = 8
INNER_W, INNER_H = GRID_W + 2 * PAD, GRID_H + 2 * PAD   # 544 x 456
RAY_OPEN = (86, 235, 938, 909)                     # measured opening of t1_ray.png (x0, y0, x1, y1)
RAY_TOP = 50                                       # the wheels start below this row
FSX = INNER_W / (RAY_OPEN[2] - RAY_OPEN[0])
FSY = INNER_H / (RAY_OPEN[3] - RAY_OPEN[1])
TOP_SQ, SILL_SQ = 0.6, 0.72                         # the beam band and the sill band are squashed vertically
BEAM_Y = 160                                        # group y of the frame top (the wheel tops)
TOP_H = (RAY_OPEN[1] - RAY_TOP) * FSY * TOP_SQ
INNER_Y = BEAM_Y + TOP_H
GY = INNER_Y + PAD
FRAME_X = GX - PAD - RAY_OPEN[0] * FSX


def save(im, rel, q=90):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if p.endswith('.webp'):
        im.save(p, 'WEBP', quality=q, method=4)
    else:
        im.save(p)
    return p


def load(name):
    """Raw sheet -> RGBA with clean alpha (the model leaves object alpha at 250-254 and a faint haze)."""
    a = np.asarray(Image.open(os.path.join(RAW, name + '.png')).convert('RGBA')).copy()
    al = a[..., 3].astype(np.float32)
    a[..., 3] = (np.clip((al - 12) / (240 - 12), 0, 1) * 255).astype(np.uint8)
    a[..., :3][a[..., 3] == 0] = 0
    return Image.fromarray(a, 'RGBA')


def cut_at(im, box, join=6, min_area=400):
    """The components whose centre lies inside box (sheet px), cut together."""
    cs, lab = comps(im.crop(box), min_area=min_area, join=join, thr=40)
    if not cs:
        raise SystemExit('nothing in ' + str(box))
    sub, b = take(im.crop(box), lab, cs, pad=2)
    t, b2 = trim(sub)
    return t, (box[0] + b[0] + b2[0], box[1] + b[1] + b2[1])


def biggest_at(im, box, join=6):
    cs, lab = comps(im.crop(box), min_area=400, join=join, thr=40)
    sub, b = take(im.crop(box), lab, [cs[0]], pad=2)
    t, b2 = trim(sub)
    return t, (box[0] + b[0] + b2[0], box[1] + b[1] + b2[1])


def fit_canvas(im, size=256, fill=0.87):
    s = fill * size / max(im.size)
    r = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    cv = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    cv.alpha_composite(r, ((size - r.width) // 2, (size - r.height) // 2))
    return cv


def scaled(im, w=None, h=None, k=None):
    if k is None:
        k = (w / im.width) if w else (h / im.height)
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def cover(im, W, H):
    k = max(W / im.width, H / im.height)
    r = im.resize((math.ceil(im.width * k), math.ceil(im.height * k)), Image.LANCZOS)
    x, y = (r.width - W) // 2, (r.height - H) // 2
    return r.crop((x, y, x + W, y + H))


def bbox_alpha(im, thr=40):
    a = np.asarray(im)[..., 3] > thr
    ys, xs = np.nonzero(a)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


LAYOUT = {}

# ---------------------------------------------------------------- symbols
# semboller_v1: 4 x 3 cells of 384 px. The BONUS weight comes from s1_parcalar (the squat brass weight, K2 note).
SYM_CELL = {'L1': 0, 'L2': 1, 'L3': 2, 'L4': 3, 'L5': 4, 'H1': 5, 'H2': 6, 'H3': 7, 'H4': 8, 'W': 9, 'prime': 11}
S1 = {'block': (30, 30, 500, 500), 'cleaver': (520, 60, 1010, 480), 'S': (1010, 5, 1520, 515), 'medal': (20, 515, 525, 1020),
      'keg': (545, 550, 990, 990), 'smoke': (1040, 600, 1530, 910)}


def build_sym():
    sheet = load('semboller_v1')
    s1 = load('s1_parcalar')
    info = {}
    for sid, ci in SYM_CELL.items():
        x0, y0 = (ci % 4) * 384, (ci // 4) * 384
        img, _ = biggest_at(sheet, (x0, y0, x0 + 384, y0 + 384), join=10)
        cv = fit_canvas(img, 256, 0.87 if sid != 'prime' else 0.92)
        save(cv, f'sym/{sid}.webp')
    img, _ = biggest_at(s1, S1['S'], join=10)
    save(fit_canvas(img, 256, 0.87), 'sym/S.webp')
    # the flying cleaver (the ogre throws it into a cell) and the keg's smoke puff
    cl, _ = biggest_at(s1, S1['cleaver'])
    save(scaled(cl, w=192), 'fx/cleaver.webp')
    sm, _ = biggest_at(s1, S1['smoke'])
    save(scaled(sm, w=160), 'fx/smoke_puff.webp')
    for sid in list(SYM_CELL) + ['S']:
        im = Image.open(os.path.join(OUT, 'sym', sid + '.webp'))
        x0, y0, x1, y1 = bbox_alpha(im)
        info[sid] = {'box256': [x0, y0, x1, y1], 'foot': y1, 'fill_long': round(max(x1 - x0, y1 - y0) / 256, 3)}
    LAYOUT['symbols'] = info


# ---------------------------------------------------------------- frame (the meat rail) and the board backing
def build_frame():
    fr = load('t1_ray')
    W = fr.width
    y0, y1, y2, y3 = RAY_TOP, RAY_OPEN[1], RAY_OPEN[3], 1004
    parts = [(y0, y1, FSY * TOP_SQ), (y1, y2, FSY), (y2, y3, FSY * SILL_SQ)]
    bands = [fr.crop((0, a, W, b)).resize((round(W * FSX * TEX), round((b - a) * k * TEX)), Image.LANCZOS) for a, b, k in parts]
    out = Image.new('RGBA', (bands[0].width, sum(b.height for b in bands)), (0, 0, 0, 0))
    y = 0
    for b in bands:
        out.alpha_composite(b, (0, y)); y += b.height
    save(out, 'board/frame.webp', 92)
    # the six trolley wheels (measured centres in t1_ray px) -> group px, for the chains and the rattle
    wheels = [150, 291, 438, 586, 734, 878]
    LAYOUT['frame'] = {'x': round(FRAME_X, 2), 'y': BEAM_Y, 'w': round(out.width / TEX, 2), 'h': round(out.height / TEX, 2),
                       'inner': [GX - PAD, round(INNER_Y, 2), INNER_W, INNER_H], 'grid': [GX, round(GY, 2), GRID_W, GRID_H],
                       'beam': [round(FRAME_X, 2), BEAM_Y, round(out.width / TEX, 2), round(TOP_H, 2)],
                       'wheels_x': [round(FRAME_X + x * FSX, 1) for x in wheels], 'wheel_y': round(BEAM_Y + (88 - RAY_TOP) * FSY * TOP_SQ, 1)}


def build_board():
    """Dark slate backing (cool, so the saturated symbols read) with faint tiles and a chain hanging down every column."""
    W, H = round(INNER_W * TEX), round(INNER_H * TEX)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    v = 1 - 0.35 * (((xx / W - 0.5) ** 2) * 1.2 + ((yy / H - 0.45) ** 2) * 1.6)
    base = np.array([24, 32, 40], np.float32)
    rgb = base[None, None, :] * v[..., None]
    # tile seams (a faint grid of cool lines)
    t = 66 * TEX
    seam = ((xx % t) < 2.2) | ((yy % (t * 0.5)) < 2.2)
    rgb[seam] *= 0.72
    rgb = np.clip(rgb + np.random.default_rng(7).normal(0, 2.2, rgb.shape), 0, 255)
    im = Image.fromarray(np.dstack([rgb, np.full((H, W), 255, np.float32)]).astype(np.uint8), 'RGBA')
    # chains from the props sheet, one per column, dim
    props = load('b2_props')
    ch, _ = biggest_at(props, (1300, 500, 1410, 1010))
    ch = scaled(ch, w=16 * TEX)
    a = np.asarray(ch).astype(np.float32); a[..., :3] *= 0.55; a[..., 3] *= 0.55
    ch = Image.fromarray(a.astype(np.uint8), 'RGBA')
    for c in range(COLS):
        cx = round((PAD + c * CELL + CELL / 2) * TEX - ch.width / 2)
        y = -10
        while y < H:
            im.alpha_composite(ch, (cx, int(y))) if y >= 0 else im.paste(ch, (cx, int(y)), ch)
            y += ch.height - 6
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    save(im.convert('RGB'), 'board/backing.webp', 86)
    LAYOUT['board'] = {'backing': [GX - PAD, round(INNER_Y, 2), INNER_W, INNER_H]}


# ---------------------------------------------------------------- background (the mint-tile butcher shop) and the hanging props
def build_bg():
    room = Image.open(os.path.join(RAW, 'b1_dukkan.png')).convert('RGB')
    save(cover(room, 1920, 1080), 'bg/room.webp', 86)
    port = Image.open(os.path.join(RAW, 'k1_bg34.png')).convert('RGB')
    save(cover(port, 1080, 1920), 'bg/room_port.webp', 84)
    # a soft blurred copy for the welcome and the bonus intro backdrops
    save(cover(room, 960, 540).filter(ImageFilter.GaussianBlur(6)), 'bg/room_blur.webp', 80)
    for n in ('g1_market', 'g2_dozen', 'g3_banquet'):
        g = Image.open(os.path.join(RAW, n + '.png')).convert('RGB')
        save(cover(g, 1920, 1080), 'bonus/bg_' + n.split('_')[1] + '.webp', 84)


PROPS = {'garland': (80, 5, 180, 735), 'ham': (260, 5, 532, 540), 'goose': (590, 5, 870, 540), 'garlic': (895, 30, 1195, 505),
         'lantern': (1220, 35, 1480, 460), 'chain_hook': (1005, 505, 1125, 1015), 'chain': (1310, 505, 1400, 1005),
         'smoke_a': (30, 605, 580, 975), 'smoke_b': (576, 605, 940, 975)}
PROP_W = {'garland': 52, 'ham': 110, 'goose': 112, 'garlic': 110, 'lantern': 80, 'chain_hook': 30, 'chain': 22, 'smoke_a': 260, 'smoke_b': 180}


def build_props():
    sh = load('b2_props')
    info = {}
    for k, box in PROPS.items():
        im, _ = biggest_at(sh, box, join=8)
        w = PROP_W[k]
        r = scaled(im, w=w * TEX)
        save(r, f'bg/{k}.webp', 88)
        info[k] = [w, round(r.height / TEX, 1)]
    LAYOUT['props'] = info


# ---------------------------------------------------------------- the scale (weigh-in gauge): pan, dial, needle, plate, hook
SCALE = {'dial': (40, 135, 720, 835), 'pan': (840, 105, 1505, 390), 'needle': (750, 275, 870, 755), 'hanger': (1010, 400, 1350, 755),
         'plate': (900, 750, 1470, 960)}
SCALE_K = 0.2        # design px per sheet px (dial 662 -> 132)
LEVELS = ['scraps', 'light', 'heavy', 'monster', 'banquet', 'feast']


def build_scale():
    sh = load('t2_terazi')
    info = {}
    for k, box in SCALE.items():
        im, b = biggest_at(sh, box, join=4)
        r = scaled(im, k=SCALE_K * TEX)
        save(r, f'scale/{k}.webp', 92)
        info[k] = {'size': [round(im.width * SCALE_K, 1), round(im.height * SCALE_K, 1)], 'sheet_box': [b[0], b[1], b[0] + im.width, b[1] + im.height]}
    # needle pivot = the hub end (the wider end); find it on the needle alpha
    nd = Image.open(os.path.join(OUT, 'scale', 'needle.webp'))
    a = np.asarray(nd)[..., 3] > 60
    rows = a.sum(1)
    top_w, bot_w = rows[: len(rows) // 5].mean(), rows[-len(rows) // 5:].mean()
    info['needle']['hub'] = 'bottom' if bot_w > top_w else 'top'
    # dial hub: the darkest-ringed centre is assumed at the dial's geometric centre
    # level words (n2_seviye: 2 columns x 3 rows, reading order)
    lv = load('n2_seviye')
    cs, lab = comps(lv, min_area=3000, join=14, thr=40)
    cs = sorted(cs, key=lambda c: (round(c['cy'] / 280), c['cx']))
    words = []
    for c in cs[:6]:
        sub, _ = take(lv, lab, [c], pad=2)
        words.append(trim(sub)[0])
    for name, im in zip(LEVELS, words):
        save(scaled(im, h=46 * TEX), f'scale/lv_{name}.webp', 92)
        info['lv_' + name] = [round(im.width * 46 / im.height, 1), 46]
    LAYOUT['scale'] = info


# ---------------------------------------------------------------- logo
def build_logo():
    lg = load('t3_logo')
    cs, lab = comps(lg, min_area=800, join=14, thr=40)
    sub, _ = take(lg, lab, cs, pad=2)
    t = trim(sub)[0]
    save(scaled(t, w=330 * TEX), 'logo/logo.webp', 92)
    save(scaled(t, w=512), 'logo/logo_512.webp', 92)
    LAYOUT['logo'] = [330, round(t.height * 330 / t.width, 1)]


# ---------------------------------------------------------------- bonus titles + emblems
TITLES = ['market', 'dozen', 'banquet', 'fs']
EMBLEMS = ['fresh', 'chop', 'market', 'dozen', 'mystery', 'banquet']


def build_bonus():
    nm = load('n1_adlar')
    cs, lab = comps(nm, min_area=3000, join=18, thr=40)
    cs = sorted(cs, key=lambda c: c['cy'])
    groups = []
    for c in cs:   # words may split into letters: group by row
        if groups and abs(groups[-1][-1]['cy'] - c['cy']) < 120:
            groups[-1].append(c)
        else:
            groups.append([c])
    info = {}
    for name, g in zip(TITLES, groups):
        sub, _ = take(nm, lab, g, pad=2)
        t = trim(sub)[0]
        save(scaled(t, w=min(620, t.width) * TEX if t.width < 620 else 620 * TEX), f'bonus/t_{name}.webp', 92)
        info['t_' + name] = [620 if t.width >= 620 else t.width, round(t.height * (620 if t.width >= 620 else t.width) / t.width, 1)]
    em = load('n3_amblem')
    boxes = [(14, 10, 490, 488), (526, 10, 1005, 488), (1040, 10, 1517, 488), (10, 517, 491, 1007), (525, 517, 1006, 1007), (1037, 517, 1520, 1007)]
    for name, b in zip(EMBLEMS, boxes):
        im, _ = biggest_at(em, b, join=8)
        save(fit_canvas(im, 384, 0.94), f'bonus/e_{name}.webp', 92)
    pr = Image.open(os.path.join(OUT, 'sym', 'prime.webp'))
    save(pr, 'bonus/prime.webp', 92)
    LAYOUT['bonus'] = info


# ---------------------------------------------------------------- procedural fx sprites (glows, sparks, rays, a slice trail)
def build_fx():
    def radial(n, pw=2.0):
        yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
        r = np.hypot(xx - n / 2 + 0.5, yy - n / 2 + 0.5) / (n / 2)
        a = np.clip(1 - r, 0, 1) ** pw
        return Image.fromarray(np.dstack([np.full((n, n, 3), 255, np.float32), a[..., None] * 255]).astype(np.uint8), 'RGBA')
    save(radial(256, 2.2), 'fx/glow.webp', 90)
    # four-point spark
    n = 128
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    dx, dy = np.abs(xx - n / 2 + 0.5) / (n / 2), np.abs(yy - n / 2 + 0.5) / (n / 2)
    a = np.clip(1 - (dx * 8 + dy) * 0.9, 0, 1) + np.clip(1 - (dy * 8 + dx) * 0.9, 0, 1) + np.clip(1 - np.hypot(dx, dy) * 3, 0, 1) ** 2
    a = np.clip(a, 0, 1)
    save(Image.fromarray(np.dstack([np.full((n, n, 3), 255, np.float32), a[..., None] * 255]).astype(np.uint8), 'RGBA'), 'fx/spark.webp', 90)
    # light beam (vertical soft column)
    W, H = 96, 384
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    a = np.clip(1 - np.abs(xx - W / 2) / (W / 2), 0, 1) ** 1.6 * np.clip(1 - yy / H, 0, 1) ** 0.7
    save(Image.fromarray(np.dstack([np.full((H, W, 3), 255, np.float32), a[..., None] * 255]).astype(np.uint8), 'RGBA'), 'fx/beam.webp', 88)
    # a slice trail: a thin bright streak tapering at both ends
    W, H = 512, 48
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    taper = np.sin(np.clip(xx / W, 0, 1) * math.pi) ** 0.6
    a = np.clip(1 - np.abs(yy - H / 2) / (H / 2 * taper + 1e-3), 0, 1) ** 1.4 * taper
    save(Image.fromarray(np.dstack([np.full((H, W, 3), 255, np.float32), a[..., None] * 255]).astype(np.uint8), 'RGBA'), 'fx/slice.webp', 90)
    # a ring
    n = 256
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    r = np.hypot(xx - n / 2 + 0.5, yy - n / 2 + 0.5) / (n / 2)
    a = np.clip(1 - np.abs(r - 0.86) / 0.1, 0, 1) ** 1.5
    save(Image.fromarray(np.dstack([np.full((n, n, 3), 255, np.float32), a[..., None] * 255]).astype(np.uint8), 'RGBA'), 'fx/ring.webp', 90)
    # meat chunk / bone crumbs for the cut particles: small cut pieces of the ham and sausage symbols
    for sid, nm in (('H1', 'chunk_ham'), ('H2', 'chunk_sausage')):
        im = Image.open(os.path.join(OUT, 'sym', sid + '.webp'))
        save(scaled(trim(im)[0], w=40), f'fx/{nm}.webp', 88)
    # snowflake (the door's snow) and a mint dust mote
    n = 32
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    r = np.hypot(xx - n / 2 + 0.5, yy - n / 2 + 0.5) / (n / 2)
    a = np.clip(1 - r, 0, 1) ** 1.2
    save(Image.fromarray(np.dstack([np.full((n, n, 3), 255, np.float32), a[..., None] * 255]).astype(np.uint8), 'RGBA'), 'fx/dot.webp', 90)


# ---------------------------------------------------------------- mascot (cut-out puppet parts from m1_parcalar)
# every point in sheet px, read off the 20 px grid (art/out notes): the pivot of each part and its joints
K_TORSO, K_HEAD, K_ARM = 0.60, 0.42, 0.45
MPARTS = {
    'torso':  {'box': (10, 355, 1010, 945), 'k': K_TORSO, 'pivot': (505, 430), 'joints': {'shoulderR': (250, 560), 'shoulderL': (760, 560)}},
    'head':   {'box': (110, 40, 530, 310), 'k': K_HEAD, 'pivot': (322, 290), 'joints': {'jaw': (322, 238), 'cap': (335, 70), 'eyeR': (267, 170), 'eyeL': (376, 158)}},
    'jaw':    {'box': (570, 55, 975, 340), 'k': K_HEAD, 'pivot': (772, 150), 'joints': {}},
    'cap':    {'box': (1040, 35, 1195, 180), 'k': K_HEAD, 'pivot': (1117, 165), 'joints': {}},
    'lidR':   {'box': (1248, 68, 1367, 156), 'k': K_HEAD * 0.6, 'pivot': (1309, 112), 'joints': {}},
    'lidL':   {'box': (1366, 68, 1482, 156), 'k': K_HEAD * 0.6, 'pivot': (1422, 112), 'joints': {}},
    'armR':   {'box': (970, 255, 1180, 595), 'k': K_ARM, 'pivot': (1075, 560), 'joints': {'wrist': (1075, 292)}},
    'handR':  {'box': (1195, 160, 1485, 600), 'k': K_ARM, 'pivot': (1300, 560), 'joints': {}},
    'armL':   {'box': (1000, 612, 1215, 968), 'k': K_ARM, 'pivot': (1110, 930), 'joints': {'wrist': (1110, 655)}},
    'handL':  {'box': (1225, 610, 1505, 1000), 'k': K_ARM, 'pivot': (1285, 822), 'joints': {}},
}


def build_mascot():
    sh = load('m1_parcalar')
    info = {'source': 'art/gen/raw/m1_parcalar.png', 'tex': TEX, 'parts': {}}
    for name, p in MPARTS.items():
        im, (x0, y0) = biggest_at(sh, p['box'], join=3)
        k = p['k']
        save(scaled(im, k=k * TEX), f'maskot/{name}.webp', 92)
        px, py = p['pivot']
        w, h = im.width, im.height
        info['parts'][name] = {'size': [round(w * k, 1), round(h * k, 1)], 'pivot': [round((px - x0) / w, 4), round((py - y0) / h, 4)],
                               'joints': {j: [round((x - px) * k, 1), round((y - py) * k, 1)] for j, (x, y) in p['joints'].items()},
                               'sheet_box': [x0, y0, x0 + w, y0 + h]}
    os.makedirs(os.path.join(OUT, 'maskot'), exist_ok=True)
    json.dump(info, open(os.path.join(OUT, 'maskot', 'parts.json'), 'w'), indent=1)
    LAYOUT['mascot'] = {k: v['size'] for k, v in info['parts'].items()}


# ---------------------------------------------------------------- store (cover layers)
def build_store():
    bg = Image.open(os.path.join(RAW, 'k1_bg34.png')).convert('RGB')
    cover(bg, 1224, 1632).save(os.path.join(STORE, 'bg-3x4.png'))
    room = Image.open(os.path.join(RAW, 'b1_dukkan.png')).convert('RGB')
    cover(room, 1920, 1080).save(os.path.join(STORE, 'bg-16x9.png'))
    fg = load('k2_fg34')
    t = trim(fg)[0]
    # the ogre fills the width, standing on the bottom edge (face in the top 45 %)
    k = 1224 / t.width
    r = t.resize((1224, round(t.height * k)), Image.LANCZOS)
    cv = Image.new('RGBA', (1224, 1632), (0, 0, 0, 0))
    cv.alpha_composite(r, (0, 1632 - r.height)) if r.height <= 1632 else cv.alpha_composite(r.crop((0, r.height - 1632, 1224, r.height)), (0, 0))
    cv.save(os.path.join(STORE, 'fg-3x4.png'))
    fg2 = load('k3_fg169')
    cv2 = fg2.resize((1920, 1080), Image.LANCZOS)
    cv2.save(os.path.join(STORE, 'fg-16x9.png'))


SECTIONS = {'sym': build_sym, 'frame': build_frame, 'board': build_board, 'bg': build_bg, 'props': build_props, 'scale': build_scale,
            'logo': build_logo, 'bonus': build_bonus, 'fx': build_fx, 'mascot': build_mascot, 'store': build_store}


def main():
    want = sys.argv[1:] or list(SECTIONS)
    lp = os.path.join(PROOF, 'layout.json')
    if os.path.exists(lp):
        LAYOUT.update(json.load(open(lp)))
    for s in want:
        SECTIONS[s]()
        print('built', s)
    LAYOUT['design'] = {'cell': CELL, 'grid': [GX, round(GY, 2), GRID_W, GRID_H], 'beam_y': BEAM_Y, 'tex': TEX}
    json.dump(LAYOUT, open(lp, 'w'), indent=1)


if __name__ == '__main__':
    main()
