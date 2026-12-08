/* anim-uret.js — writes the clip definitions of Chameleon Showcase: game/assets/semboller/<id>.json (one per engine symbol,
   E.SYMBOLS = T J Q K A P S H C W B D) and game/assets/maskot.json (the gentleman-thief chameleon, cut-out parts; the tongue,
   the tail, the pupils and the eyelids are drawn by code in sahne-oyun.js, not here).
   Run: node tools/anim-uret.js   then: node <kits>/sahne/kanit/klip-denetim.js game/assets/semboller/*.json game/assets/maskot.json
   Units: symbol box 200 = one cell. Texture sizes come from game/assets/art/parcalar.json (art/build.py), so a part keeps its
   painted aspect: a glyph is fitted into GL x GL units (88 % of the cell, TASARIM §2).
   Mascot: texture px (the stage shows it at MASKOT_OLCEK). Every limb starts UNDER the costume edge above it (z lower):
   lower body under the torso, upper arm under the shoulder, forearm under the upper arm's end, hand inside the cuff. */
'use strict';
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'game', 'assets');
const PZ = JSON.parse(fs.readFileSync(path.join(OUT, 'art', 'parcalar.json'), 'utf8'));
const r1 = v => Math.round(v * 10) / 10;
const GL = 176;
const dim = key => { const d = PZ[key]; if (!d) throw new Error('no texture ' + key); return d; };
// fit a texture into a w x h box (units), aspect kept
const fit = (key, w, h) => { const [tw, th] = dim(key), s = Math.min(w / tw, h / th); return [r1(tw * s), r1(th * s)]; };
const star = (name, parent, x, y, s, col) => ({ name, parent, x, y, size: [s, s], z: 6, aux: true, hide: true, blend: 'add', ph: { shape: 'star', color: col || '#fff4c4', points: 4, inner: 0.32 } });
const shimmer = (over, w) => ({ name: 'isik', type: 'shimmer', parent: over, over, x: 0, y: -90, rot: 20, size: [w || 52, 300], z: 5 });
const glyph = (key, tex, box) => { const s = fit(key, box || GL, box || GL); return { name: 'g', x: 0, y: 92, size: s, pivot: [0.5, 1], z: 2, tex }; };
const write = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n'); };

// ---------------------------------------------------------------------------------------------------------------------
// letters: one cut-gem glyph each; every letter its own move, timing and sparkle (the gem catches the light)
// ---------------------------------------------------------------------------------------------------------------------
function harf(id, o) {
  const g = glyph('sym/' + id, id);
  return { name: id, size: [200, 200], parts: [g, shimmer('g'), star('y1', 'g', o.y1[0], o.y1[1], 30), star('y2', 'g', o.y2[0], o.y2[1], 22, '#ffffff')], clips: o.clips };
}
const HARF = {
  // 10: a big single hop, light sweeps up the facets, a sparkle on the top right
  T: harf('T', { y1: [58, -150], y2: [-62, -60], clips: {
    land: { dur: 0.38, build: [['squashLand', { dur: 0.34, amount: 0.15, rebound: 0.45 }]] },
    idle: { dur: 3.2, loop: true, build: [['shimmerSweep', { part: 'isik', at: 1.4, dur: 0.5, peak: 0.55 }]], tracks: { g: { sy: [[0, 1], [1.6, 1.015], [3.2, 1]] } } },
    win: { dur: 1.2, build: [['hop', { at: 0, dur: 0.78, height: 28, squash: 0.15, anticip: 0.22, land: 0.24 }], ['shimmerSweep', { part: 'isik', at: 0.24, dur: 0.42 }],
      ['glint', { part: 'y1', at: 0.34, dur: 0.4, scale: 1.4, spin: 80 }], ['settle', { at: 0.82, dur: 0.34, amount: 0.045 }]], events: [[0.3, 'sfx', 'sym_letter']] },
  } }),
  // J: draws itself up tall and leans, then shivers back
  J: harf('J', { y1: [-40, -150], y2: [40, -40], clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.38, amount: 0.12, stretch: 0.07, rebound: 0.55 }]] },
    idle: { dur: 3.6, loop: true, build: [['shimmerSweep', { part: 'isik', at: 2.2, dur: 0.55, peak: 0.5, dir: -1 }]], tracks: { g: { rot: [[0, 0], [1, -1], [2, 1], [3.6, 0]] } } },
    win: { dur: 1.1, tracks: { g: {
      sy: [[0, 1], [0.18, 0.86, 'sine'], [0.42, 1.2, [0.32, 0, 0.25, 1.35]], [0.62, 0.95, 'sine'], [0.8, 1.03, 'sine'], [1.04, 1, 'sine']],
      sx: [[0, 1], [0.18, 1.1, 'sine'], [0.42, 0.87, [0.32, 0, 0.25, 1.35]], [0.62, 1.04, 'sine'], [0.8, 0.99, 'sine'], [1.04, 1, 'sine']],
      rot: [[0, 0], [0.18, -2, 'sine'], [0.42, 3, 'out'], [0.62, -1.5, 'sine'], [0.84, 0.5, 'sine'], [1.04, 0, 'sine']] } },
      build: [['shimmerSweep', { part: 'isik', at: 0.3, dur: 0.4, dir: -1 }], ['glint', { part: 'y1', at: 0.42, dur: 0.38, scale: 1.3, spin: -70 }], ['glint', { part: 'y2', at: 0.55, dur: 0.3 }]],
      events: [[0.4, 'sfx', 'sym_letter']] },
  } }),
  // Q: two quick hops (small, then bigger), sparkle on each landing
  Q: harf('Q', { y1: [56, -60], y2: [-58, -150], clips: {
    land: { dur: 0.36, build: [['squashLand', { dur: 0.32, amount: 0.17, rebound: 0.35 }]] },
    idle: { dur: 4, loop: true, build: [['shimmerSweep', { part: 'isik', at: 0.6, dur: 0.6, peak: 0.45 }]], tracks: { g: { y: [[0, 0], [2, -2], [4, 0]] } } },
    win: { dur: 1.3, build: [['hop', { at: 0, dur: 0.46, height: 12, squash: 0.1, anticip: 0.18, land: 0.2 }], ['hop', { at: 0.46, dur: 0.56, height: 24, squash: 0.14, anticip: 0.12, land: 0.24 }],
      ['glint', { part: 'y2', at: 0.4, dur: 0.3 }], ['glint', { part: 'y1', at: 0.98, dur: 0.32, scale: 1.4 }], ['shimmerSweep', { part: 'isik', at: 0.6, dur: 0.4 }], ['settle', { at: 1.02, dur: 0.26, amount: 0.04 }]],
      events: [[0.42, 'sfx', 'sym_letter']] },
  } }),
  // K: sinks, then wobbles like jelly with a cold flash
  K: harf('K', { y1: [62, -140], y2: [-50, -160], clips: {
    land: { dur: 0.44, build: [['squashLand', { dur: 0.4, amount: 0.13, rebound: 0.6 }]] },
    idle: { dur: 3.4, loop: true, build: [['shimmerSweep', { part: 'isik', at: 1.8, dur: 0.5, peak: 0.5 }]], tracks: { g: { sx: [[0, 1], [1.7, 1.012], [3.4, 1]] } } },
    win: { dur: 1.15, tracks: { g: { sy: [[0, 1], [0.2, 0.93, 'sine'], [0.34, 1.07, 'out'], [0.5, 1, 'sine']], sx: [[0, 1], [0.2, 1.04, 'sine'], [0.34, 0.97, 'out'], [0.5, 1, 'sine']], y: [[0, 0], [0.2, 3, 'sine'], [0.36, -17, 'out'], [0.6, 0, 'quadIn']] } },
      build: [['jiggle', { at: 0.28, dur: 0.78, amount: 0.12, waves: 4 }], ['tintFlash', { at: 0.3, dur: 0.4, color: '#d8ecff' }], ['glint', { part: 'y1', at: 0.32, dur: 0.42, scale: 1.5, spin: 90 }]],
      events: [[0.3, 'sfx', 'sym_letter']] },
  } }),
  // A: pinches thin, springs wide and up, shakes off a sparkle pair
  A: harf('A', { y1: [-56, -160], y2: [60, -160], clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.14, stretch: 0.03, rebound: 0.5 }]] },
    idle: { dur: 3.8, loop: true, build: [['shimmerSweep', { part: 'isik', at: 2.8, dur: 0.6, peak: 0.5, dir: -1 }]], tracks: { g: { sy: [[0, 1], [1.9, 0.99], [3.8, 1]] } } },
    win: { dur: 1.15, tracks: { g: {
      sx: [[0, 1], [0.2, 0.84, 'sine'], [0.45, 1.16, 'out'], [0.65, 0.95, 'sine'], [0.85, 1.02, 'sine'], [1.05, 1, 'sine']],
      sy: [[0, 1], [0.2, 1.08, 'sine'], [0.45, 0.9, 'out'], [0.65, 1.04, 'sine'], [0.85, 0.99, 'sine'], [1.05, 1, 'sine']],
      y: [[0, 0], [0.2, 3, 'sine'], [0.45, -14, 'out'], [0.7, 0, 'quadIn'], [0.82, -3, 'out'], [0.98, 0, 'sine']] } },
      build: [['glint', { part: 'y1', at: 0.45, dur: 0.36, spin: -60 }], ['glint', { part: 'y2', at: 0.5, dur: 0.36, spin: 60 }], ['shimmerSweep', { part: 'isik', at: 0.42, dur: 0.38, dir: -1 }]],
      events: [[0.44, 'sfx', 'sym_letter']] },
  } }),
};

