#!/usr/bin/env node
/* Mimic Overbite (AW21): writes game/assets/semboller/<id>.json, one kukla.js definition per board symbol.
     node game/anim/uret-semboller.js
   Art: game/assets/sym/*.webp (256 px canvas = one cell, the object 86 % of the canvas, centred). Parts of a symbol
   (potion_cork, skull_jaw, wild_top, bonus_shackle) sit on the SAME canvas at the same place, so a part's pivot is a canvas
   point and its rest offset is that point minus its parent's pivot point (art/out/LISTE.md, pivot table).
   Units: the 256 canvas, origin = cell centre, +y down, seconds, degrees. Every win = anticipation -> action -> settle,
   each symbol its own story (TASARIM.md "Animasyon planı" 3). Events: sfx = the game pack's names, fx = stage hooks. */
'use strict';
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'assets', 'semboller');
const BEZ = [0.32, 0, 0.25, 1.35];                    // accelerating start with overshoot (never `back` on a resting part)
const FOOT = 238;                                     // canvas y of the objects' feet (86 % object, centred)
const BASE = [0, FOOT - 128];
const glyph = (tex, o) => Object.assign({ name: 'glyph', tex, size: [256, 256], pivot: [0.5, FOOT / 256], x: 0, y: FOOT - 128, z: 2 }, o || {});
const child = (name, tex, parentPivot, px, py, o) => Object.assign({ name, tex, size: [256, 256], pivot: [+(px / 256).toFixed(4), +(py / 256).toFixed(4)], x: +(px - parentPivot[0]).toFixed(1), y: +(py - parentPivot[1]).toFixed(1) }, o || {});
const aux = (name, tex, size, o) => Object.assign({ name, tex, size, aux: true, hide: true }, o || {});
const shimmer = (over, o) => Object.assign({ name: 'shine', type: 'shimmer', parent: over, over, x: 0, y: -(FOOT - 128), rot: 22, size: [54, 320], z: 6 }, o || {});
const DIM = { dur: 0.2, build: [['dim', { dur: 0.18, tint: '#5a5068', scale: 0.96 }]] };
const POP = (swell, dur) => ({ dur: dur || 0.34, build: [['pop', { dur: dur || 0.32, swell: swell || 1.22 }]] });
const D = {};

// ================================================================= L1 "10" (turquoise): chewed three times, springs back
D.L1 = { name: 'L1', size: [256, 256], base: BASE,
  parts: [aux('dustL', 'fx/dust', [60, 60], { x: -70, y: 104, z: 0 }), aux('dustR', 'fx/dust', [60, 60], { x: 70, y: 104, z: 0 }),
    glyph('sym/10'), shimmer('glyph', { tint: '#c8fff6' }), aux('spark', 'fx/glint', [90, 90], { x: 46, y: -40, z: 7, blend: 'add', tint: '#9ffcf0' })],
  clips: {
    land: { dur: 0.42, tracks: { $root: { sx: [[0, 0.9], [0.06, 1.16, 'out'], [0.14, 0.94], [0.22, 1.06], [0.3, 0.98], [0.42, 1]], sy: [[0, 1.1], [0.06, 0.86, 'out'], [0.14, 1.05], [0.22, 0.95], [0.3, 1.02], [0.42, 1]] } }, build: [['puff', { part: 'dustL', at: 0.02, dur: 0.32, rise: 6, drift: -18, from: 0.4, to: 1.1, peak: 0.55 }], ['puff', { part: 'dustR', at: 0.02, dur: 0.32, rise: 6, drift: 18, from: 0.4, to: 1.1, peak: 0.55 }]] },
    idle: { dur: 4.2, loop: true, build: [['shimmerSweep', { part: 'shine', at: 2.6, dur: 0.9, peak: 0.5 }]], tracks: { $root: { sy: [[0, 1], [1.4, 1.02], [2.8, 1], [4.2, 1]] } } },
    // chew: squeezed from the sides three times (each bite harder), then it springs up tall and settles
    win: { dur: 1.18,
      tracks: { $root: {
        sx: [[0, 1], [0.12, 1.06], [0.22, 0.78, 'quadIn'], [0.3, 1.04, 'out'], [0.4, 0.76, 'quadIn'], [0.48, 1.06, 'out'], [0.58, 0.72, 'quadIn'], [0.7, 0.9, BEZ], [0.86, 1.04], [1.0, 0.99], [1.14, 1]],
        sy: [[0, 1], [0.12, 0.93], [0.22, 1.12, 'quadIn'], [0.3, 0.97, 'out'], [0.4, 1.14, 'quadIn'], [0.48, 0.96, 'out'], [0.58, 1.16, 'quadIn'], [0.7, 1.24, BEZ], [0.86, 0.95], [1.0, 1.015], [1.14, 1]],
        y: [[0.58, 0], [0.7, -14, 'out'], [0.84, 0, 'quadIn']] } },
      build: [['shimmerSweep', { part: 'shine', at: 0.66, dur: 0.4, peak: 0.9 }], ['glint', { part: 'spark', at: 0.7, dur: 0.32, scale: 1.3, spin: 80 }],
        ['puff', { part: 'dustL', at: 0.82, dur: 0.3, rise: 4, drift: -16, from: 0.4, to: 1.1, peak: 0.5 }], ['puff', { part: 'dustR', at: 0.82, dur: 0.3, rise: 4, drift: 16, from: 0.4, to: 1.1, peak: 0.5 }]],
      events: [[0.2, 'sfx', 'sym_low'], [0.7, 'fx', 'isilti', { part: 'spark', adet: 6, renk: '#7ff3e4' }]] },
    dim: DIM, pop: POP(1.24),
  } };

