"""BG6 Eye Owe You - art build.
  python build.py            cut sheets -> sprites -> game/assets/art (webp + atlas json) -> art/parcalar.json -> proofs
Sheets are cut by connected parts (kes.py), never along straight grid lines. All layout numbers are design pixels of the
1280x720 landscape scene; mascot/scene textures are exported at PX times that size."""
import json, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
import kes, sayfalar

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets', 'art'))
KANIT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..', 'orkestra', 'kanit'))
STORE = os.path.normpath(os.path.join(HERE, '..', 'store'))
RAW = os.path.join(HERE, 'gen', 'raw')
CUTS = os.path.join(HERE, 'cuts')
PX = 2                       # texture pixels per design pixel (mascot, frame, scene props)
SYM = 256                    # symbol canvas
BOARD = (22, 17, 42)         # flat board colour #16112A

# ---- layout (design px, 1280x720) -------------------------------------------------------------------------------
CELL, COLS, ROWS = 114, 5, 4
GX, GY = 355, 146                                   # top-left of the cell area
GW, GH = CELL * COLS, CELL * ROWS                   # 570 x 456
FRAME_K = 0.794 / 2                                 # frame art px -> design px (side band ~27)
EYE = (640, 58); SOCKET = 84                        # eye centre and socket diameter
LENS_CELL = (2, 1)                                  # rest pose: loupe on column 3, row 2
COUNTER_Y = 595                                     # top of the counter


def L(name):
    sh, nm = name.split('/')
    return Image.open(os.path.join(CUTS, sh, nm + '.png')).convert('RGBA')


def rs(im, k=None, size=None):
    if size is None:
        size = (max(1, round(im.width * k)), max(1, round(im.height * k)))
    return im.resize(size, Image.LANCZOS)


def alpha(im):
    return np.asarray(im)[..., 3]


def masked(im, m):
    a = np.asarray(im).copy()
    a[..., 3] = np.where(m, a[..., 3], 0)
    return Image.fromarray(a, 'RGBA')


def crop_box(im):
    bb = im.getbbox()
    return im.crop(bb), bb


def inpaint(im, m):
    """Fill masked pixels with the nearest unmasked opaque colour (flat cel fills continue cleanly)."""
    a = np.asarray(im).copy()
    ok = ~m & (a[..., 3] > 200)
    idx = ndi.distance_transform_edt(~ok, return_distances=False, return_indices=True)
    a[m, :3] = a[idx[0][m], idx[1][m], :3]
    return Image.fromarray(a, 'RGBA')


# ---- 1. cut every sheet -------------------------------------------------------------------------------------------
def cut_all():
    boxes = {}
    for sh, (c, r, tol, names) in sayfalar.GRID.items():
        rgba, _ = kes.matte(Image.open(os.path.join(RAW, sh + '.png')), tol=tol)
        os.makedirs(os.path.join(CUTS, sh), exist_ok=True)
        for nm, (img, box, ps) in kes.grid_cut(rgba, c, r, names).items():
            img.save(os.path.join(CUTS, sh, nm + '.png')); boxes[sh + '/' + nm] = box
    for sh, seeds in sayfalar.SEED.items():
        rgba, _ = kes.matte(Image.open(os.path.join(RAW, sh + '.png')), tol=sayfalar.KEYTOL[sh])
        os.makedirs(os.path.join(CUTS, sh), exist_ok=True)
        out, _ = kes.point_cut(rgba, seeds)
        for nm, (img, box) in out.items():
            img.save(os.path.join(CUTS, sh, nm + '.png')); boxes[sh + '/' + nm] = box
    json.dump(boxes, open(os.path.join(CUTS, 'kutular.json'), 'w'), indent=0)
    return boxes


# ---- 2. symbols -----------------------------------------------------------------------------------------------------
FILL = {'L1': 0.90, 'L2': 0.88, 'L3': 0.88, 'L4': 0.88, 'L5': 0.88, 'H4': 0.92, 'H3': 0.90, 'H2': 0.92, 'H1': 0.94,
        'W': 0.97, 'S': 0.97}


class Sym:
    """A symbol assembled from layers in source pixels; exported on a SYM canvas, all layers with one transform."""
    def __init__(self, sid):
        self.id, self.layers = sid, []          # (name, image, x, y, z, pivot, extra)

    def add(self, name, im, x=0, y=0, z=0, pivot=(0.5, 0.5), rest=True, **kw):
        self.layers.append(dict(ad=name, im=im, x=x, y=y, z=z, pivot=pivot, rest=rest, **kw)); return self

    def flat(self, only_rest=True):
        x1 = max(l['x'] + l['im'].width for l in self.layers if l['rest']); y1 = max(l['y'] + l['im'].height for l in self.layers if l['rest'])
        x0 = min(l['x'] for l in self.layers if l['rest']); y0 = min(l['y'] for l in self.layers if l['rest'])
        cv = Image.new('RGBA', (x1 - x0, y1 - y0), (0, 0, 0, 0))
        for l in sorted(self.layers, key=lambda l: l['z']):
            if l['rest'] or not only_rest:
                cv.alpha_composite(l['im'], (l['x'] - x0, l['y'] - y0))
        return cv, (x0, y0)


def ell(shape, cx, cy, rx, ry):
    yy, xx = np.mgrid[:shape[0], :shape[1]]
    return ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1


def box(shape, x0, y0, x1, y1):
    m = np.zeros(shape, bool); m[max(y0, 0):y1, max(x0, 0):x1] = True; return m


def below_line(shape, p, q):
    """True where a pixel lies below the line p->q (image coordinates, y down)."""
    yy, xx = np.mgrid[:shape[0], :shape[1]]
    return (q[0] - p[0]) * (yy - p[1]) - (q[1] - p[1]) * (xx - p[0]) > 0


def solid(m, it=4, min_area=400):
    """Drop hair-thin leftovers of a mask (outline slivers of the neighbouring part); keep the solid bodies."""
    core = ndi.binary_opening(m, iterations=it)
    lab, n = ndi.label(core)
    if n:
        areas = ndi.sum(core, lab, range(1, n + 1)); core = np.isin(lab, np.nonzero(areas >= min_area)[0] + 1)
    return ndi.binary_dilation(core, iterations=it + 2) & m


