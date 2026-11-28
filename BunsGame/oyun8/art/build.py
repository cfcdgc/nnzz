"""BG22 Vampire Teller - art build.
  python build.py            raw sheets (gen/raw) -> keyed cuts (cuts/) -> game-ready webp + json (out/) -> proofs (qa/)
Sheets are cut by connected parts (kes.py, copied from BG6), never along straight grid lines.
Layout numbers are design pixels of the 1280x720 landscape scene (cell 116, board 580x464)."""
import json, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
import kes

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw')
CUTS = os.path.join(HERE, 'cuts')
OUT = os.path.join(HERE, 'out')
QA = os.path.join(HERE, 'qa')

CELL, COLS, ROWS = 116, 5, 4
BOARD_W, BOARD_H = CELL * COLS, CELL * ROWS          # 580 x 464
BOARD_COL = (12, 28, 32)                               # #0C1C20
SYM = 256                                              # symbol canvas = one cell (texture 256 px per 116 design px)
SYM_FILL = 0.88                                        # long side of the resting symbol / cell

os.makedirs(CUTS, exist_ok=True); os.makedirs(OUT, exist_ok=True); os.makedirs(QA, exist_ok=True)


def keyed(name):
    p = os.path.join(CUTS, name + '_matte.png')
    if not os.path.exists(p):
        rgba, _ = kes.matte(Image.open(os.path.join(RAW, name + '.png')))
        rgba.save(p)
    return Image.open(p).convert('RGBA')


def by_centres(rgba, names_xy, join=4, min_area=150):
    """names_xy = {name: (cx, cy)} -> {name: (img, box)}; each name takes the part whose centre is nearest."""
    lab, info = kes.parts(rgba, join, min_area)
    out, used = {}, set()
    for nm, (x, y) in names_xy.items():
        p = min(info, key=lambda p: (p['c'][0] - x) ** 2 + (p['c'][1] - y) ** 2)
        assert p['id'] not in used, nm
        used.add(p['id'])
        img, box = kes.take(rgba, lab, [p['id']])
        bb = img.getbbox(); img = img.crop(bb)
        out[nm] = (img, [box[0] + bb[0], box[1] + bb[1], box[0] + bb[2], box[1] + bb[3]])
    left = [p for p in info if p['id'] not in used]
    return out, left


def rs(im, k):
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def save(im, rel, q=90):
    p = os.path.join(OUT, rel)
    kes.save_webp(im, p, q)
    return rel.replace('\\', '/')


def comp(dst, im, X, Y):
    """alpha_composite that accepts negative offsets (the part is clipped)."""
    x0, y0 = max(0, -X), max(0, -Y)
    if x0 or y0:
        im = im.crop((x0, y0, im.width, im.height)); X, Y = X + x0, Y + y0
    dst.alpha_composite(im, (X, Y))


def alpha_box(im, thr=40):
    a = np.asarray(im)[..., 3] > thr
    ys, xs = np.nonzero(a)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


