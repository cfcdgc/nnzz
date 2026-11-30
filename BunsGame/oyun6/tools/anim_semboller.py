"""BG6 Eye Owe You: symbol puppet definitions (kukla.js). Rest poses come from art/parcalar.json, clips are authored here.
Units: the 256 px symbol canvas (= one cell); (0, 0) is the cell centre, +y down; time in seconds.
Every symbol has its own land / idle / win (three phases: anticipation -> action -> settle) + dim; S, W, X1 also anticipate.
sfx names follow TASARIM section 7 (see game/anim/OKU.md); fx events are hooks for efekt.js emitters."""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PJ = json.load(open(os.path.join(ROOT, 'art', 'parcalar.json'), encoding='utf-8'))
C = 128.0
OVERSHOOT = [0.32, 0, 0.25, 1.35]        # starts from rest, overshoots at the end (never `back` on a still part)
U = 256 / 114.0                           # definition units per design px


def r(v, n=2):
    return round(v, n)


def sym_parts(sid):
    return {p['ad']: p for p in PJ['semboller'][sid]['parcalar']}


def part(sid, ad, name=None, parent=None, pp=None, **kw):
    """One part of a symbol in definition coordinates. pp = the parent's record (child positions are relative to its pivot)."""
    p = sym_parts(sid)[ad]
    x = p['x'] + p['pivot'][0] - C; y = p['y'] + p['pivot'][1] - C
    if pp is not None:
        x -= pp['x'] + pp['pivot'][0] - C; y -= pp['y'] + pp['pivot'][1] - C
    d = {'name': name or ad, 'x': r(x), 'y': r(y), 'size': [p['w'], p['h']], 'pivot': [r(p['pivot'][0] / p['w'], 3), r(p['pivot'][1] / p['h'], 3)],
         'z': p['z'], 'tex': p['kare']}
    if parent: d['parent'] = parent
    if not p['dinlenmede_gorunur']: d['hide'] = True; d['aux'] = True
    if p.get('rot'): d['rot'] = p['rot']
    if p.get('tint'): d['tint'] = p['tint']
    d.update(kw)
    return d


def aux(name, tex, x, y, size, z=9, **kw):
    d = {'name': name, 'x': x, 'y': y, 'size': size, 'pivot': [0.5, 0.5], 'z': z, 'tex': tex, 'hide': True, 'aux': True}
    d.update(kw)
    return d


def foot(sid):
    """lowest painted edge of the rest pose: the figure squashes onto this line"""
    if sid not in PJ['semboller']: return 128
    return r(max(p['y'] + p['h'] for p in PJ['semboller'][sid]['parcalar'] if p['dinlenmede_gorunur']) - C, 1)


def sym(sid, parts, clips, **kw):
    d = {'name': sid, 'size': [256, 256], 'base': [0, foot(sid)], 'fill': 1, 'varsayilan': False, 'parts': parts, 'clips': clips}
    clips.setdefault('dim', {'build': [['dim', {'dur': 0.18, 'tint': '#5a5470', 'scale': 0.96}]]})
    d.update(kw)
    return d


def glint(name, at, dur, peak=1.0, spin=40, a=1.0):
    """helper sparkle on a hidden part: pops with overshoot, turns a little, shrinks away"""
    e = r(at + dur, 3)
    return {name: {'sx': [[at, 0.2], [r(at + dur * 0.4, 3), peak, OVERSHOOT], [e, 0.15, 'in']], 'sy': [[at, 0.2], [r(at + dur * 0.4, 3), peak, OVERSHOOT], [e, 0.15, 'in']],
                   'rot': [[at, -spin / 2], [e, spin / 2, 'lin']], 'alpha': [[at, 0], [r(at + dur * 0.15, 3), a, 'out'], [r(at + dur * 0.8, 3), a], [e, 0, 'sine']]}}


def merge(*ds):
    out = {}
    for d in ds:
        for k, v in d.items():
            out.setdefault(k, {}).update(v)
    return out


# ---------------------------------------------------------------------------------------------------------------- L1 "10"
def L1():
    P = [part('L1', 'bir'), part('L1', 'sifir')]
    hole = (43.6, 4.2)
    # the painted streak points up-right (about -25 deg); four copies fan out of the hole of the zero
    for i, th in enumerate((-142, -108, -72, -38)):
        P.append(aux('kiv%d' % (i + 1), 'L1_kivilcim', hole[0], hole[1], [36, 24], z=3, rot=th + 25, blend='add'))
    import math
    sparks = {}
    for i, th in enumerate((-142, -108, -72, -38)):
        d = 58 + 10 * (i % 2); t0 = 0.43 + 0.03 * i
        sparks['kiv%d' % (i + 1)] = {
            'x': [[t0, 0], [r(t0 + 0.3, 3), r(math.cos(math.radians(th)) * d), 'out']], 'y': [[t0, 0], [r(t0 + 0.3, 3), r(math.sin(math.radians(th)) * d), 'out']],
            'alpha': [[t0, 0], [r(t0 + 0.05, 3), 1, 'out'], [r(t0 + 0.2, 3), 1], [r(t0 + 0.32, 3), 0]],
            'sx': [[t0, 0.5], [r(t0 + 0.1, 3), 1.5, 'out'], [r(t0 + 0.32, 3), 0.6]], 'sy': [[t0, 0.5], [r(t0 + 0.1, 3), 1.2, 'out'], [r(t0 + 0.32, 3), 0.7]]}
    win = {'dur': 1.0, 'tracks': merge({
        # seesaw: both digits crouch, the 1 jumps, and as it lands the 0 is thrown up; sparks leave the hole of the 0 at its top
        'bir': {'sy': [[0, 1], [0.12, 0.88], [0.2, 1.1, 'out'], [0.32, 1.02], [0.37, 0.86, 'out'], [0.47, 1.05], [0.56, 0.9], [0.62, 1.06, 'out'], [0.74, 0.93, 'quadIn'], [0.84, 1.02], [0.94, 1]],
                'sx': [[0, 1], [0.12, 1.08], [0.2, 0.95, 'out'], [0.32, 0.99], [0.37, 1.09, 'out'], [0.47, 0.98], [0.56, 1.06], [0.62, 0.97, 'out'], [0.74, 1.05, 'quadIn'], [0.84, 0.99], [0.94, 1]],
                'y': [[0.12, 0], [0.23, -22, 'quadOut'], [0.34, 0, 'quadIn'], [0.57, 0], [0.65, -9, 'quadOut'], [0.73, 0, 'quadIn']]},
        'sifir': {'sy': [[0, 1], [0.14, 0.95], [0.26, 0.97], [0.34, 0.86, 'quadIn'], [0.42, 1.1, 'out'], [0.54, 1.02], [0.59, 0.86, 'out'], [0.7, 1.05], [0.82, 0.985], [0.94, 1]],
                  'sx': [[0, 1], [0.14, 1.03], [0.34, 1.09, 'quadIn'], [0.42, 0.95, 'out'], [0.54, 0.99], [0.59, 1.09, 'out'], [0.7, 0.98], [0.94, 1]],
                  'y': [[0.34, 0], [0.45, -26, 'quadOut'], [0.57, 0, 'quadIn']]}}, sparks),
        'events': [[0.43, 'fx', 'kivilcim', {'parca': 'sifir', 'x': -27, 'y': -97, 'adet': 4, 'yon': -90}]]}
    land = {'dur': 0.34, 'tracks': {
        # two pieces on one chain: the one hits first, the zero a beat later and a little softer
        'bir': {'sy': [[0, 1.05], [0.06, 0.88, 'out'], [0.16, 1.04], [0.25, 0.99], [0.32, 1]], 'sx': [[0, 0.97], [0.06, 1.08, 'out'], [0.16, 0.98], [0.32, 1]]},
        'sifir': {'y': [[0, -9], [0.08, 0, 'quadIn']], 'sy': [[0, 1.04], [0.08, 1.04], [0.14, 0.9, 'out'], [0.23, 1.03], [0.3, 0.99], [0.34, 1]], 'sx': [[0.08, 0.98], [0.14, 1.07, 'out'], [0.23, 0.985], [0.34, 1]]}},
        'events': [[0, 'sfx', 'land_letter', {'sembol': 'L1'}]]}
    idle = {'dur': 5.6, 'loop': True, 'tracks': {
        'kiv2': {'alpha': [[0, 0], [3.1, 0], [3.2, 0.9, 'out'], [3.42, 0]], 'y': [[3.1, 0], [3.42, -16, 'out'], [3.5, 0, 'hold']], 'sx': [[3.1, 0.6], [3.3, 1.1]], 'sy': [[3.1, 0.6], [3.3, 1.1]]},
        'sifir': {'sy': [[0, 1], [2.9, 1], [3.15, 1.02], [3.5, 1], [5.6, 1]]}}}
    return sym('L1', P, {'land': land, 'idle': idle, 'win': win})


