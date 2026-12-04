"""Single-piece gallop cycle + action poses: raw/bull-gallop.png, raw/bull-actions.png -> game/assets/art/bull-gallop/
All frames of one set share one canvas size, one scale, hooves on one baseline, upper-body (head+back) x-centroid aligned.
python gallop.py -> also qa/gallop-strip.jpg (contrast strip) and qa/gallop.json"""
import os, json, numpy as np
from PIL import Image
import build
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(build.OUT, 'bull-gallop')
os.makedirs(OUT, exist_ok=True)
def frames(src, n, dil):
    im = Image.open(os.path.join(build.RAW, src)).convert('RGBA'); arr = np.array(im)
    gs = build.components(im, dil, 2000); assert len(gs) == n, (src, len(gs))
    res = []
    for g in gs:
        a = arr.copy(); a[..., 3] = np.where(g['mask'], a[..., 3], 0)
        res.append(Image.fromarray(a).crop((g['x0'], g['y0'], g['x1'], g['y1'])))
    return res
def anchor(p):
    m = np.array(p)[..., 3] > 40; h = m.shape[0]; top = m[: int(h * 0.45)]
    ys, xs = np.where(top); return xs.mean()
def pack(parts, names, scale, base_pad=8):
    parts = [p.resize((round(p.width * scale), round(p.height * scale)), Image.LANCZOS) for p in parts]
    ax = [anchor(p) for p in parts]
    L = max(ax); R = max(p.width - a for p, a in zip(parts, ax))
    W = int(L + R) + 16; H = max(p.height for p in parts) + base_pad + 8
    W += W % 2; H += H % 2
    meta = {}
    for p, a, nm in zip(parts, ax, names):
        c = Image.new('RGBA', (W, H)); x = int(round(8 + L - a)); y = H - base_pad - p.height
        c.alpha_composite(p, (x, y)); build.save_webp(c, 'bull-gallop/' + nm + '.webp', 88)
        meta[nm] = dict(w=W, h=H, ground_y=H - base_pad)
    return meta, W, H
G = frames('bull-gallop.png', 6, 14)
hts = [p.height for p in G]; wds = [p.width for p in G]
print('gallop raw sizes', list(zip(wds, hts)))
area = lambda p: (np.array(p)[..., 3] > 40).sum()
gm, GW, GH = pack(G, [f'gallop-{i}' for i in range(1, 7)], 1.0)
A = frames('bull-actions.png', 3, 4)
ga = np.mean([area(p) for p in G]); aa = np.mean([area(p) for p in A]); asc = float(np.sqrt(ga / aa))
print('actions raw sizes', [p.size for p in A], 'area-matched scale', round(asc, 3))
am, AW, AH = pack(A, ['bull-paw', 'bull-brake', 'bull-headbutt'], asc)
json.dump(dict(gallop=gm, actions=am), open(os.path.join(HERE, 'qa', 'gallop.json'), 'w'), indent=1)
# contrast strip: frames side by side + onion overlay of all gallop frames
fs = [Image.open(os.path.join(OUT, f'gallop-{i}.webp')) for i in range(1, 7)] + [Image.open(os.path.join(OUT, n + '.webp')) for n in ['bull-paw', 'bull-brake', 'bull-headbutt']]
onion = Image.new('RGBA', (GW, GH))
for f in fs[:6]:
    t = f.copy(); t.putalpha(Image.fromarray((np.array(f)[..., 3] * 0.35).astype(np.uint8))); onion.alpha_composite(t)
cells = fs[:6] + [onion] + fs[6:]
cw = max(c.width for c in cells); ch = max(c.height for c in cells)
S = Image.new('RGBA', (cw * 5, ch * 2), (60, 200, 120, 255))
for i, c in enumerate(cells):
    x, y = (i % 5) * cw, (i // 5) * ch
    bg = Image.new('RGBA', (cw, ch), (60, 200, 120, 255) if i % 2 else (225, 70, 200, 255)); S.paste(bg, (x, y))
    S.alpha_composite(c, (x, y + ch - c.height))
S = S.convert('RGB'); S = S.resize((S.width // 2, S.height // 2), Image.LANCZOS); S.save(os.path.join(HERE, 'qa', 'gallop-strip.jpg'), quality=84)
print('canvas gallop', GW, GH, 'actions', AW, AH, 'strip', S.size)
