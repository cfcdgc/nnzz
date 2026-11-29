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

// v0.3.0 (the review: "the symbol win animations could be improved"): every win is a longer, bigger story with its own action,
// and every symbol now has an "echo": a copy of its own painting that flashes out behind it at the moment of the action (a
// burst of its own colour, not a generic glow). Letters hop and squash with a light sweep, each in its own way; the high
// symbols do their own thing (the goblet slops and wobbles, the cork shoots, the sapphire spins, the skull chatters and rocks,
// the denture clacks and spits coins, the padlock springs open). Wild and Bonus also land with a ring of their colour.
const echo = (tex, tint, o) => aux('echo', tex, [256, 256], Object.assign({ x: 0, y: 0, z: 1, blend: 'add', tint }, o || {}));
const echoTr = (at, dur, peak, grow) => ({ alpha: [[at, 0], [+(at + 0.04).toFixed(3), peak, 'out'], [+(at + dur).toFixed(3), 0]], sx: [[at, 1], [+(at + dur).toFixed(3), grow, 'out']], sy: [[at, 1], [+(at + dur).toFixed(3), grow, 'out']] });
// a turn about the vertical axis (a coin turning): sx follows cos, sampled every 1/8 turn
// (|cos|, never negative: a mirrored picture would read as a 180 degree flip; it narrows to its edge and widens again)
const spinY = (at, dur, turns) => { const k = [], n = 16 * turns; for (let i = 0; i <= n; i++) k.push([+(at + dur * i / n).toFixed(3), +Math.max(0.08, Math.abs(Math.cos(2 * Math.PI * i / 16))).toFixed(3), 'sine']); k[0] = [at, 1]; return k; };

// ================================================================= L1 "10" (turquoise): chewed twice, pops up spinning, lands
D.L1 = { name: 'L1', size: [256, 256], base: BASE,
  parts: [aux('dustL', 'fx/dust', [60, 60], { x: -70, y: 104, z: 0 }), aux('dustR', 'fx/dust', [60, 60], { x: 70, y: 104, z: 0 }), echo('sym/10', '#3ff0dc'),
    glyph('sym/10'), shimmer('glyph', { tint: '#c8fff6' }), aux('spark', 'fx/glint', [90, 90], { x: 46, y: -40, z: 7, blend: 'add', tint: '#9ffcf0' })],
  clips: {
    land: { dur: 0.42, tracks: { $root: { sx: [[0, 0.9], [0.06, 1.16, 'out'], [0.14, 0.94], [0.22, 1.06], [0.3, 0.98], [0.42, 1]], sy: [[0, 1.1], [0.06, 0.86, 'out'], [0.14, 1.05], [0.22, 0.95], [0.3, 1.02], [0.42, 1]] } }, build: [['puff', { part: 'dustL', at: 0.02, dur: 0.32, rise: 6, drift: -18, from: 0.4, to: 1.1, peak: 0.55 }], ['puff', { part: 'dustR', at: 0.02, dur: 0.32, rise: 6, drift: 18, from: 0.4, to: 1.1, peak: 0.55 }]] },
    idle: { dur: 4.2, loop: true, build: [['shimmerSweep', { part: 'shine', at: 2.6, dur: 0.9, peak: 0.5 }]], tracks: { $root: { sy: [[0, 1], [1.4, 1.02], [2.8, 1], [4.2, 1]] } } },
    win: { dur: 1.3,
      tracks: { $root: {
        sx: { layers: [[[0, 1], [0.1, 0.8, 'quadIn'], [0.18, 1.06, 'out'], [0.28, 0.76, 'quadIn'], [0.36, 1.08, 'out'], [0.48, 0.9, 'out'], [0.86, 1], [0.92, 1.22, 'quadIn'], [1.02, 0.95, 'out'], [1.14, 1.02], [1.28, 1]], spinY(0.5, 0.36, 1)] },
        sy: [[0, 1], [0.1, 1.12, 'quadIn'], [0.18, 0.96, 'out'], [0.28, 1.14, 'quadIn'], [0.36, 0.86, 'out'], [0.48, 1.16, 'out'], [0.7, 1.0], [0.86, 1.04], [0.92, 0.8, 'quadIn'], [1.02, 1.06, 'out'], [1.14, 0.98], [1.28, 1]],
        y: [[0.36, 0], [0.48, -12, 'out'], [0.66, -42, 'quadOut'], [0.86, 0, 'quadIn'], [0.96, -6, 'quadOut'], [1.04, 0, 'quadIn']] },
        echo: echoTr(0.88, 0.4, 0.6, 1.5) },
      build: [['shimmerSweep', { part: 'shine', at: 0.9, dur: 0.38, peak: 0.95 }], ['glint', { part: 'spark', at: 0.64, dur: 0.32, scale: 1.4, spin: 80 }],
        ['puff', { part: 'dustL', at: 0.88, dur: 0.32, rise: 4, drift: -20, from: 0.4, to: 1.2, peak: 0.6 }], ['puff', { part: 'dustR', at: 0.88, dur: 0.32, rise: 4, drift: 20, from: 0.4, to: 1.2, peak: 0.6 }]],
      events: [[0.1, 'sfx', 'sym_low'], [0.66, 'fx', 'isilti', { part: 'spark', adet: 6, renk: '#7ff3e4' }], [0.88, 'fx', 'halka', { part: 'echo', renk: '#3ff0dc' }]] },
    dim: DIM, pop: POP(1.24),
  } };

