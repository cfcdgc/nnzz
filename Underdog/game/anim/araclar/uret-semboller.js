#!/usr/bin/env node
/* Underdog (AW17): writes game/anim/semboller/<id>.json, one kukla.js definition per reel symbol.
     node game/anim/araclar/uret-semboller.js
   Geometry (part sizes, pivots, rest positions) is read from art/parcalar.json and game/anim/doku/olcu.json, so a re-cut of the
   art only needs this script to be run again. The CLIPS are hand-written below, one object per symbol: every symbol has its own
   landing, idle and win motion (no shared "bounce"). Units: the 256 px symbol cell, origin = cell centre, +y down, seconds, degrees.
   Texture keys = atlas keys of game/assets (symbols, symparts, fx) + the code-made files of game/anim/doku.
   Event names: `sfx` = ids of TASARIM section 7 (see OKU.md), `fx` = hooks for efekt.js emitters ({ part, x, y, ... }). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..'), OUT = path.join(__dirname, '..', 'semboller');
const DOC = JSON.parse(fs.readFileSync(path.join(ROOT, 'art', 'parcalar.json'), 'utf8'));
const CUTS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'doku', 'olcu.json'), 'utf8'));
const r1 = v => Math.round(v * 10) / 10;
const BEZ = [0.32, 0, 0.25, 1.35];                                   // accelerating start with overshoot (never `back` on a resting part)

/* part of a symbol from the manifest: root children sit at the cell-centre position of their pivot, children at the offset from the parent pivot */
function part(sym, name, extra) {
  const S = DOC.symbols[sym], p = S.parts.find(q => q.name === name), par = p.parent && S.parts.find(q => q.name === p.parent);
  const o = { name, tex: p.key, size: p.size, pivot: [+p.pivot_norm[0].toFixed(4), +p.pivot_norm[1].toFixed(4)], z: p.z };
  if (par) { o.parent = par.name; o.x = r1(p.rest.x - par.rest.x); o.y = r1(p.rest.y - par.rest.y); } else { o.x = r1(p.rest_centre_origin.x); o.y = r1(p.rest_centre_origin.y); }
  return Object.assign(o, extra || {});
}
const aux = (name, tex, size, o) => Object.assign({ name, tex, size, aux: true, hide: true }, o || {});
const DIM = { dur: 0.2, build: [['dim', { dur: 0.18, tint: '#5b6072', scale: 0.96 }]] };
const sq = (keysY, keysX) => ({ sy: keysY, sx: keysX });

const DEFS = {};

// =========================================================================================== L1 "10": two characters that clash
{
  const one = CUTS.L1_one, zero = CUTS.L1_zero;
  const P = (c, name, z) => ({ name, tex: 'L1_' + name, size: c.size, pivot: [0.5, 1], x: r1((c.box[0] + c.box[2]) / 2 - 128), y: r1(c.box[3] - 128), z });
  DEFS.L1 = {
    name: 'L1', size: [256, 256], base: [0, 93], varsayilan: false,
    parts: [
      aux('dustL', 'dust', [70, 62], { x: -84, y: 92, z: 0 }), aux('dustR', 'dust', [70, 62], { x: 84, y: 92, z: 0 }),
      P(one, 'one', 1), P(zero, 'zero', 2),
      { name: 'shine', type: 'shimmer', parent: 'zero', over: 'zero', x: 0, y: -96, rot: 20, size: [50, 300], z: 3, tint: '#ffd9a8' },
      { name: 'shine1', type: 'shimmer', parent: 'one', over: 'one', x: 0, y: -96, rot: 20, size: [44, 300], z: 3, tint: '#ffd9a8' },
      aux('spark', 'spark4', [78, 78], { x: -30, y: -6, z: 5, blend: 'add', tint: '#ffb060' }),
      aux('spark2', 'spark4', [50, 50], { x: -22, y: -52, z: 5, blend: 'add', tint: '#ffe0b0' }),
    ],
    clips: {
      // the "1" lands first, the "0" 60 ms later; each squashes onto the floor by itself
      land: { dur: 0.44,
        tracks: {
          one: sq([[0, 1.05], [0.07, 0.86, 'out'], [0.19, 1.07], [0.29, 0.98], [0.38, 1]], [[0, 0.97], [0.07, 1.1, 'out'], [0.19, 0.96], [0.29, 1.01], [0.38, 1]]),
          zero: { y: [[0, -16], [0.06, 0, 'quadIn']], sy: [[0, 1.04], [0.06, 1.04], [0.13, 0.85, 'out'], [0.25, 1.08], [0.35, 0.98], [0.44, 1]], sx: [[0, 0.97], [0.06, 0.97], [0.13, 1.11, 'out'], [0.25, 0.95], [0.35, 1.01], [0.44, 1]] } },
        build: [['puff', { part: 'dustL', at: 0.01, dur: 0.3, rise: 6, drift: -18, from: 0.4, to: 1.1, peak: 0.6 }], ['puff', { part: 'dustR', at: 0.07, dur: 0.32, rise: 6, drift: 18, from: 0.4, to: 1.2, peak: 0.6 }]] },
      // a copper light band crosses the "0" every 5.6 s; the "0" breathes
      idle: { dur: 5.6, loop: true, build: [['shimmerSweep', { part: 'shine', at: 3.4, dur: 0.9, peak: 0.55 }]],
        tracks: { zero: { sy: [[0, 1], [1.4, 1.022], [2.8, 1], [5.6, 1]], sx: [[0, 1], [1.4, 0.99], [2.8, 1], [5.6, 1]] } } },
      // win: they lean apart, clash (sparks), rebound, then swell together and settle one after the other
      win: { dur: 1.06,
        tracks: {
          one: { x: [[0, 0], [0.2, -12, 'sine'], [0.33, 11, 'quadIn'], [0.46, -4, 'out'], [0.62, 0, 'sine']],
                 sx: [[0, 1], [0.2, 1.03], [0.33, 0.87, 'quadIn'], [0.46, 1.06, 'out'], [0.6, 1.1], [0.74, 0.97], [0.88, 1.015], [1.0, 1]],
                 sy: [[0, 1], [0.2, 0.97], [0.33, 1.1, 'quadIn'], [0.46, 0.96, 'out'], [0.6, 1.12], [0.74, 0.96], [0.88, 1.015], [1.0, 1]] },
          zero: { x: [[0, 0], [0.2, 12, 'sine'], [0.33, -11, 'quadIn'], [0.46, 4, 'out'], [0.62, 0, 'sine']],
                  sx: [[0, 1], [0.2, 1.03], [0.33, 0.86, 'quadIn'], [0.48, 1.07, 'out'], [0.66, 1.13], [0.8, 0.96], [0.93, 1.02], [1.04, 1]],
                  sy: [[0, 1], [0.2, 0.97], [0.33, 1.11, 'quadIn'], [0.48, 0.95, 'out'], [0.66, 1.15], [0.8, 0.95], [0.93, 1.02], [1.04, 1]] } },
        build: [['glint', { part: 'spark', at: 0.31, dur: 0.3, scale: 1.3, spin: 80 }], ['glint', { part: 'spark2', at: 0.36, dur: 0.26, scale: 1.1, spin: -70 }],
                ['shimmerSweep', { part: 'shine1', at: 0.5, dur: 0.36, peak: 0.95 }], ['shimmerSweep', { part: 'shine', at: 0.58, dur: 0.4, peak: 0.95 }]],
        events: [[0.33, 'fx', 'kivilcim', { part: 'spark', adet: 22, renk: '#ff9a3c' }], [0.33, 'fx', 'halka', { part: 'spark', renk: '#ffb060' }]] },
      dim: DIM,
    },
  };
  // v0.4.0: after the clash the two jump together (one beat) and land squashed
  DEFS.L1.clips.win.tracks.$root = { y: [[0, 0], [0.2, 5, 'sine'], [0.44, 4, 'sine'], [0.58, -30, 'quadOut'], [0.72, 0, 'quadIn'], [0.8, -6, 'quadOut'], [0.88, 0, 'quadIn']],
    sy: [[0, 1], [0.4, 1], [0.48, 0.9, 'sine'], [0.58, 1.08, 'out'], [0.72, 1.02], [0.76, 0.88, 'out'], [0.88, 1.03, 'sine'], [1.0, 1, 'sine']],
    sx: [[0, 1], [0.4, 1], [0.48, 1.06, 'sine'], [0.58, 0.95, 'out'], [0.72, 0.99], [0.76, 1.1, 'out'], [0.88, 0.985, 'sine'], [1.0, 1, 'sine']] };
}

