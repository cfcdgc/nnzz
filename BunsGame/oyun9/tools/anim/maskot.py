# -*- coding: utf-8 -*-
"""BG28 Genie Loophole: genie cut-out puppet (kits/sahne kukla.js schema, API-kukla.md).

   python tools/anim/maskot.py   ->  game/assets/maskot.json

Source: game/assets/art/maskot/parcalar.json (pivot normalised; x,y = attach point in the PARENT texture from its top-left;
rot = rest angle relative to the parent; z fixed). Units = texture px (part size = texture size).
Kukla schema wants a child's x,y relative to the parent's PIVOT: x - pivotParent.x * wParent, y - pivotParent.y * hParent.
Root part = torso, its pivot = the waist. Definition box `size` covers every part with room for the jumps and raised arms;
`base` = the waist relative to the box centre, also written as meta.waist for the scene (k.boyut(size * 0.5333)).
No mesh bending: rigid parts, joints under the bolero / bracelets (z order from parcalar.json, never changes).
"""
import json, math, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'game', 'assets', 'art', 'maskot', 'parcalar.json')
OUT = os.path.join(ROOT, 'game', 'assets', 'maskot.json')

SIZE = [920, 1040]           # box: x -560..360, y -580..460 around the waist
WAIST = [100, 60]            # waist relative to the box centre (texture px)

PH = {'torso': '#14b8b0', 'head': '#c98a5a', 'ponytail': '#d21f6e', 'armL': '#c98a5a', 'armR': '#c98a5a', 'handL': '#c98a5a', 'handR': '#c98a5a',
      'contract': '#f4ead0', 'tail1': '#1fd0d8', 'tail2': '#1fd0d8', 'tail3': '#1fd0d8', 'lidL': '#c98a5a', 'lidR': '#c98a5a',
      'mouth_grin': '#7a1630', 'mouth_o': '#7a1630', 'mouth_laugh': '#7a1630'}
# 6 Dec 2026, owner ("sabitle"): the arms are FIXED to the body as painted. The parts are cut from one painting with no arm root
# under the sleeves, so every arm/hand rotation showed a seam or a scroll through the arm. Arms and hands never rotate: no clip
# channel, no breath, no automatic follow-through (arc [0, 0] = no hinge). Life comes from the float, head, hair, tail, scroll, face.
FIXED = ('armL', 'armR', 'handL', 'handR')
ARC = {'armL': [0, 0], 'armR': [0, 0], 'handL': [0, 0], 'handR': [0, 0], 'head': [-12, 12], 'tail1': [-10, 10]}
SPRING = {'ponytail': {'stiffness': 55, 'damping': 5, 'gain': 0.9, 'max': 16},
          'contract': {'stiffness': 80, 'damping': 6, 'gain': 1.0, 'max': 6},
          'tail2': {'stiffness': 45, 'damping': 5, 'gain': 0.8, 'max': 12},
          'tail3': {'stiffness': 38, 'damping': 4.5, 'gain': 0.9, 'max': 16}}
SWAP = ['lidL', 'lidR', 'mouth_grin', 'mouth_o', 'mouth_laugh']


def r1(v): return round(v, 1)


def parts():
    src = json.load(open(SRC, encoding='utf-8'))['parts']
    by = {p['name']: p for p in src}
    out = []
    for p in src:
        n, (w, h) = p['name'], p['size']
        d = {'name': n}
        if p['parent']:
            q = by[p['parent']]
            d['parent'] = p['parent']
            d['x'] = r1(p['x'] - q['pivot'][0] * q['size'][0])
            d['y'] = r1(p['y'] - q['pivot'][1] * q['size'][1])
        else:
            d['x'], d['y'] = WAIST            # root part sits on the waist (= base)
        if p.get('rot'): d['rot'] = p['rot']
        d.update({'size': [w, h], 'pivot': p['pivot'], 'z': p['z'], 'tex': n,
                  'ph': {'shape': 'round', 'r': 12, 'color': PH[n], 'stroke': '#1a0f24', 'sw': 3}})
        if n in ARC: d['arc'] = ARC[n]
        if n in SPRING: d['spring'] = SPRING[n]; d['dir'] = 90; d['len'] = h
        if n in SWAP: d['aux'] = True; d['visible'] = False
        out.append(d)
    # slots (not drawn): index finger tip of the pointing hand, end of the contract scroll
    hl, ct = by['handL'], by['contract']
    out.append({'name': 'finger', 'parent': 'handL', 'slot': True, 'x': r1(0 - hl['pivot'][0] * hl['size'][0]),
                'y': r1(12.5 - hl['pivot'][1] * hl['size'][1]), 'z': 6.5})
    out.append({'name': 'contractTip', 'parent': 'contract', 'slot': True, 'x': r1(139 - ct['pivot'][0] * ct['size'][0]),
                'y': r1(366 - ct['pivot'][1] * ct['size'][1]), 'z': 4})
    return out


