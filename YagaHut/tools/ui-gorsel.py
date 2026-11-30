"""Pictures for the shell's slots (buy-menu emblems, bonus cards, Mystery cards, intro panels, rules symbols),
composed by code from the game's own painted cut-outs (art/cuts) and background plate. No new generation.
    python tools/ui-gorsel.py            -> game/assets/ui/*.webp
"""
import os, sys
from PIL import Image, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CUTS = os.path.join(ROOT, 'art', 'cuts')
OUT = os.path.join(ROOT, 'game', 'assets', 'ui')
os.makedirs(OUT, exist_ok=True)


def cut(rel):
    im = Image.open(os.path.join(CUTS, rel)).convert('RGBA')
    bb = im.getbbox()
    return im.crop(bb) if bb else im


def fit(im, w, h):
    k = min(w / im.width, h / im.height)
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def paste(dst, im, cx, cy, w, h):
    im = fit(im, w, h)
    dst.alpha_composite(im, (round(cx - im.width / 2), round(cy - im.height / 2)))


def glow(im, rgb, rad, a):
    """a soft painted halo behind a cut-out: the cut-out's own alpha, blurred and tinted"""
    al = im.split()[3].filter(ImageFilter.GaussianBlur(rad))
    al = al.point(lambda v: int(min(255, v * a)))
    g = Image.new('RGBA', im.size, rgb + (0,))
    g.putalpha(al)
    return g


