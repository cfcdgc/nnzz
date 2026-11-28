# The three-headed hound as rigid cut-out parts (no mesh bending). Coordinates: landscape design px (1280x720 screen).
# Each part: name, src (art/cut/<page>/<file>), parent, z, s (design px per source px; a pair = separate x and y),
# piv (normalised pivot inside the part picture), at (design position of the pivot at rest), rot (degrees, clockwise), flip.
# z < 0 is BEHIND the board frame (the frame sits at z 0); z > 0 is in front of the lintel.
# A hidden joint allowance is painted on every moving part: ear roots, tongue roots, toe roots and the top of the jaw
# all continue under the piece that covers them, so nothing opens up when the part turns inside its `arc`.
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import layout as L

CUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cut')

# head: name -> (design x of the head centre, design y of the skull top, scale, collar colour)
HEADS = {
    'snarl':  dict(cx=519, top=9,  hs=0.287, reel=1),
    'chomp':  dict(cx=640, top=7,  hs=0.277, reel=2),
    'snooze': dict(cx=762, top=7,  hs=0.255, reel=3),
}
# per head, in head-picture pixels (the head cut-out is the local frame): everything that plugs onto the skull
LOCAL = {
    'snarl': dict(
        ear=dict(s=0.62, piv=(0.5, 0.56), L=(70, 78, -24), R=(382, 78, 24)),
        jaw=dict(s=0.80, piv=(0.5, 0.20), at=(226, 332)),
        tongue=dict(s=0.50, piv=(0.5, 0.10), at=(226, 342)),
        collar=dict(s=1.14, piv=(0.5, 0.25), at=(226, 368)),
        iris=0.40, lid=dict(s=0.60, sy=0.03), brow=dict(s=0.52, dy=-30),
    ),
    'chomp': dict(
        ear=dict(s=0.60, piv=(0.5, 0.56), L=(92, 84, -30), R=(418, 84, 30)),
        jaw=dict(s=0.80, piv=(0.5, 0.20), at=(256, 372)),
        tongue=dict(s=0.42, piv=(0.5, 0.08), at=(338, 446)),
        collar=dict(s=1.16, piv=(0.5, 0.25), at=(256, 400)),
        iris=0.42, lid=dict(s=0.62, sy=0.03), brow=dict(s=0.62, dy=-52),
    ),
    'snooze': dict(
        ear=dict(s=0.62, piv=(0.5, 0.60), L=(52, 96, -18), R=(382, 96, 18)),
        jaw=dict(s=0.62, piv=(0.5, 0.20), at=(217, 362)),
        tongue=dict(s=0.50, piv=(0.5, 0.10), at=(217, 400)),
        collar=dict(s=1.12, piv=(0.5, 0.25), at=(217, 452)),
        iris=0.40, lid=dict(s=0.60, sy=0.50), brow=dict(s=0.50, dy=-46),
    ),
}
PAW_X = (404, 876)


def eye_whites(head_png):
    """Centres and radii of the two blank painted eyeballs of a head cut-out (near-white, unsaturated blobs)."""
    a = np.asarray(Image.open(head_png)).astype(float)
    mx, mn = a[..., :3].max(-1), a[..., :3].min(-1)
    m = (mn > 170) & ((mx - mn) < 45) & (a[..., 3] > 200)
    m[int(a.shape[0] * 0.62):] = False
    lab, n = ndi.label(ndi.binary_opening(m, iterations=2))
    ar = ndi.sum(m, lab, range(1, n + 1))
    big = np.argsort(ar)[-2:] + 1
    out = []
    for b in big:
        ys, xs = np.nonzero(lab == b)
        out.append((xs.mean(), ys.mean(), (xs.max() - xs.min() + 1) / 2, (ys.max() - ys.min() + 1) / 2))
    return sorted(out)


