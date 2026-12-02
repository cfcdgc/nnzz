/* anim-uret.js — writes the clip definitions of Octopus Underhand: game/assets/semboller/<id>.json (one per engine symbol,
   E.SYMBOLS = T J Q K A C G R P W S) and game/assets/maskot.json (the octopus dealer, cut-out parts; the arms are drawn by code
   in sahne-oyun.js, not here). Run: node tools/anim-uret.js   then: node <kits>/sahne/kanit/klip-denetim.js game/assets/semboller/*.json
   Units: symbol box 200 = one cell; textures are 256 px per cell (art/parcalar.json), so k = 200/256.
   Mascot: texture px (2.56 px = 1 design px at scale 1; the stage shows it at 1.2). Positions from art/parcalar.json (centres). */
'use strict';
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'game', 'assets');
const k = 200 / 256, r1 = v => Math.round(v * 10) / 10;
const sz = (w, h) => [r1(w * k), r1(h * k)];
const star = (name, parent, x, y, s, col) => ({ name, parent, x, y, size: [s, s], z: 6, aux: true, hide: true, blend: 'add', ph: { shape: 'star', color: col || '#fff4c4', points: 4, inner: 0.32 } });
const shimmer = (over, w) => ({ name: 'isik', type: 'shimmer', parent: over, over, x: 0, y: -100, rot: 20, size: [w || 52, 320], z: 5 });
const glyph = tex => ({ name: 'g', x: 0, y: 98, size: [200, 200], pivot: [0.5, 1], z: 2, tex });
const write = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n'); };

// ---------------------------------------------------------------------------------------------------------------------
// letters: one painted glyph each (lacquered chip letters); every letter its own move, timing and sparkle
// ---------------------------------------------------------------------------------------------------------------------
function harf(id, tex, o) {
  return { name: id, size: [200, 200], parts: [glyph(tex), shimmer('g'), star('y1', 'g', o.y1[0], o.y1[1], 30), star('y2', 'g', o.y2[0], o.y2[1], 22, '#ffffff')], clips: o.clips };
}
const HARF = {
  // 10: a big single hop, light sweeps up the face, a sparkle on the top right
  T: harf('T', '10', { y1: [58, -168], y2: [-62, -60], clips: {
    land: { dur: 0.38, build: [['squashLand', { dur: 0.34, amount: 0.15, rebound: 0.45 }]] },
    idle: { dur: 3.2, loop: true, build: [['shimmerSweep', { part: 'isik', at: 1.4, dur: 0.5, peak: 0.55 }]], tracks: { g: { sy: [[0, 1], [1.6, 1.015], [3.2, 1]] } } },
    win: { dur: 1.2, build: [['hop', { at: 0, dur: 0.78, height: 28, squash: 0.15, anticip: 0.22, land: 0.24 }], ['shimmerSweep', { part: 'isik', at: 0.24, dur: 0.42 }],
      ['glint', { part: 'y1', at: 0.34, dur: 0.4, scale: 1.4, spin: 80 }], ['settle', { at: 0.82, dur: 0.34, amount: 0.045 }]] },
  } }),
  // J: draws itself up tall and leans, then shivers back
  J: harf('J', 'J', { y1: [-40, -150], y2: [48, -40], clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.38, amount: 0.12, stretch: 0.07, rebound: 0.55 }]] },
    idle: { dur: 3.6, loop: true, build: [['shimmerSweep', { part: 'isik', at: 2.2, dur: 0.55, peak: 0.5, dir: -1 }]], tracks: { g: { rot: [[0, 0], [1, -1], [2, 1], [3.6, 0]] } } },
    win: { dur: 1.1, tracks: { g: {
      sy: [[0, 1], [0.18, 0.86, 'sine'], [0.42, 1.2, [0.32, 0, 0.25, 1.35]], [0.62, 0.95, 'sine'], [0.8, 1.03, 'sine'], [1.04, 1, 'sine']],
      sx: [[0, 1], [0.18, 1.1, 'sine'], [0.42, 0.87, [0.32, 0, 0.25, 1.35]], [0.62, 1.04, 'sine'], [0.8, 0.99, 'sine'], [1.04, 1, 'sine']],
      rot: [[0, 0], [0.18, -2, 'sine'], [0.42, 3, 'out'], [0.62, -1.5, 'sine'], [0.84, 0.5, 'sine'], [1.04, 0, 'sine']] } },
      build: [['shimmerSweep', { part: 'isik', at: 0.3, dur: 0.4, dir: -1 }], ['glint', { part: 'y1', at: 0.42, dur: 0.38, scale: 1.3, spin: -70 }], ['glint', { part: 'y2', at: 0.55, dur: 0.3 }]] },
  } }),
  // Q: two quick hops (small, then bigger), sparkle on each landing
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
  // A (the letter, not the WILD ace): pinches thin, springs wide and up, shakes off a sparkle pair
  A: harf('A', 'A', { y1: [-56, -176], y2: [60, -176], clips: {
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
// high symbols: painted sprite + its own story part (art/parcalar.json sembol_parcalari)
// ---------------------------------------------------------------------------------------------------------------------
const C = { name: 'C', size: [200, 200], parts: [glyph('chips'), shimmer('g', 60),
  { name: 'fis', parent: 'g', x: 6, y: -176, size: sz(185, 112), pivot: [0.5, 0.5], z: 4, aux: true, hide: true, tex: 'fis' },
  star('y1', 'g', -58, -120, 28)],
  clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.38, amount: 0.12, rebound: 0.4 }]], tracks: { g: { rot: [[0.04, 0], [0.14, 1.5, 'out'], [0.26, -1, 'sine'], [0.4, 0, 'sine']] } } },
    idle: { dur: 3.6, loop: true, build: [['shimmerSweep', { part: 'isik', at: 1.1, dur: 0.6, peak: 0.5 }]], tracks: { g: { rot: [[0, 0], [1.8, 1.2], [3.6, 0]] } } },
    // the stack squeezes, the top chip pops out, flips twice in the air, drops back on the stack
    win: { dur: 1.25, tracks: {
      g: { y: [[0, 0], [0.2, 3, 'sine'], [0.34, -12, 'out'], [0.56, 0, 'sine']], sy: [[0, 1], [0.2, 0.93, 'sine'], [0.34, 1.12, 'out'], [0.52, 0.97, 'sine'], [0.86, 1, 'sine'], [0.94, 0.94, 'quadIn'], [1.08, 1.02, 'out'], [1.2, 1, 'sine']],
           sx: [[0, 1], [0.2, 1.04, 'sine'], [0.34, 0.95, 'out'], [0.52, 1.01, 'sine'], [0.86, 1, 'sine'], [0.94, 1.05, 'quadIn'], [1.08, 0.99, 'out'], [1.2, 1, 'sine']] },
      fis: { alpha: [[0.28, 0], [0.32, 1, 'out'], [0.9, 1], [0.96, 0, 'lin']], y: [[0.3, 0], [0.58, -86, 'quadOut'], [0.9, 0, 'quadIn']],
             sy: [[0.3, 1], [0.44, -1, 'inOut'], [0.58, 1, 'inOut'], [0.72, -1, 'inOut'], [0.9, 1, 'inOut']], rot: [[0.3, 0], [0.58, 14, 'out'], [0.9, 0, 'sine']] } },
      build: [['shimmerSweep', { part: 'isik', at: 0.3, dur: 0.4 }], ['glint', { part: 'y1', at: 0.9, dur: 0.3 }]],
      events: [[0.32, 'sfx', 'sym_chips']] },
  } };

