"""BG32 Rat Knotwork final art build: art/cut (from kes.py) + K2 pieces -> game/assets/art/, store/, art/parcalar.json, previews.
python art/kes.py && python art/build.py
Symbols: 256 design-unit canvas, origin = centre, +y down; parts in the Kukla schema (studio-kit/kits/sahne/API-kukla.md),
part textures are saved at their design size (1 texture px = 1 design unit). Mascot/knot: see maskot.py (design unit = torso px)."""
import os, sys, math, json, colorsys
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import maskot
from kes_lib import trim
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
CUT = os.path.join(HERE, 'cut'); RAW = os.path.join(HERE, 'gen', 'raw'); K2 = os.path.join(HERE, 'k2')
OUT = os.path.join(ROOT, 'game', 'assets', 'art'); STORE = os.path.join(ROOT, 'store')
PANEL = (38, 42, 51)  # board floor #262a33
FILES = []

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
def pop(im, col=1.08, bri=1.04):
    a = im.getchannel('A'); rgb = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(col)).enhance(bri)
    rgb.putalpha(a); return rgb

# ------------------------------------------------------------------ symbols
CAN = 256
def compose(parts, fill):
    """parts: dict name -> dict(img, c=(x,y) native centre offset, s=scale, rot, z, pivot=(fx,fy), aux, hide, parent)."""
    pts = []
    for p in parts.values():
        if p.get('aux'): continue
        w, h = p['img'].size; s = p.get('s', 1)
        for cx, cy in ((-w / 2, -h / 2), (w / 2, -h / 2), (-w / 2, h / 2), (w / 2, h / 2)):
            pts.append(np.array(p.get('c', (0, 0))) + R(p.get('rot', 0)) @ (np.array([cx, cy]) * s))
    pts = np.array(pts); lo, hi = pts.min(0), pts.max(0); ctr = (lo + hi) / 2
    k = fill * CAN / max(hi - lo)
    defs, sprites = [], []
    for name, p in sorted(parts.items(), key=lambda kv: kv[1].get('z', 1)):
        s = p.get('s', 1) * k; img = rs(p['img'], s); w, h = img.size
        fx, fy = p.get('pivot', (0.5, 0.5)); rot = p.get('rot', 0)
        centre = (np.array(p.get('c', (0, 0))) - ctr) * k
        piv = centre + R(rot) @ np.array([(fx - 0.5) * w, (fy - 0.5) * h])
        d = dict(name=name, x=round(float(piv[0]), 1), y=round(float(piv[1]), 1), rot=rot, size=[w, h], pivot=[fx, fy], z=p.get('z', 1))
        if p.get('aux'): d['aux'] = True
        if p.get('hide'): d['hide'] = True
        defs.append(d); sprites.append((img, centre, rot, p.get('hide')))
    canvas = Image.new('RGBA', (CAN, CAN), (0, 0, 0, 0))
    for img, centre, rot, hide in sprites:
        if hide: continue
        r = img.rotate(-rot, resample=Image.BICUBIC, expand=True)
        canvas.alpha_composite(r, (round(CAN / 2 + centre[0] - r.width / 2), round(CAN / 2 + centre[1] - r.height / 2)))
    return canvas, defs, [im for im, *_ in sprites]

