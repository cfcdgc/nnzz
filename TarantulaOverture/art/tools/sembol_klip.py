# Writes game/assets/semboller/<ID>.json for Tarantula Overture: every symbol's parts (from art/out/layout.json -> sym) and its
# own clips (land, idle, anticipate, win). Each win clip is anticipation -> the symbol's own action -> settle, 0.9-1.4 s, and no
# two are the same movement (kits/sahne/kanit/klip-denetim.js checks it).  python art/tools/sembol_klip.py
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
L = json.load(open(os.path.join(ROOT, 'art', 'out', 'layout.json'), encoding='utf-8'))['sym']['ids']
OUT = os.path.join(ROOT, 'game', 'assets', 'semboller')
os.makedirs(OUT, exist_ok=True)
BASE_Y = 111          # the figure's foot under the canvas centre (256 canvas, object 87 %)

GLOW = {'L1': '#4aa8ff', 'L2': '#ff9a2a', 'L3': '#c060ff', 'L4': '#ff3a3a', 'L5': '#ffd040', 'H5': '#ffe6a0', 'H4': '#ff2a40',
        'H3': '#40ff70', 'H2': '#ff40c0', 'H1': '#ffd070', 'W': '#ffb040', 'S': '#ff3048'}


def aux(sym):
    g = GLOW[sym]
    return [
        {'name': 'glow', 'tex': 'fx/glow', 'size': [250, 250], 'aux': True, 'hide': True, 'x': 0, 'y': -6, 'z': 0, 'blend': 'add', 'tint': g},
        {'name': 'echo', 'tex': 'sym/' + sym, 'size': [256, 256], 'aux': True, 'hide': True, 'x': 0, 'y': 0, 'z': 0.5, 'blend': 'add', 'tint': g},
        {'name': 'spark', 'tex': 'fx/spark', 'size': [92, 92], 'aux': True, 'hide': True, 'x': 46, 'y': -78, 'z': 9, 'blend': 'add', 'tint': '#fff4d8'},
        {'name': 'spark2', 'tex': 'fx/spark', 'size': [70, 70], 'aux': True, 'hide': True, 'x': -52, 'y': -30, 'z': 9, 'blend': 'add', 'tint': g},
    ]


def glyph_parts(sym):
    return [{'name': 'glyph', 'tex': 'sym/' + sym, 'size': [256, 256], 'pivot': [0.5, (128 + BASE_Y) / 256], 'x': 0, 'y': BASE_Y, 'z': 1},
            {'name': 'shine', 'type': 'shimmer', 'parent': 'glyph', 'over': 'glyph', 'x': 0, 'y': -BASE_Y, 'rot': 22, 'size': [50, 330], 'z': 2, 'tint': '#fff2d8'}]


def layout_parts(sym, extra=None):
    parts = []
    for name, d in L[sym]['parts'].items():
        p = {'name': name, 'tex': d['tex'].replace('.webp', ''), 'size': d['size'], 'pivot': d['pivot'], 'x': d['xy'][0], 'y': d['xy'][1], 'z': d.get('z', 1)}
        if d.get('aux'): p.update({'aux': True, 'blend': d.get('blend', 'add')})
        parts.append(p)
    for p in parts:
        if extra and p['name'] in extra: p.update(extra[p['name']])
    return parts


def sym_def(sym, parts, clips, base=BASE_Y):
    return {'name': sym, 'size': [256, 256], 'base': [0, base], 'fill': 1, 'fade': 0.12, 'parts': aux(sym) + parts, 'clips': clips}


def glow_burst(at, dur=0.8, peak=0.9, grow=1.45):
    e = round(at + dur, 3)
    return {'glow': {'alpha': [[at, 0], [round(at + dur * 0.22, 3), peak, 'out'], [e, 0, 'sine']],
                     'sx': [[at, 0.8], [round(at + dur * 0.3, 3), grow, 'out'], [e, 0.9]], 'sy': [[at, 0.8], [round(at + dur * 0.3, 3), grow, 'out'], [e, 0.9]]}}


