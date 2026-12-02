#!/usr/bin/env node
/* Jaguar Heartbreak (AW29): writes the kukla.js definitions of the game.
     node tools/anim-uret.js            -> game/assets/semboller/<engineId>.json (12) + game/assets/maskot.json
   Geometry (sizes, pivots, rest positions, poses) is read from art/semboller.json and art/parcalar.json, so a re-cut of the art only
   needs this script to run again. The CLIPS are hand-written below: every symbol has its own land / idle / win motion.
   Units: design px of the 74 px cell (symbols) or of the 1280x720 stage (mascot); origin = cell centre / torso pivot; +y down;
   seconds; degrees (plus = clockwise). Event names: `sfx` = sound events of game/assets/ses, `fx` = hooks the stage listens to. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SYM = JSON.parse(fs.readFileSync(path.join(ROOT, 'art', 'semboller.json'), 'utf8')).semboller;
const RIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'art', 'parcalar.json'), 'utf8')).maskot;
const OUT_SYM = path.join(ROOT, 'game', 'assets', 'semboller'), OUT_MASKOT = path.join(ROOT, 'game', 'assets', 'maskot.json');
const r2 = v => Math.round(v * 100) / 100;
const BEZ = [0.32, 0, 0.25, 1.35];                         // accelerating start with overshoot (never `back` on a resting part)

/* art part (x,y = part CENTRE from the cell centre) -> kukla part (x,y = PIVOT position; children relative to the parent pivot) */
function part(sym, name, extra) {
  const s = SYM[sym], p = s.parts.find(q => q.name === name);
  const pv = (p.pivot || [0.5, 0.5]).map(v => +v), w = p.size[0], h = p.size[1];
  const o = { name, tex: p.tex, size: p.size, pivot: pv, x: r2(p.x + (pv[0] - 0.5) * w), y: r2(p.y + (pv[1] - 0.5) * h), z: p.z };
  return Object.assign(o, extra || {});
}
function child(o, parentName, parentPivotXY) { o.parent = parentName; o.x = r2(o.x - parentPivotXY[0]); o.y = r2(o.y - parentPivotXY[1]); return o; }
const aux = (name, tex, size, o) => Object.assign({ name, tex, size, aux: true, hide: true }, o || {});
const spark = (name, x, y, s, tint, z) => aux(name, 'spark', [s, s], { x, y, z: z || 9, blend: 'add', tint });
const DIM = { dur: 0.2, build: [['dim', { dur: 0.18, tint: '#4d4a52', scale: 0.95 }]] };
const BASE = [0, 37];
const D = {};

// ============================================================================================ letters: carved stone, each its own story
function letter(id, art, gleamTint) {
  const s = SYM[art], b = s.parts[0];
  return { name: id, size: [74, 74], base: BASE,
    parts: [
      { name: 'glyph', tex: b.tex, size: b.size, pivot: [0.5, 1], x: 0, y: r2(b.size[1] / 2), z: 1 },
      { name: 'gleam', type: 'shimmer', parent: 'glyph', over: 'glyph', x: 0, y: -r2(b.size[1] / 2), rot: 24, size: [16, 96], z: 2, tint: gleamTint },
      spark('spark', 16, -18, 30, '#ffd27a'), spark('spark2', -18, -6, 22, '#ffe9b8'),
      aux('dust', 'spark', [44, 16], { x: 0, y: 34, z: 0, blend: 'add', tint: '#c9a06a' }),
    ], clips: {} };
}

// L1 "10": crouch, hop, spark at the top, lands with a small dust puff
D.L1 = letter('L1', '10', '#ffe2b0');
D.L1.clips = {
  land: { dur: 0.36, build: [['squashLand', { dur: 0.34, amount: 0.13, rebound: 0.45 }]] },
  idle: { dur: 3.6, loop: true, build: [['shimmerSweep', { part: 'gleam', at: 2.2, dur: 0.8, peak: 0.45 }]] },
  win: { dur: 1.0,
    build: [['hop', { at: 0, dur: 0.66, height: 13, squash: 0.14, anticip: 0.3, land: 0.24 }], ['settle', { at: 0.68, dur: 0.3, amount: 0.04 }],
            ['shimmerSweep', { part: 'gleam', at: 0.22, dur: 0.34, peak: 0.95 }], ['glint', { part: 'spark', at: 0.3, dur: 0.32, scale: 1.3, spin: 70 }],
            ['puff', { part: 'dust', at: 0.56, dur: 0.34, rise: 4, from: 0.5, to: 1.3, peak: 0.5 }]],
    events: [[0.3, 'fx', 'kivilcim', { part: 'spark', adet: 8, renk: '#ffcf70' }]] },
  dim: DIM,
};

// L2 "J": the hook swings out and the letter wobbles like a stretched rope
D.L2 = letter('L2', 'J', '#d7f6ff');
D.L2.clips = {
  land: { dur: 0.42, build: [['jiggle', { at: 0.02, dur: 0.4, amount: 0.08, waves: 2 }]], tracks: { $root: { sy: { layers: [[[0, 1.05], [0.02, 1]]] } } } },
  idle: { dur: 3.2, loop: true, tracks: { glyph: { rot: [[0, 0], [0.8, 1.2], [1.6, 0], [2.4, -1.2], [3.2, 0]] } } },
  win: { dur: 1.16,
    tracks: { glyph: { rot: [[0, 0], [0.18, -1.5, 'sine'], [0.38, 3.4, BEZ], [0.56, -2.2, 'sine'], [0.74, 1.2, 'sine'], [0.9, -0.5, 'sine'], [1.06, 0, 'sine']] },
              $root: { sy: [[0, 1], [0.3, 0.94, 'sine'], [0.5, 1.1, BEZ], [0.66, 0.98], [0.86, 1]], sx: [[0, 1], [0.3, 1.05, 'sine'], [0.5, 0.93, BEZ], [0.66, 1.01], [0.86, 1]] } },
    build: [['jiggle', { at: 0.56, dur: 0.56, amount: 0.05, waves: 3 }], ['shimmerSweep', { part: 'gleam', at: 0.36, dur: 0.3, peak: 1, dir: -1 }],
            ['glint', { part: 'spark2', at: 0.38, dur: 0.28, scale: 1.2, spin: -60 }]] },
  dim: DIM,
};

