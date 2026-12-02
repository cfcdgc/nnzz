#!/usr/bin/env node
/* Medusa Statuary (AW31): writes game/assets/semboller/<id>.json, one kukla.js definition per board symbol.
     node game/anim/uret-semboller.js
   Art: game/assets/art/sym/sym.json (200-unit cell; a part's x, y = the top-left of its box, size = its box, pivot inside it).
   Units here: the 200 cell, origin = cell centre, +y down, seconds, degrees. A root part's x, y = its pivot point in the cell;
   a child's x, y = its pivot point minus its parent's pivot point. Every win = anticipation -> action -> settle, each symbol
   its own story (TASARIM.md "Animasyon"): 10 hops twice, J wobbles like jelly, Q stretches tall, K stomps, A turns on its
   axis, grapes squeeze, the mirror flashes, the lyre is strummed, the helmet swishes its crest, the Wild snake strikes,
   the Bonus eye looks around and stares. Events: sfx = the game pack's names, fx = stage hooks (sahne-oyun.js fx()). */
'use strict';
const fs = require('fs'), path = require('path');
const ART = path.join(__dirname, '..', 'assets', 'art', 'sym', 'sym.json');
const OUT = path.join(__dirname, '..', 'assets', 'semboller');
const SY = JSON.parse(fs.readFileSync(ART, 'utf8'));
const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
const BEZ = [0.32, 0, 0.25, 1.35];                      // accelerating start with overshoot (never `back` on a resting part)
const ART_ID = { L1: 'ten', L2: 'j', L3: 'q', L4: 'k', L5: 'a', H4: 'grapes', H3: 'mirror', H2: 'lyre', H1: 'helmet', W: 'wild', S: 'bonus' };
const RENK = { L1: '#5fc8ff', L2: '#b8f03a', L3: '#ff4fc0', L4: '#ff8a2a', L5: '#ffd23a', H4: '#b05cff', H3: '#c8f4ff', H2: '#ffcf5a', H1: '#ff6a4a', W: '#3fe08a', S: '#c28cff' };

// a box from sym.json -> { pt: pivot point in the centred cell, size, pivot }
const kutu = (b, piv) => { const p = piv || b.pivot || [0.5, 1]; return { pt: [b.x + b.size[0] * p[0] - 100, b.y + b.size[1] * p[1] - 100], size: b.size.map(r1), pivot: p }; };
const glyph = (id, o) => { const k = kutu(SY.symbols[ART_ID[id]]); return Object.assign({ name: 'glyph', tex: 'sym/' + ART_ID[id], size: k.size, pivot: k.pivot, x: r1(k.pt[0]), y: r1(k.pt[1]), z: 2 }, o || {}); };
const aux = (name, tex, size, o) => Object.assign({ name, tex, size, aux: true, hide: true }, o || {});
const echo = (id, o) => { const g = glyph(id); return Object.assign(aux('echo', g.tex, g.size, { pivot: g.pivot, x: g.x, y: g.y, z: 1, blend: 'add', tint: RENK[id] }), o || {}); };
const shimmer = (over, h, o) => Object.assign({ name: 'shine', type: 'shimmer', parent: over, over, x: 0, y: -h / 2, rot: 22, size: [44, 260], z: 6, tint: '#ffffff' }, o || {});
const spark = (name, x, y, o) => aux(name, 'fx/star', [80, 80], Object.assign({ x, y, z: 7, blend: 'add', ph: { shape: 'star', color: '#fff6c8' } }, o || {}));
const glow = (name, x, y, s, tint, o) => aux(name, 'fx/glow', [s, s], Object.assign({ x, y, z: 0, blend: 'add', tint, ph: { shape: 'round', color: tint } }, o || {}));
const chip = (name, i, x, y, o) => aux(name, 'sym/chip' + i, SY.aux['chip' + i].size.map(r1), Object.assign({ x, y, z: 8 }, o || {}));
const echoTr = (at, dur, peak, grow) => ({ alpha: [[at, 0], [r3(at + 0.04), peak, 'out'], [r3(at + dur), 0]], sx: [[at, 1], [r3(at + dur), grow, 'out']], sy: [[at, 1], [r3(at + dur), grow, 'out']] });
const DIM = { dur: 0.2, build: [['dim', { dur: 0.18, tint: '#4a5a5e', scale: 0.96 }]] };
const POP = s => ({ dur: 0.34, build: [['pop', { dur: 0.32, swell: s || 1.2 }]] });
const FOOT = 86;                                          // the feet line of the tall symbols (186 of 200)
const BASE = [0, FOOT];
const D = {};
const foot = id => r1(kutu(SY.symbols[ART_ID[id]]).pt[1]);

