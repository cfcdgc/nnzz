#!/usr/bin/env node
/* Werewolf Curfew (AW27): writes game/assets/semboller/<id>.json, one kukla.js definition per board symbol.
     node game/anim/uret-semboller.js
   Art: game/assets/art/sym/*.webp, 256 px canvas = one cell. The parts of a symbol (H1 casing/tip, H3 head/ears, H4 handle/flame,
   W medallion/paw, S medallion/moon) are painted on the SAME canvas at their place, so a part's pivot is a canvas point
   (art/out/layout.json -> symbols.ids.<id>.parts.pivot256) and its rest offset is that point minus the cell centre.
   Units: the 256 canvas, origin = cell centre, +y down, seconds, degrees. Every win = anticipation -> action -> settle and each
   symbol tells its own story (TASARIM.md): the letters are nailed boards that hop, jelly, stamp, stretch and spin, each its own way;
   the silver bullet's tip shoots out of its casing, the hood is torn by three claw marks, the lamb's ears flap in fright, the torch
   flares, the wolfsbane bursts into a blossom, the claw medallion's paw strikes down, the moon medallion's moon turns and glows.
   Events: sfx = the game pack's names (game/assets/ses), fx = stage hooks (sahne-oyun.js fx()). */
'use strict';
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'assets', 'semboller');
const BEZ = [0.32, 0, 0.25, 1.35];                    // accelerating start with overshoot (never `back` on a resting part)
const D = {};
const r3 = v => +(+v).toFixed(3);
// the canvas y of each painting's feet (alpha box bottom, art/out/layout.json): squash and stretch happen toward the feet
const FOOT = { L1: 228, L2: 239, L3: 235, L4: 231, L5: 227, H1: 240, H2: 234, H3: 207, H4: 239, H5: 234, W: 251, S: 240 };   // W: the wide WILD ribbon (art/tools/wild_serit.py, audit 2 K18)
const base = id => [0, FOOT[id] - 128];
const glyph = (id, tex, o) => Object.assign({ name: 'glyph', tex, size: [256, 256], pivot: [0.5, r3(FOOT[id] / 256)], x: 0, y: FOOT[id] - 128, z: 2 }, o || {});
// a part painted on the full canvas, turning about the canvas point (px, py); parentPivot = its parent's canvas pivot ([128,128] = root)
// parts are cropped to their painted box (game/assets/art/sym/c/, the box in canvas px below): the audit weighs a part by its real area
const BOX = { H1_casing: [73, 108, 183, 242], H1_tip: [75, 15, 182, 129], H3_earL: [15, 79, 102, 170], H3_earR: [154, 79, 241, 170], H3_head: [47, 47, 213, 209],
  H4_handle: [64, 116, 176, 241], H4_flame: [58, 15, 197, 140], W_medallion: [2, 64, 254, 251], W_paw: [69, 15, 188, 118], S_medallion: [16, 15, 240, 242], S_moon: [67, 38, 190, 160] };
const part = (name, key, px, py, o, parentPivot) => { const pp = parentPivot || [128, 128], b = BOX[key], w = b[2] - b[0], h = b[3] - b[1];
  return Object.assign({ name, tex: 'sym/c/' + key, size: [w, h], pivot: [r3((px - b[0]) / w), r3((py - b[1]) / h)], x: r3(px - pp[0]), y: r3(py - pp[1]) }, o || {}); };
const aux = (name, tex, size, o) => Object.assign({ name, tex, size, aux: true, hide: true }, o || {});
const shimmer = (over, id, o) => Object.assign({ name: 'shine', type: 'shimmer', parent: over, over, x: 0, y: -(FOOT[id] - 128), rot: 22, size: [54, 320], z: 6 }, o || {});
const echo = (tex, tint, o) => aux('echo', tex, [256, 256], Object.assign({ x: 0, y: 0, z: 1, blend: 'add', tint }, o || {}));
const echoTr = (at, dur, peak, grow) => ({ alpha: [[at, 0], [r3(at + 0.04), peak, 'out'], [r3(at + dur), 0]], sx: [[at, 1], [r3(at + dur), grow, 'out']], sy: [[at, 1], [r3(at + dur), grow, 'out']] });
const glowIn = (at, peak, end, s0, s1) => ({ alpha: [[at, 0], [r3(at + 0.16), peak, 'out'], [end, 0]], sx: [[at, s0], [r3(at + 0.2), s1, 'out'], [end, s0]], sy: [[at, s0], [r3(at + 0.2), s1, 'out'], [end, s0]] });
// a turn about the vertical axis (a coin turning): sx follows |cos| (never mirrored), sampled every 1/16 turn
const spinY = (at, dur, turns) => { const k = [], n = 16 * turns; for (let i = 0; i <= n; i++) k.push([r3(at + dur * i / n), r3(Math.max(0.08, Math.abs(Math.cos(2 * Math.PI * i / 16)))), 'sine']); k[0] = [at, 1]; return k; };
const DIM = { dur: 0.2, build: [['dim', { dur: 0.18, tint: '#4c5068', scale: 0.96 }]] };
const POP = (swell, dur) => ({ dur: dur || 0.34, build: [['pop', { dur: dur || 0.32, swell: swell || 1.22 }]] });