# ================================================================================================ symbols
def symbols():
    sh = keyed('s1_semboller')
    c, _ = by_centres(sh, {
        'coin': (172, 167), 'coin_drained': (478, 165), 'frost_ring': (781, 174), 'goblet': (1083, 156), 'goblet_blood': (1381, 161),
        'moon': (168, 482), 'bonus_ribbon': (488, 495), 'bat': (805, 488), 'garlic': (1084, 511), 'stake': (1384, 469),
        'holy': (163, 827), 'cork': (453, 828), 'mirror': (769, 774), 'glint': (1073, 811), 'drop': (1376, 837)})
    for k, (im, box) in c.items():
        im.save(os.path.join(CUTS, 'sym_' + k + '.png'))
    D = {}      # symbol id -> {parts: [{name, file, x, y, w, h, z, pivot, aux, hide}], fill}

    def place(parts, sid):
        """parts: list of (name, img, (x0, y0) in a common sheet-space, z, opts). Scales the group so the union of
        non-aux parts has long side SYM_FILL*SYM, centres it, writes webp per part + flat image."""
        body = [p for p in parts if not p[4].get('aux')]
        x0 = min(p[2][0] for p in body); y0 = min(p[2][1] for p in body)
        x1 = max(p[2][0] + p[1].width for p in body); y1 = max(p[2][1] + p[1].height for p in body)
        k = SYM_FILL * SYM / max(x1 - x0, y1 - y0)
        ox = (SYM - (x1 - x0) * k) / 2 - x0 * k; oy = (SYM - (y1 - y0) * k) / 2 - y0 * k
        flat = Image.new('RGBA', (SYM, SYM), (0, 0, 0, 0))
        rec = []
        for name, im, (px, py), z, opts in sorted(parts, key=lambda p: p[3]):
            im2 = rs(im, k)
            X, Y = round(px * k + ox), round(py * k + oy)
            f = save(im2, f'sym/{sid}_{name}.webp')
            piv = opts.get('pivot', [0.5, 1.0])
            rec.append({'part': name, 'file': f, 'x': X, 'y': Y, 'w': im2.width, 'h': im2.height, 'z': z,
                        'pivot': piv, 'aux': bool(opts.get('aux')), 'hide': bool(opts.get('hide'))})
            if not opts.get('hide'):
                comp(flat, im2, X, Y)
        save(flat, f'sym/{sid}.webp')
        bx = alpha_box(flat)
        D[sid] = {'parts': rec, 'flat': f'sym/{sid}.webp', 'scale_from_sheet': round(k, 4),
                  'fill_long_side': round(max(bx[2] - bx[0], bx[3] - bx[1]) / SYM, 3),
                  'fill_w': round((bx[2] - bx[0]) / SYM, 3), 'fill_h': round((bx[3] - bx[1]) / SYM, 3),
                  'coverage': round(float((np.asarray(flat)[..., 3] > 128).mean()), 3)}
        return k, ox, oy

    # coin: drained variant and frost ring share the coin's centre (disc = coin width, drip hangs below)
    coin, cb = c['coin']; dr, db = c['coin_drained']; fr, fb = c['frost_ring']
    disc = coin.width                                     # disc diameter in sheet px (drip only adds height)
    dcx, dcy = coin.width / 2, coin.width / 2            # disc centre inside the coin image
    dr2 = rs(dr, disc / dr.width)
    fr2 = rs(fr, disc * 1.12 / fr.width)
    place([('body', coin, (0, 0), 0, {'pivot': [0.5, 0.5]}),
           ('drained', dr2, (dcx - dr2.width / 2, dcy - dr2.width / 2), 1, {'hide': True, 'pivot': [0.5, 0.5]}),
           ('frost', fr2, (dcx - fr2.width / 2, dcy - fr2.height / 2), 2, {'aux': True, 'hide': True, 'pivot': [0.5, 0.5]}),
           ('drop', rs(c['drop'][0], 0.28), (dcx - c['drop'][0].width * 0.14, coin.height - 18), 3, {'aux': True, 'hide': True, 'pivot': [0.5, 0.0]})],
          'coin')
    # the value plateau (inside the gold rim) in symbol canvas px, measured on the body: red pixels around the centre
    a = np.asarray(Image.open(os.path.join(OUT, 'sym/coin_body.webp')).convert('RGBA')).astype(int)
    red = (a[..., 0] > 150) & (a[..., 1] < 90) & (a[..., 2] < 90) & (a[..., 3] > 200)
    rec = D['coin']['parts'][0]
    cy = rec['h'] * (dcy / coin.height); cxp = rec['w'] / 2
    lab, n = ndi.label(red); l0 = lab[int(cy), int(cxp)]
    if l0:
        ys, xs = np.nonzero(lab == l0)
        D['coin']['value_area'] = {'cx': rec['x'] + cxp, 'cy': round(rec['y'] + cy, 1),
                                   'w': int(xs.max() - xs.min()), 'h': int(ys.max() - ys.min()),
                                   'note': 'red face inside the gold rim, symbol canvas px; print the value centred here'}
    # goblet + blood surface
    gob, gb = c['goblet']; bl, bb = c['goblet_blood']
    ga = np.asarray(gob)[..., 3] > 128
    top = np.nonzero(ga.any(1))[0][0]
    row = np.nonzero(ga[top + int(gob.height * 0.05)])[0]
    rim_w = row.max() - row.min(); rim_cx = (row.max() + row.min()) / 2
    bl2 = rs(bl, rim_w * 0.86 / bl.width)
    place([('body', gob, (0, 0), 0, {'pivot': [0.5, 1.0]}),
           ('blood', bl2, (rim_cx - bl2.width / 2, top + gob.height * 0.035), 1, {'pivot': [0.5, 0.3]})], 'goblet')
    # bonus moon: disc + ribbon across the lower half + small bat across the upper half
    moon, _ = c['moon']; rib, _ = c['bonus_ribbon']; bat, _ = c['bat']
    rib2 = rs(rib, moon.width * 1.18 / rib.width)
    bat2 = rs(bat, moon.width * 0.34 / bat.width)
    place([('moon', moon, (0, 0), 0, {'pivot': [0.5, 0.5]}),
           ('bat', bat2, (moon.width * 0.52, moon.height * 0.14), 1, {'pivot': [0.5, 0.5]}),
           ('ribbon', rib2, (moon.width / 2 - rib2.width / 2, moon.height * 0.60 - rib2.height / 2), 2, {'pivot': [0.5, 0.5]})], 'bonus')
    # blanks
    place([('body', c['garlic'][0], (0, 0), 0, {})], 'garlic')
    place([('body', c['stake'][0], (0, 0), 0, {'pivot': [0.5, 0.5]})], 'stake')
    holy, _ = c['holy']; cork, _ = c['cork']
    ha = np.asarray(holy)[..., 3] > 128
    top = np.nonzero(ha.any(1))[0][0]
    row = np.nonzero(ha[top + 3])[0]; neck_cx = (row.max() + row.min()) / 2; neck_w = row.max() - row.min()
    cork2 = rs(cork, neck_w * 1.25 / cork.width)
    # cork: the plug part sits in the neck; the string loop sticks out to the right
    place([('body', holy, (0, cork2.height * 0.55), 0, {}),
           ('cork', cork2, (neck_cx - cork2.width * 0.42, 0), 1, {'pivot': [0.45, 1.0]})], 'holy')
    mir, _ = c['mirror']; gl, _ = c['glint']
    gl2 = rs(gl, mir.width * 0.42 / gl.width)
    place([('body', mir, (0, 0), 0, {}),
           ('glint', gl2, (mir.width * 0.55 - gl2.width / 2, mir.height * 0.12), 1, {'aux': True, 'hide': True, 'pivot': [0.5, 0.5]})], 'mirror')
    # loose effect sprites for code (blood drop, glint, frost, bat)
    for k in ('drop', 'glint', 'bat', 'frost_ring'):
        im = c[k][0]
        save(rs(im, min(1.0, 256 / max(im.size))), f'fx/{k}.webp')
    return D


