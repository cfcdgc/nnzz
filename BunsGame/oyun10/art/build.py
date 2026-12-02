"""BG30 Octopus Underhand - final art build (art agent, 2 Dec 2026).
  python art/build.py [bolum ...]     bolum: sym parca maskot sahne cerceve logo bonus kapak qa   (default: all)
Raw sheets (art/gen/raw) -> keyed/connected-part cuts -> game-ready webp (game/assets/art/) + json, store/ cover layers, proofs (art/qa/).
Sheets are cut by connected parts (kes.py, copied from BG6/BG22), never along straight grid lines.
Design units: 1280x720 landscape, cell 100 px, board interior 290,64-990,564 (art/k2/dizilim.json). Textures 2.56x (256 px per cell)."""
import json, os, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kes

ROOT = os.path.dirname(HERE)
RAW = os.path.join(HERE, 'gen', 'raw')
CUTS = os.path.join(HERE, 'cuts')
OUT = os.path.join(ROOT, 'game', 'assets', 'art')
STORE = os.path.join(ROOT, 'store')
QA = os.path.join(HERE, 'qa')
for d in (CUTS, OUT, STORE, QA):
    os.makedirs(d, exist_ok=True)

W, H = 1280, 720
CELL, COLS, ROWS = 100, 7, 5
IX0, IY0 = 290, 64
SYM = 256                       # texture px per cell
TS = SYM / CELL                 # texture scale (2.56)
MAN = {}                        # manifest written at the end: key -> info


def raw(name):
    return Image.open(os.path.join(RAW, name + '.png')).convert('RGBA')


def rs(im, k):
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def crop_a(im, thr=8):
    bb = im.getchannel('A').point(lambda v: 255 if v > thr else 0).getbbox()
    return im.crop(bb), bb


def save(im, rel, q=92, lossless=False):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if lossless:
        im.save(p, 'WEBP', lossless=True, method=6)
    else:
        im.save(p, 'WEBP', quality=q, method=6, exact=False)
    return rel.replace(chr(92), '/')


def alpha_box(im, thr=40):
    a = np.asarray(im)[..., 3] > thr
    ys, xs = np.nonzero(a)
    return int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1)


def clean_alpha(im, thr=10):
    """Drop faint alpha haze the model leaves around transparent sprites (keeps soft edges above thr)."""
    a = np.asarray(im).copy()
    al = a[..., 3]
    al[al < thr] = 0
    # remove tiny islands
    m = al > 0
    lab, n = ndi.label(m)
    if n > 1:
        sz = ndi.sum(m, lab, range(1, n + 1))
        big = max(sz)
        small = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s < max(40, big * 0.002)])
        al[small] = 0
    a[..., 3] = al
    return Image.fromarray(a, 'RGBA')


def by_centres(rgba, names_xy, join=4, min_area=150):
    """names_xy = {name: (cx, cy) | [(cx, cy), ...]} -> {name: (img, box)}; each point takes the part whose centre is nearest."""
    lab, info = kes.parts(rgba, join, min_area)
    out, used = {}, set()
    for nm, pts in names_xy.items():
        if isinstance(pts[0], (int, float)):
            pts = [pts]
        ids = []
        for (x, y) in pts:
            p = min((p for p in info if p['id'] not in used), key=lambda p: (p['c'][0] - x) ** 2 + (p['c'][1] - y) ** 2)
            used.add(p['id']); ids.append(p['id'])
        img, box = kes.take(rgba, lab, ids)
        bb = img.getbbox(); img = img.crop(bb)
        out[nm] = (img, [box[0] + bb[0], box[1] + bb[1], box[0] + bb[2], box[1] + bb[3]])
    left = [p for p in info if p['id'] not in used]
    return out, left


