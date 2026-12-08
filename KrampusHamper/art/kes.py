"""Cut the transparent part sheets into named pieces: art/cut/<sheet>/<name>.png (trimmed, neighbours never leak in).
python art/kes.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kes_lib import comps, crop, trim
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
SAYFA = {   # sheet: (grow, min area, [names in reading order; a list of indices merges components])
  'son_maskot_govde': (6, 800, ['torso', 'furL', 'furR', 'chain', 'upL', 'upR', 'handL', 'handR', 'armBell', 'handOpen', 'bell']),
  'son_maskot_bas': (0, 800, ['head', 'jaw', 'jaw_laugh', 'tongue', 'jaw_closed', 'lidL', 'lidR', 'browL', 'browR']),
  'son_cerceve': (6, 800, ['rim', 'bottom', 'wallL', 'cornerL', 'cornerR', 'wallR', 'tag', 'logo']),
  'son_adlar': (6, 800, ['ad_night', 'ad_sleigh', ('ad_long', [2, 3]), 'ad_fs', 'ad_lash']),
  'son_nesne': (6, 1500, ['lantern', 'icicles_a', 'icicles_b', 'raven_sit', 'raven_fly', 'gifts_a', 'gifts_b', 'sleigh', 'birch', 'frost_puff', 'ember', 'snowflake']),
}
for sheet, (grow, mn, names) in SAYFA.items():
    im, lab, cs = comps(os.path.join(HERE, 'gen', 'raw', sheet + '.png'), grow=grow, min_area=mn)
    cs.sort(key=lambda c: (round(c['box'][1] / 150), c['box'][0]))
    out = os.path.join(HERE, 'cut', sheet); os.makedirs(out, exist_ok=True)
    k = 0
    for nm in names:
        if isinstance(nm, tuple):
            nm, idx = nm; sel = [cs[i] for i in idx]; k = max(idx) + 1
        else:
            sel = [cs[k]]; k += 1
        box = (min(c['box'][0] for c in sel), min(c['box'][1] for c in sel), max(c['box'][2] for c in sel), max(c['box'][3] for c in sel))
        p = trim(crop(im, lab, [c['id'] for c in sel], box)); p.save(os.path.join(out, nm + '.png'))
        print(sheet, nm, p.size)
