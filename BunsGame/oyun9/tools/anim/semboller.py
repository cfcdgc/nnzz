# -*- coding: utf-8 -*-
"""BG28 Genie Loophole: symbol clip definitions (kits/sahne kukla.js schema, API-kukla.md).

   python tools/anim/semboller.py   ->  game/assets/semboller/<ID>.json (12 files)

Each symbol = ONE painted texture (game/assets/art/sym/<key>.webp, 256x256 = one cell) + helper aux sprites (shimmer band,
fx/sparkle glints, fx/puff smoke, fx/flame, fx/smoke_ring, fx/coin). Box 256x256, origin = cell centre, +y down.
No sfx events (the scene plays the sounds). Hand-written keys + kit building blocks; every win = anticipation -> own action -> settle.
"""
import json, os, glob

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'game', 'assets', 'semboller')

# bottom of the painted object (alpha bbox bottom, texture px of 256) -> body pivot sits there, squash goes to the floor
BOTTOM = {'10': 217, 'J': 233, 'Q': 233, 'K': 233, 'A': 233, 'hourglass': 243, 'briefcase': 236, 'potion': 243,
          'carpet': 229, 'ring': 243, 'wild': 247, 'bonus': 243}
FX_SIZE = {'sparkle': (238, 256), 'puff': (256, 233), 'flame': (187, 256), 'smoke_ring': (256, 252), 'coin': (250, 256)}


class Sym:
    def __init__(self, sid, tex, color):
        self.sid, self.tex, self.yb = sid, tex, BOTTOM[tex] - 128
        self.parts = [{'name': 'body', 'x': 0, 'y': self.yb, 'size': [256, 256], 'pivot': [0.5, round(BOTTOM[tex] / 256, 4)], 'z': 2,
                       'tex': tex, 'ph': {'shape': 'round', 'r': 40, 'color': color, 'stroke': '#1a0f24', 'sw': 6,
                                          'box': [0.1, 0.1, 0.8, 0.8]}}]
        self.clips = {}

    def shimmer(self, rot=20, w=40):
        # band centred on the object, child of the body (moves with every squash)
        self.parts.append({'name': 'shimmer', 'type': 'shimmer', 'parent': 'body', 'over': 'body', 'x': 0, 'y': -self.yb,   # cell centre
                           'rot': rot, 'size': [w, 300], 'z': 3})
        return self

    def fx(self, name, tex, wx, wy, w, z=4, parent='body', blend=None, pivot=None, tint=None):
        tw, th = FX_SIZE[tex]
        h = round(w * th / tw, 1)
        p = {'name': name, 'parent': parent, 'x': wx, 'y': round(wy - (self.yb if parent == 'body' else 0), 1), 'size': [w, h], 'z': z,
             'tex': tex, 'aux': True, 'hide': True,
             'ph': {'shape': 'star' if tex == 'sparkle' else 'ellipse', 'color': '#fff6c8' if tex == 'sparkle' else '#d8e6ff', 'alpha': 0.8}}
        if parent == '$root':
            del p['parent']
        if blend: p['blend'] = blend
        if pivot: p['pivot'] = pivot
        if tint: p['tint'] = tint
        self.parts.append(p)
        return self

    def clip(self, name, dur, tracks=None, build=None, loop=False, events=None, fade=None):
        c = {'dur': dur}
        if loop: c['loop'] = True
        if fade is not None: c['fade'] = fade
        if tracks: c['tracks'] = tracks
        if build: c['build'] = build
        if events: c['events'] = events
        self.clips[name] = c
        return self

    def std(self, dim_scale=0.95, pop_swell=1.22):
        self.clip('dim', 0.18, build=[['dim', {'dur': 0.18, 'scale': dim_scale}]])
        self.clip('pop', 0.32, build=[['pop', {'dur': 0.32, 'swell': pop_swell}]])
        return self

    def write(self):
        d = {'name': self.sid, 'size': [256, 256], 'base': [0, self.yb], 'fill': 1, 'fade': 0.12, 'meta': {'tex': self.tex},
             'parts': self.parts, 'clips': self.clips}
        with open(os.path.join(OUT, self.sid + '.json'), 'w', encoding='utf-8') as f:
            json.dump(d, f, ensure_ascii=False, indent=1)


def breath(dur, amp, at=0.0):
    """loopable soft swell of the body (sy up, sx a little in), first key == last key"""
    h = round(at + dur / 2, 3)
    return {'sy': [[0, 1], [h, 1 + amp], [dur, 1]], 'sx': [[0, 1], [h, 1 - amp * 0.4], [dur, 1]]}


def loopk(dur, vals, ch_ease='sine'):
    """evenly spaced loop keys; vals[0] is repeated at the end"""
    n = len(vals)
    return [[round(dur * i / n, 3), v] for i, v in enumerate(vals)] + [[dur, vals[0]]]