const G = { name: 'G', size: [200, 200], parts: [glyph('pistol'), shimmer('g', 56),
  { name: 'alev', parent: 'g', x: 84, y: -132, size: sz(141, 99), pivot: [0.12, 0.5], z: 4, aux: true, hide: true, tex: 'namlu_alevi', blend: 'add' },
  { name: 'duman', parent: 'g', x: 96, y: -140, size: [44, 34], z: 3, aux: true, hide: true, ph: { shape: 'ellipse', color: '#e9ddd0', stroke: '#6b5a4c', sw: 2 } },
  star('y1', 'g', -30, -116, 26)],
  clips: {
    land: { dur: 0.36, build: [['squashLand', { dur: 0.32, amount: 0.1, rebound: 0.35 }]], tracks: { g: { rot: [[0.02, 0], [0.1, -2, 'out'], [0.22, 1, 'sine'], [0.34, 0, 'sine']] } } },
    idle: { dur: 3.4, loop: true, build: [['shimmerSweep', { part: 'isik', at: 2, dur: 0.45, peak: 0.6 }], ['glint', { part: 'y1', at: 2.3, dur: 0.36, scale: 1 }]] },
    // cock (tilts back), fire (muzzle flash, kick), smoke puff drifts off the barrel, settle
    win: { dur: 1.15, tracks: {
      g: { rot: [[0, 0], [0.22, -3, 'sine'], [0.32, 4, 'out'], [0.5, -1.5, 'sine'], [0.72, 0.6, 'sine'], [0.95, 0, 'sine']],
           x: [[0, 0], [0.22, 3, 'sine'], [0.32, -8, 'out'], [0.55, 1.5, 'sine'], [0.8, 0, 'sine']],
           sx: [[0, 1], [0.22, 0.95, 'sine'], [0.34, 1.05, 'out'], [0.6, 1, 'sine']] },
      alev: { alpha: [[0.3, 0], [0.32, 1, 'out'], [0.46, 0.8], [0.6, 0, 'quadIn']], sx: [[0.3, 0.3], [0.38, 1.3, 'out'], [0.6, 0.8, 'sine']], sy: [[0.3, 0.4], [0.38, 1.2, 'out'], [0.6, 0.6, 'sine']] } },
      build: [['puff', { part: 'duman', at: 0.4, dur: 0.6, rise: 40, drift: 20, from: 0.5, to: 1.6, peak: 0.85 }], ['shimmerSweep', { part: 'isik', at: 0.5, dur: 0.36 }]],
      events: [[0.32, 'sfx', 'sym_pistol']] },
  } };