// L3 "Q": pressed flat, pops tall with a jade flash, two small settles
D.L3 = letter('L3', 'Q', '#b8ffd8');
D.L3.clips = {
  land: { dur: 0.4, tracks: { $root: { sy: [[0, 1.06], [0.06, 0.86, 'out'], [0.16, 1.08], [0.27, 0.97], [0.4, 1]], sx: [[0, 0.95], [0.06, 1.1, 'out'], [0.16, 0.95], [0.27, 1.02], [0.4, 1]] } },
    build: [['puff', { part: 'dust', at: 0.02, dur: 0.3, rise: 3, from: 0.5, to: 1.2, peak: 0.4 }]] },
  idle: { dur: 4.2, loop: true, tracks: { $root: { sy: [[0, 1], [1.05, 1.02], [2.1, 1], [3.15, 1.02], [4.2, 1]] } } },
  win: { dur: 1.12,
    tracks: { $root: { sy: [[0, 1], [0.22, 0.82, 'sine'], [0.42, 1.2, BEZ], [0.58, 0.94, 'sine'], [0.72, 1.05], [0.88, 0.99], [1.02, 1]],
                       sx: [[0, 1], [0.22, 1.12, 'sine'], [0.42, 0.88, BEZ], [0.58, 1.05, 'sine'], [0.72, 0.97], [0.88, 1.01], [1.02, 1]],
                       y: [[0, 0], [0.22, 0], [0.42, -9, 'quadOut'], [0.58, 0, 'quadIn']] } },
    build: [['tintFlash', { part: 'glyph', at: 0.4, dur: 0.36, color: '#c8ffe0' }], ['glint', { part: 'spark', at: 0.42, dur: 0.34, scale: 1.4, spin: 90 }]],
    events: [[0.42, 'fx', 'isilti', { part: 'spark', adet: 6, renk: '#8ff0c0' }]] },
  dim: DIM,
};

// L4 "K": rises slowly, then stamps down hard: the cell shakes and dust flies
D.L4 = letter('L4', 'K', '#ffd0b8');
D.L4.clips = {
  land: { dur: 0.42, build: [['squashLand', { dur: 0.3, amount: 0.1, rebound: 0.3 }], ['shake', { at: 0.02, dur: 0.24, amp: 1.2, freq: 26 }]] },
  idle: { dur: 3.8, loop: true, build: [['shimmerSweep', { part: 'gleam', at: 1.4, dur: 0.9, peak: 0.4, dir: -1 }]] },
  win: { dur: 1.2,
    tracks: { $root: { y: [[0, 0], [0.12, 2, 'sine'], [0.44, -12, 'inOut'], [0.54, 1, 'quadIn'], [0.6, 0, 'out']],
                       sy: [[0, 1], [0.12, 0.94], [0.44, 1.06, 'inOut'], [0.54, 0.84, 'quadIn'], [0.66, 1.05, 'out'], [0.8, 0.98], [0.96, 1]],
                       sx: [[0, 1], [0.12, 1.04], [0.44, 0.96, 'inOut'], [0.54, 1.14, 'quadIn'], [0.66, 0.97, 'out'], [0.8, 1.01], [0.96, 1]] } },
    build: [['shake', { at: 0.55, dur: 0.4, amp: 1.6, freq: 24 }], ['puff', { part: 'dust', at: 0.53, dur: 0.42, rise: 5, from: 0.6, to: 1.6, peak: 0.7 }],
            ['shimmerSweep', { part: 'gleam', at: 0.6, dur: 0.34, peak: 0.9 }]],
    events: [[0.54, 'fx', 'toz', { part: 'dust', adet: 10, renk: '#d8b080' }]] },
  dim: DIM,
};

// L5 "A": two quick bounces, a gold glint on each top
D.L5 = letter('L5', 'A', '#fff0a0');
D.L5.clips = {
  land: { dur: 0.38, tracks: { $root: { y: [[0, -5], [0.07, 0, 'quadIn'], [0.15, -3, 'quadOut'], [0.23, 0, 'quadIn']], sy: [[0, 1.04], [0.07, 0.9, 'out'], [0.15, 1.04], [0.23, 0.96], [0.38, 1]], sx: [[0, 0.97], [0.07, 1.07, 'out'], [0.15, 0.97], [0.23, 1.03], [0.38, 1]] } } },
  idle: { dur: 2.8, loop: true, build: [['glint', { part: 'spark2', at: 1.6, dur: 0.4, scale: 0.8, spin: 40 }]] },
  win: { dur: 1.04,
    tracks: { $root: { y: [[0, 0], [0.12, 1.5], [0.3, -8, 'quadOut'], [0.44, 0, 'quadIn'], [0.6, -11, 'quadOut'], [0.76, 0, 'quadIn'], [0.84, -2, 'quadOut'], [0.92, 0, 'quadIn']],
                       sy: [[0, 1], [0.12, 0.92], [0.3, 1.06], [0.44, 0.9, 'out'], [0.6, 1.07], [0.76, 0.88, 'out'], [0.9, 1.02], [1.0, 1]],
                       sx: [[0, 1], [0.12, 1.05], [0.3, 0.96], [0.44, 1.08, 'out'], [0.6, 0.95], [0.76, 1.1, 'out'], [0.9, 0.99], [1.0, 1]] } },
    build: [['glint', { part: 'spark', at: 0.24, dur: 0.26, scale: 1.0, spin: 50 }], ['glint', { part: 'spark2', at: 0.54, dur: 0.3, scale: 1.3, spin: -50 }],
            ['shimmerSweep', { part: 'gleam', at: 0.52, dur: 0.3, peak: 0.85 }]] },
  dim: DIM,
};