# ================================================================================================ mascot
KM = 1 / 3          # mascot design px per sheet px (head 360 sheet px -> 120 design px)
TEXM = 2            # texture px per design px


def mascot():
    sh = keyed('s2_maskot')
    c, left = by_centres(sh, {
        'wingL': (292, 192), 'torso': (777, 192), 'wingR': (1249, 192), 'head': (246, 495), 'earL': (527, 511), 'earR': (728, 512),
        'pupilL': (923, 441), 'pupilR': (1038, 441), 'visor': (1318, 519), 'lidL': (893, 555), 'lidR': (1050, 556),
        'handL': (569, 756), 'handR': (774, 757), 'straw': (1012, 754), 'belly': (268, 816), 'strawBend': (997, 876),
        'tag': (1282, 845), 'tongue': (1440, 813), 'footL': (587, 900), 'footR': (763, 902)})
    assert not left, left
    for k, (im, box) in c.items():
        im.save(os.path.join(CUTS, 'bat_' + k + '.png'))
    # eye whites inside the head: two largest light, low-saturation blobs in the upper half
    head = c['head'][0]
    a = np.asarray(head).astype(int)
    light = (a[..., :3].min(-1) > 190) & (a[..., 3] > 200)
    lab, n = ndi.label(light)
    areas = ndi.sum(light, lab, range(1, n + 1))
    big = np.argsort(areas)[::-1][:2] + 1
    eyes = []
    for i in big:
        ys, xs = np.nonzero(lab == i)
        eyes.append((float(xs.mean()), float(ys.mean()), int(xs.max() - xs.min()), int(ys.max() - ys.min())))
    eyes.sort()
    # mouth: the pink snout is the most saturated pink blob; the mouth line is below it
    pink = (a[..., 0] > 200) & (a[..., 1] > 90) & (a[..., 1] < 170) & (a[..., 2] > 110) & (a[..., 2] < 190) & (a[..., 3] > 200)
    lab2, n2 = ndi.label(pink)
    ar2 = ndi.sum(pink, lab2, range(1, n2 + 1)); sn = int(np.argmax(ar2)) + 1
    ys, xs = np.nonzero(lab2 == sn)
    snout = (float(xs.mean()), float(ys.mean()), int(xs.max() - xs.min()), int(ys.max() - ys.min()))
    geo = {'eyes_in_head_sheetpx': eyes, 'snout_in_head_sheetpx': snout, 'head_size_sheetpx': head.size}
    return c, geo