def symbols():
    A, Bs = 'son_sembol_a', 'son_sembol_b'
    coin = cut(A, 'coin'); spark = cut(A, 'sparkle'); burst = cut(Bs, 'coin_burst')
    spec = {
     'H1': ('RUBY RING', 0.90, {'ring': dict(img=pop(cut(A, 'ring')), pivot=(0.5, 0.92), z=1),
                               'sparkle': dict(img=spark, c=(-19, -147), s=0.34, z=2, aux=True, hide=True)}),
     'H2': ('PIGGY BANK', 0.90, {'piggy': dict(img=pop(cut(A, 'piggy')), pivot=(0.5, 0.94), z=1),
                                'coin': dict(img=coin, c=(112, -176), s=0.33, z=0, aux=True, hide=True)}),
     'H3': ('CHEESE', 0.90, {'cheese': dict(img=pop(cut(A, 'cheese')), pivot=(0.5, 0.94), z=1),
                            'coin': dict(img=coin, c=(8, 61), s=0.30, z=2, aux=True, hide=True)}),
     'H4': ('LOOT SACK', 0.90, {'sack': dict(img=pop(cut(A, 'sack')), pivot=(0.5, 0.94), z=1),
                               'coins': dict(img=burst, c=(-79, -20), s=0.62, pivot=(0.5, 1.0), z=2, aux=True, hide=True)}),
     'W': ('WILD', 0.93, {'badge': dict(img=cut(Bs, 'wild_badge'), z=1),
                          'crown': dict(img=cut(Bs, 'crown'), c=(0, -136), s=0.62, pivot=(0.5, 0.95), z=2)}),
     'S': ('BONUS', 0.93, {'hole': dict(img=cut(Bs, 'hole'), z=1),
                           'eyes': dict(img=cut(Bs, 'eyes'), c=(0, -82), s=0.6, z=2),
                           'lid': dict(img=cut(Bs, 'lid'), c=(16, 96), s=0.98, rot=7, pivot=(0.5, 0.95), z=3)}),
    }
    for ID, lab in (('L10', '10'), ('LJ', 'J'), ('LQ', 'Q'), ('LK', 'K'), ('LA', 'A')):
        im = Image.open(os.path.join(K2, 'sembol-kesim', ID + '.png')).convert('RGBA'); im = trim(im)
        spec[ID] = (lab, 0.85, {'glyph': dict(img=im, pivot=(0.5, 0.92), z=1)})
    out = {}
    for ID, (label, fill, parts) in spec.items():
        canvas, defs, imgs = compose(parts, fill)
        save(canvas, f'semboller/{ID}.webp', 92)
        for d, img in zip(defs, imgs):
            d['tex'] = f'semboller/parca/{ID}_{d["name"]}'; save(img, d['tex'] + '.webp', 92)
        x0, y0, x1, y1 = alpha_box(canvas)
        out[ID] = dict(label=label, size=[CAN, CAN], fill=1, file=f'semboller/{ID}.webp',
                       measured_fill=round(max(x1 - x0, y1 - y0) / CAN, 3), bbox=[int(x0), int(y0), int(x1), int(y1)], parts=defs)
    return out

# ------------------------------------------------------------------ mascot + knot gang
def mascot():
    W = maskot.solve(); parts = maskot.kukla_parts(W)
    can, box = maskot.render(W, 1.0, bg=(0, 0, 0, 0)); can.save(os.path.join(HERE, 'maskot-birlesik.png'))
    x0, y0, x1, y1 = box; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    for p in parts:
        if 'parent' not in p: p['x'] = round(p['x'] - cx, 1); p['y'] = round(p['y'] - cy, 1)
        d = W[p['name']]; img = rs(d['img'], d['sc'])  # texture at design size
        p['size'] = [img.width, img.height]; save(img, p['tex'] + '.webp', 92)
    # slots for things the scene attaches (coin flick, tail rope start, hook point of the claws)
    def slot(name, parent, px):
        P = W[parent]; loc = (np.array(px, float) - P['piv']) * P['sc']
        return dict(name=name, parent=parent, slot=True, x=round(float(loc[0]), 1), y=round(float(loc[1]), 1), z=P['z'] + 0.1)
    parts += [slot('coinSlot', 'armR_lo', (262, 40)), slot('clawTip', 'armL_lo', (40, 95)), slot('tailRoot', 'torso', (300, 395)),
              slot('mouth', 'head', (330, 300))]
    return dict(size=[round(x1 - x0), round(y1 - y0)], base=[0, round((y1 - y0) / 2)], units='design unit = torso px',
                preview='art/maskot-birlesik.png', parts=parts,
                notes=['mesh bending none: every joint root sits under the collar (shoulders), the torso (hips) or the head (ears, jaw)',
                       'z order: tail rope 0 < cape 1 < legs 2 < torso 3 < arms 4 < chain 5 < collar 6 < right forearm 6.5 < ears 7 < jaw 7.5 < raised forearm 7.8 < head 8 < brows/lids/crown 9',
                       'board frame between body and the rest: k.araya(cerceve, 3) puts cape, legs, torso behind the right post; the raised forearm and claws come in front of the frame',
                       'jaw <-> jaw_laugh is the only mouth swap (tex/visible); lidN/lidF only for blinks; everything else moves by transform',
                       'raised arm: armL_up is hidden behind the head and the collar; clawTip slot = the hook point to put over the frame corner',
                       'coinSlot: gold coin (efekt/coin) flicked by the right thumb; tailRoot: start of the tail rope to the knot (dugum)'])

