"""K2 code layout for Krampus Hamper (no image model calls).
Cuts the 16 symbols out of raw/semboller_v1.png (4x4 grid, transparent) and builds:
  ../k2/semboller.png        the raw sheet on the flat board colour
  ../k2/semboller-tahta.png  8x6 board at 80 px cells (symbols at FILL) + a 60 px strip of every symbol
  ../k2/sym/<NAME>.png       each cut symbol (alpha-trimmed), for stage B
Prints per-symbol fill (long side / cell).
"""
import os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
K2 = os.path.join(HERE, '..', 'k2')
FILL = 0.88
CELL = 80
NAMES = ['10', 'J', 'Q', 'K', 'A', 'SOLDIER', 'GIFT', 'STOCKING', 'BIRCH', 'GINGER', 'BELL', 'HAMPER',
         'COAL', 'COAL_HOT', 'COAL_WHITE', 'TAG']
GRID = [['A', 'SOLDIER', '10', 'K', 'GIFT', 'J', 'COAL', 'STOCKING'],
        ['GIFT', 'Q', 'BIRCH', 'J', 'A', 'COAL', '10', 'K'],
        ['K', 'STOCKING', 'GINGER', 'GINGER', 'Q', 'BELL', 'A', '10'],
        ['J', '10', 'GINGER', 'GINGER', 'COAL_HOT', 'SOLDIER', 'Q', 'GIFT'],
        ['COAL', 'BELL', 'GINGER', 'K', '10', 'J', 'HAMPER', 'A'],
        ['Q', 'A', 'SOLDIER', '10', 'BIRCH', 'K', 'STOCKING', 'COAL_WHITE']]
COAL_TXT = {(0, 6): '2x', (1, 5): '1x', (3, 4): '5x', (4, 0): '1x', (5, 7): '25x'}
BOARD = (26, 16, 18)  # flat soot-black lining with a red tint (V ~0.10)


def cut_symbols():
    sheet = Image.open(os.path.join(HERE, 'raw', 'semboller_v1.png')).convert('RGBA')
    cw, ch = sheet.width // 4, sheet.height // 4
    out = {}
    for i, n in enumerate(NAMES):
        c, r = i % 4, i // 4
        cell = sheet.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
        a = np.asarray(cell)[:, :, 3] > 24
        lab, k = ndi.label(ndi.binary_dilation(a, iterations=4))
        if k > 1:  # keep the biggest island only (stray sparks of neighbours)
            sizes = ndi.sum(a, lab, range(1, k + 1))
            keep = lab == (1 + int(np.argmax(sizes)))
            arr = np.asarray(cell).copy()
            arr[:, :, 3] = np.where(keep, arr[:, :, 3], 0)
            cell = Image.fromarray(arr)
            a = arr[:, :, 3] > 24
        ys, xs = np.where(a)
        out[n] = cell.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    return out


def fit(sym, box):
    s = box / max(sym.size)
    return sym.resize((max(1, round(sym.width * s)), max(1, round(sym.height * s))), Image.LANCZOS)


def main():
    syms = cut_symbols()
    os.makedirs(os.path.join(K2, 'sym'), exist_ok=True)
    for n, im in syms.items():
        im.save(os.path.join(K2, 'sym', n + '.png'))
    raw = Image.open(os.path.join(HERE, 'raw', 'semboller_v1.png')).convert('RGBA')
    bg = Image.new('RGBA', raw.size, BOARD + (255,))
    Image.alpha_composite(bg, raw).convert('RGB').save(os.path.join(K2, 'semboller.png'))

    W, H = 8 * CELL, 6 * CELL
    strip_h = 60 + 24
    pad = 20
    OW = max(W + 2 * pad, 16 * 60 + 2 * pad)
    out = Image.new('RGB', (OW, H + 2 * pad + strip_h + 10), (70, 90, 120))
    d = ImageDraw.Draw(out)
    d.rectangle([pad, pad, pad + W - 1, pad + H - 1], fill=BOARD)
    for c in range(1, 8):
        x = pad + c * CELL
        d.line([x, pad + 4, x, pad + H - 4], fill=(38, 24, 26), width=1)
    box = round(CELL * FILL)
    for r, row in enumerate(GRID):
        for c, n in enumerate(row):
            s = fit(syms[n], box)
            x = pad + c * CELL + (CELL - s.width) // 2
            y = pad + r * CELL + (CELL - s.height) // 2
            out.paste(s, (x, y), s)
            if (r, c) in COAL_TXT:
                t = COAL_TXT[(r, c)]
                tx, ty = pad + c * CELL + CELL // 2, pad + r * CELL + CELL // 2
                d.text((tx - 4 * len(t), ty - 6), t, fill=(255, 255, 255), stroke_width=2, stroke_fill=(60, 10, 0))
    y0 = pad + H + 10
    x = pad
    for n in NAMES:
        s = fit(syms[n], 52)
        out.paste(s, (x + (60 - s.width) // 2, y0 + (60 - s.height) // 2), s)
        x += 60
    out.save(os.path.join(K2, 'semboller-tahta.png'))
    for n, im in syms.items():
        print(n, im.size)


if __name__ == '__main__':
    main()
