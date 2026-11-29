# v0.4.0 (29 Nov): bigger, symbol-specific win stories in game/anim/araclar/uret-semboller.js (applied once; kept as a record)
p = 'game/anim/araclar/uret-semboller.js'
s = open(p, encoding='utf-8').read()
def rep(a, b, cnt=1):
    global s
    assert s.count(a) == cnt, (a[:80], s.count(a)); s = s.replace(a, b)
# ---------------- L1 "10": wider lean, harder clash, then the two hop together and land
rep("""          one: { x: [[0, 0], [0.2, -11, 'sine'], [0.33, 12, 'quadIn'], [0.46, -4, 'out'], [0.62, 0, 'sine']],""",
    """          one: { x: [[0, 0], [0.2, -17, 'sine'], [0.33, 14, 'quadIn'], [0.46, -5, 'out'], [0.62, 0, 'sine']],""")
rep("""          zero: { x: [[0, 0], [0.2, 11, 'sine'], [0.33, -12, 'quadIn'], [0.46, 4, 'out'], [0.62, 0, 'sine']],""",
    """          zero: { x: [[0, 0], [0.2, 17, 'sine'], [0.33, -14, 'quadIn'], [0.46, 5, 'out'], [0.62, 0, 'sine']],""")
rep("""      P(one, 'one', 1), P(zero, 'zero', 2),
      { name: 'shine', type: 'shimmer', parent: 'zero', over: 'zero', x: 0, y: -96, rot: 20, size: [50, 300], z: 3, tint: '#ffd9a8' },""",
    """      P(one, 'one', 1), P(zero, 'zero', 2),
      { name: 'shine', type: 'shimmer', parent: 'zero', over: 'zero', x: 0, y: -96, rot: 20, size: [50, 300], z: 3, tint: '#ffd9a8' },
      { name: 'shine1', type: 'shimmer', parent: 'one', over: 'one', x: 0, y: -96, rot: 20, size: [44, 300], z: 3, tint: '#ffd9a8' },""")
rep("""                ['shimmerSweep', { part: 'shine', at: 0.56, dur: 0.4, peak: 0.85 }]],
        events: [[0.33, 'fx', 'kivilcim', { part: 'spark', adet: 16, renk: '#ff9a3c' }], [0.33, 'fx', 'halka', { part: 'spark', renk: '#ffb060' }]] },""",
    """                ['shimmerSweep', { part: 'shine1', at: 0.5, dur: 0.36, peak: 0.95 }], ['shimmerSweep', { part: 'shine', at: 0.58, dur: 0.4, peak: 0.95 }]],
        events: [[0.33, 'fx', 'kivilcim', { part: 'spark', adet: 22, renk: '#ff9a3c' }], [0.33, 'fx', 'halka', { part: 'spark', renk: '#ffb060' }]] },""")
rep("""      dim: DIM,
    },
  };
}

// =========================================================================================== L2 "J": the spring, tall hop""", """      dim: DIM,
    },
  };
  // v0.4.0: after the clash the two jump together (one beat) and land squashed
  DEFS.L1.clips.win.tracks.$root = { y: [[0, 0], [0.44, 0], [0.58, -30, 'quadOut'], [0.72, 0, 'quadIn'], [0.8, -6, 'quadOut'], [0.88, 0, 'quadIn']],
    sy: [[0, 1], [0.4, 1], [0.48, 0.9, 'sine'], [0.58, 1.08, 'out'], [0.72, 1.02], [0.76, 0.88, 'out'], [0.88, 1.03, 'sine'], [1.0, 1, 'sine']],
    sx: [[0, 1], [0.4, 1], [0.48, 1.06, 'sine'], [0.58, 0.95, 'out'], [0.72, 0.99], [0.76, 1.1, 'out'], [0.88, 0.985, 'sine'], [1.0, 1, 'sine']] };
}

// =========================================================================================== L2 "J": the spring, tall hop""")
# ---------------- L2 "J": a deeper coil, a taller spring, a light sweep at the top of the jump, the hook whips
rep("""    part('L2', 'body', { name: 'glyph', z: 1 }),
    { name: 'bubble', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -93, rot: 90, size: [70, 260], z: 2, tint: '#f6ffb0' },""",
    """    part('L2', 'body', { name: 'glyph', z: 1, arc: [-6, 6] }),
    { name: 'bubble', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -93, rot: 90, size: [70, 260], z: 2, tint: '#f6ffb0' },
    { name: 'gleam', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -93, rot: -28, size: [56, 320], z: 3, tint: '#ffffff' },""")