const R = { name: 'R', size: [200, 200], parts: [glyph('cash'), shimmer('g', 60),
  { name: 'not1', parent: 'g', x: -20, y: -96, size: sz(148, 106), pivot: [0.5, 0.8], z: 1, aux: true, hide: true, tex: 'banknot' },
  { name: 'not2', parent: 'g', x: 22, y: -96, size: sz(148, 106), pivot: [0.5, 0.8], z: 1, aux: true, hide: true, tex: 'banknot' },
  { name: 'klips', parent: 'g', x: 0, y: -150, size: sz(79, 130), pivot: [0.5, 0.1], z: 4, aux: true, hide: true, tex: 'para_klipsi', arc: [-40, 40], spring: { stiffness: 120, damping: 6, gain: 1.2, max: 30 } }],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.11, stretch: 0.06, rebound: 0.5 }]] },
    idle: { dur: 3.8, loop: true, build: [['shimmerSweep', { part: 'isik', at: 0.8, dur: 0.6, peak: 0.45, dir: -1 }]], tracks: { g: { sx: [[0, 1], [1.9, 1.01], [3.8, 1]] } } },
    // the roll is pressed, the clip snaps off, two notes fan up out of the roll and float down behind it
    win: { dur: 1.3, tracks: {
      g: { sx: [[0, 1], [0.2, 0.94, 'sine'], [0.36, 1.14, 'out'], [0.56, 0.96, 'sine'], [0.76, 1.03, 'sine'], [1, 1, 'sine']], sy: [[0, 1], [0.2, 1.03, 'sine'], [0.36, 0.93, 'out'], [0.56, 1.02, 'sine'], [0.8, 1, 'sine']], rot: [[0, 0], [0.2, 1, 'sine'], [0.38, -2.5, 'out'], [0.62, 1, 'sine'], [0.9, 0, 'sine']] },
      klips: { alpha: [[0.3, 0], [0.34, 1, 'out'], [0.84, 1], [0.94, 0, 'lin']], y: [[0.3, 0], [0.5, -40, 'quadOut'], [0.84, 6, 'quadIn']], rot: [[0.3, 0], [0.5, -25, 'out'], [0.7, 18, 'sine'], [0.84, 0, 'sine']] },
      not1: { alpha: [[0.34, 0], [0.4, 1, 'out'], [1, 1], [1.16, 0, 'lin']], rot: [[0.34, 0], [0.6, -32, 'out'], [0.84, -24, 'sine'], [1.1, -6, 'sine']], y: [[0.34, 0], [0.6, -30, 'out'], [1.16, 10, 'sine']] },
      not2: { alpha: [[0.38, 0], [0.44, 1, 'out'], [1, 1], [1.16, 0, 'lin']], rot: [[0.38, 0], [0.64, 30, 'out'], [0.88, 22, 'sine'], [1.1, 5, 'sine']], y: [[0.38, 0], [0.64, -34, 'out'], [1.16, 10, 'sine']] } },
      build: [['shimmerSweep', { part: 'isik', at: 0.36, dur: 0.44, dir: -1 }]],
      events: [[0.34, 'sfx', 'sym_cash']] },
  } };

// clam: bottom shell (body), pearl, top shell on its hinge (rig from parcalar.json, positions are centres in 256 px units)
const P = { name: 'P', size: [200, 200], parts: [
  { name: 'alt', x: 0, y: 88, size: sz(203, 93), pivot: [0.5, 1], z: 2, tex: 'clam_alt' },
  { name: 'kapak', parent: 'alt', x: 0, y: -48.5, size: sz(220, 165), pivot: [0.5, 0.92], z: 0, tex: 'clam_kapak', arc: [-12, 12] },
  { name: 'inci', parent: 'alt', x: 0, y: -66.8, size: sz(144, 146), pivot: [0.5, 0.5], z: 1, tex: 'inci' },
  { name: 'isik', type: 'shimmer', parent: 'inci', over: 'inci', x: 0, y: -60, rot: 20, size: [40, 160], z: 3 },
  { name: 'hale', parent: 'inci', x: 0, y: 0, size: [150, 150], z: 0, aux: true, hide: true, blend: 'add', ph: { shape: 'ellipse', color: '#fff3d6', alpha: 0.55 } },
  star('y1', 'inci', 36, -38, 34), star('y2', 'inci', -40, 20, 22, '#ffffff')],
  clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.36, amount: 0.12, rebound: 0.45 }]], tracks: { kapak: { y: [[0.03, 0], [0.12, -8, 'out'], [0.24, 1, 'quadIn'], [0.32, -2, 'out'], [0.4, 0, 'sine']] } } },
    idle: { dur: 3.8, loop: true, tracks: { kapak: { y: [[0, 0], [1.4, 0], [1.8, -6, 'out'], [2.4, -5, 'sine'], [2.7, 0, 'quadIn'], [3.8, 0]] } },
      build: [['shimmerSweep', { part: 'isik', at: 1.9, dur: 0.5, peak: 0.6 }]] },
    // the shell clamps tight, flies open on its hinge, the pearl rises and shines, the shell snaps shut over it
    win: { dur: 1.3, tracks: {
      kapak: { y: [[0, 0], [0.2, 4, 'sine'], [0.42, -30, [0.32, 0, 0.25, 1.35]], [0.8, -26, 'sine'], [1.0, 2, 'quadIn'], [1.1, -3, 'out'], [1.24, 0, 'sine']],
               sy: [[0, 1], [0.2, 0.94, 'sine'], [0.42, 1.1, 'out'], [0.8, 1.06, 'sine'], [1.0, 0.98, 'quadIn'], [1.24, 1, 'sine']],
               rot: [[0, 0], [0.42, -5, 'out'], [0.62, 3, 'sine'], [0.8, -2, 'sine'], [1.0, 0, 'quadIn']] },
      inci: { y: [[0.3, 0], [0.5, -16, 'out'], [0.82, -12, 'sine'], [1.0, 0, 'quadIn']], sx: [[0.3, 1], [0.5, 1.12, 'out'], [0.82, 1.06], [1.0, 1, 'sine']], sy: [[0.3, 1], [0.5, 1.12, 'out'], [0.82, 1.06], [1.0, 1, 'sine']] },
      hale: { alpha: [[0.38, 0], [0.52, 1, 'out'], [0.84, 0.7], [1.0, 0, 'quadIn']], sx: [[0.38, 0.6], [0.52, 1.2, 'out'], [1.0, 0.9]], sy: [[0.38, 0.6], [0.52, 1.2, 'out'], [1.0, 0.9]] },
      alt: { sy: [[0, 1], [0.2, 0.92, 'sine'], [0.42, 1.04, 'out'], [0.6, 1, 'sine'], [1.0, 1, 'sine'], [1.06, 0.95, 'quadIn'], [1.18, 1.01, 'out'], [1.26, 1, 'sine']] } },
      build: [['glint', { part: 'y1', at: 0.5, dur: 0.4, scale: 1.5, spin: 90 }], ['glint', { part: 'y2', at: 0.62, dur: 0.32 }], ['shimmerSweep', { part: 'isik', at: 0.5, dur: 0.36 }]],
      events: [[0.4, 'sfx', 'sym_clam']] },
  } };