BZ = [0.32, 0, 0.25, 1.35]     # overshoot ease that starts from rest (kit rule: no `back` from a standstill)

S = []

# ---------------------------------------------------------------- L1 "10" (blue velvet): springy hop, lands into a jelly wobble
s = Sym('L1', '10', '#2f6dff').shimmer(22).fx('spark', 'sparkle', 52, -58, 44, blend='add')
s.clip('land', 0.38, build=[['squashLand', {'dur': 0.38, 'amount': 0.18, 'stretch': 0.07, 'rebound': 0.5}]])
s.clip('idle', 3.4, loop=True, tracks={'body': breath(3.4, 0.012)}, build=[['shimmerSweep', {'at': 1.5, 'dur': 0.8, 'peak': 0.45}]])
s.clip('anticipate', 0.6, loop=True, tracks={'body': {'sy': loopk(0.6, [1.03, 1.065, 1.035, 1.06]), 'sx': loopk(0.6, [0.985, 0.968, 0.983, 0.97])}})
s.clip('win', 1.08, tracks={'body': {
    'y': [[0.18, 0], [0.56, -14, 'sine'], [0.72, 0, 'quadIn']],
    'sx': [[0, 1], [0.18, 1.08], [0.32, 0.95, 'out'], [0.56, 1.09], [0.72, 0.96, 'quadIn'], [0.78, 1.1, 'out'], [0.88, 0.97], [0.98, 1.015], [1.08, 1]],
    'sy': [[0, 1], [0.18, 0.88], [0.32, 1.08, 'out'], [0.56, 0.95], [0.72, 1.05, 'quadIn'], [0.78, 0.89, 'out'], [0.88, 1.04], [0.98, 0.99], [1.08, 1]]}},
    build=[['shimmerSweep', {'at': 0.3, 'dur': 0.42}], ['glint', {'part': 'spark', 'at': 0.5, 'dur': 0.34, 'scale': 1.2, 'spin': 70}]])
S.append(s.std())

# ---------------------------------------------------------------- L2 "J" (green): no jump, a boing: deep crouch, tall spring stretch, two rebounds
s = Sym('L2', 'J', '#3fc23a').shimmer(-18).fx('spark', 'sparkle', 40, -96, 40, blend='add').fx('spark2', 'sparkle', 48, 52, 34, blend='add')
s.clip('land', 0.42, build=[['squashLand', {'dur': 0.42, 'amount': 0.14, 'stretch': 0.04, 'rebound': 0.75}]])
s.clip('idle', 3.8, loop=True, tracks={'body': breath(3.8, 0.014)}, build=[['glint', {'part': 'spark2', 'at': 2.6, 'dur': 0.38, 'scale': 0.9, 'spin': 50}]])
s.clip('anticipate', 0.56, loop=True, tracks={'body': {'sy': loopk(0.56, [0.97, 1.04]), 'sx': loopk(0.56, [1.02, 0.975])}})
s.clip('win', 1.16, tracks={'body': {
    'sy': [[0, 1], [0.2, 0.83], [0.4, 1.2, BZ], [0.56, 0.91], [0.71, 1.08], [0.86, 0.97], [1.0, 1.015], [1.16, 1]],
    'sx': [[0, 1], [0.2, 1.12], [0.4, 0.87, BZ], [0.56, 1.06], [0.71, 0.95], [0.86, 1.02], [1.0, 0.993], [1.16, 1]]}},
    build=[['shimmerSweep', {'at': 0.36, 'dur': 0.4, 'dir': -1}], ['glint', {'part': 'spark', 'at': 0.38, 'dur': 0.36, 'scale': 1.3, 'spin': -60}]])
S.append(s.std())

# ---------------------------------------------------------------- L3 "Q" (purple): pillow pressed flat, air puffs out both sides, fluffs back tall + jelly
s = Sym('L3', 'Q', '#8a3cff').shimmer(28).fx('dustL', 'puff', -84, 92, 46, z=1, parent='$root').fx('dustR', 'puff', 84, 92, 46, z=1, parent='$root') \
    .fx('spark', 'sparkle', 70, 70, 40, blend='add')
s.clip('land', 0.4, build=[['squashLand', {'dur': 0.4, 'amount': 0.2, 'stretch': 0.05, 'rebound': 0.4}],
                           ['puff', {'part': 'dustL', 'at': 0.03, 'dur': 0.34, 'rise': 4, 'drift': -14, 'from': 0.4, 'to': 1.0, 'peak': 0.55}],
                           ['puff', {'part': 'dustR', 'at': 0.03, 'dur': 0.34, 'rise': 4, 'drift': 14, 'from': 0.4, 'to': 1.0, 'peak': 0.55}]])
