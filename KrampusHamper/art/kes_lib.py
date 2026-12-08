"""Cut helpers for BG32 art: alpha connected components (grouped by a small dilation), trimmed crops. Never slices a neighbour."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

def comps(path, thr=24, grow=6, min_area=400):
    im = Image.open(path).convert('RGBA'); a = np.array(im)[:, :, 3]
    m = a > thr
    g = ndi.binary_dilation(m, iterations=grow) if grow else m
    lab, n = ndi.label(g)
    out = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        if sl is None: continue
        own = (lab[sl] == i) & m[sl]
        area = int(own.sum())
        if area < min_area: continue
        y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
        out.append(dict(id=i, box=(x0, y0, x1, y1), area=area))
    return im, lab, out

def crop(im, lab, ids, box, pad=4):
    """Crop box from im keeping only pixels of the labelled components ids (neighbours never leak in)."""
    x0, y0, x1, y1 = box
    a = np.array(im)
    keep = np.isin(lab, ids)
    a = a.copy(); a[:, :, 3] = np.where(keep, a[:, :, 3], 0)
    W, H = im.size
    x0, y0, x1, y1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)
    return Image.fromarray(a[y0:y1, x0:x1])

def trim(img, pad=2):
    a = np.array(img)[:, :, 3]; ys, xs = np.nonzero(a > 8)
    if not len(xs): return img
    return img.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), min(img.width, xs.max() + 1 + pad), min(img.height, ys.max() + 1 + pad)))
