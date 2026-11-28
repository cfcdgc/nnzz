"""BG22 Vampire Teller: puppet definitions for kits/sahne/kukla.js (symbols + the vampire-bat mascot).

    python tools/anim_uret.py            -> game/assets/semboller/{COIN,GOBLET,MOON,GAR,STK,HOL,MIR}.json, game/assets/maskot.json
    python tools/anim_uret.py --qa       -> also qa/anim-doku/ (one flat texture folder for the preview/strip tools) and
                                            qa/anim-serit/liste.json (batch list for kanit/klip-serit.js)

Rest poses come from the cut art: art/out/sym/semboller.json (symbol canvas 256 = one cell, x,y = top-left of a part on the
canvas, pivot 0..1) and art/out/maskot/maskot.json (design px, root = torso centre, joint = pivot in root space).
Every clip is written here by hand: anticipation -> action -> settle, each symbol with its own small story (TASARIM section 7).
Texture keys = file name without extension (art/sym, art/fx, art/maskot, art/sahne); every part also has a `ph` placeholder.
Units: definition units = the symbol canvas px / the mascot design px; (0, 0) = the box centre, +y down, rot + = clockwise.
"""
import json, math, os, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SYM = json.load(open(os.path.join(ROOT, 'art', 'out', 'sym', 'semboller.json'), encoding='utf-8'))
MAS = json.load(open(os.path.join(ROOT, 'art', 'out', 'maskot', 'maskot.json'), encoding='utf-8'))
OUT_SYM = os.path.join(ROOT, 'game', 'assets', 'semboller')
OUT_MAS = os.path.join(ROOT, 'game', 'assets', 'maskot.json')

OV = [0.32, 0, 0.25, 1.35]          # leaves rest smoothly, overshoots at the end (never `back` on a still part)
SNAP = [0.55, 0, 0.9, 0.3]          # fast in, hard stop
C = 128.0                           # symbol canvas centre
# the only sound names the sound agent produces (TASARIM / brief); nothing else goes into an sfx event
SFX_SYM = {'land_coin', 'land_goblet', 'land_moon', 'land_blank', 'garlic_react', 'stake_thunk', 'holy_pop', 'mirror_shine',
           'moon_hit', 'goblet_pour', 'lock_ice', 'coin_drain'}
SFX_BAT = {'lick', 'burp', 'bat_disgust', 'wings_flap'}


def r(v, n=2):
    v = round(v, n)
    return int(v) if v == int(v) else v


def K(*keys):
    """keys: (t, v) or (t, v, ease) tuples -> list form, rounded"""
    out = []
    for k in keys:
        e = [r(k[0], 3), r(k[1], 4) if isinstance(k[1], (int, float)) and not isinstance(k[1], bool) else k[1]]
        if len(k) > 2: e.append(k[2])
        out.append(e)
    return out


def merge(*ds):
    o = {}
    for d in ds:
        for p, chs in d.items():
            o.setdefault(p, {}).update(chs)
    return o


def wob(t0, t1, n, amp, base=0.0, decay=True):
    """n half-swings between t0 and t1 around base, ending exactly on base"""
    out = [(t0, base)]
    for i in range(1, n):
        a = amp * ((1 - i / n) if decay else 1)
        out.append((t0 + (t1 - t0) * i / n, base + (a if i % 2 else -a), 'sine'))
    out.append((t1, base, 'sine'))
    return K(*out)


# ======================================================================================================== symbols
def spart(sid, pname):
    return next(p for p in SYM[sid]['parts'] if p['part'] == pname)


def spiv(sid, pname):
    """pivot point of a symbol part, in definition units (canvas - 128)"""
    p = spart(sid, pname)
    return (p['x'] + p['pivot'][0] * p['w'] - C, p['y'] + p['pivot'][1] * p['h'] - C)


PH = {'coin': '#c8202c', 'goblet': '#e8b830', 'bonus': '#f08a28', 'garlic': '#efe6d2', 'stake': '#d9cbb0', 'holy': '#2f6fd8', 'mirror': '#9fe8ee'}


def part(sid, pname, name=None, parent=None, **kw):
    p = spart(sid, pname); x, y = spiv(sid, pname)
    if parent:
        px, py = spiv(sid, parent); x -= px; y -= py
    tex = os.path.splitext(os.path.basename(p['file']))[0]
    d = {'name': name or pname, 'x': r(x), 'y': r(y), 'size': [p['w'], p['h']], 'pivot': [r(p['pivot'][0], 3), r(p['pivot'][1], 3)],
         'z': p['z'], 'tex': tex, 'ph': {'shape': 'round', 'color': PH[sid], 'stroke': '#14100c', 'sw': 4}}
    if parent: d['parent'] = parent
    if p['hide']: d['hide'] = True
    if p['aux'] or p['hide']: d['aux'] = True
    d.update(kw)
    return d


def aux(name, tex, x, y, size, z=8, parent=None, ph='#ffffff', **kw):
    """helper sprite, hidden at rest (sparkle, drop, dust)"""
    d = {'name': name, 'x': r(x), 'y': r(y), 'size': size, 'pivot': [0.5, 0.5], 'z': z, 'tex': tex, 'hide': True, 'aux': True,
         'ph': {'shape': 'ellipse', 'color': ph, 'alpha': 0.85}}
    if parent: d['parent'] = parent
    d.update(kw)
    return d


def shimmer(name, over, x, y, size, rot=20, z=6):
    return {'name': name, 'type': 'shimmer', 'parent': over, 'over': over, 'x': x, 'y': y, 'rot': rot, 'size': size, 'z': z}


def slot(parent, x, y, z=9):
    return {'name': 'val', 'parent': parent, 'slot': True, 'x': r(x), 'y': r(y), 'z': z}


def foot(sid):
    return r(max(p['y'] + p['h'] for p in SYM[sid]['parts'] if not p['hide']) - C, 1)


def sym(name, sid, parts, clips):
    clips.setdefault('dim', {'build': [['dim', {'dur': 0.2, 'tint': '#4b5d6a', 'scale': 0.95}]]})
    for c in clips.values():
        for ev in c.get('events', []):
            assert ev[1] != 'sfx' or ev[2] in SFX_SYM, (name, ev)
    return {'name': name, 'size': [256, 256], 'base': [0, foot(sid)], 'fill': 1, 'fade': 0.12, 'varsayilan': False,
            'parts': parts, 'clips': clips}


def sparkle(name, at, dur, peak=1.0, spin=50, a=1.0):
    """hidden glint sprite: pops with overshoot (from 0.2, never from a still full size), turns, shrinks away"""
    e = at + dur
    return {name: {'sx': K((at, 0.2), (at + dur * 0.4, peak, OV), (e, 0.15, 'in')), 'sy': K((at, 0.2), (at + dur * 0.4, peak, OV), (e, 0.15, 'in')),
                   'rot': K((at, -spin / 2), (e, spin / 2, 'lin')), 'alpha': K((at, 0), (at + dur * 0.15, a, 'out'), (at + dur * 0.75, a), (e, 0, 'sine'))}}


