# Roll Model (BG7): art/cut sprites -> game/assets (webp atlases, short-form atlas json), art/parcalar.json, store/*.
# All rest poses live in the tables below; kanit.py renders the same tables with PIL so the proof images match the json.
import os, json, math, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import cutlib as C

ART = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(ART)
CUT, OUT, STORE = os.path.join(ART, 'cut'), os.path.join(ROOT, 'game', 'assets'), os.path.join(ROOT, 'store')
BOARD = (20, 11, 42)                       # flat board colour #140b2a
CELL = 256                                 # symbol canvas


def load(sheet, name):
    return Image.open(os.path.join(CUT, sheet, name + '.png')).convert('RGBA')


def box_of(sheet, name, _c={}):
    if not _c:
        _c.update(json.load(open(os.path.join(CUT, 'cut-log.json'))))
    return _c[sheet]['sprites'][name]


def hue_shift(im, lo, hi, target, sat=1.0, val=1.0):
    """Move pixels whose hue lies in [lo, hi] degrees toward `target` degrees (code repair for a dull fill colour)."""
    a = np.asarray(im).astype(np.float32) / 255
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    mx, mn = a[..., :3].max(-1), a[..., :3].min(-1)
    d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = d / (mx + 1e-6); v = mx
    m = (h >= lo) & (h <= hi) & (s > 0.18)
    h2 = np.where(m, target + (h - (lo + hi) / 2) * 0.35, h) % 360
    s2 = np.where(m, np.clip(s * sat, 0, 1), s); v2 = np.where(m, np.clip(v * val, 0, 1), v)
    c = v2 * s2; x = c * (1 - np.abs((h2 / 60) % 2 - 1)); m0 = v2 - c
    z = np.zeros_like(c); k = (h2 // 60).astype(int) % 6
    rr = np.choose(k, [c, x, z, z, x, c]); gg = np.choose(k, [x, c, c, x, z, z]); bb = np.choose(k, [z, z, x, c, c, x])
    out = np.dstack([rr + m0, gg + m0, bb + m0, al])
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8), 'RGBA')


def tinted(im, rgb):
    a = np.asarray(im).astype(np.float32)
    a[..., :3] *= np.array(rgb, np.float32) / 255
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def place(canvas, im, pos, pivot=(0.5, 0.5), rot=0, flip=False):
    """Paste `im` so that its pivot (fraction of the sprite) lands on `pos`, rotated `rot` degrees clockwise about it."""
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    px, py = pivot[0] * im.width, pivot[1] * im.height
    if rot:
        R = int(math.hypot(im.width, im.height)) + 4
        big = Image.new('RGBA', (2 * R, 2 * R), (0, 0, 0, 0))
        big.paste(im, (int(round(R - px)), int(round(R - py))))
        big = big.rotate(-rot, resample=Image.BICUBIC, center=(R, R))
        _safe(canvas, big, pos[0] - R, pos[1] - R)
    else:
        _safe(canvas, im, pos[0] - px, pos[1] - py)


def _safe(canvas, im, x, y):
    tmp = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    tmp.paste(im, (int(round(x)), int(round(y))))
    canvas.alpha_composite(tmp)


# --------------------------------------------------------------------------------------------- symbols
# id: (label, [parts]) ; part = dict(name, src=(sheet, sprite), w=width on the 256 canvas (None: long side = fill*256),
#   at=(x, y) of the pivot on the canvas, pivot, rot, z, flip, aux, hide, fix=colour repair)
def _base(name, src, fill, pivot=(0.5, 1.0), sx=1.0, dy=0, **k):
    return dict(name=name, src=src, fill=fill, pivot=pivot, sx=sx, dy=dy, z=1, **k)


SYMBOLS = {
    # v1.1.0 (27 Nov 2026): new lows (motel-sign enamel slabs) and theme highs (ruby scarab, pink Cadillac, cowboy cactus, gas pump)
    'L1': ('10', [_base('glyph', ('l1', 'ten'), 0.92, pivot=(0.5, 0.5))]),
    'L2': ('J', [_base('glyph', ('l1', 'J'), 0.89, pivot=(0.5, 0.5))]),
    'L3': ('Q', [_base('glyph', ('l1', 'Q'), 0.89, pivot=(0.5, 0.5))]),
    'L4': ('K', [_base('glyph', ('l1', 'K'), 0.89, pivot=(0.5, 0.5))]),
    'L5': ('A', [_base('glyph', ('l1', 'A'), 0.89, pivot=(0.5, 0.5))]),
    'H4': ('gas pump', [_base('body', ('h1', 'pump'), 0.94, sx=1.3),
                        dict(name='splash', src=('h1', 'goldsplash'), w=150, at=(150, 150), pivot=(0.5, 0.85), z=4, aux=True, hide=True)]),
    'H3': ('cowboy cactus', [_base('body', ('h1', 'cactus'), 0.82, dy=14),
                             dict(name='hat', src=('h1', 'hat'), w=124, at=(128, 62), pivot=(0.5, 0.80), z=3)]),
    'H2': ('pink cadillac', [_base('body', ('h1', 'caddy'), 0.98, sx=0.86, dy=4),
                             dict(name='puff', src=('h1', 'puff'), w=96, at=(206, 176), pivot=(0.5, 0.5), z=0, aux=True, hide=True)]),
    'H1': ('ruby scarab', [_base('body', ('h1', 'scarab'), 0.93, pivot=(0.5, 0.5)),
                           dict(name='wingL', src=('h1', 'wing'), w=150, at=(118, 128), pivot=(0.04, 0.5), rot=20, z=0, aux=True, hide=True, flip=True),
                           dict(name='wingR', src=('h1', 'wing'), w=150, at=(138, 128), pivot=(0.04, 0.5), rot=-20, z=0, aux=True, hide=True),
                           dict(name='sparkle', src=('l1', 'star'), w=70, at=(178, 66), pivot=(0.5, 0.5), z=3, aux=True, hide=True)]),
    'W': ('WILD', [_base('chip', ('s2', 'chip'), 0.90, pivot=(0.5, 0.5), dy=-10),
                   dict(name='shades', src=('s2', 'shades'), w=126, at=(128, 96), pivot=(0.5, 0.5), z=3),
                   dict(name='ribbon', src=('s2', 'rib_wild'), w=226, at=(128, 208), pivot=(0.5, 0.5), z=4)]),
    'S': ('BONUS', [_base('sign', ('s2', 'sign'), 0.96, pivot=(0.5, 0.5)),
                    dict(name='ribbon', src=('s2', 'rib_bonus'), w=252, at=(128, 134), pivot=(0.5, 0.5), z=3),
                    dict(name='bulb', src=('s2', 'bulb'), w=64, at=(128, 30), pivot=(0.5, 0.5), z=2, aux=True, hide=True)]),
    'N': ('gold nugget', [_base('body', ('s1', 'nugget'), 0.92, fix='nopink'),
                          dict(name='glint', src=('ballfx', 'sparkle_y'), w=80, at=(92, 78), pivot=(0.5, 0.5), z=3, aux=True, hide=True)]),
}
ORDER = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S', 'N']