# ---------------------------------------------------------------------------------------------------------------- L2 "J"
def L2():
    S = sym_parts('L2'); g = S['govde']
    P = [part('L2', 'govde'),
         {'name': 'isik', 'type': 'shimmer', 'parent': 'govde', 'over': 'govde', 'x': 0, 'y': -112, 'rot': 20, 'size': [54, 320], 'z': 2},
         part('L2', 'tas', parent='govde', pp=g, z=3), part('L2', 'damla', z=4),
         aux('toz', 'toz', -46, 104, [52, 44], z=0)]
    win = {'dur': 1.12, 'tracks': {
        # the J is drawn up tall as if pulled by its ring (a band of light runs down it), is let go and squashes hard onto its
        # hook, springs back; the gem on the hook shakes off a drop of light, which bounces twice on the floor of the cell
        'govde': {'sy': [[0, 1], [0.34, 1.12, 'inOut'], [0.46, 0.76, 'quadIn'], [0.6, 1.08, 'out'], [0.74, 0.96], [0.88, 1.02], [1.0, 1]],
                  'sx': [[0, 1], [0.34, 0.94, 'inOut'], [0.46, 1.15, 'quadIn'], [0.6, 0.96, 'out'], [0.74, 1.02], [0.88, 0.99], [1.0, 1]]},
        'tas': {'alpha': [[0.1, 0], [0.2, 1, 'out'], [0.92, 1], [1.06, 0]], 'sx': [[0.1, 0.3], [0.3, 1.0, 'out'], [0.44, 1.0], [0.52, 1.5, 'out'], [0.7, 1], [1.06, 0.5]],
                'sy': [[0.1, 0.3], [0.3, 1.0, 'out'], [0.44, 1.0], [0.52, 1.5, 'out'], [0.7, 1], [1.06, 0.5]], 'rot': [[0.1, -30], [1.06, 50, 'lin']]},
        'damla': {'alpha': [[0.48, 0], [0.52, 1], [0.98, 1], [1.08, 0]],
                  'y': [[0.48, -10], [0.6, 26, 'quadIn'], [0.72, 4, 'quadOut'], [0.84, 26, 'quadIn'], [0.92, 17, 'quadOut'], [1.0, 26, 'quadIn']],
                  'x': [[0.48, 0], [1.0, -12, 'lin']],
                  'sy': [[0.48, 1.1], [0.59, 1.15], [0.61, 0.7], [0.68, 1.05], [0.83, 1.1], [0.85, 0.78], [0.92, 1]],
                  'sx': [[0.48, 0.9], [0.59, 0.9], [0.61, 1.3], [0.68, 0.96], [0.83, 0.95], [0.85, 1.2], [0.92, 1]]},
        'toz': {'alpha': [[0.46, 0], [0.5, 0.75], [0.66, 0.4], [0.8, 0]], 'sx': [[0.46, 0.4], [0.8, 1.2, 'out']], 'sy': [[0.46, 0.4], [0.8, 0.9, 'out']], 'y': [[0.46, 0], [0.8, -6, 'out']]}},
        'build': [['shimmerSweep', {'part': 'isik', 'at': 0.04, 'dur': 0.4, 'peak': 0.85, 'dir': -1}]],
        'events': [[0.46, 'fx', 'toz', {'x': -20, 'y': 112}], [0.52, 'fx', 'isilti', {'parca': 'tas'}], [0.6, 'fx', 'damla', {'parca': 'damla'}]]}
    land = {'dur': 0.32, 'tracks': {
        # a hook on a chain: lands and ripples like jelly, three quick shrinking wobbles
        '$root': {'sy': [[0, 1.06], [0.04, 0.92, 'out'], [0.1, 1.07], [0.16, 0.96], [0.22, 1.03], [0.28, 0.99], [0.32, 1]],
                  'sx': [[0, 0.96], [0.04, 1.05, 'out'], [0.1, 0.96], [0.16, 1.03], [0.22, 0.985], [0.28, 1.005], [0.32, 1]]},
        'tas': {'alpha': [[0.1, 0], [0.14, 1], [0.26, 0.8], [0.32, 0]], 'sx': [[0.1, 0.4], [0.18, 1.1, 'out'], [0.32, 0.5]], 'sy': [[0.1, 0.4], [0.18, 1.1, 'out'], [0.32, 0.5]]}},
        'events': [[0, 'sfx', 'land_letter', {'sembol': 'L2'}]]}
    idle = {'dur': 5.0, 'loop': True, 'tracks': {
        'tas': {'alpha': [[0, 0], [2.4, 0], [2.48, 1, 'out'], [2.62, 1], [2.78, 0]], 'sx': [[2.4, 0.5], [2.52, 1.3, 'out'], [2.78, 0.6]], 'sy': [[2.4, 0.5], [2.52, 1.3, 'out'], [2.78, 0.6]],
                'rot': [[2.4, 0], [2.78, 40, 'lin'], [2.9, 0, 'hold']]}}}
    return sym('L2', P, {'land': land, 'idle': idle, 'win': win})


# ---------------------------------------------------------------------------------------------------------------- L3 "Q"
def L3():
    P = [part('L3', 'goz_aki'), part('L3', 'iris'), part('L3', 'bebek', parent='iris', pp=sym_parts('L3')['iris']), part('L3', 'kapak'), part('L3', 'govde'),
         aux('isilti', 'pirilti4', 66, 84, [70, 68], z=6)]
    LID = 22                                   # the lid slides down inside the hole (it lives behind the letter) and grows to cover the eye
    def blink(t, d=0.13, k=1.0):
        return {'y': [[t, 0], [r(t + d * 0.35, 3), LID * k, 'quadOut'], [r(t + d * 0.5, 3), LID * k], [r(t + d, 3), 0, 'sine']],
                'sy': [[t, 1], [r(t + d * 0.35, 3), 1 + 1.05 * k, 'quadOut'], [r(t + d * 0.5, 3), 1 + 1.05 * k], [r(t + d, 3), 1, 'sine']]}
    b1, b2 = blink(0.05, 0.15), blink(0.23, 0.15)
    win = {'dur': 1.06, 'tracks': merge({
        # the eye in the hole of the Q blinks twice, then goes wide (iris swells, pupil shrinks to a pin) and the letter jumps
        'kapak': {'y': {'layers': [b1['y'], b2['y']]}, 'sy': {'layers': [b1['sy'], b2['sy']]}},
        'iris': {'sx': [[0.36, 1], [0.5, 1.6, OVERSHOOT], [0.82, 1.5], [0.96, 1, 'inOut']], 'sy': [[0.36, 1], [0.5, 1.6, OVERSHOOT], [0.82, 1.5], [0.96, 1, 'inOut']]},
        'bebek': {'sx': [[0.36, 1], [0.5, 0.5, 'out'], [0.82, 0.55], [0.96, 1]], 'sy': [[0.36, 1], [0.5, 0.5, 'out'], [0.82, 0.55], [0.96, 1]]},
        '$root': {'y': [[0.42, 0], [0.56, -15, 'quadOut'], [0.7, 0, 'quadIn']],
                  'sy': [[0, 1], [0.3, 0.97], [0.42, 0.9, 'sine'], [0.5, 1.07, 'out'], [0.66, 1.02], [0.74, 0.92, 'out'], [0.86, 1.03], [0.96, 0.995], [1.04, 1]],
                  'sx': [[0, 1], [0.42, 1.07, 'sine'], [0.5, 0.96, 'out'], [0.74, 1.06, 'out'], [0.86, 0.985], [1.04, 1]]}},
        glint('isilti', 0.56, 0.36, 0.9, 50)),
        'events': [[0.5, 'fx', 'isilti', {'parca': 'isilti'}]]}
    bl = blink(0.1, 0.16)
    land = {'dur': 0.34, 'tracks': {
        # a round letter: it gives one small bounce
        '$root': {'y': [[0.07, 0], [0.15, -8, 'quadOut'], [0.23, 0, 'quadIn']], 'sy': [[0, 1.04], [0.06, 0.92, 'out'], [0.13, 1.03], [0.23, 1.0], [0.26, 0.96, 'out'], [0.34, 1]],
                  'sx': [[0, 0.97], [0.06, 1.06, 'out'], [0.13, 0.985], [0.26, 1.03, 'out'], [0.34, 1]]},
        'kapak': bl, 'iris': {'y': [[0, -4], [0.08, 3, 'out'], [0.2, 0]]}},
        'events': [[0, 'sfx', 'land_letter', {'sembol': 'L3'}]]}
    idle = {'dur': 6.4, 'loop': True, 'tracks': {
        'bebek': {'sx': [[0, 1], [2.8, 1], [3.3, 1.25], [4.0, 1], [6.4, 1]], 'sy': [[0, 1], [2.8, 1], [3.3, 1.25], [4.0, 1], [6.4, 1]]}}}
    layers = {'blink': {'every': [6, 9], 'dur': 0.18, 'double': 0.15, 'parts': {'kapak': {'y': LID, 'sy': 1.05}}},
              'look': {'origin': 'goz_aki', 'range': 500, 'speed': 7, 'wander': {'every': [3, 7], 'amount': 0.8, 'hold': [0.8, 1.8]}, 'parts': {'iris': {'x': 7, 'y': 6}}}}
    return sym('L3', P, {'land': land, 'idle': idle, 'win': win}, layers=layers)