s.clip('idle', 3.0, loop=True, tracks={'body': breath(3.0, 0.016)}, build=[['shimmerSweep', {'at': 0.8, 'dur': 0.75, 'peak': 0.45, 'dir': -1}]])
s.clip('anticipate', 0.64, loop=True, tracks={'body': {'sx': loopk(0.64, [1.05, 1.02, 1.055, 1.025]), 'sy': loopk(0.64, [0.96, 0.98, 0.955, 0.978])}})
s.clip('win', 1.26, tracks={'body': {
    'sx': [[0, 1], [0.12, 0.95], [0.3, 1.17, 'out'], [0.4, 1.15], [0.56, 0.91, 'out'], [0.68, 1.02], [1.26, 1]],
    'sy': [[0, 1], [0.12, 1.06], [0.3, 0.83, 'out'], [0.4, 0.85], [0.56, 1.12, 'out'], [0.68, 0.99], [1.26, 1]],
    'y': [[0.4, 0], [0.58, -7, 'quadOut'], [0.72, 0, 'quadIn']]}},
    build=[['jiggle', {'part': 'body', 'at': 0.68, 'dur': 0.56, 'amount': 0.07, 'waves': 3}],
           ['puff', {'part': 'dustL', 'at': 0.16, 'dur': 0.45, 'rise': 8, 'drift': -24, 'from': 0.5, 'to': 1.3, 'peak': 0.75}],
           ['puff', {'part': 'dustR', 'at': 0.16, 'dur': 0.45, 'rise': 8, 'drift': 24, 'from': 0.5, 'to': 1.3, 'peak': 0.75}],
           ['glint', {'part': 'spark', 'at': 0.55, 'dur': 0.34, 'scale': 1.2, 'spin': 60}]])
S.append(s.std())

# ---------------------------------------------------------------- L4 "K" (red): leans back, kicks forward (body lean <= 5 deg) on a low hop, rocks to rest
s = Sym('L4', 'K', '#e8283c').shimmer(16).fx('spark', 'sparkle', 66, -70, 42, blend='add').fx('dust', 'puff', 70, 96, 50, z=1, parent='$root')
s.clip('land', 0.36, build=[['squashLand', {'dur': 0.36, 'amount': 0.15, 'stretch': 0.06, 'rebound': 0.35}]],
       tracks={'body': {'rot': [[0, 0], [0.1, -1.6, 'out'], [0.24, 0.8], [0.36, 0]]}})
s.clip('idle', 4.0, loop=True, tracks={'body': breath(4.0, 0.01)}, build=[['shimmerSweep', {'at': 2.2, 'dur': 0.7, 'peak': 0.45}]])
s.clip('anticipate', 0.52, loop=True, tracks={'body': {'rot': loopk(0.52, [-1.6, 1.6]), 'sy': loopk(0.52, [1.02, 0.99])}})
s.clip('win', 1.1, tracks={'body': {'rot': [[0, 0], [0.18, -4], [0.42, 5, 'out'], [0.6, -2.6], [0.76, 1.3], [0.92, -0.4], [1.1, 0]]}},
       build=[['hop', {'part': 'body', 'at': 0, 'dur': 0.62, 'height': 10, 'squash': 0.1, 'anticip': 0.3, 'land': 0.3}],
              ['puff', {'part': 'dust', 'at': 0.4, 'dur': 0.4, 'rise': 10, 'drift': 22, 'from': 0.5, 'to': 1.2, 'peak': 0.7}],
              ['glint', {'part': 'spark', 'at': 0.44, 'dur': 0.32, 'scale': 1.25, 'spin': 80}]])
S.append(s.std())

# ---------------------------------------------------------------- L5 "A" (orange): deepest crouch, highest jump, dust both sides, little second bounce
s = Sym('L5', 'A', '#ff8a1a').shimmer(24).fx('dustL', 'puff', -70, 98, 52, z=1, parent='$root').fx('dustR', 'puff', 70, 98, 52, z=1, parent='$root') \
    .fx('spark', 'sparkle', 0, -112, 46, blend='add')
s.clip('land', 0.34, build=[['squashLand', {'dur': 0.34, 'amount': 0.17, 'stretch': 0.08, 'rebound': 0.45}],
                            ['puff', {'part': 'dustL', 'at': 0.02, 'dur': 0.3, 'rise': 4, 'drift': -18, 'from': 0.4, 'to': 1.1, 'peak': 0.6}],
                            ['puff', {'part': 'dustR', 'at': 0.02, 'dur': 0.3, 'rise': 4, 'drift': 18, 'from': 0.4, 'to': 1.1, 'peak': 0.6}]])
