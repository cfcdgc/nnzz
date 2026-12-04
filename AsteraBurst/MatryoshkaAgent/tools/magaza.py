"""Store 3:4 foreground: the doll and the lower hand reached ~72 % of the height (rule: keep the subject out of the bottom 35 %,
Studio's title gradient sits there). Scale 0.92 around the top centre and lift so the hair keeps a 1 % margin: the hand/doll line
moves to ~64.5 %, the figure still fills ~86 % of the width. No new picture.   python tools/magaza.py
Source kept in art/magaza/fg-3x4-orijinal.png (never overwritten)."""
import os, shutil
from PIL import Image
G = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
src, dst = os.path.join(G, 'art', 'magaza', 'fg-3x4-orijinal.png'), os.path.join(G, 'store', 'fg-3x4.png')
if not os.path.exists(src):
    shutil.copy2(dst, src)
im = Image.open(src).convert('RGBA'); W, H = im.size
s, ust = 0.92, 0.01
top = im.getchannel('A').getbbox()[1] / H
dy = ust - top * s
k = im.resize((round(W * s), round(H * s)), Image.LANCZOS)
out = Image.new('RGBA', (W, H))
out.alpha_composite(k, (round((W - k.width) / 2), round(dy * H)))
out.save(dst)
print('fg-3x4: scale %.2f, top %.3f -> %.3f, old 0.72 line -> %.3f' % (s, top, ust, 0.72 * s + dy))
