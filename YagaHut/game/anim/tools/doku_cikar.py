"""Splits the game atlases into one file per frame (game/anim/qa/doku/<atlas>/<name>.webp) for the kit's klip-serit.js,
which loads texture keys as single files. Temporary QA input: delete qa/ after the proofs are made.
  python tools/doku_cikar.py [sheet]"""
import json, os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.normpath(os.path.join(HERE, '..', '..', 'assets'))
OUT = os.path.normpath(os.path.join(HERE, '..', 'qa', 'doku'))
allf = {}
for a in ['sym', 'fener', 'kulube', 'bonus', 'sahne', 'fx']:
    d = json.load(open(os.path.join(ASSETS, a + '.json')))
    im = Image.open(os.path.join(ASSETS, a + '.webp')).convert('RGBA')
    for k, v in d['frames'].items():
        f = v['frame']; c = im.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
        p = os.path.join(OUT, k + '.webp'); os.makedirs(os.path.dirname(p), exist_ok=True)
        c.save(p, lossless=True); allf[k] = c
print(len(allf), 'frames ->', OUT)
if len(sys.argv) > 1:
    def sheet(keys, path, scale=1.0, W=1560):
        x = y = 4; rowh = 0; items = []
        for k in keys:
            c = allf[k]; c = c.resize((max(1, int(c.width * scale)), max(1, int(c.height * scale))), Image.LANCZOS)
            if x + c.width + 4 > W: x = 4; y += rowh + 16; rowh = 0
            items.append((k, c, x, y)); x += max(c.width, 60) + 6; rowh = max(rowh, c.height)
        sh = Image.new('RGB', (W, y + rowh + 18), (90, 96, 110)); g = ImageDraw.Draw(sh)
        for k, c, x, y in items:
            sh.paste(c, (x, y), c); g.text((x, y + c.height + 1), k.split('/')[1][:14], fill=(255, 255, 255))
        sh.save(path, quality=85); print(path, sh.size)
    sheet([k for k in allf if k.startswith('sym/')], os.path.join(OUT, '..', 'sheet-sym.jpg'), 0.8)
    sheet([k for k in allf if not k.startswith('sym/') and not k.startswith('sahne/')], os.path.join(OUT, '..', 'sheet-diger.jpg'), 0.42)
