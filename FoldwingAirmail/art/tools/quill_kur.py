"""Assemble Mr. Quill's cut-out parts the way the game does (same numbers as game/assets/quill.json) to check the rest pose.
   python art/tools/quill_kur.py <out.png> [rotHead rotWingL rotWingR]"""
import sys, json, math
from PIL import Image
R = json.load(open('game/assets/quill.json'))
rot = [float(x) for x in sys.argv[2:5]] if len(sys.argv) > 4 else [0, 0, 0]
over = dict(zip(['head', 'wingL', 'wingR'], rot))
W, H = 1400, 1400; O = (700, 1300)
can = Image.new('RGBA', (W, H), (110, 110, 120, 255))
parts = {p['name']: p for p in R['parts']}
def world(p):
    # returns (pivot world x, y, total rot) following parents
    x, y, r = p['x'], p['y'], p.get('rot', 0) + over.get(p['name'], 0)
    if p.get('parent') and p['parent'] in parts:
        px, py, pr = world(parts[p['parent']])
        c, s = math.cos(math.radians(pr)), math.sin(math.radians(pr))
        x, y = px + c * x - s * y, py + s * x + c * y; r += pr
    return x, y, r
for p in sorted(R['parts'], key=lambda q: q['z']):
    if p.get('hide') or p.get('slot'): continue
    im = Image.open('art/kes/quill/' + p['src'] + '.png').convert('RGBA')
    sc = p['size'][0] / im.width; im = im.resize((round(im.width * sc), round(im.height * sc)))
    px, py, r = world(p)
    pvx, pvy = p['pivot'][0] * im.width, p['pivot'][1] * im.height
    big = Image.new('RGBA', (im.width * 3, im.height * 3)); big.paste(im, (im.width, im.height))
    big = big.rotate(-r, center=(im.width + pvx, im.height + pvy), resample=Image.BICUBIC)
    can.alpha_composite(big, (int(O[0] + px - im.width - pvx), int(O[1] + py - im.height - pvy)))
can.save(sys.argv[1])
