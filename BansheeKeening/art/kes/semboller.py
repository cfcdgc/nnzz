"""Writes the 12 symbol definitions (game/assets/semboller/<id>.json) for kits/sahne. Run from the game folder.
Box = one cell (300 x 250 design units, the board's 1.2 cell aspect). Art fills ~88 % of the cell height."""
import json, os
from PIL import Image
A = 'game/assets/art/'; O = 'game/assets/semboller/'
BW, BH = 300, 250
def dim(key): im = Image.open(A + key + '.webp'); return im.size
def fit(key, h=0.88, wmax=0.9):
    w, hh = dim(key); s = min(BH * h / hh, BW * wmax / w); return [round(w * s, 1), round(hh * s, 1)]
BOT = round(BH * 0.88 / 2 + 2, 1)          # the art's foot (bottom centre pivot), design units below the box centre
def glow(name, tint, size, y=0, tex='fx/glow_white', z=0):
    return {"name": name, "tex": tex, "size": [size, size], "aux": True, "hide": True, "x": 0, "y": y, "z": z, "blend": "add", "tint": tint}
def echo(key, tint, sz, z=0.5): return {"name": "echo", "tex": key, "size": sz, "aux": True, "hide": True, "x": 0, "y": 0, "z": z, "blend": "add", "tint": tint}
def shine(parent, tint, h=330): return {"name": "shine", "type": "shimmer", "parent": parent, "over": parent, "x": 0, "y": -BOT, "rot": 22, "size": [56, h], "z": 6, "tint": tint}
def spark(tint, x=0, y=-60, s=90): return {"name": "spark", "tex": "fx/spark", "size": [s, s], "aux": True, "hide": True, "x": x, "y": y, "z": 7, "blend": "add", "tint": tint}
def glyph(key, name='glyph', z=2, h=0.88):
    sz = fit(key, h); return {"name": name, "tex": key, "size": sz, "pivot": [0.5, 1], "x": 0, "y": BOT, "z": z}
DIM = {"dur": 0.2, "build": [["dim", {"dur": 0.18, "tint": "#5a5c70", "scale": 0.96}]]}
def POP(sw=1.2): return {"dur": 0.34, "build": [["pop", {"dur": 0.32, "swell": sw}]]}
def idle_breath(dur, a, b, extra=None):
    t = {"$root": {"sy": [[0, 1], [dur / 4, 1 + a], [dur / 2, 1], [3 * dur / 4, 1 + b], [dur, 1]], "sx": [[0, 1], [dur / 4, 1 - a / 2], [dur / 2, 1], [3 * dur / 4, 1 - b / 2], [dur, 1]]}}
    if extra: t.update(extra)
    return t
def glowpulse(t0, t1, peak=1, s0=0.7, s1=1.4):
    return {"alpha": [[t0, 0], [t0 + 0.12, peak, "out"], [t1, 0]], "sx": [[t0, s0], [t0 + 0.3, s1, "out"], [t1, s0]], "sy": [[t0, s0], [t0 + 0.3, s1, "out"], [t1, s0]]}
def echopulse(t0, t1, a=0.6, s=1.35):
    return {"alpha": [[t0, 0], [t0 + 0.05, a, "out"], [t1, 0]], "sx": [[t0, 1], [t1, s, "out"]], "sy": [[t0, 1], [t1, s, "out"]]}
D = {}

# ---- letters: one texture each, each its own move
LET = {'L1': ('#3fa7ff', '#bfe2ff'), 'L2': ('#3ee070', '#c8ffd8'), 'L3': ('#b45cff', '#ecd2ff'), 'L4': ('#ff4a4a', '#ffd0d0'), 'L5': ('#ffb21e', '#fff0c0')}
for L, (c, cl) in LET.items():
    g = glyph('sym/' + L); D[L] = {"name": L, "size": [BW, BH], "base": [0, BOT],
        "parts": [glow('glow', c, 230, -10), echo('sym/' + L, c, g['size']), g, shine('glyph', cl), spark(cl, 70, -70)], "clips": {}}
