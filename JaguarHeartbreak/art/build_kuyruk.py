"""One-piece jaguar tail (3 Dec 2026 audit 3: the three rigid tail pieces read as a kneed third leg). The painted tail
   art/gen/raw/maskot_kuyruk_v1.png (root at the left edge, one smooth hook up to a dark tip) is cut to its box and written as
   game/assets/art/maskot/kuyruk_tek.webp; prints the root point (pivot) as a share of the texture."""
import os
from PIL import Image
K = os.path.dirname(__file__)
im = Image.open(os.path.join(K, 'gen', 'raw', 'maskot_kuyruk_v1.png')).convert('RGBA')
im = im.crop(im.split()[3].getbbox())
a = im.split()[3].load(); w, h = im.size
col = next(c for c in ([y for y in range(h) if a[x, y] > 128] for x in range(2, 40)) if c)
print('root rows %d..%d of %d' % (min(col), max(col), h))
out = im.resize((360, round(360 * h / w)), Image.LANCZOS)
out.save(os.path.join(K, '..', 'game', 'assets', 'art', 'maskot', 'kuyruk_tek.webp'), quality=90, method=6)
print('kuyruk_tek.webp', out.size, 'pivot', round(0.04, 3), round((min(col) + max(col)) / 2 / h, 3), 'root width share', round((max(col) - min(col)) / h, 3))