def gang():
    C = 'son_maskot_cete'; out = {}
    names = ['gang%d' % i for i in range(1, 9)] + ['knot', 'tag', 'tail_seg', 'tail_tip']
    for n in names:
        im = cut(C, n); save(im, f'dugum/{n}.webp', 92)
    # gold ring band cut out of the tail segment (covers rope seams)
    seg = np.asarray(cut(C, 'tail_seg')).astype(int); r, g, b, a = [seg[..., i] for i in range(4)]
    gold = (r > 190) & (g > 140) & (b < 90) & (a > 200); xs = np.nonzero(gold.any(0))[0]
    ring = Image.fromarray(seg.astype(np.uint8)).crop((max(0, xs.min() - 6), 0, xs.max() + 7, seg.shape[0])); ring = trim(ring)
    save(ring, 'dugum/tail_ring.webp', 92)
    knot = cut(C, 'knot'); kw, kh = knot.size
    ka = np.asarray(knot)[..., 3] > 40; ys, xs = np.nonzero(ka); kc = (xs.mean(), ys.mean())
    stubs = {'king': 315, 'gang1': 10, 'gang2': 170, 'gang3': 230, 'tag': 105}
    def stub_end(deg):
        t = math.radians(deg); rr = 0
        for q in range(0, 320):
            x, y = int(kc[0] + q * math.cos(t)), int(kc[1] + q * math.sin(t))
            if 0 <= x < kw and 0 <= y < kh and ka[y, x]: rr = q
        return (round(kc[0] + rr * math.cos(t) - kc[0], 1), round(kc[1] + rr * math.sin(t) - kc[1], 1))
    slots = {k: stub_end(v) for k, v in stubs.items()}
    # later gang rats hang further out on their own tail rope (tail_seg under the knot and under the rat)
    extra = {'gang4': 50, 'gang5': 140, 'gang6': 275, 'gang7': 345, 'gang8': 200}
    for k, deg in extra.items():
        t = math.radians(deg); slots[k] = (round(250 * math.cos(t), 1), round(250 * math.sin(t), 1))
    out = dict(units='knot texture px, origin = knot centroid', knot_size=[kw, kh], knot_centroid=[round(kc[0], 1), round(kc[1], 1)],
               rat_scale=0.72, tag_scale=0.62, slots=slots, stub_angles=stubs, extra_angles=extra,
               z=dict(tail_rope=0, knot=2, gang=3, tag=4),
               notes=['each knot tail end is cut plain: it is always covered (king = the King\'s tail rope, gang1-3 = a rat\'s rump over the end, tag = the brass tag loop over the end)',
                      'gang4-8 sit further out: a tail_seg rope from under the knot to under the rat, tail_ring over any seam',
                      'tag numerals: glif/x.webp + glif/0-9.webp (cream, black outline), painted on the brass tag face, never a font',
                      'multiplier = number of rats on the knot (K1); the knot texture can scale up a step per new rat (squash & stretch)'],
               files=['dugum/' + n + '.webp' for n in names] + ['dugum/tail_ring.webp'])
    # preview: knot with all eight rats
    S = 0.72; can = Image.new('RGBA', (1100, 1000), (120, 128, 136, 255)); O = np.array([550, 470])
    def put(im, c, s=1.0, rot=0):
        im = rs(im, s).rotate(-rot, resample=Image.BICUBIC, expand=True)
        maskot.paste(can, im, int(O[0] + c[0] - im.width / 2), int(O[1] + c[1] - im.height / 2))
    segimg = cut(C, 'tail_seg')
    for k, deg in extra.items():  # ropes first
        L = 250; mid = np.array(slots[k]) * 0.5; seg = segimg.resize((L, int(segimg.height * 0.6)), Image.LANCZOS)
        put(seg, mid, 1.0, deg)
    put(knot, (0, 0))
    for k in ['gang1', 'gang2', 'gang3', 'gang4', 'gang5', 'gang6', 'gang7', 'gang8']:
        sx, sy = slots[k]; img = cut(C, k); h = img.height * S
        put(img, (sx, sy + h * 0.18), S)   # rump (lower back) over the end
    tag = cut(C, 'tag'); tx, ty = slots['tag']; put(tag, (tx, ty + tag.height * 0.62 * 0.42), 0.62)
    gl = [Image.open(os.path.join(CUT, 'glif', c + '.png')).convert('RGBA') for c in ('x', '8')]
    gx = tx - 40
    for g_ in gl:
        g2 = fit(g_, 64); maskot.paste(can, g2, int(O[0] + gx), int(O[1] + ty + 70)); gx += g2.width - 4
    can.save(os.path.join(HERE, 'dugum-birlesik.png'))
    return out

