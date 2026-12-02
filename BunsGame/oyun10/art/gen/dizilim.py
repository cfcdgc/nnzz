"""K2 layout by code: background + 9-sliced table frame + cut symbols + mascot + logo -> art/k2/k2-dizilim.png.
Also writes art/k2/semboller-tahta.png (board at real size + 60 px strip) and art/k2/semboller.png (symbol sheet on felt).
Usage: python art/gen/dizilim.py   (run from the game folder)"""
import json
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

RAW = 'art/gen/raw/'
OUT = 'art/k2/'
W, H = 1280, 720
CELL, COLS, ROWS = 100, 7, 5
IX0 = (W - CELL * COLS) // 2          # interior left  (290)
IY0 = 44                              # interior top is placed after the top rail is known
SIDE = 40                             # wanted side rail thickness in px


def bbox(mask):
    ys, xs = np.nonzero(mask)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


# ---------- frame: find outer box and felt opening in the raw sheet ----------
fr = Image.open(RAW + 'cerceve_v1.png').convert('RGBA')
a = np.asarray(fr).astype(float)
ox0, oy0, ox1, oy1 = bbox(a[..., 3] > 40)
v = a[..., :3].max(-1)
cy, cx = (oy0 + oy1) // 2, (ox0 + ox1) // 2
dark = (v < 45) & (a[..., 3] > 200)
lab, _ = ndi.label(dark)
def edge(line, start, step):
    i = start
    while 0 < i < len(line) - 4 and not all(line[i + step * j] > 60 for j in range(3)):
        i += step
    return i


ix0, ix1 = edge(v[cy], cx, -1) + 1, edge(v[cy], cx, 1)
iy0, iy1 = edge(v[:, cx], cy, -1) + 1, edge(v[:, cx], cy, 1)
PAD = 4                                # stay inside the felt so no rail shading leaks into the playing field
ix0, iy0, ix1, iy1 = ix0 + PAD, iy0 + PAD, ix1 - PAD, iy1 - PAD
print('raw felt', ix0, iy0, ix1, iy1, 'outer', ox0, oy0, ox1, oy1)
# raw rows: top rail | felt | bottom rail | apron (apron starts where the centre column turns to dark wood below the rail)
col = v[:, cx]
ry = iy1 + 40
while ry < oy1 - 5 and not (col[ry] < 90 and col[ry + 4] < 90):
    ry += 1
APRON_Y = ry
TL, TT, TR, TB, TA = 40, 46, 40, 36, 28          # target px: left, top, right, bottom rail, apron
tl, tt, tr, tb = TL, TT, TR, TB + TA
iw, ih = CELL * COLS, CELL * ROWS
fw, fh = tl + iw + tr, tt + ih + tb
FX0 = IX0 - tl
FY0 = 18                               # frame top edge
IY0 = FY0 + tt


def slice_grid(src, xs_s, ys_s, xs_d, ys_d):
    out = Image.new('RGBA', (xs_d[-1], ys_d[-1]))
    for r in range(len(ys_s) - 1):
        for c in range(len(xs_s) - 1):
            sw, sh = xs_s[c + 1] - xs_s[c], ys_s[r + 1] - ys_s[r]
            dw, dh = xs_d[c + 1] - xs_d[c], ys_d[r + 1] - ys_d[r]
            if min(sw, sh, dw, dh) <= 0:
                continue
            piece = src.crop((xs_s[c], ys_s[r], xs_s[c + 1], ys_s[r + 1])).resize((dw, dh), Image.LANCZOS)
            out.paste(piece, (xs_d[c], ys_d[r]))
    return out


frame = slice_grid(fr, [ox0, ix0, ix1, ox1], [oy0, iy0, iy1, APRON_Y, oy1],
                   [0, TL, TL + iw, fw], [0, TT, TT + ih, TT + ih + TB, fh])

