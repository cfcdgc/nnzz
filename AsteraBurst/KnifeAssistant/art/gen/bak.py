"""python bak.py out.jpg width file...  : contact sheet, transparent shown over grey/magenta checker, labels."""
import sys, os
from PIL import Image, ImageDraw
out, W = sys.argv[1], int(sys.argv[2]); fs = sys.argv[3:]
ims = []
for f in fs:
    im = Image.open(f).convert('RGBA'); w = W; h = int(im.height * w / im.width)
    im = im.resize((w, h), Image.LANCZOS)
    bg = Image.new('RGBA', (w, h), (70, 70, 70, 255)); d = ImageDraw.Draw(bg)
    for y in range(0, h, 24):
        for x in range(0, w, 24):
            if (x // 24 + y // 24) % 2: d.rectangle([x, y, x + 23, y + 23], fill=(150, 40, 150, 255))
    bg.alpha_composite(im); d = ImageDraw.Draw(bg); lab = os.path.basename(f)[:40] + ' %dx%d' % Image.open(f).size
    d.rectangle([0, 0, 7 * len(lab) + 6, 13], fill=(0, 0, 0)); d.text((3, 1), lab, fill=(255, 255, 0)); ims.append(bg.convert('RGB'))
cols = max(1, 1600 // W); rows = (len(ims) + cols - 1) // cols; rh = [max(i.height for i in ims[r*cols:(r+1)*cols]) for r in range(rows)]
s = Image.new('RGB', (cols * W, sum(rh)), (30, 30, 30)); y = 0
for r in range(rows):
    for c, im in enumerate(ims[r*cols:(r+1)*cols]): s.paste(im, (c * W, y))
    y += rh[r]
s.save(out, quality=82); print(out, s.size)
