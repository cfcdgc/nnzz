"""AW44 Tarantula Overture: the Spider Queen as a cut-out Kukla puppet (no mesh bending, rigid parts).

  python art/tools/maskot.py            -> game/assets/art/maskot/*.webp + game/assets/maskot.json + art/out/maskot-*.png previews
  python art/tools/maskot.py --onizle   -> previews only (rest, react_big peak, pluck peak) composited over the frame

Source: ONE parts sheet art/gen/raw/m1_parcalar.png (torso with ruff + puff sleeves painted on, head with long neck, abdomen,
two upper arms with elbow frills, two gloved forearms, singing mouth patch, closed-eye patch, three leg pictures).
Every piece is cut by its connected component (never a straight slice).

Units: design px of the 1280 x 720 landscape scene. The puppet's `size` box is [800, 628] centred on ORIGIN (640, 314), so with
k.boyut(800, 628) the definition is the scene itself (fit = 1).

Montage (z order; the stage inserts the proscenium frame with k.araya(frame, FRAME_Z)):
  abdomen (0) and the four pillar legs (0.5) are BEHIND the frame: the pillar legs come out from behind the side pillars and hook
  their claws on the outer edge; the abdomen rises behind her above the arch.
  near legs (2) lie across the arch beam in front of the frame; their roots are under the peplum flounce of the torso.
  collar (2.9) = the stand-up lace ruff above the bodice, behind the head; head (3) is under the bodice: the long neck
  goes into the collar ring and on under the bodice (torso).
  forearms (4) start under the lace frill of the upper arm; upper arms (4.2) start inside the hollow puff sleeves of the torso.
  torso (5) in front of all of them; slot `pendant` (6) = where the Queen Drop counter hangs on her corset (640, 112).
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(ROOT, 'art', 'gen', 'raw', 'm1_parcalar.png')
OUT = os.path.join(ROOT, 'game', 'assets', 'art', 'maskot')
ART = os.path.join(ROOT, 'game', 'assets', 'art')
PREV = os.path.join(ROOT, 'art', 'out')
ORIGIN = (640.0, 314.0)
SIZE = [800, 628]
FRAME_Z = 1.0
TEXF = 2.5                    # texture px per design px
K = 0.150                     # body scale: design px per sheet px (torso, arms)
KH = 0.170                    # head (a slightly bigger cartoon head)
COLLAR_Y = 125                # torso sheet row: above it the stand-up lace collar (behind the head), below it the bodice
KA = 0.21                     # abdomen
KL = 0.17                     # near legs
KP = 0.20                     # pillar legs

# sheet components: any point inside, the pivot (sheet px) and named joints (sheet px)
SRC = {
    'torso':   {'at': (300, 400),  'pivot': (300, 450), 'joints': {'neck': (300, 190), 'shoulderL': (130, 305), 'shoulderR': (470, 305),
                                                               'hipL': (250, 560), 'hipR': (350, 560), 'pendant': (300, 407)}},
    'head':    {'at': (772, 300),  'pivot': (772, 470), 'joints': {'eyes': (775, 285), 'mouth': (770, 338)}},
    'abdomen': {'at': (1238, 360), 'pivot': (1238, 400), 'joints': {}},
    'armUpL':  {'at': (150, 800),  'pivot': (195, 700), 'joints': {'elbow': (138, 910)}},
    'armUpR':  {'at': (540, 800),  'pivot': (500, 700), 'joints': {'elbow': (555, 910)}},
    'handOpen':  {'at': (870, 800),  'pivot': (862, 680), 'joints': {}},
    'handPluck': {'at': (1176, 800), 'pivot': (1176, 680), 'joints': {'tip': (1262, 995)}},
    'mouth':   {'at': (122, 1160), 'pivot': (122, 1160), 'joints': {}, 'feather': 0.5, 'box': (44, 1092, 202, 1230)},
    'lid':     {'at': (400, 1160), 'pivot': (405, 1165), 'joints': {}, 'feather': 0.35, 'box': (250, 1124, 562, 1206)},
    'legLong': {'at': (900, 1150), 'pivot': (640, 1168), 'joints': {'tip': (1490, 1245)}},
    'legShort': {'at': (1000, 1350), 'pivot': (752, 1470), 'joints': {'tip': (1240, 1520)}},
    'legGrip': {'at': (300, 1330), 'pivot': (178, 1330), 'joints': {'tip': (432, 1495)}},
}


def R(deg):
    t = math.radians(deg)
    return np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]])


_sheet = {}


def sheet():
    if 'a' not in _sheet:
        im = Image.open(RAW).convert('RGBA')
        a = np.asarray(im).copy()
        lab, n = nd.label(nd.binary_dilation(a[..., 3] > 30, iterations=4))
        _sheet.update(a=a, lab=lab)
    return _sheet['a'], _sheet['lab']


def cut(name):
    """-> (RGBA image of the component in sheet px, (x0, y0) of its box)."""
    a, lab = sheet()
    s = SRC[name]
    i = lab[s['at'][1], s['at'][0]]
    assert i, name + ': no component at ' + str(s['at'])
    sl = nd.find_objects(lab)[i - 1]
    y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
    if s.get('box'):
        x0, y0, x1, y1 = max(x0, s['box'][0]), max(y0, s['box'][1]), min(x1, s['box'][2]), min(y1, s['box'][3])
    keep = lab[y0:y1, x0:x1] == i
    c = a[y0:y1, x0:x1].copy()
    c[..., 3] = np.where(keep, c[..., 3], 0)
    if s.get('feather'):            # skin patches: a soft elliptical edge so they melt into the face
        h, w = c.shape[:2]
        yy, xx = np.mgrid[0:h, 0:w]
        d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
        f = np.clip((1.0 - d) / s['feather'], 0, 1)
        c[..., 3] = (c[..., 3] * f).astype(np.uint8)
    return Image.fromarray(c, 'RGBA'), (x0, y0)


def mirror(img, box0, pts):
    """Flip a cut horizontally; pts (sheet px) are mirrored inside the same box."""
    w = img.width
    x0 = box0[0]
    return img.transpose(Image.FLIP_LEFT_RIGHT), {k: (x0 + (w - 1 - (x - x0)), y) for k, (x, y) in pts.items()}


# ---------------------------------------------------------------------------------------------------------------- rig
# name: (source, mirrored, scale, parent, world pivot or None (= parent joint), world rot (deg, + clockwise), z, extra)
def rig():
    P = {}

    def add(name, src, scale, parent, wxy, rot, z, flip=False, joint=None, rows=None, **ex):
        img, b0 = cut(src)
        if rows:                      # keep only sheet rows [r0, r1) of the cut (rigid split of one painting)
            a = np.asarray(img).copy()
            yy = np.arange(a.shape[0])[:, None] + b0[1]
            a[..., 3] = np.where((yy >= rows[0]) & (yy < rows[1]), a[..., 3], 0)
            img = Image.fromarray(a, 'RGBA')
        s = SRC[src]
        pts = dict(s['joints']); pts['_pivot'] = s['pivot']
        if flip:
            img, pts = mirror(img, b0, pts)
        if wxy is None:
            par = P[parent]
            off = (np.array(par['pts'][joint], float) - np.array(par['pts']['_pivot'], float)) * par['scale']
            wxy = par['w'] + R(par['rot']) @ off
        P[name] = dict(img=img, b0=b0, pts=pts, scale=scale, parent=parent, w=np.array(wxy, float), rot=rot, z=z, src=src, ex=ex)

    torso_w = (640.0, 150 - (647 - 450) * K)                    # the peplum's lower edge at y 150 (above the first symbol row)
    add('abdomen', 'abdomen', KA, None, (602, 90), -6, 0)
    # pillar legs: roots behind the side pillars (outer edges x 312 / 968), claws hook the outer edge
    for nm, y, flip, rx in (('legPostL1', 262, True, 346), ('legPostL2', 470, True, 346), ('legPostR1', 262, False, 934), ('legPostR2', 470, False, 934)):
        add(nm, 'legGrip', KP, None, (rx, y), 0, 0.5, flip=flip)
    add('torso', 'torso', K, None, torso_w, 0, 5, rows=(COLLAR_Y, 99999))
    # the stand-up collar is the same painting above COLLAR_Y (4 px overlap under the bodice), rigid on the torso, BEHIND the head
    add('collar', 'torso', K, 'torso', torso_w, 0, 2.9, rows=(0, COLLAR_Y + 4))
    add('head', 'head', KH, 'torso', None, 0, 3, joint='neck', arc=[-14, 14])
    add('lid', 'lid', KH * 0.62, 'head', None, 0, 3.1, joint='eyes', hide=True)
    add('mouth', 'mouth', KH * 0.40, 'head', None, 0, 3.2, joint='mouth', hide=True)
    # near legs: roots under the peplum, lying across the arch beam, claws over its front
    add('legNearR1', 'legLong', KL, 'torso', None, -2, 2, joint='hipR', arc=[-14, 10])
    add('legNearR2', 'legShort', KL, 'torso', None, 4, 2.1, joint='hipR', arc=[-14, 10])
    add('legNearL1', 'legLong', KL, 'torso', None, 2, 2, flip=True, joint='hipL', arc=[-10, 14])
    add('legNearL2', 'legShort', KL, 'torso', None, -4, 2.1, flip=True, joint='hipL', arc=[-10, 14])
    # arms: her RIGHT hand (viewer's left) plucks the silk thread; her LEFT arm (viewer's right) makes the diva gesture
    add('armUpL', 'armUpL', K, 'torso', None, 34.8, 4.2, joint='shoulderL', arc=[-40, 105])
    add('handPluck', 'handPluck', K, 'armUpL', None, 79.7, 4.0, joint='elbow', arc=[-60, 45])
    add('armUpR', 'armUpR', K, 'torso', None, -30.3, 4.2, joint='shoulderR', arc=[-105, 40])
    add('handOpen', 'handOpen', K, 'armUpR', None, -150.0, 4.0, joint='elbow', arc=[-50, 95])
    return P


def skin_match(P, name, around):
    """Scale the patch's RGB so its soft rim matches the head's skin around the joint (sheet px of the head)."""
    d, h = P[name], P['head']
    a = np.asarray(d['img']).astype(float)
    rim = (a[..., 3] > 40) & (a[..., 3] < 200) & (a[..., 0] > 150) & (a[..., 1] > 110)
    ha = np.asarray(h['img']).astype(float)
    x, y = around[0] - h['b0'][0], around[1] - h['b0'][1]
    win = ha[y - 30:y + 30, x - 60:x + 60]
    skin = win[(win[..., 3] > 250) & (win[..., 0] > 150)]
    if rim.sum() < 20 or len(skin) < 20:
        return
    ratio = np.clip(skin[:, :3].mean(0) / a[rim][:, :3].mean(0), 0.85, 1.12)
    a[..., :3] = np.clip(a[..., :3] * ratio, 0, 255)
    d['img'] = Image.fromarray(a.astype(np.uint8), 'RGBA')


def solve_pillar(P):
    """Turn each pillar leg so its claw tip lands just outside the pillar's outer edge (left 312, right 968)."""
    for nm, d in P.items():
        if not nm.startswith('legPost'):
            continue
        v = (np.array(d['pts']['tip'], float) - np.array(d['pts']['_pivot'], float)) * d['scale']
        want_x = 308.0 if 'L' in nm[7] else 972.0
        best = None
        for rot in np.arange(-60, 60.5, 0.5):
            t = d['w'] + R(rot) @ v
            if t[1] < d['w'][1] + 8:          # the claw must hang below the root
                continue
            e = abs(t[0] - want_x)
            if best is None or e < best[0]:
                best = (e, rot)
        d['rot'] = float(best[1])


