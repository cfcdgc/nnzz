"""logo-kes.py: the PORCELAIN PANIC logo (Tur 4, 2 Dec 2026).
   python tools/logo-kes.py
   art/raw/logo.png (gpt-image-2.6-sunburst, art/prompts/logo.txt; letters checked one by one: P-O-R-C-E-L-A-I-N / P-A-N-I-C)
   -> game/assets/art/ui/logo.webp (intro and loading, 1200 px wide) and logo-k.webp (the stage's corner logo, 520 px wide).
   The broken teacup handle the model drew after the C read as a question mark ("PANIC?"): that one part is taken out by its
   connected component (the largest part right of the C); the small shards stay."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
a = np.array(Image.open(os.path.join(ROOT, 'art', 'raw', 'logo.png')).convert('RGBA'))
lab, n = ndi.label(a[..., 3] > 40)
sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
body = int(np.argmax(sizes)) + 1
# the handle: the biggest part that is not the body and lies right of x = 1300
best, bi = 0, None
for i in range(1, n + 1):
    if i == body: continue
    ys, xs = np.where(lab == i)
    if xs.min() > 1300 and len(xs) > best: best, bi = len(xs), i
if bi:
    grow = ndi.binary_dilation(lab == bi, iterations=3)
    a[..., 3] = np.where(grow, 0, a[..., 3]); print('removed the handle part', best, 'px')
im = Image.fromarray(a); im = im.crop(im.getbbox())
out = os.path.join(ROOT, 'game', 'assets', 'art', 'ui')
for name, w in (('logo', 1200), ('logo-k', 520)):
    p = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    p.save(os.path.join(out, name + '.webp'), 'WEBP', quality=90, alpha_quality=95, method=6); print(name, p.size)