// ================================================================= L2 "J" (yellow-green): coils and springs up high
D.L2 = { name: 'L2', size: [256, 256], base: BASE,
  parts: [aux('ring', 'fx/glow_gold', [180, 70], { x: 0, y: 104, z: 0, blend: 'add', tint: '#d8ff5a' }), glyph('sym/J'), shimmer('glyph', { tint: '#f4ffb8', rot: -18 })],
  clips: {
    land: { dur: 0.44, tracks: { $root: { sy: [[0, 1.06], [0.07, 0.84, 'out'], [0.16, 1.1], [0.28, 0.97], [0.44, 1]], sx: [[0, 0.96], [0.07, 1.1, 'out'], [0.16, 0.94], [0.28, 1.02], [0.44, 1]], y: [[0.1, 0], [0.2, -12, 'quadOut'], [0.32, 0, 'quadIn']] } } },
    idle: { dur: 3.6, loop: true, tracks: { $root: { y: [[0, 0], [2.2, 0], [2.45, -6, 'quadOut'], [2.7, 0, 'quadIn'], [3.6, 0]], sy: [[0, 1], [2.15, 1], [2.2, 0.96], [2.3, 1.03], [2.7, 0.98], [2.8, 1], [3.6, 1]] } } },
    win: { dur: 1.12,
      build: [['hop', { at: 0, dur: 0.72, height: 62, squash: 0.24, anticip: 0.3, land: 0.22 }], ['shimmerSweep', { part: 'shine', at: 0.3, dur: 0.42, peak: 0.85 }]],
      tracks: { $root: { y: { layers: [[[0.72, 0], [0.8, -9, 'quadOut'], [0.9, 0, 'quadIn'], [0.96, -3, 'quadOut'], [1.04, 0, 'quadIn']]] } },
        ring: { alpha: [[0.56, 0], [0.6, 0.9, 'out'], [0.95, 0]], sx: [[0.56, 0.3], [0.95, 1.5, 'out']], sy: [[0.56, 0.3], [0.95, 1.3, 'out']] } },
      events: [[0.28, 'sfx', 'sym_low'], [0.6, 'fx', 'halka', { part: 'ring', renk: '#c8f53c' }]] },
    dim: DIM, pop: POP(1.2, 0.3),
  } };

// ================================================================= L3 "Q" (magenta): jelly ring, light bursts from the hole
D.L3 = { name: 'L3', size: [256, 256], base: BASE,
  parts: [aux('core', 'fx/glow_gold', [130, 130], { x: -4, y: -10, z: 0, blend: 'add', tint: '#ff6ac8' }), glyph('sym/Q'),
    aux('flare', 'fx/glint', [130, 130], { x: -4, y: -10, z: 7, blend: 'add', tint: '#ffd0ec' })],
  clips: {
    land: { dur: 0.46, build: [['jiggle', { at: 0.03, dur: 0.42, amount: 0.1, waves: 2 }]] },
    idle: { dur: 4.4, loop: true, tracks: { core: { alpha: [[0, 0.15], [1.1, 0.4], [2.2, 0.15], [3.3, 0.4], [4.4, 0.15]], sx: [[0, 0.7], [2.2, 0.85], [4.4, 0.7]], sy: [[0, 0.7], [2.2, 0.85], [4.4, 0.7]] } } },
    win: { dur: 1.24,
      tracks: { $root: { sx: { layers: [[[0, 1], [0.18, 0.84, 'sine'], [0.36, 1.28, BEZ], [0.42, 1.28]], [[0.42, 1], [0.62, 1 / 1.28, 'sine']]] },
                         sy: { layers: [[[0, 1], [0.18, 1.12, 'sine'], [0.36, 0.9, BEZ], [0.42, 0.9]], [[0.42, 1], [0.62, 1 / 0.9, 'sine']]] } },
        core: { alpha: [[0.14, 0], [0.36, 1, 'out'], [0.7, 0.6], [1.12, 0]], sx: [[0.14, 0.5], [0.36, 1.4, 'out'], [1.12, 0.8]], sy: [[0.14, 0.5], [0.36, 1.4, 'out'], [1.12, 0.8]] } },
      build: [['jiggle', { at: 0.42, dur: 0.76, amount: 0.15, waves: 3 }], ['glint', { part: 'flare', at: 0.3, dur: 0.46, scale: 1.7, spin: 50 }]],
      events: [[0.3, 'sfx', 'sym_low'], [0.36, 'fx', 'isilti', { part: 'core', adet: 6, renk: '#ff6ac8' }]] },
    dim: DIM, pop: POP(1.26),
  } };

