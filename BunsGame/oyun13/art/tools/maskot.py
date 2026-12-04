"""BG38 hyena cut-out puppet. Parts: art/gen/kes/maskot/*.png (cut by kes.py). The hyena faces LEFT (towards the board).
Rig numbers are in part-image px (after the flip). Writes game/assets/art/maskot/*.webp and the parts of game/assets/maskot.json
(the clips live in art/tools/maskot_klip.json and are merged in). Preview: python maskot.py onizle out.jpg
No mesh bending: parts only rotate/slide. Limbs start UNDER the vest's padded shoulder flaps (z below the torso)."""
import json, math, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.normpath(os.path.join(HERE, '..'))
GAME = os.path.normpath(os.path.join(ART, '..', 'game')); KES = os.path.join(ART, 'gen', 'kes', 'maskot')
OUT = os.path.join(GAME, 'assets', 'art', 'maskot')

# name: src, flip, pivot (own px), parent, attach (parent px), rot (rest deg, + clockwise), z, size k (texture scale), extras
RIG = {
  'tail':   dict(src='tail', pivot=(30, 150), parent='legs', at=(420, 40), rot=-15, z=0, spring=dict(stiffness=60, damping=5, gain=0.9, max=14), dir=-20, ln=220),
  'armB_lo': dict(src='armR_lo', pivot=(42, 86), parent='armB_up', at=(172, 184), rot=70, z=1, arc=[-120, 40]),
  'armB_up': dict(src='armR_up', pivot=(60, 42), parent='torso', at=(388, 128), rot=4, z=2, arc=[-150, 30]),
  'earR':   dict(src='earR', pivot=(70, 186), parent='head', at=(292, 58), rot=18, z=3, spring=dict(stiffness=90, damping=6, gain=1.0, max=12), dir=-90, ln=180),
  'earL':   dict(src='earL', pivot=(96, 186), parent='head', at=(118, 70), rot=-24, z=4, spring=dict(stiffness=90, damping=6, gain=1.0, max=12), dir=-90, ln=180),
  'legs':   dict(src='legs', pivot=(240, 430), parent=None, at=(0, 0), rot=0, z=5),
  'jaw':    dict(src='jaw', pivot=(204, 26), parent='head', at=(236, 258), rot=-6, z=6, arc=[-14, 20]),
  'armF_lo': dict(src='armL_lo', flip=True, pivot=(418, 84), parent='armF_up', at=(42, 160), rot=82, z=7, arc=[-90, 70]),
  'armF_up': dict(src='armL_up', flip=True, pivot=(192, 46), parent='torso', at=(72, 130), rot=-62, z=8, arc=[-110, 60]),
  'torso':  dict(src='torso', pivot=(225, 436), parent='legs', at=(240, 26), rot=0, z=9, arc=[-10, 10]),
  'keys':   dict(src='keys', pivot=(150, 18), parent='torso', at=(352, 416), rot=0, z=10, k=0.42, spring=dict(stiffness=70, damping=4, gain=1.1, max=22), dir=90, ln=300),
  'head':   dict(src='head', pivot=(252, 272), parent='torso', at=(232, 74), rot=0, z=11, arc=[-22, 18]),
  'eyes':   dict(src='eyes', pivot=(167, 61), parent='head', at=(252, 168), rot=0, z=12, k=0.48, aux=True, invis=True),
}
POSES = {}


def load():
    P = {}
    for n, r in RIG.items():
        im = Image.open(os.path.join(KES, r['src'] + '.png')).convert('RGBA')
        if r.get('flip'): im = im.transpose(Image.FLIP_LEFT_RIGHT)
        k = r.get('k', 1.0)
        if k != 1.0: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        P[n] = dict(img=im, piv=(r['pivot'][0] * k, r['pivot'][1] * k))
    return P


def rotv(v, d):
    a = math.radians(d); c, s = math.cos(a), math.sin(a); return (v[0] * c - v[1] * s, v[0] * s + v[1] * c)


def solve(P, pose=None):
    pose = pose or {}; W = {}
    def go(n):
        if n in W: return W[n]
        r = RIG[n]; ang = r['rot'] + pose.get(n, 0)
        if not r['parent']: W[n] = ((0.0, 0.0), ang); return W[n]
        (px, py), pa = go(r['parent']); par = P[r['parent']]; k = RIG[r['parent']].get('k', 1.0)
        v = rotv((r['at'][0] * k - par['piv'][0], r['at'][1] * k - par['piv'][1]), pa)
        W[n] = ((px + v[0], py + v[1]), pa + ang); return W[n]
    for n in RIG: go(n)
    return W


def render(P, pose=None, aux=(), pad=30, marks=False):
    W = solve(P, pose); items = []
    for n in sorted(RIG, key=lambda n: RIG[n]['z']):
        if RIG[n].get('invis') and n not in aux: continue
        im = P[n]['img']; px, py = P[n]['piv']; (wx, wy), ang = W[n]
        big = Image.new('RGBA', (im.width * 3, im.height * 3)); big.alpha_composite(im, (im.width, im.height))
        cx, cy = im.width + px, im.height + py
        rr = big.rotate(-ang, resample=Image.BICUBIC, center=(cx, cy)); bb = rr.getbbox(); rr = rr.crop(bb)
        items.append((rr, wx - (cx - bb[0]), wy - (cy - bb[1]), n, wx, wy))
    x0 = min(i[1] for i in items); y0 = min(i[2] for i in items)
    x1 = max(i[1] + i[0].width for i in items); y1 = max(i[2] + i[0].height for i in items)
    can = Image.new('RGBA', (int(x1 - x0) + 2 * pad, int(y1 - y0) + 2 * pad))
    for im, x, y, *_ in items: can.alpha_composite(im, (int(round(x - x0 + pad)), int(round(y - y0 + pad))))
    if marks:
        from PIL import ImageDraw
        d = ImageDraw.Draw(can)
        for im, x, y, n, wx, wy in items:
            X, Y = wx - x0 + pad, wy - y0 + pad; d.ellipse([X - 5, Y - 5, X + 5, Y + 5], outline=(255, 0, 255), width=2)
    return can, (-x0 + pad, -y0 + pad), (x0, y0, x1, y1)