s.clip('idle', 2.8, loop=True, tracks={'body': breath(2.8, 0.013)}, build=[['glint', {'part': 'spark', 'at': 1.9, 'dur': 0.36, 'scale': 0.85, 'spin': 60}]])
s.clip('anticipate', 0.5, loop=True, tracks={'body': {'y': loopk(0.5, [0, -4]), 'sy': loopk(0.5, [0.98, 1.04])}})
s.clip('win', 1.3, build=[['hop', {'at': 0, 'dur': 0.74, 'height': 30, 'squash': 0.19, 'anticip': 0.32, 'land': 0.26}],
                          ['hop', {'at': 0.8, 'dur': 0.4, 'height': 7, 'squash': 0.06, 'anticip': 0.12, 'land': 0.4}],
                          ['puff', {'part': 'dustL', 'at': 0.55, 'dur': 0.42, 'rise': 6, 'drift': -26, 'from': 0.5, 'to': 1.3, 'peak': 0.75}],
                          ['puff', {'part': 'dustR', 'at': 0.55, 'dur': 0.42, 'rise': 6, 'drift': 26, 'from': 0.5, 'to': 1.3, 'peak': 0.75}],
                          ['glint', {'part': 'spark', 'at': 0.3, 'dur': 0.36, 'scale': 1.3, 'spin': 70}], ['shimmerSweep', {'at': 0.62, 'dur': 0.4}]])
S.append(s.std())

# ---------------------------------------------------------------- H5 hourglass (turquoise/pink): hops and turns around in the air (sx 1 -> -1 -> 1), sand glints
s = Sym('H5', 'hourglass', '#1fd0d8').shimmer(18, 36).fx('spark', 'sparkle', -8, 8, 46, blend='add').fx('spark2', 'sparkle', 40, -88, 34, blend='add')
s.clip('land', 0.44, build=[['squashLand', {'dur': 0.42, 'amount': 0.11, 'stretch': 0.04, 'rebound': 0.4}],
                            ['glint', {'part': 'spark', 'at': 0.1, 'dur': 0.32, 'scale': 0.8, 'spin': 40}]])
s.clip('idle', 4.2, loop=True, tracks={'body': breath(4.2, 0.008)},
       build=[['glint', {'part': 'spark', 'at': 1.4, 'dur': 0.4, 'scale': 0.75, 'spin': 40}], ['shimmerSweep', {'at': 3.0, 'dur': 0.7, 'peak': 0.4}]])
s.clip('anticipate', 0.66, loop=True, tracks={'body': {'sx': loopk(0.66, [1.0, 0.94]), 'sy': loopk(0.66, [1.0, 1.03])}},
       build=[['glint', {'part': 'spark', 'at': 0.1, 'dur': 0.4, 'scale': 0.7, 'spin': 30}]])
s.clip('win', 1.3, tracks={'body': {'sx': [[0, 1], [0.26, 1], [0.44, 0.06, 'in'], [0.62, 1, 'out'], [0.66, 1.02], [0.72, 1]]}},
       build=[['hop', {'part': '$root', 'at': 0, 'dur': 1.0, 'height': 22, 'squash': 0.12, 'anticip': 0.22, 'land': 0.18}],
              ['settle', {'at': 1.0, 'dur': 0.3, 'amount': 0.04}],
              ['glint', {'part': 'spark', 'at': 0.86, 'dur': 0.38, 'scale': 1.3, 'spin': 60}], ['glint', {'part': 'spark2', 'at': 0.5, 'dur': 0.3, 'scale': 1.0, 'spin': -50}]])
S.append(s.std())

# ---------------------------------------------------------------- H4 briefcase (emerald): pressed shut, pops up "open" (tall), a coin flips out of the top, plunks back
s = Sym('H4', 'briefcase', '#17b06a').shimmer(20, 44).fx('coin', 'coin', 0, -96, 40, z=1).fx('spark', 'sparkle', -18, -28, 40, blend='add') \
    .fx('dust', 'puff', 0, 104, 80, z=1, parent='$root')
s.clip('land', 0.42, build=[['squashLand', {'dur': 0.4, 'amount': 0.09, 'stretch': 0.03, 'rebound': 0.3}],
                            ['puff', {'part': 'dust', 'at': 0.02, 'dur': 0.36, 'rise': 6, 'from': 0.5, 'to': 1.2, 'peak': 0.55}]])
s.clip('idle', 4.0, loop=True, tracks={'body': {'sy': [[0, 1], [2.4, 1], [2.52, 0.975, 'out'], [2.7, 1.012], [2.86, 1], [4.0, 1]]}},
       build=[['glint', {'part': 'spark', 'at': 2.62, 'dur': 0.36, 'scale': 0.8, 'spin': 40}]])