def parts():
    P = []

    def add(name, src, parent, z, s, piv, at, rot=0, flip=False, sx=1, sy=1, **kw):
        P.append(dict(name=name, src=src, parent=parent, z=z, s=s, piv=piv, at=(round(at[0], 2), round(at[1], 2)), rot=rot, flip=flip, sx=sx, sy=sy, **kw))

    add('body', 'm3/body', None, -20, (0.44, 0.40), (0.5, 1.0), (640, 158), note='one piece; bottom edge hidden behind the lintel')
    add('tail', 'm3/tail', 'body', -30, 0.33, (0.10, 0.84), (954, 474), rot=-26, arc=[-25, 25], spring=True, note='root hidden behind the right jamb')
    for hi, (h, hd) in enumerate(HEADS.items()):
        lc, hs = LOCAL[h], hd['hs']
        head_png = os.path.join(CUT, 'm1', h + '_head.png')
        hw, hh = Image.open(head_png).size
        ox, oy = hd['cx'] - hw * hs / 2, hd['top']
        loc = lambda x, y: (ox + x * hs, oy + y * hs)
        zb = 10 + hi * 20 if h != 'chomp' else 60                # the glutton is the nearest head
        add(h + '_neck', 'm3/neck', 'body', -10 + hi, (0.30, 0.34), (0.5, 1.0), (hd['cx'], 156),
            note='telescope neck: stretches (sy) when the head lunges into its reel; top hidden behind the head, bottom behind the lintel')
        add(h + '_head', 'm1/' + h + '_head', h + '_neck', zb + 6, hs, (0.5, 0.80), loc(hw / 2, hh * 0.80), arc=[-12, 12])
        e = lc['ear']
        add(h + '_earL', 'm2/' + h + '_earL', h + '_head', zb + 0, e['s'] * hs, e['piv'], loc(*e['L'][:2]), rot=e['L'][2], arc=[-30, 30], spring=True,
            note='long root hidden behind the skull')
        add(h + '_earR', 'm2/' + h + '_earR', h + '_head', zb + 1, e['s'] * hs, e['piv'], loc(*e['R'][:2]), rot=e['R'][2], arc=[-30, 30], spring=True,
            note='long root hidden behind the skull')
        add(h + '_collar', 'm2/' + h + '_collar', h + '_head', zb + 2, lc['collar']['s'] * hs, lc['collar']['piv'], loc(*lc['collar']['at']),
            note='only the spiked ends show beside the cheeks; covers the head/neck joint')
        add(h + '_jaw', 'm1/' + h + '_jaw', h + '_head', zb + 3, lc['jaw']['s'] * hs, lc['jaw']['piv'], loc(*lc['jaw']['at']), arc=[0, 35],
            note='hinge under the jowls; the painted mouth inside is uncovered as the jaw drops (y) and tips (rot)')
        add(h + '_tongue', 'm2/' + h + '_tongue', h + '_jaw', zb + 4, lc['tongue']['s'] * hs, lc['tongue']['piv'], loc(*lc['tongue']['at']), arc=[-25, 25], spring=True,
            note='root bar hidden behind the upper lip')
        for side, (ex, ey, rx, ry) in zip('LR', eye_whites(head_png)):
            r = (rx + ry) / 2
            add(h + '_iris' + side, 'm2/' + h + '_iris', h + '_head', zb + 7, lc['iris'] * hs * (r / 36), (0.5, 0.5), loc(ex, ey + ry * 0.12),
                range_px=round(r * hs * 0.38, 1), note='moves at most range_px from rest so it stays on the painted eyeball')
            add(h + '_lid' + side, 'm2/' + h + '_lid', h + '_head', zb + 8, lc['lid']['s'] * hs * (r / 36), (0.5, 0.06), loc(ex, ey - ry - 3), sy=lc['lid']['sy'],
                flip=(side == 'R'), note='upper eyelid: rest sy is the open eye, sy 1 is shut; grows down from the socket rim')
            b = lc['brow']
            add(h + '_brow' + side, 'm2/' + h + '_brow' + side, h + '_head', zb + 9, b['s'] * hs, (0.5, 0.5), loc(ex, ey + b['dy']), arc=[-12, 12],
                note='translate a few px and turn inside the arc only')
        add(h + '_tag', 'm2/tag', None, 90 + hi, 0.25, (0.5, 0.07), (L.TAG_X[hd['reel'] - 1], L.TAG_Y - 23), arc=[-18, 18], spring=True,
            note='blank brass disc: the multiplier numeral is drawn by code with the kit glyphs; loop tucked under the chin')
    for side, px in zip('LR', PAW_X):
        fl = side == 'R'
        add('paw' + side, 'm3/paw', 'body', 82, 0.27, (0.5, 0.12), (px, 48), flip=fl, arc=[-8, 8], note='wrist hidden against the shoulder mass; rests on the lintel corner')
        for i, dx in enumerate((-31, -11, 10, 30)):
            add('paw%s_toe%d' % (side, i + 1), 'm3/toe%d' % (i + 1), 'paw' + side, 78 + i * 0.1, 0.205, (0.5, 0.14), (px + (dx if not fl else -dx), 96 + (2 if i in (0, 3) else 0)),
                flip=fl, arc=[-14, 14], note='root hidden under the paw; drums on the lintel')
    return P