// =========================================================================================== L2 "J": the spring, tall hop
DEFS.L2 = {
  name: 'L2', size: [256, 256], base: [0, 93], varsayilan: false,
  parts: [
    aux('ring', 'ring', [150, 60], { x: 0, y: 90, z: 0, blend: 'add', tint: '#d6ff5a' }),
    part('L2', 'body', { name: 'glyph', z: 1, arc: [-6, 6] }),
    { name: 'bubble', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -93, rot: 90, size: [70, 260], z: 2, tint: '#f6ffb0' },
    { name: 'gleam', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -93, rot: -28, size: [56, 320], z: 3, tint: '#ffffff' },
  ],
  clips: {
    // the hook end gives first: a deep, quick squash and a tall thin rebound
    land: { dur: 0.44, tracks: { $root: { sy: [[0, 1.06], [0.07, 0.84, 'out'], [0.16, 1.1], [0.3, 1.04], [0.35, 0.94, 'out'], [0.44, 1]], sx: [[0, 0.96], [0.07, 1.1, 'out'], [0.16, 0.94], [0.3, 0.98], [0.35, 1.04, 'out'], [0.44, 1]],
      y: [[0.1, 0], [0.2, -14, 'quadOut'], [0.31, 0, 'quadIn']] } } },
    // a bubble of light climbs through the enamel face
    idle: { dur: 3.5, loop: true, tracks: { bubble: { y: [[0, 90], [2.0, 90], [3.1, -90, 'inOut'], [3.5, -90]], alpha: [[0, 0], [2.0, 0], [2.3, 0.5, 'out'], [2.8, 0.5], [3.1, 0], [3.5, 0]] } } },
    // win: coils down, shoots up like a spring (stretches), lands with a lime shock ring, two quick after-bounces
    win: { dur: 1.1,
      build: [['hop', { at: 0, dur: 0.74, height: 58, squash: 0.26, anticip: 0.3, land: 0.22 }], ['shimmerSweep', { part: 'gleam', at: 0.3, dur: 0.32, peak: 1 }]],
      tracks: {
        $root: { y: { layers: [[[0.7, 0], [0.79, -8, 'quadOut'], [0.88, 0, 'quadIn'], [0.94, -2.5, 'quadOut'], [1.0, 0, 'quadIn']]] },
                 sy: { layers: [[[0.86, 1], [0.92, 0.95, 'out'], [1.0, 1.01], [1.08, 1]]] }, sx: { layers: [[[0.86, 1], [0.92, 1.04, 'out'], [1.0, 0.995], [1.08, 1]]] } },
        bubble: { y: [[0.2, 90], [0.6, -100, 'out']], alpha: [[0.2, 0], [0.3, 0.9, 'out'], [0.5, 0.8], [0.62, 0]] },
        ring: { alpha: [[0.54, 0], [0.58, 0.9, 'out'], [0.9, 0]], sx: [[0.54, 0.3], [0.9, 1.5, 'out']], sy: [[0.54, 0.3], [0.9, 1.3, 'out']] },
        glyph: { rot: [[0, 0], [0.26, -1.5, 'sine'], [0.4, 3.8, 'out'], [0.56, -2.4, 'sine'], [0.7, 1.2, 'sine'], [0.84, 0, 'sine']] } },
      events: [[0.55, 'fx', 'halka', { part: 'ring', renk: '#c8f53c' }]] },
    dim: DIM,
  },
};

// =========================================================================================== L3 "Q": jelly ring with a light in the hole
DEFS.L3 = {
  name: 'L3', size: [256, 256], base: [0, 97], varsayilan: false,
  parts: [
    aux('core', 'soft_dot', [120, 120], { x: -9, y: -14, z: 0, blend: 'add', tint: '#ff7ab8' }),       // seen through the hole of the Q
    part('L3', 'body', { name: 'glyph', z: 1 }),
    { name: 'gleam', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -97, rot: 30, size: [60, 320], z: 1.5, tint: '#ffe4f0' },
    aux('flare', 'spark4', [120, 120], { x: -9, y: -14, z: 2, blend: 'add', tint: '#ffd0e6' }),
    aux('dot', 'soft_dot', [26, 26], { x: 0, y: 0, z: 3, blend: 'add', tint: '#ffffff' }),
  ],
  clips: {
    // the ring drops and wobbles like jelly (width and height trade places)
    land: { dur: 0.46, build: [['jiggle', { at: 0.04, dur: 0.42, amount: 0.1, waves: 2 }]],
      tracks: { $root: { sy: { layers: [[[0, 1.05], [0.04, 1]]] }, sx: { layers: [[[0, 0.96], [0.04, 1]]] } } } },
    // the light in the hole beats slowly; a bright dot runs round the rim
    idle: { dur: 4.4, loop: true,
      tracks: { core: { alpha: [[0, 0.22], [1.1, 0.5], [2.2, 0.22], [3.3, 0.5], [4.4, 0.22]], sx: [[0, 0.7], [1.1, 0.85], [2.2, 0.7], [3.3, 0.85], [4.4, 0.7]], sy: [[0, 0.7], [1.1, 0.85], [2.2, 0.7], [3.3, 0.85], [4.4, 0.7]] },
                dot: { alpha: [[0, 0], [2.6, 0], [2.8, 0.9], [3.7, 0.9], [3.9, 0], [4.4, 0]], x: [[2.6, -84], [2.9, -62, 'lin'], [3.25, -9, 'lin'], [3.6, 46, 'lin'], [3.9, 70, 'lin']], y: [[2.6, -30], [2.9, -80, 'lin'], [3.25, -100, 'lin'], [3.6, -76, 'lin'], [3.9, -28, 'lin']] } } },
    // win: pinched thin, swells wide, the light bursts out of the hole, then a long jelly wobble dies out
    win: { dur: 1.2,
      tracks: {
        $root: { sx: { layers: [[[0, 1], [0.18, 0.78, 'sine'], [0.36, 1.3, BEZ], [0.4, 1.3]]] }, sy: { layers: [[[0, 1], [0.18, 1.18, 'sine'], [0.36, 0.9, BEZ], [0.4, 0.9]]] },
                 y: [[0, 0], [0.36, 0], [0.5, -24, 'quadOut'], [0.64, 0, 'quadIn'], [0.72, -5, 'quadOut'], [0.8, 0, 'quadIn']] },
        core: { alpha: [[0.14, 0], [0.36, 1, 'out'], [0.7, 0.6], [1.1, 0]], sx: [[0.14, 0.5], [0.36, 1.35, 'out'], [1.1, 0.8]], sy: [[0.14, 0.5], [0.36, 1.35, 'out'], [1.1, 0.8]] } },
      build: [['jiggle', { at: 0.4, dur: 0.72, amount: 0.2, waves: 3 }], ['glint', { part: 'flare', at: 0.3, dur: 0.46, scale: 1.9, spin: 50 }], ['shimmerSweep', { part: 'gleam', at: 0.42, dur: 0.36, peak: 0.95 }]],
      // the swell above ends at sx 1.18 / sy 0.93: the next block brings it home while the jiggle rides on top
      events: [[0.36, 'fx', 'isilti', { part: 'core', adet: 10, renk: '#ff7ab8' }], [0.36, 'fx', 'halka', { part: 'core', renk: '#ff6aa8' }]] },
    dim: DIM,
  },
};
DEFS.L3.clips.win.tracks.$root.sx.layers.push([[0.4, 1], [0.58, 1 / 1.3, 'sine']]);
DEFS.L3.clips.win.tracks.$root.sy.layers.push([[0.4, 1], [0.58, 1 / 0.9, 'sine']]);

// =========================================================================================== L4 "K": the stiff one, bows from its foot and stamps
DEFS.L4 = {
  name: 'L4', size: [256, 256], base: [0, 92], varsayilan: false,
  parts: [
    aux('dustL', 'dust', [64, 56], { x: -78, y: 92, z: 0 }), aux('dustR', 'dust', [64, 56], { x: 82, y: 92, z: 0 }),
    part('L4', 'body', { name: 'glyph', z: 1, arc: [-4, 6] }),
    { name: 'edge', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -92, rot: -24, size: [34, 300], z: 2, tint: '#efe6ff' },
    aux('sparkT', 'spark4', [56, 56], { parent: 'glyph', x: 84, y: -172, z: 4, blend: 'add', tint: '#d9c8ff' }),
    aux('sparkB', 'spark4', [56, 56], { parent: 'glyph', x: 92, y: -10, z: 4, blend: 'add', tint: '#d9c8ff' }),
  ],
  clips: {
    // rigid: barely squashes, rocks once on its foot (2 degrees) and locks
    land: { dur: 0.36,
      tracks: { $root: sq([[0, 1.03], [0.06, 0.93, 'out'], [0.16, 1.03], [0.26, 1]], [[0, 0.98], [0.06, 1.05, 'out'], [0.16, 0.985], [0.26, 1]]),
                glyph: { rot: [[0, 0], [0.1, 2.2, 'out'], [0.2, -1, 'sine'], [0.29, 0.4, 'sine'], [0.36, 0, 'sine']] } } },
    // a thin lilac edge light now and then
    idle: { dur: 4.8, loop: true, build: [['shimmerSweep', { part: 'edge', at: 1.2, dur: 0.7, peak: 0.5, dir: -1 }]] },
    // win: leans back, bows forward from the foot (5.5 degrees), holds, snaps upright with a stamp; sparks off the arm tips
    win: { dur: 1.16,
      tracks: {
        glyph: { rot: [[0, 0], [0.18, -1.8, 'sine'], [0.42, 3.4, BEZ], [0.58, 2.9, 'sine'], [0.72, -0.9, 'quadIn'], [0.84, 0.45, 'sine'], [0.96, -0.12, 'sine'], [1.06, 0, 'sine']] },
        $root: { sy: [[0, 1], [0.18, 0.9, 'sine'], [0.42, 1.16, BEZ], [0.58, 1.12, 'sine'], [0.66, 1.14], [0.72, 1.06, 'quadIn'], [0.8, 0.76, 'out'], [0.92, 1.07, 'sine'], [1.02, 0.98, 'sine'], [1.12, 1, 'sine']], sx: [[0, 1], [0.18, 1.06, 'sine'], [0.42, 0.92, BEZ], [0.58, 0.95, 'sine'], [0.66, 0.94], [0.72, 0.98, 'quadIn'], [0.8, 1.18, 'out'], [0.92, 0.955, 'sine'], [1.02, 1.01, 'sine'], [1.12, 1, 'sine']],
                 y: [[0, 0], [0.18, 0], [0.42, -38, 'quadOut'], [0.66, -33, 'sine'], [0.79, 0, 'quadIn'], [0.86, -5, 'quadOut'], [0.92, 0, 'quadIn']] } },
      build: [['glint', { part: 'sparkT', at: 0.38, dur: 0.3, scale: 1.2, spin: 60 }], ['glint', { part: 'sparkB', at: 0.44, dur: 0.3, scale: 1.1, spin: -60 }],
              ['puff', { part: 'dustL', at: 0.76, dur: 0.3, rise: 5, drift: -16, from: 0.4, to: 1.1, peak: 0.6 }], ['puff', { part: 'dustR', at: 0.76, dur: 0.3, rise: 5, drift: 16, from: 0.4, to: 1.1, peak: 0.6 }],
              ['shimmerSweep', { part: 'edge', at: 0.18, dur: 0.34, peak: 0.8, dir: -1 }]],
      events: [[0.42, 'fx', 'kivilcim', { part: 'sparkT', adet: 9, renk: '#c9b4ff' }], [0.76, 'fx', 'toz', { part: 'glyph', adet: 10 }], [0.76, 'fx', 'halka', { part: 'glyph', renk: '#c9a8ff' }]] },
    dim: DIM,
  },
};

