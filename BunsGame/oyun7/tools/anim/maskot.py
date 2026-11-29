# Roll Model (BG7): the beetle puppet for kits/sahne/kukla.js (Sahne.Kukla).
#   python tools/anim/maskot.py     -> game/anim/maskot.json
# Art: art/parcalar.json (28 rigid parts + swaps, atlas "maskot"). The definition faces RIGHT (towards the ball).
# Rig decisions (agent):
#   - the torso is the body bone: its pivot sits on the near hip, the head, chain, arms, middle legs, shells and wings are its
#     children; the four leg parts stay on the root, so the body leans while the feet stay planted;
#   - swapped hands / mouths are separate parts switched with `visible` (a `tex` swap would stretch a sprite of another size);
#   - eyes live under the lenses (hide) and are faded in the moment the glasses start to lift;
#   - the ball grows from 60 to 140 px while the beetle stays 176 px: the hands only stay on the ball if the pose follows the
#     ball. Every state therefore exists for three BALL CLASSES (suffix _0 small, _1 medium, _2 large): the class only changes
#     how far the body leans over the ball and how low the arms are. `gec_1`, `gec_2` move a class up, `yenile_k` returns to 0.
import os, math
from ortak import ANIM, PARCA, keys, dump, r3

M = PARCA['maskot']
BEZ = [0.32, 0, 0.25, 1.35]
P0 = {p['name']: p for p in M['parts']}
SW = {}
for nm, lst in M['swaps'].items():
    for s in lst:
        SW[s['tex'].split('#')[1]] = s
FAR = M['far_tint']
HIP = (0.36, 0.78)                                   # torso pivot (fraction of the torso sprite) = the near hip
T0 = P0['torso']
TX = T0['x'] + (HIP[0] - T0['pivot'][0]) * T0['size'][0]
TY = T0['y'] + (HIP[1] - T0['pivot'][1]) * T0['size'][1]
BODY = ['armFarU', 'midFar', 'wingL', 'shellL', 'shellR', 'midNear', 'chain', 'head', 'armNearU']      # root parts that become children of the torso
ARC = dict(legFarU=[-35, 45], legFarL=[-45, 75], legNearU=[-35, 45], legNearL=[-45, 75], armFarU=[-150, 60], armFarL=[-60, 80],
           armNearU=[-22, 60], armNearL=[-40, 80], head=[-12, 14], antL=[-32, 32], antR=[-32, 32], chain=[-16, 16], medal=[-26, 26])
SPRING = dict(antL=dict(stiffness=95, damping=5, gain=1.25, max=30), antR=dict(stiffness=80, damping=4.6, gain=1.25, max=30),
              chain=dict(stiffness=60, damping=5, gain=0.8, max=14), medal=dict(stiffness=75, damping=3.6, gain=1.1, max=24))
DIR = dict(antL=-90, antR=-90, chain=90, medal=90)


def mk(name, **over):
    p = P0[name]
    d = dict(name=name)
    if p.get('parent'):
        d['parent'] = p['parent']
    x, y = p.get('x', 0), p.get('y', 0)
    if name in BODY:
        d['parent'] = 'torso'; x -= TX; y -= TY
    if name == 'torso':
        x, y = TX, TY
    d.update(x=r3(x), y=r3(y))
    if p.get('rot'):
        d['rot'] = p['rot']
    d.update(size=p['size'], pivot=list(HIP) if name == 'torso' else p['pivot'], z=p.get('z') or 0, tex=p['file'].split('#')[1])
    if p.get('tint'):
        d['tint'] = p['tint']
    if p.get('hide'):
        d['hide'] = True
    if p.get('aux'):
        d['aux'] = True
    if name in ARC:
        d['arc'] = ARC[name]
    if name in SPRING:
        d['spring'] = SPRING[name]; d['dir'] = DIR[name]; d['len'] = max(p['size'])
    d.update(over)
    return d


def alt(name, like, tex, far=False, **over):
    """A swap sprite: its own part on the same joint as `like`, invisible at rest."""
    s, p = SW[tex], P0[like]
    k = 0.886 if far else 1.0
    d = dict(name=name, parent=p['parent'], x=p['x'], y=p['y'], rot=p.get('rot', 0), size=[round(s['size'][0] * k), round(s['size'][1] * k)], pivot=s['pivot'], z=p['z'], tex=tex, visible=False)
    if far:
        d['tint'] = FAR
    d.update(over)
    return d


def eye(name, tex):
    s, p = SW[tex], P0['eyes']
    return dict(name=name, parent='head', x=p['x'], y=p['y'], size=s['size'], pivot=[0.5, 0.5], z=p['z'], tex=tex, hide=True)


PARTS = [mk(n) for n in ['shadow', 'legFarU', 'legFarL', 'armFarU', 'armFarL', 'handFar']]
PARTS += [alt('handFarFist', 'handFar', 'm_hand_fist', far=True), alt('handFarGun', 'handFar', 'm_hand_gun', far=True), alt('handFarShrug', 'handFar', 'm_hand_shrug', far=True)]
wb = SW['m_wing_b']
PARTS += [mk('midFar'), mk('wingL', aux=True), dict(mk('wingL', aux=True), name='wingB', tex='m_wing_b', size=[158, 173], pivot=wb['pivot']),
          mk('shellL', aux=True), mk('torso'), mk('shellR', aux=True), mk('legNearU'), mk('legNearL'), mk('midNear'), mk('antL'), mk('antR'), mk('chain'), mk('head'), mk('medal')]
PARTS += [eye('eyes', 'm_eyes_normal'), eye('eyesCool', 'm_eyes_cool'), eye('eyesWide', 'm_eyes_wide'), eye('eyesWink', 'm_eyes_wink')]
PARTS += [mk('mouth'), alt('mouthLaugh', 'mouth', 'm_mouth_laugh'), alt('mouthO', 'mouth', 'm_mouth_o'), alt('mouthGrit', 'mouth', 'm_mouth_grit')]
PARTS += [mk('glasses'), dict(name='gshine', type='shimmer', parent='glasses', over='glasses', x=0, y=0, rot=22, size=[34, 130], z=19.5),
          dict(name='pirilti', parent='head', x=38, y=-30, size=[30, 32], z=21, tex='sparkle', aux=True, hide=True, blend='add'),
          mk('browL'), mk('browR'), mk('armNearU'), mk('armNearL'), mk('handNear')]
