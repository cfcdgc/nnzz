"""Contact sheet on a mid-tone background (transparent parts visible): python tabaka.py out.jpg cols cellw [--bg r,g,b] files..."""
import sys, os
from PIL import Image, ImageDraw
a = sys.argv[1:]; out, cols, cw = a[0], int(a[1]), int(a[2]); a = a[3:]
bg = (120, 150, 130)
if a and a[0] == '--bg': bg = tuple(int(x) for x in a[1].split(',')); a = a[2:]
ims = []
for f in a:
    im = Image.open(f).convert('RGBA'); im = im.resize((cw, max(1, int(im.height * cw / im.width))), Image.LANCZOS)
    b = Image.new('RGBA', im.size, bg + (255,)); b.alpha_composite(im); im = b.convert('RGB')
    d = ImageDraw.Draw(im); lab = os.path.basename(f)[:24]; d.rectangle([0, 0, 7 * len(lab) + 6, 13], fill=(0, 0, 0)); d.text((3, 1), lab, fill=(255, 255, 0))
    ims.append(im)
rows = (len(ims) + cols - 1) // cols; ch = max(i.height for i in ims)
s = Image.new('RGB', (cols * cw, rows * ch), (40, 40, 40))
for k, im in enumerate(ims): s.paste(im, ((k % cols) * cw, (k // cols) * ch))
s.save(out, quality=82)