// ===================================================================== L1 "10" (sky blue): hops twice, the second one higher
D.L1 = { name: 'L1', size: [200, 200], base: [0, foot('L1')],
  parts: [echo('L1'), glyph('L1'), shimmer('glyph', 145, { tint: '#d8f4ff' }), spark('spark', 52, -40, { tint: '#bfe8ff' }),
    chip('dustL', 6, -58, foot('L1') - 4), chip('dustR', 7, 58, foot('L1') - 4)],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.38, amount: 0.14, stretch: 0.05, rebound: 0.5 }], ['puff', { part: 'dustL', at: 0.02, dur: 0.3, rise: 6, drift: -14 }], ['puff', { part: 'dustR', at: 0.02, dur: 0.3, rise: 6, drift: 14 }]] },
    idle: { dur: 3.8, loop: true, build: [['shimmerSweep', { part: 'shine', at: 2.4, dur: 0.8, peak: 0.45 }]], tracks: { $root: { sy: [[0, 1], [1.3, 1.018], [2.6, 1], [3.8, 1]] } } },
    win: { dur: 1.32,
      build: [['hop', { at: 0, dur: 0.48, height: 18, squash: 0.14, anticip: 0.3, land: 0.24 }], ['hop', { at: 0.46, dur: 0.62, height: 46, squash: 0.18, anticip: 0.22, land: 0.3 }],
        ['settle', { at: 1.06, dur: 0.2, amount: 0.04 }], ['shimmerSweep', { part: 'shine', at: 0.62, dur: 0.36, peak: 0.95 }], ['glint', { part: 'spark', at: 0.7, dur: 0.32, scale: 1.3, spin: 70 }]],
      tracks: { echo: echoTr(0.98, 0.34, 0.55, 1.35) },
      events: [[0.05, 'sfx', 'line_win'], [0.72, 'fx', 'isilti', { part: 'spark', adet: 5, renk: '#9fe0ff' }], [1.0, 'fx', 'toz', { part: 'dustL', adet: 3 }]] },
    dim: DIM, pop: POP(1.22),
  } };

// ===================================================================== L2 "J" (lime): sinks, then wobbles like jelly
D.L2 = { name: 'L2', size: [200, 200], base: [0, foot('L2')],
  parts: [echo('L2'), glyph('L2'), shimmer('glyph', 172, { tint: '#f0ffc0', rot: -18 }), spark('spark', -46, -60, { tint: '#e8ffb0' })],
  clips: {
    land: { dur: 0.44, tracks: { $root: { sy: [[0, 1.06], [0.07, 0.84, 'out'], [0.16, 1.1], [0.28, 0.96], [0.44, 1]], sx: [[0, 0.96], [0.07, 1.12, 'out'], [0.16, 0.93], [0.28, 1.03], [0.44, 1]] } } },
    idle: { dur: 3.4, loop: true, tracks: { $root: { sx: [[0, 1], [2.1, 1], [2.25, 1.03], [2.4, 0.98], [2.55, 1.01], [2.75, 1], [3.4, 1]], sy: [[0, 1], [2.1, 1], [2.25, 0.97], [2.4, 1.02], [2.55, 0.99], [2.75, 1], [3.4, 1]] } } },
    win: { dur: 1.2,
      tracks: { $root: {
        sy: [[0, 1], [0.2, 0.8, 'quadOut'], [0.32, 1.22, BEZ], [0.44, 0.86], [0.56, 1.14], [0.68, 0.92], [0.8, 1.06], [0.92, 0.97], [1.04, 1.02], [1.2, 1]],
        sx: [[0, 1], [0.2, 1.18, 'quadOut'], [0.32, 0.84, BEZ], [0.44, 1.12], [0.56, 0.9], [0.68, 1.07], [0.8, 0.95], [0.92, 1.03], [1.04, 0.99], [1.2, 1]],
        y: [[0.2, 0], [0.34, -14, 'out'], [0.5, 0, 'quadIn']] },
        echo: echoTr(0.32, 0.4, 0.6, 1.4) },
      build: [['shimmerSweep', { part: 'shine', at: 0.36, dur: 0.42, peak: 0.9, dir: -1 }], ['glint', { part: 'spark', at: 0.34, dur: 0.3, scale: 1.2, spin: -60 }]],
      events: [[0.05, 'sfx', 'line_win'], [0.34, 'fx', 'halka', { part: 'echo', renk: '#b8f03a' }]] },
    dim: DIM, pop: POP(1.26),
  } };