def kukla_parts(P):
    out = []
    for name, d in sorted(P.items(), key=lambda kv: kv[1]['z']):
        img, sc = d['img'], d['scale']
        w, h = img.size
        piv = d['pts']['_pivot']
        p = dict(name=name)
        if d['parent']:
            par = P[d['parent']]
            loc = R(-par['rot']) @ (d['w'] - par['w'])
            p.update(parent=d['parent'], x=round(float(loc[0]), 2), y=round(float(loc[1]), 2), rot=round(d['rot'] - par['rot'], 2))
        else:
            p.update(x=round(float(d['w'][0] - ORIGIN[0]), 2), y=round(float(d['w'][1] - ORIGIN[1]), 2), rot=round(d['rot'], 2))
        p.update(size=[round(w * sc, 2), round(h * sc, 2)],
                 pivot=[round((piv[0] - d['b0'][0]) / w, 4), round((piv[1] - d['b0'][1]) / h, 4)], z=d['z'], tex='maskot/' + name)
        if d['ex'].get('hide'):
            p['hide'] = True
        if d['ex'].get('arc'):
            p['arc'] = d['ex']['arc']
        out.append(p)
    # the Queen Drop counter hangs here (k.tak('pendant', sprite)); it moves with the torso
    t = P['torso']
    loc = (np.array(SRC['torso']['joints']['pendant'], float) - np.array(SRC['torso']['pivot'], float)) * K
    out.append(dict(name='pendant', parent='torso', slot=True, x=round(float(loc[0]), 2), y=round(float(loc[1]), 2), z=6))
    return out