def wave(dur, amp, phase, n=8, base=0.0):
    """loopable sine on one channel (first key == last key), phase in turns"""
    return [[round(dur * i / n, 3), round(base + amp * math.sin(2 * math.pi * (i / n + phase)), 2)] for i in range(n)] + \
           [[dur, round(base + amp * math.sin(2 * math.pi * phase), 2)]]


def show(a, b):
    """visible swap part shown from a to b (>= 4 frames, basamakli)"""
    return {'visible': [[0, False], [a, True], [b, False]]}


BZ = [0.32, 0, 0.25, 1.35]
C = {}

# idle 4.4 s: the genie floats (root bob), body sways a little, big slow tail wave (tail1 -> tail3 phase lag), arms drift
C['idle'] = {'dur': 4.4, 'loop': True, 'tracks': {
    '$root': {'y': wave(4.4, 7, 0.25, base=-7)},
    'torso': {'rot': wave(4.4, 1.2, 0.0)},
    'head': {'rot': wave(4.4, 1.6, 0.6)},
    'armL': {'rot': wave(4.4, 3.0, 0.15)}, 'handL': {'rot': wave(4.4, 2.5, 0.35)},
    'armR': {'rot': wave(4.4, 2.5, 0.55)}, 'handR': {'rot': wave(4.4, 3.0, 0.75)},
    'tail1': {'rot': wave(4.4, 4, 0.0)}, 'tail2': {'rot': wave(4.4, 9, 0.12)}, 'tail3': {'rot': wave(4.4, 14, 0.24)},
    'ponytail': {'rot': wave(4.4, 2.5, 0.4)}}}
# fidgets
C['fix_glasses'] = {'dur': 0.9, 'tracks': {
    'head': {'rot': [[0, 0], [0.16, 2, 'sine'], [0.36, -6, 'out'], [0.56, -5], [0.76, 0.8], [0.9, 0]],
             'y': [[0, 0], [0.36, 4, 'out'], [0.62, 3], [0.9, 0]]},
    'armL': {'rot': [[0, 0], [0.2, 4], [0.46, -3, 'out'], [0.9, 0]]}}}
C['contract_wave'] = {'dur': 1.0, 'tracks': {   # arms fixed (6 Dec): only the scroll flutters from the fist (contract stays outside the arm, -26 +-8)
    'contract': {'rot': [[0, 0], [0.18, -8], [0.38, 3, 'out'], [0.58, -6], [0.78, 2], [1.0, 0]]},
    'armR': {'rot': [[0, 0], [0.16, 5], [0.34, -8, 'out'], [0.52, -2], [0.68, -6], [1.0, 0]]},
    'handR': {'rot': [[0, 0], [0.2, 6], [0.36, -10, 'out'], [0.52, 8], [0.68, -6], [0.84, 2], [1.0, 0]]}}}
# spin: finger snap with the raised right arm: wind up (arm up, hand cocked) -> snap down fast -> recoil, ease out
C['spin'] = {'dur': 0.82, 'tracks': {
    'armR': {'rot': [[0, 0], [0.2, -14, 'sine'], [0.32, 12, 'quadIn'], [0.42, 8, 'out'], [0.6, 2], [0.82, 0]]},
    'handR': {'rot': [[0, 0], [0.2, -16], [0.32, 18, 'quadIn'], [0.44, 6, 'out'], [0.62, 2], [0.82, 0]]},
    'torso': {'rot': [[0, 0], [0.2, -1.5], [0.34, 1.8, 'out'], [0.82, 0]], 'sy': [[0, 1], [0.2, 1.02], [0.34, 0.98, 'out'], [0.56, 1.005], [0.82, 1]]},
    'head': {'rot': [[0, 0], [0.2, -3], [0.36, 4, 'out'], [0.6, -1], [0.82, 0]]},
    'mouth_grin': show(0.26, 0.74)},
    'events': [[0.32, 'sfx', 'genie_snap'], [0.32, 'fx', 'snap', {'part': 'handR'}]]}
