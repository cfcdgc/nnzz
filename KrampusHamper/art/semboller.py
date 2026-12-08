"""Symbol definitions (Sahne.Sembol JSON, kits/sahne API-kukla.md section 2) -> game/assets/semboller/<id>.json.
One painted texture per symbol (art/k2/sym, K2 sheet) plus light parts (glow, echo, shine, sparks); each symbol's win clip is its
own story: preparation -> action -> settle, 1.0-1.35 s, ends at rest. python art/semboller.py"""
import os, json
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'game', 'assets', 'semboller'); os.makedirs(OUT, exist_ok=True)
BOX = 200; FILL = 176           # design box = the cell; the painting fills 88 % of it
TINT = dict(L1='#5fe0ff', L2='#7dff6a', L3='#c47bff', L4='#ff5040', L5='#ffc93a', H5='#f0d6ff', H4='#ffa24a', H3='#ff4a5a',
            H2='#5aff9a', H1='#6ab0ff', S='#ffd36a', C1='#ff8a2a', C2='#c06aff', C3='#bfe8ff', X='#ff6a4a')
def glyph_size(id):
    im = Image.open(os.path.join(ROOT, 'game', 'assets', 'art', 'sym', id + '.webp')); w, h = im.size; s = FILL / max(w, h)
    return [round(w * s, 1), round(h * s, 1)]
def parts(id, extra=()):
    w, h = glyph_size(id); t = TINT[id]
    P = [dict(name='glow', tex='fx/glow_violet' if id in ('L3', 'C2') else 'fx/glow_ember', size=[190, 190], aux=True, hide=True, x=0, y=-6, z=0, blend='add', tint=t),
         dict(name='echo', tex='sym/' + id, size=[w, h], aux=True, hide=True, x=0, y=100 - h / 2 - 4, z=1, blend='add', tint=t),
         dict(name='glyph', tex='sym/' + id, size=[w, h], pivot=[0.5, 0.97], x=0, y=100 - 4 + h * 0.03 - 0.0, z=2),
         dict(name='shine', type='shimmer', parent='glyph', over='glyph', x=0, y=-h * 0.47, rot=22, size=[46, 300], z=6, tint='#fff4dc'),
         dict(name='spark', tex='fx/star', size=[78, 78], aux=True, hide=True, x=52, y=-58, z=7, blend='add', tint='#ffffff')]
    return P + list(extra)
def K(*a): return [list(x) for x in a]
LAND_HEAVY = {'$root': {'sx': K((0, .92), (.06, 1.12, 'out'), (.15, .96), (.24, 1.03), (.34, 1)), 'sy': K((0, 1.08), (.06, .86, 'out'), (.15, 1.04), (.24, .98), (.34, 1))}}
def land(id, amt=1.0, ev=None):
    r = {'$root': {'sx': K((0, 1 - .08 * amt), (.06, 1 + .12 * amt, 'out'), (.15, 1 - .04 * amt), (.25, 1 + .02 * amt), (.36, 1)),
                   'sy': K((0, 1 + .1 * amt), (.06, 1 - .14 * amt, 'out'), (.15, 1 + .05 * amt), (.25, .99), (.36, 1))}}
    c = dict(dur=.36, tracks=r)
    if ev: c['events'] = ev
    return c
def idle(id, at, breath=(1.02, .99), period=4.0):
    return dict(dur=period, loop=True, build=[['shimmerSweep', dict(part='shine', at=at, dur=.85, peak=.5)]],
                tracks={'$root': {'sy': K((0, 1), (period * .35, breath[0]), (period * .7, 1), (period, 1)), 'sx': K((0, 1), (period * .35, breath[1]), (period * .7, 1), (period, 1))}})
def glowT(a, b, peak=.8, s0=.7, s1=1.35):
    return {'alpha': K((a, 0), ((a + b) / 2, peak, 'out'), (b, 0)), 'sx': K((a, s0), ((a + b) / 2, s1, 'out'), (b, s0)), 'sy': K((a, s0), ((a + b) / 2, s1, 'out'), (b, s0))}