// ================================================================= L2 "J" (yellow-green): coils deep, pogos up high with a tilt, bounces twice
D.L2 = { name: 'L2', size: [256, 256], base: BASE,
  parts: [aux('ring', 'fx/glow_gold', [180, 70], { x: 0, y: 104, z: 0, blend: 'add', tint: '#d8ff5a' }), echo('sym/J', '#c8ff3a'), glyph('sym/J'), shimmer('glyph', { tint: '#f4ffb8', rot: -18 })],
  clips: {
    land: { dur: 0.44, tracks: { $root: { sy: [[0, 1.06], [0.07, 0.84, 'out'], [0.16, 1.1], [0.28, 0.97], [0.44, 1]], sx: [[0, 0.96], [0.07, 1.1, 'out'], [0.16, 0.94], [0.28, 1.02], [0.44, 1]], y: [[0.1, 0], [0.2, -12, 'quadOut'], [0.32, 0, 'quadIn']] } } },
    idle: { dur: 3.6, loop: true, tracks: { $root: { y: [[0, 0], [2.2, 0], [2.45, -6, 'quadOut'], [2.7, 0, 'quadIn'], [3.6, 0]], sy: [[0, 1], [2.15, 1], [2.2, 0.96], [2.3, 1.03], [2.7, 0.98], [2.8, 1], [3.6, 1]] } } },
    win: { dur: 1.2,
      build: [['hop', { at: 0, dur: 0.8, height: 52, squash: 0.2, anticip: 0.3, land: 0.26 }], ['hop', { at: 0.82, dur: 0.34, height: 12, squash: 0.1, anticip: 0.1, land: 0.3 }],
        ['shimmerSweep', { part: 'shine', at: 0.28, dur: 0.42, peak: 0.95 }]],
      tracks: { $root: { rot: [[0.2, 0], [0.36, -2.6, 'out'], [0.5, 2.4, 'inOut'], [0.62, 0, 'inOut']] },
        ring: { alpha: [[0.56, 0], [0.6, 0.95, 'out'], [0.95, 0]], sx: [[0.56, 0.3], [0.95, 1.6, 'out']], sy: [[0.56, 0.3], [0.95, 1.3, 'out']] },
        echo: echoTr(0.3, 0.42, 0.55, 1.45) },
      events: [[0.28, 'sfx', 'sym_low'], [0.6, 'fx', 'halka', { part: 'ring', renk: '#c8f53c' }], [0.32, 'fx', 'isilti', { part: 'echo', adet: 5, renk: '#d8ff5a' }]] },
    dim: DIM, pop: POP(1.2, 0.3),
  } };

// ================================================================= L3 "Q" (magenta): a jelly ring: squashed, it bursts light from its hole and wobbles
D.L3 = { name: 'L3', size: [256, 256], base: BASE,
  parts: [aux('core', 'fx/glow_gold', [130, 130], { x: -4, y: -10, z: 0, blend: 'add', tint: '#ff6ac8' }), echo('sym/Q', '#ff4fb8'), glyph('sym/Q'),
    shimmer('glyph', { tint: '#ffd8f0', rot: 34, size: [48, 320] }), aux('flare', 'fx/glint', [130, 130], { x: -4, y: -10, z: 7, blend: 'add', tint: '#ffd0ec' })],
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
      events: [[0.3, 'sfx', 'sym_low'], [0.36, 'fx', 'isilti', { part: 'core', adet: 8, renk: '#ff6ac8' }]] },
    dim: DIM, pop: POP(1.26),
  } };