// WILD: the dealer's ace of spades; the round badge carries the ×N the stage writes (slot 'sayi')
const W = { name: 'W', size: [200, 200], parts: [
  { name: 'kart', x: -8, y: 87, size: sz(218, 236), pivot: [0.5, 0.95], z: 2, tex: 'wild_kart', arc: [-6, 6] },
  { name: 'isik', type: 'shimmer', parent: 'kart', over: 'kart', x: 0, y: -90, rot: 20, size: [50, 260], z: 3 },
  { name: 'rozet', parent: 'kart', x: 67.4, y: -156.9, size: sz(76, 78), pivot: [0.5, 0.5], z: 4, tex: 'rozet' },
  { name: 'sayi', parent: 'rozet', slot: true, x: 0, y: 0, z: 5 },
  star('y1', 'kart', -60, -150, 30), star('y2', 'rozet', 26, 24, 22, '#ffffff')],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.12, rebound: 0.5 }]], tracks: { rozet: { sx: [[0.04, 1], [0.14, 1.2, 'out'], [0.3, 1, 'sine']], sy: [[0.04, 1], [0.14, 1.2, 'out'], [0.3, 1, 'sine']] } } },
    idle: { dur: 3, loop: true, build: [['shimmerSweep', { part: 'isik', at: 0.9, dur: 0.5, peak: 0.6 }], ['glint', { part: 'y2', at: 1.3, dur: 0.34, scale: 1 }]],
      tracks: { rozet: { sx: [[0, 1], [1.5, 1.05], [3, 1]], sy: [[0, 1], [1.5, 1.05], [3, 1]] } } },
    anticipate: { dur: 0.56, loop: true, tracks: { kart: { rot: [[0, -1], [0.14, 1.5], [0.28, -1.5], [0.42, 1], [0.56, -1]] }, rozet: { sx: [[0, 1.06], [0.28, 1.14], [0.56, 1.06]], sy: [[0, 1.06], [0.28, 1.14], [0.56, 1.06]] } } },
    // the card is pressed down, flicks up and tilts like a dealt card, the badge spins once and stamps, the card settles
    win: { dur: 1.2, tracks: {
      kart: { sy: [[0, 1], [0.2, 0.9, 'sine'], [0.38, 1.08, 'out'], [0.6, 0.98, 'sine'], [0.82, 1.01, 'sine'], [1.05, 1, 'sine']],
              y: [[0, 0], [0.2, 3, 'sine'], [0.38, -14, 'out'], [0.66, 0, 'quadIn'], [0.76, -3, 'out'], [0.9, 0, 'sine']],
              rot: [[0, 0], [0.2, -2, 'sine'], [0.4, 3, 'out'], [0.62, -1.5, 'sine'], [0.84, 0.5, 'sine'], [1.05, 0, 'sine']] },
      rozet: { rot: [[0.3, 0], [0.48, -24, 'out'], [0.66, 18, 'sine'], [0.82, -6, 'sine'], [0.98, 0, 'sine']], sx: [[0.3, 1], [0.66, 1.22, 'out'], [0.8, 0.95, 'sine'], [0.96, 1, 'sine']], sy: [[0.3, 1], [0.66, 1.22, 'out'], [0.8, 0.95, 'sine'], [0.96, 1, 'sine']] } },
      build: [['shimmerSweep', { part: 'isik', at: 0.36, dur: 0.38 }], ['glint', { part: 'y1', at: 0.4, dur: 0.36, scale: 1.4, spin: 70 }]] },
  } };