C = lambda L: D[L]['clips']
# 10: a hop with a glint at the top
C('L1')['win'] = {"dur": 1.2, "build": [["hop", {"at": 0.0, "dur": 0.62, "height": 22, "squash": 0.14, "anticip": 0.26, "land": 0.22}], ["settle", {"at": 0.66, "dur": 0.36, "amount": 0.05}],
    ["glint", {"part": "spark", "at": 0.36, "dur": 0.4, "scale": 1.4, "spin": 80}], ["shimmerSweep", {"part": "shine", "at": 0.5, "dur": 0.42, "peak": 0.8}]],
    "tracks": {"glow": glowpulse(0.3, 1.1), "echo": echopulse(0.56, 0.95)}}
# J: squash, stretch up and a jelly wobble
C('L2')['win'] = {"dur": 1.25, "tracks": {"$root": {"sy": [[0, 1], [0.18, 0.82, "sine"], [0.34, 1.2, "out"], [0.48, 0.92], [0.6, 1.08], [0.72, 0.96], [0.86, 1.03], [1.02, 0.99], [1.2, 1]],
    "sx": [[0, 1], [0.18, 1.14, "sine"], [0.34, 0.86, "out"], [0.48, 1.07], [0.6, 0.94], [0.72, 1.03], [0.86, 0.98], [1.02, 1.005], [1.2, 1]]},
    "glyph": {"rot": [[0, 0], [0.18, 2], [0.34, -4, "out"], [0.5, 3], [0.66, -2], [0.82, 1], [1.0, 0]]}, "glow": glowpulse(0.3, 1.15, 0.9), "echo": echopulse(0.34, 0.8, 0.5, 1.3)},
    "build": [["shimmerSweep", {"part": "shine", "at": 0.4, "dur": 0.45, "peak": 0.7, "dir": -1}]], "events": [[0.34, "fx", "isilti", {"part": "glyph", "adet": 5, "renk": "#3ee070"}]]}
# Q: rises (floats up), turns its light on, sinks back
C('L3')['win'] = {"dur": 1.3, "tracks": {"$root": {"y": [[0, 0], [0.18, 6, "sine"], [0.42, -24, [0.32, 0, 0.25, 1.35]], [0.8, -20], [1.06, 0, "quadIn"], [1.16, -3], [1.26, 0]],
    "sy": [[0, 1], [0.18, 0.88, "sine"], [0.42, 1.1, "out"], [0.8, 1.04], [1.06, 0.9, "quadIn"], [1.16, 1.03], [1.26, 1]], "sx": [[0, 1], [0.18, 1.08], [0.42, 0.95, "out"], [0.8, 0.98], [1.06, 1.08, "quadIn"], [1.16, 0.99], [1.26, 1]]},
    "glow": glowpulse(0.36, 1.2, 1, 0.8, 1.6), "echo": echopulse(0.42, 1.0, 0.55, 1.45)}, "build": [["glint", {"part": "spark", "at": 0.48, "dur": 0.42, "scale": 1.5, "spin": -90}]]}
# K: two heavy stomps
C('L4')['win'] = {"dur": 1.22, "tracks": {"$root": {"y": [[0, 0], [0.14, -16, "out"], [0.26, 0, "quadIn"], [0.44, -22, "out"], [0.58, 0, "quadIn"], [0.7, -4], [0.82, 0]],
    "sy": [[0, 1], [0.1, 1.06], [0.26, 0.8, "quadIn"], [0.34, 1.05], [0.42, 1.08], [0.58, 0.78, "quadIn"], [0.68, 1.06], [0.8, 0.97], [0.94, 1.01], [1.1, 1]],
    "sx": [[0, 1], [0.1, 0.96], [0.26, 1.18, "quadIn"], [0.34, 0.97], [0.42, 0.95], [0.58, 1.2, "quadIn"], [0.68, 0.96], [0.8, 1.02], [0.94, 0.995], [1.1, 1]]},
    "glow": glowpulse(0.56, 1.15, 1, 0.9, 1.5), "echo": echopulse(0.58, 0.95, 0.6, 1.4)},
    "events": [[0.26, "fx", "toz", {"part": "glyph", "adet": 4}], [0.58, "fx", "toz", {"part": "glyph", "adet": 6}], [0.58, "fx", "halka", {"part": "glow", "renk": "#ff4a4a"}]]}
