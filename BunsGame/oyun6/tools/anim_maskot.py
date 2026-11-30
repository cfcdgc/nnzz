"""BG6 Eye Owe You: the one-eyed pawnbroker as three kukla.js puppets that share one coordinate space (the 1280 x 720 design
scene; (0, 0) of every definition = scene centre (640, 360), so each view sits at (640, 360) at scale 1):

  maskot.json      behind the board frame : shoulders, ears, eye (white, iris, pupils, lids), head, brow, sweat/tear/vein, back of the left hand
  maskot_on.json   in front of the frame  : nose + the four fingers of the left hand. Two invisible proxies (bas_iz, elL_iz) replay the
                   head's and the hand's tracks, so the nose and fingers move exactly with them (same states, same clock)
  maskot_lup.json  in front of everything : right arm, telescope tubes, loupe ring + glass, price tag on its string. One state per lens
                   cell (travel -> held), plus snap-off / empty-string states, plus additive clips (tremble, pulse, tag flip)

The scene MUST create maskot + maskot_on in the same frame and send every tepki() to both (see game/anim/OKU.md).
Rest poses come from art/parcalar.json (scene coordinates of the cut parts)."""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PJ = json.load(open(os.path.join(ROOT, 'art', 'parcalar.json'), encoding='utf-8'))
T = PJ['tasarim']; M = {p['ad']: p for p in PJ['maskot']}
CX, CY = 640.0, 360.0
OV = [0.32, 0, 0.25, 1.35]            # leaves rest smoothly, overshoots at the end
SNAP = [0.5, 0, 0.75, 0.2]            # fast in, hard stop (no overshoot)
# full close: upper lid +41 (its top edge stays out of the socket); the lower lid's top edge is concave, so the 37 px of the art
# notes leave a slit in the middle (seen in the 1:1 frames, 26 Nov) -> 46 px (art notes allow up to 60). karar: ajan
SHUT_LO = -46


def r(v, n=2):
    return round(v, n)


def wp(ad):
    """world (scene) position of a part's pivot"""
    p = M[ad]; return (p['konum'][0] + p['pivot'][0], p['konum'][1] + p['pivot'][1])


def part(ad, parent=None, pw=None, name=None, **kw):
    """pw = the parent's pivot in scene coordinates (proxies and re-parented parts pass it explicitly)"""
    p = M[ad]; x, y = wp(ad)
    if parent: px, py = pw if pw else wp(parent)
    else: px, py = CX, CY
    d = {'name': name or ad, 'x': r(x - px), 'y': r(y - py), 'size': [r(p['boyut'][0], 1), r(p['boyut'][1], 1)],
         'pivot': [r(p['pivot'][0] / p['boyut'][0], 4), r(p['pivot'][1] / p['boyut'][1], 4)], 'z': p['z'], 'tex': ad}
    if parent: d['parent'] = parent
    if p['gizli']: d['hide'] = True; d['aux'] = True
    d.update(kw)
    return d


def proxy(name, world, parent=None, pw=None, z=0):
    """invisible joint: carries a transform for its children (alpha 0 would hide the children too, so it draws an empty shape)"""
    px, py = pw if parent else (CX, CY)
    d = {'name': name, 'x': r(world[0] - px), 'y': r(world[1] - py), 'size': [4, 4], 'pivot': [0.5, 0.5], 'z': z, 'aux': True,
         'ph': {'shape': 'rect', 'color': '#000000', 'alpha': 0}}
    if parent: d['parent'] = parent
    return d


def ch(*keys):
    return [list(k) for k in keys]


def wobble(t0, t1, amp, n, base=0.0, decay=True):
    """n half-swings between t0 and t1 around `base`, ending exactly on base (for trembles)"""
    out = [[r(t0, 3), base]]
    for i in range(1, n):
        a = amp * ((1 - i / n) if decay else 1)
        out.append([r(t0 + (t1 - t0) * i / n, 3), r(base + (a if i % 2 else -a), 3)])
    out.append([r(t1, 3), base])
    return out


def merge(*ds):
    o = {}
    for d in ds:
        for k, v in d.items():
            o.setdefault(k, {}).update(v)
    return o


# =============================================================================================================== parts
HEAD = wp('bas'); HAND = wp('elL'); EAR = {'kulakL': -1, 'kulakR': 1}
EAR_SPRING = {'stiffness': 85, 'damping': 6.5, 'gain': 1.3, 'rotGain': 1, 'max': 13}


def parts_back():
    P = [part('omuz'),
         part('bas'),
         part('kulakL', 'bas', arc=[-14, 14], dir=-100, len=95, spring=EAR_SPRING),
         part('kulakR', 'bas', arc=[-14, 14], dir=-80, len=95, spring=EAR_SPRING),
         part('goz_aki', 'bas'), part('goz_kanli', 'bas'),
         part('iris', 'goz_aki'), part('bebek', 'iris'), part('bebek_fis', 'iris'),
         part('kapak_ust', 'bas'), part('kapak_alt', 'bas'),
         part('kas', 'bas', arc=[-8, 8]),
         part('ter', 'bas'), part('gozyasi', 'bas'), part('damar', 'bas'),
         part('elL')]
    return P


def parts_front():
    P = [proxy('bas_iz', HEAD, z=0), proxy('elL_iz', HAND, z=0),
         part('burun', 'bas_iz', pw=HEAD)]
    for i in range(1, 5):
        P.append(part('parmak%d' % i, 'elL_iz', pw=HAND))
    return P


BACK = {p['name'] for p in parts_back()}
FRONT_OWN = {'burun', 'parmak1', 'parmak2', 'parmak3', 'parmak4'}
FINGERS = ['parmak1', 'parmak2', 'parmak3', 'parmak4']


# =============================================================================================================== mascot clips
# lids: kapak_ust +y closes (41 = shut), kapak_alt -y closes (SHUT_LO = shut); -9 / +7 = wide open. Iris travel <= 20 px.
# the brow sits at the top edge of the screen: raising it more than ~5 px pushes it out of view, so expressions use its tilt.
def taps(t0, order=(3, 2, 1, 0), gap=0.09, lift=-6, up=0.06):
    """the fingers drum on the rail one after the other (outer finger first): lift, slap down, small squash"""
    out = {}
    for j, i in enumerate(order):
        t = t0 + j * gap
        out[FINGERS[i]] = {'y': [[r(t, 3), 0], [r(t + up, 3), lift, 'out'], [r(t + up + 0.05, 3), 0.8, 'quadIn'], [r(t + up + 0.11, 3), 0]],
                           'sy': [[r(t + up + 0.03, 3), 1], [r(t + up + 0.06, 3), 0.93, 'out'], [r(t + up + 0.14, 3), 1]]}
    return out


def count_bills(t0, passes, dur=0.32):
    """counting notes: first and second finger flick in turn, fast, like thumbing through a wad"""
    out = {'parmak1': {'y': [[r(t0, 3), 0]], 'sy': [[r(t0, 3), 1]]}, 'parmak2': {'y': [[r(t0, 3), 0]], 'sy': [[r(t0, 3), 1]]}}
    for k in range(passes):
        for j, f in enumerate(('parmak1', 'parmak2')):
            t = t0 + k * dur + j * dur / 2
            out[f]['y'] += [[r(t + 0.05, 3), -5, 'out'], [r(t + 0.11, 3), 1, 'quadIn'], [r(t + 0.16, 3), 0]]
            out[f]['sy'] += [[r(t + 0.08, 3), 0.9, 'out'], [r(t + 0.16, 3), 1]]
    return out