# ---------------------------------------------------------------------------------------------------- COIN (blood coin)
def COIN():
    bx, by = spiv('coin', 'body')
    va = SYM['coin']['value_area']
    P = [part('coin', 'body'),
         part('coin', 'drained', parent='body'),
         part('coin', 'frost', parent='body'),
         part('coin', 'drop', parent='body', arc=[-20, 20]),
         shimmer('shine', 'body', 0, -12, [46, 250], rot=22, z=5),
         aux('spark', 'glint', 58, -70, [34, 44], z=6, parent='body'),
         aux('spark2', 'glint', -54, 38, [26, 34], z=6, parent='body'),
         slot('body', va['cx'] - C - bx, va['cy'] - C - by)]
    # land: a heavy disc: one hard squash, a short rebound; the drip under it stretches out as a drop, swings and is sucked back
    land = {'dur': 0.42, 'tracks': {
        '$root': {'sy': K((0, 1.05), (0.05, 0.86, 'out'), (0.15, 1.035), (0.25, 0.985), (0.34, 1)),
                  'sx': K((0, 0.97), (0.05, 1.09, 'out'), (0.15, 0.98), (0.25, 1.008), (0.34, 1))},
        'drop': {'alpha': K((0.03, 0), (0.08, 1, 'out'), (0.33, 1), (0.42, 0)),
                 'sy': K((0.03, 0.3), (0.12, 1.3, 'out'), (0.2, 0.85), (0.28, 1.08), (0.42, 0.3, 'in')),
                 'sx': K((0.03, 0.8), (0.12, 0.85), (0.2, 1.12), (0.28, 0.95), (0.42, 0.8)),
                 'rot': K((0.05, 0), (0.13, 9), (0.22, -7), (0.31, 3.5), (0.42, 0))}},
        'events': [[0, 'sfx', 'land_coin']]}
    # idle: the drip swells into a drop and pulls back, later a glint runs over the rim
    idle = {'dur': 3.4, 'loop': True, 'tracks': merge({
        'drop': {'alpha': K((0, 0), (1.3, 0), (1.5, 0.95, 'out'), (2.0, 0.95), (2.25, 0)),
                 'sy': K((0, 0.3), (1.3, 0.3), (1.75, 1.0, 'sine'), (2.25, 0.3, 'in'), (3.4, 0.3)),
                 'rot': K((0, 0), (1.6, 0), (1.85, 4), (2.1, -2), (2.3, 0), (3.4, 0))}},
        sparkle('spark', 2.6, 0.4, 0.8, 40, 0.9))}
    # win: the moment before the bat drinks it: the coin braces (squats), is drawn up tall as if sucked from above, the drop is
    # pulled UP into the coin, a band of light runs over the red face, a sparkle; it lets go and wobbles back onto its rim
    win = {'dur': 1.1, 'tracks': merge({
        '$root': {'sy': K((0, 1), (0.18, 0.9, 'sine'), (0.42, 1.13, OV), (0.56, 1.1), (0.7, 0.95, 'sine'), (0.83, 1.03), (0.96, 0.99), (1.1, 1)),
                  'sx': K((0, 1), (0.18, 1.07, 'sine'), (0.42, 0.93, OV), (0.56, 0.94), (0.7, 1.04, 'sine'), (0.83, 0.985), (0.96, 1.005), (1.1, 1)),
                  'y': K((0.18, 0), (0.44, -7, 'out'), (0.62, -6), (0.74, 0, 'quadIn'))},
        'drop': {'alpha': K((0, 0), (0.06, 1, 'out'), (0.5, 1), (0.58, 0)),
                 'sy': K((0, 0.4), (0.18, 1.35, 'out'), (0.5, 0.25, 'quadIn')),
                 'sx': K((0, 0.9), (0.18, 0.8), (0.5, 1.1)),
                 'rot': K((0, 0), (0.12, -5), (0.24, 4), (0.36, 0))}},
        sparkle('spark', 0.5, 0.42, 1.15, 70), sparkle('spark2', 0.62, 0.36, 0.85, -60)),
        'build': [['shimmerSweep', {'part': 'shine', 'at': 0.36, 'dur': 0.42, 'peak': 0.9}]]}
    # lock (hold & spin): the frost ring falls onto the coin and snaps shut ("click"), the coin shivers; the ring STAYS visible
    lock = {'dur': 0.5, 'tracks': merge({
        'frost': {'alpha': K((0, 0), (0.08, 1, 'out'), (0.5, 1)),
                  'sx': K((0, 1.25), (0.16, 0.97, 'quadIn'), (0.24, 1.025, 'out'), (0.32, 0.995), (0.4, 1)),
                  'sy': K((0, 1.25), (0.16, 0.97, 'quadIn'), (0.24, 1.025, 'out'), (0.32, 0.995), (0.4, 1)),
                  'rot': K((0, -8), (0.16, 0, 'quadIn'))},
        'body': {'x': wob(0.16, 0.44, 7, 1.6), 'sy': K((0.14, 1), (0.18, 0.96, 'out'), (0.28, 1.01), (0.38, 1))}},
        sparkle('spark', 0.17, 0.3, 0.9, 50)),
        'events': [[0.16, 'sfx', 'lock_ice']]}
    # drain: the coin is sucked empty: it shrinks inwards, the dull drained disc fades in over it; it ends DRAINED
    drain = {'dur': 0.45, 'tracks': {
        'body': {'sx': K((0, 1), (0.2, 0.88, 'in'), (0.32, 1.03, 'out'), (0.45, 1)), 'sy': K((0, 1), (0.2, 0.86, 'in'), (0.32, 1.035, 'out'), (0.45, 1))},
        'drained': {'alpha': K((0.06, 0), (0.3, 1, 'sine'), (0.45, 1))}},
        'events': [[0, 'sfx', 'coin_drain']]}
    # anticipate: tense, the coin stands a little taller and shivers; the drop peeks out and pulls back
    anticipate = {'dur': 0.6, 'loop': True, 'tracks': {
        '$root': {'sy': K((0, 1.03), (0.15, 1.045), (0.3, 1.03), (0.45, 1.045), (0.6, 1.03)), 'sx': K((0, 0.985), (0.15, 0.975), (0.3, 0.985), (0.45, 0.975), (0.6, 0.985))},
        'drop': {'alpha': K((0, 0.8), (0.6, 0.8)), 'sy': K((0, 0.55), (0.3, 0.8), (0.6, 0.55)), 'rot': K((0, -3), (0.3, 3), (0.6, -3))}}}
    return sym('COIN', 'coin', P, {'land': land, 'idle': idle, 'win': win, 'lock': lock, 'drain': drain, 'anticipate': anticipate})


# ---------------------------------------------------------------------------------------------------- GOBLET (lemon-gold)
def GOBLET():
    bx, by = spiv('goblet', 'body')
    rim = (60 - C - bx, 50 - C - by)                       # left lip of the bowl, relative to the body pivot (its foot)
    P = [part('goblet', 'body', arc=[-6, 6]),
         part('goblet', 'blood', parent='body', arc=[-18, 12]),
         aux('drip1', 'drop', rim[0], rim[1], [18, 30], z=3, parent='body', ph='#c8202c'),
         aux('drip2', 'drop', rim[0] + 10, rim[1] + 4, [13, 22], z=3, parent='body', ph='#c8202c'),
         aux('drip3', 'drop', rim[0] + 4, rim[1] + 8, [10, 17], z=3, parent='body', ph='#c8202c'),
         aux('spark', 'glint', 76, -150, [30, 39], z=6, parent='body'),
         # karar: ajan - value on the front of the bowl, under the jewel band (canvas 128, 122), where the bowl is ~150 px wide
         slot('body', 128 - C - bx, 122 - C - by)]
    # land: a metal cup "tings": a short firm squash, then a fast fine ring of the metal, the blood sloshes in the bowl
    land = {'dur': 0.4, 'tracks': merge({
        '$root': {'sy': K((0, 1.04), (0.04, 0.92, 'out'), (0.12, 1.02), (0.2, 1))},
        'body': {'sx': wob(0.04, 0.38, 10, 0.016, 1.0)},
        'blood': {'rot': K((0, 0), (0.08, -8, 'out'), (0.18, 6), (0.28, -3), (0.4, 0)), 'sy': K((0, 1), (0.08, 1.14, 'out'), (0.18, 0.93), (0.28, 1.04), (0.4, 1))}},
        sparkle('spark', 0.05, 0.3, 0.9, 50)),
        'events': [[0, 'sfx', 'land_goblet']]}
    idle = {'dur': 3.6, 'loop': True, 'tracks': merge({
        'blood': {'rot': K((0, 0), (1.4, 0), (1.65, -3), (1.95, 2), (2.25, 0), (3.6, 0)), 'sy': K((0, 1), (1.4, 1), (1.7, 1.05), (2.25, 1), (3.6, 1))}},
        sparkle('spark', 2.7, 0.42, 0.75, 40, 0.85))}
    # win: "it tips over" without the symbol turning: the cup leans back (right), then tips about 5 deg towards the bat (left),
    # the blood heaves up and spills over the left lip up-left in three drops; the cup rocks back and the surface settles
    win = {'dur': 1.3, 'tracks': {
        '$root': {'sy': K((0, 1), (0.2, 0.93, 'sine'), (0.42, 1.05, OV), (0.6, 0.98), (0.8, 1.01), (1.0, 1)),
                  'sx': K((0, 1), (0.2, 1.05, 'sine'), (0.42, 0.97, OV), (0.6, 1.01), (1.0, 1))},
        'body': {'rot': K((0, 0), (0.2, 2, 'sine'), (0.44, -5, OV), (0.62, -4.2), (0.8, 1.4, 'sine'), (0.96, -0.6), (1.12, 0.2), (1.3, 0))},
        'blood': {'rot': K((0, 0), (0.2, 5, 'sine'), (0.42, -15, OV), (0.6, -10), (0.76, 7, 'sine'), (0.92, -3), (1.08, 1), (1.24, 0)),
                  'sy': K((0, 1), (0.2, 0.9, 'sine'), (0.4, 1.3, OV), (0.6, 1.18), (0.76, 0.92), (0.92, 1.04), (1.1, 1)),
                  'sx': K((0, 1), (0.4, 1.1, OV), (0.6, 1.06), (0.8, 0.98), (1.1, 1)),
                  'y': K((0, 0), (0.2, 3), (0.42, -9, OV), (0.62, -5), (0.8, 1), (1.0, 0))},
        'drip1': {'alpha': K((0.34, 0), (0.38, 1, 'out'), (0.78, 1), (0.92, 0)), 'x': K((0.34, 0), (0.92, -44, 'out')),
                  'y': K((0.34, 0), (0.58, -46, 'quadOut'), (0.92, -12, 'quadIn')), 'rot': K((0.34, 30), (0.92, -40)), 'sy': K((0.34, 0.6), (0.5, 1.1), (0.92, 0.9))},
        'drip2': {'alpha': K((0.4, 0), (0.44, 1, 'out'), (0.82, 1), (0.96, 0)), 'x': K((0.4, 0), (0.96, -30, 'out')),
                  'y': K((0.4, 0), (0.62, -58, 'quadOut'), (0.96, -26, 'quadIn')), 'rot': K((0.4, 20), (0.96, -30)), 'sy': K((0.4, 0.6), (0.56, 1.1), (0.96, 0.9))},
        'drip3': {'alpha': K((0.46, 0), (0.5, 1, 'out'), (0.84, 1), (0.98, 0)), 'x': K((0.46, 0), (0.98, -56, 'out')),
                  'y': K((0.46, 0), (0.66, -30, 'quadOut'), (0.98, 4, 'quadIn')), 'rot': K((0.46, 40), (0.98, -20))}},
        'events': [[0.3, 'sfx', 'goblet_pour']]}
    anticipate = {'dur': 0.62, 'loop': True, 'tracks': {
        'body': {'rot': K((0, -1), (0.31, 1), (0.62, -1))},
        'blood': {'rot': K((0, 3), (0.31, -3), (0.62, 3)), 'sy': K((0, 1.06), (0.16, 1.12), (0.31, 1.06), (0.47, 1.12), (0.62, 1.06))}}}
    return sym('GOBLET', 'goblet', P, {'land': land, 'idle': idle, 'win': win, 'anticipate': anticipate})