# A: a coin flip (narrows to an edge and back), golden glint
flip = [[0.24, 1]] + [[round(0.24 + 0.04 * i, 3), v, "sine"] for i, v in enumerate([0.92, 0.7, 0.38, 0.08, 0.38, 0.7, 0.92, 1.0, 0.92, 0.7, 0.38, 0.08, 0.38, 0.7, 0.92, 1.0], 1)]
C('L5')['win'] = {"dur": 1.25, "tracks": {"$root": {"sx": {"layers": [flip, [[0, 1], [0.18, 1.1, "sine"], [0.9, 1.0], [1.0, 1.06], [1.12, 0.99], [1.22, 1]]]},
    "sy": [[0, 1], [0.18, 0.86, "sine"], [0.3, 1.1, "out"], [0.9, 1.04], [1.0, 0.94], [1.12, 1.01], [1.22, 1]], "y": [[0.18, 0], [0.32, -18, "out"], [0.9, -14], [1.02, 0, "quadIn"]]},
    "glow": glowpulse(0.3, 1.2, 1, 0.8, 1.5)}, "build": [["glint", {"part": "spark", "at": 0.92, "dur": 0.32, "scale": 1.3, "spin": 60}]]}
LAND = {'L1': (0.14, 0.4), 'L2': (0.2, 0.6), 'L3': (0.1, 0.3), 'L4': (0.24, 0.2), 'L5': (0.16, 0.5)}
for i, (L, (amt, reb)) in enumerate(LAND.items()):
    C(L)['land'] = {"dur": 0.44, "build": [["squashLand", {"dur": 0.34 + 0.02 * i, "amount": amt, "rebound": reb, "stretch": 0.04}]], "events": [[0.02, "fx", "toz", {"part": "glyph", "adet": 2 + i % 3}]] if i % 2 == 0 else []}
    per = [3.6, 4.0, 4.4, 3.8, 4.2][i]
    C(L)['idle'] = {"dur": per, "loop": True, "build": [["shimmerSweep", {"part": "shine", "at": per * (0.4 + 0.1 * i), "dur": 0.8, "peak": 0.45}]], "tracks": idle_breath(per, 0.02, 0.014)}
    C(L)['dim'] = DIM; C(L)['pop'] = POP(1.2 + 0.02 * i)

