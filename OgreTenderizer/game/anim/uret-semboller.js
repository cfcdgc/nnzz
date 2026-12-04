#!/usr/bin/env node
/* Ogre Tenderizer (AW37): writes game/assets/semboller/<id>.json, one kukla.js definition per board symbol.
     node game/anim/uret-semboller.js
   Art: game/assets/art/sym/*.webp, 256 px canvas = one cell (art/tools/build.py). Units: the 256 canvas, origin = cell centre,
   +y down, seconds, degrees. Every win = anticipation -> action -> settle, and each symbol tells its own story (TASARIM.md):
     10 / J / Q / K / A  enamel shop letters on their S-hooks: a coin turn, a hop, a jelly, a stamp, a stretch in a light column
     H4 smoke keg        squats, rocks, and a fat smoke puff bursts out of its bung and rolls up
     H3 smoked goose     bounces on its belly, the honey glaze flashes along its back, warm glow
     H2 sausage coil     springs like a coil: squashed flat, boings up tall, wobbles out
     H1 ham              lifts and turns, slams down with a meaty thump, golden sparkles and a ring
     W  cleaver block    (WILD) the cleaver CHOPS: the block jolts, a bright cut flashes across, sparks, a shake
     S  brass weight     (BONUS) heavy: a short lift, then a THUD that squashes it, a dust ring and a brass shine
   Events: sfx = the game pack's names (game/assets/ses), fx = stage hooks (sahne-oyun.js fx()). */
'use strict';
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'assets', 'semboller');
const BEZ = [0.32, 0, 0.25, 1.35];
const D = {};
const r3 = v => +(+v).toFixed(3);
// the canvas y of each painting's feet (alpha box bottom, art/out/layout.json)
const FOOT = { L1: 239, L2: 239, L3: 239, L4: 239, L5: 239, H1: 232, H2: 219, H3: 224, H4: 239, W: 230, S: 237 };
const base = id => [0, FOOT[id] - 128];
const glyph = (id, o) => Object.assign({ name: 'glyph', tex: 'sym/' + id, size: [256, 256], pivot: [0.5, r3(FOOT[id] / 256)], x: 0, y: FOOT[id] - 128, z: 2 }, o || {});
const aux = (name, tex, size, o) => Object.assign({ name, tex, size, aux: true, hide: true }, o || {});
const shimmer = (id, o) => Object.assign({ name: 'shine', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -(FOOT[id] - 128), rot: 22, size: [54, 320], z: 6 }, o || {});
const echo = (id, tint, o) => aux('echo', 'sym/' + id, [256, 256], Object.assign({ x: 0, y: 0, z: 1, blend: 'add', tint }, o || {}));
const glow = (tint, s, o) => aux('glow', 'fx/glow', [s, s], Object.assign({ x: 0, y: -6, z: 0, blend: 'add', tint }, o || {}));
const echoTr = (at, dur, peak, grow) => ({ alpha: [[at, 0], [r3(at + 0.04), peak, 'out'], [r3(at + dur), 0]], sx: [[at, 1], [r3(at + dur), grow, 'out']], sy: [[at, 1], [r3(at + dur), grow, 'out']] });
const glowIn = (at, peak, end, s0, s1) => ({ alpha: [[at, 0], [r3(at + 0.16), peak, 'out'], [end, 0]], sx: [[at, s0], [r3(at + 0.2), s1, 'out'], [end, s0]], sy: [[at, s0], [r3(at + 0.2), s1, 'out'], [end, s0]] });
const spinY = (at, dur, turns) => { const k = [], n = 16 * turns; for (let i = 0; i <= n; i++) k.push([r3(at + dur * i / n), r3(Math.max(0.08, Math.abs(Math.cos(2 * Math.PI * i / 16)))), 'sine']); k[0] = [at, 1]; return k; };
const DIM = { dur: 0.2, build: [['dim', { dur: 0.18, tint: '#55606e', scale: 0.96 }]] };
const POP = (swell, dur) => ({ dur: dur || 0.34, build: [['pop', { dur: dur || 0.32, swell: swell || 1.22 }]] });
// the letters hang on S-hooks: in idle each swings a little on its hook now and then (rot about the foot reads as a sway)
const sway = (at, a) => ({ rot: [[0, 0], [at, 0], [r3(at + 0.25), a, 'sine'], [r3(at + 0.55), -a * 0.6, 'sine'], [r3(at + 0.85), a * 0.25, 'sine'], [r3(at + 1.1), 0, 'sine']] });