// ============================================================================================ H1 ruby heart: cracks open, cap pops, snaps shut
{
  const l = part('heart', 'l'), r = part('heart', 'r'), cap = part('heart', 'cap');
  D.H1 = { name: 'H1', size: [74, 74], base: BASE, parts: [
    aux('glow', 'spark', [70, 70], { x: 0, y: 0, z: 0, blend: 'add', tint: '#ff3050' }),
    Object.assign(l, { arc: [-10, 4] }), Object.assign(r, { arc: [-4, 10] }), Object.assign(cap, { arc: [-14, 14] }),
    { name: 'gleam', type: 'shimmer', parent: 'l', over: 'l', x: 0, y: -20, rot: 24, size: [12, 70], z: 4, tint: '#ffd0d8' },
    spark('spark', 0, -4, 34, '#ff8aa0'), spark('spark2', 12, -20, 22, '#ffe0e8'),
  ], clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.12, rebound: 0.5 }]], tracks: { cap: { y: [[0, 0], [0.06, 2, 'out'], [0.14, -3, 'out'], [0.26, 0, 'sine']] } } },
    idle: { dur: 2.4, loop: true, tracks: { $root: { sy: [[0, 1], [0.18, 1.035, 'out'], [0.36, 1], [0.54, 1.02, 'out'], [0.8, 1], [2.4, 1]], sx: [[0, 1], [0.18, 1.025, 'out'], [0.36, 1], [0.54, 1.015, 'out'], [0.8, 1], [2.4, 1]] },
                                           glow: { alpha: [[0, 0], [0.18, 0.25], [0.6, 0], [2.4, 0]] } } },
    win: { dur: 1.26,
      tracks: {
        $root: { sy: [[0, 1], [0.07, 1.07, 'out'], [0.14, 0.97], [0.2, 0.9, 'sine'], [0.36, 1.1, BEZ], [0.5, 1.03], [0.8, 1.02], [0.96, 0.94, 'out'], [1.1, 1.01], [1.22, 1]], sx: [[0, 1], [0.07, 1.06, 'out'], [0.14, 0.98], [0.2, 1.06, 'sine'], [0.36, 0.95, BEZ], [0.5, 1.0], [0.8, 0.99], [0.96, 1.05, 'out'], [1.1, 0.995], [1.22, 1]] },
        l: { rot: [[0, 0], [0.2, 1.5, 'sine'], [0.38, -3.6, BEZ], [0.7, -3, 'sine'], [0.86, 1, 'quadIn'], [0.96, -1, 'out'], [1.08, 0, 'sine']], x: [[0, 0], [0.2, 0.6, 'sine'], [0.38, -2.2, BEZ], [0.7, -2, 'sine'], [0.86, 0.4, 'quadIn'], [1.0, 0, 'sine']] },
        r: { rot: [[0, 0], [0.2, -1.5, 'sine'], [0.38, 3.6, BEZ], [0.7, 3, 'sine'], [0.86, -1, 'quadIn'], [0.96, 1, 'out'], [1.08, 0, 'sine']], x: [[0, 0], [0.2, -0.6, 'sine'], [0.38, 2.2, BEZ], [0.7, 2, 'sine'], [0.86, -0.4, 'quadIn'], [1.0, 0, 'sine']] },
        cap: { y: [[0, 0], [0.2, 2], [0.4, -15, 'quadOut'], [0.62, -12, 'sine'], [0.86, 1, 'quadIn'], [0.96, -1.5, 'out'], [1.06, 0, 'sine']],
               rot: [[0, 0], [0.4, -9, 'out'], [0.62, 6, 'sine'], [0.86, 0, 'sine']] },
        glow: { alpha: [[0.2, 0], [0.4, 0.95, 'out'], [0.8, 0.5], [1.1, 0]], sx: [[0.2, 0.6], [0.4, 1.3, 'out'], [1.1, 1]], sy: [[0.2, 0.6], [0.4, 1.3, 'out'], [1.1, 1]] } },
      build: [['glint', { part: 'spark', at: 0.36, dur: 0.4, scale: 1.6, spin: 80 }], ['shimmerSweep', { part: 'gleam', at: 0.9, dur: 0.28, peak: 0.9 }]],
      events: [[0.38, 'fx', 'kirik', { part: 'spark', adet: 10, renk: '#ff2848' }]] },
    pop: { dur: 0.32, tracks: { $root: { sx: [[0, 1], [0.08, 0.92, 'sine'], [0.32, 1.18, 'out']], sy: [[0, 1], [0.08, 0.92, 'sine'], [0.32, 1.18, 'out']], alpha: [[0, 1], [0.12, 1], [0.32, 0, 'in']] } } },
    dim: DIM,
  } };
}

// ============================================================================================ H2 jade mask: the jaw chatters
{
  const top = part('mask', 'top'), jaw = part('mask', 'jaw');
  D.H2 = { name: 'H2', size: [74, 74], base: BASE, parts: [
    aux('glow', 'spark', [66, 66], { x: 0, y: -6, z: 0, blend: 'add', tint: '#40ffb0' }),
    Object.assign(jaw, { arc: [-6, 6] }), top,
    { name: 'gleam', type: 'shimmer', over: 'top', x: 0, y: -40, rot: 24, size: [14, 80], z: 3, tint: '#d8ffe8' },
    spark('spark', -12, -16, 26, '#9fffd0'), spark('spark2', 12, -16, 26, '#9fffd0'),
  ], clips: {
    land: { dur: 0.38, build: [['squashLand', { dur: 0.34, amount: 0.1, rebound: 0.4 }]], tracks: { jaw: { y: [[0, 0], [0.06, 3, 'out'], [0.16, -1], [0.26, 0]] } } },
    idle: { dur: 3.4, loop: true, tracks: { jaw: { y: [[0, 0], [2.3, 0], [2.45, 2.5, 'out'], [2.6, 0, 'sine'], [3.4, 0]] } }, build: [['shimmerSweep', { part: 'gleam', at: 0.6, dur: 0.9, peak: 0.35 }]] },
    win: { dur: 1.18,
      tracks: {
        top: { y: [[0, 0], [0.26, 3, 'sine'], [0.5, -9, BEZ], [0.84, -7, 'sine'], [1.02, 0.6, 'quadIn'], [1.12, 0, 'sine']], sy: [[0, 1], [0.26, 0.94], [0.5, 1.06, BEZ], [0.84, 1.04], [1.04, 1]] },
        jaw: { y: [[0, 0], [0.26, -1.5, 'sine'], [0.5, 10, BEZ], [0.84, 9, 'sine'], [1.0, 0, 'quadIn'], [1.08, 1, 'out'], [1.16, 0, 'sine']] },
        $root: { sx: [[0, 1], [0.26, 1.06, 'sine'], [0.5, 0.97, BEZ], [0.84, 0.99], [1.04, 1.02], [1.16, 1]] },
        glow: { alpha: [[0.2, 0], [0.36, 0.7, 'out'], [0.8, 0.3], [1.1, 0]] } },
      build: [['glint', { part: 'spark', at: 0.34, dur: 0.3, scale: 1.1, spin: 40 }], ['glint', { part: 'spark2', at: 0.38, dur: 0.3, scale: 1.1, spin: -40 }], ['shimmerSweep', { part: 'gleam', at: 0.4, dur: 0.32, peak: 0.9 }]],
      events: [[0.34, 'fx', 'isilti', { part: 'glow', adet: 7, renk: '#5cf0b0' }]] },
    dim: DIM,
  } };
}

