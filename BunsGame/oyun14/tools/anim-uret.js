/* anim-uret.js — writes the clip definitions of Peacock Limelight: game/assets/semboller/<id>.json (one per engine symbol,
   E.SYMBOLS = T J Q K A C G N M W S) and, through tools/maskot-uret.js, game/assets/maskot.json.
   Geometry comes from art/is/sym-yer.json (art/build_sym.py): 200 units = one cell, (0,0) = the cell centre, +y down.
   Every symbol has its own win story (anticipation -> action -> settle, 0.9-1.4 s); check:
   node game/sahne/kanit/klip-denetim.js game/assets/semboller/*.json */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'game', 'assets');
const Y = JSON.parse(fs.readFileSync(path.join(ROOT, 'art', 'is', 'sym-yer.json'), 'utf8'));
const write = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n'); };
const r1 = v => Math.round(v * 10) / 10;
// a textured part at its sheet place; pivot [px, py] inside its box (x, y = the pivot's place)
function part(name, sym, tex, pivot, more) {
  const g = Y[sym][tex], pv = pivot || [0.5, 0.5];
  return Object.assign({ name, tex, size: g.size, pivot: pv, x: r1(g.c[0] + (pv[0] - 0.5) * g.size[0]), y: r1(g.c[1] + (pv[1] - 0.5) * g.size[1]), rot: g.rot || 0 }, more || {});
}
const star = (name, parent, x, y, s, col) => ({ name, parent, x, y, size: [s, s], z: 9, aux: true, hide: true, blend: 'add', ph: { shape: 'star', color: col || '#fff4c4', points: 4, inner: 0.32 } });
const shimmer = (over, w, h) => ({ name: 'isik', type: 'shimmer', parent: over, over, x: 0, y: -(h || 100), rot: 20, size: [w || 52, 300], z: 8 });
const halo = (name, parent, x, y, w, h, col, a) => ({ name, parent, x, y, size: [w, h], z: 0, aux: true, hide: true, blend: 'add', ph: { shape: 'ellipse', color: col, alpha: a || 0.55 } });

