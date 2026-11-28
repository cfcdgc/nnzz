"""Card pictures for the shell (bonus intro card, Mystery card, buy menu emblems, intro panels) and the store art, cut out of
the painted art in art/out/ (no new generation).   python tools/kart_uret.py
  game/assets/art/kart/b-<kind>.webp   bonus pictures cropped from the 0.46 tall cards to 0.8 (the kit's card frames them
                                        with object-fit: contain; a 0.46 strip would be a thin sliver): karar: ajan
  game/assets/art/kart/p-bat.webp      intro panel: the bat drinking (store character layer, tight)
  store/cover_16x9.jpg, store/tile_3x4.jpg      bright background + character, no text (Studio adds the title)
  store/*_arka.jpg + *_on.png          the two layers for Studio's media editor"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'art' / 'out'
KART = ROOT / 'game' / 'assets' / 'art' / 'kart'
STORE = ROOT / 'store'
KART.mkdir(parents=True, exist_ok=True); STORE.mkdir(parents=True, exist_ok=True)

# bonus card crops: vertical centre of the crop (share of the height) chosen by eye on the contact sheet
CROP = {'night_shift': ('shift', 0.55), 'compound_interest': ('compound', 0.55), 'blood_moon': ('blood', 0.40), 'midnight_snack': ('snack', 0.62)}
for name, (kind, cy) in CROP.items():
    im = Image.open(OUT / 'bonus' / (name + '.webp')).convert('RGBA')
    w, h = im.size; ch = int(round(w / 0.8)); top = max(0, min(h - ch, int(round(h * cy - ch / 2))))
    c = im.crop((0, top, w, top + ch)).resize((352, 440), Image.LANCZOS)
    c.save(KART / ('b-' + kind + '.webp'), quality=88, method=6)
    print('kart', kind, c.size)

ch = Image.open(OUT / 'magaza' / 'character.webp').convert('RGBA')
bb = ch.getbbox(); ch = ch.crop(bb); ch.thumbnail((520, 360), Image.LANCZOS)
ch.save(KART / 'p-bat.webp', quality=88, method=6); print('panel', ch.size)

def store(bg, fg, size, name):
    b = Image.open(OUT / 'magaza' / bg).convert('RGB').resize(size, Image.LANCZOS)
    f = Image.open(OUT / 'magaza' / fg).convert('RGBA').resize(size, Image.LANCZOS)
    b.save(STORE / (name + '_arka.jpg'), quality=90)
    f.save(STORE / (name + '_on.png'), optimize=True)
    o = b.convert('RGBA'); o.alpha_composite(f); o.convert('RGB').save(STORE / (name + '.jpg'), quality=90)
    print('store', name, size)

store('cover_16x9_bg.webp', 'cover_16x9_character.webp', (1920, 1080), 'cover_16x9')
store('tile_3x4_bg.webp', 'tile_3x4_character.webp', (1200, 1600), 'tile_3x4')