def plate(w, h, tint, bright=1.0, crop=(0.18, 0.0, 0.82, 1.0)):
    """the forest plate, cropped and colour-graded per bonus (a painted picture, not a CSS gradient)"""
    bg = Image.open(os.path.join(ROOT, 'game', 'assets', 'bg', 'orman.jpg')).convert('RGB')
    x0, y0, x1, y1 = [round(v * s) for v, s in zip(crop, (bg.width, bg.height, bg.width, bg.height))]
    bg = bg.crop((x0, y0, x1, y1))
    k = max(w / bg.width, h / bg.height)
    bg = bg.resize((round(bg.width * k), round(bg.height * k)), Image.LANCZOS)
    bg = bg.crop(((bg.width - w) // 2, (bg.height - h) // 2, (bg.width - w) // 2 + w, (bg.height - h) // 2 + h))
    g = ImageEnhance.Color(bg).enhance(0.35)
    r, gg, b = tint
    lut = [min(255, int(i * r * bright)) for i in range(256)] + [min(255, int(i * gg * bright)) for i in range(256)] + [min(255, int(i * b * bright)) for i in range(256)]
    return g.point(lut).convert('RGBA')


def save(im, name, q=88):
    im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=q, method=6)


def withglow(im, rgb, rad=10, a=1.6):
    pad = rad * 3
    c = Image.new('RGBA', (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0))
    c.alpha_composite(glow(Image.new('RGBA', c.size, (0, 0, 0, 0)), rgb, 1, 0), (0, 0))
    big = Image.new('RGBA', c.size, (0, 0, 0, 0)); big.alpha_composite(im, (pad, pad))
    c.alpha_composite(glow(big, rgb, rad, a)); c.alpha_composite(big)
    return c


W_FULL, S_FULL = cut('s2_ozel/W_full.png'), cut('s2_ozel/S_full.png')
WE, X = cut('s1_semboller/We.png'), cut('s1_semboller/X.png')
CARD, SIDE, RIDER, DOOR, WITCH = (cut('bn1_bonus/' + n + '.png') for n in ('card', 'side', 'rider', 'door', 'witch'))
SKULL, FL_S, FL_B, FL_G = cut('f1_fenerler/skull.png'), cut('f1_fenerler/flame_s.png'), cut('f1_fenerler/flame_b.png'), cut('f1_fenerler/flame_g.png')
COMET, EMBER, SPARK = cut('fx1_efekt/comet.png'), cut('fx1_efekt/ember.png'), cut('fx1_efekt/spark.png')
FRAME, ROOF = cut('h1_kulube/frame.png'), cut('h1_kulube/roof.png')


def lantern(flame, size=256):
    c = Image.new('RGBA', (size, round(size * 1.3)), (0, 0, 0, 0))
    paste(c, flame, size / 2, size * 0.42, size * 0.9, size * 0.8)
    paste(c, SKULL, size / 2, size * 0.86, size * 0.74, size * 0.74)
    return c


# ---- buy-menu emblems (square, transparent): one picture per card
def emblem(im, name, rgb):
    c = Image.new('RGBA', (240, 240), (0, 0, 0, 0))
    g = withglow(fit(im, 200, 200), rgb, 9, 1.3)
    paste(c, g, 120, 120, 236, 236)
    save(c, 'emb-' + name)


emblem(S_FULL, 'ante', (182, 255, 46))
emblem(W_FULL, 'ride', (255, 106, 26))
emblem(lantern(FL_B), 'turn', (255, 80, 40))
emblem(WE, 'scorch', (255, 60, 20))
emblem(CARD, 'mystery', (150, 255, 120))

# ---- bonus intro / total cards (16:10 painted scenes) and Mystery cards
def scene(name, tint, bright, parts, w=640, h=400):
    c = plate(w, h, tint, bright)
    for p in parts:
        p(c, w, h)
    save(c, 'bonus-' + name, 86)
    m = c.resize((240, 150), Image.LANCZOS)
    save(m, 'my-' + name, 86)


scene('turn', (1.25, 0.55, 0.4), 0.9, [
    lambda c, w, h: paste(c, withglow(fit(lantern(FL_B), 150, 200), (255, 90, 40), 10), w * 0.17, h * 0.55, 170, 230),
    lambda c, w, h: paste(c, withglow(fit(lantern(FL_B), 150, 200), (255, 90, 40), 10), w * 0.83, h * 0.55, 170, 230),
    lambda c, w, h: paste(c, withglow(SIDE, (255, 160, 90), 12, 1.2), w * 0.5, h * 0.52, 300, 390)])
scene('scorch', (1.35, 0.45, 0.25), 0.85, [
    lambda c, w, h: [paste(c, withglow(fit(WE, 120, 120), (255, 70, 20), 8), w * x, h * 0.62, 150, 150) for x in (0.2, 0.4, 0.6, 0.8)],
    lambda c, w, h: paste(c, withglow(fit(lantern(FL_G), 150, 200), (120, 255, 150), 10), w * 0.5, h * 0.36, 190, 250)])
scene('rider', (0.45, 0.85, 0.55), 0.7, [
    lambda c, w, h: paste(c, withglow(RIDER, (110, 255, 140), 14, 1.5), w * 0.5, h * 0.5, 380, 380)])
scene('ride', (0.9, 0.7, 1.1), 0.95, [
    lambda c, w, h: paste(c, COMET.transpose(Image.FLIP_LEFT_RIGHT), w * 0.34, h * 0.55, 300, 140),
    lambda c, w, h: paste(c, withglow(W_FULL, (255, 120, 40), 12, 1.4), w * 0.62, h * 0.5, 280, 330)])
# the blank Mystery card: the oven door stays shut
blank = plate(640, 400, (0.8, 0.75, 0.9), 0.7)
paste(blank, withglow(DOOR, (255, 150, 80), 8, 1.0), 320, 205, 260, 300)
save(blank.resize((240, 150), Image.LANCZOS), 'my-blank', 86)

# ---- intro panels (3:2)
def panel(name, tint, parts):
    c = plate(360, 240, tint, 0.95)
    for p in parts:
        p(c)
    save(c, 'panel-' + name, 86)


panel('mortar', (0.95, 0.8, 1.05), [lambda c: paste(c, COMET.transpose(Image.FLIP_LEFT_RIGHT), 120, 130, 200, 90), lambda c: paste(c, withglow(W_FULL, (255, 120, 40), 8), 230, 120, 170, 200)])
panel('lantern', (1.1, 0.7, 0.6), [lambda c: [paste(c, withglow(fit(lantern(fl), 100, 130), (255, 110, 50), 8), x, 125, 110, 190) for x, fl in ((70, FL_S), (180, FL_B), (290, FL_G))]])
panel('stomp', (1.0, 0.7, 0.75), [lambda c: paste(c, withglow(X, (255, 59, 92), 10), 180, 120, 190, 190)])
panel('turn', (1.2, 0.55, 0.45), [lambda c: paste(c, withglow(SIDE, (255, 150, 80), 8), 180, 125, 140, 220)])

# ---- rules pictures: the special symbols (the regular ones are game/assets/sym/*.webp) and a lit lantern
for n, im in (('W', W_FULL), ('We', WE), ('S', S_FULL), ('X', X)):
    c = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); paste(c, im, 128, 128, 240, 240); save(c, 'sym-' + n)
c = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); paste(c, lantern(FL_B), 128, 128, 240, 250); save(c, 'sym-lantern')
print('ui pictures ->', OUT, len(os.listdir(OUT)), 'files')

# ---- the layout data the stage needs from art/parcalar.json (art/ is not shipped): lantern places, scenery parts, board, dormer, logo
import json
P = json.load(open(os.path.join(ROOT, 'art', 'parcalar.json'), encoding='utf8'))
keep = ('name', 'tex', 'size', 'pivot', 'x', 'y', 'z', 'sx', 'rot')
yer = {
    'not': 'written by tools/ui-gorsel.py from art/parcalar.json; design px of the 1280x720 scene',
    'fener': P['fener']['yerler16x9'],
    'sahne': [{k: p[k] for k in keep if k in p} for p in P['sahne']['parts'] if p['name'] != 'crow'],
    'board': P['kulube']['board'], 'dormer': P['kulube']['dormer'], 'logo': P['tekler']['logo'],
}
json.dump(yer, open(os.path.join(ROOT, 'game', 'assets', 'yerlesim.json'), 'w', encoding='utf8'), indent=1)
print('layout -> game/assets/yerlesim.json')