s.clip('anticipate', 0.6, loop=True, tracks={'body': {'sy': loopk(0.6, [0.97, 1.02, 0.975, 1.015]), 'y': loopk(0.6, [0, -2, 0, -1])}})
s.clip('win', 1.22, tracks={'body': {
    'sy': [[0, 1], [0.3, 0.88], [0.4, 1.01, 'out'], [0.62, 1.0], [0.7, 0.84, 'out'], [0.8, 1.03], [0.92, 0.99], [1.06, 1]],
    'sx': [[0, 1], [0.3, 1.06], [0.4, 0.995, 'out'], [0.62, 1.0], [0.7, 1.1, 'out'], [0.8, 0.98], [0.92, 1.005], [1.06, 1]],
    'y': [[0.3, 0], [0.48, -16, 'quadOut'], [0.7, 0, 'quadIn']]},
    'coin': {'alpha': [[0.36, 0], [0.42, 1, 'out'], [0.94, 1], [1.04, 0]], 'y': [[0.36, 10], [0.64, -46, 'quadOut'], [0.98, 6, 'quadIn']],
             'sx': [[0.36, 0.8], [0.5, 0.1], [0.64, 0.9], [0.78, 0.1], [0.94, 0.8]], 'sy': [[0.36, 0.8], [0.98, 0.8]]}},
    build=[['glint', {'part': 'spark', 'at': 0.44, 'dur': 0.34, 'scale': 1.2, 'spin': 60}], ['shimmerSweep', {'at': 0.62, 'dur': 0.42}]])
S.append(s.std())

# ---------------------------------------------------------------- H3 potion (purple): squeezed, swells round, bubbles (shake) and puffs smoke from the cork 3x
s = Sym('H3', 'potion', '#9b4dff').shimmer(-22, 40).fx('p1', 'puff', 0, -112, 46, z=4).fx('p2', 'puff', 0, -112, 40, z=4).fx('p3', 'puff', 0, -112, 34, z=4) \
    .fx('spark', 'sparkle', 52, -22, 40, blend='add')
s.clip('land', 0.46, build=[['squashLand', {'dur': 0.36, 'amount': 0.13, 'stretch': 0.05, 'rebound': 0.5}],
                            ['jiggle', {'part': 'body', 'at': 0.2, 'dur': 0.26, 'amount': 0.03, 'waves': 2}],
                            ['puff', {'part': 'p1', 'at': 0.08, 'dur': 0.36, 'rise': 18, 'from': 0.3, 'to': 0.9, 'peak': 0.6}]])
s.clip('idle', 3.6, loop=True, tracks={'body': breath(3.6, 0.012)},
       build=[['puff', {'part': 'p1', 'at': 0.9, 'dur': 0.8, 'rise': 26, 'drift': 6, 'from': 0.3, 'to': 0.9, 'peak': 0.55}],
              ['puff', {'part': 'p2', 'at': 2.4, 'dur': 0.7, 'rise': 22, 'drift': -5, 'from': 0.3, 'to': 0.8, 'peak': 0.5}]])
s.clip('anticipate', 0.54, loop=True, tracks={'body': {'sx': loopk(0.54, [1.02, 1.05]), 'sy': loopk(0.54, [1.01, 0.985])}},
       build=[['puff', {'part': 'p3', 'at': 0.0, 'dur': 0.5, 'rise': 16, 'from': 0.3, 'to': 0.7, 'peak': 0.5}]])
s.clip('win', 1.3, tracks={'body': {'sx': [[0, 1], [0.2, 0.93], [0.42, 1.13, BZ], [0.8, 1.1], [1.02, 0.98], [1.16, 1.01], [1.3, 1]],
                                     'sy': [[0, 1], [0.2, 0.9], [0.42, 1.09, BZ], [0.8, 1.07], [1.02, 0.97], [1.16, 1.006], [1.3, 1]]}},
       build=[['shake', {'part': 'body', 'at': 0.42, 'dur': 0.42, 'amp': 3, 'freq': 22, 'axis': 'y'}],
              ['puff', {'part': 'p1', 'at': 0.4, 'dur': 0.55, 'rise': 40, 'drift': 8, 'from': 0.4, 'to': 1.3, 'peak': 0.85}],
              ['puff', {'part': 'p2', 'at': 0.56, 'dur': 0.5, 'rise': 44, 'drift': -10, 'from': 0.4, 'to': 1.2, 'peak': 0.8}],
              ['puff', {'part': 'p3', 'at': 0.72, 'dur': 0.48, 'rise': 46, 'drift': 4, 'from': 0.4, 'to': 1.1, 'peak': 0.75}],
              ['glint', {'part': 'spark', 'at': 0.5, 'dur': 0.34, 'scale': 1.2, 'spin': 50}]])
S.append(s.std())