// BONUS: two red dice over a ribbon; each die rolls on its own (never both at once), the ribbon snaps
const S = { name: 'S', size: [200, 200], parts: [
  { name: 'serit', x: 0, y: 80.7, size: sz(238, 94), pivot: [0.5, 1], z: 3, tex: 'bonus_serit' },
  { name: 'zar1', x: -34, y: -20, size: sz(139, 156), pivot: [0.5, 0.5], z: 1, tex: 'zar1', arc: [-120, 120] },
  { name: 'zar2', x: 34, y: -26, size: sz(147, 153), pivot: [0.5, 0.5], z: 2, tex: 'zar2', arc: [-120, 120] },
  { name: 'hale', x: 0, y: -20, size: [210, 190], z: 0, aux: true, hide: true, blend: 'add', ph: { shape: 'ellipse', color: '#ffd76a', alpha: 0.5 } },
  star('y1', null, 70, -84, 30), star('y2', null, -78, -64, 24, '#ffffff')],
  clips: {
    land: { dur: 0.44, tracks: { zar1: { y: [[0, -10], [0.1, 2, 'quadIn'], [0.18, -4, 'out'], [0.28, 0, 'quadIn']], rot: [[0, -5], [0.1, 2, 'quadIn'], [0.24, 0, 'sine']] },
      zar2: { y: [[0, -14], [0.14, 2, 'quadIn'], [0.24, -3, 'out'], [0.34, 0, 'quadIn']], rot: [[0, 4], [0.14, -2, 'quadIn'], [0.3, 0, 'sine']] },
      serit: { sy: [[0, 1], [0.1, 0.9, 'out'], [0.24, 1.03, 'sine'], [0.4, 1, 'sine']] } } },
    idle: { dur: 3.6, loop: true, tracks: { zar1: { rot: [[0, 0], [1.2, 0], [1.4, -6, 'out'], [1.7, 0, 'sine'], [3.6, 0]] }, zar2: { rot: [[0, 0], [2.4, 0], [2.6, 6, 'out'], [2.9, 0, 'sine'], [3.6, 0]] } },
      build: [['glint', { part: 'y1', at: 0.4, dur: 0.34, scale: 1 }]] },
    anticipate: { dur: 0.5, loop: true, tracks: { zar1: { y: [[0, 0], [0.12, -5], [0.25, 0], [0.5, 0]], rot: [[0, 0], [0.12, -5], [0.25, 0], [0.5, 0]] },
      zar2: { y: [[0, 0], [0.25, 0], [0.37, -5], [0.5, 0]], rot: [[0, 0], [0.25, 0], [0.37, 5], [0.5, 0]] },
      hale: { alpha: [[0, 0.3], [0.25, 0.6], [0.5, 0.3]] } } },
    // the dice crouch, jump and roll over in the air (each face narrows and opens again), land one after the other
    win: { dur: 1.25, tracks: {
      serit: { sy: [[0, 1], [0.12, 0.94, 'sine'], [0.26, 1.02, 'out'], [0.4, 1, 'sine'], [0.62, 1, 'sine'], [0.68, 0.92, 'quadIn'], [0.8, 1.03, 'out'], [0.96, 1, 'sine']] },
      zar1: { y: [[0, 0], [0.14, 5, 'sine'], [0.36, -36, 'quadOut'], [0.6, 0, 'quadIn'], [0.7, -5, 'out'], [0.8, 0, 'quadIn']],
              sx: [[0, 1], [0.14, 1.06, 'sine'], [0.3, 0.35, 'inOut'], [0.44, 1.05, 'inOut'], [0.6, 0.94, 'sine'], [0.72, 1, 'sine']],
              sy: [[0, 1], [0.14, 0.9, 'sine'], [0.3, 1.05, 'out'], [0.6, 1, 'sine'], [0.64, 0.92, 'quadIn'], [0.74, 1, 'out']], rot: [[0.14, 0], [0.36, -4, 'out'], [0.6, 1.5, 'sine'], [0.8, 0, 'sine']] },
      zar2: { y: [[0, 0], [0.2, 5, 'sine'], [0.44, -32, 'quadOut'], [0.68, 0, 'quadIn'], [0.78, -4, 'out'], [0.88, 0, 'quadIn']],
              sx: [[0, 1], [0.2, 1.06, 'sine'], [0.38, 0.35, 'inOut'], [0.52, 1.05, 'inOut'], [0.68, 0.94, 'sine'], [0.8, 1, 'sine']],
              sy: [[0, 1], [0.2, 0.9, 'sine'], [0.38, 1.05, 'out'], [0.68, 1, 'sine'], [0.72, 0.92, 'quadIn'], [0.82, 1, 'out']], rot: [[0.2, 0], [0.44, 4, 'out'], [0.68, -1.5, 'sine'], [0.88, 0, 'sine']] },
      hale: { alpha: [[0.2, 0], [0.4, 0.9, 'out'], [0.9, 0.6], [1.2, 0, 'quadIn']] } },
      build: [['glint', { part: 'y1', at: 0.6, dur: 0.36, scale: 1.4 }], ['glint', { part: 'y2', at: 0.7, dur: 0.32 }]],
      events: [[0.6, 'sfx', 'dice_land'], [0.68, 'sfx', 'dice_land']] },
    pop: { dur: 0.3, tracks: { zar1: { sx: [[0, 1], [0.1, 1.1, 'out'], [0.3, 1, 'sine']], sy: [[0, 1], [0.1, 1.1, 'out'], [0.3, 1, 'sine']] },
      zar2: { sx: [[0, 1], [0.12, 1.1, 'out'], [0.3, 1, 'sine']], sy: [[0, 1], [0.12, 1.1, 'out'], [0.3, 1, 'sine']] } } },
  } };

