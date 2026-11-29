# Roll Model (BG7): symbol animation definitions for kits/sahne/kukla.js (Sahne.Sembol).
#   python tools/anim/semboller.py     -> game/anim/semboller/<id>.json   (ids = engine.js: L1..L5, H4..H1, W, S, N)
# Units: the 256 px symbol canvas of art/parcalar.json, origin = cell centre, +y down. Texture keys = atlas keys
# (sembol-parca, efekt). Every symbol plays ITS OWN object: the die is thrown and shows double six, the cherry jumps out of
# the glass, notes fan out of the cash roll, the shades lift off the WILD face, the BONUS bulbs chase, the nugget heats up.
# Letters are single glyphs: each one has a different signature (see the comments at each letter).
import os, math
from ortak import ANIM, PARCA, keys, shift, dump, r3

SYM = PARCA['semboller']
OUT = os.path.join(ANIM, 'semboller')
BEZ = [0.32, 0, 0.25, 1.35]            # accelerate, overshoot (the kit's opening ease)


def part(sid, name, **over):
    p = next(q for q in SYM[sid]['parts'] if q['name'] == name)
    d = dict(name=name, x=p['x'], y=p['y'], size=p['size'], pivot=p['pivot'], z=p['z'] or 1, tex=p['file'].split('#')[1])
    if p.get('aux'):
        d['aux'] = True
    if p.get('hide'):
        d['hide'] = True
    d.update(over)
    return d


def aux(name, tex, size, x, y, z=6, **over):
    d = dict(name=name, x=x, y=y, size=size, z=z, tex=tex, aux=True, hide=True)
    d.update(over)
    return d


def shimmer(over_part, h, w=58, rot=22, z=5, y=None):
    return dict(name='shimmer', type='shimmer', parent=over_part, over=over_part, x=0, y=-h / 2 if y is None else y, rot=rot, size=[w, round(h * 1.5)], z=z)


def sq(*pairs, k=0.7):
    """Squash track: (t, sy[, ease]) -> {'sy': keys, 'sx': keys} with sx = 1 + (1 - sy) * k."""
    sy = keys(*pairs)
    sx = [[a[0], r3(1 + (1 - a[1]) * k)] + a[2:] for a in sy]
    return dict(sy=sy, sx=sx)


def merge(*tracks):
    out = {}
    for t in tracks:
        out.update(t)
    return out


POP = dict(dur=0.3, tracks={'$root': dict(
    sy=keys((0, 1), (0.08, 0.88, 'sine'), (0.2, 1.1, 'quadOut'), (0.3, 0.6, 'quadIn')),
    sx=keys((0, 1), (0.08, 1.08, 'sine'), (0.2, 0.92, 'quadOut'), (0.3, 0.6, 'quadIn')),
    y=keys((0.08, 0), (0.3, -34, 'quadIn')),
    alpha=keys((0, 1), (0.2, 1), (0.3, 0, 'lin')))},
    events=[[0.1, 'fx', 'ucus', {'not': 'the scene launches the flying copy (sym_<id>) to the ball here'}]])
DIM = dict(dur=0.2, tracks={'$root': dict(tint=keys((0, None), (0.2, '#62548a', 'out')), sx=keys((0, 1), (0.2, 0.96, 'out')), sy=keys((0, 1), (0.2, 0.96, 'out')))})


def base(sid, parts, clips, **kw):
    d = dict(name=sid, size=[256, 256], fill=1)
    d.update(kw)
    d['parts'] = parts
    clips.setdefault('pop', POP)
    clips.setdefault('dim', DIM)
    d['clips'] = clips
    return d


def letter_parts(sid, extra=()):
    g = part(sid, 'glyph', z=2)
    w, h = g['size']
    return [aux('dustL', 'dust', [84, 74], -w * 0.36, g['y'] - 12, z=0), aux('dustR', 'dust', [84, 74], w * 0.36, g['y'] - 12, z=0),
            g, shimmer('glyph', h)] + list(extra), g


def backlight(tint, size=(220, 230), name='glow'):
    return aux(name, 'ring', list(size), 0, 0, z=0, blend='add', tint=tint)


def burst(at, peak=0.8, grow=1.32, d=0.42):
    """v1.3.0: the backlight ring leaves the symbol at the action peak (alpha up fast, grows, fades)."""
    return dict(alpha=keys((at, 0), (at + 0.05, peak, 'out'), (at + d, 0, 'sine')), sx=keys((at, 0.55), (at + d, grow, 'out')), sy=keys((at, 0.55), (at + d, grow, 'out')))


DEFS = {}

