# AW27 Werewolf Curfew - final art build (2 Dec 2026, art agent).
# Cuts every painted sheet in art/gen/raw by connected components (never by straight grid lines), normalises alpha,
# lays the board out in code and writes game/assets/art/** + art/out/layout.json + proofs.
# Run from art/:  python tools/build.py [section ...]   sections: sym frame board bg fx logo bonus mascot store proof (default: all)
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from keylib import comps, take, trim  # noqa: E402

ART = os.path.dirname(HERE)
GAME = os.path.dirname(ART)
RAW = os.path.join(ART, 'gen', 'raw')
OUT = os.path.join(GAME, 'game', 'assets', 'art')
STORE = os.path.join(GAME, 'store')
PROOF = os.path.join(ART, 'out')
for d in (OUT, STORE, PROOF):
    os.makedirs(d, exist_ok=True)

# ---------------------------------------------------------------- layout (1280x720 design px)
CELL = 88
COLS, ROWS = 6, 5
GRID_W, GRID_H = COLS * CELL, ROWS * CELL                    # 528 x 440
GX = (1280 - GRID_W) // 2                                    # 376
PAD = 8                                                      # dark plank margin around the grid
FRAME_OPEN = (137, 276, 1394, 1280)                          # measured opening of t1b_kapi.png (x0,y0,x1,y1, image px)
INNER_W, INNER_H = GRID_W + 2 * PAD, GRID_H + 2 * PAD        # 544 x 456
FSX = INNER_W / (FRAME_OPEN[2] - FRAME_OPEN[0] + 1)          # game px per frame-image px (x)
FSY = INNER_H / (FRAME_OPEN[3] - FRAME_OPEN[1] + 1)          # (y)
SILL_SQUASH = 0.72                                           # the sill band below the opening is squashed vertically
INNER_X = GX - PAD                                           # 368
FRAME_X = INNER_X - FRAME_OPEN[0] * FSX
INNER_Y = round(FRAME_OPEN[1] * FSY, 2)                      # frame top at y=0
GY = INNER_Y + PAD
TEX = 1.5                                                    # board/frame/bg textures are 1.5x design px
BAR_TOP = 628                                                # AW v3 bar plate top (kit), for proofs only


def save(im, rel, q=90):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if p.endswith('.webp'):
        im.save(p, 'WEBP', quality=q, method=4)
    else:
        im.save(p)
    return p


def load(name):
    """Raw sheet -> RGBA with clean alpha: the model leaves object alpha at 250-254 and a faint 1-15 haze."""
    a = np.asarray(Image.open(os.path.join(RAW, name + '.png')).convert('RGBA')).copy()
    al = a[..., 3].astype(np.float32)
    a[..., 3] = (np.clip((al - 12) / (240 - 12), 0, 1) * 255).astype(np.uint8)
    a[..., :3][a[..., 3] == 0] = 0
    return Image.fromarray(a, 'RGBA')