// ---------------------------------------------------------------------------------------------------------------------
// the mascot: cut-out octopus dealer (texture px units; centres from art/parcalar.json). Arms are NOT parts: the stage draws
// them along splines (chef note ZORUNLU 1). Only the arm roots under the vest are painted parts here.
// ---------------------------------------------------------------------------------------------------------------------
const M = (() => {
  const head = [0, -127.6];                                  // head pivot (neck) in body-centre coordinates
  const piv = (cx, cy, w, h, px, py) => [cx + (px - 0.5) * w, cy + (py - 0.5) * h];
  const rel = p => [r1(p[0] - head[0]), r1(p[1] - head[1])];
  const hp = (name, tex, cx, cy, w, h, pv, z, more) => { const p = rel(piv(cx, cy, w, h, pv[0], pv[1])); return Object.assign({ name, parent: 'bas', tex, x: p[0], y: p[1], size: [w, h], pivot: pv, z }, more || {}); };
  const parts = [
    { name: 'kokL', x: -58.1, y: 87.2, sx: -1, size: [295, 192], pivot: [0.5, 0.5], z: 1, tex: 'kok' },
    { name: 'kokR', x: 58.1, y: 87.2, size: [295, 192], pivot: [0.5, 0.5], z: 1, tex: 'kok' },
    { name: 'govde', x: 0, y: 132, size: [363, 264], pivot: [0.5, 1], z: 4, tex: 'govde' },
    { name: 'bas', parent: 'govde', x: 0, y: -259.6, size: [327, 374], pivot: [0.5, 0.92], z: 3, tex: 'bas', arc: [-9, 9] },
    hp('siper', 'siper', 0, -359.5, 347, 119, [0.5, 0.75], 9, { arc: [-10, 10], spring: { stiffness: 150, damping: 8, gain: 0.8, max: 10 }, dir: -90 }),
    hp('goz_acik', 'goz_acik', -2.5, -237.4, 212, 115, [0.5, 0.5], 5, { hide: true }),
    hp('kapakL', 'kapak_kapali_L', -66, -239, 75, 68, [0.5, 0.5], 6, { hide: true }),
    hp('kapakR', 'kapak_kapali_R', 61, -241.4, 88, 77, [0.5, 0.5], 6, { hide: true }),
    hp('kasL', 'kas_L', -66, -269.4, 154, 68, [0.7, 0.6], 7, { arc: [-20, 20] }),
    hp('kasR', 'kas_R', 61, -271, 160, 42, [0.3, 0.6], 7, { arc: [-20, 20] }),
    hp('agiz_sikili', 'agiz_sikili', 17.5, -173.2, 137, 56, [0.5, 0.5], 5, { hide: true }),
    hp('agiz_o', 'agiz_o', 17.5, -169.3, 106, 103, [0.5, 0.5], 5, { hide: true }),
    hp('monokl', 'monokl', -66, -150.1, 126, 269, [0.5, 0.12], 8, { arc: [-24, 24], spring: { stiffness: 90, damping: 5, gain: 1.3, max: 24 }, dir: 90, len: 230 }),
    hp('puro', 'puro', 137.6, -171.2, 154, 58, [0.12, 0.5], 8, { arc: [-26, 18], spring: { stiffness: 160, damping: 9, gain: 0.6, max: 12 }, dir: 0, len: 150 }),
    { name: 'duman', parent: 'puro', x: 150, y: -10, size: [60, 50], z: 10, aux: true, hide: true, ph: { shape: 'ellipse', color: '#efe6dc', stroke: '#7a6a5c', sw: 3 } },
  ];
  const show = (part, t0, t1, f) => ({ [part]: { alpha: [[t0 - 0.001, 0], [t0, 1, 'hold'], [t1, 1], [t1 + 0.06, 0, 'lin']].map(x => (f ? x : x)) } });
  const vis = (t0, t1) => ({ visible: [[0, false], [t0, true], [t1, false]] });
  const clips = {
    idle: { dur: 4.2, loop: true, tracks: {
      $root: { x: [[0, 0], [1.05, -16, 'sine'], [2.1, 0, 'sine'], [3.15, 16, 'sine'], [4.2, 0, 'sine']], y: [[0, 0], [1.05, 22, 'sine'], [2.1, 0, 'sine'], [3.15, 22, 'sine'], [4.2, 0, 'sine']], rot: [[0, 0], [1.05, -1.2, 'sine'], [2.1, 0, 'sine'], [3.15, 1.2, 'sine'], [4.2, 0, 'sine']] },
      bas: { rot: [[0, 0], [1.05, -3], [2.1, 0], [3.15, 3], [4.2, 0]] },
      puro: { rot: [[0, 0], [1.4, -5], [2.8, 2], [4.2, 0]] },
      kasL: { y: [[0, 0], [2.6, 0], [2.8, -6, 'out'], [3.2, 0, 'sine'], [4.2, 0]] } } },
    puff: { dur: 1.2, tracks: { puro: { rot: [[0, 0], [0.3, -10, 'out'], [0.8, -6], [1.2, 0, 'sine']] }, kasR: { y: [[0, 0], [0.3, -5, 'out'], [1.2, 0, 'sine']] } },
      build: [['puff', { part: 'duman', at: 0.45, dur: 0.7, rise: 60, drift: 30, from: 0.4, to: 1.6, peak: 0.8 }]] },
    // spin: a short nod and a puff, eyes on the board
    spin: { dur: 0.9, tracks: { bas: { rot: [[0, 0], [0.18, 2, 'sine'], [0.4, -4, 'out'], [0.7, 1, 'sine'], [0.9, 0, 'sine']], y: [[0, 0], [0.18, -4], [0.4, 6, 'out'], [0.9, 0, 'sine']] },
      govde: { sy: [[0, 1], [0.18, 1.02], [0.4, 0.97, 'out'], [0.9, 1, 'sine']] }, puro: { rot: [[0, 0], [0.4, 8, 'out'], [0.9, 0, 'sine']] } } },
    // anticipation: leans in, eyes wide, brows up, a tense quick rock (held loop)
    anticipate: { dur: 0.6, loop: true, tracks: { bas: { rot: [[0, 3], [0.15, 4.5], [0.3, 3], [0.45, 1.8], [0.6, 3]], y: [[0, 10], [0.3, 12], [0.6, 10]] },
      goz_acik: { alpha: [[0, 1], [0.6, 1]] }, kasL: { y: [[0, -12], [0.3, -15], [0.6, -12]] }, kasR: { y: [[0, -10], [0.3, -13], [0.6, -10]] },
      puro: { rot: [[0, -12], [0.3, -15], [0.6, -12]] } } },
    // small win: the dealer leans in toward the board, brows wiggle twice, cigar tips up, a sly nod
    react_small: { dur: 1.1, tracks: {
      kasL: { y: [[0, 0], [0.15, -14, 'out'], [0.3, -2, 'sine'], [0.45, -14, 'out'], [0.7, 0, 'sine']] }, kasR: { y: [[0, 0], [0.18, -12, 'out'], [0.33, -2, 'sine'], [0.48, -12, 'out'], [0.74, 0, 'sine']] },
      $root: { x: [[0, 0], [0.15, 5, 'sine'], [0.4, -12, 'out'], [0.8, -9, 'sine'], [1.1, 0, 'sine']], y: [[0, 0], [0.15, -6, 'sine'], [0.4, 24, 'out'], [0.8, 16, 'sine'], [1.1, 0, 'sine']],
               rot: [[0, 0], [0.15, 0.8, 'sine'], [0.4, -1.5, 'out'], [0.8, -1, 'sine'], [1.1, 0, 'sine']] },
      bas: { rot: [[0, 0], [0.2, -3, 'sine'], [0.5, 3, 'out'], [0.8, -1, 'sine'], [1.1, 0, 'sine']] }, puro: { rot: [[0, 0], [0.2, -18, 'out'], [0.8, -12], [1.1, 0, 'sine']] } },
      events: [[0.2, 'sfx', 'octo_laugh']] },
    // big win: rise, drop and lean in toward the board, settle; eyes wide, mouth open; the monocle and the visor swing by themselves
    react_big: { dur: 1.8, tracks: {
      $root: { y: [[0, 0], [0.24, -18, 'sine'], [0.52, 120, 'quadOut'], [0.82, 10, 'sine'], [0.96, 40, 'out'], [1.14, 0, 'sine']],
               x: [[0, 0], [0.24, 6, 'sine'], [0.52, -12, 'quadOut'], [1.0, -8, 'sine'], [1.4, 0, 'sine']],
               rot: [[0, 0], [0.24, 1, 'sine'], [0.52, -1.5, 'out'], [1.0, -1.2, 'sine'], [1.4, 0, 'sine']],
               sy: [[0, 1], [0.24, 1.05, 'sine'], [0.52, 0.92, 'out'], [0.8, 1.02, 'sine'], [1.2, 1, 'sine']],
               sx: [[0, 1], [0.24, 0.97, 'sine'], [0.52, 1.06, 'out'], [0.8, 0.99, 'sine'], [1.2, 1, 'sine']] },
      bas: { rot: [[0, 0], [0.24, 3, 'sine'], [0.5, -5, 'out'], [0.9, 4, 'sine'], [1.3, -2, 'sine'], [1.8, 0, 'sine']] },
      goz_acik: { alpha: [[0.2, 0], [0.24, 1, 'out'], [1.5, 1], [1.62, 0, 'lin']] }, agiz_o: { alpha: [[0.36, 0], [0.4, 1, 'out'], [1.4, 1], [1.5, 0, 'lin']] },
      kasL: { y: [[0.2, 0], [0.4, -18, 'out'], [1.4, -14], [1.7, 0, 'sine']] }, kasR: { y: [[0.2, 0], [0.42, -18, 'out'], [1.4, -14], [1.7, 0, 'sine']] },
      puro: { rot: [[0, 0], [0.5, -20, 'out'], [1.2, -14], [1.8, 0, 'sine']] } },
      events: [[0.4, 'sfx', 'octo_gasp']] },
    // sad: clenched mouth, head droops, brows tilt, cigar sags
    sad: { dur: 1.5, tracks: {
      agiz_sikili: { alpha: [[0.1, 0], [0.16, 1, 'out'], [1.3, 1], [1.42, 0, 'lin']] },
      bas: { rot: [[0, 0], [0.4, -5, 'out'], [1.1, -4], [1.5, 0, 'sine']], y: [[0, 0], [0.4, 10, 'out'], [1.1, 8], [1.5, 0, 'sine']] },
      kasL: { rot: [[0, 0], [0.35, 12, 'out'], [1.2, 10], [1.5, 0, 'sine']] }, kasR: { rot: [[0, 0], [0.35, -12, 'out'], [1.2, -10], [1.5, 0, 'sine']] },
      puro: { rot: [[0, 0], [0.4, 16, 'out'], [1.2, 14], [1.5, 0, 'sine']] }, govde: { sy: [[0, 1], [0.4, 0.96, 'out'], [1.2, 0.97], [1.5, 1, 'sine']] } },
      events: [[0.15, 'sfx', 'octo_grumble']] },
    // bonus: two hops, eyes and mouth wide, head shakes with glee
    bonus: { dur: 2, tracks: {
      $root: { y: [[0, 0], [0.2, -10, 'sine'], [0.44, 70, 'quadOut'], [0.66, 0, 'quadIn'], [0.8, -8, 'sine'], [1.02, 56, 'quadOut'], [1.24, 0, 'quadIn'], [1.36, 6, 'out'], [1.48, 0, 'quadIn']],
               sy: [[0, 1], [0.2, 0.92, 'sine'], [0.36, 1.05, 'out'], [0.64, 0.95, 'quadIn'], [0.78, 0.93, 'sine'], [0.94, 1.05, 'out'], [1.22, 0.95, 'quadIn'], [1.4, 1.01, 'out'], [1.6, 1, 'sine']] },
      bas: { rot: [[0, 0], [0.5, 4, 'sine'], [0.7, -4, 'sine'], [0.9, 4, 'sine'], [1.1, -4, 'sine'], [1.4, 2, 'sine'], [2, 0, 'sine']] },
      goz_acik: { alpha: [[0.1, 0], [0.14, 1, 'out'], [1.7, 1], [1.82, 0, 'lin']] }, agiz_o: { alpha: [[0.3, 0], [0.34, 1, 'out'], [1.6, 1], [1.7, 0, 'lin']] },
      kasL: { y: [[0, 0], [0.3, -20, 'out'], [1.6, -16], [1.95, 0, 'sine']] }, kasR: { y: [[0, 0], [0.32, -20, 'out'], [1.6, -16], [1.95, 0, 'sine']] } },
      events: [[0.3, 'sfx', 'octo_gasp']] },
    // multiplier: a wink with the right eye, cigar up, head cocked
    multiplier: { dur: 1.1, tracks: {
      kapakR: { alpha: [[0.18, 0], [0.22, 1, 'out'], [0.62, 1], [0.68, 0, 'lin']] },
      bas: { rot: [[0, 0], [0.2, -2, 'sine'], [0.36, 5, 'out'], [0.8, 3, 'sine'], [1.1, 0, 'sine']] },
      kasL: { y: [[0, 0], [0.3, -16, 'out'], [0.8, -12], [1.1, 0, 'sine']] }, puro: { rot: [[0, 0], [0.3, -22, 'out'], [0.8, -16], [1.1, 0, 'sine']] } } },
  };
  return { name: 'maskot', size: [500, 880], base: [0, 183], fade: 0.14, parts, clips,
    layers: { breath: { period: 3.8, parts: { govde: { sy: 0.05 }, bas: { y: -9, lag: 0.15 } } },
      blink: { every: [2.4, 5.2], dur: 0.16, double: 0.18, parts: { kapakL: { visible: true, alpha: 1 }, kapakR: { visible: true, alpha: 1 } } },
      look: { origin: 'bas', range: 900, speed: 8, wander: true, parts: { bas: { rot: 3 }, kasL: { y: -2 } } } },
    initial: 'idle',
    states: { idle: { fidgets: [{ clip: 'puff', every: [6, 11] }] }, spin: { priority: 1 }, anticipate: { loop: true, priority: 2 }, react_small: { priority: 2 },
      react_big: { priority: 3 }, sad: { priority: 1 }, bonus: { priority: 4 }, multiplier: { priority: 2 } } };
})();

const dir = path.join(OUT, 'semboller');
for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) fs.unlinkSync(path.join(dir, f));
const ALL = Object.assign({}, HARF, { C, G, R, P, W, S });
for (const [id, def] of Object.entries(ALL)) write(path.join(dir, id + '.json'), def);
write(path.join(OUT, 'maskot.json'), M);
console.log('wrote', Object.keys(ALL).length, 'symbols + maskot.json');