# ------------------------------------------------------------------------------------------------ L1 "10": the coin flip
# crouch -> hop, and in the air the glyph turns once like a tossed chip (sx 1 -> edge -> 1, in place) -> lands with a spark.
P, g = letter_parts('L1', [aux('spark', 'sparkle', [70, 72], 62, -78, blend='add'), backlight('#7ff5ea')])
DEFS['L1'] = base('L1', P, {
    'land': dict(dur=0.4, tracks={'$root': merge(sq((0, 1.04), (0.06, 0.88, 'out'), (0.13, 1.05), (0.24, 1.03), (0.28, 0.9, 'out'), (0.35, 1.02), (0.4, 1)),
                                                dict(y=keys((0.07, 0), (0.15, -18, 'quadOut'), (0.24, 0, 'quadIn'))))},
                 build=[['puff', dict(part='dustL', at=0.02, dur=0.3, rise=4, drift=-16, **{'from': 0.4, 'to': 1.0}, peak=0.55)]]),
    'idle': dict(dur=3.2, loop=True, tracks={'glyph': dict(sy=keys((0, 1), (1.3, 1), (1.6, 1.03), (1.9, 1), (3.2, 1)))},
                 build=[['shimmerSweep', dict(at=1.55, dur=0.6, peak=0.5)]]),
    'win': dict(dur=1.1, tracks={
        '$root': merge(sq((0, 1), (0.16, 0.85), (0.3, 1.13, 'quadOut'), (0.44, 1.02), (0.6, 1.07, 'quadIn'), (0.68, 0.86, 'out'), (0.8, 1.05), (0.92, 0.985), (1.02, 1)),
                       dict(y=keys((0.16, 0), (0.4, -36, 'quadOut'), (0.64, 0, 'quadIn')))),
        'glyph': dict(sx=keys((0.2, 1), (0.34, 0.1, 'inOut'), (0.5, 1, 'inOut'))),
        'spark': dict(tint=keys((0, '#eaff8a'), (1.1, '#eaff8a'))), 'glow': burst(0.34)},
        build=[['glint', dict(part='spark', at=0.5, dur=0.34, scale=1.25, spin=80)],
               ['shimmerSweep', dict(at=0.66, dur=0.36, peak=0.85)],
               ['puff', dict(part='dustL', at=0.64, dur=0.3, rise=5, drift=-22, **{'from': 0.4, 'to': 1.1}, peak=0.6)],
               ['puff', dict(part='dustR', at=0.64, dur=0.3, rise=5, drift=22, **{'from': 0.4, 'to': 1.1}, peak=0.6)]],
        events=[[0.16, 'fx', 'ses', {'ad': 'win_low', 'not': 'scene: Ses.cal(win_low_1/2/3 by cluster size) once per cluster at this frame'}], [0.5, 'fx', 'kivilcim', {'part': 'glyph', 'x': 62, 'y': -180, 'adet': 5}], [0.64, 'fx', 'toz', {'part': '$root', 'x': 0, 'y': 0}]]),
})

# ------------------------------------------------------------------------------------------------ L2 "J": the spring
# no jump at all: the J is pulled tall like a spring and snaps back twice; a coin is flicked up from the hook and caught again.
P, g = letter_parts('L2', [aux('coin', 'coin', [56, 58], -44, 44, z=6), backlight('#ecff9a')])
DEFS['L2'] = base('L2', P, {
    'land': dict(dur=0.44, tracks={'glyph': sq((0, 1.06), (0.06, 0.82, 'out'), (0.2, 1.13), (0.3, 0.95), (0.38, 1.015), (0.44, 1), k=0.5)}),
    'idle': dict(dur=3.6, loop=True, tracks={'glyph': sq((0, 1), (2.2, 1), (2.42, 1.035), (2.62, 0.985), (2.8, 1), (3.6, 1), k=0.5)},
                 build=[['shimmerSweep', dict(at=0.7, dur=0.6, peak=0.45)]]),
    'win': dict(dur=1.2, tracks={
        '$root': merge(sq((0, 1), (0.15, 0.86), (0.3, 1.2, 'quadOut'), (0.42, 0.9, 'quadIn'), (0.54, 1.09), (0.66, 0.96), (0.78, 1.02), (0.9, 1), k=0.5),
                       dict(y=keys((0.15, 0), (0.3, -22, 'quadOut'), (0.44, 0, 'quadIn'), (0.54, -6, 'quadOut'), (0.62, 0, 'quadIn')))),
        'glow': burst(0.3),
        'coin': dict(alpha=keys((0.24, 0), (0.3, 1, 'out'), (0.9, 1), (0.98, 0, 'lin')),
                     y=keys((0.26, 0), (0.58, -128, 'quadOut'), (0.92, 0, 'quadIn')),
                     x=keys((0.26, 0), (0.58, 14), (0.92, 0)),
                     sx=keys((0.26, 1), (0.36, 0.14), (0.46, 1), (0.56, 0.14), (0.66, 1), (0.76, 0.14), (0.86, 1)),
                     sy=keys((0.26, 0.6), (0.34, 1, 'out'), (0.9, 1), (0.98, 0.7)))},
        build=[['shimmerSweep', dict(at=0.3, dur=0.4, peak=0.9)], ['puff', dict(part='dustL', at=0.44, dur=0.3, rise=4, drift=-18, **{'from': 0.4, 'to': 1.0}, peak=0.5)],
               ['puff', dict(part='dustR', at=0.44, dur=0.3, rise=4, drift=18, **{'from': 0.4, 'to': 1.0}, peak=0.5)]],
        events=[[0.15, 'fx', 'ses', {'ad': 'win_low', 'not': 'scene: Ses.cal(win_low_1/2/3 by cluster size) once per cluster at this frame'}], [0.28, 'fx', 'para', {'part': 'glyph', 'x': -44, 'y': -70, 'adet': 0, 'not': 'the painted coin part plays; use this hook only for extra coins'}], [0.92, 'fx', 'kivilcim', {'part': 'glyph', 'x': -44, 'y': -68, 'adet': 3}]]),
})

