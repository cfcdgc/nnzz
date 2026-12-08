"""Krampus cut-out puppet: rest-pose rig in WORLD units (= the 1280 x 720 landscape stage at group scale 1), the Kukla part list
(game/assets/maskot.json gets parts from here; clips live in art/maskot_klip.py) and a full-size preview with the hamper frame.
  python art/maskot.py [out.png]
Each RIG row: name, texture (sheet/name), pivot px in the texture, parent, world xy of the pivot, world rotation (deg, + = clockwise),
scale (texture px -> world), z, extras. The Kukla x,y of a child = its pivot in the parent's frame (parent pivot = origin, axes turned
with the parent, not scaled), rot = relative to the parent."""
import os, sys, math, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); CUT = os.path.join(HERE, 'cut')
G, B, N = 'son_maskot_govde', 'son_maskot_bas', 'son_nesne'
SB, SH = 0.60, 0.35                    # body page, head page scale
SA = 0.42                              # arms
SJ = SH * 0.62                         # jaws
NECK = (1125, 215)
def hp(px, py):                        # head-texture px -> world (head at rest, no rotation)
    return (1125 + (px - 391) * SH, 232 - (570 - py) * SH)
RIG = [
 # name        texture            pivot px      parent    world xy        rot   scale z     extra
 ('torso',     (G, 'torso'),      (248, 12),   None,     NECK,            0,    SB,  1.0, {}),
 ('chain',     (G, 'chain'),      (146, 12),   'torso',  (1128, 292),     -4,   0.40, 1.5, {'spring': 1, 'dir': 90, 'len': 70}),
 ('armBell',   (G, 'armBell'),    (468, 572),  'torso',  (1222, 252),     28,   SA,  1.7, {'hide': 1}),
 ('upR',       (G, 'upR'),        (100, 22),   'torso',  (1222, 250),     -5,   SA,  1.8, {}),
 ('birch',     (N, 'birch'),      (100, 250),  'handR',  (1218, 512),     -24,  0.42, 1.9, {}),
 ('handR',     (G, 'handR'),      (212, 15),   'upR',    None,            -8,   SA,  2.0, {}),
 ('upL',       (G, 'upL'),        (130, 22),   'torso',  (1018, 250),     7,    SA,  1.8, {}),
 ('furL',      (G, 'furL'),       (204, 30),   'torso',  (1014, 226),     8,    0.45, 2.5, {}),
 ('furR',      (G, 'furR'),       (141, 30),   'torso',  (1228, 226),     -8,   0.45, 2.5, {}),
 ('head',      (B, 'head'),       (391, 570),  'torso',  (1125, 232),     0,    SH,  3.0, {}),
 ('jaw',       (B, 'jaw'),        (199, 6),    'head',   hp(410, 416),    0,    SJ,  3.2, {}),
 ('jaw_laugh', (B, 'jaw_laugh'),  (202, 6),    'head',   hp(410, 412),    0,    SJ,  3.2, {'hide': 1}),
 ('jaw_closed',(B, 'jaw_closed'), (200, 6),    'head',   hp(410, 412),    0,    SJ,  3.2, {'hide': 1}),
 ('lidL',      (B, 'lidL'),       (84, 30),    'head',   hp(337, 252),    0,    SH * 0.55, 3.4, {'hide': 1}),
 ('lidR',      (B, 'lidR'),       (82, 30),    'head',   hp(481, 252),    0,    SH * 0.55, 3.4, {'hide': 1}),
 ('browL',     (B, 'browL'),      (115, 60),   'head',   hp(330, 226),    6,    SH * 0.62, 3.5, {}),
 ('browR',     (B, 'browR'),      (111, 60),   'head',   hp(488, 226),    -6,   SH * 0.62, 3.5, {}),
 ('handL',     (G, 'handL'),      (112, 15),   'upL',    None,            30,   SA,  6.0, {}),     # in front of the hamper (frame at z 5)
]
ELBOW = {'handL': ('upL', (112, 396)), 'handR': ('upR', (112, 396))}   # where the forearm plugs into the upper arm (upper-arm px)

