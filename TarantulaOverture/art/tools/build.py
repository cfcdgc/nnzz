"""AW44 Tarantula Overture: cut and lay out every painted asset (re-runnable, no image generation here).

  python art/tools/build.py [sym] [frame] [bg] [logo] [bonus] [giris] [fx] [olcum]     (no argument = all, in this order)

Sources (art/gen/raw): K2 symbol cuts art/k2/sym/*.png (letters, drops, Queen Drop), b1_semboller (symbol parts + new chunky
chandelier and opera glasses), b2b_cerceve (proscenium), b3_uzak / b4_uzak_dikey (far backgrounds), b6_dekor (curtains,
chandelier, hanging spider, footlights), b5_logo, n1_amblemler (bonus emblems + blank playbill), n2_yazilar (painted titles).
Every cut follows connected components (kes_lib); nothing is sliced with a straight line. All numbers go to art/out/layout.json.
Units: design px of the 1280 x 720 landscape scene; textures 1.5x unless noted; symbols on a 256 canvas.
"""
import json, os, sys, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from kes_lib import comps, crop, trim  # noqa: E402

ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(ROOT, 'art', 'gen', 'raw')
K2 = os.path.join(ROOT, 'art', 'k2', 'sym')
ART = os.path.join(ROOT, 'game', 'assets', 'art')
LAYOUT = os.path.join(ROOT, 'art', 'out', 'layout.json')
TEX = 1.5
GRID = {'x': 374, 'y': 154, 'cols': 7, 'rows': 6, 'cell': 76, 'w': 532, 'h': 456}
OPEN = {'x': 368, 'y': 148, 'w': 544, 'h': 468}
FILL = 0.87


def lay_load():
    return json.load(open(LAYOUT)) if os.path.exists(LAYOUT) else {}


def lay_save(L):
    os.makedirs(os.path.dirname(LAYOUT), exist_ok=True)
    with open(LAYOUT, 'w') as f:
        json.dump(L, f, indent=1)


