# v0.4.0 second pass: the audit (klip-denetim) limits: one-frame jumps <= 18 % of the cell, drift <= 5 %, mass rotation <= 6 deg
p = 'game/anim/araclar/uret-semboller.js'
s = open(p, encoding='utf-8').read()
def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)
rep("""          one: { x: [[0, 0], [0.2, -17, 'sine'], [0.33, 14, 'quadIn'], [0.46, -5, 'out'], [0.62, 0, 'sine']],""",
    """          one: { x: [[0, 0], [0.2, -14, 'sine'], [0.33, 12, 'quadIn'], [0.46, -4, 'out'], [0.62, 0, 'sine']],""")
rep("""          zero: { x: [[0, 0], [0.2, 17, 'sine'], [0.33, -14, 'quadIn'], [0.46, 5, 'out'], [0.62, 0, 'sine']],""",
    """          zero: { x: [[0, 0], [0.2, 14, 'sine'], [0.33, -12, 'quadIn'], [0.46, 4, 'out'], [0.62, 0, 'sine']],""")
rep("""  DEFS.L1.clips.win.tracks.$root = { y: [[0, 0], [0.44, 0], [0.58, -30, 'quadOut'],""", """  DEFS.L1.clips.win.tracks.$root = { y: [[0, 0], [0.2, 5, 'sine'], [0.44, 4, 'sine'], [0.58, -30, 'quadOut'],""")
rep("""        glyph: { rot: [[0, 0], [0.26, -2, 'sine'], [0.4, 5, 'out'], [0.56, -3, 'sine'], [0.7, 1.5, 'sine'], [0.84, 0, 'sine']] } },""",
    """        glyph: { rot: [[0, 0], [0.26, -1.5, 'sine'], [0.4, 3.8, 'out'], [0.56, -2.4, 'sine'], [0.7, 1.2, 'sine'], [0.84, 0, 'sine']] } },""")
rep("""['hop', { at: 0, dur: 0.7, height: 74, squash: 0.28,""", """['hop', { at: 0, dur: 0.7, height: 64, squash: 0.26,""")
rep("""[0.42, -44, 'quadOut'], [0.66, -38, 'sine'], [0.76, 0, 'quadIn'], [0.84, -6, 'quadOut']""", """[0.42, -38, 'quadOut'], [0.66, -33, 'sine'], [0.79, 0, 'quadIn'], [0.86, -5, 'quadOut']""")
rep("""[0.72, 1.06, 'quadIn'], [0.78, 0.74, 'out'], [0.9, 1.08, 'sine']""", """[0.72, 1.06, 'quadIn'], [0.8, 0.76, 'out'], [0.92, 1.07, 'sine']""")
rep("""[0.72, 0.98, 'quadIn'], [0.78, 1.2, 'out'], [0.9, 0.95, 'sine']""", """[0.72, 0.98, 'quadIn'], [0.8, 1.18, 'out'], [0.92, 0.955, 'sine']""")
rep("""{ y: [[0, 0], [0.16, 0], [0.3, -26, 'quadOut'], [0.46, 0, 'quadIn'], [0.62, -10, 'quadOut'], [0.74, 0, 'quadIn']] }),""",
    """{ y: [[0, 0], [0.16, 2, 'sine'], [0.32, -22, 'quadOut'], [0.48, 0, 'quadIn'], [0.62, -9, 'quadOut'], [0.74, 0, 'quadIn']] }),""")
rep("""        flame: { sy: [[0, 1], [0.16, 0.55, 'sine'], [0.38, 2.05, 'sine'],""", """        flame: { sy: [[0, 1], [0.16, 0.58, 'sine'], [0.38, 1.95, 'sine'],""")
rep("""['hop', { at: 0.08, dur: 0.6, height: 62, squash: 0.2, anticip: 0.36, land: 0.24 }],""", """['hop', { at: 0.08, dur: 0.66, height: 54, squash: 0.18, anticip: 0.36, land: 0.26 }],""")
rep("""L2: { c: '#f2e04a', r: 0.85, spin: -35, lift: 1.08 }""", """L2: { c: '#f2e04a', r: 0.85, spin: -35, lift: 1.05 }""")
rep("""L4: { c: '#c9a8ff', r: 0.9, spin: -30, lift: 1.1 }""", """L4: { c: '#c9a8ff', r: 0.9, spin: -30, lift: 1.06 }""")
rep("""H4: { c: '#6fb4ff', r: 1.15, spin: 60, lift: 1.16 }""", """H4: { c: '#6fb4ff', r: 1.15, spin: 60, lift: 1.1 }""")
rep("""H1: { c: '#ff6040', r: 1.15, spin: -60, lift: 1.16 }""", """H1: { c: '#ff6040', r: 1.15, spin: -60, lift: 1.1 }""")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
