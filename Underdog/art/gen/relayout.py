# Re-lays the generated K2 frame so the board ends at 84% (bar zone free). No new pixels are generated:
# the frame is extended by mirroring its own edges, softened, then scaled uniformly. python relayout.py raw/k2b.png out.jpg
import sys
import numpy as np
from PIL import Image, ImageFilter
src = Image.open(sys.argv[1]).convert('RGB')
W, H = src.size                      # 1536 x 864
k = W / 1280.0
S = 0.885                            # uniform scale that moves the board bottom from ~95.5% to ~84.5%
EW, EH = int(round(W / S)), int(round(H / S))
px, py = (EW - W) // 2, EH - H       # side pad, bottom pad (source pixels)
ext = Image.new('RGB', (EW, EH))
ext.paste(src, (px, 0))
a = np.asarray(src)
# right pad: mirror of the right edge
ext.paste(Image.fromarray(a[:, W - px:][:, ::-1]), (px + W, 0))
# left pad: mirror of the left edge below the logo; beside the logo use a mirrored sample of the right edge (plain cavern wall)
logo_bottom = int(215 * k)
left = a[:, :px][:, ::-1].copy()
sx = int(1088 * k)                   # plain lava-lit wall right of the hound, no chain or pillar
wall = a[:, sx:sx + px][:, ::-1].astype(float)
fz = int(70 * k)                     # vertical cross-fade between the two fills
wgt = np.clip((logo_bottom - np.arange(H)) / fz, 0, 1)[:, None, None]
left = (wall * wgt + left * (1 - wgt)).astype(np.uint8)
lf = Image.fromarray(left)
ext.paste(lf, (0, 0))
# bottom pad: mirror of the bottom rows; under the board use the mirrored floor band only (rows below the board frame)
e = np.asarray(ext).copy()
band0 = int(694 * k)                 # first source row that is pure floor across the whole width
bh = H - band0
mirror = e[H - py:H][::-1]
tile = np.concatenate([e[band0:H][::-1], e[band0:H]] * (py // (2 * bh) + 1), axis=0)[:py]
bx0, bx1 = px + int(190 * k), px + int(1095 * k)
m = np.zeros((py, EW, 1), float); f = int(40 * k)
m[:, bx0:bx1] = 1
for i in range(f):
    m[:, bx0 - f + i] = i / f; m[:, bx1 + f - i - 1] = i / f
e[H:] = (tile * m + mirror * (1 - m)).astype(np.uint8)
ext = Image.fromarray(e)
# soften the added areas progressively (they sit under/behind the bet bar and at the far edges)
soft = ext.filter(ImageFilter.GaussianBlur(4 * k))
softer = ext.filter(ImageFilter.GaussianBlur(11 * k))
mask = np.zeros((EH, EW), float)
ys = np.arange(EH)[:, None]; xs = np.arange(EW)[None, :]
mask = np.maximum(mask, np.clip((ys - H) / (py * 0.7), 0, 1))
out = Image.composite(soft, ext, Image.fromarray((mask * 255).astype(np.uint8)))
side = np.maximum(np.clip((px - xs) / (px * 0.6), 0, 1), np.clip((xs - (px + W)) / (px * 0.6), 0, 1)) * np.ones((EH, 1))
out = Image.composite(softer, out, Image.fromarray((side * 255).astype(np.uint8)))
out.resize((1280, 720), Image.LANCZOS).save(sys.argv[2], quality=92)
print('saved', sys.argv[2], 'pad', px, py, 'ext', EW, EH)