def echo(at, dur=0.42, peak=0.55, grow=1.4):
    e = round(at + dur, 3)
    return {'echo': {'alpha': [[at, 0], [round(at + 0.04, 3), peak, 'out'], [e, 0]], 'sx': [[at, 1], [e, grow, 'out']], 'sy': [[at, 1], [e, grow, 'out']]}}


def merge(*ts):
    out = {}
    for t in ts:
        for part, chans in t.items():
            out.setdefault(part, {}).update(chans)
    return out


def land(amount, rebound, extra_tracks=None, dur=0.4, build_more=()):
    c = {'dur': dur, 'build': [['squashLand', {'dur': dur - 0.04, 'amount': amount, 'rebound': rebound, 'stretch': 0.05}]] + list(build_more)}
    if extra_tracks: c['tracks'] = extra_tracks
    return c


D = {}

# ---- 10 (sapphire): hops up, the light runs over it, a spark on top -------------------------------------------------------------
D['L1'] = sym_def('L1', glyph_parts('L1'), {
    'land': land(0.18, 0.5),
    'idle': {'dur': 3.4, 'loop': True, 'build': [['shimmerSweep', {'part': 'shine', 'at': 2.1, 'dur': 0.8, 'peak': 0.45}]]},
    'win': {'dur': 1.05, 'build': [['hop', {'part': 'glyph', 'at': 0, 'dur': 0.66, 'height': 20, 'squash': 0.15, 'anticip': 0.3, 'land': 0.27}],
                                   ['settle', {'part': 'glyph', 'at': 0.66, 'dur': 0.32, 'amount': 0.04}],
                                   ['shimmerSweep', {'part': 'shine', 'at': 0.36, 'dur': 0.42}],
                                   ['glint', {'part': 'spark', 'at': 0.32, 'dur': 0.34, 'scale': 1.2, 'spin': 70}]],
            'tracks': glow_burst(0.3, 0.7), 'events': [[0.3, 'sfx', 'sym_low']]},
})
# ---- J (topaz): a jelly wobble that sets the letter quivering ---------------------------------------------------------------------
D['L2'] = sym_def('L2', glyph_parts('L2'), {
    'land': land(0.2, 0.6),
    'idle': {'dur': 3.9, 'loop': True, 'build': [['shimmerSweep', {'part': 'shine', 'at': 0.6, 'dur': 0.9, 'peak': 0.4, 'dir': -1}]]},
    'win': {'dur': 1.15, 'build': [['jiggle', {'part': 'glyph', 'at': 0.22, 'dur': 0.8, 'amount': 0.14, 'waves': 4}],
                                   ['shimmerSweep', {'part': 'shine', 'at': 0.3, 'dur': 0.5, 'dir': -1}]],
            'tracks': merge({'glyph': {'sy': [[0, 1], [0.2, 0.86, 'sine'], [0.34, 1.06, 'out'], [0.5, 1, 'sine']], 'sx': [[0, 1], [0.2, 1.08, 'sine'], [0.34, 0.96, 'out'], [0.5, 1, 'sine']], 'y': [[0, 0], [0.2, 4, 'sine'], [0.34, -6, 'out'], [0.7, 0, 'sine']]}},
                            glow_burst(0.2, 0.8), echo(0.24)),
            'events': [[0.22, 'sfx', 'sym_low']]},
})
# ---- Q (amethyst): stretches tall twice like a held note -------------------------------------------------------------------------
D['L3'] = sym_def('L3', glyph_parts('L3'), {
    'land': land(0.15, 0.4),
    'idle': {'dur': 4.2, 'loop': True, 'build': [['shimmerSweep', {'part': 'shine', 'at': 3.1, 'dur': 0.7, 'peak': 0.5}]]},
    'win': {'dur': 1.25, 'build': [['shimmerSweep', {'part': 'shine', 'at': 0.5, 'dur': 0.5}], ['glint', {'part': 'spark2', 'at': 0.55, 'dur': 0.36, 'scale': 1.3, 'spin': -60}]],
            'tracks': merge({'glyph': {'sy': [[0, 1], [0.16, 0.9, 'sine'], [0.36, 1.16, [0.32, 0, 0.25, 1.35]], [0.52, 1.02, 'sine'], [0.68, 1.12, 'out'], [0.88, 0.97, 'sine'], [1.06, 1.01, 'sine'], [1.25, 1, 'sine']],
                                       'sx': [[0, 1], [0.16, 1.07, 'sine'], [0.36, 0.9, [0.32, 0, 0.25, 1.35]], [0.52, 0.99, 'sine'], [0.68, 0.93, 'out'], [0.88, 1.02, 'sine'], [1.06, 0.995, 'sine'], [1.25, 1, 'sine']]}},
                            glow_burst(0.34, 0.8, 0.8)),
            'events': [[0.34, 'sfx', 'sym_low']]},
})
# ---- K (ruby): rears up and stamps down, the stage shakes a little ---------------------------------------------------------------
D['L4'] = sym_def('L4', glyph_parts('L4'), {
    'land': land(0.13, 0.3, dur=0.38),
    'idle': {'dur': 3.6, 'loop': True, 'build': [['shimmerSweep', {'part': 'shine', 'at': 1.5, 'dur': 0.75, 'peak': 0.45}]]},
    'win': {'dur': 1.1, 'build': [['shake', {'part': 'glyph', 'at': 0.5, 'dur': 0.3, 'amp': 2.5, 'axis': 'y'}], ['settle', {'part': 'glyph', 'at': 0.78, 'dur': 0.3, 'amount': 0.05}],
                                  ['glint', {'part': 'spark', 'at': 0.46, 'dur': 0.32, 'scale': 1.35, 'spin': 80}]],
            'tracks': merge({'glyph': {'y': [[0, 0], [0.22, -16, 'out'], [0.4, -18, 'sine'], [0.48, 2, 'quadIn'], [0.56, 0, 'out']],
                                       'sy': [[0, 1], [0.12, 0.92, 'sine'], [0.3, 1.1, 'out'], [0.46, 1.06], [0.52, 0.84, 'out'], [0.66, 1.03, 'sine'], [0.78, 1]],
                                       'sx': [[0, 1], [0.12, 1.05, 'sine'], [0.3, 0.94, 'out'], [0.46, 0.96], [0.52, 1.14, 'out'], [0.66, 0.99, 'sine'], [0.78, 1]]}},
                            glow_burst(0.48, 0.6), echo(0.5, 0.36)),
            'events': [[0.48, 'sfx', 'sym_low']]},
})
# ---- A (gold): bows forward (stretch) then springs back and shines -----------------------------------------------------------------
D['L5'] = sym_def('L5', glyph_parts('L5'), {
    'land': land(0.16, 0.45, dur=0.42),
    'idle': {'dur': 4.6, 'loop': True, 'build': [['shimmerSweep', {'part': 'shine', 'at': 1.0, 'dur': 0.85, 'peak': 0.5, 'dir': -1}]]},
    'win': {'dur': 1.2, 'build': [['settle', {'part': 'glyph', 'at': 0.78, 'dur': 0.36, 'amount': 0.035}],
                                  ['shimmerSweep', {'part': 'shine', 'at': 0.5, 'dur': 0.45, 'dir': -1}],
                                  ['glint', {'part': 'spark', 'at': 0.52, 'dur': 0.36, 'scale': 1.4, 'spin': 90}],
                                  ['glint', {'part': 'spark2', 'at': 0.66, 'dur': 0.3, 'scale': 1.1, 'spin': -60}]],
            'tracks': merge({'glyph': {'sx': [[0, 1], [0.18, 1.07, 'sine'], [0.38, 0.06, 'quadIn'], [0.58, 1.08, 'out'], [0.76, 0.98, 'sine'], [0.9, 1, 'sine']],
                                       'sy': [[0, 1], [0.18, 0.95, 'sine'], [0.48, 1.05, 'out'], [0.76, 1, 'sine']],
                                       'y': [[0, 0], [0.18, 3, 'sine'], [0.48, -10, 'out'], [0.78, 0, 'inOut']]}},
                            glow_burst(0.4, 0.8, 0.95)),
            'events': [[0.36, 'sfx', 'sym_low']]},
})