# ---- BELL (H4): the bronze bell rocks a little on its foot, its clapper swings and strikes inside, rings of sound
bw, bh = fit('sym/H4', 0.86); cw, ch = dim('sym/H4_clapper'); ck = bh * 0.78 / ch
D['H4'] = {"name": "H4", "size": [BW, BH], "base": [0, BOT], "parts": [glow('glow', '#ff8a2a', 250, -20), echo('sym/H4', '#ff9a40', [bw, bh]),
    {"name": "clapper", "tex": "sym/H4_clapper", "size": [round(cw * ck, 1), round(ch * ck, 1)], "pivot": [0.5, 0.04], "x": 0, "y": -bh * 0.64, "z": 1, "parent": "body", "arc": [-28, 28], "spring": {"stiffness": 90, "damping": 7, "max": 18}},
    {"name": "body", "tex": "sym/H4", "size": [bw, bh], "pivot": [0.5, 1], "x": 0, "y": BOT, "z": 2}, shine('body', '#ffe0b0'), spark('#ffd090', 0, -bh * 0.1, 110)],
  "clips": {"win": {"dur": 1.3, "tracks": {"body": {"rot": [[0, 0], [0.16, 2.5, "sine"], [0.34, -2.8, "inOut"], [0.54, 2.2, "inOut"], [0.74, -1.5, "inOut"], [0.94, 0.8], [1.2, 0]]},
      "$root": {"sy": [[0, 1], [0.16, 0.9, "sine"], [0.32, 1.06, "out"], [0.6, 1.0], [0.9, 1.02], [1.2, 1]], "sx": [[0, 1], [0.16, 1.06], [0.32, 0.97, "out"], [0.6, 1.0], [0.9, 0.99], [1.2, 1]]},
      "glow": {"alpha": [[0.3, 0], [0.36, 1, "out"], [0.6, 0.35], [0.66, 0.9, "out"], [1.25, 0]], "sx": [[0.3, 0.8], [0.6, 1.4, "out"], [1.25, 0.9]], "sy": [[0.3, 0.8], [0.6, 1.4, "out"], [1.25, 0.9]]}, "echo": echopulse(0.34, 0.9, 0.6, 1.4)},
      "build": [["partSwing", {"part": "clapper", "at": 0.12, "dur": 1.05, "angle": 24, "swings": 4, "decay": 0.5, "lead": 0.2}], ["shimmerSweep", {"part": "shine", "at": 0.6, "dur": 0.4, "peak": 0.7}]],
      "events": [[0.34, "fx", "halka", {"part": "spark", "renk": "#ffb060"}], [0.66, "fx", "halka", {"part": "spark", "renk": "#ffd090"}]]},
    "land": {"dur": 0.42, "build": [["squashLand", {"dur": 0.32, "amount": 0.12, "rebound": 0.35, "stretch": 0.03}], ["partSwing", {"part": "clapper", "at": 0.02, "dur": 0.4, "angle": 12, "swings": 2, "decay": 0.5}]]},
    "idle": {"dur": 3.8, "loop": True, "build": [["partSwing", {"part": "clapper", "at": 2.4, "dur": 1.2, "angle": 6, "swings": 2, "decay": 0.5}]], "tracks": idle_breath(3.8, 0.018, 0.012, {"glow": {"alpha": [[0, 0.12], [1.9, 0.26], [3.8, 0.12]]}})},
    "dim": DIM, "pop": POP()}}

# ---- LANTERN (H3): the turquoise flame is sucked in, leaps up and flickers, the glass flashes
lw, lh = fit('sym/H3', 0.88); fw, fh = dim('sym/H3_flame'); fk = lh * 0.42 / fh
D['H3'] = {"name": "H3", "size": [BW, BH], "base": [0, BOT], "parts": [glow('glow', '#30f0e0', 260, -lh * 0.45), echo('sym/H3', '#40e0ff', [lw, lh]),
    {"name": "body", "tex": "sym/H3", "size": [lw, lh], "pivot": [0.5, 1], "x": 0, "y": BOT, "z": 2},
    {"name": "flame", "tex": "sym/H3_flame", "size": [round(fw * fk, 1), round(fh * fk, 1)], "pivot": [0.5, 1], "x": 0, "y": -lh * 0.24, "z": 3, "parent": "body", "arc": [-12, 12], "blend": "add"},
    shine('body', '#d0fff8'), spark('#b0fff4', 0, -lh * 0.5, 110)],
  "clips": {"win": {"dur": 1.25, "build": [["flameRise", {"part": "flame", "at": 0.0, "dur": 1.1, "rise": 0.7, "suck": 0.35, "flickers": 5}], ["glint", {"part": "spark", "at": 0.3, "dur": 0.4, "scale": 1.6, "spin": 50}],
        ["shimmerSweep", {"part": "shine", "at": 0.5, "dur": 0.4, "peak": 0.6}]],
      "tracks": {"$root": {"sy": [[0, 1], [0.14, 0.92, "sine"], [0.3, 1.12, "out"], [0.48, 0.97], [0.66, 1.05], [0.86, 0.99], [1.2, 1]], "sx": [[0, 1], [0.14, 1.08, "sine"], [0.3, 0.92, "out"], [0.48, 1.03], [0.66, 0.97], [0.86, 1.005], [1.2, 1]]},
        "glow": {"alpha": [[0, 0.2], [0.2, 0.05], [0.4, 1, "out"], [0.8, 0.6], [1.2, 0.15]], "sx": [[0.2, 0.7], [0.5, 1.5, "out"], [1.2, 0.9]], "sy": [[0.2, 0.7], [0.5, 1.5, "out"], [1.2, 0.9]]}, "echo": echopulse(0.36, 0.86, 0.5, 1.3)},
      "events": [[0.38, "fx", "kivilcim", {"part": "flame", "adet": 6, "renk": "#60fff0"}]]},
    "land": {"dur": 0.42, "build": [["squashLand", {"dur": 0.3, "amount": 0.1, "rebound": 0.3, "stretch": 0.03}]], "tracks": {"flame": {"sy": [[0, 1], [0.08, 0.7], [0.2, 1.12], [0.3, 0.96], [0.42, 1]], "rot": [[0, 0], [0.1, -6], [0.22, 4], [0.32, -1.5], [0.42, 0]]}}},
    "idle": {"dur": 2.6, "loop": True, "build": [["flicker", {"part": "flame", "dur": 2.6, "amp": 0.07, "freq": 4, "seed": 3}]], "tracks": idle_breath(2.6, 0.014, 0.01, {"glow": {"alpha": [[0, 0.2], [0.65, 0.34], [1.3, 0.22], [1.95, 0.36], [2.6, 0.2]]}})},
    "dim": DIM, "pop": POP()}}