// ===================================================================== L3 "Q" (magenta): pulls itself up tall, a light runs up, it snaps back
D.L3 = { name: 'L3', size: [200, 200], base: [0, foot('L3')],
  parts: [glow('aura', 0, -10, 190, '#ff6fd0'), echo('L3'), glyph('L3'), shimmer('glyph', 172, { tint: '#ffe0f6', rot: 0, size: [200, 40] }), spark('spark', 40, -84, { tint: '#ffc8f0' })],
  clips: {
    land: { dur: 0.36, build: [['squashLand', { dur: 0.34, amount: 0.1, stretch: 0.07, rebound: 0.35 }]] },
    idle: { dur: 4.2, loop: true, build: [['shimmerSweep', { part: 'shine', at: 3.0, dur: 0.7, peak: 0.4, dir: -1 }]], tracks: { $root: { sy: [[0, 1], [1.4, 1.02], [2.8, 1], [4.2, 1]] } } },
    win: { dur: 1.32,
      tracks: { $root: {
        sy: [[0, 1], [0.16, 0.88, 'quadOut'], [0.5, 1.26, [0.3, 0, 0.3, 1]], [0.74, 1.24], [0.86, 0.9, 'quadIn'], [0.98, 1.05], [1.12, 0.98], [1.32, 1]],
        sx: [[0, 1], [0.16, 1.08, 'quadOut'], [0.5, 0.86, [0.3, 0, 0.3, 1]], [0.74, 0.88], [0.86, 1.1, 'quadIn'], [0.98, 0.97], [1.12, 1.01], [1.32, 1]] },
        aura: { alpha: [[0.16, 0], [0.5, 0.7], [0.8, 0.5], [1.2, 0]], sx: [[0.16, 0.8], [0.8, 1.25]], sy: [[0.16, 0.8], [0.8, 1.25]] },
        shine: { y: [[0.3, 90], [0.8, -110]], alpha: [[0.3, 0], [0.4, 0.95], [0.72, 0.9], [0.84, 0]] },
        echo: echoTr(0.86, 0.36, 0.5, 1.3) },
      build: [['glint', { part: 'spark', at: 0.7, dur: 0.34, scale: 1.4, spin: 90 }]],
      events: [[0.05, 'sfx', 'line_win'], [0.72, 'fx', 'isilti', { part: 'spark', adet: 6, renk: '#ff8fd8' }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ===================================================================== L4 "K" (orange): lifts heavily and stomps, stone chips fly
D.L4 = { name: 'L4', size: [200, 200], base: [0, foot('L4')],
  parts: [echo('L4'), glyph('L4'), shimmer('glyph', 172, { tint: '#ffe6c8' }), chip('c1', 3, -60, FOOT - 6), chip('c2', 5, 58, FOOT - 6), chip('c3', 4, -30, FOOT - 2), spark('spark', -50, -70, { tint: '#ffd8a8' })],
  clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.4, amount: 0.18, stretch: 0.03, rebound: 0.3 }], ['puff', { part: 'c3', at: 0.02, dur: 0.3, rise: 10, drift: -10 }]] },
    idle: { dur: 3.6, loop: true, tracks: { $root: { y: [[0, 0], [2.3, 0], [2.45, -4, 'quadOut'], [2.6, 0, 'quadIn'], [3.6, 0]], sy: [[0, 1], [2.58, 1], [2.64, 0.96], [2.8, 1], [3.6, 1]] } } },
    win: { dur: 1.14,
      tracks: { $root: {
        y: [[0, 0], [0.14, 4, 'quadOut'], [0.44, -30, [0.3, 0, 0.4, 1]], [0.54, -32], [0.67, 0, 'quadIn'], [0.77, -5, 'quadOut'], [0.85, 0, 'quadIn']],
        sy: [[0, 1], [0.14, 0.9, 'quadOut'], [0.46, 1.1], [0.62, 1.04], [0.68, 0.74, 'out'], [0.8, 1.06], [0.92, 0.97], [1.02, 1.01], [1.14, 1]],
        sx: [[0, 1], [0.14, 1.08, 'quadOut'], [0.46, 0.94], [0.62, 0.98], [0.68, 1.24, 'out'], [0.8, 0.96], [0.92, 1.02], [1.02, 0.99], [1.14, 1]] },
        echo: echoTr(0.66, 0.3, 0.55, 1.4) },
      build: [['puff', { part: 'c1', at: 0.67, dur: 0.4, rise: 22, drift: -30 }], ['puff', { part: 'c2', at: 0.67, dur: 0.4, rise: 26, drift: 32 }], ['puff', { part: 'c3', at: 0.68, dur: 0.36, rise: 16, drift: -8 }],
        ['shimmerSweep', { part: 'shine', at: 0.7, dur: 0.34, peak: 0.85 }]],
      events: [[0.05, 'sfx', 'line_win'], [0.67, 'fx', 'sarsinti', { guc: 2 }], [0.67, 'fx', 'toz', { part: 'c3', adet: 4 }]] },
    dim: DIM, pop: POP(1.18),
  } };

