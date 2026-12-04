"""game/assets/maskot.json: Krampus = the rig of art/maskot.py (parts) + clips, states and life layers written here.
Design units = landscape stage px at group scale 1; the root (torso) pivot is the puppet's origin (the game puts k.view at NECK).
Rules (kits/sahne API-kukla.md 4, ORTAK-4aralik 18): every limb leaves from under a fur pad or a cuff; the raised bell arm is its own
piece whose shoulder root stays under the right shoulder fur; arcs are clamped; reactions 0.7-2.2 s and end at rest.
python art/maskot_klip.py"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE); import maskot
def K(*a): return [list(x) for x in a]
W = maskot.solve(); parts = maskot.kukla_parts(W, *maskot.NECK)
ARC = dict(upL=[-30, 38], handL=[-50, 30], upR=[-30, 40], handR=[-30, 30], head=[-12, 12], jaw=[-6, 16], jaw_laugh=[-6, 18], jaw_closed=[-6, 10],
           armBell=[-14, 50], birch=[-25, 25], browL=[-15, 15], browR=[-15, 15], chain=[-20, 20], furL=[-8, 8], furR=[-8, 8])
for p in parts:
    if p['name'] in ARC: p['arc'] = ARC[p['name']]
    if p['name'] == 'chain': p['spring'] = {'stiffness': 55, 'damping': 4.5, 'gain': 1, 'rotGain': 1, 'max': 12}
SW = lambda on, at: K((0, not on), (at, on))      # visibility step
C = {}
# ---- idle: breathing in the layers; the tongue swings, the claws of the hand on the hamper flex, the birch twitches
C['idle'] = dict(dur=4.4, loop=True, tracks={
    'jaw': {'rot': K((0, 0), (1.1, 2.5), (2.2, 0), (3.3, 1.5), (4.4, 0))},
    'handL': {'rot': K((0, 0), (2.6, 0), (2.8, -3), (3.0, 0), (3.2, -2.5), (3.4, 0), (4.4, 0))},
    'birch': {'rot': K((0, 0), (1.6, 2), (3.0, -1), (4.4, 0))},
    'head': {'rot': K((0, 0), (2.2, -1.2), (4.4, 0))}})
# fidgets
C['tap'] = dict(dur=1.0, tracks={'handL': {'rot': K((0, 0), (.12, -9, 'out'), (.22, 0, 'quadIn'), (.36, -9, 'out'), (.46, 0, 'quadIn'), (.6, -9, 'out'), (.7, 0, 'quadIn'), (1.0, 0))},
                                  'upL': {'rot': K((0, 0), (.12, 2), (.22, 0), (.36, 2), (.46, 0), (.6, 2), (.7, 0))}, 'head': {'rot': K((0, 0), (.3, -3), (.8, -3), (1.0, 0))}},
              events=[[.22, 'fx', 'tik', {}], [.46, 'fx', 'tik', {}], [.7, 'fx', 'tik', {}]])
C['lick'] = dict(dur=1.2, tracks={'jaw': {'rot': K((0, 0), (.2, 10, 'out'), (.4, 3), (.6, 12), (.8, 2), (1.2, 0))}, 'head': {'rot': K((0, 0), (.3, 4), (.9, 4), (1.2, 0))}},
              events=[[.2, 'sfx', 'krampus_tongue']])
C['shrug'] = dict(dur=1.4, tracks={'torso': {'y': K((0, 0), (.3, -8, 'out'), (.7, -8), (1.0, 2, 'quadIn'), (1.4, 0))}, 'furL': {'rot': K((0, 0), (.3, -4), (.7, -4), (1.0, 1), (1.4, 0))}, 'furR': {'rot': K((0, 0), (.3, 4), (.7, 4), (1.0, -1), (1.4, 0))},
              'browL': {'y': K((0, 0), (.3, -5), (1.0, -5), (1.3, 0))}, 'browR': {'y': K((0, 0), (.3, -5), (1.0, -5), (1.3, 0))}})
# ---- spin: he leans to the hamper and drums his claws on its side
C['spin'] = dict(dur=1.0, tracks={'torso': {'rot': K((0, 0), (.25, -2.5, 'out'), (.8, -2.5), (1.0, 0)), 'y': K((0, 0), (.25, 4), (.8, 4), (1.0, 0))},
    'handL': {'rot': K((0, 0), (.15, -10, 'out'), (.25, 0, 'quadIn'), (.35, -10, 'out'), (.45, 0, 'quadIn'), (.55, -10, 'out'), (.65, 0, 'quadIn'), (1.0, 0))},
    'head': {'rot': K((0, 0), (.25, -5, 'out'), (.8, -5), (1.0, 0))}, 'browL': {'y': K((0, 0), (.25, 4), (.8, 4), (1.0, 0))}, 'browR': {'y': K((0, 0), (.25, 4), (.8, 4), (1.0, 0))}},
    events=[[.25, 'fx', 'tik', {}], [.45, 'fx', 'tik', {}], [.65, 'fx', 'tik', {}]])
# ---- anticipate (2 bells): he straightens, eyes wide (brows up), mouth shut tight, grips the hamper (held loop)
C['anticipate'] = dict(dur=.6, loop=True, tracks={'torso': {'y': K((0, -6), (.3, -8), (.6, -6))}, 'head': {'rot': K((0, -4), (.3, -5.5), (.6, -4))},
    'jaw': {'visible': K((0, False))}, 'jaw_closed': {'visible': K((0, True))}, 'browL': {'y': K((0, -8), (.3, -10), (.6, -8)), 'rot': K((0, -6))}, 'browR': {'y': K((0, -8), (.3, -10), (.6, -8)), 'rot': K((0, 6))},
    'handL': {'rot': K((0, -6), (.15, -8), (.3, -6), (.45, -8), (.6, -6))}, 'handR': {'rot': K((0, -4), (.3, -6), (.6, -4))}})
# ---- react_small: a grin and a lick, the birch twitches
C['react_small'] = dict(dur=1.0, tracks={'jaw': {'rot': K((0, 0), (.15, 12, 'out'), (.35, 4), (.55, 12), (.75, 2), (1.0, 0))}, 'head': {'rot': K((0, 0), (.2, 5, 'out'), (.7, 4), (1.0, 0))},
    'birch': {'rot': K((0, 0), (.15, -12, 'out'), (.3, 9), (.45, -5), (.6, 2), (.8, 0))}, 'handR': {'rot': K((0, 0), (.15, -6, 'out'), (.3, 4), (.5, 0))},
    'torso': {'y': K((0, 0), (.15, 3), (.35, -3), (.6, 0))}}, events=[[.1, 'sfx', 'krampus_chuckle']])
# ---- react_big: a roaring laugh (laugh jaw), the head throws back, he SHAKES the hamper with the hand on its side, the chain flies
C['react_big'] = dict(dur=1.8, tracks={
    'torso': {'y': K((0, 0), (.2, 8, 'quadIn'), (.4, -10, 'out'), (1.3, -8), (1.55, 2, 'quadIn'), (1.8, 0)), 'rot': K((0, 0), (.2, 1.5), (.4, -2.5, 'out'), (1.3, -2), (1.8, 0))},
    'head': {'rot': K((0, 0), (.2, 4), (.45, -10, 'out'), (.7, -7), (.9, -10), (1.1, -7), (1.3, -9), (1.6, 0, 'inOut'))},
    'jaw': {'visible': K((0, True), (.34, False), (1.4, True))}, 'jaw_laugh': {'visible': K((0, False), (.34, True), (1.4, False)), 'rot': K((.34, 0), (.5, 10, 'out'), (.7, 4), (.9, 12), (1.1, 4), (1.3, 10), (1.4, 0))},
    'upL': {'rot': K((0, 0), (.2, -6), (.4, 10, 'out'), (.52, -6), (.64, 10), (.76, -6), (.88, 8), (1.0, -4), (1.2, 0))},
    'handL': {'rot': K((0, 0), (.4, -12, 'out'), (.52, 6), (.64, -12), (.76, 6), (.88, -10), (1.0, 4), (1.2, 0))},
    'upR': {'rot': K((0, 0), (.25, 10, 'out'), (1.3, 10), (1.6, 0))}, 'handR': {'rot': K((0, 0), (.25, -22, 'out'), (.5, -14), (.7, -24), (.9, -14), (1.3, -18), (1.6, 0))},
    'browL': {'y': K((0, 0), (.4, -8), (1.3, -8), (1.6, 0))}, 'browR': {'y': K((0, 0), (.4, -8), (1.3, -8), (1.6, 0))}},
    events=[[.36, 'sfx', 'krampus_laugh'], [.42, 'fx', 'sars', {'g': 1}], [.64, 'fx', 'sars', {'g': .8}], [.88, 'fx', 'sars', {'g': .6}]])
# ---- collect (The Hamper): the claw on the hamper rises, sweeps over the board's edge (extreme upL +34 / handL -48) and slams back;
#      then a pleased snarl. The coals fly while the claw is up (the game times them on the 'sweep' event)
C['collect'] = dict(dur=1.6, tracks={
    'upL': {'rot': K((0, 0), (.18, -8, 'quadIn'), (.42, 34, [0.32, 0, 0.25, 1.2]), (.9, 30), (1.1, -4, 'quadIn'), (1.24, 2), (1.4, 0))},
    'handL': {'rot': K((0, 0), (.18, 6), (.42, -48, [0.32, 0, 0.25, 1.2]), (.65, -36), (.9, -44), (1.1, 6, 'quadIn'), (1.24, -3), (1.4, 0))},
    'torso': {'rot': K((0, 0), (.42, -3), (.9, -3), (1.2, 0)), 'y': K((0, 0), (.18, 4), (.42, -4), (1.1, 3), (1.4, 0))},
    'head': {'rot': K((0, 0), (.42, -6), (.9, -6), (1.3, 0))}, 'jaw': {'rot': K((0, 0), (1.05, 0), (1.2, 12, 'out'), (1.45, 3), (1.6, 0))}},
    events=[[.4, 'fx', 'sweep', {}], [1.1, 'fx', 'sars', {'g': .7}], [1.15, 'sfx', 'krampus_growl']])
# ---- tagUp (free spins): a claw jab at the lid tag direction (left) and a nod
C['tagUp'] = dict(dur=1.0, tracks={'upL': {'rot': K((0, 0), (.14, -4), (.32, 22, 'out'), (.6, 18), (.85, 0))}, 'handL': {'rot': K((0, 0), (.32, -30, 'out'), (.42, -22), (.6, -30), (.85, 0))},
    'head': {'rot': K((0, 0), (.32, -6), (.5, 2), (.7, -3), (1.0, 0))}}, events=[[.32, 'fx', 'jab', {}]])
# ---- bonus: the rest arm goes behind his back; the raised BELL ARM rises out from under the right shoulder fur (its root never
#      leaves the fur) and rings the bell above his head; laugh jaw; then the bell goes back down behind the fur and the arm returns
C['bonus'] = dict(dur=2.3, tracks={
    'torso': {'y': K((0, 0), (.18, 7, 'quadIn'), (.42, -9, 'out'), (1.9, -7), (2.1, 2), (2.3, 0))},
    'upR': {'rot': K((0, 0), (.16, 24, 'quadIn'), (2.0, 24), (2.2, 0, 'out')), 'visible': K((0, True), (.18, False), (2.0, True))},
    'handR': {'visible': K((0, True), (.18, False), (2.0, True))}, 'birch': {'visible': K((0, True), (.18, False), (2.0, True))},
    'armBell': {'visible': K((0, False), (.18, True), (2.0, False)),
                'rot': K((0, 46), (.18, 46), (.44, -10, [0.32, 0, 0.25, 1.2]), (.56, 3), (.68, -9), (.8, 7), (.92, -9), (1.04, 7), (1.16, -9), (1.28, 7), (1.4, -7), (1.52, 5), (1.7, 0), (1.86, 10), (2.0, 46, 'quadIn'))},
    'head': {'rot': K((0, 0), (.42, -8, 'out'), (.7, -5), (.95, -9), (1.2, -5), (1.45, -8), (1.8, -3), (2.2, 0))},
    'jaw': {'visible': K((0, True), (.4, False), (1.85, True))}, 'jaw_laugh': {'visible': K((0, False), (.4, True), (1.85, False)), 'rot': K((.4, 0), (.6, 12, 'out'), (.85, 4), (1.1, 12), (1.35, 4), (1.6, 10), (1.85, 0))},
    'browL': {'y': K((0, 0), (.42, -9), (1.8, -9), (2.1, 0))}, 'browR': {'y': K((0, 0), (.42, -9), (1.8, -9), (2.1, 0))},
    'handL': {'rot': K((0, 0), (.42, -8), (1.8, -8), (2.1, 0))}},
    events=[[.17, 'fx', 'puff', {'part': 'furR'}], [.44, 'sfx', 'bell_land_1'], [.44, 'fx', 'zil', {}], [.8, 'fx', 'zil', {}], [1.16, 'fx', 'zil', {}], [1.52, 'fx', 'zil', {}], [.5, 'sfx', 'krampus_laugh'], [1.99, 'fx', 'puff', {'part': 'furR'}]])
# ---- sad: he wrinkles his nose, the head droops, tongue in
C['sad'] = dict(dur=1.4, tracks={'head': {'rot': K((0, 0), (.3, 5, 'out'), (1.0, 5), (1.4, 0))}, 'torso': {'y': K((0, 0), (.3, 5), (1.0, 5), (1.4, 0))},
    'jaw': {'visible': K((0, True), (.2, False), (1.2, True))}, 'jaw_closed': {'visible': K((0, False), (.2, True), (1.2, False))},
    'browL': {'rot': K((0, 0), (.3, 10), (1.0, 10), (1.4, 0))}, 'browR': {'rot': K((0, 0), (.3, -10), (1.0, -10), (1.4, 0))}}, events=[[.25, 'sfx', 'krampus_growl']])
D = dict(name='krampus', size=[600, 600], base=[0, 0], fade=.14, neck=list(maskot.NECK), parts=parts, clips=C,
         layers={'breath': {'period': 4.0, 'parts': {'torso': {'sy': .012}, 'head': {'y': -1.4, 'lag': .12}, 'furL': {'y': -1, 'lag': .08}, 'furR': {'y': -1, 'lag': .08}}},
                 'blink': {'every': [2.6, 5.5], 'dur': .16, 'double': .2, 'parts': {'lidL': {'alpha': 1}, 'lidR': {'alpha': 1}}},
                 'look': {'origin': 'head', 'range': 600, 'speed': 6, 'wander': {'every': [2.5, 5], 'amount': .7, 'hold': [1, 2.2]}, 'parts': {'head': {'rot': 2.2}}}},
         initial='idle',
         states={'idle': {'fidgets': [{'clip': 'tap', 'every': [5, 9]}, {'clip': 'lick', 'every': [7, 12]}, {'clip': 'shrug', 'every': [10, 16]}]},
                 'spin': {}, 'anticipate': {'loop': True}, 'react_small': {}, 'react_big': {'priority': 2}, 'collect': {'priority': 2}, 'tagUp': {'priority': 1},
                 'bonus': {'priority': 3}, 'sad': {}})
json.dump(D, open(os.path.join(ROOT, 'game', 'assets', 'maskot.json'), 'w'), separators=(',', ':'))
print('maskot.json', len(parts), 'parts', len(C), 'clips')