def save(img, rel, q=90):
    p = os.path.join(ART, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    img.save(p, quality=q, method=6)
    return rel


def sheet_cells(path, cols, rows, grow=6, min_area=600):
    """Components of a grid sheet keyed by (row, col) of their centre; several components in one cell are merged."""
    im, lab, cs = comps(path, grow=grow, min_area=min_area)
    W, H = im.size
    cells = {}
    for c in cs:
        x0, y0, x1, y1 = c['box']
        key = (int((y0 + y1) / 2 / (H / rows)), int((x0 + x1) / 2 / (W / cols)))
        if key in cells:
            b = cells[key]['box']
            cells[key] = {'ids': cells[key]['ids'] + [c['id']], 'box': (min(b[0], x0), min(b[1], y0), max(b[2], x1), max(b[3], y1))}
        else:
            cells[key] = {'ids': [c['id']], 'box': c['box']}
    return im, lab, cells


def cell_img(im, lab, cell):
    return trim(crop(im, lab, cell['ids'], cell['box'], pad=2), pad=1)


# ------------------------------------------------------------------------------------------------------------- symbols
def compose(pieces, fill=FILL):
    """pieces: list of (name, img, (x, y) top-left in a work space, z). -> {name: (img, x, y)} placed on the 256 canvas
    so that the union's long side is FILL of the canvas and it is centred."""
    x0 = min(p[2][0] for p in pieces); y0 = min(p[2][1] for p in pieces)
    x1 = max(p[2][0] + p[1].width for p in pieces); y1 = max(p[2][1] + p[1].height for p in pieces)
    s = fill * 256 / max(x1 - x0, y1 - y0)
    ox = (256 - (x1 - x0) * s) / 2; oy = (256 - (y1 - y0) * s) / 2
    out = {}
    for name, img, (x, y), z in pieces:
        w, h = max(1, round(img.width * s)), max(1, round(img.height * s))
        out[name] = (img.resize((w, h), Image.LANCZOS), round(ox + (x - x0) * s), round(oy + (y - y0) * s), z)
    return out


def flatten(placed):
    can = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    for name, (img, x, y, z) in sorted(placed.items(), key=lambda kv: kv[1][3]):
        if z >= 0:
            can.alpha_composite(img, (x, y))
    return can


def long_fill(img):
    a = np.asarray(img)[..., 3] > 24
    ys, xs = np.nonzero(a)
    return max(xs.max() - xs.min() + 1, ys.max() - ys.min() + 1) / img.width, float(a.mean())


def build_sym(L):
    im, lab, cells = sheet_cells(os.path.join(RAW, 'b1_semboller.png'), 4, 3)
    C = {k: cell_img(im, lab, v) for k, v in cells.items()}
    chand, wildm, spider, cocoon = C[(0, 0)], C[(0, 1)], C[(0, 2)], C[(0, 3)]
    heart, vial, skull, rose = C[(1, 0)], C[(1, 1)], C[(1, 2)], C[(1, 3)]
    stem, mask, feathers, glasses = C[(2, 0)], C[(2, 1)], C[(2, 2)], C[(2, 3)]
    k2 = lambda n: trim(Image.open(os.path.join(K2, n + '.png')).convert('RGBA'), pad=1)

    def sc(img, w):
        return img.resize((max(1, round(w)), max(1, round(img.height * w / img.width))), Image.LANCZOS)

    def pink_centre(img):
        a = np.asarray(img).astype(int)
        m = (a[..., 3] > 200) & (a[..., 0] > 200) & (a[..., 1] < 170) & (a[..., 2] > 150)
        ys, xs = np.nonzero(m[: int(img.height * 0.7)])
        return (float(xs.mean()), float(ys.mean())) if len(xs) > 30 else (img.width / 2, img.height * 0.4)

    S = {}
    # letters: single glyph (the stage animates them with squash/stretch + shimmer)
    for sid, n in (('L1', '10'), ('L2', 'J'), ('L3', 'Q'), ('L4', 'K'), ('L5', 'A')):
        S[sid] = (n, compose([('glyph', k2(n), (0, 0), 1)]), {'glyph': [0.5, 1.0]})
    S['H5'] = ('GLASSES', compose([('body', glasses, (0, 0), 1)]), {'body': [0.5, 1.0]})
    S['H1'] = ('CHANDELIER', compose([('body', chand, (0, 0), 1)]), {'body': [0.5, 0.0]})
    # W: medallion + spider on the web centre
    sp = sc(spider, wildm.width * 0.5)
    cx, cy = wildm.width / 2, wildm.height * 0.42
    S['W'] = ('WILD', compose([('medallion', wildm, (0, 0), 1), ('spider', sp, (cx - sp.width / 2, cy - sp.height / 2), 2)]),
              {'medallion': [0.5, 1.0], 'spider': [0.5, 0.5]})
    # S: cocoon + heart light at the pink glow
    ht = sc(heart, cocoon.width * 0.3)
    px, py = pink_centre(cocoon)
    S['S'] = ('COCOON', compose([('cocoon', cocoon, (0, 0), 1), ('heart', ht, (px - ht.width / 2, py - ht.height / 2), 2)]),
              {'cocoon': [0.5, 1.0], 'heart': [0.5, 0.5]})
    # H3: heart bottle + skull stopper sitting in the neck
    a = np.asarray(vial)[..., 3] > 60
    top = int(np.nonzero(a.any(1))[0][0]); xs = np.nonzero(a[top + 6])[0]; ncx = (xs.min() + xs.max()) / 2
    sk = sc(skull, vial.width * 0.28)
    S['H3'] = ('VIAL', compose([('bottle', vial, (0, 0), 1), ('stopper', sk, (ncx - sk.width / 2, top + vial.height * 0.09 - sk.height), 2)]),
               {'bottle': [0.5, 1.0], 'stopper': [0.5, 1.0]})
    # H4: rose bloom over its stem
    st = sc(stem, rose.width * 0.95)
    a = np.asarray(st)[..., 3] > 60
    stop = int(np.nonzero(a.any(1))[0][0]); xs = np.nonzero(a[stop + 3])[0]; scx = (xs.min() + xs.max()) / 2
    S['H4'] = ('ROSE', compose([('stem', st, (rose.width / 2 - scx, rose.height * 0.72 - stop), 0), ('bloom', rose, (0, 0), 1)]),
               {'stem': [0.5, 0.0], 'bloom': [0.5, 0.92]})
    # H2: mask + feathers rising behind its upper right
    fe = sc(feathers, feathers.width * mask.height * 1.05 / feathers.height)
    S['H2'] = ('MASK', compose([('feathers', fe, (mask.width * 0.64 - fe.width / 2, mask.height * 0.4 - fe.height), 0), ('mask', mask, (0, 0), 1)]),
               {'feathers': [0.5, 1.0], 'mask': [0.5, 1.0]})

    out = {'canvas': 256, 'cell_game_px': GRID['cell'], 'fill_target': FILL, 'ids': {}}
    for sid, (name, placed, pivots) in S.items():
        full = flatten(placed)
        fl, _ = long_fill(full)
        if abs(fl - FILL) > 0.006:     # soft rays / feathers under the alpha threshold: refit on what is visible
            pieces = [(pn, img, (x, y), z) for pn, (img, x, y, z) in placed.items()]
            placed = compose(pieces, FILL * FILL / fl)
            S[sid] = (name, placed, pivots)
            full = flatten(placed)
        save(full, 'sym/%s.webp' % sid, q=92)
        fl, cov = long_fill(full)
        parts = {}
        if len(placed) > 1 or sid in ('H1', 'H5'):
            for pn, (img, x, y, z) in placed.items():
                rel = save(img, 'sym/c/%s_%s.webp' % (sid, pn), q=92)
                pv = pivots[pn]
                parts[pn] = {'tex': rel, 'box256': [x, y, img.width, img.height], 'size': [img.width, img.height], 'pivot': pv,
                             'xy': [round(x + pv[0] * img.width - 128, 1), round(y + pv[1] * img.height - 128, 1)], 'z': z}
        out['ids'][sid] = {'name': name, 'tex': 'sym/%s.webp' % sid, 'parts': parts, 'fill_long': round(fl, 3), 'coverage': round(cov, 3)}
    # chandelier flames as their own additive part (bright warm pixels of the painting), for a flicker
    body = placed_h1 = S['H1'][1]['body']
    a = np.asarray(body[0]).astype(float)
    hsv = np.asarray(body[0].convert('RGB').convert('HSV')).astype(float)
    m = (a[..., 3] > 100) & (hsv[..., 2] > 235) & (hsv[..., 1] > 60) & (hsv[..., 0] < 45)
    m = nd.binary_dilation(m, iterations=2)
    fl = np.zeros_like(a); fl[..., :3] = a[..., :3]; fl[..., 3] = np.where(m, a[..., 3], 0)
    fimg = Image.fromarray(fl.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    save(fimg, 'sym/c/H1_flames.webp', q=92)
    out['ids']['H1']['parts']['flames'] = {'tex': 'sym/c/H1_flames.webp', 'box256': [body[1], body[2], body[0].width, body[0].height],
                                          'size': [body[0].width, body[0].height], 'pivot': [0.5, 0.0], 'aux': True, 'blend': 'add',
                                          'xy': [round(body[1] + body[0].width / 2 - 128, 1), round(body[2] - 128, 1)],
                                          'note': 'same box as body; only the candle flames are opaque'}
    # dew drops (K2 cuts), 160 canvas; Queen Drop 200 canvas
    for n, cvs in (('DROP', 160), ('DROP_VIOLET', 160), ('DROP_RED', 160), ('QUEEN_DROP', 200)):
        g = k2(n)
        s = 0.9 * cvs / max(g.size)
        g = g.resize((round(g.width * s), round(g.height * s)), Image.LANCZOS)
        can = Image.new('RGBA', (cvs, cvs), (0, 0, 0, 0)); can.alpha_composite(g, ((cvs - g.width) // 2, (cvs - g.height) // 2))
        save(can, 'sym/%s.webp' % n, q=92)
        out['ids'][n] = {'tex': 'sym/%s.webp' % n, 'canvas': cvs, 'fill_long': 0.9}
    out['ids']['QUEEN_DROP']['note'] = 'face left plain for the counter; centre of the glass ~ (100, 118) in its 200 canvas'
    out['note'] = ('sprite = 256 canvas scaled to the cell (76 px); parts share the canvas: xy = pivot point relative to the canvas centre '
                   '(the Kukla symbol origin), size in canvas px, pivot 0..1 in the part box. Full picture = parts stacked by z.')
    L['sym'] = out
    print('sym', {k: v['fill_long'] for k, v in out['ids'].items()})


# ------------------------------------------------------------------------------------------------------------- frame
def remap(img, xs_src, xs_dst, ys_src, ys_dst, box, scale):
    """Piecewise-linear separable resample: output covers design box (x0, y0, x1, y1) at `scale` px per design px."""
    a = np.asarray(img.convert('RGBA')).astype(np.float32)
    a[..., :3] *= a[..., 3:4] / 255.0                     # premultiply (no dark fringes)
    x0, y0, x1, y1 = box
    W, H = int(round((x1 - x0) * scale)), int(round((y1 - y0) * scale))
    dx = x0 + (np.arange(W) + 0.5) / scale; dy = y0 + (np.arange(H) + 0.5) / scale

    def inv(v, src, dst):
        src, dst = np.array(src, float), np.array(dst, float)
        r = np.interp(v, dst, src)
        lo, hi = v < dst[0], v > dst[-1]
        r[lo] = src[0] + (v[lo] - dst[0]) * (src[1] - src[0]) / (dst[1] - dst[0])
        r[hi] = src[-1] + (v[hi] - dst[-1]) * (src[-1] - src[-2]) / (dst[-1] - dst[-2])
        return r
    sx = inv(dx, xs_src, xs_dst) - 0.5; sy = inv(dy, ys_src, ys_dst) - 0.5
    YY, XX = np.meshgrid(sy, sx, indexing='ij')
    out = np.stack([nd.map_coordinates(a[..., c], [YY, XX], order=1, mode='constant', cval=0) for c in range(4)], -1)
    al = out[..., 3:4]
    out[..., :3] = np.where(al > 0, out[..., :3] * 255.0 / np.maximum(al, 1e-3), 0)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')


def build_frame(L):
    src = Image.open(os.path.join(RAW, 'b2b_cerceve.png')).convert('RGBA')
    sp = (912 - 368) / (1395 - 140)                       # opening width scale
    sy = (616 - 148) / (1215 - 222)                       # opening height scale (pillars keep this, natural proportion)
    xs_src = [22, 140, 1395, 1513]; xs_dst = [368 - 118 * sy, 368, 912, 912 + 118 * sy]
    ys_src = [0, 222, 1215, 1248]; ys_dst = [148 - 222 * sy, 148, 616, 628]
    box = (300, 42, 980, 628)
    f = remap(src, xs_src, xs_dst, ys_src, ys_dst, box, TEX)
    a = np.asarray(f).copy()
    # the opening is empty: clear it exactly (inside x 368..912, y 148..616)
    ox0, oy0 = int((368 - box[0]) * TEX) + 1, int((148 - box[1]) * TEX) + 1
    ox1, oy1 = int((912 - box[0]) * TEX) - 1, int((616 - box[1]) * TEX) - 1
    inner = a[oy0:oy1, ox0:ox1, 3]
    leak = float((inner > 40).mean())
    a[oy0 + 30:oy1, ox0:ox1, 3] = np.where(a[oy0 + 30:oy1, ox0:ox1, 3] > 0, 0, 0)   # below the valance: nothing at all
    f = Image.fromarray(a)
    save(f, 'board/frame.webp', q=92)
    al = a[..., 3] > 40
    ys, xs = np.nonzero(al)
    L['frame'] = {'tex': 'board/frame.webp', 'x': box[0], 'y': box[1], 'w': box[2] - box[0], 'h': box[3] - box[1], 'texScale': TEX,
                  'opaque_box': [round(box[0] + xs.min() / TEX, 1), round(box[1] + ys.min() / TEX, 1), round(box[0] + (xs.max() + 1) / TEX, 1), round(box[1] + (ys.max() + 1) / TEX, 1)],
                  'opening': OPEN, 'pillars_outer_x': [round(xs_dst[0], 1), round(xs_dst[3], 1)], 'band_top_y': 90, 'sill': [616, 628],
                  'keystone': {'cx': 640, 'apex_y': round(ys_dst[0], 1), 'medallion_c': [640, 91], 'note': 'hidden behind the queen (torso z > frameZ); the Queen Drop counter hangs on her corset, slot "pendant" (640, 112)'},
                  'note': 'front layer over the symbols, inserted between the queen\'s parts: k.araya(frame, maskot.frameZ); the valance hangs to y 148',
                  'valance_leak_in_opening': round(leak, 4)}
    L['grid'] = GRID
    # the board backdrop: flat dark plum-black velvet behind the web (code-painted, V ~ 37)
    w, h = int(OPEN['w'] * TEX), int(OPEN['h'] * TEX)
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    fold = 0.06 * np.sin(xx / w * np.pi * 9) * (0.6 + 0.4 * np.sin(yy / h * 2.1))
    vig = 1 - 0.22 * (((xx / w - 0.5) * 2) ** 2 + ((yy / h - 0.45) * 2) ** 2)
    rng = np.random.default_rng(44)
    v = (0.145 * (1 + fold) * vig + rng.normal(0, 0.004, (h, w)))
    base = np.array(colorsys.hsv_to_rgb(290 / 360, 0.5, 1.0))
    rgb = np.clip(v[..., None] * base[None, None, :] * 255 * 1.15, 0, 255)
    bd = Image.fromarray(np.dstack([rgb, np.full((h, w), 255.0)]).astype(np.uint8), 'RGBA').filter(ImageFilter.GaussianBlur(2))
    save(bd, 'board/backdrop.webp', q=90)
    V = np.asarray(bd.convert('HSV'))[..., 2]
    L['backdrop'] = {'tex': 'board/backdrop.webp', 'x': OPEN['x'], 'y': OPEN['y'], 'w': OPEN['w'], 'h': OPEN['h'], 'mean_V': round(float(V.mean()), 1),
                     'note': 'behind the symbols and the silk threads (drawn by code); no cell boxes'}
    print('frame', L['frame']['opaque_box'], 'leak', leak, 'backdrop V', L['backdrop']['mean_V'])


# ------------------------------------------------------------------------------------------------------------- background
def build_bg(L):
    dim = lambda im: Image.fromarray(np.clip(np.asarray(im).astype(float) * 0.80, 0, 255).astype(np.uint8))   # calmer: V ~155
    land = dim(Image.open(os.path.join(RAW, 'b3_uzak.png')).convert('RGB').resize((1920, 1080), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6)))
    save(land, 'bg/far_land.webp', q=86)
    port = dim(Image.open(os.path.join(RAW, 'b4_uzak_dikey.png')).convert('RGB').resize((1080, 1920), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6)))
    save(port, 'bg/far_port.webp', q=86)
    im, lab, cs = comps(os.path.join(RAW, 'b6_dekor.png'), grow=8, min_area=2000)
    cs = sorted(cs, key=lambda c: (c['box'][0] + c['box'][2]) / 2)
    curtL = [c for c in cs if c['box'][0] < 50][0]; curtR = [c for c in cs if c['box'][2] > 1480][0]
    foot = [c for c in cs if c['box'][1] > 1200][0]
    mid = [c for c in cs if c not in (curtL, curtR, foot)][0]
    save(trim(crop(im, lab, [curtL['id']], curtL['box'], 0)), 'bg/curtain_L.webp', q=88)
    save(trim(crop(im, lab, [curtR['id']], curtR['box'], 0)), 'bg/curtain_R.webp', q=88)
    save(trim(crop(im, lab, [foot['id']], foot['box'], 2)), 'bg/footlights.webp', q=88)
    # chandelier and hanging spider touch through the silk thread: split at the thinnest run of rows (the thread)
    x0, y0, x1, y1 = mid['box']
    m = lab[y0:y1, x0:x1] == mid['id']
    m &= np.asarray(im)[y0:y1, x0:x1, 3] > 24
    widths = m.sum(1)
    rows = np.arange(len(widths))
    cand = [r for r in rows if 0.45 * len(widths) < r < 0.85 * len(widths) and 0 < widths[r] < 14]
    cut_y = int(np.median(cand)) if cand else int(0.66 * len(widths))
    a = np.asarray(crop(im, lab, [mid['id']], mid['box'], 0)).copy()
    top, bot = a.copy(), a.copy()
    top[cut_y:, :, 3] = 0; bot[:cut_y, :, 3] = 0
    chand = trim(Image.fromarray(top)); spider = trim(Image.fromarray(bot))
    save(chand, 'bg/chandelier.webp', q=88); save(spider, 'bg/spider_hang.webp', q=88)
    S = lambda img: list(img.size)
    cl = Image.open(os.path.join(ART, 'bg/curtain_L.webp')); cr = Image.open(os.path.join(ART, 'bg/curtain_R.webp'))
    ft = Image.open(os.path.join(ART, 'bg/footlights.webp'))
    L['background'] = {
        'far_land': {'tex': 'bg/far_land.webp', 'size_px': [1920, 1080], 'x': 0, 'y': 0, 'w': 1280, 'h': 720,
                     'note': 'blurred bright opera house; bottom 13% calm stage floor under the bar'},
        'far_port': {'tex': 'bg/far_port.webp', 'size_px': [1080, 1920], 'design': [720, 1280]},
        'z_order': ['far', 'spot beams + dust (code)', 'chandelier', 'curtain_L / curtain_R', 'spider_hang', 'footlights',
                    'mascot parts z < frameZ (abdomen, pillar legs)', 'board backdrop', 'silk threads + nodes (code)', 'symbols', 'drops',
                    'frame (k.araya(frame, frameZ))', 'mascot parts z > frameZ', 'Queen Drop counter (slot pendant)', 'logo', 'bar (kit)'],
        'props': {
            'curtain_L': {'tex': 'bg/curtain_L.webp', 'size_px': S(cl), 'x': -18, 'y': -24, 'w': round(cl.width * 0.52, 1), 'h': round(cl.height * 0.52, 1),
                          'pivot': [0.5, 0.0], 'motion': 'sway about the top: rot +-1.5 deg and skew 0.02, period 7-9 s; on bonus entry slide in to x 300 and back (curtain_swish)'},
            'curtain_R': {'tex': 'bg/curtain_R.webp', 'size_px': S(cr), 'x': 1298 - round(cr.width * 0.52, 1), 'y': -24, 'w': round(cr.width * 0.52, 1), 'h': round(cr.height * 0.52, 1),
                          'pivot': [0.5, 0.0], 'motion': 'mirror of curtain_L, phase offset 2.5 s'},
            'chandelier': {'tex': 'bg/chandelier.webp', 'size_px': S(chand), 'x': 1095, 'y': -6, 'w': round(chand.width * 0.30, 1), 'h': round(chand.height * 0.30, 1),
                           'pivot': [0.5, 0.0], 'anchor': 'top centre (chain end at the top edge)', 'motion': 'pendulum +-2.5 deg, period 6 s; candle glow flicker (add glow); Opening Night: rises/brightens'},
            'spider_hang': {'tex': 'bg/spider_hang.webp', 'size_px': S(spider), 'w': round(spider.width * 0.28, 1), 'h': round(spider.height * 0.28, 1),
                            'pivot': [0.5, 0.0], 'note': 'thread at the top of the texture; extend it with a code line to y 0', 'motion': 'every 5-12 s descends from y -60 to y 200-330 at x 140-250 or 1030-1140, spins slowly, climbs back'},
            'footlights': {'tex': 'bg/footlights.webp', 'size_px': S(ft), 'copies': [{'x': 30, 'y': 596, 'w': 260}, {'x': 990, 'y': 596, 'w': 260}],
                           'h_per_w': round(ft.height / ft.width, 4), 'motion': 'bulb glow (add) breathing, 3 s, staggered'},
        }}
    print('bg ok, spider cut row', cut_y)


# ------------------------------------------------------------------------------------------------------------- logo
def build_logo(L):
    im, lab, cs = comps(os.path.join(RAW, 'b5_logo.png'), grow=12, min_area=200)
    ids = [c['id'] for c in cs]
    box = (min(c['box'][0] for c in cs), min(c['box'][1] for c in cs), max(c['box'][2] for c in cs), max(c['box'][3] for c in cs))
    g = trim(crop(im, lab, ids, box, 4), pad=3)
    big = g.resize((1000, round(g.height * 1000 / g.width)), Image.LANCZOS)
    save(big, 'logo/logo.webp', q=92)
    save(g.resize((512, round(g.height * 512 / g.width)), Image.LANCZOS), 'logo/logo_512.webp', q=92)
    w = 272
    L['logo'] = {'tex': 'logo/logo.webp', 'size_px': list(big.size), 'x': 16, 'y': 12, 'w': w, 'h': round(w * big.height / big.width, 1),
                 'port': {'cx': 360, 'y': 30, 'w': 440}, 'spelling': 'TARANTULA / OVERTURE (checked by eye, full size)'}
    print('logo', big.size)


# ------------------------------------------------------------------------------------------------------------- bonus emblems + playbill
def build_bonus(L):
    im, lab, cells = sheet_cells(os.path.join(RAW, 'n1_amblemler.png'), 3, 3)
    names = {(0, 0): 'silk', (0, 1): 'bite', (0, 2): 'aria', (1, 0): 'duet', (1, 1): 'finale', (1, 2): 'black', (2, 0): 'mystery', (2, 1): 'opening'}
    out = {}
    for key, n in names.items():
        g = cell_img(im, lab, cells[key])
        s = 376 / max(g.size)
        g = g.resize((round(g.width * s), round(g.height * s)), Image.LANCZOS)
        can = Image.new('RGBA', (384, 384), (0, 0, 0, 0)); can.alpha_composite(g, ((384 - g.width) // 2, (384 - g.height) // 2))
        out[n] = save(can, 'bonus/%s.webp' % n, q=90)
    pb = cell_img(im, lab, cells[(2, 2)])
    save(pb, 'giris/playbill.webp', q=90)
    L['bonus'] = {'emblems': out, 'size_px': [384, 384],
                  'note': 'round medallions without text: silk = Silk Thread (ante), bite = One Bite, aria/duet/finale = Three Acts cards, black = Black Opera, mystery = Mystery Cocoon, opening = Opening Night (hidden)'}
    L.setdefault('giris', {})['playbill'] = {'tex': 'giris/playbill.webp', 'size_px': list(pb.size),
                                             'note': 'blank burgundy-gold playbill hanging from two silk threads (threads at its top corners); title + spin count go on its plain centre'}
    print('bonus', list(out))


# ------------------------------------------------------------------------------------------------------------- painted titles
def build_giris(L):
    im, lab, cs = comps(os.path.join(RAW, 'n2_yazilar.png'), grow=8, min_area=400)
    rows = {}
    for c in cs:
        cy = (c['box'][1] + c['box'][3]) / 2
        r = int(cy // 256)
        rows.setdefault(r, []).append(c)
    order = sorted(rows)
    assert len(order) == 6, [len(rows[r]) for r in order]
    names = {}
    r1 = sorted(rows[order[0]], key=lambda c: c['box'][0]); names['title_aria'] = [r1[0]]; names['title_duet'] = [r1[1]]
    r2 = sorted(rows[order[1]], key=lambda c: c['box'][0]); names['title_finale'] = [r2[0]]; names['title_encore'] = [r2[1]]
    names['title_bite'] = rows[order[2]]; names['title_fs'] = rows[order[3]]
    names['title_black'] = rows[order[4]]; names['title_opening'] = rows[order[5]]
    words = {'title_aria': 'ARIA', 'title_duet': 'DUET', 'title_finale': 'FINALE', 'title_encore': 'ENCORE', 'title_bite': 'ONE BITE',
             'title_fs': 'FREE SPINS', 'title_black': 'BLACK OPERA', 'title_opening': 'OPENING NIGHT'}
    G = L.setdefault('giris', {})
    for n, cl in names.items():
        box = (min(c['box'][0] for c in cl), min(c['box'][1] for c in cl), max(c['box'][2] for c in cl), max(c['box'][3] for c in cl))
        g = trim(crop(im, lab, [c['id'] for c in cl], box, 3), pad=2)
        save(g, 'giris/%s.webp' % n, q=90)
        G[n] = {'tex': 'giris/%s.webp' % n, 'size_px': list(g.size), 'text': words[n]}
    G['note'] = 'painted words in the logo lettering (title case on the sheet: "Finale", "Encore"...); spelling checked by eye'
    print('giris', {n: G[n]['size_px'] for n in names})


# ------------------------------------------------------------------------------------------------------------- fx (code-made)
def radial(size, power=2.0):
    yy, xx = np.mgrid[0:size, 0:size].astype(float)
    d = np.sqrt((xx - size / 2 + 0.5) ** 2 + (yy - size / 2 + 0.5) ** 2) / (size / 2)
    return np.clip(1 - d, 0, 1) ** power


def rgba(alpha, rgb=(255, 255, 255)):
    h, w = alpha.shape
    a = np.zeros((h, w, 4), np.uint8)
    a[..., 0], a[..., 1], a[..., 2] = rgb
    a[..., 3] = np.clip(alpha * 255, 0, 255).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')


def build_fx(L):
    F = {}
    F['glow'] = save(rgba(radial(256, 2.2)), 'fx/glow.webp')
    # 4-point spark
    n = 128; yy, xx = np.mgrid[0:n, 0:n].astype(float); cx = cy = n / 2 - 0.5
    dx, dy = np.abs(xx - cx) / (n / 2), np.abs(yy - cy) / (n / 2)
    star = np.clip(1 - (dx * 9 + dy) , 0, 1) ** 1.5 + np.clip(1 - (dy * 9 + dx), 0, 1) ** 1.5 + 0.8 * radial(n, 4)
    F['spark'] = save(rgba(np.clip(star, 0, 1)), 'fx/spark.webp')
    # silk tuft: a few soft curved white strands
    img = Image.new('RGBA', (160, 160), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    rng = np.random.default_rng(7)
    for i in range(9):
        pts = []
        a0 = rng.uniform(0, 2 * np.pi); r0 = rng.uniform(20, 60)
        for t in np.linspace(0, 1, 12):
            a = a0 + t * rng.uniform(1.5, 2.5); r = r0 * (0.3 + 0.7 * t)
            pts.append((80 + r * np.cos(a), 80 + r * np.sin(a)))
        d.line(pts, fill=(255, 250, 255, 200), width=2)
    F['silk_tuft'] = save(img.filter(ImageFilter.GaussianBlur(1.1)), 'fx/silk_tuft.webp')
    # rose petal
    img = Image.new('RGBA', (96, 96), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    d.ellipse((14, 22, 82, 74), fill=(178, 18, 44, 255), outline=(60, 6, 18, 255), width=3)
    d.ellipse((26, 30, 60, 52), fill=(222, 50, 74, 255))
    F['petal'] = save(img.filter(ImageFilter.GaussianBlur(0.8)), 'fx/petal.webp')
    # thin ring (drop join pulse)
    yy, xx = np.mgrid[0:192, 0:192].astype(float); r = np.sqrt((xx - 95.5) ** 2 + (yy - 95.5) ** 2)
    F['ring'] = save(rgba(np.clip(1 - np.abs(r - 80) / 7, 0, 1) ** 1.5), 'fx/ring.webp')
    # spot beam (vertical cone, top narrow), tint by code (violet left, crimson right)
    h, w = 1024, 384; yy, xx = np.mgrid[0:h, 0:w].astype(float)
    half = 18 + (w / 2 - 18) * (yy / h)
    cone = np.clip(1 - np.abs(xx - w / 2) / half, 0, 1) ** 1.6 * (0.35 + 0.65 * (1 - yy / h)) * np.clip(yy / 40, 0, 1)
    F['beam'] = save(rgba(cone * 0.9).filter(ImageFilter.GaussianBlur(6)), 'fx/beam.webp')
    L['fx'] = {k: {'tex': v} for k, v in F.items()}
    L['fx']['note'] = 'all white (tint by code) except petal; glow/spark/beam/ring use blend add'
    print('fx', list(F))


# ------------------------------------------------------------------------------------------------------------- measurements
def build_olcum(L):
    land = Image.open(os.path.join(ART, 'bg/far_land.webp')).convert('RGB').resize((1280, 720), Image.LANCZOS)
    V = np.asarray(land.convert('HSV'))[..., 2].astype(float)
    fr = L['frame']['opaque_box']
    mask = np.ones_like(V, bool); mask[int(fr[1]):int(fr[3]), int(fr[0]):int(fr[2])] = False; mask[634:, :] = False
    bgV = float(V[mask].mean())
    bdV = L['backdrop']['mean_V']
    # the board as the player sees it: backdrop + symbols in a checker of all 12 symbols
    board = Image.open(os.path.join(ART, L['backdrop']['tex'])).convert('RGBA').resize((OPEN['w'], OPEN['h']))
    ids = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1', 'W', 'S']
    for r in range(6):
        for c in range(7):
            s = Image.open(os.path.join(ART, 'sym/%s.webp' % ids[(r * 7 + c) % 12])).convert('RGBA').resize((76, 76), Image.LANCZOS)
            board.alpha_composite(s, (6 + c * 76, 6 + r * 76))
    boardV = float(np.asarray(board.convert('RGB').convert('HSV'))[..., 2].mean())
    top = 6.0
    L['olcum'] = {'board_group_box_y': [top, 628], 'board_group_height_pct_Y': round((628 - top) / 720 * 100, 1), 'frame_bottom_px': 628, 'bar_top_px': 634,
                  'frame_enters_bar': False, 'frame_width_pct_G': round((fr[2] - fr[0]) / 1280 * 100, 1),
                  'symbol_fill_long': {k: v['fill_long'] for k, v in L['sym']['ids'].items() if 'fill_long' in v and len(k) <= 2},
                  'bg_V_outside_frame': round(bgV, 1), 'backdrop_V': bdV, 'board_with_symbols_V': round(boardV, 1),
                  'bg_over_backdrop': round(bgV / bdV, 2), 'bg_over_board_with_symbols': round(bgV / boardV, 2)}
    print('olcum', json.dumps(L['olcum']))


STEPS = ['sym', 'frame', 'bg', 'logo', 'bonus', 'giris', 'fx', 'olcum']
if __name__ == '__main__':
    steps = [s for s in sys.argv[1:] if s in STEPS] or STEPS
    L = lay_load()
    for s in steps:
        globals()['build_' + s](L)
        lay_save(L)
    print('layout ->', LAYOUT)