def idle():
    return {'dur': 4.2, 'loop': True, 'tracks': {
        'bas': {'y': [[0, 0], [2.1, -2, 'sine'], [4.2, 0, 'sine']]},
        'kas': {'y': [[0, 0], [2.3, -1, 'sine'], [4.2, 0, 'sine']]},
        'elL': {'y': [[0, 0], [2.0, -1, 'sine'], [4.2, 0, 'sine']]}},
        'layers': {'breath': 1, 'blink': 1, 'look': 1}}


def kulak_silk():          # fidget (additive): one ear flicks, the other answers a beat later
    return {'dur': 0.62, 'tracks': {'kulakL': {'rot': [[0, 0], [0.07, -9, 'out'], [0.2, 3], [0.32, -1], [0.45, 0]]},
                                    'kulakR': {'rot': [[0.12, 0], [0.19, 7, 'out'], [0.32, -2.5], [0.46, 1], [0.62, 0]]}}}


def kas_kalk():            # fidget: the brow lifts on one end, a sceptical look at the board
    return {'dur': 0.9, 'tracks': {'kas': {'rot': [[0, 0], [0.18, -5, 'out'], [0.6, -5], [0.9, 0]], 'y': [[0, 0], [0.18, -4, 'out'], [0.6, -4], [0.9, 0]]},
                                   'kapak_ust': {'y': [[0, 0], [0.2, 6], [0.6, 6], [0.9, 0]]}}}


def tikirti():             # fidget on the front puppet: the fingers drum the rail (4 hits)
    return {'dur': 0.66, 'tracks': taps(0.0), 'events': [[0.07, 'sfx', 'finger_tap', {'bekleme': 1.5}]]}


def ekspertiz():
    # appraisal: leans in, the eye narrows to a slit (upper lid down, lower lid up), the brow drops and tilts, the pupil tightens;
    # the scene points the gaze (bak) at the lens cell and plays maskot_lup "titre" at the same moment
    return {'dur': 1.05, 'tracks': {
        'bas': {'y': [[0, 0], [0.08, -1.5, 'sine'], [0.3, 4, OV], [0.78, 3.5], [1.05, 0, 'sine']]},
        'kapak_ust': {'y': [[0, 0], [0.08, -3], [0.26, 17, OV], [0.78, 16], [1.0, 0, 'sine']]},
        'kapak_alt': {'y': [[0, 0], [0.1, 2], [0.28, -24, OV], [0.78, -22], [1.0, 0, 'sine']]},
        'kas': {'y': [[0, 0], [0.08, -2], [0.24, 6, 'out'], [0.8, 6], [1.05, 0]], 'rot': [[0, 0], [0.24, 4, 'out'], [0.52, 2.5], [0.8, 4], [1.05, 0]]},
        'bebek': {'sx': [[0, 1], [0.26, 0.72, 'out'], [0.8, 0.72], [1.02, 1]], 'sy': [[0, 1], [0.26, 0.72, 'out'], [0.8, 0.72], [1.02, 1]]},
        'burun': {'y': [[0, 0], [0.3, 3, 'out'], [0.78, 3], [1.0, 0]]}},
        'events': [[0.08, 'sfx', 'ogre_hmm', {'bekleme': 4}]],
        'layers': {'blink': 0, 'look': 1, 'breath': 1}}


HOLD_POSE = {'bas': -4, 'kapak_ust': -9, 'kapak_alt': 7, 'kas': -4, 'bebek': 0.45, 'kulak': 6, 'finger': 3}


def beklenti():            # entry (gasp) -> beklenti_tut
    H = HOLD_POSE; tr = {
        'bas': {'y': [[0, 0], [0.1, 1.5, 'sine'], [0.3, H['bas'] - 1.5, OV], [0.4, H['bas']]]},
        'kapak_ust': {'y': [[0, 0], [0.1, 4], [0.26, H['kapak_ust'], 'out'], [0.4, H['kapak_ust']]]},
        'kapak_alt': {'y': [[0, 0], [0.1, -3], [0.26, H['kapak_alt'], 'out'], [0.4, H['kapak_alt']]]},
        'kas': {'y': [[0, 0], [0.1, 2], [0.24, H['kas'] - 2, OV], [0.4, H['kas']]]},
        'bebek': {'sx': [[0, 1], [0.12, 1.1], [0.3, H['bebek'], 'out'], [0.4, H['bebek']]], 'sy': [[0, 1], [0.12, 1.1], [0.3, H['bebek'], 'out'], [0.4, H['bebek']]]},
        'kulakL': {'rot': [[0, 0], [0.28, -H['kulak'], 'out'], [0.4, -H['kulak']]]}, 'kulakR': {'rot': [[0, 0], [0.28, H['kulak'], 'out'], [0.4, H['kulak']]]}}
    for i, f in enumerate(FINGERS):
        tr[f] = {'y': [[0, 0], [r(0.1 + 0.03 * i, 3), -3, 'out'], [r(0.24 + 0.03 * i, 3), H['finger'] + 1, 'quadIn'], [0.4, H['finger']]],
                 'sy': [[0, 1], [r(0.24 + 0.03 * i, 3), 0.93], [0.4, 0.95]]}
    return {'dur': 0.4, 'tracks': tr, 'events': [[0.02, 'sfx', 'ogre_gasp']], 'layers': {'blink': 0, 'look': 1, 'breath': 0.3}}


def beklenti_tut():        # held: wide eye, pin pupil, ears up, fingers squeeze the rail and tremble, a bead of sweat runs down
    H = HOLD_POSE; d = 1.2
    tr = {'bas': {'y': wobble(0, d, 0.7, 8, H['bas'], decay=False)},
          'kapak_ust': {'y': [[0, H['kapak_ust']], [d, H['kapak_ust']]]}, 'kapak_alt': {'y': [[0, H['kapak_alt']], [d, H['kapak_alt']]]},
          'kas': {'y': wobble(0, d, 0.8, 4, H['kas'], decay=False)},
          'bebek': {'sx': [[0, H['bebek']], [0.6, 0.5], [d, H['bebek']]], 'sy': [[0, H['bebek']], [0.6, 0.5], [d, H['bebek']]]},
          'iris': {'x': wobble(0, d, 0.9, 12, 0, decay=False)},
          'kulakL': {'rot': [[0, -H['kulak']], [d, -H['kulak']]]}, 'kulakR': {'rot': [[0, H['kulak']], [d, H['kulak']]]},
          'ter': {'y': [[0, 0], [0.15, 0], [1.0, 17, 'quadIn'], [1.1, 17], [d, 0, 'lin']], 'alpha': [[0, 0], [0.15, 1, 'out'], [0.8, 1], [1.02, 0], [d, 0]],
                  'sy': [[0.15, 0.8], [0.6, 1.1], [1.0, 1.25]]}}
    for i, f in enumerate(FINGERS):
        tr[f] = {'y': wobble(i * 0.05, d - 0.15 + i * 0.05, 0.7, 6, H['finger'], decay=False), 'sy': [[0, 0.95], [d, 0.95]]}
        tr[f]['y'] = [[0, H['finger']]] + tr[f]['y'] + ([[d, H['finger']]] if tr[f]['y'][-1][0] < d else [])
    return {'dur': d, 'loop': True, 'tracks': tr, 'layers': {'blink': 0, 'look': 1, 'breath': 0.3}}


