"""AW27 Unhinged intro door (2 Dec 2026 night, visual audit K12/K13: the old "door" was two copies of the frame post with a seam,
and it broke along straight rectangles). Cuts the painted door t3_kapi_unh into the shape of the plate's doorway and splits it
into pieces along jagged cracks, so it bursts like a door, not like strips.
  raw/t3_kapi_unh.png (door on transparent)  -> game/assets/art/giris/kapi_<i>.webp + kapi.json
  kapi.json: { "px": 1.2, "parca": [[name, x, y], ...] }  x, y = the piece's top left in plate px (1536 x 864 plate)
python art/tools/kapi_unh.py
"""
import json, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(ROOT, 'art', 'gen', 'raw')
OUT = os.path.join(ROOT, 'game', 'assets', 'art', 'giris')
PX = 1.2                                   # plate px per design unit
# the doorway of g3_unh in design units: jambs 441..849, the arch springs at y 335 and peaks at 248, the floor at 628
X0, X1, YS, YT, YB = 441, 849, 335, 248, 628

def main():
    door = Image.open(os.path.join(RAW, 't3_kapi_unh.png')).convert('RGBA')
    door = door.crop(door.getchannel('A').getbbox())
    W, H = round((X1 - X0) * PX), round((YB - YT) * PX)
    # uniform scale to the doorway's width, the door's foot on the floor: its round top is cut by the flatter stone arch
    k = W / door.width; d = door.resize((W, round(door.height * k)), Image.LANCZOS)
    can = Image.new('RGBA', (W, H)); can.alpha_composite(d, (0, H - d.height))
    # the doorway shape (a rectangle under a half ellipse), 2 px into the stones so no gap shows
    m = Image.new('L', (W, H)); dr = ImageDraw.Draw(m)
    sy = (YS - YT) * PX; dr.rectangle([0, sy, W, H], fill=255); dr.ellipse([0, 0, W, 2 * sy], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(0.7))
    a = np.minimum(np.array(can.getchannel('A')), np.array(m)); can.putalpha(Image.fromarray(a))
    # pieces: 3 jagged vertical-ish cracks and 2 jagged cross cracks -> irregular cells
    rnd = random.Random(27)
    def crack(p0, p1, n=14, amp=10):
        pts = []
        for i in range(n + 1):
            u = i / n; x = p0[0] + (p1[0] - p0[0]) * u; y = p0[1] + (p1[1] - p0[1]) * u
            if 0 < i < n: x += rnd.uniform(-amp, amp); y += rnd.uniform(-amp, amp)
            pts.append((x, y))
        return pts
    cols = [crack((W * 0.36, 0), (W * 0.30, H)), crack((W * 0.52, 0), (W * 0.58, H)), crack((W * 0.74, 0), (W * 0.70, H))]
    rows = [crack((0, H * 0.42), (W, H * 0.36), 18, 12), crack((0, H * 0.74), (W, H * 0.80), 18, 12)]
    # label every pixel by which side of each crack it lies on (crack = polyline, x(y) for columns, y(x) for rows)
    yy, xx = np.mgrid[0:H, 0:W]
    def side_col(c):
        ys = np.array([p[1] for p in c]); xs = np.array([p[0] for p in c]); xc = np.interp(np.arange(H), ys, xs)
        return xx > xc[:, None]
    def side_row(c):
        xs = np.array([p[0] for p in c]); ys = np.array([p[1] for p in c]); yc = np.interp(np.arange(W), xs, ys)
        return yy > yc[None, :]
    ci = sum(side_col(c).astype(int) for c in cols); ri = sum(side_row(c).astype(int) for c in rows)
    lab = ci * 3 + ri
    A = np.array(can); out = []
    for i, v in enumerate(sorted(set(lab.flatten()))):
        sel = lab == v
        if (sel & (A[:, :, 3] > 24)).sum() < 400: continue
        B = A.copy(); B[~sel, 3] = 0
        # a dark rim along the broken edge: the wood's split end
        edge = sel & ~np.array(Image.fromarray(sel.astype(np.uint8) * 255).filter(ImageFilter.MinFilter(5))).astype(bool)
        B[edge, :3] = (B[edge, :3] * 0.45).astype(np.uint8)
        im = Image.fromarray(B); bb = im.getchannel('A').getbbox()
        if not bb: continue
        name = 'kapi_%d' % len(out); im.crop(bb).save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=90, method=6)
        out.append([name, round(X0 * PX + bb[0]), round(YT * PX + bb[1])])
    json.dump({'px': PX, 'kapi': [X0, YT, X1, YB, YS], 'parca': out}, open(os.path.join(OUT, 'kapi.json'), 'w'))
    prev = Image.open(os.path.join(ROOT, 'game', 'assets', 'art', 'giris', 'bg_unh.webp')).convert('RGBA')
    for n, x, y in out:
        prev.alpha_composite(Image.open(os.path.join(OUT, n + '.webp')), (x, y))
    prev.convert('RGB').save(os.path.join(ROOT, 'art', 'out', 'kapi_unh_onizleme.jpg'), quality=85)
    print(len(out), 'pieces', out)

if __name__ == '__main__':
    main()
