"""Crops the jaguar out of anatomy frames: python anatomi_kirp.py spec.json out.jpg
spec: [[painted.png, tinted.png, {x,y,w,h}, label], ...]; each row = painted | tinted, scaled x2; also writes <frame>-kirp.png"""
import sys, json
from PIL import Image, ImageDraw
spec = json.load(open(sys.argv[1], encoding='utf8'))
rows = []
for a, b, k, lab in spec:
    m = 24
    box = (max(0, int(k['x'] - m)), max(0, int(k['y'] - m)), min(1280, int(k['x'] + k['w'] + m)), min(720, int(k['y'] + k['h'] + m)))
    ia, ib = Image.open(a).convert('RGB').crop(box), Image.open(b).convert('RGB').crop(box)
    s = 2
    ia, ib = ia.resize((ia.width * s, ia.height * s), Image.LANCZOS), ib.resize((ib.width * s, ib.height * s), Image.LANCZOS)
    ia.save(a.replace('.png', '-kirp.png'))
    row = Image.new('RGB', (ia.width * 2 + 8, ia.height + 22), (30, 30, 30))
    row.paste(ia, (0, 22)); row.paste(ib, (ia.width + 8, 22))
    ImageDraw.Draw(row).text((4, 4), lab, fill=(255, 255, 0))
    rows.append(row)
W = max(r.width for r in rows)
cols = 2
cw = W
rh = max(r.height for r in rows)
n = len(rows)
sheet = Image.new('RGB', (cols * cw, ((n + cols - 1) // cols) * rh), (20, 20, 20))
for i, r in enumerate(rows):
    sheet.paste(r, ((i % cols) * cw, (i // cols) * rh))
# keep the sheet reasonably small
if sheet.width > 1800:
    f = 1800 / sheet.width
    sheet = sheet.resize((1800, int(sheet.height * f)), Image.LANCZOS)
sheet.save(sys.argv[2], quality=80)
print(sys.argv[2], sheet.size, n, 'frames')