# ---- GLASSES (lorgnette): lifted to the eye, a glint runs across both lenses -------------------------------------------------------
gl = layout_parts('H5')
gl.append({'name': 'shine', 'type': 'shimmer', 'parent': 'body', 'over': 'body', 'x': 0, 'y': -100, 'rot': 18, 'size': [44, 300], 'z': 3, 'tint': '#ffffff'})
D['H5'] = sym_def('H5', gl, {
    'land': land(0.12, 0.35, {'body': {'rot': [[0, 0], [0.1, 3, 'out'], [0.24, -1.5, 'sine'], [0.38, 0, 'sine']]}}),
    'idle': {'dur': 3.8, 'loop': True, 'build': [['shimmerSweep', {'part': 'shine', 'at': 2.6, 'dur': 0.6, 'peak': 0.6}]],
             'tracks': {'body': {'rot': [[0, 0], [1.9, 1.6], [3.8, 0]]}}},
    'win': {'dur': 1.2, 'build': [['shimmerSweep', {'part': 'shine', 'at': 0.42, 'dur': 0.34, 'peak': 1}], ['glint', {'part': 'spark', 'at': 0.5, 'dur': 0.34, 'scale': 1.45, 'spin': 60}],
                                  ['settle', {'part': 'body', 'at': 0.86, 'dur': 0.3, 'amount': 0.04}]],
            'tracks': merge({'body': {'y': [[0, 0], [0.16, 5, 'sine'], [0.4, -15, [0.32, 0, 0.25, 1.35]], [0.66, -12, 'sine'], [0.86, 0, 'inOut']],
                                      'rot': [[0, 0], [0.16, -3, 'sine'], [0.4, 6, 'out'], [0.66, 4.5], [0.86, 0, 'inOut']],
                                      'sx': [[0, 1], [0.16, 0.93, 'sine'], [0.4, 1.1, 'out'], [0.66, 1.08], [0.86, 1, 'inOut']], 'sy': [[0, 1], [0.16, 0.9, 'sine'], [0.4, 1.1, 'out'], [0.66, 1.08], [0.86, 1, 'inOut']]}},
                            glow_burst(0.38, 0.7, 0.7)),
            'events': [[0.4, 'sfx', 'sym_glasses']]},
}, base=101)

