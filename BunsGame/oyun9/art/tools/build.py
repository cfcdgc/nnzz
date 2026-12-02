"""BG28 Genie Loophole - final art build (sanat ajanı, 2 Dec 2026).
  python art/tools/build.py sym        symbols -> game/assets/art/sym/*.webp + semboller.json + proof orkestra/kanit02/BG28-semboller2.jpg
Raw sheets live in art/gen/raw; sheets are cut by connected alpha islands (kesim.py), never along straight grid lines.
Design pixels are the 1280x720 landscape scene of the K2 layout: cell 84, board opening 504x504 at (388, 66)."""
import json, os, sys, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kesim

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.normpath(os.path.join(HERE, '..'))
GAME = os.path.normpath(os.path.join(ART, '..'))
RAW = os.path.join(ART, 'gen', 'raw')
OUT = os.path.join(GAME, 'game', 'assets', 'art')
KANIT = os.path.normpath(os.path.join(GAME, '..', '..', '..', 'orkestra', 'kanit02'))
FONT = os.path.normpath(os.path.join(GAME, '..', 'kit', 'v3', 'fonts', 'lilita-one-400-latin.woff2'))
CELL = 84
TEX = 256                          # symbol texture side (one cell)
BOARD = (26, 15, 36, 255)          # #1A0F24 plum velvet board panel

# symbol name -> (suggested math id, fill = long side / cell)
SYMS = {
    'ring':      ('H1', 0.90), 'carpet': ('H2', 0.90), 'potion': ('H3', 0.90), 'briefcase': ('H4', 0.90),
    'hourglass': ('H5', 0.90), 'wild': ('WILD', 0.93), 'bonus': ('BONUS', 0.93),
    'A': ('L5', 0.82), 'K': ('L4', 0.82), 'Q': ('L3', 0.82), 'J': ('L2', 0.82), '10': ('L1', 0.82),
}
HIGHS = ['ring', 'carpet', 'potion', 'briefcase', 'hourglass']
LOWS = ['A', 'K', 'Q', 'J', '10']


def save_webp(im, path, q=92):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, 'WEBP', quality=q, method=6)


def font(size):
    try: return ImageFont.truetype(FONT, size)
    except Exception: return ImageFont.load_default()


def cut_symbols():
    parts = kesim.grid_order(kesim.islands(Image.open(os.path.join(RAW, 'sembol_v2.png')), join=1), 2)
    names = ['ring', 'carpet', 'potion', 'briefcase', 'hourglass', 'wild', 'bonus']
    assert len(parts) == 7, len(parts)
    src = {n: p['img'] for n, p in zip(names, parts)}
    for n in LOWS:                                 # K2 velvet cushion letters (kept: high quality, owner-approved style)
        src[n] = Image.open(os.path.join(ART, 'k2', 'sembol', n + '.png')).convert('RGBA')
    return src


