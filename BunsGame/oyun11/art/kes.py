"""Step 1: cut every final sheet in art/gen/raw into named, trimmed full-resolution pieces under art/cut/<sheet>/.
Pieces are alpha connected components (grouped by a 6 px dilation), so a neighbour is never sliced. Names are fixed per sheet
(component ids are deterministic for the same sheet and parameters; the script asserts the expected count)."""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from PIL import Image
from kes_lib import comps, crop, trim
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, 'gen', 'raw'); OUT = os.path.join(HERE, 'cut')

# sheet -> {name: [component ids]}  (ids from comps(grow=6), see the listing in SANAT-DURUM.md)
MAP = {
 'son_sembol_a': {'ring': [1], 'piggy': [3], 'cheese': [2], 'sack': [5], 'coin': [4], 'sparkle': [6]},
 'son_sembol_b': {'wild_badge': [2], 'crown': [3], 'hole': [1], 'lid': [4], 'eyes': [12, 13],
                  'splash': [11, 7, 8, 14, 18], 'dust': [6], 'coin_burst': [9, 5, 10, 17, 15, 16]},
 'son_maskot_govde': {'cape': [2], 'torso': [1], 'collar': [3], 'chain': [4], 'armL_up': [5], 'armL_lo': [9],
                      'armR_up': [6], 'armR_lo': [10], 'legL': [7], 'legR': [8]},
 'son_maskot_bas': {'head': [1], 'jaw': [2], 'lidL': [3], 'lidR': [4], 'earL': [7], 'earR': [5], 'browL': [9], 'browR': [8], 'jaw_laugh': [6]},
 'son_maskot_cete': {'gang1': [2], 'gang2': [1], 'gang3': [3], 'gang4': [4], 'gang5': [8], 'gang6': [5], 'gang7': [6], 'gang8': [7],
                     'knot': [10], 'tag': [9], 'tail_seg': [11], 'tail_tip': [12]},
 'son_sahne_nesne': {'lamp': [1], 'pipe': [3], 'stream': [2], 'boat': [5], 'bar': [4], 'coins': [6]},
 'son_bonus_amblem': {'em_gutter_run': [1], 'em_big_squeak': [2], 'em_rat_race': [3], 'em_sewer_court': [4], 'em_mystery_grate': [5], 'em_king_drains': [6]},
}

def numerals():
    """The numeral row of son_sembol_b: every glyph is its own component when nothing is dilated."""
    im = Image.open(os.path.join(RAW, 'son_sembol_b.png')).convert('RGBA'); a = np.array(im)
    m = a[:, :, 3] > 24; m[:780] = False
    lab, n = ndi.label(ndi.binary_dilation(m, iterations=1))
    boxes = [(sl[1].start, sl[0].start, sl[1].stop, sl[0].stop, i) for i, sl in enumerate(ndi.find_objects(lab), 1) if sl is not None]
    boxes = [b for b in boxes if (b[2] - b[0]) * (b[3] - b[1]) > 1500]; boxes.sort()
    names = ['x'] + [str(d) for d in range(10)]
    assert len(boxes) == 11, ('numerals', len(boxes), boxes)
    os.makedirs(os.path.join(OUT, 'glif'), exist_ok=True)
    for nm, (x0, y0, x1, y1, i) in zip(names, boxes):
        trim(crop(im, lab, [i], (x0, y0, x1, y1))).save(os.path.join(OUT, 'glif', nm + '.png'))
    return names

def main():
    rep = {}
    for sheet, names in MAP.items():
        im, lab, c = comps(os.path.join(RAW, sheet + '.png'))
        byid = {d['id']: d for d in c}
        want = sorted(i for v in names.values() for i in v)
        extra = {'son_sembol_b': [19, 20, 21, 22]}.get(sheet, [])  # numeral row, cut by numerals()
        assert sorted(byid) == sorted(want + extra), (sheet, sorted(byid), want)
        os.makedirs(os.path.join(OUT, sheet), exist_ok=True)
        for nm, ids in names.items():
            bx = [byid[i]['box'] for i in ids]
            box = (min(b[0] for b in bx), min(b[1] for b in bx), max(b[2] for b in bx), max(b[3] for b in bx))
            p = trim(crop(im, lab, ids, box)); p.save(os.path.join(OUT, sheet, nm + '.png'))
            rep[sheet + '/' + nm] = dict(src=box, size=p.size, edge=bool(box[0] <= 1 or box[1] <= 1 or box[2] >= im.width - 1 or box[3] >= im.height - 1))
    rep['glif'] = numerals()
    json.dump(rep, open(os.path.join(OUT, 'kesim.json'), 'w'), indent=1)
    for k, v in rep.items():
        if isinstance(v, dict) and v['edge']: print('TOUCHES SHEET EDGE:', k, v['src'])
    print(len(rep) - 1, 'pieces +', len(rep['glif']), 'glyphs')
main()
