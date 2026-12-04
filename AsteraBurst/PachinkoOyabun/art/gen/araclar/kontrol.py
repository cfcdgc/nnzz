"""QA page: all parts small + one 1280x720 screen built from parts (bar area empty) + the puppet assembled at full size.
python kontrol.py <oyun klasoru>  -> qa/sanat/kontrol.jpg (<=1600 px), qa/sanat/kukla-tam.png, qa/sanat/ekran-1280.png
The puppet table RIG below is also the reference for PARCALAR.md (pivot = fraction of the part box, at = point in the parent part
in parent pixels, z = draw order; negative z = under the torso)."""
import sys, os, glob, math, numpy as np
from PIL import Image, ImageDraw, ImageFont
G = sys.argv[1]; P = os.path.join(G, 'art/parca'); Q = os.path.join(G, 'qa/sanat'); os.makedirs(Q, exist_ok=True)
L = lambda *a: Image.open(os.path.join(P, *a)).convert('RGBA')
try: F = lambda s: ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', s)
except Exception: F = lambda s: ImageFont.load_default()

def put(canvas, im, pivot, at, ang=0.0, scale=1.0):
    """Draw im so that its pivot (fraction) lands on canvas point `at`, rotated by ang degrees (clockwise +) and scaled."""
    if scale != 1.0: im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    px, py = pivot[0] * im.width, pivot[1] * im.height
    R = int(math.hypot(max(px, im.width - px), max(py, im.height - py))) + 2
    pad = Image.new('RGBA', (2 * R, 2 * R)); pad.alpha_composite(im, (int(R - px), int(R - py)))
    if ang: pad = pad.rotate(-ang, resample=Image.BICUBIC, center=(R, R))
    canvas.alpha_composite(pad, (int(at[0] - R), int(at[1] - R)))

# ---------------- puppet rig (torso pixels; rest pose = K2 pose: punch arm up-left, lever hand down-left) ----------------
RIG = [  # name, texture, pivot, parent, at (in parent px), rest angle, z
    ('bacak',   'bacak_tekme',   (0.93, 0.35), 'govde', (430, 700), 0,   -4),   # hidden in rest (kick only), hip under jacket hem
    ('kolAltK', 'kol_alt_kol',   (0.93, 0.20), 'govde', (522, 318), 14,   1),   # lever forearm: elbow end inside the sleeve opening of the torso
    ('kolAgzi', 'govde_kol_agzi', (0.0, 0.0),  'govde', (450, 220), 0,    2),   # sleeve-opening ring cut from the torso, drawn over the elbow end
    ('kolAltY', 'kol_alt_yumruk', (0.96, 0.55), 'kolUstY', (40, 112), 4,  -3),  # elbow inside punch sleeve cuff
    ('kolUstY', 'kol_ust_yumruk', (0.96, 0.50), 'govde', (120, 250), 48, -2),   # shoulder end under the left jacket edge
    ('govde',   'govde',         (0.5, 1.0),  None,    (0, 0),     0,    0),
    ('bas',     'bas_sirit',     (0.50, 0.95), 'govde', (318, 100), 0,    1),   # chin over the neck stump / collar
]
def build_puppet(head='bas_sirit', pose=None, leg=False):
    pose = pose or {}
    tex = {n: L('kukla', (head if n == 'bas' else t) + '.png') for n, t, *_ in RIG}
    gv = tex['govde']; W, H = 1700, 1500; can = Image.new('RGBA', (W, H)); origin = (1050, 1350)   # torso bottom-centre
    # world placement of each part's pivot (no parent rotation propagation needed for this rest page except chains below)
    world = {'govde': (origin[0] - gv.width / 2, origin[1] - gv.height, 0.0)}   # top-left of torso, angle
    def anchor(parent, at):
        if parent == 'govde':
            x0, y0, _ = world['govde']; return (x0 + at[0], y0 + at[1]), 0.0
        x, y, ang, piv, im = world[parent]
        lx, ly = at[0] - piv[0] * im.width, at[1] - piv[1] * im.height; a = math.radians(ang)
        return (x + lx * math.cos(a) - ly * math.sin(a), y + lx * math.sin(a) + ly * math.cos(a)), ang
    order = ['govde', 'kolUstY', 'kolAltY', 'kolAltK', 'kolAgzi', 'bacak', 'bas']
    spec = {n: (t, piv, par, at, ang, z) for n, t, piv, par, at, ang, z in RIG}
    for n in order[1:]:
        t, piv, par, at, ang, z = spec[n]; p, pang = anchor(par, at); a = pang + ang + pose.get(n, 0)
        world[n] = (p[0], p[1], a, piv, tex[n])
    for n in sorted(spec, key=lambda k: spec[k][5]):
        if n == 'bacak' and not leg: continue
        if n == 'govde': can.alpha_composite(gv, (int(world['govde'][0]), int(world['govde'][1]))); continue
        x, y, a, piv, im = world[n]; put(can, im, piv, (x, y), a)
    return can.crop(can.getbbox())

