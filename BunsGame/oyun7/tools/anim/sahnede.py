# The beetle, the ball and the sign drawn from their kukla.js definitions (pose dumps, real textures) on top of the layout mock-up,
# at the positions and sizes written in game/anim/yerlesim.json:
#   python tools/anim/sahnede.py [out.jpg]   -> <orkestra>/kanit/BG7-maskot-sahnede.jpg (two 1280x720 frames: idle, big win)
import os, sys, json, subprocess
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import cizim
ROOT = cizim.ROOT
sys.path.insert(0, os.path.join(ROOT, 'art'))
OUT = sys.argv[1] if len(sys.argv) > 1 else None
sys.argv = sys.argv[:1]                                                        # art/kanit.py reads argv[1] as its output folder
import kanit, assemble as A                                                    # noqa: E402

Y = json.load(open(os.path.join(ROOT, 'game', 'anim', 'yerlesim.json'), encoding='utf-8'))


def mock():
    """layout mock-up without the beetle and the ball (the frame, board, sign, logo and props stay)"""
    calls = {'n': 0}
    real = A._safe

    def safe(cv, im, x, y):
        calls['n'] += 1
        if calls['n'] in (2, 3):                                               # 1 = frame, 2 = ball, 3 = beetle (kanit.layout order)
            return
        real(cv, im, x, y)
    A._safe = safe
    rp = kanit.paste

    def paste(cv, im, x, y, w=None, h=None, flip=False, anchor='bl'):
        if w in (158, 22):                                                     # the painted sign (drawn by its puppet) and the coin by the ball
            return
        rp(cv, im, x, y, w=w, h=h, flip=flip, anchor=anchor)
    kanit.paste = paste
    keep = kanit.KANIT
    kanit.KANIT = kanit.TMP
    gl, met, _ = A.glyph_set(120)
    kanit.layout(gl, met, out='mock-nomascot.jpg')
    kanit.KANIT = keep
    A._safe = real
    kanit.paste = rp
    return Image.open(os.path.join(kanit.TMP, 'duzen.png')).convert('RGBA')


def pose(defn, clip, t):
    tmp = os.path.join(ROOT, 'qa', 'tmp', 'poz-sahnede.json')
    subprocess.run(['node', os.path.join(HERE, 'poz.js'), os.path.join(ROOT, 'game', 'anim', defn), clip, tmp, '--n', '2', '--t0', str(t), '--t1', str(t)], check=True)
    d = json.load(open(tmp)); os.remove(tmp)
    return d, d['clips'][clip]['frames'][0]


def draw(cv, defn, clip, t, cx, cy, scale):
    d, f = pose(defn, clip, t)
    cizim.draw_pose(cv, f, d['parts'], d['order'], (cx, cy), scale)


def digits(cv, text, cx, cy, h):
    ims = [cizim.tex('g_mul' if ch == 'x' else 'g_' + ch) for ch in text]
    ims = [im.resize((max(1, round(im.width * h / im.height)), round(h)), Image.LANCZOS) for im in ims]
    w = sum(im.width for im in ims) - (len(ims) - 1) * h * 0.12
    x = cx - w / 2
    for im in ims:
        cv.alpha_composite(im, (round(x), round(cy - h / 2))); x += im.width - h * 0.12


def frame(base, bug_clip, bug_t, size, ball_clip='idle', ball_t=0.0, sign_clip='idle', label=''):
    cv = base.copy()
    m = Y['maskot']
    b = Y['top']
    dpx = b['cap_px'][size - 1]
    k = dpx / 280.0
    bcx = b['sol_x'] + dpx / 2; bcy = b['taban_y'] - dpx / 2
    draw(cv, 'maskot_tabela.json', sign_clip, 0.3, Y['tabela']['x'], Y['tabela']['y'], Y['tabela']['olcek'])
    draw(cv, 'maskot_top.json', ball_clip, ball_t, bcx, bcy, k)
    digits(cv, 'x' + str(b['carpan'][size - 1]), bcx, bcy + 6 * k, 124 * k * 0.42)
    draw(cv, 'maskot.json', bug_clip, bug_t, m['x'], m['y'], m['olcek'])
    d = ImageDraw.Draw(cv)
    d.rectangle([0, 702, 440, 720], fill=(0, 0, 0, 160)); d.text((4, 705), label, fill=(255, 240, 120, 255))
    return cv


if __name__ == '__main__':
    base = mock()
    a = frame(base, 'bosta_0', 0.0, 3, label='bosta_0 (idle, ball size 3 = x3), maskot_top idle, tabela idle')
    b = frame(base, 'buyuk_2', 0.62, 10, label='buyuk_2 at 0.62 s (big win, ball size 10 = x100), far arm up, shades off')
    cv = Image.new('RGB', (1280, 1440))
    cv.paste(a.convert('RGB'), (0, 0)); cv.paste(b.convert('RGB'), (0, 720))
    out = OUT or os.path.normpath(os.path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit', 'BG7-maskot-sahnede.jpg'))
    cv.save(out, quality=90)
    print(out)
