# Mimic Overbite (AW21) art build: raw generated sheets (gen/raw/*.png) -> keyed, cut, named game textures in out/.
# Usage: python tools/build.py   (writes out/**, out/layout.json, out/_manifest.json)
import sys, os, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from keylib import key_green, comps, take, trim

ART = os.path.dirname(HERE)
RAW = os.path.join(ART, 'gen', 'raw')
OUT = os.path.join(ART, 'out')
MAN = {}          # rel path -> {w, h, note}

C = 70            # landscape cell (game px at 1280x720)
CP = 78           # portrait cell (game px at 720x1280)
TEX = 1.5         # chest/teeth/eye textures are TEX x landscape game px (105 px per cell)
TC = C * TEX      # texture px per cell
SQ = 256          # symbol canvas (square, one cell)
FILL = 0.87       # symbol long side / cell


def raw(n):
    return Image.open(os.path.join(RAW, n + '.png')).convert('RGB')


def save(im, rel, note='', q=92):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if rel.endswith('.webp'):
        im.save(p, 'WEBP', quality=q, method=6)
    elif rel.endswith('.jpg'):
        im.convert('RGB').save(p, quality=q)
    else:
        im.save(p)
    MAN[rel] = dict(w=im.width, h=im.height, note=note)
    return im


def reading(cs, gap=90):
    """Components in reading order (rows by centre y, then x)."""
    cs = sorted(cs, key=lambda c: c['cy'])
    rows, cur = [], [cs[0]]
    for c in cs[1:]:
        if c['cy'] - cur[-1]['cy'] > gap:
            rows.append(cur); cur = [c]
        else:
            cur.append(c)
    rows.append(cur)
    return [c for r in rows for c in sorted(r, key=lambda c: c['cx'])]


def nearest(cs, x, y):
    return min(cs, key=lambda c: (c['cx'] - x) ** 2 + (c['cy'] - y) ** 2)


def rs(im, w, h=None):
    if h is None:
        h = round(im.height * w / im.width)
    return im.resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS)


def arr(im):
    return np.asarray(im).astype(np.float32)


def img(a):
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


def hue_range_shift(im, centre, width, deg, sat_min=0.3):
    """Rotate hue only for saturated pixels whose hue is within +-width of centre (leaves copper rims and rivets alone)."""
    a = arr(im)
    hsv = np.asarray(Image.fromarray(a[..., :3].astype(np.uint8), 'RGB').convert('HSV')).astype(np.float32)
    h = hsv[..., 0] * 360 / 255
    s = hsv[..., 1] / 255
    d = np.abs((h - centre + 180) % 360 - 180)
    w = (np.clip((s - sat_min) / 0.15, 0, 1) * np.clip((width - d) / 12, 0, 1))[..., None]
    hsv2 = hsv.copy()
    hsv2[..., 0] = ((h + deg) % 360) * 255 / 360
    sh = np.asarray(Image.fromarray(hsv2.astype(np.uint8), 'HSV').convert('RGB')).astype(np.float32)
    a[..., :3] = a[..., :3] * (1 - w) + sh * w
    return img(a)


def gold_map(im):
    """Ivory tooth -> polished gold with the same silhouette (luminance mapped onto a gold ramp)."""
    a = arr(im)
    L = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11) / 255
    L = np.clip((L - 0.12) / 0.8, 0, 1)
    stops = np.array([[0, 40, 22, 6], [0.35, 150, 88, 14], [0.62, 228, 165, 38], [0.82, 255, 216, 92], [1.0, 255, 250, 210]], np.float32)
    out = a.copy()
    for ch in range(3):
        out[..., ch] = np.interp(L, stops[:, 0], stops[:, ch + 1])
    return img(out)


def lum_alpha_soft(im, rad):
    return im.filter(ImageFilter.GaussianBlur(rad))


# ---------------------------------------------------------------- symbols
SYM = ['10', 'J', 'Q', 'K', 'A', 'goblet', 'potion', 'gem', 'skull', 'pouch', 'wild', 'bonus', 'bonus_blank', 'wild_blank', 'coin']
SYMX = {}   # name -> (scale, ox, oy) from trimmed sprite to the SQ canvas


def to_canvas(sp, name):
    s = FILL * SQ / max(sp.width, sp.height)
    w, h = round(sp.width * s), round(sp.height * s)
    ox, oy = (SQ - w) // 2, (SQ - h) // 2
    can = Image.new('RGBA', (SQ, SQ), (0, 0, 0, 0))
    can.alpha_composite(rs(sp, w, h), (ox, oy))
    SYMX[name] = (s, ox, oy)
    return can