def echoT(a, b, s1=1.45, peak=.6):
    return {'alpha': K((a, 0), (a + .04, peak, 'out'), (b, 0)), 'sx': K((a, 1), (b, s1, 'out')), 'sy': K((a, 1), (b, s1, 'out'))}
WIN = {}
# letters: candy letters under ice; each one breaks its frost its own way
WIN['L1'] = dict(dur=1.05, tracks={'$root': {'sy': K((0, 1), (.16, .86, 'quadIn'), (.3, 1.12, 'out'), (.5, .97), (.66, 1.03), (.86, 1)), 'sx': K((0, 1), (.16, 1.1, 'quadIn'), (.3, .92, 'out'), (.5, 1.03), (.66, .99), (.86, 1)),
                 'x': K((.3, 0), (.34, -3), (.38, 3), (.42, -2), (.46, 2), (.5, 0))}, 'glow': glowT(.28, .9), 'echo': echoT(.3, .8)},
                 build=[['shimmerSweep', dict(part='shine', at=.52, dur=.36, peak=.95)]], events=[[.3, 'fx', 'buz', {'adet': 5}], [.32, 'fx', 'halka', {}]])
WIN['L2'] = dict(dur=1.15, tracks={'$root': {'sy': K((0, 1), (.18, .84, 'quadIn'), (.32, 1.1, 'out'), (.76, 1.06), (.9, .9, 'quadIn'), (1.0, 1.03), (1.15, 1)), 'sx': K((0, 1), (.18, 1.12, 'quadIn'), (.32, .95, 'out'), (.42, .1, 'sine'), (.54, .95, 'sine'), (.76, .98), (.9, 1.1, 'quadIn'), (1.0, .98), (1.15, 1)),
                 'y': K((.3, 0), (.52, -30, 'quadOut'), (.76, -30), (.9, 0, 'quadIn'))}, 'glow': glowT(.36, 1.0), 'echo': echoT(.9, 1.15)},
                 build=[['glint', dict(part='spark', at=.5, dur=.32, scale=1.3, spin=70)]], events=[[.34, 'fx', 'buz', {'adet': 4}], [.9, 'fx', 'toz', {'adet': 3}]])
WIN['L3'] = dict(dur=1.2, tracks={'$root': {'sy': K((0, 1), (.2, .9, 'quadIn'), (.42, 1.22, 'out'), (.7, 1.18), (.86, .92, 'quadIn'), (1.0, 1.04), (1.2, 1)), 'sx': K((0, 1), (.2, 1.06), (.42, .86, 'out'), (.7, .88), (.86, 1.08, 'quadIn'), (1.0, .98), (1.2, 1))}, 'glow': glowT(.36, 1.1, .9, .6, 1.5)},
                 build=[['shimmerSweep', dict(part='shine', at=.42, dur=.5, peak=1)], ['glint', dict(part='spark', at=.62, dur=.36, scale=1.5, spin=-90)]], events=[[.42, 'fx', 'isilti', {'adet': 7}], [.86, 'fx', 'buz', {'adet': 3}]])
WIN['L4'] = dict(dur=1.0, tracks={'$root': {'sx': K((0, 1), (.14, 1.18, 'quadIn'), (.26, .88, 'out'), (.4, 1.06), (.56, .98), (.72, 1)), 'sy': K((0, 1), (.14, .8, 'quadIn'), (.26, 1.14, 'out'), (.4, .95), (.56, 1.02), (.72, 1)),
                 'y': K((.26, 0), (.36, -18, 'quadOut'), (.5, 0, 'quadIn'), (.58, -4, 'quadOut'), (.66, 0, 'quadIn'))}, 'glow': glowT(.24, .8, .9), 'echo': echoT(.26, .7, 1.6, .7)},
                 build=[['shimmerSweep', dict(part='shine', at=.62, dur=.3, peak=.9)]], events=[[.26, 'fx', 'kivilcim', {'adet': 8}], [.5, 'fx', 'buz', {'adet': 3}], [.5, 'fx', 'sarsinti', {'amp': 1.2}]])