# ---------------------------------------------------------------------------------------------------- MOON (BONUS scatter)
def MOON():
    mx, my = spiv('bonus', 'moon')
    b = spart('bonus', 'bat')
    bat_foot = (b['x'] + 0.5 * b['w'] - C - mx, b['y'] + 0.9 * b['h'] - C - my)   # the little bat sits on its feet
    P = [part('bonus', 'moon'),
         dict(part('bonus', 'bat', parent='moon'), pivot=[0.5, 0.9], x=r(bat_foot[0]), y=r(bat_foot[1]),
              ph={'shape': 'ellipse', 'color': '#1a1418'}),
         part('bonus', 'ribbon', ph={'shape': 'rect', 'color': '#1c1a1a', 'stroke': '#000000', 'sw': 3}),
         shimmer('shine', 'moon', 0, 0, [52, 230], rot=22, z=1),
         aux('spark', 'glint', -58, -52, [34, 44], z=5)]
    # land: the heavy moon thuds, the ribbon lags and bounces on it, the little bat is shaken up and flaps twice
    land = {'dur': 0.46, 'tracks': {
        '$root': {'sy': K((0, 1.04), (0.09, 0.87, 'quadOut'), (0.24, 1.05, 'sine'), (0.38, 0.99), (0.46, 1)),
                  'sx': K((0, 0.98), (0.09, 1.08, 'quadOut'), (0.24, 0.975, 'sine'), (0.38, 1.004), (0.46, 1)),
                  'y': K((0, -5), (0.09, 0, 'quadIn'))},
        'ribbon': {'y': K((0, -5), (0.09, 6, 'out'), (0.19, -4), (0.29, 2), (0.4, 0)), 'sx': K((0.06, 1), (0.12, 1.06), (0.22, 0.98), (0.34, 1.01), (0.44, 1))},
        'bat': {'y': K((0.05, 0), (0.14, -9, 'quadOut'), (0.24, 0, 'quadIn')),
                'sy': K((0.05, 1), (0.1, 0.5), (0.15, 1.15), (0.2, 0.55), (0.25, 1.1), (0.3, 0.85), (0.38, 1))}},
        'events': [[0, 'sfx', 'land_moon']]}
    idle = {'dur': 3.0, 'loop': True, 'tracks': {
        'bat': {'sy': K((0, 1), (1.2, 1), (1.27, 0.6), (1.34, 1.1), (1.41, 0.65), (1.48, 1.05), (1.6, 1), (3.0, 1)),
                'rot': K((0, 0), (1.2, 0), (1.4, -4), (1.7, 0), (3.0, 0))},
        'ribbon': {'sx': K((0, 1), (0.8, 1), (1.4, 1.012), (2.0, 1), (3.0, 1))}}}
    # win (scatter trigger): the moon draws in, then swells and a light band crosses it; the bat leaps up off the moon flapping
    # hard, the ribbon is pulled taut; the bat drops back onto its perch and the moon settles
    flap = [(0.22 + i * 0.07, 0.5 if i % 2 == 0 else 1.2) for i in range(8)]
    win = {'dur': 1.25, 'tracks': merge({
        'moon': {'sx': K((0, 1), (0.2, 0.92, 'sine'), (0.44, 1.14, OV), (0.62, 1.1), (0.8, 0.97, 'sine'), (0.95, 1.015), (1.1, 1)),
                 'sy': K((0, 1), (0.2, 0.92, 'sine'), (0.44, 1.14, OV), (0.62, 1.1), (0.8, 0.97, 'sine'), (0.95, 1.015), (1.1, 1))},
        'ribbon': {'sx': K((0, 1), (0.2, 0.96, 'sine'), (0.42, 1.12, OV), (0.66, 1.08), (0.82, 0.97), (0.98, 1.01), (1.12, 1)),
                   'sy': K((0, 1), (0.2, 1.06, 'sine'), (0.42, 0.88, OV), (0.66, 0.92), (0.82, 1.03), (1.0, 1)),
                   'y': K((0, 0), (0.2, -3), (0.42, 6, OV), (0.7, 4), (0.9, 0))},
        'bat': {'y': K((0, 0), (0.2, 3, 'sine'), (0.46, -38, 'quadOut'), (0.74, -32), (0.9, 0, 'quadIn'), (0.98, -4, 'out'), (1.06, 0, 'quadIn')),
                'x': K((0.2, 0), (0.5, -8, 'out'), (0.9, 0, 'sine')),
                'rot': K((0.2, 0), (0.46, -12, 'out'), (0.74, 8), (0.9, 0)),
                'sy': K(*([(0, 1), (0.2, 0.75, 'sine')] + flap + [(0.84, 1.0), (0.9, 0.7, 'out'), (0.98, 1.1), (1.08, 1)]))}},
        sparkle('spark', 0.46, 0.42, 1.2, 60)),
        'build': [['shimmerSweep', {'part': 'shine', 'at': 0.3, 'dur': 0.45, 'peak': 0.85}]],
        'events': [[0.22, 'sfx', 'moon_hit']]}
    anticipate = {'dur': 0.56, 'loop': True, 'tracks': {
        'moon': {'sx': K((0, 1.04), (0.14, 1.0), (0.28, 1.04), (0.42, 1.0), (0.56, 1.04)), 'sy': K((0, 1.04), (0.14, 1.0), (0.28, 1.04), (0.42, 1.0), (0.56, 1.04))},
        'bat': {'sy': K((0, 1), (0.07, 0.7), (0.14, 1), (0.21, 0.7), (0.28, 1), (0.35, 0.7), (0.42, 1), (0.49, 0.7), (0.56, 1)), 'y': K((0, -3), (0.28, -5), (0.56, -3))},
        'ribbon': {'sx': K((0, 1.03), (0.56, 1.03))}}}
    return sym('MOON', 'bonus', P, {'land': land, 'idle': idle, 'win': win, 'anticipate': anticipate})


# ---------------------------------------------------------------------------------------------------- GAR (garlic, blank)
def GAR():
    P = [part('garlic', 'body'),
         shimmer('shine', 'body', 0, -110, [48, 260], rot=18, z=2),
         aux('sp1', 'glint', -58, -30, [30, 39], z=4), aux('sp2', 'glint', 64, -62, [36, 47], z=4), aux('sp3', 'glint', 4, -98, [26, 34], z=4)]
    land = {'dur': 0.36, 'tracks': {
        # a papery bulb: a soft squash and a jelly ripple
        'body': {'sy': K((0, 1.04), (0.07, 0.87, 'out'), (0.15, 1.07), (0.22, 0.95), (0.29, 1.025), (0.36, 1)),
                 'sx': K((0, 0.97), (0.07, 1.1, 'out'), (0.15, 0.95), (0.22, 1.035), (0.29, 0.99), (0.36, 1))}},
        'events': [[0, 'sfx', 'land_blank']]}
    idle = {'dur': 3.4, 'loop': True, 'tracks': merge({
        'body': {'sy': K((0, 1), (1.3, 1), (1.7, 1.02), (2.1, 1), (3.4, 1)), 'sx': K((0, 1), (1.3, 1), (1.7, 0.99), (2.1, 1), (3.4, 1))}},
        sparkle('sp2', 2.5, 0.4, 0.7, 40, 0.85))}
    # win (the bat recoils): the garlic swells proudly - breathes in, then two quick hops with a shine and three glints,
    # like it is showing off its smell
    win = {'dur': 0.98, 'tracks': merge({
        '$root': {'y': K((0.16, 0), (0.28, -20, 'quadOut'), (0.4, 0, 'quadIn'), (0.52, -9, 'quadOut'), (0.62, 0, 'quadIn')),
                  'sy': K((0, 1), (0.16, 0.86, 'sine'), (0.24, 1.12, 'out'), (0.36, 1.04), (0.41, 0.88, 'out'), (0.5, 1.06), (0.63, 0.92, 'out'), (0.74, 1.03), (0.86, 0.99), (0.98, 1)),
                  'sx': K((0, 1), (0.16, 1.09, 'sine'), (0.24, 0.92, 'out'), (0.36, 0.98), (0.41, 1.09, 'out'), (0.5, 0.96), (0.63, 1.06, 'out'), (0.74, 0.985), (0.86, 1.005), (0.98, 1))}},
        sparkle('sp1', 0.26, 0.34, 1.1, 60), sparkle('sp2', 0.32, 0.36, 1.25, -60), sparkle('sp3', 0.5, 0.32, 0.95, 50)),
        'build': [['shimmerSweep', {'part': 'shine', 'at': 0.22, 'dur': 0.4, 'peak': 0.8}]],
        'events': [[0.16, 'sfx', 'garlic_react']]}
    anticipate = {'dur': 0.5, 'loop': True, 'tracks': {
        '$root': {'sy': K((0, 0.97), (0.125, 1.0), (0.25, 0.97), (0.375, 1.0), (0.5, 0.97)), 'sx': K((0, 1.025), (0.125, 1.0), (0.25, 1.025), (0.375, 1.0), (0.5, 1.025))}}}
    return sym('GAR', 'garlic', P, {'land': land, 'idle': idle, 'win': win, 'anticipate': anticipate})