// ---------------------------------------------------------------------------------------------------------------------
// the four jewels: each its own story
// ---------------------------------------------------------------------------------------------------------------------
// P pearl necklace: the strand is pulled tight (narrow), snaps wide like a lasso, the bow bounces, pearls glint one by one
const P = { name: 'P', size: [200, 200], parts: [glyph('sym/P', 'P'), shimmer('g', 60),
  star('y1', 'g', -60, -120, 26, '#ffffff'), star('y2', 'g', 58, -100, 24, '#ffffff'), star('y3', 'g', 0, -150, 30)],
  clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.38, amount: 0.12, rebound: 0.5 }]], tracks: { g: { sx: [[0.05, 1], [0.16, 1.05, 'out'], [0.3, 0.99, 'sine'], [0.42, 1, 'sine']] } } },
    idle: { dur: 3.8, loop: true, build: [['glint', { part: 'y1', at: 0.8, dur: 0.34, scale: 0.9 }], ['glint', { part: 'y2', at: 2.4, dur: 0.34, scale: 0.9 }]], tracks: { g: { sy: [[0, 1], [1.9, 1.012], [3.8, 1]] } } },
    win: { dur: 1.25, tracks: { g: {
      sx: [[0, 1], [0.16, 0.9, 'sine'], [0.34, 1.18, 'out'], [0.5, 0.9, 'sine'], [0.66, 1.1, 'sine'], [0.82, 0.96, 'sine'], [0.98, 1.03, 'sine'], [1.15, 1, 'sine']],
      sy: [[0, 1], [0.34, 0.96, 'out'], [0.66, 1.02, 'sine'], [1.0, 1, 'sine']], rot: [[0, 0], [0.34, -3, 'out'], [0.66, 2, 'sine'], [1.0, 0, 'sine']] } },
      build: [['glint', { part: 'y1', at: 0.42, dur: 0.3 }], ['glint', { part: 'y3', at: 0.52, dur: 0.34, scale: 1.4, spin: 70 }], ['glint', { part: 'y2', at: 0.62, dur: 0.3 }],
        ['shimmerSweep', { part: 'isik', at: 0.4, dur: 0.4 }]],
      events: [[0.4, 'sfx', 'sym_pearl']] },
  } };

