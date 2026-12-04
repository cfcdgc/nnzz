#!/usr/bin/env python
"""Visual-audit cuts (tools/kirpim.js): python tools/kirp-kes.py spec.json
   spec: [ { "src": png, "out": path (.jpg = full frame, quality 90; .png = 1:1 crop), "rect": [x0,y0,x1,y1] | null } ]
   Crops are 1:1 (never scaled), clamped to the frame. Prints JSON: [{ out, w, h, std, bos }] (bos = blank / single colour)."""
import json, sys
from PIL import Image, ImageStat

res = []
for it in json.load(open(sys.argv[1], encoding='utf8')):
    im = Image.open(it['src']).convert('RGB')
    r = it.get('rect')
    if r:
        x0, y0 = max(0, int(r[0])), max(0, int(r[1]))
        x1, y1 = min(im.width, int(round(r[2]))), min(im.height, int(round(r[3])))
        if x1 - x0 < 4 or y1 - y0 < 4:
            continue
        im = im.crop((x0, y0, x1, y1))
    if it['out'].lower().endswith('.jpg'):
        im.save(it['out'], quality=90)
    else:
        im.save(it['out'], optimize=True)
    g = im.convert('L')
    std = ImageStat.Stat(g).stddev[0]
    renk = len(set(im.resize((min(64, im.width), min(36, im.height))).getdata()))
    res.append({'out': it['out'], 'w': im.width, 'h': im.height, 'std': round(std, 2), 'bos': bool(std < 6 or renk < 8)})
print(json.dumps(res))