def load(tex):
    return Image.open(os.path.join(CUT, tex[0], tex[1] + '.png')).convert('RGBA')
def R(deg):
    t = math.radians(deg); return np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]])

def solve():
    W = {}
    for name, tex, piv, parent, wxy, rot, sc, z, ex in RIG:
        img = load(tex)
        if wxy is None:   # at the elbow of the parent upper arm
            P = W[ELBOW[name][0]]; off = (np.array(ELBOW[name][1], float) - P['piv']) * P['sc']; wxy = P['w'] + R(P['rot']) @ off
        W[name] = dict(w=np.array(wxy, float), rot=rot, sc=sc, img=img, piv=np.array(piv, float), z=z, parent=parent, tex=tex, ex=ex)
    return W

def kukla_parts(W, ox, oy):
    """Kukla parts; the root (torso) sits at (ox, oy) in the puppet's design box (so the box can be placed by the game)."""
    out = []
    for name, d in W.items():
        p = dict(name=name)
        if d['parent']:
            P = W[d['parent']]; loc = R(-P['rot']) @ (d['w'] - P['w'])
            p.update(parent=d['parent'], x=round(float(loc[0]), 2), y=round(float(loc[1]), 2), rot=round(d['rot'] - P['rot'], 2))
        else:
            p.update(x=round(float(d['w'][0] - ox), 2), y=round(float(d['w'][1] - oy), 2), rot=round(d['rot'], 2))
        w, h = d['img'].size
        p.update(size=[round(w * d['sc'], 2), round(h * d['sc'], 2)], pivot=[round(d['piv'][0] / w, 4), round(d['piv'][1] / h, 4)], z=d['z'], tex='maskot/' + name)
        if d['ex'].get('hide'):
            if name.startswith('lid'): p['hide'] = True          # the blink layer fades the lids in (alpha)
            else: p['visible'] = False                            # swapped in by the clips' visible steps
        if d['ex'].get('spring'): p.update(dir=d['ex']['dir'], len=d['ex']['len'], spring={'stiffness': 60, 'damping': 5, 'gain': 1, 'rotGain': 1, 'max': 14})
        out.append(p)
    return out

def place(can, d, rot=None, show=True):
    s = d['sc']; img = d['img']
    im = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS); pv = d['piv'] * s
    pad = int(max(im.size) * 1.5); big = Image.new('RGBA', (2 * pad, 2 * pad), (0, 0, 0, 0))
    big.alpha_composite(im, (int(pad - pv[0]), int(pad - pv[1])))
    big = big.rotate(-(d['rot'] if rot is None else rot), resample=Image.BICUBIC, center=(pad, pad))
    x, y = int(d['w'][0] - pad), int(d['w'][1] - pad)
    sx, sy = max(0, -x), max(0, -y); big = big.crop((sx, sy, big.width, big.height)); x, y = max(0, x), max(0, y)
    big = big.crop((0, 0, min(big.width, can.width - x), min(big.height, can.height - y)))
    if big.width > 0 and big.height > 0: can.alpha_composite(big, (x, y))

if __name__ == '__main__':
    W = solve()
    sys.path.insert(0, HERE); import sahne_mock
    can = sahne_mock.zemin()
    FZ = 5
    for name, d in sorted(W.items(), key=lambda kv: kv[1]['z']):
        if d['z'] > FZ and not getattr(can, '_cer', False): sahne_mock.cerceve(can); can._cer = True
        if not d['ex'].get('hide'): place(can, d)
    if not getattr(can, '_cer', False): sahne_mock.cerceve(can)
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'maskot-birlesik.png')
    can.save(out); print(out)
    json.dump(W and {n: dict(w=[float(v) for v in d['w']], rot=d['rot'], sc=d['sc']) for n, d in W.items()}, open(os.path.join(HERE, 'cut', 'rig-dunya.json'), 'w'), indent=1)