// S emerald scarab: the beetle crouches, its shell halves fly open, the wings buzz, it hovers, folds and lands
const SB = fit('sym/S', GL, GL), SK = fit('sym/parca/bocek', 186, 186);
const S = { name: 'S', size: [200, 200], parts: [glyph('sym/S', 'S'), shimmer('g', 56),
  { name: 'bocek', x: 0, y: 92 - SB[1] * 0.5, size: SK, pivot: [0.5, 0.5], z: 1, aux: true, hide: true, tex: 'bocek' },
  { name: 'kabukL', parent: 'bocek', x: -SK[0] * 0.02, y: -SK[1] * 0.12, size: fit('sym/parca/kabukL', 80, 150), pivot: [0.92, 0.12], z: 3, aux: true, hide: true, tex: 'kabukL' },
  { name: 'kabukR', parent: 'bocek', x: SK[0] * 0.02, y: -SK[1] * 0.12, size: fit('sym/parca/kabukR', 80, 150), pivot: [0.08, 0.12], z: 3, aux: true, hide: true, tex: 'kabukR' },
  star('y1', 'g', 50, -140, 28)],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.12, rebound: 0.45 }]], tracks: { g: { rot: [[0.04, 0], [0.14, 1.5, 'out'], [0.26, -1, 'sine'], [0.4, 0, 'sine']] } } },
    idle: { dur: 3.6, loop: true, build: [['shimmerSweep', { part: 'isik', at: 1.1, dur: 0.6, peak: 0.5 }]], tracks: { g: { sx: [[0, 1], [0.3, 1.02], [0.45, 1], [0.6, 1.02], [0.75, 1], [3.6, 1]] } } },
    win: { dur: 1.4, tracks: {
      g: { alpha: [[0, 1], [0.22, 1], [0.3, 0, 'lin'], [1.02, 0], [1.1, 1, 'lin']], y: [[0, 0], [0.14, 6, 'sine'], [0.3, -18, 'out'], [1.02, -18], [1.12, 0, 'quadIn'], [1.2, -3, 'out'], [1.3, 0, 'sine']], sy: [[0, 1], [0.18, 0.9, 'sine'], [0.3, 1, 'out'], [1.1, 1], [1.18, 0.95, 'quadIn'], [1.3, 1, 'sine']] },
      bocek: { alpha: [[0.22, 0], [0.3, 1, 'lin'], [1.02, 1], [1.1, 0, 'lin']], y: [[0.22, 0], [0.32, 7, 'sine'], [0.5, -26, 'out'], [0.8, -20, 'sine'], [1.06, 0, 'quadIn']],
        sx: [[0.3, 1], [0.36, 0.94], [0.42, 1.04], [0.48, 0.95], [0.54, 1.04], [0.6, 0.95], [0.66, 1.04], [0.72, 0.96], [0.78, 1.03], [0.84, 1]] },
      kabukL: { alpha: [[0.22, 0], [0.3, 1, 'lin'], [1.02, 1], [1.1, 0, 'lin']], rot: [[0.28, 0], [0.42, -38, [0.32, 0, 0.25, 1.35]], [0.86, -34, 'sine'], [1.02, 0, 'quadIn']] },
      kabukR: { alpha: [[0.22, 0], [0.3, 1, 'lin'], [1.02, 1], [1.1, 0, 'lin']], rot: [[0.28, 0], [0.42, 38, [0.32, 0, 0.25, 1.35]], [0.86, 34, 'sine'], [1.02, 0, 'quadIn']] } },
      build: [['glint', { part: 'y1', at: 1.1, dur: 0.3 }]],
      events: [[0.34, 'sfx', 'sym_scarab']] },
  } };

// H ruby heart: two heartbeats (squeeze-swell, squeeze-SWELL), the ring at the top flips, the light flashes red-white
const H = { name: 'H', size: [200, 200], parts: [glyph('sym/H_k2', 'H_k2'), shimmer('g', 60),
  { name: 'hale', parent: 'g', x: 0, y: -80, size: [190, 170], z: 1, aux: true, hide: true, blend: 'add', ph: { shape: 'ellipse', color: '#ff6a7a', alpha: 0.6 } },
  star('y1', 'g', -46, -110, 28), star('y2', 'g', 44, -60, 22, '#ffffff')],
  clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.38, amount: 0.14, rebound: 0.55 }]] },
    idle: { dur: 3.4, loop: true, tracks: { g: { sx: [[0, 1], [1.4, 1], [1.52, 1.03, 'out'], [1.66, 1, 'sine'], [1.78, 1.02, 'out'], [1.95, 1, 'sine'], [3.4, 1]], sy: [[0, 1], [1.4, 1], [1.52, 1.03, 'out'], [1.66, 1, 'sine'], [1.78, 1.02, 'out'], [1.95, 1, 'sine'], [3.4, 1]] } } },
    win: { dur: 1.2, tracks: {
      g: { sx: [[0, 1], [0.14, 0.9, 'sine'], [0.26, 1.12, 'out'], [0.38, 0.97, 'sine'], [0.48, 0.92, 'sine'], [0.62, 1.2, [0.32, 0, 0.25, 1.35]], [0.8, 0.97, 'sine'], [0.96, 1.01, 'sine'], [1.15, 1, 'sine']],
           sy: [[0, 1], [0.14, 0.92, 'sine'], [0.26, 1.1, 'out'], [0.38, 0.98, 'sine'], [0.48, 0.92, 'sine'], [0.62, 1.16, [0.32, 0, 0.25, 1.35]], [0.8, 0.98, 'sine'], [0.96, 1.01, 'sine'], [1.15, 1, 'sine']],
           y: [[0, 0], [0.48, 3, 'sine'], [0.62, -12, 'out'], [0.84, 0, 'quadIn']] },
      hale: { alpha: [[0.2, 0], [0.26, 0.7, 'out'], [0.4, 0.1], [0.6, 1, 'out'], [1.0, 0, 'sine']], sx: [[0.2, 0.7], [0.62, 1.25, 'out'], [1.0, 1.1]], sy: [[0.2, 0.7], [0.62, 1.25, 'out'], [1.0, 1.1]] } },
      build: [['glint', { part: 'y1', at: 0.62, dur: 0.36, scale: 1.4, spin: 80 }], ['glint', { part: 'y2', at: 0.7, dur: 0.3 }], ['shimmerSweep', { part: 'isik', at: 0.6, dur: 0.38 }]],
      events: [[0.24, 'sfx', 'sym_heart']] },
  } };