# ---- HARP (H2): leans back, rises and its strings ring (fast decaying shiver), notes rise
hw, hh = fit('sym/H2'); shiver = [[0.42, 1]] + [[round(0.42 + 0.035 * i, 3), 1 + (0.035 if i % 2 else -0.035) * (0.8 ** i)] for i in range(1, 14)] + [[0.95, 1]]
D['H2'] = {"name": "H2", "size": [BW, BH], "base": [0, BOT], "parts": [glow('glow', '#ffd23a', 250, -20), echo('sym/H2', '#ffe060', [hw, hh]), glyph('sym/H2'), shine('glyph', '#fff4c0'), spark('#fff0a0', -40, -70, 90)],
  "clips": {"win": {"dur": 1.3, "tracks": {"$root": {
        "sy": [[0, 1], [0.2, 0.9, "sine"], [0.4, 1.1, "out"], [0.6, 0.98], [0.8, 1.04], [1.0, 0.99], [1.3, 1]], "sx": {"layers": [[[0, 1], [0.2, 1.06], [0.4, 0.97, "out"], [1.12, 1.04, "quadIn"], [1.22, 0.995], [1.3, 1]], shiver]}},
        "glyph": {"rot": [[0, 0], [0.2, -4, "sine"], [0.4, 5, "out"], [0.56, -4], [0.72, 3], [0.88, -2], [1.04, 1], [1.2, 0]]}, "glow": glowpulse(0.38, 1.25, 0.9, 0.8, 1.45), "echo": echopulse(0.42, 0.9, 0.45, 1.25)},
      "build": [["shimmerSweep", {"part": "shine", "at": 0.42, "dur": 0.5, "peak": 0.8, "dir": -1}]], "events": [[0.42, "fx", "nota", {"part": "glyph", "adet": 4}], [0.7, "fx", "nota", {"part": "glyph", "adet": 3}]]},
    "land": {"dur": 0.44, "build": [["squashLand", {"dur": 0.36, "amount": 0.13, "rebound": 0.45, "stretch": 0.05}]], "tracks": {"glyph": {"rot": [[0, 0], [0.1, 2], [0.22, -1.5], [0.34, 0.6], [0.44, 0]]}}},
    "idle": {"dur": 4.6, "loop": True, "build": [["shimmerSweep", {"part": "shine", "at": 1.6, "dur": 1.0, "peak": 0.5, "dir": -1}]], "tracks": idle_breath(4.6, 0.016, 0.02)}, "dim": DIM, "pop": POP()}}