WIN['L5'] = dict(dur=1.3, tracks={'$root': {'sy': K((0, 1), (.2, .85, 'quadIn'), (.34, 1.12, 'out'), (.6, 1.08), (.74, .9, 'quadIn'), (.86, 1.05), (1.04, .99), (1.3, 1)), 'sx': K((0, 1), (.2, 1.1, 'quadIn'), (.34, .93, 'out'), (.6, .95), (.74, 1.08, 'quadIn'), (.86, .97), (1.04, 1.01), (1.3, 1)),
                 'y': K((.32, 0), (.5, -26, 'quadOut'), (.74, 0, 'quadIn'))}, 'glow': glowT(.3, 1.2, 1, .6, 1.6), 'echo': echoT(.74, 1.2, 1.5, .55)},
                 build=[['shimmerSweep', dict(part='shine', at=.36, dur=.42, peak=1)], ['shimmerSweep', dict(part='shine', at=.9, dur=.36, peak=.8)], ['glint', dict(part='spark', at=.44, dur=.4, scale=1.7, spin=120)]], events=[[.34, 'fx', 'isilti', {'adet': 9}], [.74, 'fx', 'toz', {'adet': 4}]])
# BIRCH: the switch is drawn back (lean, squash) and CRACKS: a white whip streak cuts across, the bundle shudders
WIN['H5'] = dict(dur=1.15, tracks={'$root': {'sx': K((0, 1), (.22, .9, 'quadIn'), (.34, 1.16, 'out'), (.46, .96), (.6, 1.03), (.8, 1)), 'sy': K((0, 1), (.22, 1.08, 'quadIn'), (.34, .9, 'out'), (.46, 1.04), (.6, .99), (.8, 1)),
                 'x': K((0, 0), (.22, 6, 'quadIn'), (.34, -7, 'out'), (.44, 3), (.52, -2), (.6, 0))}, 'slash': {'alpha': K((.3, 0), (.34, 1, 'out'), (.62, 0)), 'x': K((.3, -60), (.5, 60, 'out')), 'sx': K((.3, .6), (.5, 1.2, 'out'))}, 'glow': glowT(.32, .95, .7)},
                 build=[['shimmerSweep', dict(part='shine', at=.66, dur=.34, peak=.8)]], events=[[.34, 'fx', 'kivilcim', {'adet': 6}], [.36, 'fx', 'sarsinti', {'amp': 1.6}]])
# GINGER: the biscuit trembles with fear, ducks, hops away and lands with crumbs flying
WIN['H4'] = dict(dur=1.25, tracks={'$root': {'x': K((0, 0), (.04, -2), (.08, 2), (.12, -2.4), (.16, 2.4), (.2, -2), (.24, 2), (.28, 0)), 'sy': K((0, 1), (.32, .82, 'quadIn'), (.46, 1.14, 'out'), (.8, 1.06), (.94, .86, 'quadIn'), (1.06, 1.04), (1.25, 1)),
                 'sx': K((0, 1), (.32, 1.1, 'quadIn'), (.46, .92, 'out'), (.8, .96), (.94, 1.12, 'quadIn'), (1.06, .98), (1.25, 1)), 'y': K((.44, 0), (.64, -36, 'quadOut'), (.94, 0, 'quadIn'))}, 'glow': glowT(.44, 1.1, .7), 'echo': echoT(.94, 1.25, 1.35, .5)},
                 build=[['glint', dict(part='spark', at=.6, dur=.3, scale=1.2, spin=60)]], events=[[.94, 'fx', 'toz', {'adet': 7, 'renk': '#c8803a'}], [.95, 'fx', 'sarsinti', {'amp': 1}]])
# STOCKING: it fills up, swells fat and BURSTS its cuff: stars spill out
WIN['H3'] = dict(dur=1.3, tracks={'$root': {'sx': K((0, 1), (.16, .92, 'quadIn'), (.52, 1.24, 'sine'), (.62, 1.2), (.7, .9, 'out'), (.84, 1.05), (1.0, .98), (1.2, 1)), 'sy': K((0, 1), (.16, 1.06, 'quadIn'), (.52, 1.18, 'sine'), (.62, 1.22), (.7, .9, 'out'), (.84, 1.04), (1.0, .99), (1.2, 1))},
                 'glow': glowT(.5, 1.2, 1, .6, 1.6), 'echo': echoT(.66, 1.1, 1.7, .7)},
                 build=[['glint', dict(part='spark', at=.66, dur=.36, scale=1.8, spin=-60)], ['shimmerSweep', dict(part='shine', at=.86, dur=.34, peak=.8)]], events=[[.66, 'fx', 'isilti', {'adet': 10}], [.66, 'fx', 'kivilcim', {'adet': 6}]])