def save_textures(P):
    os.makedirs(OUT, exist_ok=True)
    for name, d in P.items():
        img, sc = d['img'], d['scale']
        tw, th = max(1, round(img.width * sc * TEXF)), max(1, round(img.height * sc * TEXF))
        img.resize((tw, th), Image.LANCZOS).save(os.path.join(OUT, name + '.webp'), quality=92, method=6)


# ---------------------------------------------------------------------------------------------------------------- clips
BEZ = [0.32, 0, 0.25, 1.35]


def k(*pairs):
    return [list(p) for p in pairs]


def clips():
    C = {}
    # idle 4 s: breathing comes from the layer; the plucking fingers tease the thread, the diva hand sways, legs tap in turn
    tap = lambda t0, amp: k((0, 0), (t0, 0), (t0 + 0.12, amp, 'out'), (t0 + 0.3, 0, 'in'), (4.0, 0))
    C['idle'] = {'dur': 4.0, 'loop': True, 'tracks': {
        'torso': {'rot': k((0, 0), (1.0, -1.2), (3.0, 1.2), (4.0, 0))},
        'head': {'rot': k((0, 0), (1.1, 3), (2.3, -2), (3.3, 1.5), (4.0, 0))},
        'abdomen': {'sy': k((0, 1), (2.0, 1.035), (4.0, 1)), 'rot': k((0, 0), (2.0, -2), (4.0, 0))},
        'armUpL': {'rot': k((0, 0), (1.2, 4), (2.6, -2), (4.0, 0))},
        'handPluck': {'rot': k((0, 0), (0.45, 7), (0.75, 0, 'inOut'), (1.9, 5), (2.2, 0, 'inOut'), (4.0, 0))},
        'armUpR': {'rot': k((0, 0), (2.0, -5), (4.0, 0))},
        'handOpen': {'rot': k((0, 0), (1.0, 9), (2.0, 0), (3.0, 7), (4.0, 0))},
        'legNearR1': {'rot': tap(0.5, -8)}, 'legNearL2': {'rot': tap(1.0, 7)},
        'legNearR2': {'rot': tap(1.5, -7)}, 'legNearL1': {'rot': tap(2.5, 8)},
        'legPostR1': {'rot': tap(0.8, -6)}, 'legPostL2': {'rot': tap(1.8, 6)},
        'legPostL1': {'rot': tap(2.9, 6)}, 'legPostR2': {'rot': tap(3.4, -6)},
    }}
    # spin 0.6 s: draws the thread back (hand up and out), lets go with an overshoot
    C['spin'] = {'dur': 0.6, 'tracks': {
        'armUpL': {'rot': k((0, 0), (0.18, 10, 'inOut'), (0.3, 12), (0.42, -4, 'out'), (0.6, 0, 'inOut'))},
        'handPluck': {'rot': k((0, 0), (0.18, 22, 'inOut'), (0.3, 26), (0.41, -8, 'out'), (0.6, 0, 'inOut'))},
        'torso': {'rot': k((0, 0), (0.2, -1.5), (0.42, 1), (0.6, 0))},
        'head': {'rot': k((0, 0), (0.2, -4), (0.45, 2), (0.6, 0))},
    }, 'events': [[0.38, 'fx', 'release']]}
    # pluck 1.0 s (signature): leans in, draws the thread far back, snaps it like a harp string, flourish with the other hand
    C['pluck'] = {'dur': 1.0, 'tracks': {
        'torso': {'rot': k((0, 0), (0.3, -2.5, 'inOut'), (0.46, 1.5, 'out'), (0.7, -0.5), (1.0, 0, 'inOut')),
                  'y': k((0, 0), (0.3, 1.5), (0.46, -1.5, 'out'), (1.0, 0))},
        'head': {'rot': k((0, 0), (0.3, -6, 'inOut'), (0.5, 4, 'out'), (0.75, -1), (1.0, 0))},
        'armUpL': {'rot': k((0, 0), (0.32, 16, 'inOut'), (0.38, 18), (0.47, 4, BEZ), (0.62, 3), (0.8, -1), (1.0, 0))},
        'handPluck': {'rot': k((0, 0), (0.32, 30, 'inOut'), (0.38, 33), (0.46, -14, BEZ), (0.6, 5), (0.78, -2), (1.0, 0))},
        'armUpR': {'rot': k((0, 0), (0.36, 4), (0.55, -22, 'out'), (0.8, -6), (1.0, 0, 'inOut'))},
        'handOpen': {'rot': k((0, 0), (0.36, -6), (0.55, 28, 'out'), (0.8, 6), (1.0, 0, 'inOut'))},
        'legNearL1': {'rot': k((0, 0), (0.44, 0), (0.5, 9, 'out'), (0.7, 0, 'in'), (1.0, 0))},
        'legNearR1': {'rot': k((0, 0), (0.46, 0), (0.52, -9, 'out'), (0.72, 0, 'in'), (1.0, 0))},
    }, 'events': [[0.45, 'fx', 'pluck']]}
    # anticipate 0.6 s loop: leans over the board, tense trembling hand, legs raised
    C['anticipate'] = {'dur': 0.6, 'loop': True, 'tracks': {
        'torso': {'y': k((0, 2.5), (0.3, 3.5), (0.6, 2.5)), 'rot': k((0, 0.6), (0.15, -0.6), (0.3, 0.6), (0.45, -0.6), (0.6, 0.6))},
        'head': {'rot': k((0, 4), (0.15, 2.5), (0.3, 4), (0.45, 2.5), (0.6, 4))},
        'armUpL': {'rot': k((0, 8), (0.3, 10), (0.6, 8))},
        'handPluck': {'rot': k((0, 14), (0.1, 17), (0.2, 14), (0.3, 17), (0.4, 14), (0.5, 17), (0.6, 14))},
        'armUpR': {'rot': k((0, -8), (0.3, -10), (0.6, -8))},
        'handOpen': {'rot': k((0, 18), (0.3, 24), (0.6, 18))},
        'legNearR1': {'rot': k((0, -6), (0.3, -8), (0.6, -6))}, 'legNearL1': {'rot': k((0, 6), (0.3, 8), (0.6, 6))},
        'legNearR2': {'rot': k((0, -5), (0.3, -3), (0.6, -5))}, 'legNearL2': {'rot': k((0, 5), (0.3, 3), (0.6, 5))},
    }}
    # react_small 0.9 s: a gracious nod and a fan-like flutter of the open hand
    C['react_small'] = {'dur': 0.9, 'tracks': {
        'head': {'rot': k((0, 0), (0.15, -3), (0.36, 9, 'inOut'), (0.55, -2), (0.74, 1), (0.9, 0))},
        'torso': {'rot': k((0, 0), (0.18, -0.8), (0.4, 1.2), (0.9, 0, 'inOut'))},
        'armUpR': {'rot': k((0, 0), (0.18, 6), (0.44, -18, 'out'), (0.7, -4), (0.9, 0, 'inOut'))},
        'handOpen': {'rot': k((0, 0), (0.18, 10), (0.42, -24, BEZ), (0.52, -12), (0.62, -26), (0.76, -6), (0.9, 0, 'inOut'))},
    }}
    # react_big 1.6 s: crouch, both arms rise out of the puff sleeves, the high note (mouth open), settle with overshoot
    up = k((0, 0), (0.22, 4, 'inOut'), (0.52, 95, BEZ), (0.62, 90), (1.15, 92), (1.42, 3, 'inOut'), (1.6, 0))
    upR = [[t, -v] + rest for t, v, *rest in up]
    C['react_big'] = {'dur': 1.6, 'tracks': {
        'torso': {'y': k((0, 0), (0.22, 3, 'inOut'), (0.5, -4, 'out'), (1.15, -3), (1.4, 1), (1.6, 0)),
                  'sy': k((0, 1), (0.22, 0.97), (0.5, 1.03, 'out'), (1.15, 1.02), (1.4, 0.995), (1.6, 1))},
        'head': {'rot': k((0, 0), (0.22, 3), (0.5, -4, 'out'), (0.62, -2), (0.74, -4), (0.86, -2), (0.98, -4), (1.1, -2), (1.42, 1), (1.6, 0)),
                 'y': k((0, 0), (0.5, -2), (1.15, -2), (1.6, 0))},
        'armUpL': {'rot': up}, 'armUpR': {'rot': upR},
        'handPluck': {'rot': k((0, 0), (0.22, 6), (0.52, -12, BEZ), (1.15, -10), (1.42, 3), (1.6, 0))},
        'handOpen': {'rot': k((0, 0), (0.22, -6), (0.52, 82, BEZ), (1.15, 78), (1.42, -3), (1.6, 0))},
        'mouth': {'alpha': k((0, 0), (0.3, 0), (0.42, 1), (1.18, 1), (1.32, 0))},
        'legNearR1': {'rot': k((0, 0), (0.5, -10, 'out'), (1.15, -9), (1.45, 0))}, 'legNearL1': {'rot': k((0, 0), (0.5, 10, 'out'), (1.15, 9), (1.45, 0))},
        'abdomen': {'sy': k((0, 1), (0.5, 1.06, 'out'), (1.15, 1.05), (1.5, 1))},
    }, 'events': [[0.42, 'fx', 'note']], 'layers': {'blink': 0}}
    # sad 1.2 s: a shrug (shoulders up, head to the side, arms open a little), eyes shut a moment, back to the thread
    C['sad'] = {'dur': 1.2, 'tracks': {
        'torso': {'y': k((0, 0), (0.25, -3, 'out'), (0.55, -3), (0.85, 1), (1.2, 0, 'inOut'))},
        'head': {'rot': k((0, 0), (0.3, 7, 'inOut'), (0.75, 6), (1.2, 0, 'inOut'))},
        'armUpL': {'rot': k((0, 0), (0.25, 9), (0.55, 9), (0.85, -2), (1.2, 0))},
        'armUpR': {'rot': k((0, 0), (0.25, -9), (0.55, -9), (0.85, 2), (1.2, 0))},
        'handOpen': {'rot': k((0, 0), (0.3, 22), (0.75, 20), (1.2, 0, 'inOut'))},
        'lid': {'alpha': k((0, 0), (0.3, 0), (0.4, 1), (0.8, 1), (0.9, 0))},
    }, 'layers': {'blink': 0}}
    # bonus 2.0 s: arms up, a long high note, legs spread, abdomen swells
    bup = k((0, 0), (0.25, 4, 'inOut'), (0.58, 100, BEZ), (0.7, 94), (1.6, 97), (1.85, 2, 'inOut'), (2.0, 0))
    bupR = [[t, -v] + rest for t, v, *rest in bup]
    vib = k((0, 0), (0.58, -4, 'out'), *[(0.58 + 0.1 * i, -4 + (2 if i % 2 else 0)) for i in range(1, 10)], (1.85, 1), (2.0, 0))
    C['bonus'] = {'dur': 2.0, 'tracks': {
        'torso': {'y': k((0, 0), (0.25, 3, 'inOut'), (0.58, -5, 'out'), (1.6, -4), (1.85, 1), (2.0, 0)),
                  'sy': k((0, 1), (0.25, 0.97), (0.58, 1.04, 'out'), (1.6, 1.03), (1.85, 0.995), (2.0, 1))},
        'head': {'rot': vib, 'y': k((0, 0), (0.58, -2.5), (1.6, -2.5), (2.0, 0))},
        'armUpL': {'rot': bup}, 'armUpR': {'rot': bupR},
        'handPluck': {'rot': k((0, 0), (0.25, 6), (0.58, -14, BEZ), (1.6, -12), (1.85, 3), (2.0, 0))},
        'handOpen': {'rot': k((0, 0), (0.25, -6), (0.58, 86, BEZ), (1.6, 82), (1.85, -3), (2.0, 0))},
        'mouth': {'alpha': k((0, 0), (0.32, 0), (0.44, 1), (1.62, 1), (1.76, 0))},
        'legNearR1': {'rot': k((0, 0), (0.58, -12, 'out'), (1.6, -11), (1.9, 0))}, 'legNearL1': {'rot': k((0, 0), (0.58, 12, 'out'), (1.6, 11), (1.9, 0))},
        'legNearR2': {'rot': k((0, 0), (0.62, -9, 'out'), (1.6, -8), (1.92, 0))}, 'legNearL2': {'rot': k((0, 0), (0.62, 9, 'out'), (1.6, 8), (1.92, 0))},
        'legPostR1': {'rot': k((0, 0), (0.7, -6), (0.85, 0), (1.0, -6), (1.15, 0), (2.0, 0))},
        'legPostL1': {'rot': k((0, 0), (0.75, 6), (0.9, 0), (1.05, 6), (1.2, 0), (2.0, 0))},
        'abdomen': {'sy': k((0, 1), (0.58, 1.08, 'out'), (1.6, 1.06), (1.95, 1))},
    }, 'events': [[0.44, 'fx', 'note']], 'layers': {'blink': 0}}
    return C