// ================================================================= L1 "10" (royal blue): double squash like a sprung sign, then turns once like a coin
D.L1 = { name: 'L1', size: [256, 256], base: base('L1'),
  parts: [glow('#4aa8ff', 200), echo('L1', '#3a8cff'), glyph('L1'), shimmer('L1', { tint: '#d8ecff' }), aux('spark', 'fx/spark', [80, 80], { x: 58, y: -60, z: 7, blend: 'add', tint: '#bfe2ff' })],
  clips: {
    land: { dur: 0.42, tracks: { $root: { sx: [[0, 0.9], [0.06, 1.15, 'out'], [0.14, 0.95], [0.22, 1.05], [0.3, 0.985], [0.42, 1]], sy: [[0, 1.1], [0.06, 0.87, 'out'], [0.14, 1.05], [0.22, 0.96], [0.3, 1.015], [0.42, 1]] } } },
    idle: { dur: 4.2, loop: true, build: [['shimmerSweep', { part: 'shine', at: 2.6, dur: 0.9, peak: 0.5 }]], tracks: { $root: sway(1.2, 2.2) } },
    win: { dur: 1.3,
      tracks: { $root: {
        sx: { layers: [[[0, 1], [0.1, 1.2, 'quadIn'], [0.18, 0.94, 'out'], [0.28, 1.22, 'quadIn'], [0.36, 0.92, 'out'], [0.48, 1.08, 'out'], [0.86, 1], [0.92, 1.2, 'quadIn'], [1.02, 0.96, 'out'], [1.14, 1.02], [1.28, 1]], spinY(0.5, 0.36, 1)] },
        sy: [[0, 1], [0.1, 0.8, 'quadIn'], [0.18, 1.04, 'out'], [0.28, 0.78, 'quadIn'], [0.36, 1.12, 'out'], [0.48, 1.12, 'out'], [0.7, 1.0], [0.86, 1.03], [0.92, 0.8, 'quadIn'], [1.02, 1.06, 'out'], [1.14, 0.98], [1.28, 1]],
        y: [[0.36, 0], [0.48, -14, 'out'], [0.66, -44, 'quadOut'], [0.86, 0, 'quadIn'], [0.96, -6, 'quadOut'], [1.04, 0, 'quadIn']] },
        glow: glowIn(0.5, 0.8, 1.2, 0.7, 1.3), echo: echoTr(0.88, 0.4, 0.6, 1.5) },
      build: [['shimmerSweep', { part: 'shine', at: 0.9, dur: 0.38, peak: 0.95 }], ['glint', { part: 'spark', at: 0.64, dur: 0.32, scale: 1.4, spin: 80 }]],
      events: [[0.1, 'sfx', 'sym_low'], [0.66, 'fx', 'isilti', { part: 'spark', adet: 6, renk: '#8fc8ff' }], [0.88, 'fx', 'halka', { part: 'echo', renk: '#3a8cff' }]] },
    dim: DIM, pop: POP(1.24),
  } };

// ================================================================= L2 "J" (lime): coils deep, pogos up high with a lean, bounces twice
D.L2 = { name: 'L2', size: [256, 256], base: base('L2'),
  parts: [aux('ring', 'fx/glow', [190, 70], { x: 0, y: 108, z: 0, blend: 'add', tint: '#8cff5a' }), echo('L2', '#5ee040'), glyph('L2'), shimmer('L2', { tint: '#e8ffd0', rot: -18 })],
  clips: {
    land: { dur: 0.44, tracks: { $root: { sy: [[0, 1.06], [0.07, 0.84, 'out'], [0.16, 1.1], [0.28, 0.97], [0.44, 1]], sx: [[0, 0.96], [0.07, 1.1, 'out'], [0.16, 0.94], [0.28, 1.02], [0.44, 1]], y: [[0.1, 0], [0.2, -12, 'quadOut'], [0.32, 0, 'quadIn']] } } },
    idle: { dur: 3.6, loop: true, tracks: { $root: Object.assign({ y: [[0, 0], [2.2, 0], [2.45, -6, 'quadOut'], [2.7, 0, 'quadIn'], [3.6, 0]] }, sway(0.6, -2)) } },
    win: { dur: 1.2,
      build: [['hop', { at: 0, dur: 0.8, height: 52, squash: 0.2, anticip: 0.3, land: 0.26 }], ['hop', { at: 0.82, dur: 0.34, height: 12, squash: 0.1, anticip: 0.1, land: 0.3 }],
        ['shimmerSweep', { part: 'shine', at: 0.28, dur: 0.42, peak: 0.95 }]],
      tracks: { $root: { rot: [[0.2, 0], [0.36, -2.6, 'out'], [0.5, 2.4, 'inOut'], [0.62, 0, 'inOut']] },
        ring: { alpha: [[0.56, 0], [0.6, 0.95, 'out'], [0.95, 0]], sx: [[0.56, 0.3], [0.95, 1.6, 'out']], sy: [[0.56, 0.3], [0.95, 1.3, 'out']] }, echo: echoTr(0.3, 0.42, 0.55, 1.45) },
      events: [[0.28, 'sfx', 'sym_low'], [0.6, 'fx', 'halka', { part: 'ring', renk: '#7ae050' }], [0.32, 'fx', 'isilti', { part: 'echo', adet: 5, renk: '#aaff7a' }]] },
    dim: DIM, pop: POP(1.2, 0.3),
  } };