// ================================================================= L1 "10" (blue): double squash like a sprung plank, then turns once like a coin, thump
D.L1 = { name: 'L1', size: [256, 256], base: base('L1'),
  parts: [aux('glow', 'fx/glow_silver', [200, 200], { x: 0, y: -10, z: 0, blend: 'add', tint: '#4aa8ff' }), echo('sym/L1', '#3a8cff'), glyph('L1', 'sym/L1'), shimmer('glyph', 'L1', { tint: '#d8ecff' }),
    aux('spark', 'fx/spark', [80, 80], { x: 58, y: -60, z: 7, blend: 'add', tint: '#bfe2ff' })],
  clips: {
    land: { dur: 0.42, tracks: { $root: { sx: [[0, 0.9], [0.06, 1.15, 'out'], [0.14, 0.95], [0.22, 1.05], [0.3, 0.985], [0.42, 1]], sy: [[0, 1.1], [0.06, 0.87, 'out'], [0.14, 1.05], [0.22, 0.96], [0.3, 1.015], [0.42, 1]] } }, events: [[0.02, 'fx', 'toz', { part: 'glyph', adet: 3 }]] },
    idle: { dur: 4.2, loop: true, build: [['shimmerSweep', { part: 'shine', at: 2.6, dur: 0.9, peak: 0.5 }]], tracks: { $root: { sy: [[0, 1], [1.4, 1.02], [2.8, 1], [4.2, 1]] } } },
    win: { dur: 1.3,
      tracks: { $root: {
        sx: { layers: [[[0, 1], [0.1, 1.2, 'quadIn'], [0.18, 0.94, 'out'], [0.28, 1.22, 'quadIn'], [0.36, 0.92, 'out'], [0.48, 1.08, 'out'], [0.86, 1], [0.92, 1.2, 'quadIn'], [1.02, 0.96, 'out'], [1.14, 1.02], [1.28, 1]], spinY(0.5, 0.36, 1)] },
        sy: [[0, 1], [0.1, 0.8, 'quadIn'], [0.18, 1.04, 'out'], [0.28, 0.78, 'quadIn'], [0.36, 1.12, 'out'], [0.48, 1.12, 'out'], [0.7, 1.0], [0.86, 1.03], [0.92, 0.8, 'quadIn'], [1.02, 1.06, 'out'], [1.14, 0.98], [1.28, 1]],
        y: [[0.36, 0], [0.48, -14, 'out'], [0.66, -44, 'quadOut'], [0.86, 0, 'quadIn'], [0.96, -6, 'quadOut'], [1.04, 0, 'quadIn']] },
        glow: glowIn(0.5, 0.8, 1.2, 0.7, 1.3), echo: echoTr(0.88, 0.4, 0.6, 1.5) },
      build: [['shimmerSweep', { part: 'shine', at: 0.9, dur: 0.38, peak: 0.95 }], ['glint', { part: 'spark', at: 0.64, dur: 0.32, scale: 1.4, spin: 80 }]],
      events: [[0.1, 'sfx', 'sym_low'], [0.66, 'fx', 'isilti', { part: 'spark', adet: 6, renk: '#8fc8ff' }], [0.88, 'fx', 'halka', { part: 'echo', renk: '#3a8cff' }], [0.88, 'fx', 'toz', { part: 'glyph', adet: 5 }]] },
    dim: DIM, pop: POP(1.24),
  } };

// ================================================================= L2 "J" (green): coils deep, pogos up high with a lean, bounces twice
D.L2 = { name: 'L2', size: [256, 256], base: base('L2'),
  parts: [aux('ring', 'fx/glow_silver', [190, 70], { x: 0, y: 108, z: 0, blend: 'add', tint: '#6cff6a' }), echo('sym/L2', '#3ee060'), glyph('L2', 'sym/L2'), shimmer('glyph', 'L2', { tint: '#e0ffd8', rot: -18 })],
  clips: {
    land: { dur: 0.44, tracks: { $root: { sy: [[0, 1.06], [0.07, 0.84, 'out'], [0.16, 1.1], [0.28, 0.97], [0.44, 1]], sx: [[0, 0.96], [0.07, 1.1, 'out'], [0.16, 0.94], [0.28, 1.02], [0.44, 1]], y: [[0.1, 0], [0.2, -12, 'quadOut'], [0.32, 0, 'quadIn']] } } },
    idle: { dur: 3.6, loop: true, tracks: { $root: { y: [[0, 0], [2.2, 0], [2.45, -6, 'quadOut'], [2.7, 0, 'quadIn'], [3.6, 0]], sy: [[0, 1], [2.15, 1], [2.2, 0.96], [2.3, 1.03], [2.7, 0.98], [2.8, 1], [3.6, 1]] } } },
    win: { dur: 1.2,
      build: [['hop', { at: 0, dur: 0.8, height: 52, squash: 0.2, anticip: 0.3, land: 0.26 }], ['hop', { at: 0.82, dur: 0.34, height: 12, squash: 0.1, anticip: 0.1, land: 0.3 }],
        ['shimmerSweep', { part: 'shine', at: 0.28, dur: 0.42, peak: 0.95 }]],
      tracks: { $root: { rot: [[0.2, 0], [0.36, -2.6, 'out'], [0.5, 2.4, 'inOut'], [0.62, 0, 'inOut']] },
        ring: { alpha: [[0.56, 0], [0.6, 0.95, 'out'], [0.95, 0]], sx: [[0.56, 0.3], [0.95, 1.6, 'out']], sy: [[0.56, 0.3], [0.95, 1.3, 'out']] },
        echo: echoTr(0.3, 0.42, 0.55, 1.45) },
      events: [[0.28, 'sfx', 'sym_low'], [0.6, 'fx', 'halka', { part: 'ring', renk: '#5ae060' }], [0.32, 'fx', 'isilti', { part: 'echo', adet: 5, renk: '#8aff7a' }]] },
    dim: DIM, pop: POP(1.2, 0.3),
  } };