def kayip():
    # "nothing to pay": a shrug (shoulders up, head rides along), a slow eye roll up and over, then the smug half-lid and a
    # lifted brow end; the fingers rattle once
    tr = {'omuz': {'y': [[0, 0], [0.12, 2, 'sine'], [0.32, -9, OV], [0.62, -9], [0.8, 1, 'quadIn'], [0.92, -1], [1.05, 0]]},
          'bas': {'y': [[0, 0], [0.15, 2, 'sine'], [0.35, -7, OV], [0.64, -7], [0.83, 1, 'quadIn'], [0.95, -0.5], [1.08, 0]]},
          'elL': {'y': [[0, 0], [0.18, 1], [0.38, -3, 'out'], [0.66, -3], [0.85, 0]]},
          'iris': {'x': [[0, 0], [0.25, 7, 'sine'], [0.44, 0, 'sine'], [0.62, -8, 'sine'], [0.84, -3], [1.15, 0]],
                   'y': [[0, 0], [0.25, -12, 'sine'], [0.44, -21, 'sine'], [0.62, -12, 'sine'], [0.84, -2], [1.15, 0]]},
          'kapak_ust': {'y': [[0, 0], [0.35, 5], [0.62, 5], [0.86, 18, 'sine'], [1.2, 18], [1.45, 0, 'sine']]},
          'kapak_alt': {'y': [[0, 0], [0.86, -4], [1.2, -4], [1.45, 0]]},
          'kas': {'rot': [[0, 0], [0.3, -6, 'out'], [0.95, -6], [1.35, 0]], 'y': [[0, 0], [0.3, -5, 'out'], [0.95, -5], [1.35, 0]]}}
    tr.update(taps(0.9, gap=0.06, lift=-5, up=0.05))
    return {'dur': 1.45, 'tracks': tr, 'events': [[0.12, 'sfx', 'ogre_smug', {'bekleme': 5}], [0.95, 'sfx', 'finger_tap', {'bekleme': 1.5}]],
            'layers': {'blink': 0, 'look': 0, 'breath': 1}}


def kucuk_kazanc():
    # a small win off the lens: the eye opens a little, glances down-left at the cash register, two fingers thumb one note,
    # a slow half-blink and a sigh
    tr = {'kapak_ust': {'y': [[0, 0], [0.06, 3], [0.2, -7, OV], [0.7, -6], [0.92, 20, 'sine'], [1.05, 20], [1.3, 0, 'sine']]},
          'kapak_alt': {'y': [[0, 0], [0.2, 5, 'out'], [0.7, 5], [0.92, -16, 'sine'], [1.05, -16], [1.3, 0]]},
          'iris': {'x': [[0, 0], [0.22, 1], [0.4, -12, 'inOut'], [0.72, -12], [0.95, 0, 'sine']], 'y': [[0, 0], [0.4, 6, 'inOut'], [0.72, 6], [0.95, 0]],
                   'sx': [[0, 1], [0.2, 1.08, 'out'], [0.8, 1.08], [1.1, 1]], 'sy': [[0, 1], [0.2, 1.08, 'out'], [0.8, 1.08], [1.1, 1]]},
          'kas': {'y': [[0, 0], [0.2, -4, 'out'], [0.8, -4], [1.15, 0]]},
          'omuz': {'y': [[0, 0], [0.85, 0], [1.0, 3, 'sine'], [1.3, 0, 'sine']]},
          'bas': {'y': [[0, 0], [0.85, 0], [1.02, 2, 'sine'], [1.3, 0, 'sine']]}}
    tr.update(count_bills(0.36, 1))
    return {'dur': 1.3, 'tracks': tr, 'events': [[0.4, 'sfx', 'finger_tap', {'bekleme': 1.5}], [0.88, 'sfx', 'ogre_sigh', {'bekleme': 5}]],
            'layers': {'blink': 0, 'look': 0, 'breath': 1}}


def odeme_acisi(tear=False):
    # a win through the lens is paid by the pawnbroker: a flinch, then the eye pops wide, the pupil shrinks to a pin, the white
    # goes bloodshot, a vein throbs on the brow, the ears flare; (x50 and up: a tear runs down under the eye)
    d = 2.0 if tear else 1.6; e = d - 0.3
    tr = {'bas': {'y': [[0, 0], [0.1, 2.5, 'sine'], [0.26, -6, OV], [0.5, -4], [0.8, -5], [e, -4], [d, 0, 'sine']]},
          'omuz': {'y': [[0, 0], [0.1, 1.5], [0.26, -4, OV], [e, -3], [d, 0]]},
          'kapak_ust': {'y': [[0, 0], [0.1, 8, 'out'], [0.24, -9, OV], [e, -9], [d, 0, 'sine']]},
          'kapak_alt': {'y': [[0, 0], [0.1, -6, 'out'], [0.24, 7, OV], [e, 7], [d, 0, 'sine']]},
          'iris': {'sx': [[0, 1], [0.1, 0.96], [0.26, 1.14, OV], [e, 1.12], [d, 1]], 'sy': [[0, 1], [0.1, 0.96], [0.26, 1.14, OV], [e, 1.12], [d, 1]],
                   'x': [[0, 0], [0.3, 0]] + wobble(0.3, e, 1.0, 14, 0)[1:]},
          'bebek': {'sx': [[0, 1], [0.12, 1.1], [0.26, 0.45, 'out'], [e, 0.45], [d, 1]], 'sy': [[0, 1], [0.12, 1.1], [0.26, 0.45, 'out'], [e, 0.45], [d, 1]]},
          'goz_kanli': {'alpha': [[0, 0], [0.14, 0], [0.34, 1, 'out'], [e, 1], [d, 0]]},
          'damar': {'alpha': [[0, 0], [0.16, 0], [0.22, 1, 'out'], [e - 0.1, 1], [e + 0.1, 0]],
                    'sx': [[0.16, 0.3], [0.3, 1.25, 'out'], [0.4, 1], [0.6, 1.18, 'out'], [0.72, 1], [0.95, 1.15, 'out'], [1.08, 1]],
                    'sy': [[0.16, 0.3], [0.3, 1.25, 'out'], [0.4, 1], [0.6, 1.18, 'out'], [0.72, 1], [0.95, 1.15, 'out'], [1.08, 1]]},
          'kas': {'y': [[0, 0], [0.1, 3], [0.24, -5, OV], [e, -4], [d, 0]], 'rot': [[0, 0], [0.1, 3], [0.24, -6, OV], [0.6, -3], [e, -5], [d, 0]]},
          'kulakL': {'rot': [[0, 0], [0.26, -9, OV], [e, -6], [d, 0]]}, 'kulakR': {'rot': [[0, 0], [0.26, 9, OV], [e, 6], [d, 0]]}}
    for i, f in enumerate(FINGERS):
        tr[f] = {'y': [[0, 0], [r(0.12 + 0.02 * i, 3), -4, 'out'], [r(0.24 + 0.02 * i, 3), 3, 'quadIn']] + wobble(0.4 + 0.04 * i, e, 0.8, 10, 3)[1:] + [[d, 0]],
                 'sy': [[0.22, 1], [0.3, 0.92, 'out'], [e, 0.95], [d, 1]]}
    ev = [[0.12, 'sfx', 'ogre_pain', {'semis_kademe': True}]]
    if tear:
        tr['gozyasi'] = {'alpha': [[0, 0], [0.5, 0], [0.62, 1, 'out'], [1.45, 1], [1.7, 0]], 'y': [[0.5, 0], [0.7, 4], [1.6, 34, 'quadIn']],
                         'sy': [[0.5, 0.6], [0.7, 1], [1.2, 1.2]]}
    return {'dur': d, 'tracks': tr, 'events': ev, 'layers': {'blink': 0, 'look': 0.4, 'breath': 0.5}}


