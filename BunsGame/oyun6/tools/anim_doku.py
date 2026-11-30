"""Cut every atlas frame into its own file so the kit's preview / strip tools (which load <key>.webp per texture key) can
show the REAL art:  python tools/anim_doku.py  ->  qa/anim-doku/<key>.webp  (delete the folder when done; it is rebuilt in 2 s).
The game itself loads the atlases (game/assets/art/*.json); this folder is only for QA tools."""
import json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
ART = os.path.join(ROOT, 'game', 'assets', 'art'); OUT = os.path.join(ROOT, 'qa', 'anim-doku')
os.makedirs(OUT, exist_ok=True)
n = 0
for atlas in ('fx', 'symbols', 'sympart', 'maskot'):          # maskot last: its `etiket` wins the name clash with fx
    j = json.load(open(os.path.join(ART, atlas + '.json'), encoding='utf-8'))
    im = Image.open(os.path.join(ART, j['meta']['image'])).convert('RGBA')
    for key, f in j['frames'].items():
        r = f['frame']
        im.crop((r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h'])).save(os.path.join(OUT, key + '.webp'), lossless=True, method=4)
        n += 1
import shutil
for f in os.listdir(os.path.join(ART, 'sahne')) + ['../ui/logo.webp']:          # background pieces are single files (scene puppets)
    if f.endswith('.webp'): shutil.copyfile(os.path.join(ART, 'sahne', f), os.path.join(OUT, os.path.basename(f))); n += 1
print(n, 'frames ->', OUT)