// ============================================================================================ H3 skull: laughs, three jaw clacks, red eyes flare
{
  const top = part('skull', 'top'), jaw = part('skull', 'jaw'), eyes = part('skull', 'eyes', { blend: 'add' });
  D.H3 = { name: 'H3', size: [74, 74], base: BASE, parts: [Object.assign(jaw, { arc: [-8, 8] }), top, Object.assign(eyes, { alpha: 0.55 }),
    spark('spark', -10, -7, 22, '#ff5040'), spark('spark2', 10, -7, 22, '#ff5040')], clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.32, amount: 0.12, rebound: 0.35 }]], tracks: { jaw: { rot: [[0, 0], [0.07, 5, 'out'], [0.18, -2], [0.3, 0]] } } },
    idle: { dur: 3.0, loop: true, tracks: { eyes: { alpha: [[0, 1], [0.9, 1.5], [1.8, 1], [3.0, 1]] } } },
    win: { dur: 1.22,
      tracks: {
        top: { rot: [[0, 0], [0.18, 2.5, 'sine'], [0.36, -4, BEZ], [0.58, 3, 'sine'], [0.8, -2, 'sine'], [1.0, 0.6, 'sine'], [1.14, 0, 'sine']],
               y: [[0, 0], [0.18, 1.5], [0.36, -5, BEZ], [0.96, -1], [1.12, 0, 'sine']] },
        jaw: { y: [[0, 0], [0.3, 0], [0.4, 6, 'out'], [0.48, 0, 'quadIn'], [0.56, 6, 'out'], [0.64, 0, 'quadIn'], [0.72, 6, 'out'], [0.82, 0, 'quadIn']],
               rot: [[0, 0], [0.4, 4, 'out'], [0.56, -4, 'out'], [0.72, 3, 'out'], [0.9, 0, 'sine']] },
        eyes: { alpha: [[0.2, 1], [0.38, 1.8, 'out'], [0.9, 1.5], [1.15, 1]] },
        $root: { sy: [[0, 1], [0.18, 0.92, 'sine'], [0.36, 1.05, BEZ], [0.9, 1.01], [1.1, 1]], sx: [[0, 1], [0.18, 1.04, 'sine'], [0.36, 0.97, BEZ], [0.9, 1], [1.1, 1]] } },
      build: [['glint', { part: 'spark', at: 0.36, dur: 0.34, scale: 1.2, spin: 30 }], ['glint', { part: 'spark2', at: 0.36, dur: 0.34, scale: 1.2, spin: -30 }]],
      events: [[0.4, 'sfx', 'skull_clack'], [0.56, 'sfx', 'skull_clack'], [0.72, 'sfx', 'skull_clack']] },
    dim: DIM,
  } };
}

// ============================================================================================ H4 quetzal plume: the back fan opens with a whip
{
  const back = part('plume', 'back'), front = part('plume', 'front');
  D.H4 = { name: 'H4', size: [74, 74], base: BASE, parts: [Object.assign(back, { arc: [-8, 8] }), Object.assign(front, { arc: [-7, 7] }),
    { name: 'gleam', type: 'shimmer', over: 'front', x: 0, y: -40, rot: 20, size: [12, 80], z: 3, tint: '#e0fff0' },
    spark('spark', -20, -24, 24, '#80ffd8'), spark('spark2', 20, -22, 24, '#ffe080')], clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.3, amount: 0.08, rebound: 0.3 }]], tracks: { back: { sx: [[0, 0.94], [0.1, 1.06, 'out'], [0.24, 0.98], [0.4, 1]] }, front: { rot: [[0, 0], [0.08, 4, 'out'], [0.22, -2.5], [0.36, 1], [0.42, 0]] } } },
    idle: { dur: 3.6, loop: true, tracks: { front: { rot: [[0, 0], [0.9, 2.2], [1.8, 0], [2.7, -2.2], [3.6, 0]] }, back: { sx: [[0, 1], [1.8, 1.03], [3.6, 1]] } } },
    win: { dur: 1.24,
      tracks: {
        back: { sx: [[0, 1], [0.2, 0.86, 'sine'], [0.42, 1.25, BEZ], [0.62, 1.12], [0.82, 1.2], [1.04, 1.02], [1.18, 1]], sy: [[0, 1], [0.2, 0.95], [0.42, 1.08, BEZ], [0.9, 1.03], [1.14, 1]],
                rot: [[0, 0], [0.42, -3, 'out'], [0.62, 3, 'sine'], [0.82, -2, 'sine'], [1.0, 0, 'sine']] },
        $root: { y: [[0, 0], [0.2, 2, 'sine'], [0.46, -7, 'quadOut'], [0.7, -5, 'sine'], [0.92, 0.5, 'quadIn'], [1.04, 0, 'sine']] },
        front: { rot: [[0, 0], [0.2, -3, 'sine'], [0.42, 6, BEZ], [0.6, -5, 'sine'], [0.78, 3.5, 'sine'], [0.94, -1.5, 'sine'], [1.1, 0, 'sine']],
                 sy: [[0, 1], [0.2, 0.92], [0.42, 1.08, BEZ], [0.7, 1], [1.0, 1]] } },
      build: [['glint', { part: 'spark', at: 0.42, dur: 0.32, scale: 1.2, spin: 50 }], ['glint', { part: 'spark2', at: 0.5, dur: 0.32, scale: 1.1, spin: -50 }], ['shimmerSweep', { part: 'gleam', at: 0.46, dur: 0.34, peak: 0.85 }]],
      events: [[0.42, 'fx', 'tuy', { part: 'spark', adet: 6, renk: '#40e0b0' }]] },
    dim: DIM,
  } };
}

