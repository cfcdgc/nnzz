"""Jaguar warrior cut-out puppet: parts sheets (maskot_govde_v1, maskot_bas_v1) -> game/assets/art/maskot/ (one webp per part
+ atlas maskot.webp/json), art/parcalar.json (rig + pose presets + symbols from art/semboller.json), previews
art/maskot-birlesik.png (full size, rest pose on the step) and art/maskot-pozlar.png (all presets).

  python art/build_maskot.py

Rig rules (studio): rigid parts only (no mesh bending), every joint root runs UNDER a costume edge (arm roots into the armour
arm holes, thigh roots under the skirt, neck under the collar, forearm roots under the gold arm band, shin roots behind the
thigh), z order never changes, no part appears or disappears (eyelids/brows are overlays at alpha 0 at rest).
Units: SHEET px for the rig table below; exported in design px (1280x720 screen) with DESIGN_K.
"""
import json, os, math
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import cutlib as C

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw')
OUT = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets', 'art'))
DESIGN_K = 0.18          # sheet px -> design px (crouched jaguar ~310 design px tall)
TEX_K = 0.42             # sheet px -> stored px (texScale = TEX_K / DESIGN_K = 1.68)

BODY = {  # name: component centre (sheet px) on maskot_govde_v1
    'govde': (303, 282), 'peştamal': (714, 335), 'kuyruk1': (975, 315), 'kuyruk2': (1180, 313), 'kuyruk3': (1378, 281),
    'kol_on_ust': (122, 776), 'kol_on_alt': (413, 820), 'kol_arka_ust': (734, 776), 'kol_arka_alt': (997, 812), 'kalp': (1354, 779),
    'bacak_on_ust': (198, 1237), 'bacak_on_alt': (534, 1315), 'bacak_arka_ust': (920, 1236), 'bacak_arka_alt': (1283, 1311)}
HEAD = {'bas': (322, 345), 'tac_arka': (1252, 360), 'cene': (780, 500), 'tac_on': (305, 865), 'kupe_sol': (662, 859),
        'kupe_sag': (879, 859), 'kapak_sol': (1126, 794), 'kapak_sag': (1359, 794), 'kas_sol': (1124, 972), 'kas_sag': (1376, 973)}


