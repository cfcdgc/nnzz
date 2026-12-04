#!/usr/bin/env python
"""Contact sheet for the chief's proof frames (tools/kanit02.js):
     python tools/kare-birlestir.py spec.json
   spec: { "out": path, "w": W, "h": H, "items": [ { "file", "crop": [x0,y0,x1,y1] | null, "scale": k, "at": [x,y], "label": text | null } ] }"""
import json, sys
from PIL import Image, ImageDraw, ImageFont

spec = json.load(open(sys.argv[1], encoding='utf8'))
sheet = Image.new('RGB', (spec['w'], spec['h']), (18, 22, 16))
d = ImageDraw.Draw(sheet)
for it in spec['items']:
    im = Image.open(it['file']).convert('RGB')
    if it.get('crop'):
        im = im.crop(tuple(it['crop']))
    k = it.get('scale', 1)
    if k != 1:
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    sheet.paste(im, tuple(it['at']))
    if it.get('label'):
        x, y = it['at']
        f = ImageFont.load_default(size=it['boyut']) if it.get('boyut') else None   # optional bigger label (kanit03 anatomy lines)
        h = (it.get('boyut') or 11) + 4
        d.rectangle([x, y, x + d.textlength(it['label'], font=f) + 8, y + h], fill=(0, 0, 0))
        d.text((x + 4, y + 2), it['label'], fill=(255, 220, 90), font=f)
sheet.save(spec['out'], quality=86)
