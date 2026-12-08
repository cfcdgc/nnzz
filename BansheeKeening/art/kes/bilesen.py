"""List connected components (alpha) of transparent sheets: bbox, area, centroid. Usage: python bilesen.py raw.png [minArea]"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage
im = np.array(Image.open(sys.argv[1]).convert('RGBA'))
mn = int(sys.argv[2]) if len(sys.argv) > 2 else 3000
a = im[..., 3] > 20
lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=6))
objs = ndimage.find_objects(lab)
out = []
for i, sl in enumerate(objs):
    area = int((lab[sl] == i + 1).sum())
    if area < mn: continue
    y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
    out.append((y0, x0, x1, y1, area))
out.sort(key=lambda t: (round(t[0] / 120), t[1]))
for k, (y0, x0, x1, y1, area) in enumerate(out):
    print(k, 'x', x0, x1, 'y', y0, y1, 'w', x1 - x0, 'h', y1 - y0, 'area', area)