def grid_cells(im, cols, rows, join=6, min_area=600):
    """Components of a grid sheet grouped by the cell their centroid falls in -> {index: [comp, ...]}."""
    cs, lab = comps(im, min_area=min_area, join=join, thr=40)
    cw, ch = im.width / cols, im.height / rows
    cells = {}
    for c in cs:
        k = int(c['cy'] // ch) * cols + int(c['cx'] // cw)
        cells.setdefault(k, []).append(c)
    return cells, lab


def cut(im, lab, items):
    sub, box = take(im, lab, items, pad=2)
    t, b2 = trim(sub)
    return t, (box[0] + b2[0], box[1] + b2[1])


def fit_canvas(im, size=256, fill=0.87, anchor='center'):
    """Object scaled so its long side is fill*size, centred on a square transparent canvas."""
    s = fill * size / max(im.size)
    r = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    cv = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    cv.alpha_composite(r, ((size - r.width) // 2, (size - r.height) // 2))
    return cv, s


def bbox_alpha(im, thr=40):
    a = np.asarray(im)[..., 3] > thr
    ys, xs = np.nonzero(a)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def on(im, color=(70, 76, 96)):
    bg = Image.new('RGBA', im.size, color + (255,))
    bg.alpha_composite(im)
    return bg.convert('RGB')


LAYOUT = {}

# ---------------------------------------------------------------- symbols
# id -> (sheet cell in semboller_v1 4x3, name). Value order from TASARIM (math may renumber; ids are art ids).
SYMS = {'L1': (0, '10'), 'L2': (1, 'J'), 'L3': (2, 'Q'), 'L4': (3, 'K'), 'L5': (4, 'A'),
        'H2': (5, 'hood'), 'H5': (6, 'wolfsbane'), 'H4': (7, 'torch'), 'H1': (8, 'bullet'), 'H3': (9, 'lamb'),
        'W': (10, 'wild'), 'S': (11, 'bonus')}
# s2_parcalar cells
PART = {'torch_handle': 0, 'torch_flame': 1, 'wild_base': 2, 'wild_paw': 3, 'bonus_base': 4, 'bonus_moon': 5,
        'lamb_head': 6, 'lamb_ear': 7, 'bullet_casing': 8, 'bullet_tip': 9, 'blossom': 10, 'gouge': 11}
FILL = 0.87
SYM_INFO = {}


def place(parts, cv=256, fill=FILL):
    """parts: [(name, img, x, y, z, mirror)] in a common local space (x,y = top-left). Returns per-part canvases + union fill."""
    x0 = min(p[2] for p in parts); y0 = min(p[3] for p in parts)
    x1 = max(p[2] + p[1].width for p in parts); y1 = max(p[3] + p[1].height for p in parts)
    s = fill * cv / max(x1 - x0, y1 - y0)
    ox = (cv - (x1 - x0) * s) / 2 - x0 * s
    oy = (cv - (y1 - y0) * s) / 2 - y0 * s
    out = {}
    full = Image.new('RGBA', (cv, cv), (0, 0, 0, 0))
    for name, img, x, y, z, mir in sorted(parts, key=lambda p: p[4]):
        r = img.transpose(Image.FLIP_LEFT_RIGHT) if mir else img
        r = r.resize((max(1, round(r.width * s)), max(1, round(r.height * s))), Image.LANCZOS)
        c = Image.new('RGBA', (cv, cv), (0, 0, 0, 0))
        px, py = round(ox + x * s), round(oy + y * s)
        c.alpha_composite(r, (px, py)) if px >= 0 and py >= 0 else c.paste(r, (px, py), r)
        out[name] = (c, (px, py, r.width, r.height), z)
        full.alpha_composite(c)
    return out, full, s


def build_sym():
    sheet = load('semboller_v1')
    cells, lab = grid_cells(sheet, 4, 3)
    ps = load('s2_parcalar')
    pcells, plab = grid_cells(ps, 4, 3)
    P = {k: cut(ps, plab, pcells[i])[0] for k, i in PART.items()}
    info = {}
    for sid, (ci, nm) in SYMS.items():
        img, _ = cut(sheet, lab, cells[ci])
        cv, s = fit_canvas(img, 256, FILL)
        info[sid] = {'name': nm, 'tex': f'sym/{sid}.webp', 'parts': {}}
        save(cv, f'sym/{sid}.webp')
    # --- part-built symbols (the built picture replaces the sheet picture so parts line up exactly)
    def ribbon_top(img, red=True):
        a = np.asarray(img).astype(int)
        r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
        m = (al > 200) & ((r > 150) & (r > g * 1.8) & (r > b * 1.8) if red else (r + g + b < 150))
        rows = m.mean(1)
        ys = np.nonzero(rows > 0.25)[0]
        return int(ys.min()) if len(ys) else int(img.height * 0.62)

    builds = {}
    # H4 torch: flame base sits in the ember head of the handle
    h, f = P['torch_handle'], P['torch_flame']
    hx = np.nonzero(np.asarray(h)[:24, :, 3].max(0) > 60)[0]; hcx = (hx.min() + hx.max()) / 2
    fx = np.nonzero(np.asarray(f)[-30:, :, 3].max(0) > 60)[0]; fcx = (fx.min() + fx.max()) / 2
    fs = 0.82
    f2 = f.resize((round(f.width * fs), round(f.height * fs)), Image.LANCZOS)
    builds['H4'] = [('handle', h, 0, 0, 1, False), ('flame', f2, hcx - fcx * fs, -f2.height + 0.16 * h.height, 2, False)]
    # W wild: paw bursts out of the amber hollow, wrist hidden under the ribbon edge
    wb, wp = P['wild_base'], P['wild_paw']
    rt = ribbon_top(wb, red=False)
    ps_ = 0.66 * wb.width / wp.width
    wp2 = wp.resize((round(wp.width * ps_), round(wp.height * ps_)), Image.LANCZOS)
    builds['W'] = [('medallion', wb, 0, 0, 1, False), ('paw', wp2, (wb.width - wp2.width) / 2, rt - wp2.height + 0.05 * wb.height, 2, False)]
    # S bonus: moon fills the empty blue centre above the red ribbon
    bb, bm = P['bonus_base'], P['bonus_moon']
    rt = ribbon_top(bb, red=True)
    d = min(0.60 * bb.width, rt - 0.06 * bb.height)
    bm2 = bm.resize((round(d), round(d * bm.height / bm.width)), Image.LANCZOS)
    builds['S'] = [('medallion', bb, 0, 0, 1, False), ('moon', bm2, (bb.width - bm2.width) / 2, rt - bm2.height + 0.04 * bb.height, 2, False)]
    # H3 lamb: two ears tucked behind the top corners of the woolly head
    lh, le = P['lamb_head'], P['lamb_ear']
    es = 0.62 * lh.height / le.height
    le2 = le.resize((round(le.width * es), round(le.height * es)), Image.LANCZOS)
    builds['H3'] = [('earL', trim(le2.transpose(Image.FLIP_LEFT_RIGHT).rotate(-72, expand=True, resample=Image.BICUBIC))[0], -0.20 * lh.width, 0.20 * lh.height, 0, False),
                    ('head', lh, 0, 0, 2, False),
                    ('earR', trim(le2.rotate(72, expand=True, resample=Image.BICUBIC))[0], 0.66 * lh.width, 0.20 * lh.height, 0, False)]
    # H1 bullet: silver tip seated in the open brass casing
    bc, bt = P['bullet_casing'], P['bullet_tip']
    ts = 0.97 * bc.width / bt.width
    bt2 = bt.resize((round(bt.width * ts), round(bt.height * ts)), Image.LANCZOS)
    builds['H1'] = [('casing', bc, 0, 0, 1, False), ('tip', bt2, (bc.width - bt2.width) / 2, -bt2.height + 0.13 * bc.height, 2, False)]
    for sid, parts in builds.items():
        out, full, s = place(parts)
        save(full, f'sym/{sid}.webp')
        for pn, (cvs, box, z) in out.items():
            save(cvs, f'sym/{sid}_{pn}.webp')
            # pivot: default bottom centre of the part's box, in 256-canvas px
            info[sid]['parts'][pn] = {'tex': f'sym/{sid}_{pn}.webp', 'box256': list(box), 'z': z}
    # pivots worth knowing
    info['H4']['parts']['flame']['pivot256'] = _bottom_centre(info['H4']['parts']['flame']['box256'])
    info['W']['parts']['paw']['pivot256'] = _bottom_centre(info['W']['parts']['paw']['box256'])
    info['S']['parts']['moon']['pivot256'] = _centre(info['S']['parts']['moon']['box256'])
    info['H1']['parts']['tip']['pivot256'] = _bottom_centre(info['H1']['parts']['tip']['box256'])
    for e in ('earL', 'earR'):
        b = info['H3']['parts'][e]['box256']
        info['H3']['parts'][e]['pivot256'] = [b[0] + b[2] * (0.90 if e == 'earL' else 0.10), b[1] + b[3] * 0.30]
    # aux sprites (fx parts): blossom for H5, claw gouge for H2 and the claw wild cells
    for nm, key in (('blossom', 'H5'), ('gouge', 'H2')):
        cvs, _ = fit_canvas(P[nm], 128 if nm == 'blossom' else 256, 0.92)
        save(cvs, f'sym/{key}_{nm}.webp')
        info[key]['parts'][nm] = {'tex': f'sym/{key}_{nm}.webp', 'aux': True}
    # fill measurement on the square cell (long side / cell) and coverage
    for sid in info:
        im = Image.open(os.path.join(OUT, 'sym', sid + '.webp'))
        x0, y0, x1, y1 = bbox_alpha(im)
        a = np.asarray(im)[..., 3] > 40
        info[sid]['fill_long'] = round(max(x1 - x0, y1 - y0) / 256, 3)
        info[sid]['coverage'] = round(float(a.mean()), 3)
    LAYOUT['symbols'] = {'canvas': 256, 'cell_game_px': CELL, 'sprite_scale_land': round(CELL / 256, 4), 'ids': info}
    SYM_INFO.update(info)


def _bottom_centre(b):
    return [round(b[0] + b[2] / 2, 1), round(b[1] + b[3], 1)]


def _centre(b):
    return [round(b[0] + b[2] / 2, 1), round(b[1] + b[3] / 2, 1)]


# ---------------------------------------------------------------- frame (door) and board planks
def build_frame():
    fr = load('t1b_kapi')
    W, H = fr.size
    y_sill = FRAME_OPEN[3] + 1
    top = fr.crop((0, 0, W, y_sill)).resize((round(W * FSX * TEX), round(y_sill * FSY * TEX)), Image.LANCZOS)
    sill = fr.crop((0, y_sill, W, H)).resize((round(W * FSX * TEX), round((H - y_sill) * FSY * SILL_SQUASH * TEX)), Image.LANCZOS)
    out = Image.new('RGBA', (top.width, top.height + sill.height), (0, 0, 0, 0))
    out.alpha_composite(top, (0, 0)); out.alpha_composite(sill, (0, top.height))
    save(out, 'board/frame.webp', 92)
    gw, gh = out.width / TEX, out.height / TEX
    # moon window (measured hole 683..853 x 56..231 in the frame image)
    wcx, wcy, wr = (683 + 853) / 2, (56 + 231) / 2, (853 - 683) / 2
    # splinter hole in the right post (1425..1476 x 591..693)
    hcx, hcy = (1425 + 1476) / 2, (591 + 693) / 2
    LAYOUT['frame'] = {
        'tex': 'board/frame.webp', 'x': round(FRAME_X, 2), 'y': 0, 'w': round(gw, 2), 'h': round(gh, 2),
        'note': 'front layer over symbols; the opening is transparent. Smashed top-right corner and post hole are painted.',
        'moon_window': {'cx': round(FRAME_X + wcx * FSX, 1), 'cy': round(wcy * FSY, 1), 'r': round(wr * (FSX + FSY) / 2, 1)},
        'post_hole': {'cx': round(FRAME_X + hcx * FSX, 1), 'cy': round(hcy * FSY, 1)},
        'corner_gap': [round(FRAME_X + 0.84 * W * FSX, 1), 0, round(FRAME_X + W * FSX, 1), round(0.22 * H * FSY, 1)],
        'height_pct_Y': round(gh / 720 * 100, 1), 'width_pct_G': round(gw / 1280 * 100, 1)}
    LAYOUT['grid'] = {'x': GX, 'y': round(GY, 2), 'cols': COLS, 'rows': ROWS, 'cell': CELL, 'w': GRID_W, 'h': GRID_H}


def build_board():
    """Dark flat oak door leaf behind the symbols: 6 planks, seams exactly on the column lines. Painted in code (noise grain)."""
    w, h = round(INNER_W * TEX), round(INNER_H * TEX)
    rng = np.random.default_rng(27)
    xs = np.arange(w)
    # vertical grain: per-column noise smoothed + slow waves
    g = ndi.gaussian_filter1d(rng.normal(0, 1, w), 1.2)
    grain = np.tile(g, (h, 1))
    wave = ndi.gaussian_filter(rng.normal(0, 1, (h // 8 + 1, w // 8 + 1)), 2.5)
    wave = np.asarray(Image.fromarray(((wave - wave.min()) / (np.ptp(wave) + 1e-6) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255.0
    base = np.array([20, 26, 38], np.float32)  # #141a26
    v = 1 + 0.10 * grain / (np.abs(grain).max()) + 0.18 * (wave - 0.5)
    img = base[None, None, :] * v[..., None]
    # seams on the column lines (relative to the leaf: PAD + k*CELL)
    for k in range(0, COLS + 1):
        sx = (PAD + k * CELL) * TEX
        d = np.abs(xs - sx)
        if 0 < k < COLS:
            img *= (1 - 0.55 * np.clip(1 - d / 2.2, 0, 1))[None, :, None]           # dark gap
            hl = np.clip(1 - np.abs(xs - (sx + 3.0)) / 1.6, 0, 1) * 0.35               # moonlit lip on the right plank edge
            img += (hl[None, :, None] * np.array([60, 72, 96]))
    # ambient occlusion along the frame edges
    yy = np.arange(h)[:, None]; xx = xs[None, :]
    edge = np.minimum(np.minimum(yy / (26 * TEX), (h - yy) / (20 * TEX)), np.minimum(xx / (14 * TEX), (w - xx) / (14 * TEX)))
    img *= (0.55 + 0.45 * np.clip(edge, 0, 1))[..., None]
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
    # iron nail heads: two per plank, top and bottom (outside the symbol rows, inside the pad)
    d = ImageDraw.Draw(out)
    for k in range(COLS):
        cx = (PAD + k * CELL + CELL / 2) * TEX
        for cy in (PAD * 0.5 * TEX + 2, h - PAD * 0.5 * TEX - 2):
            r = 3.2 * TEX
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(34, 38, 48, 255))
            d.ellipse([cx - r * 0.55, cy - r * 0.7, cx + r * 0.2, cy - r * 0.05], fill=(92, 104, 126, 255))
    save(out, 'board/planks.webp', 90)
    arr = np.asarray(out.convert('L')).astype(float)
    LAYOUT['planks'] = {'tex': 'board/planks.webp', 'x': INNER_X, 'y': round(INNER_Y, 2), 'w': INNER_W, 'h': INNER_H,
                        'mean_V': round(float(arr.mean()), 1), 'note': 'behind symbols; seams on column lines'}


# ---------------------------------------------------------------- background
def build_bg():
    far = Image.open(os.path.join(RAW, 'b1_uzak.png')).convert('RGB')
    far = Image.fromarray(np.clip(np.asarray(far).astype(np.float32) * 1.0, 0, 255).astype(np.uint8))   # slightly calmer; studio measure zemin/tahta >= 1.5
    land = far.resize((round(1280 * TEX), round(720 * TEX)), Image.LANCZOS)
    save(land, 'bg/far_land.webp', 86)
    # portrait 720x1280: centre crop of the far plate (houses stay on both sides), slightly softer
    cw = round(far.height * 720 / 1280)
    port = far.crop(((far.width - cw) // 2, 0, (far.width + cw) // 2, far.height)).resize((round(720 * TEX), round(1280 * TEX)), Image.LANCZOS)
    port = port.filter(ImageFilter.GaussianBlur(1.2))
    save(port, 'bg/far_port.webp', 84)
    props = load('b2_on')
    cs, lab = comps(props, min_area=800, join=8, thr=40)
    named = {}
    for c in cs:
        x0, y0, x1, y1 = c['box']
        cx, cy = c['cx'], c['cy']
        if cy < 520 and cx < 560: n = 'inn_sign'
        elif cy < 400 and cx < 1150: n = 'bracket'
        elif cx > 1180 and (y1 - y0) > 500: n = 'lantern'
        elif cy > 840: n = 'fog'
        elif cx < 800 and cy > 420: n = 'barricade'
        elif y0 < 500: n = 'cloud_a'
        else: n = 'cloud_b'
        named.setdefault(n, []).append(c)
    bginfo = {}
    for n, items in named.items():
        img, box = cut(props, lab, items)
        save(img, f'bg/{n}.webp', 88)
        bginfo[n] = {'tex': f'bg/{n}.webp', 'size_px': list(img.size)}
    # placement in design px (landscape); scale = design px per texture px
    P = bginfo
    def put(n, x, y, w, pivot=(0.5, 0.5), **kw):
        sz = P[n]['size_px']; s = w / sz[0]
        P[n].update({'x': x, 'y': y, 'w': round(w, 1), 'h': round(sz[1] * s, 1), 'pivot': list(pivot)}, **kw)
    put('bracket', 0, 150, 120, (0.0, 0.3))
    put('inn_sign', 70, 168, 170, (0.5, 0.03), motion='swing about the top rings, +-6 deg, period 4.5-6 s, lag on wind gusts')
    put('lantern', 1205, 655, 112, (0.5, 1.0), motion='glass glow breathes (add-blend glow sprite), no tex swap')
    put('barricade', 150, 640, 300, (0.5, 1.0), motion='static; under the bar left of the plate')
    put('cloud_a', 300, 70, 420, motion='drift right 6-8 px/s, wraps, parallax far')
    put('cloud_b', 980, 140, 360, motion='drift right 4-6 px/s, wraps, parallax far')
    put('fog', 640, 690, 1500, motion='slow horizontal sway +-40 px over 14 s, alpha 0.55-0.8; runs under the bar')
    LAYOUT['background'] = {'far_land': 'bg/far_land.webp', 'far_port': 'bg/far_port.webp',
                            'z_order': ['far', 'beam (fx)', 'cloud_a', 'cloud_b', 'bat (fx)', 'bracket', 'inn_sign', 'lantern', 'barricade', 'fog', 'mascot back parts (z < frame_z: shoulders, earL)', 'planks', 'symbols', 'moon phase', 'frame', 'mascot front parts', 'logo', 'bar (kit)'],
                            'props': P}


# ---------------------------------------------------------------- fx sheet + moon phases
FX_NAMES = ['moon_disc', 'bat_body', 'bat_wingL', 'bat_wingR', 'hole_rim', 'splinter_a', 'splinter_b', 'splinter_c',
            'bell', 'nail', 'slash_light', 'spark']


def build_fx():
    fx = load('f1_efekt')
    cells, lab = grid_cells(fx, 4, 3, join=6, min_area=300)
    info = {}
    for i, n in enumerate(FX_NAMES):
        img, _ = cut(fx, lab, cells[i])
        if n in ('slash_light', 'spark'):
            pass
        save(img, f'fx/{n}.webp', 90)
        info[n] = {'tex': f'fx/{n}.webp', 'size_px': list(img.size)}
    # bat pivots: wings hinge at the shoulder side of their texture
    info['bat_wingL']['pivot'] = [0.96, 0.35]; info['bat_wingR']['pivot'] = [0.04, 0.35]
    info['hole_rim']['note'] = 'front of the forearm root at frame.post_hole; centre is transparent'
    # moon phases for the window: lit part of the moon disc, terminator by an offset circle (code), 6 states
    moon, _ = cut(fx, lab, cells[0])
    m = moon.resize((256, 256), Image.LANCZOS)
    phases = {'p0_new': 'new', 'p1_crescent': 'cres', 'p2_half': 'half', 'p3_gibbous': 'gib', 'p4_full': 'full', 'p5_blood': 'full'}
    yy, xx = np.mgrid[0:256, 0:256]
    r = 124
    for k, kind in phases.items():
        a = np.asarray(m).astype(np.float32).copy()
        if kind == 'new':
            lit = np.zeros((256, 256), np.float32)
        elif kind == 'full':
            lit = np.ones((256, 256), np.float32)
        elif kind == 'half':
            lit = np.clip((xx - 128) / 2.0 + 0.5, 0, 1)
        elif kind == 'cres':          # waxing crescent: shadow disc shifted left by half a radius
            lit = np.clip((np.sqrt((xx - (128 - 0.5 * r)) ** 2 + (yy - 128) ** 2) - r) / 2.0 + 0.5, 0, 1)
        else:                          # waxing gibbous: right half + elliptic bulge into the left half
            e = 0.55 * r
            ell = ((xx - 128) / e) ** 2 + ((yy - 128) / r) ** 2
            lit = np.clip(np.maximum((xx - 128) / 2.0 + 0.5, (1 - ell) * 8), 0, 1)
        dark = 0.16
        rgb = a[..., :3] * (dark + (1 - dark) * lit[..., None])
        if k == 'p0_new':
            rgb = a[..., :3] * 0.14 + np.array([10, 14, 30]) * 0.5
        if k == 'p5_blood':
            g = a[..., :3].mean(-1, keepdims=True)
            rgb = np.concatenate([g * 1.25 + 30, g * 0.38, g * 0.30], -1)
        a[..., :3] = np.clip(rgb, 0, 255)
        save(Image.fromarray(a.astype(np.uint8), 'RGBA'), f'fx/moon_{k}.webp', 92)
    info['moon_phases'] = {k: f'fx/moon_{k}.webp' for k in phases}
    info['moon_phases']['note'] = 'behind frame.moon_window, diameter = 2.15*r; multiplier x1/x2/x5/x10/x25 = p0..p4; p5 blood moon x100 (Unhinged). Cross-fade 0.25 s + glow.'
    # code-drawn soft glows (add blend)
    for n, col in (('glow_silver', (200, 220, 255)), ('glow_amber', (255, 190, 90)), ('glow_red', (255, 70, 50))):
        g = np.zeros((128, 128, 4), np.uint8)
        d = np.sqrt((xx[:128, :128] - 64) ** 2 + (yy[:128, :128] - 64) ** 2) / 64
        al = np.clip(1 - d, 0, 1) ** 2
        g[..., :3] = col; g[..., 3] = (al * 255).astype(np.uint8)
        save(Image.fromarray(g, 'RGBA'), f'fx/{n}.webp', 90)
        info[n] = {'tex': f'fx/{n}.webp', 'blend': 'add'}
    # light beam: soft vertical wedge of moonlight (code)
    bw, bh = 256, 720
    yb, xb = np.mgrid[0:bh, 0:bw]
    half = 30 + (yb / bh) * 98
    al = np.clip(1 - np.abs(xb - 128) / half, 0, 1) ** 1.6 * (0.25 + 0.75 * (1 - yb / bh)) * 0.55
    beam = np.zeros((bh, bw, 4), np.uint8); beam[..., :3] = (190, 210, 255); beam[..., 3] = (al * 255).astype(np.uint8)
    save(Image.fromarray(beam, 'RGBA'), 'fx/beam.webp', 88)
    info['beam'] = {'tex': 'fx/beam.webp', 'blend': 'add', 'motion': 'two beams from the top centre sweep +-8 deg over 9-12 s, alpha breathes'}
    LAYOUT['fx'] = info


# ---------------------------------------------------------------- logo + bonus emblems
def build_logo():
    lg, _ = trim(load('t2_logo'))
    w = 1000
    big = lg.resize((w, round(lg.height * w / lg.width)), Image.LANCZOS)
    save(big, 'logo/logo.webp', 92)
    sm = lg.resize((512, round(lg.height * 512 / lg.width)), Image.LANCZOS)
    save(sm, 'logo/logo_512.webp', 90)
    gw = 0.20 * 1280
    LAYOUT['logo'] = {'tex': 'logo/logo.webp', 'x': 18, 'y': 16, 'w': round(gw, 1), 'h': round(gw * big.height / big.width, 1),
                      'port': {'cx': 360, 'y': 24, 'w': 400}, 'spelling': 'WEREWOLF / CURFEW (checked by eye)'}


BONUS_NAMES = ['howl', 'onebadnight', 'curfewbell', 'fullmoon', 'mysterymoon', 'unhinged']


def build_bonus():
    sh = load('n1_bonus')
    cells, lab = grid_cells(sh, 3, 2, join=6, min_area=2000)
    info = {}
    for i, n in enumerate(BONUS_NAMES):
        img, _ = cut(sh, lab, cells[i])
        cv, _ = fit_canvas(img, 384, 0.98)
        save(cv, f'bonus/{n}.webp', 90)
        info[n] = f'bonus/{n}.webp'
    info['note'] = 'round emblems without text, one per mode: howl=Ante (Howl), onebadnight=One Bad Night, curfewbell=Curfew Bell, fullmoon=Full Moon, mysterymoon=Mystery Moon card, unhinged=hidden Unhinged intro'
    LAYOUT['bonus'] = info


# ---------------------------------------------------------------- mascot (cut-out puppet)
# Sheet coordinates (m1_bas / m2_govde px). K = design px per sheet px.
K = 0.255
MPARTS_M1 = {'head': 3, 'jaw': 0, 'earL': 1, 'earR': 2, 'cap': 4, 'pompom': 5, 'lid': 6, 'pupil': 7, 'mane': 8}
# order of comps sorted by (row band, x) printed during the audit; resolved by centroid rules below
def _m1_name(c):
    x0, y0, x1, y1 = c['box']; cx, cy = c['cx'], c['cy']
    if x1 - x0 > 600 and y0 < 200: return 'head'
    if x1 - x0 > 600: return 'mane'
    if cy < 300 and cx < 1080: return 'jaw'
    if cy < 300 and cx < 1310: return 'earL'
    if cy < 330 and cx >= 1310: return 'earR'
    if (x1 - x0) > 300 and cy < 650: return 'cap'
    if cx > 1340 and cy < 600: return 'pompom'
    if (x1 - x0) < 60: return 'pupil'
    return 'lid'


def _m2_name(c):
    x0, y0, x1, y1 = c['box']
    if y0 < 200: return 'shoulders'
    if x0 < 300: return 'forearm'
    if x0 < 900: return 'hand'
    return 'hand_open'


# Rest pose in design px: world position of each part's pivot, pivot inside the texture (0..1), rest rotation (deg, +cw),
# z (one list for all mascot parts; frame sits between z 3 and 4), parent.
MREST = {
    #           pivot (0..1)     world xy        rot  z   parent      mirror
    'shoulders': ((0.50, 1.00), (968, 232), 0, 0, None),
    'earL':      ((0.50, 0.92), (912, 72), -14, 1, 'head'),
    'earR':      ((0.50, 0.92), (1004, 66), 16, 2, 'head'),
    'head':      ((0.56, 0.86), (972, 236), 8, 5, 'shoulders'),
    'jaw':       ((0.78, 0.12), (996, 162), -4, 6, 'head'),
    'pupil':     ((0.50, 0.50), (911, 108), 0, 7, 'head'),
    'lid':       ((0.50, 0.15), (911, 99), 0, 8, 'head'),
    'mane':      ((0.50, 0.40), (968, 230), 0, 9, 'shoulders'),
    'cap':       ((0.22, 0.62), (1006, 58), 12, 10, 'earR'),
    'pompom':    ((0.50, 0.10), (1062, 82), 0, 11, 'cap'),
    'forearm':   ((0.93, 0.50), (936, 296), -96, 12, None),
    'hand':      ((0.50, 0.08), (946, 440), 0, 13, 'forearm'),
    'hand_open': ((0.50, 0.90), (946, 440), 180, 13, 'forearm'),
    'hole_rim':  ((0.50, 0.50), (936, 296), 0, 14, None),
}
EYE = {}
FRAME_Z = 3.5   # frame drawn between shoulders/ears (behind) and head (front)
HEAD_GROUP = ('earL', 'earR', 'head', 'jaw', 'pupil', 'lid', 'mane', 'cap', 'pompom', 'shoulders')
HEAD_DELTA = (30, -22)
for _n in HEAD_GROUP:
    _pv, _w, _r, _z, _par = MREST[_n]
    MREST[_n] = (_pv, (_w[0] + HEAD_DELTA[0], _w[1] + HEAD_DELTA[1]), _r, _z, _par)


def mascot_textures():
    m1 = load('m1_bas'); cs, lab = comps(m1, min_area=600, join=6, thr=40)
    tex = {}
    for c in cs:
        n = _m1_name(c)
        tex[n] = cut(m1, lab, [c])[0]
    m2 = load('m2_govde'); cs2, lab2 = comps(m2, min_area=600, join=6, thr=40)
    for c in cs2:
        tex[_m2_name(c)] = cut(m2, lab2, [c])[0]
    fx = load('f1_efekt'); cells, flab = grid_cells(fx, 4, 3, join=6, min_area=300)
    tex['hole_rim'] = cut(fx, flab, cells[4])[0]
    return tex


SCALE = {'hole_rim': 0.16}   # design px per texture px for parts not on the mascot sheets


def draw_part(canvas, img, pivot, world, rot, s):
    """Paste img scaled by s, rotated by rot (deg, +cw) about its pivot, so that the pivot lands on world (design px * canvas scale)."""
    w, h = img.size
    r = img.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    px, py = pivot[0] * r.width, pivot[1] * r.height
    # rotate about pivot: expand on a canvas centred at the pivot
    R = int(math.hypot(r.width, r.height)) + 4
    big = Image.new('RGBA', (2 * R, 2 * R), (0, 0, 0, 0))
    big.alpha_composite(r, (int(R - px), int(R - py)))
    big = big.rotate(-rot, resample=Image.BICUBIC, center=(R, R))
    canvas.alpha_composite(big, (int(round(world[0] - R)), int(round(world[1] - R)))) if world[0] - R >= 0 and world[1] - R >= 0 else canvas.paste(big, (int(round(world[0] - R)), int(round(world[1] - R))), big)


def head_to_world(tex, lx, ly):
    """Head-texture px (sheet scale) -> design px at the head's rest transform."""
    pv, world, rot, _, _ = MREST['head']
    hw, hh = tex['head'].size
    dx, dy = (lx - pv[0] * hw) * K, (ly - pv[1] * hh) * K
    r = math.radians(rot)
    return (world[0] + dx * math.cos(r) - dy * math.sin(r), world[1] + dx * math.sin(r) + dy * math.cos(r))


def build_mascot(scale=TEX):
    tex = mascot_textures()
    # pupil and eyelid sit on the blank yellow eye of the head texture (found by colour)
    a = np.asarray(tex['head']).astype(int)
    yel = (a[..., 0] > 200) & (a[..., 1] > 170) & (a[..., 2] < 110) & (a[..., 3] > 200)
    lab_, n_ = ndi.label(yel)
    big = max(range(1, n_ + 1), key=lambda i: (lab_ == i).sum())
    ys, xs = np.nonzero(lab_ == big)
    ex, ey, eh = xs.mean(), ys.mean(), ys.max() - ys.min()
    for n, (lx, ly) in (('pupil', (ex, ey)), ('lid', (ex, ey - eh * 0.62))):
        pv, _, rot, z, par = MREST[n]
        MREST[n] = (pv, tuple(round(v, 1) for v in head_to_world(tex, lx, ly)), MREST['head'][2], z, par)
    EYE['center_head_px'] = [round(ex, 1), round(ey, 1)]; EYE['height_head_px'] = int(eh)
    parts = {}
    os.makedirs(os.path.join(OUT, 'maskot'), exist_ok=True)
    for n, img in tex.items():
        s = SCALE.get(n, K)
        # export at 1.5x design size (texture), keep exact pivots
        tw, th = round(img.width * s * TEX), round(img.height * s * TEX)
        save(img.resize((tw, th), Image.LANCZOS), f'maskot/{n}.webp', 92)
        pv, world, rot, z, parent = MREST[n]
        parts[n] = {'tex': f'maskot/{n}.webp', 'size': [round(tw / TEX, 1), round(th / TEX, 1)], 'pivot': list(pv),
                    'world': list(world), 'rot': rot, 'z': z, 'parent': parent}
    # parent-relative positions (pivot to parent pivot, in the parent's unrotated frame)
    for n, p in parts.items():
        par = p['parent']
        if par:
            pw = parts[par]['world']; pr = math.radians(parts[par]['rot'])
            dx, dy = p['world'][0] - pw[0], p['world'][1] - pw[1]
            p['x'] = round(dx * math.cos(-pr) - dy * math.sin(-pr), 1)
            p['y'] = round(dx * math.sin(-pr) + dy * math.cos(-pr), 1)
            p['rot_rel'] = round(p['rot'] - parts[par]['rot'], 1)
        else:
            p['x'], p['y'], p['rot_rel'] = p['world'][0], p['world'][1], p['rot']
    # shoulders: only ever seen through the smashed corner; cut away everything right of the frame edge (+6 px slack) at rest
    sp = parts['shoulders']; img = tex['shoulders']; s_ = K
    left_world = sp['world'][0] - sp['pivot'][0] * img.width * s_
    cut_x = int((973 + 6 - left_world) / s_)
    if 0 < cut_x < img.width:
        a = np.asarray(img).copy(); a[:, cut_x:, 3] = 0; tex['shoulders'] = Image.fromarray(a, 'RGBA')
        t2 = tex['shoulders'].resize((round(img.width * s_ * TEX), round(img.height * s_ * TEX)), Image.LANCZOS)
        save(t2, 'maskot/shoulders.webp', 92)
    parts['hand_open']['hide'] = True
    parts['lid']['hide'] = True
    parts['hand_open']['note'] = 'slash pose for the claw-wild lunge; cross-fade with hand over >= 4 frames while the arm moves'
    LAYOUT['mascot'] = {'units': 'design px (1280x720); size = drawn size; textures are 1.5x', 'frame_z': FRAME_Z,
                        'parts': parts, 'tex': tex}
    # parcalar.json next to the textures (Sahne.Kukla-style: x,y = pivot relative to the parent's pivot, z one list)
    rig = {'name': 'werewolf', 'units': 'design px (landscape 1280x720)', 'texture_scale': TEX, 'frame_z': FRAME_Z,
           'note': 'z < frame_z: drawn behind the door leaf/planks (seen only through the smashed corner). Joint roots run under the '
                   'covering edge: forearm root under hole_rim, hand wrist under the forearm fur tuft, head neck under mane, '
                   'ears/jaw under the skull fur, cap ring over the right ear. hand_open and lid are hidden at rest.',
           'parts': [dict(name=n, tex=p['tex'].split('/')[-1], parent=p['parent'], x=p['x'], y=p['y'], rot=p['rot_rel'],
                          size=p['size'], pivot=p['pivot'], z=p['z'], world=p['world'], world_rot=p['rot'],
                          **({'hide': True} if p.get('hide') else {}), **({'note': p['note']} if p.get('note') else {}))
                     for n, p in sorted(parts.items(), key=lambda kv: kv[1]['z'])],
           'springs': {'earL': 'stiffness 120, damping 7, max 18', 'earR': 'stiffness 120, damping 7, max 18',
                       'cap': 'stiffness 70, damping 5, max 22 (lags the head)', 'pompom': 'stiffness 50, damping 4, max 30',
                       'mane': 'stiffness 160, damping 9, max 4'},
           'arcs': {'head': [-22, 18], 'jaw': [-4, 22], 'forearm': [-60, 25], 'hand': [-35, 35], 'earL': [-30, 25], 'earR': [-25, 30]}}
    json.dump(rig, open(os.path.join(OUT, 'maskot', 'parcalar.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
    # full-size assembled preview on a contrast background (all visible parts, frame left out on purpose)
    S = TEX
    cv = Image.new('RGBA', (round(1280 * S), round(720 * S)), (0, 0, 0, 0))
    compose_mascot(cv, tex, parts, S)
    x0, y0, x1, y1 = bbox_alpha(cv, 20)
    crop = cv.crop((max(0, x0 - 20), max(0, y0 - 20), x1 + 20, y1 + 20))
    bg = Image.new('RGBA', crop.size, (232, 120, 168, 255)); bg.alpha_composite(crop)
    bg.convert('RGB').save(os.path.join(ART, 'maskot-birlesik.png'))
    return tex, parts


def compose_mascot(canvas, tex, parts, scale=1.0, front=True, back=True, only=None):
    for n, p in sorted(parts.items(), key=lambda kv: kv[1]['z']):
        if p.get('hide'):
            continue
        if only and n not in only:
            continue
        if (p['z'] < FRAME_Z and not back) or (p['z'] > FRAME_Z and not front):
            continue
        s = SCALE.get(n, K) * scale
        draw_part(canvas, tex[n], p['pivot'], (p['world'][0] * scale, p['world'][1] * scale), p['rot'], s)


# ---------------------------------------------------------------- full-scene proof
def compose_scene(scale=1.0, bar=True, mascot=True, symbols=True):
    W, H = round(1280 * scale), round(720 * scale)
    cv = Image.open(os.path.join(OUT, 'bg/far_land.webp')).convert('RGBA').resize((W, H), Image.LANCZOS)
    bg = LAYOUT['background']['props']

    def put(n, rot=0):
        p = bg[n]
        img = Image.open(os.path.join(OUT, p['tex'])).convert('RGBA')
        s = p['w'] / img.width * scale
        draw_part(cv, img, p['pivot'], (p['x'] * scale, p['y'] * scale), rot, s)
    for n in ('cloud_a', 'cloud_b', 'bracket', 'inn_sign', 'lantern', 'barricade', 'fog'):
        put(n)
    tex = parts = None
    if mascot:   # back parts (shoulders, left ear) sit behind the door leaf: only the smashed corner shows them
        tex, parts = LAYOUT['mascot']['tex'], LAYOUT['mascot']['parts']
        compose_mascot(cv, tex, parts, scale, front=False)
    pl = LAYOUT['planks']
    img = Image.open(os.path.join(OUT, pl['tex'])).convert('RGBA').resize((round(pl['w'] * scale), round(pl['h'] * scale)), Image.LANCZOS)
    cv.alpha_composite(img, (round(pl['x'] * scale), round(pl['y'] * scale)))
    if symbols:
        order = ['L5', 'H2', 'L1', 'H4', 'L4', 'L2', 'H5', 'L3', 'W', 'L2', 'H1', 'L1', 'L4', 'H3', 'L5', 'S', 'L3', 'H2',
                 'H4', 'L2', 'H1', 'L4', 'L5', 'H5', 'L1', 'S', 'L3', 'H3', 'L2', 'L5']
        g = LAYOUT['grid']
        for i, sid in enumerate(order):
            r, c = divmod(i, COLS)
            im = Image.open(os.path.join(OUT, f'sym/{sid}.webp')).convert('RGBA').resize((round(CELL * scale),) * 2, Image.LANCZOS)
            cv.alpha_composite(im, (round((g['x'] + c * CELL) * scale), round((g['y'] + r * CELL) * scale)))
    # moon (half) behind the window
    mw = LAYOUT['frame']['moon_window']
    moon = Image.open(os.path.join(OUT, 'fx/moon_p2_half.webp')).convert('RGBA')
    d = round(2.15 * mw['r'] * scale)
    cv.alpha_composite(moon.resize((d, d), Image.LANCZOS), (round(mw['cx'] * scale - d / 2), round(mw['cy'] * scale - d / 2)))
    fr = LAYOUT['frame']
    img = Image.open(os.path.join(OUT, fr['tex'])).convert('RGBA').resize((round(fr['w'] * scale), round(fr['h'] * scale)), Image.LANCZOS)
    cv.alpha_composite(img, (round(fr['x'] * scale), 0))
    if mascot:
        compose_mascot(cv, tex, parts, scale, back=False)
    lg = LAYOUT['logo']
    img = Image.open(os.path.join(OUT, lg['tex'])).convert('RGBA').resize((round(lg['w'] * scale), round(lg['h'] * scale)), Image.LANCZOS)
    cv.alpha_composite(img, (round(lg['x'] * scale), round(lg['y'] * scale)))
    if bar:
        d = ImageDraw.Draw(cv)
        d.rectangle([232 * scale, BAR_TOP * scale, 1048 * scale, 708 * scale], fill=(28, 27, 32, 235), outline=(90, 90, 100, 255))
        d.ellipse([(1048 - 112) * scale, (668 - 56) * scale, 1048 * scale, (668 + 56) * scale], fill=(40, 38, 46, 255), outline=(120, 120, 130, 255))
    return cv


def build_port():
    """Portrait 720x1280 proposal: the whole board group (door + werewolf) scaled to fit the width, logo on top."""
    full = compose_scene(2.0, bar=False)            # render at 2x, cut the group out of a transparent re-render
    grp = Image.new('RGBA', (2560, 1440), (0, 0, 0, 0))
    tex, parts = LAYOUT['mascot']['tex'], LAYOUT['mascot']['parts']
    compose_mascot(grp, tex, parts, 2.0, front=False)
    pl = LAYOUT['planks']
    grp.alpha_composite(Image.open(os.path.join(OUT, pl['tex'])).convert('RGBA').resize((round(pl['w'] * 2), round(pl['h'] * 2)), Image.LANCZOS), (round(pl['x'] * 2), round(pl['y'] * 2)))
    sym = full.crop((round(LAYOUT['grid']['x'] * 2), round(LAYOUT['grid']['y'] * 2), round((LAYOUT['grid']['x'] + GRID_W) * 2), round((LAYOUT['grid']['y'] + GRID_H) * 2)))
    grp.alpha_composite(sym, (round(LAYOUT['grid']['x'] * 2), round(LAYOUT['grid']['y'] * 2)))
    mw = LAYOUT['frame']['moon_window']; d = round(2.15 * mw['r'] * 2)
    grp.alpha_composite(Image.open(os.path.join(OUT, 'fx/moon_p2_half.webp')).convert('RGBA').resize((d, d), Image.LANCZOS), (round(mw['cx'] * 2 - d / 2), round(mw['cy'] * 2 - d / 2)))
    fr = LAYOUT['frame']
    grp.alpha_composite(Image.open(os.path.join(OUT, fr['tex'])).convert('RGBA').resize((round(fr['w'] * 2), round(fr['h'] * 2)), Image.LANCZOS), (round(fr['x'] * 2), 0))
    compose_mascot(grp, tex, parts, 2.0, back=False)
    x0, y0, x1, y1 = bbox_alpha(grp, 20)
    gw = (x1 - x0) / 2; s = 704 / gw
    g = grp.crop((x0, y0, x1, y1)).resize((round((x1 - x0) / 2 * s), round((y1 - y0) / 2 * s)), Image.LANCZOS)
    cv = Image.open(os.path.join(OUT, 'bg/far_port.webp')).convert('RGBA').resize((720, 1280), Image.LANCZOS)
    top = 330
    cv.alpha_composite(g, (8, top))
    lg = Image.open(os.path.join(OUT, LAYOUT['logo']['tex'])).convert('RGBA')
    lw = 400; lgr = lg.resize((lw, round(lg.height * lw / lg.width)), Image.LANCZOS)
    cv.alpha_composite(lgr, ((720 - lw) // 2, 40))
    dr = ImageDraw.Draw(cv)
    dr.rectangle([20, 1080, 700, 1250], fill=(28, 27, 32, 235), outline=(90, 90, 100, 255))
    cv.convert('RGB').save(os.path.join(PROOF, 'sahne_port.png'))
    LAYOUT['port'] = {'design': [720, 1280], 'group_box_land': [x0 / 2, y0 / 2, x1 / 2, y1 / 2], 'group_scale': round(s, 4),
                      'group_xy': [8, top], 'cell': round(CELL * s, 1), 'logo': {'x': 160, 'y': 40, 'w': lw},
                      'bar_zone': [20, 1080, 700, 1250], 'bg': 'bg/far_port.webp',
                      'note': 'proposal: the landscape board group (planks, symbols, moon, frame, werewolf) uniformly scaled; integration decides'}


def build_proof():
    build_port()
    land = compose_scene(1.0, bar=True)
    land.convert('RGB').save(os.path.join(PROOF, 'sahne_land.png'))
    compose_scene(1.0, bar=False).convert('RGB').save(os.path.join(PROOF, 'sahne_land_nobar.png'))
    # measurements
    fr = LAYOUT['frame']
    meas = {'frame_box': [fr['x'], 0, round(fr['x'] + fr['w'], 1), fr['h']],
            'frame_height_pct_Y': fr['height_pct_Y'], 'frame_width_pct_G': fr['width_pct_G'],
            'frame_bottom_px': fr['h'], 'bar_top_px': BAR_TOP, 'frame_enters_bar': fr['h'] > BAR_TOP,
            'grid': LAYOUT['grid'], 'symbol_fill_long': {k: v['fill_long'] for k, v in SYM_INFO.items()},
            'symbol_fill_median': float(np.median([v['fill_long'] for v in SYM_INFO.values()]))}
    # brightness: background vs plank surface
    a = np.asarray(compose_scene(1.0, bar=False, mascot=False, symbols=False).convert('HSV')).astype(float)[..., 2]
    g = LAYOUT['grid']
    plank_v = a[int(g['y']):int(g['y'] + g['h']), int(g['x']):int(g['x'] + g['w'])].mean()
    bgv = np.concatenate([a[:, :250].ravel(), a[:, 1040:].ravel()]).mean()
    meas['bg_V'] = round(bgv, 1); meas['plank_V'] = round(plank_v, 1); meas['bg_over_board'] = round(bgv / plank_v, 2)
    LAYOUT['olcum'] = meas
    return land


def build_store():
    """Store layers: bright backgrounds, transparent foregrounds on 3:4 (1224x1632) and 16:9 canvases."""
    k5 = Image.open(os.path.join(RAW, 'k5_bg34.png')).convert('RGB').resize((1224, 1632), Image.LANCZOS)
    k5.save(os.path.join(STORE, 'bg-3x4.png'))
    k6 = Image.open(os.path.join(RAW, 'k6_bg169.png')).convert('RGB').resize((1920, 1080), Image.LANCZOS)
    k6.save(os.path.join(STORE, 'bg-16x9.png'))
    for src, dst, size in (('k3_fg34', 'fg-3x4.png', (1224, 1632)), ('k4_fg169', 'fg-16x9.png', (1920, 1080))):
        im = load(src)
        # remove stray haze specks: keep components that touch the main figure (splinters are kept if big enough)
        im = im.resize(size, Image.LANCZOS)
        im.save(os.path.join(STORE, dst))
    info = {}
    for n in ('bg-3x4.png', 'bg-16x9.png', 'fg-3x4.png', 'fg-16x9.png'):
        im = Image.open(os.path.join(STORE, n)); info[n] = list(im.size)
    fg = np.asarray(Image.open(os.path.join(STORE, 'fg-3x4.png')))[..., 3] > 40
    ys, xs = np.nonzero(fg)
    info['fg-3x4 box'] = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
    for n in ('bg-3x4.png', 'bg-16x9.png'):
        a = np.asarray(Image.open(os.path.join(STORE, n)).convert('HSV')).astype(float)[..., 2]
        e = np.concatenate([a[:20].ravel(), a[-20:].ravel(), a[:, :20].ravel(), a[:, -20:].ravel()])
        info[n + ' V mean/edge'] = [round(a.mean(), 1), round(e.mean(), 1)]
    LAYOUT['store'] = info


def main():
    secs = sys.argv[1:] or ['sym', 'frame', 'board', 'bg', 'fx', 'logo', 'bonus', 'mascot', 'store', 'proof']
    if 'sym' in secs: build_sym()
    else:
        _reload_syminfo()
    build_frame(); build_board()
    if 'bg' in secs: build_bg()
    if 'fx' in secs: build_fx()
    build_logo_layout_only = 'logo' not in secs
    if not build_logo_layout_only: build_logo()
    if 'bonus' in secs: build_bonus()
    if 'mascot' in secs or 'proof' in secs: build_mascot()
    if 'store' in secs: build_store()
    if 'proof' in secs:
        if 'bg' not in secs: build_bg()
        if 'logo' not in secs: build_logo()
        if 'fx' not in secs: build_fx()
        build_proof()
    lay = {k: v for k, v in LAYOUT.items()}
    if 'mascot' in lay:
        lay['mascot'] = {k: v for k, v in lay['mascot'].items() if k != 'tex'}
    old = {}
    p = os.path.join(PROOF, 'layout.json')
    if os.path.exists(p):
        old = json.load(open(p, encoding='utf8'))
    old.update(lay)
    json.dump(old, open(p, 'w', encoding='utf8'), indent=1, ensure_ascii=False, default=float)
    print('ok', ', '.join(lay.keys()))


def _reload_syminfo():
    p = os.path.join(PROOF, 'layout.json')
    if os.path.exists(p):
        d = json.load(open(p, encoding='utf8'))
        if 'symbols' in d:
            SYM_INFO.update(d['symbols']['ids']); LAYOUT['symbols'] = d['symbols']


if __name__ == '__main__':
    main()