def part_canvas(sp_part, name):
    s, ox, oy = SYMX[name]
    can = Image.new('RGBA', (SQ, SQ), (0, 0, 0, 0))
    can.alpha_composite(rs(sp_part, sp_part.width * s, sp_part.height * s), (ox, oy))
    return can


def build_symbols():
    k = key_green(raw('s1'), t_bg=150, gmin=200, hole_dom=190)
    cs, lab = comps(k, min_area=400, join=3)
    cs = reading(cs)
    assert len(cs) == 15, len(cs)
    sprites = {}
    for name, c in zip(SYM, cs):
        sp, _ = take(k, lab, [c], pad=2)
        sp, _ = trim(sp)
        if name == '10':
            sp = hue_range_shift(sp, 205, 30, -24)      # sky blue -> turquoise, away from the sapphire
        if name == 'J':
            sp = hue_range_shift(sp, 85, 25, -14)       # olive lime -> chartreuse, away from the potion
        sprites[name] = sp
        if name == 'coin':
            save(rs(sp, 128), 'fx/coin.webp', 'gold coin with bite (fountains, tongue, belch)')
            continue
        save(to_canvas(sp, name), 'sym/%s.webp' % name, 'symbol, %d px canvas = one cell, long side %.0f%%' % (SQ, FILL * 100))
    symbol_parts(sprites)
    return sprites


def symbol_parts(sp):
    # potion: cork separate
    p = sp['potion']; a = arr(p)
    hsv = np.asarray(p.convert('RGB').convert('HSV')).astype(np.float32)
    h = hsv[..., 0] * 360 / 255; s = hsv[..., 1] / 255; v = hsv[..., 2] / 255
    cork = (h > 12) & (h < 48) & (s > 0.25) & (v > 0.25) & (a[..., 3] > 30)
    cork[int(p.height * 0.32):] = False
    lab, n = ndi.label(ndi.binary_closing(cork, iterations=2))
    big = np.argmax(ndi.sum(cork, lab, range(1, n + 1))) + 1
    cm = ndi.binary_dilation(lab == big, iterations=1) & (a[..., 3] > 0)
    ys, xs = np.nonzero(cm)
    ca = a.copy(); ca[..., 3] = np.where(cm, a[..., 3], 0)
    ba = a.copy(); ba[..., 3] = np.where(cm, 0, a[..., 3])
    # the neck under the cork: dark green glass instead of a hole (only below the glass lip, i.e. the lower 45 % of the cork)
    neck = cm & (np.arange(p.height)[:, None] > ys.min() + 0.55 * (ys.max() - ys.min()))
    neck = ndi.binary_erosion(neck, iterations=2)
    ba[..., :3][neck] = [38, 78, 64]; ba[..., 3][neck] = 225
    save(part_canvas(img(ba), 'potion'), 'sym/potion_body.webp', 'potion without cork')
    save(part_canvas(img(ca), 'potion'), 'sym/potion_cork.webp', 'cork, pops off')
    SYMPARTS['potion_cork'] = canvas_pt('potion', xs.mean(), ys.max())

    # skull: lower jaw separate, dark mouth painted on the head behind it
    p = sp['skull']; a = arr(p); H, W = a.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    yb = np.where((xx < 0.24 * W) | (xx > 0.87 * W), 0.635 * H, 0.705 * H)
    jaw = (yy > yb) & (a[..., 3] > 0)
    ja = a.copy(); ja[..., 3] = np.where(jaw, a[..., 3], 0)
    ha = a.copy(); ha[..., 3] = np.where(jaw, 0, a[..., 3])
    mouth = jaw & (yy < 0.705 * H + 0.12 * H) & (xx > 0.27 * W) & (xx < 0.8 * W)
    mouth = ndi.binary_erosion(mouth, iterations=2)
    ha[..., :3][mouth] = [44, 22, 26]; ha[..., 3][mouth] = 255
    save(part_canvas(img(ha), 'skull'), 'sym/skull_head.webp', 'skull without lower jaw (dark mouth behind it)')
    save(part_canvas(img(ja), 'skull'), 'sym/skull_jaw.webp', 'lower jaw, hinge at left bolt')
    SYMPARTS['skull_jaw'] = canvas_pt('skull', 0.11 * W, 0.67 * H)

    # wild: upper denture separate (chatter), dark mouth on the base behind it
    p = sp['wild']; a = arr(p); H, W = a.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    top = (yy < 0.405 * H) & (xx > 0.2 * W) & (a[..., 3] > 0)
    ta = a.copy(); ta[..., 3] = np.where(top, a[..., 3], 0)
    ba = a.copy(); ba[..., 3] = np.where(top, 0, a[..., 3])
    inner = top & (yy > 0.22 * H) & (xx > 0.3 * W) & (xx < 0.9 * W)
    inner = ndi.binary_erosion(inner, iterations=5)
    ba[..., :3][inner] = [70, 18, 30]; ba[..., 3][inner] = 255
    save(part_canvas(img(ba), 'wild'), 'sym/wild_base.webp', 'WILD without upper denture (dark mouth behind it)')
    save(part_canvas(img(ta), 'wild'), 'sym/wild_top.webp', 'upper denture, lifts / chatters')
    SYMPARTS['wild_top'] = canvas_pt('wild', 0.6 * W, 0.405 * H)

    # bonus: shackle separate, legs extended downward (hidden in the body at rest)
    p = sp['bonus']; a = arr(p); H, W = a.shape[:2]
    cut = int(0.245 * H)
    sa = np.zeros((H + 60, W, 4), np.float32)
    sa[:cut] = a[:cut]
    legs = a[cut - 8:cut]
    for k_ in range(0, 60 + 8, 8):
        sa[cut + k_:cut + k_ + 8] = legs[:min(8, H + 60 - cut - k_)]
    sa[cut + 60:] = 0
    ba = a.copy(); ba[:cut, :, 3] = 0
    shack = img(sa[:H])
    save(part_canvas(img(ba), 'bonus'), 'sym/bonus_body.webp', 'padlock body + ribbon')
    save(part_canvas(shack, 'bonus'), 'sym/bonus_shackle.webp', 'shackle, legs run on under the body (lift up to 0.18 cell)')
    SYMPARTS['bonus_shackle'] = canvas_pt('bonus', 0.5 * W, cut)