// =========================================================================================== L5 "A": stretches tall on the spot, a light column leaves the tip
DEFS.L5 = {
  name: 'L5', size: [256, 256], base: [0, 93], varsayilan: false,
  parts: [
    aux('column', 'column', [86, 210], { x: 0, y: -84, pivot: [0.5, 1], z: 0, blend: 'add', tint: '#7dfff0' }),
    part('L5', 'body', { name: 'glyph', z: 1 }),
    { name: 'bar', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -52, rot: 0, size: [60, 80], z: 2, tint: '#c8fff8' },
    { name: 'gleam', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -93, rot: -22, size: [54, 320], z: 2.5, tint: '#ffffff' },
    aux('star', 'spark4', [84, 84], { parent: 'glyph', x: 0, y: -182, z: 4, blend: 'add', tint: '#e6fffb' }),
  ],
  clips: {
    // lands on its two feet: wide squash, a small twinkle shakes loose at the tip
    land: { dur: 0.42, tracks: { $root: sq([[0, 1.04], [0.1, 0.86, 'out'], [0.3, 1.01, 'sine'], [0.42, 1]], [[0, 0.98], [0.1, 1.1, 'out'], [0.3, 0.995, 'sine'], [0.42, 1]]) },
      build: [['glint', { part: 'star', at: 0.12, dur: 0.26, scale: 0.7, spin: 40 }]] },
    // every 4 s a star twinkles on the tip; a turquoise light slides along the crossbar
    idle: { dur: 4.0, loop: true, build: [['glint', { part: 'star', at: 0.6, dur: 0.5, scale: 0.75, spin: 50 }], ['shimmerSweep', { part: 'bar', at: 2.5, dur: 0.8, peak: 0.6 }]] },
    // win: sinks low and wide, stretches up tall and thin WITHOUT leaving the floor, quivers at full height while the tip fires a
    // light column, then drops back with a wide stamp
    win: { dur: 1.2,
      tracks: {
        $root: sq([[0, 1], [0.16, 0.86, 'sine'], [0.3, 0.74, 'sine'], [0.5, 1.42, BEZ], [0.58, 1.34], [0.66, 1.39], [0.74, 1.32], [0.84, 0.84, 'quadIn'], [0.96, 1.06], [1.08, 0.99], [1.18, 1]],
                  [[0, 1], [0.16, 1.08, 'sine'], [0.3, 1.17, 'sine'], [0.5, 0.82, BEZ], [0.58, 0.87], [0.66, 0.84], [0.74, 0.87], [0.84, 1.13, 'quadIn'], [0.96, 0.97], [1.08, 1.006], [1.18, 1]]),
        column: { alpha: [[0.42, 0], [0.54, 0.95, 'out'], [0.74, 0.8], [0.96, 0]], sy: [[0.42, 0.2], [0.56, 1.0, 'out'], [0.96, 1.15]], sx: [[0.42, 1.3], [0.56, 0.9, 'out'], [0.96, 0.5]] } },
      build: [['glint', { part: 'star', at: 0.44, dur: 0.44, scale: 1.6, spin: 90 }], ['shimmerSweep', { part: 'gleam', at: 0.5, dur: 0.3, peak: 1 }], ['shimmerSweep', { part: 'bar', at: 0.82, dur: 0.3, peak: 0.9 }]],
      events: [[0.5, 'fx', 'isin', { part: 'star', renk: '#4fe8d8' }]] },
    dim: DIM,
  },
};

// =========================================================================================== H4 soul lantern: the flame surges through the bars
DEFS.H4 = {
  name: 'H4', size: [256, 256], base: [0, 119], varsayilan: false,
  parts: [
    part('H4', 'halo', { aux: true, blend: 'add', alpha: 0.75 }), part('H4', 'glass'), part('H4', 'flame', { arc: [-5, 5] }), part('H4', 'body'),
    aux('wisp', 'wisp', [60, 130], { x: 0, y: -80, pivot: [0.5, 1], z: 3, blend: 'add' }),
    aux('gleam', 'soft_dot', [190, 190], { x: 0, y: 20, z: 2.5, blend: 'add', tint: '#8fc4ff' }),
  ],
  clips: {
    // the cage lands hard and stiff; the flame is flattened, shoots back up and steadies
    land: { dur: 0.48, build: [['squashLand', { dur: 0.3, amount: 0.07, rebound: 0.3, stretch: 0.02 }]],
      tracks: { flame: { sy: [[0, 1.15], [0.12, 0.58, 'quadOut'], [0.27, 1.22, 'sine'], [0.38, 0.94, 'sine'], [0.48, 1, 'sine']], sx: [[0, 0.9], [0.12, 1.22, 'quadOut'], [0.27, 0.9, 'sine'], [0.38, 1.03, 'sine'], [0.48, 1, 'sine']] },
                halo: { alpha: [[0, 1], [0.12, 0.6], [0.3, 1.25], [0.48, 1]] } },
      events: [[0, 'sfx', 'land_high']] },
    // the flame never stands still
    idle: { dur: 2.2, loop: true, build: [['flicker', { part: 'flame', dur: 2.2, amp: 0.07, freq: 5, seed: 4 }]],
      tracks: { halo: { alpha: [[0, 1], [0.5, 1.2], [1.1, 0.85], [1.7, 1.15], [2.2, 1]] } } },
    // win: the flame is sucked down, bursts up through the bars (white-blue), the iron lights up from inside, a small soul light
    // leaves through the ring; the flame flickers back to size
    win: { dur: 1.24,
      build: [],
      tracks: {
        $root: Object.assign(sq([[0, 1], [0.16, 0.88, 'sine'], [0.3, 1.14, 'out'], [0.46, 0.97, 'sine'], [0.62, 1.08, 'out'], [0.8, 0.99, 'sine'], [0.96, 1, 'sine']], [[0, 1], [0.16, 1.08, 'sine'], [0.3, 0.93, 'out'], [0.46, 1.02, 'sine'], [0.62, 0.96, 'out'], [0.8, 1.006, 'sine'], [0.96, 1, 'sine']]), { y: [[0, 0], [0.16, 2, 'sine'], [0.32, -22, 'quadOut'], [0.48, 0, 'quadIn'], [0.62, -9, 'quadOut'], [0.74, 0, 'quadIn']] }),
        flame: { sy: [[0, 1], [0.16, 0.58, 'sine'], [0.38, 1.95, 'sine'], [0.52, 1.1, 'sine'], [0.64, 1.55, 'sine'], [0.76, 0.95, 'sine'], [0.9, 1.2, 'sine'], [1.04, 0.97, 'sine'], [1.18, 1, 'sine']],
                 sx: [[0, 1], [0.16, 1.2, 'sine'], [0.36, 0.82, 'out'], [0.5, 1.04, 'sine'], [0.62, 0.86, 'out'], [0.76, 1.05, 'sine'], [0.9, 0.95, 'sine'], [1.04, 1.02, 'sine'], [1.18, 1, 'sine']],
                 tint: [[0.16, null], [0.3, '#d8f0ff', 'out'], [0.46, '#9fd0ff'], [0.62, '#d8f0ff'], [1.0, null]], rot: [[0.3, 0], [0.46, 3], [0.62, -2.5], [0.8, 1.5], [1.0, 0]] },
        body: { tint: [[0.18, null], [0.3, '#a9c6ff', 'out'], [0.46, '#d6e2f5'], [0.62, '#a9c6ff'], [1.0, null]],
                rot: [[0, 0], [0.46, 0], [0.52, 3.5, 'out'], [0.62, -3, 'sine'], [0.74, 2, 'sine'], [0.86, -1, 'sine'], [0.98, 0, 'sine']] },
        halo: { alpha: [[0, 1], [0.16, 0.6], [0.3, 1.33, 'out'], [0.46, 1], [0.62, 1.33], [1.1, 1]], sx: [[0.16, 1], [0.3, 1.12, 'out'], [0.46, 1.03], [0.62, 1.1], [1.1, 1]], sy: [[0.16, 1], [0.3, 1.12, 'out'], [0.46, 1.03], [0.62, 1.1], [1.1, 1]] },
        gleam: { alpha: [[0.18, 0], [0.3, 0.7, 'out'], [0.46, 0.3], [0.62, 0.6], [1.0, 0]] },
        wisp: { alpha: [[0.3, 0], [0.42, 1, 'out'], [0.9, 0.7], [1.16, 0]], y: [[0.3, 0], [1.16, -170, 'out']], sx: [[0.3, 0.5], [0.6, 1.1], [1.16, 0.8]], sy: [[0.3, 0.5], [0.6, 1.2], [1.16, 1.0]] } },
      events: [[0.3, 'fx', 'koz', { part: 'flame', y: -150, adet: 14, renk: '#7fb8ff' }], [0.3, 'fx', 'isin', { part: 'flame', renk: '#8fc4ff' }]] },
    dim: DIM,
  },
};