# ------------------------------------------------------------------ scene
# the plate's painted coins on the ledge and walkway ends (left and right): the blur below turned them into flat, blurry gold
# discs that read as AI leftovers next to the sharp coin sprites (audit 3 Dec S2). They are painted out row by row: each gold
# pixel (plus its ink outline) takes the colour interpolated between the nearest clean pixels left and right in its row, so the
# ledge's and walkway's horizontal bands and edges run on through the gap. The coin sprites (coins.webp) stay the only gold.
def para_sil(plate):
    a = np.asarray(plate).astype(float); H, W = a.shape[:2]
    hsv = np.asarray(plate.convert('HSV')).astype(float); h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    yy, xx = np.mgrid[0:H, 0:W]
    m = (h > 25) & (h < 60) & (s > 0.45) & (v > 0.35) & (yy > 0.66 * H) & ((xx < 0.16 * W) | (xx > 0.84 * W))
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0   # + the ink outline
    out = a.copy()
    for y in np.nonzero(m.any(axis=1))[0]:
        row, mk = out[y], m[y]; ok = np.nonzero(~mk)[0]
        if len(ok) == 0: continue
        bad = np.nonzero(mk)[0]
        for c in range(3): row[bad, c] = np.interp(bad, ok, row[ok, c])
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), int(m.sum())

def scene():
    plate = Image.open(os.path.join(RAW, 'son_arkaplan.png')).convert('RGB')
    plate, _ = para_sil(plate)
    a = np.asarray(plate).astype(float); rowv = a.mean(axis=(1, 2))
    H = plate.height; lo = int(H * 0.78)
    jump = np.argmax(np.abs(np.diff(rowv[lo:int(H * 0.93)]))) + lo + 1   # walkway top edge
    calm = ImageEnhance.Color(plate.filter(ImageFilter.GaussianBlur(1.6))).enhance(0.9)
    save(calm, 'sahne/arka_uzak.jpg', 88)
    near = ImageEnhance.Brightness(plate.crop((0, jump - 3, plate.width, H))).enhance(0.66).convert('RGBA')  # calm dark floor under the bar
    pad = 48; wide = Image.new('RGBA', (near.width + 2 * pad, near.height))
    wide.paste(near, (pad, 0)); wide.paste(near.crop((0, 0, pad, near.height)).transpose(Image.FLIP_LEFT_RIGHT), (0, 0))
    wide.paste(near.crop((near.width - pad, 0, near.width, near.height)).transpose(Image.FLIP_LEFT_RIGHT), (near.width + pad, 0))
    save(wide, 'sahne/arka_yakin.webp', 90)
    grades = {'rat_race': ((70, 210, 120), 0.45), 'sewer_court': ((200, 40, 60), 0.45), 'king_drains': ((255, 196, 60), 0.5),
              'big_squeak': ((255, 120, 40), 0.4), 'mystery_grate': ((140, 80, 220), 0.45)}
    for k, (col, amt) in grades.items():
        tint = Image.new('RGB', calm.size, col); g = Image.blend(calm, Image.composite(tint, calm, calm.convert('L')), amt)
        save(g, f'sahne/arka_{k}.jpg', 86)
    P = 'son_sahne_nesne'
    for n in ['lamp', 'pipe', 'stream', 'boat', 'coins']: save(cut(P, n), f'sahne/{n}.webp', 90)
    save(cut(P, 'bar'), 'tahta/izgara_cubuk.webp', 92)
    # light shaft (effect texture): soft warm cone, additive
    w, h = 320, 900; yy, xx = np.mgrid[0:h, 0:w].astype(float)
    half = 40 + (w / 2 - 40) * (yy / h); d = np.abs(xx - w / 2) / half
    al = np.clip(1 - d, 0, 1) ** 1.6 * (1 - yy / h) ** 0.8 * 0.55
    rgba = np.dstack([np.full_like(al, 255), np.full_like(al, 214), np.full_like(al, 120), al * 255]).astype(np.uint8)
    save(Image.fromarray(rgba), 'efekt/isik_huzmesi.webp', 90)
    v = lambda im: float(np.asarray(im.convert('HSV'))[..., 2].mean())
    return dict(far='sahne/arka_uzak.jpg', near='sahne/arka_yakin.webp', size=list(plate.size), walkway_top_px=int(jump),
                walkway_top_pct=round(jump / H * 100, 1), near_pad_px=pad,
                brightness_V=dict(far=round(v(calm), 1), walkway=round(v(near.crop((pad, 3, near.width, near.height))), 1) if False else round(v(ImageEnhance.Brightness(plate.crop((0, jump, plate.width, H))).enhance(0.66)), 1), board_floor=round(v(Image.new('RGB', (2, 2), PANEL)), 1)),
                bonus_variants={k: f'sahne/arka_{k}.jpg' for k in grades},
                props=dict(lamp='sahne/lamp.webp (pivot top of chain [0.5, 0.0]; swings 4-6 s, two lamps at x ~10% and ~90%, upper third)',
                           pipe='sahne/pipe.webp (rusty outlet low on the left wall)',
                           stream='sahne/stream.webp (falls from the pipe mouth; scroll the texture vertically)',
                           boat='sahne/boat.webp (gang rat rowing a sardine tin along the water strip every 6-12 s, 8-10 s crossing)',
                           coins='sahne/coins.webp (walkway corners)', light='efekt/isik_huzmesi.webp (additive shaft under each lamp, slow sway with the lamp)'),
                layers=['far: arka_uzak (slow parallax 0.2)', 'mid: lamps + light shafts + pipe/stream (parallax 0.5)',
                        'near: arka_yakin walkway + water (parallax 1.0, sits under the bet bar; bottom ~14% calm mid-dark)'])

