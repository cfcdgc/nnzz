"""Cut the K2 symbol sheet (5x3 slots, 13 symbols) into single transparent symbols by alpha islands.
K2 draft cut for measuring; the game cut (Asama B) may redo it. Writes art/k2/sembol/<name>.png."""
import os, numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.normpath(os.path.join(HERE, '..', '..'))
src = os.path.join(ART, 'gen', 'raw', 'sembol_v1.png'); out = os.path.join(ART, 'k2', 'sembol')
os.makedirs(out, exist_ok=True)
NAMES = [['collar', 'record', 'chandelier', 'gramophone', 'tub'],
         ['wild', 'bonus', 'seized', 'A', 'K'],
         ['Q', 'J', '10', None, None]]
im = Image.open(src).convert('RGBA'); A = np.asarray(im); a = A[..., 3] > 24
H, W = a.shape; sw, sh = W / 5, H / 3
lab, n = ndi.label(ndi.binary_dilation(a, iterations=2))
cm = ndi.center_of_mass(a, lab, range(1, n + 1)); sizes = ndi.sum(a, lab, range(1, n + 1))
for r in range(3):
    for c in range(5):
        nm = NAMES[r][c]
        if not nm: continue
        ids = [i + 1 for i in range(n) if sizes[i] > 20 and int(cm[i][1] // sw) == c and int(cm[i][0] // sh) == r]
        big = max(ids, key=lambda i: sizes[i - 1]); ys, xs = np.where(lab == big)
        bx0, bx1, by0, by1 = xs.min() - 25, xs.max() + 25, ys.min() - 25, ys.max() + 25
        ids = [i for i in ids if i == big or (bx0 <= cm[i - 1][1] <= bx1 and by0 <= cm[i - 1][0] <= by1)]  # drop stray specks
        m = np.isin(lab, ids) & a
        ys, xs = np.where(m)
        y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
        sub = A[y0:y1 + 1, x0:x1 + 1].copy()
        sub[..., 3] = np.where(ndi.binary_dilation(m, iterations=2)[y0:y1 + 1, x0:x1 + 1], sub[..., 3], 0)
        Image.fromarray(sub).save(os.path.join(out, nm + '.png')); print(nm, x1 - x0 + 1, y1 - y0 + 1, 'touches slot edge' if (x0 <= c * sw + 1 or x1 >= (c + 1) * sw - 2 or y0 <= r * sh + 1 or y1 >= (r + 1) * sh - 2) else '')