puppet = build_puppet(); puppet.save(os.path.join(Q, 'kukla-tam.png'))
kick = build_puppet('bas_kahkaha', pose={'bacak': -25, 'kolUstY': -30, 'kolAltY': -20}, leg=True)
# ---------------- 1280x720 screen from parts ----------------
S = Image.open(os.path.join(P, 'arka', 'bg_16x9.jpg')).convert('RGBA').resize((1280, 720), Image.LANCZOS)
fog = L('arka', 'sis.png').resize((1280, 300)); S.alpha_composite(fog, (0, 330))
for nm, x, y, sc in (('neon_ok', 60, 300, .28), ('neon_yildiz', 1110, 250, .3), ('neon_halka', 120, 420, .22)):
    put(S, L('arka', nm + '.png'), (0.5, 0.5), (x, y), 0, sc)
for nm, x, sc, ang in (('fener_kirmizi', 300, .2, 3), ('fener_magenta', 40, .16, -2), ('fener_lila', 1215, .26, -3), ('fener_kirmizi', 1100, .2, 2)):
    put(S, L('arka', nm + '.png'), (0.5, 0.0), (x, -6), ang, sc)
rain = L('arka', 'yagmur.png'); S.alpha_composite(Image.fromarray((np.asarray(rain.resize((1280, 1280))) * [1, 1, 1, .5]).astype(np.uint8)).crop((0, 0, 1280, 720)))
cab = L('makine', 'govde_genis.png'); sc = 820 / cab.width; cw, chh = 820, round(cab.height * sc); cx0, cy0 = (1280 - cw) // 2, -14
wx0, wy0, wx1, wy1 = [round(v * sc) for v in (137, 322, 1398, 1063)]; wx0 += cx0; wx1 += cx0; wy0 += cy0; wy1 += cy0
board = Image.open(os.path.join(P, 'makine', 'civi_zemin_genis.jpg')).convert('RGBA').resize((wx1 - wx0 + 8, wy1 - wy0 + 8))
S.alpha_composite(board, (wx0 - 4, wy0 - 4))
# pockets (9) with painted digits
pk_y = wy1 - 92; pw = (wx1 - wx0 - 20) / 9
vals = [('neon', '1K'), ('cam', '25'), ('cam', '5'), ('celik', '1.5'), ('celik', '0.5'), ('celik', '1.5'), ('cam', '5'), ('cam', '25'), ('neon', '1K')]
plate = {'neon': L('makine', 'cep_neon.png'), 'cam': L('makine', 'cep_cam.png'), 'celik': L('makine', 'cep_celik.png')}
import json
atl = {m: (L('rakam', f'atlas_{m}.png'), json.load(open(os.path.join(P, 'rakam', f'atlas_{m}.json')))) for m in ('neon', 'cam', 'celik')}
def text(m, s, h):
    im, js = atl[m]; fr = js['frames']; keys = ['dot' if c == '.' else c for c in s]
    gl = [im.crop((fr[k]['x'], 0, fr[k]['x'] + fr[k]['w'], im.height)) for k in keys]
    w = sum(g.width for g in gl) - 6 * (len(gl) - 1); out = Image.new('RGBA', (w, im.height)); x = 0
    for g in gl: out.alpha_composite(g, (x, 0)); x += g.width - 6
    out = out.crop(out.getbbox()); return out.resize((max(1, round(out.width * h / out.height)), h), Image.LANCZOS)
