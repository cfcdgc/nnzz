"""Contact sheet on a flat mid-grey background (alpha kept): python art/onizle.py out.jpg cols cellw file1 file2 ..."""
import sys, os
from PIL import Image, ImageDraw
out, cols, cw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
ims = []
for f in sys.argv[4:]:
    im = Image.open(f).convert('RGBA')
    im = im.resize((cw, max(1, int(im.height * cw / im.width))), Image.LANCZOS)
    bg = Image.new('RGBA', im.size, (120, 128, 136, 255)); bg.alpha_composite(im); im = bg.convert('RGB')
    d = ImageDraw.Draw(im); lab = os.path.basename(f)[:30]
    d.rectangle([0, 0, 7 * len(lab) + 6, 13], fill=(0, 0, 0)); d.text((3, 1), lab, fill=(255, 255, 0))
    ims.append(im)
rows = (len(ims) + cols - 1) // cols; ch = max(i.height for i in ims)
s = Image.new('RGB', (cols * cw, rows * ch), (40, 40, 40))
for k, im in enumerate(ims): s.paste(im, ((k % cols) * cw, (k // cols) * ch))
s.save(out, quality=82); print(out, s.size)
