"""Rest-pose preview of a Kukla definition (python art/is/onizle.py game/assets/maskot.json out.jpg [scale] [clip@t...]).
Mirrors the kit's transform: child pivot at (x, y) in the parent's frame, then rot (deg, clockwise), then scale (sx, sy)."""
import sys, json, math
from PIL import Image, ImageDraw
D = json.load(open(sys.argv[1])); out = sys.argv[2]; SC = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
over = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}
P = {p['name']: p for p in D['parts']}
def mat(p):
    o = over.get(p['name'], {})
    x, y = o.get('x', p.get('x', 0)), o.get('y', p.get('y', 0)); r = math.radians(o.get('rot', p.get('rot', 0)))
    sx, sy = o.get('sx', p.get('sx', 1)), o.get('sy', p.get('sy', 1))
    c, s = math.cos(r), math.sin(r)
    return [c * sx, s * sx, -s * sy, c * sy, x, y]
def mul(A, B):
    a, b, c, d, tx, ty = A; e, f, g, h, ux, uy = B
    return [a * e + c * f, b * e + d * f, a * g + c * h, b * g + d * h, a * ux + c * uy + tx, b * ux + d * uy + ty]
W = {}
def world(n):
    if n in W: return W[n]
    p = P[n]; m = mat(p)
    if p.get('parent'): m = mul(world(p['parent']), m)
    W[n] = m; return m
pad = 1400; can = Image.new('RGBA', (2 * pad, 2 * pad), (0, 0, 0, 0))
parts = sorted([p for p in D['parts'] if p.get('tex') and not (p.get('hide') and not over.get(p['name'], {}).get('show'))], key=lambda p: p.get('z', 0))
for p in parts:
    im = Image.open('game/assets/art/maskot/' + p['tex'] + '.webp').convert('RGBA')
    w, h = p['size']; im = im.resize((max(1, int(w)), max(1, int(h))))
    px, py = p.get('pivot', [0.5, 0.5]); px *= w; py *= h
    a, b, c, d, tx, ty = world(p['name'])
    # inverse affine for PIL: input = M^-1 (out - t) + pivot
    det = a * d - b * c; ia, ib, ic, id_ = d / det, -b / det, -c / det, a / det
    T = (ia, ic, -(ia * (tx + pad) + ic * (ty + pad)) + px, ib, id_, -(ib * (tx + pad) + id_ * (ty + pad)) + py)
    can.alpha_composite(im.transform(can.size, Image.AFFINE, T, Image.BILINEAR))
bg = Image.new('RGBA', can.size, (205, 200, 215, 255)); bg.alpha_composite(can); bb = can.getbbox(); can = bg
dr = ImageDraw.Draw(can)
for n in P:
    a, b, c, d, tx, ty = world(n); dr.ellipse([tx + pad - 5, ty + pad - 5, tx + pad + 5, ty + pad + 5], outline=(255, 0, 255, 255), width=2)
can = can.crop((max(0, bb[0] - 20), max(0, bb[1] - 20), bb[2] + 20, bb[3] + 20))
can = can.resize((int(can.width * SC), int(can.height * SC)))
can.convert('RGB').save(out, quality=85); print(out, can.size)