def definition(P):
    t = P['handPluck']
    tip = (np.array(t['pts']['tip'], float) - np.array(t['pts']['_pivot'], float)) * t['scale']
    return {
        'name': 'spider_queen',
        'size': SIZE, 'base': [0, SIZE[1] / 2], 'fade': 0.14,
        'origin': list(ORIGIN), 'frameZ': FRAME_Z,
        'pluckTip': {'part': 'handPluck', 'x': round(float(tip[0]), 2), 'y': round(float(tip[1]), 2)},
        'parts': kukla_parts(P),
        'clips': clips(),
        'layers': {
            'breath': {'period': 3.8, 'parts': {'torso': {'sy': 0.014}, 'head': {'y': -0.8, 'lag': 0.12}, 'abdomen': {'sy': 0.025, 'lag': 0.3}}},
            'blink': {'every': [2.6, 5.5], 'dur': 0.16, 'double': 0.2, 'parts': {'lid': {'alpha': 1}}},
            'look': {'origin': 'head', 'range': 420, 'speed': 6, 'wander': {'every': [2.2, 4.8], 'amount': 0.7, 'hold': [0.8, 2]},
                     'parts': {'head': {'rot': 3}}},
        },
        'initial': 'idle',
        'states': {'idle': {}, 'spin': {}, 'pluck': {'priority': 1}, 'anticipate': {'loop': True, 'enter': [['fx', 'eyes_red']]},
                   'react_small': {}, 'react_big': {'priority': 2}, 'sad': {}, 'bonus': {'priority': 3}},
    }