def load_parts():
    out = {}
    for sheet, table in (('maskot_govde_v1', BODY), ('maskot_bas_v1', HEAD)):
        a = C.rgba(os.path.join(RAW, sheet + '.png'))
        lab, comps = C.components(a, min_area=400)
        for n, (x, y) in table.items():
            c = min(comps, key=lambda c: (c['cx'] - x) ** 2 + (c['cy'] - y) ** 2)
            m = lab[c['sl']] == c['id']
            cr = a[c['sl']].copy()
            cr[..., 3] *= m
            out[n] = cr
    # clean-ups (code, not paint): the torso keeps only the armour (its neck and hip fur stubs would show over the head/thighs),
    # the head loses its neck stub (the jaw sits there; the torso neck shows under it)
    t = out['govde']
    hsv = np.asarray(Image.fromarray(t[..., :3].astype(np.uint8)).convert('HSV')).astype(np.float32)
    fur = (hsv[..., 1] < 150) & (hsv[..., 0] > 10) & (hsv[..., 0] < 32) & (hsv[..., 2] > 120)
    h, w = fur.shape
    yy = np.arange(h)[:, None]
    fur_bot = fur & (yy > 0.78 * h)          # hip stubs only; the neck fur stays (it is the neck under the head)
    lab, n = ndi.label(fur_bot)
    kill = np.zeros_like(fur)
    for i in range(1, n + 1):
        mm = lab == i
        if mm.sum() > 800:
            kill |= mm
    kill = ndi.binary_dilation(kill, iterations=1) & (fur | (t[..., 3] < 250))
    t[..., 3] *= ~kill
    out['govde_kesik'] = int(kill.sum())
    hd = out['bas']
    H, Wd = hd.shape[:2]
    yy, xx = np.mgrid[0:H, 0:Wd]
    neck = (yy > 0.79 * H) & (xx < 0.66 * Wd)
    hd[..., 3] *= ~neck
    # front armhole rim: the torso pixels around the screen-left arm hole become an overlay drawn ABOVE the front arm,
    # so the front arm root runs under the armour edge while the arm itself stays in front of the body
    for k in ('govde', 'bas'):
        a = out[k]
        al = a[..., 3] > 4
        ys, xs = np.nonzero(al)
        out[k] = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    g = out['govde']
    gh, gw = g.shape[:2]
    yy, xx = np.mgrid[0:gh, 0:gw]
    cx, cy, rx, ry = gw * 0.075, gh * 0.33, gw * 0.11, gh * 0.165
    ell = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1.0
    ov = g.copy()
    ov[..., 3] *= ndi.gaussian_filter(ell.astype(np.float32), 1.2)
    ys, xs = np.nonzero(ov[..., 3] > 4)
    out['omuz_on'] = ov[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    out['omuz_on_off'] = (float(xs.min()), float(ys.min()))
    return out


def col_centre(a, f0, f1):
    al = a[..., 3]
    h = al.shape[0]
    band = al[int(f0 * h):max(int(f1 * h), int(f0 * h) + 1)]
    xs = np.arange(al.shape[1])
    w = band.sum(0)
    return float((xs * w).sum() / max(w.sum(), 1))


def rig(P):
    """returns {part: dict(parent, at (px in parent image), pivot (px in own image), z, s)}"""
    def top(n, f=0.10):
        a = P[n]; return (col_centre(a, f - 0.04, f + 0.04), f * a.shape[0])
    def at(n, f):
        a = P[n]; return (col_centre(a, f - 0.04, f + 0.04), f * a.shape[0])
    g = P['govde']; gh, gw = g.shape[:2]
    b = P['bas']; bh, bw = b.shape[:2]
    R = {}
    R['govde'] = dict(parent=None, at=(0, 0), pivot=(gw * 0.5, gh * 0.62), z=10, s=1)
    # back limbs (screen right side of a left-facing 3/4 figure) behind the torso
    R['kuyruk1'] = dict(parent='govde', at=(gw * 0.70, gh * 0.80), pivot=top('kuyruk1', 0.08), z=1, s=0.85)
    R['kuyruk2'] = dict(parent='kuyruk1', at=at('kuyruk1', 0.90), pivot=top('kuyruk2', 0.08), z=0, s=1)
    R['kuyruk3'] = dict(parent='kuyruk2', at=at('kuyruk2', 0.90), pivot=top('kuyruk3', 0.06), z=-1, s=1)
    R['bacak_arka_ust'] = dict(parent='govde', at=(gw * 0.72, gh * 0.84), pivot=top('bacak_arka_ust', 0.14), z=3, s=1)
    R['bacak_arka_alt'] = dict(parent='bacak_arka_ust', at=at('bacak_arka_ust', 0.84), pivot=top('bacak_arka_alt', 0.09), z=2, s=1)
    R['kol_arka_ust'] = dict(parent='govde', at=(gw * 0.915, gh * 0.33), pivot=top('kol_arka_ust', 0.14), z=5, s=1)
    R['kol_arka_alt'] = dict(parent='kol_arka_ust', at=at('kol_arka_ust', 0.80), pivot=top('kol_arka_alt', 0.10), z=4, s=1)
    R['kalp'] = dict(parent='kol_arka_alt', at=at('kol_arka_alt', 0.78), pivot=(P['kalp'].shape[1] * 0.5, P['kalp'].shape[0] * 0.62), z=6, s=0.62)
    R['bacak_on_ust'] = dict(parent='govde', at=(gw * 0.30, gh * 0.84), pivot=top('bacak_on_ust', 0.14), z=8, s=1)
    R['bacak_on_alt'] = dict(parent='bacak_on_ust', at=at('bacak_on_ust', 0.84), pivot=top('bacak_on_alt', 0.09), z=7, s=1)
    R['peştamal'] = dict(parent='govde', at=(gw * 0.5, gh * 0.70), pivot=(P['peştamal'].shape[1] * 0.5, P['peştamal'].shape[0] * 0.05), z=12, s=0.9)
    R['tac_arka'] = dict(parent='bas', at=(bw * 0.50, bh * 0.10), pivot=(P['tac_arka'].shape[1] * 0.5, P['tac_arka'].shape[0] * 0.95), z=13, s=0.9)
    R['cene'] = dict(parent='bas', at=(bw * 0.60, bh * 0.66), pivot=(P['cene'].shape[1] * 0.5, P['cene'].shape[0] * 0.12), z=14, s=0.78)
    R['bas'] = dict(parent='govde', at=(gw * 0.48, gh * 0.12), pivot=(bw * 0.44, bh * 0.92), z=15, s=1)
    R['kupe_sol'] = dict(parent='bas', at=(bw * 0.10, bh * 0.50), pivot=(P['kupe_sol'].shape[1] * 0.5, P['kupe_sol'].shape[0] * 0.12), z=16, s=0.42)
    R['kupe_sag'] = dict(parent='bas', at=(bw * 0.91, bh * 0.45), pivot=(P['kupe_sag'].shape[1] * 0.5, P['kupe_sag'].shape[0] * 0.12), z=16, s=0.38)
    R['tac_on'] = dict(parent='bas', at=(bw * 0.53, bh * 0.08), pivot=(P['tac_on'].shape[1] * 0.5, P['tac_on'].shape[0] * 0.9), z=17, s=0.62)
    R['kapak_sol'] = dict(parent='bas', at=(bw * 0.50, bh * 0.335), pivot=(P['kapak_sol'].shape[1] * 0.5, P['kapak_sol'].shape[0] * 0.15), z=18, s=0.42, hide=True)
    R['kapak_sag'] = dict(parent='bas', at=(bw * 0.78, bh * 0.31), pivot=(P['kapak_sag'].shape[1] * 0.5, P['kapak_sag'].shape[0] * 0.15), z=18, s=0.36, hide=True)
    R['kas_sol'] = dict(parent='bas', at=(bw * 0.48, bh * 0.28), pivot=(P['kas_sol'].shape[1] * 0.5, P['kas_sol'].shape[0] * 0.5), z=19, s=0.40, hide=True)
    R['kas_sag'] = dict(parent='bas', at=(bw * 0.78, bh * 0.26), pivot=(P['kas_sag'].shape[1] * 0.5, P['kas_sag'].shape[0] * 0.5), z=19, s=0.34, hide=True)
    off = P['omuz_on_off']
    R['omuz_on'] = dict(parent='govde', at=off, pivot=(0, 0), z=22, s=1)
    R['kol_on_ust'] = dict(parent='govde', at=(gw * 0.085, gh * 0.33), pivot=top('kol_on_ust', 0.14), z=21, s=1)
    R['kol_on_alt'] = dict(parent='kol_on_ust', at=at('kol_on_ust', 0.80), pivot=top('kol_on_alt', 0.10), z=20, s=1)
    return R


# pose presets: degrees, clockwise positive (screen y down); absent = 0. root = torso position offset (sheet px) + rotation
POSES = {
    'durus': {},
    'comelme': {'_root': (0, 0, -12), 'bas': 10, 'bacak_on_ust': 95, 'bacak_on_alt': -150, 'bacak_arka_ust': 70, 'bacak_arka_alt': -135,
                'kol_on_ust': 25, 'kol_on_alt': -15, 'kol_arka_ust': -150, 'kol_arka_alt': 20, 'kuyruk1': -55, 'kuyruk2': -35, 'kuyruk3': -30,
                'peştamal': 14, 'tac_arka': -6, 'tac_on': -4},
    'tutunma': {'_root': (0, 0, -18), 'bas': 10, 'bacak_on_ust': 55, 'bacak_on_alt': -70, 'bacak_arka_ust': -10, 'bacak_arka_alt': -20,
                'kol_on_ust': 120, 'kol_on_alt': -10, 'kol_arka_ust': -165, 'kol_arka_alt': 10, 'kuyruk1': -70, 'kuyruk2': -25, 'kuyruk3': -20,
                'peştamal': 20},
    'sicrama': {'_root': (0, 0, -25), 'bas': 12, 'bacak_on_ust': 95, 'bacak_on_alt': -60, 'bacak_arka_ust': -35, 'bacak_arka_alt': 30,
                'kol_on_ust': 75, 'kol_on_alt': -30, 'kol_arka_ust': -120, 'kol_arka_alt': -25, 'kuyruk1': -95, 'kuyruk2': -30, 'kuyruk3': -40,
                'peştamal': 30, 'tac_arka': -18, 'tac_on': -12},
    'firlatma': {'_root': (0, 0, 8), 'bas': -10, 'cene': -14, 'bacak_on_ust': 30, 'bacak_on_alt': -40, 'bacak_arka_ust': -20, 'bacak_arka_alt': 10,
                 'kol_on_ust': 50, 'kol_on_alt': 40, 'kol_arka_ust': -175, 'kol_arka_alt': -35, 'kuyruk1': -40, 'kuyruk2': 30, 'kuyruk3': 30,
                 'tac_arka': 12, 'tac_on': 10},
    'kukreme': {'_root': (0, 0, 4), 'bas': -16, 'cene': -26, 'bacak_on_ust': 25, 'bacak_on_alt': -30, 'bacak_arka_ust': -15, 'bacak_arka_alt': 15,
                'kol_on_ust': 25, 'kol_on_alt': 60, 'kol_arka_ust': -40, 'kol_arka_alt': -80, 'kuyruk1': -80, 'kuyruk2': -40, 'kuyruk3': -40,
                'tac_arka': 16, 'tac_on': 12},
}


def mat(tx, ty, rot, s=1.0):
    c, si = math.cos(math.radians(rot)) * s, math.sin(math.radians(rot)) * s
    return np.array([[c, -si, tx], [si, c, ty], [0, 0, 1]])


def world(R, pose):
    """world matrix per part: maps part image px -> canvas px"""
    W = {}
    root = pose.get('_root', (0, 0, 0))
    def get(n):
        if n in W:
            return W[n]
        r = R[n]
        rot = pose.get(n, 0)
        local = mat(0, 0, rot, r['s']) @ mat(-r['pivot'][0], -r['pivot'][1], 0)
        if r['parent'] is None:
            M = mat(root[0], root[1], root[2]) @ local
        else:
            M = get(r['parent']) @ mat(r['at'][0], r['at'][1], 0) @ local
        W[n] = M
        return M
    for n in R:
        get(n)
    return W


def render(P, R, pose, scale=1.0, show_hidden=False, size=None):
    Wm = world(R, pose)
    # bounds
    pts = []
    for n, M in Wm.items():
        if R[n].get('hide') and not show_hidden:
            continue
        h, w = P[n].shape[:2]
        for x, y in ((0, 0), (w, 0), (0, h), (w, h)):
            p = M @ [x, y, 1]; pts.append(p[:2])
    pts = np.array(pts)
    x0, y0 = pts.min(0) - 20; x1, y1 = pts.max(0) + 20
    Wc, Hc = int((x1 - x0) * scale), int((y1 - y0) * scale)
    can = Image.new('RGBA', (Wc, Hc))
    for n in sorted(Wm, key=lambda n: R[n]['z']):
        if R[n].get('hide') and not show_hidden:
            continue
        M = mat(-x0 * scale, -y0 * scale, 0, scale) @ Wm[n]
        inv = np.linalg.inv(M)
        im = Image.fromarray(P[n].clip(0, 255).astype(np.uint8), 'RGBA')
        t = im.transform((Wc, Hc), Image.AFFINE, tuple(inv[:2].flatten()), resample=Image.BICUBIC)
        can.alpha_composite(t)
    return can, (x0, y0)


def joint_world(R, pose, n):
    Wm = world(R, pose)
    r = R[n]
    return (Wm[n] @ [r['pivot'][0], r['pivot'][1], 1])[:2]


def main():
    P = load_parts()
    print('  torso fur stub pixels removed:', P.pop('govde_kesik'))
    R = rig(P)
    P.pop('omuz_on_off')
    os.makedirs(os.path.join(OUT, 'maskot'), exist_ok=True)
    texs = {}
    parts = []
    for n, r in R.items():
        im = Image.fromarray(P[n].clip(0, 255).astype(np.uint8), 'RGBA')
        k = TEX_K * r['s']
        tex = C.scale(im, k)
        tex.save(os.path.join(OUT, 'maskot', n.replace('ş', 's') + '.webp'), 'WEBP', quality=92, method=6)
        texs[n.replace('ş', 's')] = tex
        h, w = P[n].shape[:2]
        d = DESIGN_K * r['s']
        par = r['parent']
        if par is None:
            rest = [0.0, 0.0]
        else:
            pr = R[par]
            # pivot of this part relative to the parent's pivot, in design px, parent at rot 0
            rest = [round((r['at'][0] - pr['pivot'][0]) * DESIGN_K * pr['s'], 1), round((r['at'][1] - pr['pivot'][1]) * DESIGN_K * pr['s'], 1)]
        parts.append(dict(name=n.replace('ş', 's'), tex='maskot/' + n.replace('ş', 's'), atlas='maskot', frame=n.replace('ş', 's'),
                          size=[round(w * d, 1), round(h * d, 1)], pivot=[round(r['pivot'][0] / w, 3), round(r['pivot'][1] / h, 3)],
                          parent=par.replace('ş', 's') if par else None, x=rest[0], y=rest[1], rot=0, z=r['z'],
                          texScale=round(TEX_K / DESIGN_K, 2), hide=bool(r.get('hide', False))))
    at, pos = C.pack(texs, max_w=2048)
    at.save(os.path.join(OUT, 'maskot.webp'), 'WEBP', quality=92, method=6)
    json.dump(pos, open(os.path.join(OUT, 'maskot.json'), 'w'), indent=0)
    poses = {k: {kk.replace('ş', 's'): (list(v) if isinstance(v, tuple) else v) for kk, v in p.items()} for k, p in POSES.items()}
    # where the paws and feet are in each pose (design px relative to the torso pivot), for placing him on steps
    contacts = {}
    for k, p in POSES.items():
        Wm = world(R, p)
        def pt(n, fx, fy):
            h, w = P[n].shape[:2]
            q = Wm[n] @ [fx * w, fy * h, 1]
            return [round(q[0] * DESIGN_K, 1), round(q[1] * DESIGN_K, 1)]
        contacts[k] = dict(on_ayak=pt('bacak_on_alt', 0.35, 0.97), arka_ayak=pt('bacak_arka_alt', 0.65, 0.97),
                           on_pence=pt('kol_on_alt', 0.45, 0.78), kalp=pt('kalp', 0.5, 0.5))
    sym = json.load(open(os.path.join(HERE, 'semboller.json')))
    doc = dict(oyun='Jaguar Heartbreak (AW29)', surum=1,
               birim='design px (1280x720 landscape). maskot: x,y = pivot relative to the parent pivot (parent at rot 0); root (govde) '
                     'x,y = 0 at its pivot; rot degrees clockwise; texScale = stored px / design px. semboller: one cell 74x74, x,y = part '
                     'centre relative to the cell centre.',
               kurallar=['rigid cut-out parts, no mesh bending; joints rotate under costume edges (arm roots in the armour arm holes, '
                         'thigh roots under the skirt, forearm roots under the gold arm band, shin roots behind the thigh, neck under the head)',
                         'z order is fixed; nothing appears or disappears: kapak_* (eyelids) and kas_* (brows) are overlays, hide=true at rest, '
                         'blink = eyelid scaleY 0 -> 1 -> 0; cene (jaw) rotation opens the mouth, no texture swap needed',
                         'kalp (ruby heart) is parented to the back forearm paw; to throw it, reparent to the stage keeping its world transform',
                         'on_* = screen-left limbs (in front), arka_* = screen-right limbs (behind the torso); the figure faces left'],
               maskot=dict(atlas='maskot', parts=sorted(parts, key=lambda p: p['z']), pozlar=poses, temas=contacts,
                           poz_notu='pose presets are rotations (deg) per part, _root = [dx, dy, rot] of the torso; blend between them with ease, '
                                    'overshoot on landings; comelme = idle on the terrace step, tutunma = hangs on the column 6 rim, '
                                    'sicrama = mid-air leap between steps, firlatma = heart throw at the disc, kukreme = roar on a lit ring'),
               semboller=sym['semboller'], sembol_atlas='sym', spark=sym['spark'])
    json.dump(doc, open(os.path.join(HERE, 'parcalar.json'), 'w'), indent=1, ensure_ascii=False)
    import shutil
    shutil.copy(os.path.join(HERE, 'parcalar.json'), os.path.join(OUT, 'maskot', 'parcalar.json'))

    # previews: every pose on a contrast backdrop, plus the rest (crouch) pose at full in-game size
    tiles = []
    for k in POSES:
        im, _ = render(P, R, POSES[k], scale=0.25)
        bg = Image.new('RGBA', im.size, (70, 110, 160, 255)); bg.alpha_composite(im)
        tiles.append((k, bg.convert('RGB')))
    Hm = max(t.height for _, t in tiles)
    sheet = Image.new('RGB', (sum(t.width + 10 for _, t in tiles), Hm + 20), (40, 40, 44))
    from PIL import ImageDraw
    d = ImageDraw.Draw(sheet); x = 0
    for k, t in tiles:
        sheet.paste(t, (x, 20)); d.text((x + 4, 4), k, fill=(255, 255, 0)); x += t.width + 10
    sheet.save(os.path.join(HERE, 'maskot-pozlar.png'))
    im, _ = render(P, R, POSES['comelme'], scale=DESIGN_K)
    im.save(os.path.join(HERE, 'maskot-birlesik.png'))
    im2, _ = render(P, R, POSES['durus'], scale=0.5, show_hidden=False)
    bg = Image.new('RGBA', im2.size, (70, 110, 160, 255)); bg.alpha_composite(im2); bg.convert('RGB').save(os.path.join(HERE, 'maskot-durus-buyuk.jpg'), quality=88)
    print('maskot parts', len(parts), 'atlas', at.size, 'crouch preview', im.size)


if __name__ == '__main__':
    main()
