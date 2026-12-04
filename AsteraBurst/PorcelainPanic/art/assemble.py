"""Code-free bull assembly check (PIL): python assemble.py -> qa/montage-bull.png + qa/rig.json
RIG gives every part's top-left position in BODY pixel space (body top-left = 0,0) and the joint/pivot points in the part's own pixels.
The scene can copy RIG directly: draw order = ORDER, position = pos, rotate a part around its pivot.
"""
import os, json
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
B = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets', 'art', 'bull'))
def L(n): return Image.open(os.path.join(B, n + '.webp')).convert('RGBA')

GROUND = 700  # hoof bottom line in body space
RIG = {
  # part: pos = top-left in body space; pivot = rotation point in part pixels
  'bull-leg-far-hind':   dict(pos=None, cx=255, pivot='top'),
  'bull-leg-far-front':  dict(pos=None, cx=640, pivot='top'),
  'bull-leg-near-hind':  dict(pos=None, cx=185, pivot='top'),
  'bull-leg-near-front': dict(pos=None, cx=575, pivot='top'),
  'bull-tail':           dict(pos=None),
  'bull-body':           dict(pos=[0, 0]),
  'bull-head-determined': dict(pos=[720, -60]),
}
ORDER = ['bull-leg-far-hind', 'bull-leg-far-front', 'bull-tail', 'bull-leg-near-hind', 'bull-leg-near-front', 'bull-body', 'bull-head-determined']
LEG_TOP_HIDDEN = 170   # px of each leg's top end tucked under the body

def build(head='bull-head-determined', pose=None, out=None, guides=False):
    parts = {n: L(n) for n in ORDER if n != 'bull-head-determined'}
    parts[head] = L(head)
    rig = {}
    for n in ORDER:
        nm = head if n == 'bull-head-determined' else n
        im = parts[nm]; r = dict(RIG[n])
        if n.startswith('bull-leg'):
            x = r['cx'] - im.width // 2; y = GROUND - im.height
            r['pos'] = [x, y]; r['pivot'] = [im.width // 2, LEG_TOP_HIDDEN // 2 + 20]  # hip/shoulder: inside the hidden top end
        elif n == 'bull-tail':
            # flipped tail: root at its right end, upper part. Root goes behind the rump.
            r['pos'] = [150 - (im.width - 7), 90]; r['pivot'] = [im.width - 20, 32]
        elif n.startswith('bull-head'):
            # heads are anchored by their bottom-left corner (back of the neck / bell bottom), so taller heads grow upward
            dh = im.height - 493
            r['pos'] = [720, -60 - dh]; r['pivot'] = [60, 260 + dh]   # neck joint (inside the overlap with the body's neck stump)
        else:
            r['pivot'] = [406, 300]
        r['size'] = list(im.size)
        rig[nm] = r
    xs = [r['pos'][0] for r in rig.values()] + [r['pos'][0] + r['size'][0] for r in rig.values()]
    ys = [r['pos'][1] for r in rig.values()] + [r['pos'][1] + r['size'][1] for r in rig.values()]
    ox, oy = -min(xs) + 20, -min(ys) + 20
    W, H = max(xs) + ox + 20, max(ys) + oy + 20
    can = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for nm, r in rig.items():
        can.alpha_composite(parts[nm], (r['pos'][0] + ox, r['pos'][1] + oy))
    if guides:
        d = ImageDraw.Draw(can)
        for nm, r in rig.items():
            px, py = r['pos'][0] + ox + r['pivot'][0], r['pos'][1] + oy + r['pivot'][1]
            d.ellipse([px - 7, py - 7, px + 7, py + 7], outline=(255, 255, 0, 255), width=3)
    return can, rig, (ox, oy)

if __name__ == '__main__':
    os.makedirs(os.path.join(HERE, 'qa'), exist_ok=True)
    tiles = []
    allrig = {}
    for h in ['bull-head-determined', 'bull-head-dazed', 'bull-head-joy', 'bull-head-furious', 'bull-head-steam']:
        can, rig, o = build(h, guides=(h == 'bull-head-determined'))
        allrig[h] = rig[h]
        tiles.append(can)
    allrig.update({k: v for k, v in rig.items() if not k.startswith('bull-head')})
    w = max(t.width for t in tiles); h = max(t.height for t in tiles)
    sheet = Image.new('RGB', (w * 3, h * 2), (70, 190, 130))
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % 3) * w, (i // 3) * h), t)
    # scene-scale preview (as seen at 1280x720: bull ~380 px wide) on a dark tile
    small = tiles[0].resize((tiles[0].width * 380 // tiles[0].width, tiles[0].height * 380 // tiles[0].width), Image.LANCZOS)
    sheet.paste((40, 30, 30), ((2 * w), h, 3 * w, 2 * h)); sheet.paste(small, (2 * w + 20, h + 20), small)
    sheet.save(os.path.join(HERE, 'qa', 'montage-bull.png'))
    sheet.resize((sheet.width // 3, sheet.height // 3), Image.LANCZOS).save(os.path.join(HERE, 'qa', 'montage-bull-small.jpg'), quality=85)
    json.dump(dict(ground_y=GROUND, order=ORDER, parts=allrig, note='pos = top-left in body space (body top-left = 0,0); pivot in part pixels; each head has its own pos (bottom-left anchored)'),
              open(os.path.join(HERE, 'qa', 'rig.json'), 'w'), indent=1)
    print('ok', sheet.size)
