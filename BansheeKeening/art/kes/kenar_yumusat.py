"""Soften the hard cut edges of mascot parts that touch their image border (seen full size in the game, 4 Dec):
hair.webp right edge (the strands were cut straight) and shawl.webp top/side edges (moss cut flat at the shoulders).
Alpha is faded linearly to 0 over `n` pixels from each border where the part is opaque. Originals in art/kes/yedek/."""
from PIL import Image
import sys
def fade(path, edges, n):
    im = Image.open(path).convert('RGBA'); w, h = im.size; a = im.split()[3]; px = a.load()
    for y in range(h):
        for x in range(w):
            k = 1.0
            if 'r' in edges and x >= w - n: k = min(k, (w - 1 - x) / n)
            if 'l' in edges and x < n: k = min(k, x / n)
            if 't' in edges and y < n: k = min(k, y / n)
            if k < 1: px[x, y] = int(px[x, y] * max(0.0, k))
    im.putalpha(a); im.save(path, 'WEBP', quality=92, method=6)
fade('art/kes/yedek/hair.webp' if False else 'game/assets/art/maskot/hair.webp', 'r', 60)
fade('game/assets/art/maskot/shawl.webp', 'lrt', 22)
print('ok')