PARTS += [alt('handNearFist', 'handNear', 'm_hand_fist'), alt('handNearPoint', 'handNear', 'm_hand_point'), alt('handNearPush', 'handNear', 'm_hand_push', rot=-60),
          alt('handNearGun', 'handNear', 'm_hand_gun'), alt('handNearShrug', 'handNear', 'm_hand_shrug'), mk('sweat')]

# ------------------------------------------------------------------------------------------------ ball classes
# what the pose adds to the painted rest pose (degrees / units); class 2 = the art pose (large ball)
BASE = [
    {('torso', 'rot'): 13, ('head', 'rot'): -7, ('armNearU', 'rot'): 13, ('armNearL', 'rot'): 12, ('armFarU', 'rot'): 15, ('armFarL', 'rot'): 10, ('chain', 'rot'): -6},
    {('torso', 'rot'): 6.5, ('head', 'rot'): -3.5, ('armNearU', 'rot'): 7, ('armNearL', 'rot'): 5, ('armFarU', 'rot'): 8, ('armFarL', 'rot'): 4, ('chain', 'rot'): -3},
    {},
]
CLASS_OF_SIZE = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2]             # ball size 1..12 -> class


def K(*a):
    return keys(*a)


def put(tr, part, ch, ks):
    tr.setdefault(part, {})[ch] = ks


def with_base(tracks, b_from, b_to=None, t0=0.0, t1=0.0):
    """Adds a class pose under a clip written against the rest pose (additive channels layer in kukla.js)."""
    out = {p: dict(c) for p, c in tracks.items()}
    b_to = b_from if b_to is None else b_to
    for key in sorted(set(b_from) | set(b_to)):
        part, ch = key
        a, b = b_from.get(key, 0), b_to.get(key, 0)
        base = [[0, a]] if a == b else [[0, a], [r3(t0), a], [r3(t1), b, 'inOut']]
        cur = out.setdefault(part, {}).get(ch)
        out[part][ch] = base if cur is None else {'layers': [cur, base]}
    return out


def swap(tr, off, on, t0, t1, dur):
    """Show `on` instead of `off` between t0 and t1 (t0 = 0 and t1 = dur: for the whole clip)."""
    a = [[0, t0 > 0]] + ([[r3(t0), False]] if t0 > 0 else []) + ([[r3(t1), True]] if t1 < dur else [])
    b = [[0, t0 <= 0]] + ([[r3(t0), True]] if t0 > 0 else []) + ([[r3(t1), False]] if t1 < dur else [])
    put(tr, off, 'visible', a); put(tr, on, 'visible', b)


def eyes_on(tr, part, t0, t1, dur):
    ks = ([[0, 0], [r3(t0), 0], [r3(t0 + 0.07), 1]] if t0 > 0 else [[0, 1]]) + ([[r3(t1 - 0.07), 1], [r3(t1), 0]] if t1 < dur else [[r3(dur), 1]])
    put(tr, part, 'alpha', ks)


def glasses_up(tr, t0, t1, up=-52):
    put(tr, 'glasses', 'y', K((t0, 0), (t0 + 0.2, up, BEZ), (t1 - 0.2, up + 3), (t1 - 0.05, 4, 'quadIn'), (t1 + 0.03, -2, 'out'), (t1 + 0.1, 0)))
    put(tr, 'glasses', 'rot', K((t0, 0), (t0 + 0.2, -5, 'out'), (t1 - 0.2, -4), (t1 - 0.05, 0)))
    put(tr, 'browL', 'y', K((t0, 0), (t0 + 0.2, -9, 'out'), (t1 - 0.2, -8), (t1, 0)))
    put(tr, 'browR', 'y', K((t0, 0), (t0 + 0.2, -9, 'out'), (t1 - 0.2, -8), (t1, 0)))


CLIPS, STATES = {}, {}


def per_class(name, dur, make, loop=False, state=None, events=None, build=None, layers=None, fade=None, classes=(0, 1, 2)):
    for k in classes:
        tr = {}
        ev = make(tr, k) or events or []
        c = dict(dur=dur)
        if loop:
            c['loop'] = True
        if fade is not None:
            c['fade'] = fade
        if layers:
            c['layers'] = layers
        c['tracks'] = with_base(tr, BASE[k])
        if build:
            c['build'] = build
        if ev:
            c['events'] = ev
        CLIPS['%s_%d' % (name, k)] = c
        st = dict(state or {})
        if not loop and 'next' not in st:
            st['next'] = 'bosta_%d' % k
        if loop and name != 'bosta':
            st['loop'] = True
        STATES['%s_%d' % (name, k)] = st


# ------------------------------------------------------------------------------------------------ idle: leaning on the ball
def bosta(tr, k):
    # v1.3.0 (29 Nov): the idle was too small to read at 104 px. Now: he leans over to look down at the board (0.5-2.2 s), turns
    # back to the player with raised brows (2.6-4.4), shifts his weight, nods to himself (5.6-6.4) and pats the ball twice (6.2-6.9).
    # Every move eases in and out; the springy antennae, chain and medal follow the head and torso by themselves.
    put(tr, 'head', 'rot', K((0, 0), (0.5, 0), (0.95, 6.5, 'out'), (2.1, 5.8), (2.65, -4.5, 'inOut'), (4.1, -4), (4.6, 0, 'inOut'), (5.6, 0), (5.74, 4.5, 'out'), (5.92, -1), (6.1, 3.5, 'out'), (6.36, 0), (8, 0)))
    put(tr, 'torso', 'rot', K((0, 0), (1.0, 2.4, 'inOut'), (2.2, 2.0), (3.1, -1.8, 'inOut'), (4.6, -1.5), (5.5, 1.2, 'inOut'), (6.9, 0.9), (8, 0, 'inOut')))
    put(tr, '$root', 'sy', K((0, 1), (0.9, 0.99, 'inOut'), (2.2, 0.992), (3.0, 1.006, 'inOut'), (4.4, 1.004), (5.2, 1, 'inOut'), (8, 1)))
    put(tr, 'handFar', 'rot', K((0, 0), (3.0, 0), (3.1, -11, 'out'), (3.22, 0, 'quadIn'), (3.34, -11, 'out'), (3.46, 0, 'quadIn'), (3.58, -8, 'out'), (3.72, 0, 'quadIn'), (8, 0)))
    put(tr, 'handNear', 'rot', K((0, 0), (1.0, 3), (2.0, 0), (6.2, 0), (6.5, -8, 'out'), (6.9, 0), (8, 0)))
    put(tr, 'armNearL', 'rot', K((0, 0), (2, 2), (4, 0), (6.1, -1), (6.24, -10, 'out'), (6.38, 1, 'quadIn'), (6.52, -10, 'out'), (6.66, 1, 'quadIn'), (6.9, 0), (8, 0)))
    put(tr, 'armFarL', 'rot', K((0, 0), (2.4, -2), (4.8, 1), (8, 0)))
    put(tr, 'legNearL', 'rot', K((0, 0), (4.6, 0), (4.72, -13, 'out'), (4.84, 0, 'quadIn'), (5.0, -13, 'out'), (5.12, 0, 'quadIn'), (5.28, -9, 'out'), (5.4, 0, 'quadIn'), (8, 0)))
    for b in ('browL', 'browR'):
        put(tr, b, 'y', K((0, 0), (2.5, 0), (2.75, -6, 'out'), (3.6, -5), (3.9, 0), (6.9, 0), (7.05, -5, 'out'), (7.4, -5), (7.55, 0), (8, 0)))
    return [[4.84, 'fx', 'ayak', {'part': 'legNearL'}], [5.12, 'fx', 'ayak', {'part': 'legNearL'}]]