# ---------------------------------------------------------------------------------------------------- STK (wooden stake, blank)
def STK():
    # the stake lies diagonally: its point is at the bottom left of the canvas (~ 40, 236)
    tip = (40 - C, 230 - C)
    P = [part('stake', 'body'),
         aux('dustL', 'steam_small', tip[0] - 14, tip[1], [46, 44], z=2, tint='#cdb796', ph='#d9c7a8'),
         aux('dustR', 'steam_small', tip[0] + 22, tip[1] + 2, [40, 38], z=2, tint='#d8c4a2', ph='#d9c7a8'),
         aux('chip', 'glint', 70, -78, [28, 36], z=3)]
    land = {'dur': 0.3, 'tracks': merge({
        # hard wood: almost no give, a sharp knock and a small chatter
        '$root': {'sy': K((0, 1.03), (0.035, 0.9, 'out'), (0.09, 1.02), (0.15, 1)), 'y': wob(0.035, 0.26, 6, 2.2)}}),
        'events': [[0, 'sfx', 'land_blank']]}
    idle = {'dur': 3.6, 'loop': True, 'tracks': {
        'body': {'rot': K((0, 0), (1.8, 0), (2.1, 1.2), (2.4, -0.6), (2.7, 0), (3.6, 0))}}}
    # win (the bat recoils): as if a hammer drives it home: the stake is drawn slowly up and stretched (the swing back),
    # then slams down in two frames, squashes hard, dust bursts from the point, the wood chatters and settles
    win = {'dur': 1.0, 'tracks': merge({
        '$root': {'y': K((0, 0), (0.08, 3, 'sine'), (0.26, -16, 'sine'), (0.31, 4, 'quadIn'), (0.38, -2, 'out'), (0.46, 1), (0.56, 0)),
                  'sy': K((0, 1), (0.08, 0.95, 'sine'), (0.26, 1.07, 'sine'), (0.31, 0.83, 'quadIn'), (0.4, 1.05, 'out'), (0.5, 0.97), (0.62, 1.015), (0.76, 1)),
                  'sx': K((0, 1), (0.08, 1.03, 'sine'), (0.26, 0.96, 'sine'), (0.31, 1.1, 'quadIn'), (0.4, 0.97, 'out'), (0.5, 1.02), (0.62, 0.995), (0.76, 1))},
        'body': {'x': wob(0.31, 0.72, 9, 1.8)},
        'dustL': {'alpha': K((0.31, 0), (0.36, 0.9, 'out'), (0.6, 0.6), (0.86, 0)), 'x': K((0.31, 0), (0.86, -26, 'out')),
                  'y': K((0.31, 0), (0.86, -14, 'out')), 'sx': K((0.31, 0.4), (0.86, 1.4, 'out')), 'sy': K((0.31, 0.4), (0.86, 1.2, 'out'))},
        'dustR': {'alpha': K((0.32, 0), (0.37, 0.85, 'out'), (0.6, 0.55), (0.84, 0)), 'x': K((0.32, 0), (0.84, 24, 'out')),
                  'y': K((0.32, 0), (0.84, -10, 'out')), 'sx': K((0.32, 0.4), (0.84, 1.3, 'out')), 'sy': K((0.32, 0.4), (0.84, 1.1, 'out'))}},
        sparkle('chip', 0.31, 0.3, 0.9, 80)),
        'events': [[0.31, 'sfx', 'stake_thunk']]}
    anticipate = {'dur': 0.6, 'loop': True, 'tracks': {
        '$root': {'y': K((0, -3), (0.3, -5), (0.6, -3))}, 'body': {'x': K((0, 0), (0.1, 0.8), (0.2, -0.8), (0.3, 0.8), (0.4, -0.8), (0.5, 0.8), (0.6, 0))}}}
    return sym('STK', 'stake', P, {'land': land, 'idle': idle, 'win': win, 'anticipate': anticipate})


# ---------------------------------------------------------------------------------------------------- HOL (holy water, blank)
def HOL():
    cx, cy = spiv('holy', 'cork')
    P = [part('holy', 'body', arc=[-5, 5]),
         part('holy', 'cork', parent='body', arc=[-40, 40], ph={'shape': 'round', 'color': '#b07a44', 'stroke': '#3a2410', 'sw': 3}),
         aux('splash1', 'glint', cx - 22, cy - 6, [24, 31], z=3, tint='#cfeeff'),
         aux('splash2', 'glint', cx + 26, cy - 12, [20, 26], z=3, tint='#cfeeff')]
    land = {'dur': 0.4, 'tracks': {
        # glass clinks: a medium squash, the cork hops in its neck
        '$root': {'sy': K((0, 1.04), (0.05, 0.9, 'out'), (0.14, 1.04), (0.24, 0.985), (0.34, 1)),
                  'sx': K((0, 0.98), (0.05, 1.07, 'out'), (0.14, 0.975), (0.24, 1.006), (0.34, 1))},
        'cork': {'y': K((0.05, 0), (0.13, -10, 'quadOut'), (0.22, 0, 'quadIn'), (0.28, -3, 'out'), (0.34, 0, 'quadIn')),
                 'rot': K((0.05, 0), (0.13, -8), (0.22, 4), (0.34, 0))}},
        'events': [[0, 'sfx', 'land_blank']]}
    idle = {'dur': 3.2, 'loop': True, 'tracks': {
        'cork': {'rot': K((0, 0), (1.5, 0), (1.6, -6), (1.7, 5), (1.8, -3), (1.9, 0), (3.2, 0)), 'y': K((0, 0), (1.5, 0), (1.62, -3), (1.9, 0), (3.2, 0))}}}
    # win (the bat recoils): the bottle is shaken: it squeezes, sloshes (wobbles), the pressure pops the cork high into the air,
    # spinning, drops of light fly; the cork falls back into the neck, bounces once and seats
    win = {'dur': 1.2, 'tracks': merge({
        'body': {'sx': K((0, 1), (0.18, 1.07, 'sine'), (0.3, 0.95, 'sine'), (0.42, 1.05), (0.54, 0.97), (0.66, 1.025), (0.82, 0.99), (1.0, 1)),
                 'sy': K((0, 1), (0.18, 0.92, 'sine'), (0.3, 1.06, 'sine'), (0.42, 0.96), (0.54, 1.03), (0.66, 0.985), (0.82, 1.005), (1.0, 1)),
                 'rot': K((0, 0), (0.18, 0, 'sine'), (0.3, -2.6), (0.44, 2.4), (0.58, -1.6), (0.72, 0.8), (0.88, 0))},
        'cork': {'y': K((0, 0), (0.18, 4, 'sine'), (0.32, -2), (0.52, -56, 'quadOut'), (0.72, 0, 'quadIn'), (0.8, -7, 'out'), (0.88, 0, 'quadIn'), (0.95, -2, 'out'), (1.0, 0)),
                 'sy': K((0, 1), (0.18, 0.88, 'sine'), (0.34, 1.12, 'out'), (0.5, 1), (0.72, 1), (0.75, 0.88), (0.84, 1.04), (0.95, 1)),
                 'rot': K((0, 0), (0.32, 0), (0.72, 36, 'lin'), (0.8, -10), (0.9, 4), (1.0, 0))}},
        sparkle('splash1', 0.34, 0.36, 1.1, 60), sparkle('splash2', 0.4, 0.34, 0.9, -60)),
        'events': [[0.33, 'sfx', 'holy_pop']]}
    anticipate = {'dur': 0.6, 'loop': True, 'tracks': {
        'cork': {'y': K((0, -2), (0.15, -4), (0.3, -2), (0.45, -4), (0.6, -2)), 'rot': K((0, -3), (0.3, 3), (0.6, -3))},
        'body': {'sx': K((0, 1.01), (0.3, 0.99), (0.6, 1.01))}}}
    return sym('HOL', 'holy', P, {'land': land, 'idle': idle, 'win': win, 'anticipate': anticipate})