// ================================================================= L3 "Q" (violet): a jelly ring, squashed it bursts light from its hole and wobbles
D.L3 = { name: 'L3', size: [256, 256], base: base('L3'),
  parts: [glow('#c070ff', 130, { name: 'core', x: -4, y: -2 }), echo('L3', '#b050ff'), glyph('L3'), shimmer('L3', { tint: '#f0d8ff', rot: 34, size: [48, 320] }), aux('flare', 'fx/spark', [130, 130], { x: -4, y: -2, z: 7, blend: 'add', tint: '#f0d0ff' })],
  clips: {
    land: { dur: 0.46, build: [['jiggle', { at: 0.03, dur: 0.42, amount: 0.1, waves: 2 }]] },
    idle: { dur: 4.4, loop: true, tracks: { core: { alpha: [[0, 0.12], [1.1, 0.35], [2.2, 0.12], [3.3, 0.35], [4.4, 0.12]] }, $root: sway(2.8, 1.8) } },
    win: { dur: 1.3,
      tracks: { $root: { sx: { layers: [[[0, 1], [0.18, 1.18, 'sine'], [0.36, 0.82, BEZ], [0.42, 0.84]], [[0.42, 1], [0.62, 1 / 0.84, 'sine']]] },
                         sy: { layers: [[[0, 1], [0.18, 0.8, 'sine'], [0.36, 1.3, BEZ], [0.42, 1.28]], [[0.42, 1], [0.62, 1 / 1.28, 'sine']]] },
                         y: [[0.18, 0], [0.36, -22, 'out'], [0.56, 0, 'quadIn'], [0.64, -5, 'quadOut'], [0.72, 0, 'quadIn']] },
        core: { alpha: [[0.14, 0], [0.36, 1, 'out'], [0.7, 0.6], [1.18, 0]], sx: [[0.14, 0.5], [0.36, 1.6, 'out'], [1.18, 0.8]], sy: [[0.14, 0.5], [0.36, 1.6, 'out'], [1.18, 0.8]] }, echo: echoTr(0.34, 0.5, 0.6, 1.5) },
      build: [['jiggle', { at: 0.56, dur: 0.7, amount: 0.16, waves: 3 }], ['glint', { part: 'flare', at: 0.3, dur: 0.46, scale: 1.8, spin: 50 }], ['shimmerSweep', { part: 'shine', at: 0.6, dur: 0.4, peak: 0.85, dir: -1 }]],
      events: [[0.3, 'sfx', 'sym_low'], [0.36, 'fx', 'isilti', { part: 'core', adet: 8, renk: '#c070ff' }]] },
    dim: DIM, pop: POP(1.26),
  } };

// ================================================================= L4 "K" (tangerine): stamps twice, a small one then a big one: a shake, crumbs, a ring
D.L4 = { name: 'L4', size: [256, 256], base: base('L4'),
  parts: [echo('L4', '#ff7a20'), glyph('L4'), shimmer('L4', { tint: '#ffe8d0', rot: -26, size: [40, 320] }), aux('spark', 'fx/spark', [80, 80], { x: 60, y: -150, z: 7, blend: 'add', tint: '#ffd0a0' })],
  clips: {
    land: { dur: 0.36, build: [['squashLand', { dur: 0.34, amount: 0.1, rebound: 0.3, stretch: 0.03 }]] },
    idle: { dur: 5, loop: true, build: [['shimmerSweep', { part: 'shine', at: 3.3, dur: 0.8, peak: 0.45 }]], tracks: { $root: sway(1.6, -2.4) } },
    win: { dur: 1.16,
      tracks: { $root: { y: [[0, 0], [0.12, 4, 'sine'], [0.3, -22, 'out'], [0.4, 0, 'quadIn'], [0.5, 0], [0.66, -30, 'out'], [0.78, 0, 'quadIn'], [0.85, -5, 'quadOut'], [0.92, 0, 'quadIn']],
        sy: [[0, 1], [0.12, 0.9], [0.3, 1.1, 'out'], [0.4, 1.0], [0.44, 0.84, 'out'], [0.5, 0.96], [0.66, 1.12, 'out'], [0.78, 1.0], [0.82, 0.78, 'out'], [0.9, 1.06, 'out'], [1.0, 0.98], [1.1, 1]],
        sx: [[0, 1], [0.12, 1.06], [0.3, 0.93, 'out'], [0.4, 1.0], [0.44, 1.12, 'out'], [0.5, 1.03], [0.66, 0.92, 'out'], [0.78, 1.0], [0.82, 1.2, 'out'], [0.9, 0.96, 'out'], [1.0, 1.015], [1.1, 1]],
        rot: [[0.12, 0], [0.3, 2.2, 'out'], [0.4, 0, 'quadIn'], [0.66, -2.6, 'out'], [0.78, 0, 'quadIn']] }, echo: echoTr(0.78, 0.34, 0.7, 1.55) },
      build: [['glint', { part: 'spark', at: 0.62, dur: 0.3, scale: 1.3, spin: -70 }], ['shimmerSweep', { part: 'shine', at: 0.8, dur: 0.3, peak: 0.9 }]],
      events: [[0.4, 'sfx', 'sym_low'], [0.4, 'fx', 'toz', { part: 'glyph', adet: 3 }], [0.78, 'fx', 'toz', { part: 'glyph', adet: 5 }], [0.78, 'fx', 'sarsinti', { guc: 2.2 }], [0.79, 'fx', 'halka', { part: 'echo', renk: '#ff8a30' }]] },
    dim: DIM, pop: POP(1.18, 0.3),
  } };