// ================================================================= L4 "K" (orange-red): rises stiff and leaning, stamps down: shake, dust, shockwave
D.L4 = { name: 'L4', size: [256, 256], base: BASE,
  parts: [aux('dustL', 'fx/dust', [70, 70], { x: -76, y: 104, z: 0 }), aux('dustR', 'fx/dust', [70, 70], { x: 76, y: 104, z: 0 }), echo('sym/K', '#ff7a30'), glyph('sym/K'),
    shimmer('glyph', { tint: '#ffe0c8', rot: -26, size: [40, 320] }), aux('spark', 'fx/glint', [80, 80], { x: 60, y: -150, z: 7, blend: 'add', tint: '#ffd2a0' })],
  clips: {
    land: { dur: 0.36, build: [['squashLand', { dur: 0.34, amount: 0.1, rebound: 0.3, stretch: 0.03 }], ['puff', { part: 'dustL', at: 0.01, dur: 0.3, rise: 4, drift: -22, from: 0.4, to: 1.2, peak: 0.6 }], ['puff', { part: 'dustR', at: 0.01, dur: 0.3, rise: 4, drift: 22, from: 0.4, to: 1.2, peak: 0.6 }]] },
    idle: { dur: 5, loop: true, build: [['shimmerSweep', { part: 'shine', at: 3.3, dur: 0.8, peak: 0.45 }]] },
    win: { dur: 1.16,
      tracks: { $root: { y: [[0, 0], [0.16, 5, 'sine'], [0.44, -40, 'out'], [0.52, -42], [0.67, 0, 'quadIn'], [0.75, -7, 'quadOut'], [0.83, 0, 'quadIn']],
        sy: [[0, 1], [0.16, 0.88], [0.46, 1.16, 'out'], [0.6, 1.1], [0.67, 1.0], [0.72, 0.78, 'out'], [0.82, 1.06, 'out'], [0.94, 0.98], [1.06, 1]],
        sx: [[0, 1], [0.16, 1.08], [0.46, 0.91, 'out'], [0.6, 0.93], [0.67, 1.0], [0.72, 1.2, 'out'], [0.82, 0.96, 'out'], [0.94, 1.015], [1.06, 1]],
        rot: [[0.12, 0], [0.46, -2.8, 'out'], [0.62, -2.4], [0.67, 0, 'quadIn']] },
        echo: echoTr(0.66, 0.34, 0.7, 1.55) },
      build: [['puff', { part: 'dustL', at: 0.66, dur: 0.38, rise: 8, drift: -34, from: 0.5, to: 1.6, peak: 0.8 }], ['puff', { part: 'dustR', at: 0.66, dur: 0.38, rise: 8, drift: 34, from: 0.5, to: 1.6, peak: 0.8 }],
        ['glint', { part: 'spark', at: 0.42, dur: 0.3, scale: 1.3, spin: -70 }], ['shimmerSweep', { part: 'shine', at: 0.7, dur: 0.34, peak: 0.9 }]],
      events: [[0.66, 'sfx', 'sym_low'], [0.66, 'fx', 'toz', { part: 'dustL', adet: 7 }], [0.66, 'fx', 'sarsinti', { guc: 2.4 }], [0.67, 'fx', 'halka', { part: 'echo', renk: '#ff7a30' }]] },
    dim: DIM, pop: POP(1.18, 0.3),
  } };

