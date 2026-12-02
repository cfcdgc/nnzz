"""Rat King cut-out puppet: rest-pose rig (forward kinematics from joint points measured on the cut parts), Kukla-schema part list,
and the assembled full-size preview art/maskot-birlesik.png. python art/maskot.py [preview scale]
Units: design units = torso pixels (torso drawn at scale 1). x,y of a part = its pivot in the parent's frame (origin = parent pivot,
axes turned with the parent), rot = degrees clockwise relative to the parent, size = texture px * scale."""
import os, sys, math, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); CUT = os.path.join(HERE, 'cut')
G, B, Y = 'son_maskot_govde', 'son_maskot_bas', 'son_sembol_b'
HS, AS = 0.62, 0.86          # head-page scale, arm scale (torso page = 1)

# name: (texture, pivot px, parent, attach point px on parent (or world xy for the root), rot (deg, relative), scale, z, extra)
RIG = [
 ('torso',     (G, 'torso'),    (181, 440), None,      (0, 0),     0,   1.0, 3, {}),
 ('capeL',     (G, 'capeL'),    (None,),    'torso',   (185, 28),  4,   1.15, 1, {'spring': 1}),
 ('capeR',     (G, 'capeR'),    (None,),    'torso',   (185, 28),  -4,  1.15, 1, {'spring': 1}),
 ('legL',      (G, 'legL'),     (194, 33),  'torso',   (102, 392), 4,   1.0, 2, {}),
 ('legR',      (G, 'legR'),     (60, 30),   'torso',   (252, 392), -3,  1.0, 2, {}),
 ('armR_up',   (G, 'armR_up'),  (72, 24),   'torso',   (306, 112), -18, AS, 4, {}),
 ('armR_lo',   (G, 'armR_lo'),  (30, 249),  'armR_up', (90, 290),  -44,   AS, 6.5, {}),
 ('armL_up',   (G, 'armL_up'),  (84, 289),  'torso',   (34, 112),  -38, AS * 1.12, 4, {}),
 ('armL_lo',   (G, 'armL_lo'),  (248, 256), 'armL_up', (103, 24),  4,   AS, 7.8, {}),
 ('chain',     (G, 'chain'),    (132, 14),  'torso',   (186, 92),  0,   0.98, 5, {'spring': 1}),
 ('collar',    (G, 'collar'),   (183, 12),  'torso',   (186, 26),  0,   1.0, 6, {}),
 ('head',      (B, 'head'),     (590, 380), 'torso',   (189, 46),  -6,  HS, 8, {}),
 ('earL',      (B, 'earL'),     (147, 353), 'head',    (445, 62),  -16, HS, 7, {'spring': 1}),
 ('earR',      (B, 'earR'),     (104, 356), 'head',    (560, 92),  20,  HS, 7, {'spring': 1}),
 ('jaw',       (B, 'jaw'),      (158, 100), 'head',    (366, 332), -20, HS * 1.1, 7.5, {}),
 ('jaw_laugh', (B, 'jaw_laugh'),(145, 186), 'head',    (392, 400), -14, HS * 1.2, 7.5, {'hide': 1}),
 ('browN',     (B, 'browL'),    (None,),    'head',    (262, 140), -4,  HS * 0.5, 9, {}),
 ('browF',     (B, 'browR'),    (None,),    'head',    (392, 116), 4,   HS * 0.55, 9, {}),
 ('lidN',      (B, 'lidL'),     (None,),    'head',    (262, 172), 0,   HS * 0.25, 9, {'hide': 1}),
 ('lidF',      (B, 'lidR'),     (None,),    'head',    (389, 156), 0,   HS * 0.42, 9, {'hide': 1}),
 ('crown',     (Y, 'crown'),    (175, 322), 'head',    (470, 40),  -12, HS * 300 / 351, 9, {'spring': 1}),
]

def load(tex):
    sheet, nm = tex; p = os.path.join(CUT, sheet, nm + '.png')
    return Image.open(p).convert('RGBA')

def split_cape():
    """capeL / capeR: the cape cut down its middle; each half keeps 24 px past the seam (the seam sits behind the torso)."""
    c = load((G, 'cape')); w, h = c.size; mid = w // 2
    c.crop((0, 0, mid + 24, h)).save(os.path.join(CUT, G, 'capeL.png'))
    c.crop((mid - 24, 0, w, h)).save(os.path.join(CUT, G, 'capeR.png'))
    return mid