// ================================================================= L5 "A" (mustard): grows tall in a column of light, a star at its peak, drops back
D.L5 = { name: 'L5', size: [256, 256], base: base('L5'),
  parts: [aux('column', 'fx/beam', [120, 300], { x: 0, y: -170, z: 0, blend: 'add', tint: '#ffe07a' }), echo('L5', '#ffc020'), glyph('L5'), shimmer('L5', { tint: '#fff2b8' }),
    aux('star', 'fx/spark', [100, 100], { x: 0, y: -170, z: 7, blend: 'add', tint: '#fff0a0' })],
  clips: {
    land: { dur: 0.42, tracks: { $root: { sy: [[0, 1.12], [0.08, 0.9, 'out'], [0.2, 1.08], [0.3, 0.98], [0.42, 1]], sx: [[0, 0.92], [0.08, 1.08, 'out'], [0.2, 0.95], [0.3, 1.01], [0.42, 1]] } } },
    idle: { dur: 3.8, loop: true, tracks: { column: { alpha: [[0, 0], [1.8, 0], [2.4, 0.2], [3.2, 0], [3.8, 0]] }, $root: sway(0.4, 2) }, build: [['shimmerSweep', { part: 'shine', at: 2.2, dur: 0.9, peak: 0.5, dir: -1 }]] },
    win: { dur: 1.36,
      tracks: { $root: { sy: [[0, 1], [0.2, 0.86, 'sine'], [0.48, 1.36, BEZ], [0.7, 1.32], [0.86, 0.9, 'quadIn'], [1.0, 1.04], [1.16, 0.99], [1.3, 1]],
                         sx: [[0, 1], [0.2, 1.1, 'sine'], [0.48, 0.84, BEZ], [0.7, 0.86], [0.86, 1.08, 'quadIn'], [1.0, 0.98], [1.16, 1.005], [1.3, 1]],
                         y: [[0.4, 0], [0.56, -16, 'out'], [0.72, -18], [0.86, 0, 'quadIn']] },
        column: { alpha: [[0.3, 0], [0.5, 0.85, 'out'], [0.8, 0.55], [1.24, 0]], sy: [[0.3, 0.4], [0.5, 1.3, 'out'], [1.24, 1.4]] }, echo: echoTr(0.86, 0.42, 0.55, 1.4) },
      build: [['glint', { part: 'star', at: 0.5, dur: 0.42, scale: 1.7, spin: 90 }], ['shimmerSweep', { part: 'shine', at: 0.42, dur: 0.5, peak: 1, dir: -1 }]],
      events: [[0.4, 'sfx', 'sym_low'], [0.52, 'fx', 'isilti', { part: 'star', adet: 9, renk: '#ffe27a' }]] },
    dim: DIM, pop: POP(1.22),
  } };

