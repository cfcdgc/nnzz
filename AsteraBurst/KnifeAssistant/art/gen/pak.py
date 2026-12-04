"""python pak.py out.jpg maxw rowh file... : packs parts near full size (scale = min(1, rowh/h)) over a magenta/grey checker."""
import sys, os
from PIL import Image, ImageDraw
out, MW, RH = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); ims = []
for f in sys.argv[4:]:
    im = Image.open(f).convert('RGBA'); k = min(1, RH / im.height, (MW - 8) / im.width)
    ims.append((os.path.basename(f), im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS), k))
rows, row, x = [], [], 0
for n, im, k in ims:
    if x + im.width + 6 > MW and row: rows.append(row); row, x = [], 0
    row.append((n, im, k)); x += im.width + 6
rows.append(row); Hh = sum(max(i.height for _, i, _ in r) + 16 for r in rows)
pg = Image.new('RGBA', (MW, Hh), (40, 40, 44, 255)); d = ImageDraw.Draw(pg)
for y in range(0, Hh, 32):
    for xx in range(0, MW, 32):
        if (xx // 32 + y // 32) % 2: d.rectangle([xx, y, xx + 31, y + 31], fill=(190, 0, 190, 255))
y = 0
for r in rows:
    x = 0
    for n, im, k in r:
        pg.alpha_composite(im, (x, y + 14)); d.rectangle([x, y, x + 7 * len(n) + 40, y + 13], fill=(0, 0, 0, 255)); d.text((x + 2, y + 1), '%s %.2f' % (n, k), fill=(255, 255, 0, 255)); x += im.width + 6
    y += max(i.height for _, i, _ in r) + 16
pg.convert('RGB').save(out, quality=88); print(out, pg.size)