per_class('bosta', 8.0, bosta, loop=True, build=[['shimmerSweep', dict(part='gshine', at=5.7, dur=0.5, peak=0.75)]],
          state=dict(fidgets=[dict(clip='f_gozluk', every=[4, 7]), dict(clip='f_anten'), dict(clip='f_madalya'), dict(clip='f_bak')]))
CLIPS['f_gozluk'] = dict(dur=0.7, tracks={'glasses': dict(y=K((0, 0), (0.15, -6, 'out'), (0.45, -5), (0.6, 1, 'quadIn'), (0.7, 0))), 'browL': dict(y=K((0, 0), (0.15, -4), (0.5, -3), (0.7, 0))), 'browR': dict(y=K((0, 0), (0.15, -4), (0.5, -3), (0.7, 0)))},
                         build=[['shimmerSweep', dict(part='gshine', at=0.12, dur=0.42, peak=0.85)]], events=[[0.1, 'sfx', 'bug_chirp']])
CLIPS['f_anten'] = dict(dur=0.5, tracks={'antL': dict(rot=K((0, 0), (0.08, -20, 'out'), (0.2, 8), (0.34, -3), (0.5, 0))), 'antR': dict(rot=K((0.06, 0), (0.16, 14, 'out'), (0.3, -6), (0.5, 0)))})
CLIPS['f_madalya'] = dict(dur=0.9, events=[[0.05, 'sfx', 'bug_chirp']], build=[['partSwing', dict(part='medal', at=0, dur=0.9, angle=16, swings=4, decay=0.6)]])
# v1.3.0 fidget (added on top of the idle): peeks at the board over his shades, eyes wide, then settles back
CLIPS['f_bak'] = dict(dur=1.5, tracks={
    'torso': dict(rot=K((0, 0), (0.32, 3.5, 'out'), (1.05, 3), (1.5, 0, 'inOut'))),
    'head': dict(rot=K((0, 0), (0.3, 6, 'out'), (1.05, 5.5), (1.45, 0, 'inOut'))),
    'glasses': dict(y=K((0, 0), (0.3, 10, 'out'), (1.0, 9), (1.3, -1, 'inOut'), (1.42, 0))),
    'browL': dict(y=K((0, 0), (0.3, -7, 'out'), (1.0, -6), (1.35, 0))), 'browR': dict(y=K((0, 0), (0.3, -7, 'out'), (1.0, -6), (1.35, 0))),
    'eyesWide': dict(alpha=K((0, 0), (0.22, 0), (0.3, 1), (1.0, 1), (1.12, 0))),
    'antL': dict(rot=K((0.1, 0), (0.3, 12, 'out'), (1.0, 10), (1.4, 0))), 'antR': dict(rot=K((0.1, 0), (0.3, -8, 'out'), (1.0, -7), (1.4, 0)))})


# ------------------------------------------------------------------------------------------------ spin start: straightens, snaps fingers, looks at the board
def spin(tr, k):
    put(tr, 'torso', 'rot', K((0, 0), (0.12, 2), (0.3, -5, 'out'), (0.55, -4), (0.8, 0, 'inOut')))
    put(tr, 'head', 'rot', K((0, 0), (0.12, -3), (0.32, 8, 'out'), (0.58, 7), (0.8, 0, 'inOut')))
    put(tr, 'armNearL', 'rot', K((0.08, 0), (0.2, -16, 'out'), (0.3, 6, 'quadIn'), (0.42, -3), (0.56, 0)))
    put(tr, '$root', 'sy', K((0, 1), (0.12, 0.975), (0.3, 1.02, 'out'), (0.55, 1.005), (0.8, 1)))
    swap(tr, 'handNear', 'handNearPoint', 0.1, 0.62, 0.8)
    return [[0.3, 'fx', 'parmak', {'part': 'handNearPoint'}], [0.3, 'sfx', 'bug_snap']]


per_class('spin', 0.8, spin)


# ------------------------------------------------------------------------------------------------ chain step: a symbol sticks, he braces the ball
def yakala(tr, k):
    put(tr, '$root', 'sy', K((0, 1), (0.08, 0.965, 'out'), (0.22, 1.015), (0.36, 1)))
    put(tr, '$root', 'sx', K((0, 1), (0.08, 1.02, 'out'), (0.22, 0.99), (0.36, 1)))
    put(tr, 'torso', 'rot', K((0, 0), (0.08, -3, 'out'), (0.24, 1.2), (0.42, 0)))
    for a in ('armNearL', 'armFarL'):
        put(tr, a, 'rot', K((0, 0), (0.08, 8, 'out'), (0.24, -2.5), (0.42, 0)))
    put(tr, 'head', 'rot', K((0, 0), (0.1, 4, 'out'), (0.3, -1), (0.46, 0)))
    swap(tr, 'mouth', 'mouthO', 0.02, 0.38, 0.5)


per_class('yakala', 0.5, yakala)