def sym_parts(sid):
    """Resolved parts of one symbol: [(spec, image at canvas scale, (x, y) of the pivot on the 256 canvas)]."""
    res, base = [], None
    for p in SYMBOLS[sid][1]:
        im = load(*p['src'])
        if p.get('fix') == 'green':
            im = hue_shift(im, 60, 150, 138, sat=1.45, val=1.06)
        if p.get('fix') == 'nopink':                       # v1.1.0: the old nugget cut carried a pink key spill on its right edge
            q = np.asarray(im).copy(); r_, g_, b_ = q[..., 0].astype(int), q[..., 1].astype(int), q[..., 2].astype(int)
            m = (b_ > g_ + 30) & (r_ > g_ + 30)
            q[m, 0] = 34; q[m, 1] = 22; q[m, 2] = 12
            im = Image.fromarray(q, 'RGBA')
        if 'fill' in p:
            if p.get('sx', 1) != 1:
                im = im.resize((round(im.width * p['sx']), im.height), Image.LANCZOS)
            im, s = C.fit(im, p['fill'] * CELL)
            x0, y0 = (CELL - im.width) / 2, (CELL - im.height) / 2 + p.get('dy', 0)
            at = (x0 + p['pivot'][0] * im.width, y0 + p['pivot'][1] * im.height)
            base = (im, x0, y0)
        elif 'like' in p:                                  # same height and same bottom centre as the base part
            b = base[0]
            s = b.height / im.height
            im = im.resize((round(im.width * s), b.height), Image.LANCZOS)
            p = dict(p, pivot=(0.5, 1.0)); at = (CELL / 2, base[2] + b.height)
        else:
            s = p['w'] / im.width
            im = im.resize((p['w'], round(im.height * s)), Image.LANCZOS); at = p['at']
        res.append((p, im, at))
    return res


def sym_flat(sid, with_hidden=False):
    cv = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    for p, im, at in sorted(sym_parts(sid), key=lambda t: t[0]['z']):
        if p.get('hide') and not with_hidden:
            continue
        place(cv, im, at, p['pivot'], p.get('rot', 0), p.get('flip', False))
    return cv


