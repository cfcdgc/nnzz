"""Cut a transparent sprite sheet into its connected pieces (alpha islands, slightly dilated so loose strokes stay with their piece).
python kes.py sheet.png --list                       -> prints islands (index, bbox, centre in % of the sheet, area)
python kes.py sheet.png outdir name=x%,y% ...        -> writes outdir/name.png for the island nearest each point (trimmed, 2 px pad)
   name=x%,y%+  merges every island whose centre lies inside the named box x0,y0,x1,y1 (all %): name=box:x0,y0,x1,y1"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
src = sys.argv[1]; im = Image.open(src).convert('RGBA'); A = np.array(im); a = A[:, :, 3] > 24
H, W = a.shape
d = ndimage.binary_dilation(a, iterations=6)
lab, n = ndimage.label(d)
objs = ndimage.find_objects(lab)
isl = []
for i, sl in enumerate(objs):
    m = (lab[sl] == i + 1) & a[sl]; area = int(m.sum())
    if area < 400: continue
    ys, xs = sl; isl.append(dict(i=i + 1, x0=xs.start, y0=ys.start, x1=xs.stop, y1=ys.stop, cx=(xs.start + xs.stop) / 2 / W * 100, cy=(ys.start + ys.stop) / 2 / H * 100, area=area))
if sys.argv[2] == '--list':
    for s in sorted(isl, key=lambda s: (round(s['cy'] / 8), s['cx'])):
        print('%3d  box %4d,%4d - %4d,%4d  centre %5.1f%%,%5.1f%%  area %d' % (s['i'], s['x0'], s['y0'], s['x1'], s['y1'], s['cx'], s['cy'], s['area']))
    sys.exit()
out = sys.argv[2]; os.makedirs(out, exist_ok=True)
for spec in sys.argv[3:]:
    name, p = spec.split('=')
    if p.startswith('box:'):
        x0, y0, x1, y1 = [float(v) for v in p[4:].split(',')]; sel = [s for s in isl if x0 <= s['cx'] <= x1 and y0 <= s['cy'] <= y1]
    else:
        x, y = [float(v.rstrip('%')) for v in p.split(',')]; sel = [min(isl, key=lambda s: (s['cx'] - x) ** 2 + (s['cy'] - y) ** 2)]
    mask = np.zeros_like(a)
    for s in sel: mask |= (lab == s['i'])
    mask &= np.ones_like(a)
    ys, xs = np.where(mask & a); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    crop = A[y0:y1, x0:x1].copy(); crop[:, :, 3] = np.where(mask[y0:y1, x0:x1], crop[:, :, 3], 0)
    o = Image.fromarray(crop); pad = Image.new('RGBA', (o.width + 4, o.height + 4), (0, 0, 0, 0)); pad.paste(o, (2, 2))
    pad.save(os.path.join(out, name + '.png')); print(name, len(sel), 'islands', pad.size)