// ============================================================================================ H5 cacao pod: the shell lid pops open, beans glint
{
  const body = part('cacao', 'body'), lid = part('cacao', 'lid');
  D.H5 = { name: 'H5', size: [74, 74], base: BASE, parts: [body, Object.assign(lid, { arc: [-48, 6] }),
    spark('spark', -4, -10, 30, '#ffc070'), aux('dust', 'spark', [40, 14], { x: 0, y: 34, z: 0, blend: 'add', tint: '#c08040' })], clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.34, amount: 0.12, rebound: 0.4 }]], tracks: { lid: { rot: [[0, 0], [0.06, -6, 'out'], [0.16, 1.5], [0.28, 0]] } } },
    idle: { dur: 3.8, loop: true, tracks: { lid: { rot: [[0, 0], [2.6, 0], [2.85, -7, 'out'], [3.1, 0.8, 'sine'], [3.3, 0, 'sine'], [3.8, 0]] } } },
    win: { dur: 1.22,
      build: [['lidOpen', { part: 'lid', at: 0, angle: -40, press: 3, open: 0.24, hold: 0.36, close: 0.2 }], ['settle', { at: 0.94, dur: 0.26, amount: 0.04 }],
              ['glint', { part: 'spark', at: 0.3, dur: 0.4, scale: 1.4, spin: 60 }], ['puff', { part: 'dust', at: 0.02, dur: 0.3, rise: 3, from: 0.5, to: 1.1, peak: 0.35 }]],
      tracks: { $root: { sy: { layers: [[[0, 1], [0.16, 0.92, 'sine'], [0.32, 1.04, BEZ], [0.56, 1]]] }, sx: { layers: [[[0, 1], [0.16, 1.05, 'sine'], [0.32, 0.98, BEZ], [0.56, 1]]] } } },
      events: [[0.28, 'fx', 'kivilcim', { part: 'spark', adet: 8, renk: '#ffb050' }]] },
    dim: DIM,
  } };
}

// ============================================================================================ W wild: the jaguar head roars out of the obsidian disc
{
  const disc = part('wild', 'disc'), jaw = part('wild', 'jaw'), head = part('wild', 'head'), rib = part('wild', 'ribbon');
  D.W = { name: 'W', size: [74, 74], base: BASE, parts: [
    aux('glow', 'spark', [80, 80], { x: 0, y: -4, z: 0, blend: 'add', tint: '#ffb040' }),
    disc, Object.assign(jaw, { arc: [-10, 10] }), Object.assign(head, { arc: [-10, 10] }), rib,
    { name: 'gleam', type: 'shimmer', over: 'disc', x: 0, y: -34, rot: 24, size: [14, 76], z: 5, tint: '#fff2c0' },
    spark('spark', -14, -14, 30, '#ffd070'), spark('spark2', 16, -18, 24, '#fff0c0'),
  ], clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.36, amount: 0.12, rebound: 0.45 }], ['tintFlash', { part: 'disc', at: 0.02, dur: 0.24, color: '#ffe0a0' }]] },
    idle: { dur: 3.2, loop: true, tracks: { head: { y: [[0, 0], [1.6, -1.2], [3.2, 0]] }, glow: { alpha: [[0, 0.15], [1.6, 0.35], [3.2, 0.15]] } }, build: [['shimmerSweep', { part: 'gleam', at: 2.2, dur: 0.7, peak: 0.45 }]] },
    anticipate: { dur: 0.6, loop: true, tracks: { head: { y: [[0, -2], [0.3, -3.5], [0.6, -2]] }, glow: { alpha: [[0, 0.5], [0.3, 0.8], [0.6, 0.5]] } } },
    win: { dur: 1.3,
      tracks: {
        head: { y: [[0, 0], [0.2, 2, 'sine'], [0.4, -6, BEZ], [0.8, -5], [1.0, 0.5, 'sine'], [1.14, 0, 'sine']], rot: [[0, 0], [0.4, -4, 'out'], [0.6, 3, 'sine'], [0.8, -2, 'sine'], [1.0, 0, 'sine']],
                sy: [[0, 1], [0.2, 0.94], [0.4, 1.08, BEZ], [0.8, 1.04], [1.1, 1]] },
        jaw: { y: [[0, 0], [0.2, -1], [0.4, 5, BEZ], [0.8, 4.5], [0.96, 0, 'quadIn'], [1.04, 1, 'out'], [1.14, 0]], sy: [[0, 1], [0.4, 1.18, BEZ], [0.8, 1.15], [0.96, 1]] },
        disc: { rot: [[0, 0], [0.2, -3], [0.5, 8, BEZ], [0.9, -2, 'sine'], [1.16, 0, 'sine']] },
        glow: { alpha: [[0, 0.15], [0.4, 1, 'out'], [0.9, 0.5], [1.24, 0.15]], sx: [[0.2, 0.8], [0.4, 1.3, 'out'], [1.2, 1]], sy: [[0.2, 0.8], [0.4, 1.3, 'out'], [1.2, 1]] },
        $root: { sy: [[0, 1], [0.2, 0.92, 'sine'], [0.4, 1.06, BEZ], [0.9, 1.01], [1.16, 1]], sx: [[0, 1], [0.2, 1.05, 'sine'], [0.4, 0.97, BEZ], [0.9, 1], [1.16, 1]] } },
      build: [['tintFlash', { part: 'disc', at: 0.4, dur: 0.4, color: '#ffd070' }], ['glint', { part: 'spark', at: 0.4, dur: 0.36, scale: 1.4, spin: 70 }], ['glint', { part: 'spark2', at: 0.5, dur: 0.3, scale: 1.2, spin: -60 }],
              ['shimmerSweep', { part: 'gleam', at: 0.6, dur: 0.34, peak: 0.95 }]],
      events: [[0.4, 'sfx', 'wild_roar'], [0.4, 'fx', 'kivilcim', { part: 'glow', adet: 10, renk: '#ffb040' }]] },
    dim: DIM,
  } };
}

