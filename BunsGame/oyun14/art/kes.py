"""Peacock Limelight art cutting: connected parts of transparent sheets (never straight grid lines).
python art/kes.py list <sheet> [join]   -> components in reading order (box, area)"""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

RAW = 'art/gen/raw/'

def load(name):
    return Image.open(RAW + name + '.png').convert('RGBA')

def comps(im, join=6, min_area=400, thr=30):
    a = np.asarray(im)[..., 3] > thr
    g = ndi.binary_dilation(a, iterations=join) if join else a
    lab, n = ndi.label(g)
    lab = lab * a
    out = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        if sl is None: continue
        m = lab[sl] == i
        area = int(m.sum())
        if area < min_area: continue
        out.append({'id': i, 'box': [sl[1].start, sl[0].start, sl[1].stop, sl[0].stop], 'area': area})
    # reading order: rows by centre y (bands of 1/6 image height), then x
    H = im.size[1]
    out.sort(key=lambda o: (round(((o['box'][1] + o['box'][3]) / 2) / (H / 5)), o['box'][0]))
    return lab, out

def take(im, lab, ids, pad=3):
    m = np.isin(lab, list(ids))
    ys, xs = np.nonzero(m)
    x0, y0 = max(xs.min() - pad, 0), max(ys.min() - pad, 0)
    x1, y1 = min(xs.max() + 1 + pad, m.shape[1]), min(ys.max() + 1 + pad, m.shape[0])
    a = np.asarray(im)[y0:y1, x0:x1].copy()
    keep = ndi.binary_dilation(m[y0:y1, x0:x1], iterations=2)
    a[..., 3] = np.where(keep, a[..., 3], 0)
    return Image.fromarray(a, 'RGBA'), [int(x0), int(y0), int(x1), int(y1)]

if __name__ == '__main__':
    if sys.argv[1] == 'list':
        im = load(sys.argv[2]); j = int(sys.argv[3]) if len(sys.argv) > 3 else 6
        lab, out = comps(im, j)
        for k, o in enumerate(out): print(k, o['box'], o['area'])
