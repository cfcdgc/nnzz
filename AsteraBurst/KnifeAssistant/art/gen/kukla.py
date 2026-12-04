"""Cut-out puppets (kesme parça kukla) for the assistant and the thrower: rest poses, export of kukla definition JSON + rescaled
textures, assembled full-size renders for the defect hunt, and the Kıl Payı (hair's breadth) band derived from the assistant's
cuffed silhouette. python kukla.py
Hierarchy math (same as Sahne.Kukla): world = parentWorld * T(x,y) * R(rot) * T(-pivot); x,y = this part's pivot in the parent's
local pixel frame measured from the parent's pivot; rot degrees, + = clockwise. All textures are exported at their final scale
(every part sx = sy = 1), units = texture px; the scene's boyut() scales the whole figure."""
import os, json, math, numpy as np
from PIL import Image
from scipy import ndimage as ndi
H = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(H, '..', 'parca'); QA = os.path.join(H, '..', '..', 'qa', 'sanat')

def img(grp, n): return Image.open(os.path.join(P, grp, n + '.png')).convert('RGBA')
def alpha(im): return np.asarray(im)[..., 3] > 100
def span(a, y):
    xs = np.where(a[int(y)])[0]; return (xs.min(), xs.max()) if len(xs) else (0, 0)
def mat(x, y, rot, px, py):
    c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    T = np.array([[1, 0, x], [0, 1, y], [0, 0, 1.]]); R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]])
    Tp = np.array([[1, 0, -px], [0, 1, -py], [0, 0, 1.]]); return T @ R @ Tp

class Rig:
    def __init__(s, name): s.name, s.parts = name, {}
    def add(s, name, grp, tex, pivot, parent=None, x=0, y=0, rot=0, z=0, scale=1.0, hide=False):
        im = img(grp, tex)
        if scale != 1: im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
        piv = (pivot[0] * scale, pivot[1] * scale) if not callable(pivot) else pivot(im)
        s.parts[name] = dict(name=name, im=im, tex=tex, grp=grp, pivot=piv, parent=parent, x=x, y=y, rot=rot, z=z, hide=hide)
        return s
    def frame(s, n, pose=None):     # pivot-origin frame of part n
        p = s.parts[n]; rot = p['rot'] + ((pose or {}).get(n, {}).get('rot', 0))
        M = mat(p['x'], p['y'], rot, 0, 0)
        return (s.frame(p['parent'], pose) @ M) if p['parent'] else M
    def world(s, n, pose=None):     # texture px -> figure px
        p = s.parts[n]; return s.frame(n, pose) @ mat(0, 0, 0, *p['pivot'])
    def render(s, pose=None, show=None, hidden=(), pad=40):
        items = [p for p in s.parts.values() if (show is None and not p['hide'] or show is not None and p['name'] in show) and p['name'] not in hidden]
        corners = []
        for p in items:
            M = s.world(p['name'], pose); w, h = p['im'].size
            for cx, cy in [(0, 0), (w, 0), (0, h), (w, h)]: corners.append(M @ [cx, cy, 1])
        cs = np.array(corners); x0, y0 = cs[:, 0].min() - pad, cs[:, 1].min() - pad; x1, y1 = cs[:, 0].max() + pad, cs[:, 1].max() + pad
        W, Hh = int(x1 - x0), int(y1 - y0); out = Image.new('RGBA', (W, Hh))
        for p in sorted(items, key=lambda q: q['z']):
            M = np.array([[1, 0, -x0], [0, 1, -y0], [0, 0, 1.]]) @ s.world(p['name'], pose); Mi = np.linalg.inv(M)
            layer = p['im'].transform((W, Hh), Image.AFFINE, tuple(Mi[:2].ravel()), resample=Image.BICUBIC)
            out.alpha_composite(layer)
        return out, (x0, y0)
    def export(s, outdir, states=None, design_scale=0.5):
        """kukla definition (Sahne.Kukla JSON); textures copied (rescaled) to outdir/<name>_<part>.png; design units = tex px * design_scale"""
        os.makedirs(outdir, exist_ok=True); k = design_scale; parts = []
        allim, origin = s.render()
        for p in s.parts.values():
            fn = '%s_%s' % (s.name, p['name']); p['im'].save(os.path.join(outdir, fn + '.png'), optimize=True)
            w, h = p['im'].size
            parts.append({'name': p['name'], 'parent': p['parent'], 'x': round(p['x'] * k, 2), 'y': round(p['y'] * k, 2), 'rot': p['rot'],
                          'size': [round(w * k, 2), round(h * k, 2)], 'pivot': [round(p['pivot'][0] / w, 4), round(p['pivot'][1] / h, 4)],
                          'z': p['z'], 'tex': fn, **({'hide': True} if p['hide'] else {})})
        # root: put $root origin at the body pivot; size box = rest render bounds
        d = {'name': s.name, 'size': [round(allim.width * k), round(allim.height * k)], 'parts': parts,
             'note': 'rest pose; textures at 2x of design units; root = body pivot; arc/spring/clips are the scene agent\'s job',
             'states_hint': states or {}}
        json.dump(d, open(os.path.join(outdir, s.name + '.kukla.json'), 'w'), indent=1)
        return d