def board():
    import importlib.util
    spec = importlib.util.spec_from_file_location('dizilim', os.path.join(K2, 'dizilim.py')); dz = importlib.util.module_from_spec(spec); spec.loader.exec_module(dz)
    CELL, SIDE, TOP, BOT, COLS, ROWS = 88, 34, 54, 32, 7, 6
    BW = CELL * COLS + 2 * SIDE + 4; BH = CELL * ROWS + TOP + BOT + 4
    fr, hole = dz.frame_and_hole(BW * 2, BH * 2, SIDE * 2)
    save(fr, 'tahta/cerceve.webp', 92)
    return dict(file='tahta/cerceve.webp', texture_px=list(fr.size), design_px_at_1280=[BW, BH], scale=0.5,
                hole_px=list(hole), hole_design=[v / 2 for v in hole], floor_colour='#262a33', cell_design=CELL, grid=[COLS, ROWS],
                k2_position_1280=[296, 8], bar='tahta/izgara_cubuk.webp (thin cast-iron bar between columns, height = hole height)',
                note='one frame for 7x6 and the hidden King of the Drains 8x7: the hole stays, cells shrink (88 -> 77 px); the frame never enters the bet bar')

def logo_and_ui():
    lg = Image.open(os.path.join(RAW, 'logo_v1.png')).convert('RGBA'); lg = lg.crop(alpha_box(lg, 10)); save(lg, 'logo.webp', 92)
    em = {}
    for n in ['em_gutter_run', 'em_big_squeak', 'em_rat_race', 'em_sewer_court', 'em_mystery_grate', 'em_king_drains']:
        save(cut('son_bonus_amblem', n), f'bonus/{n[3:]}.webp', 90); em[n[3:]] = f'bonus/{n[3:]}.webp'
    gl = {}
    for c in ['x'] + [str(d) for d in range(10)]:
        im = Image.open(os.path.join(CUT, 'glif', c + '.png')).convert('RGBA'); save(im, f'glif/{c}.webp', 92); gl[c] = [im.width, im.height]
    fx = {}
    for sh, n in (('son_sembol_a', 'coin'), ('son_sembol_a', 'sparkle'), ('son_sembol_b', 'splash'), ('son_sembol_b', 'dust'), ('son_sembol_b', 'coin_burst')):
        save(cut(sh, n), f'efekt/{n}.webp', 90); fx[n] = f'efekt/{n}.webp'
    return dict(logo=dict(file='logo.webp', size=list(lg.size), place='top-left, ~20% of the width (262 px at 1280)', text='RAT KNOTWORK',
                          joke='crown of bent spoons on the A, pink tail knotted through the O'),
                bonus_emblems=em, bonus_names={'gutter_run': 'Gutter Run (ante)', 'big_squeak': 'Big Squeak (single spin)', 'rat_race': 'Rat Race (3 BONUS)',
                                                'sewer_court': 'Sewer Court (4 BONUS)', 'mystery_grate': 'Mystery Grate', 'king_drains': 'King of the Drains (5 BONUS, hidden)'},
                glyphs=dict(files='glif/<c>.webp', chars=gl), fx=fx)

