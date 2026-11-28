# Roll Model (BG7) art build: raw sheets -> keyed, part-cut sprites -> game/assets (webp atlases) + art/parcalar.json.
#   python art/build.py cut      raw sheets -> art/cut/<sheet>/<name>.png (connected-part cutting, never straight column cuts)
#   python art/build.py game     art/cut -> game/assets/*, art/parcalar.json, store/*
#   python art/build.py all
import os, sys, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cutlib as C

ART = os.path.dirname(os.path.abspath(__file__))
RAW, CUT = os.path.join(ART, 'gen', 'raw'), os.path.join(ART, 'cut')

GRID = {
    's1': (5, 2, ['ten', 'J', 'Q', 'K', 'A', 'die_a', 'glass', 'roll', 'gem', 'nugget']),
    's2': (4, 3, ['chip', 'shades', 'rib_wild', 'sign', 'rib_bonus', 'die_b', 'cherry', 'note', 'splash', 'bulb', 'sparkle', 'coin_star']),
    'm1': (4, 3, ['torso', 'head', 'glasses', 'chain', 'medal', 'uarm', 'farm', 'hand_open', 'thigh', 'shin', 'antenna', 'midleg']),
    'm2': (5, 4, ['hand_fist', 'hand_point', 'hand_push', 'hand_gun', 'hand_shrug', 'mouth_grin', 'mouth_laugh', 'mouth_o', 'mouth_grit', 'sweat',
                  'eyes_normal', 'eyes_cool', 'eyes_wide', 'eyes_wink', 'brows', 'shell_a', 'shell_b', 'wing_a', 'wing_b', 'pebble']),
    'ballfx': (4, 3, ['ball', 'ball_gold', 'plate', 'coin_crown', 'coin_tilt', 'chip_red', 'chip_teal', 'chip_black', 'dust', 'pow', 'sparkle_y', 'ring']),
    'h1': (4, 2, ['scarab', 'wing', 'caddy', 'cactus', 'hat', 'pump', 'goldsplash', 'puff']),
    'l1': (3, 2, ['ten', 'J', 'Q', 'K', 'A', 'star']),
    'glyphs': (8, 5, list('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') + ['mul', 'plus', 'dot', 'comma']),
}
# free-layout sheets: (name, join distance, [(sprite name, x0, y0, x1, y1 as fractions of the sheet: the part's centroid lies inside)])
FREE = {
    'logo': (14, [('logo', 0, 0, .55, 1), ('title_on_a_roll', .55, 0, 1, .5), ('title_high_roller', .55, .5, 1, 1)]),
    'props': (6, [('skyline', 0, 0, 1, .42), ('cloud', 0, .42, .49, .68), ('ridge', .49, .42, 1, .68),
                  ('saguaro', 0, .68, .13, 1), ('barrel', .13, .68, .31, 1), ('shrub', .31, .68, .52, 1),
                  ('tumbleweed', .52, .68, .69, 1), ('post', .69, .68, .78, 1), ('rock', .78, .68, 1, 1)]),
    'frame': (4, [('frame', 0, 0, .7, 1), ('marquee', .7, 0, 1, .5), ('roadsign', .7, .5, 1, 1)]),
    'hero': (10, [('hero', 0, 0, .57, 1), ('milestone', .57, 0, 1, .36), ('carpet', .57, .36, 1, .63), ('roller', .57, .63, 1, 1)]),
}


def cut(only=None):
    lp = os.path.join(CUT, 'cut-log.json')
    log = json.load(open(lp)) if os.path.exists(lp) else {}
    for sh in list(GRID) + list(FREE):
        if only and sh not in only:
            continue
        im = Image.open(os.path.join(RAW, sh + '.png'))
        rgba, bg, removed = C.key(im, tol=26 if sh == 'frame' else 20, holes=True, hole_chroma=16 if sh == 'frame' else 4)
        d = os.path.join(CUT, sh); os.makedirs(d, exist_ok=True)
        if sh in GRID:
            cols, rows, names = GRID[sh]
            got = C.grid_cut(rgba, cols, rows, names)
        else:
            join, zones = FREE[sh]
            plist, lab = C.parts(rgba, join, 300)
            W, H = rgba.size; got = {}
            for nm, x0, y0, x1, y1 in zones:
                sel = [p for p in plist if x0 * W <= p['cx'] < x1 * W and y0 * H <= p['cy'] < y1 * H]
                if sel:
                    got[nm] = C.crop_parts(rgba, lab, sel)
        for nm, (sp, box) in got.items():
            sp.save(os.path.join(d, nm + '.png'))
        log[sh] = dict(bg=[int(v) for v in bg], holes=len(removed), sprites={nm: list(box) for nm, (sp, box) in got.items()})
        miss = [n for n in (GRID[sh][2] if sh in GRID else [z[0] for z in FREE[sh][1]]) if n not in got]
        print(sh, 'bg', log[sh]['bg'], 'sprites', len(got), 'holes removed', len(removed), 'missing', miss)
    json.dump(log, open(os.path.join(CUT, 'cut-log.json'), 'w'), indent=1)


if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if what in ('cut', 'all'):
        cut(sys.argv[2].split(',') if len(sys.argv) > 2 else None)
    if what in ('game', 'all'):
        import assemble
        assemble.run()