# ---------------------------------------------------------------------------------------------------- MIR (mirror, blank)
def MIR():
    gx, gy = spiv('mirror', 'glint')
    bx, by = spiv('mirror', 'body')
    P = [part('mirror', 'body', arc=[-4, 4]),
         shimmer('shine', 'body', 0, -150, [36, 220], rot=28, z=2),
         part('mirror', 'glint', parent='body', ph={'shape': 'star', 'color': '#ffffff', 'points': 4, 'inner': 0.3})]
    # glint path around the empty glass, relative to its rest spot (glass centre ~ canvas 128, 82)
    land = {'dur': 0.38, 'tracks': merge({
        'body': {'sy': K((0, 1.03), (0.04, 0.93, 'out'), (0.1, 1.02), (0.16, 1), (0.2, 0.965, 'out'), (0.27, 1.01), (0.34, 1)),
                 'sx': K((0, 0.985), (0.04, 1.05, 'out'), (0.1, 0.99), (0.16, 1), (0.2, 1.025, 'out'), (0.27, 0.995), (0.34, 1)),
                 'rot': K((0, 0), (0.04, 0.8), (0.12, -0.6), (0.2, 0.4), (0.3, 0))}},
        {'glint': {'sx': K((0.05, 0.2), (0.13, 0.8, OV), (0.3, 0.1, 'in')), 'sy': K((0.05, 0.2), (0.13, 0.8, OV), (0.3, 0.1, 'in')),
                   'alpha': K((0.05, 0), (0.09, 1, 'out'), (0.22, 1), (0.3, 0)), 'rot': K((0.05, -20), (0.3, 30))}}),
        'events': [[0, 'sfx', 'land_blank']]}
    idle = {'dur': 3.8, 'loop': True, 'tracks': {
        'glint': {'alpha': K((0, 0), (2.4, 0), (2.55, 0.85, 'out'), (3.0, 0.85), (3.2, 0)), 'x': K((0, 0), (2.4, -20), (3.2, 18), (3.8, 0)),
                  'y': K((0, 0), (2.4, -16), (3.2, 10), (3.8, 0)), 'sx': K((0, 0.6), (3.8, 0.6)), 'sy': K((0, 0.6), (3.8, 0.6)), 'rot': K((0, 0), (2.4, 0), (3.2, 45), (3.8, 0))}}}
    # win (the bat recoils): "no reflection": the mirror leans back, then turns its face to the viewer (narrow -> wide), a light
    # band sweeps the glass; a glint pops up and wanders round the EMPTY glass looking for someone to reflect, finds nobody, fades
    path = [(0.36, -26, -24), (0.52, 22, -34), (0.68, 30, 14), (0.84, -8, 40), (0.98, -30, 6)]
    win = {'dur': 1.3, 'tracks': {
        'body': {'sx': K((0, 1), (0.2, 0.94, 'sine'), (0.42, 1.13, OV), (0.56, 1.08), (0.72, 0.96, 'sine'), (0.88, 1.02), (1.04, 0.995), (1.2, 1)),
                 'sy': K((0, 1), (0.2, 0.96, 'sine'), (0.42, 1.06, OV), (0.6, 1.02), (0.8, 0.99), (1.0, 1)),
                 'rot': K((0, 0), (0.2, -2.5, 'sine'), (0.42, 1.8, OV), (0.6, -0.8), (0.78, 0.4), (0.96, 0))},
        'glint': {'alpha': K((0.34, 0), (0.4, 1, 'out'), (0.9, 1), (1.1, 0)),
                  'x': K(*([(0.34, path[0][1])] + [(t, x, 'sine') for t, x, _ in path[1:]] + [(1.1, -36, 'sine')])),
                  'y': K(*([(0.34, path[0][2])] + [(t, y, 'sine') for t, _, y in path[1:]] + [(1.1, -10, 'sine')])),
                  'sx': K((0.34, 0.3), (0.46, 1.1, OV), (0.8, 0.9), (1.1, 0.3, 'in')), 'sy': K((0.34, 0.3), (0.46, 1.1, OV), (0.8, 0.9), (1.1, 0.3, 'in')),
                  'rot': K((0.34, -30), (1.1, 120, 'lin'))}},
        'build': [['shimmerSweep', {'part': 'shine', 'at': 0.26, 'dur': 0.4, 'peak': 0.85}]],
        'events': [[0.26, 'sfx', 'mirror_shine']]}
    anticipate = {'dur': 0.64, 'loop': True, 'tracks': {
        'body': {'sx': K((0, 0.97), (0.32, 1.0), (0.64, 0.97))},
        'glint': {'alpha': K((0, 0.5), (0.32, 0.9), (0.64, 0.5)), 'sx': K((0, 0.5), (0.32, 0.7), (0.64, 0.5)), 'sy': K((0, 0.5), (0.32, 0.7), (0.64, 0.5)),
                  'rot': K((0, 0), (0.64, 0))}}}
    return sym('MIR', 'mirror', P, {'land': land, 'idle': idle, 'win': win, 'anticipate': anticipate})


# ======================================================================================================== mascot
MP = {p['part']: p for p in MAS['parts']}
BB = MAS['bbox_design']                                  # root-space bbox [x0, y0, x1, y1]
BOX_C = ((BB[0] + BB[2]) / 2, (BB[1] + BB[3]) / 2)        # root-space point that becomes the definition's (0, 0)
BOX = [math.ceil(BB[2] - BB[0]) + 2, math.ceil(BB[3] - BB[1]) + 2]
TORSO_J = MP['torso']['joint']
BASE = [r(TORSO_J[0] - BOX_C[0]), r(TORSO_J[1] - BOX_C[1])]   # $root pivot = torso joint (the root never moves)
MPH = {'wingL': '#5a1622', 'wingR': '#5a1622', 'footL': '#2a2430', 'footR': '#2a2430', 'torso': '#3a3346', 'belly': '#f2a0b0',
       'tag': '#efe2c4', 'handL': '#2e2836', 'handR': '#2e2836', 'earL': '#3a3346', 'earR': '#3a3346', 'head': '#4a4258',
       'tongue': '#e8607a', 'pupilL': '#121014', 'pupilR': '#121014', 'strawBend': '#f4f0ea', 'straw': '#f4f0ea',
       'lidL': '#4a4258', 'lidR': '#4a4258', 'visor': '#2fae6a'}
LID_REST = 0.05                     # lids: invisible at rest, scaled from their top edge: clip sy 20 = fully shut


def mpart(n, **kw):
    p = MP[n]; par = p['parent']
    if par:
        assert MP[par]['rot'] == 0, 'parent with a rest rotation: x,y would need un-rotating'
        x = p['joint'][0] - MP[par]['joint'][0]; y = p['joint'][1] - MP[par]['joint'][1]
    else:
        x = p['joint'][0] - BOX_C[0]; y = p['joint'][1] - BOX_C[1]
    d = {'name': n, 'x': r(x), 'y': r(y), 'size': [p['size'][0], p['size'][1]], 'pivot': p['pivot'], 'z': p['z'], 'tex': 'bat_' + n,
         'ph': {'shape': 'round', 'color': MPH[n], 'stroke': '#120e14', 'sw': 3}}
    if p['rot']: d['rot'] = p['rot']
    if par: d['parent'] = par
    if p['hide']: d['hide'] = True; d['aux'] = True
    d.update(kw)
    return d


EAR_SPRING = {'stiffness': 105, 'damping': 6.5, 'gain': 1.3, 'rotGain': 1, 'max': 14}


def mascot_parts():
    P = [mpart('wingL', arc=[-25, 25]), mpart('wingR', arc=[-25, 25]),
         mpart('footL'), mpart('footR'),
         mpart('torso'),
         mpart('belly'),
         mpart('tag', arc=[-26, 26], dir=90, len=44, spring={'stiffness': 70, 'damping': 5, 'gain': 1.2, 'rotGain': 1, 'max': 22}),
         mpart('handL', arc=[-3, 3]), mpart('handR', arc=[-3, 3]),
         mpart('earL', arc=[-32, 16], dir=-90, len=78, spring=EAR_SPRING),
         mpart('earR', arc=[-16, 32], dir=-90, len=78, spring=EAR_SPRING),
         mpart('head', arc=[-14, 10]),
         mpart('tongue', z=6.5),
         mpart('pupilL'), mpart('pupilR'),
         mpart('strawBend', arc=[-8, 8]),
         mpart('straw', arc=[-10, 10], dir=0, len=100, spring={'stiffness': 55, 'damping': 4.5, 'gain': 1, 'rotGain': 1, 'max': 8}),
         mpart('lidL', aux=True, visible=False, sy=LID_REST), mpart('lidR', aux=True, visible=False, sy=LID_REST),
         mpart('visor', arc=[-6, 6], dir=-90, len=48, spring={'stiffness': 170, 'damping': 8, 'gain': 0.8, 'rotGain': 1, 'max': 5})]
    for p in P:
        if p['name'] in ('lidL', 'lidR'): p.pop('hide', None)
    return P