// ===================================================================== L5 "A" (yellow): rises and turns once on its axis like a coin
const turnY = (at, dur) => { const k = [[at, 1]]; for (let i = 1; i <= 16; i++) k.push([r3(at + dur * i / 16), r3(Math.max(0.1, Math.abs(Math.cos(Math.PI * i / 8)))), 'sine']); return k; };
D.L5 = { name: 'L5', size: [200, 200], base: [0, foot('L5')],
  parts: [glow('aura', 0, 0, 180, '#ffd85a'), echo('L5'), glyph('L5'), shimmer('glyph', 160, { tint: '#fff6c8' }), spark('spark', 0, -84, { tint: '#fff0a0' })],
  clips: {
    land: { dur: 0.38, build: [['squashLand', { dur: 0.36, amount: 0.12, stretch: 0.06, rebound: 0.6 }]] },
    idle: { dur: 4, loop: true, build: [['shimmerSweep', { part: 'shine', at: 1.2, dur: 0.8, peak: 0.45 }]], tracks: { $root: { sy: [[0, 1], [2, 1.015], [4, 1]] } } },
    win: { dur: 1.3,
      tracks: { $root: {
        y: [[0, 0], [0.16, 5, 'quadOut'], [0.42, -24, BEZ], [0.96, -22], [1.12, 0, 'quadIn']],
        sy: [[0, 1], [0.16, 0.88, 'quadOut'], [0.34, 1.08], [0.5, 1], [1.1, 1], [1.16, 0.92], [1.3, 1]],
        sx: { layers: [[[0, 1], [0.16, 1.08, 'quadOut'], [0.34, 0.96], [0.5, 1], [1.1, 1], [1.16, 1.06], [1.3, 1]], turnY(0.42, 0.58)] } },
        aura: { alpha: [[0.4, 0], [0.6, 0.6], [1.0, 0.4], [1.24, 0]] },
        echo: echoTr(1.0, 0.28, 0.5, 1.3) },
      build: [['glint', { part: 'spark', at: 1.0, dur: 0.3, scale: 1.5, spin: 120 }], ['shimmerSweep', { part: 'shine', at: 0.98, dur: 0.3, peak: 0.95 }]],
      events: [[0.05, 'sfx', 'line_win'], [1.0, 'fx', 'isilti', { part: 'spark', adet: 6, renk: '#ffe27a' }]] },
    dim: DIM, pop: POP(1.24),
  } };