rep("""      build: [['hop', { at: 0, dur: 0.7, height: 58, squash: 0.22, anticip: 0.3, land: 0.22 }]],""",
    """      build: [['hop', { at: 0, dur: 0.7, height: 74, squash: 0.28, anticip: 0.3, land: 0.22 }], ['shimmerSweep', { part: 'gleam', at: 0.3, dur: 0.32, peak: 1 }]],""")
rep("""        ring: { alpha: [[0.54, 0], [0.58, 0.9, 'out'], [0.9, 0]], sx: [[0.54, 0.3], [0.9, 1.5, 'out']], sy: [[0.54, 0.3], [0.9, 1.3, 'out']] } },""",
    """        ring: { alpha: [[0.54, 0], [0.58, 0.9, 'out'], [0.9, 0]], sx: [[0.54, 0.3], [0.9, 1.5, 'out']], sy: [[0.54, 0.3], [0.9, 1.3, 'out']] },
        glyph: { rot: [[0, 0], [0.26, -2, 'sine'], [0.4, 5, 'out'], [0.56, -3, 'sine'], [0.7, 1.5, 'sine'], [0.84, 0, 'sine']] } },""")
# ---------------- L3 "Q": a bigger pinch and swell, a hop as the light bursts, a light sweep
rep("""    part('L3', 'body', { name: 'glyph', z: 1 }),
    aux('flare', 'spark4', [120, 120], { x: -9, y: -14, z: 2, blend: 'add', tint: '#ffd0e6' }),""",
    """    part('L3', 'body', { name: 'glyph', z: 1 }),
    { name: 'gleam', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -97, rot: 30, size: [60, 320], z: 1.5, tint: '#ffe4f0' },
    aux('flare', 'spark4', [120, 120], { x: -9, y: -14, z: 2, blend: 'add', tint: '#ffd0e6' }),""")
rep("""        $root: { sx: { layers: [[[0, 1], [0.18, 0.84, 'sine'], [0.36, 1.3, BEZ], [0.4, 1.3]]] }, sy: { layers: [[[0, 1], [0.18, 1.12, 'sine'], [0.36, 0.9, BEZ], [0.4, 0.9]]] } },""",
    """        $root: { sx: { layers: [[[0, 1], [0.18, 0.78, 'sine'], [0.36, 1.3, BEZ], [0.4, 1.3]]] }, sy: { layers: [[[0, 1], [0.18, 1.18, 'sine'], [0.36, 0.9, BEZ], [0.4, 0.9]]] },
                 y: [[0, 0], [0.36, 0], [0.5, -24, 'quadOut'], [0.64, 0, 'quadIn'], [0.72, -5, 'quadOut'], [0.8, 0, 'quadIn']] },""")
rep("""      build: [['jiggle', { at: 0.4, dur: 0.72, amount: 0.16, waves: 3 }], ['glint', { part: 'flare', at: 0.3, dur: 0.46, scale: 1.7, spin: 50 }]],""",
    """      build: [['jiggle', { at: 0.4, dur: 0.72, amount: 0.2, waves: 3 }], ['glint', { part: 'flare', at: 0.3, dur: 0.46, scale: 1.9, spin: 50 }], ['shimmerSweep', { part: 'gleam', at: 0.42, dur: 0.36, peak: 0.95 }]],""")
rep("""      events: [[0.36, 'fx', 'isilti', { part: 'core', adet: 6, renk: '#ff7ab8' }]] },""",
    """      events: [[0.36, 'fx', 'isilti', { part: 'core', adet: 10, renk: '#ff7ab8' }], [0.36, 'fx', 'halka', { part: 'core', renk: '#ff6aa8' }]] },""")