// ---------------------------------------------------------------------------------------------------------------------
// letters: the marquee letters of the K2 sheet (bulbs painted in); each its own move and timing
// ---------------------------------------------------------------------------------------------------------------------
function harf(id, tex, o) {
  const g = part('g', id, tex, [0.5, 1], { z: 2 });
  return { name: id, size: [200, 200], parts: [g, shimmer('g'), star('y1', 'g', o.y1[0], o.y1[1], 30), star('y2', 'g', o.y2[0], o.y2[1], 22, '#ffffff')], clips: o.clips };
}
const HARF = {
  // 10: the bulbs flash on, one big hop, light runs up the face
  T: harf('T', '10', { y1: [66, -150], y2: [-70, -40], clips: {
    land: { dur: 0.38, build: [['squashLand', { dur: 0.34, amount: 0.15, rebound: 0.45 }]] },
    idle: { dur: 3.2, loop: true, build: [['shimmerSweep', { part: 'isik', at: 1.4, dur: 0.5, peak: 0.55 }]], tracks: { g: { sy: [[0, 1], [1.6, 1.015], [3.2, 1]] } } },
    win: { dur: 1.2, build: [['tintFlash', { at: 0.12, dur: 0.3, color: '#fff6c8' }], ['hop', { at: 0, dur: 0.78, height: 26, squash: 0.15, anticip: 0.22, land: 0.24 }], ['shimmerSweep', { part: 'isik', at: 0.24, dur: 0.42 }],
      ['glint', { part: 'y1', at: 0.34, dur: 0.4, scale: 1.4, spin: 80 }], ['settle', { at: 0.82, dur: 0.34, amount: 0.045 }]] },
  } }),
  // J: draws itself up tall and leans, then shivers back
  J: harf('J', 'J', { y1: [-40, -150], y2: [44, -40], clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.38, amount: 0.12, stretch: 0.07, rebound: 0.55 }]] },
    idle: { dur: 3.6, loop: true, build: [['shimmerSweep', { part: 'isik', at: 2.2, dur: 0.55, peak: 0.5, dir: -1 }]], tracks: { g: { rot: [[0, 0], [1, -1], [2, 1], [3.6, 0]] } } },
    win: { dur: 1.1, tracks: { g: {
      sy: [[0, 1], [0.18, 0.86, 'sine'], [0.42, 1.2, [0.32, 0, 0.25, 1.35]], [0.62, 0.95, 'sine'], [0.8, 1.03, 'sine'], [1.04, 1, 'sine']],
      sx: [[0, 1], [0.18, 1.1, 'sine'], [0.42, 0.87, [0.32, 0, 0.25, 1.35]], [0.62, 1.04, 'sine'], [0.8, 0.99, 'sine'], [1.04, 1, 'sine']],
      rot: [[0, 0], [0.18, -2, 'sine'], [0.42, 3, 'out'], [0.62, -1.5, 'sine'], [0.84, 0.5, 'sine'], [1.04, 0, 'sine']] } },
      build: [['shimmerSweep', { part: 'isik', at: 0.3, dur: 0.4, dir: -1 }], ['glint', { part: 'y1', at: 0.42, dur: 0.38, scale: 1.3, spin: -70 }], ['glint', { part: 'y2', at: 0.55, dur: 0.3 }]] },
  } }),
  // Q: two quick hops (small, then bigger), a sparkle on each landing
  Q: harf('Q', 'Q', { y1: [56, -60], y2: [-58, -150], clips: {
    land: { dur: 0.36, build: [['squashLand', { dur: 0.32, amount: 0.17, rebound: 0.35 }]] },
    idle: { dur: 4, loop: true, build: [['shimmerSweep', { part: 'isik', at: 0.6, dur: 0.6, peak: 0.45 }]], tracks: { g: { y: [[0, 0], [2, -2], [4, 0]] } } },
    win: { dur: 1.3, build: [['hop', { at: 0, dur: 0.46, height: 12, squash: 0.1, anticip: 0.18, land: 0.2 }], ['hop', { at: 0.46, dur: 0.56, height: 24, squash: 0.14, anticip: 0.12, land: 0.24 }],
      ['glint', { part: 'y2', at: 0.4, dur: 0.3 }], ['glint', { part: 'y1', at: 0.98, dur: 0.32, scale: 1.4 }], ['shimmerSweep', { part: 'isik', at: 0.6, dur: 0.4 }], ['settle', { at: 1.02, dur: 0.26, amount: 0.04 }]] },
  } }),
  // K: sinks, then wobbles like jelly with a warm flash
  K: harf('K', 'K', { y1: [62, -140], y2: [-50, -170], clips: {
    land: { dur: 0.44, build: [['squashLand', { dur: 0.4, amount: 0.13, rebound: 0.6 }]] },
    idle: { dur: 3.4, loop: true, build: [['shimmerSweep', { part: 'isik', at: 1.8, dur: 0.5, peak: 0.5 }]], tracks: { g: { sx: [[0, 1], [1.7, 1.012], [3.4, 1]] } } },
    win: { dur: 1.15, tracks: { g: { sy: [[0, 1], [0.2, 0.93, 'sine'], [0.34, 1.07, 'out'], [0.5, 1, 'sine']], sx: [[0, 1], [0.2, 1.04, 'sine'], [0.34, 0.97, 'out'], [0.5, 1, 'sine']], y: [[0, 0], [0.2, 3, 'sine'], [0.36, -17, 'out'], [0.6, 0, 'quadIn']] } },
      build: [['jiggle', { at: 0.28, dur: 0.78, amount: 0.12, waves: 4 }], ['tintFlash', { at: 0.3, dur: 0.4, color: '#fff0b0' }], ['glint', { part: 'y1', at: 0.32, dur: 0.42, scale: 1.5, spin: 90 }]] },
  } }),
  // A: pinches thin, springs wide and up, shakes off a sparkle pair
  A: harf('A', 'A', { y1: [-56, -170], y2: [60, -170], clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.14, stretch: 0.03, rebound: 0.5 }]] },
    idle: { dur: 3.8, loop: true, build: [['shimmerSweep', { part: 'isik', at: 2.8, dur: 0.6, peak: 0.5, dir: -1 }]], tracks: { g: { sy: [[0, 1], [1.9, 0.99], [3.8, 1]] } } },
    win: { dur: 1.15, tracks: { g: {
      sx: [[0, 1], [0.2, 0.84, 'sine'], [0.45, 1.16, 'out'], [0.65, 0.95, 'sine'], [0.85, 1.02, 'sine'], [1.05, 1, 'sine']],
      sy: [[0, 1], [0.2, 1.08, 'sine'], [0.45, 0.9, 'out'], [0.65, 1.04, 'sine'], [0.85, 0.99, 'sine'], [1.05, 1, 'sine']],
      y: [[0, 0], [0.2, 3, 'sine'], [0.45, -14, 'out'], [0.7, 0, 'quadIn'], [0.82, -3, 'out'], [0.98, 0, 'sine']] } },
      build: [['glint', { part: 'y1', at: 0.45, dur: 0.36, spin: -60 }], ['glint', { part: 'y2', at: 0.5, dur: 0.36, spin: 60 }], ['shimmerSweep', { part: 'isik', at: 0.42, dur: 0.38, dir: -1 }]] },
  } }),
};