# ---- BROOCH (H1): pressed down, springs up while the crimson gem flares, a star glint
gw, gh = fit('sym/H1', 0.86)
D['H1'] = {"name": "H1", "size": [BW, BH], "base": [0, BOT], "parts": [glow('glow', '#ff2a40', 240, -gh * 0.5), echo('sym/H1', '#ff3050', [gw, gh]), glyph('sym/H1', h=0.86),
    glow('gem', '#ff5060', 130, -gh * 0.52, z=4), shine('glyph', '#ffe0e4'), spark('#ffc0c8', gw * 0.12, -gh * 0.62, 120)],
  "clips": {"win": {"dur": 1.18, "tracks": {"$root": {"sy": [[0, 1], [0.22, 0.92, "sine"], [0.38, 1.14, "out"], [0.56, 0.97], [0.7, 1.03], [0.86, 0.99], [1.1, 1]],
        "sx": [[0, 1], [0.22, 1.05, "sine"], [0.38, 0.92, "out"], [0.56, 1.02], [0.7, 0.985], [0.86, 1.003], [1.1, 1]], "y": [[0, 0], [0.22, 5, "sine"], [0.38, -26, "out"], [0.62, -20], [0.84, 0, "quadIn"], [0.94, -3], [1.04, 0]]},
        "gem": {"alpha": [[0.3, 0], [0.38, 1, "out"], [0.6, 0.5], [0.72, 0.9], [1.1, 0]], "sx": [[0.3, 0.5], [0.42, 1.3, "out"], [1.1, 0.8]], "sy": [[0.3, 0.5], [0.42, 1.3, "out"], [1.1, 0.8]]},
        "glow": glowpulse(0.34, 1.1, 0.8, 0.8, 1.35)},
      "build": [["glint", {"part": "spark", "at": 0.4, "dur": 0.44, "scale": 1.7, "spin": 120}], ["shimmerSweep", {"part": "shine", "at": 0.6, "dur": 0.36, "peak": 0.8}]],
      "events": [[0.38, "fx", "isilti", {"part": "gem", "adet": 7, "renk": "#ff6070"}]]},
    "land": {"dur": 0.4, "build": [["squashLand", {"dur": 0.3, "amount": 0.18, "rebound": 0.25, "stretch": 0.02}]], "tracks": {"gem": {"alpha": [[0.02, 0], [0.08, 0.7], [0.36, 0]]}}},
    "idle": {"dur": 3.4, "loop": True, "tracks": idle_breath(3.4, 0.014, 0.018, {"gem": {"alpha": [[0, 0.1], [1.7, 0.45], [3.4, 0.1]]}})}, "dim": DIM, "pop": POP()}}

# ---- WILD: the banshee medallion screams: crouch, the scream wave leaves (cyan echo), the medallion shudders
ww, wh = fit('sym/W', 0.9)
D['W'] = {"name": "W", "size": [BW, BH], "base": [0, BOT], "parts": [glow('glow', '#30e8ff', 270, -wh * 0.5), echo('sym/W', '#40f0ff', [ww, wh]),
    {"name": "medallion", "tex": "sym/W", "size": [ww, wh], "pivot": [0.5, 1], "x": 0, "y": BOT, "z": 2}, shine('medallion', '#d0ffff'), spark('#b0ffff', 0, -wh * 0.55, 130)],
  "clips": {"win": {"dur": 1.3, "tracks": {"$root": {"sy": [[0, 1], [0.2, 1.08, "sine"], [0.34, 0.9, "out"], [0.5, 0.95], [0.62, 0.91], [0.9, 0.96], [1.04, 1.03], [1.16, 0.995], [1.28, 1]],
        "sx": [[0, 1], [0.2, 0.9, "sine"], [0.34, 1.16, "out"], [0.5, 1.08], [0.62, 1.14], [0.9, 1.06], [1.04, 0.97], [1.16, 1.01], [1.28, 1]]},
        "echo": {"layers": [], "alpha": [[0.32, 0], [0.36, 0.8, "out"], [0.8, 0]], "sx": [[0.32, 1], [0.8, 1.6, "out"]], "sy": [[0.32, 1], [0.8, 1.6, "out"]]},
        "glow": {"alpha": [[0.3, 0], [0.38, 1, "out"], [1.2, 0.1]], "sx": [[0.3, 0.8], [0.6, 1.6, "out"], [1.2, 1]], "sy": [[0.3, 0.8], [0.6, 1.6, "out"], [1.2, 1]]}},
      "build": [["shake", {"at": 0.34, "dur": 0.7, "amp": 3, "freq": 30}], ["shimmerSweep", {"part": "shine", "at": 0.7, "dur": 0.4, "peak": 0.9}]],
      "events": [[0.36, "fx", "halka", {"part": "glow", "renk": "#40f0ff"}], [0.4, "fx", "isilti", {"part": "glow", "adet": 8, "renk": "#80ffff"}]]},
    "land": {"dur": 0.46, "build": [["squashLand", {"dur": 0.4, "amount": 0.2, "rebound": 0.4, "stretch": 0.05}]], "tracks": {"glow": {"alpha": [[0, 0.9], [0.44, 0.1]], "sx": [[0, 0.7], [0.3, 1.3, "out"]], "sy": [[0, 0.7], [0.3, 1.3, "out"]]},
        "echo": echopulse(0.02, 0.4, 0.6, 1.35)}, "events": [[0.04, "fx", "halka", {"part": "glow", "renk": "#40f0ff"}]]},
    "idle": {"dur": 3.0, "loop": True, "tracks": idle_breath(3.0, 0.02, 0.014, {"glow": {"alpha": [[0, 0.2], [1.5, 0.45], [3.0, 0.2]]}})},
    "anticipate": {"dur": 0.6, "loop": True, "tracks": {"$root": {"sy": [[0, 1.02], [0.15, 1.05], [0.3, 1.02], [0.45, 1.05], [0.6, 1.02]]}, "glow": {"alpha": [[0, 0.5], [0.3, 0.9], [0.6, 0.5]]}}},
    "dim": DIM, "pop": POP()}}