// ================================================================= L4 "K" (orange-red): rises stiff and stamps down
D.L4 = { name: 'L4', size: [256, 256], base: BASE,
  parts: [aux('dustL', 'fx/dust', [70, 70], { x: -76, y: 104, z: 0 }), aux('dustR', 'fx/dust', [70, 70], { x: 76, y: 104, z: 0 }), glyph('sym/K'),
    shimmer('glyph', { tint: '#ffe0c8', rot: -26, size: [40, 320] }), aux('spark', 'fx/glint', [80, 80], { x: 60, y: -150, z: 7, blend: 'add', tint: '#ffd2a0' })],
  clips: {
    land: { dur: 0.36, build: [['squashLand', { dur: 0.34, amount: 0.1, rebound: 0.3, stretch: 0.03 }], ['puff', { part: 'dustL', at: 0.01, dur: 0.3, rise: 4, drift: -22, from: 0.4, to: 1.2, peak: 0.6 }], ['puff', { part: 'dustR', at: 0.01, dur: 0.3, rise: 4, drift: 22, from: 0.4, to: 1.2, peak: 0.6 }]] },
    idle: { dur: 5, loop: true, build: [['shimmerSweep', { part: 'shine', at: 3.3, dur: 0.8, peak: 0.45 }]] },
    win: { dur: 1.06,
      tracks: { $root: { y: [[0, 0], [0.16, 4, 'sine'], [0.44, -36, 'out'], [0.56, -38], [0.64, 0, 'quadIn'], [0.72, -6, 'quadOut'], [0.8, 0, 'quadIn']],
        sy: [[0, 1], [0.16, 0.9], [0.44, 1.12, 'out'], [0.6, 1.08], [0.66, 0.78, 'quadIn'], [0.76, 1.06, 'out'], [0.88, 0.98], [1.0, 1]],
        sx: [[0, 1], [0.16, 1.07], [0.44, 0.93, 'out'], [0.6, 0.95], [0.66, 1.2, 'quadIn'], [0.76, 0.96, 'out'], [0.88, 1.015], [1.0, 1]] } },
      build: [['puff', { part: 'dustL', at: 0.64, dur: 0.36, rise: 8, drift: -30, from: 0.5, to: 1.5, peak: 0.75 }], ['puff', { part: 'dustR', at: 0.64, dur: 0.36, rise: 8, drift: 30, from: 0.5, to: 1.5, peak: 0.75 }],
        ['glint', { part: 'spark', at: 0.4, dur: 0.3, scale: 1.2, spin: -70 }], ['shimmerSweep', { part: 'shine', at: 0.66, dur: 0.34, peak: 0.8 }]],
      events: [[0.64, 'sfx', 'sym_low'], [0.64, 'fx', 'toz', { part: 'dustL', adet: 6 }], [0.64, 'fx', 'sarsinti', { guc: 2 }]] },
    dim: DIM, pop: POP(1.18, 0.3),
  } };