# anticipate (held loop): leans toward the board (left), head to the board, pointing arm reaches out; tense small tremble
C['anticipate'] = {'dur': 0.72, 'loop': True, 'fade': 0.22, 'layers': {'blink': 0.3}, 'tracks': {
    '$root': {'y': wave(0.72, 1.5, 0, n=4, base=-4)},
    'torso': {'rot': wave(0.72, 0.6, 0, n=4, base=-6), 'sx': wave(0.72, 0.006, 0.25, n=4, base=1.01)},
    'head': {'rot': wave(0.72, 0.8, 0.25, n=4, base=-5), 'x': wave(0.72, 1, 0.5, n=4, base=-6)},
    'armL': {'rot': wave(0.72, 1.4, 0.1, n=4, base=-12)}, 'handL': {'rot': wave(0.72, 2, 0.3, n=4, base=-6)},
    'armR': {'rot': wave(0.72, 1.2, 0.6, n=4, base=6)},
    'tail2': {'rot': wave(0.72, 5, 0, n=4)}, 'tail3': {'rot': wave(0.72, 8, 0.2, n=4)}}}
# react_small: pointing arm pulls back, then jabs forward, grin; head nods
C['react_small'] = {'dur': 0.94, 'tracks': {
    'armL': {'rot': [[0, 0], [0.16, 7, 'sine'], [0.32, -11, 'out'], [0.48, -8], [0.66, 1.5], [0.94, 0]]},
    'handL': {'rot': [[0, 0], [0.16, 6], [0.34, -10, 'out'], [0.52, -4], [0.94, 0]]},
    'torso': {'rot': [[0, 0], [0.16, 1.2], [0.34, -2.4, 'out'], [0.6, -1], [0.94, 0]]},
    'head': {'rot': [[0, 0], [0.18, 2], [0.4, -4, 'out'], [0.62, 1], [0.94, 0]]},
    'mouth_grin': show(0.12, 0.86)}}
# react_big: crouch -> jump with both arms up (contract flaps) + laugh -> heavy landing squash -> head, arms, tail settle apart
C['react_big'] = {'dur': 1.6, 'layers': {'breath': 0.4}, 'tracks': {
    '$root': {'y': [[0, 0], [0.24, 10], [0.56, -54, 'quadOut'], [0.86, 0, 'quadIn'], [1.0, 6, 'out'], [1.18, -3], [1.36, 0]],
              'sy': [[0, 1], [0.24, 0.93], [0.4, 1.06, 'quadOut'], [0.62, 1.01], [0.86, 1.03, 'quadIn'], [0.96, 0.92, 'out'], [1.12, 1.03], [1.3, 0.99], [1.46, 1]],
              'sx': [[0, 1], [0.24, 1.05], [0.4, 0.96, 'quadOut'], [0.62, 0.995], [0.86, 0.98, 'quadIn'], [0.96, 1.06, 'out'], [1.12, 0.98], [1.3, 1.006], [1.46, 1]]},
    'armL': {'rot': [[0, 0], [0.24, -10], [0.5, 20, BZ], [0.9, 16], [1.2, 3], [1.4, -2], [1.6, 0]]},
    'armR': {'rot': [[0, 0], [0.24, 10], [0.5, -20, BZ], [0.9, -15], [1.2, -2], [1.4, 2], [1.6, 0]]},
    'handL': {'rot': [[0, 0], [0.3, 8], [0.56, -14, 'out'], [0.9, -8], [1.24, 3], [1.6, 0]]},
    'handR': {'rot': [[0, 0], [0.4, -12], [0.6, 14, 'out'], [0.76, -10], [0.92, 8], [1.1, -4], [1.4, 0]]},
    'head': {'rot': [[0, 0], [0.24, 4], [0.5, -7, 'out'], [0.84, -5], [1.0, 4, 'out'], [1.2, -1.5], [1.42, 0]]},
    'tail1': {'rot': [[0, 0], [0.3, -5], [0.6, 7, 'out'], [0.96, -6], [1.24, 2], [1.5, 0]]},
    'tail2': {'rot': [[0, 0], [0.36, -9], [0.68, 12, 'out'], [1.04, -9], [1.32, 3], [1.6, 0]]},
    'tail3': {'rot': [[0, 0], [0.42, -12], [0.76, 16, 'out'], [1.1, -12], [1.4, 4], [1.6, 0]]},
    'mouth_laugh': show(0.22, 1.36)},
    'events': [[0.5, 'fx', 'sparkle', {'part': 'contract'}]]}