// ================================================================= L5 "A" (sun yellow): grows tall in a column of light, a star at its peak, drops back
D.L5 = { name: 'L5', size: [256, 256], base: BASE,
  parts: [aux('column', 'fx/beam', [120, 300], { x: 0, y: -20, z: 0, blend: 'add', tint: '#ffd76a' }), echo('sym/A', '#ffd04a'), glyph('sym/A'), shimmer('glyph', { tint: '#fff2b8' }),
    aux('star', 'fx/glint', [100, 100], { x: 0, y: -170, z: 7, blend: 'add', tint: '#fff0a0' })],
  clips: {
    land: { dur: 0.42, tracks: { $root: { sy: [[0, 1.12], [0.08, 0.9, 'out'], [0.2, 1.08], [0.3, 0.98], [0.42, 1]], sx: [[0, 0.92], [0.08, 1.08, 'out'], [0.2, 0.95], [0.3, 1.01], [0.42, 1]] } } },
    idle: { dur: 3.8, loop: true, tracks: { column: { alpha: [[0, 0], [1.8, 0], [2.4, 0.28], [3.2, 0], [3.8, 0]] } }, build: [['shimmerSweep', { part: 'shine', at: 2.2, dur: 0.9, peak: 0.5, dir: -1 }]] },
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

// ================================================================= H4 goblet (ruby): wine swells over the rim and splashes, the goblet wobbles
D.H4 = { name: 'H4', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_gold', [220, 220], { x: 0, y: -30, z: 0, blend: 'add', tint: '#ff4060' }), echo('sym/goblet', '#ff3050'), glyph('sym/goblet'), shimmer('glyph', { tint: '#ffd0d8' }),
    aux('d1', 'fx/drop_wine', [40, 40], { x: -20, y: -96, z: 5 }), aux('d2', 'fx/drop_wine', [34, 34], { x: 14, y: -100, z: 5 }), aux('d3', 'fx/drop_wine', [30, 30], { x: 30, y: -94, z: 5 }),
    aux('d4', 'fx/drop_wine', [26, 26], { x: -36, y: -90, z: 5 }), aux('rim', 'fx/glint', [110, 110], { x: 34, y: -88, z: 7, blend: 'add', tint: '#ffe8a0' })],
  clips: {
    land: { dur: 0.44, tracks: { $root: { sx: { layers: [[[0.2, 1], [0.3, 1.04], [0.44, 1]]] } } }, build: [['squashLand', { dur: 0.24, amount: 0.16, rebound: 0.2, stretch: 0.02 }], ['puff', { part: 'd2', at: 0.04, dur: 0.3, rise: 18, drift: 6, from: 0.5, to: 0.8, peak: 0.8 }]] },
    idle: { dur: 4.6, loop: true, build: [['shimmerSweep', { part: 'shine', at: 3.0, dur: 0.9, peak: 0.5 }], ['glint', { part: 'rim', at: 1.4, dur: 0.4, scale: 0.8, spin: 40 }]] },
    // the goblet sinks, fills (it stretches up while the wine swells), the wine splashes over the rim, it wobbles like a full glass, settles
    win: { dur: 1.38,
      tracks: { $root: { sy: [[0, 1], [0.28, 0.82, 'sine'], [0.36, 0.84], [0.58, 1.24, 'inOut'], [0.66, 1.25], [0.76, 0.9, 'out'], [0.92, 1.04], [1.08, 0.99], [1.26, 1]],
                         sx: [[0, 1], [0.28, 1.1, 'sine'], [0.36, 1.09], [0.58, 0.89, 'inOut'], [0.66, 0.88], [0.76, 1.08, 'out'], [0.92, 0.97], [1.08, 1.005], [1.26, 1]],
                         rot: [[0.74, 0], [0.84, 2.7, 'out'], [0.96, -2.3, 'inOut'], [1.08, 1.5, 'inOut'], [1.2, -0.7, 'inOut'], [1.34, 0, 'inOut']] },
        glow: { alpha: [[0.2, 0], [0.56, 0.85, 'out'], [1.26, 0]], sx: [[0.2, 0.6], [0.6, 1.3, 'out'], [1.26, 1]], sy: [[0.2, 0.6], [0.6, 1.3, 'out'], [1.26, 1]] },
        echo: echoTr(0.62, 0.46, 0.6, 1.45) },
      build: [['puff', { part: 'd1', at: 0.6, dur: 0.62, rise: 120, drift: -56, from: 0.6, to: 1.1, peak: 1 }], ['puff', { part: 'd2', at: 0.62, dur: 0.64, rise: 150, drift: 12, from: 0.6, to: 1.1, peak: 1 }],
        ['puff', { part: 'd3', at: 0.66, dur: 0.58, rise: 108, drift: 60, from: 0.6, to: 1, peak: 1 }], ['puff', { part: 'd4', at: 0.68, dur: 0.56, rise: 90, drift: -84, from: 0.5, to: 0.9, peak: 1 }],
        ['glint', { part: 'rim', at: 0.6, dur: 0.34, scale: 1.4, spin: 60 }], ['shimmerSweep', { part: 'shine', at: 0.3, dur: 0.5, peak: 0.95 }]],
      events: [[0.3, 'sfx', 'sym_goblet'], [0.62, 'fx', 'damla', { part: 'd2', adet: 10, renk: '#c0182e' }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= H3 potion (emerald): the bottle shakes, the cork shoots out, foam boils over
const POT = [128, FOOT];
D.H3 = { name: 'H3', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_gold', [200, 200], { x: 0, y: -20, z: 0, blend: 'add', tint: '#3dff7a' }), echo('sym/potion_body', '#30ff70', { z: 0.5 }),
    glyph('sym/potion_body', { name: 'body' }),
    child('cork', 'sym/potion_cork', POT, 115.8, 85.1, { parent: 'body', z: 4, arc: [-40, 40] }),
    shimmer('body', { tint: '#c8ffd8' }),
    aux('b1', 'fx/bubble', [34, 34], { x: -14, y: -112, z: 5 }), aux('b2', 'fx/bubble', [26, 26], { x: 12, y: -116, z: 5 }), aux('b3', 'fx/bubble', [22, 22], { x: 2, y: -104, z: 5 }),
    aux('b4', 'fx/bubble', [30, 30], { x: -26, y: -100, z: 5 }), aux('b5', 'fx/bubble', [20, 20], { x: 24, y: -108, z: 5 }),
    aux('pop', 'fx/glint', [100, 100], { x: -10, y: -150, z: 7, blend: 'add', tint: '#d8ffe0' })],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.38, amount: 0.13, rebound: 0.5, stretch: 0.05 }]], tracks: { cork: { y: [[0.05, 0], [0.12, -8, 'out'], [0.24, 0, 'quadIn']], rot: [[0.05, 0], [0.12, 8], [0.24, 0]] } } },
    idle: { dur: 3.4, loop: true, build: [['puff', { part: 'b3', at: 1.2, dur: 1.0, rise: 30, drift: 4, from: 0.5, to: 0.9, peak: 0.6 }], ['puff', { part: 'b2', at: 2.0, dur: 0.9, rise: 26, drift: -4, from: 0.4, to: 0.8, peak: 0.5 }]],
      tracks: { cork: { rot: [[0, 0], [2.9, 0], [3.0, 4], [3.1, -3], [3.2, 0], [3.4, 0]] } } },
    win: { dur: 1.34,
      tracks: { $root: { sy: [[0, 1], [0.22, 0.84, 'sine'], [0.32, 1.14, 'out'], [0.5, 1.02], [0.94, 1], [1.02, 0.94, 'quadIn'], [1.12, 1.02], [1.26, 1]],
                         sx: [[0, 1], [0.22, 1.1, 'sine'], [0.32, 0.92, 'out'], [0.5, 0.99], [0.94, 1], [1.02, 1.06, 'quadIn'], [1.12, 0.99], [1.26, 1]],
                         rot: [[0, 0], [0.05, 2.2], [0.1, -2.2], [0.15, 2.2], [0.2, -1.6], [0.26, 0]],
                         y: [[0.26, 0], [0.34, -10, 'out'], [0.5, 0, 'quadIn']] },
        cork: { y: [[0, 0], [0.22, 6, 'sine'], [0.42, -96, 'sine'], [0.58, -108, 'quadOut'], [0.94, 0, 'quadIn'], [1.04, -10, 'quadOut'], [1.14, 0, 'quadIn']],
                rot: [[0, 0], [0.36, -22], [0.56, 36], [0.94, 0], [1.04, 6], [1.14, 0]] },
        glow: { alpha: [[0.26, 0], [0.4, 0.9, 'out'], [1.24, 0]] },
        echo: echoTr(0.3, 0.46, 0.55, 1.4) },
      build: [['puff', { part: 'b1', at: 0.32, dur: 0.7, rise: 90, drift: -26, from: 0.5, to: 1.2, peak: 1 }], ['puff', { part: 'b2', at: 0.38, dur: 0.66, rise: 104, drift: 20, from: 0.5, to: 1.3, peak: 1 }],
        ['puff', { part: 'b3', at: 0.44, dur: 0.6, rise: 76, drift: 4, from: 0.5, to: 1.2, peak: 1 }], ['puff', { part: 'b4', at: 0.5, dur: 0.6, rise: 70, drift: -44, from: 0.5, to: 1.1, peak: 1 }],
        ['puff', { part: 'b5', at: 0.54, dur: 0.56, rise: 84, drift: 40, from: 0.5, to: 1.1, peak: 1 }], ['glint', { part: 'pop', at: 0.3, dur: 0.3, scale: 1.5, spin: 70 }], ['shimmerSweep', { part: 'shine', at: 0.5, dur: 0.45, peak: 0.85 }]],
      events: [[0.28, 'sfx', 'sym_potion'], [0.3, 'fx', 'kopuk', { part: 'pop', adet: 12, renk: '#5dff8a' }]] },
    dim: DIM, pop: POP(1.22),
  } };

