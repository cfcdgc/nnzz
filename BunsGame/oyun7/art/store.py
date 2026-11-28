# Store cover (16:9) and tile (3:4) for Roll Model, compiled in code from the existing layers. No new generation, no text, no multiplier.
#   python art/store.py   -> store/cover-bg-16x9.jpg, tile-bg-3x4.jpg, hero.png, hero-group.png, preview-cover.jpg, preview-tile.jpg
import os, sys
from PIL import Image, ImageEnhance
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cutlib as C
import assemble as A


def bright_bg(w, h, focus=0.5):
    bg = A.bg_main()
    s = max(w / bg.width, h / bg.height)
    bg = bg.resize((round(bg.width * s), round(bg.height * s)), Image.LANCZOS)
    x = round((bg.width - w) * focus); y = round((bg.height - h) * 0.5)
    bg = bg.crop((x, y, x + w, y + h))
    return ImageEnhance.Brightness(ImageEnhance.Color(bg).enhance(1.3)).enhance(1.08).convert('RGBA')   # v1.1.0: the game plate is paler now; the store wants it bright


def put(cv, im, cx, by, h=None, w=None, rot=0, flip=False):
    s = (h / im.height) if h else (w / im.width)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    A.place(cv, im, (cx, by), (0.5, 1.0), rot, flip)


def group():
    """Foreground subject: the beetle on his ball with a few symbol objects around him (objects only, nothing with writing)."""
    hero = C.trim(A.load('hero', 'hero'))[0]
    cv = Image.new('RGBA', (1500, 900), (0, 0, 0, 0))
    put(cv, A.sym_flat('H1'), 300, 520, h=250, rot=-12)
    put(cv, A.sym_flat('H4'), 190, 840, h=260, rot=8)
    put(cv, A.sym_flat('H2'), 1230, 850, h=250, rot=-8)
    put(cv, A.sym_flat('H3'), 1260, 520, h=260, rot=10)
    put(cv, A.sym_flat('N'), 470, 880, h=200, rot=-6)
    put(cv, C.trim(A.load('ballfx', 'chip_red'))[0], 1010, 880, h=120, rot=14)
    put(cv, C.trim(A.load('ballfx', 'coin_tilt'))[0], 1090, 300, h=90)
    put(cv, hero, 750, 895, h=880)
    return C.trim(cv)[0], hero


def run():
    os.makedirs(A.STORE, exist_ok=True)
    grp, hero = group()
    hero.save(os.path.join(A.STORE, 'hero.png')); grp.save(os.path.join(A.STORE, 'hero-group.png'))
    sk = C.trim(A.load('props', 'skyline'))[0]
    cover = bright_bg(1920, 1080)
    put(cover, sk, 270, 800, w=520)
    put(cover, C.trim(A.load('props', 'saguaro'))[0], 120, 940, h=330)
    cover.convert('RGB').save(os.path.join(A.STORE, 'cover-bg-16x9.jpg'), quality=90)
    pc = cover.copy(); put(pc, grp, 1000, 1060, h=1000)
    pc.convert('RGB').save(os.path.join(A.STORE, 'preview-cover.jpg'), quality=90)
    tile = bright_bg(1152, 1536, focus=0.86)
    tile.convert('RGB').save(os.path.join(A.STORE, 'tile-bg-3x4.jpg'), quality=90)
    pt = tile.copy()
    put(pt, A.sym_flat('H1'), 200, 760, h=260, rot=-12); put(pt, A.sym_flat('H3'), 960, 800, h=270, rot=10)
    put(pt, A.sym_flat('H4'), 180, 1470, h=280, rot=8); put(pt, A.sym_flat('H2'), 990, 1480, h=260, rot=-8)
    put(pt, hero, 576, 1500, h=1260)
    pt.convert('RGB').save(os.path.join(A.STORE, 'preview-tile.jpg'), quality=90)
    for f in sorted(os.listdir(A.STORE)):
        print(f, Image.open(os.path.join(A.STORE, f)).size, os.path.getsize(os.path.join(A.STORE, f)) // 1024, 'KB')


if __name__ == '__main__':
    run()
