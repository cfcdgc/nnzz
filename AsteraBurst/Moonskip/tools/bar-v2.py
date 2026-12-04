"""bar-v2.py: the game's own painted bet bar, v2 (3 Dec 2026; owner on the K2 bars: "betbar disi ok", the K2 bars were rejected).
   python tools/bar-v2.py            cuts art/raw/bar-v2.png into game/gorunum/boya/ and writes two mock-ups for the owner:
                                     qa/bar-v2-A.jpg (code-drawn calm glass plates) and qa/bar-v2-B.jpg (the painted plate, 3-sliced)
   Layout = ui-core's burst bar at 1280x720 (SKIN-SOZLESMESI: 816 px wide, plate 80 px, spin 112 px, 5 masses):
   FEATURES . money plate (menu/sound, BALANCE, WIN) . bet plate (BET, -/+, the risk pick) . the action stone . auto/turbo
   Parts are cut by connected alpha regions (never by columns). Settings for each game in the GAME dict below."""
import os, sys, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
GAME = json.load(open(os.path.join(ROOT, 'tools', 'bar-v2.json'), encoding='utf8'))
OUT = os.path.join(ROOT, 'game', 'gorunum', 'boya'); os.makedirs(OUT, exist_ok=True)
QA = os.path.join(ROOT, 'qa'); os.makedirs(QA, exist_ok=True)
TTF = os.path.join(ROOT, '..', '..', '..', 'studio-kit', 'kits', 'asteraburst-ui', 'v1', 'tools', 'ttf')
F = lambda w, s: ImageFont.truetype(os.path.join(TTF, 'saira-sc-%d.ttf' % w), s)

# ---- cut
im = Image.open(os.path.join(ROOT, 'art', 'raw', 'bar-v2.png')).convert('RGBA'); a = np.array(im)
m = a[..., 3] > 24
lab, n = ndi.label(ndi.binary_dilation(m, iterations=5))
gs = []
for i in range(1, n + 1):
    mm = (lab == i) & m
    if mm.sum() < 1500: continue
    ys, xs = np.where(mm); gs.append((ys.min(), xs.min(), ys.max() + 1, xs.max() + 1, i))
top = [g for g in gs if g[0] < 200]; mid = sorted([g for g in gs if 200 <= g[0] < 650], key=lambda g: g[1]); bot = sorted([g for g in gs if g[0] >= 650], key=lambda g: g[1])
assert len(top) == 1 and len(mid) == 2 and len(bot) == 3, (len(top), len(mid), len(bot), [g[:4] for g in gs])
parts = {}
for nm, g in zip(['plaka', 'eylem', 'eylem-bas', 'dugme', 'dugme-on', 'amblem'], top + mid + bot):
    y0, x0, y1, x1, i = g; p = 3
    c = a[max(0, y0 - p):y1 + p, max(0, x0 - p):x1 + p].copy()
    keep = (lab[max(0, y0 - p):y1 + p, max(0, x0 - p):x1 + p] == i); c[..., 3] = np.where(keep, c[..., 3], 0)
    img = Image.fromarray(c); parts[nm] = img
    img.save(os.path.join(OUT, nm + '.webp'), quality=92, method=6); print(nm, img.size)

# ---- mock-up
W, H = 1280, 720
bg = Image.open(os.path.join(ROOT, 'K2-stil-karesi.jpg')).convert('RGB').resize((W, H), Image.LANCZOS)
# the K2 frame has its old bar painted in: hide it under a mirrored copy of the scene just above it (mock-up only)
cut = int(H * GAME['gizle']); src = bg.crop((0, cut - (H - cut), W, cut)).transpose(Image.FLIP_TOP_BOTTOM).filter(ImageFilter.GaussianBlur(14))
bg.paste(src, (0, cut))
sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).rectangle((0, H - 150, W, H), fill=0)
grad = Image.linear_gradient('L').resize((W, 150)); g2 = Image.new('L', (W, H), 0); g2.paste(grad.point(lambda v: int(v * .55)), (0, H - 150))
bg = Image.composite(Image.new('RGB', (W, H), (4, 6, 12)), bg, g2)