// ================================================================= L3 "Q" (purple): a jelly ring: squashed, it bursts light from its hole and wobbles
D.L3 = { name: 'L3', size: [256, 256], base: base('L3'),
  parts: [aux('core', 'fx/glow_silver', [130, 130], { x: -4, y: -6, z: 0, blend: 'add', tint: '#c070ff' }), echo('sym/L3', '#b050ff'), glyph('L3', 'sym/L3'),
    shimmer('glyph', 'L3', { tint: '#f0d8ff', rot: 34, size: [48, 320] }), aux('flare', 'fx/spark', [130, 130], { x: -4, y: -6, z: 7, blend: 'add', tint: '#f0d0ff' })],
  clips: {
    land: { dur: 0.46, build: [['jiggle', { at: 0.03, dur: 0.42, amount: 0.1, waves: 2 }]] },
    idle: { dur: 4.4, loop: true, tracks: { core: { alpha: [[0, 0.15], [1.1, 0.4], [2.2, 0.15], [3.3, 0.4], [4.4, 0.15]], sx: [[0, 0.7], [2.2, 0.85], [4.4, 0.7]], sy: [[0, 0.7], [2.2, 0.85], [4.4, 0.7]] } } },
    win: { dur: 1.3,
      tracks: { $root: { sx: { layers: [[[0, 1], [0.18, 1.18, 'sine'], [0.36, 0.82, BEZ], [0.42, 0.84]], [[0.42, 1], [0.62, 1 / 0.84, 'sine']]] },
                         sy: { layers: [[[0, 1], [0.18, 0.8, 'sine'], [0.36, 1.3, BEZ], [0.42, 1.28]], [[0.42, 1], [0.62, 1 / 1.28, 'sine']]] },
                         y: [[0.18, 0], [0.36, -22, 'out'], [0.56, 0, 'quadIn'], [0.64, -5, 'quadOut'], [0.72, 0, 'quadIn']] },
        core: { alpha: [[0.14, 0], [0.36, 1, 'out'], [0.7, 0.6], [1.18, 0]], sx: [[0.14, 0.5], [0.36, 1.6, 'out'], [1.18, 0.8]], sy: [[0.14, 0.5], [0.36, 1.6, 'out'], [1.18, 0.8]] },
        echo: echoTr(0.34, 0.5, 0.6, 1.5) },
      build: [['jiggle', { at: 0.56, dur: 0.7, amount: 0.16, waves: 3 }], ['glint', { part: 'flare', at: 0.3, dur: 0.46, scale: 1.8, spin: 50 }], ['shimmerSweep', { part: 'shine', at: 0.6, dur: 0.4, peak: 0.85, dir: -1 }]],
      events: [[0.3, 'sfx', 'sym_low'], [0.36, 'fx', 'isilti', { part: 'core', adet: 8, renk: '#c070ff' }]] },
    dim: DIM, pop: POP(1.26),
  } };

// ================================================================= L4 "K" (red): rises stiff and leaning, stamps down: shake, splinters, shockwave
D.L4 = { name: 'L4', size: [256, 256], base: base('L4'),
  parts: [echo('sym/L4', '#ff4a30'), glyph('L4', 'sym/L4'), shimmer('glyph', 'L4', { tint: '#ffe0d0', rot: -26, size: [40, 320] }), aux('spark', 'fx/spark', [80, 80], { x: 60, y: -150, z: 7, blend: 'add', tint: '#ffc8a0' })],
  clips: {
    land: { dur: 0.36, build: [['squashLand', { dur: 0.34, amount: 0.1, rebound: 0.3, stretch: 0.03 }]], events: [[0.01, 'fx', 'toz', { part: 'glyph', adet: 4 }]] },
    idle: { dur: 5, loop: true, build: [['shimmerSweep', { part: 'shine', at: 3.3, dur: 0.8, peak: 0.45 }]] },
    win: { dur: 1.16,
      tracks: { $root: { y: [[0, 0], [0.16, 5, 'sine'], [0.44, -40, 'out'], [0.52, -42], [0.67, 0, 'quadIn'], [0.75, -7, 'quadOut'], [0.83, 0, 'quadIn']],
        sy: [[0, 1], [0.16, 0.88], [0.46, 1.16, 'out'], [0.6, 1.1], [0.67, 1.0], [0.72, 0.78, 'out'], [0.82, 1.06, 'out'], [0.94, 0.98], [1.06, 1]],
        sx: [[0, 1], [0.16, 1.08], [0.46, 0.91, 'out'], [0.6, 0.93], [0.67, 1.0], [0.72, 1.2, 'out'], [0.82, 0.96, 'out'], [0.94, 1.015], [1.06, 1]],
        rot: [[0.12, 0], [0.46, -2.8, 'out'], [0.62, -2.4], [0.67, 0, 'quadIn']] },
        echo: echoTr(0.66, 0.34, 0.7, 1.55) },
      build: [['glint', { part: 'spark', at: 0.42, dur: 0.3, scale: 1.3, spin: -70 }], ['shimmerSweep', { part: 'shine', at: 0.7, dur: 0.34, peak: 0.9 }]],
      events: [[0.66, 'sfx', 'sym_low'], [0.66, 'fx', 'kiymik', { part: 'glyph', adet: 5 }], [0.66, 'fx', 'sarsinti', { guc: 2.4 }], [0.67, 'fx', 'halka', { part: 'echo', renk: '#ff5a30' }]] },
    dim: DIM, pop: POP(1.18, 0.3),
  } };