# ---------------------------------------------------------------------------------------------------------------- preview
def world_pose(P, extra):
    """World pivot + rot per part for a pose: extra = {part: drot} (deg, relative to rest)."""
    W = {}
    for name in sorted(P, key=lambda n: 0 if not P[n]['parent'] else (1 if P[P[n]['parent']]['parent'] is None else 2)):
        d = P[name]
        if d['parent'] is None:
            W[name] = (d['w'], d['rot'] + extra.get(name, 0))
        else:
            pw, pr = W[d['parent']]
            par = P[d['parent']]
            loc = R(-par['rot']) @ (d['w'] - par['w'])
            W[name] = (pw + R(pr) @ loc, pr + (d['rot'] - par['rot']) + extra.get(name, 0))
    return W


def place(can, d, w, rot, scale_view, off, alpha=1.0):
    s = d['scale'] * scale_view
    img = d['img']
    im = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    if alpha < 1:
        a = np.asarray(im).copy(); a[..., 3] = (a[..., 3] * alpha).astype(np.uint8); im = Image.fromarray(a)
    pv = (np.array(d['pts']['_pivot'], float) - np.array(d['b0'], float)) * s
    pad = int(max(im.size) * 1.6) + 4
    big = Image.new('RGBA', (2 * pad, 2 * pad), (0, 0, 0, 0))
    big.alpha_composite(im, (int(round(pad - pv[0])), int(round(pad - pv[1]))))
    big = big.rotate(-rot, resample=Image.BICUBIC, center=(pad, pad))
    x, y = int(round((w[0] - off[0]) * scale_view - pad)), int(round((w[1] - off[1]) * scale_view - pad))
    layer = Image.new('RGBA', can.size, (0, 0, 0, 0))
    layer.paste(big, (x, y), big)
    can.alpha_composite(layer)


