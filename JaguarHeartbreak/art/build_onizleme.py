"""Code-composed main screen from the final game textures (not a model frame): art/sahne-onizleme.png (base game) and
art/sahne-onizleme-gece.png (Night of the Jaguar: flat board), art/olcum-sahne.json. Suggested placements go to
art/sahne.json 'yerlesim' (the merge agent builds the live scene from them).

  python art/build_onizleme.py
"""
import json, os, random
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
import cutlib as C
import build_maskot as BM

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets', 'art'))
W, H = 1280, 720
TS = 1.5
S = json.load(open(os.path.join(HERE, 'sahne.json'), encoding='utf-8'))
SY = json.load(open(os.path.join(HERE, 'semboller.json'), encoding='utf-8'))
SYM_TS = 2.4

LAYOUT = {
    'disk': dict(center=[640, 96]),
    'logo': dict(pos=[14, 10], kalp=[262, 66]),
    'yilan_heykel': dict(pos=[-14, 470], flip=False),
    'mangal': dict(pos=[1150, 530]),
    'alev': dict(pos=[1178, 470]),
    'monstera': dict(pos=[-60, 0], flip=False, rot=0),
    'palmiye': dict(pos=[1080, -110]),
    'sarmasik': dict(pos=[880, 150]),
    'maskot': dict(pose='comelme', foot=[960, 318], scale=1.0,
                   note='rest pose: crouched on the right terrace beside column 6, front paw on the step edge; leaps along winning ways'),
}
GRID = [['K', 'skull', 'A', '10', 'heart'],
        ['mask', 'Q', 'J', 'bonus', 'K', 'cacao'],
        ['A', 'heart', '10', 'wild', 'Q', 'mask', 'J'],
        ['J', 'plume', 'skull', 'K', 'A', 'Q', 'heart'],
        ['10', 'K', 'mask', 'Q', 'cacao', 'A'],
        ['Q', 'plume', 'J', 'heart', '10']]
GRID7 = [['A', 'K', 'skull', 'A', '10', 'heart', 'Q'], ['J', 'mask', 'Q', 'J', 'bonus', 'K', 'cacao'],
         ['A', 'heart', '10', 'wild', 'Q', 'mask', 'J'], ['J', 'plume', 'skull', 'K', 'A', 'Q', 'heart'],
         ['K', '10', 'K', 'mask', 'Q', 'cacao', 'A'], ['10', 'Q', 'plume', 'J', 'heart', '10', 'K']]


def tex(rel, ts=TS):
    im = Image.open(os.path.join(ART, rel + '.webp')).convert('RGBA')
    return im.resize((max(1, round(im.width / ts)), max(1, round(im.height / ts))), Image.LANCZOS)


def sym_frames():
    at = Image.open(os.path.join(ART, 'sym.webp')).convert('RGBA')
    pos = json.load(open(os.path.join(ART, 'sym.json')))
    return {k: at.crop((x, y, x + w, y + h)) for k, (x, y, w, h) in pos.items()}


def symbol_actor(F, name):
    """rest pose of the symbol from its parts (what the game shows), on a 74x74 cell canvas"""
    m = SY['semboller'][name]
    can = Image.new('RGBA', (74 * 2, 74 * 2))
    for p in sorted(m['parts'], key=lambda p: p['z']):
        im = F[p['tex']]
        w, h = p['size']
        im = im.resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS)
        can.alpha_composite(im, (int(round(74 + p['x'] - w / 2)), int(round(74 + p['y'] - h / 2))))
    return can.crop((37, 37, 111, 111))


def compose(flat=False, with_mascot=True):
    scr = tex('arkaplan/uzak').convert('RGBA')
    L = LAYOUT
    # far props behind the pyramid
    d = S['disk']
    dk = tex('disk/disk_kapali')
    Dd = d['design_diameter']
    dk = dk.resize((Dd, Dd), Image.LANCZOS)
    cx, cy = d['center']
    scr.alpha_composite(dk, (int(cx - Dd / 2), int(cy - Dd / 2)))
    # two outer rings lit, to show the counter
    for r in d['rings'][3:]:
        im = tex(r['tex']).resize((round(r['size'][0]), round(r['size'][1])), Image.LANCZOS)
        scr.alpha_composite(im, (int(round(cx + r['offset'][0] - r['size'][0] / 2)), int(round(cy + r['offset'][1] - r['size'][1] / 2))))
    g = S['piramit']
    fr = tex('cerceve/piramit_duz' if flat else 'cerceve/piramit')
    y0 = g['y']
    scr.alpha_composite(fr, (0, int(round(y0))) if y0 >= 0 else (0, 0), (0, 0) if y0 >= 0 else (0, int(round(-y0))))
    # symbols
    F = sym_frames()
    cache = {}
    sh_layer = Image.new('RGBA', (W, H)); sy_layer = Image.new('RGBA', (W, H))
    grid = GRID7 if flat else GRID
    cells = []
    for c, col in enumerate(grid):
        for r, n in enumerate(col):
            if n not in cache:
                cache[n] = symbol_actor(F, n)
            im = cache[n]
            x = g['panel_x'][c]; y = g['panel_bottom'] - (len(col) - r) * 74
            a = im.getchannel('A').point(lambda v: v * 0.55)
            sh = Image.new('RGBA', im.size); sh.putalpha(a)
            sh_layer.alpha_composite(sh, (x + 2, y + 4)); sy_layer.alpha_composite(im, (x, y))
            cells.append((n, x, y))
    scr.alpha_composite(sh_layer.filter(ImageFilter.GaussianBlur(3)))
    scr.alpha_composite(sy_layer)
    # near props
    for n in ('yilan_heykel', 'mangal', 'alev', 'sarmasik'):
        im = tex('nesne/' + n)
        px, py = (int(v) for v in L[n]['pos'])
        scr.alpha_composite(im, (max(px, 0), max(py, 0)), (max(0, -px), max(0, -py)))
    # mascot
    if with_mascot:
        P = BM.load_parts(); R = BM.rig(P); P.pop('omuz_on_off')
        pose = BM.POSES[L['maskot']['pose']]
        im, (ox, oy) = BM.render(P, R, pose, scale=BM.DESIGN_K)
        # front foot point in sheet px -> canvas
        Wm = BM.world(R, pose)
        h_, w_ = P['bacak_on_alt'].shape[:2]
        fp = Wm['bacak_on_alt'] @ [0.35 * w_, 0.97 * h_, 1]
        fx, fy = (fp[0] - ox) * BM.DESIGN_K, (fp[1] - oy) * BM.DESIGN_K
        mx, my = int(round(L['maskot']['foot'][0] - fx)), int(round(L['maskot']['foot'][1] - fy))
        scr.alpha_composite(im, (max(mx, 0), max(my, 0)), (max(0, -mx), max(0, -my)))
        mbox = [mx, my, mx + im.width, my + im.height]
    else:
        mbox = None
    # foliage on top at the edges
    for n in ('monstera', 'palmiye'):
        im = tex('nesne/' + n)
        if n == 'monstera':
            im = im.transpose(Image.FLIP_TOP_BOTTOM).rotate(0)
        px, py = L[n]['pos']
        scr.alpha_composite(im, (max(int(px), 0), max(int(py), 0)), (max(0, -int(px)), max(0, -int(py))))
    lg = tex('logo/logo')
    scr.alpha_composite(lg, tuple(L['logo']['pos']))
    kh = tex('logo/kalp')
    scr.alpha_composite(kh, tuple(L['logo']['kalp']))
    return scr.convert('RGB'), cells, mbox