// ============================================================================================ S bonus: sun stone, rays spin, stone pulses
{
  const rays = part('bonus', 'rays', { aux: true }), stone = part('bonus', 'stone'), rib = part('bonus', 'ribbon');
  D.S = { name: 'S', size: [74, 74], base: BASE, parts: [
    aux('glow', 'spark', [84, 84], { x: 0, y: -3, z: 0, blend: 'add', tint: '#ffc040' }),
    rays, stone, rib, spark('spark', 0, -4, 34, '#fff0a0'), spark('spark2', -16, -18, 22, '#ffd070'),
  ], clips: {
    land: { dur: 0.44, tracks: { rays: { rot: [[0, 0], [0.44, 40, 'out']] }, stone: { sx: [[0, 1.12], [0.08, 0.9, 'out'], [0.2, 1.05], [0.32, 1]], sy: [[0, 1.12], [0.08, 0.9, 'out'], [0.2, 1.05], [0.32, 1]] },
                                 glow: { alpha: [[0, 0.9], [0.44, 0.25, 'out']] } },
            build: [['squashLand', { dur: 0.34, amount: 0.1, rebound: 0.4 }]], events: [[0, 'fx', 'halka', { part: 'glow', renk: '#ffc040' }]] },
    idle: { dur: 4, loop: true, tracks: { rays: { rot: [[0, 0], [4, 30, 'lin']] }, glow: { alpha: [[0, 0.25], [2, 0.45], [4, 0.25]] } } },
    anticipate: { dur: 0.6, loop: true, tracks: { rays: { rot: [[0, 0], [0.6, 45, 'lin']] }, stone: { sx: [[0, 1.04], [0.3, 1.1], [0.6, 1.04]], sy: [[0, 1.04], [0.3, 1.1], [0.6, 1.04]] },
                                                  glow: { alpha: [[0, 0.7], [0.3, 1], [0.6, 0.7]] } } },
    win: { dur: 1.3,
      tracks: { rays: { rot: [[0, 0], [0.2, -8, 'sine'], [1.2, 160, 'out']] },
                stone: { sx: [[0, 1], [0.2, 0.86, 'sine'], [0.4, 1.2, BEZ], [0.62, 0.96], [0.8, 1.06], [1.0, 0.99], [1.16, 1]], sy: [[0, 1], [0.2, 0.86, 'sine'], [0.4, 1.2, BEZ], [0.62, 0.96], [0.8, 1.06], [1.0, 0.99], [1.16, 1]] },
                glow: { alpha: [[0, 0.25], [0.4, 1, 'out'], [1.2, 0.25]], sx: [[0.2, 0.8], [0.4, 1.4, 'out'], [1.2, 1]], sy: [[0.2, 0.8], [0.4, 1.4, 'out'], [1.2, 1]] },
                $root: { y: [[0, 0], [0.2, 1.5], [0.4, -7, 'quadOut'], [0.58, 0, 'quadIn'], [0.66, -1.5, 'quadOut'], [0.74, 0, 'quadIn']] } },
      build: [['glint', { part: 'spark', at: 0.38, dur: 0.42, scale: 1.6, spin: 90 }], ['glint', { part: 'spark2', at: 0.5, dur: 0.3, scale: 1.1, spin: -60 }]],
      events: [[0.4, 'fx', 'halka', { part: 'glow', renk: '#ffc040' }]] },
    dim: DIM,
  } };
}

// ============================================================================================ mascot: the jaguar warrior (cut-out puppet)
const P = RIG.pozlar, REST = P.comelme;
const ALLP = RIG.parts.map(p => p.name);
/* pose -> rot delta from the rest pose (comelme), per part; `_root` -> govde track (x, y, rot) */
function poseDelta(pose) {
  const out = {};
  for (const n of ALLP) { if (n === 'govde') continue; const d = (pose[n] || 0) - (REST[n] || 0); if (d) out[n] = d; }
  const pr = pose._root || [0, 0, 0], rr = REST._root || [0, 0, 0];
  out.$g = [pr[0] - rr[0], pr[1] - rr[1], pr[2] - rr[2]];
  return out;
}
const mix = (a, b, k) => { const o = {}; for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) { if (n === '_root') continue; o[n] = (a[n] || 0) + ((b[n] || 0) - (a[n] || 0)) * k; }
  const ar = a._root || [0, 0, 0], br = b._root || [0, 0, 0]; o._root = [0, 1, 2].map(i => ar[i] + (br[i] - ar[i]) * k); return o; };
const over = (a, extra) => { const o = Object.assign({}, a, extra); if (extra && extra._root) o._root = extra._root; return o; };
/* seq = [[t, pose, ease, {gy, gx}]] -> tracks: every part named in any pose gets a rot track (0 = rest) */
function poseTracks(seq) {
  const ds = seq.map(s => poseDelta(s[1]));
  const names = new Set(); ds.forEach(d => Object.keys(d).forEach(n => n !== '$g' && names.add(n)));
  const tr = {};
  for (const n of names) tr[n] = { rot: seq.map((s, i) => k(s[0], r2(ds[i][n] || 0), s[2])) };
  const g = { rot: seq.map((s, i) => k(s[0], r2(ds[i].$g[2]), s[2])) };
  if (seq.some(s => s[3] && (s[3].gy || s[3].gx))) { g.y = seq.map((s, i) => k(s[0], r2((s[3] && s[3].gy) || 0), (s[3] && s[3].ey) || s[2])); g.x = seq.map((s, i) => k(s[0], r2((s[3] && s[3].gx) || 0), s[2])); }
  tr.govde = g;
  return tr;
}
function k(t, v, e) { return e ? [r2(t), v, e] : [r2(t), v]; }
function merge(a, b) { for (const n of Object.keys(b)) { a[n] = a[n] || {}; for (const ch of Object.keys(b[n])) a[n][ch] = b[n][ch]; } return a; }

const mascotParts = RIG.parts.map(p => {
  const o = { name: p.name, tex: p.frame, size: p.size, pivot: p.pivot, x: p.x, y: p.y, z: p.z };
  if (p.parent) o.parent = p.parent;
  const rest = p.name === 'govde' ? (REST._root || [0, 0, 0])[2] : (REST[p.name] || 0);
  if (rest) o.rot = rest;
  if (/^kapak_/.test(p.name)) { o.visible = false; o.sy = 0.08; }          // eyelid: shown by the blink layer only
  if (/^kas_/.test(p.name)) o.hide = true;                                 // brows: shown by a clip's alpha track (roar, sad)
  if (/^kupe_/.test(p.name)) o.spring = { stiffness: 90, damping: 6, gain: 1.2, max: 22 }, o.dir = 90, o.len = 18;
  if (p.name === 'kuyruk3') o.spring = { stiffness: 70, damping: 6, gain: 1, max: 26 }, o.dir = 90, o.len = 66;
  if (p.name === 'pestamal') o.spring = { stiffness: 110, damping: 8, gain: 0.8, max: 14 }, o.dir = 90, o.len = 58;
  return o;
});
mascotParts.push({ name: 'kalpIsik', tex: 'kalp_isik', size: [70, 70], parent: 'kalp', x: 0, y: -6, z: 6.5, aux: true, hide: true, blend: 'add', tint: '#ff4060' });

