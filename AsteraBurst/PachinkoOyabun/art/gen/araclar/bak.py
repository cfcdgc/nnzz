"""Contact sheet on a contrast background: python bak.py out.jpg cols cellw [--bg r,g,b] file ..."""
import sys, os
from PIL import Image, ImageDraw
a = sys.argv[1:]; out, cols, cw = a[0], int(a[1]), int(a[2]); files = a[3:]
bgc = (128, 128, 128)
if files and files[0] == '--bg': bgc = tuple(int(v) for v in files[1].split(',')); files = files[2:]
ims = []
for f in files:
    im = Image.open(f).convert('RGBA'); h = max(1, int(im.height * cw / im.width))
    im = im.resize((cw, h), Image.LANCZOS); b = Image.new('RGBA', im.size, bgc + (255,)); b.alpha_composite(im); im = b.convert('RGB')
    d = ImageDraw.Draw(im); lab = os.path.basename(f)[:22]; d.rectangle([0, 0, 7 * len(lab) + 6, 12], fill=(0, 0, 0)); d.text((3, 0), lab, fill=(255, 255, 0))
    ims.append(im)
rows = (len(ims) + cols - 1) // cols; ch = max(i.height for i in ims)
s = Image.new('RGB', (cols * cw, rows * ch), (30, 30, 30))
for k, im in enumerate(ims): s.paste(im, ((k % cols) * cw, (k // cols) * ch))
s.save(out, quality=82); print(out, s.size)
