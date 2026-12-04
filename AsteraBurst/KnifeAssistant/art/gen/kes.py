"""Cut a transparent parts sheet into pieces by connected alpha components (not by grid lines: kurallar, Sweet Seal dersi).
python kes.py list <sheet.png>                      -> prints components (index, bbox, area) in reading order
python kes.py cut <sheet.png> <outdir> name1 name2 ... -> writes each component (masked to itself, 6 px pad) as <name>.png
   name '-' skips a component. Components are found on alpha > 24 after a small dilation (merge=5) so sparkles/specks that
   belong to a piece stay with it; tiny islands (< min area) are dropped.
Also usable as a module: comps(rgba_array) -> list of (label_mask, bbox)."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi

def comps(a, thr=24, merge=5, min_area=1500, row_tol=0.35):
    al = a[..., 3] > thr
    grown = ndi.binary_dilation(al, iterations=merge) if merge else al
    lab, n = ndi.label(grown)
    out = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        m = (lab[sl] == i) & al[sl]
        if m.sum() < min_area: continue
        y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
        out.append((i, (x0, y0, x1, y1), int(m.sum()), lab))
    # reading order: group into rows by vertical centre overlap
    out.sort(key=lambda c: (c[1][1] + c[1][3]) / 2)
    rows = []
    for c in out:
        cy = (c[1][1] + c[1][3]) / 2
        if rows and abs(cy - rows[-1][0]) < row_tol * max(1, (c[1][3] - c[1][1])):
            rows[-1][1].append(c)
        else:
            rows.append([cy, [c]])
    res = []
    for _, r in rows: res += sorted(r, key=lambda c: c[1][0])
    return res

def cut(a, c, pad=6):
    i, (x0, y0, x1, y1), _, lab = c
    H, W = a.shape[:2]
    X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)
    piece = a[Y0:Y1, X0:X1].copy()
    keep = lab[Y0:Y1, X0:X1] == i
    piece[..., 3] = np.where(keep, piece[..., 3], 0)
    return piece

if __name__ == '__main__':
    mode, src = sys.argv[1], sys.argv[2]
    a = np.asarray(Image.open(src).convert('RGBA')).copy()
    cs = comps(a)
    if mode == 'list':
        for k, c in enumerate(cs): print(k, c[1], c[2])
    else:
        od = sys.argv[3]; names = sys.argv[4:]; os.makedirs(od, exist_ok=True)
        if len(names) != len(cs): print('WARNING: %d names for %d components' % (len(names), len(cs)))
        for c, nm in zip(cs, names):
            if nm == '-': continue
            p = cut(a, c); Image.fromarray(p).save(os.path.join(od, nm + '.png'), optimize=True)
            print(nm, p.shape[1], 'x', p.shape[0])
