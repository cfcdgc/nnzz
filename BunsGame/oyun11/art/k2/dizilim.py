"""Compose the K2 layout frame (k2-dizilim.png) and the symbols-on-board sheet from separately generated pieces.
python dizilim.py   (run from anywhere; reads ../gen/raw, writes into this folder)
Pieces: arkaplan_v1 (background), tahta_v1 (grate frame, interior repainted here), semboller_v1 (11 symbols, 4x3 sheet),
maskot_v1 (Rat King + knot), logo_v1. The model never hits layout percentages, so the layout is set here in code.
"""
import os, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, '..', 'gen', 'raw')
W, H = 1280, 720
COLS, ROWS = 7, 6
FILL = 0.86                      # symbol long side / cell
PANEL = (38, 42, 51)             # flat board interior (#262a33)

def raw(n): return Image.open(os.path.join(RAW, n + '.png')).convert('RGBA')

def bbox_alpha(im, thr=40):
    a = np.asarray(im)[..., 3] > thr
    ys, xs = np.where(a)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

# ---- symbols: group alpha components by sheet cell (4 x 3) so loose coins stay with their symbol
def cut_symbols():
    sh = raw('semboller_v1'); a = np.asarray(sh)[..., 3] > 40
    lab, n = ndi.label(a)
    cw, ch = sh.width / 4, sh.height / 3
    boxes = {}
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        ys, xs = sl
        if (ys.stop - ys.start) * (xs.stop - xs.start) < 300: continue
        cx, cy = (xs.start + xs.stop) / 2, (ys.start + ys.stop) / 2
        k = (int(cy // ch), int(cx // cw))
        b = boxes.get(k, [1e9, 1e9, 0, 0])
        boxes[k] = [min(b[0], xs.start), min(b[1], ys.start), max(b[2], xs.stop), max(b[3], ys.stop)]
    names = {(0, 0): 'H1', (0, 1): 'H2', (0, 2): 'H3', (0, 3): 'H4', (1, 0): 'L10', (1, 1): 'LJ', (1, 2): 'LQ',
             (1, 3): 'LK', (2, 0): 'LA', (2, 1): 'W', (2, 2): 'S'}
    out = {}
    for k, nm in names.items():
        x0, y0, x1, y1 = boxes[k]
        out[nm] = sh.crop((x0, y0, x1, y1))
    return out

def fit(im, side):
    s = side / max(im.size)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)

# ---- board frame: 9-slice the generated grate so its bars get thinner (the model drew ~11% thick bars);
# edge middles are tiled (with mirroring) at uniform scale, never stretched, so rivets keep their shape.
def frame_and_hole(target_w, target_h, side_px=30):
    fr = raw('tahta_v1'); fr = fr.crop(bbox_alpha(fr))
    a = np.asarray(fr)[..., 3].astype(float)
    def inner(line, rev=False):
        idx = range(len(line) - 1, -1, -1) if rev else range(len(line)); seen = False
        for i in idx:
            if line[i] > 200: seen = True
            elif seen: return i
        return None
    cy, cx = fr.height // 2, fr.width // 2
    L = inner(a[cy]); R = fr.width - inner(a[cy], True); T = inner(a[:, cx]); B = fr.height - inner(a[:, cx], True)
    s = side_px / L
    sc = lambda im: im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    Ls, Rs, Ts, Bs = [round(v * s) for v in (L, R, T, B)]
    out = Image.new('RGBA', (target_w, target_h), (0, 0, 0, 0))
    W0, H0 = fr.size
    def tile(strip, length, horiz):
        # strip already scaled; repeat with mirroring along the edge
        res = Image.new('RGBA', (length, strip.height) if horiz else (strip.width, length), (0, 0, 0, 0))
        n = 0; pos = 0; size = strip.width if horiz else strip.height
        while pos < length:
            piece = strip if n % 2 == 0 else strip.transpose(Image.FLIP_LEFT_RIGHT if horiz else Image.FLIP_TOP_BOTTOM)
            res.alpha_composite(piece, (pos, 0) if horiz else (0, pos)); pos += size; n += 1
        return res
    # corners
    out.alpha_composite(sc(fr.crop((0, 0, L, T))), (0, 0))
    out.alpha_composite(sc(fr.crop((W0 - R, 0, W0, T))), (target_w - Rs, 0))
    out.alpha_composite(sc(fr.crop((0, H0 - B, L, H0))), (0, target_h - Bs))
    out.alpha_composite(sc(fr.crop((W0 - R, H0 - B, W0, H0))), (target_w - Rs, target_h - Bs))
    mw, mh = target_w - Ls - Rs, target_h - Ts - Bs
    # top: centre ornament (middle 36% of the top bar) kept, sides tiled from a plain stretch next to the corner
    topmid = sc(fr.crop((round(W0 * 0.32), 0, round(W0 * 0.68), T)))
    plain = sc(fr.crop((L, 0, L + round((W0 - L - R) * 0.18), T)))
    out.alpha_composite(tile(plain, mw, True), (Ls, 0))
    out.alpha_composite(topmid, ((target_w - topmid.width) // 2, 0))
    out.alpha_composite(tile(sc(fr.crop((L, H0 - B, L + round((W0 - L - R) * 0.3), H0))), mw, True), (Ls, target_h - Bs))
    out.alpha_composite(tile(sc(fr.crop((0, T, L, T + round((H0 - T - B) * 0.3)))), mh, False), (0, Ts))
    out.alpha_composite(tile(sc(fr.crop((W0 - R, T, W0, T + round((H0 - T - B) * 0.3)))), mh, False), (target_w - Rs, Ts))
    return out, (Ls, Ts, target_w - Rs, target_h - Bs)

def main():
    bg = Image.open(os.path.join(RAW, 'arkaplan_v1.png')).convert('RGBA').resize((W, H), Image.LANCZOS)
    # references: background is softer and less detailed than the board -> light blur + a little less saturation
    from PIL import ImageFilter, ImageEnhance
    bg = ImageEnhance.Color(bg.filter(ImageFilter.GaussianBlur(2.2))).enhance(0.85)
    # board outer box on screen
    CELL = 88; SIDE = 34; TOP = 54; BOT = 32
    BW = CELL * COLS + 2 * SIDE + 4; BH = CELL * ROWS + TOP + BOT + 4; BX0 = (W - BW) // 2; BY0 = 8
    fr, (hl, ht, hr, hb) = frame_and_hole(BW, BH, SIDE)
    # interior box (screen coords), cells square, grid centred in the hole
    ix0, iy0, ix1, iy1 = BX0 + hl, BY0 + ht, BX0 + hr, BY0 + hb
    cell = min((ix1 - ix0) / COLS, (iy1 - iy0) / ROWS)
    gx0 = (ix0 + ix1) / 2 - cell * COLS / 2; gy0 = (iy0 + iy1) / 2 - cell * ROWS / 2

    canvas = bg.copy()
    # mascot behind the board (his body sits behind the right post), paw re-drawn on top later
    m = raw('maskot_v1'); mb = bbox_alpha(m); m = m.crop(mb)
    ms = 0.40; m = m.resize((round(m.width * ms), round(m.height * ms)), Image.LANCZOS)
    MX, MY = BX0 + BW - 108, -4
    canvas.alpha_composite(m, (MX, MY))
    # board: interior flat panel + frame + thin grate bars between columns
    d = ImageDraw.Draw(canvas)
    d.rectangle([ix0 - 2, iy0 - 2, ix1 + 2, iy1 + 2], fill=PANEL + (255,))
    canvas.alpha_composite(fr, (BX0, BY0))
    d = ImageDraw.Draw(canvas)
    d.rectangle([ix0, iy0, ix1, iy1], fill=PANEL + (255,))
    for c in range(1, COLS):
        x = round(gx0 + c * cell)
        d.rectangle([x - 2, iy0, x + 1, iy1], fill=(22, 24, 30, 255))
        d.line([x - 2, iy0, x - 2, iy1], fill=(70, 76, 90, 255), width=1)
    # symbols (same grid as the K2 frame prompt)
    sym = cut_symbols()
    grid = ['LK L10 H1 LJ LA LQ H2', 'LQ H3 H3 LA L10 S LK', 'LJ H3 W H3 H4 L10 LA', 'H4 L10 H3 LK LJ H2 LQ',
            'LA LJ LQ H1 L10 LK LJ', 'L10 H2 LK LA H4 LJ L10']
    for r, row in enumerate(grid):
        for c, nm in enumerate(row.split()):
            s = fit(sym[nm], cell * FILL)
            canvas.alpha_composite(s, (round(gx0 + c * cell + (cell - s.width) / 2), round(gy0 + r * cell + (cell - s.height) / 2)))
    # the King's hooking paw over the top-right corner of the frame (top-left 24% x 13% of the mascot crop)
    paw = m.crop((0, 0, round(m.width * 0.26), round(m.height * 0.13)))
    canvas.alpha_composite(paw, (MX, MY))
    # logo top-left ~20% of the width
    lg = raw('logo_v1'); lg = lg.crop(bbox_alpha(lg)); lg = fit(lg, 262)
    canvas.alpha_composite(lg, (14, 14))
    out = canvas.convert('RGB'); out.save(os.path.join(HERE, 'k2-dizilim.png'))

    info = {'board_outer': [BX0, BY0, BX0 + BW, BY0 + BH], 'interior': [ix0, iy0, ix1, iy1],
            'grid_origin': [round(gx0, 1), round(gy0, 1)], 'cell_px': round(cell, 1), 'mascot_xy_scale': [MX, MY, ms],
            'board_h_pct': round(BH / H * 100, 1), 'board_w_pct': round(BW / W * 100, 1), 'board_bottom_pct': round((BY0 + BH) / H * 100, 1)}
    json.dump(info, open(os.path.join(HERE, 'dizilim.json'), 'w'), indent=1)
    print(json.dumps(info))

    # semboller-tahta.png: the real-size board crop + a 60 px strip of all 11 symbols
    crop = out.crop((BX0 - 10, BY0, BX0 + BW + 10, BY0 + BH))
    order = ['H1', 'H2', 'H3', 'H4', 'L10', 'LJ', 'LQ', 'LK', 'LA', 'W', 'S']
    strip = Image.new('RGB', (crop.width, 84), PANEL)
    for i, nm in enumerate(order):
        s = fit(sym[nm], 60 * FILL)
        strip.paste(s, (12 + i * 64 + (60 - s.width) // 2, 12 + (60 - s.height) // 2), s)
    sheet = Image.new('RGB', (crop.width, crop.height + strip.height), (0, 0, 0))
    sheet.paste(crop, (0, 0)); sheet.paste(strip, (0, crop.height))
    sheet.save(os.path.join(HERE, 'semboller-tahta.png'))
    # semboller.png: the full symbol sheet on the board colour (readable copy of the transparent source)
    ss = raw('semboller_v1'); base = Image.new('RGBA', ss.size, PANEL + (255,)); base.alpha_composite(ss)
    base.convert('RGB').save(os.path.join(HERE, 'semboller.png'))
    for nm, im in sym.items():
        os.makedirs(os.path.join(HERE, 'sembol-kesim'), exist_ok=True); im.save(os.path.join(HERE, 'sembol-kesim', nm + '.png'))

if __name__ == '__main__':
    main()