// ================================================================= L5 "A" (sun yellow): grows tall, a column of light
D.L5 = { name: 'L5', size: [256, 256], base: BASE,
  parts: [aux('column', 'fx/beam', [120, 300], { x: 0, y: -20, z: 0, blend: 'add', tint: '#ffd76a' }), glyph('sym/A'), shimmer('glyph', { tint: '#fff2b8' }),
    aux('star', 'fx/glint', [100, 100], { x: 0, y: -170, z: 7, blend: 'add', tint: '#fff0a0' })],
  clips: {
    land: { dur: 0.42, tracks: { $root: { sy: [[0, 1.12], [0.08, 0.9, 'out'], [0.2, 1.08], [0.3, 0.98], [0.42, 1]], sx: [[0, 0.92], [0.08, 1.08, 'out'], [0.2, 0.95], [0.3, 1.01], [0.42, 1]] } } },
    idle: { dur: 3.8, loop: true, tracks: { column: { alpha: [[0, 0], [1.8, 0], [2.4, 0.28], [3.2, 0], [3.8, 0]] } }, build: [['shimmerSweep', { part: 'shine', at: 2.2, dur: 0.9, peak: 0.5, dir: -1 }]] },
    win: { dur: 1.3,
      tracks: { $root: { sy: [[0, 1], [0.2, 0.88, 'sine'], [0.48, 1.32, BEZ], [0.68, 1.3], [0.86, 0.94], [1.02, 1.03], [1.18, 1]],
                         sx: [[0, 1], [0.2, 1.08, 'sine'], [0.48, 0.86, BEZ], [0.68, 0.88], [0.86, 1.05], [1.02, 0.99], [1.18, 1]] },
        column: { alpha: [[0.3, 0], [0.5, 0.85, 'out'], [0.8, 0.6], [1.2, 0]], sy: [[0.3, 0.4], [0.5, 1.2, 'out'], [1.2, 1.3]] } },
      build: [['glint', { part: 'star', at: 0.46, dur: 0.4, scale: 1.5, spin: 90 }], ['shimmerSweep', { part: 'shine', at: 0.42, dur: 0.5, peak: 0.95, dir: -1 }]],
      events: [[0.4, 'sfx', 'sym_low'], [0.5, 'fx', 'isilti', { part: 'star', adet: 8, renk: '#ffe27a' }]] },
    dim: DIM, pop: POP(1.22),
  } };

