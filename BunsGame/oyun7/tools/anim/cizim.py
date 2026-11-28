# Draws pose dumps (tools/anim/poz.js) with the real textures in PIL: a fast contact sheet while authoring clips.
#   python tools/anim/cizim.py <poses.json> <out.jpg> [--scale 0.5] [--pad 0.2] [--bg 20,11,42] [--cols 8] [--label 1]
# Shimmer bands are not drawn (they are a Pixi mask effect); "add" blended parts are drawn as normal alpha.
import os, sys, json
import numpy as np
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DOKU = os.path.join(ROOT, 'qa', 'anim-doku')
_cache = {}


def tex(key):
    if key not in _cache:
        p = os.path.join(DOKU, key + '.webp')
        _cache[key] = Image.open(p).convert('RGBA') if os.path.exists(p) else None
    return _cache[key]


def draw_pose(cv, frame, parts, order, origin, scale):
    """cv: RGBA canvas; origin = canvas position of the definition origin (cell centre)."""
    for name in order:
        st = frame['p'].get(name)
        if not st:
            continue
        p = parts[name]
        if p['type'] == 'shimmer' or not p['tex']:
            continue
        im = tex(st['tex'] or p['tex'])
        if im is None:
            continue
        a, b, c, d, tx, ty = st['m']
        kx, ky = p['w'] / im.width, p['h'] / im.height
        # texture pixel (u, v) -> local (u*kx - px*w, v*ky - py*h) -> world -> canvas
        ox, oy = -p['px'] * p['w'], -p['py'] * p['h']
        A = np.array([[a * kx, c * ky, a * ox + c * oy + tx], [b * kx, d * ky, b * ox + d * oy + ty], [0, 0, 1]], float)
        A = np.array([[scale, 0, origin[0]], [0, scale, origin[1]], [0, 0, 1]], float) @ A
        if abs(np.linalg.det(A[:2, :2])) < 1e-6:
            continue
        inv = np.linalg.inv(A)
        layer = im
        t = st.get('tint', 0xffffff)
        if t != 0xffffff:
            arr = np.asarray(im).astype(np.float32)
            arr[..., 0] *= ((t >> 16) & 255) / 255; arr[..., 1] *= ((t >> 8) & 255) / 255; arr[..., 2] *= (t & 255) / 255
            layer = Image.fromarray(arr.astype(np.uint8), 'RGBA')
        if st['a'] < 0.995:
            arr = np.asarray(layer).copy(); arr[..., 3] = (arr[..., 3] * st['a']).astype(np.uint8); layer = Image.fromarray(arr, 'RGBA')
        warped = layer.transform(cv.size, Image.AFFINE, tuple(inv[:2].reshape(-1)), Image.BICUBIC)
        cv.alpha_composite(warped)


def sheet(data, out, scale=0.5, pad=0.2, bg=(32, 36, 46), label=True, extra=None):
    W, H = data['size']
    fw, fh = round(W * scale * (1 + 2 * pad)), round(H * scale * (1 + 2 * pad))
    rows = list(data['clips'].items())
    n = max(len(c['frames']) for _, c in rows)
    cv = Image.new('RGBA', (fw * n, fh * len(rows)), bg + (255,))
    d = ImageDraw.Draw(cv)
    for r, (cn, c) in enumerate(rows):
        for i, f in enumerate(c['frames']):
            cell = Image.new('RGBA', (fw, fh), (bg if (i + r) % 2 else tuple(min(255, v + 8) for v in bg)) + (255,))
            cd = ImageDraw.Draw(cell)
            x0, y0 = fw / 2 - W * scale / 2, fh / 2 - H * scale / 2
            cd.rectangle([x0, y0, x0 + W * scale, y0 + H * scale], outline=(110, 120, 140, 255))
            if extra:
                extra(cell, (fw / 2, fh / 2), scale, cn, f)
            draw_pose(cell, f, data['parts'], data['order'], (fw / 2, fh / 2), scale)
            cv.paste(cell, (i * fw, r * fh))
            if label:
                d.text((i * fw + 3, r * fh + 2), ('%s ' % cn if i == 0 else '') + '%.2f' % f['t'], fill=(255, 240, 120, 255))
    cv.convert('RGB').save(out, quality=88)
    return cv.size


if __name__ == '__main__':
    a = sys.argv[1:]
    opt = {}
    pos = []
    i = 0
    while i < len(a):
        if a[i].startswith('--'):
            opt[a[i][2:]] = a[i + 1]; i += 2
        else:
            pos.append(a[i]); i += 1
    data = json.load(open(pos[0]))
    bg = tuple(int(v) for v in opt.get('bg', '32,36,46').split(','))
    print(sheet(data, pos[1], float(opt.get('scale', 0.5)), float(opt.get('pad', 0.2)), bg, opt.get('label', '1') == '1'))
