"""K2 layout for Medusa Statuary: cuts the raw sheets and lays out board, symbols, mascot and background in code.

python art/gen/k2_dizilim.py   (run from the game folder)
Writes art/k2/k2-kare.png, k2-dizilim.png, semboller.png, semboller-tahta.png, maskot-tam.png, kapak-taslak.png
and art/k2/olcum.json (cell size, symbol fill, board boxes). Needs Pillow, numpy, scipy.
"""
import json, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

RAW = 'art/gen/raw/'
OUT = 'art/k2/'
os.makedirs(OUT, exist_ok=True)
W, H = 1280, 720

# ---------- symbols: 4x3 sheet, one connected object per slot ----------
SYM_ORDER = ['10', 'J', 'Q', 'K', 'A', 'HELMET', 'GRAPES', 'MIRROR', 'LYRE', 'WILD', 'BONUS', 'STATUE']


def cut_symbols():
    sheet = Image.open(RAW + 'semboller.png').convert('RGBA')
    a = np.asarray(sheet)[..., 3]
    sw, sh = sheet.size[0] // 4, sheet.size[1] // 3
    syms = {}
    for k, name in enumerate(SYM_ORDER):
        x0, y0 = (k % 4) * sw, (k // 4) * sh
        m = a[y0:y0 + sh, x0:x0 + sw] > 24
        lab, n = ndi.label(ndi.binary_dilation(m, iterations=6))
        if n == 0:
            raise SystemExit('empty slot ' + name)
        # keep the largest island (the symbol) plus islands that touch it after dilation (chips, sparkles)
        sizes = ndi.sum(m, lab, range(1, n + 1))
        keep = lab == (int(np.argmax(sizes)) + 1)
        ys, xs = np.where(keep & m)
        crop = sheet.crop((x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1))
        ka = np.asarray(crop).copy()
        ka[..., 3] = np.where(keep[ys.min():ys.max() + 1, xs.min():xs.max() + 1], ka[..., 3], 0)
        syms[name] = Image.fromarray(ka)
    return syms


def fit_symbol(img, cell, fill=0.86):
    s = fill * cell / max(img.size)
    return img.resize((max(1, round(img.size[0] * s)), max(1, round(img.size[1] * s))), Image.LANCZOS)


GRID = [
    ['K', 'HELMET', '10', 'STATUE', 'A', 'GRAPES'],
    ['Q', 'MIRROR', 'J', 'LYRE', '10', 'K'],
    ['A', 'J', 'WILD', 'Q', 'LYRE', 'J'],
    ['GRAPES', '10', 'K', 'MIRROR', 'A', 'Q'],
    ['J', 'BONUS', 'Q', '10', 'HELMET', 'A'],
]


def lay_symbols(canvas, syms, ox, oy, cell, stats=None):
    for r, row in enumerate(GRID):
        for c, name in enumerate(row):
            im = fit_symbol(syms[name], cell)
            x = ox + c * cell + (cell - im.size[0]) // 2
            y = oy + r * cell + (cell - im.size[1]) // 2
            sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
            sh.putalpha(im.getchannel('A').point(lambda v: v * 0.45))
            sh = sh.filter(ImageFilter.GaussianBlur(3))
            canvas.alpha_composite(sh, (x + 2, y + 4))
            canvas.alpha_composite(im, (x, y))
            if stats is not None:
                al = np.asarray(im)[..., 3] > 128
                stats.append({'sym': name, 'long': max(im.size) / cell, 'cover': float(al.sum()) / cell / cell})


# ---------- frame: 9-slice so the opening is exactly 6x5 square cells ----------
def longest_run(mask):
    """Indices of the longest run of True values (the board opening, ignoring stray dark outlines)."""
    mask = ndi.binary_closing(mask, structure=np.ones(15))  # bridge the faint column seams
    best, start = (0, 0), None
    for i, v in enumerate(list(mask) + [False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start > best[1] - best[0]:
                best = (start, i)
            start = None
    return np.arange(*best)


def frame_9slice(cell, sb):
    f = Image.open(RAW + 'cerceve.png').convert('RGBA')
    fa = np.asarray(f).astype(int)
    v = fa[..., :3].max(2)
    d = (v < 70) & (fa[..., 3] > 200)
    rows = longest_run(d[:, 400:700].mean(1) > 0.8)
    cols = longest_run(d[300:600].mean(0) > 0.8)
    ys, xs = np.where(fa[..., 3] > 128)
    L, R, T, B = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    il, ir, it, ib = cols.min(), cols.max() + 1, rows.min(), rows.max() + 1
    bl, br, bt, bb = [round(v * sb) for v in (il - L, R - ir, it - T, B - ib)]
    ow, oh = 6 * cell, 5 * cell
    out = Image.new('RGBA', (bl + ow + br, bt + oh + bb), (0, 0, 0, 0))
    xs_src = [L, il, ir, R]; ys_src = [T, it, ib, B]
    xs_dst = [0, bl, bl + ow, bl + ow + br]; ys_dst = [0, bt, bt + oh, bt + oh + bb]
    for i in range(3):
        for j in range(3):
            piece = f.crop((xs_src[j], ys_src[i], xs_src[j + 1], ys_src[i + 1]))
            tw, th = xs_dst[j + 1] - xs_dst[j], ys_dst[i + 1] - ys_dst[i]
            out.alpha_composite(piece.resize((tw, th), Image.LANCZOS), (xs_dst[j], ys_dst[i]))
    floor = tuple(int(x) for x in np.median(fa[it + 20:ib - 20, il + 20:ir - 20, :3].reshape(-1, 3), axis=0))
    return out, (bl, bt), floor


def main():
    syms = cut_symbols()
    meas = {}

    # 1. style frame from the model, resized
    Image.open(RAW + 'k2_v2.png').convert('RGB').resize((W, H), Image.LANCZOS).save(OUT + 'k2-kare.png')

    # 2. symbol sheet and symbols at real size on the board + 60 px strip
    Image.open(RAW + 'semboller.png').save(OUT + 'semboller.png')
    cell = 100
    frame_any, _, floor = frame_9slice(cell, 0.45)
    pad = 20
    st = Image.new('RGBA', (6 * cell + 2 * pad, 5 * cell + 2 * pad + 100), (28, 30, 34, 255))
    board = Image.new('RGBA', (6 * cell, 5 * cell), floor + (255,))
    st.alpha_composite(board, (pad, pad))
    stats = []
    lay_symbols(st, syms, pad, pad, cell, stats)
    x = pad
    for name in SYM_ORDER:
        im = syms[name]
        s = 60 / max(im.size)
        im = im.resize((max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))), Image.LANCZOS)
        st.alpha_composite(im, (x + (60 - im.size[0]) // 2, 5 * cell + 2 * pad + 20 + (60 - im.size[1]) // 2))
        x += 49
    st.convert('RGB').save(OUT + 'semboller-tahta.png')
    meas['tahta_hucre_px'] = cell
    meas['sembol_uzun_kenar_ort'] = round(float(np.mean([s['long'] for s in stats])), 3)
    meas['sembol_kaplama_ort'] = round(float(np.mean([s['cover'] for s in stats])), 3)
    meas['tahta_zemin_rgb'] = floor

    # 3. game layout 1280x720 in code
    cell = 88
    frame, (bl, bt), _ = frame_9slice(cell, 0.45)
    fx, fy = (W - frame.size[0]) // 2, 20
    bg = Image.open(RAW + 'arkaplan.png').convert('RGBA').resize((W, H), Image.LANCZOS)
    m = Image.open(RAW + 'maskot2.png').convert('RGBA')
    ms = 0.42
    m = m.resize((round(m.size[0] * ms), round(m.size[1] * ms)), Image.LANCZOS)
    # mascot: face centre at x 1130, outstretched forearm lying on the top rim
    mx = 1130 - round(1150 * ms)
    my = fy + bt // 2 - round(345 * ms) + 25
    can = bg.copy()
    can.alpha_composite(m, (mx, my))            # whole body behind the board (tail and chest vanish behind it)
    can.alpha_composite(frame, (fx, fy))
    ox, oy = fx + bl, fy + bt
    lay_symbols(can, syms, ox, oy, cell)
    # arm, head and hair in front of the frame: only the part above the rim's lower edge
    front = m.copy()
    fa = np.asarray(front).copy()
    cut = fy + bt - my
    fa[max(0, cut):, :, 3] = 0
    can.alpha_composite(Image.fromarray(fa), (mx, my))
    can.convert('RGB').save(OUT + 'k2-dizilim.png')
    meas['dizilim'] = {
        'hucre_px': cell, 'dis_kutu': [fx, fy, fx + frame.size[0], fy + frame.size[1]],
        'ic_kutu': [ox, oy, ox + 6 * cell, oy + 5 * cell], 'maskot_ust_y': my,
        'tahta_cerceve_Y_yuzde': round(100 * frame.size[1] / H, 1),
        'tahta_cerceve_G_yuzde': round(100 * frame.size[0] / W, 1),
        'alt_bar_bolgesi_ust_y': round(H * 0.88),
    }

    # 4. mascot and cover
    Image.open(RAW + 'maskot2.png').save(OUT + 'maskot-tam.png')
    Image.open(RAW + 'maskot.png').save(OUT + 'maskot-poz-yanak.png')
    Image.open(RAW + 'kapak.png').convert('RGB').resize((1224, 1632), Image.LANCZOS).save(OUT + 'kapak-taslak.png')

    json.dump(meas, open(OUT + 'olcum.json', 'w'), indent=1, ensure_ascii=False)
    print(json.dumps(meas, ensure_ascii=False))


if __name__ == '__main__':
    main()