const tutun = P.tutunma, sic = P.sicrama, fir = P.firlatma, kuk = P.kukreme, com = P.comelme;
const over0 = (a, e) => Object.assign({}, a, e), firT = over0(fir, { _root: [0, 0, -5] }), kukT = over0(kuk, { _root: [0, 0, -6] });
const C = {};
// idle: tail tip swishes, the heart glows faintly; breath/blink/look layers ride on top
C.idle = { dur: 4.4, loop: true, tracks: {
  kuyruk1: { rot: [[0, 0], [1.1, 4], [2.2, 0], [3.3, -3], [4.4, 0]] }, kuyruk2: { rot: [[0, 0], [1.4, 6], [2.5, 0], [3.6, -5], [4.4, 0]] },
  kalpIsik: { alpha: [[0, 0.2], [2.2, 0.45], [4.4, 0.2]] } } };
// fidgets (short, layered into idle)
C.tail_flick = { dur: 0.9, tracks: { kuyruk1: { rot: [[0, 0], [0.2, -10, 'sine'], [0.45, 14, BEZ], [0.7, -4, 'sine'], [0.9, 0, 'sine']] }, kuyruk2: { rot: [[0, 0], [0.28, -12], [0.55, 16, BEZ], [0.78, -3], [0.9, 0]] } } };
C.heart_look = { dur: 1.6, tracks: { bas: { rot: [[0, 0], [0.35, 7, 'inOut'], [1.1, 7], [1.5, 0, 'inOut']] }, kalpIsik: { alpha: [[0, 0], [0.4, 0.8, 'out'], [1.1, 0.6], [1.5, 0]] },
  kol_arka_ust: { rot: [[0, 0], [0.4, 6, 'inOut'], [1.1, 6], [1.5, 0, 'inOut']] } } };
C.crown_shake = { dur: 0.8, tracks: { bas: { rot: [[0, 0], [0.12, -3, 'sine'], [0.26, 4, 'sine'], [0.4, -3, 'sine'], [0.54, 2, 'sine'], [0.7, 0, 'sine']] },
  tac_arka: { rot: [[0, 0], [0.2, 5], [0.34, -4], [0.5, 3], [0.66, 0]] }, tac_on: { rot: [[0, 0], [0.22, 4], [0.36, -3], [0.52, 2], [0.68, 0]] } } };
C.stretch = { dur: 1.7, tracks: merge(poseTracks([[0, com], [0.5, mix(com, tutun, 0.45), 'inOut'], [1.0, mix(com, tutun, 0.45)], [1.6, com, 'inOut']]), {
  cene: { rot: [[0, 0], [0.5, -10, 'inOut'], [1.0, -12], [1.5, 0, 'inOut']] } }) };
// spin: lean forward toward the reels, hold the grip (reels loop)
C.spin = { dur: 0.6, tracks: poseTracks([[0, com], [0.15, over(com, { _root: [0, 0, -9] }), 'sine'], [0.6, mix(com, tutun, 0.5), BEZ]]) };
C.reels = { dur: 1.6, loop: true, tracks: merge(poseTracks([[0, mix(com, tutun, 0.5)], [0.8, mix(com, tutun, 0.58), 'inOut'], [1.6, mix(com, tutun, 0.5), 'inOut']]), {}) };
// anticipate: grips the column rim, tail whips fast
C.anticipate = { dur: 0.8, loop: true, tracks: merge(poseTracks([[0, tutun], [0.4, over(tutun, { kuyruk1: -60, kuyruk2: -10 }), 'inOut'], [0.8, tutun, 'inOut']]), {
  bas: { rot: [[0, 0], [0.2, 1.5], [0.4, 0], [0.6, 1.5], [0.8, 0]] } }) };
// throw (small win): wind up, hurl the heart at the board, heart regrows in the paw
C.throw = { dur: 1.3, tracks: merge(poseTracks([
  [0, com], [0.26, over(mix(com, fir, 0.2), { kol_arka_ust: -160, kol_arka_alt: 30, _root: [0, 0, -14] }), 'sine', { gy: 9, gx: 6 }],
  [0.5, firT, 'inOut', { gy: -14, gx: -7, ey: 'quadOut' }], [0.66, firT, null, { gy: -10, gx: -7 }], [1.24, com, 'inOut', { gy: 0, gx: 0 }]]), {
  kalp: { alpha: [[0, 1], [0.44, 1], [0.48, 0, 'lin'], [0.8, 0], [0.92, 1, 'out']], sx: [[0.8, 0.4], [0.98, 1.2, 'out'], [1.1, 1]], sy: [[0.8, 0.4], [0.98, 1.2, 'out'], [1.1, 1]] },
  kalpIsik: { alpha: [[0, 0], [0.3, 0.9, 'out'], [0.44, 0.9], [0.5, 0], [0.86, 0], [0.98, 1, 'out'], [1.28, 0]] } }),
  events: [[0.46, 'fx', 'firlat', { part: 'kalp' }], [0.4, 'sfx', 'heart_throw']] };
// leap (big win): deep crouch, leap up off the step, mid-air sicrama, land with a squash, then roar
const roarPose = over(kuk, { _root: [0, 0, -6] }), sicT = over(sic, { _root: [0, 0, -17] });
C.leap = { dur: 1.9, tracks: merge(poseTracks([
  [0, com], [0.26, over(com, { bacak_on_ust: 105, bacak_arka_ust: 80, _root: [0, 0, -16] }), 'sine', { gy: 8 }],
  [0.5, sicT, BEZ, { gy: -64, ey: 'quadOut' }], [0.74, mix(sicT, com, 0.4), 'sine', { gy: -40, ey: 'quadIn' }],
  [0.9, com, 'sine', { gy: 6, ey: 'quadIn' }], [1.02, com, 'sine', { gy: 0, ey: 'out' }],
  [1.22, roarPose, BEZ], [1.5, roarPose], [1.86, com, 'inOut']]), {
  $root: { sy: [[0, 1], [0.26, 0.93, 'sine'], [0.46, 1.06, 'out'], [0.86, 1], [0.92, 0.9, 'out'], [1.04, 1.03, 'sine'], [1.14, 1]], sx: [[0, 1], [0.26, 1.04], [0.46, 0.96, 'out'], [0.86, 1], [0.92, 1.07, 'out'], [1.04, 0.99], [1.14, 1]] },
  kas_sol: { alpha: [[1.06, 0], [1.2, 1, 'out'], [1.55, 1], [1.75, 0]] }, kas_sag: { alpha: [[1.06, 0], [1.2, 1, 'out'], [1.55, 1], [1.75, 0]] },
  kalpIsik: { alpha: [[1.1, 0], [1.25, 1, 'out'], [1.8, 0]] } }),
  events: [[0.3, 'sfx', 'jaguar_leap'], [0.9, 'fx', 'inis', {}], [1.2, 'sfx', 'jaguar_roar'], [1.2, 'fx', 'kukre', { part: 'cene' }]] };
