"""K4 evidence and store art, composed in code from the cut parts (no new generation).

  python art/kanit.py            -> orkestra/kanit/AW18-semboller.jpg, AW18-maskot.jpg, AW18-duzen.jpg (+ measurement json)
  python art/kanit.py store      -> store/kapak-16x9.jpg, store/kutucuk-3x4.jpg and their separate layers
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_export as B

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
KANIT = os.path.normpath(os.path.join(ROOT, '..', '..', 'orkestra', 'kanit'))
OLCUM = os.path.normpath(os.path.join(ROOT, '..', '..', 'orkestra', 'referans', 'bizim-fark-olcum.py'))
IDS = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1', 'W', 'S', 'X', 'We']
GRID = [['L5', 'H1', 'L1', 'H2', 'L4'], ['H5', 'L3', 'W', 'L2', 'H3'], ['L4', 'H4', 'L5', 'S', 'L1'], ['H2', 'L2', 'H3', 'L3', 'H1'], ['L1', 'S', 'L4', 'H5', 'H4']]
PICS = [['H1', 'H3', 'H5', 'H2', 'H4'], ['H2', 'X', 'H1', 'H4', 'H3'], ['H5', 'H4', 'H2', 'H3', 'H1'], ['H3', 'H1', 'H4', 'X', 'H5'], ['H4', 'H2', 'H3', 'H1', 'H2']]
SEAM = (33, 26, 42)


def sub(actor, fn):
    a = B.Actor(actor.name, actor.size, actor.group)
    a.parts = [p for p in actor.parts if fn(p)]
    return a


def bg_tune(im, grade):
    """Colour/light adjustment of the background plate in code (kept in parcalar.json so the game applies the same)."""
    if not grade:
        return im
    im = ImageEnhance.Brightness(im).enhance(grade.get('brightness', 1))
    im = ImageEnhance.Color(im).enhance(grade.get('saturation', 1))
    return im


def compose(S=1.0, size=(1280, 720), off=(0, 0), grid=GRID, lit=(0,), bg=True, fg=True, logo=True, grade=None, world=None):
    """The 16:9 game layout. off shifts the design origin (for crops / other aspect ratios), S scales it."""
    W, H = size
    syms, lantern, hut, bonus, scene = world or B.build_all()
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    if bg:
        plate = B.bg_plate()
        k = max(W / plate.width, H / plate.height, 1280 * S / plate.width)
        plate = plate.resize((int(plate.width * k + 0.5), int(plate.height * k + 0.5)), Image.LANCZOS)
        # keep the design centre of the plate on the design centre of the layout
        px = int((640 + off[0]) * S - plate.width / 2)
        py = int(min(0, max(H - plate.height, (360 + off[1]) * S - plate.height / 2)))
        px = int(min(0, max(W - plate.width, px)))
        out.paste(plate, (px, py))
    if not fg:
        return out

    def put(actor, pose=None, o=(0, 0)):
        nonlocal out
        r = actor.render(pose=pose, scale=S, size=(W / S, H / S), off=(off[0] + o[0], off[1] + o[1]))
        out = Image.alpha_composite(out, r)

    put(sub(scene, lambda p: p['z'] < 5))
    for i, (x, y) in enumerate(B.LANTERNS):
        pose = {'flame_b': {}} if i in lit else {'embers': {'sx': 0.5, 'sy': 0.5}}
        put(lantern, pose, (x - 80, y - 78 - 48))
    put(sub(scene, lambda p: 5 <= p['z'] < 30))
    put(sub(hut, lambda p: p['z'] < 10))
    fr = hut.meta['board']['floorRect']
    d = ImageDraw.Draw(out)
    d.rectangle([(fr[0] + off[0]) * S, (fr[1] + off[1]) * S, (fr[0] + fr[2] + off[0]) * S, (fr[1] + fr[3] + off[1]) * S], fill=B.FLOOR + (255,))
    for c in range(1, 5):
        x = (B.BX + c * B.CELL + off[0]) * S
        d.line([x, (B.BY + off[1]) * S, x, (B.BY + 500 + off[1]) * S], fill=SEAM + (255,), width=max(1, int(S)))
    cs = int(round(B.CELL * S))
    for r, row in enumerate(grid or []):
        for c, sid in enumerate(row):
            if not sid:
                continue
            im = B.rs(syms[sid].render(), cs, cs)
            out.alpha_composite(im, (int(round((B.BX + c * B.CELL + off[0]) * S)), int(round((B.BY + r * B.CELL + off[1]) * S))))
    put(sub(hut, lambda p: p['z'] >= 10))
    put(sub(scene, lambda p: p['z'] >= 30))
    if logo:
        lg = B.L('t1_logo/logo')
        lg = B.rs(lg, 256 * S)
        out.alpha_composite(lg, (int((20 + off[0]) * S), int((14 + off[1]) * S)))
    return out


def sheet_symbols(world):
    syms = world[0]
    st = {sid: syms[sid].render() for sid in IDS}
    fills = {}
    for sid, im in st.items():
        al = np.asarray(im)[..., 3] > 24
        ys, xs = np.where(al)
        fills[sid] = (max(xs.max() - xs.min() + 1, ys.max() - ys.min() + 1) / 256, float(al.mean()))
    med = float(np.median([v[0] for v in fills.values()]))
    W = 14 * 100 + 20
    out = Image.new('RGB', (W, 30 + 100 + 26 + 60 + 20 + 2 * 200 + 16), (60, 60, 66))
    d = ImageDraw.Draw(out)
    d.text((10, 8), 'AW18 Bonelegs - symbols in the real 100 px square cell on the board floor #15101a; fill = long side / cell; median %.1f%%' % (med * 100), fill=(255, 255, 255))
    y = 30
    for i, sid in enumerate(IDS):
        x = 10 + i * 100
        d.rectangle([x, y, x + 99, y + 99], fill=B.FLOOR)
        d.line([x, y, x, y + 99], fill=SEAM)
        out.paste(B.rs(st[sid], 100, 100), (x, y), B.rs(st[sid], 100, 100))
        d.text((x + 4, y + 102), '%s %.0f%% k%.0f' % (sid, fills[sid][0] * 100, fills[sid][1] * 100), fill=(255, 230, 120))
    y += 126
    for i, sid in enumerate(IDS):
        x = 10 + i * 60
        d.rectangle([x, y, x + 59, y + 59], fill=B.FLOOR)
        out.paste(B.rs(st[sid], 60, 60), (x, y), B.rs(st[sid], 60, 60))
    d.text((10 + 14 * 60 + 12, y + 22), '60 px row', fill=(255, 255, 255))
    y += 80
    for i, sid in enumerate(IDS):
        x, yy = 10 + (i % 7) * 200, y + (i // 7) * 200
        d.rectangle([x, yy, x + 199, yy + 199], fill=B.FLOOR)
        out.paste(B.rs(st[sid], 200, 200), (x, yy), B.rs(st[sid], 200, 200))
    os.makedirs(KANIT, exist_ok=True)
    out.save(os.path.join(KANIT, 'AW18-semboller.jpg'), quality=90)
    return {k: round(v[0], 3) for k, v in fills.items()}, med, {k: round(v[1], 3) for k, v in fills.items()}


def sheet_mascot(world):
    out = Image.new('RGBA', (1280, 720), (104, 190, 186, 255))
    r = compose(1.0, grid=None, lit=(0, 3), bg=False, logo=False, world=world)
    # only hut + lanterns: recompose without scenery
    syms, lantern, hut, bonus, scene = world
    empty = B.Actor('e', (1280, 720), 'x')
    r = compose(1.0, grid=None, lit=(0, 3), bg=False, logo=False, world=(syms, lantern, hut, bonus, empty))
    out = Image.alpha_composite(out, r)
    out.convert('RGB').save(os.path.join(KANIT, 'AW18-maskot.jpg'), quality=92)


def measure(path, hut):
    fr = next(p for p in hut.parts if p['name'] == 'frame')
    o = [int(fr['x']), 0, int(fr['x'] + fr['im'].width), int(fr['y'] + fr['im'].height)]
    i = [B.BX, B.BY, B.BX + 500, B.BY + 500]
    r = subprocess.run([sys.executable, OLCUM, path] + [str(v) for v in o + i] + ['5', '5'], capture_output=True, text=True)
    try:
        return json.loads(r.stdout), o, i
    except Exception:
        print(r.stdout[-500:], r.stderr[-800:])
        raise


def layout(world, grade=None, name='AW18-duzen.jpg'):
    im = compose(1.0, world=world, grade=grade).convert('RGB')
    p = os.path.join(KANIT, name)
    png = os.path.join(ROOT, 'qa', 'tmp', 'duzen.png')
    os.makedirs(os.path.dirname(png), exist_ok=True)
    im.save(png)
    im.save(p, quality=92)
    m, o, i = measure(png, world[2])
    return m, o, i


def store(world, grade=None):
    """Store art from the existing layers only: bright background + large foreground subject, no text and no multipliers
    (picture symbols only: no letters, no WILD/BONUS banners, no logo). Layers are saved separately for the Studio editor."""
    os.makedirs(os.path.join(ROOT, 'store'), exist_ok=True)
    syms, lantern, hut, bonus, scene = world
    # 16:9 cover, 1920x1080: the game layout itself
    S, size = 1.5, (1920, 1080)
    bgl = compose(S, size, bg=True, fg=False, world=world).convert('RGB')
    fgl = compose(S, size, grid=PICS, lit=(0, 1, 3, 4), bg=False, logo=False, world=world)
    save_layers('kapak-16x9', bgl, fgl)
    # 3:4 tile, 1200x1600: a narrower 3x4 hut built from the same 9-sliced frame, so the whole mascot (legs included) fills the tile
    S, size = 1.5, (1200, 1600)
    W, H = size
    h34 = B.build_hut(cols=3, rows=4, bx=250, by=318)
    plate = B.bg_plate()
    k = H / plate.height
    plate = plate.resize((int(plate.width * k + 0.5), H), Image.LANCZOS)
    bgl = Image.new('RGB', size)
    bgl.paste(plate, (int(max(W - plate.width, min(0, 930 - 0.70 * plate.width))), 0))
    fgl = Image.new('RGBA', size, (0, 0, 0, 0))

    def put(actor, pose=None, o=(0, 0)):
        nonlocal fgl
        fgl = Image.alpha_composite(fgl, actor.render(pose=pose, scale=S, size=(W / S, H / S), off=o))

    put(lantern, {'flame_b': {}}, (84 - 80, 300 - 126))
    put(lantern, {'flame_b': {}}, (716 - 80, 262 - 126))
    base = B.Actor('b', (800, 1067), 'x')                      # mossy mounds hide the sharpened stake tips
    for nm, ax, ay, fl in (('m1', 78, 712, False), ('m2', 722, 676, True)):
        im = B.L('b2_orta/mound')
        base.add(nm, im, x=ax - 95, y=ay - im.height * 190 / im.width, w=190, flip=fl, z=1)
    put(base)
    put(sub(h34, lambda p: p['z'] < 10))
    fr = h34.meta['board']['floorRect']
    d = ImageDraw.Draw(fgl)
    d.rectangle([fr[0] * S, fr[1] * S, (fr[0] + fr[2]) * S, (fr[1] + fr[3]) * S], fill=B.FLOOR + (255,))
    grid = [['H1', 'H3', 'H2'], ['H5', 'X', 'H4'], ['H2', 'H1', 'H3'], ['H4', 'H5', 'H1']]
    cs = int(B.CELL * S)
    for r, row in enumerate(grid):
        for c, sid in enumerate(row):
            fgl.alpha_composite(B.rs(syms[sid].render(), cs, cs), (int((250 + c * B.CELL) * S), int((318 + r * B.CELL) * S)))
    put(sub(h34, lambda p: p['z'] >= 10))
    deco = B.Actor('d', (800, 1067), 'x')
    for nm, sp, w, ax, ay, fl in (('f1', 'fern', 250, 70, 1085, False), ('f2', 'fern', 230, 742, 1090, True), ('s1', 'shrooms3', 150, 250, 1046, False),
                                  ('s2', 'shroom1', 84, 590, 1050, False), ('l1', 'leaves', 120, 430, 1058, False)):
        im = B.L('b2_orta/' + sp)
        deco.add(nm, im, x=ax - w / 2, y=ay - im.height * w / im.width, w=w, flip=fl, z=1)
    put(deco)
    save_layers('kutucuk-3x4', bgl, fgl)


def save_layers(nm, bgl, fgl):
    full = Image.alpha_composite(bgl.convert('RGBA'), fgl).convert('RGB')
    full.save(os.path.join(ROOT, 'store', nm + '.jpg'), quality=90)
    bgl.save(os.path.join(ROOT, 'store', nm + '-katman-arkaplan.jpg'), quality=90)
    fgl.save(os.path.join(ROOT, 'store', nm + '-katman-on.png'))
    print(nm, full.size)


if __name__ == '__main__':
    world = B.build_all()
    gp = os.path.join(HERE, 'arkaplan-ayar.json')
    grade = json.load(open(gp)) if os.path.exists(gp) else None
    if len(sys.argv) > 1 and sys.argv[1] == 'store':
        store(world, grade)
    else:
        fills, med, cov = sheet_symbols(world)
        print('fill', fills, 'median', round(med, 3))
        print('coverage', cov)
        sheet_mascot(world)
        m, o, i = layout(world, grade)
        keys = ['tahta_gen', 'tahta_yuk', 'tahta_alt', 'hucre_px', 'koyu_V10_pct', 'canli_pct', 'sicak_10_50_pay', 'en_buyuk_ton_pay', 'ton_kutusu_5pct', 'zemin_V', 'tahta_V',
                'bos_siyah_tahta_disi_pct', 'alt16_bos_siyah_pct', 'zemin_ayrinti_orani', 'sembol_kaplama_pct', 'sembol_uzun_kenar_pct', 'kutle_kalinlik_hucre_pct', 'hucre_kaplama_25alti']
        print('outer', o, 'inner', i)
        print({k: m.get(k) for k in keys})
        json.dump(dict(olcum=m, dis_kutu=o, ic_kutu=i, doluluk=fills, doluluk_medyan=round(med, 3), kaplama=cov, arkaplan_ayar=grade),
                  open(os.path.join(KANIT, 'AW18-olcum.json'), 'w'), indent=1)