# sad: shrug (shoulders up = torso lifts, head sinks, arms drop) with an "oh", slow return
C['sad'] = {'dur': 1.5, 'layers': {'look': 0}, 'tracks': {
    'torso': {'sy': [[0, 1], [0.14, 0.985], [0.4, 1.045, 'out'], [0.8, 1.04], [1.1, 0.99], [1.32, 1.005], [1.5, 1]]},
    'head': {'y': [[0, 0], [0.14, -2], [0.4, 8, 'out'], [0.84, 7], [1.2, 0]], 'rot': [[0, 0], [0.4, 6, 'out'], [0.9, 5], [1.3, 0]]},
    'armL': {'rot': [[0, 0], [0.14, 3], [0.42, -14, 'out'], [0.86, -12], [1.3, 0]]},
    'armR': {'rot': [[0, 0], [0.14, -3], [0.42, 12, 'out'], [0.86, 10], [1.3, 0]]},
    'handL': {'rot': [[0, 0], [0.42, -10, 'out'], [0.86, -8], [1.3, 0]]},
    'handR': {'rot': [[0, 0], [0.42, 10, 'out'], [0.86, 8], [1.3, 0]]},
    'mouth_o': show(0.16, 1.26)}}
# bonus: whole genie rises, arms swing wide open, tail fans, laughs; lands back on her float height
C['bonus'] = {'dur': 2.2, 'layers': {'breath': 0.4}, 'tracks': {
    '$root': {'y': [[0, 0], [0.24, 8], [0.7, -46, 'out'], [1.5, -40], [1.9, 0, 'inOut'], [2.04, 3], [2.2, 0]],
              'sy': [[0, 1], [0.24, 0.94], [0.48, 1.05, 'out'], [0.8, 1.0], [1.9, 1.0], [2.0, 0.96, 'out'], [2.2, 1]],
              'sx': [[0, 1], [0.24, 1.04], [0.48, 0.97, 'out'], [0.8, 1.0], [1.9, 1.0], [2.0, 1.03, 'out'], [2.2, 1]]},
    'armL': {'rot': [[0, 0], [0.24, 8], [0.62, -26, BZ], [1.5, -22], [1.9, 0, 'inOut'], [2.2, 0]]},
    'armR': {'rot': [[0, 0], [0.24, -8], [0.62, 36, BZ], [1.5, 32], [1.9, 0, 'inOut'], [2.2, 0]]},
    'handL': {'rot': [[0, 0], [0.62, -12, 'out'], [1.5, -10], [1.9, 0]]},
    'handR': {'rot': [[0, 0], [0.62, 14, 'out'], [0.8, 8], [1.0, 14], [1.5, 10], [1.9, 0]]},
    'head': {'rot': [[0, 0], [0.24, 3], [0.62, -6, 'out'], [1.5, -5], [1.9, 0]]},
    'tail1': {'rot': [[0, 0], [0.5, -6], [1.0, 6], [1.5, -4], [2.0, 2], [2.2, 0]]},
    'tail2': {'rot': [[0, 0], [0.6, -10], [1.1, 10], [1.6, -6], [2.1, 2], [2.2, 0]]},
    'tail3': {'rot': [[0, 0], [0.7, -14], [1.2, 14], [1.7, -8], [2.2, 0]]},
    'mouth_laugh': show(0.3, 1.84)},
    'events': [[0.62, 'fx', 'sparkle', {'part': 'torso'}]]}
# carpan: lifts the contract high, shakes it ("signed!"), proud chest, grin; no pointing at the seals
C['carpan'] = {'dur': 1.4, 'tracks': {
    'armR': {'rot': [[0, 0], [0.18, 6], [0.44, -20, BZ], [1.0, -17], [1.3, 0]]},
    'handR': {'rot': [[0, 0], [0.18, 6], [0.44, -14, 'out'], [0.56, 10], [0.68, -10], [0.8, 8], [0.92, -5], [1.04, 2], [1.3, 0]]},
    'torso': {'sy': [[0, 1], [0.18, 0.98], [0.44, 1.035, 'out'], [1.0, 1.03], [1.3, 1]], 'rot': [[0, 0], [0.44, 1.5], [1.0, 1.2], [1.3, 0]]},
    'head': {'rot': [[0, 0], [0.2, -2], [0.46, 5, 'out'], [0.7, 3], [0.9, 5], [1.3, 0]]},
    'armL': {'rot': [[0, 0], [0.3, -6], [1.0, -5], [1.3, 0]]},
    'mouth_grin': show(0.36, 1.2)},
    'events': [[0.56, 'fx', 'sparkle', {'part': 'contractTip'}]]}