def preview(P, extra, out, crop=(240, 0, 1040, 640), scale_view=1.5, show=()):
    x0, y0, x1, y1 = crop
    can = Image.new('RGBA', (int((x1 - x0) * scale_view), int((y1 - y0) * scale_view)), (44, 30, 52, 255))
    bgp = os.path.join(ART, 'bg', 'far_land.webp')
    if os.path.exists(bgp):
        bg = Image.open(bgp).convert('RGBA').resize((int(1280 * scale_view), int(720 * scale_view)), Image.LANCZOS)
        can.alpha_composite(bg.crop((int(x0 * scale_view), int(y0 * scale_view), int(x0 * scale_view) + can.width, int(y0 * scale_view) + can.height)))
    lay = json.load(open(os.path.join(ROOT, 'art', 'out', 'layout.json'))) if os.path.exists(os.path.join(ROOT, 'art', 'out', 'layout.json')) else {}
    W = world_pose(P, extra)
    frame_done = False
    for name in sorted(P, key=lambda n: P[n]['z']):
        d = P[name]
        if d['z'] > FRAME_Z and not frame_done:
            fr = lay.get('frame')
            if fr:
                f = Image.open(os.path.join(ART, fr['tex'])).convert('RGBA')
                f = f.resize((int(fr['w'] * scale_view), int(fr['h'] * scale_view)), Image.LANCZOS)
                bd = lay.get('backdrop')
                if bd:
                    b = Image.open(os.path.join(ART, bd['tex'])).convert('RGBA').resize((int(bd['w'] * scale_view), int(bd['h'] * scale_view)))
                    can.alpha_composite(b, (int((bd['x'] - x0) * scale_view), int((bd['y'] - y0) * scale_view)))
                can.alpha_composite(f, (int((fr['x'] - x0) * scale_view), int((fr['y'] - y0) * scale_view)))
            frame_done = True
        if d['ex'].get('hide') and name not in show:
            continue
        place(can, d, W[name][0], W[name][1], scale_view, (x0, y0))
    can.convert('RGB').save(out, quality=90)
    print(out)