// ---------------------------------------------------------------------------------------------------------------------
// high symbols: built from their own parts so each tells its own story
// ---------------------------------------------------------------------------------------------------------------------
// C champagne coupe: a toast: the glass dips, the champagne crown bursts out of the rim, a bubble floats up, the glass settles
const C = { name: 'C', size: [200, 200], parts: [part('g', 'C', 'kadeh', [0.5, 1], { z: 2 }), shimmer('g', 58),
  Object.assign(part('sicrama', 'C', 'sicrama', [0.5, 1], { parent: 'g', z: 3, aux: true, hide: true }), { x: 0, y: -132 }),
  Object.assign(part('kabarcik', 'C', 'kabarcik', [0.5, 0.5], { parent: 'g', z: 4, aux: true, hide: true }), { x: 30, y: -150 }),
  star('y1', 'g', -52, -150, 28)],
  clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.38, amount: 0.1, rebound: 0.5 }]], tracks: { g: { rot: [[0.04, 0], [0.14, 1.6, 'out'], [0.26, -1, 'sine'], [0.4, 0, 'sine']] } } },
    idle: { dur: 3.6, loop: true, tracks: { kabarcik: { alpha: [[0, 0], [1.2, 0], [1.3, 0.9, 'out'], [2.2, 0.8], [2.4, 0]], y: [[0, 0], [1.2, 0], [2.4, -40, 'out']] } },
      build: [['shimmerSweep', { part: 'isik', at: 2.4, dur: 0.55, peak: 0.5 }]] },
    win: { dur: 1.25, tracks: {
      g: { y: [[0, 0], [0.2, 4, 'sine'], [0.36, -10, 'out'], [0.56, 0, 'sine']], rot: [[0, 0], [0.2, -2.5, 'sine'], [0.38, 2.5, 'out'], [0.6, -1, 'sine'], [0.85, 0, 'sine']],
           sy: [[0, 1], [0.2, 0.92, 'sine'], [0.36, 1.06, 'out'], [0.56, 0.98, 'sine'], [0.85, 1, 'sine']] },
      sicrama: { alpha: [[0.3, 0], [0.33, 1, 'out'], [0.86, 1], [1.02, 0, 'lin']], sy: [[0.3, 0.2], [0.48, 1.18, 'out'], [0.7, 0.95, 'sine'], [1.0, 0.7, 'sine']], sx: [[0.3, 0.6], [0.48, 1.08, 'out'], [1.0, 1.15, 'sine']] },
      kabarcik: { alpha: [[0.4, 0], [0.44, 1, 'out'], [1.0, 1], [1.2, 0, 'lin']], y: [[0.4, 0], [1.2, -56, 'out']], x: [[0.4, 0], [0.8, -8, 'sine'], [1.2, 6, 'sine']] } },
      build: [['shimmerSweep', { part: 'isik', at: 0.36, dur: 0.4 }], ['glint', { part: 'y1', at: 0.5, dur: 0.34, scale: 1.3 }]],
      events: [[0.33, 'sfx', 'sym_coupe']] },
  } };