# ---- ROSE: the bloom draws in, then opens wide and sheds two petals --------------------------------------------------------------
ro = layout_parts('H4', {'bloom': {'arc': [-10, 10]}})
ro += [{'name': 'petalA', 'tex': 'fx/petal', 'size': [46, 46], 'aux': True, 'hide': True, 'x': -26, 'y': -40, 'z': 4},
       {'name': 'petalB', 'tex': 'fx/petal', 'size': [38, 38], 'aux': True, 'hide': True, 'x': 30, 'y': -30, 'z': 4, 'rot': 70}]
D['H4'] = sym_def('H4', ro, {
    'land': land(0.13, 0.4, {'bloom': {'rot': [[0, 0], [0.12, -5, 'out'], [0.26, 3, 'sine'], [0.4, 0, 'sine']]}}),
    'idle': {'dur': 3.4, 'loop': True, 'tracks': {'bloom': {'sx': [[0, 1], [1.7, 1.035], [3.4, 1]], 'sy': [[0, 1], [1.7, 1.03], [3.4, 1]], 'rot': [[0, 0], [1.1, 2], [2.3, -1.5], [3.4, 0]]}}},
    'win': {'dur': 1.3, 'build': [['puff', {'part': 'petalA', 'at': 0.46, 'dur': 0.8, 'rise': -46, 'drift': -34, 'from': 0.8, 'to': 1, 'peak': 1, 'spin': -160}],
                                  ['puff', {'part': 'petalB', 'at': 0.52, 'dur': 0.74, 'rise': -40, 'drift': 30, 'from': 0.7, 'to': 0.95, 'peak': 1, 'spin': 140}]],
            'tracks': merge({'bloom': {'sx': [[0, 1], [0.2, 0.88, 'sine'], [0.46, 1.2, [0.32, 0, 0.25, 1.35]], [0.72, 1.08, 'sine'], [0.94, 1.12, 'sine'], [1.3, 1, 'sine']],
                                       'sy': [[0, 1], [0.2, 0.9, 'sine'], [0.46, 1.18, [0.32, 0, 0.25, 1.35]], [0.72, 1.07, 'sine'], [0.94, 1.1, 'sine'], [1.3, 1, 'sine']],
                                       'rot': [[0, 0], [0.2, 4, 'sine'], [0.46, -5.5, 'out'], [0.8, 3.5, 'sine'], [1.1, -1.5, 'sine'], [1.3, 0, 'sine']]},
                             'stem': {'sy': [[0, 1], [0.2, 0.95, 'sine'], [0.46, 1.04, 'out'], [0.9, 1, 'sine']]}},
                            glow_burst(0.42, 0.8, 0.85), echo(0.46)),
            'events': [[0.44, 'sfx', 'sym_rose']]},
}, base=110)

