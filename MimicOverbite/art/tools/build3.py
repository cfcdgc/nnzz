# Mimic Overbite (AW21) v0.3.0 art build: the background props sheet (gen/raw/d1.png) -> keyed, cut, named textures.
# Usage: python art/tools/build3.py   (writes art/out/bg/{lantern,bat_body,bat_wingL,bat_wingR}.webp, copies them to game/assets/bg,
#        prints the wing shoulder pivots and the body's shoulder points in texture px as JSON -> art/out/bg/bat.json)
import sys, os, json, shutil
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from keylib import key_green, comps, take, trim

ART = os.path.dirname(HERE)
GAME = os.path.join(os.path.dirname(ART), 'game', 'assets', 'bg')
OUT = os.path.join(ART, 'out', 'bg')

sheet = key_green(Image.open(os.path.join(ART, 'gen', 'raw', 'd1.png')).convert('RGB'))
cs, lab = comps(sheet, min_area=2000, join=6)
cs = sorted(cs[:4], key=lambda c: c['cx'])
names = ['lantern', 'bat_body', 'bat_wingL', 'bat_wingR']
K = {'lantern': 0.42, 'bat_body': 0.36, 'bat_wingL': 0.36, 'bat_wingR': 0.36}   # texture scale (sheet px -> texture px)
info = {}
os.makedirs(OUT, exist_ok=True)
for c, n in zip(cs, names):
    im, box = take(sheet, lab, [c], pad=3)
    k = K[n]
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    a = np.asarray(im)[..., 3] > 60
    h, w = a.shape
    if n == 'bat_wingL':      # the shoulder: the right end of the wing, middle of the opaque pixels there
        xs = np.nonzero(a.any(0))[0]; x1 = xs.max(); band = a[:, max(0, x1 - int(w * 0.07)):x1 + 1]
        ys = np.nonzero(band.any(1))[0]; info[n] = dict(pivot=[round((x1 - w * 0.04) / w, 4), round(float(ys.mean()) / h, 4)])
    elif n == 'bat_wingR':
        xs = np.nonzero(a.any(0))[0]; x0 = xs.min(); band = a[:, x0:x0 + int(w * 0.07) + 1]
        ys = np.nonzero(band.any(1))[0]; info[n] = dict(pivot=[round((x0 + w * 0.04) / w, 4), round(float(ys.mean()) / h, 4)])
    elif n == 'bat_body':     # the shoulder stubs: the left- and rightmost opaque pixels' rows
        cols = np.nonzero(a.any(0))[0]
        yl = np.nonzero(a[:, cols.min():cols.min() + 4].any(1))[0].mean(); yr = np.nonzero(a[:, cols.max() - 3:cols.max() + 1].any(1))[0].mean()
        info[n] = dict(shoulderL=[round(cols.min() / w, 4), round(yl / h, 4)], shoulderR=[round(cols.max() / w, 4), round(yr / h, 4)])
    else:                     # the lantern hangs from the top of its ring
        rows = np.nonzero(a.any(1))[0]; info[n] = dict(pivot=[0.5, round(rows.min() / h, 4)])
    info[n].update(size=[w, h])
    p = os.path.join(OUT, n + '.webp'); im.save(p, 'WEBP', quality=90, method=6)
    os.makedirs(GAME, exist_ok=True); shutil.copy(p, os.path.join(GAME, n + '.webp'))
json.dump(info, open(os.path.join(OUT, 'bat.json'), 'w'), indent=1)
print(json.dumps(info))