# ---------------- assistant ----------------
body = img('asistan', 'body'); ab = alpha(body)
L0, R0 = span(ab, 150)                          # shoulder width row
SHL, SHR = (L0 + 62, 150), (R0 - 62, 150)        # shoulder joints, hidden under the sequinned shoulder caps
COLLAR = ((span(ab, 70)[0] + span(ab, 70)[1]) / 2, 80)
ANK_Y = 1245; ankx = sum(span(ab, ANK_Y)) / 2
def top_pivot(fr):     # rounded segment end at the top, pivot inside it
    def f(im):
        a = alpha(im); ys = np.where(a.any(1))[0]; y = ys[0] + 0.13 * (ys[-1] - ys[0]); return (sum(span(a, y)) / 2, y)
    return f
def bot_pivot(fr):
    def f(im):
        a = alpha(im); ys = np.where(a.any(1))[0]; y = ys[-1] - fr * (ys[-1] - ys[0]); return (sum(span(a, y)) / 2, y)
    return f
ARM = 0.86
up = img('asistan', 'upperArmL').resize((round(148 * ARM), round(345 * ARM)))
UP_LEN = 0.74 * up.height                       # shoulder pivot -> elbow point along the segment
fa = img('asistan', 'forearmL'); fa_a = alpha(fa)
# wrist = narrowest row between the fist and the elbow flare
ws = [(span(fa_a, y)[1] - span(fa_a, y)[0], y) for y in range(130, 300)]; WRIST_Y = min(ws)[1] * ARM
FA_PIV_Y = 0.92 * fa.height * ARM
A_ANG = 33                                     # arm angle from vertical (wide V)
a = Rig('assistant')
a.add('body', 'asistan', 'body', (COLLAR[0], 700), z=0)
a.add('head', 'asistan', 'head_calm2', bot_pivot(0.07), parent='body', x=0, y=COLLAR[1] - 700, z=-1, scale=0.90)
hp = a.parts['head']['pivot']
a.add('plume', 'asistan', 'plume', (262, 405), parent='head', x=0.9 * 262 - hp[0], y=0.9 * 45 - hp[1], rot=8, z=-2, scale=0.78)
for side, sh, sg in [('L', SHL, -1), ('R', SHR, 1)]:
    a.add('upperArm' + side, 'asistan', 'upperArm' + side, top_pivot(0.13), parent='body', x=sh[0] - COLLAR[0], y=sh[1] - 700,
          rot=(180 - A_ANG if side == 'L' else 180 + A_ANG), z=-3, scale=ARM)
    upp = a.parts['upperArm' + side]['pivot']
    a.add('forearm' + side, 'asistan', 'forearm' + side, bot_pivot(0.08), parent='upperArm' + side, x=0, y=UP_LEN, rot=180, z=-4, scale=ARM)
    fp = a.parts['forearm' + side]['pivot']
    a.add('cuff' + side, 'asistan', 'cuff' + side, (91.5, 70), parent='forearm' + side, x=0, y=WRIST_Y - fp[1], z=2, scale=0.62)
a.add('ankleCuff', 'asistan', 'ankleCuff', (150, 85), parent='body', x=ankx - COLLAR[0], y=ANK_Y - 700, z=2, scale=0.58)
# freed pose (Death Wheel): whole-arm pieces, hidden at rest
a.add('freeArmKnife', 'asistan', 'freeArmKnife', (40, 470), parent='body', x=SHR[0] - COLLAR[0] - 10, y=SHR[1] - 700 + 10, z=-3, hide=True, scale=ARM * 1.02)
a.add('freeArmHip', 'asistan', 'freeArmHip', (340, 40), parent='body', x=SHL[0] - COLLAR[0] + 10, y=SHL[1] - 700 + 10, rot=-34, z=-3, hide=True, scale=ARM * 1.02)
# expression heads: swap textures for 'head' (same pivot: neck base); scaled to the rig head's width
HEAD_SCALE_A = 0.90
for e in ['brow', 'closeshave', 'wink']:
    a.add('head_' + e, 'asistan', 'head_' + e, bot_pivot(0.07), parent='body', x=0, y=COLLAR[1] - 700, z=-1, hide=True, scale=HEAD_SCALE_A)