# ---------------------------------------------------------------------------------------------------------------- L4 "K"
def L4():
    P = [part('L4', 'kol_alt'), part('L4', 'kol_ust'), part('L4', 'govde'), part('L4', 'yildiz', z=5),
         aux('yildiz2', 'L4_yildiz', 80, 96, [61, 54], z=5)]
    win = {'dur': 1.0, 'tracks': merge({
        # the stem leans back from its foot, the upper arm punches out of its root (a star bursts at the fist), then the lower arm kicks
        'govde': {'rot': [[0, 0], [0.18, -3.6, 'sine'], [0.3, 2.6, 'out'], [0.46, -1.2], [0.56, 2.0, 'out'], [0.72, -0.6], [0.88, 0]]},
        'kol_ust': {'sx': [[0, 1], [0.18, 0.86, 'sine'], [0.3, 1.26, OVERSHOOT], [0.44, 0.97], [0.58, 1.03], [0.74, 1]],
                    'sy': [[0, 1], [0.18, 0.9, 'sine'], [0.3, 1.2, OVERSHOOT], [0.44, 0.98], [0.58, 1.02], [0.74, 1]]},
        'kol_alt': {'sx': [[0, 1], [0.3, 0.97], [0.44, 0.86, 'sine'], [0.56, 1.24, OVERSHOOT], [0.7, 0.97], [0.84, 1.02], [0.96, 1]],
                    'sy': [[0, 1], [0.44, 0.9, 'sine'], [0.56, 1.18, OVERSHOOT], [0.7, 0.98], [0.84, 1.01], [0.96, 1]]}},
        glint('yildiz', 0.28, 0.34, 1.35, 70), glint('yildiz2', 0.54, 0.34, 1.25, -70)),
        'events': [[0.3, 'fx', 'yildiz', {'parca': 'yildiz'}], [0.56, 'fx', 'yildiz', {'parca': 'yildiz2'}]]}
    land = {'dur': 0.36, 'tracks': {
        # a stiff stem that hardly gives; the two arms take the shock one after the other
        '$root': {'sy': [[0, 1.02], [0.05, 0.96, 'out'], [0.14, 1.01], [0.24, 1]], 'sx': [[0, 0.99], [0.05, 1.025, 'out'], [0.14, 0.995], [0.24, 1]]},
        'kol_ust': {'sx': [[0, 1.05], [0.07, 0.88, 'out'], [0.17, 1.1, 'out'], [0.27, 0.98], [0.34, 1]], 'sy': [[0, 1.03], [0.07, 0.92, 'out'], [0.17, 1.07, 'out'], [0.27, 0.99], [0.34, 1]]},
        'kol_alt': {'sx': [[0, 1.05], [0.1, 0.88, 'out'], [0.2, 1.1, 'out'], [0.3, 0.98], [0.36, 1]], 'sy': [[0, 1.03], [0.1, 0.92, 'out'], [0.2, 1.07, 'out'], [0.3, 0.99], [0.36, 1]]}},
        'events': [[0, 'sfx', 'land_letter', {'sembol': 'L4'}]]}
    idle = {'dur': 6.0, 'loop': True, 'tracks': merge(
        {'kol_ust': {'sx': [[0, 1], [3.6, 1], [3.8, 1.035], [4.1, 1], [6.0, 1]], 'sy': [[0, 1], [3.6, 1], [3.8, 1.03], [4.1, 1], [6.0, 1]]}},
        glint('yildiz', 3.78, 0.4, 0.55, 40, 0.85))}
    return sym('L4', P, {'land': land, 'idle': idle, 'win': win})


# ---------------------------------------------------------------------------------------------------------------- L5 "A"
def L5():
    S = sym_parts('L5'); g = S['govde']
    P = [aux('tozL', 'toz', -78, 100, [64, 54], z=0), aux('tozR', 'toz', 78, 100, [64, 54], z=0, sx=-1),
         part('L5', 'govde'),
         {'name': 'isik', 'type': 'shimmer', 'parent': 'govde', 'over': 'govde', 'x': 0, 'y': -108, 'rot': -24, 'size': [60, 330], 'z': 2},
         part('L5', 'cubuk', parent='govde', pp=g, z=3), part('L5', 'pirilti', z=4)]
    def dust(n, t, dx):
        return {n: {'alpha': [[t, 0], [r(t + 0.05, 3), 0.75, 'out'], [r(t + 0.2, 3), 0.5], [r(t + 0.36, 3), 0]], 'x': [[t, 0], [r(t + 0.36, 3), dx, 'quadOut']], 'y': [[t, 0], [r(t + 0.36, 3), -8, 'out']],
                    'sx': [[t, 0.5], [r(t + 0.36, 3), 1.3, 'out']], 'sy': [[t, 0.5], [r(t + 0.36, 3), 1.2, 'out']]}}
    win = {'dur': 1.18, 'tracks': merge({
        # a long deep squat, one high jump, a heavy landing that kicks up dust and shakes the gold crossbar loose for a moment;
        # one big diamond sparkle climbs out of the triangular hole while a light runs over the enamel
        '$root': {'y': [[0.3, 0], [0.47, -30, 'quadOut'], [0.63, 0, 'quadIn']],
                  'sy': [[0, 1], [0.28, 0.84, 'inOut'], [0.38, 1.12, 'out'], [0.47, 1.03], [0.62, 1.08, 'quadIn'], [0.69, 0.86, 'out'], [0.82, 1.05], [0.95, 0.985], [1.08, 1]],
                  'sx': [[0, 1], [0.28, 1.1, 'inOut'], [0.38, 0.93, 'out'], [0.47, 0.99], [0.62, 0.96, 'quadIn'], [0.69, 1.1, 'out'], [0.82, 0.97], [0.95, 1.01], [1.08, 1]]},
        'cubuk': {'y': [[0.63, 0], [0.72, 12, 'out'], [0.84, -3], [0.94, 2], [1.04, 0]], 'sx': [[0.63, 1], [0.72, 1.08], [0.9, 1]]},
        'pirilti': {'alpha': [[0.44, 0], [0.5, 1, 'out'], [0.92, 1], [1.08, 0]], 'y': [[0.44, 26], [0.84, -46, 'out'], [1.08, -56]],
                    'sx': [[0.44, 0.2], [0.66, 1.5, OVERSHOOT], [0.92, 1.1], [1.08, 0.3]], 'sy': [[0.44, 0.2], [0.66, 1.5, OVERSHOOT], [0.92, 1.1], [1.08, 0.3]],
                    'rot': [[0.44, -40], [1.08, 60, 'lin']]}},
        dust('tozL', 0.64, -26), dust('tozR', 0.64, 26)),
        'build': [['shimmerSweep', {'part': 'isik', 'at': 0.66, 'dur': 0.4, 'peak': 0.8, 'dir': -1}]],
        'events': [[0.64, 'fx', 'toz', {'x': 0, 'y': 108}], [0.66, 'fx', 'isilti', {'parca': 'pirilti'}]]}
    land = {'dur': 0.36, 'tracks': merge({
        # two legs wide apart: sinks deep, comes up slowly; the crossbar rattles
        '$root': {'sy': [[0, 1.03], [0.1, 0.86, 'out'], [0.26, 1.03, 'sine'], [0.36, 1]], 'sx': [[0, 0.98], [0.1, 1.09, 'out'], [0.26, 0.985, 'sine'], [0.36, 1]]},
        'cubuk': {'y': [[0, 0], [0.1, 9, 'out'], [0.2, -3], [0.28, 2], [0.36, 0]]}}, dust('tozL', 0.0, -18), dust('tozR', 0.0, 18)),
        'events': [[0, 'sfx', 'land_letter', {'sembol': 'L5'}]]}
    idle = {'dur': 5.4, 'loop': True, 'tracks': {
        'cubuk': {'y': [[0, 0], [2.0, 0], [2.16, 2.5], [2.4, 0], [5.4, 0]]},
        'pirilti': {'alpha': [[0, 0], [4.3, 0], [4.42, 0.8, 'out'], [4.6, 0.7], [4.8, 0]], 'sx': [[4.3, 0.3], [4.5, 0.75, 'out'], [4.8, 0.3]], 'sy': [[4.3, 0.3], [4.5, 0.75, 'out'], [4.8, 0.3]],
                    'rot': [[4.3, 0], [4.8, 45, 'lin'], [4.9, 0, 'hold']]}}}
    return sym('L5', P, {'land': land, 'idle': idle, 'win': win})


