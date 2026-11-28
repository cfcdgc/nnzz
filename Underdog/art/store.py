# Store cover (16:9) and tile (3:4) assembled in code from the existing layers: bright background + big foreground subject.
# No text and no multipliers anywhere (the Studio editor adds the title): no logo, no WILD / BONUS symbols, the tags stay blank.
# Also writes the two layers separately (background jpg + transparent foreground png) because the Studio media editor takes layers.
import os
import numpy as np
from PIL import Image, ImageFilter
import layout as L, proofs, build_game

BRIGHT = dict(val=0.98, sat=1.05, hue=-6, hue_floor=40, tint=(1.04, 0.95, 1.00), floor_dark=0.95)


def background(size):
    raw = Image.open(os.path.join(proofs.HERE, 'gen', 'raw', 'bg.png')).convert('RGB')
    g = build_game.grade_bg(raw, **BRIGHT)
    W, H = size
    k = max(W / g.width, H / g.height)
    g = g.resize((round(g.width * k) + 1, round(g.height * k) + 1), Image.LANCZOS)
    x = (g.width - W) // 2
    return g.crop((x, 0, x + W, H)).convert('RGBA')                 # keep the top (the bright lava curtain) in view


def flying(canvas, name, cx, cy, size, rot):
    s = proofs.asset(proofs.DOC['symbols'][name]['file'])
    s = s.resize((size, size), Image.LANCZOS).rotate(rot, Image.BICUBIC, expand=True)
    sh = Image.new('RGBA', s.size, (0, 0, 0, 0)); sh.putalpha(s.split()[3].point(lambda v: v * 0.35)); sh = sh.filter(ImageFilter.GaussianBlur(size * 0.04))
    proofs.put(canvas, sh, cx - s.width / 2 + size * 0.03, cy - s.height / 2 + size * 0.05)
    proofs.put(canvas, s, cx - s.width / 2, cy - s.height / 2)


def foreground(size, ss, cx_design, lintel_bottom_px, bones):
    W, H = size
    fg = Image.new('RGBA', size, (0, 0, 0, 0))
    origin = (cx_design - W / ss / 2, L.REEL[1] - lintel_bottom_px / ss)
    proofs.draw_dog(fg, ss, origin, front=False)
    proofs.draw_frame(fg, ss, origin, floor=True)
    proofs.draw_dog(fg, ss, origin, front=True)
    for b in bones:
        flying(fg, *b)
    return fg


def run():
    os.makedirs(proofs.STORE, exist_ok=True)
    jobs = {
        'cover-16x9': ((1920, 1080), 3.9, 640, 1052, [('B3', 500, 240, 300, 28), ('B4', 985, 205, 400, -14), ('B1', 1500, 270, 280, 40)]),
        'tile-3x4': ((900, 1200), 3.55, 640, 1168, [('B4', 450, 290, 470, -16), ('B1', 120, 470, 180, 34), ('B3', 785, 455, 190, -30)]),
    }
    for name, (size, ss, cx, lb, bones) in jobs.items():
        bg = background(size); fg = foreground(size, ss, cx, lb, bones)
        bg.convert('RGB').save(os.path.join(proofs.STORE, name + '-bg.jpg'), quality=92)
        fg.save(os.path.join(proofs.STORE, name + '-fg.png'), optimize=True)
        out = bg.copy(); out.alpha_composite(fg)
        out.convert('RGB').save(os.path.join(proofs.STORE, name + '.jpg'), quality=92)
        a = np.asarray(out.convert('RGB')).astype(float) / 255
        print(name, size, 'mean V %.2f' % a.max(-1).mean())


if __name__ == '__main__':
    run()