# ---------------- thrower ----------------
tb = img('atici', 'body'); tba = alpha(tb)
TCOL = (sum(span(tba, 62)) / 2, 78)
T_SHL, T_SHR = (150, 175), (468, 165)
t = Rig('thrower')
t.add('body', 'atici', 'body', (TCOL[0], 500), z=0)
t.add('coatTail', 'atici', 'coatTail', (290, 30), parent='body', x=-10, y=-40, z=-6)
t.add('head', 'atici', 'head_grin2', bot_pivot(0.06), parent='body', x=0, y=TCOL[1] - 500, z=-1, scale=0.82)
for e in ['focus', 'delight', 'blindfold']:
    t.add('head_' + e, 'atici', 'head_' + e, bot_pivot(0.06), parent='body', x=0, y=TCOL[1] - 500, z=-1, hide=True, scale=0.82)
# wheel arm (screen left): reaches down-left to the rim handle
t.add('wheelUpper', 'atici', 'wheelUpper', top_pivot(0.12), parent='body', x=T_SHL[0] - TCOL[0], y=T_SHL[1] - 500, rot=48, z=-3)
t.add('wheelFore', 'atici', 'wheelFore', bot_pivot(0.08), parent='wheelUpper', x=0, y=0.80 * 488, rot=235 - 48 - 180 + 180, z=-4)
# throwing arm (screen right): raised beside the head; rest = fan of knives, throw = throwFore (visibility swap at wind-up)
t.add('throwUpper', 'atici', 'throwUpper', top_pivot(0.12), parent='body', x=T_SHR[0] - TCOL[0], y=T_SHR[1] - 500, rot=-135, z=-3)
t.add('fanHand', 'atici', 'fanHand', bot_pivot(0.07), parent='throwUpper', x=0, y=0.80 * 494, rot=146, z=-4)
t.add('throwFore', 'atici', 'throwFore', bot_pivot(0.07), parent='throwUpper', x=0, y=0.80 * 494, rot=146, z=-4, hide=True)
if __name__ == '__main__':
    os.makedirs(QA, exist_ok=True)
    im, org = a.render(); im.save(os.path.join(QA, 'asistan-kukla.png'))
    free = [n for n in a.parts if n in ('body', 'head', 'plume', 'freeArmKnife', 'freeArmHip')]
    im2, _ = a.render(show=free); im2.save(os.path.join(QA, 'asistan-serbest.png'))
    print('assistant', im.size, im2.size, 'wrist', WRIST_Y, 'uplen', UP_LEN)
    im3, _ = t.render(); im3.save(os.path.join(QA, 'atici-kukla.png'))
    im4, _ = t.render(show=[n for n in t.parts if n not in ('fanHand',) and not n.startswith('head_')] + ['throwFore'], hidden=('fanHand',)); im4.save(os.path.join(QA, 'atici-atis.png'))
    print('thrower', im3.size)