def lids(t_on, keys, t_off=None):
    """both lids: visible from t_on (and off again at t_off), sy keys (20 = shut, 10 = half)"""
    vis = [[r(t_on, 3), True]] + ([[r(t_off, 3), False]] if t_off is not None else [])
    return {'lidL': {'visible': vis, 'sy': K(*keys)}, 'lidR': {'visible': vis, 'sy': K(*keys)}}


def pair(name_l, name_r, ch, keys, mirror=True):
    """the same keys on a left/right pair; mirror negates rot/x for the right side"""
    kr = [(k[0], -k[1]) + tuple(k[2:]) for k in keys] if mirror else keys
    return {name_l: {ch: K(*keys)}, name_r: {ch: K(*kr)}}


def both(name_l, name_r, ch, keys):
    return {name_l: {ch: K(*keys)}, name_r: {ch: K(*keys)}}


def M_idle():
    # idle (4 s): breath/blink/look layers do most of it; the straw elbow sways a little, the claws re-grip, the wings drift
    return {'dur': 4.0, 'loop': True, 'tracks': merge(
        {'strawBend': {'rot': K((0, 0), (1.0, 2.5), (2.0, 0), (3.0, -2.5), (4.0, 0))},
         'handL': {'rot': K((0, 0), (1.4, -1.2), (2.6, 0.6), (4.0, 0))}, 'handR': {'rot': K((0, 0), (1.8, 1.0), (3.0, -0.6), (4.0, 0))},
         'head': {'rot': K((0, 0), (1.2, -1.2), (2.6, 1.0), (4.0, 0))}},
        both('wingL', 'wingR', 'sx', [(0, 1), (2.0, 0.975), (4.0, 1)]),
        pair('wingL', 'wingR', 'rot', [(0, 0), (2.0, 1.5), (4.0, 0)])),
        'layers': {'breath': 1, 'blink': 1, 'look': 1}}


def M_wing_fold():
    # fidget: both wings wrap in to the shoulders, hold, and snap open with a small overshoot (right wing a beat later)
    def w(d):
        return [(0 + d, 0), (0.5 + d, -14, 'inOut'), (1.0 + d, -14), (1.28 + d, 2.5, 'out'), (1.5 + d, -0.6), (1.75 + d, 0)]
    def s(d):
        return [(0 + d, 1), (0.5 + d, 0.72, 'inOut'), (1.0 + d, 0.72), (1.28 + d, 1.0, 'out'), (1.75 + d, 1)]
    tr = merge({'wingL': {'rot': K(*w(0)), 'sx': K(*s(0))}}, {'wingR': {'rot': K(*[(k[0], -k[1]) + tuple(k[2:]) for k in w(0.06)]), 'sx': K(*s(0.06))}})
    return {'dur': 1.85, 'tracks': tr}


def M_ear_flick():
    return {'dur': 0.6, 'tracks': {'earL': {'rot': K((0, 0), (0.06, -11, 'out'), (0.16, 3), (0.28, 0))},
                                    'earR': {'rot': K((0.12, 0), (0.18, 10, 'out'), (0.28, -2), (0.4, 0))}}}


def M_spin():
    # spin: a small pull back, then it leans in over the board, pupils widen, ears and wings tense; eases back to rest
    return {'dur': 0.6, 'tracks': merge(
        {'head': {'rot': K((0, 0), (0.08, -2, 'sine'), (0.26, 5, OV), (0.42, 4.5), (0.6, 0, 'sine')),
                  'y': K((0, 0), (0.08, -1), (0.26, 4, OV), (0.42, 3.5), (0.6, 0, 'sine'))},
         'handL': {'rot': K((0.1, 0), (0.26, -2.5), (0.5, -2), (0.6, 0))}, 'handR': {'rot': K((0.1, 0), (0.26, 2.5), (0.5, 2), (0.6, 0))}},
        both('pupilL', 'pupilR', 'sx', [(0, 1), (0.08, 0.92), (0.26, 1.22, OV), (0.45, 1.2), (0.6, 1)]),
        both('pupilL', 'pupilR', 'sy', [(0, 1), (0.08, 0.92), (0.26, 1.22, OV), (0.45, 1.2), (0.6, 1)]),
        pair('earL', 'earR', 'rot', [(0, 0), (0.26, 9, 'out'), (0.45, 8), (0.6, 0)]),
        pair('wingL', 'wingR', 'rot', [(0, 0), (0.08, -2), (0.26, 6, OV), (0.45, 5), (0.6, 0)]),
        both('wingL', 'wingR', 'sx', [(0, 1), (0.26, 0.93), (0.45, 0.94), (0.6, 1)])),
        'layers': {'breath': 1, 'blink': 0, 'look': 1}}


def M_lick():
    # lick (coin lands): the tongue slides out from the mouth, licks left-right over the lip, slides back; eyes squint happily
    return {'dur': 0.7, 'tracks': merge(
        {'tongue': {'alpha': K((0, 0), (0.06, 1, 'out'), (0.56, 1), (0.66, 0)),
                    'sy': K((0, 0.25), (0.15, 1.0, OV), (0.5, 0.95), (0.64, 0.25, 'in')),
                    'x': K((0.15, 0), (0.27, -5), (0.39, 5), (0.5, 0)), 'rot': K((0.15, 0), (0.27, -14), (0.39, 12), (0.5, 0))},
         'head': {'rot': K((0, 0), (0.1, -2), (0.3, 2.5), (0.5, -1), (0.7, 0))}},
        lids(0, [(0, 1), (0.12, 7), (0.52, 7), (0.66, 1)], 0.68)),
        'events': [[0.08, 'sfx', 'lick']], 'layers': {'breath': 1, 'blink': 0, 'look': 0.5}}


def M_drink():
    # drink (held while the scene's straw drains coins): suck pulses - cheeks/head puff and pull, the elbow of the straw tugs,
    # eyes half shut in bliss, ears up
    return {'dur': 0.7, 'loop': True, 'tracks': merge(
        {'head': {'sx': K((0, 1), (0.25, 1.028), (0.5, 0.992), (0.7, 1)), 'sy': K((0, 1), (0.25, 0.975), (0.5, 1.008), (0.7, 1)),
                  'y': K((0, 0), (0.25, 1.2), (0.7, 0))},
         'strawBend': {'rot': K((0, 0), (0.25, -2.2), (0.7, 0))}},
        lids(0, [(0, 10), (0.35, 11.5), (0.7, 10)]),
        both('pupilL', 'pupilR', 'y', [(0, 2), (0.7, 2)]),
        pair('earL', 'earR', 'rot', [(0, 10), (0.35, 11.5), (0.7, 10)])),
        'layers': {'breath': 1, 'blink': 0, 'look': 0}}


def M_burp():
    # burp: chin tucks in, belly swells sideways (anticipation) -> head jerks up, belly releases -> wobbles out
    return {'dur': 0.8, 'tracks': merge(
        {'head': {'rot': K((0, 0), (0.22, 3, 'sine'), (0.34, -7, OV), (0.48, -5), (0.6, 2), (0.7, -1), (0.8, 0)),
                  'y': K((0, 0), (0.22, 3, 'sine'), (0.34, -4, OV), (0.5, -3), (0.66, 0))},
         'belly': {'sx': K((0, 1), (0.22, 1.07, 'sine'), (0.32, 0.95, 'out'), (0.44, 1.04), (0.56, 0.98), (0.68, 1.01), (0.8, 1)),
                   'sy': K((0, 1), (0.22, 0.95, 'sine'), (0.32, 1.06, 'out'), (0.44, 0.97), (0.56, 1.02), (0.68, 0.995), (0.8, 1))}},
        lids(0, [(0, 1), (0.2, 19), (0.5, 19), (0.66, 1)], 0.7),
        pair('wingL', 'wingR', 'rot', [(0, 0), (0.22, -3), (0.34, 5, 'out'), (0.5, -1), (0.66, 0)])),
        'events': [[0.27, 'sfx', 'burp']], 'layers': {'breath': 0.5, 'blink': 0, 'look': 0}}