// =========================================================================================== H3 lyre: five strings plucked one after the other
{
  const strings = [1, 2, 3, 4, 5].map(i => part('H3', 'string' + i, { arc: [-8, 8] }));
  const pluck = (t, a) => [[t, 0], [+(t + 0.045).toFixed(3), a, 'out'], [+(t + 0.1).toFixed(3), -a * 0.8, 'sine'], [+(t + 0.165).toFixed(3), a * 0.55, 'sine'], [+(t + 0.24).toFixed(3), -a * 0.3, 'sine'], [+(t + 0.33).toFixed(3), 0, 'sine']];
  const note = i => aux('note' + i, 'ring', [44, 46], { parent: 'body', x: r1(DOC.symbols.H3.parts.find(p => p.name === 'string' + i).rest.x - DOC.symbols.H3.parts.find(p => p.name === 'body').rest.x), y: -150, z: 3, blend: 'add', tint: '#8dffb0' });
  const T0 = 0.26, STEP = 0.085, tr = {}, build = [], events = [];
  [1, 2, 3, 4, 5].forEach((i, n) => { const t = +(T0 + n * STEP).toFixed(3); tr['string' + i] = { rot: pluck(t, 7.8), tint: [[t, null], [+(t + 0.05).toFixed(3), '#ffffff', 'out'], [+(t + 0.3).toFixed(3), null]] };
    build.push(['puff', { part: 'note' + i, at: +(t + 0.03).toFixed(3), dur: 0.5, rise: 92, drift: (n - 2) * 14, from: 0.45, to: 1.45, peak: 0.95 }]); events.push([t, 'fx', 'nota', { part: 'string' + i, i }]); });
  tr.$root = sq([[0, 1], [0.1, 1.02, 'sine'], [0.22, 0.94, 'sine'], [0.29, 1.025, 'out'], [0.345, 0.99], [0.375, 1.03, 'out'], [0.43, 0.99], [0.46, 1.035, 'out'], [0.515, 0.99], [0.545, 1.04, 'out'], [0.6, 0.995], [0.63, 1.05, 'out'], [0.7, 1.0], [0.84, 1.1, 'sine'], [0.98, 0.975, 'sine'], [1.1, 1.01, 'sine'], [1.2, 1, 'sine']],
               [[0, 1], [0.1, 0.985, 'sine'], [0.22, 1.05, 'sine'], [0.29, 0.985, 'out'], [0.345, 1.0], [0.375, 0.98, 'out'], [0.43, 1.0], [0.46, 0.98, 'out'], [0.515, 1.0], [0.545, 0.975, 'out'], [0.6, 1.0], [0.63, 0.97, 'out'], [0.7, 1.0], [0.84, 1.08, 'sine'], [0.98, 0.98, 'sine'], [1.1, 1.006, 'sine'], [1.2, 1, 'sine']]);
  tr.bar = { y: [[0.22, 0], [0.3, 6, 'out'], [0.44, -3], [0.6, 0]] };
  tr.$root.y = [[0, 0], [0.7, 0], [0.84, -24, 'quadOut'], [0.98, 0, 'quadIn'], [1.06, -5, 'quadOut'], [1.14, 0, 'quadIn']];
  DEFS.H3 = {
    name: 'H3', size: [256, 256], base: [0, 117], varsayilan: false,
    parts: [part('H3', 'bar'), ...strings, part('H3', 'body'), ...[1, 2, 3, 4, 5].map(note),
      { name: 'run', type: 'shimmer', parent: 'body', over: 'string3', x: 0, y: -120, rot: 90, size: [40, 60], z: 0.9, tint: '#ffffff' }],
    clips: {
      // the frame lands; all five strings ring and die out (outer strings swing widest)
      land: { dur: 0.5, build: [['squashLand', { dur: 0.24, amount: 0.1, rebound: 0.2, stretch: 0.03 }], ['jiggle', { at: 0.2, dur: 0.3, amount: 0.035, waves: 2 }]],
        tracks: Object.fromEntries([1, 2, 3, 4, 5].map((i, n) => ['string' + i, { rot: [[0, 0], [0.05, (n % 2 ? -1 : 1) * (1.6 + Math.abs(n - 2) * 0.5), 'out'], [0.14, (n % 2 ? 1 : -1) * 1.3], [0.24, (n % 2 ? -1 : 1) * 0.8], [0.35, (n % 2 ? 1 : -1) * 0.35], [0.48, 0]] }])),
        events: [[0, 'sfx', 'land_high']] },
      // every 4 s the middle string hums: a tiny swing and a light running down it
      idle: { dur: 4.0, loop: true, tracks: { string3: { rot: [[0, 0], [2.6, 0], [2.68, 0.9, 'out'], [2.8, -0.7], [2.94, 0.4], [3.1, -0.15], [3.3, 0], [4.0, 0]] },
        run: { alpha: [[0, 0], [2.6, 0], [2.7, 0.9], [3.2, 0.9], [3.35, 0], [4.0, 0]], y: [[2.6, -165], [3.35, -65, 'inOut']] } } },
      // win: the frame is squeezed (a breath in), then the strings are plucked left to right, each throwing a green ring of sound,
      // while the frame swells and rings down
      win: { dur: 1.24, tracks: tr, build, events },
      dim: DIM,
    },
  };
}

// =========================================================================================== H2 ferryman's purse: squeezed, coins fountain, refills
{
  const coins = ['coinBackL', 'coinBackR', 'coinBackM', 'coin1', 'coin2', 'coin3'];
  const fly = (t, h, dx, spin) => ({ y: [[t, 0], [+(t + 0.2).toFixed(3), -h * 2.3, 'quadOut'], [+(t + 0.44).toFixed(3), 0, 'quadIn'], [+(t + 0.5).toFixed(3), -h * 0.18, 'quadOut'], [+(t + 0.57).toFixed(3), 0, 'quadIn']],
    x: [[t, 0], [+(t + 0.2).toFixed(3), dx * 2.2, 'out'], [+(t + 0.44).toFixed(3), 0, 'sine']], rot: [[t, 0], [+(t + 0.2).toFixed(3), spin * 1.4, 'out'], [+(t + 0.44).toFixed(3), 0, 'sine']] });
  const winT = {
    body: { sx: [[0, 1], [0.18, 1.18, 'sine'], [0.34, 0.72, BEZ], [0.52, 1.12, 'sine'], [0.7, 0.95, 'sine'], [0.88, 1.02, 'sine'], [1.04, 1, 'sine']],
            sy: [[0, 1], [0.18, 0.84, 'sine'], [0.34, 1.3, BEZ], [0.52, 0.9, 'sine'], [0.7, 1.04, 'sine'], [0.88, 0.99, 'sine'], [1.04, 1, 'sine']] },
    coinBackM: fly(0.3, 58, 2, 18), coin3: fly(0.36, 50, -3, -22), coinBackL: fly(0.42, 44, -9, -26), coinBackR: fly(0.48, 46, 10, 24), coin1: fly(0.54, 36, -7, 16), coin2: fly(0.6, 38, 8, -18),
    glint: { alpha: [[0.5, 0], [0.56, 1], [0.8, 0]], sx: [[0.5, 0.3], [0.62, 1.2, 'out'], [0.8, 0.4]], sy: [[0.5, 0.3], [0.62, 1.2, 'out'], [0.8, 0.4]], rot: [[0.5, 0], [0.8, 70, 'lin']] } };
  DEFS.H2 = {
    name: 'H2', size: [256, 256], base: [0, 107], varsayilan: false,
    parts: [part('H2', 'body'), ...coins.map(c => part('H2', c, { arc: [-30, 30] })),
      aux('glint', 'spark4', [70, 70], { parent: 'body', x: 4, y: -214, z: 4, blend: 'add', tint: '#fff2b0' })],
    clips: {
      // soft and heavy: a deep jelly squash; the three front coins hop one after the other
      land: { dur: 0.52, build: [['jiggle', { part: 'body', at: 0.03, dur: 0.46, amount: 0.12, waves: 2 }]],
        tracks: { coin1: { y: [[0.04, 0], [0.13, -13, 'quadOut'], [0.23, 0, 'quadIn']] }, coin3: { y: [[0.09, 0], [0.19, -15, 'quadOut'], [0.3, 0, 'quadIn']] }, coin2: { y: [[0.14, 0], [0.24, -12, 'quadOut'], [0.35, 0, 'quadIn']] } },
        events: [[0, 'sfx', 'land_high']] },
      // the purse breathes; one coin glints
      idle: { dur: 3.0, loop: true, tracks: { body: { sx: [[0, 1], [1.5, 1.02], [3.0, 1]], sy: [[0, 1], [1.5, 0.982], [3.0, 1]] },
        glint: { alpha: [[0, 0], [1.9, 0], [2.0, 0.9], [2.3, 0]], sx: [[1.9, 0.3], [2.1, 0.8], [2.3, 0.3]], sy: [[1.9, 0.3], [2.1, 0.8], [2.3, 0.3]], rot: [[1.9, 0], [2.3, 50, 'lin']] } } },
      // win: swells (breath in), is squeezed thin and tall, six coins shoot straight up out of the mouth one after the other and
      // drop back in with a small bounce while the velvet wobbles back to shape
      win: { dur: 1.24, tracks: winT, events: [[0.34, 'fx', 'para', { part: 'coinBackM', adet: 12 }], [0.36, 'fx', 'isilti', { part: 'glint', adet: 8 }]] },
      dim: DIM,
    },
  };
}

// =========================================================================================== H1 bitten helmet: heavy hop, the crest fans out, a new bite mark
DEFS.H1 = {
  name: 'H1', size: [256, 256], base: [-11, 122], varsayilan: false,
  parts: [part('H1', 'crest', { arc: [-6, 6] }), part('H1', 'body'),
    aux('eye', 'soft_dot', [110, 60], { parent: 'body', x: -34, y: -86, z: 2, blend: 'add', tint: '#ff3a2a' }),
    aux('bite', 'bite', [96, 96], { parent: 'body', x: 2, y: -34, z: 3 }),
    aux('dust', 'dust', [120, 60], { x: -11, y: 118, z: -1 })],
  clips: {
    // heavy: one dull squash, no bounce; the crest collapses and springs back up
    land: { dur: 0.46,
      tracks: { $root: sq([[0, 1.03], [0.07, 0.9, 'out'], [0.2, 1.025], [0.32, 1]], [[0, 0.98], [0.07, 1.06, 'out'], [0.2, 0.99], [0.32, 1]]),
                crest: { sy: [[0, 1], [0.1, 0.78, 'out'], [0.26, 1.07, 'sine'], [0.37, 0.98, 'sine'], [0.46, 1, 'sine']], rot: [[0, 0], [0.1, 3, 'out'], [0.26, -1.5], [0.46, 0]] } },
      build: [['puff', { part: 'dust', at: 0.02, dur: 0.36, rise: 4, from: 0.6, to: 1.4, peak: 0.55 }]],
      events: [[0, 'sfx', 'land_high']] },
    // the horsehair crest sways; every 5 s the eye slit glints
    idle: { dur: 5.0, loop: true,
      tracks: { crest: { sy: [[0, 1], [0.8, 1.035], [1.7, 0.99], [2.5, 1.03], [3.4, 0.995], [4.2, 1.02], [5.0, 1]], rot: [[0, 0], [1.2, 1.2], [2.5, -0.8], [3.8, 1], [5.0, 0]] },
                eye: { alpha: [[0, 0], [3.6, 0], [3.8, 0.7], [4.3, 0]] } } },
    // win: sinks, hops (heavy, late), the crest fans up like a cockscomb and whips; on landing a NEW bite mark stars the cheek
    // guard and the eye slit burns red
    win: { dur: 1.22,
      build: [['hop', { at: 0.08, dur: 0.68, height: 46, squash: 0.18, anticip: 0.36, land: 0.3 }], ['settle', { at: 0.68, dur: 0.34, amount: 0.06 }],
              ['puff', { part: 'dust', at: 0.56, dur: 0.34, rise: 4, from: 0.6, to: 1.5, peak: 0.6 }]],
      tracks: {
        crest: { sy: [[0, 1], [0.28, 1.08, 'sine'], [0.46, 0.8, 'sine'], [0.6, 0.74, 'sine'], [0.74, 1.5, BEZ], [0.86, 1.12, 'sine'], [0.96, 1.26, 'sine'], [1.08, 0.96, 'sine'], [1.18, 1, 'sine']],
                 rot: [[0, 0], [0.3, -2], [0.5, 4, 'sine'], [0.74, -5, 'out'], [0.88, 3], [1.0, -1.5], [1.12, 0]] },
        bite: { alpha: [[0.56, 0], [0.6, 1], [0.84, 1], [1.02, 0]], sx: [[0.56, 0.3], [0.66, 1.35, 'out'], [1.02, 1.05]], sy: [[0.56, 0.3], [0.66, 1.35, 'out'], [1.02, 1.05]], rot: [[0.56, -12], [1.02, 6, 'out']] },
        eye: { alpha: [[0.5, 0], [0.64, 1, 'out'], [0.9, 0.7], [1.18, 0]] } },
      events: [[0.58, 'fx', 'kivilcim', { part: 'bite', adet: 14, renk: '#dfe6f2' }], [0.58, 'fx', 'sarsinti', { guc: 2 }]] },
    dim: DIM,
  },
};

