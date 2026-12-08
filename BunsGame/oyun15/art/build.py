"""BG45 Alligator Distillery final art build: art/cut (from kes.py) -> game/assets/art/, store/, art/parcalar.json, previews.
python art/kes.py && python art/build.py
Symbols: 256 design-unit canvas, origin = centre, +y down; parts in the Kukla schema (studio-kit/kits/sahne/API-kukla.md),
part textures are saved at their design size x TEXK (retina). Mascot: see maskot.py (design unit = torso px)."""
import os, sys, math, json
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import maskot
from kes_lib import trim
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
CUT = os.path.join(HERE, 'cut'); RAW = os.path.join(HERE, 'gen', 'raw')
OUT = os.path.join(ROOT, 'game', 'assets', 'art'); STORE = os.path.join(ROOT, 'store')
UI_RAKAM = os.path.join(ROOT, 'game', 'ui', 'gorunum', 'boya')
FILES = []
H_ = 'son_sembol_hikaye'

def cut(sheet, nm): return Image.open(os.path.join(CUT, sheet, nm + '.png')).convert('RGBA')
def save(img, rel, q=90, lossless=False):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    if p.endswith('.webp'): img.save(p, 'WEBP', quality=q, method=4, lossless=lossless)
    elif p.endswith('.jpg'): img.convert('RGB').save(p, quality=q, optimize=True)
    else: img.save(p, optimize=True)
    FILES.append(os.path.relpath(p, ROOT).replace('\\', '/')); return p
def fit(im, side):
    s = side / max(im.size); return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
def rs(im, s): return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
def R(deg):
    t = math.radians(deg); return np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]])
def alpha_box(im, thr=40):
    a = np.asarray(im)[..., 3] > thr; ys, xs = np.nonzero(a); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
def pop(im, col=1.06, bri=1.03):
    a = im.getchannel('A'); rgb = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(col)).enhance(bri)
    rgb.putalpha(a); return rgb
def top_mouth(im, rows=14):
    """x centre and width of the opaque run in the top rows (a jug neck / jar rim), and the top y."""
    a = np.asarray(im)[..., 3] > 120; ys = np.nonzero(a.any(1))[0]; y0 = ys.min()
    xs = np.nonzero(a[y0:y0 + rows].any(0))[0]; return (xs.min() + xs.max()) / 2, xs.max() - xs.min(), y0

# ------------------------------------------------------------------ procedural effect sprites (cel style: hard edges, ink outline)
def sparkle(size=96):
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = size / 2
    def star(r1, r2, fill):
        pts = []
        for i in range(8):
            r = r1 if i % 2 == 0 else r2; t = math.radians(i * 45 - 90); pts.append((c + r * math.cos(t), c + r * math.sin(t)))
        d.polygon(pts, fill=fill)
    star(size * 0.48, size * 0.13, (20, 14, 8, 255)); star(size * 0.40, size * 0.08, (255, 246, 214, 255))
    return im
def glow(size=256, col=(255, 214, 120), p=1.8):
    yy, xx = np.mgrid[0:size, 0:size].astype(float); r = np.hypot(xx - size / 2, yy - size / 2) / (size / 2)
    al = np.clip(1 - r, 0, 1) ** p
    return Image.fromarray(np.dstack([np.full_like(al, col[0]), np.full_like(al, col[1]), np.full_like(al, col[2]), al * 255]).astype(np.uint8))
def dot(size=48, col=(255, 250, 200)):
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((4, 4, size - 4, size - 4), fill=(20, 14, 8, 255)); d.ellipse((9, 9, size - 9, size - 9), fill=col + (255,)); return im