# ---------------------------------------------------------------- H2 carpet (magenta): lifts off, rolls a wave through itself (sx/sy offset), floats down
s = Sym('H2', 'carpet', '#ff3fa8').shimmer(30, 44).fx('spark', 'sparkle', 66, -76, 40, blend='add').fx('dust', 'puff', 0, 100, 90, z=1, parent='$root')
s.clip('land', 0.44, tracks={'body': {'sx': [[0, 1.04], [0.1, 1.1, 'out'], [0.22, 0.96], [0.34, 1.02], [0.44, 1]],
                                      'sy': [[0, 0.98], [0.1, 0.86, 'out'], [0.22, 1.06], [0.34, 0.98], [0.44, 1]]}},
       build=[['puff', {'part': 'dust', 'at': 0.03, 'dur': 0.36, 'rise': 4, 'from': 0.5, 'to': 1.1, 'peak': 0.5}]])
s.clip('idle', 3.2, loop=True, tracks={'body': {'sx': loopk(3.2, [1.0, 1.02, 1.0, 0.985]), 'sy': loopk(3.2, [1.0, 0.988, 1.0, 1.015]),
                                                'y': loopk(3.2, [0, -2, -3.5, -1.5])}})
s.clip('anticipate', 0.7, loop=True, tracks={'body': {'y': loopk(0.7, [-6, -9]), 'sx': loopk(0.7, [1.03, 0.97]), 'sy': loopk(0.7, [0.98, 1.03])}})
s.clip('win', 1.36, tracks={'body': {
    'y': [[0, 0], [0.18, 4], [0.46, -18, 'out'], [0.9, -13], [1.14, 0, 'quadIn'], [1.36, 0]],
    'sx': [[0, 1], [0.18, 1.07], [0.36, 0.91], [0.54, 1.08], [0.72, 0.93], [0.9, 1.05], [1.08, 0.97], [1.22, 1.01], [1.36, 1]],
    'sy': [[0, 1], [0.18, 0.9], [0.3, 1.02], [0.46, 0.93], [0.64, 1.07], [0.82, 0.95], [1.0, 1.04], [1.16, 0.99], [1.36, 1]],
    'rot': [[0, 0], [0.36, -2.5], [0.62, 2.5], [0.88, -1.6], [1.12, 0.8], [1.36, 0]]}},
    build=[['glint', {'part': 'spark', 'at': 0.48, 'dur': 0.36, 'scale': 1.2, 'spin': 70}],
           ['puff', {'part': 'dust', 'at': 0.1, 'dur': 0.4, 'rise': 4, 'from': 0.5, 'to': 1.2, 'peak': 0.5}]])
S.append(s.std())

# ---------------------------------------------------------------- H1 ring (ruby): stone flares, ring bounces twice (sekme), light sweeps the gold
s = Sym('H1', 'ring', '#e8203f').shimmer(24, 42).fx('spark', 'sparkle', -30, -74, 52, blend='add').fx('spark2', 'sparkle', 34, -40, 34, blend='add') \
    .fx('spark3', 'sparkle', 54, 40, 30, blend='add')
s.clip('land', 0.36, build=[['squashLand', {'dur': 0.36, 'amount': 0.12, 'stretch': 0.05, 'rebound': 0.55}],
                            ['glint', {'part': 'spark2', 'at': 0.06, 'dur': 0.3, 'scale': 0.8, 'spin': 50}]])
s.clip('idle', 3.6, loop=True, tracks={'body': breath(3.6, 0.008)},
       build=[['glint', {'part': 'spark', 'at': 1.2, 'dur': 0.42, 'scale': 0.8, 'spin': 60}], ['glint', {'part': 'spark3', 'at': 2.8, 'dur': 0.34, 'scale': 0.7, 'spin': -40}]])
s.clip('anticipate', 0.58, loop=True, tracks={'body': {'sy': loopk(0.58, [1.0, 1.04]), 'sx': loopk(0.58, [1.0, 0.985])},
                                               'spark': {'alpha': loopk(0.58, [0.4, 0.9]), 'sx': loopk(0.58, [0.5, 0.8]), 'sy': loopk(0.58, [0.5, 0.8])}})
s.clip('win', 1.16, build=[['hop', {'at': 0, 'dur': 0.56, 'height': 20, 'squash': 0.12, 'anticip': 0.32, 'land': 0.22}],
                           ['hop', {'at': 0.58, 'dur': 0.4, 'height': 9, 'squash': 0.07, 'anticip': 0.12, 'land': 0.32}],
                           ['glint', {'part': 'spark', 'at': 0.22, 'dur': 0.46, 'scale': 1.7, 'spin': 90}],
                           ['glint', {'part': 'spark2', 'at': 0.66, 'dur': 0.3, 'scale': 1.1, 'spin': -60}],
                           ['tintFlash', {'part': 'body', 'at': 0.2, 'dur': 0.3, 'color': '#fff3d0'}], ['shimmerSweep', {'at': 0.3, 'dur': 0.44}]])
