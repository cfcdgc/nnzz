#!/usr/bin/env python
"""Frame check and brightness for proof frames (tools/kanit03.js):
     python tools/kare-olc.py spec.json        spec: [ { "file", "rects": [[x0,y0,x1,y1], ...] } ]
   prints one JSON line per file: { file, std, renk (distinct colours in a 64x36 thumbnail), bos (blank / single colour),
   parlak: [mean luminance 0..255 of each rect] }"""
import json, sys
from PIL import Image, ImageStat

spec = json.load(open(sys.argv[1], encoding='utf8'))
out = []
for it in spec:
    im = Image.open(it['file']).convert('RGB')
    g = im.convert('L')
    std = ImageStat.Stat(g).stddev[0]
    renk = len(set(im.resize((64, 36)).getdata()))
    parlak = [round(ImageStat.Stat(g.crop(tuple(int(v) for v in r))).mean[0], 2) for r in it.get('rects', [])]
    out.append({'file': it['file'], 'std': round(std, 2), 'renk': renk, 'bos': bool(std < 6 or renk < 12), 'parlak': parlak})
print(json.dumps(out))