# ---------------- L4 "K": a higher lift and a harder stamp
rep("""                 y: [[0, 0], [0.18, 0], [0.42, -30, 'quadOut'], [0.66, -26, 'sine'], [0.76, 0, 'quadIn'], [0.84, -4, 'quadOut'], [0.92, 0, 'quadIn']] } },""",
    """                 y: [[0, 0], [0.18, 0], [0.42, -44, 'quadOut'], [0.66, -38, 'sine'], [0.76, 0, 'quadIn'], [0.84, -6, 'quadOut'], [0.92, 0, 'quadIn']] } },""")
rep("""[0.72, 1.06, 'quadIn'], [0.78, 0.8, 'out'], [0.9, 1.07, 'sine']""", """[0.72, 1.06, 'quadIn'], [0.78, 0.74, 'out'], [0.9, 1.08, 'sine']""")
rep("""[0.72, 0.98, 'quadIn'], [0.78, 1.16, 'out'], [0.9, 0.96, 'sine']""", """[0.72, 0.98, 'quadIn'], [0.78, 1.2, 'out'], [0.9, 0.95, 'sine']""")
# ---------------- L5 "A": stretches taller, a full-letter light sweep while it stands tall
rep("""    { name: 'bar', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -52, rot: 0, size: [60, 80], z: 2, tint: '#c8fff8' },""",
    """    { name: 'bar', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -52, rot: 0, size: [60, 80], z: 2, tint: '#c8fff8' },
    { name: 'gleam', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -93, rot: -22, size: [54, 320], z: 2.5, tint: '#ffffff' },""")
rep("""        $root: sq([[0, 1], [0.16, 0.88, 'sine'], [0.3, 0.78, 'sine'], [0.5, 1.3, BEZ], [0.58, 1.24], [0.66, 1.28], [0.74, 1.22], [0.84, 0.88, 'quadIn'], [0.96, 1.05], [1.08, 0.99], [1.18, 1]],
                  [[0, 1], [0.16, 1.07, 'sine'], [0.3, 1.14, 'sine'], [0.5, 0.86, BEZ], [0.58, 0.9], [0.66, 0.87], [0.74, 0.9], [0.84, 1.1, 'quadIn'], [0.96, 0.97], [1.08, 1.006], [1.18, 1]]),""",
    """        $root: sq([[0, 1], [0.16, 0.86, 'sine'], [0.3, 0.74, 'sine'], [0.5, 1.42, BEZ], [0.58, 1.34], [0.66, 1.39], [0.74, 1.32], [0.84, 0.84, 'quadIn'], [0.96, 1.06], [1.08, 0.99], [1.18, 1]],
                  [[0, 1], [0.16, 1.08, 'sine'], [0.3, 1.17, 'sine'], [0.5, 0.82, BEZ], [0.58, 0.87], [0.66, 0.84], [0.74, 0.87], [0.84, 1.13, 'quadIn'], [0.96, 0.97], [1.08, 1.006], [1.18, 1]]),""")
rep("""      build: [['glint', { part: 'star', at: 0.44, dur: 0.44, scale: 1.35, spin: 90 }], ['shimmerSweep', { part: 'bar', at: 0.82, dur: 0.3, peak: 0.9 }]],""",
    """      build: [['glint', { part: 'star', at: 0.44, dur: 0.44, scale: 1.6, spin: 90 }], ['shimmerSweep', { part: 'gleam', at: 0.5, dur: 0.3, peak: 1 }], ['shimmerSweep', { part: 'bar', at: 0.82, dur: 0.3, peak: 0.9 }]],""")
# ---------------- H4 lantern: a harder surge, the cage jumps and rattles
rep("""{ y: [[0, 0], [0.16, 0], [0.3, -14, 'quadOut'], [0.46, 0, 'quadIn'], [0.62, -6, 'quadOut'], [0.74, 0, 'quadIn']] }),""",
    """{ y: [[0, 0], [0.16, 0], [0.3, -26, 'quadOut'], [0.46, 0, 'quadIn'], [0.62, -10, 'quadOut'], [0.74, 0, 'quadIn']] }),""")