// G opera glove: the glove draws back, the pearl bracelet flies off the wrist, turns twice in the air and drops back on
const G = { name: 'G', size: [200, 200], parts: [part('g', 'G', 'eldiven', [0.5, 1], { z: 2 }), shimmer('g', 56),
  part('bilezik', 'G', 'bilezik', [0.5, 0.5], { z: 4 }), star('y1', 'bilezik', 34, -26, 26)],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.12, stretch: 0.05, rebound: 0.45 }]], tracks: { bilezik: { y: [[0.02, 0], [0.12, -6, 'out'], [0.26, 0, 'quadIn']] } } },
    idle: { dur: 3.4, loop: true, tracks: { bilezik: { rot: [[0, 0], [1.2, 0], [1.5, 8, 'out'], [1.9, 0, 'sine'], [3.4, 0]] } },
      build: [['shimmerSweep', { part: 'isik', at: 2.2, dur: 0.5, peak: 0.55 }]] },
    win: { dur: 1.3, tracks: {
      g: { y: [[0, 0], [0.22, 8, 'sine'], [0.36, -8, 'out'], [0.6, 0, 'sine']], sy: [[0, 1], [0.2, 0.9, 'sine'], [0.36, 1.1, 'out'], [0.6, 0.97, 'sine'], [0.84, 1, 'sine'], [0.94, 0.95, 'quadIn'], [1.08, 1.02, 'out'], [1.22, 1, 'sine']],
           sx: [[0, 1], [0.2, 1.05, 'sine'], [0.36, 0.95, 'out'], [0.6, 1.01, 'sine'], [0.84, 1, 'sine']] },
      bilezik: { y: [[0, 0], [0.22, 14, 'sine'], [0.56, -88, 'quadOut'], [0.92, 0, 'quadIn'], [1.02, -8, 'out'], [1.14, 0, 'quadIn']],
                 rot: [[0, 0], [0.22, -30, 'sine'], [0.92, 360, 'sine']], sx: [[0.2, 1], [0.56, 1.15, 'out'], [0.92, 1, 'sine']], sy: [[0.2, 1], [0.56, 1.15, 'out'], [0.92, 1, 'sine']] } },
      build: [['glint', { part: 'y1', at: 0.55, dur: 0.36, scale: 1.4, spin: 80 }], ['shimmerSweep', { part: 'isik', at: 0.92, dur: 0.34 }]],
      events: [[0.92, 'sfx', 'sym_glove']] },
  } };

