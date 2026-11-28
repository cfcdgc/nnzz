# K4 proofs built ONLY from the exported game assets and art/parcalar.json (so they also test the manifest).
#   python art/proofs.py symbols | dog | layout | store | all
import os, sys, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import layout as L

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets'))
KANIT = os.path.normpath(os.path.join(HERE, '..', '..', '..', 'orkestra', 'kanit'))
STORE = os.path.normpath(os.path.join(HERE, '..', 'store'))
DOC = json.load(open(os.path.join(HERE, 'parcalar.json'), encoding='utf-8'))
_c = {}


def asset(rel):
    if rel not in _c:
        _c[rel] = Image.open(os.path.join(ASSETS, rel)).convert('RGBA')
    return _c[rel]


def put(canvas, im, x, y):
    x, y = round(x), round(y)
    a, b = max(0, -x), max(0, -y)
    c, d = min(im.width, canvas.width - x), min(im.height, canvas.height - y)
    if c > a and d > b:
        canvas.alpha_composite(im.crop((a, b, c, d)), (x + a, y + b))


def draw_part(canvas, p, ss, origin=(0, 0)):
    """Place one manifest part at rest: design_size, pivot_norm, rest {x, y, rot, sx, sy}."""
    im = asset(p['file'])
    w = max(1, round(p['design_size'][0] * p['rest']['sx'] * ss)); h = max(1, round(p['design_size'][1] * p['rest']['sy'] * ss))
    im = im.resize((w, h), Image.LANCZOS)
    pvx, pvy = p['pivot_norm'][0] * w, p['pivot_norm'][1] * h
    X, Y = (p['rest']['x'] - origin[0]) * ss, (p['rest']['y'] - origin[1]) * ss
    if p['rest']['rot']:
        R = int(max(pvx, w - pvx, pvy, h - pvy) * 1.5) + 2
        big = Image.new('RGBA', (2 * R, 2 * R), (0, 0, 0, 0)); big.paste(im, (round(R - pvx), round(R - pvy)))
        put(canvas, big.rotate(-p['rest']['rot'], Image.BICUBIC), X - R, Y - R)
    else:
        put(canvas, im, X - pvx, Y - pvy)


def draw_dog(canvas, ss, origin, front):
    for p in sorted(DOC['dog']['parts'], key=lambda p: p['z']):
        if (p['z'] >= 0) == front:
            draw_part(canvas, p, ss, origin)


def draw_frame(canvas, ss, origin, floor=True):
    f = DOC['frame']
    if floor:
        r = L.REEL
        ImageDraw.Draw(canvas).rectangle([(r[0] - 3 - origin[0]) * ss, (r[1] - 3 - origin[1]) * ss, (r[2] + 3 - origin[0]) * ss, (r[3] + 3 - origin[1]) * ss], fill=L.FLOOR + (255,))
    im = asset(f['file'])
    im = im.resize((round(f['design_size'][0] * ss), round(f['design_size'][1] * ss)), Image.LANCZOS)
    put(canvas, im, (f['design_pos'][0] - origin[0]) * ss, (f['design_pos'][1] - origin[1]) * ss)


BOARD = [['L4', 'H2', 'L5', 'H4', 'L1'],
         ['H1', 'B1', 'L3', 'W', 'L2'],
         ['L1', 'L5', 'S', 'H3', 'H1'],
         ['H3', 'L2', 'H2', 'L4', 'L3']]


def draw_board(canvas, ss=1, origin=(0, 0)):
    d = ImageDraw.Draw(canvas)
    for c in range(1, L.COLS):                                    # thin reel dividers only; no tiles behind the symbols
        x = (L.REEL[0] + c * L.CELL - origin[0]) * ss
        d.line([(x, (L.REEL[1] + 6 - origin[1]) * ss), (x, (L.REEL[3] - 6 - origin[1]) * ss)], fill=(46, 38, 60, 255), width=max(1, round(ss)))
    n = round(L.CELL * ss)
    for r in range(L.ROWS):
        for c in range(L.COLS):
            s = asset(DOC['symbols'][BOARD[r][c]]['file']).resize((n, n), Image.LANCZOS)
            put(canvas, s, (L.REEL[0] + c * L.CELL - origin[0]) * ss, (L.REEL[1] + r * L.CELL - origin[1]) * ss)


def misted(im, haze, k=0.22, blur=0.8):
    """Mid-layer props sit in the cavern haze: pulled toward the mist colour and softened a little."""
    a = np.asarray(im).astype(np.float32)
    a[..., :3] = a[..., :3] * (1 - k) + np.array(haze, np.float32) * k
    return Image.fromarray(a.astype(np.uint8), 'RGBA').filter(ImageFilter.GaussianBlur(blur))


def chain(canvas, a, b, sag, n=9):
    l1, l2 = asset(DOC['scene']['props']['chainlink1']['file']), asset(DOC['scene']['props']['chainlink2']['file'])
    pts = []
    for i in range(n + 1):
        t = i / n
        pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)))
    for i in range(n):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        ang = math.degrees(math.atan2(y1 - y0, x1 - x0))
        seg = math.hypot(x1 - x0, y1 - y0) * 1.35
        src = l1 if i % 2 == 0 else l2
        k = seg / src.height
        im = src.resize((max(1, round(src.width * k)), max(1, round(src.height * k))), Image.LANCZOS).rotate(90 - ang, Image.BICUBIC, expand=True)
        put(canvas, im, (x0 + x1) / 2 - im.width / 2, (y0 + y1) / 2 - im.height / 2)