SYMPARTS = {}


def canvas_pt(name, x, y):
    s, ox, oy = SYMX[name]
    return [round(ox + x * s, 1), round(oy + y * s, 1)]


# ---------------------------------------------------------------- chest
def splice_rows(a, y_from, y_to, f=8):
    """Delete rows [y_from, y_to) with an f-row crossfade at the seam."""
    out = np.concatenate([a[:y_from], a[y_to:]], 0).copy()
    for i in range(f):
        t = (i + 1) / (f + 1)
        r = y_from - f + i
        out[r] = a[r] * (1 - t) + a[y_to - f + i] * t
    return out


def insert_rows(a, ya, E, f=10):
    """Repeat the band [ya, ya+E) once (length grows by E) with a crossfade at the seam."""
    out = np.concatenate([a[:ya + E], a[ya:]], 0).copy()
    for i in range(f):
        t = (i + 1) / (f + 1)
        r = ya + E - f + i
        out[r] = a[ya + E - f + i] * (1 - t) + a[ya - f + i] * t
    return out


def best_seam(a, lo, hi, period, cols):
    best, by = 1e9, lo
    for y in range(lo, hi):
        d = np.abs(a[y, cols, :3] - a[y + period, cols, :3]).mean() + np.abs(a[y - 4, cols, :3] - a[y + period - 4, cols, :3]).mean()
        if d < best:
            best, by = d, y
    return by