// N rhinestone necklace: the choker tightens, the teardrop swings out like a pendulum and flashes a big sparkle
const N = { name: 'N', size: [200, 200], parts: [part('g', 'N', 'gerdanlik', [0.5, 0.5], { z: 2 }), shimmer('g', 52, 60),
  part('damla', 'N', 'damla', [0.5, 0.06], { z: 3, arc: [-34, 34] }), halo('hale', 'damla', 0, 50, 120, 120, '#c9fbff', 0.6), star('y1', 'damla', 14, 46, 36, '#ffffff'), star('y2', 'g', -60, -10, 22)],
  clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.36, amount: 0.1, rebound: 0.4 }]], tracks: { damla: { rot: [[0.02, 0], [0.14, 8, 'out'], [0.28, -4, 'sine'], [0.4, 0, 'sine']] } } },
    idle: { dur: 3.8, loop: true, tracks: { damla: { rot: [[0, 0], [1.9, 3, 'sine'], [3.8, 0, 'sine']] } }, build: [['glint', { part: 'y2', at: 2.1, dur: 0.36, scale: 1 }]] },
    win: { dur: 1.3, tracks: {
      g: { sx: [[0, 1], [0.2, 0.93, 'sine'], [0.38, 1.06, 'out'], [0.6, 0.99, 'sine'], [0.9, 1, 'sine']], sy: [[0, 1], [0.2, 1.05, 'sine'], [0.38, 0.95, 'out'], [0.6, 1.01, 'sine'], [0.9, 1, 'sine']] },
      damla: { rot: [[0, 0], [0.2, -10, 'sine'], [0.42, 30, 'out'], [0.66, -20, 'sine'], [0.88, 11, 'sine'], [1.08, -4, 'sine'], [1.26, 0, 'sine']],
               sx: [[0.38, 1], [0.5, 1.18, 'out'], [0.8, 1, 'sine']], sy: [[0.38, 1], [0.5, 1.18, 'out'], [0.8, 1, 'sine']] },
      hale: { alpha: [[0.36, 0], [0.5, 1, 'out'], [0.9, 0.5], [1.15, 0, 'quadIn']], sx: [[0.36, 0.5], [0.5, 1.3, 'out'], [1.1, 1]], sy: [[0.36, 0.5], [0.5, 1.3, 'out'], [1.1, 1]] } },
      build: [['glint', { part: 'y1', at: 0.46, dur: 0.42, scale: 1.6, spin: 90 }], ['glint', { part: 'y2', at: 0.62, dur: 0.3 }], ['shimmerSweep', { part: 'isik', at: 0.4, dur: 0.4 }]],
      events: [[0.46, 'sfx', 'sym_necklace']] },
  } };

// M gold microphone: the mic leans back and "sings" (two stretches), the bow flutters, a warm glow pulses behind the head
const M = { name: 'M', size: [200, 200], parts: [part('g', 'M', 'mikrofon', [0.5, 1], { z: 2 }), shimmer('g', 54),
  Object.assign(part('fiyonk', 'M', 'fiyonk', [0.5, 0.4], { parent: 'g', z: 4, arc: [-20, 20] }), { x: 2, y: -108 }),
  halo('hale', 'g', 0, -150, 150, 120, '#ffe7a0', 0.55), star('y1', 'g', 50, -170, 30), star('y2', 'g', -48, -130, 22, '#ffffff')],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.12, rebound: 0.5 }]], tracks: { fiyonk: { rot: [[0.02, 0], [0.12, -10, 'out'], [0.26, 6, 'sine'], [0.4, 0, 'sine']] } } },
    idle: { dur: 3.4, loop: true, tracks: { fiyonk: { rot: [[0, 0], [1.7, -4, 'sine'], [3.4, 0, 'sine']] } }, build: [['shimmerSweep', { part: 'isik', at: 1, dur: 0.5, peak: 0.6 }]] },
    win: { dur: 1.3, tracks: {
      g: { rot: [[0, 0], [0.2, 2.5, 'sine'], [0.4, -2.5, 'out'], [0.62, 2, 'sine'], [0.84, -1.5, 'sine'], [1.1, 0, 'sine']],
           sy: [[0, 1], [0.2, 0.9, 'sine'], [0.38, 1.1, 'out'], [0.56, 0.96, 'sine'], [0.72, 1.07, 'out'], [0.92, 0.99, 'sine'], [1.14, 1, 'sine']],
           sx: [[0, 1], [0.2, 1.05, 'sine'], [0.38, 0.94, 'out'], [0.56, 1.02, 'sine'], [0.72, 0.96, 'out'], [0.92, 1, 'sine']] },
      fiyonk: { rot: [[0.2, 0], [0.38, -18, 'out'], [0.56, 14, 'sine'], [0.74, -12, 'sine'], [0.94, 6, 'sine'], [1.16, 0, 'sine']] },
      hale: { alpha: [[0.3, 0], [0.42, 1, 'out'], [0.6, 0.4], [0.74, 1, 'out'], [1.1, 0, 'quadIn']], sx: [[0.3, 0.6], [0.42, 1.2, 'out'], [1.1, 1.4]], sy: [[0.3, 0.6], [0.42, 1.2, 'out'], [1.1, 1.4]] } },
      build: [['glint', { part: 'y1', at: 0.4, dur: 0.36, scale: 1.4, spin: 70 }], ['glint', { part: 'y2', at: 0.74, dur: 0.32 }], ['shimmerSweep', { part: 'isik', at: 0.36, dur: 0.38 }]],
      events: [[0.38, 'sfx', 'sym_mic']] },
  } };