def acgozluluk():
    # two BONUS tickets are on the board: the pupil turns into a ticket, the ears prick up, the head rises, the eye opens wide
    tr = {'bas': {'y': [[0, 0], [0.1, 1.5, 'sine'], [0.3, -6, OV], [1.0, -6], [1.3, 0, 'sine']]},
          'kulakL': {'rot': [[0, 0], [0.22, -10, OV], [1.0, -9], [1.3, 0]], 'sy': [[0, 1], [0.22, 1.08, OV], [1.0, 1.08], [1.3, 1]]},
          'kulakR': {'rot': [[0.04, 0], [0.26, 10, OV], [1.0, 9], [1.3, 0]], 'sy': [[0.04, 1], [0.26, 1.08, OV], [1.0, 1.08], [1.3, 1]]},
          'kapak_ust': {'y': [[0, 0], [0.1, 6], [0.26, -9, OV], [1.05, -8], [1.3, 0]]},
          'kapak_alt': {'y': [[0, 0], [0.1, -4], [0.26, 6, OV], [1.05, 6], [1.3, 0]]},
          'kas': {'y': [[0, 0], [0.24, -5, OV], [1.05, -4], [1.3, 0]], 'rot': [[0, 0], [0.24, 6, OV], [1.05, 5], [1.3, 0]]},
          'iris': {'sx': [[0, 1], [0.3, 1.12, OV], [0.5, 1.06], [0.7, 1.1], [1.1, 1.08], [1.3, 1]], 'sy': [[0, 1], [0.3, 1.12, OV], [0.5, 1.06], [0.7, 1.1], [1.1, 1.08], [1.3, 1]]},
          'bebek': {'alpha': [[0, 1], [0.16, 1], [0.26, 0], [1.08, 0], [1.2, 1]]},
          'bebek_fis': {'alpha': [[0.16, 0], [0.26, 1], [1.08, 1], [1.2, 0]], 'sx': [[0.16, 0.6], [0.32, 1.25, OV], [0.46, 1]], 'sy': [[0.16, 0.6], [0.32, 1.25, OV], [0.46, 1]]}}
    for k in range(3):                                         # greedy finger rub: the two inner fingers rub against each other
        for j, f in enumerate(('parmak3', 'parmak2')):
            t = 0.35 + k * 0.2 + j * 0.1
            tr.setdefault(f, {'x': [[0.3, 0]], 'y': [[0.3, 0]]})
            tr[f]['x'] += [[r(t + 0.05, 3), 2.5 if j else -2.5, 'out'], [r(t + 0.1, 3), 0]]
            tr[f]['y'] += [[r(t + 0.05, 3), -3, 'out'], [r(t + 0.1, 3), 0]]
    return {'dur': 1.3, 'tracks': tr, 'events': [[0.08, 'sfx', 'ogre_greed']], 'layers': {'blink': 0, 'look': 0.5, 'breath': 1}}


def buyuk_kazanc():
    # big win tiers (BIG / HUGE DEAL): the eye grows, then he cannot help counting: the fingers thumb notes three times while
    # the eye and the head turn towards the cash register (left), sweat runs, then the shoulders sag
    d = 2.2
    tr = {'kapak_ust': {'y': [[0, 0], [0.12, 8, 'out'], [0.34, -9, OV], [1.6, -8], [1.85, 14, 'sine'], [2.0, 14], [d, 0, 'sine']]},
          'kapak_alt': {'y': [[0, 0], [0.12, -6, 'out'], [0.34, 7, OV], [1.6, 6], [1.85, -6], [d, 0]]},
          'iris': {'sx': [[0, 1], [0.12, 0.95], [0.34, 1.16, OV], [1.6, 1.12], [d, 1]], 'sy': [[0, 1], [0.12, 0.95], [0.34, 1.16, OV], [1.6, 1.12], [d, 1]],
                   'x': [[0, 0], [0.45, 0], [0.62, -15, 'inOut'], [0.95, -15], [1.1, -2, 'inOut'], [1.25, -2], [1.4, -15, 'inOut'], [1.7, -15], [2.0, 0, 'sine']],
                   'y': [[0, 0], [0.45, 0], [0.62, 8, 'inOut'], [0.95, 8], [1.1, 0, 'inOut'], [1.25, 0], [1.4, 8, 'inOut'], [1.7, 8], [2.0, 0]]},
          'bebek': {'sx': [[0, 1], [0.34, 1.2, OV], [1.6, 1.15], [d, 1]], 'sy': [[0, 1], [0.34, 1.2, OV], [1.6, 1.15], [d, 1]]},
          'bas': {'y': [[0, 0], [0.12, 2, 'sine'], [0.34, -5, OV], [1.6, -4], [1.9, 3, 'sine'], [d, 0]],
                  'rot': [[0, 0], [0.5, 0], [0.7, -2.2, 'inOut'], [1.7, -2.2], [2.0, 0, 'sine']]},
          'kas': {'y': [[0, 0], [0.34, -5, OV], [1.6, -4], [1.9, 2], [d, 0]], 'rot': [[0, 0], [0.34, 4, OV], [0.7, -4, 'inOut'], [1.6, -4], [d, 0]]},
          'omuz': {'y': [[0, 0], [0.34, -3, OV], [1.6, -2], [1.9, 4, 'sine'], [d, 0, 'sine']]},
          'kulakL': {'rot': [[0, 0], [0.34, -8, OV], [1.6, -6], [d, 0]]}, 'kulakR': {'rot': [[0, 0], [0.34, 8, OV], [1.6, 6], [d, 0]]},
          'ter': {'alpha': [[0, 0], [0.6, 0], [0.72, 1, 'out'], [1.5, 1], [1.7, 0]], 'y': [[0.6, 0], [1.6, 19, 'quadIn']], 'sy': [[0.6, 0.8], [1.2, 1.2]]},
          'elL': {'x': [[0, 0], [0.5, 0], [0.7, -5, 'inOut'], [1.6, -5], [1.9, 0, 'sine']]}}
    tr.update(count_bills(0.62, 3))
    return {'dur': d, 'tracks': tr, 'events': [[0.16, 'sfx', 'ogre_sob'], [0.67, 'sfx', 'finger_tap'], [1.0, 'sfx', 'finger_tap'], [1.32, 'sfx', 'finger_tap']],
            'layers': {'blink': 0, 'look': 0, 'breath': 0.5}}


