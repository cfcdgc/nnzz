"""maskot-levha.py: the mascot evidence sheet orkestra/kanit03/AW31-maskot.jpg (fix round 2 Dec 2026 night, DUZELTME §5).
   python tools/maskot-levha.py      (after: node tools/kanit03.js --yalniz maskot)
   Reads qa/kanit/kanit03/maskot/kareler.json (full 1280x720 frames of the real game, one per Medusa state, and her CSS box),
   crops Medusa 1:1 (no scaling) out of each frame: two big panels (idle, react_big) at 1:1 and the other states at 0.62,
   and writes the anatomy count of qa/kanit/anatomi-ozet.txt under them."""
import json, os
from PIL import Image, ImageDraw, ImageFont, ImageStat

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
D = os.path.join(ROOT, 'qa', 'kanit', 'kanit03', 'maskot')
OUT = os.path.join(ROOT, '..', '..', 'orkestra', 'kanit03', 'AW31-maskot.jpg')
j = json.load(open(os.path.join(D, 'kareler.json'), encoding='utf8'))
x, y, w, h = j['kutu']
box = (max(0, int(x) - 30), max(0, int(y) - 12), min(1280, int(x + w) + 14), min(720, int(y + h) + 20))
try:
    font = ImageFont.truetype('arial.ttf', 18)
    small = ImageFont.truetype('arial.ttf', 15)
except Exception:
    font = small = ImageFont.load_default()
kar = j['kar']
buyuk = ['idle', 'react_big']
kucuk = [k for k in kar if k not in buyuk]
bw, bh = box[2] - box[0], box[3] - box[1]
sk = 0.62
sw, sh = int(bw * sk), int(bh * sk)
cols = 4
rows = (len(kucuk) + cols - 1) // cols
metin = open(os.path.join(ROOT, 'qa', 'kanit', 'anatomi-ozet.txt'), encoding='utf8').read().strip().split('\n')
W = max(2 * bw + 30, cols * (sw + 10) + 10)
H = 40 + bh + 34 + rows * (sh + 30) + 20 + 22 * len(metin) + 20
s = Image.new('RGB', (W, H), (24, 22, 30))
dr = ImageDraw.Draw(s)
dr.text((10, 10), 'AW31 Medusa Statuary - Medusa in the game, 1280x720, crops 1:1 (big) and x0.62 (small)', fill=(255, 235, 140), font=font)
for i, k in enumerate(buyuk):
    im = Image.open(kar[k]).convert('RGB').crop(box)
    assert ImageStat.Stat(im.convert('L')).stddev[0] > 6, 'flat panel ' + k
    s.paste(im, (10 + i * (bw + 10), 40))
    dr.text((14 + i * (bw + 10), 40 + bh + 6), k + ' (1:1)', fill=(255, 235, 140), font=font)
y0 = 40 + bh + 34
for i, k in enumerate(kucuk):
    im = Image.open(kar[k]).convert('RGB').crop(box)
    assert ImageStat.Stat(im.convert('L')).stddev[0] > 6, 'flat panel ' + k
    im = im.resize((sw, sh), Image.LANCZOS)
    cx, cy = 10 + (i % cols) * (sw + 10), y0 + (i // cols) * (sh + 30)
    s.paste(im, (cx, cy))
    dr.text((cx + 4, cy + sh + 4), k, fill=(255, 235, 140), font=small)
ty = y0 + rows * (sh + 30) + 10
for line in metin:
    dr.text((10, ty), line, fill=(235, 235, 235), font=small)
    ty += 22
os.makedirs(os.path.dirname(OUT), exist_ok=True)
s.save(OUT, quality=88)
print(OUT, s.size)