# ---------------------------------------------------------------------------------------------------------------- H4 money roll
def H4():
    P = [part('H4', 'govde'), part('H4', 'lastik'), part('H4', 'banknot1'), part('H4', 'banknot2'), part('H4', 'banknot3')]
    def note(n, t, rise, dx, flips):
        k = [[t, 0.3]]; tt = t
        for i in range(flips):
            tt += 0.11; k.append([r(tt, 3), -1 if i % 2 == 0 else 1, 'sine'])
        k.append([r(t + 0.6, 3), 0.7])
        return {n: {'alpha': [[t, 0], [r(t + 0.06, 3), 1, 'out'], [r(t + 0.46, 3), 1], [r(t + 0.6, 3), 0]],
                    'y': [[t, 46], [r(t + 0.26, 3), -rise, 'out'], [r(t + 0.6, 3), 30, 'quadIn']],
                    'x': [[t, -dx * 0.6], [r(t + 0.3, 3), dx, 'out'], [r(t + 0.6, 3), -dx * 0.4, 'sine']],
                    'sx': k, 'sy': [[t, 0.5], [r(t + 0.2, 3), 1, 'out'], [r(t + 0.6, 3), 0.7]]}}
    win = {'dur': 1.28, 'tracks': merge({
        # the rubber band is pulled down and wide until it snaps and shoots off; the roll puffs up, three notes flutter out of
        # the top (turning over) and sink back; a new band snaps on
        'lastik': {'sx': [[0, 1], [0.26, 1.22, 'inOut'], [0.3, 0.8, 'out'], [0.5, 0.7], [0.94, 1.35], [1.02, 0.94, 'out'], [1.12, 1.03], [1.2, 1]],
                   'sy': [[0, 1], [0.26, 0.78, 'inOut'], [0.3, 1.3, 'out'], [0.94, 1.3], [1.02, 0.9, 'out'], [1.12, 1.04], [1.2, 1]],
                   'y': [[0, 0], [0.26, 9, 'inOut'], [0.46, -150, 'quadOut'], [0.6, -14, 'lin'], [0.94, -14], [1.0, 4, 'quadIn'], [1.1, 0]],
                   'alpha': [[0.3, 1], [0.38, 1], [0.46, 0], [0.92, 0], [0.97, 1]]},
        'govde': {'sy': [[0, 1], [0.26, 0.93, 'inOut'], [0.4, 1.13, OVERSHOOT], [0.62, 1.07], [0.9, 1.04], [1.02, 0.96, 'out'], [1.14, 1.015], [1.24, 1]],
                  'sx': [[0, 1], [0.26, 1.04, 'inOut'], [0.4, 1.12, OVERSHOOT], [0.62, 1.07], [0.9, 1.04], [1.02, 1.0, 'out'], [1.14, 0.995], [1.24, 1]]}},
        note('banknot1', 0.34, 34, -30, 3), note('banknot2', 0.4, 22, 6, 4), note('banknot3', 0.46, 30, 26, 3)),
        'events': [[0.3, 'sfx', 'win_cash', {'sembol': 'H4'}], [0.3, 'fx', 'lastik_kopma', {'parca': 'lastik'}], [0.36, 'fx', 'banknot', {'x': 0, 'y': -90, 'adet': 3, 'yon': -90}], [0.96, 'fx', 'toz', {'parca': 'lastik'}]]}
    land = {'dur': 0.46, 'tracks': {
        # a wad of paper lands twice: the bottom of the roll touches, then the loose top notes catch up and flop down harder a beat
        # later; no spring, a soft heavy settle; the band bulges
        '$root': {'sy': [[0, 1.0], [0.05, 0.95, 'out'], [0.12, 0.99], [0.24, 0.87, 'quadIn'], [0.36, 1.02, 'out'], [0.46, 1]],
                  'sx': [[0, 1.0], [0.05, 1.03, 'out'], [0.12, 1.005], [0.24, 1.09, 'quadIn'], [0.36, 0.99, 'out'], [0.46, 1]]},
        'lastik': {'sx': [[0, 1], [0.09, 1.09, 'out'], [0.19, 0.96], [0.3, 1.02], [0.4, 1]], 'y': [[0, -5], [0.09, 5, 'out'], [0.19, -2], [0.3, 0]]}},
        'events': [[0, 'sfx', 'land_cash', {'sembol': 'H4'}]]}
    idle = {'dur': 4.8, 'loop': True, 'tracks': {
        'lastik': {'sx': [[0, 1], [1.2, 1.025], [2.4, 1], [4.8, 1]], 'sy': [[0, 1], [1.2, 0.97], [2.4, 1], [4.8, 1]]},
        'govde': {'sy': [[0, 1], [1.2, 1.012], [2.4, 1], [4.8, 1]], 'sx': [[0, 1], [1.2, 1.01], [2.4, 1], [4.8, 1]]}}}
    return sym('H4', P, {'land': land, 'idle': idle, 'win': win})


# ---------------------------------------------------------------------------------------------------------------- H3 glass eye
def H3():
    S = sym_parts('H3'); k = S['kure']
    P = [part('H3', 'kure'), part('H3', 'kanli', parent='kure', pp=k), part('H3', 'iris', parent='kure', pp=k),
         part('H3', 'bebek', parent='iris', pp=S['iris']), part('H3', 'yildiz', parent='kure', pp=k)]
    win = {'dur': 1.1, 'tracks': merge({
        # the pupil pins, then blows wide open while the ball bounces twice (high, low); veins flash; the highlight turns into a star
        '$root': {'y': [[0.18, 0], [0.3, -32, 'quadOut'], [0.42, 0, 'quadIn'], [0.52, -14, 'quadOut'], [0.62, 0, 'quadIn']],
                  'sy': [[0, 1], [0.18, 0.93, 'sine'], [0.26, 1.04, 'out'], [0.4, 1.02], [0.46, 0.93, 'out'], [0.53, 1.025], [0.62, 1.0], [0.67, 0.955, 'out'], [0.8, 1.015], [0.92, 0.995], [1.02, 1]],
                  'sx': [[0, 1], [0.18, 1.05, 'sine'], [0.26, 0.975, 'out'], [0.4, 0.995], [0.46, 1.05, 'out'], [0.53, 0.99], [0.67, 1.03, 'out'], [0.8, 0.99], [1.02, 1]]},
        'bebek': {'sx': [[0, 1], [0.18, 0.6, 'sine'], [0.36, 1.7, OVERSHOOT], [0.8, 1.55], [1.0, 1, 'inOut']], 'sy': [[0, 1], [0.18, 0.6, 'sine'], [0.36, 1.7, OVERSHOOT], [0.8, 1.55], [1.0, 1, 'inOut']]},
        'iris': {'y': [[0.18, 0], [0.3, 7, 'out'], [0.42, -5], [0.52, 4], [0.62, -3], [0.76, 0]], 'sx': [[0.18, 1], [0.36, 1.07, 'out'], [1.0, 1]], 'sy': [[0.18, 1], [0.36, 1.07, 'out'], [1.0, 1]]},
        'kanli': {'alpha': [[0.26, 0], [0.42, 0.9, 'out'], [0.66, 0.85], [0.94, 0]]}},
        glint('yildiz', 0.44, 0.46, 1.5, 90)),
        'events': [[0.36, 'sfx', 'win_eye', {'sembol': 'H3'}], [0.36, 'fx', 'isilti', {'parca': 'yildiz'}], [0.44, 'fx', 'toz', {'x': 0, 'y': 115}]]}
    land = {'dur': 0.44, 'tracks': {
        # a glass marble: two small bounces, the iris is jolted and finds its centre again
        '$root': {'y': [[0, 0], [0.1, -18, 'quadOut'], [0.2, 0, 'quadIn'], [0.27, -7, 'quadOut'], [0.34, 0, 'quadIn']],
                  'sy': [[0, 0.9], [0.06, 1.05, 'out'], [0.2, 1.0], [0.23, 0.94, 'out'], [0.3, 1.01], [0.36, 0.975, 'out'], [0.44, 1]],
                  'sx': [[0, 1.07], [0.06, 0.97, 'out'], [0.23, 1.04, 'out'], [0.3, 0.995], [0.44, 1]]},
        'iris': {'y': [[0, 9], [0.1, -6, 'out'], [0.2, 5], [0.3, -2], [0.4, 0]]}},
        'events': [[0, 'sfx', 'land_eye', {'sembol': 'H3'}]]}
    idle = {'dur': 5.2, 'loop': True, 'tracks': {
        'bebek': {'sx': [[0, 1], [2.0, 1], [2.7, 1.2], [3.4, 0.92], [4.0, 1], [5.2, 1]], 'sy': [[0, 1], [2.0, 1], [2.7, 1.2], [3.4, 0.92], [4.0, 1], [5.2, 1]]}}}
    layers = {'look': {'origin': 'iris', 'range': 520, 'speed': 6, 'wander': {'every': [2.5, 6], 'amount': 0.9, 'hold': [0.8, 2.0]}, 'parts': {'iris': {'x': 18, 'y': 15}}}}
    return sym('H3', P, {'land': land, 'idle': idle, 'win': win}, layers=layers)


