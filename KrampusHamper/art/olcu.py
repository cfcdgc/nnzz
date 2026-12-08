"""Measuring sheet: parts on grey with a 50 px grid and labels (source px). python art/olcu.py out.jpg scale sheet/name ..."""
import sys, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
out, sc = sys.argv[1], float(sys.argv[2]); names = sys.argv[3:]
tiles = []
for n in names:
    im = Image.open(os.path.join(HERE, 'cut', n + '.png')).convert('RGBA')
    W, H = int(im.width * sc), int(im.height * sc)
    t = Image.new('RGBA', (W + 30, H + 30), (120, 124, 130, 255)); t.alpha_composite(im.resize((W, H)), (30, 30)); d = ImageDraw.Draw(t)
    for x in range(0, im.width + 1, 50):
        d.line([(30 + x * sc, 30), (30 + x * sc, H + 30)], fill=(255, 255, 0, 90) if x % 100 else (255, 60, 60, 160), width=1)
        if x % 100 == 0: d.text((30 + x * sc + 1, 2), str(x), fill=(255, 255, 255), font_size=11)
    for y in range(0, im.height + 1, 50):
        d.line([(30, 30 + y * sc), (W + 30, 30 + y * sc)], fill=(255, 255, 0, 90) if y % 100 else (255, 60, 60, 160), width=1)
        if y % 100 == 0: d.text((1, 30 + y * sc + 1), str(y), fill=(255, 255, 255), font_size=11)
    d.text((34, 14), n.split('/')[-1], fill=(0, 255, 255), font_size=13)
    tiles.append(t)
# shelf pack, width 1400
Wm = 1400; x = y = rh = 0; pos = []
for t in tiles:
    if x + t.width > Wm: x = 0; y += rh + 6; rh = 0
    pos.append((x, y)); x += t.width + 6; rh = max(rh, t.height)
can = Image.new('RGB', (Wm, y + rh), (30, 30, 30))
for t, p in zip(tiles, pos): can.paste(t.convert('RGB'), p)
can.save(out, quality=82); print(can.size)