# ---- VIAL: the bottle tenses, the skull stopper pops up, turns and drops back in --------------------------------------------------
vi = layout_parts('H3', {'stopper': {'arc': [-20, 20]}})
vi.append({'name': 'bubble', 'tex': 'fx/glow', 'size': [40, 40], 'aux': True, 'hide': True, 'x': -6, 'y': 30, 'z': 3, 'blend': 'add', 'tint': '#80ff90'})
D['H3'] = sym_def('H3', vi, {
    'land': land(0.15, 0.45, {'stopper': {'y': [[0, 0], [0.1, -6, 'out'], [0.22, 0, 'quadIn'], [0.3, -1.5, 'out'], [0.4, 0, 'sine']]}}),
    'idle': {'dur': 3.2, 'loop': True, 'build': [['puff', {'part': 'bubble', 'at': 1.2, 'dur': 1.1, 'rise': 36, 'from': 0.4, 'to': 0.9, 'peak': 0.7}]],
             'tracks': {'stopper': {'rot': [[0, 0], [2.4, 0], [2.55, -4, 'sine'], [2.75, 3, 'sine'], [2.95, 0, 'sine'], [3.2, 0]]}}},
    'win': {'dur': 1.25, 'build': [['puff', {'part': 'bubble', 'at': 0.3, 'dur': 0.7, 'rise': 70, 'from': 0.5, 'to': 1.4, 'peak': 0.9}], ['glint', {'part': 'spark', 'at': 0.38, 'dur': 0.34, 'scale': 1.3, 'spin': 70}]],
            'tracks': merge({'bottle': {'sy': [[0, 1], [0.18, 0.88, 'sine'], [0.34, 1.07, 'out'], [0.56, 0.98, 'sine'], [0.9, 1.02, 'sine'], [1.25, 1, 'sine']],
                                        'sx': [[0, 1], [0.18, 1.08, 'sine'], [0.34, 0.95, 'out'], [0.56, 1.01, 'sine'], [0.9, 0.99, 'sine'], [1.25, 1, 'sine']]},
                             'stopper': {'y': [[0, 0], [0.18, 3, 'sine'], [0.42, -34, 'out'], [0.62, -30, 'sine'], [0.82, 0, 'quadIn'], [0.9, -5, 'out'], [1.0, 0, 'quadIn'], [1.25, 0]],
                                         'rot': [[0, 0], [0.42, -16, 'out'], [0.62, 12, 'sine'], [0.82, 0, 'sine'], [1.25, 0]]}},
                            glow_burst(0.34, 0.8)),
            'events': [[0.38, 'sfx', 'sym_vial']]},
}, base=111)