# ---------------------------------------------------------------------------------------------------------------- H2 gold tooth
def H2():
    P = [part('H2', 'halka1'), part('H2', 'halka2'), part('H2', 'govde'),
         {'name': 'isik', 'type': 'shimmer', 'parent': 'govde', 'over': 'govde', 'x': 0, 'y': -118, 'rot': 18, 'size': [64, 340], 'z': 2},
         part('H2', 'pirilti')]
    def ring(n, t, d=0.42):
        e = r(t + d, 3)
        return {n: {'alpha': [[t, 0], [r(t + 0.05, 3), 0.95, 'out'], [r(t + d * 0.55, 3), 0.6], [e, 0]], 'sx': [[t, 0.55], [e, 1.62, 'out']], 'sy': [[t, 0.55], [e, 1.62, 'out']]}}
    # "ting": the tooth is flicked: it ducks, snaps up, and rings like a tuning fork (fast dying shiver) while two rings spread
    shiver_sx = [[0.36, 1]]; shiver_sy = [[0.36, 1]]
    for i in range(1, 11):
        a = 0.09 * (1 - i / 11.0) * (1 if i % 2 else -1); t = r(0.36 + 0.052 * i, 3)
        shiver_sx.append([t, r(1 + a, 4), 'sine']); shiver_sy.append([t, r(1 - a * 0.8, 4), 'sine'])
    shiver_sx.append([0.96, 1, 'sine']); shiver_sy.append([0.96, 1, 'sine'])
    win = {'dur': 1.02, 'tracks': merge({
        '$root': {'sy': {'layers': [[[0, 1], [0.14, 0.92, 'sine'], [0.22, 1.1, OVERSHOOT], [0.32, 1.02], [0.38, 1]], shiver_sy]},
                  'sx': {'layers': [[[0, 1], [0.14, 1.06, 'sine'], [0.22, 0.94, OVERSHOOT], [0.32, 0.99], [0.38, 1]], shiver_sx]}},
        'pirilti': {'alpha': [[0.24, 0], [0.3, 1, 'out'], [0.7, 1], [0.86, 0]], 'sx': [[0.24, 0.3], [0.46, 1.85, OVERSHOOT], [0.7, 1.5], [0.86, 0.3]],
                    'sy': [[0.24, 0.3], [0.46, 1.85, OVERSHOOT], [0.7, 1.5], [0.86, 0.3]], 'rot': [[0.24, -45], [0.86, 45, 'lin']],
                    'x': [[0.24, 0], [0.46, -30, 'out'], [0.86, -30]], 'y': [[0.24, 0], [0.46, 24, 'out'], [0.86, 24]]}},
        ring('halka1', 0.24), ring('halka2', 0.46)),
        'build': [['shimmerSweep', {'part': 'isik', 'at': 0.5, 'dur': 0.36, 'peak': 0.75}]],
        'events': [[0.22, 'sfx', 'win_tooth', {'sembol': 'H2'}], [0.22, 'fx', 'halka', {'x': 0, 'y': 0}], [0.3, 'fx', 'isilti', {'parca': 'pirilti'}]]}
    land = {'dur': 0.36, 'tracks': {
        # "tok": a heavy piece of gold: a thud, one tiny rebound, then a glint
        # rigid gold barely squashes: it bounces "tak-tik" (6 px, then 2 px) like a coin on a counter
        '$root': {'sy': [[0, 1.0], [0.03, 0.96, 'out'], [0.07, 1.0], [0.19, 0.985, 'out'], [0.23, 1.0]], 'sx': [[0, 1.0], [0.03, 1.025, 'out'], [0.07, 1.0], [0.19, 1.01, 'out'], [0.23, 1.0]],
                  'y': [[0.03, 0], [0.11, -7, 'quadOut'], [0.19, 0, 'quadIn'], [0.235, -2.5, 'quadOut'], [0.28, 0, 'quadIn']]},
        'pirilti': {'alpha': [[0.14, 0], [0.18, 0.9], [0.28, 0.6], [0.36, 0]], 'sx': [[0.14, 0.3], [0.24, 0.8, 'out'], [0.36, 0.3]], 'sy': [[0.14, 0.3], [0.24, 0.8, 'out'], [0.36, 0.3]]}},
        'events': [[0, 'sfx', 'land_tooth', {'sembol': 'H2'}]]}
    idle = {'dur': 3.5, 'loop': True, 'tracks': {
        'pirilti': {'alpha': [[0, 0], [1.6, 0], [1.7, 1, 'out'], [1.86, 1], [2.0, 0]], 'sx': [[1.6, 0.2], [1.8, 1, 'out'], [2.0, 0.2]], 'sy': [[1.6, 0.2], [1.8, 1, 'out'], [2.0, 0.2]],
                    'rot': [[1.6, 0], [2.0, 45, 'lin'], [2.1, 0, 'hold']]}}}
    return sym('H2', P, {'land': land, 'idle': idle, 'win': win})


# ---------------------------------------------------------------------------------------------------------------- H1 diamond ring
def H1():
    S = sym_parts('H1'); t = S['tas']
    P = []
    for i in range(1, 7):
        P.append(part('H1', 'diken%d' % i, parent='tas', pp=t, blend='add'))
    P += [part('H1', 'halka'), part('H1', 'tas'), part('H1', 'pirilti1'), part('H1', 'pirilti2')]
    spikes = {}
    for i in range(1, 7):
        t0 = 0.52 + 0.025 * i
        spikes['diken%d' % i] = {'alpha': [[t0, 0], [r(t0 + 0.06, 3), 1, 'out'], [0.94, 1], [1.04, 0]],
                                 'sy': [[t0, 0.2], [r(t0 + 0.14, 3), 1.25, OVERSHOOT], [0.84, 1.0], [0.94, 1.12], [1.04, 0.3, 'in']],
                                 'sx': [[t0, 0.6], [r(t0 + 0.14, 3), 1.0, 'out'], [1.04, 0.5]]}
    win = {'dur': 1.3, 'tracks': merge({
        # the stone is pressed into its setting, lifts out of the band and swells, six hard spikes of light open around it,
        # it hangs there for a moment, then drops back and seats with a squash; the band stretches after it and jiggles
        'tas': {'y': [[0, 0], [0.2, 8, 'inOut'], [0.26, 6], [0.32, 9], [0.38, 7], [0.44, 10], [0.64, -38, OVERSHOOT], [0.8, -30], [0.94, -34], [1.06, 0, 'quadIn'], [1.12, 3, 'out'], [1.2, 0]],
                'sx': [[0, 1], [0.2, 1.06, 'inOut'], [0.44, 1.08], [0.64, 1.27, OVERSHOOT], [0.94, 1.24], [1.06, 1.0, 'quadIn'], [1.12, 1.1, 'out'], [1.2, 0.98], [1.27, 1]],
                'sy': [[0, 1], [0.2, 0.9, 'inOut'], [0.44, 0.87], [0.64, 1.27, OVERSHOOT], [0.94, 1.24], [1.06, 1.04, 'quadIn'], [1.12, 0.86, 'out'], [1.2, 1.03], [1.27, 1]]},
        'halka': {'sy': [[0, 1], [0.2, 0.94, 'inOut'], [0.44, 0.91], [0.62, 1.09, 'out'], [0.94, 1.06], [1.06, 1.02], [1.13, 0.92, 'out'], [1.22, 1.03], [1.29, 1]],
                  'sx': [[0, 1], [0.2, 1.04, 'inOut'], [0.44, 1.06], [0.62, 0.96, 'out'], [0.94, 0.97], [1.13, 1.06, 'out'], [1.22, 0.985], [1.29, 1]]}},
        spikes, glint('pirilti1', 1.04, 0.26, 1.2, 60), glint('pirilti2', 1.08, 0.22, 1.1, -60)),
        'events': [[0.56, 'sfx', 'win_ring', {'sembol': 'H1'}], [0.56, 'fx', 'isin', {'parca': 'tas', 'y': -60, 'adet': 6}], [1.06, 'fx', 'isilti', {'parca': 'pirilti1'}]]}
    land = {'dur': 0.42, 'tracks': {
        # the band takes the hit; the stone hops in its setting and seats a moment later
        'halka': {'sy': [[0, 1.05], [0.07, 0.86, 'out'], [0.19, 1.05], [0.29, 0.985], [0.38, 1]], 'sx': [[0, 0.97], [0.07, 1.08, 'out'], [0.19, 0.975], [0.38, 1]]},
        'tas': {'y': [[0, 6], [0.07, 14, 'out'], [0.19, -11, 'quadOut'], [0.3, 0, 'quadIn'], [0.35, 2, 'out'], [0.42, 0]],
                'sy': [[0, 1], [0.3, 1.0], [0.35, 0.93, 'out'], [0.42, 1]], 'sx': [[0.3, 1], [0.35, 1.05, 'out'], [0.42, 1]]},
        'pirilti2': {'alpha': [[0.3, 0], [0.33, 1], [0.42, 0]], 'sx': [[0.3, 0.4], [0.36, 1.2, 'out'], [0.42, 0.4]], 'sy': [[0.3, 0.4], [0.36, 1.2, 'out'], [0.42, 0.4]]}},
        'events': [[0, 'sfx', 'land_ring', {'sembol': 'H1'}]]}
    def tw(n, t, s=1.0):
        return {n: {'alpha': [[0, 0], [t, 0], [r(t + 0.1, 3), 1, 'out'], [r(t + 0.24, 3), 1], [r(t + 0.4, 3), 0]], 'sx': [[t, 0.2], [r(t + 0.2, 3), s, 'out'], [r(t + 0.4, 3), 0.2]],
                    'sy': [[t, 0.2], [r(t + 0.2, 3), s, 'out'], [r(t + 0.4, 3), 0.2]], 'rot': [[t, 0], [r(t + 0.4, 3), 60, 'lin'], [r(t + 0.5, 3), 0, 'hold']]}}
    idle = {'dur': 4.4, 'loop': True, 'tracks': merge(tw('pirilti1', 0.9), tw('pirilti2', 2.9, 1.1))}
    return sym('H1', P, {'land': land, 'idle': idle, 'win': win})


