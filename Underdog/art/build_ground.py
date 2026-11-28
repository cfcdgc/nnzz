# Underdog v0.2.0 ground pieces: art/gen/raw/base.png (one sheet: the stone dais under the gate, two dark foreground rock piles)
#   python art/build_ground.py   -> art/cut/ground/*.png + game/assets/props/{dais,rocksL,rocksR}.webp
# Keyed and cut by connected parts (keylib), the three biggest parts sorted top / bottom-left / bottom-right.
import os
from PIL import Image
from keylib import key_green, comps, take, trim

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw', 'base.png')
CUT = os.path.join(HERE, 'cut', 'ground')
OUT = os.path.join(HERE, '..', 'game', 'assets', 'props')

im = Image.open(RAW)
k = key_green(im)
cs, lab = comps(k, min_area=2000, join=6)
cs = sorted(cs, key=lambda c: -c['area'])[:3]
top = min(cs, key=lambda c: c['cy'])
rest = sorted([c for c in cs if c is not top], key=lambda c: c['cx'])
os.makedirs(CUT, exist_ok=True)
for name, c, width in (('dais', top, 1100), ('rocksL', rest[0], 640), ('rocksR', rest[1], 640)):
    s, box = take(k, lab, [c])
    t = trim(s); s = t[0] if isinstance(t, tuple) else t
    s.save(os.path.join(CUT, name + '.png'))
    w = min(width, s.width)
    g = s.resize((w, round(s.height * w / s.width)), Image.LANCZOS)
    g.save(os.path.join(OUT, name + '.webp'), quality=88, method=6)
    print(name, s.size, '->', g.size, box)