// =========================================================================================== W WILD: the lava pads step outward, the shield punches
{
  const pads = [1, 2, 3, 4, 5].map(i => part('W', 'pad' + i));
  const press = (t, s) => ({ sx: [[t, 1], [+(t + 0.07).toFixed(3), s, 'out'], [+(t + 0.2).toFixed(3), 0.96, 'sine'], [+(t + 0.3).toFixed(3), 1, 'sine']], sy: [[t, 1], [+(t + 0.07).toFixed(3), s, 'out'], [+(t + 0.2).toFixed(3), 0.96, 'sine'], [+(t + 0.3).toFixed(3), 1, 'sine']] });
  const breathe = (t0) => { const k = [[0, 1]]; if (t0 > 0) k.push([t0, 1]); k.push([+(t0 + 0.7).toFixed(2), 1.07], [+(t0 + 1.5).toFixed(2), 1], [2.6, 1]); return { sx: k, sy: k.map(a => a.slice()) }; };
  DEFS.W = {
    name: 'W', size: [256, 256], base: [0, 118], varsayilan: false,
    parts: [part('W', 'body'), ...pads,
      aux('heat', 'soft_dot', [210, 190], { parent: 'body', x: 0, y: -150, z: 0.5, blend: 'add', tint: '#ff7a1a' }),
      aux('ember1', 'ember', [26, 38], { parent: 'body', x: -40, y: -190, z: 3, blend: 'add' }), aux('ember2', 'ember', [22, 32], { parent: 'body', x: 44, y: -180, z: 3, blend: 'add' }),
      aux('ring', 'ring', [230, 230], { parent: 'body', x: 0, y: -118, z: 4, blend: 'add', tint: '#ffb060' })],
    clips: {
      // a natural WILD drops like an iron plate: 6 % squash, the pads flare once
      land: { dur: 0.4, build: [['squashLand', { dur: 0.16, amount: 0.06, rebound: 0.2, stretch: 0.02 }], ['shake', { at: 0.06, dur: 0.3, amp: 3, freq: 30 }]],
        tracks: { heat: { alpha: [[0, 0.7], [0.4, 0, 'out']] }, pad3: { sx: [[0, 1.12], [0.3, 1, 'out']], sy: [[0, 1.12], [0.3, 1, 'out']] } },
        events: [[0, 'sfx', 'land_high']] },
      // a WILD born from a bone is STAMPED onto the cell: 1.6 -> 1 in 0.22 s, iron ring, heat ring
      stamp: { dur: 0.5, fade: 0,
        tracks: { $root: { sx: [[0, 1.6], [0.2, 0.93, 'quadIn'], [0.3, 1.04, 'out'], [0.42, 1, 'sine']], sy: [[0, 1.6], [0.2, 0.93, 'quadIn'], [0.3, 1.04, 'out'], [0.42, 1, 'sine']], alpha: [[0, 0], [0.08, 1, 'out']] },
                  ring: { alpha: [[0.18, 0], [0.22, 0.9], [0.5, 0]], sx: [[0.18, 0.5], [0.5, 1.25, 'out']], sy: [[0.18, 0.5], [0.5, 1.25, 'out']] },
                  heat: { alpha: [[0.18, 0], [0.24, 1], [0.5, 0]] } },
        events: [[0.2, 'sfx', 'wild_stamp'], [0.2, 'fx', 'koz', { part: 'pad3', adet: 8 }]] },
      // the lava pads breathe one after the other; an ember rises now and then
      idle: { dur: 2.6, loop: true,
        tracks: { pad3: breathe(0), pad1: breathe(0.12), pad2: breathe(0.24), pad4: breathe(0.36), pad5: breathe(0.48),
                  ember1: { alpha: [[0, 0], [0.9, 0], [1.05, 0.9], [1.7, 0]], y: [[0.9, 0], [1.7, -40, 'out']] }, ember2: { alpha: [[0, 0], [1.9, 0], [2.05, 0.8], [2.6, 0]], y: [[1.9, 0], [2.6, -34, 'out']] } } },
      // waiting next to a possible win: the pads flicker hot, the shield strains
      anticipate: { dur: 0.6, loop: true,
        tracks: { $root: sq([[0, 1.02], [0.15, 1.04], [0.3, 1.02], [0.45, 1.045], [0.6, 1.02]], [[0, 0.985], [0.15, 0.975], [0.3, 0.985], [0.45, 0.97], [0.6, 0.985]]),
                  pad3: { sx: [[0, 1.06], [0.2, 1.14], [0.4, 1.04], [0.6, 1.06]], sy: [[0, 1.06], [0.2, 1.14], [0.4, 1.04], [0.6, 1.06]] }, heat: { alpha: [[0, 0.35], [0.2, 0.6], [0.4, 0.3], [0.6, 0.35]] } } },
      // win: the shield is pressed down, the four toe pads press outward one by one like a step, the big pad follows, then the
      // whole shield punches out with a heat ring and settles
      win: { dur: 1.2,
        tracks: Object.assign({
          $root: sq([[0, 1], [0.18, 0.86, 'sine'], [0.3, 0.9], [0.6, 0.91], [0.72, 1.36, BEZ], [0.86, 0.94, 'sine'], [1.0, 1.025, 'sine'], [1.14, 1, 'sine']],
                    [[0, 1], [0.18, 1.08, 'sine'], [0.3, 1.05], [0.6, 1.05], [0.72, 1.27, BEZ], [0.86, 0.97, 'sine'], [1.0, 1.015, 'sine'], [1.14, 1, 'sine']]),
          heat: { alpha: [[0.2, 0], [0.7, 0.9, 'quadIn'], [1.1, 0]] },
          ring: { alpha: [[0.66, 0], [0.72, 0.9], [1.05, 0]], sx: [[0.66, 0.4], [1.05, 1.2, 'out']], sy: [[0.66, 0.4], [1.05, 1.2, 'out']] },
          ember1: { alpha: [[0.7, 0], [0.76, 1], [1.1, 0]], y: [[0.7, 0], [1.1, -50, 'out']], x: [[0.7, 0], [1.1, -14, 'out']] }, ember2: { alpha: [[0.72, 0], [0.8, 1], [1.14, 0]], y: [[0.72, 0], [1.14, -44, 'out']], x: [[0.72, 0], [1.14, 12, 'out']] },
        }, { pad1: press(0.2, 1.7), pad2: press(0.28, 1.7), pad4: press(0.36, 1.7), pad5: press(0.44, 1.7), pad3: press(0.52, 1.6) }),
        events: [[0.72, 'fx', 'koz', { part: 'pad3', adet: 20 }], [0.72, 'fx', 'halka', { part: 'pad3', renk: '#ff9a3c' }], [0.72, 'fx', 'sarsinti', { guc: 2 }]] },
      dim: DIM,
    },
  };
}