# GIFT: the box presses down, jumps, the lid of light bursts (sparks fly out of the top), it drops back and settles
WIN['H2'] = dict(dur=1.2, tracks={'$root': {'sy': K((0, 1), (.2, .78, 'quadIn'), (.32, 1.16, 'out'), (.7, 1.04), (.82, .88, 'quadIn'), (.94, 1.04), (1.08, .99), (1.2, 1)), 'sx': K((0, 1), (.2, 1.14, 'quadIn'), (.32, .9, 'out'), (.7, .98), (.82, 1.1, 'quadIn'), (.94, .98), (1.2, 1)),
                 'y': K((.3, 0), (.5, -40, 'quadOut'), (.7, -40), (.82, 0, 'quadIn'))}, 'burst': {'alpha': K((.46, 0), (.52, 1, 'out'), (.9, 0)), 'y': K((.46, -40), (.9, -110, 'out')), 'sx': K((.46, .5), (.9, 1.4, 'out')), 'sy': K((.46, .5), (.9, 1.4, 'out'))}, 'glow': glowT(.4, 1.1, 1)},
                 build=[['shimmerSweep', dict(part='shine', at=.56, dur=.32, peak=1)]], events=[[.5, 'fx', 'kivilcim', {'adet': 10}], [.5, 'fx', 'halka', {}], [.82, 'fx', 'toz', {'adet': 4}]])
# SOLDIER: comes to attention (stretches tall), marches twice on the spot, a star flashes on his helmet, stands easy
WIN['H1'] = dict(dur=1.35, tracks={'$root': {'sy': K((0, 1), (.18, .9, 'quadIn'), (.32, 1.14, 'out'), (.5, 1.1), (.58, .94, 'quadIn'), (.7, 1.08, 'out'), (.82, .94, 'quadIn'), (.96, 1.04), (1.14, .99), (1.35, 1)),
                 'sx': K((0, 1), (.18, 1.06), (.32, .92, 'out'), (.5, .94), (.58, 1.06, 'quadIn'), (.7, .95, 'out'), (.82, 1.06, 'quadIn'), (.96, .98), (1.35, 1)), 'y': K((.5, 0), (.56, -10, 'quadOut'), (.6, 0, 'quadIn'), (.74, -10, 'quadOut'), (.82, 0, 'quadIn'))},
                 'glow': glowT(.3, 1.25, .9, .6, 1.5), 'echo': echoT(.32, .8, 1.5, .6)},
                 build=[['glint', dict(part='spark', at=.34, dur=.42, scale=1.8, spin=90)], ['shimmerSweep', dict(part='shine', at=.9, dur=.4, peak=1)]], events=[[.32, 'fx', 'isilti', {'adet': 8}], [.6, 'fx', 'toz', {'adet': 2}], [.82, 'fx', 'toz', {'adet': 2}]])
EXTRA = {'H5': [dict(name='slash', tex='fx/slash', size=[190, 84], aux=True, hide=True, x=0, y=-10, z=8, blend='add', tint='#ffffff')],
         'H2': [dict(name='burst', tex='fx/spark', size=[120, 120], aux=True, hide=True, x=0, y=-40, z=8, blend='add', tint='#fff0a0', rot=-90)]}
IDLE_AT = dict(L1=1.1, L2=2.3, L3=0.6, L4=3.0, L5=1.7, H5=2.6, H4=0.9, H3=2.0, H2=1.4, H1=3.2)
def tanim(id):
    d = dict(name=id, size=[BOX, BOX], base=[0, 100], fill=1, fade=.12, parts=parts(id, EXTRA.get(id, ())),
             clips=dict(land=land(id, 1.0 if id[0] == 'L' else .85), idle=idle(id, IDLE_AT[id]), win=WIN[id]))
    return d