def cokus():
    # top tier (DAYLIGHT ROBBERY, max win): the eye squeezes shut, tears, the head sinks, the left hand pounds the rail three times
    d = 2.4
    tr = {'kapak_ust': {'y': [[0, 0], [0.1, -6, 'out'], [0.3, 41, SNAP], [1.85, 41], [2.15, 0, 'sine']]},
          'kapak_alt': {'y': [[0, 0], [0.1, 5, 'out'], [0.3, SHUT_LO, SNAP], [1.85, SHUT_LO], [2.15, 0, 'sine']]},
          'bas': {'y': [[0, 0], [0.12, -3, 'sine'], [0.36, 8, 'out'], [0.5, 6], [0.72, 8], [0.94, 6], [1.16, 8], [1.9, 7], [d, 0, 'sine']]},
          'omuz': {'y': [[0, 0], [0.36, 6, 'out'], [0.5, 4], [0.72, 6], [0.94, 4], [1.16, 6], [1.9, 5], [d, 0]]},
          'kas': {'y': [[0, 0], [0.3, -3, OV], [1.9, -3], [d, 0]], 'rot': [[0, 0], [0.3, -7, OV], [1.9, -6], [d, 0]]},
          'gozyasi': {'alpha': [[0, 0], [0.35, 0], [0.45, 1, 'out'], [1.2, 1], [1.4, 0], [1.5, 0], [1.6, 1], [2.1, 1], [2.3, 0]],
                      'y': [[0.35, 0], [1.3, 34, 'quadIn'], [1.45, 34], [1.5, 0, 'lin'], [2.25, 30, 'quadIn']], 'sy': [[0.35, 0.6], [0.6, 1.1]]},
          'elL': {'y': [[0, 0], [0.3, 0], [0.42, -16, 'out'], [0.52, 2, 'quadIn'], [0.64, -14, 'out'], [0.74, 2, 'quadIn'], [0.86, -12, 'out'], [0.96, 2, 'quadIn'], [1.1, 0]]}}
    for i, f in enumerate(FINGERS):
        tr[f] = {'sy': [[0.5, 1], [0.53, 0.86, 'out'], [0.62, 1], [0.72, 1], [0.75, 0.86, 'out'], [0.84, 1], [0.94, 1], [0.97, 0.86, 'out'], [1.08, 1]],
                 'y': [[0.3, 0], [0.42, -3 - i * 0.5, 'out'], [0.52, 0, 'quadIn']]}
    ev = [[0.2, 'sfx', 'ogre_sob']] + [[t, 'fx', 'ray_vurus', {'parca': 'parmak2', 'guc': g}] for t, g in ((0.52, 3), (0.74, 3), (0.96, 4))]
    return {'dur': d, 'tracks': tr, 'events': ev, 'layers': {'blink': 0, 'look': 0, 'breath': 0.3}}


BONUS = {'bas': -3, 'kapak_ust': 12, 'kapak_alt': -6, 'kas_y': -3, 'kas_rot': -5, 'kulak': 5}


def bonus_giris():
    # bonus entry, "the note is stamped": the hand rises off the rail and slams down like a rubber stamp (the scene stamps the
    # I.O.U. / ticket there), the eye narrows, then lights up greedily and the pupil becomes a ticket -> bonus_durus
    B = BONUS
    tr = {'elL': {'y': [[0, 0], [0.28, -20, 'out'], [0.36, 3, 'quadIn'], [0.46, -2], [0.56, 0]]},
          'bas': {'y': [[0, 0], [0.28, 2, 'sine'], [0.36, 5, 'quadIn'], [0.5, 0], [0.8, B['bas'] - 1, OV], [1.6, B['bas']]]},
          'kapak_ust': {'y': [[0, 0], [0.28, 15, 'out'], [0.5, 15], [0.75, -6, OV], [1.1, -5], [1.4, B['kapak_ust'], 'sine'], [1.6, B['kapak_ust']]]},
          'kapak_alt': {'y': [[0, 0], [0.28, -16, 'out'], [0.5, -16], [0.75, 5, OV], [1.1, 4], [1.4, B['kapak_alt'], 'sine'], [1.6, B['kapak_alt']]]},
          'kas': {'y': [[0, 0], [0.28, 6, 'out'], [0.5, 6], [0.75, -5, OV], [1.1, -4], [1.6, B['kas_y']]], 'rot': [[0, 0], [0.28, 5], [0.5, 5], [0.75, B['kas_rot'], OV], [1.6, B['kas_rot']]]},
          'kulakL': {'rot': [[0, 0], [0.75, -B['kulak'] - 3, OV], [1.6, -B['kulak']]]}, 'kulakR': {'rot': [[0, 0], [0.75, B['kulak'] + 3, OV], [1.6, B['kulak']]]},
          'bebek': {'alpha': [[0, 1], [0.66, 1], [0.76, 0], [1.6, 0]]},
          'bebek_fis': {'alpha': [[0.66, 0], [0.76, 1], [1.6, 1]], 'sx': [[0.66, 0.6], [0.84, 1.25, OV], [1.0, 1]], 'sy': [[0.66, 0.6], [0.84, 1.25, OV], [1.0, 1]]}}
    for i, f in enumerate(FINGERS):
        tr[f] = {'sy': [[0, 1], [0.28, 0.9], [0.36, 0.8, 'quadIn'], [0.46, 1.04, 'out'], [0.56, 1]], 'y': [[0, 0], [0.3, -1], [0.36, 1, 'quadIn'], [0.5, 0]]}
    return {'dur': 1.6, 'tracks': tr, 'events': [[0.36, 'fx', 'senet_damga', {'parca': 'parmak2'}], [0.36, 'fx', 'sarsinti', {'guc': 4}], [0.6, 'sfx', 'ogre_smug']],
            'layers': {'blink': 0, 'look': 0.3, 'breath': 1}}


def bonus_durus():         # held in the bonus: smug half-lid, ticket pupil, ears up, brow cocked, slow breathing
    B = BONUS; d = 3.2
    return {'dur': d, 'loop': True, 'tracks': {
        'bas': {'y': [[0, B['bas']], [1.6, B['bas'] - 2, 'sine'], [d, B['bas'], 'sine']]},
        'kapak_ust': {'y': [[0, B['kapak_ust']], [1.7, B['kapak_ust'] + 2], [d, B['kapak_ust']]]}, 'kapak_alt': {'y': [[0, B['kapak_alt']], [d, B['kapak_alt']]]},
        'kas': {'y': [[0, B['kas_y']], [1.6, B['kas_y'] - 1], [d, B['kas_y']]], 'rot': [[0, B['kas_rot']], [d, B['kas_rot']]]},
        'kulakL': {'rot': [[0, -B['kulak']], [d, -B['kulak']]]}, 'kulakR': {'rot': [[0, B['kulak']], [d, B['kulak']]]},
        'bebek': {'alpha': [[0, 0], [d, 0]]}, 'bebek_fis': {'alpha': [[0, 1], [d, 1]]},
        'elL': {'y': [[0, 0], [1.6, -1, 'sine'], [d, 0, 'sine']]}},
        'layers': {'blink': 0.6, 'look': 1, 'breath': 1}}