# ---- MASK: the feathers fan open behind it, the mask lifts and tilts -------------------------------------------------------------
ma = layout_parts('H2', {'feathers': {'arc': [-14, 14]}})
ma.append({'name': 'shine', 'type': 'shimmer', 'parent': 'mask', 'over': 'mask', 'x': 0, 'y': -60, 'rot': 25, 'size': [44, 260], 'z': 3, 'tint': '#ffe0f4'})
D['H2'] = sym_def('H2', ma, {
    'land': land(0.12, 0.35, {'feathers': {'rot': [[0, 0], [0.12, 6, 'out'], [0.26, -3, 'sine'], [0.4, 0, 'sine']]}}),
    'idle': {'dur': 3.6, 'loop': True, 'tracks': {'feathers': {'rot': [[0, 0], [1.2, 3], [2.4, -2], [3.6, 0]]}},
             'build': [['shimmerSweep', {'part': 'shine', 'at': 2.7, 'dur': 0.6, 'peak': 0.5}]]},
    'win': {'dur': 1.2, 'build': [['shimmerSweep', {'part': 'shine', 'at': 0.4, 'dur': 0.4, 'peak': 0.9}], ['glint', {'part': 'spark2', 'at': 0.44, 'dur': 0.34, 'scale': 1.3, 'spin': -70}],
                                  ['partSwing', {'part': 'feathers', 'at': 0.3, 'dur': 0.86, 'angle': 12, 'swings': 3, 'decay': 0.5, 'lead': 0.3}]],
            'tracks': merge({'mask': {'y': [[0, 0], [0.16, 4, 'sine'], [0.4, -10, 'out'], [0.7, -6, 'sine'], [1.0, 0, 'inOut']],
                                      'rot': [[0, 0], [0.16, 2, 'sine'], [0.4, -5, 'out'], [0.7, 3, 'sine'], [1.0, 0, 'inOut']],
                                      'sx': [[0, 1], [0.16, 1.05, 'sine'], [0.4, 1.06, 'out'], [1.0, 1, 'inOut']], 'sy': [[0, 1], [0.16, 0.92, 'sine'], [0.4, 1.08, 'out'], [1.0, 1, 'inOut']]},
                             'feathers': {'sx': [[0, 1], [0.3, 0.94, 'sine'], [0.5, 1.12, 'out'], [1.1, 1, 'sine']], 'sy': [[0, 1], [0.5, 1.1, 'out'], [1.1, 1, 'sine']]}},
                            glow_burst(0.38, 0.7, 0.85), echo(0.42)),
            'events': [[0.4, 'sfx', 'sym_mask']]},
}, base=109)

# ---- CHANDELIER: candles flare up together, the crystals swing a little, the light spills ----------------------------------------
ch = layout_parts('H1', {'flames': {'hide': False, 'alpha': 0.75}})
ch.append({'name': 'shine', 'type': 'shimmer', 'parent': 'body', 'over': 'body', 'x': 0, 'y': 112, 'rot': 20, 'size': [46, 300], 'z': 3, 'tint': '#fffbe8'})
D['H1'] = sym_def('H1', ch, {
    'land': land(0.1, 0.4, {'flames': {'alpha': [[0, 1], [0.08, 0.4, 'out'], [0.25, 1.3, 'sine'], [0.4, 1, 'sine']]}}),
    'idle': {'dur': 2.8, 'loop': True, 'build': [['flicker', {'part': 'flames', 'dur': 2.8, 'amp': 0.06, 'freq': 4, 'seed': 3}]],
             'tracks': {'flames': {'alpha': [[0, 1], [0.7, 0.8], [1.5, 1.15], [2.2, 0.9], [2.8, 1]]}, 'body': {'rot': [[0, 0], [1.4, 1.2], [2.8, 0]]}}},
    'win': {'dur': 1.35, 'build': [['flameRise', {'part': 'flames', 'at': 0.04, 'dur': 1.1, 'rise': 0.22, 'suck': 0.12, 'flickers': 4, 'narrow': 0.1}],
                                   ['partSwing', {'part': 'body', 'at': 0.32, 'dur': 0.96, 'angle': 4.5, 'swings': 3, 'decay': 0.55, 'lead': 0.3}],
                                   ['shimmerSweep', {'part': 'shine', 'at': 0.5, 'dur': 0.45, 'peak': 0.85}],
                                   ['glint', {'part': 'spark', 'at': 0.36, 'dur': 0.36, 'scale': 1.5, 'spin': 70}], ['glint', {'part': 'spark2', 'at': 0.56, 'dur': 0.3, 'scale': 1.2, 'spin': -60}]],
            'tracks': merge({'flames': {'alpha': [[0, 1], [0.2, 0.5, 'sine'], [0.4, 1.6, 'out'], [0.9, 1.2, 'sine'], [1.35, 1, 'sine']]},
                             'body': {'sy': [[0, 1], [0.2, 0.95, 'sine'], [0.4, 1.04, 'out'], [0.7, 1, 'sine']]}},
                            glow_burst(0.36, 0.9, 1, 1.6)),
            'events': [[0.36, 'sfx', 'sym_chandelier']]},
}, base=112)
for p in D['H1']['parts']:
    if p['name'] == 'body': p['arc'] = [-5, 5]

