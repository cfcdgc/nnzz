"""Jaguar Heartbreak scene art: pyramid frame (+ flat variant for Night of the Jaguar), sun disc rings, background layers,
props, effects, logo and bonus emblems -> game/assets/art/ and art/sahne.json (design px, 1280x720 landscape).

  python art/build_sahne.py

Texture scale: stored pixels = design px * TS (1.5) unless noted; the json gives design sizes.
"""
import json, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
import cutlib as C

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw')
OUT = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets', 'art'))
TS = 1.5
W, H = 1280, 720
CELL = 74
REELS = [5, 6, 7, 7, 6, 5]
BAR_TOP = 633                     # kit bar zone starts here (bottom 12%)
PANEL_BOT = 612                   # inner bottom of the reel panel (rim + base end on ~632)
DISC_C = (640, 96)                # sun disc centre (design px)
DISC_D = 285                      # disc diameter with its rays (design px); the gold outer rim is ~0.787 of the radius
DISC_RIM = DISC_D / 2 * 0.787

meta = {'birim': 'design px, 1280x720 landscape; texScale = stored px / design px', 'cell': CELL, 'reels': REELS}


def save(im, rel, q=90):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if rel.endswith('.webp'):
        im.save(p, 'WEBP', quality=q, method=6)
    else:
        im.save(p, optimize=True)
    return rel


def img(name):
    return Image.open(os.path.join(RAW, name + '.png')).convert('RGBA')


# ---------------------------------------------------------------- pyramid frame
# measured on raw/piramit_v2.png (1536x864): inner panel edges (inside the gold rim)
P_X0, P_X1 = 432, 1104            # 6 columns of 112 px
P_TOP = [368, 270, 175]           # inner top of the outer, middle and summit columns
P_BOT = 755
BAND = (470, 580)                 # one full terrace course on both flanks: duplicated so cells stay square without stretching carvings


