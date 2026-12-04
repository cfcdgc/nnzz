"""2 Dec night fix round: small lamp for the bonus intros + painted big-win titles.
   python art/tools/tur2.py  ->  game/assets/art/giris/lamba_kucuk.webp (+ .json: mouth point, lid point, foot y)
                                 game/assets/art/baslik/{big,mega,epic,max}.webp"""
import json
from PIL import Image
import numpy as np
RAW = 'art/gen/raw/'
# ---- small lamp: trim, 640 wide, find the spout mouth (dark hollow at the right end) and the lid knob top
im = Image.open(RAW + 'kucuk_lamba_v1.png').convert('RGBA')
a = np.array(im)[:, :, 3]; ys, xs = np.where(a > 20)
im = im.crop((xs.min() - 4, ys.min() - 4, xs.max() + 5, ys.max() + 5))
k = 640 / im.width; im = im.resize((640, round(im.height * k)), Image.LANCZOS)
A = np.array(im).astype(int); al = A[:, :, 3]; lum = A[:, :, :3].mean(2)
W, H = im.size
# mouth: dark opaque pixels in the right 14% of the lamp that are not the outer ink (enclosed: opaque pixels on both sides)
best = None
xs0 = int(W * 0.86)
pts = [(x, y) for y in range(H) for x in range(xs0, W - 3) if al[y, x] > 200 and lum[y, x] < 70 and al[y, x + 3] > 200 and al[y, max(0, x - 6)] > 200]
# the biggest dark blob = the hollow; its centre
if pts:
    P = np.array(pts); cx, cy = P[:, 0].mean(), P[:, 1].mean()
    hh = P[:, 1].max() - P[:, 1].min(); ww = P[:, 0].max() - P[:, 0].min()
else:
    cx, cy, hh, ww = W - 20, H * 0.3, 30, 15
cols = np.where(al.max(0) > 20)[0]
top = int(np.where(al[:, W // 2 - 60: W // 2 + 60].max(1) > 20)[0].min())
lid_x = int(np.mean(np.where(al[top + 4] > 20)[0]))
foot = int(np.where(al.max(1) > 20)[0].max())
meta_fix = {'mouth': [608, 88], 'mouthH': 28, 'mouthW': 16}  # measured by eye on a 3x crop; the blob search above catches the ink too
im.save('game/assets/art/giris/lamba_kucuk.webp', quality=92, method=6)
meta = {'size': [W, H], 'mouth': [round(cx, 1), round(cy, 1)], 'mouthH': int(hh), 'mouthW': int(ww), 'lid': [lid_x, top], 'foot': foot}
meta.update(meta_fix)
json.dump(meta, open('game/assets/art/giris/lamba_kucuk.json', 'w'))
print('lamp', meta)
# ---- titles: split the four rows on empty row bands
t = Image.open(RAW + 'basliklar_v1.png').convert('RGBA'); ta = np.array(t)[:, :, 3]
rows = ta.max(1) > 20; bands = []; y = 0
while y < len(rows):
    if rows[y]:
        y0 = y
        while y < len(rows) and rows[y]: y += 1
        bands.append((y0, y))
    y += 1
bands = [b for b in bands if b[1] - b[0] > 40]
# merge bands closer than 10 px (a highlight split off a row)
m = []
for b in bands:
    if m and b[0] - m[-1][1] < 10: m[-1] = (m[-1][0], b[1])
    else: m.append(b)
# two rows touching (the smoke curl of MAX): cut the tallest band at its thinnest row near the middle
while len(m) < 4:
    i = max(range(len(m)), key=lambda j: m[j][1] - m[j][0]); y0, y1 = m[i]; prof = (ta[y0:y1] > 20).sum(1)
    lo, hi = int((y1 - y0) * 0.3), int((y1 - y0) * 0.7); c = y0 + lo + int(np.argmin(prof[lo:hi]))
    m[i:i + 1] = [(y0, c), (c, y1)]
print('rows', m)
assert len(m) == 4, m
for ad, (y0, y1) in zip(['big', 'mega', 'epic', 'max'], m):
    r = t.crop((0, y0, t.width, y1)); ra = np.array(r)[:, :, 3]; xs = np.where(ra.max(0) > 20)[0]
    r = r.crop((max(0, xs.min() - 6), 0, min(r.width, xs.max() + 7), r.height))
    k = 900 / r.width if r.width > 900 else 1
    r = r.resize((round(r.width * k), round(r.height * k)), Image.LANCZOS)
    r.save(f'game/assets/art/baslik/{ad}.webp', quality=92, method=6); print(ad, r.size)