# --------------------------------------------------------------------------------------------- mascot
MW, MH = 620, 520            # mascot design box (units = texture pixels)
OFF = (20, 16)               # shift of every root part (keeps the tuning numbers readable)
GROUND = 500                 # y of the ground line (feet) in the design box
FAR = (150, 150, 172)        # tint of the far-side limbs
# name, src, scale, pivot (fraction of the sprite), at (pivot position; in the parent's unrotated frame relative to the
# parent's pivot when parent is set, else on the design box), rot (clockwise degrees, relative to the parent), z, parent
MASCOT = [
    dict(name='shadow',    gen='shadow', at=(250, 482), pivot=(0.5, 0.5), z=0),
    dict(name='legFarU',   src=('m1', 'thigh'), s=0.46, pivot=(0.74, 0.12), at=(262, 318), rot=-18, z=2, tint=FAR, arc=(-35, 35)),
    dict(name='legFarL',   src=('m1', 'shin'), s=0.46, pivot=(0.30, 0.13), at=(-36, 56), rot=18, z=1, parent='legFarU', tint=FAR, arc=(-40, 30)),
    dict(name='armFarU',   src=('m1', 'uarm'), s=0.50, pivot=(0.16, 0.60), at=(352, 236), rot=20, z=4, tint=FAR, arc=(-150, 40)),
    dict(name='armFarL',   src=('m1', 'farm'), s=0.50, pivot=(0.12, 0.36), at=(68, -12), rot=-52, z=3, parent='armFarU', tint=FAR, arc=(-60, 50)),
    dict(name='handFar',   src=('m1', 'hand_open'), s=0.46, pivot=(0.12, 0.52), at=(92, 18), rot=-12, z=2, parent='armFarL', tint=FAR),
    dict(name='midFar',    src=('m1', 'midleg'), s=0.46, pivot=(0.20, 0.22), at=(246, 330), rot=10, z=5, tint=FAR),
    dict(name='wingL',     src=('m2', 'wing_a'), s=0.80, pivot=(0.04, 0.62), at=(150, 190), rot=160, z=6, hide=True),
    dict(name='shellL',    src=('m2', 'shell_b'), s=0.95, pivot=(0.22, 0.84), at=(170, 170), rot=-20, z=7, hide=True),
    dict(name='torso',     src=('m1', 'torso'), s=0.90, pivot=(0.5, 0.5), at=(214, 250), rot=0, z=10),
    dict(name='shellR',    src=('m2', 'shell_a'), s=0.95, pivot=(0.53, 0.84), at=(190, 178), rot=-55, z=11, hide=True),
    dict(name='legNearU',  src=('m1', 'thigh'), s=0.50, pivot=(0.74, 0.12), at=(170, 322), rot=-14, z=9, arc=(-35, 35)),
    dict(name='legNearL',  src=('m1', 'shin'), s=0.50, pivot=(0.30, 0.13), at=(-40, 62), rot=14, z=8, parent='legNearU', arc=(-40, 30)),
    dict(name='midNear',   src=('m1', 'midleg'), s=0.50, pivot=(0.20, 0.22), at=(226, 338), rot=0, z=12),
    dict(name='antL',      src=('m1', 'antenna'), s=0.36, pivot=(0.30, 0.92), at=(-14, -150), rot=-20, z=13, parent='head', spring=True),
    dict(name='antR',      src=('m1', 'antenna'), s=0.36, pivot=(0.30, 0.92), at=(20, -151), rot=12, z=13, parent='head', spring=True),
    dict(name='chain',     src=('m1', 'chain'), s=0.56, pivot=(0.5, 0.06), at=(332, 196), rot=-6, z=14, spring=True),
    dict(name='head',      src=('m1', 'head'), s=0.76, pivot=(0.5, 0.86), at=(336, 222), rot=4, z=16, arc=(-12, 14)),
    dict(name='medal',     src=('m1', 'medal'), s=0.46, pivot=(0.5, 0.09), at=(0, 104), rot=6, z=15, parent='chain', spring=True),
    dict(name='eyes',      src=('m2', 'eyes_normal'), s=0.56, pivot=(0.5, 0.5), at=(8, -82), rot=0, z=17, parent='head', hide=True,
         swap=['eyes_normal', 'eyes_cool', 'eyes_wide', 'eyes_wink']),
    dict(name='mouth',     src=('m2', 'mouth_grin'), s=0.52, pivot=(0.5, 0.5), at=(12, -30), rot=0, z=17, parent='head',
         swap=['mouth_grin', 'mouth_laugh', 'mouth_o', 'mouth_grit']),
    dict(name='glasses',   src=('m1', 'glasses'), s=0.62, pivot=(0.5, 0.5), at=(8, -84), rot=0, z=19, parent='head'),
    dict(name='browL',     src=('m2', 'brows'), half='L', s=0.60, pivot=(0.5, 0.5), at=(-32, -119), rot=0, z=20, parent='head'),
    dict(name='browR',     src=('m2', 'brows'), half='R', s=0.60, pivot=(0.5, 0.5), at=(46, -119), rot=0, z=20, parent='head'),
    dict(name='armNearU',  src=('m1', 'uarm'), s=0.56, pivot=(0.16, 0.60), at=(262, 250), rot=38, z=23, arc=(-22, 60)),
    dict(name='armNearL',  src=('m1', 'farm'), s=0.56, pivot=(0.12, 0.36), at=(76, -14), rot=-70, z=22, parent='armNearU', arc=(-40, 45)),
    dict(name='handNear',  src=('m1', 'hand_open'), s=0.52, pivot=(0.12, 0.52), at=(104, 20), rot=-8, z=21, parent='armNearL',
         swap=['hand_open', 'hand_fist', 'hand_point', 'hand_push', 'hand_gun', 'hand_shrug']),
    dict(name='sweat',     src=('m2', 'sweat'), s=0.50, pivot=(0.5, 0.1), at=(-70, -120), rot=-20, z=24, parent='head', hide=True, aux=True),
]
SWAP_PIVOT = {'hand_open': (0.12, 0.52), 'hand_fist': (0.10, 0.50), 'hand_point': (0.10, 0.55), 'hand_push': (0.50, 0.93),
              'hand_gun': (0.12, 0.62), 'hand_shrug': (0.10, 0.55)}
SWAP_SHEET = {'hand_open': 'm1'}


def shadow_img():
    im = Image.new('RGBA', (300, 34), (0, 0, 0, 0))
    ImageDraw.Draw(im).ellipse([4, 4, 296, 30], fill=(10, 4, 26, 120))
    return im


def mascot_img(p, key=None):
    if p.get('gen') == 'shadow':
        return shadow_img()
    sheet, nm = p['src']
    if key:
        sheet, nm = SWAP_SHEET.get(key, 'm2'), key
    im = load(sheet, nm)
    if p.get('half'):
        plist, lab = C.parts(im, 0, 60)
        plist.sort(key=lambda q: q['cx'])
        im = C.crop_parts(im, lab, [plist[0] if p['half'] == 'L' else plist[-1]], pad=1)[0]
    if p.get('s', 1) != 1:
        im = im.resize((max(1, round(im.width * p['s'])), max(1, round(im.height * p['s']))), Image.LANCZOS)
    if p.get('tint'):
        im = tinted(im, p['tint'])
    return im


def mascot_world(parts=None):
    """World pivot position and rotation of every part in the rest pose."""
    parts = parts or MASCOT
    by = {p['name']: p for p in parts}; w = {}

    def solve(n):
        if n in w:
            return w[n]
        p = by[n]
        if p.get('parent'):
            (px, py), pr = solve(p['parent'])
            a = math.radians(pr); x, y = p['at']
            w[n] = ((px + x * math.cos(a) - y * math.sin(a), py + x * math.sin(a) + y * math.cos(a)), pr + p.get('rot', 0))
        else:
            w[n] = ((p['at'][0] + OFF[0], p['at'][1] + OFF[1]), p.get('rot', 0))
        return w[n]
    for p in parts:
        solve(p['name'])
    return w


def mascot_flat(show=(), swaps=None, over=None, size=(MW, MH)):
    """Render the puppet from its parts. show: hidden part names to show; swaps: {part: sprite}; over: {part: {rot/at}}."""
    parts = [dict(p, **(over or {}).get(p['name'], {})) for p in MASCOT]
    w = mascot_world(parts)
    cv = Image.new('RGBA', size, (0, 0, 0, 0))
    for p in sorted(parts, key=lambda q: q['z']):
        if p.get('hide') and p['name'] not in show:
            continue
        key = (swaps or {}).get(p['name'])
        im = mascot_img(p, key)
        pivot = SWAP_PIVOT.get(key, p['pivot']) if key else p['pivot']
        (x, y), r = w[p['name']]
        place(cv, im, (x, y), pivot, r)
    return cv


# --------------------------------------------------------------------------------------------- layout (1280x720 design)
LAND = dict(w=1280, h=720, cell=87, cols=6, rows=5, grid=(379, 187, 901, 622))
FRAME_K = 1.5                # frame texture pixels per design pixel