def deftere_yaz():
    # I.O.U. Spins: a value goes into the ledger. He looks down-left at the spike, narrows the eye, nods twice "noted" while the
    # second finger scribbles on the rail
    tr = {'iris': {'x': [[0, 0], [0.18, -16, 'inOut'], [1.2, -16], [1.45, 0, 'sine']], 'y': [[0, 0], [0.18, 12, 'inOut'], [1.2, 12], [1.45, 0]]},
          'bas': {'y': [[0, 0], [0.4, 0], [0.55, 4, 'out'], [0.7, 0], [0.85, 3, 'out'], [1.0, 0]]},
          'kas': {'y': [[0, 0], [0.2, 5, 'out'], [1.2, 5], [1.45, 0]], 'rot': [[0, 0], [0.2, 3], [1.2, 3], [1.45, 0]]},
          'kapak_ust': {'y': [[0, 0], [0.2, 12, 'out'], [1.2, 12], [1.45, 0]]},
          'kapak_alt': {'y': [[0, 0], [0.2, -6], [1.2, -6], [1.45, 0]]},
          'parmak2': {'x': [[0.3, 0], [0.4, 3], [0.5, -2], [0.6, 3], [0.7, -2], [0.8, 2], [0.95, 0]],
                      'y': [[0.3, 0], [0.35, -4, 'out'], [0.45, -1], [0.55, -4], [0.65, -1], [0.75, -4], [0.9, 0]], 'sy': [[0.3, 1], [0.4, 0.95], [0.9, 0.95], [1.0, 1]]}}
    return {'dur': 1.45, 'tracks': tr, 'events': [[0.1, 'sfx', 'ogre_hmm', {'bekleme': 4}], [0.3, 'fx', 'iou_yaz', {'parca': 'parmak2'}]],
            'layers': {'blink': 0, 'look': 0, 'breath': 1}}


def durtulme():            # the player pokes the eye: hard blink, frown, head jerks back, ears flick (scene points bak() at the touch)
    tr = {'kapak_ust': {'y': [[0, 0], [0.05, 41, 'out'], [0.2, 41], [0.42, 0, 'sine']]},
          'kapak_alt': {'y': [[0, 0], [0.05, SHUT_LO, 'out'], [0.2, SHUT_LO], [0.42, 0, 'sine']]},
          'kas': {'y': [[0, 0], [0.06, 7, 'out'], [0.55, 7], [0.8, 0]], 'rot': [[0, 0], [0.06, 5, 'out'], [0.55, 5], [0.8, 0]]},
          'bas': {'y': [[0, 0], [0.06, -5, 'out'], [0.2, -3], [0.45, 1], [0.6, 0]]},
          'kulakL': {'rot': [[0, 0], [0.08, -8, 'out'], [0.3, 2], [0.5, 0]]}, 'kulakR': {'rot': [[0, 0], [0.08, 8, 'out'], [0.3, -2], [0.5, 0]]}}
    tr.update(taps(0.2, order=(0, 1), gap=0.05, lift=-4, up=0.04))
    return {'dur': 0.8, 'tracks': tr, 'events': [[0, 'sfx', 'ogre_poke']], 'layers': {'blink': 0, 'look': 1, 'breath': 1}}


def uyuklama():            # 15 s idle: the lid sinks, the head droops, then he startles awake
    tr = {'kapak_ust': {'y': [[0, 0], [1.6, 24, 'sine'], [2.0, 20], [2.6, 36, 'sine'], [2.9, 36], [3.0, -9, 'out'], [3.3, -4], [3.6, 0]]},
          'kapak_alt': {'y': [[0, 0], [1.6, -8], [2.6, -14], [2.9, -14], [3.0, 6, 'out'], [3.6, 0]]},
          'bas': {'y': [[0, 0], [2.6, 6, 'sine'], [2.9, 6], [3.02, -5, 'out'], [3.3, 1], [3.6, 0]]},
          'kas': {'y': [[0, 0], [2.6, 4], [2.9, 4], [3.0, -5, 'out'], [3.4, 0]], 'rot': [[2.9, 0], [3.0, 5, 'out'], [3.4, 0]]},
          'omuz': {'y': [[0, 0], [2.6, 4, 'sine'], [2.95, 4], [3.05, -3, 'out'], [3.5, 0]]},
          'iris': {'y': [[0, 0], [2.6, 6], [2.9, 6], [3.05, 0, 'out']]},
          'bebek': {'sx': [[0, 1], [2.9, 1], [3.02, 0.5, 'out'], [3.5, 1]], 'sy': [[0, 1], [2.9, 1], [3.02, 0.5, 'out'], [3.5, 1]]},
          'elL': {'y': [[0, 0], [2.6, 2], [2.95, 2], [3.05, -4, 'out'], [3.4, 0]]}}
    tr.update(taps(3.06, gap=0.05, lift=-5, up=0.04))
    return {'dur': 3.6, 'tracks': tr, 'events': [[0.3, 'sfx', 'ogre_snore']], 'layers': {'blink': 0, 'look': 0, 'breath': 1}}


CLIPS = {'idle': idle, 'ekspertiz': ekspertiz, 'beklenti': beklenti, 'beklenti_tut': beklenti_tut, 'kayip': kayip, 'kucuk_kazanc': kucuk_kazanc,
         'odeme_acisi': lambda: odeme_acisi(False), 'odeme_acisi_x50': lambda: odeme_acisi(True), 'acgozluluk': acgozluluk,
         'buyuk_kazanc': buyuk_kazanc, 'cokus': cokus, 'bonus_giris': bonus_giris, 'bonus_durus': bonus_durus, 'deftere_yaz': deftere_yaz,
         'durtulme': durtulme, 'uyuklama': uyuklama}
STATES = {'idle': {},
          'ekspertiz': {'priority': 2}, 'beklenti': {'priority': 2, 'next': 'beklenti_tut'}, 'beklenti_tut': {'priority': 2, 'loop': True},
          'kayip': {'priority': 2}, 'kucuk_kazanc': {'priority': 2}, 'odeme_acisi': {'priority': 3}, 'odeme_acisi_x50': {'priority': 3},
          'acgozluluk': {'priority': 2}, 'buyuk_kazanc': {'priority': 4}, 'cokus': {'priority': 5},
          'bonus_giris': {'priority': 5, 'next': 'bonus_durus'}, 'bonus_durus': {'priority': 1, 'loop': True},
          'deftere_yaz': {'priority': 2}, 'durtulme': {'priority': 3}, 'uyuklama': {'priority': 1}}


def split_tracks(tr, front):
    """front puppet: the two proxies replay the head's / hand's tracks + its own parts; back puppet: everything else"""
    if not front:
        return {k: v for k, v in tr.items() if k in BACK}
    out = {k: v for k, v in tr.items() if k in FRONT_OWN}
    if 'bas' in tr: out['bas_iz'] = tr['bas']
    if 'elL' in tr: out['elL_iz'] = tr['elL']
    return out