# ------------------------------------------------------------------------------------------------ L3 "Q": the neon ring
# pinches in, then beats outward twice like a neon tube switching on (a painted shock ring leaves it each time), then wobbles
# like jelly. The tube colour flickers.
P, g = letter_parts('L3', [aux('ring', 'ring', [210, 220], 0, 0, z=1, blend='add', tint='#c79bff'), aux('ring2', 'ring', [210, 220], 0, 0, z=1, blend='add', tint='#ffffff')])
ringk = lambda at: dict(alpha=keys((at, 0), (at + 0.05, 0.85, 'out'), (at + 0.26, 0, 'sine')), sx=keys((at, 0.5), (at + 0.26, 1.22, 'out')), sy=keys((at, 0.5), (at + 0.26, 1.22, 'out')))
DEFS['L3'] = base('L3', P, {
    # land: a short bump, then the tube "catches" late: the ring flickers on and the Q breathes out sideways once (sx only)
    'land': dict(dur=0.42, tracks={'$root': sq((0, 1.02), (0.05, 0.9, 'out'), (0.12, 1.02), (0.18, 1), k=0.8),
                                   'glyph': dict(sx=keys((0.16, 1), (0.25, 1.07, 'out'), (0.33, 0.98), (0.42, 1)),
                                                 tint=keys((0.16, None), (0.2, '#f3e3ff'), (0.24, None), (0.28, '#f3e3ff'), (0.34, None))),
                                   'ring': dict(alpha=keys((0.17, 0), (0.21, 0.6, 'out'), (0.25, 0.1), (0.29, 0.55), (0.42, 0)), sx=keys((0.17, 0.7), (0.42, 1.08, 'out')), sy=keys((0.17, 0.7), (0.42, 1.08, 'out')))}),
    'idle': dict(dur=3.0, loop=True, tracks={'glyph': dict(tint=keys((0, None), (1.9, None), (1.98, '#f3e3ff'), (2.1, None), (2.2, '#f3e3ff'), (2.36, None), (3.0, None)),
                                             sy=keys((0, 1), (0.5, 1), (0.7, 1.03), (0.9, 1), (3.0, 1)))},
                 build=[['shimmerSweep', dict(at=0.4, dur=0.6, peak=0.5)]]),
    'win': dict(dur=1.0, tracks={
        '$root': dict(sx=keys((0, 1), (0.14, 0.88), (0.26, 1.15, 'out'), (0.38, 1.0), (0.5, 1.1, 'out'), (0.6, 1)),
                      sy=keys((0, 1), (0.14, 0.88), (0.26, 1.12, 'out'), (0.38, 0.99), (0.5, 1.08, 'out'), (0.6, 1)),
                      y=keys((0.14, 0), (0.28, -18, 'quadOut'), (0.42, 0, 'quadIn'))),
        'glyph': dict(tint=keys((0, None), (0.2, None), (0.27, '#ffffff', 'out'), (0.36, None), (0.44, None), (0.51, '#f1dcff', 'out'), (0.6, None), (0.7, '#f1dcff'), (0.8, None)),
                      y=keys((0.14, 0), (0.26, -9, 'out'), (0.38, 0, 'quadIn'), (0.5, -6, 'out'), (0.6, 0, 'quadIn'))),
        'ring': ringk(0.24), 'ring2': ringk(0.48)},
        build=[['jiggle', dict(at=0.6, dur=0.36, amount=0.07, waves=3)]],
        events=[[0.14, 'fx', 'ses', {'ad': 'win_low', 'not': 'scene: Ses.cal(win_low_1/2/3 by cluster size) once per cluster at this frame'}], [0.26, 'fx', 'halka', {'part': 'glyph', 'x': 0, 'y': -112}], [0.5, 'fx', 'halka', {'part': 'glyph', 'x': 0, 'y': -112}]]),
})