# ---------- symbols: connected components of the transparent sheet ----------
sy = Image.open(RAW + 'sym_v1.png').convert('RGBA')
sa = np.asarray(sy)[..., 3] > 24
sa = ndi.binary_dilation(sa, iterations=6)
lab, n = ndi.label(sa)
sizes = ndi.sum(sa, lab, range(1, n + 1))
keep = sorted(range(1, n + 1), key=lambda i: -sizes[i - 1])[:12]
boxes = []
for i in keep:
    x0, y0, x1, y1 = bbox(lab == i)
    boxes.append((x0, y0, x1, y1, i))
cw, ch = sy.width / 4, sy.height / 3
boxes.sort(key=lambda b: (int(((b[1] + b[3]) / 2) // ch), (b[0] + b[2]) / 2))
NAMES = ['clam', 'chips', 'pistol', 'cash', 'A', 'K', 'Q', 'J', '10', 'WILD', 'BONUS', 'back']
syms = {}
for name, (x0, y0, x1, y1, i) in zip(NAMES, boxes):
    m = Image.fromarray(((lab[y0:y1, x0:x1] == i) * 255).astype('uint8'))
    piece = sy.crop((x0, y0, x1, y1))
    al = np.minimum(np.asarray(piece)[..., 3], np.asarray(m))
    piece.putalpha(Image.fromarray(al))
    syms[name] = piece
FELT_GAIN = 1.4
FILL = 0.93                            # alpha box long side ~91% -> measured long side >= 84%


def fit(im, box):
    s = box * FILL / max(im.size)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)


GRID = [
    ['K', 'chips', '10', 'Q', 'clam', 'A', 'J'],
    ['J', 'A', 'pistol', 'K', 'WILD', '10', 'Q'],
    ['clam', 'Q', '10', 'BONUS', 'A', 'chips', 'K'],
    ['10', 'K', 'cash', 'clam', 'Q', 'J', 'A'],
    ['Q', 'pistol', 'A', '10', 'cash', 'BONUS', 'J'],
]


def board_layer():
    """Felt interior + reel dividers + symbols, as an RGBA layer of the full screen."""
    L = Image.new('RGBA', (W, H))
    felt = frame.crop((tl, tt, tl + iw, tt + ih))
    fa = np.asarray(felt).astype(float)
    fa[..., :3] = np.clip(fa[..., :3] * FELT_GAIN, 0, 255)   # felt V ~26 -> ~36 (reference board floor 21-38/255)
    felt = Image.fromarray(fa.astype('uint8'))
    L.paste(felt, (IX0, IY0))
    d = ImageDraw.Draw(L)
    for c in range(1, COLS):
        x = IX0 + c * CELL
        d.line([(x, IY0 + 6), (x, IY0 + ih - 6)], fill=(214, 168, 74, 70), width=2)
    for r, row in enumerate(GRID):
        for c, name in enumerate(row):
            p = fit(syms[name], CELL)
            L.alpha_composite(p, (IX0 + c * CELL + (CELL - p.width) // 2, IY0 + r * CELL + (CELL - p.height) // 2))
    return L


# ---------- compose ----------
bg = Image.open(RAW + 'arka_v1.png').convert('RGBA').resize((W, H), Image.LANCZOS)
bg = bg.filter(ImageFilter.GaussianBlur(float(os.environ.get('BLUR', '3'))))   # 53/55 reference backgrounds are soft; board stays the sharpest thing
scr = bg.copy()
# mascot straddles the top-right corner: in front of the rail and the wall, behind the felt and symbols
ms = Image.open(RAW + 'maskot_v1.png').convert('RGBA')
mb = bbox(np.asarray(ms)[..., 3] > 24)
ms = ms.crop(mb)
import os
MS = float(os.environ.get('MS', '0.53'))
ms = ms.resize((round(ms.width * MS), round(ms.height * MS)), Image.LANCZOS)
MX, MY = int(os.environ.get('MX', '1088')), int(os.environ.get('MY', '-6'))
BEHIND = os.environ.get('BEHIND', '0') == '1'                      # mascot centre x, top y
if BEHIND:
    scr.alpha_composite(ms, (MX - ms.width // 2, MY))
    scr.alpha_composite(frame, (FX0, FY0))
else:
    scr.alpha_composite(frame, (FX0, FY0))
    scr.alpha_composite(ms, (MX - ms.width // 2, MY))
scr.alpha_composite(board_layer())
lg = Image.open(RAW + 'logo_v1.png').convert('RGBA')
lg = lg.crop(bbox(np.asarray(lg)[..., 3] > 24))
LW = round(W * 0.20)
lg = lg.resize((LW, round(lg.height * LW / lg.width)), Image.LANCZOS)
scr.alpha_composite(lg, (16, 12))
scr.convert('RGB').save(OUT + os.environ.get('OUTNAME', 'k2-dizilim.png'))

# measurement boxes for bizim-fark-olcum.py
lay = {'outer': [FX0, FY0, FX0 + fw, FY0 + fh], 'interior': [IX0, IY0, IX0 + iw, IY0 + ih], 'cols': COLS, 'rows': ROWS,
       'cell': CELL, 'rails_px': {'left': tl, 'top': tt, 'right': tr, 'bottom_with_apron': tb},
       'mascot_box': [MX - ms.width // 2, MY, MX + ms.width // 2, MY + ms.height], 'logo_w': LW}
# symbol fill = long side of the visible symbol / cell (alpha bbox)
fills = {}
for name, im in syms.items():
    p = fit(im, CELL)
    x0, y0, x1, y1 = bbox(np.asarray(p)[..., 3] > 24)
    fills[name] = round(max(x1 - x0, y1 - y0) / CELL * 100, 1)
lay['fill_pct'] = fills
json.dump(lay, open(OUT + 'dizilim.json', 'w'), indent=1)

# ---------- semboller-tahta.png: real size board crop + 60 px strip ----------
full = scr.convert('RGB')
crop = full.crop((FX0 - 10, max(0, FY0 - 10), FX0 + fw + 10, min(H, FY0 + fh + 4)))
strip_names = NAMES[:11]
strip = Image.new('RGB', (len(strip_names) * 64 + 8, 72), (30, 10, 16))
for i, nm in enumerate(strip_names):
    p = fit(syms[nm], 60)
    tmp = Image.new('RGBA', (60, 60), (30, 10, 16, 255)); tmp.alpha_composite(p, ((60 - p.width) // 2, (60 - p.height) // 2))
    strip.paste(tmp.convert('RGB'), (8 + i * 64, 6))
sheet = Image.new('RGB', (max(crop.width, strip.width), crop.height + strip.height + 10), (20, 20, 20))
sheet.paste(crop, (0, 0)); sheet.paste(strip, (0, crop.height + 10))
sheet.save(OUT + 'semboller-tahta.png')

# ---------- semboller.png: every symbol on the felt colour, 4 x 3, labelled ----------
S = 220
sh = Image.new('RGB', (4 * S, 3 * S + 3 * 22), (30, 10, 16))
d = ImageDraw.Draw(sh)
for i, nm in enumerate(NAMES):
    r, c = divmod(i, 4)
    p = fit(syms[nm], S)
    tile = Image.new('RGBA', (S, S), (30, 10, 16, 255)); tile.alpha_composite(p, ((S - p.width) // 2, (S - p.height) // 2))
    sh.paste(tile.convert('RGB'), (c * S, r * (S + 22)))
    d.text((c * S + 6, r * (S + 22) + S + 4), nm, fill=(255, 230, 160))
sh.save(OUT + 'semboller.png')
# individual cut symbols for later stages
import os
os.makedirs('art/gen/kesik', exist_ok=True)
for nm, im in syms.items():
    im.save(f'art/gen/kesik/sym_{nm}.png')
print(json.dumps(lay))