# ------------------------------------------------------------------------------------------------ the ball grows a size: pushed back, strains, reloads
def strain(tr, t=0.0):
    put(tr, 'torso', 'x', K((t, 0), (t + 0.12, -13, 'out'), (t + 0.5, -10), (t + 0.7, 0, 'inOut')))
    put(tr, 'torso', 'rot', K((t, 0), (t + 0.12, -7, 'out'), (t + 0.34, -5), (t + 0.56, 2.5), (t + 0.7, 0)))
    for a in ('armNearU', 'armFarU'):
        put(tr, a, 'rot', K((t, 0), (t + 0.12, -8, 'out'), (t + 0.5, -6), (t + 0.7, 0, 'inOut')))
    put(tr, 'head', 'rot', K((t, 0), (t + 0.12, 5, 'out'), (t + 0.5, 3), (t + 0.7, 0)))
    put(tr, 'legNearL', 'rot', K((t + 0.04, 0), (t + 0.16, 7, 'out'), (t + 0.56, 5), (t + 0.7, 0)))
    put(tr, 'legFarL', 'rot', K((t + 0.04, 0), (t + 0.16, -6, 'out'), (t + 0.56, -4), (t + 0.7, 0)))
    for b in ('browL', 'browR'):
        put(tr, b, 'y', K((t, 0), (t + 0.12, -5, 'out'), (t + 0.5, -4), (t + 0.7, 0)))
    put(tr, 'sweat', 'alpha', K((t + 0.1, 0), (t + 0.18, 1, 'out'), (t + 0.5, 1), (t + 0.62, 0)))
    put(tr, 'sweat', 'y', K((t + 0.1, -4), (t + 0.62, 16, 'quadIn')))


def buyu(tr, k):
    strain(tr)
    swap(tr, 'mouth', 'mouthGrit', 0.04, 0.6, 0.72)
    return [[0.06, 'sfx', 'bug_effort']]


per_class('buyu', 0.72, buyu)
for k in (1, 2):                                       # the ball crosses into the next class: same strain, the pose rises with the ball
    tr = {}
    strain(tr)
    swap(tr, 'mouth', 'mouthGrit', 0.04, 0.6, 0.8)
    CLIPS['gec_%d' % k] = dict(dur=0.8, tracks=with_base(tr, BASE[k - 1], BASE[k], 0.1, 0.5), events=[[0.06, 'sfx', 'bug_effort']])
    STATES['gec_%d' % k] = dict(next='bosta_%d' % k)


# ------------------------------------------------------------------------------------------------ end of the chain: winds up and shoves the ball to the sign
def it(tr, k):
    put(tr, 'torso', 'rot', K((0, 0), (0.2, -9, 'sine'), (0.34, 9, 'quadIn'), (0.42, 7, 'out'), (0.74, 6), (1.05, 0, 'inOut')))
    put(tr, 'torso', 'x', K((0, 0), (0.2, -6), (0.34, 7, 'quadIn'), (0.74, 5), (1.05, 0, 'inOut')))
    put(tr, 'armNearU', 'rot', K((0, 0), (0.2, 10), (0.34, -14, 'quadIn'), (0.74, -11), (1.05, 0, 'inOut')))
    put(tr, 'armNearL', 'rot', K((0, 0), (0.2, -18), (0.34, 26, 'quadIn'), (0.42, 22, 'out'), (0.62, 22), (0.74, -10, 'out'), (0.9, -6), (1.05, 0)))
    put(tr, 'armFarU', 'rot', K((0, 0), (0.2, 10), (0.34, -10, 'quadIn'), (0.74, -8), (1.05, 0, 'inOut')))
    put(tr, 'armFarL', 'rot', K((0, 0), (0.2, -16), (0.34, 24, 'quadIn'), (0.74, 20), (1.05, 0, 'inOut')))
    put(tr, 'head', 'rot', K((0, 0), (0.2, 6), (0.36, -5, 'out'), (0.74, -4), (1.05, 0)))
    put(tr, 'legNearL', 'rot', K((0.1, 0), (0.22, 9), (0.36, -8, 'out'), (0.8, -5), (1.05, 0)))
    put(tr, '$root', 'sy', K((0, 1), (0.2, 0.95), (0.36, 1.03, 'out'), (0.56, 1.0), (1.05, 1)))
    swap(tr, 'handNear', 'handNearPush', 0.14, 0.62, 1.1)
    put(tr, 'handNearFist', 'visible', [[0, False], [0.62, True], [0.96, False]])
    put(tr, 'handNear', 'visible', [[0, True], [0.14, False], [0.96, True]])
    put(tr, 'mouthGrit', 'visible', [[0, False], [0.1, True], [0.44, False]])
    put(tr, 'mouthLaugh', 'visible', [[0, False], [0.62, True], [0.96, False]])
    put(tr, 'mouth', 'visible', [[0, True], [0.1, False], [0.44, True], [0.62, False], [0.96, True]])
    return [[0.26, 'sfx', 'bug_effort'], [0.34, 'fx', 'top_git', {'not': 'contact: the scene starts the ball rolling (top: git, then don)'}], [0.62, 'fx', 'yumruk']]


per_class('it', 1.1, it)


# ------------------------------------------------------------------------------------------------ no win: shrug, palms up / kicks a pebble
def kayip(tr, k):
    put(tr, 'armNearU', 'rot', K((0, 0), (0.28, 12, 'out'), (0.9, 11), (1.2, 0, 'inOut')))
    put(tr, 'armNearL', 'rot', K((0, 0), (0.28, -14, 'out'), (0.5, -10), (0.9, -12), (1.2, 0, 'inOut')))
    put(tr, 'armFarU', 'rot', K((0, 0), (0.28, 16, 'out'), (0.9, 15), (1.2, 0, 'inOut')))
    put(tr, 'armFarL', 'rot', K((0, 0), (0.28, -18, 'out'), (0.5, -14), (0.9, -16), (1.2, 0, 'inOut')))
    put(tr, 'torso', 'sy', K((0, 1), (0.28, 1.035, 'out'), (0.5, 1.02), (0.9, 1.025), (1.06, 0.985), (1.2, 1)))
    put(tr, 'torso', 'rot', K((0, 0), (0.28, -3.5, 'out'), (0.9, -3), (1.2, 0)))
    put(tr, 'head', 'rot', K((0, 0), (0.14, 3), (0.32, -7, 'out'), (0.6, -5), (0.9, -6), (1.2, 0)))
    for b in ('browL', 'browR'):
        put(tr, b, 'y', K((0, 0), (0.28, -7, 'out'), (0.9, -6), (1.1, 0)))
    swap(tr, 'handNear', 'handNearShrug', 0.2, 0.98, 1.2)
    swap(tr, 'handFar', 'handFarShrug', 0.2, 0.98, 1.2)
    swap(tr, 'mouth', 'mouthO', 0.26, 0.92, 1.2)
    return [[0.3, 'sfx', 'bug_shrug'], [0.3, 'fx', 'top_geri', {'not': 'the ball slips back a little (top: geri)'}]]


per_class('kayip', 1.2, kayip)


