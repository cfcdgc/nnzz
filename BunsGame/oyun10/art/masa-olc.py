"""Audit 3 (Y2): the Stacked Deck dealer must stand ON the table's felt, measured, not nudged by pixels.

Measures two things and writes them into game/assets/art/giris/krupiye.json (key "stacked"):
  masa  - the felt's back edge on the plate (stacked.webp) as an ellipse in plate fractions:
          v_top(u) = vc - b * sqrt(1 - ((u - u0) / a)^2)   (u, v: 0..1 of the 1536 x 864 plate)
          fitted to the topmost green pixel of each column, skipping the columns the card tower and the chips cover.
  ayak  - the horizontal span of his feet in the cut figure (krupiye_stacked.webp px): opaque columns in the last 40 px
          above the ground line.
    python art/masa-olc.py
"""
import json, math, pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
G = ROOT / 'game/assets/art/giris'

im = Image.open(G / 'stacked.webp').convert('RGB'); W, H = im.size; px = im.load()
noktalar = []
for i in range(10, 92):
    u = i / 100; x = int(u * W)
    ys = [y for y in range(int(H * 0.6), H) if px[x, y][1] > px[x, y][0] + 15 and px[x, y][1] > px[x, y][2]]
    if ys: noktalar.append((u, ys[0] / H))
# the card tower (u ~0.22-0.33) and the chips / cards (u ~0.6-0.75) hide the edge: keep only points on a smooth back edge
temiz = [(u, v) for u, v in noktalar if not (0.21 <= u <= 0.33 or 0.59 <= u <= 0.75)]
best = None
for u0 in [x / 1000 for x in range(480, 521, 2)]:
    for a in [x / 1000 for x in range(330, 460, 2)]:
        if any(abs((u - u0) / a) >= 1 for u, _ in temiz): continue
        for b in [x / 1000 for x in range(40, 300, 2)]:
            s = [b * math.sqrt(1 - ((u - u0) / a) ** 2) for u, _ in temiz]
            vc = sum(v + q for (u, v), q in zip(temiz, s)) / len(temiz)
            e = sum((v - (vc - q)) ** 2 for (u, v), q in zip(temiz, s))
            if best is None or e < best[0]: best = (e, u0, a, b, vc)
e, u0, a, b, vc = best
hata = max(abs(v - (vc - b * math.sqrt(1 - ((u - u0) / a) ** 2))) for u, v in temiz)

J = json.loads((G / 'krupiye.json').read_text(encoding='utf8')); R = J['stacked']
f = Image.open(G / 'krupiye_stacked.webp').convert('RGBA'); fa = f.split()[3].load(); z = int(R['zemin'])
xs = [x for x in range(f.width) if any(fa[x, y] > 128 for y in range(max(0, z - 40), min(f.height, z + 1)))]
R['masa'] = {'u0': u0, 'a': a, 'b': b, 'vc': round(vc, 4), 'enBuyukHata': round(hata, 4), 'nokta': len(temiz)}
R['ayak'] = [min(xs), max(xs)]
# audit 4 (S14): the left edge of his head and upper body (opaque columns in the top third): on a phone the count stands left of it
R['solUst'] = min(x for x in range(f.width) if any(fa[x, y] > 128 for y in range(0, int(f.height * 0.3), 2)))
(G / 'krupiye.json').write_text(json.dumps(J), encoding='utf8')
print('masa', R['masa'], 'ayak', R['ayak'], 'solUst', R['solUst'])
