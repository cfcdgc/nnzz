#!/usr/bin/env python
"""Contact sheet for the v0.2.0 proof frames (tools/kanit02.js):
     python tools/kare-birlestir.py spec.json
   spec: { "out": path, "w": W, "h": H, "bg": [r,g,b], "items": [ { "file", "crop": [x0,y0,x1,y1] | null, "scale": k,
           "at": [x,y], "label": text | null } ], "olcum": [ { "file", "box": [x0,y0,x1,y1], "ad" } ] }
   "olcum" prints the mean luminance (0..255, Rec.709) of each box: the floor band check of the bonus card."""
import json, sys
from PIL import Image, ImageDraw

spec = json.load(open(sys.argv[1], encoding='utf8'))
W = Image.new('RGB', (spec['w'], spec['h']), tuple(spec.get('bg', [20, 18, 26])))
d = ImageDraw.Draw(W)
for it in spec['items']:
    im = Image.open(it['file']).convert('RGB')
    if it.get('crop'):
        im = im.crop(tuple(it['crop']))
    k = it.get('scale', 1)
    if k != 1:
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS if k < 1 else Image.NEAREST)
    W.paste(im, tuple(it['at']))
    if it.get('label'):
        x, y = it['at']
        tw = d.textlength(it['label'])
        d.rectangle([x, y, x + tw + 8, y + 15], fill=(0, 0, 0))
        d.text((x + 4, y + 2), it['label'], fill=(255, 230, 80))
# text blocks (kanit03: the anatomy count written on the sheet): { "at": [x, y], "satirlar": [text, ...] }
for m in spec.get('metin', []):
    x, y = m['at']
    for i, line in enumerate(m['satirlar']):
        d.text((x, y + i * 18), line, fill=(255, 240, 160) if i == 0 else (235, 235, 235))
W.save(spec['out'], quality=88)
out = {}
for m in spec.get('olcum', []):
    im = Image.open(m['file']).convert('RGB').crop(tuple(m['box']))
    px = list(im.getdata())
    out[m['ad']] = round(sum(0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b in px) / max(1, len(px)), 1)
print(json.dumps(out))
