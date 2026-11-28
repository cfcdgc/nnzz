"""Menu emblems, bonus cards and intro panels for Roll Model, composed in code from the already cut art (no new generation).
   python art/amblem.py  ->  game/assets/emb/*.webp"""
from PIL import Image
import os
H = os.path.dirname(os.path.abspath(__file__)); CUT = os.path.join(H, 'cut'); OUT = os.path.join(H, '..', 'game', 'assets', 'emb')
os.makedirs(OUT, exist_ok=True)
def L(p): return Image.open(os.path.join(CUT, p)).convert('RGBA')
def fit(im, w, h):
    im = im.copy(); im.thumbnail((w, h), Image.LANCZOS); return im
def canvas(w, h): return Image.new('RGBA', (w, h), (0, 0, 0, 0))
def paste_c(base, im, cx, cy):
    base.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))
def save(im, name, q=88): im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=q, method=6)

# emblems (square 240)
S = 240
c = canvas(S, S); paste_c(c, fit(Image.open(os.path.join(H, '..', 'game', 'assets', 'sym', 'S.webp')).convert('RGBA'), 224, 224), S/2, S/2); save(c, 'fast')
c = canvas(S, S); b = fit(L('ballfx/ball.png'), 220, 220); paste_c(c, b, S/2, S/2); paste_c(c, fit(L('ballfx/plate.png'), 104, 104), S/2, S/2 + 4); save(c, 'roll')
# Night Drive: the ball rolling in front of the neon city; the dark skyline gets a neon rim so it reads on the dark menu card
# (BG7 finish: the first version was a dark skyline strip + a coin and read as an empty card in the menu)
from PIL import ImageFilter
def neon(im, renk=(95, 232, 255), r=3):
    a = im.split()[3].filter(ImageFilter.MaxFilter(2 * r + 1)).filter(ImageFilter.GaussianBlur(r * 0.8))
    g = Image.new('RGBA', im.size, renk + (0,)); g.putalpha(a); g.alpha_composite(im); return g
def gece(w, h, sx, sh, bx, by, bd, mx, my, md):
    c = canvas(w, h)
    paste_c(c, fit(L('ballfx/coin_crown.png'), md, md), mx, my)
    paste_c(c, fit(L('ballfx/ball.png'), bd, bd), bx, by)
    sk = L('props/skyline.png'); sk = sk.crop(sk.getbbox()); sk = fit(sk, sx, sh); sk = neon(sk.resize((sk.width, sk.height)))
    c.alpha_composite(sk, (int(w / 2 - sk.width / 2), h - sk.height - 4))
    return c
save(gece(S, S, 236, 120, S * 0.58, S * 0.44, 150, S * 0.2, S * 0.2, 62), 'night')
c = canvas(S, S); paste_c(c, fit(L('hero/carpet.png'), 230, 120), S/2, S*0.72); paste_c(c, fit(L('hero/roller.png'), 200, 150), S/2, S*0.40); save(c, 'suite')
c = canvas(S, S)
for i, (n, dx, dy) in enumerate([('chip_teal', -52, 12), ('chip_red', 52, 12), ('chip_black', 0, -26)]):
    paste_c(c, fit(L('ballfx/' + n + '.png'), 130, 130), S/2 + dx, S/2 + dy)
save(c, 'mystery')
c = canvas(S, S); paste_c(c, fit(L('hero/milestone.png'), 150, 190), S*0.36, S*0.52); paste_c(c, fit(L('ballfx/ball_gold.png'), 130, 130), S*0.68, S*0.64); save(c, 'mile')
# bonus cards / intro panels (3:2, 360x240)
def card(name, parts):
    c = canvas(360, 240)
    for p, w, h, cx, cy in parts: paste_c(c, fit(L(p), w, h), cx, cy)
    save(c, name)
save(gece(360, 240, 352, 120, 215, 104, 150, 70, 52, 60), 'k_night')
card('k_suite', [('hero/carpet.png', 330, 150, 180, 185), ('hero/roller.png', 250, 170, 180, 105)])
card('k_mile', [('hero/milestone.png', 150, 200, 110, 125), ('ballfx/ball_gold.png', 170, 170, 250, 140)])
card('k_hero', [('hero/hero.png', 220, 236, 180, 120)])
card('k_ball', [('ballfx/ball.png', 200, 200, 150, 125), ('ballfx/plate.png', 92, 92, 150, 128), ('ballfx/coin_crown.png', 80, 80, 285, 80), ('ballfx/coin_tilt.png', 60, 70, 290, 175)])
card('k_roll', [('ballfx/ball.png', 210, 210, 180, 125), ('ballfx/plate.png', 96, 96, 180, 128), ('ballfx/sparkle_y.png', 70, 70, 70, 60), ('ballfx/sparkle_y.png', 50, 50, 300, 190)])
print('ok', sorted(os.listdir(OUT)))
