"""Cut a transparent sprite sheet into parts by connected components (never by straight lines).
python kes.py <sheet.png> list [--dil N] [--min A]           -> prints numbered components (bbox, area), sorted by rows
python kes.py <sheet.png> save <outdir> name1,name2,... [--dil N] [--min A] [--pad P]
   names map to the listed order; '-' skips a component, 'a+b' style is not supported: use --dil to merge pieces.
Each part keeps only its own component's pixels (a neighbour that reaches into the bbox is masked out).
Alpha below 8 is cleared; RGB under alpha 0 is zeroed."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi

src, cmd = sys.argv[1], sys.argv[2]
args = sys.argv[3:]
def opt(k, d):
    return type(d)(args[args.index(k) + 1]) if k in args else d
dil, amin, pad = opt('--dil', 6), opt('--min', 1500), opt('--pad', 6)
im = Image.open(src).convert('RGBA'); A = np.asarray(im).copy()
al = A[..., 3]
solid = al > 24
grown = ndi.binary_dilation(solid, iterations=dil) if dil else solid
lab, n = ndi.label(grown)
comps = []
for i, sl in enumerate(ndi.find_objects(lab), 1):
    m = (lab[sl] == i) & solid[sl]
    area = int(m.sum())
    if area < amin: continue
    comps.append((sl[0].start, sl[0].stop, sl[1].start, sl[1].stop, area, i))
# sort into rows: by centre y bands, then x
comps.sort(key=lambda c: (c[0] + c[1]) / 2)
rows, cur = [], []
for c in comps:
    cy = (c[0] + c[1]) / 2
    if cur and cy - (cur[0][0] + cur[0][1]) / 2 > (cur[0][1] - cur[0][0]) * 0.5:
        rows.append(cur); cur = []
    cur.append(c)
if cur: rows.append(cur)
order = [c for r in rows for c in sorted(r, key=lambda c: c[2])]
if cmd == 'list':
    for k, (y0, y1, x0, x1, a, i) in enumerate(order):
        print(k, f'x{x0}-{x1} y{y0}-{y1} {x1-x0}x{y1-y0} area {a}')
    sys.exit()
out = args[0]; names = args[1].split(','); os.makedirs(out, exist_ok=True)
H, W = al.shape
for (y0, y1, x0, x1, a, i), nm in zip(order, names):
    if nm == '-': continue
    y0p, y1p, x0p, x1p = max(0, y0 - pad), min(H, y1 + pad), max(0, x0 - pad), min(W, x1 + pad)
    sub = A[y0p:y1p, x0p:x1p].copy()
    keep = ndi.binary_dilation(lab[y0p:y1p, x0p:x1p] == i, iterations=2)
    sub[..., 3] = np.where(keep, sub[..., 3], 0)
    sub[..., 3] = np.where(sub[..., 3] < 8, 0, sub[..., 3])
    sub[sub[..., 3] == 0, :3] = 0
    p = Image.fromarray(sub, 'RGBA'); bb = p.getbbox(); p = p.crop(bb)
    p.save(os.path.join(out, nm + '.png'), optimize=True)
    print(nm, p.size)