def kayip_b(tr, k):
    put(tr, 'legNearU', 'rot', K((0, 0), (0.26, 10), (0.4, -22, 'out'), (0.62, 0)))
    put(tr, 'legNearL', 'rot', K((0, 0), (0.26, 26), (0.4, -36, 'out'), (0.62, 4), (0.74, 0)))
    put(tr, 'head', 'rot', K((0, 0), (0.3, 9, 'out'), (0.8, 8), (1.1, 0, 'inOut')))
    put(tr, 'torso', 'rot', K((0, 0), (0.3, 3), (0.8, 2.5), (1.1, 0)))
    put(tr, '$root', 'sy', K((0, 1), (0.26, 0.975), (0.42, 1.015, 'out'), (0.7, 1)))
    return [[0.4, 'fx', 'cakil', {'part': 'legNearL', 'x': -30, 'y': 90}], [0.4, 'sfx', 'pebble_kick']]


per_class('kayip_b', 1.1, kayip_b)


# ------------------------------------------------------------------------------------------------ reel anticipation (held): leans over the edge, peeks over the lowered shades
def bekle(tr, k):
    put(tr, 'torso', 'rot', K((0, 6), (0.15, 6.7), (0.3, 5.6), (0.45, 6.6), (0.6, 6)))
    put(tr, 'head', 'rot', K((0, 8), (0.3, 9), (0.6, 8)))
    put(tr, 'glasses', 'y', K((0, 13), (0.6, 13)))
    put(tr, 'glasses', 'rot', K((0, 5), (0.6, 5)))
    put(tr, 'antL', 'rot', K((0, 15), (0.15, 13), (0.3, 16), (0.45, 13), (0.6, 15)))
    put(tr, 'antR', 'rot', K((0, -9), (0.15, -7), (0.3, -10), (0.45, -7), (0.6, -9)))
    put(tr, 'armNearU', 'rot', K((0, 8), (0.6, 8)))
    put(tr, 'armNearL', 'rot', K((0, 22), (0.3, 26), (0.6, 22)))
    put(tr, '$root', 'sy', K((0, 0.985), (0.15, 0.99), (0.3, 0.98), (0.45, 0.99), (0.6, 0.985)))
    put(tr, 'legNearL', 'rot', K((0, 0), (0.1, -8, 'out'), (0.2, 0, 'quadIn'), (0.4, -8, 'out'), (0.5, 0, 'quadIn'), (0.6, 0)))
    for b in ('browL', 'browR'):
        put(tr, b, 'y', K((0, -8), (0.6, -8)))
    eyes_on(tr, 'eyesWide', 0, 0.6, 0.6)
    swap(tr, 'handNear', 'handNearPoint', 0, 0.6, 0.6)
    swap(tr, 'mouth', 'mouthO', 0, 0.6, 0.6)


per_class('bekle', 0.6, bekle, loop=True, fade=0.24, layers=dict(blink=0, look=0), state=dict(priority=1))


# ------------------------------------------------------------------------------------------------ small win: nod and a fist pump
def kazanc(tr, k):
    put(tr, 'head', 'rot', K((0, 0), (0.12, -4), (0.3, 8, 'out'), (0.5, -2), (0.7, 0)))
    put(tr, 'armNearL', 'rot', K((0, 0), (0.14, 12), (0.28, -28, 'out'), (0.42, -6), (0.54, -24, 'out'), (0.7, -4), (0.9, 0)))
    put(tr, 'armNearU', 'rot', K((0, 0), (0.14, 5), (0.28, -9, 'out'), (0.7, -4), (0.9, 0)))
    put(tr, '$root', 'sy', K((0, 1), (0.12, 0.94), (0.26, 1.04, 'out'), (0.44, 0.95, 'out'), (0.58, 1.015), (0.72, 1)))
    put(tr, '$root', 'sx', K((0, 1), (0.12, 1.035), (0.26, 0.975, 'out'), (0.44, 1.03, 'out'), (0.58, 0.993), (0.72, 1)))
    put(tr, '$root', 'y', K((0.12, 0), (0.28, -10, 'quadOut'), (0.44, 0, 'quadIn')))
    for b in ('browL', 'browR'):
        put(tr, b, 'y', K((0.1, 0), (0.24, -6, 'out'), (0.7, -5), (0.86, 0)))
    swap(tr, 'handNear', 'handNearFist', 0.08, 0.82, 0.95)
    swap(tr, 'mouth', 'mouthLaugh', 0.14, 0.8, 0.95)
    return [[0.28, 'fx', 'yumruk'], [0.44, 'fx', 'ayak', {'part': 'legNearL'}]]


per_class('kazanc', 0.95, kazanc)


# ------------------------------------------------------------------------------------------------ big win: the FAR arm goes up (behind the head), shades off, wide eyes, wink
def buyuk(tr, k):
    put(tr, '$root', 'y', K((0.22, 0), (0.42, -12, 'quadOut'), (0.62, 0, 'quadIn')))
    put(tr, '$root', 'sy', K((0, 1), (0.22, 0.9), (0.33, 1.07, 'quadOut'), (0.56, 1.03), (0.68, 0.92, 'out'), (0.82, 1.03), (0.96, 1)))
    put(tr, '$root', 'sx', K((0, 1), (0.22, 1.06), (0.33, 0.96, 'quadOut'), (0.56, 0.98), (0.68, 1.05, 'out'), (0.82, 0.985), (0.96, 1)))
    put(tr, 'armFarU', 'rot', K((0.08, 0), (0.22, 12), (0.52, -98, 'sine'), (1.4, -94), (1.78, 0, 'inOut')))
    put(tr, 'armFarL', 'rot', K((0.1, 0), (0.44, 24, 'out'), (1.4, 20), (1.78, 0, 'inOut')))
    put(tr, 'handFar', 'rot', K((0.5, 0), (0.65, -18), (0.8, 14), (0.95, -18), (1.1, 14), (1.25, -10), (1.4, 0)))
    put(tr, 'armNearL', 'rot', K((0.2, 0), (0.42, -26, 'out'), (0.6, -8), (0.78, -24, 'out'), (0.96, -8), (1.14, -22, 'out'), (1.4, -6), (1.72, 0)))
    put(tr, 'armNearU', 'rot', K((0.2, 0), (0.42, -10, 'out'), (1.4, -8), (1.72, 0)))
    put(tr, 'head', 'rot', K((0, 0), (0.2, 6), (0.42, -9, 'out'), (1.4, -7), (1.72, 0, 'inOut')))
    put(tr, 'torso', 'rot', K((0, 0), (0.2, 4), (0.42, -6, 'out'), (1.4, -5), (1.72, 0, 'inOut')))
    glasses_up(tr, 0.2, 1.62)
    eyes_on(tr, 'eyesWide', 0.2, 0.97, 1.9)
    eyes_on(tr, 'eyesWink', 0.9, 1.37, 1.9)
    eyes_on(tr, 'eyes', 1.3, 1.66, 1.9)
    swap(tr, 'handNear', 'handNearFist', 0.24, 1.5, 1.9)
    swap(tr, 'mouth', 'mouthLaugh', 0.26, 1.6, 1.9)
    return [[0.22, 'sfx', 'bug_effort'], [0.44, 'sfx', 'bug_cheer'], [0.44, 'fx', 'kutlama', {'part': 'handFar'}], [0.65, 'fx', 'para', {'part': 'handFar', 'adet': 6}], [0.95, 'fx', 'para', {'part': 'handFar', 'adet': 6}], [0.62, 'fx', 'kivilcim', {'part': 'glasses'}]]


