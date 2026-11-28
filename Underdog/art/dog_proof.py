# Quick look at the assembled hound (rest pose) on a contrast ground with a stand-in lintel.  python dog_proof.py out.jpg ss
import sys
from PIL import Image, ImageDraw
import layout as L, dogdef, riglib
out, ss = sys.argv[1], float(sys.argv[2])
x0, x1, y0, y1 = 290, 1060, 0, 200
P = dogdef.parts()
c = Image.new('RGBA', (round((x1 - x0) * ss), round((y1 - y0) * ss)), (150, 120, 160, 255))
riglib.compose(P, None, ss, (x0, y0), zmax=0, canvas=c)
d = ImageDraw.Draw(c)
fo = L.FRAME_OUT
d.rectangle([(fo[0] - x0) * ss, (fo[1] - y0) * ss, (fo[2] - x0) * ss, (L.REEL[1] - y0) * ss], fill=(52, 48, 60, 255))
d.rectangle([(L.REEL[0] - x0) * ss, (L.REEL[1] - y0) * ss, (L.REEL[2] - x0) * ss, (y1 - y0) * ss], fill=L.FLOOR + (255,))
riglib.compose(P, None, ss, (x0, y0), zmin=0, canvas=c)
c.convert('RGB').save(out, quality=88); print(out, c.size)
for p in P:
    if p['name'].endswith('irisL') or p['name'].endswith('irisR'): print(p['name'], p['at'], p['s'])