def colour_stats(im):
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    m = a[..., 3] > 0.5
    rgb = a[..., :3][m]
    mx, mn = rgb.max(1), rgb.min(1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    # dominant hue of saturated pixels
    sel = sat > 0.45
    hues = np.array([colorsys.rgb_to_hsv(*p)[0] * 360 for p in rgb[sel][::5]])
    h = float(np.argmax(np.bincount((hues // 20).astype(int), minlength=18)) * 20 + 10) if len(hues) else -1
    return {'lum': round(float(lum.mean()) * 100, 1), 'sat': round(float(sat.mean()) * 100, 1), 'hue': round(h)}


def build_sym():
    src = cut_symbols()
    od = os.path.join(OUT, 'sym'); os.makedirs(od, exist_ok=True)
    meta = {'cell_design_px': CELL, 'texture_px': TEX, 'symbols': {}}
    for n, (sid, fill) in SYMS.items():
        canvas = kesim.square(src[n], TEX, fill)
        save_webp(canvas, os.path.join(od, n + '.webp'))
        f = kesim.fit(src[n], TEX * fill)
        meta['symbols'][n] = {'id': sid, 'file': 'sym/' + n + '.webp', 'fill_long': fill,
                              'fill_w': round(f.width / TEX, 3), 'fill_h': round(f.height / TEX, 3),
                              'cover': round(float((np.asarray(canvas)[..., 3] > 128).mean()), 3), **colour_stats(src[n])}
    json.dump(meta, open(os.path.join(od, 'semboller.json'), 'w'), indent=1)
    proof_sym(src, meta)
    return meta


def place(dst, im, cx, cy, side, fill):
    f = kesim.fit(im, side * fill); dst.alpha_composite(f, (round(cx - f.width / 2), round(cy - f.height / 2)))


def proof_sym(src, meta):
    """One page: real-size 6x6 board (84 px cells), 60 px strip, numbers, and the old K2 highs for comparison."""
    GRID = [['ring', 'A', 'potion', '10', 'K', 'carpet'],
            ['Q', 'briefcase', 'J', 'hourglass', 'A', 'K'],
            ['carpet', '10', 'wild', 'Q', 'ring', 'J'],
            ['K', 'hourglass', 'A', 'bonus', '10', 'potion'],
            ['J', 'Q', 'ring', 'K', 'briefcase', 'A'],
            ['potion', 'carpet', '10', 'J', 'Q', 'hourglass']]
    W, H = 1220, 700
    pg = Image.new('RGBA', (W, H), (60, 200, 192, 255))          # turquoise wall behind, like the game
    d = ImageDraw.Draw(pg)
    bx, by = 24, 52; side = CELL * 6
    d.rounded_rectangle((bx - 14, by - 14, bx + side + 14, by + side + 14), 16, fill=(232, 179, 58, 255), outline=(20, 10, 30, 255), width=5)
    d.rectangle((bx, by, bx + side, by + side), fill=BOARD)
    for c in range(1, 6):
        d.line((bx + c * CELL, by, bx + c * CELL, by + side), fill=(120, 84, 40, 255), width=1)
    for r in range(6):
        for c in range(6):
            n = GRID[r][c]; place(pg, src[n], bx + c * CELL + CELL / 2, by + r * CELL + CELL / 2, CELL, SYMS[n][1])
    d.text((bx, 12), 'BG28 semboller v2: tahta gercek boy (hucre 84 px, 1280x720 tasarim pikseli)', font=font(20), fill=(20, 10, 30, 255))
    # right column: 84 px row of every symbol, 60 px strip, numbers
    rx = bx + side + 40
    order = HIGHS + ['wild', 'bonus'] + LOWS
    d.text((rx, 52), '84 px', font=font(18), fill=(20, 10, 30, 255))
    strip = Image.new('RGBA', (len(order) * 52 + 16, 200), BOARD); sd = ImageDraw.Draw(strip)
    for i, n in enumerate(order[:7]):
        place(strip, src[n], 8 + i * 86 + 43, 50, CELL, SYMS[n][1])
    for i, n in enumerate(order[7:]):
        place(strip, src[n], 8 + i * 86 + 43, 146, CELL, SYMS[n][1])
    pg.alpha_composite(strip.crop((0, 0, min(strip.width, 620), 200)) if strip.width > 620 else strip, (rx, 76))
    # 60 px strip (all 12)
    s60 = Image.new('RGBA', (12 * 50 + 10, 64), BOARD)
    for i, n in enumerate(order):
        place(s60, src[n], 5 + i * 50 + 25, 32, 60, SYMS[n][1])
    d.text((rx, 290), '60 px serit (50 px aralik)', font=font(18), fill=(20, 10, 30, 255))
    pg.alpha_composite(s60, (rx, 314))
    # numbers
    y = 392
    d.text((rx, y), 'sembol  kimlik  doluluk(uzun)  parlaklik  doygunluk  ton', font=font(15), fill=(20, 10, 30, 255)); y += 22
    for n in order:
        m = meta['symbols'][n]
        d.text((rx, y), f"{n:<10}{m['id']:<6} {m['fill_long']*100:.0f}%   L {m['lum']:.0f}   S {m['sat']:.0f}   h {m['hue']}", font=font(14), fill=(20, 10, 30, 255)); y += 18
    # old K2 highs for comparison
    old = ['contract', 'hourglass', 'sack', 'inkpot']
    oy = H - 70
    d.text((bx, oy - 26 + 0), 'eski K2 yuksekleri (atildi):', font=font(16), fill=(20, 10, 30, 255))
    ob = Image.new('RGBA', (4 * 66 + 8, 66), BOARD)
    for i, n in enumerate(old):
        place(ob, Image.open(os.path.join(ART, 'k2', 'sembol', n + '.png')).convert('RGBA'), 4 + i * 66 + 33, 33, 60, 0.88)
    pg.alpha_composite(ob, (bx + 250, oy - 30))
    os.makedirs(KANIT, exist_ok=True)
    pg.convert('RGB').save(os.path.join(KANIT, 'BG28-semboller2.jpg'), quality=86)


if __name__ == '__main__':
    what = sys.argv[1:] or ['sym']
    if 'sym' in what:
        m = build_sym()
        for n, v in m['symbols'].items(): print(n, v)
