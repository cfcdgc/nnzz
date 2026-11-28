# Rest-pose compositor for rigid cut-out parts (PIL). The same numbers go to parcalar.json for the game's puppet.
import os
from PIL import Image

CUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cut')
_cache = {}


def src_image(src):
    if src not in _cache:
        _cache[src] = Image.open(os.path.join(CUT, src + '.png')).convert('RGBA')
    return _cache[src]


def scale_xy(p):
    s = p['s']
    sx, sy = (s if isinstance(s, (tuple, list)) else (s, s))
    return sx * p.get('sx', 1), sy * p.get('sy', 1)


def place(canvas, p, ss=1.0, origin=(0, 0), pose=None):
    """Draw one part at its rest transform (or rest + pose offsets {x, y, rot, sx, sy}) onto `canvas`."""
    im = src_image(p['src'])
    if p.get('flip'):
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    q = pose or {}
    sx, sy = scale_xy(p)
    sx *= q.get('sx', 1) * ss; sy *= q.get('sy', 1) * ss
    w, h = max(1, round(im.width * sx)), max(1, round(im.height * sy))
    im = im.resize((w, h), Image.LANCZOS)
    pvx = (1 - p['piv'][0] if p.get('flip') else p['piv'][0]) * w
    pvy = p['piv'][1] * h
    X = (p['at'][0] + q.get('x', 0) - origin[0]) * ss
    Y = (p['at'][1] + q.get('y', 0) - origin[1]) * ss
    rot = p.get('rot', 0) + q.get('rot', 0)
    if rot:
        # rotate about the pivot: pad so the pivot is the picture centre, then turn
        R = int(max(pvx, w - pvx, pvy, h - pvy) * 1.5) + 2
        big = Image.new('RGBA', (2 * R, 2 * R), (0, 0, 0, 0))
        big.paste(im, (round(R - pvx), round(R - pvy)))
        big = big.rotate(-rot, Image.BICUBIC)
        canvas.alpha_composite(big, (round(X - R), round(Y - R))) if _inside(canvas, X - R, Y - R, 2 * R) else _safe(canvas, big, X - R, Y - R)
    else:
        _safe(canvas, im, X - pvx, Y - pvy)


def _inside(canvas, x, y, n):
    return x >= 0 and y >= 0 and x + n <= canvas.width and y + n <= canvas.height


def _safe(canvas, im, x, y):
    x, y = round(x), round(y)
    cx0, cy0 = max(0, -x), max(0, -y)
    cx1, cy1 = min(im.width, canvas.width - x), min(im.height, canvas.height - y)
    if cx1 <= cx0 or cy1 <= cy0:
        return
    canvas.alpha_composite(im.crop((cx0, cy0, cx1, cy1)), (x + cx0, y + cy0))


def compose(parts, size, ss=1.0, origin=(0, 0), zmin=-1e9, zmax=1e9, poses=None, canvas=None):
    c = canvas or Image.new('RGBA', (round(size[0] * ss), round(size[1] * ss)), (0, 0, 0, 0))
    for p in sorted(parts, key=lambda p: p['z']):
        if zmin <= p['z'] < zmax:
            place(c, p, ss, origin, (poses or {}).get(p['name']))
    return c