// WILD: the peacock feather sways on its quill over the WILD plate, its eye glows; the tag (slot 'sayi') carries x N
const W = { name: 'W', size: [200, 200], parts: [
  part('yazi', 'W', 'wild_yazi', [0.5, 0.5], { z: 3 }),
  part('tuy', 'W', 'wild_tuy', [0.3, 0.95], { z: 2, arc: [-14, 14] }),
  halo('hale', 'tuy', 22, -100, 110, 110, '#7ff2ff', 0.6),
  { name: 'isik', type: 'shimmer', parent: 'tuy', over: 'tuy', x: 0, y: -100, rot: 20, size: [48, 260], z: 4 },
  { name: 'etiket', parent: 'yazi', tex: 'etiket_teal', x: 56, y: -40, size: [84, 48], pivot: [0.5, 0.5], z: 6, hide: true },
  { name: 'etiketG', parent: 'yazi', tex: 'etiket_gul', x: 56, y: -40, size: [84, 47], pivot: [0.5, 0.5], z: 6, hide: true },
  { name: 'sayi', parent: 'yazi', slot: true, x: 60, y: -40, z: 7 },
  star('y1', 'tuy', 30, -120, 32), star('y2', 'yazi', -70, -6, 22, '#ffffff')],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.12, rebound: 0.5 }]], tracks: { tuy: { rot: [[0.02, 0], [0.12, -6, 'out'], [0.26, 3, 'sine'], [0.4, 0, 'sine']] } } },
    idle: { dur: 3.2, loop: true, tracks: { tuy: { rot: [[0, 0], [1.6, 3, 'sine'], [3.2, 0, 'sine']] } }, build: [['shimmerSweep', { part: 'isik', at: 0.9, dur: 0.5, peak: 0.6 }]] },
    anticipate: { dur: 0.56, loop: true, tracks: { tuy: { rot: [[0, -2], [0.14, 3], [0.28, -3], [0.42, 2], [0.56, -2]] }, hale: { alpha: [[0, 0.25], [0.28, 0.6], [0.56, 0.25]] } } },
    win: { dur: 1.2, tracks: {
      tuy: { rot: [[0, 0], [0.25, 4, 'sine'], [0.45, -5, 'out'], [0.7, 2, 'sine'], [0.95, 0, 'sine']],
             sx: [[0, 1], [0.25, 0.82, 'sine'], [0.45, 1.26, 'out'], [0.65, 0.94, 'sine'], [0.85, 1.05, 'sine'], [1.05, 1, 'sine']] },
      yazi: { sy: [[0, 1], [0.12, 0.84, 'out'], [0.3, 1.04, 'sine'], [0.78, 1, 'sine'], [0.84, 0.9, 'quadIn'], [1.0, 1, 'out']], sx: [[0, 1], [0.12, 1.1, 'out'], [0.3, 0.98, 'sine'], [0.78, 1, 'sine'], [0.84, 1.06, 'quadIn'], [1.0, 1, 'out']] },
      hale: { alpha: [[0.3, 0], [0.44, 1, 'out'], [0.8, 0.6], [1.1, 0, 'quadIn']], sx: [[0.3, 0.6], [0.44, 1.3, 'out'], [1.1, 1]], sy: [[0.3, 0.6], [0.44, 1.3, 'out'], [1.1, 1]] } },
      build: [['glint', { part: 'y1', at: 0.44, dur: 0.38, scale: 1.5, spin: 80 }], ['glint', { part: 'y2', at: 0.6, dur: 0.3 }], ['shimmerSweep', { part: 'isik', at: 0.4, dur: 0.38 }]] },
  } };