// C crown: the crown is pressed down, jumps and tips like a doffed hat, the ruby flashes, sparkles on the pearl tips
const C = { name: 'C', size: [200, 200], parts: [glyph('sym/C', 'C'), shimmer('g', 64),
  { name: 'yakut', parent: 'g', x: 0, y: -66, size: [70, 70], z: 4, aux: true, hide: true, blend: 'add', ph: { shape: 'ellipse', color: '#ff4a5a', alpha: 0.8 } },
  star('y1', 'g', -62, -140, 26, '#ffffff'), star('y2', 'g', 64, -140, 26, '#ffffff'), star('y3', 'g', 0, -160, 32)],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.1, rebound: 0.4 }]], tracks: { g: { rot: [[0.03, 0], [0.12, -1.5, 'out'], [0.24, 1, 'sine'], [0.38, 0, 'sine']] } } },
    idle: { dur: 3.8, loop: true, build: [['shimmerSweep', { part: 'isik', at: 0.9, dur: 0.6, peak: 0.5 }], ['glint', { part: 'y3', at: 2.6, dur: 0.36, scale: 0.9 }]] },
    win: { dur: 1.3, tracks: {
      g: { y: [[0, 0], [0.14, 3, 'sine'], [0.56, -30, 'sine'], [0.74, -28, 'sine'], [0.9, 0, 'quadIn'], [1.0, -3, 'out'], [1.12, 0, 'sine']],
           x: [[0, 0], [0.56, -3, 'sine'], [0.74, 2, 'sine'], [0.9, 0, 'sine']],
           sy: [[0, 1], [0.14, 0.94, 'sine'], [0.4, 1.03, 'sine'], [0.88, 1, 'sine'], [0.94, 0.9, 'quadIn'], [1.06, 1.02, 'out'], [1.2, 1, 'sine']],
           rot: [[0, 0], [0.3, 2, 'sine'], [0.56, -5, 'out'], [0.74, 4, 'sine'], [0.9, -1.5, 'sine'], [1.1, 0, 'sine']] },
      yakut: { alpha: [[0.3, 0], [0.42, 1, 'out'], [0.7, 0.5], [1.0, 0, 'sine']], sx: [[0.3, 0.6], [0.42, 1.4, 'out'], [1, 1]], sy: [[0.3, 0.6], [0.42, 1.4, 'out'], [1, 1]] } },
      build: [['glint', { part: 'y1', at: 0.44, dur: 0.3 }], ['glint', { part: 'y2', at: 0.52, dur: 0.3 }], ['glint', { part: 'y3', at: 0.6, dur: 0.36, scale: 1.5, spin: 90 }],
        ['shimmerSweep', { part: 'isik', at: 0.4, dur: 0.4 }]],
      events: [[0.4, 'sfx', 'sym_crown']] },
  } };

// ---------------------------------------------------------------------------------------------------------------------
// WILD: the masked chameleon head with the red bow tie (no hat, the same costume as the mascot); its tongue flicks out
// ---------------------------------------------------------------------------------------------------------------------
const WB = fit('sym/W', 186, 186);
const W = { name: 'W', size: [200, 200], parts: [{ name: 'g', x: 0, y: 94, size: WB, pivot: [0.5, 1], z: 2, tex: 'W' }, shimmer('g', 56),
  { name: 'dil', parent: 'g', x: -WB[0] * 0.25, y: -WB[1] * 0.56, size: fit('maskot/dil_uc', 70, 52), pivot: [0.95, 0.5], rot: 180, z: 1, aux: true, hide: true, tex: 'dil_uc' },
  { name: 'hale', x: 0, y: 0, size: [210, 210], z: 0, aux: true, hide: true, blend: 'add', ph: { shape: 'ellipse', color: '#c8ff5a', alpha: 0.55 } },
  star('y1', 'g', 60, -150, 30), star('y2', 'g', -70, -60, 22, '#ffffff')],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.12, rebound: 0.5 }]] },
    idle: { dur: 3, loop: true, build: [['shimmerSweep', { part: 'isik', at: 0.9, dur: 0.5, peak: 0.6 }], ['glint', { part: 'y1', at: 1.6, dur: 0.34, scale: 1 }]],
      tracks: { hale: { alpha: [[0, 0.25], [1.5, 0.5], [3, 0.25]] } } },
    anticipate: { dur: 0.56, loop: true, tracks: { g: { sy: [[0, 1], [0.28, 1.04], [0.56, 1]] }, hale: { alpha: [[0, 0.4], [0.28, 0.8], [0.56, 0.4]] } } },
    // the head ducks, pops up, the tongue flicks out of the grin and snaps back, the head settles with a smug tilt
    win: { dur: 1.2, tracks: {
      g: { rot: [[0, 0], [0.12, 2, 'sine'], [0.24, -5, 'out'], [0.36, 5, 'sine'], [0.48, -4.5, 'sine'], [0.6, 4, 'sine'], [0.72, -2, 'sine'], [0.86, 1, 'sine'], [1.0, 0, 'sine']],
           y: [[0, 0], [0.72, 0], [0.82, 6, 'sine'], [0.94, -2, 'sine'], [1.06, 0, 'sine']] },
      dil: { alpha: [[0.38, 0], [0.42, 1, 'lin'], [0.72, 1], [0.76, 0, 'lin']], x: [[0.38, 18], [0.5, -26, 'out'], [0.62, -22, 'sine'], [0.74, 18, 'quadIn']] },
      hale: { alpha: [[0.2, 0], [0.38, 0.9, 'out'], [1.1, 0, 'sine']], sx: [[0.2, 0.7], [0.4, 1.15, 'out'], [1.1, 1]], sy: [[0.2, 0.7], [0.4, 1.15, 'out'], [1.1, 1]] } },
      build: [['shimmerSweep', { part: 'isik', at: 0.36, dur: 0.38 }], ['glint', { part: 'y1', at: 0.4, dur: 0.36, scale: 1.4, spin: 70 }]],
      events: [[0.42, 'sfx', 'tongue_lick']] },
  } };