// =========================================================================================== S BONUS bowl: the steak jumps, the bowl takes the hit
DEFS.S = {
  name: 'S', size: [256, 256], base: [0, 90], varsayilan: false,
  parts: [
    aux('rays', 'rays', [300, 294], { x: 0, y: 0, z: -2, blend: 'add' }),
    aux('column', 'column', [120, 250], { x: 0, y: 60, pivot: [0.5, 1], z: -1, blend: 'add', tint: '#ffe08a' }),
    part('S', 'body'), part('S', 'steak', { arc: [-8, 8] }), part('S', 'front'),
    aux('steam1', 'soft_dot', [44, 44], { parent: 'body', x: -34, y: -150, z: 3, tint: '#fff4d6' }), aux('steam2', 'soft_dot', [38, 38], { parent: 'body', x: 30, y: -156, z: 3, tint: '#fff4d6' }),
    { name: 'shine', type: 'shimmer', parent: 'front', over: 'front', x: 0, y: -40, rot: 18, size: [40, 160], z: 4, tint: '#fff3c0' },
    aux('ring', 'ring', [250, 80], { x: 0, y: 88, z: -0.5, blend: 'add', tint: '#ffd24a' }),
  ],
  clips: {
    // the bowl RATTLES: two quick vertical hops (8 %, 3 %; no turning); the steak shakes in counter-phase; light column + floor ring
    land: { dur: 0.62,
      tracks: {
        $root: { y: [[0, 0], [0.1, -20, 'quadOut'], [0.2, 0, 'quadIn'], [0.28, -8, 'quadOut'], [0.36, 0, 'quadIn']],
                 sy: [[0, 0.9], [0.06, 1.05, 'out'], [0.2, 1.02], [0.24, 0.93, 'out'], [0.3, 1.02], [0.36, 1.01], [0.4, 0.96, 'out'], [0.5, 1.01], [0.58, 1]],
                 sx: [[0, 1.07], [0.06, 0.97, 'out'], [0.2, 0.99], [0.24, 1.05, 'out'], [0.3, 0.99], [0.36, 0.995], [0.4, 1.03, 'out'], [0.5, 0.995], [0.58, 1]] },
        steak: { y: [[0, 6], [0.1, 0], [0.2, -12, 'quadOut'], [0.3, 2, 'quadIn'], [0.37, -6, 'quadOut'], [0.46, 1, 'quadIn'], [0.54, 0]], rot: [[0, 0], [0.2, -4], [0.34, 3], [0.46, -1.5], [0.58, 0]] },
        column: { alpha: [[0, 0.9], [0.3, 0.6], [0.62, 0]], sx: [[0, 1.2], [0.62, 0.7]] },
        ring: { alpha: [[0, 0.9], [0.5, 0]], sx: [[0, 0.4], [0.5, 1.2, 'out']], sy: [[0, 0.4], [0.5, 1.2, 'out']] } },
      events: [[0, 'sfx', 'land_bonus_1'], [0, 'fx', 'isin', { part: 'column' }]] },
    // smell of steak: two puffs of steam rise in turn; a light band crosses the ribbon
    idle: { dur: 3.2, loop: true, build: [['puff', { part: 'steam1', at: 0.2, dur: 1.3, rise: 44, drift: -8, from: 0.5, to: 1.5, peak: 0.42 }], ['puff', { part: 'steam2', at: 1.4, dur: 1.3, rise: 40, drift: 9, from: 0.5, to: 1.4, peak: 0.38 }],
      ['shimmerSweep', { part: 'shine', at: 2.3, dur: 0.7, peak: 0.6 }]] },
    // two BONUS on the board: the steak trembles, the rays glow up and down
    anticipate: { dur: 0.64, loop: true,
      tracks: { steak: { y: [[0, -5], [0.08, -8], [0.16, -4], [0.24, -9], [0.32, -5], [0.4, -8], [0.48, -4], [0.56, -8], [0.64, -5]], rot: [[0, -1.5], [0.16, 1.5], [0.32, -1.5], [0.48, 1.5], [0.64, -1.5]] },
                rays: { alpha: [[0, 0.3], [0.32, 0.6], [0.64, 0.3]], rot: [[0, 0], [0.64, 12, 'lin']], sx: [[0, 0.85], [0.64, 0.85]], sy: [[0, 0.85], [0.64, 0.85]] },
                $root: sq([[0, 1.02], [0.32, 1.035], [0.64, 1.02]], [[0, 0.99], [0.32, 0.98], [0.64, 0.99]]) } },
    // win: the bowl dips, the steak is flipped a fifth of the cell into the air (golden rays turn behind), drops back, the bowl
    // is squashed by the hit, the steak bounces once more and lies still
    win: { dur: 1.3,
      tracks: {
        steak: { y: [[0, 0], [0.12, 8, 'sine'], [0.26, -30, 'quadOut'], [0.38, 0, 'quadIn'], [0.44, 7, 'out'], [0.66, -112, 'quadOut'], [0.88, 0, 'quadIn'], [0.96, -12, 'quadOut'], [1.04, 0, 'quadIn']],
                 rot: [[0, 0], [0.26, 3], [0.38, 0], [0.66, -7, 'out'], [0.88, 4, 'sine'], [1.0, -2], [1.12, 0]],
                 sy: [[0, 1], [0.12, 0.94], [0.2, 1.05, 'out'], [0.38, 1.03], [0.44, 0.9, 'out'], [0.54, 1.1, 'out'], [0.66, 1], [0.88, 1.06, 'quadIn'], [0.94, 0.86, 'out'], [1.06, 1.04], [1.18, 1]],
                 sx: [[0, 1], [0.12, 1.04], [0.2, 0.97, 'out'], [0.38, 0.98], [0.44, 1.07, 'out'], [0.54, 0.95, 'out'], [0.66, 1], [0.88, 0.97, 'quadIn'], [0.94, 1.1, 'out'], [1.06, 0.98], [1.18, 1]] },
        $root: sq([[0, 1], [0.12, 0.96, 'sine'], [0.2, 1.02, 'out'], [0.38, 1], [0.44, 0.94, 'out'], [0.54, 1.03, 'out'], [0.7, 1], [0.88, 1], [0.95, 0.88, 'out'], [1.06, 1.05, 'sine'], [1.17, 0.985, 'sine'], [1.28, 1, 'sine']],
                  [[0, 1], [0.12, 1.03, 'sine'], [0.2, 0.99, 'out'], [0.38, 1], [0.44, 1.04, 'out'], [0.54, 0.98, 'out'], [0.7, 1], [0.88, 1], [0.95, 1.08, 'out'], [1.06, 0.97, 'sine'], [1.17, 1.008, 'sine'], [1.28, 1, 'sine']]),
        rays: { alpha: [[0.4, 0], [0.66, 0.85, 'out'], [1.0, 0.5], [1.28, 0]], rot: [[0.4, 0], [1.28, 60, 'lin']], sx: [[0.4, 0.5], [0.7, 1, 'out'], [1.28, 0.9]], sy: [[0.4, 0.5], [0.7, 1, 'out'], [1.28, 0.9]] } },
      build: [['shimmerSweep', { part: 'shine', at: 0.92, dur: 0.34, peak: 0.9 }]],
      events: [[0.9, 'fx', 'isilti', { part: 'steak', adet: 6, renk: '#ffd24a' }]] },
    dim: DIM,
  },
};

// =========================================================================================== BONE1..4: the bone never "wins", it is SNATCHED
/* Four picture tiers of the bone (x2-x5, x10-x25, x50-x100, x250-x500; the engine token B<n> maps to a tier, see kimlikler.json).
   `win` = the snatch: the bone lifts toward the head above its reel, vanishes into the jaw at the `isirik` event, and the cell shows
   the white crunch star and crumbs. `num` is an invisible locator for the painted number (drawn by the scene with the kit's digits).
   Each tier has its own weight: the plain bone is light and quick, the flaming one shakes and is hauled up. */
function bone(tier, o) {
  const id = 'BONE' + tier, key = 'B' + tier, g = DOC.symbols[key].parts[0], by = r1(g.rest_centre_origin.y);
  const parts = [
    aux('dustL', 'dust', [84, 70], { x: -70, y: by - 6, z: 0 }), aux('dustR', 'dust', [84, 70], { x: 72, y: by - 6, z: 0 }),
    { name: 'bone', tex: key, size: [256, 256], pivot: [0.5, +g.pivot_norm[1].toFixed(4)], x: 0, y: by, z: 1, arc: [-4, 4] },
    { name: 'num', parent: 'bone', x: 0, y: r1(-by), size: [120, 70], z: 3, aux: true, ph: { shape: 'rect', color: '#000000', alpha: 0.004 } },
    { name: 'shine', type: 'shimmer', parent: 'bone', over: 'bone', x: 0, y: r1(-by), rot: 40, size: [46, 330], z: 2, tint: o.shine },
    aux('crunch', 'bite', [180, 180], { x: 0, y: 0, z: 5 }), aux('crumbs', 'crumbs', [150, 150], { x: 0, y: 10, z: 4 }),
    aux('glint', 'spark4', [80, 80], { parent: 'bone', x: 70, y: r1(-by - 70), z: 4, blend: 'add', tint: o.shine }),
  ];
  if (o.glow) parts.unshift(aux('glow', 'soft_dot', [300, 300], { x: 0, y: 0, z: -1, blend: 'add', tint: o.glow }));
  const tB = o.bite, burst = {
    crunch: { alpha: [[tB, 0], [+(tB + 0.04).toFixed(3), 1], [+(tB + 0.22).toFixed(3), 1], [+(tB + 0.4).toFixed(3), 0]], sx: [[tB, 0.3], [+(tB + 0.1).toFixed(3), 1.05, 'out'], [+(tB + 0.4).toFixed(3), 0.95]], sy: [[tB, 0.3], [+(tB + 0.1).toFixed(3), 1.05, 'out'], [+(tB + 0.4).toFixed(3), 0.95]], rot: [[tB, -10], [+(tB + 0.4).toFixed(3), 8, 'out']] },
    crumbs: { alpha: [[tB, 0], [+(tB + 0.05).toFixed(3), 1], [+(tB + 0.3).toFixed(3), 0.9], [+(tB + 0.48).toFixed(3), 0]], y: [[tB, -10], [+(tB + 0.16).toFixed(3), -22, 'quadOut'], [+(tB + 0.48).toFixed(3), 40, 'quadIn']], sx: [[tB, 0.5], [+(tB + 0.48).toFixed(3), 1.25, 'out']], sy: [[tB, 0.5], [+(tB + 0.48).toFixed(3), 1.25, 'out']] } };
  const win = { dur: o.dur, tracks: Object.assign({}, o.win, burst), build: o.winBuild || [],
    events: [[tB, 'fx', 'isirik', { part: 'crunch', tier }], [tB, 'fx', 'kirik', { part: 'crumbs', adet: 6 + tier * 2 }]].concat(o.winEvents || []) };
  const idleT = { num: { sx: [[0, 1], [0.35, 1.1, 'out'], [0.8, 1], [1.6, 1]], sy: [[0, 1], [0.35, 1.1, 'out'], [0.8, 1], [1.6, 1]] } };
  if (o.glow) idleT.glow = { alpha: [[0, 0.35], [0.8, 0.6], [1.6, 0.35]] };
  DEFS[id] = { name: id, size: [256, 256], base: [0, by], varsayilan: false, parts,
    clips: {
      land: o.land,
      // on the board for 350-600 ms only: the number beats once, a light band crosses the bone
      idle: { dur: 1.6, loop: true, tracks: idleT, build: [['shimmerSweep', { part: 'shine', at: 0.5, dur: 0.6, peak: 0.6 }]] },
      // the head above is about to take it: the bone rattles on the spot
      anticipate: o.anticipate,
      win, dim: DIM,
    } };
}
// tier 1 (x2-x5): light, dry. Two bounces (15 %, 5 %). Snatch: flattened, jumps up thin and is gone.
bone(1, { shine: '#ffffff', bite: 0.32, dur: 0.92,
  land: { dur: 0.6, tracks: { $root: { y: [[0, 0], [0.13, -38, 'quadOut'], [0.26, 0, 'quadIn'], [0.35, -13, 'quadOut'], [0.44, 0, 'quadIn']],
      sy: [[0, 0.86], [0.07, 1.06, 'out'], [0.26, 1.03], [0.31, 0.9, 'out'], [0.4, 1.02], [0.44, 1.01], [0.48, 0.95, 'out'], [0.56, 1]], sx: [[0, 1.1], [0.07, 0.97, 'out'], [0.26, 0.99], [0.31, 1.07, 'out'], [0.4, 0.99], [0.44, 0.995], [0.48, 1.03, 'out'], [0.56, 1]] } },
    build: [['puff', { part: 'dustL', at: 0, dur: 0.34, rise: 6, drift: -20, from: 0.4, to: 1.2, peak: 0.6 }], ['puff', { part: 'dustR', at: 0, dur: 0.34, rise: 6, drift: 20, from: 0.4, to: 1.2, peak: 0.6 }]],
    events: [[0, 'sfx', 'land_bone'], [0.26, 'sfx', 'land_bone', { ikinci: true }]] },
  anticipate: { dur: 0.5, loop: true, tracks: { bone: { rot: [[0, -1.6], [0.125, 1.6], [0.25, -1.6], [0.375, 1.6], [0.5, -1.6]], y: [[0, -3], [0.125, 0], [0.25, -3], [0.375, 0], [0.5, -3]] } } },
  win: { bone: { sy: [[0, 1], [0.16, 0.86, 'sine'], [0.3, 1.22, BEZ], [0.38, 1.3], [0.52, 1], [0.64, 0.95, 'sine'], [0.78, 1.02, 'sine'], [0.9, 1, 'sine']],
                 sx: [[0, 1], [0.16, 1.1, 'sine'], [0.3, 0.84, BEZ], [0.38, 0.7], [0.52, 1], [0.64, 1.04, 'sine'], [0.78, 0.99, 'sine'], [0.9, 1, 'sine']],
                 y: [[0, 0], [0.16, 0], [0.3, -40, 'quadIn'], [0.38, -96, 'lin'], [0.52, 0, 'sine'], [0.64, 7, 'sine'], [0.78, -2, 'sine'], [0.9, 0, 'sine']],
                 alpha: [[0.28, 1], [0.36, 0, 'lin']] } } });
