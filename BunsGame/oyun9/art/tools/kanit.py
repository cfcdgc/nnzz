"""One control page for the chef: orkestra/kanit02/BG28-sanat.jpg (scene preview, genie puppet, symbols, props/fx, logo, bonus cards, cover)."""
import os, sys, json
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import maskot as M

HERE = os.path.dirname(os.path.abspath(__file__)); ART = os.path.normpath(os.path.join(HERE, '..'))
GAME = os.path.normpath(os.path.join(ART, '..')); A = os.path.join(GAME, 'game', 'assets', 'art')
KANIT = os.path.normpath(os.path.join(GAME, '..', '..', '..', 'orkestra', 'kanit02'))
FONT = os.path.normpath(os.path.join(GAME, '..', 'kit', 'v3', 'fonts', 'lilita-one-400-latin.woff2'))
f = ImageFont.truetype(FONT, 18)
PW = 1700
page = Image.new('RGBA', (PW, 1500), (34, 26, 44, 255)); d = ImageDraw.Draw(page)


def lab(x, y, t): d.text((x, y), t, font=f, fill=(255, 230, 120, 255))


def on(im, col):
    b = Image.new('RGBA', im.size, col); b.alpha_composite(im.convert('RGBA')); return b


def fit_h(im, h): return im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)


# row 1: scene preview + puppet
sc = Image.open(os.path.join(ART, 'sahne-onizleme.png')).convert('RGBA').resize((1024, 576), Image.LANCZOS)
lab(10, 6, 'Sahne onizleme 1280x720 (kodla dizildi; duman seridi ve hareket birlestirmede)'); page.alpha_composite(sc, (10, 30))
parts = M.load_parts()
poses = [({}, ()), ({'armL': -25, 'handL': 10, 'armR': 20, 'head': -8, 'torso': -6, 'tail2': -10, 'tail3': 14, 'ponytail': -10}, ('mouth_grin',)),
         ({'armL': -70, 'armR': -10, 'head': 7, 'tail1': 8}, ('lidL', 'lidR', 'mouth_laugh'))]
x = 1046; lab(x, 6, 'Cin kesme kukla, dinlenme pozu tam boy (16 parca)')
im = on(fit_h(M.render(parts)[0], 560), (90, 90, 104, 255)); page.alpha_composite(im, (x, 30))

# row 2: symbols 84 px + 60 px, logo
y = 620; lab(10, y, 'Semboller 84 px (H1-H5 yeni, WILD, BONUS, L1-L5) ve 60 px')
meta = json.load(open(os.path.join(A, 'sym', 'semboller.json')))
order = ['ring', 'carpet', 'potion', 'briefcase', 'hourglass', 'wild', 'bonus', 'A', 'K', 'Q', 'J', '10']
strip = Image.new('RGBA', (12 * 88 + 8, 160), (26, 15, 36, 255))
for i, n in enumerate(order):
    t = Image.open(os.path.join(A, 'sym', n + '.webp')).convert('RGBA')
    strip.alpha_composite(t.resize((84, 84), Image.LANCZOS), (6 + i * 88, 6))
    strip.alpha_composite(t.resize((60, 60), Image.LANCZOS), (18 + i * 88, 96))
page.alpha_composite(strip, (10, y + 24))
lg = Image.open(os.path.join(A, 'logo', 'logo.webp')).convert('RGBA')
lab(1090, y, 'Logo (boyanmis, sol ust)'); page.alpha_composite(on(fit_h(lg, 120), (60, 200, 192, 255)), (1090, y + 24))
lab(1360, y, 'Pozlar: spin / buyuk kazanc')
px_ = 1360
for pose, aux in poses[1:]:
    im = on(fit_h(M.render(parts, pose=pose, show_aux=aux)[0], 170), (236, 236, 242, 255)); page.alpha_composite(im, (px_, y + 24)); px_ += im.width + 6

# row 3: lamp frame alone, props, fx
y = 820; lab(10, y, 'Lamba tahta (ayri katman), sahne parcalari, efektler (kontrast zemin)')
lamp = Image.open(os.path.join(A, 'sahne', 'lamp.webp')).convert('RGBA')
x = 10; t = on(fit_h(lamp, 220), (0, 160, 90, 255)); page.alpha_composite(t, (x, y + 24)); x += t.width + 8
for n in ['curtainL', 'lantern', 'smoke_big', 'carpet_cat']:
    t = on(fit_h(Image.open(os.path.join(A, 'sahne', n + '.webp')).convert('RGBA'), 220 if n != 'carpet_cat' else 120), (0, 160, 90, 255))
    page.alpha_composite(t, (x, y + 24)); x += t.width + 8
fx = ['seal_off', 'seal_on', 'sparkle', 'puff', 'flame', 'smoke_ring', 'coin', 'smoke_ribbon']
fy = y + 24 + 126; fxx = x - 0
xx = 10 + on(fit_h(lamp, 220), (0, 0, 0, 255)).width + 8 + 0
for i, n in enumerate(fx):
    t = on(fit_h(Image.open(os.path.join(A, 'fx', n + '.webp')).convert('RGBA'), 90), (0, 160, 90, 255))
    if x + t.width > PW: break
    page.alpha_composite(t, (x, y + 24)); x += t.width + 6

# row 4: bonus cards + cover
y = 1080; lab(10, y, 'Bonus giris resimleri (One Wish / Three Wishes / Master Wish / Mystery Lamp / Unbottled)')
x = 10
for n in ['one_wish', 'three_wishes', 'master_wish', 'mystery_lamp', 'unbottled']:
    t = on(fit_h(Image.open(os.path.join(A, 'bonus', n + '.webp')).convert('RGBA'), 380), (0, 160, 90, 255)); page.alpha_composite(t, (x, y + 24)); x += t.width + 6
lab(x + 10, y, 'Kapak: 3:4 ve 16:9 (editor onizlemesi), on plan ayri seffaf')
c34 = fit_h(Image.open(os.path.join(GAME, 'store', 'onizleme-3x4.jpg')).convert('RGBA'), 380); page.alpha_composite(c34, (x + 10, y + 24))
c169 = Image.open(os.path.join(GAME, 'store', 'onizleme-16x9.jpg')).convert('RGBA')
c169 = c169.resize((PW - (x + 20 + c34.width) - 10, round(c169.height * (PW - (x + 20 + c34.width) - 10) / c169.width)), Image.LANCZOS)
page.alpha_composite(c169, (x + 20 + c34.width, y + 24))
fg = on(fit_h(Image.open(os.path.join(GAME, 'store', 'fg-3x4.png')).convert('RGBA'), 380 - c169.height - 8), (0, 160, 90, 255))
page.alpha_composite(fg, (x + 20 + c34.width, y + 24 + c169.height + 8))
fg2 = on(fit_h(Image.open(os.path.join(GAME, 'store', 'fg-16x9.png')).convert('RGBA'), 380 - c169.height - 8), (0, 160, 90, 255))
page.alpha_composite(fg2, (x + 26 + c34.width + fg.width, y + 24 + c169.height + 8))
page = page.crop((0, 0, PW, y + 24 + 390))
os.makedirs(KANIT, exist_ok=True)
page.convert('RGB').save(os.path.join(KANIT, 'BG28-sanat.jpg'), quality=84)
print(page.size)