def fit(img, h):
    return img.resize((max(1, round(img.width * h / img.height)), h), Image.LANCZOS)
def slice3(img, w, h):  # the painted plate: keep the round ends, stretch the middle
    s = fit(img, h); e = int(h * .9); out = Image.new('RGBA', (w, h))
    out.alpha_composite(s.crop((0, 0, e, h)), (0, 0)); out.alpha_composite(s.crop((s.width - e, 0, s.width, h)), (w - e, 0))
    mid = s.crop((e, 0, s.width - e, h)).resize((w - 2 * e, h), Image.LANCZOS); out.alpha_composite(mid, (e, 0)); return out
def code_plate(w, h):
    k = 3; big = Image.new('RGBA', (w * k, h * k)); d = ImageDraw.Draw(big); r = h * k // 2
    d.rounded_rectangle((0, 0, w * k - 1, h * k - 1), r, fill=tuple(GAME['camRenk']) + (int(255 * .84),), outline=(255, 255, 255, 30), width=k)
    d.arc((k * 3, k * 3, h * k - k * 3, h * k - k * 3), 200, 270, fill=(255, 255, 255, 40), width=k)
    d.line((r, k * 3, w * k - r, k * 3), fill=(255, 255, 255, 40), width=k)
    return big.resize((w, h), Image.LANCZOS)
def icon(d, kind, cx, cy, c=(232, 236, 245, 235)):
    if kind == 'menu':
        for j in (-5, 0, 5): d.line((cx - 7, cy + j, cx + 7, cy + j), fill=c, width=2)
    elif kind == 'sound':
        d.polygon([(cx - 8, cy - 3), (cx - 4, cy - 3), (cx + 1, cy - 8), (cx + 1, cy + 8), (cx - 4, cy + 3), (cx - 8, cy + 3)], fill=c)
        d.arc((cx - 3, cy - 7, cx + 9, cy + 7), -50, 50, fill=c, width=2)
    elif kind == 'auto':
        d.arc((cx - 8, cy - 8, cx + 8, cy + 8), 40, 320, fill=c, width=2); d.polygon([(cx + 3, cy - 9), (cx + 10, cy - 5), (cx + 3, cy - 1)], fill=c)
    elif kind == 'turbo':
        for o in (-5, 3): d.line((cx + o - 3, cy - 6, cx + o + 3, cy, cx + o - 3, cy + 6), fill=c, width=2, joint='curve')
def text(d, xy, s, f, fill, anchor='mm'):
    d.text((xy[0], xy[1] + 1), s, font=f, fill=(0, 0, 0, 150), anchor=anchor); d.text(xy, s, font=f, fill=fill, anchor=anchor)