# ------------------------------------------------------------------ store (game tile)
def store():
    os.makedirs(STORE, exist_ok=True)
    def cover(im, W, H):
        k = max(W / im.width, H / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        x, y = (im.width - W) // 2, (im.height - H) // 2; return im.crop((x, y, x + W, y + H))
    res = {}
    for tag, (W, H) in (('3x4', (1224, 1632)), ('16x9', (1920, 1080))):
        bg = cover(Image.open(os.path.join(RAW, f'son_kapak_bg{tag.replace("x", "")}.png')).convert('RGB'), W, H)
        bg.save(os.path.join(STORE, f'bg-{tag}.png'), optimize=True)
        fg = Image.open(os.path.join(RAW, f'son_kapak_fg{tag.replace("x", "")}.png')).convert('RGBA')
        a = np.asarray(fg).copy(); a[..., 3] = np.where(a[..., 3] < 8, 0, a[..., 3]); fg = Image.fromarray(a)
        if tag == '3x4':
            k = 0.95; small = fg.resize((round(W * k), round(H * k)), Image.LANCZOS); fg = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            fg.alpha_composite(small, ((W - small.width) // 2, H - small.height))
        else:
            fg = fg.resize((W, H), Image.LANCZOS)
        fg.save(os.path.join(STORE, f'fg-{tag}.png'), optimize=True)
        al = np.asarray(fg)[..., 3]; ys, xs = np.nonzero(al > 128)
        b = np.asarray(bg).astype(float) / 255; edge = np.concatenate([b[:20].reshape(-1, 3), b[-20:].reshape(-1, 3), b[:, :20].reshape(-1, 3), b[:, -20:].reshape(-1, 3)])
        res[tag] = dict(size=[W, H], fg_box_pct=[round(xs.min() / W * 100, 1), round(ys.min() / H * 100, 1), round(xs.max() / W * 100, 1), round(ys.max() / H * 100, 1)],
                        bg_edge_V=round(float(edge.max(1).mean()) * 100, 1), bg_mean_V=round(float(b.max(2).mean()) * 100, 1))
        FILES.extend([f'store/bg-{tag}.png', f'store/fg-{tag}.png'])
    # gradient suggestion: saturated hue of the lower 30% of the 3:4 background, value 0.40 (grad.py method)
    b = np.asarray(Image.open(os.path.join(STORE, 'bg-3x4.png')).convert('RGB')).astype(float) / 255
    low = b[int(b.shape[0] * 0.7):].reshape(-1, 3)[::97]
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in low]); sat = hsv[hsv[:, 1] > 0.25]
    ang = sat[:, 0] * 2 * np.pi; w = sat[:, 1] * sat[:, 2]
    h = (np.arctan2((np.sin(ang) * w).sum(), (np.cos(ang) * w).sum()) / (2 * np.pi)) % 1
    s = float(np.clip(np.median(sat[:, 1]) * 1.15, 0.55, 0.85)); r, g, bb = colorsys.hsv_to_rgb(h, s, 0.40)
    res['gradient_auto'] = '#%02X%02X%02X' % (round(r * 255), round(g * 255), round(bb * 255))
    res['gradient'] = '#0F5B5C'   # karar: ajan - auto hue lands on olive green (gold + turquoise mix); deep water teal is in the palette and reads under the title
    return res

if __name__ == '__main__':
    P = dict(meta=dict(game='Rat Knotwork (BG32, BunsGame oyun11)', date='2026-12-02', style='Buns cel: thick black ink outline, flat saturated fills, one hard shadow, one hard highlight (K2 locked)',
                       schema='parts follow studio-kit/kits/sahne/API-kukla.md (x, y = pivot in parent frame; rot clockwise deg; size design units; pivot 0..1); clips are added by the scene'))
    P['semboller'] = symbols(); P['maskot'] = mascot(); P['dugum'] = gang(); P['sahne'] = scene(); P['tahta'] = board(); P.update(logo_and_ui())
    P['store'] = store(); P['files'] = sorted(set(FILES))
    json.dump(P, open(os.path.join(HERE, 'parcalar.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    shutil_dst = os.path.join(OUT, 'parcalar.json'); json.dump(P, open(shutil_dst, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('files', len(P['files'])); print('fill', {k: v['measured_fill'] for k, v in P['semboller'].items()})
    print('scene', {k: P['sahne'][k] for k in ('walkway_top_pct', 'brightness_V')}); print('store', P['store'])
