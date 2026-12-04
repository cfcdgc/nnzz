"""Feathered Serpent: one neck (3 Dec 2026 audit 2). The painted head (raw/yilan_v1.png -> game/assets/art/yilan/bas.webp) has its
   own green neck stub at the back, under the red crest feathers; the coiled body also rises into the head there, so the head read
   as having two necks, one ending like a pipe. The head's stub is removed (green pixels right of x 0.80 and below y 0.50 of the
   head crop; the red and teal feathers stay); the body now runs into the head under the feathers. No API cost.
   The untouched head is kept as art/gen/raw/yilan_bas_orijinal.webp and is always the input (the script can run again)."""
import os, shutil
from PIL import Image
K = os.path.dirname(__file__)
OUT = os.path.join(K, '..', 'game', 'assets', 'art', 'yilan', 'bas.webp')
SRC = os.path.join(K, 'gen', 'raw', 'yilan_bas_orijinal.webp')
if not os.path.exists(SRC): shutil.copyfile(OUT, SRC)
b = Image.open(SRC).convert('RGBA'); w, h = b.size; px = b.load(); n = 0
for y in range(int(0.5 * h), h):
    for x in range(int(0.80 * w), w):
        r, g, bb, a = px[x, y]
        if a and g > r + 12: px[x, y] = (r, g, bb, 0); n += 1
b.save(OUT, quality=90, method=6)
print('bas.webp', b.size, 'neck stub px removed', n)

# 3 Dec audit 3: the BODY's own top end (a round stub rising from the upper arc, right half of the top 64 design px) still stood
# behind the crest with a flat cut top. It is removed too (soft 8 px edges); the arc's left half runs on under the head's cheek.
GOUT = os.path.join(K, '..', 'game', 'assets', 'art', 'yilan', 'govde.webp')
GSRC = os.path.join(K, 'gen', 'raw', 'yilan_govde_orijinal.webp')
if not os.path.exists(GSRC): shutil.copyfile(GOUT, GSRC)
g = Image.open(GSRC).convert('RGBA'); sc = g.width / 138.7; a = g.split()[3]; pa = a.load()
for y in range(min(g.height, int(72 * sc) + 1)):
    fy = max(0.0, min(1.0, (y / sc - 64) / 8))
    for x in range(g.width):
        fx = max(0.0, min(1.0, (46 - x / sc) / 8))
        pa[x, y] = int(pa[x, y] * max(fx, fy))
g.putalpha(a); g.save(GOUT, quality=90, method=6)
print('govde.webp', g.size, 'top stub removed')
