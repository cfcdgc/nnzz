"""Nesne sayfalarini bagli parcalara gore keser (duz sutun cizgisiyle degil).
python art/gen/kes.py  ->  art/parca/<sayfa>_NN.png + art/parca/liste.txt (kutu, alan)
Parcalar soldan saga, yukaridan asagiya (satir ~= ust kenar / 120 px) numaralanir.
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'parca')
os.makedirs(OUT, exist_ok=True)
lines = []
for sayfa in ('nesne_bebek', 'nesne_casus'):
    im = Image.open(os.path.join(HERE, 'raw', sayfa + '.png')).convert('RGBA')
    a = np.asarray(im)
    # cekirdek: opak govde (parilti haric) etiketlenir; yari saydam parilti en yakin cekirdege verilir
    core = ndi.binary_dilation(a[..., 3] > 150, iterations=2)
    lab0, n = ndi.label(core)
    _, (iy, ix) = ndi.distance_transform_edt(lab0 == 0, return_indices=True)
    lab = np.where(a[..., 3] > 8, lab0[iy, ix], 0)
    boxes = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        area = int((lab[sl] == i).sum())
        if area < 1500:
            continue
        boxes.append((sl, i, area))
    boxes.sort(key=lambda b: (b[0][0].start // 120, b[0][1].start))
    for k, (sl, i, area) in enumerate(boxes):
        sub = a[sl].copy()
        sub[..., 3] = np.where(lab[sl] == i, sub[..., 3], 0)
        f = f'{sayfa}_{k:02d}.png'
        Image.fromarray(sub).save(os.path.join(OUT, f))
        lines.append(f'{f}\tx{sl[1].start}-{sl[1].stop}\ty{sl[0].start}-{sl[0].stop}\talan {area}')
open(os.path.join(OUT, 'liste.txt'), 'w', encoding='utf8').write('\n'.join(lines) + '\n')
print('\n'.join(lines))
