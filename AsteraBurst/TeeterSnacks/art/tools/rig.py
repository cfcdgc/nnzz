"""Compose the girl from her parts (rest pose) for a check picture. Rig numbers live in RIG (torso pixel frame)."""
import json, os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out')
# name: (pivot in part px, position of the pivot in the torso frame, z, scale)
RIG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rig.json')))
def neck(n):
    from numpy import array, where
    a = array(Image.open(os.path.join(OUT, n + '.png')))[..., 3] > 40; H = a.shape[0]; xs = where(a[H - 8])[0]; return (xs.min() + xs.max()) / 2
def compose(poses=None, head='head_calm'):
    canvas = Image.new('RGBA', (900, 1300), (0, 0, 0, 0)); OX, OY = 240, 330
    items = []
    for n, r in RIG.items():
        tex = head if n == 'head' else n
        im = Image.open(os.path.join(OUT, tex + '.png')); s = r.get('s', 1)
        px, py = r['pivot']
        if n == 'head': px = neck(tex) + (r['pivot'][0] - neck('head_calm'))
        rot = (poses or {}).get(n, 0)
        im2 = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
        # rotate about the pivot
        big = Image.new('RGBA', (im2.width * 3, im2.height * 3), (0, 0, 0, 0)); cx, cy = im2.width * 1.5, im2.height * 1.5
        big.paste(im2, (int(cx - px * s), int(cy - py * s)))
        big = big.rotate(-rot, center=(cx, cy), resample=Image.BICUBIC)
        items.append((r['z'], big, (int(OX + r['at'][0] - cx), int(OY + r['at'][1] - cy))))
    for z, im, pos in sorted(items, key=lambda t: t[0]): canvas.alpha_composite(im, pos)
    return canvas
if __name__ == '__main__':
    out = Image.new('RGBA', (2700, 1300), (90, 140, 160, 255))
    out.alpha_composite(compose(), (0, 0))
    out.alpha_composite(compose({'legR': -70, 'armL': 20, 'armR': -15, 'head': -6}, 'head_wince'), (900, 0))
    out.alpha_composite(compose({'armR': -160, 'armL': 25, 'legL': 6, 'head': 5}, 'head_joy'), (1800, 0))
    out.convert('RGB').resize((1350, 650)).save(sys.argv[1] if len(sys.argv) > 1 else 'rig.jpg', quality=85)