S.alpha_composite(L('makine', 'ray.png').resize((wx1 - wx0 - 16, 24), Image.LANCZOS), (wx0 + 8, pk_y + 44))
for i, (m, v) in enumerate(vals):
    x = wx0 + 10 + i * pw; p = plate[m].resize((round(pw - 4), 50)); S.alpha_composite(p, (round(x + 2), pk_y))
    t = text(m, v, 30)
    if t.width > pw - 12: t = t.resize((round(pw - 12), round(t.height * (pw - 12) / t.width)))
    S.alpha_composite(t, (round(x + pw / 2 - t.width / 2), round(pk_y + 25 - t.height / 2)))
    if i < 8: put(S, L('makine', 'bolme.png'), (0.5, 1.0), (x + pw, pk_y + 52), 0, 0.36)
# pins: staggered grid, tulip + display in the middle
pin = L('makine', 'civi.png').resize((9, 16)); midx = (wx0 + wx1) / 2
disp = L('makine', 'ekran_cerceve.png'); dsc = 150 / disp.width; dx0, dy0 = midx - 75, wy0 + 70
for r in range(9):
    for c in range(28):
        x = wx0 + 22 + c * 22.5 + (11 if r % 2 else 0); y = wy0 + 26 + r * 24
        if x > wx1 - 18 or (dx0 - 14 < x < dx0 + 164 and dy0 - 14 < y < dy0 + 132): continue
        S.alpha_composite(pin, (round(x), round(y)))
for k, (bx, kt) in enumerate(zip((58, 216, 374), ('kutu_cam', 'kutu_mor', 'kutu_yesil'))):
    b = L('makine', kt + '.png').resize((round(130 * dsc) + 4, round(143 * dsc) + 4)); S.alpha_composite(b, (round(dx0 + bx * dsc) - 2, round(dy0 + 57 * dsc) - 2))
put(S, disp, (0, 0), (dx0, dy0), 0, dsc)
tul = (midx, dy0 + 118)
put(S, L('makine', 'lale_govde.png'), (0.5, 0.35), tul, 0, 0.2)
put(S, L('makine', 'lale_yaprak_sol.png'), (0.85, 0.9), (tul[0] - 8, tul[1] - 2), -25, 0.2)
put(S, L('makine', 'lale_yaprak_sag.png'), (0.15, 0.9), (tul[0] + 8, tul[1] - 2), 25, 0.2)
# balls
for x, y in ((430, 200), (520, 270), (760, 230), (690, 350), (470, 400), (820, 410), (600, 450)):
    put(S, L('top', 'iz_gumus.png'), (0.5, 1.0), (x, y - 6), 0, 0.12); put(S, L('top', 'top_gumus.png'), (0.5, 0.5), (x, y), 0, 22 / 170)