# ------------------------------------------------------------------------------------------------ L4 "K": the kick
# leans back from its base (anticipation), snaps forward (5 degrees, never more: the audit limit is 6), kicks dust out in front
# and rocks to a stop. Only the glyph leans; the cell does not travel.
P, g = letter_parts('L4', [aux('spark', 'sparkle_gold', [60, 66], 70, -84, blend='add'), backlight('#9cc8ff')])
DEFS['L4'] = base('L4', P, {
    'land': dict(dur=0.42, tracks={'$root': sq((0, 1.02), (0.06, 0.95, 'out'), (0.15, 1.01), (0.24, 1)),
                                   'glyph': dict(rot=keys((0.03, 0), (0.12, 3.4, 'out'), (0.22, -2.2), (0.31, 1.1), (0.38, -0.4), (0.42, 0)))}),
    'idle': dict(dur=4.0, loop=True, tracks={'glyph': dict(rot=keys((0, 0), (2.5, 0), (2.8, -1.4), (3.15, 1.1), (3.45, -0.4), (3.7, 0), (4.0, 0)))},
                 build=[['shimmerSweep', dict(at=1.0, dur=0.6, peak=0.45)]]),
    'win': dict(dur=1.14, tracks={
        'glyph': dict(rot=keys((0, 0), (0.22, -4.2, 'sine'), (0.36, 4.7, 'inOut'), (0.52, -2.8), (0.68, 1.7), (0.84, -0.7), (1.0, 0))),
        '$root': merge(sq((0, 1), (0.2, 0.86), (0.34, 1.1, 'quadOut'), (0.5, 1.0), (0.6, 0.88, 'out'), (0.72, 1.04), (0.84, 0.99), (0.96, 1)),
                       dict(y=keys((0.2, 0), (0.4, -28, 'quadOut'), (0.6, 0, 'quadIn')))),
        'glow': burst(0.36)},
        build=[['puff', dict(part='dustR', at=0.38, dur=0.4, rise=10, drift=46, **{'from': 0.4, 'to': 1.35}, peak=0.75)],
               ['puff', dict(part='dustL', at=0.6, dur=0.32, rise=5, drift=-22, **{'from': 0.4, 'to': 1.1}, peak=0.6)],
               ['glint', dict(part='spark', at=0.36, dur=0.3, scale=1.2, spin=60)],
               ['shimmerSweep', dict(at=0.7, dur=0.34, peak=0.7)]],
        events=[[0.2, 'fx', 'ses', {'ad': 'win_low', 'not': 'scene: Ses.cal(win_low_1/2/3 by cluster size) once per cluster at this frame'}], [0.38, 'fx', 'toz', {'part': '$root', 'x': 76, 'y': -6, 'yon': -20}]]),
})

# ------------------------------------------------------------------------------------------------ L5 "A": the jumping jack
# deep crouch, the highest jump of the set; at the top it spreads wide (the legs of the A open), then slams down: dust on both
# sides, light runs over the enamel.
P, g = letter_parts('L5', [aux('spark', 'sparkle', [64, 66], 0, -110, blend='add'), backlight('#ffe98a')])
DEFS['L5'] = base('L5', P, {
    'land': dict(dur=0.34, tracks={'$root': sq((0, 1.05), (0.07, 0.83, 'out'), (0.2, 1.05), (0.3, 1), k=0.9)},
                 build=[['puff', dict(part='dustL', at=0.02, dur=0.28, rise=4, drift=-20, **{'from': 0.4, 'to': 1.0}, peak=0.5)],
                        ['puff', dict(part='dustR', at=0.02, dur=0.28, rise=4, drift=20, **{'from': 0.4, 'to': 1.0}, peak=0.5)]]),
    'idle': dict(dur=2.8, loop=True, tracks={'$root': sq((0, 1), (1.7, 1), (1.95, 0.975), (2.2, 1.015), (2.45, 1), (2.8, 1))},
                 build=[['shimmerSweep', dict(at=0.3, dur=0.7, peak=0.4)]]),
    'win': dict(dur=1.26, tracks={
        '$root': dict(sy=keys((0, 1), (0.2, 0.82), (0.32, 1.15, 'quadOut'), (0.5, 0.96), (0.66, 1.08, 'quadIn'), (0.76, 0.84, 'out'), (0.9, 1.06), (1.02, 0.985), (1.14, 1)),
                      sx=keys((0, 1), (0.2, 1.12), (0.32, 0.92, 'quadOut'), (0.5, 1.15, 'out'), (0.66, 0.95, 'quadIn'), (0.76, 1.13, 'out'), (0.9, 0.96), (1.02, 1.01), (1.14, 1)),
                      y=keys((0.2, 0), (0.5, -46, 'quadOut'), (0.72, 0, 'quadIn'))),
        'glow': burst(0.44)},
        build=[['shimmerSweep', dict(at=0.36, dur=0.36, peak=0.9)],
               ['glint', dict(part='spark', at=0.44, dur=0.3, scale=1.3, spin=50)],
               ['puff', dict(part='dustL', at=0.72, dur=0.36, rise=8, drift=-34, **{'from': 0.45, 'to': 1.3}, peak=0.75)],
               ['puff', dict(part='dustR', at=0.72, dur=0.36, rise=8, drift=34, **{'from': 0.45, 'to': 1.3}, peak=0.75)]],
        events=[[0.2, 'fx', 'ses', {'ad': 'win_low', 'not': 'scene: Ses.cal(win_low_1/2/3 by cluster size) once per cluster at this frame'}], [0.72, 'fx', 'toz', {'part': '$root', 'x': 0, 'y': 0, 'adet': 8}]]),
})