# ------------------------------------------------------------------ symbols
CAN = 256
TEXK = 1.5   # part textures at 1.5x the design size (cells reach ~90 css px; retina screens double that)
def compose(parts, fill):
    """parts: dict name -> dict(img, c=(x,y) native centre offset, s=scale, rot, z, pivot=(fx,fy), aux, hide)."""
    pts = []
    for p in parts.values():
        if p.get('aux'): continue
        w, h = p['img'].size; s = p.get('s', 1)
        for cx, cy in ((-w / 2, -h / 2), (w / 2, -h / 2), (-w / 2, h / 2), (w / 2, h / 2)):
            pts.append(np.array(p.get('c', (0, 0))) + R(p.get('rot', 0)) @ (np.array([cx, cy]) * s))
    pts = np.array(pts); lo, hi = pts.min(0), pts.max(0); ctr = (lo + hi) / 2
    k = fill * CAN / max(hi - lo)
    defs, sprites, texs = [], [], []
    for name, p in sorted(parts.items(), key=lambda kv: kv[1].get('z', 1)):
        s = p.get('s', 1) * k; img = rs(p['img'], s); w, h = img.size
        fx, fy = p.get('pivot', (0.5, 0.5)); rot = p.get('rot', 0)
        centre = (np.array(p.get('c', (0, 0))) - ctr) * k
        piv = centre + R(rot) @ np.array([(fx - 0.5) * w, (fy - 0.5) * h])
        d = dict(name=name, x=round(float(piv[0]), 1), y=round(float(piv[1]), 1), rot=rot, size=[w, h], pivot=[fx, fy], z=p.get('z', 1))
        if p.get('aux'): d['aux'] = True
        if p.get('hide'): d['hide'] = True
        defs.append(d); sprites.append((img, centre, rot, p.get('hide'))); texs.append(rs(p['img'], s * TEXK))
    canvas = Image.new('RGBA', (CAN, CAN), (0, 0, 0, 0))
    for img, centre, rot, hide in sprites:
        if hide: continue
        r = img.rotate(-rot, resample=Image.BICUBIC, expand=True)
        canvas.alpha_composite(r, (round(CAN / 2 + centre[0] - r.width / 2), round(CAN / 2 + centre[1] - r.height / 2)))
    return canvas, defs, texs

def symbols():
    jug, cork = pop(cut(H_, 'jug')), cut(H_, 'cork'); jar, lid = pop(cut(H_, 'jar')), cut(H_, 'lid')
    cap, badge = pop(cut(H_, 'cap')), cut(H_, 'badge'); whistle, rays = pop(cut(H_, 'whistle')), cut(H_, 'rays')
    puff = cut(H_, 'puff'); pop1, pop2 = cut(H_, 'pop1'), cut(H_, 'pop2'); fly1, fly2 = cut(H_, 'fly1'), cut(H_, 'fly2')
    sym = lambda n: pop(cut('sembol', n))
    # cork onto the jug neck: the cork is 1.25x the mouth wide, a third of it sunk into the neck
    mx, mw, my = top_mouth(jug); jw, jh = jug.size; ks = mw * 1.25 / cork.width
    cork_c = (mx - jw / 2, my - jh / 2 - cork.height * ks * 0.5 + cork.height * ks * 0.33)
    # lid onto the jar rim: as wide as the rim + 6 %, its lower 30 % over the thread
    rx, rw, ry = top_mouth(jar, 30); jaw_, jah = jar.size; ls = rw * 1.06 / lid.width
    lid_c = (rx - jaw_ / 2, ry - jah / 2 - lid.height * ls * 0.5 + lid.height * ls * 0.30)
    # star badge on the cap's crown front: 30 % of the cap's width, at 38 % of its height
    cw, ch = cap.size; bs = cw * 0.30 / badge.width; badge_c = (cw * 0.02, -ch / 2 + ch * 0.40)
    ww, wh = whistle.size
    spec = {
     'H1': ('XXX JUG', 0.9, {'jug': dict(img=jug, pivot=(0.5, 0.94), z=2),
                             'cork': dict(img=cork, c=cork_c, s=ks, pivot=(0.5, 0.85), z=3),
                             'puff': dict(img=puff, c=(cork_c[0], cork_c[1] - 120), s=0.5, pivot=(0.5, 0.9), z=1, aux=True, hide=True)}),
     'H2': ('REVENUE CAP', 0.9, {'cap': dict(img=cap, pivot=(0.5, 0.9), z=1),
                                 'badge': dict(img=badge, c=badge_c, s=bs, z=2)}),
     'H3': ('FIREFLY JAR', 0.9, {'jar': dict(img=jar, pivot=(0.5, 0.94), z=2),
                                 'lid': dict(img=lid, c=lid_c, s=ls, pivot=(0.5, 0.8), z=3),
                                 'fly1': dict(img=fly1, c=(-40, -40), s=0.4, z=4, aux=True, hide=True),
                                 'fly2': dict(img=fly2, c=(40, -60), s=0.4, z=4, aux=True, hide=True)}),
     'H4': ('COPPER PIPE', 0.9, {'pipe': dict(img=sym('H4'), pivot=(0.5, 0.92), z=2),
                                 'puff': dict(img=puff, c=(150, 40), s=0.55, pivot=(0.2, 0.8), z=3, aux=True, hide=True)}),
     'H5': ('CORN', 0.9, {'corn': dict(img=sym('H5'), pivot=(0.5, 0.94), z=2),
                          'pop1': dict(img=pop1, c=(-60, -150), s=0.42, z=3, aux=True, hide=True),
                          'pop2': dict(img=pop2, c=(60, -140), s=0.42, z=3, aux=True, hide=True)}),
     'W': ('WILD', 0.94, {'badge': dict(img=sym('W'), z=2), 'rays': dict(img=rays, c=(0, -20), s=1.15, pivot=(0.5, 0.85), z=0, aux=True, hide=True)}),
     'S': ('BONUS', 0.94, {'rays': dict(img=rays, c=(0, -wh * 0.18), s=ww * 1.05 / rays.width, pivot=(0.5, 0.95), z=0),
                           'whistle': dict(img=whistle, pivot=(0.5, 0.94), z=2),
                           'puff': dict(img=puff, c=(10, -wh * 0.55), s=0.55, pivot=(0.5, 0.95), z=3, aux=True, hide=True)}),
    }
    for ID, lab in (('L1', '10'), ('L2', 'J'), ('L3', 'Q'), ('L4', 'K'), ('L5', 'A')):
        spec[ID] = (lab, 0.84, {'glyph': dict(img=sym(ID), pivot=(0.5, 0.92), z=1)})
    out = {}
    for ID, (label, fill, parts) in spec.items():
        canvas, defs, texs = compose(parts, fill)
        save(canvas, f'semboller/{ID}.webp', 92)
        for d, img in zip(defs, texs):
            d['tex'] = f'semboller/parca/{ID}_{d["name"]}'; save(img, d['tex'] + '.webp', 92)
        x0, y0, x1, y1 = alpha_box(canvas)
        out[ID] = dict(label=label, size=[CAN, CAN], fill=1, file=f'semboller/{ID}.webp',
                       measured_fill=round(max(x1 - x0, y1 - y0) / CAN, 3), bbox=[int(x0), int(y0), int(x1), int(y1)], parts=defs)
    return out

