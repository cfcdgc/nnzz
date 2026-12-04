"""Contact sheet: python sheet.py out.jpg cols cellw file1 file2 ...  (labels = parent folder / file name)"""
import sys, os
from PIL import Image, ImageDraw
out, cols, cw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
files = sys.argv[4:]
ims = []
for f in files:
    im = Image.open(f).convert('RGB')
    im = im.resize((cw, int(im.height * cw / im.width)))
    d = ImageDraw.Draw(im)
    lab = os.path.basename(os.path.dirname(f))[-28:] + '/' + os.path.basename(f)[:14]
    d.rectangle([0, 0, 7 * len(lab) + 6, 13], fill=(0, 0, 0))
    d.text((3, 1), lab, fill=(255, 255, 0))
    ims.append(im)
rows = (len(ims) + cols - 1) // cols
rh = [max(i.height for i in ims[r * cols:(r + 1) * cols]) for r in range(rows)]      # each row as tall as its tallest frame
s = Image.new('RGB', (cols * cw, sum(rh)), (40, 40, 40))
for k, im in enumerate(ims):
    s.paste(im, ((k % cols) * cw, sum(rh[:k // cols])))
s.save(out, quality=84)
print(out, s.size)