// ===================================================================== H4 grapes (violet): squeezed three times, juice sparkles drip
D.H4 = { name: 'H4', size: [200, 200], base: [0, foot('H4')],
  parts: [echo('H4'), glyph('H4'), shimmer('glyph', 172, { tint: '#f0d8ff', rot: 30 }), spark('drop1', -30, -10, { tint: '#d8a0ff', size: [60, 60] }), spark('drop2', 34, 10, { tint: '#e8c0ff', size: [50, 50] })],
  clips: {
    land: { dur: 0.46, tracks: { $root: { sy: [[0, 1.04], [0.08, 0.86, 'out'], [0.18, 1.07], [0.3, 0.97], [0.46, 1]], sx: [[0, 0.98], [0.08, 1.1, 'out'], [0.18, 0.95], [0.3, 1.02], [0.46, 1]] } } },
    idle: { dur: 3.2, loop: true, tracks: { $root: { sx: [[0, 1], [1.6, 1.02], [3.2, 1]], sy: [[0, 1], [1.6, 0.985], [3.2, 1]] } } },
    win: { dur: 1.36,
      tracks: { $root: {
        sx: [[0, 1], [0.18, 1.12, 'quadOut'], [0.3, 0.86, BEZ], [0.42, 1.16], [0.54, 0.88], [0.66, 1.14], [0.8, 0.94], [0.96, 1.04], [1.14, 0.99], [1.36, 1]],
        sy: [[0, 1], [0.18, 0.9, 'quadOut'], [0.3, 1.14, BEZ], [0.42, 0.86], [0.54, 1.12], [0.66, 0.88], [0.8, 1.05], [0.96, 0.97], [1.14, 1.01], [1.36, 1]] },
        echo: echoTr(0.3, 0.5, 0.5, 1.35) },
      build: [['puff', { part: 'drop1', at: 0.32, dur: 0.6, rise: -30, drift: -10 }], ['puff', { part: 'drop2', at: 0.48, dur: 0.6, rise: -26, drift: 12 }], ['shimmerSweep', { part: 'shine', at: 0.7, dur: 0.4, peak: 0.8 }]],
      events: [[0.05, 'sfx', 'sym_grapes'], [0.32, 'fx', 'damla', { part: 'drop1', adet: 6, renk: '#c070ff' }], [0.56, 'fx', 'damla', { part: 'drop2', adet: 5, renk: '#d890ff' }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ===================================================================== H3 mirror (silver): leans up, catches the light, flashes it out
D.H3 = { name: 'H3', size: [200, 200], base: [0, foot('H3')],
  parts: [glow('flash', -6, -40, 230, '#e8faff'), echo('H3'), glyph('H3'), shimmer('glyph', 172, { tint: '#ffffff', rot: -35, size: [60, 280] }), spark('spark', -14, -70, { tint: '#ffffff', size: [110, 110] })],
  clips: {
    land: { dur: 0.36, build: [['squashLand', { dur: 0.34, amount: 0.09, stretch: 0.05, rebound: 0.4 }], ['glint', { part: 'spark', at: 0.08, dur: 0.24, scale: 0.7, spin: 30 }]] },
    idle: { dur: 4.4, loop: true, build: [['shimmerSweep', { part: 'shine', at: 1.6, dur: 0.6, peak: 0.6 }]], tracks: { $root: { sy: [[0, 1], [2.2, 1.012], [4.4, 1]] } } },
    win: { dur: 1.2,
      tracks: { $root: {
        sy: [[0, 1], [0.2, 0.9, 'quadOut'], [0.42, 1.12, BEZ], [0.7, 1.1], [0.86, 0.96], [1.0, 1.02], [1.2, 1]],
        sx: [[0, 1], [0.2, 1.06, 'quadOut'], [0.42, 0.62, BEZ], [0.52, 1.04], [0.7, 0.96], [0.86, 1.02], [1.2, 1]],
        y: [[0.2, 0], [0.42, -12, 'out'], [0.7, -10], [0.9, 0, 'quadIn']] },
        flash: { alpha: [[0.5, 0], [0.56, 0.9, 'out'], [0.9, 0]], sx: [[0.5, 0.6], [0.9, 1.4, 'out']], sy: [[0.5, 0.6], [0.9, 1.4, 'out']] },
        echo: echoTr(0.52, 0.34, 0.6, 1.3) },
      build: [['shimmerSweep', { part: 'shine', at: 0.44, dur: 0.3, peak: 1 }], ['glint', { part: 'spark', at: 0.52, dur: 0.4, scale: 1.7, spin: 140 }]],
      events: [[0.05, 'sfx', 'sym_mirror'], [0.54, 'fx', 'isilti', { part: 'spark', adet: 8, renk: '#e8fbff' }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ===================================================================== H2 lyre (gold): pulled back like a string, strummed, vibrates, notes rise
const titre = (at, dur, amp, n) => { const k = [[at, 1]]; for (let i = 1; i <= n; i++) k.push([r3(at + dur * i / n), r3(1 + (i % 2 ? amp : -amp) * (1 - i / n)), 'sine']); k.push([r3(at + dur + 0.04), 1]); return k; };
D.H2 = { name: 'H2', size: [200, 200], base: [0, foot('H2')],
  parts: [echo('H2'), glyph('H2'), shimmer('glyph', 172, { tint: '#fff2c0', rot: 0, size: [24, 220] }), spark('n1', -40, -60, { tint: '#ffe080', size: [56, 56] }), spark('n2', 36, -80, { tint: '#fff0b0', size: [46, 46] })],
  clips: {
    land: { dur: 0.44, build: [['squashLand', { dur: 0.38, amount: 0.11, stretch: 0.05, rebound: 0.4 }]], tracks: { $root: { sx: titre(0.12, 0.26, 0.025, 6) } } },
    idle: { dur: 3.9, loop: true, tracks: { $root: { sx: [[0, 1], [2.6, 1], [2.66, 1.02], [2.72, 0.985], [2.78, 1.01], [2.86, 1], [3.9, 1]] } }, build: [['shimmerSweep', { part: 'shine', at: 2.6, dur: 0.5, peak: 0.5 }]] },
    win: { dur: 1.3,
      tracks: { $root: {
        sx: { layers: [[[0, 1], [0.22, 1.12, 'quadOut'], [0.3, 0.92, 'out'], [0.4, 1]], titre(0.3, 0.86, 0.06, 18)] },
        sy: [[0, 1], [0.22, 0.92, 'quadOut'], [0.3, 1.08, 'out'], [0.5, 0.98], [0.8, 1.02], [1.3, 1]],
        y: [[0.22, 0], [0.36, -8, 'out'], [0.6, 0, 'quadIn']] },
        shine: { x: [[0.3, -60], [0.62, 60]], alpha: [[0.3, 0], [0.34, 0.9], [0.58, 0.9], [0.66, 0]] },
        echo: echoTr(0.3, 0.44, 0.5, 1.3) },
      build: [['puff', { part: 'n1', at: 0.34, dur: 0.8, rise: 60, drift: -16 }], ['puff', { part: 'n2', at: 0.5, dur: 0.76, rise: 56, drift: 14 }]],
      events: [[0.28, 'sfx', 'sym_lyre'], [0.36, 'fx', 'nota', { part: 'n1', adet: 4, renk: '#ffd870' }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ===================================================================== H1 helmet (red crest): ducks, the crest swishes back and forth, it rises proud
(() => {
  const P = SY.parts.helmet, body = kutu(P.body), crest = kutu(P.crest);
  D.H1 = { name: 'H1', size: [200, 200], base: [0, r1(body.pt[1])],
    parts: [glow('aura', 0, -10, 200, '#ff8a5a'), aux('echo', P.body.tex.replace('.webp', ''), body.size, { pivot: body.pivot, x: r1(body.pt[0]), y: r1(body.pt[1]), z: 1, blend: 'add', tint: '#ff7a4a' }),
      { name: 'body', tex: 'sym/helmet_body', size: body.size, pivot: body.pivot, x: r1(body.pt[0]), y: r1(body.pt[1]), z: 2 },
      { name: 'crest', parent: 'body', tex: 'sym/helmet_crest', size: crest.size, pivot: crest.pivot, x: r1(crest.pt[0] - body.pt[0]), y: r1(crest.pt[1] - body.pt[1]), z: 3, arc: [-24, 24], spring: { stiffness: 120, damping: 8, gain: 1, rotGain: 0.9, max: 20 } },
      shimmer('body', 135, { tint: '#ffe8d0' }), spark('spark', 30, -60, { tint: '#ffd0a0' })],
    clips: {
      land: { dur: 0.42, build: [['squashLand', { dur: 0.4, amount: 0.12, stretch: 0.04, rebound: 0.35 }], ['partSwing', { part: 'crest', at: 0.04, dur: 0.38, angle: 8, swings: 2, decay: 0.5 }]] },
      idle: { dur: 3.6, loop: true, tracks: { crest: { rot: [[0, 0], [1.2, 3], [2.4, -2], [3.6, 0]] } } },
      win: { dur: 1.34,
        tracks: { $root: {
          sy: [[0, 1], [0.2, 0.86, 'quadOut'], [0.42, 1.1, BEZ], [0.7, 1.04], [0.9, 0.97], [1.1, 1.01], [1.34, 1]],
          sx: [[0, 1], [0.2, 1.08, 'quadOut'], [0.42, 0.95, BEZ], [0.7, 0.98], [0.9, 1.02], [1.34, 1]],
          y: [[0.2, 0], [0.44, -16, 'out'], [0.8, -12], [1.0, 0, 'quadIn']] },
          crest: { rot: [[0, 0], [0.2, 10, 'quadOut'], [0.4, -22, BEZ], [0.58, 18], [0.76, -12], [0.94, 7], [1.1, -3], [1.34, 0]] },
          aura: { alpha: [[0.4, 0], [0.56, 0.55], [1.0, 0]] },
          echo: echoTr(0.42, 0.4, 0.5, 1.3) },
        build: [['glint', { part: 'spark', at: 0.5, dur: 0.32, scale: 1.3, spin: 80 }], ['shimmerSweep', { part: 'shine', at: 0.46, dur: 0.36, peak: 0.85 }]],
        events: [[0.18, 'sfx', 'sym_helmet'], [0.46, 'fx', 'isilti', { part: 'spark', adet: 5, renk: '#ffb080' }]] },
      dim: DIM, pop: POP(1.18),
    } };
})();

// ===================================================================== W wild (emerald snake): coils back, strikes, hisses, settles
(() => {
  const P = SY.parts.wild, body = kutu(P.body), head = kutu(P.head);
  D.W = { name: 'W', size: [200, 200], base: [0, r1(body.pt[1])],
    parts: [glow('aura', 0, -10, 220, '#4af0a0'), aux('echo', 'sym/wild', glyph('W').size, { pivot: [0.5, 1], x: glyph('W').x, y: glyph('W').y, z: 1, blend: 'add', tint: '#4af0a0' }),
      { name: 'body', tex: 'sym/wild_body', size: body.size, pivot: body.pivot, x: r1(body.pt[0]), y: r1(body.pt[1]), z: 2 },
      { name: 'head', parent: 'body', tex: 'sym/wild_head', size: head.size, pivot: head.pivot, x: r1(head.pt[0] - body.pt[0]), y: r1(head.pt[1] - body.pt[1]), z: 3, arc: [-22, 26] },
      shimmer('body', 148, { tint: '#d0ffe8' }), spark('spark', 10, -86, { tint: '#b0ffd8' })],
    clips: {
      land: { dur: 0.44, build: [['squashLand', { dur: 0.42, amount: 0.12, stretch: 0.05, rebound: 0.4 }]], tracks: { head: { rot: [[0.04, 0], [0.14, -8, 'out'], [0.28, 5], [0.44, 0]] } } },
      idle: { dur: 3.2, loop: true, tracks: { head: { rot: [[0, 0], [0.8, 4], [1.6, 0], [2.4, -3], [3.2, 0]], y: [[0, 0], [1.6, -2], [3.2, 0]] } } },
      anticipate: { dur: 0.6, loop: true, tracks: { head: { rot: [[0, -6], [0.15, 4], [0.3, -6], [0.45, 4], [0.6, -6]] }, $root: { sy: [[0, 1.03], [0.3, 1.0], [0.6, 1.03]] }, aura: { alpha: [[0, 0.35], [0.3, 0.55], [0.6, 0.35]] } } },
      win: { dur: 1.28,
        tracks: { $root: {
          sy: [[0, 1], [0.22, 0.88, 'quadOut'], [0.4, 1.12, BEZ], [0.62, 1.04], [0.84, 0.97], [1.04, 1.01], [1.28, 1]],
          sx: [[0, 1], [0.22, 1.06, 'quadOut'], [0.4, 0.94, BEZ], [0.62, 0.98], [0.84, 1.02], [1.28, 1]] },
          head: { rot: [[0, 0], [0.22, -18, 'quadOut'], [0.38, 22, BEZ], [0.5, 16], [0.66, 20], [0.82, -6], [1.0, 3], [1.28, 0]], y: [[0, 0], [0.22, 8, 'quadOut'], [0.38, -14, BEZ], [0.66, -10], [0.9, 0]] },
          aura: { alpha: [[0.36, 0], [0.44, 0.7, 'out'], [1.0, 0]] },
          echo: echoTr(0.38, 0.4, 0.55, 1.35) },
        build: [['glint', { part: 'spark', at: 0.4, dur: 0.3, scale: 1.5, spin: 100 }], ['shimmerSweep', { part: 'shine', at: 0.5, dur: 0.36, peak: 0.85 }]],
        events: [[0.2, 'sfx', 'sym_wild'], [0.4, 'fx', 'halka', { part: 'spark', renk: '#4af0a0' }], [0.42, 'fx', 'isilti', { part: 'spark', adet: 6, renk: '#7affc0' }]] },
      dim: DIM, pop: POP(1.2),
    } };
})();

// ===================================================================== S bonus (violet eye medallion): the eye looks left, right, opens wide and glows
(() => {
  const P = SY.parts.bonus, body = kutu(P.body), eye = kutu(P.eye);
  D.S = { name: 'S', size: [200, 200], base: [0, r1(body.pt[1] + body.size[1] / 2)],
    parts: [glow('aura', 0, 0, 230, '#c28cff'), aux('echo', 'sym/bonus', body.size, { pivot: body.pivot, x: r1(body.pt[0]), y: r1(body.pt[1]), z: 1, blend: 'add', tint: '#c28cff' }),
      { name: 'body', tex: 'sym/bonus_body', size: body.size, pivot: body.pivot, x: r1(body.pt[0]), y: r1(body.pt[1]), z: 2 },
      { name: 'eye', parent: 'body', tex: 'sym/bonus_eye', size: eye.size, pivot: eye.pivot, x: r1(eye.pt[0] - body.pt[0]), y: r1(eye.pt[1] - body.pt[1]), z: 3 },
      glow('eyeGlow', r1(eye.pt[0]), r1(eye.pt[1]), 120, '#e0b0ff', { z: 4 }),
      shimmer('body', 164, { tint: '#f0e0ff', y: 0 })],
    clips: {
      land: { dur: 0.44, build: [['squashLand', { dur: 0.42, amount: 0.13, stretch: 0.05, rebound: 0.45 }]], tracks: { eye: { sy: [[0.04, 1], [0.1, 0.15, 'out'], [0.24, 1, 'out']] }, aura: { alpha: [[0, 0.6], [0.44, 0]] } }, events: [[0, 'fx', 'halka', { part: 'eyeGlow', renk: '#c28cff' }]] },
      idle: { dur: 3.6, loop: true, tracks: { eye: { x: [[0, 0], [0.8, 0], [1.0, -4], [1.6, -4], [1.8, 4], [2.4, 4], [2.6, 0], [3.6, 0]], sy: [[0, 1], [3.0, 1], [3.06, 0.15], [3.2, 1], [3.6, 1]] } } },
      anticipate: { dur: 0.56, loop: true, tracks: { eyeGlow: { alpha: [[0, 0.4], [0.28, 0.9], [0.56, 0.4]] }, $root: { sx: [[0, 1.04], [0.28, 1.0], [0.56, 1.04]], sy: [[0, 1.04], [0.28, 1.0], [0.56, 1.04]] }, eye: { x: [[0, -2], [0.14, 2], [0.28, -2], [0.42, 2], [0.56, -2]] } } },
      win: { dur: 1.36,
        tracks: { $root: {
          sy: [[0, 1], [0.2, 0.9, 'quadOut'], [0.44, 1.12, BEZ], [0.7, 1.06], [0.92, 0.97], [1.12, 1.01], [1.36, 1]],
          sx: [[0, 1], [0.2, 0.92, 'quadOut'], [0.44, 1.12, BEZ], [0.7, 1.06], [0.92, 0.97], [1.12, 1.01], [1.36, 1]] },
          eye: { x: [[0, 0], [0.2, -5], [0.34, 5], [0.46, 0]], sy: [[0.44, 1], [0.5, 0.1], [0.6, 1.15, 'out'], [0.9, 1.05], [1.2, 1]], sx: [[0.5, 1], [0.6, 1.12, 'out'], [1.2, 1]] },
          eyeGlow: { alpha: [[0.5, 0], [0.62, 1, 'out'], [1.1, 0.2], [1.36, 0]], sx: [[0.5, 0.6], [0.8, 1.5, 'out']], sy: [[0.5, 0.6], [0.8, 1.5, 'out']] },
          aura: { alpha: [[0.5, 0], [0.64, 0.7], [1.2, 0]] },
          echo: echoTr(0.6, 0.4, 0.6, 1.3) },
        build: [['shimmerSweep', { part: 'shine', at: 0.62, dur: 0.4, peak: 0.9 }]],
        events: [[0.4, 'sfx', 'gaze'], [0.6, 'fx', 'halka', { part: 'eyeGlow', renk: '#c28cff' }], [0.62, 'fx', 'isilti', { part: 'eyeGlow', adet: 7, renk: '#e0b8ff' }]] },
      dim: DIM, pop: POP(1.2),
    } };
})();

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.json')) fs.unlinkSync(path.join(OUT, f));
for (const [id, d] of Object.entries(D)) fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify(d, null, 1));
console.log('wrote ' + Object.keys(D).length + ' symbol definitions to ' + OUT);