def build_symbols():
    S = {}
    fx = lambda n: L('s9_efekt/' + n)
    # --- L1 "10": the 0 overlaps the 1; the 1 gets a dark allowance under the 0 ---
    w = L('s1_semboller/L1'); sh = alpha(w).shape
    op = alpha(w) > 40
    lab, n = ndi.label(~op); best = None
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        if xs.min() > 0 and ys.min() > 0 and xs.max() < sh[1] - 1 and ys.max() < sh[0] - 1 and xs.mean() > 150 and (best is None or len(xs) > best[1]):
            best = ((xs.min() + xs.max()) / 2, len(xs))
    cx0 = best[0]; zero = np.zeros(sh, bool)
    for y in range(sh[0]):
        xs = np.nonzero(op[y])[0]
        if len(xs) and xs.max() > cx0 + 20:
            zero[y, max(int(2 * cx0 - xs.max()) - 2, 0):xs.max() + 1] = True
    zero &= alpha(w) > 0
    one = (alpha(w) > 0) & ~zero
    main = solid(one, 5, 3000)
    zero |= one & ~main; one = main                                           # stray outline slivers belong to the 0
    a = np.asarray(w).copy()
    pay = ndi.binary_dilation(one, iterations=8) & zero                     # allowance: outline-dark strip under the 0
    one_img = a.copy(); one_img[pay] = (10, 8, 14, 255); one_img[..., 3] = np.where(one | pay, one_img[..., 3], 0)
    s = Sym('L1').add('bir', Image.fromarray(one_img, 'RGBA'), z=1, pivot=(0.2, 1.0)).add('sifir', masked(w, zero), z=2, pivot=(0.68, 1.0))
    s.add('kivilcim', rs(fx('kivilcim'), 0.22), 215, 150, z=3, rest=False, not_='x4, 0 deliginden yukari')
    S['L1'] = s
    # --- L2 J: body + gem at the hook tip + sparkle drop ---
    w = L('s1_semboller/L2')
    s = Sym('L2').add('govde', w, z=1, pivot=(0.5, 1.0))
    gem = rs(fx('tas'), 0.30); s.add('tas', gem, 26, 232, z=2, rest=False, tint='#FF8FC6', not_='kanca ucunda kirpisan tas (olcek 1>1.3)')
    s.add('damla', rs(fx('damla'), 0.28), 40, 250, z=3, rest=False)
    S['L2'] = s
    # --- L3 Q: body with an open counter; eye parts behind it ---
    w = L('s1_semboller/L3'); al = alpha(w) < 40
    lab, n = ndi.label(al); hole = None
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        if xs.min() > 0 and ys.min() > 0 and xs.max() < w.width - 1 and ys.max() < w.height - 1 and len(xs) > 400:
            if hole is None or len(xs) > hole[4]: hole = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1, len(xs))
    hx, hy, hw, hh = hole[0], hole[1], hole[2] - hole[0], hole[3] - hole[1]
    cx, cy = hx + hw // 2, hy + hh // 2; d = int(max(hw, hh) * 1.25)
    s = Sym('L3')
    ball = rs(L('s2_parcalar/goz_kure'), size=(d, d)); s.add('goz_aki', ball, cx - d // 2, cy - d // 2, z=0)
    di = int(min(hw, hh) * 0.78); iris = rs(L('s2_parcalar/goz_iris'), size=(di, di)); s.add('iris', iris, cx - di // 2, cy - di // 2, z=1, not_='lupu izler <=3 px')
    dp = int(di * 0.46); pup = rs(L('s2_parcalar/goz_bebek'), size=(dp, dp)); s.add('bebek', pup, cx - dp // 2, cy - dp // 2, z=2)
    lid = L('s2_parcalar/q_kapak'); la = alpha(lid); wid = (la > 40).sum(1); base = int(np.argmax(wid)) + 6
    lid = lid.crop((0, 0, lid.width, base)); lw = int(hw * 1.5); lid = rs(lid, lw / lid.width)
    s.add('kapak', lid, cx - lw // 2, hy - lid.height + 2, z=3, pivot=(0.5, 0.0), not_='kirpma: y +%d px (govdenin arkasinda kayar)' % (hh + 4))
    s.add('govde', w, z=5, pivot=(0.5, 1.0))
    s.hole = (hx, hy, hw, hh)
    S['L3'] = s
    # --- L4 K: stem on top, two arms rooted under it ---
    w = L('s1_semboller/L4'); sh = alpha(w).shape; op = alpha(w) > 0
    def first_gap(y):
        gap = np.nonzero(~op[y, 60:])[0]; return 60 + gap[0] if len(gap) else sh[1]
    split = max(first_gap(y) for y in list(range(70, 96)) + list(range(sh[0] - 45, sh[0] - 12)) if first_gap(y) < 190) + 2   # right end of the stem serifs
    stem0 = (box(sh, 0, 0, split, sh[0]) | box(sh, 80, 0, 150, 66)) & op
    arms = solid(op & ~stem0, 3, 1500); stem = op & ~arms
    notch = min(((np.nonzero(~op[y, split:])[0][0] + split, y) for y in range(110, 200) if (~op[y, split:]).any()), default=(split, 152))
    lo = box(sh, 0, notch[1], sh[1], sh[0])
    roots = {}
    def with_root(m, key):                                                     # allowance: the arm root continues under the stem
        rows = np.nonzero(m[:, split:split + 4].any(1))[0]; roots[key] = (split, (rows.min() + rows.max()) / 2)
        return m | (box(sh, split - 22, rows.min(), split, rows.max() + 1) & op)
    up_m = with_root(arms & ~lo, 'u'); lo_m = with_root((arms & lo) | (arms & ndi.binary_dilation(lo, iterations=7)), 'l')
    s = Sym('L4').add('kol_alt', masked(w, lo_m), z=1, pivot_px=roots['l'], not_='kokunden uzar; pivot govde kenarinda').add('kol_ust', masked(w, up_m), z=2, pivot_px=roots['u'], not_='kokunden uzar (olcek 1>1.18); pivot govde kenarinda')
    s.add('govde', masked(w, stem), z=3, pivot=(0.2, 1.0))
    s.add('yildiz', rs(fx('patlama8'), 0.3), 205, 20, z=4, rest=False)
    S['L4'] = s
    # --- L5 A: body + crossbar overlay ---
    w = L('s1_semboller/L5'); sh = alpha(w).shape
    bar = masked(w, box(sh, 104, 176, 214, 218) & (alpha(w) > 0))
    s = Sym('L5').add('govde', w, z=1, pivot=(0.5, 1.0)).add('cubuk', bar, z=2, pivot=(0.5, 0.65), not_='1 px inip cikar')
    s.add('pirilti', rs(fx('pirilti4'), 0.4), 112, 60, z=3, rest=False, not_='delikten yukari cikan elmas piriltisi')
    S['L5'] = s
    # --- H4 cash roll: band-less roll + front arc of the rubber band + loose bills ---
    roll = L('s2_parcalar/tomar_govde'); band = L('s2_parcalar/lastik')
    ba = alpha(band) > 40; ys = np.nonzero(ba.any(1))[0]; mid = (ys.min() + ys.max()) // 2
    front = band.crop((0, mid, band.width, band.height))
    ra = alpha(roll) > 40; row = ra[int(roll.height * 0.55)]; xs = np.nonzero(row)[0]; rw = xs.max() - xs.min()
    k = (rw + 14) / front.width; front = rs(front, k)
    s = Sym('H4').add('govde', roll, z=1, pivot=(0.5, 1.0))
    s.add('lastik', front, xs.min() - 7, int(roll.height * 0.50), z=2, pivot=(0.5, 0.5), not_='gerilir (olcekX 1>1.2), kopup yukari firlar')
    bill = rs(L('s2_parcalar/banknot'), 0.42)
    for i, (bx, by) in enumerate([(20, 20), (110, -6), (160, 40)]):
        s.add('banknot%d' % (i + 1), bill, bx, by, z=3 + i, rest=False, not_='yukari suzulur, olcekX cevirmeli')
    S['H4'] = s
    # --- H3 glass eye: blank ball + iris + pupil (+ bloodshot swap) ---
    ball = L('s2_parcalar/goz_kure'); D = ball.width
    di = int(D * 0.60); dp = int(D * 0.27)
    s = Sym('H3').add('kure', ball, z=1, pivot=(0.5, 1.0))
    s.add('kanli', rs(L('s2_parcalar/goz_kanli'), size=ball.size), z=2, rest=False, not_='kazancta bir an belirir (alpha)')
    s.add('iris', rs(L('s2_parcalar/goz_iris'), size=(di, di)), (D - di) // 2, (ball.height - di) // 2, z=3, not_='lupu izler <=8 px')
    s.add('bebek', rs(L('s2_parcalar/goz_bebek'), size=(dp, dp)), (D - dp) // 2, (ball.height - dp) // 2, z=4, not_='1>1.6 buyur')
    s.add('yildiz', rs(fx('pirilti4'), 0.35), 50, 40, z=5, rest=False)
    S['H3'] = s
    # --- H2 gold tooth ---
    w = L('s1_semboller/H2')
    s = Sym('H2').add('govde', w, z=1, pivot=(0.5, 1.0))
    s.add('pirilti', rs(fx('pirilti4'), 0.45), 190, 8, z=3, rest=False, not_='kosede acilip kapanir; kazancta hucrenin %60ina buyur')
    hal = rs(fx('halka'), 0.9); s.add('halka1', hal, 44, 50, z=0, rest=False).add('halka2', hal, 44, 50, z=0, rest=False)
    S['H2'] = s
    # --- H1 diamond ring: band with claws + diamond ---
    bandr = L('s2_parcalar/yuzuk_halka'); dia = L('s2_parcalar/yuzuk_tas')
    dia = rs(dia, 0.80); bw = bandr.width
    dx = (bw - dia.width) // 2 + 2; overlap = 84
    s = Sym('H1').add('halka', bandr, 0, dia.height - overlap, z=1, pivot=(0.5, 1.0), not_='olcekY 1.08 uzar')
    s.add('tas', dia, dx, 0, z=2, pivot=(0.5, 0.9), not_='14 px yukselir, 1.25 buyur')
    for i in range(6):
        s.add('diken%d' % (i + 1), rs(fx('isin'), 0.5), bw // 2 - 24, 10, z=0, rest=False, rot=i * 60, pivot=(0.5, 1.0))
    s.add('pirilti1', rs(fx('pirilti4'), 0.3), 30, 10, z=4, rest=False).add('pirilti2', rs(fx('pirilti4'), 0.22), 230, 60, z=4, rest=False)
    S['H1'] = s
    # --- WILD: unlit plate, four lit letters, three balls ---
    w = L('s1_semboller/W'); a = np.asarray(w).astype(int); sh = a.shape[:2]
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    lime = (g > r + 12) & (g > 70) & (b < g - 30) & (al > 0) & box(sh, 0, 0, sh[1], 205)
    core = (g > 150) & lime
    lab, n = ndi.label(ndi.binary_dilation(core, iterations=3))
    comps = sorted([(sl[1].start, i + 1) for i, sl in enumerate(ndi.find_objects(lab)) if (lab[sl] == i + 1).sum() > 300])
    idx = ndi.distance_transform_edt(lab == 0, return_distances=False, return_indices=True); near = lab[idx[0], idx[1]]
    plate = a.copy(); v = (g / 255.0)[..., None]
    dark = (np.array([44, 62, 34]) * v + np.array([12, 12, 16]) * (1 - v))
    plate[lime, :3] = dark[lime].astype(int)
    roww = (al > 40).sum(1); balls_y = int(np.nonzero(roww > 0.7 * sh[1])[0].max()) + 3
    plate_m = box(sh, 0, 0, sh[1], balls_y) & (al > 0)
    plate_img = Image.fromarray(plate.astype(np.uint8), 'RGBA'); plate_img = masked(plate_img, plate_m)
    s = Sym('W')
    bm = (al > 0) & box(sh, 0, balls_y, sh[1], sh[0])
    lb, nb = ndi.label(bm); bcomps = sorted([(sl[1].start, i + 1) for i, sl in enumerate(ndi.find_objects(lb)) if (lb[sl] == i + 1).sum() > 200])
    for j, (_, bi) in enumerate(bcomps[:3]):
        m = lb == bi; top = np.nonzero(m[balls_y:balls_y + 3].any(0))[0]
        m = m | (box(sh, top.min(), balls_y - 12, top.max() + 1, balls_y) & (al > 0))      # allowance under the plate
        s.add('top%d' % (j + 1), masked(w, m), z=1, pivot=(0.5, 0.1), not_='2 px inip cikar; kazancta 8 px ziplar (ust pay levhanin altinda)')
    s.add('levha', plate_img, z=2, pivot=(0.5, 0.75), not_='harfler sonuk')
    for j, (_, ci) in enumerate(comps[:4]):
        m = lime & (near == ci)
        la = a.copy(); la[..., 3] = np.where(m, np.clip((g - 40) * 1.6, 0, 255), 0)
        s.add('harf_' + 'WILD'[j], Image.fromarray(la.astype(np.uint8), 'RGBA'), z=3, not_='yanik neon harf (alpha ile yan/son)')
    s.nletters, s.nballs = len(comps), len(bcomps)
    S['W'] = s
    # --- BONUS ticket: blank body, tear-off stub, stamp, rays behind ---
    w = L('s1_semboller/S'); a = np.asarray(w).astype(int); sh = a.shape[:2]
    lum = a[..., :3].mean(-1)
    txt = (lum < 105) & box(sh, 70, 52, 362, 200) & (a[..., 3] > 0)
    txt = ndi.binary_opening(txt, iterations=1)
    lab, n = ndi.label(txt); areas = ndi.sum(txt, lab, range(1, n + 1)); txt = np.isin(lab, np.nonzero(areas > 500)[0] + 1)
    grow = ndi.binary_dilation(txt, iterations=3)
    st = a.copy(); st[..., :3] = np.where(grow[..., None], np.minimum(st[..., :3], 40), st[..., :3])
    st[..., 3] = np.where(grow, np.clip((175 - lum) * 2.6, 0, 255), 0)
    stamp = Image.fromarray(st.astype(np.uint8), 'RGBA')
    wide = ndi.binary_dilation(txt, iterations=9) & (a[..., 3] > 250)
    flat = np.median(a[box(sh, 70, 52, 362, 200) & ~wide & (lum > 120)][:, :3], axis=0)
    ba = a.copy(); ba[wide, :3] = flat; blank = Image.fromarray(ba.astype(np.uint8), 'RGBA')
    stub_m = box(sh, 0, 0, 54, sh[0]) & (a[..., 3] > 0)
    s = Sym('S')
    rays = L('s2_parcalar/isin6'); rk = (w.width * 1.12) / rays.width; rays = rs(rays, rk)
    rx, ry = (w.width - rays.width) // 2, (w.height - rays.height) // 2
    lab, n = ndi.label(alpha(rays) > 40)
    k = 0
    for i, sl in enumerate(ndi.find_objects(lab)):
        if (lab[sl] == i + 1).sum() < 150: continue
        k += 1; s.add('isin%d' % k, masked(rays, lab == i + 1), rx, ry, z=0, rest=False, not_='arkadan acilir, sirayla uzar/kisalir (olcek, donme yok)')
    s.add('fis', masked(blank, ~stub_m), z=1, pivot=(0.5, 1.0)).add('kocan', masked(blank, stub_m), z=2, pivot=(0.07, 0.5), not_='delik cizgisinden asagi duser')
    s.add('damga', stamp, z=3, pivot=(0.57, 0.5), not_='inis: 1.6 > 1')
    for i, (cx_, cy_) in enumerate([(120, 40), (300, 205)]):
        s.add('delik%d' % (i + 1), rs(fx('murekkep'), 0.12), cx_, cy_, z=4, rest=False, not_='zimba deligi')
    S['S'] = s
    return S


def export_symbols(S):
    """256 canvas, centred, long side = FILL; parts share the symbol's transform."""
    whole, partsprites, recs = {}, {}, {}
    for sid, s in S.items():
        flat, (ox, oy) = s.flat()
        bb = flat.getbbox(); k = FILL[sid] * SYM / max(bb[2] - bb[0], bb[3] - bb[1])
        w2, h2 = round((bb[2] - bb[0]) * k), round((bb[3] - bb[1]) * k)
        offx, offy = (SYM - w2) / 2 - (bb[0] + ox) * k, (SYM - h2) / 2 - (bb[1] + oy) * k
        cv = Image.new('RGBA', (SYM, SYM), (0, 0, 0, 0))
        rec = []
        for l in sorted(s.layers, key=lambda l: l['z']):
            im, bbl = crop_box(l['im'])
            im2 = rs(im, k); px, py = offx + (l['x'] + bbl[0]) * k, offy + (l['y'] + bbl[1]) * k
            if l['rest']:
                cv.alpha_composite(im2, (round(px), round(py)))
            key = sid + '_' + l['ad']
            partsprites[key] = im2
            rec.append({'ad': l['ad'], 'kare': key, 'x': round(px, 1), 'y': round(py, 1), 'w': im2.width, 'h': im2.height,
                        'pivot': ([round((l['pivot_px'][0] - l['x'] - bbl[0]) * k, 1), round((l['pivot_px'][1] - l['y'] - bbl[1]) * k, 1)] if 'pivot_px' in l
                                  else [round(l['pivot'][0] * im2.width, 1), round(l['pivot'][1] * im2.height, 1)]), 'z': l['z'],
                        'dinlenmede_gorunur': l['rest'], 'ebeveyn': None,
                        **({'rot': l['rot']} if 'rot' in l else {}), **({'tint': l['tint']} if 'tint' in l else {}),
                        **({'not': l['not_']} if 'not_' in l else {})})
        whole[sid] = cv; recs[sid] = rec
    return whole, partsprites, recs


# ---- 3. frame (9-slice with mirrored inserts, so rivets stay round) ----------------------------------------------------------
def stretch_strip(strip, target, axis, brass):
    """Lengthen a strip along `axis` by inserting mirrored copies of its middle part; cuts fall on rivet-free lines."""
    a = np.asarray(strip); n = a.shape[axis]
    if target <= n:
        return rs(strip, size=(target, strip.height) if axis == 1 else (strip.width, target))
    safe = ~ndi.binary_dilation(brass.any(1 - axis), iterations=7)
    extra = target - n
    c = min(np.nonzero(safe)[0], key=lambda i: abs(i - n // 2))
    out = [a.take(range(0, c), axis)]
    while extra > 0:
        want = min(extra // 2, c - 8)
        cands = [i for i in np.nonzero(safe)[0] if i < c]
        p0 = min(cands, key=lambda i: abs((c - i) - want))
        P = a.take(range(p0, c), axis)
        out += [np.flip(P, axis), P]; extra -= 2 * (c - p0)
        if c - p0 < 4: break
    out.append(a.take(range(c, n), axis))
    im = Image.fromarray(np.concatenate(out, axis), 'RGBA')
    return rs(im, size=(target, im.height) if axis == 1 else (im.width, target))


def build_frame(iw, ih, k):
    """Frame around an interior of iw x ih texture px; art scaled by k. Returns (image, interior box, panel colour)."""
    f = L('s5_cerceve/cerceve'); a = np.asarray(f).astype(int); H, W = a.shape[:2]
    pc = a[H // 2, W // 2, :3]
    pm = (np.abs(a[..., :3] - pc).sum(-1) < 40) & (a[..., 3] > 200)
    lab, n = ndi.label(pm); big = np.argmax(ndi.sum(pm, lab, range(1, n + 1))) + 1; panel = lab == big
    xi = np.nonzero(panel.mean(0) > 0.5)[0]; yi = np.nonzero(panel.mean(1) > 0.5)[0]
    ix0, iy0, ix1, iy1 = xi.min(), yi.min(), xi.max() + 1, yi.max() + 1
    fa = np.asarray(f).copy(); fa[panel, 3] = 0                          # interior transparent; the board is drawn under the frame
    soft = ndi.binary_dilation(panel, iterations=1) & ~panel
    f2 = Image.fromarray(fa, 'RGBA')
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    brass = (r > 150) & (g > 100) & (b < 120) & (r - b > 70) & (a[..., 3] > 200)
    CX, CY = 150, 138                                                   # corner blocks hold the brass plates
    need_w, need_h = round(iw / k), round(ih / k)                       # interior size in art px
    tw, th = need_w + ix0 + (W - ix1), need_h + iy0 + (H - iy1)
    out = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    midw, midh = tw - 2 * CX, th - 2 * CY
    top = stretch_strip(f2.crop((CX, 0, W - CX, iy0 + 30)), midw, 1, brass[0:iy0 + 30, CX:W - CX])
    bot = stretch_strip(f2.crop((CX, iy1 - 30, W - CX, H)), midw, 1, brass[iy1 - 30:H, CX:W - CX])
    lef = stretch_strip(f2.crop((0, CY, ix0 + 30, H - CY)), midh, 0, brass[CY:H - CY, 0:ix0 + 30])
    rig = stretch_strip(f2.crop((ix1 - 30, CY, W, H - CY)), midh, 0, brass[CY:H - CY, ix1 - 30:W])
    out.alpha_composite(top, (CX, 0)); out.alpha_composite(bot, (CX, th - bot.height))
    out.alpha_composite(lef, (0, CY)); out.alpha_composite(rig, (tw - rig.width, CY))
    for (sx, sy, dx, dy) in [(0, 0, 0, 0), (W - CX, 0, tw - CX, 0), (0, H - CY, 0, th - CY), (W - CX, H - CY, tw - CX, th - CY)]:
        out.alpha_composite(f2.crop((sx, sy, sx + CX, sy + CY)), (dx, dy))
    res = rs(out, k)
    inner = [round(ix0 * k), round(iy0 * k), round(ix0 * k) + iw, round(iy0 * k) + ih]
    return res, inner, tuple(int(v) for v in pc)


def build_bar(height, k=0.30):
    """Thin brass reel divider: caps kept, shaft stretched."""
    b = L('s5_cerceve/demir'); cap = 70
    t = rs(b.crop((0, 0, b.width, cap)), k); bt = rs(b.crop((0, b.height - cap, b.width, b.height)), k)
    mid = rs(b.crop((0, cap, b.width, b.height - cap)), size=(t.width, max(1, height - t.height - bt.height)))
    out = Image.new('RGBA', (t.width, height), (0, 0, 0, 0))
    out.alpha_composite(t, (0, 0)); out.alpha_composite(mid, (0, t.height)); out.alpha_composite(bt, (0, height - bt.height))
    return out


# ---- 4. mascot ---------------------------------------------------------------------------------------------------------------
def lid_fill(lid, up, ext):
    """Eyelid slides behind the head: erase its outer outline and extend it with plain skin so no edge shows in the socket."""
    a = np.asarray(lid).copy(); H, W = a.shape[:2]; op = a[..., 3] > 128
    skin = np.median(a[op & (a[..., :3].sum(-1) > 200)][:, :3], axis=0).astype(np.uint8)
    cols = np.nonzero(op.any(0))[0]; x0, x1 = cols.min(), cols.max()
    out = np.zeros((H + ext, W, 4), np.uint8)
    oy = ext if up else 0
    out[oy:oy + H] = a
    for x in range(x0 + 8, x1 - 7):
        ys = np.nonzero(op[:, x])[0]
        if not len(ys): continue
        if up:
            e = ys.min(); out[0:oy + e + 12, x] = (*skin, 255)
        else:
            e = ys.max(); out[oy + e - 11:, x] = (*skin, 255)
    return Image.fromarray(out, 'RGBA')


def extend_down(im, cut, ext):
    """Repeat the row `cut` px above the bottom edge downwards: hidden allowance behind the board."""
    a = np.asarray(im); H = a.shape[0]; row = a[H - cut - 1:H - cut]
    return Image.fromarray(np.concatenate([a[:H - cut], np.repeat(row, ext, 0)], 0), 'RGBA')


def clean_plate(plate):
    """Chief note 2: fewer shelf silhouettes. The trumpet shelf and its cast shadow are painted over with the flat lamp-cone yellow."""
    a = np.asarray(plate).copy().astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    yel = np.median(a[300:420, 1180:1230, :3].reshape(-1, 3), axis=0)
    cone = (r > 200) & (g > 150) & (b < 150)                      # lamp-cone yellow (bright or shaded)
    reg = np.zeros(r.shape, bool); reg[285:590, 1080:1536] = True
    violet = (b > r + 25) & (b > g + 25)
    shade = (r > 150) & (r < 222) & (g > 105) & (g < 175) & (b < 115) & (r > b + 70) & reg     # darker yellow = cast shadow
    obj = reg & (violet | (r + g + b < 250))
    lab, n = ndi.label(obj)
    keep = np.zeros(r.shape, bool)
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        m = lab[sl] == i
        if sl[1].start > 1200 and sl[0].stop < 500 and m.sum() > 150:   # trumpet, shelf, brackets (not the big wall area on the left)
            keep[sl] |= m
    m = ndi.binary_dilation(keep, iterations=5) | shade
    m = ndi.binary_dilation(m, iterations=2) & reg
    a[m, :3] = yel
    return Image.fromarray(a.astype(np.uint8), 'RGBA'), int(m.sum())


def build_tube(name, length_px, k):
    t = L('s4_maskot_el/' + name); c = 46
    col = rs(t.crop((0, 0, c, t.height)), k)
    body = rs(t.crop((c, 0, t.width - 6, t.height)), size=(length_px - col.width, col.height))
    out = Image.new('RGBA', (length_px, col.height), (0, 0, 0, 0))
    out.alpha_composite(body, (col.width, 0)); out.alpha_composite(col, (0, 0))
    return out


class Scene:
    """Placed parts in design px. tex = image at PX * design size."""
    def __init__(self):
        self.parts = []

    def add(self, ad, im, x, y, w=None, z=0, grup='maskot', pivot=(0.5, 0.5), ebeveyn=None, rot=0, gizli=False, kaynak=None, not_=None, k=None):
        if k is not None:
            w = im.width * k
        h = w * im.height / im.width
        tex = rs(im, size=(max(1, round(w * PX)), max(1, round(h * PX))))
        p = dict(ad=ad, grup=grup, tex=tex, x=round(x, 1), y=round(y, 1), w=round(w, 1), h=round(h, 1), z=z, pivot=pivot, ebeveyn=ebeveyn,
                 rot=rot, gizli=gizli, kaynak=kaynak, not_=not_)
        self.parts.append(p); return p

    def get(self, ad):
        return next(p for p in self.parts if p['ad'] == ad)

    def render(self, size=(1280, 720), R=1, groups=None, off=(0, 0), bg=None, hidden=False, only=None, zmax=None):
        cv = Image.new('RGBA', (round(size[0] * R), round(size[1] * R)), bg or (0, 0, 0, 0))
        for p in sorted(self.parts, key=lambda p: p['z']):
            if (groups and p['grup'] not in groups) or (p['gizli'] and not hidden) or (only and p['ad'] not in only) or (zmax is not None and p['z'] > zmax):
                continue
            im = rs(p['tex'], size=(max(1, round(p['w'] * R)), max(1, round(p['h'] * R))))
            x, y = (p['x'] + off[0]) * R, (p['y'] + off[1]) * R
            if p['rot']:
                px, py = p['pivot'][0] * im.width, p['pivot'][1] * im.height
                big = Image.new('RGBA', (im.width * 3, im.height * 3), (0, 0, 0, 0)); big.alpha_composite(im, (im.width, im.height))
                big = big.rotate(-p['rot'], resample=Image.BICUBIC, center=(im.width + px, im.height + py))
                paste(cv, big, round(x - im.width), round(y - im.height))
            else:
                paste(cv, im, round(x), round(y))
        return cv


def paste(cv, im, x, y):
    """alpha_composite that tolerates sprites partly outside the canvas."""
    x0, y0 = max(x, 0), max(y, 0); x1, y1 = min(x + im.width, cv.width), min(y + im.height, cv.height)
    if x1 <= x0 or y1 <= y0: return
    cv.alpha_composite(im.crop((x0 - x, y0 - y, x1 - x, y1 - y)), (x0, y0))


def build_scene(frame_land, inner, symbols):
    sc = Scene(); M = lambda n: L('s3_maskot_bas/' + n); E_ = lambda n: L('s4_maskot_el/' + n)
    fx0, fy0 = GX - inner[0] / PX, GY - inner[1] / PX                   # frame top-left (design)
    fw, fh = frame_land.width / PX, frame_land.height / PX
    FR = (fx0, fy0, fx0 + fw, fy0 + fh)
    # ----- scenery -----
    plate, sc.cleaned = clean_plate(Image.open(os.path.join(RAW, 's6_arkaplan.png')).convert('RGBA')); pk = 1280 / plate.width
    ctop = 590
    wall = plate.crop((0, 0, plate.width, ctop)).resize((plate.width, round(COUNTER_Y / pk) + 2), Image.LANCZOS)
    sc.add('bg_duvar', wall, 0, 0, w=1280, z=0, grup='sahne', pivot=(0, 0), kaynak='s6_arkaplan[0:590] dikey 1.21x', not_='uzak katman')
    counter = plate.crop((0, ctop - 2, plate.width, plate.height))
    sc.add('bg_tezgah', counter, 0, COUNTER_Y - 2 * pk, w=1280, z=30, grup='sahne', pivot=(0, 0), kaynak='s6_arkaplan[588:864]', not_='orta katman; yatayda alt 100 px ekran disi, dikeyde tam gorunur')
    P = lambda n: L('s7_esyalar/' + n)
    base = COUNTER_Y + 20
    for ad, k, x, z, giz, nt in [('yazarkasa', 0.62, 34, 32, False, 'kazancta bayraklar firlar'), ('fis_mili', 0.40, 238, 33, False, 'I.O.U. pusulalari buraya saplanir'),
                                 ('kasa_kapali', 0.64, 1088, 32, False, 'kadran tiklar'), ('kasa_acik', 0.64, 1043, 32, True, 'Paid in Full: kapi acik, altin isik')]:
        im = P(ad); sc.add(ad, im, x, base - im.height * k, k=k, z=z, grup='sahne', pivot=(0.5, 1.0), gizli=giz, not_=nt)
    sc.add('neon', P('neon'), 1124, 34, k=0.56, z=5, grup='sahne', pivot=(0.5, 0.0), not_='nefes alan parlaklik + bozuk tup titremesi')
    sc.add('lamba', P('lamba'), 972, -24, k=0.5, z=6, grup='sahne', pivot=(0.5, 0.0), not_='<=2 derece salinir')
    sc.add('pervane', P('pervane'), 1066, 146, k=0.1, z=7, grup='sahne', not_='lambanin cevresinde dolanir')
    sc.add('bayraklar', P('bayraklar'), 330, 2, k=0.66, z=8, grup='sahne', gizli=True, not_='Tag Sale: tavanda; yana dogru yinelenir')
    sc.add('defter', P('defter'), 26, 0, w=226, z=70, grup='sahne', gizli=True, not_='Paid in Full: logonun yerine iner, defter toplami kodla yazilir')
    sc.add('logo', L('s8_logo/logo'), 26, 0, w=226, z=70, grup='arayuz', pivot=(0.5, 0.0), not_='zincirle asili; hafif salinim')
    # ----- board -----
    panel = Image.new('RGBA', (GW * PX, GH * PX), BOARD + (255,))
    sc.add('tahta_zemin', panel, GX, GY, w=GW, z=40, grup='tahta', pivot=(0, 0), not_='duz renk #16112A; kodla da cizilebilir')
    bar = build_bar((GH + 10) * PX, 0.33)
    for c in range(1, COLS):
        sc.add('demir%d' % c, bar, GX + c * CELL - bar.width / PX / 2, GY - 5, w=bar.width / PX, z=41, grup='tahta', pivot=(0.5, 0))
    if symbols:
        order = ['L5', 'H4', 'L1', 'H2', 'L3', 'L4', 'W', 'H1', 'L2', 'H3', 'H2', 'L3', 'L5', 'S', 'L4', 'L2', 'H3', 'H4', 'L1', 'H1']
        for i, sid in enumerate(order):
            c, r = i % COLS, i // COLS
            sc.add('sym_%d_%d' % (c, r), symbols[sid], GX + c * CELL, GY + r * CELL, w=CELL, z=45, grup='sembol')
    sc.add('cerceve', frame_land, fx0, fy0, w=fw, z=50, grup='tahta', pivot=(0, 0), not_='ic alan: x %d..%d, y %d..%d' % (GX, GX + GW, GY, GY + GH))
    # ----- mascot: shoulders, head -----
    head = M('bas'); sx0, sy0, sx1, sy1 = 376, 169, 653, 441
    hk = SOCKET / ((sx1 - sx0 + sy1 - sy0) / 2)
    hx, hy = EYE[0] - (sx0 + sx1) / 2 * hk, EYE[1] - (sy0 + sy1) / 2 * hk
    om = extend_down(E_('omuz'), 14, 240); ok = 610 / om.width
    sc.add('omuz', om, 640 - 305, -12, k=ok, z=10, pivot=(0.5, 1.0), not_='nefes y +-3 px; alt kisim kodla uzatildi (cercevenin arkasinda sakli pay)')
    ha = alpha(head) > 40
    for side, nm in ((-1, 'kulakL'), (1, 'kulakR')):
        e = M(nm); ew = e.width * hk
        rowy = int((48 - hy) / hk); xs = np.nonzero(ha[rowy])[0]
        edge = hx + (xs.min() if side < 0 else xs.max()) * hk
        ex = edge + 15 - ew if side < 0 else edge - 15
        sc.add(nm, e, ex, -8, k=hk, z=12, pivot=(0.85 if side < 0 else 0.15, 0.8), ebeveyn='bas', not_='olcekle kipirdar; koku basin altinda (15 px pay)')
    ball = M('goz_aki'); bd = SOCKET + 12
    sc.add('goz_aki', ball, EYE[0] - bd / 2, EYE[1] - bd / 2, w=bd, z=14, ebeveyn='bas', not_='yuvadan 6 px buyuk; odeme acisinda 1.12')
    sc.add('goz_kanli', M('goz_kanli'), EYE[0] - bd / 2, EYE[1] - bd / 2, w=bd, z=14.5, ebeveyn='bas', gizli=True, not_='kanli goz katmani (alpha)')
    idia = 42; look = (0, 7)
    sc.add('iris', M('iris'), EYE[0] - idia / 2 + look[0], EYE[1] - idia / 2 + look[1], w=idia, z=15, ebeveyn='goz_aki', not_='makaralari izler; gezinme yaricapi <= 20 px')
    pd = 19
    sc.add('bebek', M('bebek'), EYE[0] - pd / 2 + look[0], EYE[1] - pd / 2 + look[1], w=pd, z=16, ebeveyn='iris', not_='igne: olcek 0.45; normal 1')
    tp = M('bebek_fis'); sc.add('bebek_fis', tp, EYE[0] - 7 + look[0], EYE[1] - 10 + look[1], w=14, z=16.5, ebeveyn='iris', gizli=True, not_='acgozluluk: fis bicimli goz bebegi')
    lu = lid_fill(M('kapak_ust'), True, 90); lw = 112; lk = lw / lu.width; lh = lu.height * lk
    sock_top, sock_bot = EYE[1] - SOCKET / 2, EYE[1] + SOCKET / 2
    lx, ly = EYE[0] - lw / 2, sock_top + 9 - lh
    sil = ndi.binary_erosion(ndi.binary_fill_holes(alpha(head) > 40), iterations=12)
    la = np.asarray(lu).copy(); yy, xx = np.mgrid[:la.shape[0], :la.shape[1]]
    hxx = np.clip(((lx + xx * lk) - hx) / hk, 0, head.width - 1).astype(int); hyy = ((ly + yy * lk) - hy) / hk
    inside = (hyy >= 0) & sil[np.clip(hyy, 0, head.height - 1).astype(int), hxx]
    la[..., 3] = np.where(inside | (yy > la.shape[0] - 60), la[..., 3], 0); lu = Image.fromarray(la, 'RGBA')
    top_vis = ly + np.nonzero((la[..., 3] > 40).any(1))[0].min() * lk
    sc.add('kapak_ust', lu, lx, ly, w=lw, z=17, ebeveyn='bas', pivot=(0.5, 1.0),
           not_='basin ARKASINDA; dinlenmede bas siluetine kirpildi. En cok y +%d px iner (ust kenari yuvaya girmeden); tam kapanis icin alt kapak y -%d px cikar' % (int(sock_top - top_vis) - 2, int(SOCKET - 9 - (sock_top - top_vis) + 6)))
    ll = lid_fill(M('kapak_alt'), False, 260); llk = lw / ll.width
    sc.add('kapak_alt', ll, EYE[0] - lw / 2, sock_bot - 7, w=lw, z=17.2, ebeveyn='bas', pivot=(0.5, 0.0), not_='basin ARKASINDA; alt payi (65 px) cerceve/tahta arkasinda sakli; %30 kisma y -25 px, en cok y -60 px')
    sc.add('bas', head, hx, hy, k=hk, z=18, pivot=(0.5, 1.0), not_='tek parca; goz yuvasi seffaf delik; y +-10; alt 16 px cercevenin arkasinda')
    br = M('kas'); bw = 132
    sc.add('kas', br, EYE[0] - bw / 2, -17, w=bw, z=19, ebeveyn='bas', pivot=(0.5, 0.6), not_='y +-10 px, egim <= +-7 derece')
    for ad, x, y, w_ in (('ter', 704, 18, 9), ('gozyasi', 668, 88, 13), ('damar', 716, 6, 24)):
        sc.add(ad, M(ad), x, y, w=w_, z=19.5, ebeveyn='bas', gizli=True)
    # ----- left hand: body behind the board, four fingers over the top rail -----
    el = E_('elL'); elw = 118; elk = elw / el.width
    sc.add('elL', el, 338, FR[1] - 50, w=elw, z=38, pivot=(0.5, 1.0), not_='tahtanin ARKASINDA; alt yarisi cerceve/zemin altinda sakli')
    for i in range(4):
        f = E_('parmak%d' % (i + 1)); f = f.crop((0, int(f.height * 0.2), f.width, f.height)); fw_ = 28
        fh_ = fw_ * f.height / f.width
        sc.add('parmak%d' % (i + 1), f, 340 + i * 30, GY - 1 - fh_, w=fw_, z=56, ebeveyn='elL', pivot=(0.5, 0.0), not_='cercevenin ONUNDE; tikirti y -6 px; ust ucu duz kesik (kremsi kapak kirpildi), el sirtina biner')
    nose = M('burun'); nw = 68; nh = nw * nose.height / nose.width
    sc.add('burun', nose, EYE[0] - nw / 2, GY - nh, w=nw, z=57, ebeveyn='bas', pivot=(0.5, 0.0), not_='cercevenin ONUNDE; y +-4 px; hucreye girmez')
    # ----- right arm, telescopic rod, loupe, tag -----
    cx, cy = GX + LENS_CELL[0] * CELL + CELL / 2, GY + LENS_CELL[1] * CELL + CELL / 2
    rim = E_('lup_halka'); hx0, hy0, hx1, hy1 = 32, 34, 243, 256
    rk = 132 / (((hx1 - hx0) + (hy1 - hy0)) / 2 + 62)
    rx, ry = cx - (hx0 + hx1) / 2 * rk, cy - (hy0 + hy1) / 2 * rk
    ra = alpha(rim) > 40; nubrows = np.nonzero(ra[:, rim.width - 12])[0]; nuby = ry + nubrows.mean() * rk
    lensd = ((hx1 - hx0) + (hy1 - hy0)) / 2 * rk
    glass = Image.new('RGBA', (220, 220), (0, 0, 0, 0)); ImageDraw.Draw(glass).ellipse([2, 2, 217, 217], fill=(150, 225, 255, 46))
    sc.add('cam', glass, cx - lensd / 2 - 2, cy - lensd / 2 - 2, w=lensd + 4, z=59, ebeveyn='lup_halka', not_='duz acik mavi disk (kodla); icine 1.2x buyutulmus hucre cizilir')
    hl = E_('cam_hilal'); sc.add('cam_hilal', hl, cx - lensd * 0.36, cy - lensd * 0.38, w=17, z=60, ebeveyn='lup_halka')
    arm = E_('kolR'); ak = 0.366; aa = alpha(arm) > 40
    hrows = np.nonzero(aa[:, 8])[0]; handle_y = hrows.mean()
    ax, ay = FR[2] - 40, nuby - handle_y * ak
    tk = 0.2; TL = 152
    t1, t2, t3 = (build_tube(n, round(TL * PX), tk * PX) for n in ('tup1', 'tup2', 'tup3'))
    nubx = rx + rim.width * rk
    for ad, t, xl, z, par in (('tup3', t3, nubx - 5, 61, 'lup_halka'), ('tup2', t2, (nubx - 5 + ax + 18 - TL) / 2, 62, 'tup1'), ('tup1', t1, ax + 18 - TL, 63, 'kolR')):
        h_ = t.height / PX
        sc.add(ad, t, xl, nuby - h_ / 2, w=TL, z=z, ebeveyn=par, pivot=(1.0, 0.5), not_='katı boru, ic ice kayar (x); sag ucu bir kalin borunun/yumrugun icinde sakli')
    sc.add('lup_halka', rim, rx, ry, k=rk, z=64, pivot=((hx0 + hx1) / 2 / rim.width, (hy0 + hy1) / 2 / rim.height), not_='dis cap 132 px; ic delik %d px; Final Offer / Paid in Full icin olceklenir' % round(lensd))
    eyx, eyy = rx + 270 * rk, ry + 232 * rk
    ip = E_('ip'); iw_ = 22
    sc.add('ip', ip, eyx - iw_ / 2, eyy - 3, w=iw_, z=65, ebeveyn='lup_halka', pivot=(0.5, 0.05), not_='etiket ipi; carpmada kopar, lupta bos ip kalir')
    tag = L('s1_semboller/X1'); tw_ = 46; th_ = tw_ * tag.height / tag.width
    sc.add('etiket', tag, eyx - 0.45 * tw_, eyy + 14 - 0.13 * th_, w=tw_, z=66, ebeveyn='ip', pivot=(0.45, 0.13), rot=7,
           not_='carpan kodla yazilir (kit rakami), yazi alani ~36x30 px merkez (0.5,0.6); kademe: tint krem/#FFE066/#FF9A3C/#FF4A3C + etiket_siyah; x250-x500 olcek 1.5')
    sc.add('kolR', arm, ax, ay, k=ak, z=68, pivot=(0.2, 0.5), not_='tek kati parca (yumruk+mansert+kol); cercevenin sag kenarinda dikey kayar; sag ucu ekran disinda')
    kd = E_('kordon'); sc.add('kordon', kd, 1244, -6, k=0.4, z=67, gizli=True, pivot=(0.5, 0.0), not_='bonusa giriste sag el ceker (kepenk)')
    sc.FR = FR; sc.lens = (cx, cy, lensd); sc.eyelet = (eyx, eyy)
    return sc


# ---- 5. exports ----------------------------------------------------------------------------------------------------------------
def write_atlas(name, sprites, width=2048, q=90, scale=1):
    at, pos = kes.pack(sprites, width)
    kes.save_webp(at, os.path.join(GAME, name + '.webp'), q)
    frames = {k: {'frame': {'x': v[0], 'y': v[1], 'w': v[2], 'h': v[3]}} for k, v in pos.items()}
    json.dump({'frames': frames, 'meta': {'image': name + '.webp', 'size': {'w': at.width, 'h': at.height}, 'scale': scale}},
              open(os.path.join(GAME, name + '.json'), 'w'), indent=0)
    return at.size, len(pos)


def tag_black(tag):
    a = np.asarray(tag).astype(float); lum = a[..., :3].mean(-1)
    cream = (lum > 150) & (a[..., 3] > 0)
    out = a.copy()
    out[cream, :3] = np.stack([lum[cream] * 0.11 + 4, lum[cream] * 0.09 + 3, lum[cream] * 0.14 + 6], -1)
    edge = ndi.binary_dilation(~cream & (a[..., 3] > 0), iterations=5) & cream
    out[edge, :3] = (242, 182, 50)
    return Image.fromarray(out.astype(np.uint8), 'RGBA')


def soft_ray(ray):
    a = np.asarray(ray).astype(float); H, W = a.shape[:2]
    yy = np.linspace(1, 0, H)[:, None]; xx = 1 - np.abs(np.linspace(-1, 1, W))[None, :] * 0.55
    a[..., 3] *= np.clip(yy ** 1.4 * xx, 0, 1)
    return Image.fromarray(a.astype(np.uint8), 'RGBA').filter(ImageFilter.GaussianBlur(2))


def main():
    os.makedirs(GAME, exist_ok=True); os.makedirs(os.path.join(HERE, 'qa'), exist_ok=True)
    boxes = cut_all()
    S = build_symbols()
    whole, partsprites, symrecs = export_symbols(S)
    frame_land, inner, panel = build_frame(GW * PX, GH * PX, FRAME_K * PX)
    frame_port, inner_p, _ = build_frame(660 * PX, 528 * PX, FRAME_K * PX * 132 / 114)
    sc = build_scene(frame_land, inner, whole)
    # ---- atlases ----
    info = {}
    info['symbols'] = write_atlas('symbols', whole, 1032, 92)
    info['sympart'] = write_atlas('sympart', partsprites, 1024, 92)
    mas = {p['ad']: p['tex'] for p in sc.parts if p['grup'] == 'maskot'}
    mas['etiket_siyah'] = tag_black(sc.get('etiket')['tex'])
    info['maskot'] = write_atlas('maskot', mas, 2048, 92, scale=PX)
    fx = {n: rs(L('s9_efekt/' + n), 0.6) for n in sayfalar.GRID['s9_efekt'][3]}
    fx['isin_yumusak'] = soft_ray(fx['isin']); fx['banknot'] = rs(L('s2_parcalar/banknot'), 0.45); fx['iou_pusula'] = rs(L('s2_parcalar/iou_pusula'), 0.5)
    fx['etiket'] = rs(L('s1_semboller/X1'), 0.5); fx['etiket_siyah'] = tag_black(fx['etiket'])
    info['fx'] = write_atlas('fx', fx, 1024, 90)
    # ---- single files ----
    sah = os.path.join(GAME, 'sahne'); ui = os.path.join(GAME, 'ui')
    os.makedirs(sah, exist_ok=True); os.makedirs(ui, exist_ok=True)
    for p in sc.parts:
        if p['grup'] == 'sahne':
            if p['ad'] in ('bg_duvar', 'bg_tezgah'):
                p['tex'].convert('RGB').save(os.path.join(sah, p['ad'] + '.webp'), 'WEBP', quality=88, method=6)
            else:
                kes.save_webp(p['tex'], os.path.join(sah, p['ad'] + '.webp'), 90)
    kes.save_webp(frame_land, os.path.join(sah, 'cerceve_yatay.webp'), 92); kes.save_webp(frame_port, os.path.join(sah, 'cerceve_dikey.webp'), 92)
    kes.save_webp(sc.get('demir1')['tex'], os.path.join(sah, 'demir.webp'), 92)
    kes.save_webp(L('s5_cerceve/kepenk'), os.path.join(sah, 'kepenk.webp'), 88); kes.save_webp(L('s5_cerceve/kilit'), os.path.join(sah, 'kilit.webp'), 90)
    kes.save_webp(rs(L('s8_logo/logo'), 0.84), os.path.join(ui, 'logo.webp'), 92)
    for n in sayfalar.SEED['s8_logo']:
        if n.startswith('t_'):
            kes.save_webp(L('s8_logo/' + n), os.path.join(ui, n + '.webp'), 92)
    return dict(boxes=boxes, S=S, whole=whole, partsprites=partsprites, symrecs=symrecs, frame_land=frame_land, frame_port=frame_port,
                inner=inner, inner_p=inner_p, panel=panel, sc=sc, info=info, fx=fx)


if __name__ == '__main__':
    import kanit
    ctx = main()
    kanit.run(ctx)
