# Emblems for the buy menu, bonus cards and the living intro, composed from the game's own cut sprites (no new generation).
import os
from PIL import Image, ImageChops, ImageEnhance, ImageFilter
K = os.path.join(os.path.dirname(__file__), '..', '..', 'game', 'assets')
A = os.path.join(K, 'art')
def ld(p): return Image.open(os.path.join(A, p + '.webp')).convert('RGBA')
def tint(im, rgb, keep=0.0):
    r, g, b, a = im.split(); L = im.convert('L')
    col = Image.merge('RGB', [L.point(lambda v, c=c: int(min(255, v * c / 255 * 1.25 + keep * v))) for c in rgb])
    return Image.merge('RGBA', (*col.split(), a))
def fit(im, w, h):
    s = min(w / im.width, h / im.height); return im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
def glow(size, rgb, r=0.48, a=230):
    g = ld('fx/glow_soft'); g = tint(g, rgb); g = g.resize((int(size * r * 2),) * 2, Image.LANCZOS)
    al = g.split()[3].point(lambda v: int(v * a / 255)); g.putalpha(al); return g
def put(base, im, cx, cy):
    base.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))
def save(im, name, q=90):
    p = os.path.join(K, name); os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p, 'WEBP', quality=q, method=6); print(name, im.size)
N = 360
col = ld('fx/keen_column'); W = ld('sym/W'); Sc = ld('sym/S'); rose = ld('fx/rose'); scream = ld('maskot/head_scream')
# Wake: three cyan ghost columns rising out of a cyan halo, the banshee in front
e = Image.new('RGBA', (N, N)); put(e, glow(N, (90, 240, 255), 0.5), N / 2, N / 2)
for i, x in enumerate([0.24, 0.5, 0.76]):
    c = fit(tint(col, (150, 255, 245)), 90, 300); put(e, c, N * x, N * (0.52 if i != 1 else 0.46))
put(e, fit(W, 200, 200), N / 2, N * 0.6); save(e, 'art/bonus/wake.webp')
# Storm of Wails: violet halo, two slanted columns, the banshee
e = Image.new('RGBA', (N, N)); put(e, glow(N, (190, 110, 255), 0.5), N / 2, N / 2)
for x, ang in [(0.27, 14), (0.73, -14)]:
    c = fit(tint(col, (225, 170, 255)), 95, 310).rotate(ang, expand=True, resample=Image.BICUBIC); put(e, c, N * x, N * 0.5)
put(e, fit(tint(W, (230, 200, 255), 0.55), 210, 210), N / 2, N * 0.58); save(e, 'art/bonus/storm.webp')
# The Last Keen: the rose window huge on a crimson halo
e = Image.new('RGBA', (N, N)); put(e, glow(N, (255, 80, 130), 0.5), N / 2, N / 2); put(e, fit(rose, 290, 290), N / 2, N / 2); save(e, 'art/bonus/lastkeen.webp')
# One Scream: the screaming head on a rose-cyan halo
e = Image.new('RGBA', (N, N)); put(e, glow(N, (90, 240, 255), 0.5), N / 2, N / 2); put(e, fit(rose, 250, 250), N / 2, N * 0.42)
put(e, fit(scream, 250, 250), N / 2, N * 0.56); save(e, 'art/bonus/scream.webp')
# Omen: the silver comb in a violet halo
e = Image.new('RGBA', (N, N)); put(e, glow(N, (200, 90, 255), 0.5), N / 2, N / 2); put(e, fit(Sc, 270, 270), N / 2, N / 2); save(e, 'art/bonus/omen.webp')
# Mystery Omen: two combs (reels 1 and 2 always) over the dim rose
e = Image.new('RGBA', (N, N)); put(e, glow(N, (160, 120, 255), 0.5), N / 2, N / 2)
put(e, ImageEnhance.Brightness(fit(rose, 300, 300)).enhance(0.55), N / 2, N / 2)
put(e, fit(Sc, 190, 190), N * 0.34, N * 0.55); put(e, fit(Sc, 190, 190), N * 0.66, N * 0.55); save(e, 'art/bonus/mystery.webp')
# intro layers: a halo (turns), the ghost column (sways), the banshee (swims); max-win card: the rose window
save(glow(N, (90, 240, 255), 0.5, 255), 'intro/hale.webp')
c = Image.new('RGBA', (N, N)); put(c, fit(tint(col, (170, 255, 248)), 120, 340), N / 2, N / 2); save(c, 'intro/column.webp')
save(fit(W, 300, 300), 'intro/banshee.webp')
e = Image.new('RGBA', (N, N)); put(e, glow(N, (255, 110, 170), 0.5), N / 2, N / 2); put(e, fit(rose, 300, 300), N / 2, N / 2); save(e, 'intro/rose.webp')
bg = Image.open(os.path.join(A, 'bg/far_land.webp')).convert('RGB').resize((960, 540), Image.LANCZOS); save(bg, 'intro/bg.webp', 82)
