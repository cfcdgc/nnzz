"""BG28 genie cut-out puppet: cut parts from art/gen/raw/maskot_parca_v1.png, assemble the rest pose, write
game/assets/art/maskot/*.webp + parcalar.json and art/maskot-birlesik.png. No mesh bending: parts only rotate/slide.
All rig numbers are in sheet pixels of the raw part sheet (1536x1024); textures are written at scale S."""
import json, math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kesim

HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.normpath(os.path.join(HERE, '..'))
GAME = os.path.normpath(os.path.join(ART, '..')); OUTD = os.path.join(GAME, 'game', 'assets', 'art', 'maskot')
S = 0.75

# index in the island list (sorted by row, then x) -> part
IDX = {'head': 0, 'ponytail': 1, 'torso': 2, 'contract': 3, 'armL': 4, 'handL': 5, 'armR': 6, 'lidL': 7, 'handR': 8,
       'lidR': 9, 'tail1': 10, 'tail2': 11, 'tail3': 12, 'mouth_grin': 13, 'mouth_o': 14, 'mouth_laugh': 15}
# name: pivot (sheet px, in the part's own drawing), parent, attach (sheet px in the parent's drawing), rest rot (deg, +cw), z
RIG = {
    'ponytail':  dict(pivot=(645, 48), parent='head', attach=(212, 98), rot=14, z=0),
    'tail3':     dict(pivot=(842, 792), parent='tail2', attach=(684, 985), rot=0, z=1),
    'tail2':     dict(pivot=(622, 774), parent='tail1', attach=(388, 905), rot=0, z=2),
    'tail1':     dict(pivot=(212, 742), parent='torso', attach=(983, 432), rot=0, z=3),
    'contract':  dict(pivot=(1334, 42), parent='handR', attach=(1290, 615), rot=12, z=4),
    'handR':     dict(pivot=(1262, 704), parent='armR', attach=(1078, 518), rot=40, z=5),
    'armR':      dict(pivot=(840, 590), parent='torso', attach=(1132, 292), rot=-52, z=6),
    'handL':     dict(pivot=(722, 627), parent='armL', attach=(118, 627), rot=0, z=7),
    'armL':      dict(pivot=(418, 585), parent='torso', attach=(778, 318), rot=32, z=8),
    'torso':     dict(pivot=(983, 440), parent=None, attach=(0, 0), rot=0, z=9),
    'head':      dict(pivot=(262, 392), parent='torso', attach=(950, 152), rot=0, z=10),
    'lidL':      dict(pivot=(1153, 795), parent='head', attach=(222, 286), rot=0, z=11, aux=True, k=0.48),
    'lidR':      dict(pivot=(1356, 796), parent='head', attach=(306, 279), rot=0, z=11, aux=True, k=0.48),
    'mouth_grin':  dict(pivot=(1068, 926), parent='head', attach=(268, 357), rot=0, z=12, aux=True, k=0.42),
    'mouth_o':     dict(pivot=(1242, 926), parent='head', attach=(268, 357), rot=0, z=12, aux=True, k=0.42),
    'mouth_laugh': dict(pivot=(1420, 927), parent='head', attach=(268, 357), rot=0, z=12, aux=True, k=0.42),
}


def load_parts():
    ps = kesim.islands(Image.open(os.path.join(ART, 'gen', 'raw', 'maskot_parca_v1.png')), big=1200, join=1, attach=60)
    ps = sorted(ps, key=lambda p: (round(p['c'][1] / 330), p['c'][0]))
    assert len(ps) == 16, len(ps)
    out = {}
    for n, i in IDX.items():
        p = ps[i]; img = p['img']; x0, y0 = p['box'][0], p['box'][1]
        r = RIG[n]; px, py = r['pivot'][0] - x0, r['pivot'][1] - y0
        if r.get('flip'):
            img = img.transpose(Image.FLIP_LEFT_RIGHT); px = img.width - 1 - px
        out[n] = dict(img=img, x0=x0, y0=y0, piv=(px, py), flipped=bool(r.get('flip')))
    return out


def local(n, parts, sx, sy):
    """sheet point (in part n's drawing) -> local px relative to the part image (flip aware)."""
    p = parts[n]; lx, ly = sx - p['x0'], sy - p['y0']
    if p['flipped']: lx = p['img'].width - 1 - lx
    return lx, ly


