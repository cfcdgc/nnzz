"""Cut the K2 symbol sheet and lay the symbols on the real game geometry (5-6-6-6-6-5, square cells) for the K2 check.

python art/gen/k2_dizilim.py
  in : art/gen/raw/semboller_v1.png (4x3 transparent sheet)
  out: art/k2/sym/<ID>.png (trimmed), art/k2/semboller.png (sheet on dark glass), art/k2/semboller-tahta.png
       (board 6 columns, cells CELL px, symbols FILL of the cell by long side, + 60 px strip), prints fill stats
"""
import os, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
K2 = os.path.join(ROOT, 'art', 'k2')
os.makedirs(os.path.join(K2, 'sym'), exist_ok=True)
IDS = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H2', 'H1', 'H3', 'W', 'S', 'ROSE']  # 10 J Q K A BELL HARP BROOCH LANTERN WILD BONUS ROSE
NAMES = dict(L1='10', L2='J', L3='Q', L4='K', L5='A', H4='BELL', H2='HARP', H1='BROOCH', H3='LANTERN', W='WILD', S='BONUS', ROSE='ROSE')
GLASS = (20, 26, 34)
CELL, FILL = 80, 0.88

sheet = Image.open(os.path.join(HERE, 'raw', 'semboller_v1.png')).convert('RGBA')
W, H = sheet.size
cw, ch = W // 4, H // 3
syms = {}
for k, sid in enumerate(IDS):
    c, r = k % 4, k // 4
    cell = sheet.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
    a = np.array(cell)[:, :, 3] > 24
    lab, n = ndi.label(ndi.binary_dilation(a, iterations=6))
    if n == 0:
        raise SystemExit('empty cell ' + sid)
    # keep the largest blob (plus anything touching it) so stray sparkles in the cell margin are dropped
    sizes = ndi.sum(a, lab, range(1, n + 1))
    keep = lab == (int(np.argmax(sizes)) + 1)
    arr = np.array(cell)
    arr[:, :, 3] = np.where(keep, arr[:, :, 3], 0)
    im = Image.fromarray(arr)
    im = im.crop(im.getbbox())
    im.save(os.path.join(K2, 'sym', sid + '.png'))
    syms[sid] = im

def fit(im, box):
    s = box / max(im.size)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)

# sheet on dark glass (for the contact sheet)
pv = Image.new('RGBA', (4 * 200, 3 * 200), GLASS + (255,))
for k, sid in enumerate(IDS):
    t = fit(syms[sid], 176)
    pv.alpha_composite(t, ((k % 4) * 200 + (200 - t.width) // 2, (k // 4) * 200 + (200 - t.height) // 2))
pv.convert('RGB').save(os.path.join(K2, 'semboller.png'))

# board: columns 1 and 6 have 5 rows (one cell lower at the top), columns 2-5 have 6 rows; same bottom line
COLS = [
    ['L2', 'H4', 'L5', 'L1', 'L3'],
    ['L4', 'H2', 'L1', 'W', 'L5', 'H1'],
    ['L3', 'L5', 'H3', 'L2', 'H4', 'L4'],
    ['L1', 'H1', 'L4', 'S', 'L2', 'H2'],
    ['L5', 'L2', 'H4', 'L3', 'H3', 'L1'],
    ['H3', 'L3', 'L4', 'S', 'L2'],
]
pad = 24
bw, bh = 6 * CELL + 2 * pad, 6 * CELL + 2 * pad
strip_h = 60 + 30
board = Image.new('RGBA', (max(bw, 11 * 62 + 12), bh + strip_h), (52, 58, 66, 255))
d = ImageDraw.Draw(board)
d.rectangle((pad, pad, pad + 6 * CELL, pad + 6 * CELL), fill=GLASS + (255,))
d.rectangle((pad, pad, pad + CELL, pad + CELL), fill=(52, 58, 66, 255))           # arch shoulder, column 1
d.rectangle((pad + 5 * CELL, pad, pad + 6 * CELL, pad + CELL), fill=(52, 58, 66, 255))  # arch shoulder, column 6
for c in range(1, 6):
    x = pad + c * CELL
    d.line((x, pad + (CELL if c in (1, 5) else 0), x, pad + 6 * CELL), fill=(8, 10, 14, 255), width=2)
fills, cover = [], []
for c, col in enumerate(COLS):
    top = 6 - len(col)
    for r, sid in enumerate(col):
        t = fit(syms[sid], CELL * FILL)
        x0, y0 = pad + c * CELL, pad + (top + r) * CELL
        board.alpha_composite(t, (x0 + (CELL - t.width) // 2, y0 + (CELL - t.height) // 2))
        fills.append(max(t.size) / CELL)
        cover.append(float((np.array(t)[:, :, 3] > 128).sum()) / (CELL * CELL))
# 60 px readability strip: every symbol at 60 px
x = 6
for sid in IDS[:11]:
    t = fit(syms[sid], 60)
    board.alpha_composite(t, (x + (60 - t.width) // 2, bh + 18 + (60 - t.height) // 2))
    x += 62
board.convert('RGB').save(os.path.join(K2, 'semboller-tahta.png'))
st = dict(cell_px=CELL, fill_long_side_pct=round(100 * float(np.mean(fills)), 1),
          cover_pct_mean=round(100 * float(np.mean(cover)), 1), cover_pct_min=round(100 * float(np.min(cover)), 1),
          cells=len(fills), ways=5 * 6 ** 4 * 5)
json.dump(st, open(os.path.join(K2, 'dizilim-olcum.json'), 'w'), indent=1)
print(st)