// ================================================================= L5 "A" (amber): grows tall in a column of moonlight, a star at its peak, drops back
D.L5 = { name: 'L5', size: [256, 256], base: base('L5'),
  parts: [aux('column', 'fx/beam', [120, 300], { x: 0, y: -20, z: 0, blend: 'add', tint: '#ffd76a' }), echo('sym/L5', '#ffb820'), glyph('L5', 'sym/L5'), shimmer('glyph', 'L5', { tint: '#fff2b8' }),
    aux('star', 'fx/spark', [100, 100], { x: 0, y: -170, z: 7, blend: 'add', tint: '#fff0a0' })],
  clips: {
    land: { dur: 0.42, tracks: { $root: { sy: [[0, 1.12], [0.08, 0.9, 'out'], [0.2, 1.08], [0.3, 0.98], [0.42, 1]], sx: [[0, 0.92], [0.08, 1.08, 'out'], [0.2, 0.95], [0.3, 1.01], [0.42, 1]] } } },
    idle: { dur: 3.8, loop: true, tracks: { column: { alpha: [[0, 0], [1.8, 0], [2.4, 0.24], [3.2, 0], [3.8, 0]] } }, build: [['shimmerSweep', { part: 'shine', at: 2.2, dur: 0.9, peak: 0.5, dir: -1 }]] },
    win: { dur: 1.36,
      tracks: { $root: { sy: [[0, 1], [0.2, 0.86, 'sine'], [0.48, 1.36, BEZ], [0.7, 1.32], [0.86, 0.9, 'quadIn'], [1.0, 1.04], [1.16, 0.99], [1.3, 1]],
                         sx: [[0, 1], [0.2, 1.1, 'sine'], [0.48, 0.84, BEZ], [0.7, 0.86], [0.86, 1.08, 'quadIn'], [1.0, 0.98], [1.16, 1.005], [1.3, 1]],
                         y: [[0.4, 0], [0.56, -16, 'out'], [0.72, -18], [0.86, 0, 'quadIn']] },
        column: { alpha: [[0.3, 0], [0.5, 0.9, 'out'], [0.8, 0.6], [1.24, 0]], sy: [[0.3, 0.4], [0.5, 1.3, 'out'], [1.24, 1.4]] },
        echo: echoTr(0.86, 0.42, 0.55, 1.4) },
      build: [['glint', { part: 'star', at: 0.5, dur: 0.42, scale: 1.7, spin: 90 }], ['shimmerSweep', { part: 'shine', at: 0.42, dur: 0.5, peak: 1, dir: -1 }]],
      events: [[0.4, 'sfx', 'sym_low'], [0.52, 'fx', 'isilti', { part: 'star', adet: 9, renk: '#ffe27a' }]] },
    dim: DIM, pop: POP(1.22),
  } };