# rest pose: centre of each part in design px relative to the bat root (torso centre), rotation (deg, + = clockwise),
# z order, pivot (0..1 inside the part) = the joint the part turns around, parent
POSE = {
    #  part        cx     cy    rot   z   pivot          parent   note
    'wingL':     (-118,  -16,  -8,   0, (0.92, 0.30), 'torso', 'shoulder joint at the stub, hidden under torso edge'),
    'wingR':     ( 118,  -16,   8,   0, (0.08, 0.30), 'torso', 'shoulder joint at the stub, hidden under torso edge'),
    'footL':     ( -26,  -52,  180,  1, (0.50, 0.15), 'torso', 'leg stub under torso top; claws hook the pipe'),
    'footR':     (  30,  -52,  180,  1, (0.50, 0.15), 'torso', 'leg stub under torso top; claws hook the pipe'),
    'torso':     (   0,    0,   0,   2, (0.50, 0.60), None,    'root; never bent'),
    'belly':     (  12,   18,   0,   3, (0.50, 0.15), 'torso', 'scale from the top edge (tucked under torso/bow tie); multiplier counter'),
    'tag':       (  46,   14,  10,   4, (0.50, 0.05), 'belly', 'clip on the belly; painted digits go on it (code)'),
    'handL':     ( -46,   58,   0,   5, (0.50, 0.15), 'torso', 'wrist stub under belly edge; claws grip the frame header'),
    'handR':     (  66,   58,   0,   5, (0.50, 0.15), 'torso', 'wrist stub under belly edge; claws grip the frame header'),
    'earL':      (-120,  -38, -22,   5, (0.50, 0.92), 'head',  'ear base hidden behind the head'),
    'earR':      ( -48,  -40,  20,   5, (0.50, 0.92), 'head',  'ear base hidden behind the head'),
    'head':      ( -84,    8,   0,   6, (0.50, 0.85), 'torso', 'neck joint; head never covers the board'),
    'pupilL':    (None, None,   0,   7, (0.50, 0.50), 'head',  'moves inside the eye white (look at reels)'),
    'pupilR':    (None, None,   0,   7, (0.50, 0.50), 'head',  ''),
    'lidL':      (None, None,   0,   8, (0.50, 0.00), 'head',  'hidden; blink = scaleY 0 -> 1 from the top edge'),
    'lidR':      (None, None,   0,   8, (0.50, 0.00), 'head',  ''),
    'visor':     ( -84,  -40,   0,   9, (0.50, 0.80), 'head',  'sits on the forehead'),
    'tongue':    (None, None,   0,   6, (0.50, 0.05), 'head',  'hidden; lip lick, slides out from under the mouth'),
    'strawBend': (None, None,   0,   7, (0.20, 0.15), 'head',  'elbow at the mouth corner'),
    'straw':     (None, None,  90,   7, (0.00, 0.50), 'strawBend', 'grows along its length (scaleX) down to a coin'),
}