# H4 H3 H2 H1: v1.1.0 objects, semboller_v11.py
from semboller_v11 import build_highs
build_highs(DEFS, part, aux, shimmer, sq, merge, base, BEZ, backlight, burst)

# ------------------------------------------------------------------------------------------------ W WILD: the shades come off
# the chip hops, the sunglasses fly up off the face (the painted eyes show), the face shakes with laughter, the WILD ribbon
# snaps wide; the shades drop back on the nose with a bounce and the gold tooth glints.
chip = part('W', 'chip', z=2)
sh = part('W', 'shades', z=4, arc=[-14, 14])
rb = part('W', 'ribbon', z=5, arc=[-6, 6])
P = [chip, sh, rb, dict(name='shimmer', type='shimmer', parent='ribbon', over='ribbon', x=0, y=0, rot=20, size=[40, 150], z=6),
     aux('tooth', 'sparkle', [50, 52], 20, 14, z=7, blend='add'), backlight('#7ff0e0', (240, 250))]
DEFS['W'] = base('W', P, {
    'land': dict(dur=0.46, tracks={'$root': dict(y=keys((0.08, 0), (0.19, -15, 'quadOut'), (0.3, 0, 'quadIn'))),
                                   'chip': sq((0, 1.03), (0.07, 0.88, 'out'), (0.18, 1.04), (0.3, 0.97), (0.4, 1)),
                                   'shades': dict(y=keys((0.03, 0), (0.12, 10, 'out'), (0.24, 8), (0.36, -3, 'out'), (0.46, 0)), rot=keys((0.03, 0), (0.12, 5, 'out'), (0.3, 4), (0.4, 0))),
                                   'ribbon': dict(sy=keys((0.05, 1), (0.14, 0.9), (0.26, 1.06), (0.38, 1)))},
                 events=[[0, 'sfx', 'land_wild'], [0.06, 'fx', 'halka', {'part': 'chip', 'x': 0, 'y': 0}], [0.08, 'fx', 'kivilcim', {'part': 'chip', 'x': 0, 'y': -70, 'adet': 6}]]),
    'idle': dict(dur=4.4, loop=True, tracks={'shades': dict(y=keys((0, 0), (2.2, 0), (2.36, -6, 'out'), (2.8, -5), (3.0, 0, 'quadIn'), (3.08, 1.5), (3.16, 0), (4.4, 0)), rot=keys((2.2, 0), (2.36, -3), (2.8, -2), (3.0, 0)))},
                 build=[['shimmerSweep', dict(at=0.6, dur=0.7, peak=0.5)], ['glint', dict(part='tooth', at=3.5, dur=0.36, scale=0.9, spin=50)]]),
    'anticipate': dict(dur=0.6, loop=True, tracks={
        'shades': dict(y=keys((0, -5), (0.15, -9), (0.3, -4), (0.45, -9), (0.6, -5)), rot=keys((0, -2), (0.3, 2), (0.6, -2))),
        'chip': sq((0, 0.985), (0.15, 1.01), (0.3, 0.98), (0.45, 1.01), (0.6, 0.985)),
        'ribbon': dict(rot=keys((0, -1.5), (0.3, 1.5), (0.6, -1.5)))}),
    'win': dict(dur=1.3, tracks={
        '$root': merge(sq((0, 1), (0.18, 0.89), (0.32, 1.08, 'quadOut'), (0.46, 1.0), (0.56, 1.03, 'quadIn'), (0.62, 0.92, 'out'), (0.74, 1.03), (0.86, 1)),
                       dict(y=keys((0.18, 0), (0.38, -22, 'quadOut'), (0.58, 0, 'quadIn')))),
        'shades': dict(y=keys((0, 0), (0.17, 5), (0.38, -50, BEZ), (0.56, -44), (0.86, -46), (1.0, 4, 'quadIn'), (1.08, -4, 'out'), (1.16, 0)),
                       rot=keys((0.17, 0), (0.38, -12, 'out'), (0.6, -7), (0.86, -9), (1.0, 2), (1.1, 0))),
        'ribbon': dict(sx=keys((0.2, 1), (0.4, 1.13, 'out'), (0.56, 0.97), (0.7, 1.04), (0.84, 1)), sy=keys((0.2, 1), (0.4, 0.9, 'out'), (0.56, 1.06), (0.7, 0.98), (0.84, 1)),
                       rot=keys((0.3, 0), (0.44, -3.5), (0.6, 3), (0.76, -1.5), (0.9, 0)), y=keys((0.2, 0), (0.4, 7, 'out'), (0.62, 0))),
        'glow': burst(0.36, 0.9, 1.4, 0.5)},
        build=[['shake', dict(part='chip', at=0.6, dur=0.3, amp=3.5, freq=20, axis='y')], ['glint', dict(part='tooth', at=0.7, dur=0.34, scale=1.2, spin=70)],
               ['shimmerSweep', dict(at=0.4, dur=0.4, peak=0.8)]],
        events=[[0.17, 'fx', 'ses', {'ad': 'win_wild', 'not': 'scene: once per cluster at this frame'}], [0.38, 'fx', 'para', {'part': 'chip', 'x': 0, 'y': -60, 'adet': 2}], [0.7, 'fx', 'kivilcim', {'part': 'chip', 'x': 20, 'y': 24, 'adet': 4}]]),
})

