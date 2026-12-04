"""BG38: writes game/assets/semboller/<ID>.json (Sahne.Sembol definitions). Each symbol is one painted texture (art/k2/sembol)
plus small aux sprites (fx/*), and every symbol has its OWN win story (prep -> action -> settle, 0.9-1.4 s, ends at rest):
  10 bounces twice like a rubber tag          J  springs up tall and wobbles        Q  curtsies low then pops with a sparkle
  K  stomps down heavy, dust puffs both sides A  flips up and a gold coin pops out
  tub sloshes side to side, bubbles rise      gramophone pumps three beats, speed lines   chandelier bobs and its crystals burst in sparkles
  record spins up (shimmer sweeps) and jumps  collar leaps highest, three glints
  WILD stamp lifts and SLAMS: red ink splat under it   BONUS beacon flashes with rays   TAG (SEIZED) flaps up and a car key jingles out"""
import json, os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.normpath(os.path.join(HERE, '..', '..', 'game'))
SYM = os.path.join(GAME, 'assets', 'art', 'sym'); OUT = os.path.join(GAME, 'assets', 'semboller')
TEX = {'L1': '10', 'L2': 'J', 'L3': 'Q', 'L4': 'K', 'L5': 'A', 'H5': 'tub', 'H4': 'gramophone', 'H3': 'chandelier', 'H2': 'record', 'H1': 'collar',
       'WILD': 'wild', 'BONUS': 'bonus', 'TAG': 'seized'}
COL = {'L1': '#2E9BFF', 'L2': '#5FD13A', 'L3': '#9A5BFF', 'L4': '#E8323C', 'L5': '#FF8A1E', 'H5': '#ffffff', 'H4': '#19B36B', 'H3': '#5FE3F0',
       'H2': '#FFC928', 'H1': '#FF3D9A', 'WILD': '#E23B2E', 'BONUS': '#FFB21E', 'TAG': '#E8323C'}
BOX = 256


def body(id_):
    im = Image.open(os.path.join(SYM, TEX[id_] + '.webp')); w, h = im.size; bb = im.getbbox()
    k = 236 / max(w, h); W, H = round(w * k, 1), round(h * k, 1)
    pv = bb[3] / h                                   # pivot: the bottom of the paint (squash towards the floor)
    y = -H / 2 + pv * H                              # the paint is centred in the 256 box
    return {'name': 'body', 'x': 0, 'y': round(y, 1), 'size': [W, H], 'pivot': [0.5, round(pv, 4)], 'z': 2, 'tex': TEX[id_],
            'ph': {'shape': 'round', 'r': 40, 'color': COL[id_], 'stroke': '#1a0f24', 'sw': 6, 'box': [0.1, 0.1, 0.8, 0.8]}}, H, y


def aux(name, tex, x, y, s, z=4, add=False, parent='body', pivot=None):
    e = {'name': name, 'parent': parent, 'x': x, 'y': y, 'size': [s, s], 'z': z, 'tex': tex, 'aux': True, 'hide': True,
         'ph': {'shape': 'star', 'color': '#fff6c8', 'alpha': 0.8}}
    if add: e['blend'] = 'add'
    if pivot: e['pivot'] = pivot
    return e


def kf(*a): return [list(x) for x in a]