del D['W']['clips']['win']['tracks']['echo']['layers']

# ---- BONUS (S): the violet medallion; the silver comb lifts out of it, combs across and drops back
mw, mh = fit('sym/S_medallion', 0.88); kw, kh = dim('sym/S_comb'); kk = mw * 0.58 / kw
D['S'] = {"name": "S", "size": [BW, BH], "base": [0, BOT], "parts": [glow('glow', '#d040ff', 280, -mh * 0.5), echo('sym/S', '#e060ff', [mw, mh]),
    {"name": "medallion", "tex": "sym/S_medallion", "size": [mw, mh], "pivot": [0.5, 1], "x": 0, "y": BOT, "z": 1},
    {"name": "comb", "tex": "sym/S_comb", "size": [round(kw * kk, 1), round(kh * kk, 1)], "pivot": [0.5, 1], "x": 0, "y": -mh * 0.34, "z": 2, "parent": "medallion", "arc": [-16, 16]},
    shine('medallion', '#f8e0ff'), spark('#f0c0ff', 0, -mh * 0.6, 130)],
  "clips": {"win": {"dur": 1.32, "tracks": {"$root": {"y": [[0, 0], [0.16, 4], [0.3, -18, "out"], [0.44, 0, "quadIn"], [0.58, -12, "out"], [0.72, 0, "quadIn"], [0.82, -3], [0.92, 0]],
        "sy": [[0, 1], [0.16, 0.88, "sine"], [0.3, 1.08, "out"], [0.44, 0.9, "quadIn"], [0.58, 1.05, "out"], [0.72, 0.92, "quadIn"], [0.86, 1.02], [1.0, 1]],
        "sx": [[0, 1], [0.16, 1.08, "sine"], [0.3, 0.95, "out"], [0.44, 1.08, "quadIn"], [0.58, 0.97, "out"], [0.72, 1.06, "quadIn"], [0.86, 0.99], [1.0, 1]]},
        "comb": {"y": [[0, 0], [0.2, 6], [0.4, -36, [0.32, 0, 0.25, 1.35]], [0.86, -32], [1.04, 0, "quadIn"], [1.12, -5], [1.22, 0]],
          "x": [[0.4, 0], [0.55, -14, "inOut"], [0.7, 12, "inOut"], [0.85, 0, "inOut"]], "rot": [[0.4, 0], [0.55, -8], [0.7, 8], [0.85, 0], [1.04, 0]]},
        "glow": glowpulse(0.36, 1.28, 1, 0.8, 1.5), "echo": echopulse(0.38, 0.9, 0.5, 1.3)},
      "build": [["glint", {"part": "spark", "at": 0.42, "dur": 0.4, "scale": 1.5, "spin": 70}]], "events": [[0.4, "fx", "isilti", {"part": "comb", "adet": 6, "renk": "#f0a0ff"}]]},
    "land": {"dur": 0.46, "build": [["squashLand", {"dur": 0.42, "amount": 0.16, "rebound": 0.55, "stretch": 0.06}], ["glint", {"part": "spark", "at": 0.05, "dur": 0.34, "scale": 1.1, "spin": 60}]],
      "tracks": {"comb": {"y": [[0.03, 0], [0.11, -12, "out"], [0.22, 0, "quadIn"], [0.28, -3], [0.36, 0]]}, "glow": {"alpha": [[0, 0.95], [0.44, 0]], "sx": [[0, 0.7], [0.3, 1.3, "out"]], "sy": [[0, 0.7], [0.3, 1.3, "out"]]},
        "echo": echopulse(0.02, 0.38, 0.55, 1.35)}, "events": [[0.04, "fx", "halka", {"part": "glow", "renk": "#d040ff"}]]},
    "idle": {"dur": 3.2, "loop": True, "tracks": idle_breath(3.2, 0.02, 0.015, {"glow": {"alpha": [[0, 0.15], [1.6, 0.38], [3.2, 0.15]]}, "comb": {"y": [[0, 0], [2.2, 0], [2.4, -6, "out"], [2.6, 0, "quadIn"], [3.2, 0]]}})},
    "anticipate": {"dur": 0.6, "loop": True, "tracks": {"comb": {"y": [[0, -3], [0.15, -9, "sine"], [0.3, -3, "sine"], [0.45, -10, "sine"], [0.6, -3, "sine"]]}, "glow": {"alpha": [[0, 0.5], [0.3, 0.95], [0.6, 0.5]]},
        "$root": {"sy": [[0, 1.02], [0.15, 1.05], [0.3, 1.02], [0.45, 1.055], [0.6, 1.02]], "sx": [[0, 0.99], [0.15, 0.975], [0.3, 0.99], [0.45, 0.97], [0.6, 0.99]]}}},
    "dim": {"dur": 0.2, "build": [["dim", {"dur": 0.18, "tint": "#7a6a90", "scale": 0.98}]]}, "pop": POP()}}