def build_mascot(front):
    clips = {}
    for n, fn in CLIPS.items():
        c = fn(); c = dict(c); c['tracks'] = split_tracks(c['tracks'], front)
        if front:
            c['events'] = [e for e in c.get('events', []) if e[2] == 'finger_tap' or e[1] == 'fx' and (e[3] or {}).get('parca', '').startswith('parmak')]
            c.pop('layers', None)
        else:
            c['events'] = [e for e in c.get('events', []) if not (e[2] == 'finger_tap' or e[1] == 'fx' and (e[3] or {}).get('parca', '').startswith('parmak'))]
        if not c['events']: c.pop('events')
        if not c['tracks']:        # a state with nothing to move on this puppet still needs its clip (same length keeps both in step)
            c['tracks'] = {('bas_iz' if front else 'bas'): {'y': [[0, 0], [c['dur'], 0]]}}
        clips[n] = c
    if front:
        clips['tikirti'] = tikirti()
        st = {k: dict(v) for k, v in STATES.items()}
        st['idle']['fidgets'] = [{'clip': 'tikirti', 'every': [3, 6.5]}]
        st['bonus_durus']['fidgets'] = [{'clip': 'tikirti', 'every': [3.5, 7]}]
        return {'name': 'maskot_on', 'size': [1280, 720], 'base': [0, 360], 'fade': 0.14, 'parts': parts_front(), 'clips': clips,
                'initial': 'idle', 'states': st}
    clips['kulak_silk'] = kulak_silk(); clips['kas_kalk'] = kas_kalk()
    st = {k: dict(v) for k, v in STATES.items()}
    st['idle']['fidgets'] = [{'clip': 'kulak_silk', 'every': [5, 9]}, {'clip': 'kas_kalk'}]
    st['bonus_durus']['fidgets'] = [{'clip': 'kulak_silk', 'every': [4, 8]}]
    layers = {'breath': {'period': 4.2, 'parts': {'omuz': {'y': -2.5}, 'kulakL': {'rot': -1.2, 'lag': 0.12}, 'kulakR': {'rot': 1.2, 'lag': 0.12}}},
              'blink': {'every': [3, 5.5], 'dur': 0.15, 'double': 0.18, 'parts': {'kapak_ust': {'y': 41}, 'kapak_alt': {'y': SHUT_LO}}},
              'look': {'origin': 'goz_aki', 'range': 420, 'speed': 8, 'wander': {'every': [2.5, 6], 'amount': 0.55, 'hold': [0.7, 1.8]},
                       'parts': {'iris': {'x': 15, 'y': 11}}}}
    return {'name': 'maskot', 'size': [1280, 720], 'base': [0, 360], 'fade': 0.14, 'parts': parts_back(), 'clips': clips, 'layers': layers,
            'initial': 'idle', 'states': st}


# =============================================================================================================== loupe puppet
MZ = T['mercek']; COLX = MZ['sutun_merkez_x']; ROWY = MZ['satir_merkez_y']; LC = (MZ['merkez'][0], MZ['merkez'][1])
LUP = (wp('lup_halka')[0], wp('lup_halka')[1])          # ring centre at rest (cell [2, 1])
ARM = wp('kolR')
TUP = {k: wp(k) for k in ('tup1', 'tup2', 'tup3')}       # right ends (pivots)


def parts_lup():
    P = [part('kolR'),
         part('tup1', 'kolR'), part('tup2', 'kolR'),                     # both tubes ride on the fist (tup2 slides inside tup1)
         proxy('lup', LUP, z=58),
         part('tup3', 'lup', pw=LUP),                                    # the thinnest tube is fixed to the ring's handle
         part('lup_halka', 'lup', pw=LUP),
         part('cam', 'lup_halka'), part('cam_hilal', 'lup_halka'),
         part('ip', 'lup', pw=LUP, arc=[-16, 16], dir=90, len=20, spring={'stiffness': 160, 'damping': 9, 'gain': 0.8, 'max': 14}),
         part('etiket', 'ip', arc=[-26, 26], dir=90, len=58, spring={'stiffness': 75, 'damping': 4.5, 'gain': 1.1, 'max': 24})]
    return P


def lens_targets():
    """name -> (centre x, centre y, ring scale, tag scale)"""
    t = {}
    for c in range(3):
        for rr in range(4):
            t['h%d%d' % (c, rr)] = (COLX[c], ROWY[rr], 1.0, 1.0)
    for c in range(2):
        for rr in range(3):
            t['p%d%d' % (c, rr)] = ((COLX[c] + COLX[c + 1]) / 2, (ROWY[rr] + ROWY[rr + 1]) / 2, 2.0, 1.15)
    t['teklif'] = (COLX[1], (ROWY[0] + ROWY[3]) / 2, 2.4, 1.3)          # Final Offer: one big lens over reels 1-3
    return t


def pose(cx, cy, s, ts):
    """channel offsets that put the ring centre on (cx, cy) at ring scale s; the arm slides to the row, the tubes telescope"""
    dx, dy = cx - LUP[0], cy - LUP[1]
    edge = 66.0 * (s - 1)                                   # the ring's handle moves out when the ring grows
    dxe = dx + edge
    st = 1 + max(0.0, -dxe - 150) / 78 * 0.06              # long reach: both tubes stretch a little (<= 6 %), the nest overlap stays >= 15 px
    return {'kolR': {'y': dy}, 'tup1': {'sx': st}, 'tup2': {'x': dxe / 2, 'sx': st},
            'lup': {'x': dx, 'y': dy}, 'tup3': {'x': edge},
            'lup_halka': {'sx': s, 'sy': s},
            'ip': {'x': 62.8 * (s - 1), 'y': 39.2 * (s - 1)}, 'etiket': {'sx': ts, 'sy': ts}}


def held(P, d, tag=True):
    tr = {}
    for p, chs in P.items():
        for c, v in chs.items():
            tr.setdefault(p, {})[c] = [[0, r(v, 3)], [d, r(v, 3)]]
    hov = [[0, 0], [d / 2, -1.5, 'sine'], [d, 0, 'sine']]
    tr['kolR']['y'] = [[k[0], r(P['kolR']['y'] + k[1], 3)] + k[2:] for k in hov]
    tr['lup']['y'] = [[k[0], r(P['lup']['y'] + k[1], 3)] + k[2:] for k in hov]
    tr['cam_hilal'] = {'alpha': [[0, 1], [d * 0.35, 0.7, 'sine'], [d * 0.7, 1, 'sine'], [d, 1]]}
    tr['etiket']['rot'] = [[0, -1.5], [d / 2, 1.5, 'sine'], [d, -1.5, 'sine']]
    if not tag:
        tr['etiket']['alpha'] = [[0, 0], [d, 0]]
        tr['ip']['sy'] = [[0, 0.85], [d, 0.85]]
    return tr