// ================================================================= H4 goblet (ruby): wine swells over the rim and splashes
D.H4 = { name: 'H4', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_gold', [220, 220], { x: 0, y: -30, z: 0, blend: 'add', tint: '#ff4060' }), glyph('sym/goblet'), shimmer('glyph', { tint: '#ffd0d8' }),
    aux('d1', 'fx/drop_wine', [40, 40], { x: -20, y: -96, z: 5 }), aux('d2', 'fx/drop_wine', [34, 34], { x: 14, y: -100, z: 5 }), aux('d3', 'fx/drop_wine', [30, 30], { x: 30, y: -94, z: 5 }),
    aux('rim', 'fx/glint', [110, 110], { x: 34, y: -88, z: 7, blend: 'add', tint: '#ffe8a0' })],
  clips: {
    land: { dur: 0.44, tracks: { $root: { sx: { layers: [[[0.2, 1], [0.3, 1.04], [0.44, 1]]] } } }, build: [['squashLand', { dur: 0.24, amount: 0.16, rebound: 0.2, stretch: 0.02 }], ['puff', { part: 'd2', at: 0.04, dur: 0.3, rise: 18, drift: 6, from: 0.5, to: 0.8, peak: 0.8 }]] },
    idle: { dur: 4.6, loop: true, build: [['shimmerSweep', { part: 'shine', at: 3.0, dur: 0.9, peak: 0.5 }], ['glint', { part: 'rim', at: 1.4, dur: 0.4, scale: 0.8, spin: 40 }]] },
    // the goblet sinks, fills (it stretches up while the wine swells), the wine splashes over the rim, it settles
    win: { dur: 1.32,
      tracks: { $root: { sy: [[0, 1], [0.2, 0.86, 'sine'], [0.52, 1.22, 'inOut'], [0.62, 1.24], [0.74, 0.9, 'out'], [0.9, 1.05], [1.06, 0.99], [1.22, 1]],
                         sx: [[0, 1], [0.2, 1.08, 'sine'], [0.52, 0.9, 'inOut'], [0.62, 0.89], [0.74, 1.08, 'out'], [0.9, 0.97], [1.06, 1.005], [1.22, 1]] },
        glow: { alpha: [[0.2, 0], [0.56, 0.75, 'out'], [1.2, 0]], sx: [[0.2, 0.6], [0.6, 1.2, 'out'], [1.2, 1]], sy: [[0.2, 0.6], [0.6, 1.2, 'out'], [1.2, 1]] } },
      build: [['puff', { part: 'd1', at: 0.6, dur: 0.6, rise: 110, drift: -50, from: 0.6, to: 1, peak: 1 }], ['puff', { part: 'd2', at: 0.62, dur: 0.62, rise: 140, drift: 12, from: 0.6, to: 1, peak: 1 }],
        ['puff', { part: 'd3', at: 0.66, dur: 0.56, rise: 100, drift: 54, from: 0.6, to: 1, peak: 1 }], ['glint', { part: 'rim', at: 0.6, dur: 0.34, scale: 1.3, spin: 60 }],
        ['shimmerSweep', { part: 'shine', at: 0.3, dur: 0.5, peak: 0.9 }]],
      events: [[0.3, 'sfx', 'sym_goblet'], [0.62, 'fx', 'damla', { part: 'd2', adet: 8, renk: '#c0182e' }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= H3 potion (emerald): the cork shoots out, foam bubbles up
const POT = [128, FOOT];
D.H3 = { name: 'H3', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_gold', [200, 200], { x: 0, y: -20, z: 0, blend: 'add', tint: '#3dff7a' }),
    glyph('sym/potion_body', { name: 'body' }),
    child('cork', 'sym/potion_cork', POT, 115.8, 85.1, { parent: 'body', z: 4, arc: [-40, 40] }),
    shimmer('body', { tint: '#c8ffd8' }),
    aux('b1', 'fx/bubble', [34, 34], { x: -14, y: -112, z: 5 }), aux('b2', 'fx/bubble', [26, 26], { x: 12, y: -116, z: 5 }), aux('b3', 'fx/bubble', [22, 22], { x: 2, y: -104, z: 5 }),
    aux('pop', 'fx/glint', [100, 100], { x: -10, y: -150, z: 7, blend: 'add', tint: '#d8ffe0' })],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.38, amount: 0.13, rebound: 0.5, stretch: 0.05 }]], tracks: { cork: { y: [[0.05, 0], [0.12, -8, 'out'], [0.24, 0, 'quadIn']], rot: [[0.05, 0], [0.12, 8], [0.24, 0]] } } },
    idle: { dur: 3.4, loop: true, build: [['puff', { part: 'b3', at: 1.2, dur: 1.0, rise: 30, drift: 4, from: 0.5, to: 0.9, peak: 0.6 }], ['puff', { part: 'b2', at: 2.0, dur: 0.9, rise: 26, drift: -4, from: 0.4, to: 0.8, peak: 0.5 }]],
      tracks: { cork: { rot: [[0, 0], [2.9, 0], [3.0, 4], [3.1, -3], [3.2, 0], [3.4, 0]] } } },
    win: { dur: 1.3,
      tracks: { $root: { sy: [[0, 1], [0.22, 0.86, 'sine'], [0.32, 1.12, 'out'], [0.5, 1.02], [0.94, 1], [1.02, 0.95, 'quadIn'], [1.12, 1.02], [1.24, 1]],
                         sx: [[0, 1], [0.22, 1.1, 'sine'], [0.32, 0.92, 'out'], [0.5, 0.99], [0.94, 1], [1.02, 1.05, 'quadIn'], [1.12, 0.99], [1.24, 1]] },
        cork: { y: [[0, 0], [0.22, 6, 'sine'], [0.42, -80, 'sine'], [0.58, -92, 'quadOut'], [0.94, 0, 'quadIn'], [1.04, -10, 'quadOut'], [1.14, 0, 'quadIn']],
                rot: [[0, 0], [0.36, -18], [0.56, 32], [0.94, 0], [1.04, 6], [1.14, 0]] },
        glow: { alpha: [[0.26, 0], [0.4, 0.8, 'out'], [1.2, 0]] } },
      build: [['puff', { part: 'b1', at: 0.32, dur: 0.7, rise: 80, drift: -24, from: 0.5, to: 1.1, peak: 1 }], ['puff', { part: 'b2', at: 0.38, dur: 0.66, rise: 96, drift: 18, from: 0.5, to: 1.2, peak: 1 }],
        ['puff', { part: 'b3', at: 0.44, dur: 0.6, rise: 70, drift: 4, from: 0.5, to: 1.1, peak: 1 }], ['glint', { part: 'pop', at: 0.3, dur: 0.3, scale: 1.4, spin: 70 }], ['shimmerSweep', { part: 'shine', at: 0.5, dur: 0.45, peak: 0.8 }]],
      events: [[0.28, 'sfx', 'sym_potion'], [0.3, 'fx', 'kopuk', { part: 'pop', adet: 10, renk: '#5dff8a' }]] },
    dim: DIM, pop: POP(1.22),
  } };