per_class('buyuk', 1.9, buyuk, state=dict(priority=2), build=[['shimmerSweep', dict(part='gshine', at=0.62, dur=0.4, peak=0.9)]], layers=dict(blink=0))


# ------------------------------------------------------------------------------------------------ bonus trigger: jumps, the shell opens, wings beat, lands, finger guns
def bonus(tr, k):
    put(tr, '$root', 'y', K((0.24, 0), (0.44, -6, 'quadOut'), (0.62, -3), (0.8, -6), (0.98, -3), (1.2, 0, 'quadIn')))
    put(tr, '$root', 'sy', K((0, 1), (0.24, 0.87), (0.36, 1.08, 'quadOut'), (0.6, 1.02), (1.14, 1.05, 'quadIn'), (1.26, 0.88, 'out'), (1.42, 1.04), (1.58, 0.99), (1.72, 1)))
    put(tr, '$root', 'sx', K((0, 1), (0.24, 1.08), (0.36, 0.95, 'quadOut'), (0.6, 0.99), (1.14, 0.97, 'quadIn'), (1.26, 1.08, 'out'), (1.42, 0.975), (1.58, 1.005), (1.72, 1)))
    for s, r0 in (('shellL', 14), ('shellR', -16)):
        put(tr, s, 'alpha', K((0.3, 0), (0.37, 1), (1.14, 1), (1.22, 0)))
        put(tr, s, 'rot', K((0.3, r0), (0.46, 0, BEZ), (0.7, r0 * 0.25), (0.9, 0), (1.1, 0), (1.22, r0)))
        put(tr, s, 'sx', K((0.3, 0.72), (0.46, 1, 'out'), (1.1, 1), (1.22, 0.74)))
        put(tr, s, 'sy', K((0.3, 0.72), (0.46, 1, 'out'), (1.1, 1), (1.22, 0.74)))
    flap = [0.38 + i * 0.08 for i in range(10)]                               # 0.38 .. 1.10: wing_a / wing_b alternate every 5 frames
    put(tr, 'wingL', 'alpha', K((0.3, 0), (0.38, 1), (1.12, 1), (1.2, 0)))
    put(tr, 'wingB', 'alpha', K((0.3, 0), (0.38, 1), (1.12, 1), (1.2, 0)))
    put(tr, 'wingL', 'visible', [[0, True]] + [[r3(t), i % 2 == 0] for i, t in enumerate(flap)])
    put(tr, 'wingB', 'visible', [[0, False]] + [[r3(t), i % 2 == 1] for i, t in enumerate(flap)])
    put(tr, 'wingL', 'rot', K(*[(0.38 + i * 0.16, (-8 if i % 2 else 8)) for i in range(6)]))
    put(tr, 'armFarU', 'rot', K((0.1, 0), (0.24, 12), (0.44, -70, 'out'), (1.1, -64), (1.3, -42, 'inOut'), (1.84, -40), (2.1, 0, 'inOut')))
    put(tr, 'armFarL', 'rot', K((0.1, 0), (0.44, 18, 'out'), (1.1, 14), (1.3, 10), (1.42, 0, 'out'), (1.52, 10), (1.62, 0, 'out'), (1.72, 10), (1.84, 10), (2.1, 0)))
    put(tr, 'armNearU', 'rot', K((0.1, 0), (0.44, -16, 'out'), (1.84, -14), (2.1, 0, 'inOut')))
    put(tr, 'armNearL', 'rot', K((0.1, 0), (0.44, -18, 'out'), (1.3, -14), (1.42, -26, 'out'), (1.52, -14), (1.62, -26, 'out'), (1.72, -14), (1.84, -14), (2.1, 0)))
    put(tr, 'head', 'rot', K((0, 0), (0.24, 7), (0.44, -10, 'out'), (1.14, -8), (1.28, 6, 'out'), (1.46, -5), (1.84, -4), (2.1, 0)))
    put(tr, 'torso', 'rot', K((0, 0), (0.24, 5), (0.44, -7, 'out'), (1.14, -6), (1.28, 3, 'out'), (1.46, -4), (1.84, -3), (2.1, 0)))
    put(tr, 'legNearL', 'rot', K((0.24, 0), (0.44, 16, 'out'), (1.14, 12), (1.24, 0)))
    put(tr, 'legFarL', 'rot', K((0.24, 0), (0.44, -12, 'out'), (1.14, -9), (1.24, 0)))
    glasses_up(tr, 0.28, 1.86)
    eyes_on(tr, 'eyesWide', 0.28, 1.27, 2.1)
    eyes_on(tr, 'eyesCool', 1.2, 1.9, 2.1)
    put(tr, 'handNearGun', 'visible', [[0, False], [1.26, True], [1.98, False]])
    put(tr, 'handNear', 'visible', [[0, True], [1.26, False], [1.98, True]])
    put(tr, 'handFarGun', 'visible', [[0, False], [1.26, True], [1.98, False]])
    put(tr, 'handFar', 'visible', [[0, True], [1.26, False], [1.98, True]])
    swap(tr, 'mouth', 'mouthLaugh', 0.3, 1.9, 2.1)
    return [[0.24, 'sfx', 'bug_effort'], [0.44, 'sfx', 'bug_cheer'], [0.38, 'fx', 'kanat', {'part': 'wingL'}], [1.2, 'fx', 'toz', {'part': '$root', 'x': -60, 'y': 0, 'adet': 10}], [1.42, 'fx', 'tabanca', {'part': 'handNearGun'}], [1.62, 'fx', 'tabanca', {'part': 'handFarGun'}]]