// ================================================================= H4 smoke keg (mint): squats and rocks, a fat smoke puff bursts out and rolls up
D.H4 = { name: 'H4', size: [256, 256], base: base('H4'),
  parts: [glow('#7ff0d0', 220), echo('H4', '#5ad8b0'), glyph('H4'), shimmer('H4', { tint: '#e0fff4' }),
    aux('puff', 'fx/smoke_puff', [150, 104], { x: 24, y: -96, z: 5, tint: '#ffffff' }), aux('puff2', 'fx/smoke_puff', [110, 76], { x: -30, y: -120, z: 5, tint: '#f0f4f4' })],
  clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.32, amount: 0.12, rebound: 0.3, stretch: 0.03 }]] },
    idle: { dur: 4.6, loop: true, tracks: { puff2: { alpha: [[0, 0], [2.6, 0], [2.9, 0.5, 'out'], [4.2, 0]], y: [[2.6, -100], [4.2, -150]], sx: [[2.6, 0.4], [4.2, 1.1]], sy: [[2.6, 0.4], [4.2, 1.1]] } } },
    win: { dur: 1.34,
      tracks: { $root: { sy: [[0, 1], [0.18, 0.9, 'sine'], [0.34, 1.15, 'out'], [0.48, 0.95], [0.62, 1.02], [0.8, 1]], sx: [[0, 1], [0.18, 1.06, 'sine'], [0.34, 0.91, 'out'], [0.48, 1.04], [0.62, 0.99], [0.8, 1]],
                         y: [[0, 0], [0.18, 3, 'sine'], [0.34, -22, 'out'], [0.5, 0, 'quadIn'], [0.58, -3, 'quadOut'], [0.66, 0, 'quadIn']],
                         rot: [[0.3, 0], [0.42, -2.6, 'out'], [0.56, 2.2, 'inOut'], [0.7, -1.4, 'inOut'], [0.84, 0.6, 'inOut'], [0.98, 0, 'inOut']] },
        puff: { alpha: [[0.28, 0], [0.34, 1, 'out'], [0.9, 0.85], [1.3, 0]], y: [[0.28, -70], [0.5, -112, 'out'], [1.3, -150]], sx: [[0.28, 0.2], [0.46, 1.15, BEZ], [1.3, 1.35]], sy: [[0.28, 0.2], [0.46, 1.15, BEZ], [1.3, 1.3]] },
        puff2: { alpha: [[0.42, 0], [0.5, 0.9, 'out'], [1.3, 0]], y: [[0.42, -80], [1.3, -160, 'out']], x: [[0.42, -10], [1.3, -40]], sx: [[0.42, 0.2], [0.6, 1.0, 'out'], [1.3, 1.3]], sy: [[0.42, 0.2], [0.6, 1.0, 'out'], [1.3, 1.3]] },
        glow: glowIn(0.3, 0.8, 1.2, 0.7, 1.3), echo: echoTr(0.32, 0.42, 0.55, 1.4) },
      build: [['shimmerSweep', { part: 'shine', at: 0.5, dur: 0.4, peak: 0.8 }]],
      events: [[0.28, 'sfx', 'sym_keg'], [0.36, 'fx', 'toz', { part: 'glyph', adet: 4 }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= H3 smoked goose: bounces on its belly, the honey glaze flashes along its back
D.H3 = { name: 'H3', size: [256, 256], base: base('H3'),
  parts: [glow('#ffb040', 240), echo('H3', '#ff9a20'), glyph('H3'), shimmer('H3', { tint: '#fff0b0', rot: -30, size: [70, 320] }), aux('spark', 'fx/spark', [100, 100], { x: -40, y: -70, z: 7, blend: 'add', tint: '#fff0b0' })],
  clips: {
    land: { dur: 0.44, build: [['squashLand', { dur: 0.36, amount: 0.15, rebound: 0.5, stretch: 0.05 }]] },
    idle: { dur: 4.0, loop: true, build: [['shimmerSweep', { part: 'shine', at: 2.2, dur: 0.8, peak: 0.55, dir: -1 }]], tracks: { glow: { alpha: [[0, 0.06], [2.0, 0.18], [4.0, 0.06]] } } },
    win: { dur: 1.3,
      tracks: { $root: { sy: [[0, 1], [0.18, 0.82, 'sine'], [0.36, 1.12, BEZ], [0.56, 1.04], [0.7, 0.86, 'quadIn'], [0.84, 1.06], [0.98, 0.98], [1.14, 1]],
                         sx: [[0, 1], [0.18, 1.12, 'sine'], [0.36, 0.92, BEZ], [0.56, 0.97], [0.7, 1.1, 'quadIn'], [0.84, 0.96], [0.98, 1.01], [1.14, 1]],
                         y: [[0.2, 0], [0.38, -30, 'out'], [0.56, -26], [0.7, 0, 'quadIn'], [0.8, -8, 'quadOut'], [0.9, 0, 'quadIn']], rot: [[0.2, 0], [0.4, 2.4, 'out'], [0.6, -1.8, 'inOut'], [0.8, 0, 'inOut']] },
        glow: glowIn(0.3, 1, 1.24, 0.8, 1.45), echo: echoTr(0.7, 0.44, 0.6, 1.45) },
      build: [['shimmerSweep', { part: 'shine', at: 0.36, dur: 0.44, peak: 1, dir: -1 }], ['glint', { part: 'spark', at: 0.42, dur: 0.4, scale: 1.5, spin: 70 }]],
      events: [[0.24, 'sfx', 'sym_goose'], [0.42, 'fx', 'isilti', { part: 'spark', adet: 8, renk: '#ffd060' }], [0.7, 'fx', 'halka', { part: 'echo', renk: '#ffb040' }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= H2 sausage coil: springs like a coil: squashed flat, boings up tall, wobbles out
D.H2 = { name: 'H2', size: [256, 256], base: base('H2'),
  parts: [glow('#ff4a3a', 230), echo('H2', '#ff3020'), glyph('H2'), shimmer('H2', { tint: '#ffe0d8', rot: -30 }), aux('spark', 'fx/spark', [90, 90], { x: 50, y: -60, z: 7, blend: 'add', tint: '#ffd0c0' })],
  clips: {
    land: { dur: 0.46, build: [['jiggle', { at: 0.02, dur: 0.44, amount: 0.12, waves: 2 }]] },
    idle: { dur: 4.4, loop: true, tracks: { $root: { sx: [[0, 1], [2.6, 1], [2.75, 1.03], [2.9, 0.985], [3.05, 1.01], [3.25, 1], [4.4, 1]], sy: [[0, 1], [2.6, 1], [2.75, 0.975], [2.9, 1.015], [3.05, 0.995], [3.25, 1], [4.4, 1]] } } },
    win: { dur: 1.3,
      tracks: { $root: { sy: [[0, 1], [0.22, 0.7, 'sine'], [0.44, 1.28, BEZ], [0.52, 1.22], [0.6, 0.86, 'quadIn'], [0.7, 1.12], [0.8, 0.94], [0.92, 1.04], [1.06, 1]],
                         sx: [[0, 1], [0.22, 1.24, 'sine'], [0.44, 0.84, BEZ], [0.52, 0.88], [0.6, 1.14, 'quadIn'], [0.7, 0.92], [0.8, 1.05], [0.92, 0.98], [1.06, 1]],
                         y: [[0.22, 0], [0.44, -26, 'out'], [0.52, -28], [0.6, 0, 'quadIn']] },
        glow: glowIn(0.36, 0.85, 1.2, 0.8, 1.35), echo: echoTr(0.38, 0.44, 0.6, 1.45) },
      build: [['jiggle', { at: 0.62, dur: 0.6, amount: 0.08, waves: 4 }], ['glint', { part: 'spark', at: 0.4, dur: 0.34, scale: 1.3, spin: -60 }], ['shimmerSweep', { part: 'shine', at: 0.5, dur: 0.4, peak: 0.8 }]],
      events: [[0.22, 'sfx', 'sym_sausage'], [0.4, 'fx', 'isilti', { part: 'spark', adet: 6, renk: '#ff8a70' }], [0.6, 'fx', 'toz', { part: 'glyph', adet: 4 }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= H1 ham (the top symbol): lifts and turns, slams down with a meaty thump, golden sparkles
D.H1 = { name: 'H1', size: [256, 256], base: base('H1'),
  parts: [glow('#ffd070', 250), echo('H1', '#ffb0a0'), glyph('H1'), shimmer('H1', { tint: '#fff4e0', size: [60, 330] }), aux('spark', 'fx/spark', [110, 110], { x: 0, y: -80, z: 7, blend: 'add', tint: '#fff0c0' })],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.32, amount: 0.12, rebound: 0.35, stretch: 0.04 }]] },
    idle: { dur: 4.0, loop: true, build: [['shimmerSweep', { part: 'shine', at: 2.4, dur: 0.7, peak: 0.6 }]], tracks: { glow: { alpha: [[0, 0.05], [2.0, 0.16], [4.0, 0.05]] } } },
    win: { dur: 1.36,
      tracks: { $root: { y: [[0, 0], [0.18, 6, 'sine'], [0.46, -46, BEZ], [0.7, -42], [0.84, 0, 'quadIn'], [0.92, -8, 'quadOut'], [1.0, 0, 'quadIn']],
                         sx: [[0, 1], [0.18, 1.1, 'sine'], [0.46, 0.94, 'out'], [0.84, 1], [0.88, 1.2, 'out'], [1.0, 0.97], [1.14, 1.01], [1.28, 1]],
                         x: [[0.84, 0], [0.88, -7], [0.93, 6], [0.98, -4], [1.04, 2], [1.1, 0]],
                         sy: [[0, 1], [0.18, 0.86, 'sine'], [0.46, 1.1, 'out'], [0.84, 1], [0.88, 0.8, 'out'], [1.0, 1.05], [1.14, 0.99], [1.28, 1]] },
        glow: glowIn(0.44, 1, 1.3, 0.8, 1.5), echo: echoTr(0.86, 0.4, 0.7, 1.55) },
      build: [['glint', { part: 'spark', at: 0.48, dur: 0.44, scale: 1.7, spin: 90 }], ['shimmerSweep', { part: 'shine', at: 0.9, dur: 0.34, peak: 1 }]],
      events: [[0.3, 'sfx', 'sym_ham'], [0.5, 'fx', 'isilti', { part: 'spark', adet: 10, renk: '#ffe080' }], [0.86, 'fx', 'halka', { part: 'echo', renk: '#ffc070' }], [0.86, 'fx', 'sarsinti', { guc: 2 }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= W cleaver block (WILD): the cleaver CHOPS: the block jolts, a bright cut flashes across, sparks
D.W = { name: 'W', size: [256, 256], base: base('W'),
  parts: [glow('#ffe0a0', 250), echo('W', '#ffd080', { z: 0.5 }), glyph('W'), shimmer('W', { tint: '#ffffff', size: [60, 330], rot: 40 }),
    aux('cut', 'fx/slice', [260, 40], { x: 0, y: -40, z: 7, rot: -35, blend: 'add', tint: '#fff4d0' })],
  clips: {
    land: { dur: 0.44, build: [['squashLand', { dur: 0.32, amount: 0.2, rebound: 0.25, stretch: 0.02 }]],
      tracks: { glow: { alpha: [[0, 0.9], [0.06, 1], [0.42, 0.1]], sx: [[0, 0.7], [0.3, 1.25, 'out']], sy: [[0, 0.7], [0.3, 1.25, 'out']] }, echo: echoTr(0.02, 0.36, 0.6, 1.35) },
      events: [[0.05, 'fx', 'halka', { part: 'glow', renk: '#ffe0a0' }], [0.06, 'fx', 'kivilcim', { part: 'glow', adet: 6 }]] },
    idle: { dur: 3.4, loop: true, build: [['shimmerSweep', { part: 'shine', at: 2.0, dur: 0.6, peak: 0.7 }]], tracks: { glow: { alpha: [[0, 0.1], [1.7, 0.26], [3.4, 0.1]] } } },
    anticipate: { dur: 0.6, loop: true, tracks: { $root: { rot: [[0, -1.5], [0.15, 1.5, 'sine'], [0.3, -1.5, 'sine'], [0.45, 1.5, 'sine'], [0.6, -1.5, 'sine']] }, glow: { alpha: [[0, 0.4], [0.3, 0.8], [0.6, 0.4]] } } },
    win: { dur: 1.3,
      tracks: { $root: { y: [[0, 0], [0.18, -18, 'out'], [0.3, -20], [0.38, 4, 'quadIn'], [0.46, -6, 'out'], [0.56, 0, 'quadIn']],
                         sy: [[0, 1], [0.18, 1.06, 'out'], [0.38, 0.84, 'quadIn'], [0.46, 1.06], [0.58, 0.97], [0.7, 1.02], [0.86, 1]],
                         sx: [[0, 1], [0.18, 0.96, 'out'], [0.38, 1.14, 'quadIn'], [0.46, 0.96], [0.58, 1.02], [0.7, 0.99], [0.86, 1]],
                         rot: [[0.36, 0], [0.42, -2.5, 'out'], [0.52, 1.9, 'inOut'], [0.62, -1, 'inOut'], [0.74, 0, 'inOut']] },
        cut: { alpha: [[0.36, 0], [0.39, 1, 'out'], [0.6, 0]], x: [[0.36, -60], [0.48, 60, 'out']], y: [[0.36, -80], [0.48, 0, 'out']], sx: [[0.36, 0.5], [0.48, 1.2, 'out']] },
        glow: { alpha: [[0.2, 0.1], [0.4, 1, 'out'], [1.24, 0.1]], sx: [[0.2, 0.8], [0.44, 1.4, 'out'], [1.24, 0.9]], sy: [[0.2, 0.8], [0.44, 1.4, 'out'], [1.24, 0.9]] }, echo: echoTr(0.4, 0.5, 0.65, 1.5) },
      build: [['shimmerSweep', { part: 'shine', at: 0.44, dur: 0.48, peak: 1 }]],
      events: [[0.3, 'sfx', 'sym_wild'], [0.4, 'fx', 'kivilcim', { part: 'glow', adet: 10 }], [0.4, 'fx', 'sarsinti', { guc: 2 }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= S brass weight (BONUS): heavy: a short lift, a THUD that squashes it, a dust ring
D.S = { name: 'S', size: [256, 256], base: base('S'),
  parts: [glow('#ffd060', 270), echo('S', '#ffc040', { z: 0.5 }), glyph('S'), shimmer('S', { tint: '#fff4c0' }), aux('flare', 'fx/spark', [120, 120], { x: 0, y: -40, z: 7, blend: 'add', tint: '#fff0b0' })],
  clips: {
    land: { dur: 0.5, tracks: { $root: { y: [[0, -18], [0.1, 0, 'quadIn'], [0.16, -4, 'out'], [0.22, 0, 'quadIn']], sy: [[0, 1.06], [0.1, 0.8, 'quadIn'], [0.2, 1.06], [0.32, 0.97], [0.46, 1]], sx: [[0, 0.96], [0.1, 1.18, 'quadIn'], [0.2, 0.96], [0.32, 1.02], [0.46, 1]] },
        glow: { alpha: [[0, 0.9], [0.48, 0]], sx: [[0, 0.7], [0.3, 1.3, 'out']], sy: [[0, 0.7], [0.3, 1.3, 'out']] }, echo: echoTr(0.1, 0.36, 0.55, 1.35) },
      events: [[0.1, 'fx', 'halka', { part: 'glow', renk: '#ffd060' }], [0.1, 'fx', 'toz', { part: 'glyph', adet: 4 }]] },
    idle: { dur: 3.2, loop: true, tracks: { glow: { alpha: [[0, 0.12], [1.6, 0.3], [3.2, 0.12]], sx: [[0, 0.8], [1.6, 0.9], [3.2, 0.8]], sy: [[0, 0.8], [1.6, 0.9], [3.2, 0.8]] } }, build: [['shimmerSweep', { part: 'shine', at: 1.8, dur: 0.7, peak: 0.6 }]] },
    anticipate: { dur: 0.6, loop: true, tracks: { glow: { alpha: [[0, 0.5], [0.3, 0.95], [0.6, 0.5]] },
        $root: { y: [[0, 0], [0.15, -5, 'sine'], [0.3, 0, 'quadIn'], [0.45, -5, 'sine'], [0.6, 0, 'quadIn']], sy: [[0, 1], [0.15, 1.03], [0.3, 0.96], [0.45, 1.03], [0.6, 1]] } } },
    win: { dur: 1.32,
      tracks: { $root: { y: [[0, 0], [0.12, 3, 'sine'], [0.4, -14, 'sine'], [0.56, -15], [0.64, 0, 'quadIn']],
                         sy: [[0, 1], [0.12, 0.94, 'sine'], [0.4, 1.04, 'sine'], [0.62, 1], [0.68, 0.72, 'out'], [0.8, 1.08], [0.92, 0.95], [1.04, 1.02], [1.2, 1]],
                         sx: [[0, 1], [0.12, 1.04, 'sine'], [0.4, 0.98, 'sine'], [0.62, 1], [0.68, 1.26, 'out'], [0.8, 0.94], [0.92, 1.04], [1.04, 0.99], [1.2, 1]] },
        glow: { alpha: [[0.2, 0.2], [0.42, 1, 'out'], [1.22, 0.15]], sx: [[0.2, 0.7], [0.44, 1.4, 'out'], [1.22, 0.9]], sy: [[0.2, 0.7], [0.44, 1.4, 'out'], [1.22, 0.9]] }, echo: echoTr(0.76, 0.46, 0.6, 1.45) },
      build: [['glint', { part: 'flare', at: 0.42, dur: 0.44, scale: 1.8, spin: 60 }], ['shimmerSweep', { part: 'shine', at: 0.44, dur: 0.46, peak: 0.95 }]],
      events: [[0.44, 'fx', 'isilti', { part: 'flare', adet: 10, renk: '#ffe080' }], [0.66, 'fx', 'halka', { part: 'glow', renk: '#ffd060' }], [0.66, 'fx', 'toz', { part: 'glyph', adet: 5 }]] },
    dim: { dur: 0.2, build: [['dim', { dur: 0.18, tint: '#707a86', scale: 0.98 }]] }, pop: POP(1.2),
  } };

// every idle also breathes slowly (2-3 % height, its own amount and phase): the board is never a still picture
const NEFES = { L1: 0.022, L2: 0.026, L3: 0.024, L4: 0.018, L5: 0.028, H4: 0.024, H3: 0.026, H2: 0.03, H1: 0.02, W: 0.022, S: 0.024 };
for (const [id, d] of Object.entries(D)) {
  const c = d.clips.idle, T = c.dur, a = NEFES[id], tr = c.tracks = c.tracks || {}, r = tr.$root = tr.$root || {};
  const breath = [[0, 1], [T * 0.25, 1 + a], [T * 0.5, 1], [T * 0.75, 1 + a * 0.7], [T, 1]].map(([t, v]) => [r3(t), r3(v)]);
  if (r.sy) r.sy = { layers: [r.sy.layers ? r.sy.layers[0] : r.sy, breath] }; else r.sy = breath;
  const bx = breath.map(([t, v]) => [t, r3(1 - (v - 1) * 0.5)]); if (r.sx) r.sx = { layers: [r.sx.layers ? r.sx.layers[0] : r.sx, bx] }; else r.sx = bx;
}
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.json') && !D[f.replace('.json', '')]) fs.unlinkSync(path.join(OUT, f));   // template leftovers
for (const [id, d] of Object.entries(D)) fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify(d, null, 1) + '\n');
console.log('written: ' + Object.keys(D).join(' '));