// ================================================================= H2 sapphire: draws the light in, rises and spins twice, throws it out facet by facet
D.H2 = { name: 'H2', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_teal', [230, 230], { x: 0, y: -16, z: 0, blend: 'add', tint: '#4a7dff' }), echo('sym/gem', '#4a8dff'), glyph('sym/gem'), shimmer('glyph', { tint: '#e8f0ff', size: [70, 330], rot: 30 }),
    aux('f1', 'fx/glint', [80, 80], { x: -50, y: -60, z: 7, blend: 'add', tint: '#cfe0ff' }), aux('f2', 'fx/glint', [100, 100], { x: 42, y: -24, z: 7, blend: 'add', tint: '#ffffff' }),
    aux('f3', 'fx/glint', [70, 70], { x: -6, y: 50, z: 7, blend: 'add', tint: '#b8d0ff' })],
  clips: {
    land: { dur: 0.38, tracks: { $root: { y: [[0, -6], [0.05, 0, 'quadIn'], [0.16, -3, 'out'], [0.26, 0, 'quadIn']] } }, build: [['squashLand', { dur: 0.36, amount: 0.07, rebound: 0.3, stretch: 0.02 }], ['glint', { part: 'f2', at: 0.06, dur: 0.24, scale: 0.8, spin: 50 }]] },
    idle: { dur: 3.9, loop: true, build: [['shimmerSweep', { part: 'shine', at: 1.6, dur: 1.1, peak: 0.55 }], ['glint', { part: 'f1', at: 3.0, dur: 0.36, scale: 0.7, spin: 40 }]] },
    win: { dur: 1.38,
      tracks: { $root: { y: [[0, 0], [0.2, 6, 'sine'], [0.46, -44, 'inOut'], [0.9, -46], [1.1, 0, 'quadIn'], [1.18, -5, 'quadOut'], [1.26, 0, 'quadIn']],
                         sy: [[0, 1], [0.2, 0.9], [0.46, 1.06, 'inOut'], [0.9, 1.05], [1.12, 0.93, 'quadIn'], [1.24, 1.01], [1.34, 1]],
                         sx: { layers: [[[0, 1], [0.2, 1.08], [0.46, 0.98, 'inOut'], [0.9, 0.98], [1.12, 1.05, 'quadIn'], [1.24, 0.995], [1.34, 1]], spinY(0.4, 0.5, 1)] } },
        glow: { alpha: [[0, 0], [0.2, 0.4], [0.5, 1, 'out'], [0.94, 0.7], [1.32, 0]], sx: [[0, 0.8], [0.2, 0.5], [0.5, 1.4, 'out'], [1.32, 1.1]], sy: [[0, 0.8], [0.2, 0.5], [0.5, 1.4, 'out'], [1.32, 1.1]] },
        echo: echoTr(0.94, 0.4, 0.55, 1.45) },
      build: [['shimmerSweep', { part: 'shine', at: 0.94, dur: 0.4, peak: 1 }], ['glint', { part: 'f1', at: 0.5, dur: 0.3, scale: 1.3, spin: 70 }],
        ['glint', { part: 'f2', at: 0.7, dur: 0.34, scale: 1.6, spin: -60 }], ['glint', { part: 'f3', at: 0.86, dur: 0.3, scale: 1.3, spin: 80 }]],
      events: [[0.44, 'sfx', 'sym_gem'], [0.94, 'fx', 'isilti', { part: 'f2', adet: 10, renk: '#9ec0ff' }]] },
    dim: DIM, pop: POP(1.18),
  } };