# ------------------------------------------------------------------------------------------------ S BONUS: the bulbs chase
# road sign with 12 bulbs (one painted "lit bulb" sprite sits on each painted bulb). Idle: the light runs round the ring now and
# then. Land: slams down, every bulb on. Trigger (win): the sign lifts and beats twice, the light races round, then all bulbs
# flash three times while the ribbon waves.
sg = part('S', 'sign', z=2)
rib = part('S', 'ribbon', z=4, arc=[-7, 7])
B0 = next(q for q in SYM['S']['parts'] if q['name'] == 'bulb')
BULB_PX = [(145, 32), (187, 51), (210, 82), (211, 116), (192, 148), (152, 164), (105, 166), (64, 152), (42, 124), (38, 90), (58, 58), (95, 36)]   # clockwise from the top, sign texture pixels
bulbs = [dict(name='b%d' % i, parent='sign', x=px - 123, y=py - 101.5, size=[44, 45], z=3, tex=B0['file'].split('#')[1], aux=True, hide=True, blend='add') for i, (px, py) in enumerate(BULB_PX)]
P = [aux('ring', 'ring', [230, 240], 0, 0, z=1, blend='add', tint='#ffe98a'), sg] + bulbs + [rib, dict(name='shimmer', type='shimmer', parent='ribbon', over='ribbon', x=0, y=0, rot=20, size=[44, 170], z=6)]
blip = lambda at, d=0.1, a=1.0, s=1.25: dict(alpha=keys((at, 0), (at + d * 0.3, a, 'out'), (at + d * 0.7, a), (at + d, 0, 'sine')), sx=keys((at, 0.8), (at + d * 0.3, s, 'out'), (at + d, 0.9)), sy=keys((at, 0.8), (at + d * 0.3, s, 'out'), (at + d, 0.9)))


def join(*parts_):
    out = {}
    for d in parts_:
        for ch_, ks in d.items():
            out[ch_] = out.get(ch_, []) + ks
    return out


def chase(at, step, d=0.1, laps=1):
    return {'b%d' % i: join(*[blip(at + (i + 12 * l) * step, d) for l in range(laps)]) for i in range(12)}


def allflash(times, d=0.12):
    return {'b%d' % i: join(*[blip(t, d, 1.0, 1.4) for t in times]) for i in range(12)}


def both(a, b_):
    return {n: join(a[n], b_[n]) for n in a}