rep("""        flame: { sy: [[0, 1], [0.16, 0.62, 'sine'], [0.38, 1.75, 'sine'],""", """        flame: { sy: [[0, 1], [0.16, 0.55, 'sine'], [0.38, 2.05, 'sine'],""")
rep("""        body: { tint: [[0.18, null], [0.3, '#a9c6ff', 'out'], [0.46, '#d6e2f5'], [0.62, '#a9c6ff'], [1.0, null]] },""",
    """        body: { tint: [[0.18, null], [0.3, '#a9c6ff', 'out'], [0.46, '#d6e2f5'], [0.62, '#a9c6ff'], [1.0, null]],
                rot: [[0, 0], [0.46, 0], [0.52, 3.5, 'out'], [0.62, -3, 'sine'], [0.74, 2, 'sine'], [0.86, -1, 'sine'], [0.98, 0, 'sine']] },""")
# ---------------- H3 lyre: harder plucks, a final strum hop
rep("""[1, 2, 3, 4, 5].forEach((i, n) => { const t = +(T0 + n * STEP).toFixed(3); tr['string' + i] = { rot: pluck(t, 6.5),""",
    """[1, 2, 3, 4, 5].forEach((i, n) => { const t = +(T0 + n * STEP).toFixed(3); tr['string' + i] = { rot: pluck(t, 7.8),""")
rep("""  tr.bar = { y: [[0.22, 0], [0.3, 6, 'out'], [0.44, -3], [0.6, 0]] };""", """  tr.bar = { y: [[0.22, 0], [0.3, 6, 'out'], [0.44, -3], [0.6, 0]] };
  tr.$root.y = [[0, 0], [0.7, 0], [0.84, -24, 'quadOut'], [0.98, 0, 'quadIn'], [1.06, -5, 'quadOut'], [1.14, 0, 'quadIn']];""")
# ---------------- H2 purse: squeezed harder, the coins fly higher
rep("""    body: { sx: [[0, 1], [0.18, 1.14, 'sine'], [0.34, 0.8, BEZ], [0.52, 1.09, 'sine'], [0.7, 0.96, 'sine'], [0.88, 1.015, 'sine'], [1.04, 1, 'sine']],
            sy: [[0, 1], [0.18, 0.88, 'sine'], [0.34, 1.2, BEZ], [0.52, 0.93, 'sine'], [0.7, 1.03, 'sine'], [0.88, 0.99, 'sine'], [1.04, 1, 'sine']] },""",
    """    body: { sx: [[0, 1], [0.18, 1.18, 'sine'], [0.34, 0.72, BEZ], [0.52, 1.12, 'sine'], [0.7, 0.95, 'sine'], [0.88, 1.02, 'sine'], [1.04, 1, 'sine']],
            sy: [[0, 1], [0.18, 0.84, 'sine'], [0.34, 1.3, BEZ], [0.52, 0.9, 'sine'], [0.7, 1.04, 'sine'], [0.88, 0.99, 'sine'], [1.04, 1, 'sine']] },""")
rep("""  const fly = (t, h, dx, spin) => ({ y: [[t, 0], [+(t + 0.2).toFixed(3), -h * 1.9, 'quadOut'],""", """  const fly = (t, h, dx, spin) => ({ y: [[t, 0], [+(t + 0.2).toFixed(3), -h * 2.3, 'quadOut'],""")
# ---------------- H1 helmet: a heavier, higher hop
rep("""      build: [['hop', { at: 0.08, dur: 0.6, height: 44, squash: 0.16, anticip: 0.36, land: 0.24 }],""", """      build: [['hop', { at: 0.08, dur: 0.6, height: 62, squash: 0.2, anticip: 0.36, land: 0.24 }],""")
rep("""[0.74, 1.5, BEZ], [0.86, 1.12, 'sine'], [0.96, 1.24, 'sine']""", """[0.74, 1.7, BEZ], [0.86, 1.15, 'sine'], [0.96, 1.3, 'sine']""")
# ---------------- W: the pads press out further, the punch is bigger
rep("""{ pad1: press(0.2, 1.55), pad2: press(0.28, 1.55), pad4: press(0.36, 1.55), pad5: press(0.44, 1.55), pad3: press(0.52, 1.5) }""",
    """{ pad1: press(0.2, 1.7), pad2: press(0.28, 1.7), pad4: press(0.36, 1.7), pad5: press(0.44, 1.7), pad3: press(0.52, 1.6) }""")