# ---------------------------------------------------------------------------------------------------------------- W neon WILD sign
def W():
    L = ['harf_W', 'harf_I', 'harf_L', 'harf_D']; LO = 0.28
    P = [part('W', 'top1'), part('W', 'top2'), part('W', 'top3'), part('W', 'levha')] + [part('W', n) for n in L] + [
        aux('kivL', 'kivilcim', -112, -90, [66, 45], z=5, rot=200, blend='add'), aux('kivR', 'kivilcim', 112, -90, [66, 45], z=5, rot=-20, blend='add')]
    letters = {}
    for i, n in enumerate(L):
        a = [[0, 1], [0.14, LO, 'out']]; s = [[0, 1], [0.14, 0.97]]
        for run in range(3):
            t = 0.18 + run * 0.22 + i * 0.052
            a += [[r(t, 3), LO], [r(t + 0.04, 3), 1, 'out'], [r(t + 0.12, 3), LO, 'sine']]
            s += [[r(t, 3), 0.97], [r(t + 0.045, 3), 1.2 - run * 0.03, 'out'], [r(t + 0.13, 3), 0.97, 'sine']]
        a += [[0.88, LO], [0.93, 1, 'out']]; s += [[0.88, 0.97], [0.94, 1.14, 'out'], [1.06, 0.99], [1.16, 1]]
        letters[n] = {'alpha': a, 'sx': s, 'sy': [k[:] for k in s]}
    balls = {}
    for i, n in enumerate(('top1', 'top2', 'top3')):
        t = 0.3 + i * 0.13
        balls[n] = {'y': [[0, 0], [0.14, 7, 'sine'], [r(t, 3), 5], [r(t + 0.05, 3), 8, 'sine'], [r(t + 0.17, 3), -19, 'quadOut'], [r(t + 0.29, 3), 0, 'quadIn'], [r(t + 0.34, 3), -5, 'quadOut'], [r(t + 0.4, 3), 0, 'quadIn']],
                    'sy': [[t, 1], [r(t + 0.05, 3), 0.9], [r(t + 0.15, 3), 1.08, 'out'], [r(t + 0.29, 3), 1.0], [r(t + 0.31, 3), 0.88, 'out'], [r(t + 0.4, 3), 1]]}
    def kv(n, t, dx):
        return {n: {'alpha': [[t, 0], [r(t + 0.04, 3), 1], [r(t + 0.16, 3), 0.8], [r(t + 0.26, 3), 0]], 'x': [[t, 0], [r(t + 0.26, 3), dx, 'out']], 'y': [[t, 0], [r(t + 0.26, 3), -12, 'out']],
                    'sx': [[t, 0.3], [r(t + 0.1, 3), 1.1, 'out'], [r(t + 0.26, 3), 0.5]], 'sy': [[t, 0.3], [r(t + 0.1, 3), 1.0, 'out'], [r(t + 0.26, 3), 0.5]]}}
    win = {'dur': 1.2, 'tracks': merge(letters, balls, {
        # the tubes go dark, then a running light crosses W-I-L-D three times (each tube swells as it fires); the sign kicks at
        # every pass, the three gold balls jump one after the other; all tubes fire together at the end and sparks leave the corners
        'levha': {'sy': [[0, 1], [0.14, 0.88, 'sine'], [0.22, 1.08, 'out'], [0.36, 0.99], [0.44, 1.06, 'out'], [0.58, 0.99], [0.66, 1.05, 'out'], [0.84, 0.97], [0.94, 1.09, 'out'], [1.06, 0.985], [1.16, 1]],
                  'sx': [[0, 1], [0.14, 0.96, 'sine'], [0.22, 1.05, 'out'], [0.36, 0.995], [0.44, 1.04, 'out'], [0.58, 0.995], [0.66, 1.035, 'out'], [0.84, 1.0], [0.94, 1.06, 'out'], [1.06, 0.99], [1.16, 1]]}},
        kv('kivL', 0.9, -22), kv('kivR', 0.9, 22)),
        'events': [[0.18, 'fx', 'neon', {'tur': 1}], [0.4, 'fx', 'neon', {'tur': 2}], [0.62, 'fx', 'neon', {'tur': 3}], [0.9, 'fx', 'kivilcim', {'x': -112, 'y': -90, 'adet': 5}], [0.9, 'fx', 'kivilcim', {'x': 112, 'y': -90, 'adet': 5}]]}
    lit = {}
    for i, n in enumerate(L):                                     # the tubes strike one after the other, 60 ms apart
        t = 0.1 + i * 0.06
        lit[n] = {'alpha': [[0, 0.2], [t, 0.2], [r(t + 0.03, 3), 1, 'out'], [r(t + 0.07, 3), 0.45], [r(t + 0.12, 3), 1]],
                  'sx': [[t, 1], [r(t + 0.04, 3), 1.1, 'out'], [r(t + 0.14, 3), 1]], 'sy': [[t, 1], [r(t + 0.04, 3), 1.1, 'out'], [r(t + 0.14, 3), 1]]}
    land = {'dur': 0.44, 'tracks': merge(lit, {
        'levha': {'sy': [[0, 1.03], [0.06, 0.93, 'out'], [0.16, 1.02], [0.26, 1]], 'sx': [[0, 0.98], [0.06, 1.03, 'out'], [0.16, 0.995], [0.26, 1]]},
        'top1': {'y': [[0, -12], [0.12, 9, 'out'], [0.24, -5], [0.34, 2], [0.42, 0]]}, 'top2': {'y': [[0, -12], [0.15, 10, 'out'], [0.27, -5], [0.37, 2], [0.44, 0]]}, 'top3': {'y': [[0, -12], [0.18, 9, 'out'], [0.3, -5], [0.39, 2], [0.44, 0]]}}),
        'events': [[0, 'sfx', 'land_wild', {'sembol': 'W'}]]}
    idle = {'dur': 5.8, 'loop': True, 'tracks': {
        # a tired neon tube: one letter drops out for a moment now and then; the balls bob out of step
        'harf_L': {'alpha': [[0, 1], [2.2, 1], [2.24, 0.25, 'out'], [2.3, 1], [2.36, 0.4], [2.44, 1], [5.8, 1]]},
        'harf_W': {'alpha': [[0, 1], [4.6, 1], [4.64, 0.3, 'out'], [4.74, 1], [5.8, 1]]},
        'top1': {'y': [[0, 0], [0.9, 4], [1.8, 0], [5.8, 0]]}, 'top2': {'y': [[0, 0], [1.6, 0], [2.5, 4], [3.4, 0], [5.8, 0]]}, 'top3': {'y': [[0, 0], [3.4, 0], [4.3, 4], [5.2, 0], [5.8, 0]]}}}
    antic = {'dur': 0.6, 'loop': True, 'tracks': {
        # a transformer under load: the sign shivers, the tubes pump
        'levha': {'sy': [[0, 1.02], [0.15, 1.05], [0.3, 1.02], [0.45, 1.055], [0.6, 1.02]], 'sx': [[0, 0.99], [0.15, 0.975], [0.3, 0.99], [0.45, 0.97], [0.6, 0.99]]},
        'harf_W': {'alpha': [[0, 1], [0.15, 0.55], [0.3, 1], [0.6, 1]]}, 'harf_I': {'alpha': [[0, 1], [0.1, 1], [0.25, 0.55], [0.4, 1], [0.6, 1]]},
        'harf_L': {'alpha': [[0, 1], [0.2, 1], [0.35, 0.55], [0.5, 1], [0.6, 1]]}, 'harf_D': {'alpha': [[0, 0.8], [0.3, 1], [0.45, 0.55], [0.6, 0.8]]},
        'top1': {'y': [[0, 0], [0.1, -4], [0.2, 0], [0.6, 0]]}, 'top2': {'y': [[0, 0], [0.2, 0], [0.3, -4], [0.4, 0], [0.6, 0]]}, 'top3': {'y': [[0, 0], [0.4, 0], [0.5, -4], [0.6, 0]]}}}
    return sym('W', P, {'land': land, 'idle': idle, 'win': win, 'anticipate': antic})