put(S, L('top', 'iz_altin.png'), (0.5, 1.0), (560, 316), 0, 0.2); put(S, L('top', 'top_altin_hale.png'), (0.5, 0.5), (560, 324), 0, 0.3)
put(S, L('top', 'top_altin.png'), (0.5, 0.5), (560, 324), 0, 26 / 199); put(S, L('top', 'top_parlama.png'), (0.5, 0.5), (566, 318), 0, 0.22)
gl = L('makine', 'cam_yansima_genis.png').resize((wx1 - wx0, wy1 - wy0)); S.alpha_composite(gl, (wx0, wy0))
S.alpha_composite(cab.resize((cw, chh), Image.LANCZOS), (cx0, cy0))
neon = L('makine', 'govde_genis_neon.png').resize((cw, chh)); S.alpha_composite(Image.fromarray((np.asarray(neon) * [1, 1, 1, .55]).astype(np.uint8)), (cx0, cy0))
tray = L('makine', 'tepsi.png'); tsc = 128 / tray.height
put(S, tray, (0.5, 0.7), (cx0 + 677 * sc, cy0 + 1262 * sc), 0, tsc)
put(S, L('makine', 'kol_taban.png'), (0.5, 0.5), (cx0 + 1347 * sc, cy0 + 1240 * sc), 0, 0.33)
put(S, L('makine', 'kol_kadran.png'), (0.32, 0.5), (cx0 + 1347 * sc, cy0 + 1240 * sc), -20, 0.33)
# puppet: leaning on the right side of the cabinet
psc = 0.56; put(S, puppet, (0.62, 1.0), (1118, 800), -5, psc)
lg = L('logo', 'logo.png'); put(S, lg, (0, 0), (14, 10), 0, 262 / lg.width)
d = ImageDraw.Draw(S); d.rectangle([250, 640, 1030, 720], outline=(255, 255, 255, 120), width=1); d.text((560, 672), 'bar yeri (bos)', fill=(255, 255, 255, 160), font=F(14))
S.convert('RGB').save(os.path.join(Q, 'ekran-1280.png'))

# ---------------- QA page <= 1600 px ----------------
files = sorted(glob.glob(os.path.join(P, '*', '*.png')) + glob.glob(os.path.join(P, '*', '*.jpg')))
files = [f for f in files if not (os.path.basename(os.path.dirname(f)) == 'rakam' and not os.path.basename(f).startswith('atlas_'))]
cell = 66; cols = 1600 // cell; thumbs = []
for f in files:
    im = Image.open(f).convert('RGBA'); im.thumbnail((cell - 4, cell - 14)); t = Image.new('RGBA', (cell, cell), (52, 40, 64, 255))
    t.alpha_composite(im, ((cell - im.width) // 2, (cell - 12 - im.height) // 2)); ImageDraw.Draw(t).text((2, cell - 12), os.path.basename(f)[:10], fill=(230, 230, 120), font=F(9))
    thumbs.append(t)
rows = (len(thumbs) + cols - 1) // cols; gridh = rows * cell
pp = puppet.copy(); pp.thumbnail((330, 576)); kk = kick.copy(); kk.thumbnail((236, 576))
scr = S.convert('RGB').resize((1024, 576), Image.LANCZOS)
H = gridh + 26 + 576 + 4
page = Image.new('RGB', (1600, H), (24, 20, 30)); dd = ImageDraw.Draw(page)
dd.text((6, 4), f'PACHINKO OYABUN sanat kontrol - {len(files)} dosya (rakam: yalniz atlaslar) | ekran parcalardan 1280x720 (1024 olcekli) | kukla parcalardan + tekme pozu', fill=(255, 255, 255), font=F(13))
for i, t in enumerate(thumbs): page.paste(t.convert('RGB'), ((i % cols) * cell, 22 + (i // cols) * cell))
y = 26 + gridh; page.paste(scr, (0, y))
bgp = Image.new('RGBA', pp.size, (60, 56, 70, 255)); bgp.alpha_composite(pp); page.paste(bgp.convert('RGB'), (1030, y))
bgk = Image.new('RGBA', kk.size, (60, 56, 70, 255)); bgk.alpha_composite(kk); page.paste(bgk.convert('RGB'), (1030 + pp.width + 4, y))
page.save(os.path.join(Q, 'kontrol.jpg'), quality=86); print(page.size, len(files))
