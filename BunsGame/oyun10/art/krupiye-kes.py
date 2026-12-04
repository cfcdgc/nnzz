"""krupiye-kes.py: the painted dealer of the bonus scenes (audit 2, 2 Dec 2026 night; chef: paint the figure in one piece with all
   eight arms from the body, THEN cut it). python art/krupiye-kes.py (from the game folder)
   - krupiye_river.png  -> giris/krupiye_river.webp (one piece: nothing of him moves on its own, the whole figure breathes)
   - krupiye_stacked.png -> giris/krupiye_stacked.webp (one piece; he stretches and squashes from his feet for the slam)
   Nothing is cut out of the figures: no limb moves on its own, so there is no joint to hide. Points (texture px of the saved
   size: ground line, card fan, fist) -> giris/krupiye.json."""
import json, os
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw')
OUT = os.path.join(HERE, '..', 'game', 'assets', 'art', 'giris')
H = 900                                              # saved height (the figure is at most ~560 px tall on screen)


def kutu(im, pad=6):
    a = np.array(im)[:, :, 3]; ys, xs = np.where(a > 8)
    return (max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad + 1), min(im.height, ys.max() + pad + 1))


meta = {}
# ---- River: one piece
im = Image.open(os.path.join(RAW, 'krupiye_river.png')).convert('RGBA'); b = kutu(im); im = im.crop(b)
k = H / im.height; im = im.resize((round(im.width * k), H), Image.LANCZOS); im.save(os.path.join(OUT, 'krupiye_river.webp'), quality=90, method=6)
a = np.array(im).astype(int); R, G, B, A = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
kart = (R > 140) & (G < 70) & (B < 80) & (A > 200); kart[:, : im.width // 2] = False; kart[im.height // 3:, :] = False   # the red card backs, top right
ys, xs = np.where(kart)
zemin = int(np.where(A.max(1) > 100)[0].max())
meta['river'] = {'boy': list(im.size), 'zemin': zemin, 'kart': [int(xs.mean()), int(ys.mean())], 'tepe': int(np.where(A.max(1) > 100)[0].min())}
print('river', im.size, meta['river'])

# ---- Stacked: one piece as well. (A cut at the scalloped hem was tried: leaning the upper body on it showed the leg roots and a
#      flat skin patch at the hem corners, so the slam is a stretch and squash of the whole figure from its feet instead.)
im = Image.open(os.path.join(RAW, 'krupiye_stacked.png')).convert('RGBA'); arr = np.array(im)
YUMRUK = (75, 705)                                    # the fist's lowest point (raw px, read from a gridded crop)
b = kutu(im); s = H / (b[3] - b[1])
im.crop(b).resize((round((b[2] - b[0]) * s), H), Image.LANCZOS).save(os.path.join(OUT, 'krupiye_stacked.webp'), quality=90, method=6)
T = lambda p: [round(float((p[0] - b[0]) * s), 1), round(float((p[1] - b[1]) * s), 1)]
A2 = arr[..., 3]
zemin = float((int(np.where(A2.max(1) > 100)[0].max()) - b[1]) * s)
meta['stacked'] = {'boy': [round((b[2] - b[0]) * s), H], 'zemin': round(zemin, 1), 'yumruk': T(YUMRUK), 'tepe': round(float((int(np.where(A2.max(1) > 100)[0].min()) - b[1]) * s), 1)}
print('stacked', meta['stacked'])
json.dump(meta, open(os.path.join(OUT, 'krupiye.json'), 'w'), indent=1)