rep("""[0.6, 0.91], [0.72, 1.3, BEZ], [0.86, 0.95, 'sine']""", """[0.6, 0.91], [0.72, 1.36, BEZ], [0.86, 0.94, 'sine']""")
# ---------------- S BONUS: the steak flies higher
rep("""[0.44, 7, 'out'], [0.66, -96, 'quadOut'], [0.88, 0, 'quadIn']""", """[0.44, 7, 'out'], [0.66, -112, 'quadOut'], [0.88, 0, 'quadIn']""")
# ---------------- every paying symbol lifts toward the player at its action moment (the stage light post-process)
rep("""  w.tracks.backGlow = { alpha: [[a, 0], [+(t0 + 0.04).toFixed(3), 0.95, 'out'], [+(t0 + 0.3).toFixed(3), 0.45], [c, 0.35], [e, 0]], sx: [[a, 0.5], [b, 1.05 * L.r, 'out'], [e, 0.9]], sy: [[a, 0.5], [b, 1.05 * L.r, 'out'], [e, 0.9]] };""",
    """  w.tracks.backGlow = { alpha: [[a, 0], [+(t0 + 0.04).toFixed(3), 0.95, 'out'], [+(t0 + 0.3).toFixed(3), 0.45], [c, 0.35], [e, 0]], sx: [[a, 0.5], [b, 1.05 * L.r, 'out'], [e, 0.9]], sy: [[a, 0.5], [b, 1.05 * L.r, 'out'], [e, 0.9]] };
  /* v0.4.0: the paying symbol comes forward toward the player while it acts (a layer on $root scale: the symbol's own squash and
     stretch ride on top), and sits back into its cell during the settle. Peak and timing per symbol. */
  const lift = L.lift || 1.12, l0 = +(Math.max(0, t0 - 0.06)).toFixed(3), l1 = +(t0 + 0.16).toFixed(3), l2 = +(end - 0.3).toFixed(3), l3 = +(end - 0.04).toFixed(3);
  const lk = [[l0, 1], [l1, lift, 'out'], [l2, 1 + (lift - 1) * 0.45, 'sine'], [l3, 1, 'sine']];
  w.tracks.$root = w.tracks.$root || {};
  for (const ch of ['sx', 'sy']) { const cur = w.tracks.$root[ch]; w.tracks.$root[ch] = !cur ? lk.map(k => k.slice()) : cur.layers ? { layers: cur.layers.concat([lk.map(k => k.slice())]) } : { layers: [cur, lk.map(k => k.slice())] }; }""")
rep("""  L1: { c: '#ff8a3c', r: 0.9, spin: 40 }, L2: { c: '#f2e04a', r: 0.85, spin: -35 }, L3: { c: '#ff6aa8', r: 0.95, spin: 45 }, L4: { c: '#c9a8ff', r: 0.9, spin: -30 },
  L5: { c: '#4fe8d8', r: 1.0, spin: 50 }, H4: { c: '#6fb4ff', r: 1.15, spin: 60 }, H3: { c: '#5fe08a', r: 1.1, spin: -55 }, H2: { c: '#ffd24a', r: 1.2, spin: 70 },
  H1: { c: '#ff6040', r: 1.15, spin: -60 }, W: { c: '#ff8a2a', r: 1.25, spin: 80 },""",
    """  L1: { c: '#ff8a3c', r: 0.9, spin: 40, lift: 1.1 }, L2: { c: '#f2e04a', r: 0.85, spin: -35, lift: 1.08 }, L3: { c: '#ff6aa8', r: 0.95, spin: 45, lift: 1.12 }, L4: { c: '#c9a8ff', r: 0.9, spin: -30, lift: 1.1 },
  L5: { c: '#4fe8d8', r: 1.0, spin: 50, lift: 1.08 }, H4: { c: '#6fb4ff', r: 1.15, spin: 60, lift: 1.16 }, H3: { c: '#5fe08a', r: 1.1, spin: -55, lift: 1.15 }, H2: { c: '#ffd24a', r: 1.2, spin: 70, lift: 1.17 },
  H1: { c: '#ff6040', r: 1.15, spin: -60, lift: 1.16 }, W: { c: '#ff8a2a', r: 1.25, spin: 80, lift: 1.12 },""")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