def tanim(id_):
    b, H, by = body(id_); top = -H * 0.86                # top of the paint relative to the body pivot
    parts = [b, {'name': 'shimmer', 'type': 'shimmer', 'parent': 'body', 'over': 'body', 'x': 0, 'y': round(-H / 2, 1), 'rot': 22, 'size': [44, 300], 'z': 3},
             aux('spark', 'sparkle', 50, round(top + 20, 1), 46, add=True), aux('spark2', 'sparkle', -56, round(-H * 0.5, 1), 34, add=True)]
    land = {'dur': 0.38, 'build': [['squashLand', {'dur': 0.38, 'amount': 0.16, 'stretch': 0.06, 'rebound': 0.48}]]}
    idle = {'dur': 3.6, 'loop': True, 'tracks': {'body': {'sy': kf((0, 1), (1.8, 1.01), (3.6, 1)), 'sx': kf((0, 1), (1.8, 0.996), (3.6, 1))}},
            'build': [['shimmerSweep', {'at': 1.4, 'dur': 0.8, 'peak': 0.4}]]}
    ant = {'dur': 0.6, 'loop': True, 'tracks': {'body': {'sy': kf((0, 1.02), (0.15, 1.06), (0.3, 1.03), (0.45, 1.055), (0.6, 1.02)),
                                                        'sx': kf((0, 0.99), (0.15, 0.97), (0.3, 0.985), (0.45, 0.972), (0.6, 0.99))}}}
    T = {}; build = []; ev = []
    if id_ == 'L1':      # bounces twice like a rubber tag
        T = {'body': {'y': kf((0, 0), (0.16, 0), (0.38, -22, 'quadOut'), (0.56, 0, 'quadIn'), (0.7, -10, 'quadOut'), (0.82, 0, 'quadIn'), (1.04, 0)),
                      'sy': kf((0, 1), (0.16, 0.88), (0.3, 1.08), (0.56, 0.9, 'quadIn'), (0.64, 1.04), (0.82, 0.94, 'quadIn'), (0.92, 1.02), (1.04, 1)),
                      'sx': kf((0, 1), (0.16, 1.08), (0.3, 0.95), (0.56, 1.08, 'quadIn'), (0.64, 0.97), (0.82, 1.05, 'quadIn'), (0.92, 0.99), (1.04, 1))}}
        build = [['shimmerSweep', {'at': 0.3, 'dur': 0.4}]]; dur = 1.04
    elif id_ == 'L2':    # breathes in and stretches tall slowly, holds, then snaps back with a squash and quick jelly wobbles
        T = {'body': {'sy': kf((0, 1), (0.12, 0.93), (0.5, 1.16, 'inOut'), (0.58, 1.17), (0.66, 0.84, 'quadIn'), (0.74, 1.07), (0.82, 0.95), (0.9, 1.03), (0.98, 0.99), (1.12, 1)),
                      'sx': kf((0, 1), (0.12, 1.04), (0.5, 0.9, 'inOut'), (0.58, 0.895), (0.66, 1.12, 'quadIn'), (0.74, 0.95), (0.82, 1.04), (0.9, 0.98), (0.98, 1.005), (1.12, 1))}}
        build = [['glint', {'part': 'spark', 'at': 0.5, 'dur': 0.3, 'scale': 0.9, 'spin': 50}]]; dur = 1.12
    elif id_ == 'L3':    # a slow low curtsy with a tilt, a held beat, then one late pop and a sparkle
        T = {'body': {'y': kf((0, 0), (0.4, 4, 'inOut'), (0.5, 4), (0.66, -26, 'quadOut'), (0.82, 0, 'quadIn'), (1.1, 0)),
                      'sy': kf((0, 1), (0.4, 0.86, 'inOut'), (0.5, 0.85), (0.6, 1.1, 'out'), (0.82, 0.93, 'quadIn'), (0.92, 1.03), (1.0, 0.99), (1.1, 1)),
                      'sx': kf((0, 1), (0.4, 1.08, 'inOut'), (0.5, 1.09), (0.6, 0.94, 'out'), (0.82, 1.06, 'quadIn'), (0.92, 0.98), (1.0, 1.005), (1.1, 1)),
                      'rot': kf((0, 0), (0.4, -3, 'inOut'), (0.5, -3), (0.64, 0, 'out'), (1.1, 0))}}
        build = [['glint', {'part': 'spark', 'at': 0.62, 'dur': 0.36, 'scale': 1.2, 'spin': 70}], ['glint', {'part': 'spark2', 'at': 0.72, 'dur': 0.3, 'scale': 0.9, 'spin': -60}]]; dur = 1.1
    elif id_ == 'L4':    # a quick knee bend, a short hop and ONE heavy early stomp: dust both sides, the body wobbles wide-narrow
        parts.append(aux('dustL', 'dust', -70, 0, 70, z=1)); parts.append(aux('dustR', 'dust', 70, 0, 70, z=1))
        T = {'body': {'y': kf((0, 0), (0.12, 2), (0.24, -14, 'quadOut'), (0.34, 0, 'quadIn'), (1.0, 0)),
                      'sy': kf((0, 1), (0.12, 0.92), (0.24, 1.06, 'out'), (0.34, 1.02, 'quadIn'), (0.42, 0.78), (0.54, 1.06), (0.66, 0.96), (0.78, 1.02), (0.9, 0.995), (1.0, 1)),
                      'sx': kf((0, 1), (0.12, 1.05), (0.24, 0.96, 'out'), (0.34, 0.98, 'quadIn'), (0.42, 1.2), (0.54, 0.94), (0.66, 1.05), (0.78, 0.98), (0.9, 1.005), (1.0, 1))}}
        build = [['puff', {'part': 'dustL', 'at': 0.36, 'dur': 0.5, 'rise': 10, 'drift': -24}], ['puff', {'part': 'dustR', 'at': 0.36, 'dur': 0.5, 'rise': 10, 'drift': 24}]]; dur = 1.0
    elif id_ == 'L5':    # flips up, a gold coin pops out
        parts.append(aux('coin', 'coin', 0, round(top * 0.6, 1), 64, z=1))
        T = {'body': {'y': kf((0, 0), (0.18, 4), (0.42, -20, 'quadOut'), (0.62, 0, 'quadIn'), (1.12, 0)),
                      'sx': kf((0, 1), (0.18, 1.06), (0.3, 0.7, 'inOut'), (0.42, 1.04), (0.62, 1.07, 'quadIn'), (0.74, 0.97), (0.9, 1.01), (1.12, 1)),
                      'sy': kf((0, 1), (0.18, 0.9), (0.42, 1.06), (0.62, 0.92, 'quadIn'), (0.74, 1.03), (0.9, 0.99), (1.12, 1))}}
        build = [['puff', {'part': 'coin', 'at': 0.36, 'dur': 0.62, 'rise': 70, 'drift': 10}]]; dur = 1.12
    elif id_ == 'H5':    # the tub sinks, heaves up, then rocks side to side as the water sloshes; bubbles rise
        parts += [aux('bub1', 'sparkle', -30, round(top + 30, 1), 30, add=True), aux('bub2', 'sparkle', 26, round(top + 20, 1), 26, add=True)]
        T = {'body': {'y': kf((0, 0), (0.18, 4, 'inOut'), (0.4, -12, 'out'), (0.6, 0, 'quadIn'), (1.24, 0)),
                      'rot': kf((0, 0), (0.4, 0), (0.56, -5, 'inOut'), (0.72, 4, 'inOut'), (0.88, -2.5, 'inOut'), (1.04, 1.2, 'inOut'), (1.24, 0, 'inOut')),
                      'sy': kf((0, 1), (0.18, 0.91), (0.4, 1.08, 'out'), (0.6, 0.95), (0.76, 1.02), (0.92, 0.99), (1.24, 1)),
                      'sx': kf((0, 1), (0.18, 1.06), (0.4, 0.95, 'out'), (0.6, 1.04), (0.76, 0.985), (0.92, 1.005), (1.24, 1))}}
        build = [['puff', {'part': 'bub1', 'at': 0.5, 'dur': 0.7, 'rise': 60, 'drift': -10}], ['puff', {'part': 'bub2', 'at': 0.62, 'dur': 0.6, 'rise': 70, 'drift': 8}]]; dur = 1.24
    elif id_ == 'H4':    # the gramophone pumps three beats, speed lines
        parts.append(aux('lines', 'speed', 40, round(top + 10, 1), 80, z=1))
        beats = []
        for i, t in enumerate((0.2, 0.5, 0.8)): beats += [(t, 0.88), (t + 0.12, 1.1 - 0.03 * i, 'out')]
        T = {'body': {'sy': kf((0, 1), *beats, (1.06, 0.98), (1.2, 1)),
                      'sx': kf((0, 1), (0.2, 1.08), (0.32, 0.95, 'out'), (0.5, 1.08), (0.62, 0.96, 'out'), (0.8, 1.07), (0.92, 0.97, 'out'), (1.06, 1.01), (1.2, 1)),
                      'y': kf((0, 0), (0.32, -8), (0.5, 0), (0.62, -8), (0.8, 0), (0.92, -8), (1.06, 0), (1.2, 0))}}
        build = [['puff', {'part': 'lines', 'at': 0.3, 'dur': 0.7, 'rise': 30, 'drift': 20}]]; dur = 1.2
    elif id_ == 'H3':    # the chandelier dips, floats up high and drifts slowly down while its crystals burst in sparkles
        parts.append(aux('spark3', 'sparkle', 0, round(-H * 0.25, 1), 40, add=True))
        T = {'body': {'y': kf((0, 0), (0.2, 6, 'inOut'), (0.46, -24, 'out'), (0.92, 0, 'inOut'), (1.02, 2), (1.16, 0)),
                      'sy': kf((0, 1), (0.2, 0.9, 'inOut'), (0.46, 1.06, 'out'), (0.92, 0.97, 'inOut'), (1.02, 1.01), (1.16, 1)),
                      'sx': kf((0, 1), (0.2, 1.06, 'inOut'), (0.46, 0.96, 'out'), (0.92, 1.02, 'inOut'), (1.02, 0.995), (1.16, 1)),
                      'tint': kf((0, '#ffffff'), (0.46, '#ffffff'), (0.52, '#e8ffff'), (0.8, '#ffffff'))}}
        build = [['glint', {'part': 'spark', 'at': 0.46, 'dur': 0.34, 'scale': 1.1, 'spin': 60}], ['glint', {'part': 'spark2', 'at': 0.58, 'dur': 0.32, 'scale': 1.0, 'spin': -50}],
                 ['glint', {'part': 'spark3', 'at': 0.7, 'dur': 0.32, 'scale': 1.2, 'spin': 40}]]; dur = 1.16
    elif id_ == 'H2':    # the record spins up and jumps
        T = {'body': {'sx': kf((0, 1), (0.16, 1.05), (0.26, 0.2, 'in'), (0.36, 1.0, 'out'), (0.46, 0.2, 'in'), (0.56, 1.06, 'out'), (0.7, 0.97), (0.86, 1.01), (1.08, 1)),
                      'y': kf((0, 0), (0.16, 4), (0.46, -18, 'quadOut'), (0.7, 0, 'quadIn'), (1.08, 0)),
                      'sy': kf((0, 1), (0.16, 0.93), (0.46, 1.04), (0.7, 0.93, 'quadIn'), (0.84, 1.02), (1.08, 1))}}
        build = [['shimmerSweep', {'at': 0.5, 'dur': 0.36}], ['glint', {'part': 'spark', 'at': 0.56, 'dur': 0.3, 'scale': 1.0, 'spin': 80}]]; dur = 1.08
    elif id_ == 'H1':    # the collar leaps highest, three glints
        parts.append(aux('spark3', 'sparkle', 10, round(top + 4, 1), 50, add=True))
        T = {'body': {'y': kf((0, 0), (0.14, 5), (0.34, -30, 'quadOut'), (0.48, -24, 'inOut'), (0.62, -29, 'inOut'), (0.72, -26, 'inOut'), (0.86, 0, 'quadIn'), (1.24, 0)),
                      'sy': kf((0, 1), (0.14, 0.86), (0.3, 1.1, 'out'), (0.48, 1.02), (0.72, 1.03), (0.86, 1.02, 'quadIn'), (0.92, 0.84), (1.02, 1.04), (1.12, 0.99), (1.24, 1)),
                      'sx': kf((0, 1), (0.14, 1.09), (0.3, 0.93, 'out'), (0.48, 0.99), (0.72, 0.98), (0.86, 0.99, 'quadIn'), (0.92, 1.12), (1.02, 0.97), (1.12, 1.005), (1.24, 1))}}
        build = [['glint', {'part': 'spark', 'at': 0.4, 'dur': 0.36, 'scale': 1.2, 'spin': 70}], ['glint', {'part': 'spark2', 'at': 0.55, 'dur': 0.3, 'scale': 1.0, 'spin': -60}],
                 ['glint', {'part': 'spark3', 'at': 0.7, 'dur': 0.34, 'scale': 1.3, 'spin': 50}], ['shimmerSweep', {'at': 0.36, 'dur': 0.4}]]; dur = 1.24
    elif id_ == 'WILD':  # the LATE FEE stamp crouches, rises slowly with a lean, hangs, then SLAMS late: ink splat under it
        parts.append(aux('ink', 'ink', 0, 6, 150, z=1, pivot=[0.5, 0.5]))
        T = {'body': {'y': kf((0, 0), (0.12, 2), (0.5, -30, 'inOut'), (0.6, -32), (0.7, 0, 'quadIn'), (1.2, 0)),
                      'rot': kf((0, 0), (0.12, 0), (0.5, -4, 'inOut'), (0.6, -4), (0.7, 0, 'quadIn'), (1.2, 0)),
                      'sy': kf((0, 1), (0.12, 0.9), (0.5, 1.06, 'inOut'), (0.7, 1.04), (0.78, 0.8), (0.9, 1.06), (1.02, 0.98), (1.12, 1.01), (1.2, 1)),
                      'sx': kf((0, 1), (0.12, 1.06), (0.5, 0.96, 'inOut'), (0.7, 0.97), (0.78, 1.16), (0.9, 0.96), (1.02, 1.02), (1.12, 0.995), (1.2, 1))}}
        build = [['puff', {'part': 'ink', 'at': 0.7, 'dur': 0.5, 'rise': 0, 'from': 0.5, 'to': 1.1, 'peak': 0.85}], ['glint', {'part': 'spark', 'at': 0.76, 'dur': 0.3, 'scale': 1.1, 'spin': 60}]]
        ev = [[0.7, 'sfx', 'stamp_slam']]; dur = 1.2
        land = {'dur': 0.46, 'tracks': {'body': {'sy': kf((0, 1.08), (0.08, 0.8, 'out'), (0.2, 1.06), (0.3, 0.95, 'out'), (0.4, 1.01), (0.46, 1)),
                                                 'sx': kf((0, 0.94), (0.08, 1.16, 'out'), (0.2, 0.96), (0.3, 1.03, 'out'), (0.4, 0.995), (0.46, 1))}},
                'build': [['puff', {'part': 'ink', 'at': 0.04, 'dur': 0.42, 'rise': 0, 'from': 0.5, 'to': 1.0, 'peak': 0.6}]]}
    elif id_ == 'BONUS':  # the beacon ducks, shoots up and then spins its light: fast narrow-wide pulses like a rotating lamp
        parts.append(aux('rays', 'speed', 0, round(top + 6, 1), 110, z=1, add=True, pivot=[0.5, 0.9]))
        pul = [(0.4 + 0.1 * i, 0.93 if i % 2 == 0 else 1.06) for i in range(6)]
        T = {'body': {'sy': kf((0, 1), (0.16, 0.88), (0.3, 1.1, 'out'), (0.4, 1.04), (0.6, 1.03), (0.8, 1.02), (0.95, 1.0), (1.1, 1)),
                      'sx': kf((0, 1), (0.16, 1.06), (0.3, 0.95), *pul, (1.0, 0.99), (1.1, 1)),
                      'y': kf((0, 0), (0.16, 3), (0.3, -10, 'out'), (0.9, -4), (1.0, 0, 'quadIn'), (1.1, 0)),
                      'tint': kf((0, '#ffffff'), (0.36, '#ffffff'), (0.42, '#fff3b0'), (0.52, '#ffffff'), (0.62, '#fff3b0'), (0.72, '#ffffff'), (0.82, '#fff3b0'), (0.92, '#ffffff'))}}
        build = [['puff', {'part': 'rays', 'at': 0.32, 'dur': 0.6, 'rise': 10, 'from': 0.6, 'to': 1.3, 'peak': 0.9}], ['glint', {'part': 'spark', 'at': 0.36, 'dur': 0.34, 'scale': 1.2, 'spin': 70}]]
        dur = 1.1
        land = {'dur': 0.44, 'build': [['squashLand', {'dur': 0.4, 'amount': 0.18, 'stretch': 0.07, 'rebound': 0.5}], ['glint', {'part': 'spark', 'at': 0.08, 'dur': 0.3, 'scale': 1.0, 'spin': 60}]]}
    elif id_ == 'TAG':   # the SEIZED tag flaps up, a car key jingles out
        parts.append(aux('key', 'key', -40, round(top * 0.5, 1), 60, z=1))
        T = {'body': {'rot': kf((0, 0), (0.2, -2), (0.44, 2.8, 'out'), (0.64, -2), (0.84, 1.2), (1.0, 0)),
                      'y': kf((0, 0), (0.2, 4), (0.44, -18, 'quadOut'), (0.66, 0, 'quadIn'), (1.1, 0)),
                      'sy': kf((0, 1), (0.2, 0.9), (0.44, 1.06), (0.66, 0.92, 'quadIn'), (0.8, 1.02), (1.1, 1))}}
        build = [['puff', {'part': 'key', 'at': 0.4, 'dur': 0.6, 'rise': 50, 'drift': -20}]]; ev = [[0.42, 'sfx', 'tag_land']]; dur = 1.1
        land = {'dur': 0.42, 'tracks': {'body': {'rot': kf((0, -3), (0.12, 2.5), (0.24, -1.5), (0.34, 0.6), (0.42, 0)),
                                                 'sy': kf((0, 1.05), (0.08, 0.86, 'out'), (0.2, 1.04), (0.32, 0.98), (0.42, 1))}}}
    win = {'dur': dur, 'tracks': T, 'build': build}
    if ev: win['events'] = ev
    clips = {'land': land, 'idle': idle, 'anticipate': ant, 'win': win,
             'dim': {'dur': 0.18, 'build': [['dim', {'dur': 0.18, 'tint': '#a6a6ae', 'scale': 0.97}]]},
             'pop': {'dur': 0.32, 'build': [['pop', {'dur': 0.32, 'swell': 1.2}]]}}
    if id_ == 'BONUS':
        clips['anticipate'] = {'dur': 0.5, 'loop': True, 'tracks': {'body': {'sy': kf((0, 1.0), (0.25, 1.07), (0.5, 1.0)), 'sx': kf((0, 1.0), (0.25, 0.97), (0.5, 1.0)),
                                                                         'tint': kf((0, '#ffffff'), (0.25, '#fff0a0'), (0.5, '#ffffff'))}}}
    return {'name': id_, 'size': [BOX, BOX], 'base': [0, round(by, 1)], 'fill': 1, 'fade': 0.12, 'meta': {'tex': TEX[id_]}, 'parts': parts, 'clips': clips}


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith('.json'): os.remove(os.path.join(OUT, f))
    for id_ in TEX:
        json.dump(tanim(id_), open(os.path.join(OUT, id_ + '.json'), 'w'), indent=1)
    print('semboller', len(TEX))