# ---------------------------------------------------------------------------------------------------------------- S BONUS pawn ticket
def S_():
    rays = ['isin%d' % i for i in range(1, 7)]
    cen = (17.4, 0.0)
    P = []
    import math
    for n in rays:
        p = part('S', n, blend='add'); P.append(p)
    P += [part('S', 'fis'), part('S', 'kocan'), part('S', 'damga'), part('S', 'delik1', z=5), part('S', 'delik2', z=5),
          aux('halka', 'halka', 33.6, -2.9, [134, 131], z=4, tint='#20131a')]
    def out(n, k):                                        # push a ray away from the middle of the ticket by k of its distance
        p = next(q for q in P if q['name'] == n); return r((p['x'] - cen[0]) * k), r((p['y'] - cen[1]) * k)
    ray_win = {}
    for i, n in enumerate(rays):
        t = 0.46 + 0.03 * i; dx, dy = out(n, 0.3)
        ray_win[n] = {'alpha': [[t, 0], [r(t + 0.06, 3), 1, 'out'], [0.98, 1], [1.12, 0]],
                      'sx': [[t, 0.4], [r(t + 0.16, 3), 1.3, OVERSHOOT], [0.82, 1.15], [0.98, 1.25], [1.12, 0.5, 'in']], 'sy': [[t, 0.4], [r(t + 0.16, 3), 1.3, OVERSHOOT], [0.82, 1.15], [0.98, 1.25], [1.12, 0.5, 'in']],
                      'x': [[t, r(-dx * 0.6)], [r(t + 0.16, 3), dx, 'out'], [0.98, dx], [1.12, 0]], 'y': [[t, r(-dy * 0.6)], [r(t + 0.16, 3), dy, 'out'], [0.98, dy], [1.12, 0]]}
    def hole(n, t):
        return {n: {'alpha': [[t, 0], [r(t + 0.03, 3), 1]], 'sx': [[t, 2.6], [r(t + 0.09, 3), 1, 'out']], 'sy': [[t, 2.6], [r(t + 0.09, 3), 1, 'out']]}}
    win = {'dur': 1.3, 'tracks': merge(ray_win, hole('delik1', 0.3), hole('delik2', 0.4), {
        # trigger: the BONUS stamp is lifted and slammed, a punch goes through the ticket twice, the stub tears off along the
        # perforation and drops away, the ticket swells and its rays shoot out of the cell. Ends punched and without its stub.
        'damga': {'sx': [[0, 1], [0.2, 1.3, 'inOut'], [0.28, 0.9, 'quadIn'], [0.36, 1.06, 'out'], [0.46, 1]], 'sy': [[0, 1], [0.2, 1.3, 'inOut'], [0.28, 0.9, 'quadIn'], [0.36, 1.06, 'out'], [0.46, 1]],
                  'y': [[0, 0], [0.2, -18, 'inOut'], [0.28, 3, 'quadIn'], [0.36, 0]], 'rot': [[0, 0], [0.2, -5, 'inOut'], [0.28, 0, 'quadIn']]},
        'fis': {'sy': [[0, 1], [0.2, 1.04, 'inOut'], [0.29, 0.88, 'out'], [0.38, 1.02], [0.46, 1]], 'sx': [[0, 1], [0.2, 0.98, 'inOut'], [0.29, 1.07, 'out'], [0.38, 0.99], [0.46, 1]]},
        '$root': {'sy': [[0.38, 1], [0.44, 0.93, 'sine'], [0.62, 1.18, OVERSHOOT], [0.82, 1.13], [0.98, 1.15], [1.1, 0.96, 'inOut'], [1.2, 1.015], [1.28, 1]],
                  'sx': [[0.38, 1], [0.44, 1.05, 'sine'], [0.62, 1.15, OVERSHOOT], [0.82, 1.11], [0.98, 1.13], [1.1, 0.99, 'inOut'], [1.2, 1.005], [1.28, 1]]},
        'kocan': {'x': [[0.42, 0], [0.5, -5, 'out'], [0.74, 6], [0.82, 0, 'lin']], 'y': [[0.2, 0], [0.31, -12, 'out'], [0.44, -9], [0.74, 80, 'quadIn'], [0.82, 0, 'lin']],
                  'rot': [[0.2, 0], [0.31, 5, 'out'], [0.44, 3], [0.74, -14, 'quadIn'], [0.82, 0, 'lin']], 'alpha': [[0.58, 1], [0.72, 0]]},
        'halka': {'alpha': [[0.27, 0], [0.3, 0.7], [0.5, 0]], 'sx': [[0.27, 0.5], [0.5, 1.7, 'out']], 'sy': [[0.27, 0.3], [0.5, 1.0, 'out']]}}),
        'events': [[0.28, 'sfx', 'scatter_land_3', {'sembol': 'S', 'tetik': True}], [0.28, 'fx', 'murekkep', {'parca': 'damga'}], [0.3, 'fx', 'konfeti', {'parca': 'delik1', 'adet': 6}],
                   [0.4, 'fx', 'konfeti', {'parca': 'delik2', 'adet': 6}], [0.46, 'fx', 'kocan_dusme', {'parca': 'kocan'}], [0.5, 'fx', 'isin', {'parca': 'fis', 'adet': 6}]]}
    ray_land = {}
    for i, n in enumerate(rays):
        t = 0.1 + 0.02 * i
        ray_land[n] = {'alpha': [[t, 0], [r(t + 0.05, 3), 1, 'out'], [0.36, 0.9], [0.5, 0]], 'sx': [[t, 0.3], [r(t + 0.12, 3), 1.15, OVERSHOOT], [0.5, 0.8]], 'sy': [[t, 0.3], [r(t + 0.12, 3), 1.15, OVERSHOOT], [0.5, 0.8]]}
    land = {'dur': 0.5, 'tracks': merge(ray_land, {
        # the ticket slaps down, the stamp hits it from 1.6x with a ring of ink, the rays open behind it
        '$root': {'sy': [[0, 1.05], [0.07, 0.9, 'out'], [0.18, 1.04], [0.28, 0.99], [0.38, 1]], 'sx': [[0, 0.96], [0.07, 1.07, 'out'], [0.18, 0.98], [0.38, 1]]},
        'damga': {'sx': [[0, 1.42], [0.1, 0.92, 'quadIn'], [0.18, 1.06, 'out'], [0.28, 1]], 'sy': [[0, 1.6], [0.1, 0.92, 'quadIn'], [0.18, 1.06, 'out'], [0.28, 1]], 'alpha': [[0, 0.3], [0.06, 1]]},
        'halka': {'alpha': [[0.09, 0], [0.12, 0.75], [0.34, 0]], 'sx': [[0.09, 0.6], [0.34, 1.6, 'out']], 'sy': [[0.09, 0.35], [0.34, 0.95, 'out']]},
        'kocan': {'y': [[0, -5], [0.1, 4, 'out'], [0.22, -1], [0.32, 0]]}}),
        'events': [[0, 'sfx', 'scatter_land_1', {'sembol': 'S', 'sira': True}], [0.1, 'fx', 'murekkep', {'parca': 'damga'}]]}
    ray_idle = {}
    for i, n in enumerate(rays):                               # the rays breathe one after the other, clockwise
        t = [0, 1, 3, 5, 4, 2].index(i) * 0.5 + 0.2
        ray_idle[n] = {'alpha': [[0, 0], [t, 0], [r(t + 0.3, 3), 0.85, 'sine'], [r(t + 0.75, 3), 0, 'sine'], [3.6, 0]], 'sx': [[t, 0.7], [r(t + 0.3, 3), 1.1, 'sine'], [r(t + 0.75, 3), 0.7, 'sine']],
                       'sy': [[t, 0.7], [r(t + 0.3, 3), 1.1, 'sine'], [r(t + 0.75, 3), 0.7, 'sine']]}
    idle = {'dur': 3.6, 'loop': True, 'tracks': merge(ray_idle, {'kocan': {'y': [[0, 0], [1.5, 0], [1.75, 4], [2.1, 0], [3.6, 0]]}})}
    ray_an = {}
    for i, n in enumerate(rays):
        ph = (i % 3) * 0.1
        ray_an[n] = {'alpha': [[0, 0.35], [r(0.1 + ph, 3), 1, 'sine'], [r(0.35 + ph, 3), 0.35, 'sine'], [0.66, 0.35]], 'sx': [[0, 0.9], [r(0.1 + ph, 3), 1.25, 'sine'], [r(0.35 + ph, 3), 0.9, 'sine'], [0.66, 0.9]],
                     'sy': [[0, 0.9], [r(0.1 + ph, 3), 1.25, 'sine'], [r(0.35 + ph, 3), 0.9, 'sine'], [0.66, 0.9]]}
    antic = {'dur': 0.66, 'loop': True, 'tracks': merge(ray_an, {
        # the ticket strains upwards and trembles, the stamp throbs, the stub flaps
        'fis': {'sy': [[0, 1.04], [0.11, 1.08], [0.22, 1.04], [0.33, 1.085], [0.44, 1.04], [0.55, 1.08], [0.66, 1.04]], 'sx': [[0, 0.985], [0.11, 0.965], [0.22, 0.985], [0.33, 0.96], [0.44, 0.985], [0.55, 0.965], [0.66, 0.985]]},
        'damga': {'sx': [[0, 1.04], [0.165, 1.12], [0.33, 1.04], [0.495, 1.12], [0.66, 1.04]], 'sy': [[0, 1.04], [0.165, 1.12], [0.33, 1.04], [0.495, 1.12], [0.66, 1.04]], 'y': [[0, -6], [0.66, -6]]},
        'kocan': {'rot': [[0, -2], [0.165, 3], [0.33, -2], [0.495, 3], [0.66, -2]], 'y': [[0, -4], [0.66, -4]]}})}
    return sym('S', P, {'land': land, 'idle': idle, 'win': win, 'anticipate': antic})


# ---------------------------------------------------------------------------------------------------------------- X1 price tag (Tag Sale overlay, sits in a cell)
TIERS = [  # multiplier value from, tint, texture, scale  (the number itself is drawn by the scene)
    {'kademe': 1, 'en_az': 2, 'tint': '#FFF3D6', 'tex': 'etiket', 'olcek': 1.0},
    {'kademe': 2, 'en_az': 10, 'tint': '#FFE066', 'tex': 'etiket', 'olcek': 1.1},
    {'kademe': 3, 'en_az': 50, 'tint': '#FF9A3C', 'tex': 'etiket', 'olcek': 1.2},
    {'kademe': 4, 'en_az': 100, 'tint': '#FF4A3C', 'tex': 'etiket', 'olcek': 1.3},
    {'kademe': 5, 'en_az': 250, 'tint': '#FFFFFF', 'tex': 'etiket_siyah', 'olcek': 1.4}]


