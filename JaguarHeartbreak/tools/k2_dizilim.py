"""K2 layout composite for Jaguar Heartbreak (art/k2/k2-dizilim.png and semboller-tahta.png).

Builds the 1280x720 main screen by code from separately generated sheets (gorsel-kurallar §6 item 8):
background plate, pyramid frame sprite (stretched vertically below the summit so cells are square),
symbol sheet (4x3 slots) and the mascot sprite.
Usage: python tools/k2_dizilim.py [cell_px] [out_suffix]
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'art', 'gen', 'raw')
OUT = os.path.join(ROOT, 'art', 'k2')
W, H = 1280, 720
BAR_TOP = int(H * 0.88)          # bottom 12% is left for the kit bar

CELL = int(sys.argv[1]) if len(sys.argv) > 1 else 70
SUF = sys.argv[2] if len(sys.argv) > 2 else ''
FILL = 0.88                      # symbol long side / cell

# pyramid sprite geometry (measured on raw/piramit_v1.png, 1536x1040)
P_INT_X0, P_INT_X1 = 395, 1140   # dark stepped panel, six columns
P_INT_TOP, P_INT_BOT = 303, 978  # summit top, shared bottom
P_BASE_KEEP = 30                 # rows of the base kept below the panel
REELS = [5, 6, 7, 7, 6, 5]

NAMES = ['heart', 'mask', 'skull', 'plume', 'cacao', '10', 'J', 'Q', 'K', 'A', 'wild', 'bonus']
GRID = [
    ['K', 'skull', 'A', '10', 'heart'],
    ['mask', 'Q', 'J', 'bonus', 'K', 'cacao'],
    ['A', 'heart', '10', 'wild', 'Q', 'mask', 'J'],
    ['J', 'plume', 'skull', 'K', 'A', 'Q', 'heart'],
    ['10', 'K', 'mask', 'Q', 'cacao', 'A'],
    ['Q', 'plume', 'J', 'heart', '10'],
]


def symbols():
    sh = Image.open(os.path.join(RAW, 'semboller_v1.png')).convert('RGBA')
    sw, shh = sh.width // 4, sh.height // 3
    out = {}
    for k, n in enumerate(NAMES):
        c = sh.crop(((k % 4) * sw, (k // 4) * shh, (k % 4 + 1) * sw, (k // 4 + 1) * shh))
        a = np.asarray(c)[..., 3]
        ys, xs = np.where(a > 40)
        out[n] = c.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    return out


def fit(im, side):
    s = side / max(im.size)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)


def jade_stone(p):
    # Recolour the sand limestone to grey-green jade stone (K1 palette: obsidian + jade + gold + red); the saturated gold
    # inlay, the moss and the obsidian disc are left alone. karar: ajan (sand stone pushed the warm single-tone share to 49%)
    a = np.asarray(p).astype(np.float32) / 255
    rgb, al = a[..., :3], a[..., 3:]
    hsv = np.asarray(p.convert('RGB').convert('HSV')).astype(np.float32) / 255
    h, s, v = hsv[..., 0] * 360, hsv[..., 1], hsv[..., 2]
    stone = (h >= 12) & (h <= 58) & (s < 0.70) & (v > 0.18)
    w = np.clip((0.70 - s) / 0.12, 0, 1) * stone              # soft edge toward the gold line (s > 0.7 = gold)
    grey = rgb.mean(-1, keepdims=True)
    jade = np.concatenate([grey * 0.78, grey * 0.98, grey * 0.90], -1) * 0.92
    out = rgb * (1 - w[..., None]) + jade * w[..., None]
    return Image.fromarray((np.concatenate([np.clip(out, 0, 1), al], -1) * 255).astype(np.uint8), 'RGBA')


def pyramid(cell):
    p = jade_stone(Image.open(os.path.join(RAW, 'piramit_v1.png')).convert('RGBA'))
    s = cell * 6 / (P_INT_X1 - P_INT_X0)
    k = cell * 7 / ((P_INT_BOT - P_INT_TOP) * s)          # vertical stretch for square cells
    w = round(p.width * s)
    top = p.crop((0, 0, p.width, P_INT_TOP)).resize((w, round(P_INT_TOP * s)), Image.LANCZOS)
    mid = p.crop((0, P_INT_TOP, p.width, P_INT_BOT)).resize((w, cell * 7), Image.LANCZOS)
    base = p.crop((0, P_INT_BOT, p.width, P_INT_BOT + P_BASE_KEEP)).resize((w, round(P_BASE_KEEP * s)), Image.LANCZOS)
    out = Image.new('RGBA', (w, top.height + mid.height + base.height))
    out.alpha_composite(top, (0, 0)); out.alpha_composite(mid, (0, top.height)); out.alpha_composite(base, (0, top.height + mid.height))
    return out, s, k, top.height


def main():
    bg = Image.open(os.path.join(RAW, 'arkaplan_v1.png')).convert('RGBA').resize((W, H), Image.LANCZOS)
    g = np.ones((H, 1, 1), np.float32); y0 = int(H * 0.84)
    g[y0:, 0, 0] = np.linspace(1.0, 0.68, H - y0)                # calmer, darker plaza where the kit bar sits
    b = np.asarray(bg).astype(np.float32); b[..., :3] *= g
    bg = Image.fromarray(b.clip(0, 255).astype(np.uint8), 'RGBA')
    pyr, s, k, top_h = pyramid(CELL)
    px = (W - pyr.width) // 2
    py = BAR_TOP - pyr.height                    # base of the pyramid ends on the bar line
    int_x0 = px + round(P_INT_X0 * s)
    int_bot = py + top_h + CELL * 7
    frame = bg.copy()
    frame.alpha_composite(pyr, (px, py)) if py >= 0 else frame.alpha_composite(pyr.crop((0, -py, pyr.width, pyr.height)), (px, 0))

    sym = symbols()
    shadow_layer = Image.new('RGBA', (W, H)); sym_layer = Image.new('RGBA', (W, H))
    cells = []
    for c, col in enumerate(GRID):
        assert len(col) == REELS[c]
        for r, n in enumerate(col):
            x = int_x0 + c * CELL
            y = int_bot - (len(col) - r) * CELL
            im = fit(sym[n], CELL * FILL)
            ox, oy = x + (CELL - im.width) // 2, y + (CELL - im.height) // 2
            sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); sh.putalpha(im.getchannel('A').point(lambda v: v * 0.55))
            shadow_layer.alpha_composite(sh, (ox + 2, oy + 4)); sym_layer.alpha_composite(im, (ox, oy))
            cells.append((n, x, y, im.width, im.height))
    frame.alpha_composite(shadow_layer.filter(ImageFilter.GaussianBlur(3)))
    frame.alpha_composite(sym_layer)

    # mascot: the open left paw grips the rim of column 6 just under its top corner, the standing foot is on the plaza
    m = Image.open(os.path.join(RAW, 'maskot_v1.png')).convert('RGBA')
    PAW, FOOT = (60, 680), 1533                  # paw centre and foot bottom in the sprite (measured)
    corner = (int_x0 + 6 * CELL, int_bot - 5 * CELL)
    foot_y = BAR_TOP + 6                         # standing foot on the plaza, right of the bar
    ms = min(0.405, (foot_y - corner[1]) / (FOOT - PAW[1]))   # keeps the raised heart on screen
    grip = (corner[0] + 6, foot_y - (FOOT - PAW[1]) * ms)
    mm = m.resize((round(m.width * ms), round(m.height * ms)), Image.LANCZOS)
    mh = mm.height
    mx, my = round(grip[0] - PAW[0] * ms), round(grip[1] - PAW[1] * ms)
    frame.alpha_composite(mm, (mx, my))

    os.makedirs(OUT, exist_ok=True)
    frame.convert('RGB').save(os.path.join(OUT, f'k2-dizilim{SUF}.png'))
    info = dict(cell=CELL, scale=round(s, 4), stretch=round(k, 3), pyramid_box=[px, max(py, 0), px + pyr.width, BAR_TOP],
                interior_box=[int_x0, int_bot - 7 * CELL, int_x0 + 6 * CELL, int_bot], crop_top=max(0, -py),
                mascot_box=[mx, my, mx + mm.width, my + mh], fill=FILL)
    json.dump(info, open(os.path.join(OUT, f'k2-dizilim{SUF}.json'), 'w'), indent=1)
    print(json.dumps(info))

    # symbols on the real board (crop at 1:1) + 60 px strip on the board floor colour
    ib = info['interior_box']
    board = frame.crop((ib[0] - 30, ib[1] - 30, ib[2] + 30, ib[3] + 20)).convert('RGB')
    strip = Image.new('RGB', (12 * 66 + 12, 76), (16, 24, 20))
    for i, n in enumerate(NAMES):
        im = fit(sym[n], 60 * FILL)
        strip.paste(im, (8 + i * 66 + (60 - im.width) // 2, 8 + (60 - im.height) // 2), im)
    sheet = Image.new('RGB', (max(board.width, strip.width) + 20, board.height + strip.height + 50), (34, 34, 38))
    d = ImageDraw.Draw(sheet)
    d.text((10, 4), f'real size on the board: cell {CELL} px, fill {FILL:.0%} (long side)', fill=(230, 230, 230))
    sheet.paste(board, (10, 18))
    d.text((10, board.height + 24), '60 px strip', fill=(230, 230, 230))
    sheet.paste(strip, (10, board.height + 38))
    sheet.save(os.path.join(OUT, f'semboller-tahta{SUF}.png'))


if __name__ == '__main__':
    main()