# cikis (Unbottled): rises up and out, tail stretches long and straight, arms open; then floats back to rest
C['cikis'] = {'dur': 2.4, 'layers': {'breath': 0.3}, 'tracks': {
    '$root': {'y': [[0, 0], [0.26, 10], [0.9, -64, 'out'], [1.6, -58], [2.2, 0, 'inOut'], [2.4, 0]],
              'sy': [[0, 1], [0.26, 0.94], [0.6, 1.07, 'out'], [1.6, 1.05], [2.2, 1, 'inOut'], [2.4, 1]],
              'sx': [[0, 1], [0.26, 1.04], [0.6, 0.97, 'out'], [1.6, 0.98], [2.2, 1, 'inOut'], [2.4, 1]]},
    'tail1': {'sy': [[0, 1], [0.4, 1], [1.0, 1.18, 'out'], [1.6, 1.15], [2.2, 1, 'inOut']], 'rot': [[0, 0], [1.0, -4], [1.6, 3], [2.2, 0]]},
    'tail2': {'sy': [[0, 1], [0.5, 1], [1.1, 1.22, 'out'], [1.7, 1.18], [2.3, 1, 'inOut']], 'rot': [[0, 0], [1.1, -8], [1.7, 6], [2.3, 0]]},
    'tail3': {'sy': [[0, 1], [0.6, 1], [1.2, 1.28, 'out'], [1.8, 1.22], [2.4, 1, 'inOut']], 'rot': [[0, 0], [1.2, -10], [1.8, 8], [2.4, 0]]},
    'armL': {'rot': [[0, 0], [0.3, 6], [0.9, 16, BZ], [1.6, 12], [2.2, 0, 'inOut']]},
    'armR': {'rot': [[0, 0], [0.3, 8], [0.9, -16, BZ], [1.6, -12], [2.2, 0, 'inOut']]},
    'head': {'rot': [[0, 0], [0.3, 3], [0.9, -5, 'out'], [1.6, -4], [2.2, 0]]},
    'mouth_laugh': show(0.5, 1.9)}}

STATES = {
    'idle': {'fidgets': [{'clip': 'fix_glasses', 'every': [4, 8]}, {'clip': 'contract_wave', 'every': [5, 9]}]},
    'spin': {}, 'anticipate': {'loop': True}, 'react_small': {}, 'react_big': {'priority': 2}, 'sad': {},
    'bonus': {'priority': 3, 'next': 'idle'}, 'carpan': {'priority': 2}, 'cikis': {'priority': 3, 'next': 'idle'}}

LAYERS = {
    'breath': {'period': 4.0, 'parts': {'torso': {'sy': 0.016}, 'head': {'y': -2.5, 'lag': 0.1}, 'tail1': {'rot': 2.5, 'lag': 0.2}, 'tail2': {'rot': 4, 'lag': 0.35},
                                        'tail3': {'rot': 6, 'lag': 0.5}}},
    'blink': {'every': [2.4, 5.5], 'dur': 0.16, 'double': 0.18, 'parts': {'lidL': {'visible': True}, 'lidR': {'visible': True}}},
    'look': {'origin': 'head', 'range': 700, 'speed': 7, 'wander': True, 'parts': {'head': {'rot': 3}}}}

if __name__ == '__main__':
    for cn in C:   # fixed arms: drop every arm/hand channel from every clip
        for n in FIXED:
            C[cn]['tracks'].pop(n, None)
    d = {'name': 'genie', 'size': SIZE, 'base': WAIST, 'fade': 0.16,
         'meta': {'waist': WAIST, 'drawScale': 0.5333, 'note': 'k.boyut(size[0]*0.5333, size[1]*0.5333); waist = waist offset from the box centre in texture px; slots finger (index fingertip, handL) and contractTip (scroll end)'},
         'parts': parts(), 'layers': LAYERS, 'initial': 'idle', 'states': STATES, 'clips': C}
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
    print('wrote', OUT, len(d['parts']), 'parts,', len(C), 'clips')