def X1():
    # the tag hangs from a loop of string pinned to the top right corner of the cell; pin at (64, -84), the tag is 76 x 119 units
    P = [{'name': 'ip', 'x': 64, 'y': -86, 'size': [38, 39], 'pivot': [0.5, 0.05], 'z': 1, 'tex': 'ip', 'arc': [-12, 12]},
         {'name': 'etiket', 'x': 64, 'y': -58, 'rot': 6, 'size': [76, 119], 'pivot': [0.45, 0.13], 'z': 2, 'tex': 'etiket', 'arc': [-14, 14]},
         aux('isilti', 'pirilti4', 62, -8, [90, 88], z=3)]
    win = {'dur': 1.0, 'tracks': merge({
        # the string is pulled taut, snaps back, the tag jumps, turns over like a card (twice) and lands back on its string
        'ip': {'sy': [[0, 1], [0.2, 1.35, 'inOut'], [0.27, 0.6, 'out'], [0.6, 0.8], [0.72, 1.25, 'out'], [0.84, 0.95], [0.94, 1]]},
        'etiket': {'y': [[0, 0], [0.2, 9, 'inOut'], [0.36, -34, 'quadOut'], [0.56, -30], [0.7, 6, 'quadIn'], [0.8, -2, 'out'], [0.9, 0]],
                   'sx': [[0, 1], [0.24, 1.0], [0.33, 0.0, 'sine'], [0.42, 1.25, 'sine'], [0.51, 0.0, 'sine'], [0.6, 1.2, 'sine'], [0.7, 1.0], [0.75, 1.1, 'out'], [0.88, 1]],
                   'sy': [[0, 1], [0.2, 1.08, 'inOut'], [0.36, 1.25, 'out'], [0.6, 1.2], [0.7, 1.05], [0.75, 0.85, 'out'], [0.86, 1.03], [0.96, 1]],
                   'rot': [[0, 0], [0.2, -3], [0.7, -3], [0.78, 4.2, 'out'], [0.88, -1.8], [0.96, 0]]}},
        glint('isilti', 0.4, 0.36, 1.1, 80)),
        'events': [[0.24, 'sfx', 'mult_snap', {'sembol': 'X1'}], [0.33, 'fx', 'etiket_yuz', {'parca': 'etiket'}], [0.7, 'fx', 'murekkep', {'parca': 'etiket'}]]}
    land = {'dur': 0.46, 'tracks': {
        # "snap": slapped onto the cell from 1.5x, squashes, then swings out on its string
        'etiket': {'sx': [[0, 1.5], [0.08, 1.12, 'quadIn'], [0.14, 0.94, 'out'], [0.24, 1]], 'sy': [[0, 1.5], [0.08, 0.84, 'quadIn'], [0.16, 1.06, 'out'], [0.26, 1]],
                   'rot': [[0.08, 0], [0.18, 5, 'out'], [0.28, -3], [0.38, 1.3], [0.46, 0]], 'alpha': [[0, 0.2], [0.06, 1]]},
        'ip': {'sy': [[0, 0.7], [0.1, 1.2, 'out'], [0.22, 1]]}},
        'events': [[0.08, 'sfx', 'tag_stick', {'sembol': 'X1'}], [0.08, 'fx', 'toz', {'parca': 'etiket'}]]}
    idle = {'dur': 2.6, 'loop': True, 'tracks': {'etiket': {'rot': [[0, -3.2], [1.3, 3.2], [2.6, -3.2]], 'y': [[0, 0], [0.65, 1.5], [1.3, 0], [1.95, 1.5], [2.6, 0]]},
                                                 'ip': {'rot': [[0, -3.2], [1.3, 3.2], [2.6, -3.2]]}}}
    antic = {'dur': 0.5, 'loop': True, 'tracks': {'etiket': {'rot': [[0, -2.5], [0.125, 2.5], [0.25, -2.5], [0.375, 2.5], [0.5, -2.5]], 'sy': [[0, 1.05], [0.25, 1.09], [0.5, 1.05]], 'sx': [[0, 1.05], [0.25, 1.08], [0.5, 1.05]]},
                                                  'ip': {'sy': [[0, 1.1], [0.25, 1.2], [0.5, 1.1]]}}}
    pop = {'dur': 0.4, 'tracks': {                             # end of Tag Sale: the tag is torn off the cell
        'etiket': {'y': [[0, 0], [0.12, 7, 'sine'], [0.4, -70, 'quadIn']], 'sx': [[0, 1], [0.12, 1.08], [0.4, 0.5]], 'sy': [[0, 1], [0.12, 0.9], [0.4, 0.5]], 'rot': [[0.12, 0], [0.4, -5]], 'alpha': [[0.2, 1], [0.38, 0]]},
        'ip': {'sy': [[0, 1], [0.12, 1.3], [0.2, 0.5, 'out']], 'alpha': [[0.14, 1], [0.24, 0]]}}}
    d = sym('X1', P, {'land': land, 'idle': idle, 'win': win, 'anticipate': antic, 'pop': pop})
    d['base'] = [64, -86]
    d['kademeler'] = TIERS
    d['yazi'] = {'parca': 'etiket', 'x': 4, 'y': 62, 'w': 58, 'h': 48, 'not': 'number box in the tag part, relative to its pivot (definition units)'}
    return d


# ---------------------------------------------------------------------------------------------------------------- X2 I.O.U. slip
def X2():
    P = [aux('toz', 'toz', 0, 78, [110, 60], z=0),
         {'name': 'kagit', 'x': 0, 'y': 76, 'size': [128, 152], 'pivot': [0.5, 1], 'z': 1, 'tex': 'iou_pusula'},
         aux('isilti', 'pirilti4', 40, -46, [70, 68], z=3)]
    win = {'dur': 0.96, 'tracks': merge({
        # filed: the slip is lifted (and curls), comes down hard on the spike, flaps three times and lies still
        '$root': {'y': [[0, 0], [0.22, -14, 'inOut'], [0.31, 12, 'quadIn'], [0.42, -3, 'out'], [0.52, 0]],
                  'sy': [[0, 1], [0.22, 1.06, 'inOut'], [0.31, 0.68, 'quadIn'], [0.42, 1.06, 'out'], [0.52, 1]],
                  'sx': [[0, 1], [0.22, 0.93, 'inOut'], [0.31, 1.2, 'quadIn'], [0.42, 0.97, 'out'], [0.52, 1]]},
        'kagit': {'sy': [[0.42, 1], [0.54, 0.94], [0.66, 1.035], [0.78, 0.985], [0.9, 1]], 'sx': [[0.42, 1], [0.54, 1.05], [0.66, 0.975], [0.78, 1.012], [0.9, 1]],
                  'rot': [[0, 0], [0.22, -2, 'inOut'], [0.31, 0, 'quadIn'], [0.42, 2.2, 'out'], [0.54, -1.4], [0.66, 0.8], [0.78, 0]]},
        'toz': {'alpha': [[0.3, 0], [0.34, 0.8], [0.5, 0.4], [0.62, 0]], 'sx': [[0.3, 0.5], [0.62, 1.4, 'out']], 'sy': [[0.3, 0.5], [0.62, 1.1, 'out']]}},
        glint('isilti', 0.34, 0.3, 0.9, 60)),
        'events': [[0.31, 'sfx', 'iou_stick', {'sembol': 'X2'}], [0.31, 'fx', 'toz', {'x': 0, 'y': 76}]]}
    land = {'dur': 0.4, 'tracks': {
        # it comes out of the loupe: unrolls upwards from its foot and flaps
        'kagit': {'sy': [[0, 0.1], [0.16, 1.14, 'out'], [0.26, 0.95], [0.34, 1.02], [0.4, 1]], 'sx': [[0, 0.6], [0.12, 1.06, 'out'], [0.26, 0.98], [0.4, 1]],
                  'rot': [[0, -5], [0.16, 3, 'out'], [0.28, -1.5], [0.4, 0]], 'alpha': [[0, 0], [0.05, 1]]}},
        'events': [[0, 'fx', 'isilti', {'parca': 'kagit'}]]}
    idle = {'dur': 3.0, 'loop': True, 'tracks': {'kagit': {'sx': [[0, 1], [0.8, 0.975], [1.5, 1], [3.0, 1]], 'rot': [[0, 0], [0.8, 1.3], [1.5, -0.8], [2.2, 0], [3.0, 0]]}}}
    antic = {'dur': 0.48, 'loop': True, 'tracks': {                # waiting to be filed: the slip strains upward and flutters
        'kagit': {'sy': [[0, 1.04], [0.12, 1.08], [0.24, 1.04], [0.36, 1.075], [0.48, 1.04]], 'sx': [[0, 0.98], [0.12, 0.96], [0.24, 0.98], [0.36, 0.965], [0.48, 0.98]],
                  'rot': [[0, -1.5], [0.12, 1.5], [0.24, -1.5], [0.36, 1.2], [0.48, -1.5]]}}}
    d = sym('X2', P, {'land': land, 'idle': idle, 'win': win, 'anticipate': antic})
    d['base'] = [0, 76]
    d['yazi'] = {'parca': 'kagit', 'x': 0, 'y': -70, 'w': 86, 'h': 56, 'not': 'number box in the paper part, relative to its pivot (definition units)'}
    return d


ALL = {'L1': L1, 'L2': L2, 'L3': L3, 'L4': L4, 'L5': L5, 'H4': H4, 'H3': H3, 'H2': H2, 'H1': H1, 'W': W, 'S': S_, 'X1': X1, 'X2': X2}