def pyramid():
    src = img('piramit_v2')
    s = CELL / ((P_X1 - P_X0) / 6)                    # sheet px -> design px (horizontal)
    a = np.asarray(src)
    # 1) duplicate one stone course inside the lower segment
    band = a[BAND[0]:BAND[1]]
    a2 = np.concatenate([a[:BAND[1]], band, a[BAND[1]:]], 0)
    ins = BAND[1] - BAND[0]
    bot = P_BOT + ins
    # 2) piecewise vertical map (sheet rows -> design rows) so the stepped tops land on whole cells
    #    key rows: summit top of the image 0, mid top, cols 2/5 top, cols 1/6 top, panel bottom, image bottom
    keys_src = [0, P_TOP[2], P_TOP[1], P_TOP[0], bot, a2.shape[0]]
    mid_top = PANEL_BOT - 7 * CELL
    keys_dst = [None, mid_top, mid_top + CELL, mid_top + 2 * CELL, PANEL_BOT, None]
    k_top = CELL / (P_TOP[1] - P_TOP[2])               # vertical factor of the summit segment, reused above it
    keys_dst[0] = mid_top - P_TOP[2] * k_top * 1.0
    keys_dst[-1] = PANEL_BOT + (a2.shape[0] - bot) * s
    Hd = int(round((keys_dst[-1] - keys_dst[0]) * TS))
    Wd = int(round(a2.shape[1] * s * TS))
    # resample rows: for each output row find the source row
    out_rows = np.arange(Hd) / TS + keys_dst[0]
    src_rows = np.interp(out_rows, keys_dst, keys_src)
    im2 = Image.fromarray(a2, 'RGBA').resize((Wd, a2.shape[0]), Image.LANCZOS)
    b = np.asarray(im2).astype(np.float32)
    r0 = np.clip(np.floor(src_rows).astype(int), 0, b.shape[0] - 1)
    r1 = np.clip(r0 + 1, 0, b.shape[0] - 1)
    t = (src_rows - r0)[:, None, None]
    # vertical down-sampling by the local factor: blur rows lightly first (factor is ~0.75..0.9)
    bb = ndi.gaussian_filter1d(b, 0.6, axis=0)
    c = bb[r0] * (1 - t) + bb[r1] * t
    frame = Image.fromarray(c.clip(0, 255).astype(np.uint8), 'RGBA')
    y_top = keys_dst[0]
    # 3) widen to the full screen: tile the outermost 120 sheet-px stone strip outward on both sides
    need = int(round(W * TS))
    if frame.width < need:
        ext = (need - frame.width + 1) // 2
        sw = int(round(120 * s * TS))
        L = frame.crop((int(16 * s * TS), 0, int(16 * s * TS) + sw, frame.height))
        R = frame.crop((frame.width - int(16 * s * TS) - sw, 0, frame.width - int(16 * s * TS), frame.height))
        wide = Image.new('RGBA', (frame.width + 2 * ext, frame.height))
        x = ext
        while x > 0:
            x -= sw
            wide.alpha_composite(L, (max(x, 0), 0), (max(0, -x), 0))
        x = ext + frame.width
        while x < wide.width:
            wide.alpha_composite(R, (x, 0))
            x += sw
        wide.alpha_composite(frame, (ext, 0))
        frame = wide
    x_shift_sheet = None
    # place: panel centred on x = 640
    panel_x0_tex = (P_X0 * s * TS) + (frame.width - Wd) / 2
    dx = int(round(640 * TS - (panel_x0_tex + 3 * CELL * TS)))
    full = Image.new('RGBA', (need, frame.height))
    full.alpha_composite(frame, (dx, 0)) if dx >= 0 else full.alpha_composite(frame.crop((-dx, 0, -dx + need, frame.height)))
    # cut away anything below the bar line
    fa = np.asarray(full).copy()
    cut = int(round((BAR_TOP - y_top) * TS))
    fa[cut:, :, 3] = 0
    full = Image.fromarray(fa, 'RGBA')
    bbox = full.getbbox()
    full = full.crop((0, 0, need, bbox[3]))
    # open the summit for the sun disc: inside the disc circle, everything above the column tops (minus the gold rim) goes,
    # so the disc reads as a big half-sun behind the stepped board (sef K2 condition 4: at least half of it on screen)
    fa = np.asarray(full).copy()
    x0d = 640 - 3 * CELL
    tops_ = [PANEL_BOT - n * CELL for n in REELS]
    yy, xx = np.mgrid[0:fa.shape[0], 0:fa.shape[1]]
    dx, dy = xx / TS - DISC_C[0], (yy / TS + y_top) - DISC_C[1]
    inside = dx * dx + dy * dy <= (DISC_RIM + 4) ** 2
    col = np.clip(((xx / TS - x0d) // CELL).astype(int), -1, 6)
    top_at = np.full(fa.shape[:2], 1e9)
    for i in range(6):
        top_at[col == i] = tops_[i]
    clear = inside & ((yy / TS + y_top) < top_at - 7)
    soft = ndi.gaussian_filter(clear.astype(np.float32), 1.5)
    fa[..., 3] = (fa[..., 3] * (1 - soft)).astype(np.uint8)
    full = Image.fromarray(fa, 'RGBA')
    x0 = 640 - 3 * CELL
    cols = [x0 + i * CELL for i in range(7)]
    tops = [PANEL_BOT - n * CELL for n in REELS]
    geo = dict(x=0, y=round(y_top, 1), w=W, h=round(full.height / TS, 1), panel_x=cols, panel_bottom=PANEL_BOT, column_tops=tops,
               note='frame sprite top-left at (x, y); the dark panel is empty, cells are CELL x CELL squares on panel_bottom')
    return full, geo


def flat_variant(frame, geo):
    """Night of the Jaguar: every reel 7 cells. The stone blocks above the shorter columns become separate sprites (they sink away),
    the hole is painted as dark panel + grooves + a continuous gold rim line on top."""
    fa = np.asarray(frame).astype(np.float32)
    y0 = geo['y']
    top7 = PANEL_BOT - 7 * CELL
    panel_rgb = np.array([15, 22, 18], np.float32)
    blocks = {}
    flat = fa.copy()
    for i, n in enumerate(REELS):
        if n == 7:
            continue
        x0, x1 = geo['panel_x'][i], geo['panel_x'][i + 1]
        ya, yb = top7, PANEL_BOT - n * CELL                   # area that turns into cells
        # include the rim a few px around the old top edge so the block takes its gold line with it
        tx0, tx1 = int((x0 - 4) * TS), int((x1 + 4) * TS)
        ty0, ty1 = int((ya - y0) * TS), int((yb - y0 + 7) * TS)
        blocks[i] = (Image.fromarray(fa[ty0:ty1, tx0:tx1].clip(0, 255).astype(np.uint8), 'RGBA'), [x0 - 4, ya, x1 - x0 + 8, yb + 7 - ya])
        hx0, hx1 = int(x0 * TS), int(x1 * TS)
        hy0, hy1 = int((ya - y0) * TS), int((yb - y0 + 7) * TS)
        flat[hy0:hy1, hx0:hx1, :3] = panel_rgb
        flat[hy0:hy1, hx0:hx1, 3] = 255
    # grooves between columns + gold rim line along the new flat top
    for i in range(1, 6):
        gx = int(geo['panel_x'][i] * TS)
        flat[int((top7 - y0) * TS):int((PANEL_BOT - y0) * TS), gx - 1:gx + 1, :3] = [34, 46, 40]
    ry = int((top7 - y0) * TS)
    flat[ry - 3:ry, int(geo['panel_x'][0] * TS) - 6:int(geo['panel_x'][6] * TS) + 6, :3] = [214, 170, 60]
    flat[ry - 3:ry, int(geo['panel_x'][0] * TS) - 6:int(geo['panel_x'][6] * TS) + 6, 3] = 255
    return Image.fromarray(flat.clip(0, 255).astype(np.uint8), 'RGBA'), blocks


# ---------------------------------------------------------------- sun disc: 5 rings by radial remap
def disc():
    src = img('disk_v1')
    halves = [src.crop((0, 0, src.width // 2, src.height)), src.crop((src.width // 2, 0, src.width, src.height))]
    outs = []
    for k, h in enumerate(halves):
        a = np.asarray(h).astype(np.float32)
        al = a[..., 3]
        ys, xs = np.nonzero(al > 128)
        cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2
        R_out = (min(ys.max() - ys.min(), xs.max() - xs.min())) / 2
        # radial profile of "gold" (yellow, bright) along many angles, inside the ray tips
        ang = np.linspace(0, 2 * np.pi, 720, endpoint=False)
        rr = np.arange(0, R_out)
        X = cx + np.cos(ang)[:, None] * rr[None]
        Y = cy + np.sin(ang)[:, None] * rr[None]
        samp = a[np.clip(Y.round().astype(int), 0, a.shape[0] - 1), np.clip(X.round().astype(int), 0, a.shape[1] - 1)]
        r_, g_, b_ = samp[..., 0], samp[..., 1], samp[..., 2]
        gold = ((r_ > 150) & (g_ > 105) & (b_ < 0.7 * g_) & (r_ - b_ > 70)).mean(0)
        outs.append(dict(a=a, cx=cx, cy=cy, R=R_out, gold=gold))
    # gold rim radii from the UNLIT disc (rings are black there, rims clearly gold)
    g = outs[0]['gold']
    peaks = [i for i in range(3, len(g) - 3) if g[i] == max(g[i - 3:i + 4]) and g[i] > 0.45]
    merged = []
    for p in peaks:
        if merged and p - merged[-1] < 8:
            continue
        merged.append(p)
    merged = [m for m in merged if m > 0.08 * outs[0]['R']]     # drop rims inside the central boss face
    print('  disc gold radii (unlit)', merged, 'R', round(outs[0]['R']))
    return outs, merged


def disc_remap(outs, radii):
    """Target: boss + 5 equal bands up to the outer rim. Source bands come from the painted rims (4 bands); the outermost
    source band is used twice (its texture is the most even)."""
    boss, rims = radii[0], radii[1:]
    # source band edges: [boss .. rims...]; take the last rim as the outer rim (ray base)
    src_edges = [boss] + rims
    outer = src_edges[-1]
    tgt_edges = list(np.linspace(boss, outer, 6))
    nsrc = len(src_edges) - 1
    pick = [0, 1, 2, max(0, nsrc - 1), max(0, nsrc - 1)][:5] if nsrc >= 4 else [min(i, nsrc - 1) for i in range(5)]
    if nsrc >= 4:
        pick = [0, 1, 2, 3, 3]
    print('  disc source bands', nsrc, 'pick', pick)
    res = []
    for o in outs:
        a, cx, cy = o['a'], o['cx'], o['cy']
        S = int(round(2 * outs[0]['R'] + 8))
        yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
        dx, dy = xx - S / 2, yy - S / 2
        r = np.sqrt(dx * dx + dy * dy)
        th = np.arctan2(dy, dx)
        rs = r.copy()
        for i in range(5):
            t0, t1 = tgt_edges[i], tgt_edges[i + 1]
            s0, s1 = src_edges[pick[i]], src_edges[pick[i] + 1]
            m = (r >= t0) & (r < t1)
            rs[m] = s0 + (r[m] - t0) * (s1 - s0) / (t1 - t0)
        sx, sy = cx + np.cos(th) * rs, cy + np.sin(th) * rs
        out = np.zeros((S, S, 4), np.float32)
        for ch in range(4):
            out[..., ch] = ndi.map_coordinates(a[..., ch], [sy, sx], order=1, mode='constant')
        res.append(out)
    return res, tgt_edges


def disc_layers():
    outs, radii = disc()
    (unlit, lit), edges = disc_remap(outs, radii)
    S = unlit.shape[0]
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    r = np.sqrt((xx - S / 2) ** 2 + (yy - S / 2) ** 2)
    files = {}
    base = Image.fromarray(unlit.clip(0, 255).astype(np.uint8), 'RGBA')
    files['disk/disk_kapali'] = base
    rings = []
    for i in range(5):
        # ring i = 0 innermost .. 4 outermost; the lit band between its rims, the rims themselves stay on the base
        m = ((r >= edges[i] + 2) & (r < edges[i + 1] - 2)).astype(np.float32)
        m = ndi.gaussian_filter(m, 1.0)
        L = lit.copy()
        L[..., 3] = L[..., 3] * m
        bb = Image.fromarray(L.clip(0, 255).astype(np.uint8), 'RGBA')
        bbox = bb.getbbox()
        files[f'disk/halka{i + 1}'] = bb.crop(bbox)
        rings.append(dict(tex=f'disk/halka{i + 1}', inner=round(edges[i], 1), outer=round(edges[i + 1], 1), bbox=list(bbox)))
    # rays + boss alone (they flare when a ring lights)
    lit_full = Image.fromarray(lit.clip(0, 255).astype(np.uint8), 'RGBA')
    m = ((r >= edges[5] - 1)).astype(np.float32)
    L = lit.copy(); L[..., 3] *= m
    files['disk/isinlar'] = Image.fromarray(L.clip(0, 255).astype(np.uint8), 'RGBA')
    m = (r < edges[0] + 1).astype(np.float32)
    L = lit.copy(); L[..., 3] *= m
    bb = Image.fromarray(L.clip(0, 255).astype(np.uint8), 'RGBA')
    files['disk/gobek'] = bb.crop(bb.getbbox())
    files['disk/disk_acik'] = lit_full
    return files, dict(size_src=S, rings=rings, center_src=[S / 2, S / 2])


# ---------------------------------------------------------------- background plate
def background():
    bg = img('arkaplan_v2').convert('RGB')
    # cover the design screen at 1.5x; the plate is 16:9 already
    big = bg.resize((int(W * TS), int(H * TS)), Image.LANCZOS)
    a = np.asarray(big).astype(np.float32)
    # calm the plaza under the bar: soft darkening ramp over the bottom 14%
    y0 = int(H * TS * 0.84)
    g = np.ones(a.shape[0], np.float32)
    g[y0:] = np.linspace(1.0, 0.72, a.shape[0] - y0)
    a *= g[:, None, None]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGB')

# ---------------------------------------------------------------- Feathered Serpent (bonus actor)
# raw/yilan_v1.png (1024x1536): body (left), head (upper right), lower jaw (lower right); cut by connected parts
Y_K = 7 * CELL / 1516          # raw px -> design px: the coiled body is exactly one 7-cell reel tall
Y_NECK_BODY = (190, 20)        # rounded neck stub on top of the body (body-crop px)
Y_NECK_HEAD = (545, 190)       # neck root at the back of the head (head-crop px)
Y_HINGE_HEAD = (393, 407)      # where the jaw hinge tucks under the cheek (head-crop px)
Y_HINGE_JAW = (437, 50)        # rounded hinge end of the jaw (jaw-crop px)


def serpent():
    a = C.rgba(os.path.join(RAW, 'yilan_v1.png'))
    sl = {'govde': (0, 0, 430, 1536), 'bas': (430, 0, 1024, 640), 'cene': (430, 640, 1024, 1536)}
    cuts = C.cut_slots(a, sl)
    out = {}
    for n, (im, bx) in cuts.items():
        save(C.scale(im, Y_K * TS), f'yilan/{n}.webp', 90)
        out[n] = (im, bx)
    g, h, j = out['govde'][0], out['bas'][0], out['cene'][0]
    k = Y_K
    # head placed so its neck root sits on the body's neck stub; jaw hinge under the cheek (all relative to the body top-left)
    hx, hy = Y_NECK_BODY[0] - Y_NECK_HEAD[0], Y_NECK_BODY[1] - Y_NECK_HEAD[1]
    jx, jy = hx + Y_HINGE_HEAD[0] - Y_HINGE_JAW[0], hy + Y_HINGE_HEAD[1] - Y_HINGE_JAW[1]
    d = lambda v: round(v * k, 1)
    parts = {
        'govde': dict(tex='yilan/govde', size=[d(g.width), d(g.height)], x=0, y=0, z=1, pivot=[0.5, 1.0],
                      note='coiled body: anchor its bottom on the reel bottom, centred on the reel; grows in from the bottom (mask / scaleY reveal), '
                           'slow sine slither (skewX +-3 deg); uniform scale = reel cells * 74 / 518 for shorter reels'),
        'bas': dict(tex='yilan/bas', size=[d(h.width), d(h.height)], x=d(hx), y=d(hy), z=3,
                    pivot=[round(Y_NECK_HEAD[0] / h.width, 3), round(Y_NECK_HEAD[1] / h.height, 3)],
                    note='head, faces left over the board; rotates about the neck root: rears back, then strikes the cell that turns WILD'),
        'cene': dict(tex='yilan/cene', size=[d(j.width), d(j.height)], x=d(jx), y=d(jy), z=2,
                     pivot=[round(Y_HINGE_JAW[0] / j.width, 3), round(Y_HINGE_JAW[1] / j.height, 3)],
                     note='lower jaw, child of the head, behind it; opens 0 -> 25 deg on the strike / hiss'),
    }
    return dict(parca=parts, texScale=TS, birim='x,y = part top-left relative to the body top-left, design px',
                note='Feathered Serpent bonus: wraps one reel (body over the reel cells, under the frame lip), head strikes 1-2 cells and they '
                     'turn WILD (math/OLAYLAR.md serpent event); leaves by sliding down out of the reel')


def main():
    os.makedirs(OUT, exist_ok=True)
    frame, geo = pyramid()
    save(frame, 'cerceve/piramit.webp', 92)
    flat, blocks = flat_variant(frame, geo)
    save(flat, 'cerceve/piramit_duz.webp', 92)
    geo['flat'] = dict(tex='cerceve/piramit_duz', note='Night of the Jaguar: same placement; every reel 7 cells')
    geo['basamak_bloklari'] = {}
    for i, (im, box) in blocks.items():
        save(im, f'cerceve/basamak{i + 1}.webp', 92)
        geo['basamak_bloklari'][f'reel{i + 1}'] = dict(tex=f'cerceve/basamak{i + 1}', x=box[0], y=box[1], w=box[2], h=box[3],
                                                    note='stone above a short reel; sits on piramit_duz in the base game, sinks away when the steps flatten')
    geo['tex'] = 'cerceve/piramit'
    meta['piramit'] = geo
    print('frame', frame.size, geo['y'], geo['h'])

    files, dmeta = disc_layers()
    S = dmeta['size_src']
    D = DISC_D                                             # design diameter (rays included)
    k = D / S
    dm = dict(design_diameter=D, center=list(DISC_C), note='behind the summit; halka1 = innermost .. halka5 = outermost. Suggested order (karar: ajan): the OUTERMOST ring lights first (halka5 = x2, halka4 = x5, halka3 = x10, halka2 = x25, halka1 = x100 next to the sun face), so the first rings are the most visible; '
              'a lit ring = its halka sprite at full alpha over disk_kapali; isinlar/gobek flare on every lit ring', rings=[])
    for n, im in files.items():
        tex = im.resize((max(1, round(im.width * k * TS)), max(1, round(im.height * k * TS))), Image.LANCZOS)
        save(tex, n + '.webp', 92)
    for rg in dmeta['rings']:
        bx = rg['bbox']
        dm['rings'].append(dict(tex=rg['tex'], inner_r=round(rg['inner'] * k, 1), outer_r=round(rg['outer'] * k, 1),
                                offset=[round((bx[0] + bx[2]) / 2 * k - D / 2, 1), round((bx[1] + bx[3]) / 2 * k - D / 2, 1)],
                                size=[round((bx[2] - bx[0]) * k, 1), round((bx[3] - bx[1]) * k, 1)]))
    meta['disk'] = dm

    bg = background()
    save(bg, 'arkaplan/uzak.webp', 88)
    meta['arkaplan'] = dict(tex='arkaplan/uzak', size=[W, H], note='far plate: sky, valley, waterfall, plaza (bar zone dark); cover the visible area')

    # props
    a = C.rgba(os.path.join(RAW, 'sahne_nesne_v1.png'))
    names = ['yilan_heykel', 'mangal', 'alev', 'monstera', 'palmiye', 'sarmasik', 'kus_govde', 'kus_kanat', 'kus_kanat2']
    sl = C.grid_slots(names, 3, 3, a.shape[1], a.shape[0])
    cuts = C.cut_slots(a, sl)
    design = dict(yilan_heykel=190, mangal=120, alev=90, monstera=330, palmiye=360, sarmasik=260, kus_govde=150, kus_kanat=80, kus_kanat2=80)
    props = {}
    for n, (im, bx) in cuts.items():
        k2 = design[n] / max(im.size)
        tex = C.scale(im, k2 * TS)
        save(tex, f'nesne/{n}.webp', 90)
        props[n] = dict(tex=f'nesne/{n}', size=[round(im.width * k2, 1), round(im.height * k2, 1)])
    # pivots for the sway/flap work
    props['monstera']['pivot'] = [0.08, 0.95]; props['monstera']['note'] = 'hangs in from the lower-left screen corner; sway around the stem joint'
    props['palmiye']['pivot'] = [0.95, 0.5]; props['palmiye']['note'] = 'reaches in from the right edge; sway around the stem joint'
    props['sarmasik']['pivot'] = [0.5, 0.0]; props['sarmasik']['note'] = 'hangs from a terrace edge; pendulum sway'
    props['alev']['pivot'] = [0.5, 0.95]; props['alev']['note'] = 'sits in the brazier bowl; scaleY breathing + skew, every frame'
    props['kus_govde']['note'] = 'quetzal crossing every 5-12 s, flying left; wings rotate at the shoulder'
    props['kus_kanat']['pivot'] = [0.12, 0.85]; props['kus_kanat2']['pivot'] = [0.12, 0.85]
    meta['nesneler'] = props

    # fx (black sheet -> additive)
    fx = np.asarray(img('fx_v1')).astype(np.float32)
    fxa = C.black_key(fx)
    names = ['yakut_kirik', 'kalp_isik', 'kor', 'gunes_isin', 'sok_halka', 'yesim_parilti', 'tutsu_duman', 'isik_huzme', 'pence_iz', 'kalp_iz']
    sl = C.grid_slots(names, 5, 2, fxa.shape[1], fxa.shape[0])
    cuts = C.cut_slots(fxa, sl, thr=18, bridge=8, min_area=60)
    fxm = {}
    imgs = {}
    for n, (im, bx) in cuts.items():
        imgs[n] = C.fit(im, 128) if n not in ('isik_huzme', 'kalp_iz') else C.fit(im, 192)
        fxm[n] = dict(size=list(imgs[n].size), blend='add')
    at, pos = C.pack(imgs, max_w=1024)
    save(at, 'fx.webp', 90)
    json.dump(pos, open(os.path.join(OUT, 'fx.json'), 'w'), indent=0)
    meta['fx'] = dict(atlas='fx', frames=fxm, note='painted on black: alpha = brightness, use additive blending')

    # logo + cracked heart ornament
    lg = C.rgba(os.path.join(RAW, 'logo_v1.png'))
    lab, comps = C.components(lg, bridge=6, min_area=2000)
    comps.sort(key=lambda c: -c['area'])
    logo_c = comps[0]
    heart_c = [c for c in comps[1:] if c['cx'] > logo_c['sl'][1].stop - 20][0]
    def crop_c(c):
        m = lab[c['sl']] == c['id']
        cr = lg[c['sl']].copy(); cr[..., 3] *= m
        return Image.fromarray(cr.clip(0, 255).astype(np.uint8), 'RGBA')
    logo_im, heart_im = crop_c(logo_c), crop_c(heart_c)
    LW = 0.21 * W                                          # logo width ~21% of the screen
    k3 = LW / logo_im.width
    save(C.scale(logo_im, k3 * TS), 'logo/logo.webp', 92)
    save(C.scale(heart_im, k3 * TS), 'logo/kalp.webp', 92)
    meta['logo'] = dict(tex='logo/logo', size=[round(logo_im.width * k3, 1), round(logo_im.height * k3, 1)], pos=[14, 10],
                        kalp=dict(tex='logo/kalp', size=[round(heart_im.width * k3, 1), round(heart_im.height * k3, 1)],
                                  note='cracked ruby heart ornament; sits on the right end of the HEARTBREAK line, beats / cracks on big wins'))

    # bonus emblems
    bn = C.rgba(os.path.join(RAW, 'bonus_giris_v1.png'))
    names = ['obsidian_strike', 'fifth_sun', 'feathered_serpent', 'night_of_the_jaguar', 'mystery_sun', 'war_drums']
    sl = C.grid_slots(names, 3, 2, bn.shape[1], bn.shape[0])
    cuts = C.cut_slots(bn, sl)
    bm = {}
    for n, (im, bx) in cuts.items():
        tex = C.fit(im, 420)
        save(tex, f'bonus/{n}.webp', 90)
        bm[n] = dict(tex=f'bonus/{n}', size=[280, round(280 * im.height / im.width, 1)], texScale=1.5)
    meta['bonus_amblem'] = dict(items=bm, note='one emblem per feature for its intro / outro and the rules page; War Drums = ante, Mystery Sun = mystery')

    meta['yilan'] = serpent()
    json.dump(meta, open(os.path.join(HERE, 'sahne.json'), 'w'), indent=1, ensure_ascii=False)
    print('ok', OUT)


if __name__ == '__main__':
    main()