// BONUS: the alarm siren: the dome lifts on its base, its light spins (shimmer) and a red halo pulses
const TB = fit('sym/parca/taban', 180, 100), KB = fit('sym/parca/kubbe', 132, 132);
const B = { name: 'B', size: [200, 200], parts: [
  { name: 'taban', x: 0, y: 92, size: TB, pivot: [0.5, 1], z: 3, tex: 'taban' },
  { name: 'kubbe', parent: 'taban', x: 0, y: -TB[1] * 0.62, size: KB, pivot: [0.5, 0.97], z: 2, tex: 'kubbe' },
  { name: 'isik', type: 'shimmer', parent: 'kubbe', over: 'kubbe', x: 0, y: -60, rot: 20, size: [44, 220], z: 4 },
  { name: 'hale', x: 0, y: -20, size: [220, 200], z: 0, aux: true, hide: true, blend: 'add', ph: { shape: 'ellipse', color: '#ff3a30', alpha: 0.6 } },
  star('y1', 'kubbe', 30, -100, 30), star('y2', 'kubbe', -36, -70, 22, '#ffffff')],
  clips: {
    land: { dur: 0.44, tracks: { taban: { sy: [[0, 1], [0.1, 0.88, 'out'], [0.24, 1.03, 'sine'], [0.4, 1, 'sine']] },
      kubbe: { y: [[0, -10], [0.12, 3, 'quadIn'], [0.22, -5, 'out'], [0.34, 0, 'quadIn']], sy: [[0.1, 1], [0.14, 0.9, 'out'], [0.3, 1, 'sine']] },
      hale: { alpha: [[0.05, 0], [0.12, 0.7, 'out'], [0.44, 0, 'sine']] } }, events: [[0.02, 'sfx', 'siren_land']] },
    idle: { dur: 2.4, loop: true, build: [['shimmerSweep', { part: 'isik', at: 0.3, dur: 0.6, peak: 0.6 }]], tracks: { hale: { alpha: [[0, 0.1], [1.2, 0.35], [2.4, 0.1]] } } },
    anticipate: { dur: 0.5, loop: true, build: [['shimmerSweep', { part: 'isik', at: 0, dur: 0.45, peak: 0.8 }]],
      tracks: { kubbe: { y: [[0, 0], [0.12, -6], [0.25, 0], [0.5, 0]] }, hale: { alpha: [[0, 0.3], [0.25, 0.9], [0.5, 0.3]] } } },
    win: { dur: 1.25, tracks: {
      taban: { sy: [[0, 1], [0.16, 0.9, 'sine'], [0.32, 1.04, 'out'], [0.5, 1, 'sine']] },
      kubbe: { y: [[0, 0], [0.16, 4, 'sine'], [0.38, -34, [0.32, 0, 0.25, 1.35]], [0.7, -26, 'sine'], [0.94, 0, 'quadIn'], [1.04, -4, 'out'], [1.16, 0, 'sine']],
               sx: [[0, 1], [0.16, 1.08, 'sine'], [0.38, 0.94, 'out'], [0.7, 1, 'sine'], [0.96, 1.06, 'quadIn'], [1.1, 1, 'sine']],
               sy: [[0, 1], [0.16, 0.9, 'sine'], [0.38, 1.1, 'out'], [0.7, 1, 'sine'], [0.96, 0.92, 'quadIn'], [1.1, 1, 'sine']] },
      hale: { alpha: [[0.2, 0], [0.32, 1, 'out'], [0.5, 0.4], [0.64, 1, 'out'], [0.8, 0.4], [1.2, 0, 'sine']], sx: [[0.2, 0.8], [0.4, 1.2, 'out'], [1.2, 1]], sy: [[0.2, 0.8], [0.4, 1.2, 'out'], [1.2, 1]] } },
      build: [['shimmerSweep', { part: 'isik', at: 0.3, dur: 0.3 }], ['shimmerSweep', { part: 'isik', at: 0.62, dur: 0.3 }], ['glint', { part: 'y1', at: 0.4, dur: 0.34, scale: 1.4 }]],
      events: [[0.36, 'sfx', 'alarm_wail']] },
  } };

// DIAMOND: the gem with a price tag; the stage pins the painted value into the tag (slot 'deger')
const DB = fit('sym/D', 168, 140), EB = fit('sym/parca/etiket', 120, 85);
const D = { name: 'D', size: [200, 200], parts: [
  { name: 'g', x: 0, y: 40, size: DB, pivot: [0.5, 1], z: 2, tex: 'D' }, shimmer('g', 54),
  { name: 'etiket', parent: 'g', x: 20, y: 6, size: EB, pivot: [0.2, 0.25], z: 3, tex: 'etiket', arc: [-12, 12], spring: { stiffness: 110, damping: 6, gain: 1.2, max: 12 }, dir: 60, len: 110 },
  { name: 'deger', parent: 'etiket', slot: true, x: EB[0] * 0.12, y: EB[1] * 0.27, z: 4 },
  { name: 'hale', parent: 'g', x: 0, y: -DB[1] * 0.5, size: [200, 170], z: 1, aux: true, hide: true, blend: 'add', ph: { shape: 'ellipse', color: '#9ff4ff', alpha: 0.6 } },
  star('y1', 'g', 46, -110, 30), star('y2', 'g', -50, -84, 22, '#ffffff')],
  clips: {
    land: { dur: 0.4, build: [['squashLand', { dur: 0.36, amount: 0.12, rebound: 0.5 }]], tracks: { hale: { alpha: [[0.04, 0], [0.12, 0.6, 'out'], [0.4, 0, 'sine']] } }, events: [[0.02, 'sfx', 'diamond_land']] },
    idle: { dur: 2.8, loop: true, build: [['glint', { part: 'y1', at: 0.7, dur: 0.34, scale: 1 }], ['shimmerSweep', { part: 'isik', at: 1.6, dur: 0.5, peak: 0.6 }]] },
    anticipate: { dur: 0.5, loop: true, tracks: { hale: { alpha: [[0, 0.3], [0.25, 0.8], [0.5, 0.3]] }, g: { sy: [[0, 1], [0.25, 1.03], [0.5, 1]] } } },
    win: { dur: 1.2, tracks: {
      g: { y: [[0, 0], [0.12, 2, 'sine'], [0.4, -10, 'sine'], [0.8, -10, 'sine'], [1.0, 0, 'sine']],
           sx: [[0, 1], [0.12, 1.04, 'sine'], [0.3, 0.2, 'sine'], [0.48, 1.06, 'sine'], [0.64, 0.3, 'sine'], [0.82, 1.03, 'sine'], [1.0, 1, 'sine']] },
      hale: { alpha: [[0.2, 0], [0.38, 1, 'out'], [1.1, 0, 'sine']], sx: [[0.2, 0.7], [0.4, 1.2, 'out'], [1.1, 1]], sy: [[0.2, 0.7], [0.4, 1.2, 'out'], [1.1, 1]] } },
      build: [['glint', { part: 'y1', at: 0.4, dur: 0.36, scale: 1.5, spin: 90 }], ['glint', { part: 'y2', at: 0.5, dur: 0.3 }], ['shimmerSweep', { part: 'isik', at: 0.38, dur: 0.38 }]],
      events: [[0.38, 'sfx', 'diamond_lock']] },
    // a locked diamond in the Smash Round: a short bright pulse when the alarm rises
    titre: { dur: 0.5, tracks: { g: { sx: [[0, 1], [0.1, 1.08, 'out'], [0.22, 0.97, 'sine'], [0.34, 1.02, 'sine'], [0.5, 1, 'sine']], sy: [[0, 1], [0.1, 1.08, 'out'], [0.22, 0.97, 'sine'], [0.34, 1.02, 'sine'], [0.5, 1, 'sine']], y: [[0, 0], [0.1, -4, 'out'], [0.3, 0, 'sine']] },
      hale: { alpha: [[0, 0], [0.1, 0.9, 'out'], [0.5, 0, 'sine']] } } },
  } };

