# Store art with the title, laid out in code (BG7 finish, 26 Nov 2026). No new generation.
#   python art/store_baslik.py
# Rebuilds the layers with art/store.py in the game's palette (store/cover-bg-16x9.jpg, tile-bg-3x4.jpg, hero-group.png, hero.png) and the painted
# game logo (art/cut logo sheet, the same art the game shows; its letters were cut from the K2 sheet and checked by eye).
# Writes the Studio set, the same names as the other games of the wave:
#   store/cover-16x9-bg.jpg  cover-16x9-fg.png  cover-16x9.jpg   (bg + transparent subject + the composed preview with the title)
#   store/tile-3x4-bg.jpg    tile-3x4-fg.png    tile-3x4.jpg
# The Studio editor adds its own title over bg + fg; the composed .jpg files are the previews with our painted logo.
import os, sys
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cutlib as C
import assemble as A

S = A.STORE


def shadowed(im, r=10, a=150):
    """The logo with a soft dark drop shadow so it reads on the bright sky."""
    pad = r * 3
    cv = Image.new('RGBA', (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0))
    al = Image.new('L', cv.size, 0); al.paste(im.split()[3], (pad, pad + r // 2))
    al = al.filter(ImageFilter.GaussianBlur(r)).point(lambda v: v * a // 255)
    sh = Image.new('RGBA', cv.size, (20, 8, 30, 255)); sh.putalpha(al)
    cv = Image.alpha_composite(cv, sh); cv.alpha_composite(im, (pad, pad))
    return cv


def fit(im, w=None, h=None):
    s = (w / im.width) if w else (h / im.height)
    return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)


def run():
    # the layers in the GAME's palette: the plate as the game shows it (game/assets/bg/bg.jpg, the turquoise -> orange regrade of
    # art/bg_regrade.py), not the raw violet plate (the BG6 palette the regrade moved away from); same resolution as the raw plate
    import store as ST
    A.bg_main = lambda: Image.open(os.path.join(A.OUT, 'bg', 'bg.jpg')).convert('RGB')
    ST.run()
    logo = C.trim(A.logo_fixed())[0]                                    # v1.1.0: the same crown-coin logo the game shows (no currency sign)
    bg16 = Image.open(os.path.join(S, 'cover-bg-16x9.jpg')).convert('RGBA')
    grp = Image.open(os.path.join(S, 'hero-group.png')).convert('RGBA')
    hero = Image.open(os.path.join(S, 'hero.png')).convert('RGBA')
    bg34 = Image.open(os.path.join(S, 'tile-bg-3x4.jpg')).convert('RGBA')

    # 16:9 -- subject right of centre (as preview-cover), logo in the free upper-left sky
    bg16.convert('RGB').save(os.path.join(S, 'cover-16x9-bg.jpg'), quality=90)
    fg = Image.new('RGBA', bg16.size, (0, 0, 0, 0)); g = fit(grp, h=860); fg.alpha_composite(g, (min(1920 - g.width, 1270 - g.width // 2), 1070 - g.height))
    fg.save(os.path.join(S, 'cover-16x9-fg.png'))
    cov = Image.alpha_composite(bg16, fg)
    lg = shadowed(fit(logo, w=660)); cov.alpha_composite(lg, (36, 24))
    cov.convert('RGB').save(os.path.join(S, 'cover-16x9.jpg'), quality=90)

    # 3:4 -- the beetle on his ball, logo across the top
    bg34.convert('RGB').save(os.path.join(S, 'tile-3x4-bg.jpg'), quality=90)
    fg = Image.new('RGBA', bg34.size, (0, 0, 0, 0)); h = fit(hero, h=930); fg.alpha_composite(h, (576 - h.width // 2, 1520 - h.height))
    for sid, cx, by, hh, rot in (('H1', 170, 1060, 230, -12), ('H3', 990, 1060, 250, 10), ('H4', 150, 1500, 250, 8), ('H2', 1000, 1500, 230, -8)):   # v1.1.0 symbols
        sv = Image.new('RGBA', bg34.size, (0, 0, 0, 0)); im = A.sym_flat(sid); k = hh / im.height
        A.place(sv, im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS), (cx, by), (0.5, 1.0), rot); fg.alpha_composite(sv)
    fg.save(os.path.join(S, 'tile-3x4-fg.png'))
    til = Image.alpha_composite(bg34, fg)
    lg = shadowed(fit(logo, w=740)); til.alpha_composite(lg, (576 - lg.width // 2, 0))
    til.convert('RGB').save(os.path.join(S, 'tile-3x4.jpg'), quality=90)
    for f in ['cover-16x9.jpg', 'tile-3x4.jpg']:
        print(f, Image.open(os.path.join(S, f)).size, os.path.getsize(os.path.join(S, f)) // 1024, 'KB')


if __name__ == '__main__':
    run()