// ================================================================= H2 sapphire: turns its light, the facets flash one by one
D.H2 = { name: 'H2', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_teal', [230, 230], { x: 0, y: -16, z: 0, blend: 'add', tint: '#4a7dff' }), glyph('sym/gem'), shimmer('glyph', { tint: '#e8f0ff', size: [70, 330], rot: 30 }),
    aux('f1', 'fx/glint', [80, 80], { x: -50, y: -60, z: 7, blend: 'add', tint: '#cfe0ff' }), aux('f2', 'fx/glint', [100, 100], { x: 42, y: -24, z: 7, blend: 'add', tint: '#ffffff' }),
    aux('f3', 'fx/glint', [70, 70], { x: -6, y: 50, z: 7, blend: 'add', tint: '#b8d0ff' })],
  clips: {
    land: { dur: 0.38, tracks: { $root: { y: [[0, -6], [0.05, 0, 'quadIn'], [0.16, -3, 'out'], [0.26, 0, 'quadIn']] } }, build: [['squashLand', { dur: 0.36, amount: 0.07, rebound: 0.3, stretch: 0.02 }], ['glint', { part: 'f2', at: 0.06, dur: 0.24, scale: 0.8, spin: 50 }]] },
    idle: { dur: 3.9, loop: true, build: [['shimmerSweep', { part: 'shine', at: 1.6, dur: 1.1, peak: 0.55 }], ['glint', { part: 'f1', at: 3.0, dur: 0.36, scale: 0.7, spin: 40 }]] },
    // sinks a little and draws the light in (glow shrinks), then rises and throws it out facet by facet, hovering, then lands
    win: { dur: 1.36,
      tracks: { $root: { y: [[0, 0], [0.2, 5, 'sine'], [0.5, -42, 'inOut'], [0.86, -44], [1.08, 0, 'quadIn'], [1.16, -5, 'quadOut'], [1.24, 0, 'quadIn']],
                         sy: [[0, 1], [0.2, 0.93], [0.5, 1.06, 'inOut'], [0.86, 1.05], [1.1, 0.95, 'quadIn'], [1.22, 1.01], [1.32, 1]],
                         sx: [[0, 1], [0.2, 1.05], [0.5, 0.97, 'inOut'], [0.86, 0.97], [1.1, 1.04, 'quadIn'], [1.22, 0.995], [1.32, 1]] },
        glow: { alpha: [[0, 0], [0.2, 0.4], [0.5, 0.95, 'out'], [0.9, 0.7], [1.3, 0]], sx: [[0, 0.8], [0.2, 0.55], [0.5, 1.3, 'out'], [1.3, 1.1]], sy: [[0, 0.8], [0.2, 0.55], [0.5, 1.3, 'out'], [1.3, 1.1]] } },
      build: [['shimmerSweep', { part: 'shine', at: 0.42, dur: 0.5, peak: 1 }], ['glint', { part: 'f1', at: 0.48, dur: 0.3, scale: 1.3, spin: 70 }],
        ['glint', { part: 'f2', at: 0.6, dur: 0.34, scale: 1.5, spin: -60 }], ['glint', { part: 'f3', at: 0.72, dur: 0.3, scale: 1.2, spin: 80 }]],
      events: [[0.44, 'sfx', 'sym_gem'], [0.6, 'fx', 'isilti', { part: 'f2', adet: 10, renk: '#9ec0ff' }]] },
    dim: DIM, pop: POP(1.18),
  } };

