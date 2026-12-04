"""Control page qa/sanat/kontrol.jpg (<= 1600 px): one 1280x720 screen assembled by code from the parts (bar area left empty),
both puppets assembled from their parts (whole figure), value plates with the painted digit atlas at game size (60 px), and every
part small. Also writes qa/sanat/ekran-1280.png (the composition alone) and qa/sanat/levha-60px.png. python kontrol.py"""
import os, glob, json, numpy as np
from PIL import Image, ImageDraw
import kukla
H = os.path.dirname(os.path.abspath(__file__)); P = os.path.join(H, '..', 'parca'); QA = os.path.join(H, '..', '..', 'qa', 'sanat')
def L(rel): return Image.open(os.path.join(P, rel)).convert('RGBA')
def sc(im, s): return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
def put(dst, im, cx, cy, s=1.0, rot=0, alpha=1.0, add=False):
    im = sc(im, s)
    if rot: im = im.rotate(-rot, expand=True, resample=Image.BICUBIC)
    if alpha < 1: a = np.asarray(im).copy(); a[..., 3] = (a[..., 3] * alpha).astype(np.uint8); im = Image.fromarray(a)
    x, y = round(cx - im.width / 2), round(cy - im.height / 2)
    if add:
        base = np.asarray(dst).astype(np.float32); a = np.asarray(im).astype(np.float32); out = base.copy()
        x0, y0 = max(0, x), max(0, y); x1, y1 = min(dst.width, x + im.width), min(dst.height, y + im.height)
        if x1 <= x0 or y1 <= y0: return
        src = a[y0 - y:y1 - y, x0 - x:x1 - x]; w = src[..., 3:4] / 255
        out[y0:y1, x0:x1, :3] = np.clip(out[y0:y1, x0:x1, :3] + src[..., :3] * w, 0, 255)
        dst.paste(Image.fromarray(out.astype(np.uint8)), (0, 0)); return
    dst.alpha_composite(im, (x, y)) if x >= 0 and y >= 0 and x + im.width <= dst.width and y + im.height <= dst.height else _clip(dst, im, x, y)
def _clip(dst, im, x, y):
    x0, y0 = max(0, -x), max(0, -y); x1, y1 = min(im.width, dst.width - x), min(im.height, dst.height - y)
    if x1 > x0 and y1 > y0: dst.alpha_composite(im.crop((x0, y0, x1, y1)), (x + x0, y + y0))

atlas = {t: (Image.open(os.path.join(P, 'rakam', 'atlas_%s.png' % t)).convert('RGBA'), json.load(open(os.path.join(P, 'rakam', 'atlas_%s.json' % t))))
         for t in ['dusuk', 'orta', 'kilpayi']}
def text(tier, s, h):
    im, js = atlas[tier]; gl = [{'x': 'x', '.': 'dot'}.get(c, c) for c in s]; fr = [js['frames'][g] for g in gl]
    k = h / js['glyphHeight']; W = sum(round(f['w'] * k) - round(6 * k) for f in fr) + round(6 * k); out = Image.new('RGBA', (W, h)); x = 0
    for f in fr:
        g = sc(im.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])), k); out.alpha_composite(g, (x, 0)); x += g.width - round(6 * k)
    return out