os.makedirs(O, exist_ok=True)
for f in os.listdir(O):
    if f.endswith('.json'): os.remove(O + f)
for k, d in D.items(): json.dump(d, open(O + k + '.json', 'w'), indent=1)
print('wrote', len(D))
# pay-table pictures: the symbol with its parts at rest (bell + clapper, lantern + flame, medallion + comb)
def comp(base, parts, out):
    im = Image.open(A + base + '.webp').convert('RGBA'); W, H = im.size; c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for key, cx, by, hfrac, under in parts:
        p = Image.open(A + key + '.webp').convert('RGBA'); s = H * hfrac / p.height; p = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
        if under: c.alpha_composite(p, (round(W * cx - p.width / 2), round(H * by)))
    c.alpha_composite(im)
    for key, cx, by, hfrac, under in parts:
        if under: continue
        p = Image.open(A + key + '.webp').convert('RGBA'); s = H * hfrac / p.height; p = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
        c.alpha_composite(p, (round(W * cx - p.width / 2), round(H * by - p.height)))
    os.makedirs(A + 'pay', exist_ok=True); c.save(A + 'pay/' + out + '.webp', 'WEBP', quality=90)
comp('sym/H4', [('sym/H4_clapper', 0.5, 1 - 0.64, 0.78, True)], 'H4')
comp('sym/H3', [('sym/H3_flame', 0.5, 1 - 0.24, 0.42, False)], 'H3')
for k in ['L1', 'L2', 'L3', 'L4', 'L5', 'H2', 'H1', 'W', 'S']: Image.open(A + 'sym/' + k + '.webp').save(A + 'pay/' + k + '.webp', 'WEBP', quality=90)
print('pay pictures done')