// ================================================================= H1 crystal skull (ivory): the jaw chatters, the head bobs
const SK = [128, 128];                                // the jaw is a root part: offset from the cell centre
D.H1 = { name: 'H1', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_teal', [210, 210], { x: 0, y: -30, z: 0, blend: 'add', tint: '#b9f2ff' }),
    child('jaw', 'sym/skull_jaw', SK, 53.0, 165.2, { z: 1, arc: [-4, 16] }),
    glyph('sym/skull_head', { name: 'head', z: 2 }), shimmer('head', { tint: '#ffffff' }),
    aux('eyeL', 'fx/glint', [60, 60], { x: -36, y: -78, z: 7, blend: 'add', tint: '#9ff4ff' }), aux('eyeR', 'fx/glint', [60, 60], { x: 34, y: -78, z: 7, blend: 'add', tint: '#9ff4ff' })],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.38, amount: 0.12, rebound: 0.45, stretch: 0.04 }]], tracks: { jaw: { rot: [[0.03, 0], [0.1, 10, 'out'], [0.22, 0, 'quadIn'], [0.28, 3], [0.36, 0]] } } },
    idle: { dur: 4.8, loop: true, tracks: { jaw: { rot: [[0, 0], [3.2, 0], [3.3, 6], [3.4, 0], [3.5, 5], [3.6, 0], [4.8, 0]] } }, build: [['glint', { part: 'eyeL', at: 1.4, dur: 0.3, scale: 0.6, spin: 30 }]] },
    win: { dur: 1.3,
      tracks: { $root: { y: [[0, 0], [0.18, 6, 'sine'], [0.42, -34, 'out'], [0.86, -28], [1.04, 0, 'quadIn'], [1.12, -5], [1.2, 0]],
                         sy: [[0, 1], [0.18, 0.92], [0.4, 1.06, 'out'], [0.86, 1.04], [1.06, 0.95, 'quadIn'], [1.2, 1.01], [1.28, 1]],
                         sx: [[0, 1], [0.18, 1.05], [0.4, 0.97, 'out'], [0.86, 0.98], [1.06, 1.04, 'quadIn'], [1.2, 0.995], [1.28, 1]] },
        jaw: { rot: [[0, 0], [0.18, -3], [0.4, 15, 'out'], [0.48, 2], [0.56, 14], [0.64, 2], [0.72, 13], [0.8, 2], [0.88, 11], [0.98, 0], [1.08, 4], [1.18, 0]] },
        glow: { alpha: [[0.3, 0], [0.44, 0.6, 'out'], [1.2, 0]] } },
      build: [['glint', { part: 'eyeL', at: 0.36, dur: 0.36, scale: 1.3, spin: 60 }], ['glint', { part: 'eyeR', at: 0.4, dur: 0.36, scale: 1.3, spin: -60 }], ['shimmerSweep', { part: 'shine', at: 0.5, dur: 0.44, peak: 0.85 }]],
      events: [[0.38, 'sfx', 'sym_skull'], [0.4, 'fx', 'isilti', { part: 'eyeL', adet: 6, renk: '#bff6ff' }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= W gold denture: the top plate lifts and clacks
const WB = [128, FOOT];
D.W = { name: 'W', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_gold', [240, 240], { x: 0, y: -20, z: 0, blend: 'add', tint: '#ffcf4a' }),
    glyph('sym/wild_base', { name: 'base', z: 2 }),
    child('top', 'sym/wild_top', WB, 149.6, 109.1, { parent: 'base', z: 3 }),
    shimmer('base', { tint: '#fff2b0', size: [60, 330] }),
    aux('sp1', 'fx/glint', [90, 90], { x: -60, y: -80, z: 7, blend: 'add', tint: '#fff0a0' }), aux('sp2', 'fx/glint', [70, 70], { x: 66, y: -40, z: 7, blend: 'add', tint: '#ffe080' })],
  clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.3, amount: 0.2, rebound: 0.25, stretch: 0.02 }]], tracks: { $root: { y: [[0.16, 0], [0.24, -5, 'out'], [0.34, 0, 'quadIn']] }, top: { y: [[0.04, 0], [0.12, -12, 'out'], [0.22, 0, 'quadIn'], [0.28, -4], [0.34, 0]] } } },
    idle: { dur: 3.4, loop: true, tracks: { top: { y: [[0, 0], [2.4, 0], [2.5, -7], [2.6, 0], [2.7, -6], [2.8, 0], [3.4, 0]] }, glow: { alpha: [[0, 0.12], [1.7, 0.3], [3.4, 0.12]] } } },
    win: { dur: 1.28,
      tracks: { $root: { sy: [[0, 1], [0.18, 0.88, 'sine'], [0.34, 1.12, 'out'], [0.84, 1.06], [1.0, 0.95], [1.14, 1.01], [1.24, 1]],
                         sx: [[0, 1], [0.18, 1.08, 'sine'], [0.34, 0.95, 'out'], [0.84, 0.97], [1.0, 1.04], [1.14, 0.995], [1.24, 1]],
                         y: [[0.18, 0], [0.34, -28, 'out'], [0.84, -22], [1.0, 0, 'quadIn']] },
        top: { y: [[0, 0], [0.18, 4], [0.32, -40, 'out'], [0.42, 0, 'quadIn'], [0.5, -34, 'out'], [0.6, 0, 'quadIn'], [0.68, -28, 'out'], [0.78, 0, 'quadIn'], [0.9, -10], [1.0, 0]] },
        glow: { alpha: [[0.2, 0.1], [0.36, 0.95, 'out'], [1.2, 0.1]], sx: [[0.2, 0.8], [0.4, 1.25, 'out'], [1.2, 0.9]], sy: [[0.2, 0.8], [0.4, 1.25, 'out'], [1.2, 0.9]] } },
      build: [['glint', { part: 'sp1', at: 0.4, dur: 0.32, scale: 1.4, spin: 80 }], ['glint', { part: 'sp2', at: 0.58, dur: 0.3, scale: 1.2, spin: -70 }], ['shimmerSweep', { part: 'shine', at: 0.36, dur: 0.48, peak: 1 }]],
      events: [[0.32, 'sfx', 'sym_wild'], [0.42, 'fx', 'isilti', { part: 'sp1', adet: 8, renk: '#ffd24a' }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= S padlock (BONUS): the shackle springs open, light from the keyhole
const SB = [128, 128];                                // the shackle is a root part: offset from the cell centre
D.S = { name: 'S', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_teal', [250, 250], { x: 0, y: -10, z: 0, blend: 'add', tint: '#2ef0d8' }),
    child('shackle', 'sym/bonus_shackle', SB, 127.3, 70.4, { z: 1 }),
    glyph('sym/bonus_body', { name: 'body', z: 2 }), shimmer('body', { tint: '#c8fff6' }),
    aux('key', 'fx/glint', [120, 120], { x: 0, y: -30, z: 7, blend: 'add', tint: '#7ffff0' })],
  clips: {
    land: { dur: 0.44, build: [['squashLand', { dur: 0.42, amount: 0.15, rebound: 0.55, stretch: 0.06 }], ['glint', { part: 'key', at: 0.05, dur: 0.3, scale: 0.9, spin: 60 }]],
      tracks: { shackle: { y: [[0.03, 0], [0.11, -14, 'out'], [0.22, 0, 'quadIn'], [0.28, -4], [0.36, 0]] }, glow: { alpha: [[0, 0.8], [0.4, 0]] } } },
    idle: { dur: 3.2, loop: true, tracks: { glow: { alpha: [[0, 0.12], [1.6, 0.34], [3.2, 0.12]], sx: [[0, 0.8], [1.6, 0.9], [3.2, 0.8]], sy: [[0, 0.8], [1.6, 0.9], [3.2, 0.8]] } } },
    anticipate: { dur: 0.6, loop: true,
      tracks: { shackle: { y: [[0, -3], [0.15, -8, 'sine'], [0.3, -3, 'sine'], [0.45, -9, 'sine'], [0.6, -3, 'sine']] }, glow: { alpha: [[0, 0.5], [0.3, 0.9], [0.6, 0.5]] },
        $root: { sy: [[0, 1.02], [0.15, 1.05], [0.3, 1.02], [0.45, 1.055], [0.6, 1.02]], sx: [[0, 0.99], [0.15, 0.975], [0.3, 0.99], [0.45, 0.97], [0.6, 0.99]] } } },
    win: { dur: 1.3,
      tracks: { $root: { sy: [[0, 1], [0.2, 0.88, 'sine'], [0.36, 1.08, 'out'], [0.9, 1.04], [1.04, 0.95], [1.18, 1.01], [1.26, 1]],
                         sx: [[0, 1], [0.2, 1.07, 'sine'], [0.36, 0.96, 'out'], [0.9, 0.98], [1.04, 1.04], [1.18, 0.995], [1.26, 1]], y: [[0.2, 0], [0.38, -18, 'out'], [0.9, -14], [1.04, 0, 'quadIn']] },
        shackle: { y: [[0, 0], [0.2, 4], [0.36, -46, BEZ], [0.84, -44], [1.0, 0, 'quadIn'], [1.08, -6, 'quadOut'], [1.16, 0, 'quadIn']] },
        glow: { alpha: [[0.2, 0.2], [0.38, 1, 'out'], [1.2, 0.15]], sx: [[0.2, 0.7], [0.42, 1.3, 'out'], [1.2, 0.9]], sy: [[0.2, 0.7], [0.42, 1.3, 'out'], [1.2, 0.9]] } },
      build: [['glint', { part: 'key', at: 0.34, dur: 0.46, scale: 1.6, spin: 60 }], ['shimmerSweep', { part: 'shine', at: 0.4, dur: 0.46, peak: 0.9 }]],
      events: [[0.34, 'sfx', 'sym_lock'], [0.38, 'fx', 'isilti', { part: 'key', adet: 10, renk: '#6ffff0' }]] },
    dim: { dur: 0.2, build: [['dim', { dur: 0.18, tint: '#7a7488', scale: 0.98 }]] }, pop: POP(1.2),
  } };

// every idle also breathes slowly (2-3 % height, its own amount and phase): the board is never a still picture
const NEFES = { L1: 0.022, L2: 0.026, L3: 0.024, L4: 0.018, L5: 0.028, H4: 0.024, H3: 0.026, H2: 0.02, H1: 0.022, W: 0.026, S: 0.024 };
for (const [id, d] of Object.entries(D)) {
  const c = d.clips.idle, T = c.dur, a = NEFES[id], tr = c.tracks = c.tracks || {}, r = tr.$root = tr.$root || {};
  const breath = [[0, 1], [T * 0.25, 1 + a], [T * 0.5, 1], [T * 0.75, 1 + a * 0.7], [T, 1]];
  if (r.sy) r.sy = { layers: [r.sy.layers ? r.sy.layers[0] : r.sy, breath] }; else r.sy = breath;
  const bx = breath.map(([t, v]) => [t, 1 - (v - 1) * 0.5]); if (r.sx) r.sx = { layers: [r.sx.layers ? r.sx.layers[0] : r.sx, bx] }; else r.sx = bx;
}
fs.mkdirSync(OUT, { recursive: true });
for (const [id, d] of Object.entries(D)) fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify(d, null, 1) + '\n');
console.log('written: ' + Object.keys(D).join(' '));
