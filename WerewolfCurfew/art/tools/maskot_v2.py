"""AW27 werewolf v2 (2 Dec 2026 night, owner: "three-armed, glued-together creature"): the body and BOTH arms are cut from ONE
parts sheet (art/gen/raw/m5_parcalar.png) that was painted from ONE whole figure (art/gen/raw/m4_tam.png). The head parts stay
(m1_bas: head, jaw, ears, cap, pompom, eye, lid, ruff).

  python art/tools/maskot_v2.py kes      -> game/assets/art/maskot/{torso,armR,handR,handR_open,armL,handL}.webp + maskot/v2.json
  python art/tools/maskot_v2.py montaj <rig.json> <out.png>   -> a still of the flat rig written by `node game/anim/uret-maskot.js --montaj`

Cuts follow the connected parts of the sheet (never a straight line). Every joint point below is in sheet px, read off the
sheet (art/out/m5/grid): the wrist ruff of each arm takes the wrist root of its hand, each arm's rounded shoulder lies over the
torso's shoulder, the head's neck sits on the torso's neck column under the ruff. K = design px per sheet px.
"""
import json, math, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(ROOT, 'art', 'gen', 'raw')
OUT = os.path.join(ROOT, 'game', 'assets', 'art', 'maskot')
ART = os.path.join(ROOT, 'game', 'assets', 'art')
K = 0.5          # design px per sheet px (the torso is 310 design px wide)
TEX = 1.5        # texture px per design px (as every texture of the game)

# part: the sheet component it is cut from (any point inside it), its pivot and its other joints, all in sheet px
PARTS = {
    'torso':      {'at': (300, 600),  'pivot': (300, 962), 'joints': {'neck': (300, 190), 'shoulderR': (100, 300), 'shoulderL': (548, 306)}},
    'armR':       {'at': (760, 300),  'pivot': (812, 118), 'joints': {'wrist': (732, 418)}},
    'handR':      {'at': (1050, 250), 'pivot': (1046, 392), 'joints': {}},
    'handR_open': {'at': (1330, 300), 'pivot': (1338, 398), 'joints': {}},
    'armL':       {'at': (850, 750),  'pivot': (806, 590), 'joints': {'wrist': (742, 842)}},
    'handL':      {'at': (1250, 750), 'pivot': (1290, 872), 'joints': {}},
}


def kes():
    im = Image.open(os.path.join(RAW, 'm5_parcalar.png')).convert('RGBA')
    a = np.asarray(im)
    mask = a[..., 3] > 30
    lab, n = nd.label(nd.binary_dilation(mask, iterations=3))
    info = {'source': 'art/gen/raw/m5_parcalar.png', 'K': K, 'tex': TEX, 'parts': {}}
    for name, p in PARTS.items():
        i = lab[p['at'][1], p['at'][0]]
        assert i, name + ': no component at ' + str(p['at'])
        sl = nd.find_objects(lab)[i - 1]
        y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
        keep = (lab[y0:y1, x0:x1] == i)
        crop = a[y0:y1, x0:x1].copy()
        crop[..., 3] = np.where(keep, crop[..., 3], 0)
        part = Image.fromarray(crop, 'RGBA')
        w, h = x1 - x0, y1 - y0
        tw, th = max(1, round(w * K * TEX)), max(1, round(h * K * TEX))
        part.resize((tw, th), Image.LANCZOS).save(os.path.join(OUT, name + '.webp'), quality=92, method=6)
        px, py = p['pivot']
        info['parts'][name] = {
            'size': [round(w * K, 1), round(h * K, 1)],
            'pivot': [round((px - x0) / w, 4), round((py - y0) / h, 4)],
            # joints in design px from the part's pivot, unrotated
            'joints': {j: [round((x - px) * K, 1), round((y - py) * K, 1)] for j, (x, y) in p['joints'].items()},
            'sheet_box': [int(x0), int(y0), int(x1), int(y1)],
        }
        print(name, info['parts'][name]['size'], info['parts'][name]['pivot'], info['parts'][name]['joints'])
    with open(os.path.join(OUT, 'v2.json'), 'w') as f:
        json.dump(info, f, indent=1)


def montaj(rig_file, out):
    """rig: { crop: [x0, y0, x1, y1] (door-group px), scale, items: [{ tex, size, pivot, x, y, rot, alpha }] in draw order }"""
    rig = json.load(open(rig_file))
    s = rig.get('scale', 1.0)
    x0, y0, x1, y1 = rig['crop']
    W, H = int((x1 - x0) * s), int((y1 - y0) * s)
    cv = Image.new('RGBA', (W, H), (60, 66, 90, 255))
    for it in rig['items']:
        if it.get('alpha', 1) <= 0.01:
            continue
        img = Image.open(os.path.join(ART, it['tex'] + '.webp')).convert('RGBA')
        w, h = it['size'][0] * s, it['size'][1] * s
        r = img.resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS)
        if it.get('alpha', 1) < 1:
            al = np.asarray(r).copy(); al[..., 3] = (al[..., 3] * it['alpha']).astype(np.uint8); r = Image.fromarray(al, 'RGBA')
        px, py = it['pivot'][0] * r.width, it['pivot'][1] * r.height
        R = int(math.hypot(r.width, r.height)) + 4
        big = Image.new('RGBA', (2 * R, 2 * R), (0, 0, 0, 0))
        big.alpha_composite(r, (int(round(R - px)), int(round(R - py))))
        big = big.rotate(-it.get('rot', 0), resample=Image.BICUBIC, center=(R, R))
        wx, wy = (it['x'] - x0) * s, (it['y'] - y0) * s
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        layer.paste(big, (int(round(wx - R)), int(round(wy - R))), big)
        cv.alpha_composite(layer)
    cv.convert('RGB').save(out, quality=90)
    print(out, cv.size)


if __name__ == '__main__':
    if sys.argv[1] == 'kes':
        kes()
    elif sys.argv[1] == 'montaj':
        montaj(sys.argv[2], sys.argv[3])