def kilpayi_band(rig, d1=26, d2=128, n=8, outdir=None):
    """Hair's-breadth band: a glowing ruby strip at distance d1..d2 px around the cuffed silhouette, cut into n angular segments
    (segment 0 centred on 12 o'clock, clockwise) about the body pivot. Same pixel space as the rig render (offset given)."""
    im, (x0, y0) = rig.render(pad=d2 + 30)
    al = np.asarray(im)[..., 3] > 60
    al = ndi.binary_closing(al, iterations=12); al = ndi.binary_fill_holes(al)
    dist = ndi.distance_transform_edt(~al)
    Hh, W = al.shape; Y, X = np.mgrid[:Hh, :W]
    cx, cy = -x0, -y0 + 0                 # body pivot in render px
    th = (np.degrees(np.arctan2(X - cx, -(Y - cy))) + 360) % 360
    seg = ((th + 180 / n) // (360 / n)).astype(int) % n
    band = (dist >= d1) & (dist <= d2)
    v = np.clip((dist - d1) / (d2 - d1), 0, 1)
    tx = np.asarray(img('cark/doku', 'tex_ruby').convert('RGB')).astype(np.float32)
    lum = tx.mean(-1); lum = lum / lum.mean()
    tl = lum[(Y % lum.shape[0]), (X % lum.shape[1])]
    core = np.array([255, 236, 240.]); ruby = np.array([226, 20, 66.]); deep = np.array([120, 6, 40.])
    col = np.where((v < 0.12)[..., None], core * (1 - v[..., None] / 0.12) + ruby * (v[..., None] / 0.12),
                   ruby * (1 - (v[..., None] - 0.12) / 0.88) + deep * ((v[..., None] - 0.12) / 0.88))
    col = col * (0.85 + 0.15 * tl[..., None])
    a = np.where(band, 255 * np.where(v < 0.88, 1.0 - 0.15 * v, np.clip((1 - v) / 0.12, 0, 1) * 0.87), 0).astype(np.float32)
    a = np.where(dist < d1, 255 * np.clip((dist - (d1 - 6)) / 6, 0, 1), a) * (dist >= d1 - 6)
    # chrome ticks on segment borders
    rel = ((th + 180 / n) % (360 / n)); r = np.hypot(X - cx, Y - cy)
    tick = (np.minimum(np.radians(rel), np.radians(360 / n - rel)) * r < 5) & (dist <= d1 + 70)
    tickm = tick & band
    col = np.where(tickm[..., None], [214, 220, 232.], col); a = np.where(tickm, 255, a)
    edge = tick & band & (np.minimum(np.radians(rel), np.radians(360 / n - rel)) * r > 3.5)
    col = np.where(edge[..., None], [40, 30, 48.], col)
    out = np.dstack([np.clip(col, 0, 255), np.clip(a, 0, 255)]).astype(np.uint8)
    segs = {}
    if outdir:
        os.makedirs(outdir, exist_ok=True)
        Image.fromarray(out).save(os.path.join(outdir, 'kilpayi_band.png'), optimize=True)
        for k in range(n):
            p = out.copy(); p[..., 3] = np.where(seg == k, p[..., 3], 0)
            ys, xs = np.where(p[..., 3] > 4); bx0, by0 = xs.min(), ys.min()
            Image.fromarray(p[by0:ys.max() + 1, bx0:xs.max() + 1]).save(os.path.join(outdir, 'kilpayi_seg%d.png' % k), optimize=True)
            segs[k] = {'offset_from_body_pivot': [int(bx0 + x0), int(by0 + y0)], 'size': [int(xs.max() - bx0 + 1), int(ys.max() - by0 + 1)]}
        json.dump({'note': 'px of the assistant rig textures; offsets are from the assistant body pivot (rig root); segment k centred on k*45 deg clockwise from 12 o clock',
                   'band_offset_from_body_pivot': [int(x0), int(y0)], 'band_size': [W, Hh], 'd1': d1, 'd2': d2, 'segments': segs},
                  open(os.path.join(outdir, 'kilpayi.json'), 'w'), indent=1)
    return out, (x0, y0)

if __name__ == '__main__':
    band, org = kilpayi_band(a, outdir=os.path.join(P, 'cark', 'kilpayi'))
    fig, org2 = a.render(pad=128 + 30)
    comp = Image.fromarray(band); comp.alpha_composite(fig); bg = Image.new('RGBA', comp.size, (12, 40, 44, 255)); bg.alpha_composite(comp)
    bg.convert('RGB').save(os.path.join(QA, 'kilpayi-onizleme.jpg'), quality=85); print('band', band.shape)

if __name__ == '__main__':
    a.export(os.path.join(P, 'asistan', 'kukla'), states={
        'rest': 'cuffed V pose (body, head, plume, upperArmL/R, forearmL/R, cuffL/R, ankleCuff)',
        'faces': 'head = calm (rest); swap -> head_brow / head_closeshave / head_wink (same neck pivot; show one, hide head)',
        'death_wheel': 'hide upperArm*, forearm*, cuff*, ankleCuff; show freeArmKnife + freeArmHip (she stands free with a knife)'})
    t.export(os.path.join(P, 'atici', 'kukla'), states={
        'rest': 'wheel arm grips the rim handle (wheelUpper + wheelFore), throwing arm raised with the fan of knives (throwUpper + fanHand)',
        'throw': 'at the wind-up hide fanHand, show throwFore (knife in hand); the thrown knife sprite leaves the hand at release',
        'faces': 'head = grin (rest); swap -> head_focus / head_delight / head_blindfold (Blindfold Act)'})
    print('exported')