def R(deg):
    t = math.radians(deg); return np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]])

def solve():
    mid = split_cape()
    W = {}  # name -> dict(world pivot, world rot, scale, img, pivot px)
    for name, tex, piv, parent, att, rot, sc, z, ex in RIG:
        img = load(tex)
        if piv == (None,):
            piv = {'capeL': (img.width - 24, 14), 'capeR': (24, 14)}.get(name, (img.width / 2, img.height / 2))
        if parent is None:
            pw, prot = np.array(att, float), rot
        else:
            P = W[parent]; off = (np.array(att, float) - P['piv']) * P['sc']
            pw = P['w'] + R(P['rot']) @ off; prot = P['rot'] + rot
        W[name] = dict(w=pw, rot=prot, sc=sc, img=img, piv=np.array(piv, float), z=z, parent=parent, lrot=rot, tex=tex, ex=ex)
    return W

def kukla_parts(W):
    out = []
    for name, d in W.items():
        p = dict(name=name)
        if d['parent']:
            P = W[d['parent']]; loc = R(-P['rot']) @ (d['w'] - P['w'])
            p.update(parent=d['parent'], x=round(float(loc[0]), 1), y=round(float(loc[1]), 1), rot=round(d['lrot'], 1))
        else:
            p.update(x=round(float(d['w'][0]), 1), y=round(float(d['w'][1]), 1), rot=round(d['rot'], 1))
        w, h = d['img'].size
        p.update(size=[round(w * d['sc'], 1), round(h * d['sc'], 1)], pivot=[round(d['piv'][0] / w, 4), round(d['piv'][1] / h, 4)],
                 z=d['z'], tex='maskot/' + name)
        if d['ex'].get('hide'): p.update(aux=True, hide=True)
        out.append(p)
    return out

def render(W, scale=0.5, bg=(120, 128, 136, 255), only=None):
    # world bounds
    pts = []
    for d in W.values():
        w, h = d['img'].size
        for cx, cy in ((0, 0), (w, 0), (0, h), (w, h)):
            pts.append(d['w'] + R(d['rot']) @ ((np.array([cx, cy]) - d['piv']) * d['sc']))
    pts = np.array(pts); x0, y0 = pts.min(0) - 20; x1, y1 = pts.max(0) + 20
    Wd, Hd = int((x1 - x0) * scale), int((y1 - y0) * scale)
    can = Image.new('RGBA', (Wd, Hd), bg)
    for name, d in sorted(W.items(), key=lambda kv: kv[1]['z']):
        hidden = d['ex'].get('hide')
        if only is not None: hidden = (name in only[1]) if hidden is None or not hidden else (name not in only[0])
        if hidden: continue
        s = d['sc'] * scale; img = d['img']
        im = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
        pv = d['piv'] * s
        # rotate around pivot: expand canvas so pivot is the centre
        pad = int(max(im.size) * 1.5); big = Image.new('RGBA', (2 * pad, 2 * pad), (0, 0, 0, 0))
        big.alpha_composite(im, (int(pad - pv[0]), int(pad - pv[1])))
        big = big.rotate(-d['rot'], resample=Image.BICUBIC, center=(pad, pad))
        wp = (d['w'] - [x0, y0]) * scale
        can.alpha_composite(big, (int(wp[0] - pad), int(wp[1] - pad)) if wp[0] - pad >= 0 and wp[1] - pad >= 0 else (0, 0)) if False else paste(can, big, int(wp[0] - pad), int(wp[1] - pad))
    return can, (x0, y0, x1, y1)

def paste(can, im, x, y):
    # alpha_composite with negative offsets
    sx, sy = max(0, -x), max(0, -y); im = im.crop((sx, sy, im.width, im.height)); x, y = max(0, x), max(0, y)
    im = im.crop((0, 0, min(im.width, can.width - x), min(im.height, can.height - y)))
    if im.width > 0 and im.height > 0: can.alpha_composite(im, (x, y))

if __name__ == '__main__':
    sc = float(sys.argv[1]) if len(sys.argv) > 1 else 0.5
    W = solve(); can, box = render(W, sc)
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'maskot-birlesik.png')
    can.convert('RGB').save(out, quality=85) if out.endswith('.jpg') else can.save(out)
    print(out, can.size, 'world box', [round(v) for v in box])