def mock(kind):
    can = bg.convert('RGBA'); d = ImageDraw.Draw(can)
    cy = H - 6 - 56; ph = 80; py = cy - ph // 2
    L = GAME['etiket']; lab_c = tuple(GAME['etiketRenk']); acc = tuple(GAME['vurgu'])
    plate = (lambda w: slice3(parts['plaka'], w, ph)) if kind == 'B' else (lambda w: code_plate(w, ph))
    x = 226
    # 1 FEATURES (the buy key: the small key, big, with the game's emblem)
    k = fit(parts['dugme'], 92); can.alpha_composite(k, (x, cy - 46)); em = fit(parts['amblem'], 46); can.alpha_composite(em, (x + 46 - em.width // 2, cy - 38))
    d = ImageDraw.Draw(can); text(d, (x + 46, cy + 27), 'FEATURES', F(700, 11), (255, 255, 255, 235)); x += 92 + 12
    # 2 money plate
    w = 236; can.alpha_composite(plate(w), (x, py)); d = ImageDraw.Draw(can)
    for j, ch in enumerate(['menu', 'sound']): icon(d, ch, x + 26, py + 26 + j * 28)
    d.line((x + 46, py + 16, x + 46, py + ph - 16), fill=(255, 255, 255, 34), width=1)
    text(d, (x + 103, py + 27), 'BALANCE', F(500, 13), lab_c); text(d, (x + 103, py + 50), '$1,000.00', F(700, 20), (255, 255, 255, 255))
    text(d, (x + 192, py + 27), 'WIN', F(500, 13), lab_c); text(d, (x + 192, py + 50), '$7.40', F(700, 20), acc)
    x += w + 10
    # 3 bet plate with the risk pick
    w = 330; can.alpha_composite(plate(w), (x, py)); d = ImageDraw.Draw(can)
    text(d, (x + 52, py + 27), 'BET', F(500, 13), lab_c); text(d, (x + 52, py + 50), '$1.00', F(700, 20), (255, 255, 255, 255))
    for j, ch in enumerate(['+', '−']):
        kk = fit(parts['dugme'], 28); can.alpha_composite(kk, (x + 92, py + 10 + j * 32)); d = ImageDraw.Draw(can); text(d, (x + 106, py + 23 + j * 32), ch, F(700, 17), (255, 255, 255, 240))
    d.line((x + 132, py + 16, x + 132, py + ph - 16), fill=(255, 255, 255, 34), width=1)
    text(d, (x + 228, py + 18), GAME['secimEtiket'], F(500, 12), lab_c)
    tx0, tw, th, ty = x + 142, 176, 34, py + 30
    d.rounded_rectangle((tx0, ty, tx0 + tw, ty + th), th // 2, fill=(0, 0, 0, 110), outline=(255, 255, 255, 22))
    sw = tw // 3
    for j, s in enumerate(GAME['secim']):
        cx = tx0 + sw * j + sw // 2
        if j == 1:
            d.rounded_rectangle((tx0 + sw * j + 2, ty + 2, tx0 + sw * (j + 1) - 2, ty + th - 2), (th - 4) // 2, fill=tuple(GAME['secimDolgu']) + (235,), outline=acc + (255,), width=2)
            text(d, (cx, ty + th // 2), s, F(700, 13), (255, 255, 255, 255))
        else: text(d, (cx, ty + th // 2), s, F(500, 13), lab_c)
    x += w + 10
    # 4 the action button
    e = fit(parts['eylem'], 112); can.alpha_composite(e, (x, cy - 56)); d = ImageDraw.Draw(can)
    f = F(700, 27); d.text((x + 56, cy + 2), GAME['eylem'], font=f, fill=tuple(GAME['eylemGolge']), anchor='mm', stroke_width=4, stroke_fill=tuple(GAME['eylemGolge']))
    d.text((x + 56, cy), GAME['eylem'], font=f, fill=(255, 255, 255, 255), anchor='mm'); x += 112 + 10
    # 5 auto / turbo
    for j, ch in enumerate(['auto', 'turbo']):
        kk = fit(parts['dugme'], 36); can.alpha_composite(kk, (x, cy - 40 + j * 44)); d = ImageDraw.Draw(can); icon(d, ch, x + 18, cy - 22 + j * 44)
    return can.convert('RGB')

A, B = mock('A'), mock('B')
A.save(os.path.join(QA, 'bar-v2-A.jpg'), quality=88); B.save(os.path.join(QA, 'bar-v2-B.jpg'), quality=88)
sheet = Image.new('RGB', (960, 1080 + 12), (20, 20, 24)); sheet.paste(A.resize((960, 540), Image.LANCZOS), (0, 0)); sheet.paste(B.resize((960, 540), Image.LANCZOS), (0, 552))
dd = ImageDraw.Draw(sheet)
for y0, s in [(0, 'A'), (552, 'B')]:
    dd.rounded_rectangle((12, y0 + 12, 52, y0 + 52), 8, fill=(255, 210, 60)); dd.text((32, y0 + 32), s, font=F(700, 26), fill=(20, 20, 24), anchor='mm')
sheet.save(os.path.join(QA, 'bar-v2-secenekler.jpg'), quality=85); print('ok')
