"""List the alpha components of a transparent parts sheet, save each trimmed as cut/<sheet>/_<n>.png and an index preview
(labelled boxes on grey) as cut/<sheet>/_index.jpg.  python art/parca_listele.py <sheet-name> [grow] [min_area]"""
import os, sys, json
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kes_lib import comps, crop, trim
HERE = os.path.dirname(os.path.abspath(__file__))
name = sys.argv[1]; grow = int(sys.argv[2]) if len(sys.argv) > 2 else 6; mn = int(sys.argv[3]) if len(sys.argv) > 3 else 1500
src = os.path.join(HERE, 'gen', 'raw', name + '.png')
im, lab, cs = comps(src, grow=grow, min_area=mn)
cs.sort(key=lambda c: (round(c['box'][1] / 150), c['box'][0]))
out = os.path.join(HERE, 'cut', name); os.makedirs(out, exist_ok=True)
prev = Image.new('RGBA', im.size, (128, 132, 138, 255)); prev.alpha_composite(im); d = ImageDraw.Draw(prev)
rows = []
for n, c in enumerate(cs):
    p = trim(crop(im, lab, [c['id']], c['box'])); p.save(os.path.join(out, '_%d.png' % n))
    x0, y0, x1, y1 = c['box']; d.rectangle([x0, y0, x1, y1], outline=(255, 255, 0), width=3)
    d.rectangle([x0, y0, x0 + 44, y0 + 30], fill=(0, 0, 0)); d.text((x0 + 4, y0 + 4), str(n), fill=(255, 255, 0), font_size=24)
    rows.append(dict(n=n, box=c['box'], area=c['area'], size=p.size))
prev.convert('RGB').resize((im.width // 2, im.height // 2)).save(os.path.join(out, '_index.jpg'), quality=80)
json.dump(rows, open(os.path.join(out, '_index.json'), 'w'))
for r in rows: print(r['n'], r['box'], r['size'], r['area'])
