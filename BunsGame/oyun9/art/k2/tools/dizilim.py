"""K2 layout mock (k2-dizilim.png): background + lamp board + real-size symbols + genie + smoke ribbon + logo, laid out in code
at 1280x720 so the layout can be measured (gorsel-kurallar §6 item 8). Draft for the art direction, not game code.
Writes art/k2/k2-dizilim.png, art/k2/semboller-tahta.png and prints the layout numbers as JSON."""
import os, json, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.normpath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(ART, 'gen', 'raw'); K2 = os.path.join(ART, 'k2'); SYM = os.path.join(K2, 'sembol')
FONT = os.path.normpath(os.path.join(ART, '..', '..', 'kit', 'v3', 'fonts', 'lilita-one-400-latin.woff2'))
W, H = 1280, 720
CELL = 84                      # 6 rows in the board opening
COLS = ROWS = 6
FILL = 0.88                    # symbol long side / cell
BAR_TOP = int(H * 0.88)        # bar zone starts here (kit bar, not drawn)

# ---------- lamp: piecewise remap of the generated frame so the opening is exactly 6x6 cells ----------
lamp = Image.open(os.path.join(RAW, 'lamba_v1.png')).convert('RGBA')
LA = np.asarray(lamp)
OX0, OY0, OX1, OY1 = 491, 200, 1039, 710          # opening in the source (measured: dark island)
BX0, BX1 = 24, 1518
OPEN = CELL * COLS
sx_mid = OPEN / (OX1 - OX0); sy_mid = OPEN / (OY1 - OY0)
sx_side = float(os.environ.get('SX_SIDE', '0.74'))
# vertical: keep the lid band (rows 112..200) and a short foot band (rows 710..748 + 850..863)
def vstrip(y0, y1, sy):
    return lamp.crop((0, y0, lamp.width, y1)).resize((lamp.width, max(1, round((y1 - y0) * sy))), Image.LANCZOS)
parts = [vstrip(112, OY0, sy_mid), vstrip(OY0, OY1, sy_mid), vstrip(OY1, 748, sy_mid), vstrip(850, 864, sy_mid)]
col = Image.new('RGBA', (lamp.width, sum(p.height for p in parts)))
y = 0
for p in parts: col.alpha_composite(p, (0, y)); y += p.height
lid_h = parts[0].height
def hstrip(img, x0, x1, sx):
    return img.crop((x0, 0, x1, img.height)).resize((max(1, round((x1 - x0) * sx)), img.height), Image.LANCZOS)
hp = [hstrip(col, BX0, OX0, sx_side), hstrip(col, OX0, OX1, sx_mid), hstrip(col, OX1, BX1, sx_side)]
lampR = Image.new('RGBA', (sum(p.width for p in hp), col.height)); x = 0
for p in hp: lampR.alpha_composite(p, (x, 0)); x += p.width
left_w = hp[0].width
# move the spout lower: the genie rises out of it, so its tip must sit low on the right (karar: ajan)
LR = np.asarray(lampR).copy()
sp_x0 = left_w + hp[1].width + round((1205 - OX1) * sx_side)
sp_y0, sp_y1 = 0, round((540 - 112) * sy_mid)
spout = Image.fromarray(LR[sp_y0:sp_y1, sp_x0:].copy())
LR[sp_y0:sp_y1, sp_x0:, 3] = 0
lampR = Image.fromarray(LR)
open_x0 = (W - OPEN) // 2; open_y0 = 66
lamp_x = open_x0 - left_w; lamp_y = open_y0 - lid_h

# ---------- background ----------
bg = Image.open(os.path.join(RAW, 'arka_v1.png')).convert('RGBA').resize((W, H), Image.LANCZOS)
scene = bg.copy()
spout_dy = 250
scene.alpha_composite(spout, (lamp_x + sp_x0, lamp_y + sp_y0 + spout_dy))
scene.alpha_composite(lampR, (lamp_x, lamp_y))

# ---------- symbols ----------
GRID = [
    ['A', 'hourglass', '10', 'Q', 'sack', 'J'],
    ['K', 'J', 'contract', 'A', '10', 'hourglass'],
    ['sack', 'Q', 'K', 'wild', 'inkpot', 'A'],
    ['10', 'contract', 'J', 'sack', 'K', 'Q'],
    ['Q', 'A', 'bonus', '10', 'J', 'contract'],
    ['J', 'K', 'hourglass', 'Q', 'A', '10'],
]
WIN = [(1, 0), (2, 1), (2, 2), (3, 3), (3, 4), (4, 5)]   # (row, col) of the drawn winning path
sym = {n: Image.open(os.path.join(SYM, n + '.png')).convert('RGBA') for n in set(sum(GRID, []))}
def fit(im, side):
    s = side / max(im.size); return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