def plate(tier, s, h=60):
    pname = {'dusuk': 'plate_low', 'orta': 'plate_mid', 'kilpayi': 'plate_top'}[tier]
    wide = len(s) > 3
    p = L('levha/%s_%s.png' % (pname, 'w' if wide else 's')); p = sc(p, h / p.height)
    t = text(tier, s, round(h * 0.56)); maxw = p.width * (0.78 if wide else 0.72)
    if t.width > maxw: t = sc(t, maxw / t.width)
    p.alpha_composite(t, ((p.width - t.width) // 2, (p.height - t.height) // 2 + (2 if tier != 'dusuk' else 0))); return p

def screen():
    S = Image.new('RGBA', (1280, 720))
    S.alpha_composite(L('arkaplan/tent_16x9.webp').resize((1280, 720), Image.LANCZOS))
    put(S, L('arkaplan/crowd_far.png'), 640, 520, 1280 / 1536, alpha=0.55)
    put(S, L('arkaplan/crowd_near.png'), 640, 560, 1280 / 1536, alpha=0.8)
    put(S, L('isik/beam_violet.png'), 300, 300, 0.75, rot=-18, add=True, alpha=0.55)
    put(S, L('isik/beam_blue.png'), 980, 300, 0.75, rot=18, add=True, alpha=0.55)
    put(S, L('arkaplan/garland_1.png'), 640, 70, 1280 / 1530, alpha=0.95)
    # wheel: rim diameter 86% of 720, centre x 50% y 46%
    cx, cy = 640, 331; rs = 620 / 1500
    st = L('cark/plinth.png'); put(S, st, cx, 650, 1.02 * 760 / st.width)
    for side, n in [(-1, 'cark/post_l.png'), (1, 'cark/post_r.png')]:
        pst = L(n); s2 = 640 / pst.height; put(S, pst, cx + side * (310 + pst.width * s2 / 2 - 6), 650 - pst.height * s2 / 2, s2)
    put(S, L('cark/face_full.png'), cx, cy, rs)
    # assistant + hair's-breadth band, figure height 0.86 of the face diameter
    fig, (x0, y0) = kukla.a.render(pad=158); band = L('cark/kilpayi/kilpayi_band.png')
    fs = 1.0 * 2 * 614 * rs / (fig.height - 316)
    py = cy - (y0 + fig.height / 2) * fs + 6
    put(S, band, cx + (x0 + band.width / 2) * fs, py + (y0 + band.height / 2) * fs, fs)
    put(S, fig, cx + (x0 + fig.width / 2) * fs, py + (y0 + fig.height / 2) * fs, fs)
    # stuck knives + their plates (≈ 72 px knives, 60 px plates as in the game)
    kn = [('bicak/knife_stuck_l.png', cx - 150, cy - 200), ('bicak/knife_stuck_c.png', cx - 130, cy - 185), ('bicak/knife_stuck_r.png', cx + 168, cy + 40),
          ('bicak/knife_stuck_c.png', cx - 165, cy + 120), ('bicak/knife_gold_stuck.png', cx + 150, cy + 190), ('bicak/knife_stuck_r.png', cx + 62, cy - 118)]
    for f, x, y in kn:
        k = L(f); put(S, L('bicak/crack_2.png'), x, y + 20, 0.22, alpha=0.9); put(S, k, x, y, 72 / k.height)
    put(S, plate('dusuk', 'x2'), cx - 205, cy - 248); put(S, plate('orta', 'x25'), cx + 215, cy + 8)
    put(S, plate('kilpayi', 'x1000'), cx + 100, cy - 150); put(S, plate('dusuk', 'x5'), cx + 205, cy + 245)
    put(S, L('cark/rim.png'), cx, cy, rs)
    # thrower at the right: wheel hand on the rim
    tf, (tx0, ty0) = kukla.t.render(); ts = 0.37
    wf = kukla.t.parts['wheelFore']; gp = kukla.t.world('wheelFore') @ [wf['im'].width * 0.35, wf['im'].height * 0.07, 1]
    gx, gy = cx + 296, cy + 175                     # rim point (≈ 4 o'clock)
    ox, oy = gx - (gp[0] - tx0) * ts, gy - (gp[1] - ty0) * ts
    put(S, tf, ox + tf.width * ts / 2, oy + tf.height * ts / 2, ts)
    put(S, L('arkaplan/rope.png'), 110, 590, 0.42); put(S, L('arkaplan/knife_case.png'), 130, 650, 0.36)
    lg = L('logo/logo.png'); put(S, lg, 18 + 128, 14 + lg.height * 256 / lg.width / 2, 256 / lg.width)
    d = ImageDraw.Draw(S); d.rectangle([224, 634, 1056, 714], outline=(255, 255, 255, 110), width=2); d.text((560, 668), 'bar area (kit)', fill=(255, 255, 255, 160))
    return S

if __name__ == '__main__':
    scr = screen(); scr.save(os.path.join(QA, 'ekran-1280.png'))
    # plates at game size
    lv = Image.new('RGBA', (900, 240), (18, 52, 56, 255)); x = 10
    for t, s in [('dusuk', 'x2'), ('dusuk', 'x10'), ('orta', 'x25'), ('orta', 'x250'), ('kilpayi', 'x1000'), ('kilpayi', 'x1K')]:
        p = plate(t, s); lv.alpha_composite(p, (x, 20 if x < 880 else 140)); x += p.width + 8
        if x > 760: x = 10
    lv.save(os.path.join(QA, 'levha-60px.png'))
    # page
    W = 1600; page = Image.new('RGB', (W, 1600), (34, 34, 38)); d = ImageDraw.Draw(page)
    page.paste(scr.convert('RGB').resize((1066, 600), Image.LANCZOS), (0, 0)); d.text((6, 4), 'ekran 1280x720 (parcalardan kodla)', fill=(255, 255, 0))
    def fit(im, w, h):
        k = min(w / im.width, h / im.height); im = sc(im, k); bg = Image.new('RGBA', (w, h), (70, 70, 74, 255)); bg.alpha_composite(im, ((w - im.width) // 2, (h - im.height) // 2)); return bg.convert('RGB')
    page.paste(fit(Image.open(os.path.join(QA, 'asistan-kukla.png')), 260, 600), (1070, 0)); page.paste(fit(Image.open(os.path.join(QA, 'atici-kukla.png')), 266, 300), (1334, 0))
    page.paste(fit(Image.open(os.path.join(QA, 'asistan-serbest.png')), 133, 300), (1334, 300)); page.paste(fit(Image.open(os.path.join(QA, 'atici-atis.png')), 133, 300), (1467, 300))
    page.paste(lv.convert('RGB').resize((600, 160)), (0, 604))
    st = Image.open(os.path.join(H, '..', '..', 'store', 'bg-3x4.png')).convert('RGBA').resize((120, 160)); st.alpha_composite(Image.open(os.path.join(H, '..', '..', 'store', 'fg-3x4.png')).convert('RGBA').resize((120, 160)))
    page.paste(st.convert('RGB'), (604, 604))
    s16 = Image.open(os.path.join(H, '..', '..', 'store', 'bg-16x9.png')).convert('RGBA').resize((284, 160)); s16.alpha_composite(Image.open(os.path.join(H, '..', '..', 'store', 'fg-16x9.png')).convert('RGBA').resize((284, 160)))
    page.paste(s16.convert('RGB'), (728, 604))
    files = sorted(f for f in glob.glob(os.path.join(P, '**', '*.png'), recursive=True) if '\\kukla\\' not in f and '/kukla/' not in f and 'rim_raw' not in f and 'stand_full' not in f)
    files += sorted(glob.glob(os.path.join(P, 'arkaplan', '*.webp')))
    cell = 76; cols = W // cell; y = 770; x = 0
    for f in files:
        im = Image.open(f).convert('RGBA'); t = fit(im, cell - 2, cell - 14); page.paste(t, (x, y)); d.text((x + 1, y + cell - 13), os.path.basename(f)[:11], fill=(220, 220, 220))
        x += cell
        if x + cell > W: x = 0; y += cell
    page = page.crop((0, 0, W, min(1600, y + cell + 4))); page.save(os.path.join(QA, 'kontrol.jpg'), quality=84)
    print('kontrol', page.size, len(files), 'parts')
