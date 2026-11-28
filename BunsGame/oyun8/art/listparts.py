"""List connected parts of each magenta sheet (for naming). python listparts.py s1_semboller ..."""
import sys, json, os
from PIL import Image
import kes
for nm in sys.argv[1:]:
    im = Image.open(f'gen/raw/{nm}.png')
    rgba, key = kes.matte(im)
    os.makedirs('cuts', exist_ok=True)
    rgba.save(f'cuts/{nm}_matte.png')
    lab, info = kes.parts(rgba, join=4, min_area=150)
    print(nm, 'key', [int(v) for v in key], 'parts', len(info))
    for p in sorted(info, key=lambda p: (round(p['c'][1] / 120), p['c'][0])):
        print('  c=(%d,%d) box=%s area=%d' % (p['c'][0], p['c'][1], p['box'], p['area']))
