"""Cut every wave-1 sheet into named sprites -> game/assets/art/*.webp + art.json (sizes).
python art/tools/kes-hepsi.py"""
import os, sys, json
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from kes import parcalar
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
RAW = os.path.join(ROOT, 'art', 'gen', 'raw')
OUT = os.path.join(ROOT, 'game', 'assets', 'art')
os.makedirs(OUT, exist_ok=True)
# sheet: (params, {index: (name, scale)})
PLAN = {
  't2_isaret': (dict(birlestir=1, enaz=300), {**{i: ('mark-' + '1234567890'[i], .55) for i in range(10)}, 10: ('mark-yes', .6), 11: ('mark-no', .6), 12: ('mark-goodbye', .6), 13: ('mark-moon', .5), 14: ('mark-seal', .5)}),
  't3_tebesir': (dict(birlestir=1, enaz=300), None),  # handled below (digits re-split)
  'p1_planset': (dict(birlestir=3, enaz=300), {2: ('planchette', .45), 0: ('hand-granny-l', .5), 1: ('hand-granny-r', .5), 3: ('hand-twins-l', .5), 4: ('hand-twins-r', .5), 5: ('hand-polter-l', .5), 6: ('hand-polter-r', .5)}),
  'r1_ruhlar': (dict(birlestir=3, enaz=300), {0: ('spirit-granny', .5), 1: ('spirit-twins', .5), 2: ('spirit-polter', .5)}),
  'r2_cerceve': (dict(birlestir=3, enaz=300), {0: ('frame-oval', .5), 1: ('clock', .5), 2: ('pendulum', .5), 3: ('plaque', .5), 4: ('candle-a', .45), 5: ('candle-b', .45), 6: ('flame', .4)}),
  'l1_logo': (dict(birlestir=3, enaz=300), {0: ('logo', .5)}),
  'f1_efekt': (dict(birlestir=3, enaz=300), None),
  'b2_perde': (dict(birlestir=3, enaz=300), {0: ('curtain-l', .6), 1: ('curtain-r', .6)}),
  'm1_madame': (dict(birlestir=3, enaz=300), {1: ('madame-body', .55), 0: ('madame-arm', .55)}),
  'm2_bas': (dict(birlestir=3, enaz=300), {0: ('head-calm', .55), 1: ('head-trance', .55), 2: ('head-startled', .55), 3: ('head-delighted', .55)}),
}
meta = {}
def save(img, name, scale, box):
    w, h = max(1, round(img.width * scale)), max(1, round(img.height * scale))
    im = img.resize((w, h), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=86, method=6)
    meta[name] = {'w': w, 'h': h, 'src': [round(v) for v in box], 'k': scale}
for sheet, (opt, names) in PLAN.items():
    ps = parcalar(os.path.join(RAW, sheet + '.png'), **opt)
    if sheet == 't3_tebesir':
        digs = [p for p in ps if p['box'][3] > 200]
        rest = [p for p in ps if p['box'][3] <= 200]
        print(sheet, 'digits', len(digs), 'rest', len(rest))
        for d, p in zip('1234567890', digs): save(p['img'], 'chalk-' + d, .5, p['box'])
        for nm, p in zip(['chalk-dot', 'chalk-x', 'chalk-dust'], rest): save(p['img'], nm, .5, p['box'])
        continue
    if sheet == 'f1_efekt':
        # the stamps carry loose wax drops: crop fixed regions (checked against the component list) instead of components
        im = Image.open(os.path.join(RAW, sheet + '.png')).convert('RGBA')
        for n, b, s in [('stamp-red', (185, 8, 690, 490), .5), ('stamp-gold', (775, 10, 1270, 485), .5), ('mist', (95, 505, 738, 710), .5),
                        ('dust-red', (815, 515, 1085, 670), .5), ('sparkle', (1262, 507, 1420, 678), .4), ('glow', (85, 730, 342, 995), .5),
                        ('cartouche', (400, 690, 1384, 1003), .6)]:
            c = im.crop(b); bb = c.getbbox(); c = c.crop(bb); save(c, n, s, (b[0] + bb[0], b[1] + bb[1], c.width, c.height))
        continue
    for i, (n, s) in names.items():
        save(ps[i]['img'], n, s, ps[i]['box'])
# stage B fix (AI-REVIEW item 217, 4 Dec 2026): the Twins are redrawn as two ELDERLY vaudeville brothers (the first sheet drew boys);
# r3_ikizler replaces spirit-twins and the twins' hands (gloved adult hands, flipped upright: fingers up, mist below, like the others)
ps = parcalar(os.path.join(RAW, 'r3_ikizler.png'), birlestir=3, enaz=300)
ps.sort(key=lambda q: q['box'][0])
save(ps[0]['img'], 'spirit-twins', .34, ps[0]['box'])
save(ps[1]['img'].transpose(Image.FLIP_TOP_BOTTOM), 'hand-twins-l', .5, ps[1]['box'])
save(ps[2]['img'].transpose(Image.FLIP_TOP_BOTTOM), 'hand-twins-r', .5, ps[2]['box'])
# full plates
for src, name, size in [('t1_tahta', 'board', (1200, 800)), ('b1_oda', 'room', (1536, 1024))]:
    im = Image.open(os.path.join(RAW, src + '.png')).convert('RGBA')
    im = im.resize(size, Image.LANCZOS)
    if name == 'room': im.convert('RGB').save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=84, method=6)
    else: im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=88, method=6)
    meta[name] = {'w': size[0], 'h': size[1]}
json.dump(meta, open(os.path.join(OUT, 'art.json'), 'w'), indent=1)
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(len(meta), 'sprites', round(tot / 1e6, 2), 'MB')
