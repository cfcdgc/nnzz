"""BG45 Alligator Distillery: cut the generated sheets (art/gen/raw) into single trimmed sprites (art/cut/<sheet>/<name>.png).
Components are found by alpha (kes_lib.comps); a sprite keeps only its own components, so neighbours never leak in.
python art/kes.py"""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kes_lib import comps, crop, trim
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, 'gen', 'raw'); CUT = os.path.join(HERE, 'cut')

# sheet -> {name: [component ids]} (ids from comps(thr=40, grow=4, min_area=600); see art/qa-kes-etiket.jpg)
MAP = {
    'son_sembol_hikaye': {'jug': [2], 'cork': [3], 'jar': [1], 'lid': [4], 'cap': [6], 'badge': [7], 'whistle': [5],
                          'rays': [8, 9, 10, 11, 12, 13, 14, 15], 'pop1': [17], 'pop2': [19], 'fly1': [18], 'fly2': [20], 'puff': [16]},
    'son_maskot_govde': {'torso': [1], 'sleeveL': [3], 'sleeveR': [4], 'tail': [2], 'clawL': [8], 'clawR': [7], 'legL': [5], 'legR': [6]},
    'son_maskot_bas': {'head': [1], 'jaw': [3], 'jaw_laugh': [2], 'hat': [4], 'lidA': [7], 'lidB': [8], 'browA': [5], 'browB': [6]},
    'son_gosterge': {'bezel': [1], 'dial': [2], 'needle': [3], 'thermo': [4], 'bulb': [14]},
    'son_kapak_plaka': {'lid': [1], 'wheel': [2], 'plate': [4], 'bellows': [3]},
    'son_nesne': {'cypressA': [1], 'cypressB': [2], 'mossA': [3], 'mossB': [4], 'boat': [5], 'lilies': [10], 'bud': [9],
                  'frog': [8], 'firefly': [11], 'cloudA': [6], 'cloudB': [12], 'cloudC': [7]},
    'son_logo': {'logo': [1]},
    'son_imbik': {'frame': [1]},
}
# the K2 symbol sheet is a 4x3 grid of 384 px cells: cut by cell (the jar touches the whistle below it)
GRID = [['H1', 'H2', 'H3', 'H4'], ['H5', 'W', 'S', 'L1'], ['L2', 'L3', 'L4', 'L5']]

def clean(img, thr=40):
    """Threshold the alpha: drops the faint coloured halo the generator leaves around sprites."""
    a = np.array(img); al = a[:, :, 3].astype(float)
    al = np.clip((al - thr) * 255.0 / (255 - thr), 0, 255); a[:, :, 3] = al.astype(np.uint8)
    return Image.fromarray(a)

def main():
    for sheet, names in MAP.items():
        im, lab, cs = comps(os.path.join(RAW, sheet + '.png'), thr=40, grow=4, min_area=600)
        box = {c['id']: c['box'] for c in cs}
        os.makedirs(os.path.join(CUT, sheet), exist_ok=True)
        for nm, ids in names.items():
            bs = [box[i] for i in ids]
            b = (min(x[0] for x in bs), min(x[1] for x in bs), max(x[2] for x in bs), max(x[3] for x in bs))
            out = trim(clean(crop(im, lab, ids, b, pad=6)))
            out.save(os.path.join(CUT, sheet, nm + '.png')); print(sheet, nm, out.size)
    im = Image.open(os.path.join(RAW, 'sembol_v1.png')).convert('RGBA'); a = np.array(im)
    os.makedirs(os.path.join(CUT, 'sembol'), exist_ok=True)
    from scipy import ndimage as ndi
    for r, row in enumerate(GRID):
        for c, nm in enumerate(row):
            cell = a[r * 384:(r + 1) * 384, c * 384:(c + 1) * 384].copy()
            m = cell[:, :, 3] > 40; lab, n = ndi.label(ndi.binary_dilation(m, iterations=3))
            # keep the biggest component only: bits of the symbol in the row above reach into some cells
            sizes = ndi.sum(m, lab, range(1, n + 1)); keep = [int(np.argmax(sizes)) + 1]
            cell[:, :, 3] = np.where(np.isin(lab, keep), cell[:, :, 3], 0)
            out = trim(clean(Image.fromarray(cell))); out.save(os.path.join(CUT, 'sembol', nm + '.png')); print('sembol', nm, out.size)

if __name__ == '__main__':
    main()
