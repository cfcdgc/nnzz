"""Contact sheets of the 29 Nov motion pass from qa/kanit29/<once|sonra>/ (tools/kanit29.js):
     python tools/kanit29.py [--kod BG7]
-> <root>/orkestra/kanit29/<KOD>-bosta.jpg (+ a copy named -boşta.jpg), <KOD>-kazanc.jpg, <KOD>-maskot.jpg.
Each sheet: one block per version that exists (once = v1.2.1, sonra = v1.3.0), labelled."""
import os, sys, json, shutil
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'qa', 'kanit29')
KOD = sys.argv[sys.argv.index('--kod') + 1] if '--kod' in sys.argv else 'BG7'
OUT = os.path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit29')
os.makedirs(OUT, exist_ok=True)
VER = [v for v in ('once', 'sonra') if os.path.isdir(os.path.join(SRC, v))]
AD = {'once': 'v1.2.1 (once)', 'sonra': 'v1.3.0 (sonra)'}


def lab(im, t):
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 7 * len(t) + 8, 14], fill=(0, 0, 0))
    d.text((4, 1), t, fill=(255, 255, 0))
    return im


def row(ims, w, label=None):
    h = max(i.height for i in ims)
    r = Image.new('RGB', (w * len(ims), h), (30, 30, 30))
    for k, im in enumerate(ims):
        r.paste(im, (k * w, 0))
    return lab(r, label) if label else r


def stack(rows, out):
    W = max(r.width for r in rows)
    s = Image.new('RGB', (W, sum(r.height for r in rows) + 4 * len(rows)), (60, 60, 60))
    y = 0
    for r in rows:
        s.paste(r, (0, y)); y += r.height + 4
    s.save(out, quality=84)
    print(out, s.size)


def flat_check(p):
    """29 Nov: a flat (one colour) capture must never reach a sheet silently."""
    from PIL import ImageStat
    im = Image.open(p).convert('RGB')
    if sum(ImageStat.Stat(im).stddev) < 6:
        raise SystemExit('FLAT FRAME (blank capture): ' + p + ' -> run node tools/kanit29.js again')
    return im


def fit(im, w):
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


# idle strip: 8 frames, 0.5 s apart
rows = []
for v in VER:
    fr = [lab(fit(flat_check(os.path.join(SRC, v, 'bosta_%d.jpg' % i)), 240), '%.1f s' % (i * 0.5)) for i in range(8)]
    rows.append(row(fr, 240, 'IDLE ' + AD[v]))
if rows:
    f = os.path.join(OUT, KOD + '-bosta.jpg'); stack(rows, f); shutil.copyfile(f, os.path.join(OUT, KOD + '-boşta.jpg'))

# win: a letter cluster and the high-symbol cluster, cropped on their cells, 8 frames 0.14 s apart
rows = []
for v in VER:
    k = json.load(open(os.path.join(SRC, v, 'kutu.json'), encoding='utf-8'))
    g, h = k['izgara'], k['hucre']
    for sym, ad in (('L1', '10'), ('H3', 'COWBOY CACTUS')):
        cl = next(c for c in k['kumeler'] if c['sym'] == sym)
        xs = [c for c, r in cl['cells']]; ys = [r for c, r in cl['cells']]
        box = (g['x'] + (min(xs) - 0.35) * h, g['y'] + (min(ys) - 0.6) * h, g['x'] + (max(xs) + 1.35) * h, g['y'] + (max(ys) + 1.25) * h)
        box = tuple(round(b) for b in (max(0, box[0]), max(0, box[1]), min(1280, box[2]), min(720, box[3])))
        fr = [lab(fit(flat_check(os.path.join(SRC, v, 'kazanc_%d.jpg' % i)).crop(box), 220), '+%.2f s' % ((i + 1) * 0.14)) for i in range(8)]
        rows.append(row(fr, 220, 'WIN %s %s' % (ad, AD[v])))
if rows:
    stack(rows, os.path.join(OUT, KOD + '-kazanc.jpg'))

# beetle: at rest full size (1920x1080 window, crop x2) + reactions (3 frames each)
rows = []
for v in VER:
    k = json.load(open(os.path.join(SRC, v, 'kutu.json'), encoding='utf-8'))
    m = k['maskot']; px, py = m['w'] * 0.25, m['h'] * 0.3
    box = tuple(round(b) for b in (m['x'] - px, m['y'] - py, m['x'] + m['w'] + px * 3.2, m['y'] + m['h'] + py))
    big = lab(fit(flat_check(os.path.join(SRC, v, 'maskot_dinlen.jpg')).crop(box), 560), 'BEETLE AT REST, in game, crop x2 ' + AD[v])
    fr = []
    for ad, ts in (('bosta', (1000, 2000, 3000, 4000, 5000, 6000)), ('spin', (120, 300, 560)), ('kazanc', (120, 280, 560)), ('buyuk', (220, 480, 1000)), ('bonus', (240, 600, 1400))):
        for t in ts:
            p = os.path.join(SRC, v, 'maskot_%s_%d.jpg' % (ad, t))
            if os.path.exists(p):
                fr.append(lab(fit(flat_check(p).crop(box), 186), '%s %d' % (ad, t)))
    strip = [row(fr[i:i + 6], 186) for i in range(0, len(fr), 6)]
    blk = Image.new('RGB', (big.width + 6 * 186 + 8, max(big.height, sum(s.height for s in strip))), (30, 30, 30))
    blk.paste(big, (0, 0)); y = 0
    for s in strip:
        blk.paste(s, (big.width + 8, y)); y += s.height
    rows.append(blk)
# real clock (tools/maskot-gor.js): the beetle 1:1 (no scaling) at 1280x720 and 1920x1080, 0.5-3 s after opening and after two spins
G = os.path.join(SRC, 'gor', 'gor.json')
if os.path.exists(G):
    for W in (1280, 1920):
        fr = []
        for r in [r for r in json.load(open(G, encoding='utf-8')) if r['boyut'] == W]:
            k = r['kutu']; px, py = k['w'] * 0.2, k['h'] * 0.25
            box = tuple(round(b) for b in (k['x'] - px, k['y'] - py, k['x'] + k['w'] * 1.75, k['y'] + k['h'] + py))
            fr.append(lab(flat_check(os.path.join(SRC, 'gor', r['dosya'])).crop(box), r['an']))
        cw = max(f.width for f in fr)
        rows.append(row(fr, cw + 4, 'REAL CLOCK v1.3.0 %dx%d, beetle 1:1 (open +0.5/1/2/3 s, after a losing and a winning spin)' % (W, 720 if W == 1280 else 1080)))
if rows:
    stack(rows, os.path.join(OUT, KOD + '-maskot.jpg'))