# ------------------------------------------------------------------ mascot
def mascot():
    W = maskot.solve(); parts = maskot.kukla_parts(W)
    can, box = maskot.render(W, 1.0, bg=(0, 0, 0, 0)); can.save(os.path.join(HERE, 'maskot-birlesik.png'))
    x0, y0, x1, y1 = box; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    for p in parts:
        if 'parent' not in p: p['x'] = round(p['x'] - cx, 1); p['y'] = round(p['y'] - cy, 1)
        d = W[p['name']]; img = rs(d['img'], d['sc'])
        p['size'] = [img.width, img.height]; save(img, p['tex'] + '.webp', 90)
    def slot(name, parent, px):
        P = W[parent]; loc = (np.array(px, float) - P['piv']) * P['sc']
        return dict(name=name, parent=parent, slot=True, x=round(float(loc[0]), 1), y=round(float(loc[1]), 1), z=P['z'] + 0.1)
    parts += [slot('clawTip', 'clawL', (60, 60)), slot('jarSlot', 'clawR', (140, 90)), slot('mouth', 'head', (90, 300)),
              slot('hatTop', 'hat', (330, 60))]
    return dict(size=[round(x1 - x0), round(y1 - y0)], base=[0, round((y1 - y0) / 2)], units='design unit = torso px',
                preview='art/maskot-birlesik.png', parts=parts,
                notes=['no mesh bending: sleeves sit over the torso shoulder puffs, forearms come out from under the sleeve cuffs, legs and tail hang behind the overalls, the jaw hinges under the head',
                       'z order: tail 1 < legs 2 < torso 3 < forearms 3.5 < sleeves 4 < jaw 7.5 < head 8 < lids/hat 9',
                       'jaw <-> jaw_laugh is the only mouth swap; lidA/lidB only for blinks'])