S.append(s.std())

# ---------------------------------------------------------------- WILD (genie portrait): lands with a wink squash + glint + smoke ring; win rises, winks, settles
s = Sym('WILD', 'wild', '#1fd0d8').fx('ring', 'smoke_ring', 0, -10, 220, z=0, parent='$root').shimmer(22, 46) \
    .fx('spark', 'sparkle', -6, -40, 40, blend='add').fx('spark2', 'sparkle', -84, -92, 46, blend='add').fx('spark3', 'sparkle', 88, -60, 36, blend='add')
s.clip('land', 0.48, tracks={'body': {'sy': [[0, 1.06], [0.08, 0.84, 'out'], [0.2, 1.06], [0.28, 0.94, 'out'], [0.38, 1.02], [0.48, 1]],
                                      'sx': [[0, 0.96], [0.08, 1.12, 'out'], [0.2, 0.96], [0.28, 1.04, 'out'], [0.38, 0.99], [0.48, 1]]}},
       build=[['glint', {'part': 'spark', 'at': 0.22, 'dur': 0.26, 'scale': 1.0, 'spin': 50}],
              ['puff', {'part': 'ring', 'at': 0.02, 'dur': 0.44, 'rise': 0, 'from': 0.55, 'to': 1.1, 'peak': 0.7}],
              ['glint', {'part': 'spark2', 'at': 0.1, 'dur': 0.32, 'scale': 1.0, 'spin': 60}]])
s.clip('idle', 4.0, loop=True, tracks={'body': {'sy': [[0, 1], [2.2, 1], [2.27, 0.955, 'out'], [2.36, 1.01], [2.46, 1], [4.0, 1]]}},
       build=[['glint', {'part': 'spark', 'at': 2.24, 'dur': 0.3, 'scale': 0.8, 'spin': 40}], ['shimmerSweep', {'at': 0.7, 'dur': 0.8, 'peak': 0.45}]])
s.clip('anticipate', 0.62, loop=True, fade=0.18, tracks={
    'body': {'y': loopk(0.62, [-5, -10]), 'sy': loopk(0.62, [1.04, 1.07]), 'sx': loopk(0.62, [1.02, 1.0])},
    'ring': {'alpha': loopk(0.62, [0.35, 0.6]), 'sx': loopk(0.62, [0.95, 1.1]), 'sy': loopk(0.62, [0.95, 1.1]), 'rot': [[0, 0], [0.62, 0]]},
    'spark2': {'alpha': loopk(0.62, [0.9, 0.3]), 'sx': loopk(0.62, [0.8, 0.5]), 'sy': loopk(0.62, [0.8, 0.5])},
    'spark3': {'alpha': loopk(0.62, [0.3, 0.9]), 'sx': loopk(0.62, [0.5, 0.8]), 'sy': loopk(0.62, [0.5, 0.8])}})
s.clip('win', 1.36, tracks={'body': {
    'y': [[0.14, 0], [0.5, -20, 'out'], [0.96, -17], [1.12, 0, 'quadIn']],
    'sy': [[0, 1], [0.14, 0.93], [0.36, 1.06, 'out'], [0.62, 1.03], [0.68, 0.86, 'out'], [0.78, 1.03], [0.96, 1.01], [1.12, 1.02, 'quadIn'], [1.2, 0.92, 'out'], [1.29, 1.01], [1.36, 1]],
    'sx': [[0, 1], [0.14, 1.04], [0.36, 0.97, 'out'], [0.62, 0.99], [0.68, 1.06, 'out'], [0.78, 0.985], [0.96, 0.995], [1.12, 0.99, 'quadIn'], [1.2, 1.05, 'out'], [1.29, 0.995], [1.36, 1]]}},
    build=[['puff', {'part': 'ring', 'at': 0.3, 'dur': 0.8, 'rise': 0, 'from': 0.5, 'to': 1.18, 'peak': 0.85}],
           ['glint', {'part': 'spark', 'at': 0.62, 'dur': 0.3, 'scale': 1.3, 'spin': 70}],
           ['glint', {'part': 'spark2', 'at': 0.4, 'dur': 0.36, 'scale': 1.2, 'spin': 60}], ['glint', {'part': 'spark3', 'at': 0.8, 'dur': 0.34, 'scale': 1.1, 'spin': -60}],
           ['shimmerSweep', {'at': 0.44, 'dur': 0.44}]],
    events=[[0.3, 'fx', 'sparkle', {'part': 'body', 'x': 0, 'y': -120}]])