DEFS['S'] = base('S', P, {
    'land': dict(dur=0.52, tracks=merge({'$root': sq((0, 1.08), (0.08, 0.78, 'out'), (0.22, 1.1), (0.34, 0.95), (0.44, 1.02), (0.52, 1), k=0.8),
                                        'sign': dict(sx=keys((0.08, 1), (0.22, 1.07, 'out'), (0.36, 1)), sy=keys((0.08, 1), (0.22, 1.07, 'out'), (0.36, 1))),
                                        'ribbon': dict(sy=keys((0.05, 1), (0.14, 0.86), (0.26, 1.1), (0.38, 0.97), (0.48, 1)), rot=keys((0.05, 0), (0.16, 3), (0.3, -2), (0.44, 0))),
                                        'ring': dict(alpha=keys((0.04, 0), (0.1, 0.9, 'out'), (0.4, 0, 'sine')), sx=keys((0.04, 0.6), (0.4, 1.35, 'out')), sy=keys((0.04, 0.6), (0.4, 1.35, 'out')))},
                                       allflash([0.05, 0.25], 0.16)),
                 events=[[0, 'fx', 'ses', {'ad': 'scatter_land', 'not': 'scene: scatter_land_1/2/3 by how many BONUS landed in this reveal'}], [0.05, 'fx', 'halka', {'part': 'sign', 'x': 0, 'y': 0}], [0.05, 'fx', 'sarsinti', {'amp': 2, 'eksen': 'y'}]]),
    'idle': dict(dur=4.8, loop=True, tracks=merge({'sign': dict(sy=keys((0, 1), (1.2, 1.03), (2.4, 1), (3.6, 1.03), (4.8, 1)), sx=keys((0, 1), (1.2, 1.02), (2.4, 1), (3.6, 1.02), (4.8, 1)))},
                                                 chase(1.0, 0.09, 0.2)),
                 build=[['shimmerSweep', dict(at=3.2, dur=0.7, peak=0.5)]]),
    'anticipate': dict(dur=0.56, loop=True, tracks=merge(
        {'sign': dict(sy=keys((0, 1.03), (0.14, 1.06), (0.28, 1.03), (0.42, 1.065), (0.56, 1.03)), sx=keys((0, 1.03), (0.14, 1.05), (0.28, 1.03), (0.42, 1.05), (0.56, 1.03))),
         'ribbon': dict(rot=keys((0, -1.6), (0.28, 1.6), (0.56, -1.6)))},
        {'b%d' % i: blip(0.02 if i % 2 == 0 else 0.3, 0.24, 1.0, 1.3) for i in range(12)})),
    'win': dict(dur=1.4, tracks=merge(
        {'$root': dict(y=keys((0.16, 0), (0.36, -26, 'out'), (1.0, -24), (1.16, 0, 'quadIn'))),
         'sign': dict(y=keys((0, 0), (0.16, 7), (0.36, 0, 'out')),
                      sy=keys((0, 1), (0.16, 0.9), (0.36, 1.14, BEZ), (0.5, 1.0), (0.64, 1.11, 'out'), (0.8, 1.0), (1.0, 1.0), (1.16, 1.04, 'quadIn'), (1.22, 0.92, 'out'), (1.31, 1.02), (1.4, 1)),
                      sx=keys((0, 1), (0.16, 0.94), (0.36, 1.14, BEZ), (0.5, 1.0), (0.64, 1.11, 'out'), (0.8, 1.0), (1.0, 1.0), (1.16, 0.97, 'quadIn'), (1.22, 1.06, 'out'), (1.31, 0.99), (1.4, 1))),
         'ribbon': dict(rot=keys((0.3, 0), (0.44, -4.5), (0.6, 4), (0.76, -3), (0.92, 2), (1.08, -1), (1.2, 0)),
                        sy=keys((0.3, 1), (0.44, 1.1), (0.6, 0.94), (0.76, 1.07), (0.92, 0.97), (1.08, 1)),
                        sx=keys((0.2, 1), (0.4, 1.08, 'out'), (0.7, 1.03), (1.1, 1))),
         'ring': dict(alpha=keys((0.32, 0), (0.38, 0.95, 'out'), (0.8, 0, 'sine')), sx=keys((0.32, 0.6), (0.8, 1.45, 'out')), sy=keys((0.32, 0.6), (0.8, 1.45, 'out')))},
        both(chase(0.16, 0.032, 0.12), allflash([0.62, 0.8, 0.98], 0.14))),
        build=[['shimmerSweep', dict(at=0.66, dur=0.4, peak=0.85)]],
        events=[[0.16, 'fx', 'ses', {'ad': 'bonus_trigger', 'not': 'scene: once for all BONUS cells'}], [0.36, 'fx', 'halka', {'part': 'sign', 'x': 0, 'y': 0}], [0.62, 'fx', 'kivilcim', {'part': 'sign', 'x': 0, 'y': 0, 'adet': 12}]]),
})