def parts_json(P):
    """kukla parts: size = texture px (design units), x,y = pivot position relative to the parent's pivot"""
    out = []; W = solve(P)
    # the figure box: rest pose bounds, (0,0) = box centre; root (legs) pivot placed accordingly
    _, _, (x0, y0, x1, y1) = render(P, pad=0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    for n in sorted(RIG, key=lambda n: RIG[n]['z']):
        r = RIG[n]; im = P[n]['img']; px, py = P[n]['piv']
        e = {'name': n}
        if r['parent']:
            e['parent'] = r['parent']; pk = RIG[r['parent']].get('k', 1.0); pp = P[r['parent']]['piv']
            e['x'] = round(r['at'][0] * pk - pp[0], 1); e['y'] = round(r['at'][1] * pk - pp[1], 1)
        else:
            e['x'] = round(-cx, 1); e['y'] = round(-cy, 1)
        if r['rot']: e['rot'] = r['rot']
        e.update({'size': [im.width, im.height], 'pivot': [round(px / im.width, 4), round(py / im.height, 4)], 'z': r['z'], 'tex': n})
        for k in ('arc', 'spring'):
            if k in r: e[k] = r[k]
        if 'dir' in r: e['dir'] = r['dir']; e['len'] = r['ln']
        if r.get('aux'): e['aux'] = True
        if r.get('invis'): e['visible'] = False
        out.append(e)
    pp = P['armF_lo']['piv']; out.append({'name': 'palm', 'parent': 'armF_lo', 'slot': True, 'x': round(60 - pp[0], 1), 'y': round(60 - pp[1], 1), 'z': 7})
    pb = P['armB_lo']['piv']; out.append({'name': 'fist', 'parent': 'armB_lo', 'slot': True, 'x': round(300 - pb[0], 1), 'y': round(85 - pb[1], 1), 'z': 1})
    return out, [round(x1 - x0), round(y1 - y0)], [round(-cx, 1), round(-cy, 1)]


def write():
    P = load(); os.makedirs(OUT, exist_ok=True)
    for n in RIG: P[n]['img'].save(os.path.join(OUT, n + '.webp'), 'WEBP', quality=90, method=6)
    parts, size, base = parts_json(P)
    kp = os.path.join(HERE, 'maskot_klip.json'); K = json.load(open(kp, encoding='utf-8')) if os.path.exists(kp) else {}
    js = {'name': 'hyena', 'size': size, 'base': base, 'fade': 0.16,
          'meta': {'note': 'built by art/tools/maskot.py from art/tools/maskot_klip.json; units = texture px; root = legs (feet at base)'},
          'parts': parts}
    js.update({k: v for k, v in K.items() if not k.endswith('_note')})
    json.dump(js, open(os.path.join(GAME, 'assets', 'maskot.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('maskot.json', size, base, len(parts), 'parts', list(K.keys()))


if __name__ == '__main__':
    if sys.argv[1] == 'yaz': write()
    elif sys.argv[1] == 'onizle':
        P = load(); H = 520
        poses = [({}, (), True)] + [(json.loads(a), ('eyes',) if 'eyes' in a else (), False) for a in sys.argv[3:]]
        pans = []
        for pose, aux, mk in poses:
            c, _, _ = render(P, pose, aux, marks=mk); c = c.resize((round(c.width * H / c.height), H), Image.LANCZOS)
            b = Image.new('RGBA', c.size, (95, 110, 140, 255)); b.alpha_composite(c); pans.append(b.convert('RGB'))
        s = Image.new('RGB', (sum(p.width for p in pans) + 8 * len(pans), H), (20, 20, 20)); x = 0
        for p in pans: s.paste(p, (x, 0)); x += p.width + 8
        s.save(sys.argv[2], quality=82); print(s.size)


def palm(P, pose):
    W = solve(P, pose); (wx, wy), a = W['armF_lo']; px, py = P['armF_lo']['piv']; v = rotv((60 - px, 60 - py), a); return wx + v[0], wy + v[1]


def ik(P, tgt, base=None, ur=(-120, 61), lr=(-100, 101)):
    """rotation DELTAS (from rest) of armF_up / armF_lo that put the palm nearest tgt (rig px); prefers the elbow down"""
    best = None; base = base or {}
    for u in range(ur[0], ur[1], 2):
        for l in range(lr[0], lr[1], 2):
            p = dict(base); p['armF_up'] = u; p['armF_lo'] = l
            x, y = palm(P, p); d = (x - tgt[0]) ** 2 + (y - tgt[1]) ** 2 + 0.5 * (u * u + l * l) * 0.0
            if best is None or d < best[0]: best = (d, u, l, round(x), round(y))
    return best