def frame_build():
    """Billboard frame rebuilt to an exact 6:5 interior: the post section is lengthened by whole bulb periods (no stretch of
    the bulbs), the road beam is thinned a little, then each slab is scaled to the design grid. Interior is cut out."""
    im = load('frame', 'frame')
    a = np.asarray(im).astype(np.int32).copy()
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    a[(g > r + 45) & (g > b + 45), 3] = 0                                    # pockets of key green left between truss bars
    dark = (a[..., 3] > 200) & (r < 50) & (g < 40) & (b < 80) & (b > r + 8)
    ys = np.nonzero(dark.mean(1) > 0.5)[0]; xs = np.nonzero(dark.mean(0) > 0.5)[0]
    ix0, iy0, ix1, iy1 = int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
    # bulb period on the left post
    strip = a[iy0:iy1, max(0, ix0 - 75):ix0]
    prof = ((strip[..., 0] > 200) & (strip[..., 1] > 140) & (strip[..., 2] < 140)).sum(1).astype(float)
    p0 = prof - prof.mean()
    ac = np.correlate(p0, p0, 'full')[len(p0) - 1:]
    period = int(np.argmax(ac[30:70]) + 30)
    iw, ih = ix1 - ix0, iy1 - iy0
    add = int(round((iw / 1.2 - ih) / period))
    gaps = [y for y in range(period, ih - period * (add + 1)) if prof[y] == prof[max(0, y - 3):y + 4].min() and prof[y] <= prof.min() + 1]
    ya = iy0 + (gaps[len(gaps) // 3] if gaps else ih // 3)
    yb = ya + add * period
    arr = a.astype(np.uint8)
    mid = np.concatenate([arr[iy0:yb], arr[ya:iy1]], 0)                      # rows ya..yb appear twice: +add periods
    top, bot = arr[:iy0], arr[iy1:]
    sx = (LAND['grid'][2] - LAND['grid'][0]) / iw * FRAME_K
    W = round(im.width * sx)
    gh = round((LAND['grid'][3] - LAND['grid'][1]) * FRAME_K)
    th = round(top.shape[0] * sx * 0.83)                                     # thinner road beam (22 px in the design)
    bh = round(bot.shape[0] * sx)
    R = lambda x, h: Image.fromarray(x, 'RGBA').resize((W, h), Image.LANCZOS)
    out = Image.new('RGBA', (W, th + gh + bh), (0, 0, 0, 0))
    out.paste(R(top, th), (0, 0)); out.paste(R(mid, gh), (0, th)); out.paste(R(bot, bh), (0, th + gh))
    gx0, gx1 = round(ix0 * sx), round(ix1 * sx)
    o = np.asarray(out).copy()
    inset = 4
    o[th + inset:th + gh - inset, gx0 + inset:gx1 - inset, 3] = 0             # interior hole: the scene draws the board panel
    out = Image.fromarray(o, 'RGBA')
    # road surface (walk line) = top of the asphalt slab: first row above the interior where the slab spans the width
    al = o[:th, :, 3] > 128
    full = np.nonzero(al.mean(1) > 0.9)[0]
    beam_top = int(full.min()) if len(full) else 0
    meta = dict(k=FRAME_K, size=[W, out.height], inner=[gx0, th, gx1, th + gh], beam_top=beam_top,
                raw_inner=[ix0, iy0, ix1, iy1], bulb_period_raw=period, periods_added=add, src=['frame'] + box_of('frame', 'frame'))
    return out, meta


LAND2 = dict(w=1280, h=720, cell=90, cols=6, rows=5, grid=(370, 148, 910, 598))


def frame_build2():
    """v1.1.0 two-storey billboard gantry (raw frame2.png): canopy on top, an open upper storey where the beetle, the ball and the
    sign live on the road deck, the board panel below. Bands are cut from the art and re-stacked to the exact design geometry:
    the upper storey is CROPPED (the deck hides the cut), the panel band is lengthened by whole bulb periods (no stretched bulbs)."""
    im = Image.open(os.path.join(ART, 'gen', 'raw', 'frame2.png'))
    rgba = C.key(im, tol=40, holes=True, hole_chroma=40)[0]
    a = np.asarray(rgba).astype(np.int32).copy()
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    a[(g > r + 40) & (g > b + 40), 3] = 0                                     # key-green pockets between bars
    al = a[..., 3] > 128
    ys0, xs0 = np.nonzero(al)
    ox0, ox1, oy0, oy1 = xs0.min(), xs0.max() + 1, ys0.min(), ys0.max() + 1
    dark = al & (r < 45) & (g < 35) & (b < 80) & (b > r + 6)
    def run_of(m):
        best, cur, st = (0, 0), 0, 0
        for i, v in enumerate(list(m) + [False]):
            if v:
                if cur == 0: st = i
                cur += 1
            else:
                if cur > best[1] - best[0]: best = (st, st + cur)
                cur = 0
        return best
    iy0, iy1 = run_of(dark.mean(1) > 0.6)
    ix0, ix1 = run_of(dark[iy0:iy1].mean(0) > 0.6)
    inner = al[:, ix0 + 10:ix1 - 10].mean(1)
    y = iy0 - 1
    while y > oy0 and inner[y] > 0.85: y -= 1
    deck0 = y + 1                                                              # road deck = full rows right above the panel
    y = oy0
    while y < deck0 and inner[y] <= 0.5: y += 1
    while y < deck0 and inner[y] > 0.5: y += 1
    can1 = y                                                                   # canopy ends where the opening starts
    g0, g1 = LAND2['grid'][0], LAND2['grid'][2]
    sx = (g1 - g0) / (ix1 - ix0)                                               # design px per art px
    K = 1.5                                                                    # texture px per design px
    f = sx * K
    arr = a.astype(np.uint8)
    # panel band lengthened by whole bulb periods on the left post
    strip = a[iy0:iy1, max(ox0, ix0 - 60):ix0]
    prof = ((strip[..., 0] > 200) & (strip[..., 1] > 150) & (strip[..., 2] < 150)).sum(1).astype(float)
    p0 = prof - prof.mean(); ac = np.correlate(p0, p0, 'full')[len(p0) - 1:]
    period = int(np.argmax(ac[15:90]) + 15)
    need = (LAND2['grid'][3] - LAND2['grid'][1]) / sx                         # art rows the panel must have
    add = int(round((need - (iy1 - iy0)) / period))
    ph = iy1 - iy0
    lows = [yy for yy in range(period, ph - period) if prof[yy] <= prof.min() + 0.5]
    ya = iy0 + (lows[len(lows) // 2] if lows else ph // 2)
    seg = arr[ya - period:ya]
    mid = np.concatenate([arr[iy0:ya]] + [seg] * max(0, add) + [arr[ya:iy1]], 0) if add >= 0 else np.concatenate([arr[iy0:ya + add * period], arr[ya:iy1]], 0)
    W = round((ox1 - ox0) * f)
    Rz = lambda x, h: Image.fromarray(np.ascontiguousarray(x[:, ox0:ox1]), 'RGBA').resize((W, max(1, h)), Image.LANCZOS)
    grid_y0, grid_y1 = LAND2['grid'][1], LAND2['grid'][3]
    deck_h = round((iy0 - deck0) * f * 0.62)                                   # thinner deck and canopy (design budget, see LAND2)
    can_h = round((can1 - oy0) * f * 0.8)
    road_y = grid_y0 - deck_h / K
    open_h = round(road_y * K) - can_h                                         # canopy top sits at design y 0
    open_rows = int(round(open_h / f))
    bands = [Rz(arr[oy0:can1], can_h), Rz(arr[can1:can1 + open_rows], open_h), Rz(arr[deck0:iy0], deck_h)]
    gh = round((grid_y1 - grid_y0) * K)
    bands.append(Rz(mid, gh))
    base_h = round((oy1 - iy1) * f)
    bands.append(Rz(arr[iy1:oy1], base_h))
    H = sum(bb.height for bb in bands)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0)); yy = 0
    for bb in bands:
        out.paste(bb, (0, yy)); yy += bb.height
    o = np.asarray(out).copy()
    gx0 = round((ix0 - ox0) * f); gx1 = round((ix1 - ox0) * f); gy0 = can_h + open_h + deck_h
    inset = 4
    o[gy0 + inset:gy0 + gh - inset, gx0 + inset:gx1 - inset, 3] = 0
    out = Image.fromarray(o, 'RGBA')
    # design placement: the interior maps to the grid exactly; the deck's top is the road surface
    dx = g0 - gx0 / K; dy = grid_y0 - gy0 / K
    meta = dict(k=K, size=[W, H], inner=[gx0, gy0, gx1, gy0 + gh], design=dict(x=round(dx, 1), y=round(dy, 1), w=round(W / K, 1), h=round(H / K, 1),
                grid=list(LAND2['grid']), cell=LAND2['cell'], road_y=round(dy + (can_h + open_h) / K, 1), canopy=[round(dy, 1), round(dy + can_h / K, 1)],
                posts=[round(dx, 1), round(dx + gx0 / K, 1), round(dx + gx1 / K, 1), round(dx + W / K, 1)], board_colour='#140b2a'),
                bulb_period_raw=int(period), periods_added=int(add), raw_inner=[int(v) for v in (ix0, iy0, ix1, iy1)], raw_deck=[int(deck0), int(iy0)], raw_canopy=[int(oy0), int(can1)])
    return out, meta


def bg_variant(im, mat, gain=1.0, sat=1.0):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    a = np.clip(a @ np.array(mat, np.float32).T * gain, 0, 1)
    out = Image.fromarray((a * 255).astype(np.uint8))
    return ImageEnhance.Color(out).enhance(sat) if sat != 1 else out


def bg_main():
    """The painted plate, with any colour/light correction decided by the K4 measurement (see BG_GRADE)."""
    bg = Image.open(os.path.join(ART, 'gen', 'raw', 'bg.png')).convert('RGB')
    if BG_GRADE != (1.0, 1.0):
        bg = ImageEnhance.Brightness(bg).enhance(BG_GRADE[0]); bg = ImageEnhance.Color(bg).enhance(BG_GRADE[1])
    if BG_SOFT:                                   # v1.1.0: calmer plate (3-star pattern: brighter, paler, less detail than the board)
        from PIL import ImageFilter
        bg = ImageEnhance.Contrast(bg.filter(ImageFilter.GaussianBlur(BG_SOFT))).enhance(0.86)
    return bg


BG_GRADE = (1.06, 0.62)      # (brightness, saturation) applied to the plate. v1.1.0: paler and softer (SANAT-TANI.md)
BG_SOFT = 1.4                # blur radius (px of the 1536 plate)


def logo_fixed():
    """Logo with the currency sign on the coin letter painted over by the crown coin from the effects sheet (code repair)."""
    lg = load('logo', 'logo')
    coin = C.trim(load('ballfx', 'coin_crown'))[0]
    d = 212
    coin = coin.resize((d, round(d * coin.height / coin.width)), Image.LANCZOS)
    place(lg, coin, (421, 149), (0.5, 0.5))
    return lg


GLYPHS = list('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') + ['mul', 'plus', 'dot', 'comma']


def glyph_set(height=120):
    log = json.load(open(os.path.join(CUT, 'cut-log.json')))['glyphs']['sprites']
    med = float(np.median([log[n][3] - log[n][1] for n in GLYPHS[:36]]))
    s = height / med
    out, met = {}, {}
    for r in range(5):
        row = GLYPHS[r * 8:(r + 1) * 8]
        base = float(np.median([log[n][3] for n in row if len(n) == 1]))
        for n in row:
            im = load('glyphs', n)
            im, bx = C.trim(im)
            im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
            out['g_' + n] = im
            bottom = log[n][1] + bx[3]
            met[n] = dict(w=im.width, h=im.height, dy=round((bottom - base) * s, 1))     # dy: glyph bottom below the baseline
    return out, met, s


def write_text(text, gl, met, height, gap=-0.06):
    """Painted string from the glyph atlas (used by the proofs; the game does the same with the atlas json)."""
    key = {'x': 'mul', '+': 'plus', '.': 'dot', ',': 'comma'}
    ims = []
    for ch in text:
        if ch == ' ':
            ims.append(None); continue
        n = key.get(ch, ch.upper())
        ims.append((gl['g_' + n], met[n]))
    H = 120
    wsum = sum((i[0].width if i else H * 0.4) + gap * H for i in ims)
    cv = Image.new('RGBA', (int(wsum + 60), int(H * 1.6)), (0, 0, 0, 0)); x = 16
    for i in ims:
        if i is None:
            x += H * 0.4; continue
        im, m = i
        cv.alpha_composite(im, (int(x), int(H * 1.25 - im.height + m['dy'])))
        x += im.width + gap * H
    cv, _ = C.trim(cv)
    s = height / H
    return cv.resize((max(1, round(cv.width * s)), max(1, round(cv.height * s))), Image.LANCZOS)


def ball_shade(d=280):
    """Fixed (non-rotating) hard-edged shadow crescent and highlight that sit over the spinning ball texture."""
    sh = Image.new('L', (d, d), 0)
    ImageDraw.Draw(sh).ellipse([2, 2, d - 2, d - 2], fill=255)
    cut = Image.new('L', (d, d), 0)
    ImageDraw.Draw(cut).ellipse([-0.16 * d, -0.20 * d, 0.84 * d, 0.80 * d], fill=255)
    cres = Image.composite(Image.new('L', (d, d), 0), sh, cut)
    shade = Image.new('RGBA', (d, d), (24, 8, 46, 0)); shade.putalpha(cres.point(lambda v: int(v * 0.42)))
    hi = Image.new('RGBA', (d, d), (255, 255, 255, 0)); dh = ImageDraw.Draw(hi)
    dh.ellipse([0.20 * d, 0.13 * d, 0.40 * d, 0.24 * d], fill=(255, 252, 235, 170))
    dh.ellipse([0.14 * d, 0.27 * d, 0.20 * d, 0.33 * d], fill=(255, 252, 235, 150))
    return shade, hi.rotate(28, resample=Image.BICUBIC)


def ball_img(d, gold=False):
    b = C.trim(load('ballfx', 'ball_gold' if gold else 'ball'))[0]
    return b.resize((d, d), Image.LANCZOS)


def ball_flat(d, text, gl, met, stickers=(), gold=False):
    """Ball as the game builds it: body, stuck symbol stickers, fixed shade + highlight, plate with painted multiplier."""
    cv = ball_img(d, gold).copy()
    mask = cv.getchannel('A')
    zero = Image.new('L', cv.size, 0)
    for sid, ang, rad, rot in stickers:
        st = sym_flat(sid).resize((round(d * 0.34), round(d * 0.34)), Image.LANCZOS)
        tmp = Image.new('RGBA', cv.size, (0, 0, 0, 0))
        place(tmp, st, (d / 2 + math.cos(ang) * rad * d / 2, d / 2 + math.sin(ang) * rad * d / 2), (0.5, 0.5), rot)
        tmp.putalpha(Image.composite(tmp.getchannel('A'), zero, mask))
        cv.alpha_composite(tmp)
    sh, hi = ball_shade(d)
    sh.putalpha(Image.composite(sh.getchannel('A'), zero, mask))
    cv.alpha_composite(sh); cv.alpha_composite(hi)
    pl = C.trim(load('ballfx', 'plate'))[0]
    pd = round(d * 0.52); pl = pl.resize((pd, pd), Image.LANCZOS)
    cv.alpha_composite(pl, ((d - pd) // 2, (d - pd) // 2))
    t = write_text(text, gl, met, d * 0.22)
    if t.width > pd * 0.78:
        t = t.resize((round(pd * 0.78), round(t.height * pd * 0.78 / t.width)), Image.LANCZOS)
    cv.alpha_composite(t, ((d - t.width) // 2, (d - t.height) // 2))
    return cv


def save_webp(im, path, q=90):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, quality=q, method=6)
    return os.path.getsize(path)


def hexc(c):
    return '#%02x%02x%02x' % tuple(c)


def run():
    os.makedirs(OUT, exist_ok=True); os.makedirs(STORE, exist_ok=True)
    P = dict(meta=dict(game='Roll Model (BG7)', units='symbols: 256 px canvas, origin = canvas centre, +y down; mascot: design box, origin = box centre; '
                       'pivot = fraction of the part sprite; x,y = pivot position relative to the parent pivot (root parts: relative to the origin); '
                       'rot = clockwise degrees relative to the parent; file = atlas#key under game/assets; src = [sheet, x0, y0, x1, y1] in art/gen/raw'))
    sizes = {}
    # ---- symbols
    flats, sparts = {}, {}
    P['semboller'] = {}
    for sid in ORDER:
        flat = sym_flat(sid); flats['sym_' + sid] = flat
        bb = flat.getbbox()
        ent = dict(label=SYMBOLS[sid][0], canvas=CELL, file='semboller#sym_' + sid, bbox=list(bb),
                   fill=round(max(bb[2] - bb[0], bb[3] - bb[1]) / CELL, 3), parts=[])
        for p, im, at in sym_parts(sid):
            if p.get('flip'):
                im = im.transpose(Image.FLIP_LEFT_RIGHT)
            keyn = sid + '_' + p['name']; sparts[keyn] = im
            pv = p['pivot'] if not p.get('flip') else (1 - p['pivot'][0], p['pivot'][1])
            ent['parts'].append(dict(name=p['name'], file='sembol-parca#' + keyn, src=[p['src'][0]] + box_of(*p['src']),
                                     size=[im.width, im.height], pivot=[round(pv[0], 3), round(pv[1], 3)], parent=None, z=p['z'],
                                     x=round(at[0] - CELL / 2, 1), y=round(at[1] - CELL / 2, 1), rot=p.get('rot', 0),
                                     aux=bool(p.get('aux')), hide=bool(p.get('hide')), fix=p.get('fix'), mirrored=bool(p.get('flip'))))
        P['semboller'][sid] = ent
    sizes['semboller'] = C.pack(flats, os.path.join(OUT, 'semboller'), max_w=1552, pad=2)
    sizes['sembol-parca'] = C.pack(sparts, os.path.join(OUT, 'sembol-parca'), max_w=1552, pad=2)
    for sid in ORDER:                                   # loose 256 px files too (paytable, ball stickers, kit previews)
        save_webp(flats['sym_' + sid], os.path.join(OUT, 'sym', sid + '.webp'))
    # ---- mascot
    mt, used = {}, {}
    w = mascot_world()
    P['maskot'] = dict(size=[MW, MH], ground_y=GROUND - MH / 2, base=[0, GROUND - MH / 2], bbox_rest=None, far_tint=hexc(FAR), parts=[], swaps={})
    for p in MASCOT:
        im0 = mascot_img(dict(p, tint=None))
        keyn = 'm_' + (p['src'][1] if 'src' in p else p['name']) + (p.get('half', ''))
        if keyn not in mt or mt[keyn].width < im0.width:
            mt[keyn] = im0
        used[p['name']] = keyn
    for p in MASCOT:
        tex = mt[used[p['name']]]
        im0 = mascot_img(dict(p, tint=None))
        rel = im0.width / tex.width                                  # far limbs reuse the near limb texture, scaled in the rig
        x, y = (p['at'] if p.get('parent') else (p['at'][0] + OFF[0] - MW / 2, p['at'][1] + OFF[1] - MH / 2))
        P['maskot']['parts'].append(dict(
            name=p['name'], file='maskot#' + used[p['name']], src=([p['src'][0]] + box_of(*p['src'])) if 'src' in p else 'code',
            size=[im0.width, im0.height], scale=round(rel, 3), pivot=[p['pivot'][0], p['pivot'][1]], parent=p.get('parent'), z=p['z'],
            x=round(x, 1), y=round(y, 1), rot=p.get('rot', 0), tint=hexc(p['tint']) if p.get('tint') else None,
            hide=bool(p.get('hide')), aux=bool(p.get('aux')), spring=bool(p.get('spring')), arc=list(p['arc']) if p.get('arc') else None,
            world=[round(w[p['name']][0][0] - MW / 2, 1), round(w[p['name']][0][1] - MH / 2, 1), w[p['name']][1]]))
        for sw in p.get('swap', []):
            keyn = 'm_' + sw
            mt[keyn] = mascot_img(dict(p, tint=None), sw)
            sheet = SWAP_SHEET.get(sw, 'm2')
            P['maskot']['swaps'].setdefault(p['name'], []).append(dict(tex='maskot#' + keyn, size=list(mt[keyn].size),
                                                                       pivot=list(SWAP_PIVOT.get(sw, p['pivot'])), src=[sheet] + box_of(sheet, sw)))
    mt['m_wing_b'] = mascot_img(dict(src=('m2', 'wing_b'), s=0.80)); mt['m_pebble'] = mascot_img(dict(src=('m2', 'pebble'), s=0.5))
    P['maskot']['swaps']['wingL'] = [dict(tex='maskot#m_wing_a', pivot=[0.04, 0.62]), dict(tex='maskot#m_wing_b', pivot=[0.05, 0.95])]
    rest = mascot_flat()
    P['maskot']['bbox_rest'] = list(rest.getbbox())
    P['maskot']['notes'] = ['arc = safe rotation range in degrees around the rest rotation (kukla "arc"): the near arm never rises over the face', 'the arm that goes up in celebrations is armFar: it is drawn behind the head (z below head)', 'eyes are hidden at rest (the lenses cover them); show them as the glasses lift', 'far-side limbs reuse the near-side textures with far_tint']
    sizes['maskot'] = C.pack(mt, os.path.join(OUT, 'maskot'), max_w=1400, pad=2)
    hero = C.trim(load('hero', 'hero'))[0]
    sizes['hero'] = (hero.size, save_webp(hero, os.path.join(OUT, 'hero.webp'), 90))
    P['kahraman'] = dict(file='hero.webp', size=list(hero.size), src=['hero'] + box_of('hero', 'hero'), use='bonus intro card, total screen, big win tier 1, store')
    # ---- ball + effects
    gl, met, gs = glyph_set(120)
    shade, hi = ball_shade(280)
    top = {'ball': ball_img(280), 'ball_gold': ball_img(280, True), 'ball_shade': shade, 'ball_hi': hi,
           'plate': C.trim(load('ballfx', 'plate'))[0].resize((160, 160), Image.LANCZOS)}
    fx = {}
    for nm, src, wpx in [('coin', ('ballfx', 'coin_crown'), 96), ('coin_tilt', ('ballfx', 'coin_tilt'), 84), ('coin_star', ('s2', 'coin_star'), 96),
                         ('chip_red', ('ballfx', 'chip_red'), 96), ('chip_teal', ('ballfx', 'chip_teal'), 100), ('chip_black', ('ballfx', 'chip_black'), 96),
                         ('dust', ('ballfx', 'dust'), 150), ('pow', ('ballfx', 'pow'), 200), ('sparkle', ('s2', 'sparkle'), 110),
                         ('sparkle_gold', ('ballfx', 'sparkle_y'), 110), ('ring', ('ballfx', 'ring'), 200), ('bulb_glow', ('s2', 'bulb'), 80),
                         ('note', ('s2', 'note'), 150), ('splash', ('s2', 'splash'), 150), ('pebble', ('m2', 'pebble'), 60), ('sweat', ('m2', 'sweat'), 40)]:
        im = C.trim(load(*src))[0]
        if nm == 'note':
            im = hue_shift(im, 60, 150, 138, sat=1.45, val=1.06)
        fx[nm] = im.resize((wpx, round(im.height * wpx / im.width)), Image.LANCZOS)
    sp = load('s2', 'splash'); pl, lab = C.parts(sp, 0, 40); pl.sort(key=lambda q: q['area'])
    drop = C.trim(C.crop_parts(sp, lab, [pl[0]])[0])[0]
    fx['drop'] = drop.resize((max(1, round(drop.width * 0.6)), max(1, round(drop.height * 0.6))), Image.LANCZOS)
    sizes['top'] = C.pack(top, os.path.join(OUT, 'top'), max_w=1200)
    sizes['efekt'] = C.pack(fx, os.path.join(OUT, 'efekt'), max_w=1024)
    P['top'] = dict(parts=[dict(name=k, file='top#' + k, size=list(v.size), pivot=[0.5, 0.5]) for k, v in top.items()],
                    note='ball body spins (rotation in code); ball_shade and ball_hi stay fixed above it; stuck symbols are semboller#sym_* sprites '
                         'laid on the surface and rotated with the body; plate stays upright with the multiplier written from the glyph atlas',
                    diameter_design=dict(x1=60, x500=140), src=dict(ball=['ballfx'] + box_of('ballfx', 'ball'), ball_gold=['ballfx'] + box_of('ballfx', 'ball_gold'),
                                                                    plate=['ballfx'] + box_of('ballfx', 'plate'), ball_shade='code', ball_hi='code'))
    P['efekt'] = dict(parts=[dict(name=k, file='efekt#' + k, size=list(v.size), pivot=[0.5, 0.5]) for k, v in fx.items()],
                      note='soft rays, glow and vignette come from the generated textures of sahne/efekt.js (isin, yumusak, halka); these are the painted, game-specific ones')
    sizes['glif'] = C.pack(gl, os.path.join(OUT, 'glif'), max_w=1100)
    P['glif'] = dict(file='glif', cap_height=120, glyphs=met, map={'x': 'mul', '+': 'plus', '.': 'dot', ',': 'comma'},
                     note='dy = how far the glyph bottom sits below the baseline; key in the atlas is g_<name>; no minus sign painted')
    # ---- scenery
    pr = {}
    for nm, src, wpx in [('skyline', ('props', 'skyline'), 1100), ('cloud', ('props', 'cloud'), 600), ('ridge', ('props', 'ridge'), 760),
                         ('saguaro', ('props', 'saguaro'), 200), ('barrel', ('props', 'barrel'), 150), ('shrub', ('props', 'shrub'), 220),
                         ('tumbleweed', ('props', 'tumbleweed'), 170), ('post', ('props', 'post'), 50), ('rock', ('props', 'rock'), 220),
                         ('marquee', ('frame', 'marquee'), 384), ('roadsign', ('frame', 'roadsign'), 300), ('milestone', ('hero', 'milestone'), 200),
                         ('carpet', ('hero', 'carpet'), 400), ('roller', ('hero', 'roller'), 420)]:
        im = load(*src)
        if src[0] == 'frame':
            a = np.asarray(im).copy(); ai = a.astype(int)
            a[(ai[..., 1] > ai[..., 0] + 45) & (ai[..., 1] > ai[..., 2] + 45), 3] = 0
            im = Image.fromarray(a, 'RGBA')
        im = C.trim(im)[0]
        pr[nm] = im.resize((wpx, round(im.height * wpx / im.width)), Image.LANCZOS) if im.width > wpx else im
    sizes['sahne'] = C.pack(pr, os.path.join(OUT, 'sahne'), max_w=1500)
    P['sahne'] = dict(parts=[dict(name=k, file='sahne#' + k, size=list(v.size), pivot=[0.5, 1.0]) for k, v in pr.items()],
                      layers='far = bg/bg.jpg (sky, moon, mesas, dunes, road); mid = skyline, cloud, saguaro, barrel; near = ridge, shrub, rock, post, tumbleweed')
    fr, fmeta = frame_build2()
    sizes['cerceve'] = (fr.size, save_webp(fr, os.path.join(OUT, 'cerceve.webp'), 90))
    P['cerceve'] = dict(file='cerceve.webp', note='v1.1.0 two-storey gantry, one piece with a transparent interior and an open upper storey; '
                        'the scene draws the flat board panel under it. inner = grid rectangle in texture pixels (hole inset 4 px); design = placement in the 1280x720 composition', **fmeta)
    bg = bg_main()
    os.makedirs(os.path.join(OUT, 'bg'), exist_ok=True)
    # 26 Nov 2026 (animation agent): the violet dusk matched BG6's palette. All five scenes are now regrades of the painted plate
    # made by art/bg_regrade.py (turquoise -> orange sunset over clay sand; navy night; red velvet; gold; dark).
    import bg_regrade
    bgs = bg_regrade.build(bg)
    for nm, im in bgs.items():
        im.save(os.path.join(OUT, 'bg', nm + '.jpg'), quality=86, optimize=True)
        sizes['bg/' + nm] = (im.size, os.path.getsize(os.path.join(OUT, 'bg', nm + '.jpg')))
    P['arkaplan'] = dict(files={kk: 'bg/' + kk + '.jpg' for kk in bgs}, size=list(bg.size), horizon_y=bg_regrade.HORIZON, grade='bg_regrade.py',
                         note=bg_regrade.NOTE)
    lg = C.trim(logo_fixed())[0]
    tt = {'logo': lg.resize((640, round(lg.height * 640 / lg.width)), Image.LANCZOS)}
    for nm in ('title_on_a_roll', 'title_high_roller'):
        t = C.trim(load('logo', nm))[0]; tt[nm] = t.resize((560, round(t.height * 560 / t.width)), Image.LANCZOS)
    sizes['logo'] = C.pack(tt, os.path.join(OUT, 'logo'), max_w=1210)
    P['logo'] = dict(parts=[dict(name=kk, file='logo#' + kk, size=list(v.size), pivot=[0.5, 0.5], src=['logo'] + box_of('logo', kk)) for kk, v in tt.items()],
                     note='logo: the coin letter was repainted in code (crown coin pasted over a currency sign). Bonus titles are written from the glyph atlas.')
    json.dump(P, open(os.path.join(ART, 'parcalar.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    json.dump(P, open(os.path.join(OUT, 'parcalar.json'), 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    tot = 0
    for kname, v in sizes.items():
        print(kname, v); tot += v[1]
    print('assets total KB', round(tot / 1024))
    return P
