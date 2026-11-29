"""v0.4.0 (29 Nov): the painted Dinner Bell prop without its wall bracket, so it can hang from a ceiling chain and swing.
   python art/build_bell.py  ->  game/assets/props/bell_hang.webp (+ prints the hanging point in the new picture's pixels)
   The bracket is dark grey iron on the left and along the top; the bell is gold, the clapper is bone. Removed: low-saturation
   dark pixels left of x 58 and everything above y 22 except the iron hook the bell hangs from (x 88-118)."""
import os
from PIL import Image
import colorsys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.join(ROOT, 'game', 'assets', 'props', 'bell.webp')
out = os.path.join(ROOT, 'game', 'assets', 'props', 'bell_hang.webp')
im = Image.open(src).convert('RGBA'); w, h = im.size; px = im.load()
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if not a: continue
        hh, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        gold = s > 0.28 and 0.03 < hh < 0.2
        hook = 86 <= x <= 120 and 14 <= y <= 52
        bone = y > 150 and 70 < x < 140
        if not (gold or hook or bone) and (x < 96 or y < 40):
            px[x, y] = (0, 0, 0, 0)
        elif y < 14:
            px[x, y] = (0, 0, 0, 0)
# keep only the largest connected piece (stray bracket specks go)
seen = set(); comps = []
for y0 in range(h):
    for x0 in range(w):
        if px[x0, y0][3] > 8 and (x0, y0) not in seen:
            st = [(x0, y0)]; seen.add((x0, y0)); c = []
            while st:
                x, y = st.pop(); c.append((x, y))
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in seen and px[nx, ny][3] > 8: seen.add((nx, ny)); st.append((nx, ny))
            comps.append(c)
comps.sort(key=len, reverse=True)
for c in comps[1:]:
    for x, y in c: px[x, y] = (0, 0, 0, 0)
bb = im.getbbox(); im = im.crop(bb)
im.save(out, quality=92, method=6)
print(out, im.size, 'bbox', bb, 'hang point', (103 - bb[0], 20 - bb[1]))