def git(P, key):
    """travel to the cell (the state crossfade carries the arm along a straight path), the ring lifts a little mid-way, sets down
    on the cell with a squash, the arm recoils, the glass glints; then the tag flips over and shows its new value"""
    d = 0.62; tr = {}
    for p, chs in P.items():
        for c, v in chs.items():
            tr.setdefault(p, {})[c] = [[0, r(v, 3)], [d, r(v, 3)]]
    s = P['lup_halka']['sx']; ts = P['etiket']['sx']
    tr['lup_halka']['sx'] = tr['lup_halka']['sy'] = [[0, s], [0.12, r(s * 1.08, 3), 'sine'], [0.24, r(s * 0.94, 3), 'quadIn'], [0.33, r(s * 1.03, 3), 'out'], [0.44, s]]
    tr['kolR']['x'] = [[0, 0], [0.22, 0], [0.27, 3, 'out'], [0.36, -1], [0.46, 0]]
    tr['tup2']['x'] = [[0, r(P['tup2']['x'], 3)], [0.22, r(P['tup2']['x'], 3)], [0.28, r(P['tup2']['x'] + 2.5, 3), 'out'], [0.38, r(P['tup2']['x'] - 1, 3)], [0.48, r(P['tup2']['x'], 3)]]
    tr['cam_hilal'] = {'sx': [[0.22, 1], [0.3, 1.5, 'out'], [0.46, 1]], 'sy': [[0.22, 1], [0.3, 1.5, 'out'], [0.46, 1]]}
    tr['etiket']['sx'] = [[0, ts], [0.26, ts], [0.33, 0, 'in'], [0.42, r(ts * 1.1, 3), 'out'], [0.52, ts]]
    tr['etiket']['alpha'] = [[0, 1], [d, 1]]
    tr['ip']['sy'] = [[0, 1], [d, 1]]
    ev = [[0, 'sfx', 'lens_slide', {'hucre': key}], [0.24, 'fx', 'odak', {'parca': 'lup_halka'}], [0.33, 'sfx', 'tag_flip', {'kademe': 'sahne'}],
          [0.33, 'fx', 'etiket_yaz', {'parca': 'etiket'}]]
    return {'dur': d, 'tracks': tr, 'events': ev}


def kopar(P):
    """the string snaps: the tag is yanked down, the string springs up, the tag is gone (the scene flies its own copy from here)"""
    d = 0.55; tr = {}
    for p, chs in P.items():
        for c, v in chs.items():
            tr.setdefault(p, {})[c] = [[0, r(v, 3)], [d, r(v, 3)]]
    ts = P['etiket']['sx']; s = P['lup_halka']['sx']
    tr['ip']['sy'] = [[0, 1], [0.1, 1.4, 'inOut'], [0.16, 0.7, 'out'], [0.3, 0.95], [0.42, 0.82], [d, 0.85]]
    tr['etiket']['y'] = [[0, 0], [0.1, 7, 'inOut'], [0.16, -3, 'out']]
    tr['etiket']['alpha'] = [[0, 1], [0.14, 1], [0.17, 0], [d, 0]]
    tr['etiket']['sx'] = [[0, ts], [0.1, r(ts * 0.94, 3)], [0.16, r(ts * 1.1, 3)]]
    tr['lup_halka']['sx'] = tr['lup_halka']['sy'] = [[0, s], [0.15, s], [0.2, r(s * 1.04, 3), 'out'], [0.34, s]]
    tr['kolR']['x'] = [[0, 0], [0.15, 0], [0.2, 2, 'out'], [0.32, 0]]
    return {'dur': d, 'tracks': tr, 'events': [[0.15, 'sfx', 'mult_snap'], [0.15, 'fx', 'etiket_uc', {'parca': 'etiket'}]]}


def build_lup():
    clips, states = {}, {}
    for key, (cx, cy, s, ts) in lens_targets().items():
        P = pose(cx, cy, s, ts)
        clips[key] = git(P, key); clips[key + '_bekle'] = {'dur': 2.8, 'loop': True, 'tracks': held(P, 2.8)}
        clips[key + '_kopar'] = kopar(P); clips[key + '_bos'] = {'dur': 2.8, 'loop': True, 'tracks': held(P, 2.8, tag=False)}
        states[key] = {'priority': 2, 'next': key + '_bekle', 'fade': 0.24}
        states[key + '_bekle'] = {'priority': 1, 'loop': True, 'fade': 0.1}
        states[key + '_kopar'] = {'priority': 3, 'next': key + '_bos', 'fade': 0.05}
        states[key + '_bos'] = {'priority': 1, 'loop': True, 'fade': 0.1}
    # rest = cell [2, 1]: the initial state hovers there with its tag
    states = dict([('idle', {'clip': 'h21_bekle'})] + list(states.items()))
    # additive clips (oyna(ad, { ek: true })): appraisal tremble, lens-anticipation pulse, tag flip on its own
    clips['titre'] = {'dur': 0.6, 'tracks': {'lup_halka': {'x': wobble(0, 0.6, 1.4, 14, 0), 'rot': wobble(0.02, 0.6, 1.2, 10, 0)},
                                             'cam_hilal': {'alpha': [[0, 1], [0.1, 0.5], [0.2, 1], [0.3, 0.6], [0.45, 1]]}},
                      'events': [[0.0, 'fx', 'mercek_titre', {'parca': 'lup_halka'}]]}
    clips['nabiz'] = {'dur': 0.5, 'tracks': {'lup_halka': {'sx': [[0, 1], [0.12, 1.06, 'out'], [0.3, 0.99], [0.5, 1]], 'sy': [[0, 1], [0.12, 1.06, 'out'], [0.3, 0.99], [0.5, 1]]},
                                             'cam_hilal': {'sx': [[0, 1], [0.14, 1.4, 'out'], [0.4, 1]], 'sy': [[0, 1], [0.14, 1.4, 'out'], [0.4, 1]]}},
                      'events': [[0.0, 'fx', 'odak', {'parca': 'lup_halka'}]]}
    clips['etiket_cevir'] = {'dur': 0.32, 'tracks': {'etiket': {'sx': [[0, 1], [0.1, 0, 'in'], [0.2, 1.1, 'out'], [0.32, 1]]}},
                             'events': [[0.1, 'sfx', 'tag_flip', {'kademe': 'sahne'}], [0.1, 'fx', 'etiket_yaz', {'parca': 'etiket'}]]}
    return {'name': 'maskot_lup', 'size': [1280, 720], 'base': [0, 360], 'fade': 0.12, 'parts': parts_lup(), 'clips': clips,
            'initial': 'idle', 'states': states,
            'yazi': {'parca': 'etiket', 'x': 2.3, 'y': 33.9, 'w': 36, 'h': 30, 'not': 'number box on the tag, part-local (pivot = string hole), scene px'},
            'kademeler': [{'kademe': 1, 'en_az': 2, 'tint': '#FFF3D6', 'tex': 'etiket', 'olcek': 1.0}, {'kademe': 2, 'en_az': 10, 'tint': '#FFE066', 'tex': 'etiket', 'olcek': 1.1},
                          {'kademe': 3, 'en_az': 50, 'tint': '#FF9A3C', 'tex': 'etiket', 'olcek': 1.2}, {'kademe': 4, 'en_az': 100, 'tint': '#FF4A3C', 'tex': 'etiket', 'olcek': 1.3},
                          {'kademe': 5, 'en_az': 250, 'tint': '#FFFFFF', 'tex': 'etiket_siyah', 'olcek': 1.4}],
            'hedefler': {k: [r(v[0], 1), r(v[1], 1), v[2]] for k, v in lens_targets().items()}}


def build():
    return {'maskot': build_mascot(False), 'maskot_on': build_mascot(True), 'maskot_lup': build_lup()}