// tier 2 (x10-x25): meatier. One bounce and a wobble. Snatch: tugged left and right twice, then it shrinks away into the jaw with a silver glint.
bone(2, { shine: '#e8f2ff', bite: 0.52, dur: 1.04,
  land: { dur: 0.6, tracks: { $root: { y: [[0, -10], [0.06, 0, 'quadIn'], [0.2, -9, 'quadOut'], [0.3, 0, 'quadIn']],
      sy: [[0, 1.08], [0.06, 0.8, 'out'], [0.2, 1.03], [0.3, 0.9, 'out'], [0.6, 1]], sx: [[0, 0.95], [0.06, 1.14, 'out'], [0.2, 0.99], [0.3, 1.07, 'out'], [0.6, 1]] } },
    build: [['jiggle', { part: 'bone', at: 0.32, dur: 0.28, amount: 0.045, waves: 4 }], ['puff', { part: 'dustL', at: 0, dur: 0.36, rise: 6, drift: -24, from: 0.5, to: 1.3, peak: 0.65 }], ['puff', { part: 'dustR', at: 0, dur: 0.36, rise: 6, drift: 24, from: 0.5, to: 1.3, peak: 0.65 }], ['glint', { part: 'glint', at: 0.3, dur: 0.3, scale: 0.9, spin: 50 }]],
    events: [[0, 'sfx', 'land_bone'], [0.3, 'sfx', 'land_bone', { ikinci: true }]] },
  anticipate: { dur: 0.56, loop: true, tracks: { bone: { rot: [[0, -2], [0.14, 2], [0.28, -2], [0.42, 2], [0.56, -2]] }, $root: sq([[0, 1.02], [0.28, 1.04], [0.56, 1.02]], [[0, 0.99], [0.28, 0.975], [0.56, 0.99]]) } },
  win: { bone: { rot: [[0, 0], [0.1, -3.4, 'sine'], [0.22, 3.4, 'sine'], [0.33, -2.6, 'sine'], [0.42, 0, 'sine']],
                 sx: [[0, 1], [0.36, 1.06, 'sine'], [0.44, 1.1, 'sine'], [0.58, 0.3, 'quadIn'], [0.76, 1.05, 'sine'], [0.9, 0.99, 'sine'], [1.02, 1, 'sine']],
                 sy: [[0, 1], [0.36, 1.0, 'sine'], [0.44, 0.9, 'sine'], [0.58, 0.3, 'quadIn'], [0.76, 1.05, 'sine'], [0.9, 0.99, 'sine'], [1.02, 1, 'sine']],
                 y: [[0, 0], [0.1, -6], [0.22, -3], [0.33, -8], [0.44, 4, 'sine'], [0.58, -50, 'quadIn'], [0.76, 0, 'sine']],
                 alpha: [[0.5, 1], [0.58, 0, 'lin']] } },
  winBuild: [['glint', { part: 'glint', at: 0.36, dur: 0.3, scale: 1.2, spin: 80 }]] });
// tier 3 (x50-x100): gold, heavy. One low bounce. Snatch: it swells with a light band across it, holds, sinks, then is drawn out long and thin.
bone(3, { shine: '#fff6c8', glow: '#ffc93c', bite: 0.66, dur: 1.14,
  land: { dur: 0.56, tracks: { $root: { sy: [[0, 1.02], [0.05, 0.9, 'out'], [0.14, 0.99, 'sine'], [0.2, 0.9, 'out'], [0.34, 1.01, 'sine'], [0.56, 1, 'sine']], sx: [[0, 0.99], [0.05, 1.07, 'out'], [0.14, 1.0, 'sine'], [0.2, 1.07, 'out'], [0.34, 0.995, 'sine'], [0.56, 1, 'sine']] },
      bone: { rot: [[0, 3.6], [0.05, 3.2], [0.18, -3.4, 'quadIn'], [0.3, 1.1, 'out'], [0.42, -0.4, 'sine'], [0.56, 0, 'sine']] },
      glow: { alpha: [[0, 0.3], [0.2, 1, 'out'], [0.56, 0.35, 'out']] } },
    build: [['puff', { part: 'dustL', at: 0.02, dur: 0.4, rise: 4, drift: -30, from: 0.6, to: 1.5, peak: 0.7 }], ['puff', { part: 'dustR', at: 0.18, dur: 0.38, rise: 4, drift: 30, from: 0.6, to: 1.5, peak: 0.7 }], ['shimmerSweep', { part: 'shine', at: 0.22, dur: 0.32, peak: 0.9 }]],
    events: [[0.02, 'sfx', 'land_bone', { agir: true }], [0.2, 'sfx', 'land_bone', { ikinci: true }]] },
  anticipate: { dur: 0.6, loop: true, tracks: { $root: sq([[0, 1.03], [0.15, 1.06], [0.3, 1.03], [0.45, 1.065], [0.6, 1.03]], [[0, 1.03], [0.15, 1.01], [0.3, 1.03], [0.45, 1.005], [0.6, 1.03]]), glow: { alpha: [[0, 0.5], [0.3, 0.8], [0.6, 0.5]] } } },
  win: { bone: { sy: [[0, 1], [0.14, 0.93, 'sine'], [0.36, 1.12, 'out'], [0.56, 1.09, 'sine'], [0.63, 1.2, 'sine'], [0.74, 0.4, 'quadIn'], [0.9, 1.04, 'sine'], [1.02, 0.99, 'sine'], [1.12, 1, 'sine']],
                 sx: [[0, 1], [0.14, 1.05, 'sine'], [0.36, 1.1, 'out'], [0.56, 1.08, 'sine'], [0.63, 1.18, 'sine'], [0.74, 0.4, 'quadIn'], [0.9, 1.04, 'sine'], [1.02, 0.99, 'sine'], [1.12, 1, 'sine']],
                 y: [[0, 0], [0.14, 2, 'sine'], [0.6, -34, 'inOut'], [0.74, -58, 'quadIn'], [0.9, 0, 'sine']],
                 rot: [[0.14, 0], [0.3, -2, 'sine'], [0.46, 2, 'sine'], [0.6, 0, 'sine']],
                 alpha: [[0.64, 1], [0.72, 0, 'lin']] },
         glow: { alpha: [[0, 0.35], [0.32, 0.95, 'out'], [0.6, 0.8], [0.84, 0]] } },
  winBuild: [['shimmerSweep', { part: 'shine', at: 0.2, dur: 0.34, peak: 0.95 }]] });