def M_disgust():
    # disgust (garlic / stake / holy water / mirror): head jerks back and away, shudders, ears flatten, eyes squint,
    # tongue out "bleh", wings pull in with a shiver
    return {'dur': 0.9, 'tracks': merge(
        {'head': {'rot': K((0, 0), (0.08, 2, 'sine'), (0.24, -12, OV), (0.38, -9), (0.5, 6, 'sine'), (0.6, -3), (0.72, 2), (0.9, 0)),
                  'y': K((0, 0), (0.08, 1), (0.24, -5, OV), (0.6, -2), (0.9, 0))},
         'tongue': {'alpha': K((0.12, 0), (0.18, 1, 'out'), (0.6, 1), (0.7, 0)), 'sy': K((0.12, 0.3), (0.26, 0.8, 'out'), (0.56, 0.75), (0.68, 0.3)),
                    'rot': K((0.26, 0), (0.34, -7), (0.42, 7), (0.5, -4), (0.58, 0))}},
        lids(0, [(0, 1), (0.18, 12), (0.7, 12), (0.86, 1)], 0.88),
        pair('earL', 'earR', 'rot', [(0, 0), (0.2, -22, 'out'), (0.7, -20), (0.9, 0)]),
        both('pupilL', 'pupilR', 'x', [(0, 0), (0.2, -3), (0.7, -3), (0.9, 0)]),
        both('wingL', 'wingR', 'sx', [(0, 1), (0.2, 0.9), (0.3, 0.95), (0.4, 0.9), (0.5, 0.94), (0.7, 0.97), (0.9, 1)]),
        pair('wingL', 'wingR', 'rot', [(0, 0), (0.2, -5), (0.7, -3), (0.9, 0)])),
        'events': [[0.06, 'sfx', 'bat_disgust']], 'layers': {'breath': 1, 'blink': 0, 'look': 0.2}}


def M_anticipate():
    # anticipate (held): eyes huge (pupils x1.3), ears up and quivering, head leaning in, wings tense
    return {'dur': 0.6, 'loop': True, 'tracks': merge(
        {'head': {'rot': K((0, 2), (0.3, 3), (0.6, 2))}, 'handL': {'rot': K((0, -2), (0.6, -2))}, 'handR': {'rot': K((0, 2), (0.6, 2))}},
        both('pupilL', 'pupilR', 'sx', [(0, 1.3), (0.3, 1.34), (0.6, 1.3)]), both('pupilL', 'pupilR', 'sy', [(0, 1.3), (0.3, 1.34), (0.6, 1.3)]),
        pair('earL', 'earR', 'rot', [(0, 12), (0.15, 10), (0.3, 12), (0.45, 10), (0.6, 12)]),
        pair('wingL', 'wingR', 'rot', [(0, 5), (0.3, 6.5), (0.6, 5)])),
        'layers': {'breath': 1, 'blink': 0, 'look': 1}}


def M_react_small():
    # small win: dips, perks up with a single wing beat and a hop of the belly, nods it off
    return {'dur': 0.8, 'tracks': merge(
        {'head': {'rot': K((0, 0), (0.12, 2, 'sine'), (0.32, -5, OV), (0.48, 2), (0.62, -1), (0.8, 0))},
         'belly': {'sy': K((0, 1), (0.12, 0.95), (0.3, 1.06, 'out'), (0.44, 0.97), (0.58, 1.015), (0.72, 1))}},
        both('pupilL', 'pupilR', 'sx', [(0, 1), (0.3, 1.12, 'out'), (0.6, 1.1), (0.8, 1)]), both('pupilL', 'pupilR', 'sy', [(0, 1), (0.3, 1.12, 'out'), (0.6, 1.1), (0.8, 1)]),
        pair('wingL', 'wingR', 'rot', [(0, 0), (0.12, -4, 'sine'), (0.32, 12, OV), (0.5, -2), (0.66, 1), (0.8, 0)]),
        both('wingL', 'wingR', 'sx', [(0, 1), (0.12, 0.94), (0.32, 1.0), (0.8, 1)])),
        'layers': {'breath': 1, 'blink': 0.5, 'look': 0.6}}


def M_react_big():
    # big win: wings wrap in and the head ducks (anticipation) -> wings burst fully open, head thrown back laughing, belly jumps
    # -> laughing shakes, a second wing beat -> everything settles at its own time (head, belly, wings)
    laugh = [(0.55, -10), (0.64, -6.5), (0.73, -10), (0.82, -6.5), (0.91, -10), (1.0, -7), (1.1, -9), (1.25, -4, 'sine'), (1.45, 2, 'sine'), (1.62, -0.6), (1.8, 0)]
    return {'dur': 1.85, 'tracks': merge(
        {'head': {'rot': K(*([(0, 0), (0.3, 4, 'sine'), (0.48, -10, OV)] + laugh)),
                  'y': K((0, 0), (0.3, 3, 'sine'), (0.48, -5, OV), (1.2, -4), (1.45, 1), (1.65, 0))},
         'belly': {'sy': K((0, 1), (0.3, 0.93, 'sine'), (0.48, 1.12, OV), (0.62, 0.93), (0.76, 1.08), (0.9, 0.95), (1.04, 1.05), (1.2, 0.98), (1.38, 1.015), (1.55, 1)),
                   'sx': K((0, 1), (0.3, 1.05, 'sine'), (0.48, 0.93, OV), (0.62, 1.05), (0.76, 0.96), (0.9, 1.03), (1.04, 0.97), (1.2, 1.01), (1.55, 1))},
         'handL': {'rot': K((0.3, 0), (0.48, -3), (1.3, -2), (1.6, 0))}, 'handR': {'rot': K((0.3, 0), (0.48, 3), (1.3, 2), (1.6, 0))}},
        lids(0.5, [(0.5, 1), (0.6, 10, 'out'), (1.3, 10), (1.45, 1)], 1.5),
        both('pupilL', 'pupilR', 'sx', [(0, 1), (0.48, 1.22, OV), (1.3, 1.2), (1.6, 1)]), both('pupilL', 'pupilR', 'sy', [(0, 1), (0.48, 1.22, OV), (1.3, 1.2), (1.6, 1)]),
        pair('wingL', 'wingR', 'rot', [(0, 0), (0.3, -12, 'sine'), (0.5, 22, OV), (0.66, 18), (0.82, 8, 'sine'), (0.98, 22, 'out'), (1.15, 10), (1.4, -3, 'sine'), (1.6, 1), (1.85, 0)]),
        both('wingL', 'wingR', 'sx', [(0, 1), (0.3, 0.8, 'sine'), (0.5, 1.0, OV), (0.82, 0.9), (0.98, 1.0), (1.85, 1)]),
        pair('earL', 'earR', 'rot', [(0, 0), (0.3, -6), (0.5, 8, 'out'), (1.3, 6), (1.6, 0)])),
        'events': [[0.4, 'sfx', 'wings_flap'], [0.92, 'sfx', 'wings_flap']], 'layers': {'breath': 0.3, 'blink': 0, 'look': 0}}


def M_bonus():
    # bonus trigger: ducks and narrows the eyes, then eyes go huge, ears shoot up, wings spread and beat twice, a nod
    return {'dur': 1.4, 'tracks': merge(
        {'head': {'rot': K((0, 0), (0.2, 3, 'sine'), (0.42, -7, OV), (0.6, -5), (0.72, 2), (0.86, -4), (1.05, 1), (1.25, 0)),
                  'y': K((0, 0), (0.2, 2), (0.42, -4, OV), (0.9, -2), (1.2, 0))},
         'belly': {'sy': K((0, 1), (0.2, 0.96), (0.42, 1.06, 'out'), (0.56, 0.97), (0.7, 1.02), (0.86, 1))}},
        both('pupilL', 'pupilR', 'sx', [(0, 1), (0.2, 0.9, 'sine'), (0.42, 1.38, OV), (1.05, 1.34), (1.3, 1)]),
        both('pupilL', 'pupilR', 'sy', [(0, 1), (0.2, 0.9, 'sine'), (0.42, 1.38, OV), (1.05, 1.34), (1.3, 1)]),
        pair('earL', 'earR', 'rot', [(0, 0), (0.2, -4), (0.42, 12, 'out'), (1.0, 10), (1.3, 0)]),
        pair('wingL', 'wingR', 'rot', [(0, 0), (0.2, -6, 'sine'), (0.42, 20, OV), (0.6, 8, 'sine'), (0.75, 20, 'out'), (0.92, 6), (1.1, -2, 'sine'), (1.25, 0.5), (1.4, 0)]),
        both('wingL', 'wingR', 'sx', [(0, 1), (0.2, 0.88, 'sine'), (0.42, 1.0, OV), (0.6, 0.92), (0.75, 1.0), (1.4, 1)])),
        'events': [[0.3, 'sfx', 'wings_flap']], 'layers': {'breath': 0.5, 'blink': 0, 'look': 0.3}}


def M_sad():
    # no win: a small breath in, then a sigh: ears droop, head sinks, lids half down, wings sag; it picks itself up again
    return {'dur': 0.9, 'tracks': merge(
        {'head': {'rot': K((0, 0), (0.1, -1.5), (0.36, 5, 'sine'), (0.7, 4.5), (0.9, 0, 'sine')), 'y': K((0, 0), (0.1, -1), (0.36, 3, 'sine'), (0.7, 2.6), (0.9, 0))},
         'belly': {'sy': K((0, 1), (0.1, 1.03), (0.4, 0.96, 'sine'), (0.72, 0.97), (0.9, 1))}},
        lids(0, [(0, 1), (0.14, 1), (0.36, 9), (0.7, 9), (0.86, 1)], 0.88),
        both('pupilL', 'pupilR', 'y', [(0, 0), (0.36, 3), (0.7, 3), (0.9, 0)]),
        pair('earL', 'earR', 'rot', [(0, 0), (0.1, 3), (0.38, -28, 'sine'), (0.72, -25), (0.9, 0, 'sine')]),
        pair('wingL', 'wingR', 'rot', [(0, 0), (0.38, -10, 'sine'), (0.72, -9), (0.9, 0)]),
        both('wingL', 'wingR', 'sx', [(0, 1), (0.38, 0.92), (0.72, 0.93), (0.9, 1)])),
        'layers': {'breath': 1, 'blink': 0, 'look': 0}}


