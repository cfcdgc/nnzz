"""One control page for the chef: orkestra/kanit02/AW29-sanat.jpg (screen, night board, symbols, mascot, cover, props/fx)."""
import os, json
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ART = os.path.join(ROOT, 'game', 'assets', 'art')
OUT = os.path.normpath(os.path.join(ROOT, '..', '..', 'orkestra', 'kanit02', 'AW29-sanat.jpg'))


def on(bgc, im):
    im = im.convert('RGBA'); b = Image.new('RGBA', im.size, bgc + (255,)); b.alpha_composite(im); return b.convert('RGB')


def fitw(im, w):
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def fith(im, h):
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


W = 1920
rows = []
scr = Image.open(os.path.join(HERE, 'sahne-onizleme.png')).convert('RGB')
night = Image.open(os.path.join(HERE, 'sahne-onizleme-gece.png')).convert('RGB')
m = Image.open(os.path.join(HERE, 'maskot-birlesik.png'))
mbig = on((70, 110, 160), m)
r1 = Image.new('RGB', (W, 720), (24, 24, 28))
r1.paste(scr, (0, 0))
r1.paste(fitw(night, 640 - 20), (1290, 0))
r1.paste(fith(mbig, 720 - 360 - 10), (1290, 360 + 10))
rows.append(('1280x720 kodla dizilim (son dokular) | gizli bonus: duz tahta | maskot oyundaki boyda (comelme)', r1))
ys = Image.open(os.path.join(HERE, 'sahne-onizleme-yilan.png')).convert('RGB').crop((300, 0, 980, 640))
r2 = Image.new('RGB', (W, 480), (24, 24, 28))
r2.paste(fith(ys, 480), (0, 0)); x = fith(ys, 480).width + 10
for n in ('govde', 'bas', 'cene'):
    t = fith(on((70, 110, 160), Image.open(os.path.join(ART, 'yilan', n + '.webp'))), {'govde': 480, 'bas': 200, 'cene': 70}[n])
    r2.paste(t, (x, 0 if n != 'cene' else 210)); x += t.width + 10 if n != 'bas' else 0
rows.append(('Feathered Serpent: 4. makarada dinlenme pozu (govde + bas + ayri alt cene, pivotlar sahne.json yilan)', r2))
ks = Image.open(os.path.join(HERE, 'kontrol-semboller.png')).convert('RGB')
rows.append(('semboller: statik / parcalardan aktor / kazanc pozu / 60 px', fitw(ks, W)))
mp = Image.open(os.path.join(HERE, 'maskot-pozlar.png')).convert('RGB')
rows.append(('maskot kesme kukla pozlari (25 parca): durus, comelme, tutunma, sicrama, firlatma, kukreme', fitw(mp, W)))
st = os.path.join(ROOT, 'store')
c1 = Image.open(os.path.join(st, 'onizleme-3x4.jpg')); c2 = Image.open(os.path.join(st, 'onizleme-16x9.jpg'))
f1 = on((40, 200, 90), Image.open(os.path.join(st, 'fg-3x4.png'))); f2 = on((40, 200, 90), Image.open(os.path.join(st, 'fg-16x9.png')))
hand = Image.open(os.path.join(st, 'fg-3x4.png')).convert('RGBA').crop((0, 250, 700, 1000))
r4 = Image.new('RGB', (W, 560), (24, 24, 28))
x = 0
for im in (fith(c1, 560), fith(f1, 560), fith(on((40, 200, 90), hand), 560), fith(c2, 300), fith(f2, 250)):
    if im.height == 560:
        r4.paste(im, (x, 0)); x += im.width + 10
    elif im.height == 300:
        r4.paste(im, (x, 0)); xx = x
    else:
        r4.paste(im, (xx, 305)); x = xx + max(im.width, 533) + 10
bg = [fith(Image.open(os.path.join(st, 'bg-3x4.png')).convert('RGB'), 270), fith(Image.open(os.path.join(st, 'bg-16x9.png')).convert('RGB'), 270)]
r4.paste(bg[0], (x, 0)); r4.paste(fitw(bg[1], 300), (x, 280))
rows.append(('kapak: 3x4 onizleme, fg-3x4 (yesil zeminde), el/kalp kirpimi, 16x9 onizleme + fg-16x9, bg-3x4, bg-16x9', r4))
tiles = []
for d, names in (('nesne', ['yilan_heykel', 'mangal', 'alev', 'monstera', 'palmiye', 'sarmasik', 'kus_govde', 'kus_kanat', 'kus_kanat2']),
                 ('bonus', ['obsidian_strike', 'fifth_sun', 'feathered_serpent', 'night_of_the_jaguar', 'mystery_sun', 'war_drums']),
                 ('disk', ['disk_kapali', 'disk_acik', 'halka5', 'isinlar'])):
    for n in names:
        tiles.append(on((70, 110, 160), Image.open(os.path.join(ART, d, n + '.webp'))))
tiles.append(Image.open(os.path.join(ART, 'fx.webp')).convert('RGB'))
tiles.append(on((70, 110, 160), Image.open(os.path.join(ART, 'logo', 'logo.webp'))))
r5 = Image.new('RGB', (W, 250), (24, 24, 28))
x = 0; y = 0
for t in tiles:
    t = fith(t, 115)
    if x + t.width > W:
        x = 0; y += 125
    if y + 115 > r5.height:
        break
    r5.paste(t, (x, y)); x += t.width + 6
rows.append(('sahne nesneleri, bonus amblemleri, disk (kapali/acik/halka/isin), fx (siyah = toplamali), logo', r5))
Ht = sum(r.height + 26 for _, r in rows)
page = Image.new('RGB', (W, Ht), (12, 12, 14))
d = ImageDraw.Draw(page)
y = 0
for lab, r in rows:
    d.text((8, y + 6), 'AW29 Jaguar Heartbreak | ' + lab, fill=(255, 230, 80))
    page.paste(r, (0, y + 24)); y += r.height + 26
os.makedirs(os.path.dirname(OUT), exist_ok=True)
page.save(OUT, quality=84)
print(OUT, page.size)
