# Mimic Overbite: assemble the chest and the screens from out/ textures + out/layout.json (proof only; the game builds the
# same thing in Pixi). Writes out/proof/*.png, store character layers, the control sheet and the numbers for OLCUM.md.
# Usage: python tools/compose.py [sheet_out.jpg]
import os, sys, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build as B

OUT = B.OUT
LJ = json.load(open(os.path.join(OUT, 'layout.json')))
TC = LJ['tex_px_per_cell']
TEX = {}


def T(rel):
    if rel not in TEX:
        TEX[rel] = Image.open(os.path.join(OUT, rel)).convert('RGBA')
    return TEX[rel]


def put(can, im, x, y, w=None, h=None, flip=False):
    if w:
        im = im.resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS)
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    can.alpha_composite(im, (round(x), round(y))) if x >= 0 and y >= 0 else paste_any(can, im, x, y)


def paste_any(can, im, x, y):
    tmp = Image.new('RGBA', can.size, (0, 0, 0, 0))
    tmp.paste(im, (round(x), round(y)), im)
    can.alpha_composite(tmp)


def rot_part(can, im, s, pivot, at, deg):
    """Draw texture im scaled by s, rotated deg clockwise about its pivot (fractions), pivot placed at `at`."""
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    px, py = pivot[0] * im.width, pivot[1] * im.height
    big = max(im.size) * 2 + 4
    c = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    c.paste(im, (round(big / 2 - px), round(big / 2 - py)))
    c = c.rotate(-deg, resample=Image.BICUBIC)
    paste_any(can, c, at[0] - big / 2, at[1] - big / 2)


def tongue(can, L, s, up=0.0):
    """Tongue chain: A root at L['tongue_root'] (hidden under the lid), each segment hangs from the previous one's lower end."""
    x, y = L['tongue_root']
    y -= up
    ang = 0
    for nm, d in zip('ABC', L['tongue_rot_deg']):
        im = T('chest/tongue_%s.webp' % nm)
        ang = d
        rot_part(can, im, s, (0.5, 0.08), (x, y), ang)
        ln = im.height * s * 0.80
        r = math.radians(ang)
        x, y = x - math.sin(r) * ln, y + math.cos(r) * ln


GRID = [['A', 'potion', '10', 'skull', 'K', 'gem', 'J'], ['gem', 'Q', 'wild', 'J', 'potion', '10', 'A'],
        ['K', 'skull', 'goblet', 'goblet', 'Q', 'gem', '10'], ['J', '10', 'goblet', 'goblet', 'A', 'potion', 'Q'],
        ['potion', 'bonus', 'goblet', 'K', '10', 'J', 'skull'], ['Q', 'A', 'gem', '10', 'bonus', 'K', 'potion']]
MULT = [1, 1, 2, 5, 1, 1, 1]


def font(sz):
    for f in ['C:/Windows/Fonts/ariblk.ttf', 'C:/Windows/Fonts/arialbd.ttf']:
        if os.path.exists(f):
            return ImageFont.truetype(f, sz)
    return ImageFont.load_default()