per_class('bonus', 2.1, bonus, state=dict(priority=3), layers=dict(blink=0, look=0))


# ------------------------------------------------------------------------------------------------ bonus stances (held loops)
def gece(tr, k):                                        # Night Drive: leans back, nods and taps to the 108 BPM beat, snaps on it
    put(tr, 'torso', 'rot', K((0, -4), (0.14, -3), (0.555, -4), (0.69, -3), (1.11, -4)))
    put(tr, 'head', 'rot', K((0, -3), (0.14, 5, 'out'), (0.555, -3, 'inOut'), (0.69, 5, 'out'), (1.11, -3, 'inOut')))
    put(tr, '$root', 'sy', K((0, 1), (0.14, 0.982, 'out'), (0.4, 1.006), (0.555, 1), (0.69, 0.982, 'out'), (0.95, 1.006), (1.11, 1)))
    put(tr, 'legNearL', 'rot', K((0, 0), (0.36, -11, 'out'), (0.555, 0, 'quadIn'), (0.92, -11, 'out'), (1.11, 0, 'quadIn')))
    put(tr, 'armNearL', 'rot', K((0, -8), (0.14, 5, 'out'), (0.555, -8, 'inOut'), (0.69, 5, 'out'), (1.11, -8, 'inOut')))
    put(tr, 'handFar', 'rot', K((0, 0), (0.14, -9, 'out'), (0.555, 0), (0.69, -9, 'out'), (1.11, 0)))
    swap(tr, 'handNear', 'handNearPoint', 0, 1.11, 1.11)
    return [[0.555, 'fx', 'ayak', {'part': 'legNearL'}], [1.11, 'fx', 'ayak', {'part': 'legNearL'}]]


per_class('gece', 1.11, gece, loop=True, fade=0.3)


def suite(tr, k):                                       # High Roller Suite: chest out, chin up, twirls the finger gun, the shades flash
    put(tr, 'torso', 'rot', K((0, -6), (1.6, -5), (3.2, -6)))
    put(tr, 'torso', 'sy', K((0, 1.02), (1.6, 1.03), (3.2, 1.02)))
    put(tr, 'head', 'rot', K((0, -5), (0.9, -1), (1.8, -6), (2.5, -3), (3.2, -5)))
    put(tr, 'armNearL', 'rot', K((0, -10), (0.8, -22, 'out'), (1.3, -8), (2.4, -12), (3.2, -10)))
    put(tr, 'handNearGun', 'rot', K((0, 0), (0.8, -22, 'out'), (1.3, 6), (1.7, 0), (3.2, 0)))
    put(tr, 'handFar', 'rot', K((0, 0), (2.0, 0), (2.12, -10, 'out'), (2.26, 0), (2.4, -10, 'out'), (2.54, 0), (3.2, 0)))
    for b in ('browL', 'browR'):
        put(tr, b, 'y', K((0, 0), (0.7, 0), (0.86, -7, 'out'), (1.3, -6), (1.5, 0), (3.2, 0)))
    swap(tr, 'handNear', 'handNearGun', 0, 3.2, 3.2)


per_class('suite', 3.2, suite, loop=True, fade=0.3, build=[['shimmerSweep', dict(part='gshine', at=0.9, dur=0.45, peak=0.9)], ['shimmerSweep', dict(part='gshine', at=2.5, dur=0.45, peak=0.7)]])


def altin(tr, k):                                       # Golden Mile: shades up for the whole bonus, wide eyes, bounces on his toes, fingers wiggle
    put(tr, 'glasses', 'y', K((0, -50), (0.9, -50)))
    put(tr, 'glasses', 'rot', K((0, -4), (0.9, -4)))
    put(tr, '$root', 'y', K((0, 0), (0.2, -11, 'quadOut'), (0.4, 0, 'quadIn'), (0.9, 0)))
    put(tr, '$root', 'sy', K((0, 1), (0.1, 1.03), (0.4, 1.02), (0.48, 0.95, 'out'), (0.62, 1.02), (0.78, 0.995), (0.9, 1)))
    put(tr, '$root', 'sx', K((0, 1), (0.1, 0.985), (0.4, 0.99), (0.48, 1.03, 'out'), (0.62, 0.99), (0.9, 1)))
    put(tr, 'torso', 'rot', K((0, -2), (0.45, 2), (0.9, -2)))
    put(tr, 'head', 'rot', K((0, -4), (0.3, -1), (0.6, -5), (0.9, -4)))
    put(tr, 'handNear', 'rot', K((0, -9), (0.225, 9), (0.45, -9), (0.675, 9), (0.9, -9)))
    put(tr, 'handFar', 'rot', K((0, 9), (0.225, -9), (0.45, 9), (0.675, -9), (0.9, 9)))
    for b in ('browL', 'browR'):
        put(tr, b, 'y', K((0, -8), (0.9, -8)))
    eyes_on(tr, 'eyesWide', 0, 0.9, 0.9)
    swap(tr, 'mouth', 'mouthLaugh', 0, 0.9, 0.9)


per_class('altin', 0.9, altin, loop=True, fade=0.3)

