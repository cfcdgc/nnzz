"""Jaguar Heartbreak symbols: statics (semboller_v2) + win-story parts (sembol_parca_v1) -> game/assets/art/sym.webp + sym.json
and the 'semboller' section of art/parcalar.json (written by build_maskot.py, which merges art/semboller.json).

  python art/build_sembol.py

Design unit: one cell = 74 x 74 design px. Stored texture = design px * SYM_TS.
Part placement: x, y = part centre relative to the cell centre (design px), pivot = fraction of the part box.
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import cutlib as C

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'gen', 'raw')
OUT = os.path.normpath(os.path.join(HERE, '..', 'game', 'assets', 'art'))
CELL = 74
SYM_TS = 2.4
FILL = {'10': 0.86, 'J': 0.86, 'Q': 0.86, 'K': 0.86, 'A': 0.86}      # long side / cell; others 0.88
NAMES = ['heart', 'mask', 'skull', 'plume', 'cacao', '10', 'J', 'Q', 'K', 'A', 'wild', 'bonus']
PNAMES = ['heart_l', 'heart_r', 'heart_cap', 'mask_top', 'mask_jaw',
          'skull_top', 'skull_jaw', 'skull_eyes', 'plume_back', 'plume_front',
          'cacao_body', 'cacao_lid', 'wild_disc', 'wild_head', 'wild_jaw',
          'wild_ribbon', 'bonus_rays', 'bonus_stone', 'bonus_ribbon', 'spark']

# assembly in parts-sheet px: part -> (centre x, centre y, z, pivot fraction, note). Centre (0,0) = symbol centre.
ASM = {
    'heart': [('heart_l', -86, 0, 2, (0.95, 0.9), 'cracks away to the left, rotates about the bottom tip'),
              ('heart_r', 86, 0, 2, (0.05, 0.9), 'cracks away to the right'),
              ('heart_cap', 0, -118, 3, (0.5, 0.8), 'pops up when the heart splits, falls back')],
    'mask': [('mask_jaw', 0, 150, 1, (0.5, 0.1), 'chatters: drops 6-10 px and snaps back (behind the mask)'),
             ('mask_top', 0, 0, 2, (0.5, 0.8), 'body')],
    'skull': [('skull_jaw', 0, 158, 1, (0.5, 0.1), 'laughs: jaw drops and clacks 3 times'),
              ('skull_top', 0, 0, 2, (0.5, 0.8), 'body'),
              ('skull_eyes', 0, 12, 3, (0.5, 0.5), 'red eye glow: fades in and flares on the win, additive feel')],
    'plume': [('plume_back', 0, -20, 1, (0.5, 0.95), 'fans out: scaleX 1 -> 1.25 with a whip'),
              ('plume_front', 0, 0, 2, (0.5, 0.92), 'sways about the gold band')],
    'cacao': [('cacao_body', 0, 0, 1, (0.5, 0.5), 'pod with beans'),
              ('cacao_lid', 18, -6, 2, (0.15, 0.85), 'shell lid: rest = closed over the beans; win = pops open (rotate -40 deg) and falls back')],
    'wild': [('wild_disc', 0, 0, 1, (0.5, 0.5), 'obsidian disc, turns a little / flashes'),
             ('wild_jaw', 0, 70, 2, (0.5, 0.15), 'roar: jaw drops wide'),
             ('wild_head', 0, -24, 3, (0.5, 0.7), 'roar: head lifts back'),
             ('wild_ribbon', 0, 96, 4, (0.5, 0.5), 'WILD ribbon, stays readable')],
    'bonus': [('bonus_rays', 0, -6, 1, (0.5, 0.5), 'ray ring spins slowly, fast on land/win'),
              ('bonus_stone', 0, -6, 2, (0.5, 0.5), 'sun stone face, pulses'),
              ('bonus_ribbon', 0, 92, 3, (0.5, 0.5), 'BONUS ribbon, stays readable')],
}


# per-part scale where the parts sheet drew a piece bigger than it is in the finished symbol
PSCALE = {'wild_head': 0.74, 'wild_jaw': 0.74, 'bonus_stone': 0.82}


def statics():
    a = C.rgba(os.path.join(RAW, 'semboller_v2.png'))
    sl = C.grid_slots(NAMES, 4, 3, a.shape[1], a.shape[0])
    return {n: im for n, (im, bx) in C.cut_slots(a, sl).items()}


def parts():
    a = C.rgba(os.path.join(RAW, 'sembol_parca_v1.png'))
    sl = C.grid_slots(PNAMES, 5, 4, a.shape[1], a.shape[0])
    out = {n: im for n, (im, bx) in C.cut_slots(a, sl).items()}
    return {n: (C.scale(im, PSCALE[n]) if n in PSCALE else im) for n, im in out.items()}


def socket_centres(skull):
    """centres of the two dark eye sockets of skull_top (relative to the image centre)"""
    a = np.asarray(skull).astype(np.float32)
    v = a[..., :3].max(-1)
    dark = (v < 70) & (a[..., 3] > 200)
    lab, n = ndi.label(dark)
    sz = ndi.sum(dark, lab, range(1, n + 1))
    idx = np.argsort(sz)[::-1][:2] + 1
    cs = [ndi.center_of_mass(lab == i) for i in idx]
    cs.sort(key=lambda c: c[1])
    return [(c[1] - skull.width / 2, c[0] - skull.height / 2) for c in cs], [float(np.sqrt(sz[i - 1] / np.pi)) for i in idx]


def assemble(P, items, k=1.0):
    """compose parts (in sheet px * k) -> (RGBA image, centre offset)"""
    boxes = []
    for (n, x, y, z, pv, note) in items:
        im = P[n]
        boxes.append((x * k - im.width * k / 2, y * k - im.height * k / 2, x * k + im.width * k / 2, y * k + im.height * k / 2))
    x0 = min(b[0] for b in boxes); y0 = min(b[1] for b in boxes); x1 = max(b[2] for b in boxes); y1 = max(b[3] for b in boxes)
    can = Image.new('RGBA', (int(np.ceil(x1 - x0)) + 2, int(np.ceil(y1 - y0)) + 2))
    for (n, x, y, z, pv, note), b in sorted(zip(items, boxes), key=lambda t: t[0][3]):
        im = C.scale(P[n], k)
        can.alpha_composite(im, (int(round(b[0] - x0)), int(round(b[1] - y0))))
    return can, (x0, y0, x1, y1)


def main():
    S = statics()
    P = parts()
    # skull eyes: place the glow pair on the measured sockets
    sc, rad = socket_centres(P['skull_top'])
    ex, ey = (sc[0][0] + sc[1][0]) / 2, (sc[0][1] + sc[1][1]) / 2
    gap_eyes = P['skull_eyes'].width * 0.55
    ke = (sc[1][0] - sc[0][0]) / gap_eyes
    ASM['skull'][2] = ('skull_eyes', ex, ey, 3, (0.5, 0.5), ASM['skull'][2][5])
    print('  skull sockets', [tuple(round(v) for v in c) for c in sc], 'eye pair scale', round(ke, 2))
    P['skull_eyes'] = C.scale(P['skull_eyes'], min(1.0, ke))

    tex = {}
    meta = {}
    for n in NAMES:
        st = S[n]
        fill = FILL.get(n, 0.88)
        k = fill * CELL / max(st.size)                    # sheet px -> design px
        tex[n] = C.scale(st, k * SYM_TS)
        m = dict(size=[CELL, CELL], statik=n, statikSize=[round(st.width * k, 1), round(st.height * k, 1)],
                 doluluk=round(max(st.size) * k / CELL, 3))
        a = np.asarray(st)[..., 3] > 128
        m['kaplama'] = round(float(a.sum()) * k * k / (CELL * CELL), 3)
        if n in ASM:
            can, (x0, y0, x1, y1) = assemble(P, ASM[n])
            kp = fill * CELL / max(can.size)                # parts sheet px -> design px, assembled long side = static long side
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2           # centre the assembly in the cell
            lst = []
            for (pn, x, y, z, pv, note) in ASM[n]:
                im = P[pn]
                key = pn
                tex[key] = C.scale(im, kp * SYM_TS)
                lst.append(dict(name=pn.split('_', 1)[1], tex=key, atlas='sym', size=[round(im.width * kp, 1), round(im.height * kp, 1)],
                                x=round((x - cx) * kp, 1), y=round((y - cy) * kp, 1), z=z, pivot=list(pv), note=note))
            m['parts'] = lst
            m['note'] = 'in-game actor = parts (rest pose reproduces the static); statik = paytable / rules page'
        else:
            m['parts'] = [dict(name='body', tex=n, atlas='sym', size=m['statikSize'], x=0, y=0, z=1, pivot=[0.5, 0.5],
                               note='single carved stone letter; win story in code: crouch (squash 0.9/1.1), hop + spin 360, land with overshoot')]
        meta[n] = m
    tex['spark'] = C.fit(P['spark'], 96)
    at, pos = C.pack(tex, max_w=2048)
    os.makedirs(OUT, exist_ok=True)
    at.save(os.path.join(OUT, 'sym.webp'), 'WEBP', quality=92, method=6)
    json.dump(pos, open(os.path.join(OUT, 'sym.json'), 'w'), indent=0)
    out = dict(birim='design px; one cell = 74 x 74; x,y = part centre relative to the cell centre; texScale %.1f' % SYM_TS,
               atlas='sym', semboller=meta, spark=dict(tex='spark', size=[40, 40], blend='add'))
    json.dump(out, open(os.path.join(HERE, 'semboller.json'), 'w'), indent=1)
    print('sym atlas', at.size, 'frames', len(pos))
    for n in NAMES:
        print(' ', n, meta[n]['doluluk'], meta[n]['kaplama'])


if __name__ == '__main__':
    main()
