"""K2 code layout for Tarantula Overture (no image model calls).
Cuts the 16 symbols out of raw/semboller_v1.png (4x4 grid, transparent) and builds:
  ../k2/semboller.png        the raw sheet on the flat board colour
  ../k2/semboller-tahta.png  7x6 web board at 80 px cells (symbols at FILL, silk threads, dew drops on thread crossings)
                             + a 60 px strip of every symbol
  ../k2/sym/<NAME>.png       each cut symbol (alpha-trimmed), for stage B
Prints per-symbol size.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
K2 = os.path.join(HERE, '..', 'k2')
FILL = 0.88
CELL = 80
NAMES = ['10', 'J', 'Q', 'K', 'A', 'CHANDELIER', 'MASK', 'VIAL', 'ROSE', 'GLASSES', 'WILD', 'COCOON',
         'DROP', 'DROP_RED', 'DROP_VIOLET', 'QUEEN_DROP']
GRID = [['A', 'MASK', '10', 'Q', 'CHANDELIER', 'WILD', 'K'],
        ['ROSE', 'ROSE', 'J', 'A', '10', 'VIAL', 'Q'],
        ['K', 'ROSE', 'ROSE', 'MASK', 'Q', 'A', 'GLASSES'],
        ['10', 'VIAL', 'ROSE', 'ROSE', 'ROSE', 'K', 'J'],
        ['GLASSES', 'J', 'A', '10', 'COCOON', 'Q', 'A'],
        ['Q', 'K', 'CHANDELIER', 'J', 'K', '10', 'MASK']]
PATH = {(1, 0), (1, 1), (2, 1), (2, 2), (3, 2), (3, 3), (3, 4)}
# dew drops on thread crossings: node (r, c) = the corner shared by cells (r-1,c-1),(r-1,c),(r,c-1),(r,c)
DROPS = {(3, 3): ('DROP_RED', 'x10'), (1, 6): ('DROP', 'x2'), (5, 1): ('DROP_VIOLET', 'x5')}
BOARD = (26, 15, 24)  # flat plum-black web backdrop (V ~0.10)
SILK = (190, 185, 200)
GLOW = (255, 214, 140)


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

    C, R = 7, 6
    W, H = C * CELL, R * CELL
    strip_h = 60 + 24
    pad = 20
    OW = max(W + 2 * pad, 16 * 60 + 2 * pad)
    out = Image.new('RGB', (OW, H + 2 * pad + strip_h + 10), (120, 60, 120))
    d = ImageDraw.Draw(out)
    d.rectangle([pad, pad, pad + W - 1, pad + H - 1], fill=BOARD)
    for c in range(1, C):
        x = pad + c * CELL
        d.line([x, pad, x, pad + H - 1], fill=SILK, width=1)
    for r in range(1, R):
        y = pad + r * CELL
        d.line([pad, y, pad + W - 1, y], fill=SILK, width=1)
    # the winning silk path: glowing threads between neighbouring path cells
    for (r, c) in PATH:
        for (dr, dc) in ((0, 1), (1, 0)):
            if (r + dr, c + dc) in PATH:
                x0, y0 = pad + c * CELL + CELL // 2, pad + r * CELL + CELL // 2
                d.line([x0, y0, x0 + dc * CELL, y0 + dr * CELL], fill=GLOW, width=4)
    box = round(CELL * FILL)
    for r, row in enumerate(GRID):
        for c, n in enumerate(row):
            s = fit(syms[n], box)
            x = pad + c * CELL + (CELL - s.width) // 2
            y = pad + r * CELL + (CELL - s.height) // 2
            out.paste(s, (x, y), s)
    try:
        font = ImageFont.truetype('arialbd.ttf', 15)
    except OSError:
        font = ImageFont.load_default()
    for (r, c), (n, t) in DROPS.items():
        s = fit(syms[n], 40)
        cx, cy = pad + c * CELL, pad + r * CELL
        out.paste(s, (cx - s.width // 2, cy - s.height // 2), s)
        d.text((cx, cy + 2), t, fill=(255, 255, 255), font=font, anchor='mm', stroke_width=2, stroke_fill=(50, 0, 20))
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