# ------------------------------------------------------------------ still (board frame), lid, gauge, props
def still():
    fr = cut('son_imbik', 'frame')                                   # 1024 x 989, trimmed; the window hole measured below
    a = np.asarray(fr)[..., 3] > 40; H, W = a.shape
    row = a[H // 2]; xs = np.nonzero(np.diff(row.astype(int)))[0]; col = a[:, W // 2]; ys = np.nonzero(np.diff(col.astype(int)))[0]
    hole = [int(xs[1] + 1), int(ys[1] + 1), int(xs[2] - xs[1]), int(ys[2] - ys[1])]
    save(fr, 'tahta/cerceve.webp', 92)
    save(fr.resize((512, 495), Image.LANCZOS), 'tahta/cerceve_k.webp', 92)   # the game draws the frame sliced at ~0.27: a half-size copy (no mipmaps)
    # window floor: warm amber glass (never the old #17180F): vertical gradient + soft column bands + a few bubbles
    fw, fh = 420, 480; yy, xx = np.mgrid[0:fh, 0:fw].astype(float)
    top, bot = np.array([150, 96, 40]), np.array([88, 50, 22]); t = (yy / fh)[..., None]
    rgb = top * (1 - t) + bot * t
    band = (np.cos(xx / fw * 7 * 2 * np.pi) * 0.5 + 0.5)[..., None]; rgb = rgb * (0.93 + 0.07 * band)
    flo = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(flo, 'RGBA'); rng = np.random.default_rng(45)
    for _ in range(26):
        x, y, r = rng.uniform(0, fw), rng.uniform(0, fh), rng.uniform(3, 9); d.ellipse((x - r, y - r, x + r, y + r), outline=(255, 214, 150, 70), width=2)
    save(flo, 'tahta/zemin.jpg', 88)
    P = 'son_kapak_plaka'
    lid = cut(P, 'lid'); save(rs(lid, 0.62), 'tahta/kapak.webp', 90)
    for n in ('wheel', 'plate', 'bellows'): save(cut(P, n), f'tahta/{n}.webp', 90)
    G = 'son_gosterge'
    bezel = cut(G, 'bezel'); dial = cut(G, 'dial'); needle = cut(G, 'needle')
    save(bezel, 'olcer/bezel.webp', 90); save(dial, 'olcer/dial.webp', 90); save(needle, 'olcer/needle.webp', 92)
    save(cut(G, 'thermo'), 'olcer/thermo.webp', 90); save(cut(G, 'bulb'), 'olcer/bulb.webp', 90)
    ba = np.asarray(bezel)[..., 3] > 40; bh, bw = ba.shape; r_ = ba[bh // 2 - 40]
    bx = np.nonzero(np.diff(r_.astype(int)))[0]
    return dict(frame=dict(file='tahta/cerceve.webp', size=[W, H], hole=hole, note='window hole measured on the alpha (7x8 window)'),
                floor='tahta/zemin.jpg', lid=dict(file='tahta/kapak.webp', size=list(rs(lid, 0.62).size), hinge='lower edge'),
                gauge=dict(bezel=list(bezel.size), dial=list(dial.size), needle=list(needle.size), needle_pivot=[0.5, 0.93],
                           bezel_hole_row=[int(v) for v in bx[:4]]),
                parts=['tahta/wheel.webp', 'tahta/plate.webp', 'tahta/bellows.webp', 'olcer/thermo.webp', 'olcer/bulb.webp'])

def scene():
    plate = Image.open(os.path.join(RAW, 'son_arkaplan.png')).convert('RGB')
    save(plate, 'sahne/arka.jpg', 88)
    soft = ImageEnhance.Brightness(plate.filter(ImageFilter.GaussianBlur(2.2))).enhance(0.92); save(soft, 'sahne/arka_yumusak.jpg', 85)
    grades = {'boil': ((255, 140, 40), 0.30), 'bayou': ((60, 190, 170), 0.32), 'hundred': ((255, 70, 40), 0.36), 'mystery': ((150, 90, 230), 0.30)}
    for k, (c, amt) in grades.items():
        tint = Image.new('RGB', plate.size, c); g = Image.blend(plate, Image.composite(tint, plate, plate.convert('L')), amt)
        save(g, f'sahne/arka_{k}.jpg', 85)
    N = 'son_nesne'
    for n in ('cypressA', 'cypressB', 'mossA', 'mossB', 'boat', 'lilies', 'bud', 'frog', 'firefly', 'cloudA', 'cloudB', 'cloudC'):
        im = cut(N, n)
        if n.startswith('cypress'): im = rs(im, 0.8)
        save(im, f'sahne/{n}.webp', 88)
    save(glow(256, (255, 236, 170), 1.6), 'efekt/glow.webp', 90)
    save(glow(128, (190, 255, 120), 2.2), 'efekt/glow_green.webp', 90)
    save(glow(512, (255, 248, 220), 2.4), 'efekt/moon_glow.webp', 88)
    save(sparkle(96), 'efekt/sparkle.webp', 92); save(dot(40, (255, 244, 150)), 'efekt/dot.webp', 92)
    save(rs(cut(H_, 'puff'), 0.5), 'efekt/puff.webp', 90)
    for n in ('pop1', 'pop2', 'fly1', 'fly2'): save(rs(cut(H_, n), 0.5), f'efekt/{n}.webp', 90)
    save(rs(cut(H_, 'cork'), 0.6), 'efekt/cork.webp', 90)
    v = lambda im: float(np.asarray(im.convert('HSV'))[..., 2].mean())
    return dict(far='sahne/arka.jpg', size=list(plate.size), brightness_V=round(v(plate), 1), grades=list(grades))

def logo_and_signs():
    lg = cut('son_logo', 'logo'); save(rs(lg, 0.6), 'logo.webp', 92)
    signs = {}
    for n in ('full_boil', 'bayou_proof', 'hundred_proof', 'free_spins'):
        im = Image.open(os.path.join(RAW, f'ad_{n}.png')).convert('RGBA'); im = trim(im.crop(alpha_box(im, 30)))
        save(rs(im, 0.75), f'bonus/ad_{n}.webp', 90); signs[n] = f'bonus/ad_{n}.webp'
    for n in ('boil', 'bayou', 'hundred'):
        save(Image.open(os.path.join(RAW, f'son_plaka_{n}.png')).convert('RGB'), f'bonus/plaka_{n}.jpg', 86)
    # painted digits: the Buns kit atlas glyphs, cut one per file (x = the multiplication sign)
    at = json.load(open(os.path.join(UI_RAKAM, 'rakam.json'), encoding='utf-8')); im = Image.open(os.path.join(UI_RAKAM, at['image'])).convert('RGBA')
    gl = {}
    for ch, nm in [(str(i), str(i)) for i in range(10)] + [('×', 'x'), ('.', 'dot'), ('+', 'plus')]:
        g = at['glyphs'].get(ch)
        if not g: continue
        piece = im.crop((g['x'], g['y'], g['x'] + g['w'], g['y'] + at['line'])); piece = trim(piece, 2)
        save(piece, f'glif/g_{nm}.webp', 92); gl[nm] = list(piece.size)
    return dict(logo='logo.webp', signs=signs, glyphs=gl)

# ------------------------------------------------------------------ emblems for the buy cards and the intro (square canvases)
def emblems():
    S = 256; out = {}
    def sq(im, k=0.9):
        c = Image.new('RGBA', (S, S), (0, 0, 0, 0)); im = fit(im, S * k); c.alpha_composite(im, ((S - im.width) // 2, (S - im.height) // 2)); return c
    G = 'son_gosterge'; bezel, dial, needle = cut(G, 'bezel'), cut(G, 'dial'), cut(G, 'needle')
    # gauge face: dial behind the bezel ring (ring hole measured: x 71..382 of 455 at the ring centre row)
    face = Image.new('RGBA', bezel.size, (0, 0, 0, 0)); d2 = rs(dial, 330 / dial.width)
    face.alpha_composite(d2, (round(227 - d2.width / 2), round(227 - d2.height / 2))); face.alpha_composite(bezel)
    save(face, 'olcer/face.webp', 90)
    save(sq(face), 'bonus/em_gauge.webp', 90); out['gauge'] = 'bonus/em_gauge.webp'
    # needle with its hub at the canvas centre (the kit's 'donme' turns a layer about its centre)
    k = (S * 0.36) / needle.height; n2 = rs(needle, k); c = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    c.alpha_composite(n2, (round(S / 2 - n2.width / 2), round(S / 2 - n2.height * 0.93))); save(c, 'bonus/em_needle.webp', 92); out['needle'] = 'bonus/em_needle.webp'
    for n, src in (('jug', 'semboller/H1.webp'), ('whistle', 'semboller/S.webp'), ('jar', 'semboller/H3.webp'), ('wild', 'semboller/W.webp')):
        save(sq(Image.open(os.path.join(OUT, src)).convert('RGBA'), 0.95), f'bonus/em_{n}.webp', 90); out[n] = f'bonus/em_{n}.webp'
    save(sq(cut(H_, 'rays'), 1.0), 'bonus/em_rays.webp', 90); out['rays'] = 'bonus/em_rays.webp'
    save(sq(cut(G, 'thermo'), 0.92), 'bonus/em_thermo.webp', 90); out['thermo'] = 'bonus/em_thermo.webp'
    # Hundred Proof: gauge face with the needle pinned in the red
    hp = face.copy(); nn = rs(needle, 200 / needle.height).rotate(-118, resample=Image.BICUBIC, expand=True)
    hp.alpha_composite(nn, (round(227 - nn.width / 2 + 60), round(227 - nn.height / 2 + 25)))
    save(sq(hp), 'bonus/em_hundred.webp', 90); out['hundred'] = 'bonus/em_hundred.webp'
    return out

# ------------------------------------------------------------------ store (game tile)
def store():
    os.makedirs(STORE, exist_ok=True)
    def cover(im, W, H):
        k = max(W / im.width, H / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        x, y = (im.width - W) // 2, (im.height - H) // 2; return im.crop((x, y, x + W, y + H))
    res = {}
    for tag, (W, H), raw in (('3x4', (1224, 1632), '34'), ('16x9', (1920, 1080), '169')):
        bg = cover(Image.open(os.path.join(RAW, f'son_kapak_bg{raw}.png')).convert('RGB'), W, H)
        bg.save(os.path.join(STORE, f'bg-{tag}.png'), optimize=True)
        fg = Image.open(os.path.join(RAW, f'son_kapak_fg{raw}.png')).convert('RGBA')
        a = np.asarray(fg).copy(); a[..., 3] = np.where(a[..., 3] < 24, 0, a[..., 3]); fg = Image.fromarray(a)
        fg = fg.resize((W, H), Image.LANCZOS)
        fg.save(os.path.join(STORE, f'fg-{tag}.png'), optimize=True)
        al = np.asarray(fg)[..., 3]; ys, xs = np.nonzero(al > 128)
        b = np.asarray(bg).astype(float) / 255
        res[tag] = dict(size=[W, H], fg_box_pct=[round(xs.min() / W * 100, 1), round(ys.min() / H * 100, 1), round(xs.max() / W * 100, 1), round(ys.max() / H * 100, 1)],
                        bg_mean_V=round(float(b.max(2).mean()) * 100, 1), fg_transparent_pct=round(float((al < 8).mean()) * 100, 1))
        FILES.extend([f'store/bg-{tag}.png', f'store/fg-{tag}.png'])
    return res

if __name__ == '__main__':
    only = set(sys.argv[1:])
    P = dict(meta=dict(game='Alligator Distillery (BG45, BunsGame oyun15)', date='2026-12-04', style='Buns cel: thick black ink outline, flat saturated fills, one hard shadow, one hard highlight (K2 locked)',
                       schema='parts follow studio-kit/kits/sahne/API-kukla.md (x, y = pivot in parent frame; rot clockwise deg; size design units; pivot 0..1); clips come from tools/anim-gen.js'))
    P['semboller'] = symbols(); P['maskot'] = mascot(); P['still'] = still(); P['sahne'] = scene(); P.update(logo_and_signs()); P['emblems'] = emblems()
    P['store'] = store(); P['files'] = sorted(set(FILES))
    json.dump(P, open(os.path.join(HERE, 'parcalar.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    json.dump(P, open(os.path.join(OUT, 'parcalar.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)  # the game reads this copy
    print('files', len(P['files'])); print('fill', {k: v['measured_fill'] for k, v in P['semboller'].items()})
    print('still', json.dumps(P['still'])); print('store', P['store']); print('glyphs', P['glyphs'])
