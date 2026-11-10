"""Turn the painted source art in art/gen/src into the game's files (game/assets).
    python art/gen/build.py [symbols] [bg] [frame] [logo] [props] [top] [fx] [screens] [store]      (no names = everything)
The sources were painted with an image model from one style target (src/style-target.png); see art/gen/README.md."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import split, clean, fit_square, nine, _runs

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
OUT = os.path.join(HERE, '..', '..', 'game', 'assets')
want = sys.argv[1:]
on = lambda n: not want or n in want
src = lambda n: Image.open(os.path.join(SRC, n))


def grade(im, sat, hi, glob=1.0, dark=1.0):
    """Calm the brass: less saturation and softer highlights in the orange-yellow hues only (plus an overall trim for
    backgrounds). The raw model output glows too yellow next to the symbols."""
    rgba = im.convert('RGBA')
    hsv = np.asarray(rgba.convert('RGB').convert('HSV')).astype(np.float32) / 255
    h, s_, v = hsv[:, :, 0] * 360, hsv[:, :, 1], hsv[:, :, 2]
    m = np.clip((h - 12) / 10, 0, 1) * np.clip((66 - h) / 10, 0, 1) * np.clip((s_ - .2) / .3, 0, 1)
    s2 = s_ * (1 - sat * m) * glob
    v2 = (v - hi * m * np.clip((v - .5) / .5, 0, 1) * v) * dark
    out = np.stack([hsv[:, :, 0], np.clip(s2, 0, 1), np.clip(v2, 0, 1)], 2)
    rgb = Image.fromarray((out * 255 + .5).astype(np.uint8), 'HSV').convert('RGB')
    rgb.putalpha(rgba.getchannel('A'))
    return rgb


# which outputs get calmed, and how much: (saturation cut, highlight cut, overall saturation, overall brightness)
GRADE = [('ui/tier', (.12, .05, 1, 1)), ('ui/coin-heap', (.22, .12, .95, .95)), ('ui/ribbon', (.08, .03, 1, 1)), ('ui/star', (.06, .02, 1, 1)), ('ui/feat-card-gold', (.12, .05, 1, 1)), ('bg/', (.34, .20, .90, .93)), ('ui/slot-frame', (.32, .16, 1, 1)), ('ui/coin', (.10, .04, 1, 1)), ('ui/medal', (.14, .06, 1, 1)),
         ('ui/pill', (.22, .08, 1, 1)), ('ui/', (.28, .12, 1, 1))]


# pieces of earlier layouts that the game no longer uses: built by old sections, not written any more
RETIRED = {'ui/jar-front.webp', 'ui/jar-front-gold.webp', 'ui/intro-shelf.webp', 'ui/tag-paper.webp', 'ui/tag-paper-purple.webp', 'ui/flask-glass.webp',
           'ui/medal-bezel.webp', 'ui/coin-pile.webp', 'ui/ribbon-gold.webp', 'ui/star-on.webp', 'ui/star-off.webp'}


def save(im, rel, **kw):
    if rel in RETIRED:
        return
    for k, g in GRADE:
        if rel.startswith(k):
            im = grade(im, *g)
            break
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if rel.endswith('.jpg'):
        im.convert('RGB').save(p, quality=kw.get('q', 86), optimize=True, progressive=True)
    elif rel.endswith('.webp'):
        im.save(p, quality=kw.get('q', 90), method=6)
    else:
        im.save(p, optimize=True)
    print(f'{rel:34s} {im.size[0]}x{im.size[1]}  {os.path.getsize(p) // 1024} KB')


def sheet(name, rows, keys, size=360, fill=0.94):
    parts = split(clean(src(name).convert('RGBA')), rows)
    assert len(parts) >= len([k for k in keys if k]), (name, len(parts))
    for k, p in zip(keys, parts):
        if k:
            save(fit_square(p, size, fill), f'sym/{k}.webp', q=92)


if on('symbols'):
    sheet('sym_low.png', 2, ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'])
    sheet('sym_high.png', 2, ['H1', 'H2', 'H3', 'H4', 'S', 'HID'])
    sheet('sym_spec.png', 2, ['G', 'M', 'A', 'X'], fill=0.96)
    sheet('sym_orbs.png', 2, ['B0', 'B1', 'B2', 'B3', 'B4', None], fill=0.98)

if on('bg'):
    # landscape plate: the stage is 1280x780; crop the 3:2 painting to that shape
    b = src('bg_land.png').convert('RGB')
    h = round(b.width * 780 / 1280)
    top = 70
    b = b.crop((0, top, b.width, top + h)).resize((1920, 1170), Image.LANCZOS)
    save(b, 'bg/lab-plate.jpg', q=88)
    # wide and tall screens: the plate mirrored around itself (3x3), darker and softer, at a third of the size (it is only seen blurred at the screen edges)
    s = b.resize((640, 390), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
    s = ImageEnhance.Brightness(s).enhance(0.72)
    fx, fy = s.transpose(Image.FLIP_LEFT_RIGHT), s.transpose(Image.FLIP_TOP_BOTTOM)
    fxy = fx.transpose(Image.FLIP_TOP_BOTTOM)
    w = Image.new('RGB', (640 * 3, 390 * 3))
    for j, row in enumerate([(fxy, fy, fxy), (fx, s, fx), (fxy, fy, fxy)]):
        for i, t in enumerate(row):
            w.paste(t, (i * 640, j * 390))
    save(w, 'bg/lab-wide.jpg', q=78)
    # phone plate: #bgP is 780x1510
    p = src('bg_port.png').convert('RGB')
    ww = round(p.height * 780 / 1510)
    p = p.crop(((p.width - ww) // 2, 0, (p.width - ww) // 2 + ww, p.height))
    save(p.resize((1170, 2265), Image.LANCZOS), 'bg/lab-portrait.jpg', q=86)


def stretch(im, axis, bands, extra):
    """Lengthen (or shorten, extra < 0) the image along `axis` (0 = x, 1 = y) by resizing only the plain `bands`
    [(a, b), ...] in source pixels, so round details outside them keep their shape."""
    total = sum(b - a for a, b in bands)
    pieces, pos = [], 0
    for a, b in sorted(bands):
        pieces += [(pos, a, a - pos), (a, b, round((b - a) * (1 + extra / total)))]
        pos = b
    size = im.size[axis]
    pieces.append((pos, size, size - pos))
    new = sum(p[2] for p in pieces)
    out = Image.new('RGBA', (new, im.height) if axis == 0 else (im.width, new), (0, 0, 0, 0))
    at = 0
    for a, b, n in pieces:
        if b <= a or n <= 0:
            continue
        box = (a, 0, b, im.height) if axis == 0 else (0, a, im.width, b)
        part = im.crop(box).resize((n, im.height) if axis == 0 else (im.width, n), Image.LANCZOS)
        out.paste(part, (at, 0) if axis == 0 else (0, at))
        at += n
    return out


def bbox_solid(im, alpha=120):
    a = np.asarray(im)[:, :, 3] > alpha
    ys, xs = np.nonzero(a.any(1))[0], np.nonzero(a.any(0))[0]
    return xs[0], ys[0], xs[-1] + 1, ys[-1] + 1


if on('frame'):
    # The frame art has an empty opening (x 112..1142, y 241..997 in the source). The game's grid opening is
    # 623.5 x 523.4 px in #frame's own units, at (22, 32.6). Scale by width, then lengthen the plain pipe runs
    # between the side rivets so the valve wheel and gauge stay round.
    f = clean(src('frame2.png').convert('RGBA'))
    HX0, HX1, HY0, HY1 = 112, 1142, 241, 997
    TW, TH, TX, TY = 623.5, 523.4, 22.0, 32.6
    s = TW / (HX1 - HX0)
    extra = TH / s - (HY1 - HY0)
    f = stretch(f, 1, [(350, 450), (520, 590)], extra)
    HY1 += extra
    x0, y0, x1, y1 = bbox_solid(f)
    f = f.crop((x0, y0, x1, y1))
    k = 2 * s                                  # 2x pixels per #frame unit
    W, H = round(f.width * k), round(f.height * k)
    art = f.resize((W, H), Image.LANCZOS)
    # dark board face behind the opening, with soft column bands
    hx, hy = (HX0 - x0) * k, (HY0 - y0) * k
    face = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    px = np.zeros((H, W, 4), np.uint8)
    yy, xx = np.mgrid[0:H, 0:W]
    inside = (xx > hx - 14) & (xx < hx + TW * 2 + 14) & (yy > hy - 14) & (yy < hy + TH * 2 + 14)
    col = ((xx - hx - 16) // (TW * 2 - 32) * 0 + ((xx - hx - 15.5) / ((TW * 2 - 31) / 6)).astype(int)) % 2
    shade = 1 - 0.35 * ((yy - hy) / (TH * 2)).clip(0, 1)
    for c, (a, b) in enumerate([(30, 36), (18, 23), (58, 66)]):
        px[:, :, c] = np.where(col == 0, a, b) * shade
    px[:, :, 3] = np.where(inside, 236, 0)
    face = Image.fromarray(px)
    face.alpha_composite(art)
    save(face, 'ui/slot-frame.webp', q=92)
    print(f'  #frame::before  left:{TX - (HX0 - x0) * s:.1f}px  top:{TY - (HY0 - y0) * s:.1f}px  width:{W / 2:.1f}px  height:{H / 2:.1f}px')

if on('logo'):
    l = clean(src('logo.png').convert('RGBA'))
    l = l.crop(l.getbbox())
    l.thumbnail((720, 720), Image.LANCZOS)
    save(l, 'logo/logo.webp', q=92)

if on('props'):
    board, closed, opened = split(clean(src('props.png').convert('RGBA')), 1)
    # Lab Notes clipboard: widen the parchment over the wood (the live text needs the room), keep the metal clip,
    # then shorten a plain stretch of paper so the board is not taller than its place on the wall.
    d = np.asarray(board).astype(int)
    cream = (d[:, :, 3] > 200) & (d[:, :, 0] > 196) & (d[:, :, 1] > 160) & (d[:, :, 2] > 105) & (d[:, :, 0] - d[:, :, 2] < 110)
    cream[:92] = False
    m = Image.fromarray((cream * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    paper = Image.new('RGBA', board.size, (0, 0, 0, 0))
    paper.paste(board, (0, 0), m)
    pb = paper.getbbox()
    paper = paper.crop(pb)
    nw = board.width - 44
    paper = paper.resize((nw, paper.height), Image.LANCZOS)
    clipart = board.crop((90, 0, 330, 150))
    cd = np.asarray(clipart).astype(int)
    metal = (cd[:, :, 3] > 120) & ~((cd[:, :, 0] > 196) & (cd[:, :, 1] > 160) & (cd[:, :, 2] > 105))
    metal[100:] &= (cd[100:, :, 0] - cd[100:, :, 2] < 95)      # below the clip only its grey-brass shadow line counts
    out = board.copy()
    out.alpha_composite(paper, ((board.width - nw) // 2, pb[1]))
    out.paste(clipart, (90, 0), Image.fromarray((metal * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)))
    out = stretch(out, 1, [(250, 560)], -110)
    out = out.resize((round(out.width * 1.12), round(out.height * 1.12)), Image.LANCZOS)
    save(out, 'ui/notes-board.webp', q=92)
    print('  board size', out.size, 'paper x', (board.width - nw) // 2 * 1.12, 'paper top', pb[1] * 1.12)
    for im, n in ((closed, 'door-closed'), (opened, 'door-open')):
        im = im.resize((round(im.width * 0.6), round(im.height * 0.6)), Image.LANCZOS)
        save(im, f'bg/{n}.webp', q=92)

if on('top'):
    parts = split(clean(src('ui_top.png').convert('RGBA')), 3)
    both, port, badge = parts[0], parts[1], parts[2]
    a = np.asarray(both)[:, :, 3] > 120
    gap = [y for y in range(60, 300) if a[y].sum() < both.width * 0.2]
    bar = both.crop((0, 0, both.width, gap[0]))
    bar = bar.crop(bbox_solid(bar))
    rows = np.nonzero(a.sum(1) > both.width * 0.6)[0]
    sy0 = min(y for y in rows if y > gap[-1])
    sign = both.crop((0, sy0 - 26, both.width, both.height))
    sign = sign.crop(bbox_solid(sign))
    print('  bar', bar.size, 'sign', sign.size)

    def window(im):
        d = np.asarray(im).astype(int)
        w = (d[:, :, 3] > 200) & (d[:, :, 0] < 120) & (d[:, :, 1] < 70) & (d[:, :, 2] > 40)
        ys, xs = np.nonzero(w.sum(1) > im.width * .3)[0], np.nonzero(w.sum(0) > im.height * .3)[0]
        return xs[0], ys[0], xs[-1] + 1, ys[-1] + 1

    # Fizz Rail housing: #rail is 599 x 71 px, its glass tube sits at x 76..512, y 16..56
    save(nine(bar, window(bar), (1198, 142), (150, 30, 1026, 114)), 'ui/rail-bar.webp', q=92)
    # win plank: 290 x 58
    sw = window(sign)
    save(nine(sign, sw, (640, 136), (round(sw[0] * .47), round(sw[1] * .47), 640 - round((sign.width - sw[2]) * .47), 136 - round((sign.height - sw[3]) * .47))), 'ui/plank.webp', q=92)
    c = port.width // 2
    g = port.crop((c - port.height // 2, 0, c + port.height // 2, port.height)).resize((220, 220), Image.LANCZOS)
    save(g, 'ui/rail-gauge.webp', q=92)
    bw = window(badge)
    k = 0.2                                    # thin brass rim: the plaque must leave room for its text
    save(nine(badge, bw, (176, 120), (round(bw[0] * k), round(bw[1] * k), 176 - round((badge.width - bw[2]) * k), 120 - round((badge.height - bw[3]) * k))), 'ui/rail-cap.webp', q=92)

if on('fx'):
    for n, p in zip(['spark', 'bubble', 'splash', 'ring', 'drops', 'rays'], split(clean(src('fx.png').convert('RGBA')), 2)):
        save(fit_square(p, 256, 1.0), f'fx/{n}.webp', q=90)


def punch(im, cx, cy, r, soft=3):
    """Cut a round opening (the flat disc the painter left) so live liquid and numbers show through."""
    d = np.asarray(im).copy()
    yy, xx = np.mgrid[0:im.height, 0:im.width]
    dist = np.hypot(xx - cx, yy - cy)
    d[:, :, 3] = (d[:, :, 3] * ((dist - (r - soft)) / soft).clip(0, 1)).astype(np.uint8)
    return Image.fromarray(d)


if on('screens'):
    # win medal: disc centre (627, 635), radius 400 in the source; the game's disc is 326 px across
    m = punch(clean(src('medal.png').convert('RGBA')), 627, 635, 394)
    k = 326 / 788
    print(f'  .ringM .bez  left:{195 - 627 * k:.1f}px top:{195 - 635 * k:.1f}px size:{1254 * k:.1f}px')
    save(m.resize((1040, 1040), Image.LANCZOS), 'ui/medal-bezel.webp', q=92)
    # bonus flask: body centre (626, 786), radius 320; the game's bulb is 250 px, opening 240
    f = punch(clean(src('flask.png').convert('RGBA')), 626, 786, 312)
    k = 240 / 624
    print(f'  .bulb::after  left:{125 - 626 * k:.1f}px top:{125 - 786 * k:.1f}px size:{1254 * k:.1f}px')
    save(f.resize((960, 960), Image.LANCZOS), 'ui/flask-glass.webp', q=92)
    w = clean(src('winfx.png').convert('RGBA'))
    col = (np.asarray(w)[:, :, 3] > 60).sum(0)
    cut = 500 + int(np.argmin(col[500:1000]))          # the emptiest column between the two items
    rays, pile = w.crop((0, 0, cut, w.height)), w.crop((cut, 0, w.width, w.height))
    rays, pile = rays.crop(rays.getbbox()), pile.crop(bbox_solid(pile, 60))
    save(fit_square(rays, 768, 1.0), 'fx/win-rays.webp', q=88)
    pile.thumbnail((640, 640), Image.LANCZOS)
    save(pile, 'ui/coin-pile.webp', q=92)

if on('store'):
    # store art for the Engine game page (art/out): finished cover and tile, plus the layers for Studio's editor
    ART = os.path.join(HERE, '..', 'out')

    def out(im, name):
        im.save(os.path.join(ART, name), optimize=True)
        print(f'art/out/{name:28s} {im.size[0]}x{im.size[1]}')

    c = src('store_cover.png').convert('RGB')
    out(c.crop((0, 16, 1536, 16 + 864)).resize((1280, 720), Image.LANCZOS), 'preview-cover-16x9.png')
    t = src('store_tile.png').convert('RGB')
    out(t.crop((0, 40, 1024, 40 + 1365)).resize((816, 1092), Image.LANCZOS), 'preview-tile-3x4.png')
    b = src('bg_land.png').convert('RGB')
    out(b.crop((0, 80, 1536, 80 + 864)).resize((1920, 1080), Image.LANCZOS), 'background-16x9.png')
    p = src('bg_port.png').convert('RGB')
    out(p.crop((0, 83, 1024, 83 + 1370)).resize((1224, 1638), Image.LANCZOS), 'background-3x4.png')
    # foreground layer for the Studio tile editor: the character with a few key symbols and NO wording
    # (the editor adds the title itself; the tile rules forbid extra text in the artwork)
    fg = Image.new('RGBA', (1400, 1400), (0, 0, 0, 0))
    sheet_hi = split(clean(src('sym_high.png').convert('RGBA')), 2)
    orbs = split(clean(src('sym_orbs.png').convert('RGBA')), 2)
    for im, size, pos in ((sheet_hi[4], 430, (40, 900)), (orbs[4], 400, (960, 120)), (sheet_hi[0], 360, (60, 180)), (sheet_hi[3], 330, (1030, 980))):
        im = im.copy(); im.thumbnail((size, size), Image.LANCZOS)
        fg.alpha_composite(im, pos)
    doc = Image.open(os.path.join(OUT, 'char', 'scientist.webp')).convert('RGBA')
    doc = doc.resize((round(doc.width * 1300 / doc.height), 1300), Image.LANCZOS)
    fg.alpha_composite(doc, ((1400 - doc.width) // 2, 70))
    out(fg, 'foreground.png')
    # tile version: the title covers the lower part of a tile, so the character is drawn large from the waist up
    ft = Image.new('RGBA', (1400, 1400), (0, 0, 0, 0))
    for im, size, pos in ((orbs[4], 400, (985, 190)), (sheet_hi[0], 360, (20, 330))):
        im = im.copy(); im.thumbnail((size, size), Image.LANCZOS)
        ft.alpha_composite(im, pos)
    big = Image.open(os.path.join(OUT, 'char', 'scientist.webp')).convert('RGBA')
    big = big.resize((round(big.width * 2050 / big.height), 2050), Image.LANCZOS)
    x = (1400 - big.width) // 2
    ft.alpha_composite(big.crop((max(0, -x), 0, min(big.width, 1400 - x), 1400)), (max(0, x), 40))
    out(ft.crop((0, 0, 1400, 1400)), 'foreground-tile.png')

if on('controls'):
    # control bar pieces: painted spin button, bar plate, small button plate and the buy-feature badge
    sp = clean(src('spinbtn.png').convert('RGBA'))
    sp = sp.crop(bbox_solid(sp))
    save(fit_square(sp, 320, 1.0), 'ui/spin.webp', q=92)
    parts = split(clean(src('ui_top.png').convert('RGBA')), 3)
    both, port, badge = parts[0], parts[1], parts[2]
    a = np.asarray(both)[:, :, 3] > 120
    gap = [y for y in range(60, 300) if a[y].sum() < both.width * 0.2]
    rows = np.nonzero(a.sum(1) > both.width * 0.6)[0]
    sy0 = min(y for y in rows if y > gap[-1])
    sign = both.crop((0, sy0 - 26, both.width, both.height))
    sign = sign.crop(bbox_solid(sign))

    def window(im):
        d = np.asarray(im).astype(int)
        w = (d[:, :, 3] > 200) & (d[:, :, 0] < 120) & (d[:, :, 1] < 70) & (d[:, :, 2] > 40)
        ys, xs = np.nonzero(w.sum(1) > im.width * .3)[0], np.nonzero(w.sum(0) > im.height * .3)[0]
        return xs[0], ys[0], xs[-1] + 1, ys[-1] + 1

    sw = window(sign)
    k = 0.3                                          # slim brass rim around the 720 x 66 bar
    save(nine(sign, sw, (1440, 132), (round(sw[0] * k), round(sw[1] * k), 1440 - round((sign.width - sw[2]) * k), 132 - round((sign.height - sw[3]) * k))), 'ui/bar.webp', q=92)
    bw = window(badge)
    k = 0.2
    save(nine(badge, bw, (120, 120), (round(bw[0] * k), round(bw[1] * k), 120 - round((badge.width - bw[2]) * k), 120 - round((badge.height - bw[3]) * k))), 'ui/btn.webp', q=92)
    c = port.width // 2
    save(port.crop((c - port.height // 2, 0, c + port.height // 2, port.height)).resize((360, 360), Image.LANCZOS), 'ui/buy-badge.webp', q=92)

if on('lettering'):
    # painted word-art titles, number glyphs, dialog panel and pill buttons (11 Nov 2026)
    def bands(im, min_gap=10, min_size=40):
        a = np.asarray(im)[:, :, 3] > 120
        return [r for r in _runs(a.any(axis=1), min_gap) if r[1] - r[0] >= min_size]

    def row(im, y0, y1, pad=6):
        a = np.asarray(im)[y0:y1, :, 3] > 120
        xs = np.nonzero(a.any(axis=0))[0]
        return im.crop((max(0, xs[0] - pad), max(0, y0 - pad), min(im.width, xs[-1] + 1 + pad), min(im.height, y1 + pad)))

    TITLES = {'t_gold': ['big-win', 'max-win', 'hidden-lab'], 't_pink': ['mega-win', 'super-lab-bonus'],
              't_green': ['epic-win', 'lab-bonus', 'welcome-to-the-lab'], 't_cyan': ['orb-storm', 'buy-features', 'features'],
              't_stage': ['stage-1', 'stage-2', 'stage-3', 'stage-4', 'stage-5'],
              't_feat': ['cluster-bursts', 'fizz-orbs', 'max', 'fizz-rail'], 't_white': ['free-spins', 'you-won', 'total-win']}
    for name, keys in TITLES.items():
        im = clean(src(name + '.png').convert('RGBA'))
        bs = bands(im)
        if len(bs) != len(keys):                     # rows touch (bubbles): cut at the emptiest line between equal parts
            prof = (np.asarray(im)[:, :, 3] > 120).sum(1)
            y0, y1 = bs[0][0], bs[-1][1]
            step = (y1 - y0) / len(keys)
            cuts = [y0] + [int(c - step * .3 + np.argmin(prof[int(c - step * .3):int(c + step * .3)])) for c in (y0 + step * i for i in range(1, len(keys)))] + [y1]
            bs = list(zip(cuts[:-1], cuts[1:]))
        for (y0, y1), k in zip(bs, keys):
            t = row(im, y0, y1, pad=0 if len(bs) > 3 else 6)
            if t.height > 180:
                t = t.resize((round(t.width * 180 / t.height), 180), Image.LANCZOS)
            save(t, f'title/{k}.webp', q=84)
    # number glyphs: one common scale, every glyph on a canvas of the digit height so baselines line up
    im = clean(src('digits.png').convert('RGBA'))
    bs = bands(im)
    assert len(bs) == 3, bs
    a = np.asarray(im)[:, :, 3] > 120
    H = 150
    dh = max(bs[0][1] - bs[0][0], bs[1][1] - bs[1][0])
    k = (H - 8) / dh
    names = [list('01234'), list('56789'), ['x', 'plus', 'comma', 'dot']]
    for (y0, y1), ks in zip(bs, names):
        cols = [c for c in _runs(a[y0:y1].any(axis=0), 2) if c[1] - c[0] >= (60 if ks[0].isdigit() else 12)]
        while len(cols) < len(ks):                   # two glyphs touch: cut the widest run at its thinnest column
            i = max(range(len(cols)), key=lambda j: cols[j][1] - cols[j][0])
            x0, x1 = cols[i]
            w = x1 - x0
            prof = a[y0:y1, x0 + int(w * .3):x0 + int(w * .7)].sum(0)
            m = x0 + int(w * .3) + int(np.argmin(prof))
            cols[i:i + 1] = [(x0, m), (m, x1)]
        assert len(cols) == len(ks), (ks, cols)
        for (x0, x1), n in zip(cols, ks):
            ys = np.nonzero(a[y0:y1, x0:x1].any(axis=1))[0]
            g = im.crop((x0 - 4, y0 + ys[0] - 4, x1 + 4, y0 + ys[-1] + 5))
            g = g.resize((max(1, round(g.width * k)), max(1, round(g.height * k))), Image.LANCZOS)
            c = Image.new('RGBA', (g.width, H), (0, 0, 0, 0))
            top = (H - g.height) // 2 if n in ('x', 'plus') or n.isdigit() else (H - 10 - g.height if n == 'dot' else H - g.height)
            c.alpha_composite(g, (0, max(0, top)))
            save(c, f'num/{n}.webp', q=90)
    # currency symbols in the same lettering (their own sheet, scaled to the digit height)
    im = clean(src('cur.png').convert('RGBA'))
    a = np.asarray(im)[:, :, 3] > 120
    y0, y1 = max(bands(im), key=lambda r: r[1] - r[0])
    cols = [c for c in _runs(a[y0:y1].any(axis=0), 2) if c[1] - c[0] >= 60]
    assert len(cols) == 4, cols
    k = (H - 8) / (y1 - y0)
    for (x0, x1), n in zip(cols, ['usd', 'eur', 'gbp', 'jpy']):
        ys = np.nonzero(a[y0:y1, x0:x1].any(axis=1))[0]
        g = im.crop((x0 - 4, y0 + ys[0] - 4, x1 + 4, y0 + ys[-1] + 5))
        g = g.resize((max(1, round(g.width * k)), max(1, round(g.height * k))), Image.LANCZOS)
        c = Image.new('RGBA', (g.width, H), (0, 0, 0, 0))
        c.alpha_composite(g, (0, max(0, (H - g.height) // 2)))
        save(c, f'num/{n}.webp', q=90)
    p = clean(src('ui_panel.png').convert('RGBA'))
    p = p.crop(bbox_solid(p))
    p = p.resize((round(p.width * 0.5), round(p.height * 0.5)), Image.LANCZOS)
    save(p, 'ui/panel.webp', q=92)
    b = clean(src('ui_btns.png').convert('RGBA'))
    bs = bands(b)
    assert len(bs) == 4, bs
    for (y0, y1), n in zip(bs, ['green', 'pink', 'purple', 'gold']):
        t = row(b, y0, y1, pad=0)
        t = t.resize((round(t.width * 120 / t.height), 120), Image.LANCZOS)
        save(t, f'ui/pill-{n}.webp', q=92)

if on('screens2'):
    # welcome feature cards, award ribbons and win stars (11 Nov 2026)
    r = split(clean(src('ribbons.png').convert('RGBA')), 3)
    assert len(r) == 4, len(r)
    for im, n, h in zip(r, ['ribbon-pink', 'ribbon-gold', 'star-on', 'star-off'], [150, 150, 160, 160]):
        im = im.crop(bbox_solid(im))
        save(im.resize((round(im.width * h / im.height), h), Image.LANCZOS), f'ui/{n}.webp', q=90)

if on('screens3'):
    # redesigned welcome, win and bonus-start screens (11 Nov 2026); mock_*.png in src are the layout targets
    def fitw(im, w):
        im = im.crop(bbox_solid(im))
        return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)

    pl = split(clean(src('w_plates.png').convert('RGBA')), 3)
    assert len(pl) == 3, len(pl)
    for im, n, w in zip(pl, ['feat-panel', 'win-plaque', 'win-tube'], [1000, 1100, 1000]):
        save(fitw(im, w), f'ui/{n}.webp', q=90)
    bd = split(clean(src('w_badges.png').convert('RGBA')), 2)
    assert len(bd) == 6, len(bd)
    for im, n in zip(bd, ['tier0', 'tier1', 'tier2', 'tier0-off', 'tier1-off', 'tier2-off']):
        save(fit_square(im.crop(bbox_solid(im)), 220, 1.0), f'ui/{n}.webp', q=90)
    ch = split(clean(src('w_chars.png').convert('RGBA')), 1)
    assert len(ch) == 2, len(ch)
    for im, n in zip(ch, ['cheer', 'lever']):
        im = im.crop(bbox_solid(im))
        save(im.resize((round(im.width * 760 / im.height), 760), Image.LANCZOS), f'char/{n}.webp', q=90)
    save(fitw(clean(src('w_cauldron.png').convert('RGBA')), 900), 'ui/cauldron-big.webp', q=90)
    save(fitw(clean(src('w_heap.png').convert('RGBA')), 1800), 'ui/coin-heap.webp', q=88)
    im = clean(src('t_welcome.png').convert('RGBA'))
    a = np.asarray(im)[:, :, 3] > 120
    bs = [r for r in _runs(a.any(axis=1), 6) if r[1] - r[0] >= 30]
    while len(bs) > 3:                               # the two lines of a block are closer than the blocks are
        g = [bs[i + 1][0] - bs[i][1] for i in range(len(bs) - 1)]
        i = int(np.argmin(g))
        bs[i:i + 2] = [(bs[i][0], bs[i + 1][1])]
    assert len(bs) == 3, bs
    for (y0, y1), n in zip(bs, ['orbs-up-to-1000x', 'free-spins-5-stages', 'win-up-to-25000x']):
        xs = np.nonzero(a[y0:y1].any(axis=0))[0]
        t = im.crop((xs[0] - 6, y0 - 6, xs[-1] + 7, y1 + 6))
        save(t.resize((round(t.width * 240 / t.height), 240), Image.LANCZOS), f'title/{n}.webp', q=86)
