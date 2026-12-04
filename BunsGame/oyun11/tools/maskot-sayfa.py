"""maskot-sayfa.py: orkestra/kanit03/BG32-maskot.jpg from the visual-gate run (tools/kanit03.js --yalniz kirpim --w 1920 --h 990):
   the King at full size (1:1 crops of 06-poz-<state>.jpg around the King and his ring, idle included), each with its anatomy count from qa/kanit/anatomi.json.
   python tools/maskot-sayfa.py"""
import json, os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
K = os.path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit03', os.environ.get('KIRPIM', 'BG32-kirpim-v2'), '1920x990', 'kirp')
A = json.load(open(os.path.join(ROOT, 'qa', 'kanit', 'anatomi.json'), encoding='utf8'))
KUTU = json.load(open(os.path.join(K, 'kutular.json'), encoding='utf8'))
try:
    font = ImageFont.truetype('arial.ttf', 17); fb = ImageFont.truetype('arialbd.ttf', 19)
except Exception:
    font = fb = ImageFont.load_default()
ims = []
for ad in A['sira']:
    f = os.path.join(K, '..', '06-poz-' + ad + '.jpg')
    if not os.path.exists(f):
        continue
    x0, y0, x1, y1 = KUTU['kral']                    # the idle King box (+14 px) from kutular.json; wider left for the ring
    im = Image.open(f).convert('RGB').crop((int(x0 - 110), int(max(0, y0 - 60)), int(x1 + 30), int(y1 + 30))); s = A['durum'][ad]
    sat = [ad, 'arms %d  hands %d  feet %d' % (s['kol'], s['el'], s['ayak']), 'heads %d  headwear: %s' % (s['bas'], s['baslik']),
           'hanging: %s' % s['asilma'], 'floating parts: %d' % s['kopuk']]
    c = Image.new('RGB', (max(im.width, 330), im.height + 22 * len(sat) + 10), (18, 18, 18)); c.paste(im, (0, 0))
    d = ImageDraw.Draw(c)
    for i, t in enumerate(sat):
        d.text((6, im.height + 6 + 22 * i), t, fill=(255, 235, 140) if i else (140, 230, 255), font=fb if not i else font)
    ims.append(c)
cols = 4; rows = (len(ims) + cols - 1) // cols; cw = max(i.width for i in ims); ch = max(i.height for i in ims)
out = Image.new('RGB', (cols * cw + (cols - 1) * 8, rows * ch + (rows - 1) * 8 + 40), (40, 40, 40))
ImageDraw.Draw(out).text((10, 10), 'BG32 Rat Knotwork - the King at full size (1920x990, 1:1), anatomy counted by eye: ' + A['ozet'], fill=(255, 255, 255), font=fb)
for k, im in enumerate(ims):
    out.paste(im, ((k % cols) * (cw + 8), 40 + (k // cols) * (ch + 8)))
dst = os.path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit03', 'BG32-maskot.jpg')
out.save(dst, quality=88); print(dst, out.size, len(ims))