// BONUS spotlight: the lamp swivels to the audience, the beam bangs on, the stand bounces
const S = { name: 'S', size: [200, 200], parts: [
  part('ayak', 'S', 'bonus_ayak', [0.5, 1], { z: 3 }),
  Object.assign(part('lamba', 'S', 'lamba', [0.62, 0.8], { z: 2, arc: [-20, 20] }), {}),
  Object.assign(part('isin', 'S', 'spot_isik', [0.98, 0.5], { parent: 'lamba', z: 1, aux: true, hide: true, blend: 'add' }), { x: -72, y: -26 }),
  halo('hale', null, -10, -40, 200, 170, '#ffe28a', 0.5), star('y1', 'lamba', -70, -30, 34, '#ffffff'), star('y2', null, 72, -70, 22)],
  clips: {
    land: { dur: 0.44, tracks: { lamba: { rot: [[0, -6], [0.12, 4, 'out'], [0.26, -2, 'sine'], [0.4, 0, 'sine']] }, ayak: { sy: [[0, 1], [0.1, 0.9, 'out'], [0.24, 1.03, 'sine'], [0.4, 1, 'sine']] } } },
    idle: { dur: 3.6, loop: true, tracks: { lamba: { rot: [[0, 0], [1.2, 0], [1.5, -5, 'out'], [2.2, -4, 'sine'], [2.6, 0, 'sine'], [3.6, 0]] } }, build: [['glint', { part: 'y1', at: 1.6, dur: 0.34, scale: 1 }]] },
    anticipate: { dur: 0.5, loop: true, tracks: { lamba: { rot: [[0, -3], [0.12, 3], [0.25, -3], [0.37, 3], [0.5, -3]] }, hale: { alpha: [[0, 0.25], [0.25, 0.6], [0.5, 0.25]] },
      isin: { alpha: [[0, 0.15], [0.25, 0.4], [0.5, 0.15]] } } },
    win: { dur: 1.25, tracks: {
      ayak: { sy: [[0, 1], [0.16, 0.92, 'sine'], [0.32, 1.05, 'out'], [0.5, 1, 'sine'], [0.62, 1, 'sine'], [0.7, 0.94, 'quadIn'], [0.84, 1.02, 'out'], [0.98, 1, 'sine']] },
      lamba: { rot: [[0, 0], [0.18, 8, 'sine'], [0.4, -18, 'out'], [0.62, -12, 'sine'], [0.84, 4, 'sine'], [1.06, 0, 'sine']], y: [[0, 0], [0.16, 4, 'sine'], [0.32, -10, 'out'], [0.6, 0, 'quadIn']] },
      isin: { alpha: [[0.36, 0], [0.4, 1, 'out'], [0.9, 0.85], [1.15, 0, 'quadIn']], sx: [[0.36, 0.3], [0.48, 1.15, 'out'], [0.9, 1]] },
      hale: { alpha: [[0.36, 0], [0.48, 1, 'out'], [0.9, 0.6], [1.2, 0, 'quadIn']] } },
      build: [['glint', { part: 'y1', at: 0.4, dur: 0.4, scale: 1.6 }], ['glint', { part: 'y2', at: 0.66, dur: 0.32 }]],
      events: [[0.4, 'sfx', 'spot_on']] },
    pop: { dur: 0.3, tracks: { lamba: { sx: [[0, 1], [0.1, 1.1, 'out'], [0.3, 1, 'sine']], sy: [[0, 1], [0.1, 1.1, 'out'], [0.3, 1, 'sine']] } } },
  } };

const dir = path.join(OUT, 'semboller');
for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) fs.unlinkSync(path.join(dir, f));
const ALL = Object.assign({}, HARF, { C, G, N, M, W, S });
for (const [id, def] of Object.entries(ALL)) write(path.join(dir, id + '.json'), def);
const MK = require('./maskot-uret.js');
write(path.join(OUT, 'maskot.json'), MK.def);
console.log('wrote', Object.keys(ALL).length, 'symbols + maskot.json');