// roar (multiplier): head up, jaw wide, brows down
C.roar = { dur: 1.2, tracks: merge(poseTracks([[0, com], [0.2, over(mix(com, kuk, 0.3), { bas: 18, cene: 0 }), 'sine', { gy: 7, gx: 4 }], [0.42, kukT, BEZ, { gy: -12, gx: -5, ey: 'quadOut' }], [0.8, over(kukT, { cene: -22 }), null, { gy: -9, gx: -5 }], [1.16, com, 'inOut', { gy: 0, gx: 0 }]]), {
  kas_sol: { alpha: [[0.3, 0], [0.42, 1, 'out'], [0.8, 1], [1.0, 0]] }, kas_sag: { alpha: [[0.3, 0], [0.42, 1, 'out'], [0.8, 1], [1.0, 0]] },
  $root: { sy: [[0, 1], [0.2, 0.96], [0.42, 1.04, 'out'], [0.8, 1.02], [1.1, 1]] } }),
  events: [[0.4, 'sfx', 'jaguar_roar'], [0.42, 'fx', 'kukre', { part: 'cene' }]] };
// sad (dead spin now and then): head drops, tail droops
C.sad = { dur: 1.3, tracks: merge(poseTracks([[0, com], [0.4, over(com, { bas: 22, kuyruk1: -30, kuyruk2: -10, tac_arka: 4, tac_on: 4, kol_on_ust: 8 }), 'inOut', { gy: 7 }], [0.9, over(com, { bas: 20, kuyruk1: -32, kol_on_ust: 8 }), null, { gy: 8 }], [1.28, com, 'inOut', { gy: 0 }]]), {
  kas_sol: { alpha: [[0.2, 0], [0.4, 0.8], [0.9, 0.8], [1.1, 0]] }, kas_sag: { alpha: [[0.2, 0], [0.4, 0.8], [0.9, 0.8], [1.1, 0]] } }) };
// bonus (held during free spins): proud, heart raised and burning
C.bonus = { dur: 2.4, loop: true, tracks: merge(poseTracks([[0, mix(com, kuk, 0.25)], [1.2, mix(com, kuk, 0.35), 'inOut'], [2.4, mix(com, kuk, 0.25), 'inOut']]), {
  kalpIsik: { alpha: [[0, 0.6], [1.2, 1], [2.4, 0.6]] }, kuyruk2: { rot: [[0, 0], [0.6, 8], [1.2, 0], [1.8, -8], [2.4, 0]] } }) };
// bonus trigger: leap-roar shorter variant with a long hold
C.bonus_trigger = { dur: 2.0, tracks: merge(poseTracks([[0, com], [0.3, over(com, { _root: [0, 0, -18], bacak_on_ust: 105 }), 'sine', { gy: 6 }], [0.56, kukT, BEZ, { gy: -30, ey: 'quadOut' }],
  [0.8, kukT, 'sine', { gy: 0, ey: 'quadIn' }], [1.5, over(kukT, { cene: -20, bas: -12 })], [1.96, com, 'inOut']]), {
  kas_sol: { alpha: [[0.5, 0], [0.62, 1], [1.5, 1], [1.7, 0]] }, kas_sag: { alpha: [[0.5, 0], [0.62, 1], [1.5, 1], [1.7, 0]] },
  kalpIsik: { alpha: [[0.4, 0], [0.6, 1, 'out'], [1.6, 0.8], [1.96, 0]] } }),
  events: [[0.56, 'sfx', 'jaguar_roar'], [0.56, 'fx', 'kukre', { part: 'cene' }]] };

const MASKOT = {
  name: 'jaguar', size: [300, 320], base: [-2, 75], fade: 0.16,
  parts: mascotParts,
  layers: {
    breath: { period: 3.4, parts: { govde: { sy: 0.05, rot: 1.5 }, bas: { y: -9, rot: -2, lag: 0.12 }, kol_on_ust: { rot: 3, lag: 0.08 }, kol_arka_ust: { rot: -2.5, lag: 0.1 }, tac_arka: { rot: 2, lag: 0.2 }, kuyruk1: { rot: 3, lag: 0.3 } } },
    blink: { every: [2.4, 5.4], dur: 0.15, double: 0.18, parts: { kapak_sol: { visible: true, sy: 11.5 }, kapak_sag: { visible: true, sy: 11.5 } } },
    look: { origin: 'bas', range: 380, speed: 7, wander: { every: [2.5, 6], amount: 0.5, hold: [0.6, 1.6] }, parts: { bas: { rot: 4 } } },
  },
  initial: 'idle',
  states: {
    idle: { fidgets: [{ clip: 'tail_flick', every: [3.5, 7] }, { clip: 'heart_look' }, { clip: 'crown_shake' }, { clip: 'stretch' }] },
    spin: { next: 'reels' }, reels: { loop: true },
    anticipate: { loop: true, priority: 1 },
    react_small: { clip: 'throw', priority: 1 }, react_big: { clip: 'leap', priority: 2 }, carpan: { clip: 'roar', priority: 1 },
    sad: { clip: 'sad' }, bonus: { clip: 'bonus', loop: true, priority: 1 }, bonus_trigger: { clip: 'bonus_trigger', priority: 3 },
  },
  clips: C,
};

// ============================================================================================ write
fs.mkdirSync(OUT_SYM, { recursive: true });
for (const f of fs.readdirSync(OUT_SYM)) if (f.endsWith('.json') && !D[f.replace(/\.json$/, '')]) fs.unlinkSync(path.join(OUT_SYM, f));   // template placeholders
for (const id of Object.keys(D)) fs.writeFileSync(path.join(OUT_SYM, id + '.json'), JSON.stringify(D[id], null, 1));
fs.writeFileSync(OUT_MASKOT, JSON.stringify(MASKOT, null, 1));
console.log('wrote ' + Object.keys(D).length + ' symbols + maskot.json');