// ---------------------------------------------------------------------------------------------------------------------
// the mascot. Texture px, origin = the torso's centre. Joints measured on the cut textures (art/build.py; tools note in
// SEF-NOTLARI.md). Bodies: alt (lower body) z1 < govde (torso) z5 < kafa (head) z7. Arms: L = the screen-left arm (towards
// the board, it carries the hammer), R = the screen-right arm (raised, waving). Each arm: kolUst z4 (under the shoulder)
// > kolAlt z3 (under the upper arm's end) > hand z2 (inside the cuff). Arms are drawn at KOL of the painted size.
// ---------------------------------------------------------------------------------------------------------------------
const M = (() => {
  const KOL = 0.62, EL = 0.66;
  const tx = k => dim('maskot/' + k);
  const pv = (k, px, py) => [r1(px / tx(k)[0]), r1(py / tx(k)[1]) ].map(v => Math.round(v * 1000) / 1000);
  const pvx = (k, px, py) => [Math.round(px / tx(k)[0] * 1000) / 1000, Math.round(py / tx(k)[1] * 1000) / 1000];
  const sc = (k, s) => tx(k).map(v => r1(v * s));
  // torso: pivot at the waist (217, 370 of 440 x 389); the centre of the texture is the origin
  const gP = [217, 370], gC = [220, 194.5];
  const g = (px, py) => [r1(px - gP[0]), r1(py - gP[1])];               // a torso pixel relative to the torso pivot
  // upper arm: shoulder cap (125, 44), elbow end (95, 400); forearm: elbow cap (96, 40), cuff mouth (81, 405)
  const ust = (px, py) => [r1((px - 125) * KOL), r1((py - 44) * KOL)], alt = (px, py) => [r1((px - 96) * KOL), r1((py - 40) * KOL)];
  const kol = (yan, sh, rU, rA) => [
    { name: 'kolUst' + yan, parent: 'govde', x: sh[0], y: sh[1], rot: rU, size: sc('kol_ust', KOL), pivot: pvx('kol_ust', 125, 44), z: 4, tex: 'kol_ust', arc: [-200, 200] },
    { name: 'kolAlt' + yan, parent: 'kolUst' + yan, x: ust(95, 392)[0], y: ust(95, 392)[1], rot: rA, size: sc('kol_alt', KOL), pivot: pvx('kol_alt', 96, 40), z: 3, tex: 'kol_alt', arc: [-200, 200] },
  ];
  const bilek = alt(81, 395);                                           // the wrist inside the cuff
  const parts = [
    // lower body (standing); its flat waist sits 14 px under the torso's flat bottom edge
    { name: 'alt', x: -3, y: 176, size: tx('alt'), pivot: pvx('alt', 185, 10), z: 1, tex: 'alt' },
    { name: 'govde', x: gP[0] - gC[0], y: gP[1] - gC[1], size: tx('govde'), pivot: pvx('govde', 217, 370), z: 5, tex: 'govde' },
    // the head: a carrier slot at the chin (215, 400 of both head textures: the two heads share their pixel grid), the closed
    // and the open-mouth head under it (one is hidden), the eye sockets (the stage draws pupils and lids into them) and the mouth
    { name: 'kafa', parent: 'govde', slot: true, x: g(220, 40)[0], y: g(220, 40)[1], z: 7, arc: [-14, 14] },
    { name: 'bas', parent: 'kafa', x: 0, y: 0, size: tx('bas'), pivot: pvx('bas', 215, 400), z: 7, tex: 'bas' },
    { name: 'basA', parent: 'kafa', x: 0, y: 0, size: tx('bas_acik'), pivot: pvx('bas_acik', 215, 400), z: 7.1, hide: true, tex: 'bas_acik' },
    { name: 'gozR', parent: 'kafa', slot: true, x: 249 - 215, y: 230 - 400, z: 8 },
    { name: 'gozL', parent: 'kafa', slot: true, x: 50 - 215, y: 264 - 400, z: 8 },
    { name: 'agiz', parent: 'kafa', slot: true, x: 168 - 215, y: 352 - 400, z: 7.05 },
    ...kol('L', g(70, 128), 16, -26),
    { name: 'elL', parent: 'kolAltL', x: bilek[0], y: bilek[1], rot: 180, size: sc('el_yumruk', EL), pivot: pvx('el_yumruk', 130, 350), z: 2, tex: 'el_yumruk', arc: [-260, 260] },
    { name: 'cekic', parent: 'elL', x: r1((140 - 130) * EL), y: r1((170 - 350) * EL), rot: -90, size: sc('cekic', EL * 1.1), pivot: pvx('cekic', 150, 140), z: 2.5, hide: true, tex: 'cekic' },
    ...kol('R', g(368, 128), -58, 246),
    { name: 'elR', parent: 'kolAltR', x: bilek[0], y: bilek[1], rot: 180, size: sc('el_acik', EL), pivot: pvx('el_acik', 194, 385), z: 2, tex: 'el_acik', arc: [-260, 260] },
  ];
  const hp = { idle: 0 };
  const clips = {
    // idle: weight shifts from foot to foot, the raised hand waves lazily, the head bobs
    idle: { dur: 4.4, loop: true, tracks: {
      govde: { rot: [[0, 0], [1.1, -1.4, 'sine'], [2.2, 0, 'sine'], [3.3, 1.2, 'sine'], [4.4, 0, 'sine']] },
      kafa: { rot: [[0, 0], [1.1, -3, 'sine'], [2.2, 1, 'sine'], [3.3, 3, 'sine'], [4.4, 0, 'sine']] },
      kolAltR: { rot: [[0, 0], [0.5, 8, 'sine'], [1, -4, 'sine'], [1.5, 6, 'sine'], [2, 0, 'sine'], [4.4, 0]] },
      elR: { rot: [[0, 0], [0.5, 10, 'sine'], [1, -8, 'sine'], [1.5, 8, 'sine'], [2, 0, 'sine'], [4.4, 0]] },
      kolUstL: { rot: [[0, 0], [2.2, 3, 'sine'], [4.4, 0, 'sine']] } } },
    // spin: leans to the case, the fingers drum (finger_tap)
    spin: { dur: 0.9, tracks: {
      govde: { rot: [[0, 0], [0.2, 1, 'sine'], [0.42, -4, 'out'], [0.9, 0, 'sine']] },
      kafa: { rot: [[0, 0], [0.42, -5, 'out'], [0.9, 0, 'sine']], y: [[0, 0], [0.42, 6, 'out'], [0.9, 0, 'sine']] },
      elR: { rot: [[0, 0], [0.12, -14, 'out'], [0.24, 4, 'sine'], [0.36, -12, 'out'], [0.5, 4, 'sine'], [0.62, 0, 'sine']] } },
      events: [[0.12, 'sfx', 'finger_tap'], [0.36, 'sfx', 'finger_tap']] },
    // anticipation: leans in, held breath, the raised hand clenched over the head (held loop)
    anticipate: { dur: 0.6, loop: true, tracks: {
      govde: { rot: [[0, -4], [0.3, -5], [0.6, -4]] }, kafa: { rot: [[0, -6], [0.15, -7.5], [0.3, -6], [0.45, -4.5], [0.6, -6]], y: [[0, 8], [0.3, 10], [0.6, 8]] },
      kolAltR: { rot: [[0, -14], [0.3, -18], [0.6, -14]] }, elR: { rot: [[0, -10], [0.3, -14], [0.6, -10]] } } },
    // lick: the head darts towards the board with the mouth open (the stage draws the tongue from the mouth slot)
    lick: { dur: 0.9, tracks: {
      bas: { alpha: [[0.06, 1], [0.1, 0, 'lin'], [0.78, 0], [0.82, 1, 'lin']] }, basA: { alpha: [[0.06, 0], [0.1, 1, 'lin'], [0.78, 1], [0.82, 0, 'lin']] },
      kafa: { rot: [[0, 0], [0.12, 3, 'sine'], [0.3, -8, 'out'], [0.66, -7, 'sine'], [0.9, 0, 'sine']], x: [[0, 0], [0.3, -14, 'out'], [0.66, -12, 'sine'], [0.9, 0, 'sine']] },
      govde: { rot: [[0, 0], [0.3, -3, 'out'], [0.7, -2.5, 'sine'], [0.9, 0, 'sine']] } } },
    // small win: a sly snicker, the shoulders shake, a quick wave
    react_small: { dur: 1.1, tracks: {
      bas: { alpha: [[0.12, 1], [0.16, 0, 'lin'], [0.8, 0], [0.84, 1, 'lin']] }, basA: { alpha: [[0.12, 0], [0.16, 1, 'lin'], [0.8, 1], [0.84, 0, 'lin']] },
      govde: { sy: [[0, 1], [0.2, 1.02, 'sine'], [0.3, 0.99, 'sine'], [0.4, 1.02, 'sine'], [0.5, 0.99, 'sine'], [0.62, 1, 'sine']] },
      kafa: { rot: [[0, 0], [0.2, 4, 'sine'], [0.5, -3, 'sine'], [0.8, 2, 'sine'], [1.1, 0, 'sine']] },
      kolAltR: { rot: [[0, 0], [0.2, 16, 'sine'], [0.4, -8, 'sine'], [0.6, 14, 'sine'], [0.8, -4, 'sine'], [1.1, 0, 'sine']] },
      elR: { rot: [[0, 0], [0.2, 12, 'sine'], [0.4, -12, 'sine'], [0.6, 12, 'sine'], [0.8, -6, 'sine'], [1.1, 0, 'sine']] } },
      events: [[0.14, 'sfx', 'chameleon_snicker']] },
    // big win: crouch, jump with both arms up, land, settle; mouth open
    react_big: { dur: 1.8, tracks: {
      $root: { y: [[0, 0], [0.22, 20, 'sine'], [0.5, -110, 'quadOut'], [0.8, 0, 'quadIn'], [0.92, 14, 'out'], [1.1, 0, 'sine']],
               sy: [[0, 1], [0.22, 0.92, 'sine'], [0.42, 1.06, 'out'], [0.78, 1, 'sine'], [0.86, 0.94, 'quadIn'], [1.02, 1.02, 'out'], [1.2, 1, 'sine']],
               sx: [[0, 1], [0.22, 1.05, 'sine'], [0.42, 0.96, 'out'], [0.78, 1, 'sine'], [0.86, 1.04, 'quadIn'], [1.02, 0.99, 'out'], [1.2, 1, 'sine']] },
      bas: { alpha: [[0.2, 1], [0.24, 0, 'lin'], [1.4, 0], [1.44, 1, 'lin']] }, basA: { alpha: [[0.2, 0], [0.24, 1, 'lin'], [1.4, 1], [1.44, 0, 'lin']] },
      kafa: { rot: [[0, 0], [0.3, 4, 'sine'], [0.6, -6, 'out'], [1, 3, 'sine'], [1.4, -1, 'sine'], [1.8, 0, 'sine']] },
      kolUstR: { rot: [[0, 0], [0.4, -40, 'sine'], [1.2, -34, 'sine'], [1.7, 0, 'sine']] }, kolAltR: { rot: [[0, 0], [0.4, 30, 'sine'], [0.7, 10, 'sine'], [1, 26, 'sine'], [1.7, 0, 'sine']] },
      kolUstL: { rot: [[0, 0], [0.4, 60, 'sine'], [1.2, 54, 'sine'], [1.7, 0, 'sine']] }, kolAltL: { rot: [[0, 0], [0.4, 110, 'sine'], [1.2, 100, 'sine'], [1.7, 0, 'sine']] } },
      events: [[0.24, 'sfx', 'chameleon_gasp']] },
    // sad: shoulders drop, the head hangs, the raised arm comes down
    sad: { dur: 1.5, tracks: {
      kafa: { rot: [[0, 0], [0.4, 8, 'out'], [1.1, 7], [1.5, 0, 'sine']], y: [[0, 0], [0.4, 12, 'out'], [1.1, 10], [1.5, 0, 'sine']] },
      govde: { sy: [[0, 1], [0.4, 0.96, 'out'], [1.2, 0.97], [1.5, 1, 'sine']] },
      kolUstR: { rot: [[0, 0], [0.4, 26, 'out'], [1.2, 24], [1.5, 0, 'sine']] }, kolAltR: { rot: [[0, 0], [0.4, -70, 'out'], [1.2, -66], [1.5, 0, 'sine']] } },
      events: [[0.15, 'sfx', 'chameleon_grumble']] },
    // bonus: two hops, both arms up, mouth open
    bonus: { dur: 2, tracks: {
      $root: { y: [[0, 0], [0.2, 12, 'sine'], [0.44, -80, 'quadOut'], [0.66, 0, 'quadIn'], [0.8, 10, 'sine'], [1.02, -64, 'quadOut'], [1.24, 0, 'quadIn'], [1.36, 6, 'out'], [1.48, 0, 'quadIn']],
               sy: [[0, 1], [0.2, 0.93, 'sine'], [0.36, 1.05, 'out'], [0.64, 0.95, 'quadIn'], [0.78, 0.94, 'sine'], [0.94, 1.05, 'out'], [1.22, 0.95, 'quadIn'], [1.4, 1.01, 'out'], [1.6, 1, 'sine']] },
      bas: { alpha: [[0.1, 1], [0.14, 0, 'lin'], [1.7, 0], [1.74, 1, 'lin']] }, basA: { alpha: [[0.1, 0], [0.14, 1, 'lin'], [1.7, 1], [1.74, 0, 'lin']] },
      kafa: { rot: [[0, 0], [0.5, 5, 'sine'], [0.7, -5, 'sine'], [0.9, 5, 'sine'], [1.1, -5, 'sine'], [1.4, 2, 'sine'], [2, 0, 'sine']] },
      kolUstL: { rot: [[0, 0], [0.4, 70, 'sine'], [1.6, 64, 'sine'], [2, 0, 'sine']] }, kolAltL: { rot: [[0, 0], [0.4, 120, 'sine'], [1.6, 112, 'sine'], [2, 0, 'sine']] },
      kolAltR: { rot: [[0, 0], [0.3, 20, 'sine'], [0.6, -10, 'sine'], [0.9, 20, 'sine'], [1.2, -10, 'sine'], [1.6, 0, 'sine']] } },
      events: [[0.3, 'sfx', 'chameleon_gasp']] },
    // smash: the hammer appears in the left fist, the arm winds up behind the head, strikes the glass (fx 'vur' at 0.62 s), recoils
    smash: { dur: 1.5, tracks: {
      cekic: { alpha: [[0.02, 0], [0.08, 1, 'lin'], [1.36, 1], [1.44, 0, 'lin']] },
      kolUstL: { rot: [[0, 0], [0.38, 150, 'sine'], [0.44, 158, 'sine'], [0.66, 74, 'sine'], [0.82, 80, 'out'], [1.3, 64, 'sine'], [1.5, 0, 'sine']] },
      kolAltL: { rot: [[0, 0], [0.38, 40, 'sine'], [0.44, 46, 'sine'], [0.66, 36, 'sine'], [0.82, 40, 'out'], [1.3, 34, 'sine'], [1.5, 0, 'sine']] },
      govde: { rot: [[0, 0], [0.38, 4, 'sine'], [0.44, 5, 'sine'], [0.66, -7, 'sine'], [0.82, -5, 'out'], [1.5, 0, 'sine']] },
      kafa: { rot: [[0, 0], [0.44, 4, 'sine'], [0.66, -6, 'sine'], [1, -3, 'sine'], [1.5, 0, 'sine']] },
      bas: { alpha: [[0.56, 1], [0.6, 0, 'lin'], [1.1, 0], [1.14, 1, 'lin']] }, basA: { alpha: [[0.56, 0], [0.6, 1, 'lin'], [1.1, 1], [1.14, 0, 'lin']] } },
      events: [[0.66, 'fx', 'vur', { part: 'cekic' }]] },
    // alarm: flinches (squash, head shakes), then grins
    alarm: { dur: 0.9, tracks: {
      $root: { sy: [[0, 1], [0.1, 0.94, 'out'], [0.3, 1.02, 'sine'], [0.5, 1, 'sine']] },
      kafa: { rot: [[0, 0], [0.1, -4, 'out'], [0.2, 4, 'sine'], [0.3, -3, 'sine'], [0.4, 2, 'sine'], [0.6, 0, 'sine']] },
      kolUstR: { rot: [[0, 0], [0.12, -12, 'out'], [0.6, -8, 'sine'], [0.9, 0, 'sine']] } } },
  };
  return { name: 'maskot', size: [900, 1300], base: [0, 554], fade: 0.14, parts, clips,
    layers: { breath: { period: 3.8, parts: { govde: { sy: 0.018 }, kafa: { y: -5, lag: 0.15 } } },
      look: { origin: 'kafa', range: 900, speed: 8, wander: true, parts: { kafa: { rot: 4 } } } },
    initial: 'idle',
    states: { idle: { fidgets: [{ clip: 'react_small', every: [9, 15] }] }, spin: { priority: 1 }, anticipate: { loop: true, priority: 2 }, lick: { priority: 3 },
      react_small: { priority: 2 }, react_big: { priority: 3 }, sad: { priority: 1 }, bonus: { priority: 4 }, smash: { priority: 5 }, alarm: { priority: 2 } } };
})();

if (require.main === module) {
  const dir = path.join(OUT, 'semboller');
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) fs.unlinkSync(path.join(dir, f));
  const ALL = Object.assign({}, HARF, { P, S, H, C, W, B, D });
  for (const [id, def] of Object.entries(ALL)) write(path.join(dir, id + '.json'), def);
  write(path.join(OUT, 'maskot.json'), M);
  console.log('wrote', Object.keys(ALL).length, 'symbols + maskot.json');
}
module.exports = { M };
