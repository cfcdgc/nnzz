"""Builds qa/SEF-TABAKA.jpg from the captures of tools/tabaka.js (qa/tabaka/*.png) plus the store cover.
   python tools/tabaka.py"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = os.path.join(ROOT, 'qa', 'tabaka')
W, H = 480, 270


def font(n):
    for f in ('C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, n)
    return ImageFont.load_default()


F = font(16)


def tile(img, label):
    im = img.convert('RGB')
    im.thumbnail((W, H), Image.LANCZOS)
    t = Image.new('RGB', (W, H), (18, 12, 22))
    t.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    d = ImageDraw.Draw(t)
    d.rectangle((0, 0, W, 24), fill=(0, 0, 0))
    d.text((6, 3), label, font=F, fill=(255, 230, 200))
    return t


def load(n):
    p = os.path.join(T, n + '.png')
    return Image.open(p) if os.path.exists(p) else None


def mascot(shot, box):
    # the Queen sits on the proscenium arch: the top of the frame box and what rises above it
    if shot is None or not box:
        return None
    cx, w = box['x'] + box['w'] / 2, box['w'] * 0.62
    y0, y1 = max(0, box['y'] - box['h'] * 0.12), box['y'] + box['h'] * 0.42
    return shot.crop((int(cx - w / 2), int(y0), int(cx + w / 2), int(y1)))


kutu = json.load(open(os.path.join(T, 'kutu.json'))) if os.path.exists(os.path.join(T, 'kutu.json')) else {}
items = [
    ('01-giris', 'welcome'), ('02-bosta', 'idle board'), ('04-kazanc', 'win: pluck + silk path'),
    ('06-ek-bonus', 'extra bonus: Finale (Three Acts)'), ('05-bonus-giris', 'bonus intro (Duet)'), ('07-buyuk', 'big win'),
    (None, 'Queen at rest (full size)'), (None, 'Queen extreme pose'), ('09-alim', 'buy menu'),
    ('10-telefon', 'bar phone 390x844'), ('11-popout', 'bar popout 640x360'), (None, 'cover 16:9'),
]
tiles = []
for key, label in items:
    img = None
    if key:
        img = load(key)
    elif 'rest' in label:
        img = mascot(load('02b-bosta-1080'), kutu.get('02b'))
    elif 'extreme' in label:
        img = mascot(load('08-uc-poz'), kutu.get('08'))
    elif 'cover' in label:
        for c in ('store/onizleme-16x9.jpg', 'store/kapak-izgara.jpg'):
            p = os.path.join(ROOT, c)
            if os.path.exists(p):
                img = Image.open(p)
                break
        if img is None:
            d = os.path.join(ROOT, 'store')
            cands = [f for f in os.listdir(d) if f.lower().endswith(('.jpg', '.png', '.webp')) and '16' in f] if os.path.isdir(d) else []
            if cands:
                img = Image.open(os.path.join(d, sorted(cands)[0]))
    if img is None:
        img = Image.new('RGB', (W, H), (60, 0, 0))
        label += ' (MISSING)'
    tiles.append(tile(img, label))

cols = 4
rows = (len(tiles) + cols - 1) // cols
sheet = Image.new('RGB', (cols * W, rows * H), (0, 0, 0))
for i, t in enumerate(tiles):
    sheet.paste(t, ((i % cols) * W, (i // cols) * H))
out = os.path.join(ROOT, 'qa', 'SEF-TABAKA.jpg')
sheet.save(out, quality=82)
print(out, sheet.size)
