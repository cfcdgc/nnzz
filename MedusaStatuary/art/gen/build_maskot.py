"""Medusa cut-out puppet: rigid parts (no mesh bending), joint roots hidden under the costume/head edges.

python art/gen/build_maskot.py   (from the game folder)
Inputs : art/gen/raw/maskot_govde.png (torso+tail, reach arm, bent arm), maskot_kol_bel.png (hand-on-hip arm),
         maskot_bas.png (3 heads: smirk / laugh / hiss, blank gold eyes), maskot_yilan.png (12 hair snakes, root at the bottom)
Outputs: game/assets/art/maskot/*.webp, game/assets/art/maskot/parcalar.json, art/maskot-birlesik.png (full game frame),
         art/qa/maskot-parcalar.png (every part on a contrast background)
Coordinates in parcalar.json: `at` = screen position (1280x720 design px) of the part's pivot at rest; `piv` = normalised pivot inside
the texture; `s` = design px per texture px; `rot` = rest rotation in degrees, clockwise; `z` = draw order inside the mascot
(negative = behind the board frame). Parent chain: torso -> head -> (lids, pupils, snakes), torso -> arms.
"""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
from kes import RAW, OUT, rgba, islands, piece, save

W, H = 1280, 720
MOUT = OUT + 'maskot/'
os.makedirs(MOUT, exist_ok=True)


def trim(im):
    return im.crop(im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox())


def cut_all(path, min_area=2000):
    im = rgba(path)
    res = []
    for m, bb in islands(im, join=0, min_area=min_area):
        res.append((bb, piece(im, m, bb, pad=0)))
    return res


def rot_point(p, piv, deg):
    """Rotate point p around piv by deg clockwise (screen coords)."""
    a = math.radians(deg)
    x, y = p[0] - piv[0], p[1] - piv[1]
    return (piv[0] + x * math.cos(a) - y * math.sin(a), piv[1] + x * math.sin(a) + y * math.cos(a))


def paste_part(can, tex, s, piv_px, at, rot):
    """Composite a part: texture scaled by s, rotated by rot (cw) around its pivot, pivot placed at `at`."""
    im = tex.resize((max(1, round(tex.size[0] * s)), max(1, round(tex.size[1] * s))), Image.LANCZOS)
    px, py = piv_px[0] * s, piv_px[1] * s
    pad = int(max(im.size) * 1.5)
    big = Image.new('RGBA', (im.size[0] + 2 * pad, im.size[1] + 2 * pad), (0, 0, 0, 0))
    big.alpha_composite(im, (pad, pad))
    big = big.rotate(-rot, resample=Image.BICUBIC, center=(pad + px, pad + py))
    can.alpha_composite(big, (round(at[0] - pad - px), round(at[1] - pad - py)))


def eye_blobs(head):
    a = np.asarray(head).astype(int)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    m = (r > 165) & (g > 115) & (b < 110) & (r - b > 95) & (al > 200)
    hh, hw = m.shape
    m[: int(hh * 0.30)] = False
    m[int(hh * 0.62):] = False
    m = ndi.binary_closing(m, iterations=2)
    m = ndi.binary_fill_holes(m)
    lab, n = ndi.label(m)
    sizes = ndi.sum(m, lab, range(1, n + 1))
    big = np.argsort(sizes)[-2:] + 1
    out = []
    for i in big:
        mm = lab == i
        ys, xs = np.nonzero(mm)
        out.append({'mask': mm, 'box': (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1), 'c': (xs.mean(), ys.mean())})
    return sorted(out, key=lambda e: e['c'][0])


