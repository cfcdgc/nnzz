"""K2 code layout for Werewolf Curfew (no image model calls).
Cuts the 12 symbols out of raw/semboller_v1.png (4x3 grid, transparent), then builds:
  ../k2/semboller.png        the symbol sheet (copy of the raw sheet)
  ../k2/semboller-tahta.png  6x5 board at 100 px cells + a 60 px strip of every symbol
  ../k2/k2-dizilim.png       the K2 frame scaled so the board ends at 88% Y, interior repainted flat,
                             symbols placed by code at FILL of the cell
Prints the boxes used for the measurement script.
"""
import os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
K2 = os.path.join(HERE, '..', 'k2')
FILL = 0.88
NAMES = ['10', 'J', 'Q', 'K', 'A', 'HOOD', 'WOLFSBANE', 'TORCH', 'BULLET', 'LAMB', 'WILD', 'BONUS']
GRID = [['A', 'HOOD', '10', 'TORCH', 'K', 'J'],
        ['WOLFSBANE', 'Q', 'WILD', 'J', 'BULLET', '10'],
        ['K', 'LAMB', 'A', 'BONUS', 'Q', 'HOOD'],
        ['TORCH', 'J', 'BULLET', 'K', 'A', 'WOLFSBANE'],
        ['10', 'BONUS', 'Q', 'LAMB', 'J', 'A']]
BOARD = (26, 24, 38)  # flat dark plank colour (V ~0.15, the 3-star reel floor band is 21-38/255)


def cut_symbols():
    sheet = Image.open(os.path.join(HERE, 'raw', 'semboller_v1.png')).convert('RGBA')
    sheet.save(os.path.join(K2, 'semboller.png'))
    cw, ch = sheet.width // 4, sheet.height // 3
    out = {}
    for i, n in enumerate(NAMES):
        c, r = i % 4, i // 4
        cell = sheet.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
        a = np.asarray(cell)[:, :, 3]
        ys, xs = np.where(a > 24)
        out[n] = cell.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    return out


def fit(sym, box):
    s = box / max(sym.size)
    return sym.resize((max(1, round(sym.width * s)), max(1, round(sym.height * s))), Image.LANCZOS)


def planks(w, h, cols, seed=3):
    """Flat dark door planks: one colour, faint vertical grain, thin seams between columns."""
    rng = np.random.default_rng(seed)
    base = np.zeros((h, w, 3), float) + BOARD
    grain = rng.normal(0, 1, (1, w)).repeat(h, 0)
    grain = np.asarray(Image.fromarray(((grain + 4) * 30).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype(float) / 30 - 4
    base += grain[:, :, None] * 1.6
    im = Image.fromarray(base.clip(0, 255).astype('uint8'))
    d = ImageDraw.Draw(im)
    for k in range(1, cols):
        x = round(k * w / cols)
        d.line([(x, 0), (x, h)], fill=(7, 6, 11), width=3)
        d.line([(x + 2, 0), (x + 2, h)], fill=(30, 27, 38), width=1)
    return im


def place(canvas, syms, x0, y0, cw, ch):
    box = FILL * min(cw, ch)
    for r, row in enumerate(GRID):
        for c, n in enumerate(row):
            s = fit(syms[n], box)
            cx, cy = x0 + (c + .5) * cw, y0 + (r + .5) * ch
            canvas.alpha_composite(s, (round(cx - s.width / 2), round(cy - s.height / 2)))


def board_sheet(syms):
    cell, strip = 100, 60
    W = 6 * cell + 40
    H = 5 * cell + 40 + strip + 30
    im = Image.new('RGBA', (W, H), (60, 70, 96, 255))
    im.paste(planks(6 * cell, 5 * cell, 6), (20, 20))
    place(im, syms, 20, 20, cell, cell)
    y = 20 + 5 * cell + 20
    x = 20
    for n in NAMES:
        s = fit(syms[n], strip * FILL)
        im.alpha_composite(s, (x + (strip - s.width) // 2, y + (strip - s.height) // 2))
        x += strip - 10
    im.convert('RGB').save(os.path.join(K2, 'semboller-tahta.png'))


def dizilim(syms):
    src = Image.open(os.path.join(K2, 'k2-kare.png')).convert('RGBA')
    # K2 frame: board+frame y 0..662, interior x 314..964, y 128..604 (measured on k2-kare.png)
    k = 634 / 662                       # bring the sill up to 88% Y (634 px) for the bar strip
    ox = round(640 - 640 * k)
    small = src.resize((round(1280 * k), round(720 * k)), Image.LANCZOS)
    base = src.filter(ImageFilter.GaussianBlur(6))
    mask = Image.new('L', small.size, 255)
    md = ImageDraw.Draw(mask)
    for i in range(14):                 # feather the left/right/bottom edges into the blurred underlay
        v = round(255 * i / 14)
        md.rectangle([i, -1, small.width - 1 - i, small.height - 1 - i], outline=v)
    base.paste(small, (ox, 0), mask)
    ix0, iy0, ix1, iy1 = [round(v * k) for v in (314, 128, 964, 604)]
    ix0 += ox; ix1 += ox
    cw = ch = (iy1 - iy0) / 5          # square cells (the in-game grid is square); planks fill the whole door interior
    gx0 = (ix0 + ix1) / 2 - 3 * cw
    base.paste(planks(ix1 - ix0, iy1 - iy0, 1), (ix0, iy0))
    base.paste(planks(round(6 * cw), iy1 - iy0, 6), (round(gx0), iy0))
    place(base, syms, gx0, iy0, cw, ch)
    gx = (round(gx0), iy0, round(gx0 + 6 * cw), iy1)
    base.convert('RGB').save(os.path.join(K2, 'k2-dizilim.png'))
    outer = (round(205 * k) + ox, 0, round(1065 * k) + ox, 634)
    info = {'scale': round(k, 4), 'outer': outer, 'interior': (ix0, iy0, ix1, iy1), 'grid': gx, 'cell': (round(cw, 1), round(ch, 1)),
            'symbolBox': round(FILL * min(cw, ch), 1)}
    print(json.dumps(info))


if __name__ == '__main__':
    syms = cut_symbols()
    board_sheet(syms)
    dizilim(syms)