def disc_visible():
    d = S['disk']; g = S['piramit']
    fr = np.asarray(tex('cerceve/piramit'))[..., 3]
    cx, cy = d['center']; R = d['design_diameter'] / 2 * 0.787
    yy, xx = np.mgrid[-200:H, 0:W]
    disc = (xx - cx) ** 2 + (yy - cy) ** 2 <= R * R
    tot = disc.sum()
    on = disc & (yy >= 0)
    fy = (yy - int(round(g['y']))).clip(0, fr.shape[0] - 1)
    covered = fr[fy, xx.clip(0, fr.shape[1] - 1)] > 128
    vis = on & ~covered
    return round(float(vis.sum() / tot), 3)


def measure(img, cells, mbox):
    a = np.asarray(img).astype(np.float32) / 255
    hsv = np.asarray(img.convert('HSV')).astype(np.float32) / 255
    h, s, v = hsv[..., 0] * 360, hsv[..., 1], hsv[..., 2]
    dark = float((v < 10 / 255 * 1.0 + 0.0392 - 0.0392).mean()) if False else float((v * 255 < 10).mean())
    vivid = float(((s > 0.5) & (v > 0.5)).mean())
    warm = float(((h >= 10) & (h <= 50) & (s > 0.25) & (v > 0.15)).mean())
    g = S['piramit']
    frame_top = 0  # disc top is off-screen
    return dict(koyu_V10=round(dark, 4), canli=round(vivid, 4), sicak_10_50=round(warm, 4),
                tahta_cerceve_y=[max(0, round(g['y'])), round(g['y'] + g['h'])],
                tahta_cerceve_yuzde=round((g['y'] + g['h'] - max(0, 82 - 150)) / H, 3),
                makara_alani_yuzde=round(7 * 74 / H, 3), maskot_kutu=mbox,
                bar_bolgesi_V=round(float(v[int(H * 0.88):].mean()), 3),
                arka_plan_V_ust=round(float(v[:int(H * 0.3), :250].mean()), 3),
                disk_gorunen=disc_visible(),
                panel_V=round(float(v[g['panel_bottom'] - 74 * 3:g['panel_bottom'], 420:860].mean()), 3))


def serpent_shot(base):
    """Feathered Serpent rest pose on reel 4 (7 cells) over the base screen: art/sahne-onizleme-yilan.png"""
    Y = S['yilan']['parca']; g = S['piramit']
    scr = base.convert('RGBA')
    x0 = g['panel_x'][3] + 37 - Y['govde']['size'][0] / 2
    y0 = g['panel_bottom'] - Y['govde']['size'][1]
    for n in sorted(Y, key=lambda n: Y[n]['z']):
        p = Y[n]
        im = tex(p['tex']).resize((round(p['size'][0]), round(p['size'][1])), Image.LANCZOS)
        scr.alpha_composite(im, (int(round(x0 + p['x'])), int(round(y0 + p['y']))))
    scr.convert('RGB').save(os.path.join(HERE, 'sahne-onizleme-yilan.png'))


def main():
    img, cells, mbox = compose(False)
    img.save(os.path.join(HERE, 'sahne-onizleme.png'))
    serpent_shot(compose(False, with_mascot=False)[0])
    m = measure(img, cells, mbox)
    img2, _, _ = compose(True)
    img2.save(os.path.join(HERE, 'sahne-onizleme-gece.png'))
    S['yerlesim'] = LAYOUT
    json.dump(S, open(os.path.join(HERE, 'sahne.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    json.dump(m, open(os.path.join(HERE, 'olcum-sahne.json'), 'w'), indent=1)
    print(json.dumps(m))


if __name__ == '__main__':
    main()
