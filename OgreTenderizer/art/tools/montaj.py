"""Flat still of the rail group from rig files written by `node game/anim/uret-maskot.js --montaj <f.json> [crop] [clip@t]`.
   python art/tools/montaj.py <out.jpg> <rig1.json> [<rig2.json> ...]   -> the stills side by side (one contact sheet)"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ART = os.path.join(ROOT, 'game', 'assets', 'art')
_cache = {}


def tex(name):
    if name not in _cache:
        _cache[name] = Image.open(os.path.join(ART, name + '.webp')).convert('RGBA')
    return _cache[name]


def still(rig_file):
    rig = json.load(open(rig_file))
    s = rig.get('scale', 1.0)
    x0, y0, x1, y1 = rig['crop']
    W, H = int((x1 - x0) * s), int((y1 - y0) * s)
    cv = Image.new('RGBA', (W, H), (60, 66, 90, 255))
    for it in rig['items']:
        if it.get('alpha', 1) <= 0.01:
            continue
        img = tex(it['tex'])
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
    d = ImageDraw.Draw(cv)
    d.text((6, 4), os.path.basename(rig_file), fill=(255, 255, 255, 255))
    return cv.convert('RGB')


if __name__ == '__main__':
    out, files = sys.argv[1], sys.argv[2:]
    ims = [still(f) for f in files]
    S = Image.new('RGB', (sum(i.width for i in ims), max(i.height for i in ims)), (20, 20, 20))
    x = 0
    for i in ims:
        S.paste(i, (x, 0)); x += i.width
    S.save(out, quality=86)
    print(out, S.size)