def chest(can, L, lid_up=0.0, lid_tilt=0.0, symbols=True, rows=6):
    """Draw the whole chest-board into can. lid_up in cells (lid, teeth, eyes rise together); lid_tilt degrees."""
    s = L['scale_tex_to_game']
    cell = L['grid'][2] / 7
    gx, gy = L['grid'][0], L['grid'][1]
    fl = L['floor']
    put(can, T('chest/floor.webp'), fl[0], fl[1], fl[2], fl[3])
    if symbols:
        for r in range(rows):
            for c in range(7):
                put(can, T('sym/%s.webp' % GRID[r % 6][c]), gx + c * cell, gy + r * cell, cell, cell)
    up = lid_up * cell
    # teeth (under the lid), multiplier numbers on their faces
    tw, th = L['tooth_size']
    f = font(round(cell * 0.30))
    for i, (tx, ty) in enumerate(L['teeth_topcentre']):
        g = MULT[i] > 1
        tex = T('chest/tooth%d%s.webp' % (i + 1, '_gold' if g else ''))
        put(can, tex, tx - tw / 2, ty - up, tw, th)
        d = ImageDraw.Draw(can)
        txt = 'x%d' % MULT[i]
        d.text((tx, ty - up + th * 0.58), txt, font=f, fill=(60, 30, 10, 255) if not g else (90, 40, 0, 255), anchor='mm')
    # body
    b = L['body']
    put(can, T('chest/body.webp'), b[0], b[1], b[2], b[3])
    # lower teeth, lock
    for k, flip in (('teeth_low_L', False), ('teeth_low_R', True)):
        q = L[k]
        put(can, T('chest/teeth_low.webp'), q[0], q[1], q[2], q[3], flip=flip)
    q = L['lock']
    put(can, T('chest/lock.webp'), q[0], q[1], q[2], q[3])
    # eyes behind the lid: eyeball, pupil looking down-centre
    ew, eh = L['eye_size']
    pw, ph = T('chest/pupil.webp').width * s, T('chest/pupil.webp').height * s
    for ex, ey in L['eyes_centre']:
        put(can, T('chest/eye.webp'), ex - ew / 2, ey - up - eh / 2, ew, eh)
        put(can, T('chest/pupil.webp'), ex - pw / 2 + (640 - ex) * 0.05, ey - up - ph / 2 + eh * 0.12, pw, ph)
    tongue(can, L, s, up=up)
    li = L['lid']
    if lid_tilt:
        rot_part(can, T('chest/lid.webp'), s, (0.5, 0.25), (li[0] + li[2] / 2, li[1] + li[3] * 0.25 - up), lid_tilt)
    else:
        put(can, T('chest/lid.webp'), li[0], li[1] - up, li[2], li[3])
    for k, flip in (('hinge_L', False), ('hinge_R', True)):
        q = L[k]
        put(can, T('chest/hinge.webp'), q[0], q[1] - up * 0.0, q[2], q[3], flip=flip)


def screen(open_lid=False, port=False):
    L = LJ['layout']['port' if port else 'land']
    W, H = (720, 1280) if port else (1280, 720)
    can = Image.open(os.path.join(OUT, 'bg/plate_%s.webp' % ('port' if port else 'land'))).convert('RGBA').resize((W, H), Image.LANCZOS)
    # mid layer: beam + chains, near layer: coin heaps at the floor corners
    beam = T('fx/beam.webp')
    put(can, beam, W * 0.70, -20, beam.width * 0.62, beam.height * 0.62)
    for i, x in enumerate((W * 0.10, W * 0.88)):
        ch = T('bg/chain%d.webp' % (i + 1))
        put(can, ch, x, -ch.height * 0.33 * 0.45, ch.width * 0.45, ch.height * 0.45)
    if not port:
        c1, c2 = T('bg/coins1.webp'), T('bg/coins2.webp')
        put(can, c1, -30, H - c1.height * 0.42 - 70, c1.width * 0.42, c1.height * 0.42)
        put(can, c2, W - c2.width * 0.42 + 30, H - c2.height * 0.42 - 70, c2.width * 0.42, c2.height * 0.42)
    chest(can, L, lid_up=0.75 if open_lid else 0.0)
    lg = T('logo/logo.webp')
    if port:
        lw = 330; put(can, lg, (W - lw) / 2, 8, lw, lg.height * lw / lg.width)
    else:
        lw = 0.20 * W; put(can, lg, 18, 14, lw, lg.height * lw / lg.width)
    return can, L


def bar_box(port=False):
    return (232, 628, 1048, 708) if not port else (20, 1040, 700, 1260)


def draw_bar(can, port=False):
    d = ImageDraw.Draw(can)
    x0, y0, x1, y1 = bar_box(port)
    d.rounded_rectangle([x0, y0, x1, y1], 10, fill=(28, 27, 32, 235), outline=(200, 170, 100, 255), width=2)
    if not port:
        d.ellipse([992 - 56, 668 - 56, 992 + 56, 668 + 56], fill=(40, 36, 44, 245), outline=(200, 170, 100, 255), width=3)
        d.ellipse([278 - 46, 668 - 46, 278 + 46, 668 + 46], fill=(120, 60, 120, 245), outline=(200, 170, 100, 255), width=3)
    d.text(((x0 + x1) / 2, (y0 + y1) / 2), 'BET BAR (kit v3) zone', fill=(220, 220, 220, 255), anchor='mm', font=font(16))