def make_lid(head, eye, grow=3):
    """Upper eyelid shaped exactly like the eye opening: violet eyeshadow skin + dark lash band on the lower edge.
    Closed at scaleY 1 (pivot top), half-closed at 0.5."""
    x0, y0, x1, y1 = eye['box']
    x0, y0, x1, y1 = x0 - grow - 2, y0 - grow - 2, x1 + grow + 2, y1 + grow + 2
    m = ndi.binary_dilation(eye['mask'], iterations=grow)[y0:y1, x0:x1].astype(np.float32)
    m = ndi.gaussian_filter(m, 0.8)
    h, w = m.shape
    a = np.asarray(head).astype(np.float32)
    cx = int((eye['box'][0] + eye['box'][2]) / 2)
    shadow = a[max(0, eye['box'][1] - 16):eye['box'][1] - 6, cx - 12:cx + 12, :3].reshape(-1, 3)
    # lavender eyeshadow of the painted face (sampling right above the eye hits the black lashes)
    shadow = np.array([176, 128, 190], np.float32)
    skin = np.array([196, 214, 160], np.float32)          # jade skin tone of the face (lid lower half lighter)
    t = np.linspace(0, 1, h)[:, None, None]
    col = shadow[None, None] * (1 - t * 0.55) + skin[None, None] * (t * 0.55)
    col = np.repeat(col, w, 1)
    # soft top-left highlight (golden hour rim)
    yy, xx = np.mgrid[0:h, 0:w]
    hl = np.clip(1 - (((xx - w * 0.35) / (w * 0.5)) ** 2 + ((yy - h * 0.30) / (h * 0.45)) ** 2), 0, 1)[..., None]
    col = col + hl * 18
    # lash band: the lowest 16 % of the lid shape (per column) is near-black violet
    lash = np.zeros((h, w), np.float32)
    for x in range(w):
        ys = np.nonzero(m[:, x] > 0.5)[0]
        if len(ys):
            bot = ys.max(); top = ys.min(); band = max(3, int((bot - top) * 0.16))
            lash[max(top, bot - band):bot + 1, x] = 1
    lash = ndi.gaussian_filter(lash, 0.7)
    col = col * (1 - lash[..., None]) + np.array([34, 18, 40])[None, None] * lash[..., None]
    out = np.zeros((h, w, 4), np.uint8)
    out[..., :3] = np.clip(col, 0, 255).astype(np.uint8)
    out[..., 3] = (np.clip(m, 0, 1) * 255).astype(np.uint8)
    return Image.fromarray(out), (x0, y0)


