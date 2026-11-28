# Cuts the game atlases into one file per key so that the kit preview tools (kits/sahne/kanit/klip-serit.js, onizleme.html)
# can load the REAL art by key:  python tools/anim/doku_ayir.py   ->  qa/anim-doku/<key>.webp  (not shipped; regenerate any time)
# In the game the same keys come straight from the atlases (Sahne.doku.yukle({ atlaslar: [...] })).
import os, json
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'game', 'assets')
OUT = os.path.join(ROOT, 'qa', 'anim-doku')
ATLASES = ['sembol-parca', 'semboller', 'maskot', 'top', 'efekt', 'glif', 'sahne']

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    n = 0
    for a in ATLASES:
        im = Image.open(os.path.join(SRC, a + '.webp')).convert('RGBA')
        for key, (x, y, w, h) in json.load(open(os.path.join(SRC, a + '.json'))).items():
            im.crop((x, y, x + w, y + h)).save(os.path.join(OUT, key + '.webp'), quality=92, method=4)
            n += 1
    size = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(n, 'textures ->', OUT, round(size / 1024), 'KB')