# ---- WILD: the spider drops from the medallion on its thread, swings and climbs back ----------------------------------------------
wi = layout_parts('W', {'spider': {'arc': [-12, 12]}})
wi.append({'name': 'shine', 'type': 'shimmer', 'parent': 'medallion', 'over': 'medallion', 'x': 0, 'y': -109, 'rot': 22, 'size': [50, 320], 'z': 3, 'tint': '#fff2c8'})
D['W'] = sym_def('W', wi, {
    'land': land(0.14, 0.4, {'spider': {'y': [[0, 0], [0.1, 6, 'out'], [0.24, -3, 'sine'], [0.4, 0, 'sine']]}}),
    'idle': {'dur': 3.0, 'loop': True, 'tracks': {'spider': {'y': [[0, 0], [1.5, 2.5], [3.0, 0]], 'rot': [[0, 0], [0.8, 3], [1.6, -3], [2.4, 2], [3.0, 0]]}},
             'build': [['shimmerSweep', {'part': 'shine', 'at': 1.8, 'dur': 0.7, 'peak': 0.5}]]},
    'win': {'dur': 1.3, 'build': [['shimmerSweep', {'part': 'shine', 'at': 0.7, 'dur': 0.4, 'peak': 0.9}], ['glint', {'part': 'spark', 'at': 0.74, 'dur': 0.34, 'scale': 1.4, 'spin': 80}],
                                  ['settle', {'part': 'medallion', 'at': 0.3, 'dur': 0.36, 'amount': 0.05}]],
            'tracks': merge({'spider': {'y': [[0, 0], [0.14, -6, 'sine'], [0.34, 22, 'quadIn'], [0.46, 17, 'out'], [0.6, 21, 'sine'], [0.92, 0, 'inOut'], [1.3, 0]],
                                        'rot': [[0, 0], [0.34, 0], [0.5, 9, 'sine'], [0.68, -7, 'sine'], [0.86, 3, 'sine'], [1.0, 0, 'sine']],
                                        'sx': [[0, 1], [0.34, 1.12, 'out'], [0.92, 1, 'sine']], 'sy': [[0, 1], [0.34, 1.12, 'out'], [0.92, 1, 'sine']]}},
                            glow_burst(0.3, 0.9, 0.9), echo(0.34)),
            'events': [[0.3, 'sfx', 'sym_wild']]},
}, base=109)

# ---- COCOON (bonus): the heart beats, harder and faster when it waits (anticipate) -------------------------------------------------
co = layout_parts('S', {'heart': {}})
co.append({'name': 'heartGlow', 'tex': 'fx/glow', 'size': [120, 120], 'aux': True, 'hide': True, 'x': -7, 'y': -21, 'z': 3, 'blend': 'add', 'tint': '#ff2040'})
def beat(at, k=1.0):
    return [[round(at, 3), 1], [round(at + 0.08, 3), 1 + 0.22 * k, 'out'], [round(at + 0.18, 3), 1, 'sine'], [round(at + 0.26, 3), 1 + 0.14 * k, 'out'], [round(at + 0.4, 3), 1, 'sine']]
def beat_alpha(at, k=1.0):
    return [[round(at, 3), 0.15], [round(at + 0.08, 3), 0.9 * k, 'out'], [round(at + 0.2, 3), 0.25], [round(at + 0.27, 3), 0.7 * k, 'out'], [round(at + 0.42, 3), 0.15, 'sine']]