// ================================================================= H5 wolfsbane (violet): the bouquet shivers, a blossom bursts out above it and turns, petals fall
D.H5 = { name: 'H5', size: [256, 256], base: base('H5'),
  parts: [aux('glow', 'fx/glow_silver', [230, 230], { x: 0, y: -20, z: 0, blend: 'add', tint: '#a060ff' }), echo('sym/H5', '#9a50ff'), glyph('H5', 'sym/H5'), shimmer('glyph', 'H5', { tint: '#efe0ff' }),
    aux('bloom', 'sym/H5_blossom', [118, 118], { x: 0, y: -40, z: 5 })],
  clips: {
    land: { dur: 0.44, build: [['squashLand', { dur: 0.36, amount: 0.13, rebound: 0.5, stretch: 0.05 }]], tracks: { glow: { alpha: [[0, 0.5], [0.4, 0]] } } },
    idle: { dur: 4.6, loop: true, tracks: { $root: { sx: [[0, 1], [3.0, 1], [3.12, 1.03], [3.26, 0.985], [3.4, 1.01], [3.56, 1], [4.6, 1]] }, glow: { alpha: [[0, 0.08], [2.3, 0.22], [4.6, 0.08]] } } },
    win: { dur: 1.34,
      tracks: { $root: { y: [[0, 0], [0.2, 9, 'sine'], [0.36, -12, 'out'], [0.56, 0, 'quadIn']],
                         rot: [[0.34, 0], [0.4, 2.6, 'inOut'], [0.46, -2.6, 'inOut'], [0.52, 2.2, 'inOut'], [0.58, -2.2, 'inOut'], [0.64, 1.6, 'inOut'], [0.7, -1, 'inOut'], [0.8, 0, 'inOut']] },
        bloom: { alpha: [[0.28, 0], [0.38, 1, 'out'], [0.96, 1], [1.16, 0]], y: [[0.28, 30], [0.5, -40, BEZ], [0.96, -36], [1.16, -20, 'in']],
                 sx: [[0.28, 0.2], [0.5, 1.15, BEZ], [0.62, 0.98], [0.96, 1], [1.16, 0.6]], sy: [[0.28, 0.2], [0.5, 1.15, BEZ], [0.62, 0.98], [0.96, 1], [1.16, 0.6]], rot: [[0.28, -60], [0.96, 40, 'out'], [1.16, 50]] },
        glow: glowIn(0.3, 0.9, 1.24, 0.7, 1.35), echo: echoTr(0.34, 0.5, 0.55, 1.4) },
      build: [['jiggle', { at: 0.5, dur: 0.66, amount: 0.07, waves: 4 }], ['shimmerSweep', { part: 'shine', at: 0.4, dur: 0.46, peak: 0.85 }]],
      events: [[0.3, 'sfx', 'sym_wolfsbane'], [0.46, 'fx', 'isilti', { part: 'bloom', adet: 10, renk: '#c890ff' }], [0.6, 'fx', 'yaprak', { part: 'bloom', adet: 6 }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= H4 torch: the flame is sucked in, roars up tall, flickers and settles; sparks fly
D.H4 = { name: 'H4', size: [256, 256], base: base('H4'),
  parts: [aux('glow', 'fx/glow_amber', [240, 240], { x: 0, y: -40, z: 0, blend: 'add', tint: '#ff9a30' }), echo('sym/H4', '#ff8a20'),
    part('handle', 'H4_handle', 120, FOOT.H4, { z: 1 }),
    part('flame', 'H4_flame', 127.5, 138, { z: 2, parent: 'handle', arc: [-14, 14] }, [120, FOOT.H4]),
    shimmer('handle', 'H4', { tint: '#ffe6c0' }), aux('spark', 'fx/spark', [90, 90], { x: 0, y: -100, z: 7, blend: 'add', tint: '#ffd080' })],
  clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.3, amount: 0.12, rebound: 0.3, stretch: 0.03 }]], tracks: { flame: { sy: [[0, 1], [0.09, 0.8, 'sine'], [0.2, 1.1], [0.31, 0.97], [0.42, 1]], rot: [[0, 0], [0.1, -4.5, 'sine'], [0.22, 3], [0.33, -1.2], [0.42, 0]] } } },
    idle: { dur: 2.4, loop: true, build: [['flicker', { part: 'flame', dur: 2.4, amp: 0.05, freq: 3, seed: 4 }]], tracks: { glow: { alpha: [[0, 0.18], [0.8, 0.28], [1.6, 0.2], [2.4, 0.18]] } } },
    win: { dur: 1.3,
      build: [['flameRise', { part: 'flame', at: 0.02, dur: 1.1, rise: 0.6, suck: 0.3, flickers: 4 }], ['glint', { part: 'spark', at: 0.36, dur: 0.36, scale: 1.5, spin: 70 }], ['shimmerSweep', { part: 'shine', at: 0.44, dur: 0.4, peak: 0.7 }]],
      tracks: { $root: { sy: [[0, 1], [0.18, 0.9, 'sine'], [0.36, 1.06, 'out'], [0.8, 1.02], [1.0, 0.98], [1.2, 1]], sx: [[0, 1], [0.18, 1.06, 'sine'], [0.36, 0.97, 'out'], [0.8, 0.99], [1.0, 1.01], [1.2, 1]] },
        handle: { rot: [[0.2, 0], [0.4, -3, 'out'], [0.6, 2, 'inOut'], [0.8, -1, 'inOut'], [1.0, 0, 'inOut']] },
        glow: glowIn(0.3, 1, 1.24, 0.8, 1.5), echo: echoTr(0.36, 0.44, 0.6, 1.45) },
      events: [[0.3, 'sfx', 'sym_torch'], [0.4, 'fx', 'kivilcim', { part: 'spark', adet: 10 }], [0.7, 'fx', 'kivilcim', { part: 'spark', adet: 5 }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= H3 the scared lamb: shrinks back, jumps in fright with its ears flapping, trembles
D.H3 = { name: 'H3', size: [256, 256], base: base('H3'),
  parts: [aux('glow', 'fx/glow_silver', [220, 220], { x: 0, y: -40, z: 0, blend: 'add', tint: '#bfe8ff' }), echo('sym/H3', '#e8f4ff', { z: 0.5 }),
    part('earL', 'H3_earL', 91.7, 107.1, { z: 1, arc: [-40, 30] }), part('earR', 'H3_earR', 164.3, 107.1, { z: 1, arc: [-30, 40] }),
    part('head', 'H3_head', 128, FOOT.H3, { z: 2 }), shimmer('head', 'H3', { tint: '#ffffff' }),
    aux('drop', 'fx/spark', [44, 44], { x: 58, y: -60, z: 7, blend: 'add', tint: '#bfe8ff' })],
  clips: {
    land: { dur: 0.44, build: [['squashLand', { dur: 0.36, amount: 0.15, rebound: 0.5, stretch: 0.05 }], ['partSwing', { part: 'earL', at: 0.02, dur: 0.42, angle: -16, swings: 2, decay: 0.5 }], ['partSwing', { part: 'earR', at: 0.02, dur: 0.42, angle: 16, swings: 2, decay: 0.5 }]] },
    idle: { dur: 3.8, loop: true, build: [['partSwing', { part: 'earL', at: 1.6, dur: 0.6, angle: -10, swings: 2, decay: 0.5 }], ['partSwing', { part: 'earR', at: 2.8, dur: 0.5, angle: 9, swings: 1, decay: 0.5 }]] },
    win: { dur: 1.3,
      tracks: { $root: { sy: [[0, 1], [0.2, 0.84, 'sine'], [0.4, 1.12, BEZ], [0.62, 1.06], [0.78, 0.9, 'quadIn'], [0.92, 1.03], [1.06, 0.99], [1.2, 1]],
                         sx: [[0, 1], [0.2, 1.1, 'sine'], [0.4, 0.93, BEZ], [0.62, 0.96], [0.78, 1.06, 'quadIn'], [0.92, 0.985], [1.06, 1.005], [1.2, 1]],
                         y: [[0.24, 0], [0.42, -34, 'out'], [0.62, -30], [0.78, 0, 'quadIn'], [0.86, -4], [0.94, 0]] },
        earL: { rot: [[0, 0], [0.2, 18, 'sine'], [0.36, -38, 'out'], [0.46, -12], [0.56, -34], [0.66, -10], [0.78, -20], [0.96, 4], [1.16, 0]] },
        earR: { rot: [[0, 0], [0.2, -18, 'sine'], [0.38, 38, 'out'], [0.48, 12], [0.58, 34], [0.68, 10], [0.8, 20], [0.98, -4], [1.18, 0]] },
        head: { rot: [[0.8, 0], [0.86, 2.5], [0.92, -2.5], [0.98, 2], [1.04, -1.4], [1.1, 0.6], [1.16, 0]] },
        glow: glowIn(0.36, 0.7, 1.2, 0.7, 1.3), echo: echoTr(0.4, 0.44, 0.5, 1.4) },
      build: [['glint', { part: 'drop', at: 0.42, dur: 0.34, scale: 1.2, spin: 40 }], ['shimmerSweep', { part: 'shine', at: 0.5, dur: 0.4, peak: 0.8 }]],
      events: [[0.3, 'sfx', 'sym_lamb'], [0.42, 'fx', 'isilti', { part: 'drop', adet: 5, renk: '#dff4ff' }], [0.78, 'fx', 'toz', { part: 'head', adet: 4 }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= H2 the red hood: crouches, three claw marks rip across it with a red flash, it flutters
D.H2 = { name: 'H2', size: [256, 256], base: base('H2'),
  parts: [aux('glow', 'fx/glow_red', [240, 240], { x: 0, y: -10, z: 0, blend: 'add', tint: '#ff3040' }), echo('sym/H2', '#ff2030'), glyph('H2', 'sym/H2'),
    aux('gouge', 'sym/H2_gouge', [256, 256], { x: 0, y: 0, z: 4, blend: 'add', tint: '#ffd0a0' }), shimmer('glyph', 'H2', { tint: '#ffd8d8', rot: -30 }),
    aux('slash', 'fx/slash_light', [220, 80], { x: 0, y: -10, z: 7, rot: -45, blend: 'add', tint: '#ffe0c0' })],
  clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.34, amount: 0.12, rebound: 0.4, stretch: 0.04 }]], tracks: { $root: { sx: { layers: [[[0.2, 1], [0.28, 1.03], [0.4, 1]]] } } } },
    idle: { dur: 4.4, loop: true, tracks: { $root: { sx: [[0, 1], [2.6, 1], [2.75, 1.025], [2.9, 0.99], [3.05, 1.01], [3.25, 1], [4.4, 1]], sy: [[0, 1], [2.6, 1], [2.75, 0.985], [2.9, 1.01], [3.05, 0.995], [3.25, 1], [4.4, 1]] } } },
    win: { dur: 1.26,
      tracks: { $root: { sy: [[0, 1], [0.18, 0.88, 'sine'], [0.32, 1.08, 'out'], [0.36, 0.94, 'quadIn'], [0.46, 1.06, 'out'], [0.7, 1.02], [0.88, 0.97], [1.04, 1.01], [1.2, 1]],
                         sx: [[0, 1], [0.18, 1.08, 'sine'], [0.32, 0.95, 'out'], [0.36, 1.06, 'quadIn'], [0.46, 0.96, 'out'], [0.7, 0.99], [0.88, 1.025], [1.04, 0.995], [1.2, 1]],
                         y: [[0, 0], [0.18, 6, 'sine'], [0.32, -24, 'out'], [0.48, 0, 'quadIn'], [0.56, -5, 'quadOut'], [0.64, 0, 'quadIn']],
                         rot: [[0.32, 0], [0.38, -2.4, 'out'], [0.5, 2, 'inOut'], [0.62, -1.4, 'inOut'], [0.76, 0.8, 'inOut'], [0.9, 0, 'inOut']] },
        gouge: { alpha: [[0.3, 0], [0.36, 1, 'out'], [0.7, 0.8], [1.16, 0]], sx: [[0.3, 0.3], [0.38, 1.05, 'out'], [0.5, 1], [1.16, 1]], sy: [[0.3, 0.3], [0.38, 1.05, 'out'], [0.5, 1], [1.16, 1]] },
        slash: { alpha: [[0.28, 0], [0.32, 1, 'out'], [0.5, 0]], x: [[0.28, -60], [0.4, 60, 'out']], y: [[0.28, -60], [0.4, 60, 'out']] },
        glow: glowIn(0.32, 0.9, 1.2, 0.8, 1.35), echo: echoTr(0.34, 0.44, 0.6, 1.45) },
      build: [['shimmerSweep', { part: 'shine', at: 0.6, dur: 0.4, peak: 0.8 }]],
      events: [[0.26, 'sfx', 'sym_hood'], [0.34, 'fx', 'kiymik', { part: 'glyph', adet: 4, renk: '#ff4040' }], [0.36, 'fx', 'sarsinti', { guc: 1.6 }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= H1 the silver bullet: the casing squats, the tip shoots up turning, drops back in with a clink
D.H1 = { name: 'H1', size: [256, 256], base: base('H1'),
  parts: [aux('glow', 'fx/glow_silver', [220, 220], { x: 0, y: -40, z: 0, blend: 'add', tint: '#cfe8ff' }), echo('sym/H1', '#bfe0ff'),
    part('casing', 'H1_casing', 128, FOOT.H1, { z: 1 }),
    part('tip', 'H1_tip', 128.5, 127, { z: 2, parent: 'casing' }, [128, FOOT.H1]),
    shimmer('casing', 'H1', { tint: '#ffffff', size: [44, 320] }), aux('spark', 'fx/spark', [100, 100], { x: 0, y: -120, z: 7, blend: 'add', tint: '#e8f4ff' })],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.3, amount: 0.1, rebound: 0.3, stretch: 0.03 }]], tracks: { tip: { y: [[0.02, 0], [0.1, -10, 'out'], [0.2, 0, 'quadIn'], [0.26, -3], [0.34, 0]] } } },
    idle: { dur: 4.0, loop: true, build: [['shimmerSweep', { part: 'shine', at: 2.4, dur: 0.7, peak: 0.6 }]], tracks: { glow: { alpha: [[0, 0.06], [2.0, 0.2], [4.0, 0.06]] } } },
    win: { dur: 1.32,
      tracks: { $root: { sy: [[0, 1], [0.2, 0.86, 'sine'], [0.34, 1.06, 'out'], [0.5, 1], [0.94, 1], [1.0, 0.92, 'quadIn'], [1.1, 1.03], [1.22, 1]],
                         sx: [[0, 1], [0.2, 1.08, 'sine'], [0.34, 0.97, 'out'], [0.5, 1], [0.94, 1], [1.0, 1.05, 'quadIn'], [1.1, 0.985], [1.22, 1]] },
        tip: { y: [[0, 0], [0.2, 4], [0.38, -62, BEZ], [0.78, -56], [0.96, 0, 'quadIn'], [1.02, -6, 'quadOut'], [1.08, 0, 'quadIn']], sx: spinY(0.38, 0.5, 2) },
        glow: glowIn(0.34, 0.9, 1.26, 0.7, 1.35), echo: echoTr(0.96, 0.34, 0.6, 1.4) },
      build: [['glint', { part: 'spark', at: 0.4, dur: 0.44, scale: 1.6, spin: 90 }], ['shimmerSweep', { part: 'shine', at: 0.98, dur: 0.32, peak: 1 }]],
      events: [[0.3, 'sfx', 'sym_bullet'], [0.4, 'fx', 'isilti', { part: 'spark', adet: 8, renk: '#e0f0ff' }], [0.96, 'fx', 'halka', { part: 'casing', renk: '#cfe8ff' }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= W claw medallion (WILD): lands with a fiery ring; wins: the paw rears and strikes down twice
D.W = { name: 'W', size: [256, 256], base: base('W'),
  parts: [aux('glow', 'fx/glow_amber', [250, 250], { x: 0, y: 20, z: 0, blend: 'add', tint: '#ff7a20' }), echo('sym/W', '#ff6a10', { z: 0.5 }),
    part('medallion', 'W_medallion', 128, FOOT.W, { z: 1 }),
    part('paw', 'W_paw', 128.5, 116, { z: 2, parent: 'medallion', arc: [-24, 24] }, [128, FOOT.W]),
    shimmer('medallion', 'W', { tint: '#fff0c0', size: [60, 330] }),
    aux('slash', 'fx/slash_light', [230, 90], { x: 0, y: 30, z: 7, rot: 60, blend: 'add', tint: '#ffd8a0' })],
  clips: {
    land: { dur: 0.44, build: [['squashLand', { dur: 0.32, amount: 0.2, rebound: 0.25, stretch: 0.02 }]],
      tracks: { paw: { y: [[0.04, 0], [0.12, -14, 'out'], [0.2, 0, 'quadIn'], [0.26, -6, 'out'], [0.32, 0, 'quadIn']] },
        glow: { alpha: [[0, 0.9], [0.06, 1], [0.42, 0.1]], sx: [[0, 0.7], [0.3, 1.25, 'out']], sy: [[0, 0.7], [0.3, 1.25, 'out']] }, echo: echoTr(0.02, 0.36, 0.6, 1.35) },
      events: [[0.05, 'fx', 'halka', { part: 'glow', renk: '#ff8a30' }], [0.06, 'fx', 'kivilcim', { part: 'glow', adet: 6 }]] },
    idle: { dur: 3.4, loop: true, tracks: { paw: { y: [[0, 0], [2.3, 0], [2.42, -8, 'out'], [2.54, 0, 'quadIn'], [2.66, -5, 'out'], [2.78, 0, 'quadIn'], [3.4, 0]], rot: [[0, 0], [2.3, 0], [2.42, -4], [2.66, 3], [2.9, 0], [3.4, 0]] }, glow: { alpha: [[0, 0.12], [1.7, 0.3], [3.4, 0.12]] } } },
    anticipate: { dur: 0.6, loop: true, tracks: { paw: { y: [[0, -4], [0.15, -10, 'sine'], [0.3, -4, 'sine'], [0.45, -11, 'sine'], [0.6, -4, 'sine']], rot: [[0, -3], [0.3, 3], [0.6, -3]] }, glow: { alpha: [[0, 0.4], [0.3, 0.8], [0.6, 0.4]] } } },
    win: { dur: 1.3,
      tracks: { $root: { sy: [[0, 1], [0.18, 0.9, 'sine'], [0.34, 1.08, 'out'], [0.42, 0.92, 'quadIn'], [0.52, 1.04], [0.66, 0.94, 'quadIn'], [0.78, 1.03], [0.96, 0.99], [1.2, 1]],
                         sx: [[0, 1], [0.18, 1.06, 'sine'], [0.34, 0.96, 'out'], [0.42, 1.06, 'quadIn'], [0.52, 0.98], [0.66, 1.05, 'quadIn'], [0.78, 0.985], [0.96, 1.005], [1.2, 1]],
                         y: [[0.18, 0], [0.34, -16, 'out'], [0.42, 0, 'quadIn'], [0.52, -8, 'out'], [0.66, 0, 'quadIn']] },
        paw: { y: [[0, 0], [0.18, 6], [0.32, -34, BEZ], [0.44, 6, 'quadIn'], [0.52, -22, 'out'], [0.64, 6, 'quadIn'], [0.76, -6], [0.92, 0]],
               rot: [[0, 0], [0.18, 4], [0.32, -16, 'out'], [0.42, 6, 'quadIn'], [0.5, -10], [0.62, 5, 'quadIn'], [0.8, 0, 'inOut']] },
        slash: { alpha: [[0.4, 0], [0.43, 1, 'out'], [0.6, 0]], x: [[0.4, -50], [0.52, 50, 'out']], y: [[0.4, -70], [0.52, 70, 'out']] },
        glow: { alpha: [[0.2, 0.1], [0.42, 1, 'out'], [1.24, 0.1]], sx: [[0.2, 0.8], [0.44, 1.35, 'out'], [1.24, 0.9]], sy: [[0.2, 0.8], [0.44, 1.35, 'out'], [1.24, 0.9]] },
        echo: echoTr(0.42, 0.5, 0.65, 1.5) },
      build: [['shimmerSweep', { part: 'shine', at: 0.44, dur: 0.48, peak: 1 }]],
      events: [[0.3, 'sfx', 'sym_wild'], [0.42, 'fx', 'kivilcim', { part: 'glow', adet: 10 }], [0.42, 'fx', 'sarsinti', { guc: 2 }], [0.62, 'fx', 'kivilcim', { part: 'glow', adet: 5 }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= S moon medallion (BONUS): lands with a silver-blue ring; wins: the moon turns and blazes
D.S = { name: 'S', size: [256, 256], base: base('S'),
  parts: [aux('glow', 'fx/glow_silver', [260, 260], { x: 0, y: -14, z: 0, blend: 'add', tint: '#6ab8ff' }), echo('sym/S', '#5aa8ff', { z: 0.5 }),
    part('medallion', 'S_medallion', 128, FOOT.S, { z: 1 }),
    part('moon', 'S_moon', 128.5, 99, { z: 2, parent: 'medallion' }, [128, FOOT.S]),
    shimmer('medallion', 'S', { tint: '#d8ecff' }), aux('flare', 'fx/spark', [120, 120], { x: 0, y: -29, z: 7, blend: 'add', tint: '#bfe0ff' })],
  clips: {
    land: { dur: 0.46, build: [['squashLand', { dur: 0.42, amount: 0.16, rebound: 0.55, stretch: 0.06 }], ['glint', { part: 'flare', at: 0.05, dur: 0.34, scale: 1.1, spin: 60 }]],
      tracks: { moon: { y: [[0.03, 0], [0.11, -10, 'out'], [0.22, 0, 'quadIn'], [0.28, -3], [0.36, 0]] }, glow: { alpha: [[0, 0.95], [0.44, 0]], sx: [[0, 0.7], [0.3, 1.3, 'out']], sy: [[0, 0.7], [0.3, 1.3, 'out']] }, echo: echoTr(0.02, 0.36, 0.55, 1.35) },
      events: [[0.04, 'fx', 'halka', { part: 'glow', renk: '#6ab8ff' }]] },
    idle: { dur: 3.2, loop: true, tracks: { glow: { alpha: [[0, 0.12], [1.6, 0.34], [3.2, 0.12]], sx: [[0, 0.8], [1.6, 0.9], [3.2, 0.8]], sy: [[0, 0.8], [1.6, 0.9], [3.2, 0.8]] } } },
    anticipate: { dur: 0.6, loop: true,
      tracks: { moon: { y: [[0, -2], [0.15, -6, 'sine'], [0.3, -2, 'sine'], [0.45, -7, 'sine'], [0.6, -2, 'sine']] }, glow: { alpha: [[0, 0.5], [0.3, 0.9], [0.6, 0.5]] },
        $root: { sy: [[0, 1.02], [0.15, 1.05], [0.3, 1.02], [0.45, 1.055], [0.6, 1.02]], sx: [[0, 0.99], [0.15, 0.975], [0.3, 0.99], [0.45, 0.97], [0.6, 0.99]] } } },
    win: { dur: 1.32,
      tracks: { $root: { sy: [[0, 1], [0.2, 0.86, 'sine'], [0.36, 1.1, 'out'], [0.9, 1.04], [1.04, 0.94], [1.18, 1.01], [1.26, 1]],
                         sx: [[0, 1], [0.2, 1.08, 'sine'], [0.36, 0.95, 'out'], [0.9, 0.98], [1.04, 1.05], [1.18, 0.995], [1.26, 1]], y: [[0.2, 0], [0.38, -20, 'out'], [0.9, -16], [1.04, 0, 'quadIn']] },
        moon: { y: [[0, 0], [0.2, 4], [0.36, -18, BEZ], [0.84, -16], [1.0, 0, 'quadIn']], sx: spinY(0.36, 0.5, 1),
                sy: [[0.2, 1], [0.36, 1.12, 'out'], [0.84, 1.08], [1.0, 1]] },
        glow: { alpha: [[0.2, 0.2], [0.38, 1, 'out'], [1.22, 0.15]], sx: [[0.2, 0.7], [0.42, 1.4, 'out'], [1.22, 0.9]], sy: [[0.2, 0.7], [0.42, 1.4, 'out'], [1.22, 0.9]] },
        echo: echoTr(0.36, 0.46, 0.6, 1.45) },
      build: [['glint', { part: 'flare', at: 0.34, dur: 0.48, scale: 1.8, spin: 60 }], ['shimmerSweep', { part: 'shine', at: 0.4, dur: 0.46, peak: 0.95 }]],
      events: [[0.38, 'fx', 'isilti', { part: 'flare', adet: 10, renk: '#9fd0ff' }], [0.38, 'fx', 'halka', { part: 'flare', renk: '#6ab8ff' }]] },
    dim: { dur: 0.2, build: [['dim', { dur: 0.18, tint: '#6a7088', scale: 0.98 }]] }, pop: POP(1.2),
  } };

// every idle also breathes slowly (2-3 % height, its own amount and phase): the board is never a still picture
const NEFES = { L1: 0.022, L2: 0.026, L3: 0.024, L4: 0.018, L5: 0.028, H5: 0.024, H4: 0.02, H3: 0.026, H2: 0.022, H1: 0.018, W: 0.026, S: 0.024 };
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