def assemble(c, geo):
    """Writes out/maskot/*.webp (2x design) + maskot.json and returns (full-size proof image, root offset)."""
    eyes = geo['eyes_in_head_sheetpx']; sn = geo['snout_in_head_sheetpx']
    hw, hh = geo['head_size_sheetpx']
    hcx, hcy = POSE['head'][0], POSE['head'][1]
    def head_pt(px, py):     # head image sheet px -> design px relative to root
        return hcx + (px - hw / 2) * KM, hcy + (py - hh / 2) * KM
    P = {k: list(v) for k, v in POSE.items()}
    (exl, eyl, ewl, ehl), (exr, eyr, ewr, ehr) = eyes
    P['pupilL'][0:2] = head_pt(exl + ewl * 0.08, eyl + ehl * 0.10)
    P['pupilR'][0:2] = head_pt(exr - ewr * 0.08, eyr + ehr * 0.10)
    P['lidL'][0:2] = head_pt(exl, eyl - ehl / 2 + c['lidL'][0].height * 0.5 * 0.9)
    P['lidR'][0:2] = head_pt(exr, eyr - ehr / 2 + c['lidR'][0].height * 0.5 * 0.9)
    mouth = head_pt(sn[0], sn[1] + sn[3] * 1.15)
    P['tongue'][0:2] = (mouth[0], mouth[1] + 8)
    bend = c['strawBend'][0]
    P['strawBend'][0:2] = (mouth[0] + 12, mouth[1] + bend.height * KM * 0.35)
    ba = np.asarray(bend)[..., 3] > 128
    bot = np.nonzero(ba.any(1))[0][-1]
    bxs = np.nonzero(ba[bot - 6:bot + 1].any(0))[0]
    bend_bx = (bxs.min() + bxs.max()) / 2                    # x centre of the bend's lower opening (sheet px)
    P['straw'][0:2] = (P['strawBend'][0] + (bend_bx - bend.width / 2) * KM, P['strawBend'][1] + bend.height * KM * 0.5 - 3)
    hidden = {'lidL', 'lidR', 'tongue'}
    parts = []
    W, H = 760, 420; ox, oy = 380, 200          # proof canvas, root at (ox, oy), design px x2
    cv = Image.new('RGBA', (W * TEXM, H * TEXM), (0, 0, 0, 0))
    for name, (cx, cy, rot, z, piv, parent, note) in sorted(P.items(), key=lambda kv: kv[1][3]):
        im = c[name][0]
        if name == 'tag':
            im = rs(im, 0.62)
        tex = rs(im, KM * TEXM)
        f = save(tex, f'maskot/bat_{name}.webp')
        w, h = tex.width / TEXM, tex.height / TEXM
        if name == 'straw':
            # straw rests pointing straight down from the bend; its pivot is the top end
            cxp, cyp = cx, cy + w / 2
        else:
            cxp, cyp = cx, cy
        # joint position (pivot) in root space for the rest pose
        px0, py0 = (piv[0] - 0.5) * w, (piv[1] - 0.5) * h
        r = math.radians(rot)
        jx = cxp + px0 * math.cos(r) - py0 * math.sin(r) if name != 'straw' else cx
        jy = cyp + px0 * math.sin(r) + py0 * math.cos(r) if name != 'straw' else cy
        parts.append({'part': name, 'file': f, 'size': [round(w, 1), round(h, 1)], 'center': [round(cxp, 1), round(cyp, 1)],
                      'rot': rot, 'z': z, 'pivot': list(piv), 'joint': [round(jx, 1), round(jy, 1)], 'parent': parent,
                      'hide': name in hidden, 'note': note})
        if name in hidden:
            continue
        t = tex.rotate(-rot, resample=Image.BICUBIC, expand=True)
        X = round((ox + cxp) * TEXM - t.width / 2); Y = round((oy + cyp) * TEXM - t.height / 2)
        comp(cv, t, X, Y)
    bb = alpha_box(cv)
    meta = {'design_px_per_sheet_px': KM, 'texture_px_per_design_px': TEXM,
            'root': 'torso centre; all centre/joint values are design px relative to the root, +y down, rot + = clockwise',
            'bbox_design': [round(bb[0] / TEXM - ox, 1), round(bb[1] / TEXM - oy, 1), round(bb[2] / TEXM - ox, 1), round(bb[3] / TEXM - oy, 1)],
            'parts': parts}
    json.dump(meta, open(os.path.join(OUT, 'maskot', 'maskot.json'), 'w'), indent=1)
    full = cv.crop(bb)
    save(full, 'maskot/bat_assembled_proof.webp')
    return full, meta, (bb[0] / TEXM - ox, bb[1] / TEXM - oy)


if __name__ == '__main__':
    import sys
    D = symbols()
    json.dump(D, open(os.path.join(OUT, 'sym', 'semboller.json'), 'w'), indent=1)
    for k, v in D.items():
        print(k, v['fill_long_side'], v['fill_w'], v['fill_h'], v['coverage'], v.get('value_area', ''))
    c, geo = mascot()
    print(geo)
    full, meta, off = assemble(c, geo)
    print('bat bbox', meta['bbox_design'])
    kes.on_checker(full, (70, 160, 90)).save(os.path.join(QA, 'bat_full.jpg'), quality=88)