def M_full_board():
    # full board: pulls the belly in, then puffs it out proudly (a big jelly wobble), chin up, smug half-closed eyes
    return {'dur': 1.2, 'tracks': merge(
        {'belly': {'sx': K((0, 1), (0.2, 0.95, 'sine'), (0.42, 1.14, OV), (0.56, 0.95), (0.68, 1.07), (0.8, 0.98), (0.92, 1.025), (1.05, 0.995), (1.2, 1)),
                   'sy': K((0, 1), (0.2, 0.95, 'sine'), (0.42, 1.16, OV), (0.56, 0.96), (0.68, 1.06), (0.8, 0.975), (0.92, 1.02), (1.05, 0.995), (1.2, 1))},
         'head': {'rot': K((0, 0), (0.2, 2, 'sine'), (0.42, -6, OV), (0.8, -5), (1.05, 0.5), (1.2, 0)), 'y': K((0, 0), (0.42, -3, 'out'), (0.8, -2.5), (1.1, 0))}},
        lids(0.3, [(0.3, 1), (0.45, 12, 'out'), (0.85, 12), (1.02, 1)], 1.05),
        pair('wingL', 'wingR', 'rot', [(0, 0), (0.2, -3), (0.42, 8, OV), (0.85, 6), (1.1, 0)])),
        'layers': {'breath': 0.3, 'blink': 0, 'look': 0}}


def M_belly_jiggle():
    # additive (ek: true): a juicy jiggle on top of whatever the belly size is; overshoot + three dying swings, ends at 1
    return {'dur': 0.6, 'tracks': {
        'belly': {'sy': K((0, 1), (0.07, 1.1, 'out'), (0.17, 0.94), (0.27, 1.045), (0.37, 0.98), (0.47, 1.01), (0.6, 1)),
                  'sx': K((0, 1), (0.07, 0.95, 'out'), (0.17, 1.045), (0.27, 0.975), (0.37, 1.012), (0.47, 0.996), (0.6, 1))}}}


def MASKOT():
    clips = {'idle': M_idle(), 'spin': M_spin(), 'lick': M_lick(), 'drink': M_drink(), 'burp': M_burp(), 'disgust': M_disgust(),
             'anticipate': M_anticipate(), 'react_small': M_react_small(), 'react_big': M_react_big(), 'bonus': M_bonus(), 'sad': M_sad(),
             'full_board': M_full_board(), 'belly_jiggle': M_belly_jiggle(), 'wing_fold': M_wing_fold(), 'ear_flick': M_ear_flick()}
    for c in clips.values():
        for ev in c.get('events', []):
            assert ev[1] == 'sfx' and ev[2] in SFX_BAT, ev
    layers = {'breath': {'period': 3.4, 'parts': {'belly': {'sy': 0.025, 'sx': 0.008}, 'torso': {'sy': 0.008}, 'head': {'y': -1.2, 'lag': 0.12},
                                                   'wingL': {'rot': 1.2, 'lag': 0.15}, 'wingR': {'rot': -1.2, 'lag': 0.15}}},
              'blink': {'every': [2.5, 5.5], 'dur': 0.16, 'double': 0.2, 'parts': {'lidL': {'visible': True, 'sy': 19}, 'lidR': {'visible': True, 'sy': 19}}},
              'look': {'origin': 'head', 'range': 320, 'speed': 8, 'wander': {'every': [2.2, 5], 'amount': 0.8, 'hold': [0.6, 1.6]},
                       'parts': {'pupilL': {'x': 6, 'y': 4}, 'pupilR': {'x': 6, 'y': 4}, 'head': {'rot': 2}}}}
    states = {'idle': {'fidgets': [{'clip': 'wing_fold', 'every': [3, 4.5]}, {'clip': 'ear_flick'}]},
              'spin': {'priority': 1}, 'lick': {'priority': 1}, 'sad': {'priority': 1},
              'drink': {'loop': True, 'priority': 2, 'fade': 0.2},
              'burp': {'priority': 2}, 'disgust': {'priority': 2, 'fade': 0.08},
              'anticipate': {'loop': True, 'priority': 2, 'fade': 0.2},
              'react_small': {'priority': 2}, 'react_big': {'priority': 3, 'fade': 0.1}, 'full_board': {'priority': 3},
              'bonus': {'priority': 4, 'next': 'idle', 'fade': 0.1}}
    return {'name': 'maskot', 'size': BOX, 'base': BASE, 'fade': 0.14, 'parts': mascot_parts(), 'layers': layers,
            'initial': 'idle', 'states': states, 'clips': clips,
            'note': 'BG22 vampire bat, generated by tools/anim_uret.py; (0,0) = bbox centre = root-space ' + str([r(BOX_C[0]), r(BOX_C[1])])}


def check_mascot(d):
    """rebuild the rest pose from the definition and compare every part centre with art maskot.json (root space)"""
    parts = {p['name']: p for p in d['parts']}; W = {}
    def world(n):
        if n in W: return W[n]
        p = parts[n]
        if p.get('parent'):
            px, py, pr = world(p['parent']); a = math.radians(pr)
            x = px + math.cos(a) * p['x'] - math.sin(a) * p['y']; y = py + math.sin(a) * p['x'] + math.cos(a) * p['y']
        else:
            x, y, pr = p['x'], p['y'], 0
        W[n] = (x, y, pr + p.get('rot', 0)); return W[n]
    err = 0
    for n, p in parts.items():
        x, y, rr = world(n); a = math.radians(rr); w, h = p['size']; ox = (0.5 - p['pivot'][0]) * w; oy = (0.5 - p['pivot'][1]) * h
        cx = x + math.cos(a) * ox - math.sin(a) * oy + BOX_C[0]; cy = y + math.sin(a) * ox + math.cos(a) * oy + BOX_C[1]
        e = math.hypot(cx - MP[n]['center'][0], cy - MP[n]['center'][1]); err = max(err, e)
        if e > 0.6: print('  rest pose mismatch', n, round(e, 2))
    return err


def main():
    os.makedirs(OUT_SYM, exist_ok=True)
    for f in (COIN, GOBLET, MOON, GAR, STK, HOL, MIR):
        d = f()
        with open(os.path.join(OUT_SYM, d['name'] + '.json'), 'w', encoding='utf-8') as fh:
            json.dump(d, fh, ensure_ascii=False, indent=1)
        print('wrote', d['name'], ', '.join('%s %s' % (k, c.get('dur', '-')) for k, c in d['clips'].items()))
    m = MASKOT(); e = check_mascot(m)
    with open(OUT_MAS, 'w', encoding='utf-8') as fh:
        json.dump(m, fh, ensure_ascii=False, indent=1)
    print('wrote maskot size', m['size'], 'base', m['base'], 'box centre (root space)', [r(BOX_C[0]), r(BOX_C[1])], 'rest pose max error %.3f px' % e)
    if '--qa' in sys.argv:
        dk = os.path.join(ROOT, 'qa', 'anim-doku'); os.makedirs(dk, exist_ok=True)
        art = os.path.join(ROOT, 'game', 'assets', 'art')
        for sub in ('sym', 'fx', 'maskot', 'sahne'):
            for fn in os.listdir(os.path.join(art, sub)):
                if fn.endswith('.webp'): shutil.copyfile(os.path.join(art, sub, fn), os.path.join(dk, fn))
        sd = os.path.join(ROOT, 'qa', 'anim-serit'); os.makedirs(sd, exist_ok=True)
        rows = [{'tanim': '../../game/assets/semboller/%s.json' % s, 'klip': 'win,land' + (',lock,drain' if s == 'COIN' else ''), 'cikti': '%s.png' % s,
                 'doku': '../anim-doku', 'n': 12, 'cell': 150} for s in ('COIN', 'GOBLET', 'MOON', 'GAR', 'STK', 'HOL', 'MIR')]
        rows.append({'tanim': '../../game/assets/maskot.json', 'klip': ['spin', 'lick', 'drink', 'burp', 'disgust', 'anticipate', 'react_small', 'react_big',
                                                                    'bonus', 'sad', 'full_board', 'belly_jiggle', 'wing_fold'],
                     'cikti': 'maskot.png', 'doku': '../anim-doku', 'n': 10, 'cell': 200})
        json.dump(rows, open(os.path.join(sd, 'liste.json'), 'w', encoding='utf-8'), indent=1)
        print('qa: textures ->', dk, '; strip list ->', os.path.join(sd, 'liste.json'))


if __name__ == '__main__':
    main()