# ------------------------------------------------------------------------------------------------ the ball bursts into coins (main game payout): startled, claps twice, rolls out a new small ball
for k in (0, 1, 2):
    tr = {}
    put(tr, '$root', 'sy', K((0, 1), (0.1, 1.05, 'out'), (0.26, 0.97), (0.4, 1.0), (0.74, 1.0), (0.9, 0.95), (1.1, 1.02), (1.3, 1)))
    put(tr, 'torso', 'rot', K((0, 0), (0.1, -7, 'out'), (0.3, -3), (0.7, -2), (0.95, 9, 'inOut'), (1.15, 5), (1.4, 0, 'inOut')))
    put(tr, 'head', 'rot', K((0, 0), (0.1, -6, 'out'), (0.3, 0), (0.7, 0), (0.95, 6), (1.4, 0)))
    put(tr, 'glasses', 'y', K((0, 0), (0.1, -9, 'out'), (0.24, 2, 'quadIn'), (0.32, 0)))
    put(tr, 'armNearU', 'rot', K((0, 0), (0.1, -12, 'out'), (0.3, -6), (0.7, -6), (0.95, 10, 'inOut'), (1.4, 0, 'inOut')))
    put(tr, 'armFarU', 'rot', K((0, 0), (0.1, -26, 'out'), (0.3, 4), (0.7, 4), (0.95, 12, 'inOut'), (1.4, 0, 'inOut')))
    put(tr, 'armNearL', 'rot', K((0, 0), (0.1, -10), (0.3, -4), (0.36, -22, 'quadIn'), (0.46, -4, 'out'), (0.56, -22, 'quadIn'), (0.66, -4, 'out'), (0.95, 14, 'inOut'), (1.4, 0, 'inOut')))
    put(tr, 'armFarL', 'rot', K((0, 0), (0.1, -14), (0.3, 8), (0.36, 24, 'quadIn'), (0.46, 8, 'out'), (0.56, 24, 'quadIn'), (0.66, 8, 'out'), (0.95, 10, 'inOut'), (1.4, 0, 'inOut')))
    for b in ('browL', 'browR'):
        put(tr, b, 'y', K((0, 0), (0.1, -8, 'out'), (0.6, -5), (0.9, 0)))
    put(tr, 'mouthO', 'visible', [[0, False], [0.04, True], [0.32, False]])
    put(tr, 'mouthLaugh', 'visible', [[0, False], [0.32, True], [1.2, False]])
    put(tr, 'mouth', 'visible', [[0, True], [0.04, False], [1.2, True]])
    CLIPS['yenile_%d' % k] = dict(dur=1.4, tracks=with_base(tr, BASE[k], BASE[0], 0.7, 1.15),
                                 events=[[0.04, 'fx', 'top_patla', {'not': 'top: patla'}], [0.36, 'fx', 'alkis'], [0.56, 'fx', 'alkis'], [0.95, 'fx', 'yeni_top', {'not': 'top: dogus, size 1'}], [0.9, 'sfx', 'ball_new'], [1.2, 'sfx', 'bug_whistle']])
    STATES['yenile_%d' % k] = dict(next='bosta_0', priority=1)


# ------------------------------------------------------------------------------------------------ tap on the beetle: lifts the shades, winks, the gold tooth rings
def dokun(tr, k):
    glasses_up(tr, 0.06, 0.72, up=-46)
    eyes_on(tr, 'eyesWink', 0.06, 0.74, 0.9)
    put(tr, 'head', 'rot', K((0, 0), (0.2, -6, 'out'), (0.6, -5), (0.9, 0)))
    put(tr, '$root', 'sy', K((0, 1), (0.08, 0.975), (0.22, 1.02, 'out'), (0.4, 1)))
    return [[0.3, 'sfx', 'bug_tap'], [0.36, 'fx', 'kivilcim', {'part': 'pirilti'}]]


per_class('dokun', 0.9, dokun, build=[['glint', dict(part='pirilti', at=0.34, dur=0.36, scale=1.25, spin=70)]], layers=dict(blink=0))

# ------------------------------------------------------------------------------------------------ push cycle (held loop): on his hands, hind legs walk the ball
# The definition still faces right; the BALL IS BEHIND HIM (left of the hips). The scene mirrors the view (maskot.view.scale.x = -1)
# so that on screen the ball stays on his right, and moves view and ball together. Class = how high the hind legs reach.
PUSH = [dict(thigh=22, shin=22), dict(thigh=28, shin=34), dict(thigh=33, shin=46)]
for k in (0, 1, 2):
    q, tr, D = PUSH[k], {}, 0.72
    ph = lambda a, b, off=0.0: K(*[(D * i / 4, (a + b * math.cos(2 * math.pi * (i / 4 + off)))) for i in range(5)])
    put(tr, 'torso', 'rot', ph(17, 1.2))
    put(tr, 'torso', 'y', K((0, 8), (D * 0.25, 4), (D * 0.5, 8), (D * 0.75, 4), (D, 8)))
    put(tr, 'head', 'rot', ph(-9, 1.5, 0.25))
    put(tr, 'armNearU', 'rot', ph(33, 9))
    put(tr, 'armNearL', 'rot', ph(52, 8, 0.1))
    put(tr, 'armFarU', 'rot', ph(46, 9, 0.5))
    put(tr, 'armFarL', 'rot', ph(42, 8, 0.6))
    put(tr, 'legNearU', 'rot', ph(q['thigh'], 9, 0.5))
    put(tr, 'legNearL', 'rot', ph(q['shin'], 16, 0.4))
    put(tr, 'legFarU', 'rot', ph(q['thigh'] + 4, 9, 0.0))
    put(tr, 'legFarL', 'rot', ph(q['shin'], 16, 0.9))
    put(tr, 'chain', 'rot', ph(-10, 2))
    swap(tr, 'handNear', 'handNearFist', 0, D, D)
    swap(tr, 'handFar', 'handFarFist', 0, D, D)
    swap(tr, 'mouth', 'mouthGrit', 0, D, D)
    CLIPS['iterek_%d' % k] = dict(dur=D, loop=True, fade=0.3, layers=dict(look=0), tracks=tr, events=[[0.0, 'fx', 'adim', {'part': 'handNearFist'}], [0.36, 'fx', 'adim', {'part': 'handFarFist'}], [0.18, 'sfx', 'bug_effort']])
    STATES['iterek_%d' % k] = dict(loop=True, next='bosta_%d' % k)

DEF = dict(name='maskot', size=M['size'], base=M['base'], fade=0.16, initial='bosta_0', parts=PARTS,
           layers=dict(
               breath=dict(period=3.2, parts={'torso': dict(sy=0.02), 'head': dict(y=-2.4, lag=0.12), 'armNearU': dict(rot=1.2, lag=0.1), 'armFarU': dict(rot=1.2, lag=0.14)}),
               blink=dict(every=[2.4, 5], dur=0.16, double=0.2, parts={'eyes': dict(sy=-0.9), 'eyesWide': dict(sy=-0.9), 'eyesCool': dict(sy=-0.9)}),
               look=dict(origin='head', range=520, speed=6, wander=dict(every=[3, 7], amount=0.9, hold=[0.8, 2.0]),
                         parts={'head': dict(rot=3.5), 'glasses': dict(x=2.5, y=1.5), 'eyes': dict(x=4, y=3), 'eyesWide': dict(x=4, y=3), 'eyesCool': dict(x=4, y=3),
                                'browL': dict(y=-2), 'browR': dict(y=2), 'antL': dict(rot=5), 'antR': dict(rot=5)})),
           states=STATES, clips=CLIPS)
META = dict(ground_y=M['ground_y'] + 2, ball_left_x=246, class_of_size=CLASS_OF_SIZE, game_scale=0.3785)

if __name__ == '__main__':
    print(dump(DEF, os.path.join(ANIM, 'maskot.json')), len(CLIPS), 'clips', len(STATES), 'states')
