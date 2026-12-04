"""python tools/tabaka.py <liste.json> <out.jpg>: one small contact sheet; a frame with a crop [x, y, w, h] is cropped first."""
import json, sys
from PIL import Image, ImageDraw
kare = json.load(open(sys.argv[1], encoding='utf8'))
CW, CH = 400, 236
ims = []
for k in kare:
    im = Image.open(k[0]).convert('RGB')
    if len(k) > 2:
        x, y, w, h = k[2]
        im = im.crop((x, y, min(im.width, x + w), min(im.height, y + h)))
    s = min(CW / im.width, CH / im.height)
    im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
    c = Image.new('RGB', (CW, CH + 16), (30, 26, 34)); c.paste(im, ((CW - im.width) // 2, 16))
    d = ImageDraw.Draw(c); d.text((4, 2), k[1], fill=(255, 230, 120)); ims.append(c)
cols = 4; rows = (len(ims) + cols - 1) // cols
out = Image.new('RGB', (cols * CW, rows * (CH + 16)), (20, 18, 24))
for i, im in enumerate(ims):
    out.paste(im, ((i % cols) * CW, (i // cols) * (CH + 16)))
out.save(sys.argv[2], quality=80)
print(sys.argv[2], out.size)