POSES = {
    'rest': {},
    'big': {'armUpL': 92, 'armUpR': -92, 'handPluck': -10, 'handOpen': 78, 'legNearR1': -9, 'legNearL1': 9},
    'pluck': {'armUpL': 18, 'handPluck': 33, 'armUpR': -22, 'handOpen': 28, 'head': -6},
    'blink': {},
}

if __name__ == '__main__':
    P = rig()
    solve_pillar(P)
    skin_match(P, 'mouth', SRC['head']['joints']['mouth'])
    skin_match(P, 'lid', SRC['head']['joints']['eyes'])
    if '--onizle' not in sys.argv:
        save_textures(P)
        d = definition(P)
        with open(os.path.join(ROOT, 'game', 'assets', 'maskot.json'), 'w') as f:
            json.dump(d, f, indent=1)
        print('maskot.json parts', len(d['parts']))
        lp = os.path.join(ROOT, 'art', 'out', 'layout.json')
        L = json.load(open(lp)) if os.path.exists(lp) else {}
        L['maskot'] = {
            'def': 'assets/maskot.json', 'x': ORIGIN[0], 'y': ORIGIN[1], 'w': SIZE[0], 'h': SIZE[1],
            'kurulum': 'k = Kukla.olustur(def, {dokular}); k.boyut(%d, %d); k.view.position.set(%d, %d) -> definition units = scene px'
                       % (SIZE[0], SIZE[1], ORIGIN[0], ORIGIN[1]),
            'cerceveZ': FRAME_Z,
            'cerceve': 'k.araya(frameSprite, %.1f); frame sprite at (layout.frame.x - %d, layout.frame.y - %d) in view space'
                       % (FRAME_Z, ORIGIN[0], ORIGIN[1]),
            'arkada': 'abdomen (z0) and the four pillar legs (z0.5) draw behind the frame; near legs, collar, head, arms, bodice in front',
            'pendant': {'slot': 'pendant', 'scene': [640, 112], 'note': 'Queen Drop counter: k.tak("pendant", obj), obj local units = part pivot'},
            'pluckTip': d.get('pluckTip'),
            'ust_y': 6, 'not': 'board group with the queen spans y 6..628; the queen torso covers the keystone (layout.frame.keystone)',
        }
        with open(lp, 'w') as f:
            json.dump(L, f, indent=1)
        with open(os.path.join(PREV, 'maskot-rig.json'), 'w') as f:
            json.dump({n: {'world': [round(float(v), 2) for v in p['w']], 'rot': round(p['rot'], 2), 'z': p['z'], 'parent': p['parent'],
                           'scale': p['scale']} for n, p in P.items()}, f, indent=1)
    for nm, ex in POSES.items():
        preview(P, ex, os.path.join(PREV, 'maskot-' + nm + '.jpg'), show=('mouth',) if nm == 'big' else (('lid',) if nm == 'blink' else ()))
        preview(P, ex, os.path.join(PREV, 'maskot-' + nm + '-yakin.jpg'), crop=(440, 0, 840, 200), scale_view=3.0, show=('mouth',) if nm == 'big' else (('lid',) if nm == 'blink' else ()))