out = {}
for id in WIN: out[id] = tanim(id)
# BONUS bell: lands with a clang (the bell part swings on its strap, the echo rings), rings while it waits, and in the trigger
w, h = glyph_size('S')
bell = dict(name='S', size=[BOX, BOX], base=[0, 100], fill=1, fade=.1, parts=parts('S') + [dict(name='ring', tex='fx/glow_ember', size=[220, 220], aux=True, hide=True, x=0, y=-10, z=0.5, blend='add', tint='#ffe08a')], clips={})
for p in bell['parts']:
    if p['name'] == 'glyph': p.update(pivot=[0.5, 0.06], y=100 - 4 - h * 0.94, arc=[-8, 8])
bell['clips']['land'] = dict(dur=.5, tracks={'$root': {'sy': K((0, 1.08), (.06, .88, 'out'), (.16, 1.04), (.28, 1)), 'sx': K((0, .94), (.06, 1.1, 'out'), (.16, .97), (.28, 1))}, 'glyph': {'rot': K((0, 0), (.08, 6, 'out'), (.2, -5), (.32, 3), (.42, -1.5), (.5, 0))},
                     'ring': {'alpha': K((.04, 0), (.1, .8, 'out'), (.5, 0)), 'sx': K((.04, .6), (.5, 1.5, 'out')), 'sy': K((.04, .6), (.5, 1.5, 'out'))}}, events=[[.06, 'fx', 'halka', {}]])
bell['clips']['idle'] = dict(dur=3.6, loop=True, build=[['shimmerSweep', dict(part='shine', at=1.2, dur=.8, peak=.6)]], tracks={'glyph': {'rot': K((0, 0), (.9, 1.6), (1.8, 0), (2.7, -1.6), (3.6, 0))}})
bell['clips']['anticipate'] = dict(dur=.56, loop=True, tracks={'glyph': {'rot': K((0, 0), (.14, 5), (.28, 0), (.42, -5), (.56, 0))}, 'glow': {'alpha': K((0, .5), (.28, .9), (.56, .5))}, '$root': {'sy': K((0, 1.02), (.28, 1.06), (.56, 1.02)), 'sx': K((0, 1.02), (.28, 1.06), (.56, 1.02))}})
bell['clips']['win'] = dict(dur=1.3, tracks={'glyph': {'rot': K((0, 0), (.16, -4, 'quadIn'), (.32, 7.5, 'out'), (.5, -7), (.68, 6), (.86, -4), (1.04, 2), (1.2, 0))}, '$root': {'sy': K((0, 1), (.16, .9, 'quadIn'), (.3, 1.12, 'out'), (.6, 1.06), (1.0, 1)), 'sx': K((0, 1), (.16, 1.08), (.3, .94, 'out'), (.6, .97), (1.0, 1))},
                     'ring': {'alpha': K((.3, 0), (.36, 1, 'out'), (.8, 0), (.82, 0), (.88, .8), (1.25, 0)), 'sx': K((.3, .6), (.8, 1.7, 'out'), (.82, .6), (1.25, 1.6, 'out')), 'sy': K((.3, .6), (.8, 1.7, 'out'), (.82, .6), (1.25, 1.6, 'out'))}, 'glow': glowT(.3, 1.25, 1)},
                     build=[['glint', dict(part='spark', at=.34, dur=.4, scale=1.8, spin=90)]], events=[[.32, 'fx', 'halka', {}], [.34, 'fx', 'isilti', {'adet': 8}], [.86, 'fx', 'halka', {}]])