def list_parts(name, join=4, min_area=150):
    im = raw(name)
    lab, info = kes.parts(im, join, min_area)
    for p in sorted(info, key=lambda p: (p['c'][1] // 150, p['c'][0])):
        print(name, p['id'], 'box', p['box'], 'c', [round(v) for v in p['c']], 'area', p['area'])
    return info


if __name__ == '__main__' and len(sys.argv) > 2 and sys.argv[1] == 'liste':
    for n in sys.argv[2:]:
        list_parts(n)
    sys.exit(0)


# ================================================================================================ symbols (K2 set, locked)
SYM_IDS = {   # file id -> (K2 cut, role, fill)
    'clam': ('clam', 'high', 0.93), 'chips': ('chips', 'high', 0.93), 'pistol': ('pistol', 'high', 0.93), 'cash': ('cash', 'high', 0.93),
    'A': ('A', 'low', 0.85), 'K': ('K', 'low', 0.85), 'Q': ('Q', 'low', 0.85), 'J': ('J', 'low', 0.85), '10': ('10', 'low', 0.85),
    'WILD': ('WILD', 'wild', 0.95), 'BONUS': ('BONUS', 'bonus', 0.95), 'back': ('back', 'card', 0.95),
}
LOW_VALUE = 0.94    # letters a touch darker than the highs (chef's K2 condition 2: highs bigger and brighter); karar: ajan


def on_cell(img, fill, size=SYM):
    img, _ = crop_a(img)
    k = fill * size / max(img.size)
    im2 = rs(img, k)
    cv = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    cv.alpha_composite(im2, ((size - im2.width) // 2, (size - im2.height) // 2))
    return cv, k


def fill_measure(cv):
    x0, y0, x1, y1 = alpha_box(cv, 40)
    a = np.asarray(cv)[..., 3] > 40
    return round(100 * max(x1 - x0, y1 - y0) / cv.width, 1), round(100 * a.mean(), 1)


def symbols():
    info = {}
    for sid, (src, role, fill) in SYM_IDS.items():
        im = Image.open(os.path.join(HERE, 'gen', 'kesik', 'sym_%s.png' % src)).convert('RGBA')
        im = clean_alpha(im)
        if role == 'low':
            a = np.asarray(im).astype(np.float32)
            a[..., :3] *= LOW_VALUE
            im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
        cv, k = on_cell(im, fill)
        rel = save(cv, 'sym/%s.webp' % sid)
        uzun, kaplama = fill_measure(cv)
        info[sid] = {'dosya': rel, 'rol': role, 'doluluk_uzun_kenar_yuzde': uzun, 'kaplama_yuzde': kaplama, 'boyut': [SYM, SYM]}
    MAN['semboller'] = info
    return info


# ================================================================================================ symbol animation parts
# s_parca sheet: part ids found with `python art/build.py liste s_parca` (connected parts, nearest centre)
SPARCA = {
    'clam_alt': (216, 236), 'clam_kapak': (626, 204), 'inci': (985, 214), 'fis': (1325, 214),
    'namlu_alevi': (240, 550), 'banknot': (626, 547), 'zar1': (994, 543), 'zar2': (1342, 560),
    'wild_kart': (215, 924), 'rozet': (582, 923), 'bonus_serit': (999, 907), 'para_klipsi': (1380, 920),
}


def place(cv, im, cx, cy):
    cv.alpha_composite(im, (int(round(cx - im.width / 2)), int(round(cy - im.height / 2))))


def sym_parts():
    sh = clean_alpha(raw('s_parca'))
    cut, _ = by_centres(sh, SPARCA, join=4, min_area=300)
    sym = MAN['semboller']
    out, rigs = {}, {}

    def ref_size(sid):
        im = Image.open(os.path.join(OUT, sym[sid]['dosya']))
        x0, y0, x1, y1 = alpha_box(im)
        return x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2

    # one common scale per symbol family so the parts match the K2 symbol it animates
    W_clam, H_clam, _, _ = ref_size('clam')
    k_clam = 0.86 * W_clam / cut['clam_alt'][0].width   # bottom shell a bit narrower than the K2 clam so the open lid fits the cell
    W_wild, H_wild, _, _ = ref_size('WILD')
    k_wild = H_wild * 0.97 / cut['wild_kart'][0].height
    W_bon, _, _, _ = ref_size('BONUS')
    k_bon = W_bon * 0.98 / cut['bonus_serit'][0].width
    W_chip, _, _, _ = ref_size('chips')
    k_chip = W_chip * 0.95 / cut['fis'][0].width
    W_cash, _, _, _ = ref_size('cash')
    k_cash = W_cash * 0.62 / cut['banknot'][0].width
    k_pist = SYM * 0.55 / cut['namlu_alevi'][0].width
    K = {'clam_alt': k_clam, 'clam_kapak': k_clam, 'inci': k_clam, 'wild_kart': k_wild, 'rozet': k_wild * 0.42,
         'bonus_serit': k_bon, 'zar1': k_bon * 1.05, 'zar2': k_bon * 1.05, 'fis': k_chip, 'banknot': k_cash,
         'para_klipsi': k_cash, 'namlu_alevi': k_pist}
    for nm, (im, box) in cut.items():
        p = rs(im, K[nm])
        out[nm] = p
        save(p, 'sym/parca/%s.webp' % nm)

    # rest poses built from the parts (256 cell, centre origin). These three symbols should be rigs (parts), not the flat K2 sprite.
    def rig(name, parts):
        cv = Image.new('RGBA', (SYM, SYM))
        spec = []
        for nm, cx, cy, z in sorted(parts, key=lambda t: t[3]):
            place(cv, out[nm], SYM / 2 + cx, SYM / 2 + cy)
            spec.append({'parca': nm, 'dosya': 'sym/parca/%s.webp' % nm, 'x': round(cx, 1), 'y': round(cy, 1), 'z': z,
                         'boyut': list(out[nm].size)})
        rigs[name] = {'parcalar': spec, 'dinlenme_onizleme': save(cv, 'sym/%s_rig.webp' % name)}
        return cv

    ca, ck, pe = out['clam_alt'], out['clam_kapak'], out['inci']
    # open clam: lid hinged behind the bottom shell, pearl sitting in the cup
    by = SYM * 0.5 - SYM * 0.06 - ca.height / 2
    rig('clam', [('clam_kapak', 0, by - ca.height * 0.38 - ck.height * 0.30, 0), ('clam_alt', 0, by, 2),
                 ('inci', 0, by - ca.height * 0.42, 1)])
    wk, rz = out['wild_kart'], out['rozet']
    rig('WILD', [('wild_kart', -SYM * 0.04, SYM * 0.02, 0), ('rozet', wk.width / 2 - rz.width * 0.30 - SYM * 0.04, -wk.height / 2 + rz.height * 0.30 + SYM * 0.02, 1)])
    bs, z1, z2 = out['bonus_serit'], out['zar1'], out['zar2']
    rig('BONUS', [('zar1', -SYM * 0.17, -SYM * 0.10, 0), ('zar2', SYM * 0.17, -SYM * 0.13, 1), ('bonus_serit', 0, SYM * 0.22, 2)])
    for nm, r in rigs.items():
        cv = Image.open(os.path.join(OUT, r['dinlenme_onizleme']))
        r['doluluk_uzun_kenar_yuzde'], r['kaplama_yuzde'] = fill_measure(cv)
    MAN['sembol_parcalari'] = {
        'aciklama': 'Sembol kazanç hikâyesi parçaları. Birim: sembol dokusu (256 px = 1 hücre = 100 tasarım px). '
                    'clam / WILD / BONUS dinlenmede parçalardan kurulur (rig; x,y hücre merkezinden parça merkezine). '
                    'WILD rozetinin ortası boş: ×N rakamını kod yazar. Diğer semboller K2 sprite + efekt parçası '
                    '(fis: kuleden fırlayan fiş, namlu_alevi: derringer ateşi, banknot/para_klipsi: tomar açılır).',
        'pivot_onerisi': {'clam_kapak': [0.5, 0.92], 'clam_alt': [0.5, 0.15], 'inci': [0.5, 0.5], 'wild_kart': [0.5, 0.95],
                          'rozet': [0.5, 0.5], 'zar1': [0.5, 0.5], 'zar2': [0.5, 0.5], 'bonus_serit': [0.5, 0.5],
                          'fis': [0.5, 0.5], 'namlu_alevi': [0.15, 0.5], 'banknot': [0.5, 0.5], 'para_klipsi': [0.5, 0.1]},
        'parcalar': {nm: {'dosya': 'sym/parca/%s.webp' % nm, 'boyut': list(im.size)} for nm, im in out.items()},
        'rigler': rigs,
        'namlu_ucu_pistol': 'pistol sembolünde namlu ağzı ~ (x=+0.44, y=-0.17) × hücre, hücre merkezinden (gözle; birleştirmede kontrol et)',
    }
    return out


# ================================================================================================ mascot (cut-out puppet)
MK_HEAD = 0.70        # m1 raw px -> mascot texture px (2.56 tex px = 1 design px; head ~150 design px tall)
MK_ARM = 0.78         # m2 raw px -> mascot texture px (arm root ~38 design px thick)
M1 = {'bas': (259, 273), 'govde': (770, 329), 'siper': (1276, 277), 'monokl': [(116, 750), (129, 638)], 'puro': (406, 683),
      'kapak_kapali_L': (663, 668), 'kapak_kapali_R': (843, 668), 'goz_acik': (1139, 665), 'agiz_o': (379, 884),
      'agiz_sikili': (728, 879), 'kas_L': (1109, 850), 'kas_R': (1373, 873)}
M2 = {'kol_uzun': (671, 122), 'kol_kisa': (324, 291), 'uc_sarmal': (245, 572), 'uc_kart': (761, 506), 'uc_fis': (1277, 544),
      'uc_yen': (264, 878), 'uc_kanca': (787, 854), 'kok': (1333, 871)}
OUTLINE = (44, 16, 12)       # joint cap line: thinner and a touch warmer than the silhouette ink


def white_blobs(im, y_lo, y_hi):
    a = np.asarray(im).astype(int)
    v = a[..., :3].min(-1)
    m = (v > 215) & (a[..., 3] > 200)
    m[:int(y_lo * im.height)] = False
    m[int(y_hi * im.height):] = False
    lab, n = ndi.label(m)
    objs = ndi.find_objects(lab)
    res = []
    for i, sl in enumerate(objs, 1):
        area = int((lab[sl] == i).sum())
        res.append((area, sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
    return sorted(res, reverse=True)


def make_tube(im, keep=0.60):
    """Straighten the thick part of the tentacle into a constant-thickness tube (column-wise vertical resample, max ~1.4x near
    the cut). Art preparation only (done once, offline): at run time every piece stays rigid. Returns (tube image, thickness)."""
    a = np.asarray(im).astype(np.float32)
    al = a[..., 3] > 128
    xs = np.nonzero(al.any(0))[0]
    x0, x1 = int(xs.min()), int(xs.max())
    top = np.array([np.nonzero(al[:, x])[0].min() if al[:, x].any() else 0 for x in range(im.width)], float)
    bot = np.array([np.nonzero(al[:, x])[0].max() if al[:, x].any() else 0 for x in range(im.width)], float)
    k = 41
    ker = np.ones(k) / k
    th = np.convolve(np.pad(bot - top, k // 2, mode='edge'), ker, 'valid')
    md = np.convolve(np.pad((bot + top) / 2, k // 2, mode='edge'), ker, 'valid')
    xa = x0 + int(th[x0 + 20] * 0.6)
    T = float(th[xa + 30])
    xb = xa
    while xb < x1 and th[xb] > keep * T:
        xb += 1
    Hn = int(T + 24)
    out = np.zeros((Hn, xb - xa, 4), np.float32)
    yy = np.arange(Hn) - (Hn - 1) / 2.0
    for j, x in enumerate(range(xa, xb)):
        sy = th[x] / T
        src = md[x] + yy * sy
        for c in range(4):
            out[:, j, c] = np.interp(src, np.arange(a.shape[0]), a[:, x, c], left=0, right=0)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA'), T


def segment_tentacle(im, name, n_min=10, tube=False):
    """Straight horizontal tentacle (root left) -> chain segments with a round, ink-outlined end cap.
    Each segment rotates about its start joint; its cap (a disc centred on the next joint) covers the next segment's straight cut,
    so the chain bends without gaps and without mesh bending. Draw order: root segment on top."""
    a = np.asarray(im).astype(np.float32)
    al = a[..., 3] > 128
    xs = np.nonzero(al.any(0))[0]
    x0, x1 = int(xs.min()), int(xs.max())
    top = np.array([np.nonzero(al[:, x])[0].min() if al[:, x].any() else 0 for x in range(im.width)])
    bot = np.array([np.nonzero(al[:, x])[0].max() if al[:, x].any() else 0 for x in range(im.width)])
    mid = (top + bot) / 2.0
    half = (bot - top) / 2.0
    # smooth the profile (suckers make the bottom edge bumpy)
    k = 31
    ker = np.ones(k) / k
    mid_s = np.convolve(np.pad(mid, k // 2, mode='edge'), ker, 'valid')
    half_s = np.convolve(np.pad(half, k // 2, mode='edge'), ker, 'valid')
    bounds = [x0 + (0 if tube else int(half_s[x0 + 10] * 0.6))]   # skip the raw rounded root end (hidden under the hem / rail anyway)
    while True:
        x = bounds[-1]
        L = max(1.35 * 2 * half_s[x], 30)
        if x + L >= x1 - 0.8 * 2 * half_s[min(int(x + L), x1)]:
            break
        bounds.append(int(x + L))
    bounds.append(x1 + 1)
    if tube:
        Lt = int(1.15 * 2 * half_s[(x0 + x1) // 2])
        bounds = list(range(x0, x1 - int(half_s[x1 - 5] * 1.1) - Lt + 1, Lt))
        bounds.append(bounds[-1] + Lt)
    H_, W_ = al.shape
    yy, xx = np.mgrid[0:H_, 0:W_]
    segs = []
    wline = 4.5
    for i in range(len(bounds) - 1):
        xa, xb = bounds[i], bounds[i + 1]
        last = (i == len(bounds) - 2) and not tube
        rgba = a.copy()
        keep = (xx >= xa) & (xx <= xb)
        if not last:
            r = half_s[xb] + 1.5
            d = np.sqrt((xx - xb) ** 2 + (yy - mid_s[xb]) ** 2)
            disc = np.clip(r - d + 0.5, 0, 1) * (xx > xb)
            cov = np.where(keep, 1.0, disc)
            # ink arc along the forward half of the disc, only inside the silhouette
            ring = np.clip(np.minimum(d - (r - wline), r - d) + 0.5, 0, 1) * (xx > xb) * (a[..., 3] > 40)
            for c in range(3):
                rgba[..., c] = rgba[..., c] * (1 - ring) + OUTLINE[c] * ring
        else:
            cov = keep.astype(np.float32)
        rgba[..., 3] = rgba[..., 3] * cov
        img = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), 'RGBA')
        bb = img.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()
        img = img.crop(bb)
        piv = (xa - bb[0], mid_s[xa] - bb[1])
        jnt = (xb - bb[0], mid_s[xb] - bb[1]) if not last else None
        segs.append({'img': img, 'pivot_px': piv, 'eklem_px': jnt, 'kalinlik_bas': 2 * half_s[xa],
                     'kalinlik_son': 2 * half_s[min(xb, x1)], 'uc': last})
    return segs


def rot_paste(cv, img, pivot, angle, at):
    """Paste img rotated clockwise by `angle` degrees about its pixel `pivot`, with the pivot landing on `at` (canvas px)."""
    px, py = pivot
    R = int(math.ceil(math.hypot(max(px, img.width - px), max(py, img.height - py)))) + 2
    pad = Image.new('RGBA', (2 * R, 2 * R))
    pad.alpha_composite(img, (int(round(R - px)), int(round(R - py))))
    rot = pad.rotate(-angle, resample=Image.BICUBIC, center=(R, R))
    x, y = int(round(at[0] - R)), int(round(at[1] - R))
    if x + rot.width <= 0 or y + rot.height <= 0 or x >= cv.width or y >= cv.height:
        return
    cx0, cy0 = max(0, -x), max(0, -y)
    rot = rot.crop((cx0, cy0, rot.width, rot.height))
    cv.alpha_composite(rot, (x + cx0, y + cy0))


def flipv(img, piv):
    return img.transpose(Image.FLIP_TOP_BOTTOM), (piv[0], img.height - piv[1])


def build_chain(segs, k, angles, root_at, root_angle, tip=None, scale=1.0, seq=None, flip=False):
    """Lay segments (optionally a custom sequence of indices, repeated ones allowed) along per-joint angle increments.
    Each segment is uniformly scaled so its start thickness equals the previous segment's end thickness.
    Returns list of (img, pivot, angle, at) in draw order root->tip and the tip joint."""
    seq = seq if seq is not None else list(range(len(segs)))
    out = []
    pos = np.array(root_at, float)
    ang = root_angle
    prev_end = None
    s_list = []
    for j, si in enumerate(seq):
        sg = segs[si]
        s = scale * k
        if prev_end is not None:
            s = prev_end / sg['kalinlik_bas']
        s_list.append(s)
        img = rs(sg['img'], s) if abs(s - 1) > 1e-3 else sg['img']
        piv = (sg['pivot_px'][0] * s, sg['pivot_px'][1] * s)
        if flip:
            img, piv = flipv(img, piv)
        ang += angles[j] if j < len(angles) else 0
        out.append((img, piv, ang, tuple(pos)))
        if sg['eklem_px'] is None:
            break
        dx, dy = (sg['eklem_px'][0] - sg['pivot_px'][0]) * s, (sg['eklem_px'][1] - sg['pivot_px'][1]) * s
        if flip:
            dy = -dy
        c, sn = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        pos = pos + np.array([dx * c - dy * sn, dx * sn + dy * c])
        prev_end = sg['kalinlik_son'] * s
    if tip is not None:
        timg, tpiv, tthick = tip
        s = (prev_end if prev_end else tthick) / tthick
        ti, tp = rs(timg, s), (tpiv[0] * s, tpiv[1] * s)
        if flip:
            ti, tp = flipv(ti, tp)
        out.append((ti, tp, ang + (angles[len(seq)] if len(angles) > len(seq) else 0), tuple(pos)))
    return out, pos


def draw_chain(cv, parts):
    for img, piv, ang, at in reversed(parts):          # tip first, root last (root caps cover the next joint)
        rot_paste(cv, img, piv, ang, at)


def mascot():
    m1 = clean_alpha(raw('m1_bas'))
    c1, left1 = by_centres(m1, M1, join=3, min_area=300)
    m2 = clean_alpha(raw('m2_kollar'))
    c2, left2 = by_centres(m2, M2, join=3, min_area=300)
    P = {}
    for nm, (im, box) in c1.items():
        P[nm] = rs(im, MK_HEAD)
    ba = np.asarray(P['govde']).copy()
    al_ = ba[..., 3] > 128
    wid = al_.sum(1)
    rows = np.nonzero(wid)[0]
    top0 = rows.min()
    collar = next(y for y in range(top0, len(wid)) if wid[y] > 1.6 * wid[top0 + 8])
    ba[:collar - 2, :, 3] = 0
    P['govde'] = crop_a(Image.fromarray(ba, 'RGBA'))[0]
    for nm in ('uc_sarmal', 'uc_kart', 'uc_fis', 'uc_yen', 'uc_kanca', 'kok'):
        P[nm] = rs(c2[nm][0], MK_ARM)
    files = {}
    for nm, im in P.items():
        files[nm] = save(im, 'maskot/%s.webp' % nm)

    # ---- face landmarks on the head (white eye blobs, teeth blob)
    head = P['bas']
    eyes = white_blobs(head, 0.35, 0.72)[:2]
    eyes = sorted(eyes, key=lambda e: e[1])
    tb = [b for b in white_blobs(head, 0.70, 0.97) if b[0] > 40]          # grin = many small tooth blobs split by ink lines
    teeth = (sum(b[0] for b in tb), min(b[1] for b in tb), min(b[2] for b in tb), max(b[3] for b in tb), max(b[4] for b in tb))
    eL = ((eyes[0][1] + eyes[0][3]) / 2, (eyes[0][2] + eyes[0][4]) / 2, eyes[0][3] - eyes[0][1], eyes[0][4] - eyes[0][2])
    eR = ((eyes[1][1] + eyes[1][3]) / 2, (eyes[1][2] + eyes[1][4]) / 2, eyes[1][3] - eyes[1][1], eyes[1][4] - eyes[1][2])
    mo = ((teeth[1] + teeth[3]) / 2, (teeth[2] + teeth[4]) / 2, teeth[3] - teeth[1], teeth[4] - teeth[2])
    # scale overlays so they cover what they replace
    P['kapak_kapali_L'] = rs(P['kapak_kapali_L'], eL[2] * 1.32 / P['kapak_kapali_L'].width)
    P['kapak_kapali_R'] = rs(P['kapak_kapali_R'], eR[2] * 1.32 / P['kapak_kapali_R'].width)
    span = (eR[0] + eR[2] / 2) - (eL[0] - eL[2] / 2)
    P['goz_acik'] = rs(P['goz_acik'], span * 1.12 / P['goz_acik'].width)
    P['agiz_sikili'] = rs(P['agiz_sikili'], mo[2] * 1.22 / P['agiz_sikili'].width)
    P['agiz_o'] = rs(P['agiz_o'], max(mo[2] * 0.95 / P['agiz_o'].width, mo[3] * 1.5 / P['agiz_o'].height))
    P['siper'] = rs(P['siper'], head.width * 1.06 / P['siper'].width)
    for nm in ('kapak_kapali_L', 'kapak_kapali_R', 'goz_acik', 'agiz_sikili', 'agiz_o', 'siper'):
        files[nm] = save(P[nm], 'maskot/%s.webp' % nm)

    # ---- tentacle chains
    long_raw = c2['kol_uzun'][0]
    short_raw = c2['kol_kisa'][0]
    segL = segment_tentacle(long_raw, 'kol_uzun')
    segS = segment_tentacle(short_raw, 'kol_kisa')
    tube, Ttube = make_tube(long_raw)
    segT = segment_tentacle(tube, 'kol_tup', tube=True)
    seg_meta = {}
    for tag, segs in (('kolT', segT), ('kolA', segL), ('kolB', segS)):
        lst = []
        for i, sg in enumerate(segs):
            im = rs(sg['img'], MK_ARM)
            rel = save(im, 'maskot/kol/%s_%02d.webp' % (tag, i))
            piv = [sg['pivot_px'][0] * MK_ARM, sg['pivot_px'][1] * MK_ARM]
            jn = [sg['eklem_px'][0] * MK_ARM, sg['eklem_px'][1] * MK_ARM] if sg['eklem_px'] else None
            lst.append({'dosya': rel, 'boyut': list(im.size), 'pivot_px': [round(v, 1) for v in piv],
                        'pivot': [round(piv[0] / im.width, 4), round(piv[1] / im.height, 4)],
                        'sonraki_eklem_px': [round(v, 1) for v in jn] if jn else None,
                        'kalinlik_bas': round(sg['kalinlik_bas'] * MK_ARM, 1), 'kalinlik_son': round(sg['kalinlik_son'] * MK_ARM, 1),
                        'uc': sg['uc']})
        seg_meta[tag] = lst

    # tip pieces: pivot at the middle of their plain root end (left), thickness there
    tips = {}
    for nm in ('uc_sarmal', 'uc_kart', 'uc_fis', 'uc_yen', 'uc_kanca'):
        im = P[nm]
        al = np.asarray(im)[..., 3] > 128
        cols = np.nonzero(al.any(0))[0]
        x = int(cols.min()) + 6
        ys = np.nonzero(al[:, x])[0]
        # root end: the leftmost column band; take thickness a little inside
        x2 = int(cols.min()) + 14
        ys2 = np.nonzero(al[:, x2])[0]
        th = float(ys2.max() - ys2.min())
        tips[nm] = {'img': im, 'pivot': (float(cols.min()) + 4, float((ys2.max() + ys2.min()) / 2)), 'kalinlik': th}
    kok = P['kok']

    # ---- assemble the rest pose (mascot space: origin = body centre, texture px)
    body, vis = P['govde'], P['siper']
    hb = alpha_box(head)
    bb_ = alpha_box(body)
    # head sits on the neck stub: chin overlaps the body top by ~22% of the body height
    head_c = (0, -body.height / 2 - head.height / 2 + body.height * 0.13)
    hx0, hy0 = head_c[0] - head.width / 2, head_c[1] - head.height / 2
    def H(px, py):          # head-local pixel -> mascot space
        return (hx0 + px, hy0 + py)
    layout = {
        'govde': (0, 0, 4), 'bas': (head_c[0], head_c[1], 3),
        'siper': (H(head.width / 2, head.height * 0.30)[0], H(0, head.height * 0.30)[1], 9),
        'goz_acik': (H((eL[0] + eR[0]) / 2, 0)[0], H(0, (eL[1] + eR[1]) / 2)[1], 5),
        'kapak_kapali_L': (*H(eL[0], eL[1] - eL[3] * 0.08), 6), 'kapak_kapali_R': (*H(eR[0], eR[1] - eR[3] * 0.08), 6),
        'kas_L': (*H(eL[0], eL[1] - eL[3] * 0.95), 7), 'kas_R': (*H(eR[0], eR[1] - eR[3] * 0.95), 7),
        'agiz_sikili': (*H(mo[0], mo[1]), 5), 'agiz_o': (*H(mo[0], mo[1] + mo[3] * 0.1), 5),
        'monokl': (H(eL[0], 0)[0], H(0, eL[1])[1] + P['monokl'].height * 0.32, 8),
        'puro': (H(mo[0] + mo[2] * 0.55, 0)[0] + P['puro'].width * 0.38, H(0, mo[1] + mo[3] * 0.05)[1], 8),
    }
    hidden = {'goz_acik', 'kapak_kapali_L', 'kapak_kapali_R', 'agiz_sikili', 'agiz_o'}

    # arms around the body (rest pose), roots under the waistcoat hem
    hem_y = body.height * 0.30
    bw = body.width
    t_root = 0.27 * bw
    arms = [  # name, polyline in body-width units (body centre origin), tip, flip, thickness root->end (x t_root)
        ('kol_ust_sol', [(-0.14, 0.22), (-0.55, 0.02), (-0.80, -0.40), (-0.82, -0.85)], 'uc_kart', True, (1.0, 0.62)),
        ('kol_ust_sag', [(0.14, 0.22), (0.55, 0.02), (0.80, -0.40), (0.82, -0.85)], 'uc_fis', False, (1.0, 0.62)),
        ('kol_orta_sol', [(-0.10, 0.30), (-0.60, 0.36), (-1.00, 0.30), (-1.30, 0.42)], 'uc_sarmal', True, (1.0, 0.55)),
        ('kol_orta_sag', [(0.10, 0.30), (0.60, 0.36), (1.00, 0.30), (1.28, 0.40)], 'uc_yen', False, (1.0, 0.62)),
        ('kol_alt_sol', [(-0.20, 0.32), (-0.42, 0.66), (-0.62, 1.04), (-0.55, 1.36)], 'uc_sarmal', False, (0.95, 0.5)),
        ('kol_alt_sag', [(0.20, 0.32), (0.42, 0.66), (0.62, 1.04), (0.55, 1.36)], 'uc_sarmal', True, (0.95, 0.5)),
    ]
    W0 = 1700
    cv = Image.new('RGBA', (W0, W0))
    org = (W0 / 2, W0 * 0.45)
    def C(p):
        return (org[0] + p[0], org[1] + p[1])
    chains = {}
    for nm, pts, tipn, fl, (r0, r1) in arms:
        t = tips[tipn]
        chains[nm] = tube_chain(segT, [C((x * bw, y * bw)) for x, y in pts], t_root * r0, t_root * r1, (t['img'], t['pivot'], t['kalinlik']), flip=fl)
    for nm in chains:
        draw_chain(cv, chains[nm])
    hem_y = body.height * 0.30
    for nm, (x, y, z) in sorted(layout.items(), key=lambda t: t[1][2]):
        if nm in hidden:
            continue
        place(cv, P[nm], *C((x, y)))
    full, fb = crop_a(cv)
    full.save(os.path.join(HERE, 'maskot-birlesik.png'))
    # overlay check: closed lids + grimace on (to see they cover)
    cv2 = cv.copy()
    for nm in ('kapak_kapali_L', 'kapak_kapali_R', 'agiz_sikili'):
        place(cv2, P[nm], *C(layout[nm][:2]))
    cv2.crop(fb).save(os.path.join(QA, 'maskot-kirpma-sikili.png'))
    cv3 = cv.copy()
    for nm in ('goz_acik', 'agiz_o'):
        place(cv3, P[nm], *C(layout[nm][:2]))
    cv3.crop(fb).save(os.path.join(QA, 'maskot-sasirma.png'))

    MAN['maskot'] = {
        'aciklama': 'Ahtapot krupiye kesme kukla. Birim: maskot dokusu, 2.56 doku px = 1 tasarım px (1280x720). '
                    'Kök: gövde merkezi (0,0), +y aşağı. x,y = parçanın MERKEZİNİN dinlenme yeri. Hiçbir parça bükülmez. '
                    'Baş gövdenin ARKASINDA (z 3 < 4): çene yaka/papyonun altına girer. Kollar gövdenin arkasında (z 1), kökleri yelek eteğinin altında. '
                    'Gizli parçalar (göz kapağı, açık göz, ağız halleri) aynı yerde, yalnız görünürlük/alpha ile açılır (göz kırpma/ağız: tex takası serbest).',
        'doku_olcegi': TS,
        'parcalar': {nm: {'dosya': files[nm], 'boyut': list(P[nm].size), 'x': round(layout[nm][0], 1), 'y': round(layout[nm][1], 1),
                          'z': layout[nm][2], 'gizli': nm in hidden,
                          'pivot': PIVOTS.get(nm, [0.5, 0.5])} for nm in layout},
        'kok_parcasi': {'dosya': files['kok'], 'boyut': list(kok.size), 'not': 'kolun genişleyen kökü; yelek eteğinin ya da rayın altında, iki yana (aynalı) konur',
                        'yerler': [[round(-body.width * 0.16, 1), round(hem_y + 8, 1)], [round(body.width * 0.16, 1), round(hem_y + 8, 1)]]},
        'yuz': {'goz_L': [round(v, 1) for v in H(eL[0], eL[1])], 'goz_R': [round(v, 1) for v in H(eR[0], eR[1])],
                'agiz': [round(v, 1) for v in H(mo[0], mo[1])], 'not': 'mascot uzayında; bakış için göz bebeği ayrı değil: baş ±3° dönüş + kaş'},
        'kol_segmentleri': seg_meta,
        'kol_uclari': {nm: {'dosya': files[nm], 'boyut': list(t['img'].size), 'pivot_px': [round(v, 1) for v in t['pivot']],
                            'pivot': [round(t['pivot'][0] / t['img'].width, 4), round(t['pivot'][1] / t['img'].height, 4)],
                            'kok_kalinligi': round(t['kalinlik'], 1)} for nm, t in tips.items()},
        'kol_kurali': [
            'Kol = segment zinciri (kolA: uzun/kalın, kolB: kısa/ince). Segment i pivotunda (başlangıç eklemi) döner; sonraki segmentin pivotu '
            'bu segmentin sonraki_eklem_px noktasına oturur (dönüşle birlikte taşınır).',
            'Çizim sırası: kökteki segment EN ÜSTTE, uca doğru her segment bir öncekinin altında. Her segmentin sonundaki konturlu yuvarlak başlık, '
            'sonraki segmentin düz kesik ucunu örter; eklem açısı ±18° içinde boşluk görünmez.',
            'Ölçek: her segment, başlangıç kalınlığı (kalinlik_bas) bir öncekinin bitiş kalınlığına (kalinlik_son × ölçek) eşit olacak şekilde '
            'eş oranlı (sx = sy) ölçeklenir. Uzun kol (hat kolu, ~750 tasarım px) için kolA orta segmentleri (3-8) tekrar kullanılabilir; '
            'her tekrar ~%3-5 incelir, kol doğal sivrilir. Ön izlemede bu yöntemle kuruldu (build_chain).',
            'Uç parçası (uc_*) son segmentin sonraki_eklem_px noktasına pivotuyla oturur, son segmentin altında çizilir, kok_kalinligi = önceki bitiş kalınlığı olacak şekilde ölçeklenir. '
            'Son segment (uc: true) kendi sivri ucunu taşır; uç parçası kullanılacaksa son segment atlanır.',
            'Hat kolu: uc_yen (gömlek yeni) ucunda; as kartı yenin ağzından kayar (wild_kart / sym back maskesiyle). Ray sarmalayan kollar: uc_kanca (vantuzlar raya bastırır).',
        ],
    }
    MAN['_maskot_ic'] = {'segL': segL, 'segS': segS, 'segT': segT, 't_root': t_root, 'tips': tips, 'P': P, 'layout': layout, 'hidden': hidden, 'kok': kok}
    return full


PIVOTS = {  # suggested pivots (0..1 inside the part box)
    'govde': [0.5, 0.5], 'bas': [0.5, 0.92], 'siper': [0.5, 0.75], 'monokl': [0.5, 0.12], 'puro': [0.12, 0.5],
    'kapak_kapali_L': [0.5, 0.5], 'kapak_kapali_R': [0.5, 0.5], 'goz_acik': [0.5, 0.5], 'agiz_o': [0.5, 0.5],
    'agiz_sikili': [0.5, 0.5], 'kas_L': [0.7, 0.6], 'kas_R': [0.3, 0.6],
}


# ================================================================================================ scene layers
def scene():
    out = {}
    # wall: magenta porthole glass -> transparent holes (river view shows through)
    wall = Image.open(os.path.join(RAW, 'arka_v2.png')).convert('RGB')
    a = np.asarray(wall).astype(np.float32)
    d = np.sqrt((a[..., 0] - 255) ** 2 + a[..., 1] ** 2 + (a[..., 2] - 255) ** 2)
    hole = d < 120
    lab, n = ndi.label(hole)
    sz = ndi.sum(hole, lab, range(1, n + 1))
    big = [i + 1 for i, s in enumerate(sz) if s > 2000]
    hole = np.isin(lab, big)
    hole = ndi.binary_dilation(hole, iterations=2)
    holes = []
    for sl in ndi.find_objects(ndi.label(hole)[0]):
        holes.append([sl[1].start, sl[0].start, sl[1].stop, sl[0].stop])
    soft = ndi.gaussian_filter(hole.astype(np.float32), 1.0)
    rgba = np.dstack([a, 255 * (1 - soft)]).astype(np.uint8)
    wl = Image.fromarray(rgba, 'RGBA')
    wl_blur = wl.filter(ImageFilter.GaussianBlur(1.6))
    k = W / wall.width
    out['duvar'] = save(wl_blur, 'sahne/duvar.webp', q=88)
    # river view: inner part of the porthole the model drew around it
    rv = Image.open(os.path.join(RAW, 'nehir_v1.png')).convert('RGB')
    # the model drew a brass porthole around the view: glass circle centre ~(761, 395), r ~562 (measured on dark ink rows);
    # inscribed box of that circle
    box = (300, 75, 1220, 715)
    river = rv.crop(box)
    out['nehir'] = save(river, 'sahne/nehir.webp', q=88)
    # props
    p = clean_alpha(raw('p_esya'))
    c, _ = by_centres(p, {'avize': (273, 560), 'perde': (720, 489), 'vapur': (1236, 252), 'yayin_baligi': (1212, 533), 'marti': (1208, 846)},
                      join=4, min_area=400)
    # design sizes (px at 1280x720) -> texture 2x
    target_h = {'avize': 250, 'perde': 640, 'vapur': 44, 'yayin_baligi': 46, 'marti': 34}
    props = {}
    for nm, (im, box) in c.items():
        kk = 2 * target_h[nm] / im.height
        im2 = rs(im, kk)
        out[nm] = save(im2, 'sahne/%s.webp' % nm)
        props[nm] = im2
    MAN['sahne'] = {
        'aciklama': 'Katmanlar (arkadan öne): nehir (lombozların arkasında, yavaş kayar; vapur/yayın balığı/martı 5-12 sn arayla geçer) -> '
                    'duvar (lomboz camları şeffaf delik; deniz yeşili, az ayrıntı, alt %14 koyu güverte = bar zemini) -> perde (sağ kenar, sallanır) -> '
                    'avize (sol üst, zincirinden sarkaç gibi salınır, ampuller ışık) -> tahta. Doku 2x (2 doku px = 1 tasarım px), duvar 1536x864 tam ekran.',
        'duvar': {'dosya': out['duvar'], 'boyut': list(wl.size), 'lomboz_delikleri_doku_px': holes,
                  'lomboz_delikleri_tasarim_px': [[round(v * k, 1) for v in h] for h in holes], 'not': 'hafif bulanık (1,6 px); tahtadan parlak'},
        'nehir': {'dosya': out['nehir'], 'boyut': list(river.size), 'not': 'her lombozun arkasında; deliğin 1,3 katı genişlikte, 20-30 sn periyotla ±%10 kayar'},
        'nesneler': {nm: {'dosya': out[nm], 'boyut': list(im.size), 'tasarim_yuksekligi': target_h[nm]} for nm, im in props.items()},
        'pivot_onerisi': {'avize': [0.5, 0.0], 'perde': [0.5, 0.0], 'vapur': [0.5, 0.9], 'yayin_baligi': [0.5, 0.5], 'marti': [0.5, 0.5]},
        'yerlesim_onerisi_tasarim_px': {'avize_ust_orta': [120, -8], 'perde_sol_ust': [1150, -10],
                                        'not': 'perde sağ kenarda maskotun arkasında; avize logonun arkasına girmesin (logo 20..276 x 8..150)'},
    }
    return wl_blur, river, props, holes


# ================================================================================================ frame + felt
FR_T, FR_L, FR_R, FR_B, FR_A = 46, 40, 40, 36, 28        # design px: top/left/right rail, bottom rail, apron
FX0, FY0 = IX0 - FR_L, IY0 - FR_T                        # 250, 18
FW, FH = FR_L + CELL * COLS + FR_R, FR_T + CELL * ROWS + FR_B + FR_A     # 780 x 610
FS = 2                                                   # frame texture scale


def frame():
    fr = Image.open(os.path.join(RAW, 'cerceve_v1.png')).convert('RGBA')
    a = np.asarray(fr).astype(float)
    ox0, oy0, ox1, oy1 = alpha_box(fr)
    v = a[..., :3].max(-1)
    cy, cx = (oy0 + oy1) // 2, (ox0 + ox1) // 2

    def edge(line, start, step):
        i = start
        while 0 < i < len(line) - 4 and not all(line[i + step * j] > 60 for j in range(3)):
            i += step
        return i
    ix0, ix1 = edge(v[cy], cx, -1) + 1, edge(v[cy], cx, 1)
    iy0, iy1 = edge(v[:, cx], cy, -1) + 1, edge(v[:, cx], cy, 1)
    col = v[:, cx]
    ry = iy1 + 40
    while ry < oy1 - 5 and not (col[ry] < 90 and col[ry + 4] < 90):
        ry += 1
    # source grid: x [ox0, ix0, ix1, ox1], y [oy0, iy0, iy1, ry, oy1]; middle cells stretched
    xs_s = [ox0, ix0, ix1, ox1]
    ys_s = [oy0, iy0, iy1, oy1]
    xs_d = [0, FR_L * FS, (FR_L + CELL * COLS) * FS, FW * FS]
    ys_d = [0, FR_T * FS, (FR_T + CELL * ROWS) * FS, FH * FS]
    outi = Image.new('RGBA', (FW * FS, FH * FS))
    for i in range(3):
        for j in range(3):
            if i == 1 and j == 1:
                continue
            src = fr.crop((xs_s[i], ys_s[j], xs_s[i + 1], ys_s[j + 1]))
            dw, dh = xs_d[i + 1] - xs_d[i], ys_d[j + 1] - ys_d[j]
            outi.alpha_composite(src.resize((dw, dh), Image.LANCZOS), (xs_d[i], ys_d[j]))
    rel = save(outi, 'cerceve/ray.webp', q=90)
    # felt: plain very dark wine-black (board floor V ~36/255), slight cloth noise kept from the source
    felt = fr.crop((ix0 + 8, iy0 + 8, ix1 - 8, iy1 - 8)).convert('RGB').resize((CELL * COLS * FS, CELL * ROWS * FS), Image.LANCZOS)
    fa = np.asarray(felt).astype(float)
    fa = fa * (36.0 / max(1.0, fa.max(-1).mean()))
    felt = Image.fromarray(np.clip(fa, 0, 255).astype(np.uint8))
    rel2 = save(felt.convert('RGBA'), 'cerceve/cuha.webp', q=88)
    MAN['cerceve'] = {
        'aciklama': 'Masa: deri ray (çerçeve, ortası boş) + çuha (koyu düz oyun zemini, ayrı katman). Doku 2x.',
        'ray': {'dosya': rel, 'boyut': list(outi.size), 'tasarim_kutu': [FX0, FY0, FX0 + FW, FY0 + FH],
                'raylar_tasarim_px': {'ust': FR_T, 'sol': FR_L, 'sag': FR_R, 'alt': FR_B, 'onluk': FR_A}},
        'cuha': {'dosya': rel2, 'boyut': list(felt.size), 'tasarim_kutu': [IX0, IY0, IX0 + CELL * COLS, IY0 + CELL * ROWS],
                 'renk_ortalama_V': round(float(np.asarray(felt).max(-1).mean()), 1)},
        'hucre': CELL, 'izgara': [COLS, ROWS],
        'olcum': {'tahta_cerceve_Y_yuzde_onluksuz': round(100 * (FR_T + CELL * ROWS + FR_B) / H, 1),
                  'onlukla_Y_yuzde': round(100 * FH / H, 1), 'G_yuzde': round(100 * FW / W, 1)},
        'makara_ayirici': 'kodla: ince soluk altın çizgi (214,168,74, alpha ~0.27), 2 px; hücre kutusu yok',
    }
    return outi, felt


# ================================================================================================ logo
def logo():
    lg = clean_alpha(raw('logo_v1'))
    lg, _ = crop_a(lg, 12)
    k = 2 * 256 / lg.width
    lg2 = rs(lg, k)
    rel = save(lg2, 'logo/logo.webp')
    MAN['logo'] = {'dosya': rel, 'boyut': list(lg2.size), 'tasarim_genislik': 256, 'yer_onerisi_tasarim_px': [20, 8],
                   'not': 'OCTOPUS UNDERHAND (K2 logo, yazım kontrol edildi); içindeki espri: arkadan çıkan as kartı + O harfine dolanan dokunaç'}
    return lg2


# ================================================================================================ bonus intros
BONUS_IDS = {'ace_up': (128, 89), 'riverboat_night': (382, 89), 'all_eight_arms': (128, 280), 'stacked_deck': (382, 280)}
BONUS_INFO = {
    'ace_up': ('Ace Up (tek spinlik)', '#FFC21A'), 'riverboat_night': ('Riverboat Night (3 BONUS)', '#2F4BBF'),
    'all_eight_arms': ('All Eight Arms (4 BONUS)', '#FF7A4D'), 'stacked_deck': ('Stacked Deck (5 BONUS, gizli)', '#C0182E'),
}


def bonus():
    b = clean_alpha(raw('b_giris'))
    sx, sy = b.width / 512, b.height / 384
    c, _ = by_centres(b, {k: (x * sx, y * sy) for k, (x, y) in BONUS_IDS.items()}, join=4, min_area=2000)
    out = {}
    for nm, (im, box) in c.items():
        im2 = rs(im, 520 / max(im.size))
        out[nm] = {'dosya': save(im2, 'bonus/%s.webp' % nm), 'boyut': list(im2.size), 'ad': BONUS_INFO[nm][0], 'isik_rengi': BONUS_INFO[nm][1]}
    MAN['bonus'] = {'aciklama': 'Her bonusun giriş amblemi (yuvarlak, yazısız; başlığı kit kartı yazar). isik_rengi: amblemin arkasındaki dönen ışın/ışık. '
                    'Mystery Deck sonucu hangi bonussa onun amblemi. Riverboat Night bonusunda duvar/nehir gece tonuna (mavi, ×0.55 parlaklık) çekilebilir.',
                    'amblemler': out}
    return {k: Image.open(os.path.join(OUT, v['dosya'])) for k, v in out.items()}


# ================================================================================================ store cover layers
def cover():
    os.makedirs(STORE, exist_ok=True)

    def fit_cover(im, Wt, Ht):
        k = max(Wt / im.width, Ht / im.height)
        im = rs(im, k)
        x, y = (im.width - Wt) // 2, (im.height - Ht) // 2
        return im.crop((x, y, x + Wt, y + Ht))
    bg34 = fit_cover(Image.open(os.path.join(RAW, 'kapak_bg34.png')).convert('RGB'), 1224, 1632)
    bg169 = fit_cover(Image.open(os.path.join(RAW, 'kapak_bg169.png')).convert('RGB'), 1920, 1080)
    bg34.save(os.path.join(STORE, 'bg-3x4.png'), optimize=True)
    bg169.save(os.path.join(STORE, 'bg-16x9.png'), optimize=True)

    def fade_bottom(im, frac=0.2):
        a = np.asarray(im).copy()
        h = a.shape[0]
        n = int(h * frac)
        ramp = np.ones(h)
        ramp[h - n:] = np.linspace(1, 0, n) ** 1.3
        a[..., 3] = (a[..., 3] * ramp[:, None]).astype(np.uint8)
        return Image.fromarray(a, 'RGBA')
    f34 = clean_alpha(Image.open(os.path.join(RAW, 'kapak_fg34.png')).convert('RGBA'), 12)
    # 3:4 canvas 1224x1632: head ~4% below the top edge, full width
    cv = Image.new('RGBA', (1224, 1632))
    k = 1632 * 0.965 / f34.height
    f = rs(f34, k)
    # (height decides: ~2% transparent side margins rather than a head cut at the top edge; karar: ajan)
    cv.alpha_composite(f, ((1224 - f.width) // 2, 1632 - f.height))
    cv = fade_bottom(cv, 0.20)
    cv.save(os.path.join(STORE, 'fg-3x4.png'), optimize=True)
    f169 = clean_alpha(Image.open(os.path.join(RAW, 'kapak_fg169.png')).convert('RGBA'), 12)
    f169 = rs(f169, 1920 / f169.width)
    cv2 = Image.new('RGBA', (1920, 1080))
    cv2.alpha_composite(f169, (0, 1080 - f169.height))
    cv2.save(os.path.join(STORE, 'fg-16x9.png'), optimize=True)
    a34 = np.asarray(cv)[..., 3] > 128
    ys = np.nonzero(a34.any(1))[0]
    MAN['kapak'] = {'bg-3x4': [1224, 1632], 'bg-16x9': [1920, 1080], 'fg-3x4': [1224, 1632], 'fg-16x9': [1920, 1080],
                    'fg34_ust_bosluk_yuzde': round(100 * ys.min() / 1632, 1)}
    return bg34, bg169, cv, cv2


# ================================================================================================ proofs
def tube_chain(segT, pts, t0, t1, tip=None, flip=False, smooth=2, maxbend=18):
    """Arm along a polyline from constant-thickness tube segments (cycled), each uniformly scaled so the thickness goes t0 -> t1
    (canvas px) along the arm; the tip piece is scaled to the last thickness. Returns draw parts root -> tip."""
    path = np.array(pts, float)
    for _ in range(smooth):
        q = [path[0]]
        for i in range(len(path) - 1):
            a, b = path[i], path[i + 1]
            q += [a * 0.75 + b * 0.25, a * 0.25 + b * 0.75]
        q.append(path[-1])
        path = np.array(q)
    sl = np.hypot(*np.diff(path, axis=0).T)
    cum = np.concatenate([[0], np.cumsum(sl)])
    total = cum[-1]
    def at(sd):
        sd = min(max(sd, 0), total - 1e-6)
        i = max(0, int(np.searchsorted(cum, sd)) - 1)
        t = (sd - cum[i]) / max(sl[i], 1e-6)
        return path[i] + t * (path[i + 1] - path[i])
    tip_len = 0
    if tip is not None:
        tip_len = (tip[0].width - tip[1][0]) * (t1 / tip[2]) * 0.6
    parts, pos, sd, ang_prev, j = [], path[0].copy(), 0.0, None, 0
    while sd < total - tip_len - 2 and j < 80:
        sg = segT[j % len(segT)]
        th = t0 + (t1 - t0) * min(1, sd / max(1, total - tip_len))
        s = th / sg['kalinlik_bas']
        L = (sg['eklem_px'][0] - sg['pivot_px'][0]) * s
        tgt = at(sd + L)
        ang = math.degrees(math.atan2(tgt[1] - pos[1], tgt[0] - pos[0]))
        if ang_prev is not None:
            dl = (ang - ang_prev + 180) % 360 - 180
            ang = ang_prev + max(-maxbend, min(maxbend, dl))
        img = rs(sg['img'], s)
        piv = (sg['pivot_px'][0] * s, sg['pivot_px'][1] * s)
        dx, dy = (sg['eklem_px'][0] - sg['pivot_px'][0]) * s, (sg['eklem_px'][1] - sg['pivot_px'][1]) * s
        if flip:
            img, piv = flipv(img, piv)
            dy = -dy
        parts.append((img, piv, ang, tuple(pos)))
        c_, s_ = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        pos = pos + np.array([dx * c_ - dy * s_, dx * s_ + dy * c_])
        sd += L
        ang_prev = ang
        j += 1
    if tip is not None:
        timg, tpiv, tth = tip
        k = (t1 * 1.05) / tth
        ti, tp = rs(timg, k), (tpiv[0] * k, tpiv[1] * k)
        if flip:
            ti, tp = flipv(ti, tp)
        # tip heading continues toward the path end
        end = path[-1]
        ang = math.degrees(math.atan2(end[1] - pos[1], end[0] - pos[0])) if np.hypot(*(end - pos)) > 3 else ang_prev
        dl = (ang - ang_prev + 180) % 360 - 180
        parts.append((ti, tp, ang_prev + max(-maxbend, min(maxbend, dl)), tuple(pos)))
    return parts


def path_chain(segs, pts, scale0, tip=None, flip=False, smooth=2, maxbend=18):
    """Chain that follows a polyline (texture/canvas px): walks the path, repeats middle segments while the path is longer than
    the natural chain, bends at most `maxbend` degrees per joint. Returns draw parts (root first)."""
    path = np.array(pts, float)
    for _ in range(smooth):                       # Chaikin corner cutting
        q = [path[0]]
        for i in range(len(path) - 1):
            a, b = path[i], path[i + 1]
            q += [a * 0.75 + b * 0.25, a * 0.25 + b * 0.75]
        q.append(path[-1])
        path = np.array(q)
    sl = np.hypot(*np.diff(path, axis=0).T)
    cum = np.concatenate([[0], np.cumsum(sl)])
    total = cum[-1]
    def at(sd):
        sd = min(max(sd, 0), total - 1e-6)
        i = max(0, int(np.searchsorted(cum, sd)) - 1)
        t = (sd - cum[i]) / max(sl[i], 1e-6)
        return path[i] + t * (path[i + 1] - path[i])
    n = len(segs) - 1                               # last segment (natural tip) skipped when a tip piece is used
    raw_len = [(sg['eklem_px'][0] - sg['pivot_px'][0]) if sg['eklem_px'] else 0 for sg in segs]
    seq, pos, sdist, s_prev, ang_prev, angs = [], path[0].copy(), 0.0, None, None, []
    idx = 0
    while sdist < total - 4 and len(seq) < 60:
        sg = segs[idx]
        s = scale0 if s_prev is None else s_prev / sg['kalinlik_bas']
        L = raw_len[idx] * s
        tgt = at(sdist + L)
        ang = math.degrees(math.atan2(tgt[1] - pos[1], tgt[0] - pos[0]))
        if ang_prev is not None:
            dl = (ang - ang_prev + 180) % 360 - 180
            ang = ang_prev + max(-maxbend, min(maxbend, dl))
        angs.append(ang if ang_prev is None else ang - ang_prev)
        seq.append(idx)
        pos = pos + L * np.array([math.cos(math.radians(ang)), math.sin(math.radians(ang))])
        sdist += L
        ang_prev = ang
        s_prev = sg['kalinlik_son'] * s
        # remaining natural chain length from idx+1 at the current scale
        rem = sum(raw_len[j] * s for j in range(idx + 1, n))
        if idx + 1 < n and (rem >= total - sdist or idx < 2):
            idx += 1
        elif idx + 1 >= n:
            break
    parts, _ = build_chain(segs, scale0, angs, tuple(path[0]), 0, tip=tip, scale=1.0, seq=seq, flip=flip)
    return parts


def scene_mock(wall, river, props, holes, ray, felt, lg):
    """In-game layout mock (1280x720): layers + board + mascot rising behind the top-right rail, 3 arms wrapping the rail,
    the line arm reaching along a winning line with the cuff tip. Only a proof; the game builds this with code."""
    mi = MAN['_maskot_ic']
    D = 1 / TS                       # mascot texture -> design
    S2 = 2                            # supersample the mock 2x for clean rotation
    cv = Image.new('RGBA', (W * S2, H * S2))
    # river behind the holes
    for (x0, y0, x1, y1) in holes:
        kx = W / wall.width * S2
        bx0, by0, bx1, by1 = x0 * kx, y0 * kx, x1 * kx, y1 * kx
        rv = river.convert('RGBA')
        rv = rs(rv, (bx1 - bx0) * 1.3 / rv.width)
        cv.alpha_composite(rv, (int(bx0 - (bx1 - bx0) * 0.15), int((by0 + by1) / 2 - rv.height / 2)))
    cv.alpha_composite(wall.resize((W * S2, H * S2), Image.LANCZOS))
    # passing steamboat inside the lower porthole
    x0, y0, x1, y1 = holes[-1]
    kx = W / wall.width * S2
    vb = rs(props['vapur'], S2 / 2)
    # (clip to the hole by drawing then re-drawing wall over it)
    tmp = Image.new('RGBA', cv.size)
    tmp.alpha_composite(vb, (int((x0 + x1) / 2 * kx - vb.width / 2), int(y1 * kx - (y1 - y0) * kx * 0.42 - vb.height)))
    cv.alpha_composite(tmp)
    cv.alpha_composite(wall.resize((W * S2, H * S2), Image.LANCZOS))
    pe = rs(props['perde'], S2 / 2)
    cv.alpha_composite(pe, (int((1280 - 130) * S2), int(-10 * S2)))
    # mascot at the top-right corner: back arms < table < line arm (under the right rail) < rail < front arms < body + head
    P, lay = mi['P'], mi['layout']
    msc = 1.2                          # mascot display scale (texture px * D * msc = design px)
    kd = D * S2 * msc
    morg = np.array([1135.0 * S2, 222.0 * S2])
    def M(p):
        return (morg[0] + p[0] * kd, morg[1] + p[1] * kd)
    segL, segS, tips, segT = mi['segL'], mi['segS'], mi['tips'], mi['segT']
    tr = mi['t_root'] * kd
    def T(nm):
        t = tips[nm]
        return (t['img'], t['pivot'], t['kalinlik'])
    def S(pts):
        return [(x * S2, y * S2) for x, y in pts]
    k0 = MK_ARM * kd
    back = [tube_chain(segT, S([(1175, 268), (1222, 330), (1248, 430), (1236, 510)]), tr * 0.95, tr * 0.5, T('uc_sarmal')),
            tube_chain(segT, S([(1160, 250), (1200, 200), (1210, 130), (1200, 80)]), tr * 0.9, tr * 0.6, T('uc_fis'))]
    for parts in back:
        draw_chain(cv, parts)
    # table
    rayx = rs(ray, S2 / FS)
    feltx = rs(felt.convert('RGBA'), S2 / FS)
    cv.alpha_composite(feltx, (IX0 * S2, IY0 * S2))
    d = ImageDraw.Draw(cv)
    for c in range(1, COLS):
        x = (IX0 + c * CELL) * S2
        d.line([(x, (IY0 + 6) * S2), (x, (IY0 + CELL * ROWS - 6) * S2)], fill=(214, 168, 74, 70), width=2 * S2)
    GRID = [['K', 'chips', '10', 'Q', 'clam', 'A', 'J'], ['J', 'A', 'pistol', 'K', 'WILD', '10', 'Q'], ['clam', 'Q', '10', 'BONUS', 'A', 'chips', 'K'],
            ['10', 'K', 'cash', 'clam', 'Q', 'J', 'A'], ['Q', 'pistol', 'A', '10', 'cash', 'BONUS', 'J']]
    rigp = {k: os.path.join(OUT, v['dinlenme_onizleme']) for k, v in MAN['sembol_parcalari']['rigler'].items()}
    for r, row in enumerate(GRID):
        for c, sid in enumerate(row):
            f = rigp.get(sid) or os.path.join(OUT, MAN['semboller'][sid]['dosya'])
            im = rs(Image.open(f).convert('RGBA'), CELL * S2 / SYM)
            cv.alpha_composite(im, ((IX0 + c * CELL) * S2, (IY0 + r * CELL) * S2))
    # line arm: out from under the right rail, right-to-left along a winning line, cuff tip at the end (z under the rail)
    line_rows = [1, 2, 3, 3, 3, 2, 1]
    pts = [((IX0 + c * CELL + CELL / 2), (IY0 + line_rows[c] * CELL + CELL / 2 - 22)) for c in range(1, COLS)][::-1]
    pts = [(1030, pts[0][1] - 10)] + pts
    line_parts = tube_chain(segT, S(pts), tr * 0.85, tr * 0.55, T('uc_yen'), flip=True, smooth=3)
    draw_chain(cv, line_parts)
    cv.alpha_composite(rayx, (FX0 * S2, FY0 * S2))
    # three front arms wrapping the rail: top rail, right rail, bottom-right corner; hook tips press on the leather
    front = [tube_chain(segT, S([(1090, 250), (1056, 170), (1024, 70), (970, 38), (880, 34), (790, 40)]), tr * 0.95, tr * 0.6, T('uc_kanca'), flip=True),
             tube_chain(segT, S([(1090, 262), (1058, 310), (1046, 400), (1044, 480)]), tr * 0.9, tr * 0.6, T('uc_kanca')),
             tube_chain(segT, S([(1112, 268), (1092, 380), (1060, 510), (1036, 590), (985, 612)]), tr * 0.9, tr * 0.55, T('uc_kanca'), flip=True)]
    for parts in front:
        draw_chain(cv, parts)
    fan = tube_chain(segT, S([(1170, 262), (1222, 236), (1250, 176), (1252, 120)]), tr * 0.85, tr * 0.6, T('uc_kart'))
    draw_chain(cv, fan)
    # body + head over the arm roots (roots tuck under the waistcoat hem)
    for nm, (x, y, z) in sorted(lay.items(), key=lambda t: t[1][2]):
        if nm in mi['hidden']:
            continue
        im = rs(P[nm], kd)
        place(cv, im, *M((x, y)))
    lgx = rs(lg, S2 / 2)
    cv.alpha_composite(lgx, (20 * S2, 8 * S2))
    cv = cv.resize((W, H), Image.LANCZOS)
    cv.convert('RGB').save(os.path.join(HERE, 'sahne-onizleme.png'))
    MAN['onizleme'] = {'sahne': 'art/sahne-onizleme.png', 'maskot': 'art/maskot-birlesik.png',
                       'hat_kolu_ucu': 'uc_yen', 'maskot_gosterim_olcegi': msc,
                       'maskot_govde_merkezi_tasarim_px': [1135, 222],
                       'katman_sirasi': 'arka kollar < tahta (cuha+semboller) < hat kolu < ray < ön kollar (rayı saran 3 kol, kart yelpazeli kol) < gövde+baş'}
    return cv


def proof_sheet(mock, full, bg34, bg169, fg34, fg169, bonus_imgs):
    """Single control page -> orkestra/kanit02/BG30-sanat.jpg"""
    KAN = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(ROOT))), 'orkestra', 'kanit02')
    os.makedirs(KAN, exist_ok=True)
    Wp = 1600
    page = Image.new('RGB', (Wp, 2000), (34, 30, 36))
    d = ImageDraw.Draw(page)
    y = 0
    m = mock.convert('RGB').resize((1066, 600), Image.LANCZOS)
    page.paste(m, (0, 0))
    d.text((6, 4), 'sahne-onizleme (1280x720 -> 1066)', fill=(255, 255, 0))
    # mascot full on contrast bg
    fb = Image.new('RGBA', full.size, (60, 170, 110, 255)); fb.alpha_composite(full)
    fb = fb.convert('RGB'); fb = fb.resize((534, int(fb.height * 534 / fb.width)))
    page.paste(fb.crop((0, 0, 534, min(600, fb.height))), (1066, 0))
    d.text((1072, 4), 'maskot-birlesik (yesil zemin)', fill=(255, 255, 0))
    y = 600
    # symbols on felt + 60 px strip
    sids = list(MAN['semboller'].keys())
    rig = MAN['sembol_parcalari']['rigler']
    strip = Image.new('RGB', (Wp, 250), (28, 12, 18))
    x = 4
    for sid in sids:
        f = os.path.join(OUT, rig[sid]['dinlenme_onizleme']) if sid in rig else os.path.join(OUT, MAN['semboller'][sid]['dosya'])
        im = Image.open(f).convert('RGBA')
        big = rs(im, 128 / SYM)
        strip.paste(big, (x, 6), big)
        sm = rs(im, 60 / SYM)
        strip.paste(sm, (x + 34, 150), sm)
        x += 132
    page.paste(strip, (0, y))
    d.text((6, y + 2), 'semboller 128 px + 60 px (cuha zemini); clam/WILD/BONUS parca rig', fill=(255, 255, 0))
    y += 250
    # parts on contrast
    parts = []
    for rel in sorted(os.listdir(os.path.join(OUT, 'maskot'))):
        if rel.endswith('.webp'):
            parts.append(Image.open(os.path.join(OUT, 'maskot', rel)).convert('RGBA'))
    for rel in sorted(os.listdir(os.path.join(OUT, 'sym', 'parca'))):
        parts.append(Image.open(os.path.join(OUT, 'sym', 'parca', rel)).convert('RGBA'))
    for rel in sorted(os.listdir(os.path.join(OUT, 'maskot', 'kol'))):
        if rel.startswith('kolA'):
            parts.append(Image.open(os.path.join(OUT, 'maskot', 'kol', rel)).convert('RGBA'))
    cell = 100
    cols = Wp // cell
    rows = (len(parts) + cols - 1) // cols
    sheet = Image.new('RGB', (Wp, rows * cell), (60, 170, 110))
    for i, im in enumerate(parts):
        k = min((cell - 6) / im.width, (cell - 6) / im.height)
        im2 = rs(im, k)
        sheet.paste(im2, ((i % cols) * cell + (cell - im2.width) // 2, (i // cols) * cell + (cell - im2.height) // 2), im2)
    page.paste(sheet, (0, y))
    d.text((6, y + 2), 'K4: maskot parcalari, sembol parcalari, kol segmentleri (yesil zemin)', fill=(255, 255, 0))
    y += sheet.height
    # bonus + props + covers
    row = Image.new('RGB', (Wp, 300), (34, 30, 36))
    x = 0
    for nm, im in bonus_imgs.items():
        im2 = rs(im, 140 / max(im.size))
        row.paste(im2, (x, 4), im2); x += 145
    for nm in ('avize', 'perde', 'vapur', 'yayin_baligi', 'marti'):
        im = Image.open(os.path.join(OUT, 'sahne', nm + '.webp')).convert('RGBA')
        im2 = rs(im, min(140 / im.width, 290 / im.height))
        row.paste(im2, (x, 4), im2); x += im2.width + 6
    page.paste(row, (0, y))
    y += 300
    # covers: bg+fg composites (preview, no title)
    def comp(bg, fg, w):
        b = bg.convert('RGBA').copy(); b.alpha_composite(fg); return b.convert('RGB').resize((w, int(b.height * w / b.width)))
    c1 = comp(bg34, fg34, 300)
    c2 = comp(bg169, fg169, 711)
    fgc = Image.new('RGBA', fg34.size, (255, 0, 255, 255)); fgc.alpha_composite(fg34); fgc = fgc.convert('RGB').resize((300, 400))
    page.paste(c1, (0, y)); page.paste(fgc, (305, y)); page.paste(c2, (610, y))
    d.text((6, y + 2), 'kapak 3:4 (bg+fg), fg-3x4 magenta, 16:9 (bg+fg)', fill=(255, 255, 0))
    y += max(c1.height, c2.height)
    page = page.crop((0, 0, Wp, y))
    out = os.path.join(KAN, 'BG30-sanat.jpg')
    page.save(out, quality=82)
    return out


def main(parts):
    allp = not parts
    sym = symbols()
    sym_parts()
    full = mascot()
    wall, river, props, holes = scene()
    ray, felt = frame()
    lg = logo()
    bimgs = bonus()
    bg34, bg169, fg34, fg169 = cover()
    mock = scene_mock(wall, river, props, holes, ray, felt, lg)
    kan = proof_sheet(mock, full, bg34, bg169, fg34, fg169, bimgs)
    MAN.pop('_maskot_ic', None)
    with open(os.path.join(OUT, 'parcalar.json'), 'w', encoding='utf8') as f:
        json.dump(MAN, f, ensure_ascii=False, indent=1)
    with open(os.path.join(OUT, 'maskot', 'parcalar.json'), 'w', encoding='utf8') as f:
        json.dump(MAN['maskot'], f, ensure_ascii=False, indent=1)
    print('ok', kan)
    for sid, v in MAN['semboller'].items():
        print(sid, v['doluluk_uzun_kenar_yuzde'], v['kaplama_yuzde'])
    for sid, v in MAN['sembol_parcalari']['rigler'].items():
        print('rig', sid, v['doluluk_uzun_kenar_yuzde'], v['kaplama_yuzde'])
    print('segments A', len(MAN['maskot']['kol_segmentleri']['kolA']), 'B', len(MAN['maskot']['kol_segmentleri']['kolB']))
    print('frame', MAN['cerceve']['olcum'], 'felt V', MAN['cerceve']['cuha']['renk_ortalama_V'])


if __name__ == '__main__':
    main(sys.argv[1:])