// tier 4 (x250-x500): the flaming giant. Slams down (no bounce) and shakes. Snatch: it roars (two flares), shudders, sinks, and is hauled up.
bone(4, { shine: '#fff0b0', glow: '#ff7a1a', bite: 0.8, dur: 1.3,
  land: { dur: 0.66, tracks: { $root: { sy: [[0, 0.8], [0.1, 1.05, 'out'], [0.22, 0.95, 'sine'], [0.36, 1.02, 'sine'], [0.5, 1, 'sine']], sx: [[0, 1.12], [0.1, 0.98, 'out'], [0.22, 1.03, 'sine'], [0.36, 0.99, 'sine'], [0.5, 1, 'sine']] },
      glow: { alpha: [[0, 1], [0.2, 0.6], [0.66, 0.35, 'out']], sx: [[0, 1.3], [0.66, 1, 'out']], sy: [[0, 1.3], [0.66, 1, 'out']] } },
    build: [['shake', { at: 0.04, dur: 0.5, amp: 5, freq: 26 }], ['puff', { part: 'dustL', at: 0, dur: 0.5, rise: 8, drift: -34, from: 0.7, to: 1.8, peak: 0.8 }], ['puff', { part: 'dustR', at: 0, dur: 0.5, rise: 8, drift: 34, from: 0.7, to: 1.8, peak: 0.8 }]],
    events: [[0, 'sfx', 'bone_giant'], [0, 'fx', 'sarsinti', { guc: 6 }], [0, 'fx', 'koz', { part: 'bone', adet: 14 }]] },
  anticipate: { dur: 0.5, loop: true, build: [['shake', { at: 0, dur: 0.5, amp: 2.4, freq: 24, decay: false }]],
    tracks: { glow: { alpha: [[0, 0.6], [0.25, 0.95], [0.5, 0.6]], sx: [[0, 1.05], [0.25, 1.15], [0.5, 1.05]], sy: [[0, 1.05], [0.25, 1.15], [0.5, 1.05]] } } },
  win: { bone: { sy: [[0, 1], [0.12, 0.94, 'sine'], [0.24, 1.09, 'out'], [0.36, 0.98, 'sine'], [0.48, 1.12, 'out'], [0.6, 1.0, 'sine'], [0.7, 0.88, 'sine'], [0.82, 1.22, 'quadIn'], [0.94, 1.3], [1.06, 1], [1.16, 0.96, 'sine'], [1.28, 1, 'sine']],
                 sx: [[0, 1], [0.12, 1.04, 'sine'], [0.24, 1.07, 'out'], [0.36, 1.0, 'sine'], [0.48, 1.09, 'out'], [0.6, 1.0, 'sine'], [0.7, 1.08, 'sine'], [0.82, 0.86, 'quadIn'], [0.94, 0.76], [1.06, 1], [1.16, 1.03, 'sine'], [1.28, 1, 'sine']],
                 y: [[0.6, 0], [0.7, 0], [0.82, -46, 'quadIn'], [0.94, -118, 'lin'], [1.06, 0, 'sine'], [1.16, 8, 'sine'], [1.28, 0, 'sine']],
                 alpha: [[0.78, 1], [0.86, 0, 'lin']] },
         glow: { alpha: [[0, 0.35], [0.24, 1, 'out'], [0.36, 0.6], [0.48, 1, 'out'], [0.74, 0.8], [0.98, 0]], sx: [[0, 1], [0.24, 1.25, 'out'], [0.36, 1.05], [0.48, 1.3, 'out'], [0.98, 0.8]], sy: [[0, 1], [0.24, 1.25, 'out'], [0.36, 1.05], [0.48, 1.3, 'out'], [0.98, 0.8]] } },
  winBuild: [['shake', { part: 'bone', at: 0.24, dur: 0.4, amp: 4, freq: 24 }]],
  winEvents: [[0.24, 'fx', 'koz', { part: 'bone', adet: 10 }], [0.8, 'fx', 'sarsinti', { guc: 4 }]] });

// ------------------------------------------------------------------------------------------- v0.2.0: the win is staged
/* Stake "Poor animations" (26 Nov): the stories above were right but tiny on screen (2-4 px at a 112 px cell). The amplitudes
   were raised above; here every paying symbol also gets a light behind it in its own colour that opens AT ITS ACTION MOMENT
   (rays turning slowly + a soft glow), so the eye reads "this one is paying" before the motion. Timing, size, turn speed and
   peak differ per symbol (the action moment is the symbol's own first fx event). Aux parts: never part of the body. */
const STAGE_LIGHT = {
  L1: { c: '#ff8a3c', r: 0.9, spin: 40, lift: 1.1 }, L2: { c: '#f2e04a', r: 0.85, spin: -35, lift: 1.0 }, L3: { c: '#ff6aa8', r: 0.95, spin: 45, lift: 1.12 }, L4: { c: '#c9a8ff', r: 0.9, spin: -30, lift: 1.06 },
  L5: { c: '#4fe8d8', r: 1.0, spin: 50, lift: 1.08 }, H4: { c: '#6fb4ff', r: 1.15, spin: 60, lift: 1.1 }, H3: { c: '#5fe08a', r: 1.1, spin: -55, lift: 1.15 }, H2: { c: '#ffd24a', r: 1.2, spin: 70, lift: 1.17 },
  H1: { c: '#ff6040', r: 1.15, spin: -60, lift: 1.0 }, W: { c: '#ff8a2a', r: 1.25, spin: 80, lift: 1.12 },
};
for (const [id, L] of Object.entries(STAGE_LIGHT)) {
  const D = DEFS[id], w = D.clips.win, fx = (w.events || []).find(e => e[1] === 'fx'), t0 = fx ? fx[0] : +(w.dur * 0.35).toFixed(2), end = w.dur;
  const a = +(Math.max(0, t0 - 0.12)).toFixed(3), b = +(t0 + 0.14).toFixed(3), c = +(end - 0.28).toFixed(3), e = +(end - 0.02).toFixed(3);
  D.parts.unshift(aux('backRays', 'rays', [300, 294], { x: 0, y: 0, z: -6, blend: 'add', tint: L.c }), aux('backGlow', 'soft_dot', [270, 270], { x: 0, y: 0, z: -5, blend: 'add', tint: L.c }));
  w.tracks = w.tracks || {};
  w.tracks.backRays = { alpha: [[a, 0], [b, 0.78, 'out'], [c, 0.5], [e, 0]], sx: [[a, 0.35], [b, L.r, 'out'], [e, L.r * 0.9]], sy: [[a, 0.35], [b, L.r, 'out'], [e, L.r * 0.9]], rot: [[a, 0], [e, L.spin, 'lin']] };
  w.tracks.backGlow = { alpha: [[a, 0], [+(t0 + 0.04).toFixed(3), 0.95, 'out'], [+(t0 + 0.3).toFixed(3), 0.45], [c, 0.35], [e, 0]], sx: [[a, 0.5], [b, 1.05 * L.r, 'out'], [e, 0.9]], sy: [[a, 0.5], [b, 1.05 * L.r, 'out'], [e, 0.9]] };
  /* v0.4.0: the paying symbol comes forward toward the player while it acts (a layer on $root scale: the symbol's own squash and
     stretch ride on top), and sits back into its cell during the settle. Peak and timing per symbol. */
  const lift = L.lift == null ? 1.12 : L.lift, l0 = +(Math.max(0, t0 - 0.06)).toFixed(3), l1 = +(t0 + 0.16).toFixed(3), l2 = +(end - 0.3).toFixed(3), l3 = +(end - 0.04).toFixed(3);
  const lk = [[l0, 1], [l1, lift, 'out'], [l2, 1 + (lift - 1) * 0.45, 'sine'], [l3, 1, 'sine']];
  w.tracks.$root = w.tracks.$root || {};
  for (const ch of ['sx', 'sy']) { const cur = w.tracks.$root[ch]; w.tracks.$root[ch] = !cur ? lk.map(k => k.slice()) : cur.layers ? { layers: cur.layers.concat([lk.map(k => k.slice())]) } : { layers: [cur, lk.map(k => k.slice())] }; }
}

// ------------------------------------------------------------------------------------------- win sounds (ids of game/assets/ses/manifest.json)
/* One `sfx` per win clip at the moment of the action (the first `fx` event, else 35 % of the clip). Several cells of one symbol win at
   once: the scene plays a symbol's win sound once per win presentation (see OKU.md). Bones and BONUS have none: the snatch sound is the
   head's (bone_grab_*), the BONUS sound is the trigger's. */
const WIN_SFX = { L1: 'win_low_1', L2: 'win_low_2', L3: 'win_low_3', L4: 'win_low_1', L5: 'win_low_2', H4: 'win_lantern', H3: 'win_lyre', H2: 'win_purse', H1: 'win_helmet', W: 'transform' };
for (const [id, name] of Object.entries(WIN_SFX)) {
  const w = DEFS[id].clips.win, fx = (w.events || []).find(e => e[1] === 'fx');
  w.events = [[fx ? fx[0] : +(w.dur * 0.35).toFixed(2), 'sfx', name, { birKez: true }]].concat(w.events || []);
}

// ------------------------------------------------------------------------------------------- write
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.json')) fs.unlinkSync(path.join(OUT, f));
const fmt = v => JSON.stringify(v);
function pretty(def) {                                                // one part per line, one clip channel per line: readable and diffable
  const L = ['{'];
  for (const k of Object.keys(def)) {
    if (k === 'parts') { L.push('  "parts": ['); def.parts.forEach((p, i) => L.push('    ' + fmt(p) + (i < def.parts.length - 1 ? ',' : ''))); L.push('  ],'); }
    else if (k === 'clips') { L.push('  "clips": {'); const cn = Object.keys(def.clips);
      cn.forEach((c, ci) => { const C = def.clips[c]; L.push('    ' + fmt(c) + ': {'); const ck = Object.keys(C);
        ck.forEach((key, ki) => { const end = ki < ck.length - 1 ? ',' : '';
          if (key === 'tracks') { L.push('      "tracks": {'); const pn = Object.keys(C.tracks); pn.forEach((p, pi) => L.push('        ' + fmt(p) + ': ' + fmt(C.tracks[p]) + (pi < pn.length - 1 ? ',' : ''))); L.push('      }' + end); }
          else if (key === 'build' || key === 'events') { L.push('      ' + fmt(key) + ': ['); C[key].forEach((b, bi) => L.push('        ' + fmt(b) + (bi < C[key].length - 1 ? ',' : ''))); L.push('      ]' + end); }
          else L.push('      ' + fmt(key) + ': ' + fmt(C[key]) + end); });
        L.push('    }' + (ci < cn.length - 1 ? ',' : '')); });
      L.push('  },'); }
    else L.push('  ' + fmt(k) + ': ' + fmt(def[k]) + ',');
  }
  let s = L.join('\n').replace(/,\n$/, '\n'); s = s.replace(/,(\s*)$/, '$1');
  return s + '\n}\n';
}
for (const id of Object.keys(DEFS)) { const text = pretty(DEFS[id]); JSON.parse(text); fs.writeFileSync(path.join(OUT, id + '.json'), text); }
console.log('wrote ' + Object.keys(DEFS).length + ' symbol definitions to ' + OUT + ': ' + Object.keys(DEFS).join(', '));