def scene_back(bg_file=None):
    c = asset(bg_file or DOC['scene']['bg']['file']).resize((L.W, L.H), Image.LANCZOS).copy()
    haze = tuple(int(v) for v in np.asarray(c)[300:420, 100:300, :3].reshape(-1, 3).mean(0))
    P = DOC['scene']['props']

    def prop(name, cx, bottom, h, flip=False, k=0.22, blur=0.8):
        im = asset(P[name]['file'])
        im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        put(c, misted(im, haze, k, blur), cx - im.width / 2, bottom - im.height)
    prop('stalagmites', 150, 500, 170, k=0.45, blur=1.6)
    prop('stalagmites', 1228, 470, 130, flip=True, k=0.5, blur=1.8)
    prop('pillar', 1118, 560, 300, k=0.20, blur=0.7)
    prop('rocks', 60, 640, 120, k=0.25, blur=1.0)
    prop('rocks', 1235, 668, 110, flip=True, k=0.25, blur=1.0)
    prop('bonebowl', 196, 596, 92, k=0.18, blur=0.6)
    return c


def layout_frame(bg_file=None):
    c = scene_back(bg_file)
    draw_dog(c, 1, (0, 0), front=False)
    chain(c, (808, 110), (1108, 392), 70)                         # from the sleepyhead's collar to the pillar ring
    draw_frame(c, 1, (0, 0))
    draw_board(c)
    draw_dog(c, 1, (0, 0), front=True)
    lg = DOC['scene']['logo']['logo']
    im = asset(lg['file']); w = lg['design']['w']
    put(c, im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), lg['design']['x'], lg['design']['y'])
    return c


def proof_layout():
    c = layout_frame().convert('RGB')
    os.makedirs(KANIT, exist_ok=True)
    p = os.path.join(KANIT, 'AW17-duzen.jpg'); c.save(p, quality=92); print(p, c.size)
    c.save(os.path.join(HERE, 'qa', 'duzen.png'))


def proof_dog(ss=3.0):
    x0, x1, y0, y1 = 300, 980, 0, 196
    c = Image.new('RGBA', (round((x1 - x0) * ss), round((y1 - y0) * ss)), (186, 150, 196, 255))
    draw_dog(c, ss, (x0, y0), front=False)
    draw_frame(c, ss, (x0, y0))
    draw_dog(c, ss, (x0, y0), front=True)
    # second strip: the same figure at the real landscape game size, on a light and on a dark ground
    strip = Image.new('RGBA', (c.width, 210), (60, 60, 60, 255))
    for i, col in enumerate(((225, 215, 235), (70, 40, 80))):
        t = Image.new('RGBA', (x1 - x0, y1 - y0), col + (255,))
        draw_dog(t, 1, (x0, y0), front=False); draw_frame(t, 1, (x0, y0)); draw_dog(t, 1, (x0, y0), front=True)
        strip.alpha_composite(t, (20 + i * (x1 - x0 + 30), 7))
    out = Image.new('RGB', (c.width, c.height + strip.height), (0, 0, 0))
    out.paste(c.convert('RGB'), (0, 0)); out.paste(strip.convert('RGB'), (0, c.height))
    os.makedirs(KANIT, exist_ok=True)
    p = os.path.join(KANIT, 'AW17-maskot.jpg'); out.save(p, quality=92); print(p, out.size)


def proof_symbols():
    S = DOC['symbols']; names = list(S.keys())
    n = len(names); cw = L.CELL
    per = math.ceil(n / 2)
    Wd = max(n * cw, per * 2 * cw) + 20
    out = Image.new('RGBA', (Wd, 14 + cw + 26 + 60 + 26 + 2 * (2 * cw) + 60), (40, 34, 50, 255))
    d = ImageDraw.Draw(out)
    y = 14
    d.rectangle([10, y, 10 + n * cw, y + cw], fill=L.FLOOR + (255,))
    for i, k in enumerate(names):                                 # real landscape cell: 112 px square on the board ground
        put(out, asset(S[k]['file']).resize((cw, cw), Image.LANCZOS), 10 + i * cw, y)
        d.rectangle([10 + i * cw, y, 10 + (i + 1) * cw, y + cw], outline=(70, 60, 90, 255))
        d.text((14 + i * cw, y + cw + 4), '%s %d%%' % (k, round(S[k]['fill_long_side'] * 100)), fill=(255, 235, 120, 255))
    y += cw + 26
    d.rectangle([10, y, 10 + n * 60, y + 60], fill=L.FLOOR + (255,))
    for i, k in enumerate(names):                                 # the 60 px legibility row
        put(out, asset(S[k]['file']).resize((60, 60), Image.LANCZOS), 10 + i * 60, y)
    d.text((20 + n * 60, y + 22), '60 px row  |  median fill of the 12 reel symbols: %d %%  (long side / cell; target >= 84 %%)' % round(DOC['meta']['symbol_fill_median_12'] * 100), fill=(255, 255, 255, 255))
    y += 60 + 26
    for i, k in enumerate(names):                                 # 2x zoom for defect hunting
        xx, yy = 10 + (i % per) * 2 * cw, y + (i // per) * 2 * cw
        d.rectangle([xx, yy, xx + 2 * cw, yy + 2 * cw], fill=L.FLOOR + (255,), outline=(70, 60, 90, 255))
        put(out, asset(S[k]['file']).resize((2 * cw, 2 * cw), Image.LANCZOS), xx, yy)
    os.makedirs(KANIT, exist_ok=True)
    p = os.path.join(KANIT, 'AW17-semboller.jpg'); out.convert('RGB').save(p, quality=92); print(p, out.size)


if __name__ == '__main__':
    st = sys.argv[1:] or ['all']
    if 'symbols' in st or 'all' in st: proof_symbols()
    if 'dog' in st or 'all' in st: proof_dog()
    if 'layout' in st or 'all' in st: proof_layout()
    if 'store' in st or 'all' in st:
        import store
        store.run()