centres = {}
fills = []
for r in range(ROWS):
    for c in range(COLS):
        n = GRID[r][c]; im = fit(sym[n], CELL * FILL)
        cx = open_x0 + c * CELL + CELL // 2; cy = open_y0 + r * CELL + CELL // 2
        centres[(r, c)] = (cx, cy)
        if (r, c) in WIN:   # hard yellow win rim behind the symbol
            a = np.asarray(im)[..., 3] > 40
            rim = ndi.binary_dilation(a, iterations=4)
            rimI = Image.fromarray(np.dstack([np.full(a.shape, 255), np.full(a.shape, 226), np.full(a.shape, 60), rim * 255]).astype('uint8'))
            scene.alpha_composite(rimI, (cx - im.width // 2, cy - im.height // 2))
        scene.alpha_composite(im, (cx - im.width // 2, cy - im.height // 2))
        fills.append(max(im.size) / CELL)

# ---------- genie ----------
gen = Image.open(os.path.join(RAW, 'maskot_v1.png')).convert('RGBA')
ga = np.asarray(gen)[..., 3] > 30; ys, xs = np.where(ga); gen = gen.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
GH = 600; gen = gen.resize((round(gen.width * GH / gen.height), GH), Image.LANCZOS)
gx = open_x0 + OPEN - 12; gy = 20
# fingertip = leftmost opaque pixel in the upper 60 % of the figure
gA = np.asarray(gen)[..., 3] > 60
cols_any = np.where(gA[: int(GH * 0.6)].any(0))[0]; fx = cols_any.min(); fy = int(np.where(gA[: int(GH * 0.6), fx])[0].mean())
finger = (int(gx + fx), int(gy + fy))

# ---------- smoke ribbon (code-drawn, thick and slow; in game it is an animated strip) ----------
pts = [finger] + [centres[p] for p in reversed(WIN)]
def catmull(ps, n=18):
    out = []
    P = [ps[0]] + ps + [ps[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3) for k in (0, 1)))
    out.append(ps[-1]); return out
curve = catmull(pts)
rib = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(rib)
for i, (x, y) in enumerate(curve):          # taper: thin at the finger, wide in the board
    t = i / len(curve); w = 5 + 7 * min(1, t * 3)
    d.ellipse((x - w - 3, y - w - 3, x + w + 3, y + w + 3), fill=(20, 10, 30, 255))
for i, (x, y) in enumerate(curve):
    t = i / len(curve); w = 5 + 7 * min(1, t * 3)
    d.ellipse((x - w, y - w, x + w, y + w), fill=(56, 230, 216, 255))
for i, (x, y) in enumerate(curve):
    t = i / len(curve); w = 2 + 3 * min(1, t * 3)
    d.ellipse((x - w - 4, y - w - 6, x + w - 4, y + w - 6), fill=(200, 255, 250, 255))
ra = np.asarray(rib).copy(); ra[..., 3] = (ra[..., 3] * 0.55).astype('uint8'); rib = Image.fromarray(ra)
SA = np.asarray(spout)[..., 3] > 60; ty = np.where(SA.any(1))[0].min(); txs = np.where(SA[ty:ty + 12].any(0))[0]
tip = (lamp_x + sp_x0 + int(txs.mean()), lamp_y + sp_y0 + spout_dy + int(ty))
gA2 = np.asarray(gen)[..., 3] > 60; ry = int(GH * 0.62); rx = np.where(gA2[ry])[0]
tail = (gx + int(rx.mean()), gy + ry)
link = catmull([tip, (tip[0] - 10, tip[1] - 40), ((tip[0] + tail[0]) // 2 + 20, (tip[1] + tail[1]) // 2 - 30), tail])
lk = Image.new('RGBA', (W, H)); ldr = ImageDraw.Draw(lk)
for i, (x, y) in enumerate(link):
    w = 16 + 14 * i / len(link); ldr.ellipse((x - w - 3, y - w - 3, x + w + 3, y + w + 3), fill=(20, 10, 30, 255))
for i, (x, y) in enumerate(link):
    w = 16 + 14 * i / len(link); ldr.ellipse((x - w, y - w, x + w, y + w), fill=(56, 230, 216, 255))
scene.alpha_composite(rib)
scene.alpha_composite(lk)
scene.alpha_composite(gen, (gx, gy))

# ---------- lit wish seals (top two) ----------
def mapx(sx_):
    return lamp_x + (sx_ - BX0) * sx_side
def mapy(sy_):
    return lamp_y + (sy_ - 112) * sy_mid
glow = Image.new('RGBA', (W, H)); gd = ImageDraw.Draw(glow)
for (sx_, sy_) in [(196, 320), (196, 452)]:
    x, y = mapx(sx_), mapy(sy_); r = 54
    gd.ellipse((x - r, y - r, x + r, y + r), outline=(255, 90, 200, 255), width=9)
    gd.ellipse((x - r + 12, y - r + 12, x + r - 12, y + r - 12), fill=(255, 120, 210, 70))
scene.alpha_composite(glow.filter(ImageFilter.GaussianBlur(3)))
scene.alpha_composite(glow)

# ---------- logo (code-drawn draft; the game logo is painted later) ----------
lg = Image.new('RGBA', (W, H)); ld = ImageDraw.Draw(lg)
def word(txt, size, x, y):
    f = ImageFont.truetype(FONT, size)
    ld.text((x + 6, y + 7), txt, font=f, fill=(217, 58, 140, 255), stroke_width=7, stroke_fill=(20, 10, 30, 255))
    ld.text((x, y), txt, font=f, fill=(255, 205, 60, 255), stroke_width=7, stroke_fill=(20, 10, 30, 255))
word('GENIE', 72, 24, 2); word('LOOPHOLE', 46, 18, 78)
scene.alpha_composite(lg)

out = scene.convert('RGB'); out.save(os.path.join(K2, 'k2-dizilim.png'))

# ---------- numbers ----------
la = np.asarray(lampR)[..., 3] > 30; ys, xs = np.where(la)
frame = [int(lamp_x + xs.min()), int(max(0, lamp_y + ys.min())), int(lamp_x + xs.max()), int(lamp_y + ys.max())]
body = [open_x0 - 20, frame[1], open_x0 + OPEN + 20, frame[3]]
info = {
    'cell_px': CELL, 'grid': '6x6', 'opening': [open_x0, open_y0, open_x0 + OPEN, open_y0 + OPEN],
    'lamp_bbox': frame, 'lamp_h_pct': round((frame[3] - frame[1]) / H * 100, 1), 'lamp_w_pct': round((frame[2] - frame[0]) / W * 100, 1),
    'lamp_top_pct': round(frame[1] / H * 100, 1), 'lamp_bottom_pct': round(frame[3] / H * 100, 1), 'bar_top_px': BAR_TOP,
    'symbol_fill_mean': round(float(np.mean(fills)) * 100, 1), 'symbol_fill_min': round(float(np.min(fills)) * 100, 1),
    'finger': finger, 'genie_box': [gx, gy, gx + gen.width, gy + gen.height],
}
json.dump(info, open(os.path.join(K2, 'dizilim.json'), 'w'), indent=1)
print(json.dumps(info))

# ---------- semboller-tahta.png: all 11 symbols at board size (84 px cell) on the board velvet + 60 px strip ----------
names = ['contract', 'hourglass', 'sack', 'inkpot', 'wild', 'bonus', 'A', 'K', 'Q', 'J', '10']
allsym = {n: Image.open(os.path.join(SYM, n + '.png')).convert('RGBA') for n in names}
pad = 16
st = Image.new('RGBA', (pad * 2 + 11 * CELL, pad * 3 + CELL + 60 + 22), (26, 15, 36, 255)); sd = ImageDraw.Draw(st)
for i, n in enumerate(names):
    im = fit(allsym[n], CELL * FILL); x = pad + i * CELL + CELL // 2; y = pad + CELL // 2
    st.alpha_composite(im, (x - im.width // 2, y - im.height // 2))
    im = fit(allsym[n], 60 * FILL); x = pad + i * CELL + CELL // 2; y = pad * 2 + CELL + 30
    st.alpha_composite(im, (x - im.width // 2, y - im.height // 2))
sd.text((pad, pad * 2 + CELL + 62), '84 px board cell (top)  /  60 px strip (bottom)', fill=(230, 230, 230, 255))
st.convert('RGB').save(os.path.join(K2, 'semboller-tahta.png'))