bell['clips']['trigger'] = bell['clips']['win']
out['S'] = bell
# COALS (three heats) and the HAMPER: they stay on the board; the value is written by the game on the 'val' slot (painted digits)
for cid, heat in (('C1', 1), ('C2', 1.25), ('C3', 1.5)):
    w, h = glyph_size(cid)
    d = dict(name=cid, size=[BOX, BOX], base=[0, 100], fill=1, fade=.1, parts=parts(cid) + [dict(name='val', slot=True, x=0, y=34, z=9)], clips={})
    d['clips']['land'] = dict(dur=.46, tracks={'$root': {'sy': K((0, 1.1), (.05, .84, 'out'), (.14, 1.05), (.26, .98), (.36, 1)), 'sx': K((0, .9), (.05, 1.14, 'out'), (.14, .96), (.26, 1.02), (.36, 1))},
                          'glow': {'alpha': K((.03, 0), (.1, .95 * heat / 1.5 + .3, 'out'), (.46, 0)), 'sx': K((.03, .7), (.46, 1.35)), 'sy': K((.03, .7), (.46, 1.35))}}, events=[[.04, 'fx', 'kor', {'adet': int(4 * heat)}]])
    d['clips']['idle'] = dict(dur=2.4 + heat * .4, loop=True, tracks={'glow': {'alpha': K((0, .1), (.6, .32 * heat), (1.0, .16), (1.5, .36 * heat), (2.4 + heat * .4, .1))}})
    d['clips']['collect'] = dict(dur=.42, tracks={'$root': {'sy': K((0, 1), (.12, .86, 'quadIn'), (.22, 1.14, 'out'), (.42, 1)), 'sx': K((0, 1), (.12, 1.1, 'quadIn'), (.22, .9, 'out'), (.42, 1))}, 'glow': {'alpha': K((0, .2), (.2, 1, 'out'), (.42, .5))}}, events=[[.2, 'fx', 'kor', {'adet': 5}]])
    d['clips']['win'] = d['clips']['collect']
    d['clips']['dim'] = dict(dur=.5, tracks={'glyph': {'tint': K((0, '#ffffff'), (.5, '#6a6a72'))}, 'glow': {'alpha': K((0, .4), (.5, 0))}}, events=[[0, 'fx', 'duman', {}]])
    out[cid] = d
w, h = glyph_size('X')
hamper = dict(name='X', size=[BOX, BOX], base=[0, 100], fill=1, fade=.1, parts=parts('X') + [dict(name='val', slot=True, x=0, y=46, z=9)], clips={})
hamper['clips']['land'] = dict(dur=.6, tracks={'$root': {'sy': K((0, 1.1), (.06, .82, 'out'), (.18, 1.08), (.3, .96), (.44, 1.02), (.6, 1)), 'sx': K((0, .9), (.06, 1.14, 'out'), (.18, .94), (.3, 1.03), (.44, .99), (.6, 1)),
                     'x': K((.06, 0), (.16, -3), (.28, 3), (.4, -1.5), (.52, 0))}, 'glow': glowT(.04, .6, .8)}, events=[[.06, 'fx', 'halka', {}], [.06, 'fx', 'toz', {'adet': 4}]])
hamper['clips']['idle'] = dict(dur=3.4, loop=True, build=[['shimmerSweep', dict(part='shine', at=2.1, dur=.8, peak=.55)]], tracks={'$root': {'sy': K((0, 1), (1.2, 1.025), (2.4, 1), (3.4, 1))}})
hamper['clips']['collect'] = dict(dur=1.0, tracks={'$root': {'sy': K((0, 1), (.14, .86, 'quadIn'), (.28, 1.16, 'out'), (.5, 1.1), (.64, .92, 'quadIn'), (.78, 1.03), (1.0, 1)), 'sx': K((0, 1), (.14, 1.12, 'quadIn'), (.28, .92, 'out'), (.5, .94), (.64, 1.08, 'quadIn'), (.78, .98), (1.0, 1))},
                         'glow': glowT(.2, 1.0, 1, .7, 1.7), 'echo': echoT(.28, .8, 1.6, .7)}, build=[['glint', dict(part='spark', at=.3, dur=.4, scale=1.6, spin=90)]], events=[[.28, 'fx', 'isilti', {'adet': 8}]])
hamper['clips']['win'] = hamper['clips']['collect']
hamper['clips']['anticipate'] = dict(dur=.6, loop=True, tracks={'glow': {'alpha': K((0, .4), (.3, .85), (.6, .4))}, '$root': {'sy': K((0, 1.02), (.3, 1.07), (.6, 1.02)), 'sx': K((0, 1.02), (.3, 1.06), (.6, 1.02))}})
out['X'] = hamper
for id, d in out.items():
    json.dump(d, open(os.path.join(OUT, id + '.json'), 'w'), separators=(',', ':'))
print(len(out), 'symbols ->', OUT)
