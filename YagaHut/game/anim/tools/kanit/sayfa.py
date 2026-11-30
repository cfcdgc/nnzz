"""Builds the proof sheets from the rendered frames (QA only).
  python game/anim/tools/kanit/sayfa.py [klipler|durumlar|sahnede|all]
    klipler  : game/anim/qa/serit/<id>-win.png (kit klip-serit.js, 10 frames, cell 150) -> orkestra/kanit/AW18-klipler.jpg (row = symbol, <= 1800 px)
               and the landing strips -> orkestra/kanit/AW18-klipler-inis.jpg
    durumlar : game/anim/qa/kare/d_*.png (real size, 1020 x 720 crops)  -> orkestra/kanit/AW18-maskot-durumlar.jpg
    sahnede  : game/anim/qa/kare/s_*.png (1280 x 720)                   -> orkestra/kanit/AW18-maskot-sahnede.jpg
"""
import glob, os, re, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ANIM = os.path.normpath(os.path.join(HERE, '..', '..'))
KANIT = os.path.normpath(os.path.join(ANIM, '..', '..', '..', '..', 'orkestra', 'kanit'))
IDS = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1', 'W', 'We', 'S', 'X']


def klipler(clip='win', name='AW18-klipler.jpg'):
    rows = []
    for i in IDS:
        im = Image.open(os.path.join(ANIM, 'qa', 'serit', '%s-%s.png' % (i, clip))).convert('RGB')
        n = 10; fw = im.width // n; keep = 180; x0 = (fw - keep) // 2
        row = Image.new('RGB', (keep * n, im.height), (20, 22, 28))
        for k in range(n):
            row.paste(im.crop((k * fw + x0, 0, k * fw + x0 + keep, im.height)), (k * keep, 0))
        d = ImageDraw.Draw(row); d.rectangle([0, 14, 34, 32], fill=(0, 0, 0)); d.text((4, 17), i, fill=(255, 230, 120))
        rows.append(row)
    W = max(r.width for r in rows); H = sum(r.height for r in rows)
    sh = Image.new('RGB', (W, H), (12, 12, 16)); y = 0
    for r in rows:
        sh.paste(r, (0, y)); y += r.height
    p = os.path.join(KANIT, name); sh.save(p, quality=84); print(p, sh.size)


def durumlar():
    files = sorted(glob.glob(os.path.join(ANIM, 'qa', 'kare', 'd_*.png')))
    groups = {}
    for f in files:
        m = re.match(r'd_(\d\d-[\w]+)_(\d+)\.png', os.path.basename(f)); groups.setdefault(m.group(1), []).append((int(m.group(2)), f))
    per = 4; fw, fh = 1020, 720; lab = 26; blocks = []
    for g in sorted(groups):
        fr = sorted(groups[g]); rows = (len(fr) + per - 1) // per
        b = Image.new('RGB', (per * fw, lab + rows * fh), (32, 35, 43)); d = ImageDraw.Draw(b)
        d.text((8, 6), g.split('-', 1)[1] + '   (8 kare, gercek boy 1:1)', fill=(255, 230, 120))
        for k, (idx, f) in enumerate(fr):
            im = Image.open(f).convert('RGB'); x = (k % per) * fw; y = lab + (k // per) * fh; b.paste(im, (x, y))
            d.rectangle([x, y, x + fw - 1, y + fh - 1], outline=(70, 75, 90)); d.text((x + 6, y + 4), '#%d' % idx, fill=(230, 235, 245))
        blocks.append(b)
    H = sum(b.height for b in blocks); sh = Image.new('RGB', (per * fw, H)); y = 0
    for b in blocks:
        sh.paste(b, (0, y)); y += b.height
    p = os.path.join(KANIT, 'AW18-maskot-durumlar.jpg'); sh.save(p, quality=74); print(p, sh.size, len(blocks), 'states')


def sahnede():
    a = Image.open(os.path.join(ANIM, 'qa', 'kare', 's_idle.png')).convert('RGB')
    b = Image.open(os.path.join(ANIM, 'qa', 'kare', 's_winbig.png')).convert('RGB')
    sh = Image.new('RGB', (1280, 1440)); sh.paste(a, (0, 0)); sh.paste(b, (0, 720)); d = ImageDraw.Draw(sh)
    for y, t in ((0, 'idle t=3.4 s (weight on the right leg, left foot scratching)'), (720, 'win_big t=1.42 s (two-footed jump) + lanterns flaring')):
        d.rectangle([1280 - 420, y + 690, 1280, y + 720], fill=(0, 0, 0)); d.text((1280 - 414, y + 698), t, fill=(255, 230, 120))
    p = os.path.join(KANIT, 'AW18-maskot-sahnede.jpg'); sh.save(p, quality=86); print(p, sh.size)


if __name__ == '__main__':
    w = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if w in ('all', 'klipler'):
        klipler(); klipler('land', 'AW18-klipler-inis.jpg')
    if w in ('all', 'durumlar'):
        durumlar()
    if w in ('all', 'sahnede'):
        sahnede()