S.append(s.std(pop_swell=1.12))

# ---------------------------------------------------------------- BONUS (lamp): lands, spout flame shoots up + smoke ring; win: press, flame roars, lamp hops, smoke puffs
s = Sym('BONUS', 'bonus', '#ffc21a').fx('ring', 'smoke_ring', 0, -20, 230, z=0, parent='$root') \
    .fx('flame', 'flame', 104, -30, 34, z=4, pivot=[0.5, 0.95]).fx('smoke', 'puff', 72, -80, 60, z=1).fx('spark', 'sparkle', -24, -18, 40, blend='add') \
    .fx('spark2', 'sparkle', 26, -10, 34, blend='add').shimmer(20, 44)
FLAME_ON = lambda a, b, peak=1.0: {'alpha': [[a, 0], [round(a + 0.06, 3), peak, 'out'], [round(b - 0.1, 3), peak], [b, 0]]}
s.clip('land', 0.46, tracks={'flame': FLAME_ON(0.04, 0.46)},
       build=[['squashLand', {'dur': 0.4, 'amount': 0.16, 'stretch': 0.06, 'rebound': 0.45}],
              ['flameRise', {'part': 'flame', 'at': 0.04, 'dur': 0.42, 'rise': 0.9, 'suck': 0.2, 'flickers': 3}],
              ['puff', {'part': 'ring', 'at': 0.06, 'dur': 0.4, 'rise': 8, 'from': 0.5, 'to': 1.08, 'peak': 0.7}]])
s.clip('idle', 3.4, loop=True, tracks={'body': breath(3.4, 0.01), 'flame': {'alpha': [[0, 0], [0.6, 0], [0.8, 0.9], [2.2, 0.9], [2.5, 0], [3.4, 0]]}},
       build=[['flicker', {'part': 'flame', 'at': 0.6, 'dur': 1.9, 'amp': 0.12, 'freq': 7, 'seed': 3}],
              ['puff', {'part': 'smoke', 'at': 1.2, 'dur': 1.0, 'rise': 26, 'drift': -8, 'from': 0.4, 'to': 1.0, 'peak': 0.5}]])
s.clip('anticipate', 0.6, loop=True, fade=0.18, tracks={
    'body': {'sy': loopk(0.6, [1.03, 0.98, 1.04, 0.985]), 'sx': loopk(0.6, [0.99, 1.02, 0.985, 1.015])},
    'flame': {'alpha': [[0, 1], [0.6, 1]], 'sy': loopk(0.6, [1.5, 1.9, 1.4, 1.8]), 'sx': loopk(0.6, [1.2, 1.0, 1.25, 1.05])},
    'ring': {'alpha': loopk(0.6, [0.35, 0.6]), 'sx': loopk(0.6, [0.95, 1.1]), 'sy': loopk(0.6, [0.95, 1.1])}},
    build=[['shake', {'part': 'body', 'at': 0, 'dur': 0.3, 'amp': 1.5, 'freq': 26, 'decay': False}]])
s.clip('win', 1.4, tracks={'flame': FLAME_ON(0.1, 1.3)},
       build=[['hop', {'at': 0, 'dur': 0.66, 'height': 14, 'squash': 0.14, 'anticip': 0.3, 'land': 0.28}],
              ['flameRise', {'part': 'flame', 'at': 0.1, 'dur': 1.1, 'rise': 1.5, 'suck': 0.35, 'flickers': 5}],
              ['puff', {'part': 'ring', 'at': 0.3, 'dur': 0.9, 'rise': 14, 'from': 0.5, 'to': 1.15, 'peak': 0.85}],
              ['puff', {'part': 'smoke', 'at': 0.36, 'dur': 0.8, 'rise': 40, 'drift': -10, 'from': 0.4, 'to': 1.3, 'peak': 0.8}],
              ['settle', {'at': 0.7, 'dur': 0.5, 'amount': 0.05}],
              ['glint', {'part': 'spark', 'at': 0.5, 'dur': 0.34, 'scale': 1.3, 'spin': 60}], ['glint', {'part': 'spark2', 'at': 0.7, 'dur': 0.3, 'scale': 1.1, 'spin': -60}],
              ['shimmerSweep', {'at': 0.66, 'dur': 0.44}]],
       events=[[0.3, 'fx', 'flame', {'part': 'flame', 'x': 0, 'y': -40}]])
S.append(s.std(pop_swell=1.12))

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in glob.glob(os.path.join(OUT, '*.json')):
        if os.path.basename(f)[:-5] not in {x.sid for x in S}:
            os.remove(f); print('removed', os.path.basename(f))
    for x in S:
        x.write()
    print('wrote', len(S), 'symbols:', ' '.join(x.sid for x in S))
