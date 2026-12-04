"""Cut a transparent sprite sheet into its parts by connected components (never by straight lines).
   python kes.py <sheet.png> <outdir> [--min 1500] [--grow 6]          -> outdir/p00.png ... + outdir/_index.jpg (labelled, on grey)
   python kes.py <sheet.png> <outdir> --names a,b,c,...                 -> same, saved as names in reading order (row by row)
   Components smaller than --min pixels join the nearest big one (stray sparkles, crumbs)."""
import sys, os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
a = sys.argv; src, out = a[1], a[2]
opt = lambda k, d: a[a.index(k) + 1] if k in a else d
MIN, GROW = int(opt('--min', 1500)), int(opt('--grow', 6))
names = opt('--names', '')
names = names.split(',') if names else None
im = Image.open(src).convert('RGBA'); A = np.array(im)
alpha = A[:, :, 3]
mask = alpha > 20
grown = nd.binary_dilation(mask, iterations=GROW)
lab, n = nd.label(grown)
sizes = nd.sum(mask, lab, range(1, n + 1))
objs = nd.find_objects(lab)
big = [i for i in range(n) if sizes[i] >= MIN]
# small ones join the nearest big one
cent = {i: nd.center_of_mass(mask, lab, i + 1) for i in range(n)}
owner = {}
for i in range(n):
    if i in big: owner[i] = i; continue
    cy, cx = cent[i]
    owner[i] = min(big, key=lambda j: (cent[j][0] - cy) ** 2 + (cent[j][1] - cx) ** 2)
# reading order: rows by centre y (bands of 1/6 height), then x
H = A.shape[0]
big.sort(key=lambda j: (round(cent[j][0] / (H / 7)), cent[j][1]))
os.makedirs(out, exist_ok=True)
thumbs = []
for k, j in enumerate(big):
    m = np.zeros_like(mask)
    for i in range(n):
        if owner[i] == j: m |= (lab == i + 1)
    m &= mask | (alpha > 0)
    ys, xs = np.where(m)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    part = A[y0:y1, x0:x1].copy(); part[:, :, 3] = np.where(m[y0:y1, x0:x1], part[:, :, 3], 0)
    nm = names[k] if names and k < len(names) else 'p%02d' % k
    Image.fromarray(part).save(os.path.join(out, nm + '.png'))
    thumbs.append((nm, Image.fromarray(part), (x0, y0, x1 - x0, y1 - y0)))
    print(nm, 'box', x0, y0, x1 - x0, y1 - y0, 'px', int(m.sum()))
# index sheet
cw = 200; cols = 6; rows = (len(thumbs) + cols - 1) // cols
sheet = Image.new('RGB', (cols * cw, rows * (cw + 16)), (110, 110, 118))
d = ImageDraw.Draw(sheet)
for k, (nm, p, box) in enumerate(thumbs):
    t = p.copy(); t.thumbnail((cw - 8, cw - 8))
    x, y = (k % cols) * cw, (k // cols) * (cw + 16)
    sheet.paste(t, (x + 4, y + 18), t); d.text((x + 4, y + 2), nm + ' %dx%d' % box[2:], fill=(255, 255, 0))
sheet.save(os.path.join(out, '_index.jpg'), quality=80)
