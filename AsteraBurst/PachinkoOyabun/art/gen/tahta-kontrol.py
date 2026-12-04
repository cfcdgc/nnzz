"""Object sheet -> cut parts -> real-size check on the K2 board + 60 px readability strip.
python tahta.py <oyun klasoru>"""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
G = sys.argv[1]
sheet = Image.open(os.path.join(G, 'art/gen/raw/nesne_v1.png')).convert('RGBA')
A = np.asarray(sheet.getchannel('A'))

def cut(x0, y0, x1, y1):
    sub = A[y0:y1, x0:x1] > 20
    ys, xs = np.where(sub)
    return sheet.crop((x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1))

P = {
    'top_gumus': cut(100, 40, 300, 240), 'top_iz': cut(360, 0, 620, 240), 'top_altin': cut(600, 20, 830, 240),
    'lale_kapali': cut(870, 0, 1070, 240), 'lale_acik': cut(1100, 0, 1410, 240), 'civi': cut(80, 245, 500, 425),
    'cep_celik': cut(545, 241, 825, 420), 'cep_cam': cut(840, 241, 1125, 420), 'cep_neon': cut(1140, 241, 1420, 420),
    'kutu_kapali': cut(125, 428, 360, 600), 'kutu_cam': cut(385, 428, 615, 600), 'kutu_mor': cut(640, 428, 870, 600),
    'kutu_yesil': cut(880, 428, 1130, 590), 'kutu_altin': cut(1155, 428, 1390, 600),
    'bas_sirit': cut(40, 600, 400, 1024), 'bas_kukre': cut(405, 600, 760, 1024), 'durtme': cut(760, 597, 1536, 1024),
}
out = os.path.join(G, 'art/parca'); os.makedirs(out, exist_ok=True)
for k, im in P.items(): im.save(os.path.join(out, k + '.png'))

def fit_h(im, h):
    return im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)

def fit_w(im, w):
    return im.resize((w, max(1, round(im.height * w / im.width))), Image.LANCZOS)

try:
    F = lambda s: ImageFont.truetype('C:/Windows/Fonts/ariblk.ttf', s)
    F(10)
except Exception:
    F = lambda s: ImageFont.load_default()

def label_pocket(im, txt):
    im = im.copy(); d = ImageDraw.Draw(im)
    s = int(im.height * 0.55)
    while s > 6:
        f = F(s); b = d.textbbox((0, 0), txt, font=f)
        if b[2] - b[0] <= im.width * 0.84: break
        s -= 1
    b = d.textbbox((0, 0), txt, font=f)
    x = (im.width - (b[2] - b[0])) / 2 - b[0]; y = (im.height - (b[3] - b[1])) / 2 - b[1] + im.height * 0.04
    d.text((x, y), txt, font=f, fill=(255, 255, 255), stroke_width=max(1, s // 9), stroke_fill=(30, 10, 40))
    return im

# 1) real game size on the K2 board (1280x720 frame)
k2 = Image.open(os.path.join(G, 'K2-stil-karesi.jpg')).convert('RGBA')
board = k2.crop((300, 0, 930, 720))      # machine region
bx = lambda x: x - 300                    # K2 x -> crop x
# pockets: 9 across the glass interior, K2 x 352..876, y ~ 548..600 (measured by eye on K2 1280)
x0, x1, py, ph = 416, 866, 532, 46
pw = (x1 - x0) / 9
tiers = ['cep_neon', 'cep_cam', 'cep_cam', 'cep_celik', 'cep_celik', 'cep_celik', 'cep_cam', 'cep_cam', 'cep_neon']
vals = ['x250', 'x10', 'x3', 'x0.5', 'x0.2', 'x0.5', 'x3', 'x10', 'x250']
for i, (t, v) in enumerate(zip(tiers, vals)):
    p = label_pocket(P[t].resize((int(pw) - 4, ph), Image.LANCZOS), v)
    board.alpha_composite(p, (int(bx(x0 + i * pw + 2)), py))
ball = 22
for (x, y) in [(420, 120), (520, 210), (610, 160), (700, 300), (480, 380), (760, 430), (560, 470)]:
    board.alpha_composite(fit_h(P['top_gumus'], ball), (bx(x), y))
board.alpha_composite(fit_h(P['top_altin'], ball), (bx(650), 250))
board.alpha_composite(fit_h(P['top_iz'], 34), (bx(820), 190))

# 2) 60 px strip
items = [('top_gumus', None), ('top_altin', None), ('lale_kapali', None), ('lale_acik', None), ('civi', None),
         ('cep_celik', 'x0.2'), ('cep_cam', 'x10'), ('cep_neon', 'x1000'), ('kutu_kapali', None), ('kutu_cam', None),
         ('kutu_mor', None), ('kutu_yesil', None), ('kutu_altin', None), ('bas_sirit', None), ('bas_kukre', None), ('durtme', None)]
strip = []
for k, v in items:
    im = fit_h(P[k], 60)
    if im.width > 90: im = fit_w(P[k], 90)
    if v: im = label_pocket(im, v)
    strip.append(im)
SW = 860
S = Image.new('RGBA', (SW, 720), (34, 18, 52, 255)); d = ImageDraw.Draw(S)
d.text((12, 8), '60 px (oyun 1280x720 olcegi; cep rakamlari yalniz QA, kodla gelecek)', fill=(255, 255, 255), font=F(14))
x, y = 12, 40
for im in strip:
    if x + im.width > SW - 10: x, y = 12, y + 80
    S.alpha_composite(im, (x, y + (60 - im.height) // 2)); x += im.width + 18
# same strip on a light background (contrast check)
y2 = y + 100
d.rectangle((0, y2 - 10, SW, 720), fill=(214, 206, 226, 255))
d.text((12, y2 - 4), 'acik zemin (kesim kenari kontrolu)', fill=(20, 10, 30), font=F(14))
x, y = 12, y2 + 22
for im in strip:
    if x + im.width > SW - 10: x, y = 12, y + 80
    S.alpha_composite(im, (x, y + (60 - im.height) // 2)); x += im.width + 18
page = Image.new('RGB', (board.width + SW, 720), (20, 20, 20))
page.paste(board.convert('RGB'), (0, 0)); page.paste(S.convert('RGB'), (board.width, 0))
ImageDraw.Draw(page).text((8, 700), 'oyun boyutu: top 22 px, cep %dx%d px' % (int(pw) - 4, ph), fill=(255, 255, 0), font=F(13))
page.save(os.path.join(G, 'qa/k2/nesne-tahtada.jpg'), quality=86)
print(page.size, 'pocket', int(pw) - 4, ph)
