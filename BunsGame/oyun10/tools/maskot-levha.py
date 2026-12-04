"""maskot-levha.py: orkestra/kanit03/BG30-maskot.jpg from the full-size frames of tools/kanit03.js (--yalniz maskot).
   python tools/maskot-levha.py   (from the game folder; the count text comes from qa/kanit/anatomi-ozet.txt, written by hand
   after looking at the frames: one line per state)
   Two big panels at full size (1:1 crops of the 1280x720 frame: idle and react_big), then the other states and the line arm
   at half size, then the anatomy count."""
import json, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'qa', 'kanit', 'kanit03', 'maskot')
OUT = os.path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit03', 'BG30-maskot.jpg')
k = json.load(open(os.path.join(D, 'kareler.json'), encoding='utf8'))
crop = [int(v) for v in k['crop']]
kar = k['kar']
try:
    F = ImageFont.truetype('arial.ttf', 17); FB = ImageFont.truetype('arialbd.ttf', 18)
except Exception:
    F = FB = ImageFont.load_default()
big = [Image.open(kar[n]).convert('RGB').crop(crop) for n in ('idle', 'react_big')]
small_names = ['react_small', 'bonus', 'sad', 'multiplier', 'hatKolu']
small = [Image.open(kar[n]).convert('RGB').crop(crop) for n in small_names]
sw = (big[0].width * 2 + 8 - 8 * (len(small) - 1)) // len(small)
small = [im.resize((sw, round(im.height * sw / im.width))) for im in small]
txt = open(os.path.join(ROOT, 'qa', 'kanit', 'anatomi-ozet.txt'), encoding='utf8').read().strip().splitlines()
W = big[0].width * 2 + 8
H = big[0].height + 8 + small[0].height + 26 + 24 * len(txt) + 16
S = Image.new('RGB', (W, H), (22, 22, 22))
d = ImageDraw.Draw(S)
for i, im in enumerate(big):
    S.paste(im, (i * (im.width + 8), 0))
    d.rectangle([i * (im.width + 8), 0, i * (im.width + 8) + 200, 24], fill=(0, 0, 0)); d.text((i * (im.width + 8) + 6, 3), ('idle' if i == 0 else 'react_big') + ' · full size 1:1', fill=(255, 235, 140), font=FB)
y = big[0].height + 8
for i, im in enumerate(small):
    S.paste(im, (i * (sw + 8), y)); d.text((i * (sw + 8) + 4, y + im.height + 3), small_names[i] + ' (1:2)', fill=(255, 235, 140), font=F)
y += small[0].height + 26
for line in txt:
    d.text((8, y), line, fill=(235, 235, 235), font=F); y += 24
os.makedirs(os.path.dirname(OUT), exist_ok=True)
S.save(OUT, quality=86)
print('wrote', OUT, S.size)