def make_pupil(h):
    w = max(6, int(h * 0.20))
    im = Image.new('RGBA', (w * 4, h * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((0, 0, w * 4 - 1, h * 4 - 1), fill=(120, 20, 10, 255))
    d.ellipse((w * 0.6, h * 0.2, w * 3.4, h * 3.8), fill=(12, 6, 10, 255))
    return im.resize((w, h), Image.LANCZOS)


def make_glow(r=48, col=(255, 214, 90)):
    yy, xx = np.mgrid[-r:r, -r:r]
    d = np.sqrt(xx ** 2 + yy ** 2) / r
    a = np.clip(1 - d, 0, 1) ** 2
    out = np.zeros((2 * r, 2 * r, 4), np.uint8)
    out[..., :3] = col
    out[..., 3] = (a * 255).astype(np.uint8)
    return Image.fromarray(out)


# ----------------------------------------------------------------------------------------------------------------------
# Layout (local frame = pixels of the torso page; the whole rig is then placed on screen with one scale + offset)
HEAD_S = 0.95
NECK_AT = (793, 330)             # torso neck: head neck bottom lands here (the collar top)
SHOULDER_L = (548, 402)          # screen-left shoulder, under the violet drape
SHOULDER_R = (1000, 405)         # screen-right shoulder, under the drape
SNAKE_S = 0.92
# snakes: (piece index, x, y in HEAD texture px (root position), rot deg cw, z: 'back'|'front')
# piece index: 0-3 short S-curls, 4-7 medium C-arches (4,5 arch left; 6,7 arch right), 8-11 long lunges (8,9 up-left; 10,11 up-right)
SNAKES = [
    (8, 70, 230, -62, 'back'), (9, 92, 160, -40, 'back'),            # reach toward the board (left)
    (4, 128, 108, -22, 'back'), (0, 196, 70, -8, 'back'), (1, 290, 66, 8, 'back'),
    (6, 360, 104, 24, 'back'), (10, 410, 170, 34, "back"), (11, 428, 236, 54, "back"),
    (5, 54, 300, -84, 'back'), (7, 444, 300, 82, 'back'),
    (2, 150, 120, -14, 'front'), (3, 334, 118, 14, 'front'),
]
ROOT_TUCK = 0.16                 # share of the snake length hidden inside the head
TARGET_HAND = (905, 64)          # the reach arm's fingertip rests on the top-right corner of the pedestal header
TORSO_CX = 1060                  # screen x of the torso centre (hip arm must stay inside 1280)
TOP_MARGIN = 6                   # hair top stays inside the screen (sef sarti 3)
SCALE = 0.30                     # design px per local px


def main():
    gov = cut_all(RAW + 'maskot_govde.png', 20000)
    gov.sort(key=lambda t: -(t[1].size[0] * t[1].size[1]))
    torso_bb, torso = gov[0]
    rest = sorted(gov[1:], key=lambda t: t[0][1])
    reach_bb, reach = rest[0]
    bent_bb, bent = rest[1]
    hip = None
    if os.path.exists(RAW + 'maskot_kol_bel.png'):
        c = cut_all(RAW + 'maskot_kol_bel.png', 20000)
        hip = trim(max(c, key=lambda t: t[1].size[0] * t[1].size[1])[1])
    heads = sorted(cut_all(RAW + 'maskot_bas.png', 50000), key=lambda t: t[0][0])
    snakes = sorted(cut_all(RAW + 'maskot_yilan.png', 8000), key=lambda t: (t[0][1] // 300, t[0][0]))
    assert len(heads) == 3 and len(snakes) == 12, (len(heads), len(snakes))

    # ---- heads on one canvas size, aligned by their eyes (expression swap does not jump) ----
    base_head = heads[0][1]
    eyes0 = eye_blobs(base_head)
    c0 = np.mean([e['c'] for e in eyes0], 0)
    hw = max(h.size[0] for _, h in heads) + 20
    hh = max(h.size[1] for _, h in heads) + 20
    head_tex = {}
    for nm, (_, h) in zip(['smirk', 'laugh', 'hiss'], heads):
        try:
            c = np.mean([e['c'] for e in eye_blobs(h)], 0)
        except Exception:
            c = c0
        can = Image.new('RGBA', (hw, hh), (0, 0, 0, 0))
        can.alpha_composite(h, (int(round(10 + c0[0] - c[0])), int(round(10 + c0[1] - c[1]))))
        head_tex[nm] = can
    eyes = eye_blobs(head_tex['smirk'])
    ha = np.asarray(head_tex['smirk'])[..., 3] > 128
    ys, xs = np.nonzero(ha)
    neck_bottom = (xs[ys > ys.max() - 6].mean(), ys.max())
    head_piv = (neck_bottom[0], neck_bottom[1] - 40)

    # ---- rig in local px ----
    tx0, ty0 = torso_bb[0], torso_bb[1]
    P = {}

    def add(name, tex, piv_px, at, rot=0, z=0, parent=None, s=1.0, **kw):
        P[name] = dict(tex=tex, piv_px=piv_px, at=at, rot=rot, z=z, parent=parent, s=s, **kw)

    add('torso', torso, (NECK_AT[0] - tx0, NECK_AT[1] - ty0), NECK_AT, z=0, note='breastplate + chiton + serpent tail; tail end hides behind the board frame')
    # head: neck bottom on the collar top
    hs = HEAD_S
    head_at = (NECK_AT[0], NECK_AT[1] - (neck_bottom[1] - head_piv[1]) * hs)
    add('head', head_tex['smirk'], head_piv, head_at, z=20, parent='torso', s=hs, alt=['head_laugh', 'head_hiss'],
        note='expression swap = whole head texture (only mouth/brows differ; eyes aligned)')

    def head_to_local(p):
        return (head_at[0] + (p[0] - head_piv[0]) * hs, head_at[1] + (p[1] - head_piv[1]) * hs)

    # arms: reach arm shoulder stump = right end of the horizontal arm
    ra = np.asarray(reach)[..., 3] > 128
    ys, xs = np.nonzero(ra[:, -40:])
    reach_piv = (reach.size[0] - 34, ys.mean())
    ys, xs = np.nonzero(ra[:, :40])
    reach_tip = (2, ys.mean())
    add('armL', reach, reach_piv, SHOULDER_L, z=-5, parent='torso', note='reach arm; shoulder stump under the left drape')
    if hip is not None:
        hpa = np.asarray(hip)[..., 3] > 128
        ys, xs = np.nonzero(hpa[:60])
        hip_piv = (xs.mean(), 30)
        add('armR', hip, hip_piv, SHOULDER_R, rot=14, z=-5, parent='torso', s=bent.size[1] * 0.92 / hip.size[1], note='hand on hip; shoulder stump under the right drape')

    # snakes
    for i, (idx, x, y, rot, zz) in enumerate(SNAKES):
        sbb, st = snakes[idx]
        sa = np.asarray(st)[..., 3] > 128
        ys, xs = np.nonzero(sa[-20:])
        root = (xs.mean(), st.size[1] - 4)
        tuck = st.size[1] * ROOT_TUCK
        piv = (root[0], root[1] - tuck)
        add('snake%02d' % i, st, piv, head_to_local((x, y)), rot=rot, z=(10 + i if zz == 'back' else 40 + i), parent='head', s=SNAKE_S * hs,
            src=idx, arc=[-14, 14], note=('reach toward the board' if idx in (8, 9) else 'hair snake') + ' ; root hidden ' + ('behind' if zz == 'back' else 'in the cap of') + ' the head')

    # lids, pupils (head texture px -> local)
    for side, e in zip('LR', eyes):
        lid, (lx, ly) = make_lid(head_tex['smirk'], e)
        add('lid' + side, lid, (lid.size[0] / 2, 0), head_to_local((lx + lid.size[0] / 2, ly)), z=31, parent='head', s=hs,
            sy=0.48, note='upper lid, pivot top; rest scaleY 0.48 = half-closed smug look; 1 = closed (blink); 0 = wide (petrify)')
        x0, y0, x1, y1 = e['box']
        pup = make_pupil(int((y1 - y0) * 0.92))
        add('pupil' + side, pup, (pup.size[0] / 2, pup.size[1] / 2), head_to_local(e['c']), z=30, parent='head', s=hs,
            range=[round((x1 - x0) * 0.22 * hs, 1), round((y1 - y0) * 0.12 * hs, 1)], note='slit pupil; clip with eyeMask; look = translate inside range')
        mask = np.zeros((y1 - y0 + 4, x1 - x0 + 4, 4), np.uint8)
        mask[2:-2, 2:-2, :3] = 255
        mask[2:-2, 2:-2, 3] = (e['mask'][y0:y1, x0:x1] * 255).astype(np.uint8)
        add('eyeMask' + side, Image.fromarray(mask), (mask.shape[1] / 2, mask.shape[0] / 2), head_to_local(e['c']), z=29, parent='head', s=hs,
            aux=True, note='mask sprite for the pupil; invisible')
        g = make_glow(int((x1 - x0) * 0.9))
        add('glow' + side, g, (g.size[0] / 2, g.size[1] / 2), head_to_local(e['c']), z=32, parent='head', s=hs, aux=True, hide=True,
            note='petrify: eyes glow gold (additive), hidden at rest')

    # ---- screen placement: one scale + offset; reach arm aimed at the pedestal corner ----
    def compose(scale, off, arm_rot, draw=True, show=None):
        can = Image.new('RGBA', (W, H), (0, 0, 0, 0)) if draw else None
        order = sorted(P.items(), key=lambda kv: kv[1]['z'])
        boxes = {}
        for nm, p in order:
            if p.get('aux') or p.get('hide'):
                continue
            if show and nm not in show:
                continue
            rot = p['rot'] + (arm_rot if nm == 'armL' else 0)
            at = (off[0] + p['at'][0] * scale, off[1] + p['at'][1] * scale)
            s = p['s'] * scale
            if p.get('sy'):
                tex = p['tex'].resize((p['tex'].size[0], max(1, round(p['tex'].size[1] * p['sy']))), Image.LANCZOS)
            else:
                tex = p['tex']
            M = 400
            tmp = Image.new('RGBA', (W + 2 * M, H + 2 * M), (0, 0, 0, 0))
            paste_part(tmp, tex, s, p['piv_px'], (at[0] + M, at[1] + M), rot)
            bb = tmp.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
            boxes[nm] = (bb[0] - M, bb[1] - M, bb[2] - M, bb[3] - M) if bb else None
            if draw:
                can.alpha_composite(tmp.crop((M, M, M + W, M + H)))
        return can, boxes

    s = SCALE
    # x: torso centre; y: hair top at TOP_MARGIN
    tcx_local = torso_bb[0] + torso.size[0] * 0.55
    off = [TORSO_CX - tcx_local * s, 0]
    _, bx = compose(s, off, 0, draw=False)
    top = min(b[1] for n, b in bx.items() if b)
    off[1] = TOP_MARGIN - top
    # arm aim
    sh = (off[0] + SHOULDER_L[0] * s, off[1] + SHOULDER_L[1] * s)
    vec0 = (reach_tip[0] - reach_piv[0], reach_tip[1] - reach_piv[1])
    ang0 = math.degrees(math.atan2(vec0[1], vec0[0]))
    ang1 = math.degrees(math.atan2(TARGET_HAND[1] - sh[1], TARGET_HAND[0] - sh[0]))
    arm_rot = ang1 - ang0
    while arm_rot > 180: arm_rot -= 360
    while arm_rot < -180: arm_rot += 360
    P['armL']['rot'] = arm_rot
    tip = rot_point((sh[0] + vec0[0] * s, sh[1] + vec0[1] * s), sh, arm_rot)
    # split the torso at the frame's right edge: the tail end left of it is a separate layer BEHIND the frame, the body stays in
    # front of the frame and above the arms (shoulder stumps under the drapes); the seam is the frame's outer edge, never visible
    fr_right = json.load(open(OUT + 'sahne.json'))['frame']['box'][2]
    cut = int(round((fr_right - off[0]) / s - torso_bb[0]))
    ta = np.asarray(torso).copy()
    tb = ta.copy()
    ta[:, :max(0, cut), 3] = 0
    tb[:, max(0, cut):, 3] = 0
    P['torso']['tex'] = Image.fromarray(ta)
    P['tail'] = dict(P['torso'], tex=Image.fromarray(tb), z=-20, note='tail end behind the board frame (z -20); same pivot as torso, follows it')
    P['tail']['parent'] = 'torso'
    P['torso']['note'] = 'breastplate + chiton + visible tail; drawn in front of the frame, above both arms'
    full, bx = compose(s, off, 0)
    allb = [b for b in bx.values() if b]
    bbox = (min(b[0] for b in allb), min(b[1] for b in allb), max(b[2] for b in allb), max(b[3] for b in allb))
    out_of_screen = {n: b for n, b in bx.items() if b and (b[0] < 0 or b[1] < 0 or b[2] > W or b[3] > H)}

    # ---- write textures + parcalar.json ----
    TEXMAX = 2.0                       # texture px per design px at most (sharp at 2x DPR)
    out = {'design': [W, H], 'scale': s, 'units': 'at = design px of the pivot at rest; piv = normalised; s = design px per texture px; rot = deg cw',
           'bbox_rest': bbox, 'reach_tip': [round(tip[0], 1), round(tip[1], 1)], 'parts': {}}
    for nm, p in P.items():
        tex = p['tex']
        ds = p['s'] * s                                    # design px per source px
        k = min(1.0, TEXMAX * ds)                          # texture downscale
        t2 = tex.resize((max(1, round(tex.size[0] * k)), max(1, round(tex.size[1] * k))), Image.LANCZOS) if k < 1 else tex
        rel = 'maskot/%s.webp' % nm
        save(t2, rel)
        at = (off[0] + p['at'][0] * s, off[1] + p['at'][1] * s)
        e = {'tex': rel, 'parent': p['parent'], 'z': p['z'], 's': round(ds / k, 4),
             'piv': [round(p['piv_px'][0] / tex.size[0], 4), round(p['piv_px'][1] / tex.size[1], 4)],
             'at': [round(at[0], 1), round(at[1], 1)], 'rot': round(p['rot'], 2)}
        for kk in ('sy', 'arc', 'range', 'aux', 'hide', 'note', 'alt', 'src'):
            if kk in p:
                e[kk] = p[kk]
        out['parts'][nm] = e
    for nm in ('laugh', 'hiss'):
        save(head_tex[nm].resize(out['parts']['head'] and (round(head_tex[nm].size[0] * min(1, TEXMAX * HEAD_S * s)),
                                                           round(head_tex[nm].size[1] * min(1, TEXMAX * HEAD_S * s))), Image.LANCZOS), 'maskot/head_%s.webp' % nm)
    out['parts']['head']['alt'] = ['maskot/head_laugh.webp', 'maskot/head_hiss.webp']
    out['zNote'] = ('draw order: tail (-20, BEHIND the board frame) | frame | arms (-5) < torso (0) < hair snakes back (10..) < head (20) < eye mask/pupils/lids (29-31) < '
                    'front snakes (40..). Arms and everything above the torso are in FRONT of the frame (the reach arm lies on the header).')
    out['reactions'] = {
        'idle': 'breath torso y 1-2 px (3.5 s); snakes sway in separate phases inside arc; blink = lids scaleY 0.48 -> 1 -> 0.48 every 4-7 s; pupils wander',
        'spin': 'head leans 3 deg toward the board, pupils follow the reels, reach snakes lunge 10 deg',
        'petrify': 'lids 0.48 -> 0 (wide), glowL/R fade in, pupils narrow (scaleX 0.6), snakes 08/09 lunge toward the target cell, head_hiss',
        'bigWin': 'head_laugh, head tilts back 6 deg, all snakes open outward (+10 deg away from the head centre), torso bounces',
        'bonus': 'reach arm lifts 20-30 deg (beckon), snakes hang toward the board',
        'loss': 'small shrug: torso 2 px, lids 0.48 -> 0.62, pupils roll up',
    }
    json.dump(out, open(MOUT + 'parcalar.json', 'w'), indent=1, ensure_ascii=False)

    # ---- previews ----
    full.save('art/maskot-rig.png')
    sc = json.load(open(OUT + 'sahne.json'))
    bg = Image.open(OUT + sc['bg']['far']['tex']).convert('RGBA')
    bg.alpha_composite(Image.open(OUT + sc['bg']['mid']['tex']).convert('RGBA'))
    # torso layer (behind frame), then frame, then the rest
    torso_only, _ = compose(s, off, 0, show={'tail'})
    bg.alpha_composite(torso_only)
    fr = Image.open(OUT + sc['frame']['tex']).convert('RGBA')
    fb = sc['frame']['box']
    bg.alpha_composite(fr, (fb[0], fb[1]))
    # symbols on the board
    sym = json.load(open(OUT + 'sym/sym.json'))
    grid = [['k', 'helmet', 'ten', 'S', 'a', 'grapes'], ['q', 'mirror', 'j', 'lyre', 'ten', 'k'], ['a', 'j', 'wild', 'q', 'S', 'j'],
            ['grapes', 'ten', 'k', 'mirror', 'a', 'q'], ['j', 'bonus', 'q', 'ten', 'helmet', 'a']]
    rx, ry = sc['board']['reel'][:2]
    cell = sc['board']['cell']
    for r, row in enumerate(grid):
        for c, k in enumerate(row):
            if k == 'S':
                st = Image.open('art/qa/statue-preview.png').convert('RGBA')
                idx = 5 if c == 3 else 8
                im = st.crop((idx * 200, 0, idx * 200 + 200, 200)).resize((cell, cell), Image.LANCZOS)
                bg.alpha_composite(im, (rx + c * cell, ry + r * cell))
                continue
            im = Image.open(OUT + sym['symbols'][k]['tex']).convert('RGBA')
            f = 0.86 * cell / max(im.size)
            im = im.resize((round(im.size[0] * f), round(im.size[1] * f)), Image.LANCZOS)
            bg.alpha_composite(im, (rx + c * cell + (cell - im.size[0]) // 2, ry + r * cell + (cell - im.size[1]) // 2))
    rest_only, _ = compose(s, off, 0, show={k for k in P if k != 'tail'})
    bg.alpha_composite(rest_only)
    lg = Image.open(OUT + sc['logo']['tex']).convert('RGBA')
    lb = sc['logo']['box']
    bg.alpha_composite(lg.resize((lb[2] - lb[0], lb[3] - lb[1]), Image.LANCZOS), (lb[0], lb[1]))
    # bar zone marker (kit draws the bar here)
    bg.convert('RGB').save('art/maskot-birlesik.png')
    print(json.dumps({'outside': out_of_screen, 'bbox': bbox, 'tip': out['reach_tip'], 'armRot': round(arm_rot, 1), 'parts': len(P),
                      'eyes': [e['box'] for e in eyes]}, default=int))


if __name__ == '__main__':
    main()