// ================================================================= H1 crystal skull (ivory): rises, rocks its head and chatters its jaw, eyes flare
const SK = [128, 128];                                // the jaw is a root part: offset from the cell centre
D.H1 = { name: 'H1', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_teal', [210, 210], { x: 0, y: -30, z: 0, blend: 'add', tint: '#b9f2ff' }), echo('sym/skull_head', '#a8f0ff', { z: 0.5 }),
    child('jaw', 'sym/skull_jaw', SK, 53.0, 165.2, { z: 1, arc: [-4, 16] }),
    glyph('sym/skull_head', { name: 'head', z: 2 }), shimmer('head', { tint: '#ffffff' }),
    aux('eyeL', 'fx/glint', [60, 60], { x: -36, y: -78, z: 7, blend: 'add', tint: '#9ff4ff' }), aux('eyeR', 'fx/glint', [60, 60], { x: 34, y: -78, z: 7, blend: 'add', tint: '#9ff4ff' })],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.38, amount: 0.12, rebound: 0.45, stretch: 0.04 }]], tracks: { jaw: { rot: [[0.03, 0], [0.1, 10, 'out'], [0.22, 0, 'quadIn'], [0.28, 3], [0.36, 0]] } } },
    idle: { dur: 4.8, loop: true, tracks: { jaw: { rot: [[0, 0], [3.2, 0], [3.3, 6], [3.4, 0], [3.5, 5], [3.6, 0], [4.8, 0]] } }, build: [['glint', { part: 'eyeL', at: 1.4, dur: 0.3, scale: 0.6, spin: 30 }]] },
    win: { dur: 1.34,
      tracks: { $root: { y: [[0, 0], [0.18, 7, 'sine'], [0.42, -36, 'out'], [0.86, -30], [1.04, 0, 'quadIn'], [1.12, -5], [1.2, 0]],
                         sy: [[0, 1], [0.18, 0.9], [0.4, 1.07, 'out'], [0.86, 1.04], [1.06, 0.94, 'quadIn'], [1.2, 1.01], [1.3, 1]],
                         sx: [[0, 1], [0.18, 1.06], [0.4, 0.97, 'out'], [0.86, 0.98], [1.06, 1.05, 'quadIn'], [1.2, 0.995], [1.3, 1]],
                         rot: [[0.4, 0], [0.5, 2.8, 'inOut'], [0.62, -2.8, 'inOut'], [0.74, 2.6, 'inOut'], [0.86, -1.6, 'inOut'], [0.98, 0, 'inOut']] },
        jaw: { rot: [[0, 0], [0.18, -3], [0.4, 15, 'out'], [0.48, 2], [0.56, 14], [0.64, 2], [0.72, 13], [0.8, 2], [0.88, 11], [0.98, 0], [1.08, 4], [1.18, 0]] },
        glow: { alpha: [[0.3, 0], [0.44, 0.7, 'out'], [1.24, 0]] },
        echo: echoTr(0.4, 0.44, 0.5, 1.4) },
      build: [['glint', { part: 'eyeL', at: 0.36, dur: 0.4, scale: 1.5, spin: 60 }], ['glint', { part: 'eyeR', at: 0.4, dur: 0.4, scale: 1.5, spin: -60 }], ['shimmerSweep', { part: 'shine', at: 0.5, dur: 0.44, peak: 0.9 }]],
      events: [[0.38, 'sfx', 'sym_skull'], [0.4, 'fx', 'isilti', { part: 'eyeL', adet: 6, renk: '#bff6ff' }], [0.42, 'fx', 'isilti', { part: 'eyeR', adet: 6, renk: '#bff6ff' }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= W gold denture: lands with a clack and a gold ring; wins: clacks and spits coins
const WB = [128, FOOT];
D.W = { name: 'W', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_gold', [240, 240], { x: 0, y: -20, z: 0, blend: 'add', tint: '#ffcf4a' }), echo('sym/wild_base', '#ffd040', { z: 1 }),
    glyph('sym/wild_base', { name: 'base', z: 2 }),
    child('top', 'sym/wild_top', WB, 149.6, 109.1, { parent: 'base', z: 3 }),
    shimmer('base', { tint: '#fff2b0', size: [60, 330] }),
    aux('sp1', 'fx/glint', [90, 90], { x: -60, y: -80, z: 7, blend: 'add', tint: '#fff0a0' }), aux('sp2', 'fx/glint', [70, 70], { x: 66, y: -40, z: 7, blend: 'add', tint: '#ffe080' })],
  clips: {
    land: { dur: 0.44, build: [['squashLand', { dur: 0.32, amount: 0.22, rebound: 0.25, stretch: 0.02 }], ['glint', { part: 'sp1', at: 0.06, dur: 0.3, scale: 1.1, spin: 70 }]],
      tracks: { $root: { y: [[0.16, 0], [0.24, -6, 'out'], [0.34, 0, 'quadIn']] }, top: { y: [[0.04, 0], [0.12, -14, 'out'], [0.2, 0, 'quadIn'], [0.26, -8, 'out'], [0.32, 0, 'quadIn']] },
        glow: { alpha: [[0, 0.9], [0.06, 1], [0.42, 0.1]], sx: [[0, 0.7], [0.3, 1.25, 'out']], sy: [[0, 0.7], [0.3, 1.25, 'out']] }, echo: echoTr(0.02, 0.36, 0.6, 1.35) },
      events: [[0.05, 'fx', 'halka', { part: 'glow', renk: '#ffd24a' }], [0.06, 'fx', 'isilti', { part: 'sp1', adet: 5, renk: '#ffd24a' }]] },
    idle: { dur: 3.4, loop: true, tracks: { top: { y: [[0, 0], [2.4, 0], [2.5, -7], [2.6, 0], [2.7, -6], [2.8, 0], [3.4, 0]] }, glow: { alpha: [[0, 0.12], [1.7, 0.3], [3.4, 0.12]] } } },
    win: { dur: 1.32,
      tracks: { $root: { sy: [[0, 1], [0.18, 0.86, 'sine'], [0.34, 1.14, 'out'], [0.84, 1.06], [1.0, 0.94], [1.14, 1.01], [1.26, 1]],
                         sx: [[0, 1], [0.18, 1.09, 'sine'], [0.34, 0.94, 'out'], [0.84, 0.97], [1.0, 1.05], [1.14, 0.995], [1.26, 1]],
                         y: [[0.18, 0], [0.34, -30, 'out'], [0.84, -24], [1.0, 0, 'quadIn']],
                         rot: [[0.36, 0], [0.46, -2.2], [0.6, 2.2], [0.74, -1.8], [0.86, 0]] },
        top: { y: [[0, 0], [0.18, 4], [0.32, -44, 'out'], [0.42, 0, 'quadIn'], [0.5, -38, 'out'], [0.6, 0, 'quadIn'], [0.68, -30, 'out'], [0.78, 0, 'quadIn'], [0.9, -10], [1.0, 0]] },
        glow: { alpha: [[0.2, 0.1], [0.36, 1, 'out'], [1.24, 0.1]], sx: [[0.2, 0.8], [0.4, 1.35, 'out'], [1.24, 0.9]], sy: [[0.2, 0.8], [0.4, 1.35, 'out'], [1.24, 0.9]] },
        echo: echoTr(0.34, 0.5, 0.65, 1.5) },
      build: [['glint', { part: 'sp1', at: 0.4, dur: 0.32, scale: 1.5, spin: 80 }], ['glint', { part: 'sp2', at: 0.58, dur: 0.3, scale: 1.3, spin: -70 }], ['shimmerSweep', { part: 'shine', at: 0.36, dur: 0.48, peak: 1 }]],
      events: [[0.32, 'sfx', 'sym_wild'], [0.42, 'fx', 'isilti', { part: 'sp1', adet: 8, renk: '#ffd24a' }], [0.44, 'fx', 'sikke', { part: 'glow', adet: 5 }], [0.6, 'fx', 'sikke', { part: 'glow', adet: 3 }]] },
    dim: DIM, pop: POP(1.2),
  } };

// ================================================================= S padlock (BONUS): lands with a teal ring; wins: the shackle springs open, light from the keyhole
const SB = [128, 128];                                // the shackle is a root part: offset from the cell centre
D.S = { name: 'S', size: [256, 256], base: BASE,
  parts: [aux('glow', 'fx/glow_teal', [250, 250], { x: 0, y: -10, z: 0, blend: 'add', tint: '#2ef0d8' }), echo('sym/bonus_body', '#2ef0d8', { z: 0.5 }),
    child('shackle', 'sym/bonus_shackle', SB, 127.3, 70.4, { z: 1 }),
    glyph('sym/bonus_body', { name: 'body', z: 2 }), shimmer('body', { tint: '#c8fff6' }),
    aux('key', 'fx/glint', [120, 120], { x: 0, y: -30, z: 7, blend: 'add', tint: '#7ffff0' })],
  clips: {
    land: { dur: 0.46, build: [['squashLand', { dur: 0.42, amount: 0.16, rebound: 0.55, stretch: 0.06 }], ['glint', { part: 'key', at: 0.05, dur: 0.34, scale: 1.1, spin: 60 }]],
      tracks: { shackle: { y: [[0.03, 0], [0.11, -16, 'out'], [0.22, 0, 'quadIn'], [0.28, -5], [0.36, 0]] }, glow: { alpha: [[0, 0.95], [0.44, 0]], sx: [[0, 0.7], [0.3, 1.3, 'out']], sy: [[0, 0.7], [0.3, 1.3, 'out']] }, echo: echoTr(0.02, 0.36, 0.55, 1.35) },
      events: [[0.04, 'fx', 'halka', { part: 'glow', renk: '#2ef0d8' }]] },
    idle: { dur: 3.2, loop: true, tracks: { glow: { alpha: [[0, 0.12], [1.6, 0.34], [3.2, 0.12]], sx: [[0, 0.8], [1.6, 0.9], [3.2, 0.8]], sy: [[0, 0.8], [1.6, 0.9], [3.2, 0.8]] } } },
    anticipate: { dur: 0.6, loop: true,
      tracks: { shackle: { y: [[0, -3], [0.15, -8, 'sine'], [0.3, -3, 'sine'], [0.45, -9, 'sine'], [0.6, -3, 'sine']] }, glow: { alpha: [[0, 0.5], [0.3, 0.9], [0.6, 0.5]] },
        $root: { sy: [[0, 1.02], [0.15, 1.05], [0.3, 1.02], [0.45, 1.055], [0.6, 1.02]], sx: [[0, 0.99], [0.15, 0.975], [0.3, 0.99], [0.45, 0.97], [0.6, 0.99]] } } },
    win: { dur: 1.32,
      tracks: { $root: { sy: [[0, 1], [0.2, 0.86, 'sine'], [0.36, 1.1, 'out'], [0.9, 1.04], [1.04, 0.94], [1.18, 1.01], [1.26, 1]],
                         sx: [[0, 1], [0.2, 1.08, 'sine'], [0.36, 0.95, 'out'], [0.9, 0.98], [1.04, 1.05], [1.18, 0.995], [1.26, 1]], y: [[0.2, 0], [0.38, -20, 'out'], [0.9, -16], [1.04, 0, 'quadIn']],
                         rot: [[0.9, 0], [1.0, 2.4], [1.1, -1.8], [1.2, 0.8], [1.3, 0]] },
        shackle: { y: [[0, 0], [0.2, 4], [0.36, -50, BEZ], [0.84, -48], [1.0, 0, 'quadIn'], [1.08, -6, 'quadOut'], [1.16, 0, 'quadIn']] },
        glow: { alpha: [[0.2, 0.2], [0.38, 1, 'out'], [1.22, 0.15]], sx: [[0.2, 0.7], [0.42, 1.4, 'out'], [1.22, 0.9]], sy: [[0.2, 0.7], [0.42, 1.4, 'out'], [1.22, 0.9]] },
        echo: echoTr(0.36, 0.46, 0.6, 1.45) },
      build: [['glint', { part: 'key', at: 0.34, dur: 0.48, scale: 1.8, spin: 60 }], ['shimmerSweep', { part: 'shine', at: 0.4, dur: 0.46, peak: 0.95 }]],
      events: [[0.34, 'sfx', 'sym_lock'], [0.38, 'fx', 'isilti', { part: 'key', adet: 10, renk: '#6ffff0' }], [0.38, 'fx', 'halka', { part: 'key', renk: '#2ef0d8' }], [1.0, 'sfx', 'sym_lock', { vol: 0.5 }]] },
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