D['S'] = sym_def('S', co, {
    'land': land(0.16, 0.5, {'heart': {'sx': beat(0.05, 0.8), 'sy': beat(0.05, 0.8)}, 'heartGlow': {'alpha': beat_alpha(0.0, 0.9)}}, dur=0.46),
    'idle': {'dur': 2.2, 'loop': True, 'tracks': {'heart': {'sx': beat(0.3, 0.6) + [[2.2, 1]], 'sy': beat(0.3, 0.6) + [[2.2, 1]]},
                                                   'heartGlow': {'alpha': [[0, 0.15]] + beat_alpha(0.3, 0.6)[1:] + [[2.2, 0.15]]}}},
    'anticipate': {'dur': 0.6, 'loop': True, 'tracks': {'heart': {'sx': beat(0.0, 1.2)[:-1] + [[0.6, 1]], 'sy': beat(0.0, 1.2)[:-1] + [[0.6, 1]]},
                                                         'heartGlow': {'alpha': [[0, 0.3], [0.08, 1, 'out'], [0.2, 0.4], [0.27, 0.9, 'out'], [0.6, 0.3, 'sine']]},
                                                         'cocoon': {'sy': [[0, 1.0], [0.1, 1.03, 'out'], [0.3, 0.99, 'sine'], [0.6, 1.0, 'sine']]}}},
    'win': {'dur': 1.3, 'build': [['jiggle', {'part': 'cocoon', 'at': 0.5, 'dur': 0.6, 'amount': 0.07, 'waves': 3}], ['glint', {'part': 'spark', 'at': 0.4, 'dur': 0.34, 'scale': 1.4, 'spin': 60}]],
            'tracks': merge({'heart': {'sx': [[0, 1], [0.18, 0.82, 'sine'], [0.4, 1.45, 'out'], [0.6, 1.05, 'sine'], [0.76, 1.3, 'out'], [1.0, 1, 'sine']],
                                       'sy': [[0, 1], [0.18, 0.82, 'sine'], [0.4, 1.45, 'out'], [0.6, 1.05, 'sine'], [0.76, 1.3, 'out'], [1.0, 1, 'sine']]},
                             'heartGlow': {'alpha': [[0, 0.15], [0.4, 1, 'out'], [0.6, 0.4], [0.76, 0.9, 'out'], [1.2, 0.15, 'sine']], 'sx': [[0, 1], [0.4, 2.2, 'out'], [1.2, 1]], 'sy': [[0, 1], [0.4, 2.2, 'out'], [1.2, 1]]},
                             'cocoon': {'y': [[0, 0], [0.18, 3, 'sine'], [0.4, -8, 'out'], [0.62, 0, 'sine']]}},
                            glow_burst(0.38, 0.9)),
            'events': [[0.38, 'sfx', 'sym_cocoon']]},
}, base=105)

# idle never rests for a whole second (the idle still-block measure, qa/kanit/hareket.txt): the letters and the vial breathe slowly
# from their base all through the loop (+2.5 % / +3.5 %, half a breath per loop half); their shimmer / bubble stay on top
BREATH = {'L1': 'glyph', 'L2': 'glyph', 'L3': 'glyph', 'L4': 'glyph', 'L5': 'glyph', 'H3': 'bottle'}
for k, part in BREATH.items():
    idle = D[k]['clips']['idle']; T = idle['dur']; tr = idle.setdefault('tracks', {}).setdefault(part, {})
    tr['sx'] = [[0, 1], [round(T / 2, 3), 1.022, 'sine'], [T, 1, 'sine']]
    tr['sy'] = [[0, 1], [round(T / 2, 3), 1.034, 'sine'], [T, 1, 'sine']]

for k, d in D.items():
    d['clips']['dim'] = {'dur': 0.2, 'build': [['dim', {'dur': 0.18, 'tint': '#4a3a58', 'scale': 0.96}]]}
    d['clips']['pop'] = {'dur': 0.34, 'build': [['pop', {'dur': 0.32, 'swell': 1.2 if k[0] == 'H' or k in ('W', 'S') else 1.24}]]}
    with open(os.path.join(OUT, k + '.json'), 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
print('wrote', len(D), 'symbol definitions to', OUT)