def bar_zone_hits(L, port=False):
    """Pixels of tongue + coin heaps inside the bar plate rectangle (must be 0)."""
    W, H = (720, 1280) if port else (1280, 720)
    can = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    tongue(can, L, L['scale_tex_to_game'])
    if not port:
        c1, c2 = T('bg/coins1.webp'), T('bg/coins2.webp')
        put(can, c1, -30, H - c1.height * 0.42 - 70, c1.width * 0.42, c1.height * 0.42)
        put(can, c2, W - c2.width * 0.42 + 30, H - c2.height * 0.42 - 70, c2.width * 0.42, c2.height * 0.42)
    a = np.asarray(can)[..., 3] > 40
    x0, y0, x1, y1 = bar_box(port)
    zone = np.zeros_like(a); zone[y0 - 8:y1, x0:x1] = True
    return int((a & zone).sum())


def sym_metrics():
    out = []
    for n in ['10', 'J', 'Q', 'K', 'A', 'goblet', 'potion', 'gem', 'skull', 'pouch', 'wild', 'bonus']:
        a = np.asarray(T('sym/%s.webp' % n))
        al = a[..., 3] > 128
        ys, xs = np.nonzero(al)
        long_side = max(xs.max() - xs.min() + 1, ys.max() - ys.min() + 1) / a.shape[0]
        cover = al.mean()
        hsv = np.asarray(Image.fromarray(a[..., :3]).convert('HSV')).astype(float)
        m = al & (hsv[..., 1] > 128) & (hsv[..., 2] > 90)
        h = hsv[..., 0][m] * 360 / 255
        hist = np.bincount((h // 10).astype(int), minlength=36)
        out.append(dict(name=n, long=round(long_side * 100, 1), cover=round(cover * 100, 1), hue=int(hist.argmax() * 10 + 5),
                        sat_share=round(m.sum() / max(1, al.sum()) * 100)))
    return out


def label(im, txt):
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 9 * len(txt) + 10, 20], fill=(0, 0, 0))
    d.text((5, 3), txt, fill=(255, 230, 80), font=font(13))
    return im


def check_sheet(path):
    land, L = screen()
    land.convert('RGB').save(os.path.join(OUT, 'proof', 'layout_land_nobar.png'))
    draw_bar(land)
    land_open, _ = screen(open_lid=True)
    draw_bar(land_open)
    land.convert('RGB').save(os.path.join(OUT, 'proof', 'layout_land.png'))
    port, LP = screen(port=True)
    draw_bar(port, port=True)
    port.convert('RGB').save(os.path.join(OUT, 'proof', 'layout_port.png'))
    # full-size chest crops closed / open (no background, on dark grey)
    def chest_only(up):
        c = Image.new('RGBA', (1280, 720), (52, 50, 60, 255))
        L2 = json.loads(json.dumps(L)); sh = 60 if up else 0
        for k in ('grid', 'body', 'floor', 'lid', 'lock', 'teeth_low_L', 'teeth_low_R', 'hinge_L', 'hinge_R', 'tongue_root'):
            L2[k][1] += sh
        L2['eyes_centre'] = [[a, b + sh] for a, b in L2['eyes_centre']]
        L2['teeth_topcentre'] = [[a, b + sh] for a, b in L2['teeth_topcentre']]
        chest(c, L2, lid_up=up)
        fb = L['frame_box']
        return c.crop((int(fb[0]) - 40, 0, int(fb[2]) + 20, 720))
    cc, co = chest_only(0.0), chest_only(0.75)
    # symbols at 60 px and 95 px on the board floor colour
    names = ['10', 'J', 'Q', 'K', 'A', 'goblet', 'potion', 'gem', 'skull', 'pouch', 'wild', 'bonus']
    flc = tuple(int(v) for v in np.asarray(T('chest/floor.webp').convert('RGB')).reshape(-1, 3).mean(0))
    strip = Image.new('RGBA', (12 * 98 + 10, 175), flc + (255,))
    for i, n in enumerate(names):
        put(strip, T('sym/%s.webp' % n), 6 + i * 98 + 17, 6, 60, 60)
        put(strip, T('sym/%s.webp' % n), 6 + i * 98, 74, 95, 95)
    # parts / other sprites
    misc = Image.new('RGBA', (1180, 260), (52, 50, 60, 255))
    x = 6
    for rel, w in [('sym/potion_cork.webp', 90), ('sym/skull_jaw.webp', 90), ('sym/wild_top.webp', 90), ('sym/bonus_shackle.webp', 90),
                   ('chest/tooth1.webp', 70), ('chest/tooth3_gold.webp', 70), ('chest/tooth_cracked.webp', 70), ('chest/crown.webp', 80),
                   ('chest/eye.webp', 80), ('chest/eyelid.webp', 80), ('chest/tongue_A.webp', 45), ('chest/tongue_B.webp', 40),
                   ('chest/tongue_C.webp', 40), ('chest/lock_glow.webp', 70), ('fx/coin.webp', 50)]:
        im = T(rel)
        h = im.height * w / im.width
        put(misc, im, x, 10, w, h); x += w + 6
    x = 6
    for n in B.__dict__.get('EMB', []) or ['feeding', 'fillings', 'crown', 'openwide', 'mystery', 'bait', 'ladder', 'blank']:
        put(misc, T('bonus/%s.webp' % n), x, 128, 125, 125); x += 131
    lg = T('logo/logo.webp')
    logo = Image.new('RGBA', (560, 260), (52, 50, 60, 255)); put(logo, lg, 10, 10, 540, lg.height * 540 / lg.width)
    # assemble sheet
    Wd = 1280 + 10 + 405
    sheet = Image.new('RGB', (Wd, 720 + 720 + 260 + 175 + 30), (30, 30, 34))
    sheet.paste(label(land.convert('RGB'), '1280x720 layout, lid closed (bar = placeholder)'), (0, 0))
    sheet.paste(label(port.convert('RGB').resize((405, 720)), '720x1280 layout'), (1290, 0))
    sheet.paste(label(cc.convert('RGB'), 'chest full size, closed'), (0, 730))
    sheet.paste(label(co.convert('RGB'), 'chest full size, lid up 0.75 cell'), (cc.width + 10, 730))
    sheet.paste(label(land_open.convert('RGB').crop((1000, 0, 1280, 720)).resize((280, 720)), 'open, right edge'), (cc.width * 2 + 20, 730))
    y = 1460
    sheet.paste(label(misc.convert('RGB'), 'parts, bonus emblems'), (0, y))
    sheet.paste(label(logo.convert('RGB'), 'logo'), (1190, y))
    sheet.paste(label(strip.convert('RGB'), 'symbols at 60 px (top) and 95 px (bottom), on the board floor colour'), (0, y + 270))
    sheet.save(path, quality=86)
    return L, LP