def opening(alpha):
    B = alpha > 128
    lab, n = ndi.label(~B)
    c = lab[B.shape[0] // 2, B.shape[1] // 2]
    ys, xs = np.nonzero(lab == c)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def build_body(body, open_h_cells, tag):
    a = arr(body)
    x0, y0, x1, y1 = opening(a[..., 3])
    H, W = a.shape[:2]
    # 1. thinner base: delete 40 rows inside it where the cut is least visible
    cols = np.nonzero(a[H - 20, :, 3] > 200)[0]
    yc = best_seam(a, y1 + 10, H - 60, 40, cols)
    a = splice_rows(a, yc, yc + 40)
    # 2. taller walls: repeat a band of wall rows so the opening reaches open_h_cells
    ow = x1 - x0
    need = round(ow / 7.08 * open_h_cells) - (y1 - y0)
    wall_cols = np.r_[0:x0, x1:W]
    wall_cols = wall_cols[a[(y0 + y1) // 2, wall_cols, 3] > 200]
    while need > 0:
        E = min(need, (y1 - y0) - 60)
        ya = best_seam(a, y0 + 30, y1 - 30 - E, E, wall_cols)
        a = insert_rows(a, ya, E)
        y1 += E; need -= E
    im = img(a)
    k = TC * 7.08 / ow
    im = rs(im, im.width * k, im.height * k)
    ox0, oy0, ox1, oy1 = opening(np.asarray(im)[..., 3])
    return im, (ox0, oy0, ox1, oy1)


def build_chest():
    k1 = key_green(raw('c1')); c1, l1 = comps(k1, min_area=400, join=3)
    k2 = key_green(raw('c2')); c2, l2 = comps(k2, min_area=400, join=3)
    k3 = key_green(raw('c3')); c3, l3 = comps(k3, min_area=400, join=3)
    T = {}

    def cut(k, lab, c):
        im, _ = take(k, lab, [c], pad=2)
        return trim(im)[0]

    body = cut(k2, l2, nearest(c2, 461, 632))
    lid = cut(k2, l2, nearest(c2, 462, 151))
    inner = cut(k1, l1, nearest(c1, 1245, 245))
    hinge = cut(k1, l1, nearest(c1, 1084, 556))
    corner = cut(k1, l1, nearest(c1, 1420, 583))
    lowt = cut(k2, l2, nearest(c2, 1207, 171))
    tongue = [cut(k2, l2, nearest(c2, x, 490)) for x in (1036, 1231, 1403)]
    lock = cut(k2, l2, nearest(c2, 1048, 841))
    lockg = cut(k2, l2, nearest(c2, 1306, 841))
    top7 = sorted([c for c in c3 if c['cy'] < 330], key=lambda c: c['cx'])
    assert len(top7) == 7
    teeth = [cut(k3, l3, c) for c in top7]
    cracked = cut(k3, l3, nearest(c3, 198, 480))
    crown = cut(k3, l3, nearest(c3, 508, 478))
    eye = cut(k3, l3, nearest(c3, 862, 481))
    pupil = cut(k3, l3, nearest(c3, 1089, 488))
    eyelid = cut(k3, l3, nearest(c3, 1303, 483))
    chains = [cut(k3, l3, nearest(c3, x, 810)) for x in (1185, 1323)]
    heaps = [cut(k3, l3, nearest(c3, x, 845)) for x in (281, 832)]

    # body: 6 rows (+ teeth band + under-lid) and Open Wide 8 rows
    OPEN6 = 6.9
    b6, o6 = build_body(body, OPEN6, '6')
    b8, o8 = build_body(body, OPEN6 + 2, '8')
    save(b6, 'chest/body.webp', 'chest body frame, opening = teeth band + 7x6 grid')
    save(b8, 'chest/body_open8.webp', 'Open Wide body, opening = teeth band + 7x8 grid')
    T['body'] = dict(size=b6.size, opening=o6)
    T['body_open8'] = dict(size=b8.size, opening=o8)

    # lid: as wide as the body + 3 %, squashed to 85 % height (keeps the header low enough for a 70 px cell)
    LW = b6.width * 1.03
    sl = LW / lid.width
    lidt = rs(lid, LW, lid.height * sl * 0.85)
    save(lidt, 'chest/lid.webp', 'lid (upper jaw), hinge at the top edge centre')
    la = np.asarray(lidt)[..., 3] > 128
    lab, n = ndi.label(~la)
    holes = []
    for i, sl_ in enumerate(ndi.find_objects(lab)):
        ys, xs = sl_
        if ys.start > 0 and xs.start > 0 and ys.stop < la.shape[0] and xs.stop < la.shape[1] and (xs.stop - xs.start) > 20:
            holes.append([(xs.start + xs.stop) / 2, (ys.start + ys.stop) / 2, xs.stop - xs.start, ys.stop - ys.start])
    holes.sort()
    T['lid'] = dict(size=lidt.size, holes=holes)

    # eyes (behind the lid holes): eyeball 1.12 x hole, pupil and eyelid on the same scale, squashed like the lid
    hw = np.mean([h[2] for h in holes])
    se = hw * 1.14 / eye.width
    eyet = rs(eye, eye.width * se, eye.height * se * 0.85)
    pupt = rs(pupil, pupil.width * se, pupil.height * se * 0.85)
    lidE = rs(eyelid, eyelid.width * se, eyelid.height * se * 0.85)
    save(eyet, 'chest/eye.webp', 'eyeball (no pupil), behind lid hole')
    save(pupt, 'chest/pupil.webp', 'slit pupil, slides inside the eyeball')
    save(lidE, 'chest/eyelid.webp', 'eyelid disc, scale sy 0->1 from the top for a blink')
    T['eye'] = dict(size=eyet.size); T['pupil'] = dict(size=pupt.size); T['eyelid'] = dict(size=lidE.size)

    # teeth: 7 ivory + gold versions (same silhouette), cracked, crown
    tw = 0.92 * TC
    for i, t in enumerate(teeth):
        tt = rs(t, tw)
        save(tt, 'chest/tooth%d.webp' % (i + 1), 'upper molar column %d, ivory (x1)' % (i + 1))
        save(gold_map(tt), 'chest/tooth%d_gold.webp' % (i + 1), 'same molar plated gold (mask-wipe from ivory)')
        T['tooth%d' % (i + 1)] = dict(size=tt.size)
    ct = rs(cracked, tw)
    save(ct, 'chest/tooth_cracked.webp', 'cracked molar (optional state)')
    crt = rs(crown, 0.8 * TC)
    save(crt, 'chest/crown.webp', 'gold king crown for the x100 molar')
    T['crown'] = dict(size=crt.size)

    # lower teeth: strip + mirrored strip, each beside the lock plate
    lt = rs(lowt, lowt.width * (0.5 * TC) / lowt.height)
    save(lt, 'chest/teeth_low.webp', 'lower teeth strip (left of lock); mirror it for the right side')
    T['teeth_low'] = dict(size=lt.size)

    # tongue chain
    tws = 0.85 * TC / tongue[0].width
    for nm, tg in zip('ABC', tongue):
        tt = rs(tg, tg.width * tws)
        save(tt, 'chest/tongue_%s.webp' % nm, 'tongue segment %s (A root, C tip with coins)' % nm)
        T['tongue_' + nm] = dict(size=tt.size)

    # ornaments
    lk = rs(lock, lock.width * (0.95 * TC) / lock.height)
    save(lk, 'chest/lock.webp', 'lock plate on the base centre')
    save(rs(lockg, lk.width), 'chest/lock_glow.webp', 'lock plate, keyhole glowing (bonus tension)')
    T['lock'] = dict(size=lk.size)
    hg = rs(hinge, 0.75 * TC)
    save(hg, 'chest/hinge.webp', 'brass hinge (left; mirror for right)')
    T['hinge'] = dict(size=hg.size)
    save(rs(corner, 0.6 * TC), 'chest/corner.webp', 'copper corner guard (spare)')

    # board floor: the chest's inside back wall, stretched to the opening, darkened to a calm plum
    ia = arr(inner)
    ia[..., :3] *= 0.92
    fl = img(ia)
    fw, fh = o6[2] - o6[0], o6[3] - o6[1]
    save(rs(fl, fw + 8, fh + 8), 'chest/floor.webp', 'board floor / mouth inside (behind teeth and grid)')
    save(rs(fl, o8[2] - o8[0] + 8, o8[3] - o8[1] + 8), 'chest/floor_open8.webp', 'board floor for Open Wide')
    # wall tile for animated stretching (cut from the body wall)
    T['floor'] = dict(size=(fw + 8, fh + 8))

    # props
    for i, ch in enumerate(chains):
        save(rs(ch, ch.width * 0.9), 'bg/chain%d.webp' % (i + 1), 'hanging chain (mid parallax, sways from the top)')
    for i, hp in enumerate(heaps):
        save(rs(hp, hp.width * 0.75), 'bg/coins%d.webp' % (i + 1), 'coin heap (near parallax, floor corner)')
    return T


# ---------------------------------------------------------------- layout (positions in game px, textures drawn at 1/TEX)
def layout(T, cell, W, H, top, cx):
    s = cell / TC                                # texture px -> game px
    bw, bh = T['body']['size']; o = T['body']['opening']
    lw, lh = T['lid']['size']
    L = {}
    lid_x = cx - lw * s / 2; lid_y = top
    lid_bottom = lid_y + lh * s
    grid_top = lid_bottom + 0.66 * cell + 0.03 * cell
    grid_x = cx - 3.5 * cell
    open_top = grid_top - 0.03 * cell - 0.66 * cell - 0.15 * cell - 0.03 * cell
    body_x = cx - (o[0] + (o[2] - o[0]) / 2) * s
    body_y = open_top - o[1] * s
    L['grid'] = [round(grid_x, 1), round(grid_top, 1), 7 * cell, 6 * cell]
    L['body'] = [round(body_x, 1), round(body_y, 1), round(bw * s, 1), round(bh * s, 1)]
    L['floor'] = [round(body_x + (o[0] - 4) * s, 1), round(open_top - 4 * s, 1), round(T['floor']['size'][0] * s, 1), round(T['floor']['size'][1] * s, 1)]
    L['lid'] = [round(lid_x, 1), round(lid_y, 1), round(lw * s, 1), round(lh * s, 1)]
    L['lid_hinge'] = [round(cx, 1), round(lid_y + 0.25 * lh * s, 1)]
    eyes = []
    ew, eh = T['eye']['size']
    for hx, hy, hw, hh in T['lid']['holes']:
        eyes.append([round(lid_x + hx * s, 1), round(lid_y + hy * s, 1)])
    L['eyes_centre'] = eyes
    L['eye_size'] = [round(ew * s, 1), round(eh * s, 1)]
    teeth = []
    for i in range(7):
        tw, th = T['tooth%d' % (i + 1)]['size']
        teeth.append([round(grid_x + (i + 0.5) * cell, 1), round(grid_top - 0.03 * cell - th * s, 1)])
    L['teeth_topcentre'] = teeth                  # pivot top-centre; bottom edge sits just above the grid
    L['tooth_size'] = [round(T['tooth1']['size'][0] * s, 1), round(T['tooth1']['size'][1] * s, 1)]
    body_bottom = body_y + bh * s
    L['frame_box'] = [round(min(body_x, lid_x), 1), round(lid_y, 1), round(max(body_x + bw * s, lid_x + lw * s), 1), round(body_bottom, 1)]
    base_top = open_top + (o[3] - o[1]) * s
    kw, kh = T['lock']['size']
    L['lock'] = [round(cx - kw * s / 2, 1), round(base_top + (body_bottom - base_top) / 2 - kh * s / 2, 1), round(kw * s, 1), round(kh * s, 1)]
    tlw, tlh = T['teeth_low']['size']
    L['teeth_low_L'] = [round(cx - kw * s / 2 - tlw * s + 4, 1), round(base_top - 0.05 * cell, 1), round(tlw * s, 1), round(tlh * s, 1)]
    L['teeth_low_R'] = [round(cx + kw * s / 2 - 4, 1), round(base_top - 0.05 * cell, 1), round(tlw * s, 1), round(tlh * s, 1), 'mirrored']
    hw_, hh_ = T['hinge']['size']
    L['hinge_L'] = [round(body_x - hw_ * s * 0.35, 1), round(lid_bottom - hh_ * s * 0.55, 1), round(hw_ * s, 1), round(hh_ * s, 1)]
    L['hinge_R'] = [round(body_x + bw * s - hw_ * s * 0.65, 1), round(lid_bottom - hh_ * s * 0.55, 1), round(hw_ * s, 1), round(hh_ * s, 1), 'mirrored']
    # tongue: lolls out of the left corner of the mouth under the lid and hangs down the outside of the left wall (far from the bar zone)
    L['tongue_root'] = [round(body_x + 0.16 * cell, 1), round(lid_bottom - 0.12 * cell, 1)]   # out of the left mouth corner, under the lid
    L['tongue_rot_deg'] = [24, 10, -8]            # A, B, C local rotations (texture points down, positive = clockwise)
    L['scale_tex_to_game'] = round(s, 4)
    return L


def build_all():
    os.makedirs(OUT, exist_ok=True)
    build_symbols()
    T = build_chest()
    LAY = dict(land=layout(T, C, 1280, 720, 2, 640), port=layout(T, CP, 720, 1280, 150, 360))
    json.dump(dict(cell=dict(land=C, port=CP), tex_px_per_cell=TC, textures=T, symparts=SYMPARTS, layout=LAY), open(os.path.join(OUT, 'layout.json'), 'w'), indent=1, default=lambda o: o.item() if hasattr(o, 'item') else list(o))
    json.dump(MAN, open(os.path.join(OUT, '_manifest.json'), 'w'), indent=1)
    print(json.dumps(LAY['land'], indent=0)[:1500])


if __name__ == '__main__':
    build_all()