# ------------------------------------------------------------------------------------------------ N Gold Nugget: heats up
# heavy. Win: trembles harder and harder while it heats in three colour steps, then shoots straight up, comes down with a
# thud and dust (the scene then flies it to the ball: pop). It never slides sideways.
bo = part('N', 'body', z=2)
gl1 = part('N', 'glint', z=5, blend='add')
P = [aux('dustL', 'dust', [96, 84], -84, 96, z=0), aux('dustR', 'dust', [96, 84], 84, 96, z=0), bo, shimmer('body', bo['size'][1], w=50, rot=26), gl1,
     dict(gl1, name='glint2', x=46, y=-6, size=[62, 68]), dict(gl1, name='glint3', x=4, y=-84, size=[54, 60])]
trem = [(0, 0)] + [(0.035 + i * 0.035, (2 + i * 0.35) * (1 if i % 2 else -1)) for i in range(11)] + [(0.42, 0)]
DEFS['N'] = base('N', P, {
    'land': dict(dur=0.46, tracks={'body': sq((0, 1.0), (0.04, 0.94, 'out'), (0.1, 1.0), k=0.9)},
                 build=[['puff', dict(part='dustL', at=0.02, dur=0.42, rise=8, drift=-44, **{'from': 0.45, 'to': 1.4}, peak=0.8)],
                        ['puff', dict(part='dustR', at=0.02, dur=0.42, rise=8, drift=44, **{'from': 0.45, 'to': 1.4}, peak=0.8)],
                        ['shake', dict(part='body', at=0.08, dur=0.3, amp=4, freq=24, axis='y')]],
                 events=[[0, 'sfx', 'land_nugget'], [0.02, 'fx', 'toz', {'part': '$root', 'x': 0, 'y': 0, 'adet': 10}], [0.02, 'fx', 'sarsinti', {'amp': 1.5, 'eksen': 'y'}]]),
    'idle': dict(dur=3.6, loop=True, build=[['glint', dict(part='glint', at=0.8, dur=0.44, scale=1.0, spin=40)], ['glint', dict(part='glint2', at=2.1, dur=0.4, scale=0.9, spin=-40)],
                                            ['shimmerSweep', dict(at=2.9, dur=0.6, peak=0.4)]]),
    'anticipate': dict(dur=0.6, loop=True, tracks={'body': dict(y=keys((0, -1.5), (0.075, 1.5), (0.15, -1.5), (0.225, 1.5), (0.3, -1.5), (0.375, 1.5), (0.45, -1.5), (0.525, 1.5), (0.6, -1.5)),
                                                                tint=keys((0, '#ffe2b0'), (0.3, '#ffc27a'), (0.6, '#ffe2b0')), sy=keys((0, 0.985), (0.3, 0.97), (0.6, 0.985)))}),
    'win': dict(dur=1.3, tracks={
        'body': dict(y=keys(*trem), tint=keys((0, None), (0.13, '#ffe0a8'), (0.15, '#ffe0a8'), (0.27, '#ffb866'), (0.29, '#ffb866'), (0.42, '#ff8e42'), (0.6, '#ffd08a'), (0.86, None))),
        '$root': merge(sq((0, 1), (0.42, 0.88, 'inOut'), (0.52, 1.15, 'quadOut'), (0.66, 1.03), (0.8, 1.08, 'quadIn'), (0.87, 0.84, 'out'), (0.98, 1.05), (1.1, 0.985), (1.22, 1), k=0.8),
                       dict(y=keys((0.42, 0), (0.64, -54, 'quadOut'), (0.84, 0, 'quadIn'))))},
        build=[['glint', dict(part='glint3', at=0.46, dur=0.3, scale=1.2, spin=60)], ['glint', dict(part='glint', at=0.54, dur=0.32, scale=1.3, spin=-70)], ['glint', dict(part='glint2', at=0.62, dur=0.3, scale=1.2, spin=60)],
               ['puff', dict(part='dustL', at=0.84, dur=0.4, rise=8, drift=-40, **{'from': 0.45, 'to': 1.4}, peak=0.8)],
               ['puff', dict(part='dustR', at=0.84, dur=0.4, rise=8, drift=40, **{'from': 0.45, 'to': 1.4}, peak=0.8)]],
        events=[[0.46, 'fx', 'kivilcim', {'part': 'body', 'x': 0, 'y': -110, 'adet': 10}], [0.84, 'fx', 'toz', {'part': '$root', 'x': 0, 'y': 0, 'adet': 10}], [0.84, 'fx', 'sarsinti', {'amp': 1.5, 'eksen': 'y'}]]),
})

if __name__ == '__main__':
    for sid, d in DEFS.items():
        print(dump(d, os.path.join(OUT, sid + '.json')))
