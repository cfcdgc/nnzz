# Proof pages for the animation definitions (QA only; nothing here ships).
#   python sayfa.py doku <dir>       atlas keys -> one png per key (klip-serit --doku <dir>)
#   python sayfa.py katman <dir>     real background / frame layers for the proof puppets (kanit-varyant.js)
#   python sayfa.py maskot <strip dir> <out.jpg>     every <strip dir>/m-<state>.png (klip-serit, --n 8 --cell 700, proof box
#                                                    700x300 centred on design (640,110)) -> one page, frames at REAL size
#   python sayfa.py semboller <strip dir> <out.jpg>  every <strip dir>/s-<ID>-win.png (+ -land) (--n 10 --cell 150) -> one page,
#                                                    a row per symbol: 10 win frames (and the land frames under them)
#   python sayfa.py sahnede <sahne-idle.png> <sahne-react_big.png> <out.jpg>   the dog on the real layout, idle and big win
import sys, os, glob
from PIL import Image, ImageDraw

FONT = None


def label(d, xy, s, col=(235, 238, 245)):
    d.text(xy, s, fill=col)


def maskot(src, out):
    files = sorted(glob.glob(os.path.join(src, 'm-*.png')))
    order = ['idle', 'spin', 'reels', 'grab_snarl', 'grab_chomp', 'grab_snooze', 'tag_chomp', 'tags_clear', 'anticipate', 'bark2', 'bark3',
             'react_big', 'react_epic', 'bonus_trigger', 'miss', 'bonus', 'leash', 'full', 'shake_off', 'trick_nudge', 'trick_chew', 'poke_snooze']
    have = {os.path.basename(f)[2:-4]: f for f in files}
    names = [n for n in order if n in have] + [n for n in have if n not in order]
    FW, FH, N = 1050, 486, 8
    X0, X1, Y0, Y1 = 330, 950, 0, 236                       # design crop: both paws, three heads, a lunge into the top row
    ox, oy = -115, 172                                      # design -> strip pixel (box centre (640,110) at (525,282))
    cw, ch, top = X1 - X0, Y1 - Y0, 18
    page = Image.new('RGB', (cw * N + 4 * (N - 1), len(names) * (ch + top + 6)), (24, 26, 32))
    d = ImageDraw.Draw(page)
    for r, n in enumerate(names):
        im = Image.open(have[n]).convert('RGB'); n_fr = im.width // FW
        y = r * (ch + top + 6)
        label(d, (4, y + 3), n + '   (gercek boyut 1:1, %d kare)' % n_fr, (255, 214, 120))
        for i in range(min(N, n_fr)):
            fr = im.crop((i * FW + X0 + ox, Y0 + oy, i * FW + X1 + ox, Y1 + oy))
            page.paste(fr, (i * (cw + 4), y + top))
    page.save(out, quality=86)
    print(out, page.size)


def semboller(src, out, kinds=('win',)):
    order = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S', 'BONE1', 'BONE2', 'BONE3', 'BONE4']
    rows = []
    for s in order:
        for k in kinds:
            f = os.path.join(src, 's-%s-%s.png' % (s, k))
            if os.path.exists(f): rows.append((s + ' ' + k, Image.open(f).convert('RGB')))
    W = max(im.width for _, im in rows); scale = min(1.0, 1780 / W)
    H = sum(round(im.height * scale) + 2 for _, im in rows)
    page = Image.new('RGB', (round(W * scale) + 20, H), (24, 26, 32)); y = 0
    for n, im in rows:
        if scale < 1: im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
        page.paste(im, (20, y)); ImageDraw.Draw(page).text((2, y + 30), n.split()[0], fill=(255, 214, 120)); y += im.height + 2
    page.save(out, quality=86)
    print(out, page.size, 'scale', round(scale, 3))


def sahnede(idle, big, out):
    """Two frames of the full-screen proof puppet (maskot-sahne.json: real background + frame + board + logo as parts, box
    1280x720): klip-serit --n 2 --cell 1280 --t0 0 --t1 0.75 -> idle frame 0 and the big-win frame at 0.75 s. Stacked 1280x720 each."""
    FW, FH = 1920, round(720 * 1.62); ox, oy = FW // 2 - 640, round(FH * 0.58) - 360
    pg = Image.new('RGB', (1280, 1450), (0, 0, 0))
    for k, (f, i) in enumerate(((idle, 0), (big, 1))):
        im = Image.open(f).convert('RGB')
        pg.paste(im.crop((i * FW + ox, oy, i * FW + ox + 1280, oy + 720)), (0, k * 730))
    d = ImageDraw.Draw(pg); d.text((8, 704), 'idle t=0', fill=(255, 214, 120)); d.text((8, 1434), 'react_big t=0.75 s (BIG/MEGA)', fill=(255, 214, 120))
    pg.save(out, quality=88); print(out, pg.size)


def katman(doku):
    """Proof textures from the real art (art/proofs.py): kanit_back/kanit_frame (box 700x300 at design x 290..990, y -40..260) and
    kanit_fback/kanit_fframe (whole screen; the frame layer also carries the board symbols and the logo)."""
    art = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'art'))
    sys.path.insert(0, art); import proofs, layout as L
    back = proofs.scene_back(); proofs.chain(back, (808, 110), (1108, 392), 70)
    fr = Image.new('RGBA', (L.W, L.H), (0, 0, 0, 0)); proofs.draw_frame(fr, 1, (0, 0)); proofs.draw_board(fr)
    def crop(im, b):
        c = Image.new('RGBA', (b[2] - b[0], b[3] - b[1]), (0, 0, 0, 0)); c.alpha_composite(im.crop((b[0], max(0, b[1]), b[2], b[3])), (0, max(0, b[1]) - b[1])); return c
    crop(back, (290, -40, 990, 260)).save(os.path.join(doku, 'kanit_back.png')); crop(fr, (290, -40, 990, 260)).save(os.path.join(doku, 'kanit_frame.png'))
    back.save(os.path.join(doku, 'kanit_fback.png'))
    lg = proofs.DOC['scene']['logo']['logo']; im = proofs.asset(lg['file']); w = lg['design']['w']
    proofs.put(fr, im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), lg['design']['x'], lg['design']['y'])
    fr.save(os.path.join(doku, 'kanit_fframe.png')); print('katman ->', doku)


def doku_ac(doku):
    """Every atlas key of game/assets (symbols, symparts, fx, dog) as its own png + the code-made game/anim/doku files: the folder
    klip-serit.js --doku needs (it loads key.webp / key.png per texture key)."""
    import json, shutil
    A = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets'))
    os.makedirs(doku, exist_ok=True); n = 0
    for at in ('symbols', 'symparts', 'fx', 'dog'):
        im = Image.open(os.path.join(A, at + '.webp')); m = json.load(open(os.path.join(A, at + '.json')))
        for k, (x, y, w, h) in m.items(): im.crop((x, y, x + w, y + h)).save(os.path.join(doku, k + '.png')); n += 1
    D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'doku')
    for f in os.listdir(D):
        if f.endswith('.webp'): shutil.copy(os.path.join(D, f), os.path.join(doku, f)); n += 1
    print(n, 'textures ->', doku)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'maskot': maskot(a[1], a[2])
    elif a[0] == 'semboller': semboller(a[1], a[2], tuple(a[3].split(',')) if len(a) > 3 else ('win',))
    elif a[0] == 'katman': katman(a[1])
    elif a[0] == 'doku': doku_ac(a[1])
    elif a[0] == 'sahnede': sahnede(a[1], a[2], a[3])