def rot(v, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return (v[0] * c - v[1] * s, v[0] * s + v[1] * c)


def solve(parts, pose=None):
    """world pivot position and world angle for every part (rest pose + optional pose deltas)."""
    pose = pose or {}; W = {}
    def go(n):
        if n in W: return W[n]
        r = RIG[n]; ang = r['rot'] + pose.get(n, 0)
        if r['parent'] is None:
            W[n] = ((0.0, 0.0), ang); return W[n]
        (ppx, ppy), pang = go(r['parent'])
        par = parts[r['parent']]
        ax, ay = local(r['parent'], parts, *r['attach'])
        v = rot((ax - par['piv'][0], ay - par['piv'][1]), pang)
        W[n] = ((ppx + v[0], ppy + v[1]), pang + ang); return W[n]
    for n in RIG: go(n)
    return W


def part_img(parts, n):
    p = parts[n]; k = RIG[n].get('k', 1.0)
    if k != 1.0:
        im = p['img'].resize((round(p['img'].width * k), round(p['img'].height * k)), Image.LANCZOS)
        return im, (p['piv'][0] * k, p['piv'][1] * k)
    return p['img'], p['piv']


def render(parts, pose=None, show_aux=(), scale=1.0, pad=40):
    W = solve(parts, pose)
    items = []
    for n in sorted(RIG, key=lambda n: RIG[n]['z']):
        if RIG[n].get('aux') and n not in show_aux: continue
        im, (px, py) = part_img(parts, n)
        (wx, wy), ang = W[n]
        # rotate around pivot: expand canvas so the pivot stays known
        big = Image.new('RGBA', (im.width * 3, im.height * 3)); big.alpha_composite(im, (im.width, im.height))
        cx, cy = im.width + px, im.height + py
        r = big.rotate(-ang, resample=Image.BICUBIC, center=(cx, cy))
        bb = r.getbbox(); r = r.crop(bb)
        items.append((r, wx - (cx - bb[0]), wy - (cy - bb[1])))
    x0 = min(i[1] for i in items); y0 = min(i[2] for i in items)
    x1 = max(i[1] + i[0].width for i in items); y1 = max(i[2] + i[0].height for i in items)
    can = Image.new('RGBA', (int(x1 - x0) + 2 * pad, int(y1 - y0) + 2 * pad))
    for im, x, y in items: can.alpha_composite(im, (int(round(x - x0 + pad)), int(round(y - y0 + pad))))
    if scale != 1.0: can = can.resize((round(can.width * scale), round(can.height * scale)), Image.LANCZOS)
    return can, (-x0 + pad, -y0 + pad)


def write(parts):
    os.makedirs(OUTD, exist_ok=True)
    W = solve(parts); js = {'scale_from_sheet': S, 'note': 'pivot = normalized point of the texture; x,y = attach point in the parent texture px (from the parent top-left); rot = rest angle deg (+ clockwise); z = draw order (never changes); aux = swap-only overlay (blink / mouth).', 'parts': []}
    for n in sorted(RIG, key=lambda n: RIG[n]['z']):
        im, (px, py) = part_img(parts, n); r = RIG[n]
        t = im.resize((max(1, round(im.width * S)), max(1, round(im.height * S))), Image.LANCZOS)
        t.save(os.path.join(OUTD, n + '.webp'), 'WEBP', quality=92, method=6)
        e = {'name': n, 'file': 'maskot/' + n + '.webp', 'size': [t.width, t.height], 'pivot': [round(px / im.width, 4), round(py / im.height, 4)],
             'parent': r['parent'], 'rot': r['rot'], 'z': r['z']}
        if r['parent']:
            ax, ay = local(r['parent'], parts, *r['attach'])
            k = RIG[r['parent']].get('k', 1.0)
            e['x'] = round(ax * k * S, 1); e['y'] = round(ay * k * S, 1)
        if r.get('aux'): e['aux'] = True
        (wx, wy), ang = W[n]; e['rest_world'] = [round(wx * S, 1), round(wy * S, 1), round(ang, 1)]
        js['parts'].append(e)
    json.dump(js, open(os.path.join(OUTD, 'parcalar.json'), 'w'), indent=1)


if __name__ == '__main__':
    parts = load_parts()
    can, org = render(parts)
    can.save(os.path.join(ART, 'maskot-birlesik.png'))
    write(parts)
    print('assembled', can.size, 'origin', org)
