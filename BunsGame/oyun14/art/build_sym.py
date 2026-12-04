"""Symbols: cut the K2 symbol sheet (letters, coupe) and the part sheet (s_parca) into game/assets/art/sym/*.webp and write
art/is/sym-yer.json (every part's size and centre in symbol units: 200 = one cell, (0,0) = cell centre, +y down).
Fill: 86 % of the cell (CELL_PX 256 per cell in the textures).   python art/build_sym.py [onizle.jpg]"""
import sys, json, math; sys.path.insert(0, 'art')
from kes import *
OUT = 'game/assets/art/sym/'; import os; os.makedirs(OUT, exist_ok=True)
CP = 256; U = 200 / CP
k2 = load('semboller_k2'); labk, ok = comps(k2, 4)
sp = load('s_parca'); labs, os_ = comps(sp, 6)
def cut(src, i):
    im, lab, out = (k2, labk, ok) if src == 'k' else (sp, labs, os_)
    return take(im, lab, [out[i]['id']])[0]
# part: (texture name, source, index, fit = ('h'|'w'|'max', px), centre (px in the 256 cell), rot deg)
SPEC = {
  'T': [('10', 'k', 0, ('max', 222), (0, 0), 0)],
  'J': [('J', 'k', 1, ('max', 222), (0, 0), 0)],
  'Q': [('Q', 'k', 2, ('max', 222), (0, 0), 0)],
  'K': [('K', 'k', 3, ('max', 222), (0, 0), 0)],
  'A': [('A', 'k', 6, ('max', 222), (0, 0), 0)],
  'C': [('kadeh', 'k', 7, ('h', 214), (0, 8), 0), ('sicrama', 's', 4, ('w', 150), (0, -84), 0), ('kabarcik', 's', 0, ('w', 26), (40, -96), 0)],
  'G': [('eldiven', 's', 6, ('h', 214), (0, 0), 0), ('bilezik', 's', 7, ('w', 78), (14, -6), -42)],
  'N': [('gerdanlik', 's', 8, ('w', 214), (0, -36), 0), ('damla', 's', 9, ('h', 104), (0, 48), 0)],
  'M': [('mikrofon', 's', 10, ('h', 216), (0, 0), 0), ('fiyonk', 's', 11, ('w', 104), (2, 14), 0)],
  'W': [('wild_tuy', 's', 12, ('h', 196), (0, -22), 0), ('wild_yazi', 's', 13, ('w', 186), (0, 74), 0)],
  'S': [('spot_isik', 's', 16, ('w', 150), (-112, -46), 0), ('lamba', 's', 14, ('w', 172), (8, -36), 0), ('bonus_ayak', 's', 15, ('w', 196), (0, 62), 0)],
  'etiket': [('etiket_teal', 's', 17, ('w', 220), (0, 0), 0), ('etiket_gul', 's', 18, ('w', 220), (0, 0), 0)],
}
yer = {}
prev = Image.new('RGBA', (CP * len(SPEC), CP), (64, 60, 80, 255))
for si, (sym, parts) in enumerate(SPEC.items()):
    yer[sym] = {}
    for (name, src, idx, fit, c, rot) in parts:
        im = cut(src, idx); w, h = im.size
        k = fit[1] / (h if fit[0] == 'h' else w if fit[0] == 'w' else max(w, h))
        im = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
        im.save(OUT + name + '.webp', quality=92, method=6)
        yer[sym][name] = {'size': [round(im.width * U, 1), round(im.height * U, 1)], 'c': [round(c[0] * U, 1), round(c[1] * U, 1)], 'rot': rot, 'px': list(im.size)}
        r = im.rotate(-rot, expand=True, resample=Image.BICUBIC)
        if sym != 'etiket' or name == 'etiket_teal':
            prev.alpha_composite(r, (si * CP + CP // 2 + c[0] - r.width // 2, CP // 2 + c[1] - r.height // 2))
json.dump(yer, open('art/is/sym-yer.json', 'w'), indent=1)
if len(sys.argv) > 1:
    from PIL import ImageDraw
    d = ImageDraw.Draw(prev)
    for i in range(len(SPEC)): d.rectangle([i * CP, 0, i * CP + CP - 1, CP - 1], outline=(255, 255, 255, 120))
    prev.convert('RGB').resize((prev.width // 2, prev.height // 2)).save(sys.argv[1], quality=85)
print('symbols', sum(len(v) for v in SPEC.values()), 'textures')
