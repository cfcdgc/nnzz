# v0.6.0 (1 Dec 2026): the Hellfetch logo (Engine Support: the title "Underdog" is already live on Stake).
# art/gen/raw/logo_hf2.png (painted on chroma green, the old logo as reference) -> game/assets/logo/logo.webp
#   python art/build_logo_hf.py
# Keys the green, keeps every part of the logo (slab + the dangling collar tag), trims, scales to 560 px wide.
# The old logo is kept in qa/v060/logo-underdog.webp.
import os, shutil, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from keylib import key_green

ROOT = os.path.dirname(HERE)
SRC = os.path.join(HERE, 'gen', 'raw', 'logo_hf2.png')
OUT = os.path.join(ROOT, 'game', 'assets', 'logo', 'logo.webp')
OLD = os.path.join(ROOT, 'qa', 'v060', 'logo-underdog.webp')
W = 560

k = key_green(Image.open(SRC))
a = np.asarray(k).copy()
al = a[..., 3] > 40
lab, n = ndi.label(ndi.binary_dilation(al, iterations=4))
area = ndi.sum(al, lab, np.arange(1, n + 1))
keep = [i + 1 for i, s in enumerate(area) if s >= 2000]            # the slab and the tag (+ its chain); specks dropped
m = np.isin(lab, keep)
a[..., 3] = np.where(m, a[..., 3], 0)
print('parts kept', len(keep), 'of', n, 'areas', sorted(int(s) for s in area if s >= 2000))
im = Image.fromarray(a, 'RGBA'); im = im.crop(im.getbbox())
im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
# zero the colour of transparent pixels and bleed edge colour outward (no dark / green fringe when scaled)
b = np.asarray(im).copy(); solid = b[..., 3] > 8
idx = ndi.distance_transform_edt(~solid, return_distances=False, return_indices=True)
b[..., :3] = b[..., :3][idx[0], idx[1]]
im = Image.fromarray(b, 'RGBA')
if not os.path.exists(OLD):
    os.makedirs(os.path.dirname(OLD), exist_ok=True); shutil.copy2(OUT, OLD)
im.save(OUT, 'WEBP', quality=92, method=4, exact=False)
print('wrote', OUT, im.size, os.path.getsize(OUT), 'bytes')