def store_layers():
    """Transparent hero character layer (painted page m1) + composed previews (no text, no multipliers)."""
    from keylib import key_green, trim
    ch, _ = trim(key_green(B.raw('m1')))
    B.save(ch, 'store/char_chest.webp', 'store character layer: mimic leaping, treasure bursting out (transparent)')
    cov = T('store/cover_bg.webp').copy()
    h = 1080 * 0.92; w = ch.width * h / ch.height
    put(cov, ch, (1920 - w) / 2 + 330, (1080 - h) / 2 + 20, w, h)
    B.save(cov.convert('RGB'), 'store/cover_preview.jpg', 'preview: 16:9 background + character (editor adds the title)', q=88)
    tile = T('store/tile_bg.webp').copy()
    w = 900 * 0.94; h = ch.height * w / ch.width
    put(tile, ch, (900 - w) / 2, 1200 - h - 40, w, h)
    B.save(tile.convert('RGB'), 'store/tile_preview.jpg', 'preview: 3:4 background + character', q=88)


if __name__ == '__main__':
    os.makedirs(os.path.join(OUT, 'proof'), exist_ok=True)
    B.MAN = json.load(open(os.path.join(OUT, '_manifest.json')))
    sheet = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] != '--store' else os.path.join(OUT, 'proof', 'sheet.jpg')
    L, LP = check_sheet(sheet) if '--store' not in sys.argv else (LJ['layout']['land'], LJ['layout']['port'])
    store_layers()
    json.dump(B.MAN, open(os.path.join(OUT, '_manifest.json'), 'w'), indent=1)
    res = dict(bar_hits_land=bar_zone_hits(L), bar_hits_port=bar_zone_hits(LP, True), sym=sym_metrics(),
               frame_land=L['frame_box'], grid_land=L['grid'], frame_port=LP['frame_box'], grid_port=LP['grid'])
    json.dump(res, open(os.path.join(OUT, 'proof', 'olcum.json'), 'w'), indent=1, default=float)
    print(json.dumps(res, default=float)[:3000])
