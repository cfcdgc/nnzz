"""python tools/film-sheet.py out.jpg cols cellw x0,y0,x1,y1 ms frame0 frame1 ... : crops every frame, labels it with its time"""
import sys
from PIL import Image, ImageDraw
out, cols, cw, box, ms = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), [int(v) for v in sys.argv[4].split(',')], int(sys.argv[5])
ims = []
for i, f in enumerate(sys.argv[6:]):
    im = Image.open(f).convert('RGB').crop(box)
    im = im.resize((cw, round(im.height * cw / im.width)))
    d = ImageDraw.Draw(im); lab = '%d ms' % (i * ms)
    d.rectangle([0, 0, 7 * len(lab) + 6, 13], fill=(0, 0, 0)); d.text((3, 1), lab, fill=(255, 255, 0))
    ims.append(im)
rows = (len(ims) + cols - 1) // cols
s = Image.new('RGB', (cols * cw, rows * ims[0].height), (30, 30, 30))
for k, im in enumerate(ims): s.paste(im, ((k % cols) * cw, (k // cols) * im.height))
s.save(out, quality=82); print(out, s.size)
