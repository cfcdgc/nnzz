// Generator for BG45 Alligator Distillery symbol + mascot clip definitions.
// Reads art/parcalar.json (written by art/build.py), writes game/assets/semboller/*.json and game/assets/maskot.json.
// Usage: node tools/anim-gen.js
'use strict';
const fs = require('fs'), path = require('path');
const G = path.resolve(__dirname, '..') + '/';
const KIT = G + 'game/sahne/';
const PJ = JSON.parse(fs.readFileSync(G + 'art/parcalar.json', 'utf8'));
const OUT = G + 'game/assets/';
const base = t => t ? path.basename(t).replace(/\.\w+$/, '') : t;
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const clone = o => JSON.parse(JSON.stringify(o));
const ses = (t, ad) => [t, 'fx', 'ses', { ad }];
const fx = (t, name, d) => [t, 'fx', name, d];
const BZ = [0.32, 0, 0.25, 1.35];                                    // overshoot curve

// ---------------------------------------------------------------------------------------------------- symbol helpers
function symParts(id) { return clone(PJ.semboller[id].parts).map(p => { p.tex = base(p.tex); return p; }); }
const aux = (name, tex, x, y, w, h, z, extra) => Object.assign({ name, x, y, size: [w, h], pivot: [0.5, 0.5], z, tex, aux: true, hide: true }, extra || {});
// dust kicked up on landing: the steam puff texture, tinted to swamp mud
const dust = (y, tint) => [aux('dustL', 'puff', -64, y, 60, 58, 0, { tint: tint || '#c9b48f' }), aux('dustR', 'puff', 64, y, 60, 58, 0, { tint: tint || '#c9b48f' })];
const shimmer = (over, y, h, rot) => ({ name: 'shimmer', type: 'shimmer', parent: over, over, x: 0, y, rot: rot || 22, size: [44, h], z: 5 });
const dustPuffs = (at, dur, drift, peak, rise) => [
  ['puff', { part: 'dustL', at, dur, rise: rise || 6, drift: -drift, from: 0.45, to: 1.3, peak }],
  ['puff', { part: 'dustR', at, dur, rise: rise || 6, drift, from: 0.45, to: 1.3, peak }]];
// pop: sucked DOWN out of the grid (squash, slide, fade); each symbol its own numbers
const pop = (sq, down, dur) => ({ dur: dur || 0.3, tracks: { $root: {
  sy: [[0, 1], [0.07, 1 - sq, 'out'], [0.14, 1 - sq * 0.6, 'sine'], [dur || 0.3, 0.62, 'quadIn']],
  sx: [[0, 1], [0.07, 1 + sq * 0.7, 'out'], [0.14, 1 + sq * 0.4, 'sine'], [dur || 0.3, 0.8, 'quadIn']],
  y: [[0.07, 0], [dur || 0.3, down, 'quadIn']],
  alpha: [[0, 1], [0.13, 1], [dur || 0.3, 0, 'lin']] } } });
const dim = c => ({ dur: 0.2, build: [['dim', { dur: 0.2, tint: c || '#3b4a40', scale: 0.95 }]] });
const flip = (a, n, step) => { const k = [[a, 1]]; for (let i = 0; i < n; i++) k.push([r3(a + step * (2 * i + 1)), 0.15], [r3(a + step * (2 * i + 2)), 1]); return k; };

const S = {};
// ---------------------------------------------------------------------------------------------------- letters L1..L5 (10 J Q K A)
function letter(id, extra) {
  const parts = symParts(id), g = parts[0];
  parts.push(...dust(104), shimmer('glyph', -g.size[1] * g.pivot[1] + g.size[1] / 2, g.size[1] * 1.5), aux('spark', 'sparkle', 0, 0, 52, 52, 6, { parent: 'glyph' }));
  const def = { name: id, size: [256, 256], fill: 1, parts, clips: extra(g) };
  def.clips.dim = dim();
  return def;
}
const sparkAt = (def, x, y) => { const p = def.parts.find(q => q.name === 'spark'); p.x = x; p.y = y; };

// L1 "10": stretches tall like a rubber band and snaps back
S.L1 = letter('L1', g => ({
  land: { dur: 0.38, build: [['squashLand', { dur: 0.36, amount: 0.19, rebound: 0.5, stretch: 0.07 }], ...dustPuffs(0.02, 0.32, 18, 0.55)] },
  idle: { dur: 3.6, loop: true, build: [['shimmerSweep', { at: 2.3, dur: 0.8, peak: 0.5 }]] },
  win: { dur: 1.0, tracks: { $root: {
      sy: [[0, 1], [0.2, 0.84, 'sine'], [0.34, 1.22, BZ], [0.62, 1.16, 'sine'], [0.72, 0.9, 'quadIn'], [0.82, 1.04, 'out'], [0.92, 0.99, 'sine'], [0.98, 1, 'sine']],
      sx: [[0, 1], [0.2, 1.12, 'sine'], [0.34, 0.86, BZ], [0.4, 0.96, 'sine'], [0.46, 0.84, 'sine'], [0.52, 0.95, 'sine'], [0.58, 0.85, 'sine'], [0.62, 0.88, 'sine'], [0.72, 1.1, 'quadIn'], [0.82, 0.97, 'out'], [0.92, 1.01, 'sine'], [0.98, 1, 'sine']],
      y: [[0.2, 0], [0.34, -12, 'out'], [0.62, -10, 'sine'], [0.72, 0, 'quadIn']] } },
    build: [['shimmerSweep', { at: 0.3, dur: 0.32, peak: 0.95 }], ['glint', { part: 'spark', at: 0.36, dur: 0.3, scale: 1.2, spin: 60 }]],
    events: [ses(0.2, 'win_low'), fx(0.38, 'kivilcim', { part: 'glyph', x: 0, y: -150, adet: 5 })] },
  pop: pop(0.14, 40),
}));
sparkAt(S.L1, 70, -150);

// L2 "J": two hops, the second higher (a skip)
S.L2 = letter('L2', g => ({
  land: { dur: 0.4, build: [['squashLand', { dur: 0.38, amount: 0.15, rebound: 0.6 }], ...dustPuffs(0.03, 0.3, 14, 0.5)], tracks: { glyph: { y: [[0.1, 0], [0.2, -6, 'out'], [0.32, 0, 'quadIn']] } } },
  idle: { dur: 3.2, loop: true, build: [['shimmerSweep', { at: 1.4, dur: 0.7, peak: 0.45 }], ['glint', { part: 'spark', at: 2.6, dur: 0.34, scale: 0.9, spin: 40 }]] },
  win: { dur: 1.12, build: [['hop', { at: 0, dur: 0.42, height: 12, squash: 0.1, anticip: 0.38, land: 0.26 }], ['hop', { at: 0.42, dur: 0.52, height: 30, squash: 0.16, anticip: 0.2, land: 0.3 }],
      ['settle', { at: 0.94, dur: 0.18, amount: 0.025 }], ['glint', { part: 'spark', at: 0.6, dur: 0.3, scale: 1.25, spin: -70 }], ['shimmerSweep', { at: 0.5, dur: 0.36, dir: -1 }], ...dustPuffs(0.8, 0.28, 16, 0.5)],
    events: [ses(0.16, 'win_low')] },
  pop: pop(0.12, 44, 0.3),
}));
sparkAt(S.L2, 40, -190);

// L3 "Q": jelly wobble (sx / sy trade places), lifted a little
S.L3 = letter('L3', g => ({
  land: { dur: 0.42, build: [['squashLand', { dur: 0.3, amount: 0.17, rebound: 0.4 }], ['jiggle', { at: 0.22, dur: 0.2, amount: 0.04, waves: 2 }], ...dustPuffs(0.02, 0.3, 12, 0.45)] },
  idle: { dur: 3.4, loop: true, build: [['jiggle', { at: 1.9, dur: 0.5, amount: 0.025, waves: 2 }], ['shimmerSweep', { at: 0.6, dur: 0.8, peak: 0.4, dir: -1 }]] },
  win: { dur: 1.22, tracks: { $root: {
      sx: [[0, 1], [0.2, 1.1, 'sine'], [0.3, 0.86, 'out'], [0.42, 1.13, 'sine'], [0.54, 0.9, 'sine'], [0.66, 1.08, 'sine'], [0.78, 0.95, 'sine'], [0.9, 1.03, 'sine'], [1.02, 0.99, 'sine'], [1.14, 1, 'sine']],
      sy: [[0, 1], [0.2, 0.9, 'sine'], [0.3, 1.14, 'out'], [0.42, 0.88, 'sine'], [0.54, 1.1, 'sine'], [0.66, 0.93, 'sine'], [0.78, 1.05, 'sine'], [0.9, 0.98, 'sine'], [1.02, 1.01, 'sine'], [1.14, 1, 'sine']],
      y: [[0.2, 0], [0.34, -10, 'out'], [0.8, -6, 'sine'], [1.04, 0, 'sine']] } },
    build: [['shimmerSweep', { at: 0.28, dur: 0.5, peak: 0.85 }], ['glint', { part: 'spark', at: 0.3, dur: 0.34, scale: 1.1, spin: 90 }]],
    events: [ses(0.2, 'win_low'), fx(0.32, 'kivilcim', { part: 'glyph', x: 60, y: -40, adet: 4 })] },
  pop: pop(0.16, 38, 0.3),
}));
sparkAt(S.L3, 72, -40);

// L4 "K": leaps up, slams down hard (big squash + mud + shudder)
S.L4 = letter('L4', g => ({
  land: { dur: 0.36, build: [['squashLand', { dur: 0.34, amount: 0.21, rebound: 0.35, stretch: 0.04 }], ['shake', { at: 0.04, dur: 0.18, amp: 2, freq: 30 }], ...dustPuffs(0.02, 0.34, 22, 0.7)] },
  idle: { dur: 3.8, loop: true, build: [['shimmerSweep', { at: 3.0, dur: 0.6, peak: 0.5 }], ['bob', { part: 'glyph', ch: 'sy', at: 1.4, dur: 0.5, by: -0.03, up: 0.3 }]] },
  win: { dur: 1.14, tracks: { $root: {
      y: [[0, 0], [0.12, 3, 'sine'], [0.5, -24, 'sine'], [0.6, -26, 'sine'], [0.7, 0, 'quadIn']],
      sy: [[0, 1], [0.12, 0.92, 'sine'], [0.5, 1.1, 'sine'], [0.6, 1.12, 'sine'], [0.7, 1.08, 'quadIn'], [0.78, 0.8, 'sine'], [0.88, 1.05, 'sine'], [0.96, 0.98, 'sine'], [1.06, 1, 'sine']],
      sx: [[0, 1], [0.12, 1.06, 'sine'], [0.5, 0.93, 'sine'], [0.6, 0.92, 'sine'], [0.7, 0.94, 'quadIn'], [0.78, 1.18, 'sine'], [0.88, 0.96, 'sine'], [0.96, 1.015, 'sine'], [1.06, 1, 'sine']] } },
    build: [['shake', { at: 0.75, dur: 0.22, amp: 2.5, freq: 30 }], ...dustPuffs(0.72, 0.36, 26, 0.8, 10), ['shimmerSweep', { at: 0.76, dur: 0.3 }]],
    events: [ses(0.12, 'win_low')] },
  pop: pop(0.18, 36, 0.3),
}));
sparkAt(S.L4, -60, -140);

// L5 "A": breathes in narrow, then bursts wide with a flash at the apex
S.L5 = letter('L5', g => ({
  land: { dur: 0.4, build: [['squashLand', { dur: 0.38, amount: 0.16, rebound: 0.5 }], ['glint', { part: 'spark', at: 0.08, dur: 0.24, scale: 0.7, spin: 40 }]] },
  idle: { dur: 3.0, loop: true, build: [['glint', { part: 'spark', at: 1.1, dur: 0.4, scale: 0.85, spin: 50 }], ['shimmerSweep', { at: 2.0, dur: 0.7, peak: 0.45 }]] },
  win: { dur: 1.06, tracks: { $root: {
      sx: [[0, 1], [0.22, 0.84, 'sine'], [0.4, 1.2, BZ], [0.56, 1.06, 'sine'], [0.7, 1.1, 'sine'], [0.84, 0.98, 'sine'], [0.96, 1, 'sine']],
      sy: [[0, 1], [0.22, 1.06, 'sine'], [0.4, 0.9, BZ], [0.56, 1.04, 'sine'], [0.7, 0.97, 'sine'], [0.84, 1.01, 'sine'], [0.96, 1, 'sine']] },
      glyph: { tint: [[0.36, null], [0.42, '#fff0c8', 'out'], [0.66, null, 'sine']] } },
    build: [['glint', { part: 'spark', at: 0.38, dur: 0.36, scale: 1.45, spin: 80 }], ['shimmerSweep', { at: 0.42, dur: 0.34, peak: 0.9 }]],
    events: [ses(0.22, 'win_low'), fx(0.4, 'kivilcim', { part: 'glyph', x: 0, y: -190, adet: 6 })] },
  pop: pop(0.13, 42, 0.3),
}));
sparkAt(S.L5, 0, -195);

// ---------------------------------------------------------------------------------------------------- H1 moonshine jug + cork
{
  const parts = symParts('H1');                                  // puff (aux), jug (pivot bottom), cork (pivot 0.85)
  parts.push(...dust(108), shimmer('jug', -60, 300, 22), aux('spark', 'sparkle', 56, -40, 46, 46, 6));
  S.H1 = { name: 'H1', size: [256, 256], fill: 1, parts, clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.38, amount: 0.15, rebound: 0.5 }], ...dustPuffs(0.02, 0.32, 16, 0.5)],
      tracks: { cork: { y: [[0.02, 0], [0.1, -8, 'out'], [0.2, 0, 'quadIn']] } }, events: [ses(0, 'land_high')] },
    // the cork wiggles loose a little, a wisp of steam escapes
    idle: { dur: 3.4, loop: true, tracks: { cork: { rot: [[1.2, 0], [1.28, -6], [1.36, 5], [1.44, -3], [1.52, 0]], y: [[1.2, 0], [1.3, -4, 'out'], [1.5, 0, 'quadIn']] } },
      build: [['puff', { part: 'puff', at: 1.36, dur: 0.6, rise: 18, from: 0.4, to: 0.9, peak: 0.5 }], ['shimmerSweep', { at: 2.4, dur: 0.6, peak: 0.45 }]] },
    // pressure builds (the jug shudders and swells) -> the cork pops up spinning on a burst of steam -> drops back and seats
    win: { dur: 1.34, tracks: {
        $root: { sx: [[0, 1], [0.3, 1.08, 'sine'], [0.4, 0.92, 'out'], [0.54, 1.02, 'sine'], [0.98, 1, 'sine'], [1.04, 1.06, 'out'], [1.16, 0.99, 'sine'], [1.26, 1, 'sine']],
                 sy: [[0, 1], [0.3, 0.93, 'sine'], [0.4, 1.1, 'out'], [0.54, 0.99, 'sine'], [0.98, 1, 'sine'], [1.04, 0.93, 'out'], [1.16, 1.01, 'sine'], [1.26, 1, 'sine']] },
        cork: { y: [[0, 0], [0.32, 3, 'sine'], [0.62, -92, [0.2, 0.7, 0.3, 1]], [0.7, -88, 'sine'], [0.98, 0, 'quadIn'], [1.04, -7, 'out'], [1.12, 0, 'quadIn']],
                rot: [[0.34, 0], [0.98, 360, 'sine']], x: [[0.34, 0], [0.62, 8, 'out'], [0.98, 0, 'sine']] } },
      build: [['shake', { at: 0.04, dur: 0.3, amp: 2.2, freq: 32 }], ['puff', { part: 'puff', at: 0.34, dur: 0.7, rise: 36, from: 0.6, to: 1.8, peak: 0.95 }],
        ['glint', { part: 'spark', at: 0.4, dur: 0.32, scale: 1.3, spin: 70 }], ['shimmerSweep', { at: 1.0, dur: 0.3, peak: 0.85 }]],
      events: [ses(0.3, 'win_jug'), fx(0.36, 'buhar', { part: 'cork', x: 0, y: -10, adet: 5 }), fx(0.62, 'kivilcim', { part: 'cork', x: 0, y: 0, adet: 6 })] },
    pop: pop(0.14, 46, 0.3),
    dim: dim(),
  } };
}

// ---------------------------------------------------------------------------------------------------- H2 revenue agent's cap + badge
{
  const parts = symParts('H2');                                  // cap (pivot bottom), badge (centre, on the cap)
  parts.push(...dust(108), shimmer('cap', -40, 300, 24), aux('spark', 'sparkle', -40, -50, 44, 44, 6), aux('spark2', 'sparkle', 50, -30, 36, 36, 6));
  S.H2 = { name: 'H2', size: [256, 256], fill: 1, parts, clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.36, amount: 0.17, rebound: 0.5, stretch: 0.05 }], ...dustPuffs(0.02, 0.32, 20, 0.6)], events: [ses(0, 'land_high')] },
    idle: { dur: 3.0, loop: true, build: [['glint', { part: 'spark', at: 1.0, dur: 0.4, scale: 0.9, spin: 50 }], ['shimmerSweep', { at: 2.0, dur: 0.6, peak: 0.45 }]],
      tracks: { cap: { rot: [[2.4, 0], [2.52, -3, 'sine'], [2.64, 2, 'sine'], [2.78, 0, 'sine']] } } },
    // the cap is tipped (pushed down) -> hops up tilted, the badge spins on it (flip) and flashes -> lands, the badge settles
    win: { dur: 1.3, tracks: {
        cap: { y: [[0, 0], [0.18, 5, 'sine'], [0.44, -30, BZ], [0.62, -26, 'sine'], [0.8, 0, 'quadIn'], [0.88, -6, 'out'], [0.96, 0, 'quadIn']],
               rot: [[0, 0], [0.18, 2, 'sine'], [0.44, -5, 'out'], [0.8, 0, 'quadIn'], [0.9, 1.5, 'sine'], [1.02, 0, 'sine']],
               sy: [[0, 1], [0.18, 0.88, 'sine'], [0.34, 1.08, 'out'], [0.7, 1, 'sine'], [0.8, 0.9, 'out'], [0.92, 1.02, 'sine'], [1.04, 1, 'sine']],
               sx: [[0, 1], [0.18, 1.08, 'sine'], [0.34, 0.95, 'out'], [0.7, 1, 'sine'], [0.8, 1.08, 'out'], [0.92, 0.99, 'sine'], [1.04, 1, 'sine']] },
        badge: { sx: flip(0.26, 3, 0.07), sy: [[0.2, 1], [0.44, 1.35, 'out'], [0.8, 1.15, 'sine'], [1.0, 1, 'sine']], y: [[0.2, 0], [0.44, -16, 'out'], [0.9, 0, 'sine']],
                 tint: [[0.6, null], [0.68, '#fff6d0', 'out'], [0.9, null, 'sine']] } },
      build: [['glint', { part: 'spark', at: 0.5, dur: 0.32, scale: 1.4, spin: 80 }], ['glint', { part: 'spark2', at: 0.7, dur: 0.3, scale: 1.2, spin: -60 }],
        ['shimmerSweep', { at: 0.82, dur: 0.32, peak: 0.9 }], ...dustPuffs(0.8, 0.3, 18, 0.5)],
      events: [ses(0.18, 'win_cap'), fx(0.66, 'kivilcim', { part: 'badge', x: 0, y: 0, adet: 8 })] },
    pop: pop(0.15, 44, 0.3),
    dim: dim(),
  } };
}

// ---------------------------------------------------------------------------------------------------- H3 firefly jar
{
  const parts = symParts('H3');                                  // jar (pivot bottom), lid, fly1/fly2 (aux, inside)
  parts.push(...dust(108), shimmer('jar', -30, 300, 22), aux('glow', 'glow_green', 0, 10, 150, 150, 0.5, { blend: 'add' }));
  const fly = (n, at, dx, up) => ({ [n]: { alpha: [[at, 0], [at + 0.06, 1, 'out'], [at + 0.6, 1], [at + 0.78, 0, 'lin']],
    y: [[at, 0], [at + 0.3, -up, 'out'], [at + 0.5, -up * 0.8, 'sine'], [at + 0.78, -up * 1.1, 'sine']], x: [[at, 0], [at + 0.2, dx * 0.6, 'sine'], [at + 0.45, dx * 0.2, 'sine'], [at + 0.78, dx, 'sine']],
    sx: [[at, 0.6], [at + 0.15, 1.2, 'out'], [at + 0.78, 0.8]], sy: [[at, 0.6], [at + 0.15, 1.2, 'out'], [at + 0.78, 0.8]] } });
  S.H3 = { name: 'H3', size: [256, 256], fill: 1, parts, clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.36, amount: 0.14, rebound: 0.45 }], ...dustPuffs(0.02, 0.3, 14, 0.45)],
      tracks: { lid: { y: [[0.02, 0], [0.1, -7, 'out'], [0.2, 0, 'quadIn']], rot: [[0.02, 0], [0.1, -4], [0.22, 2], [0.32, 0]] } }, events: [ses(0, 'land_high')] },
    // the fireflies glow and dim inside the glass
    idle: { dur: 3.2, loop: true, tracks: { glow: { alpha: [[0, 0], [0.8, 0.55, 'sine'], [1.6, 0.15, 'sine'], [2.4, 0.6, 'sine'], [3.2, 0, 'sine']] },
      fly1: { alpha: [[0.4, 0], [0.6, 0.8], [1.6, 0.8], [1.8, 0]], x: [[0.4, 0], [1.0, 8, 'sine'], [1.8, -4, 'sine']], y: [[0.4, 0], [1.0, -10, 'sine'], [1.8, 2, 'sine']] } } },
    // the lid lifts, the fireflies stream out in a green glow, swirl and the lid drops back
    win: { dur: 1.36, tracks: Object.assign({
        $root: { sy: [[0, 1], [0.18, 0.9, 'sine'], [0.32, 1.07, 'out'], [0.46, 1, 'sine'], [1.06, 1, 'sine'], [1.12, 0.94, 'out'], [1.22, 1.01, 'sine'], [1.3, 1, 'sine']],
                 sx: [[0, 1], [0.18, 1.06, 'sine'], [0.32, 0.96, 'out'], [0.46, 1, 'sine'], [1.06, 1, 'sine'], [1.12, 1.04, 'out'], [1.22, 1, 'sine']] },
        lid: { y: [[0, 0], [0.2, 4, 'sine'], [0.42, -44, BZ], [0.9, -38, 'sine'], [1.08, 0, 'quadIn'], [1.14, -5, 'out'], [1.22, 0, 'quadIn']],
               rot: [[0, 0], [0.2, 2], [0.42, -18, 'out'], [0.9, -14, 'sine'], [1.08, 0, 'quadIn'], [1.18, 2, 'sine'], [1.28, 0, 'sine']], x: [[0.2, 0], [0.42, -12, 'out'], [1.08, 0, 'sine']] },
        glow: { alpha: [[0.3, 0], [0.46, 1, 'out'], [0.9, 0.8, 'sine'], [1.3, 0, 'sine']], sx: [[0.3, 0.7], [0.5, 1.4, 'out'], [1.3, 1]], sy: [[0.3, 0.7], [0.5, 1.4, 'out'], [1.3, 1]] } },
        fly('fly1', 0.42, -52, 110), fly('fly2', 0.5, 50, 96)),
      events: [ses(0.2, 'win_jar'), fx(0.44, 'sinek', { part: 'lid', x: 0, y: 10, adet: 5 }), fx(0.5, 'kivilcim', { part: 'jar', x: 0, y: -100, adet: 6 })] },
    pop: pop(0.14, 44, 0.3),
    dim: dim(),
  } };
}

// ---------------------------------------------------------------------------------------------------- H4 copper coil / still pipe
{
  const parts = symParts('H4');                                  // pipe (pivot bottom), puff (aux, at the spout, pivot 0.2/0.8)
  parts.push(...dust(108), shimmer('pipe', -20, 320, 28), aux('puff2', 'puff', 40, -40, 70, 68, 6), aux('spark', 'sparkle', -60, -60, 44, 44, 6));
  S.H4 = { name: 'H4', size: [256, 256], fill: 1, parts, clips: {
    land: { dur: 0.44, build: [['squashLand', { dur: 0.4, amount: 0.18, rebound: 0.4, stretch: 0.04 }], ['jiggle', { part: 'pipe', at: 0.2, dur: 0.22, amount: 0.025, waves: 2 }], ...dustPuffs(0.02, 0.36, 22, 0.7)],
      events: [ses(0, 'land_high')] },
    // a lazy wisp from the spout, the copper catches the light
    idle: { dur: 3.6, loop: true, build: [['puff', { part: 'puff', at: 0.8, dur: 0.9, rise: 20, drift: 10, from: 0.4, to: 1.0, peak: 0.55 }], ['shimmerSweep', { at: 2.4, dur: 0.7, peak: 0.5 }]] },
    // the coil heats (copper glows, shudders) -> two hard chugs of steam out of the spout -> a last hiss, it cools
    win: { dur: 1.3, tracks: {
        pipe: { tint: [[0, null], [0.3, '#ffcf9a', 'sine'], [0.9, '#ffe2bd', 'sine'], [1.26, null, 'sine']] },
        $root: { sy: [[0, 1], [0.32, 1, 'sine'], [0.4, 0.9, 'out'], [0.5, 1.04, 'sine'], [0.62, 0.92, 'out'], [0.72, 1.03, 'sine'], [0.86, 1, 'sine']],
                 sx: [[0, 1], [0.32, 1, 'sine'], [0.4, 1.08, 'out'], [0.5, 0.98, 'sine'], [0.62, 1.06, 'out'], [0.72, 0.99, 'sine'], [0.86, 1, 'sine']],
                 y: [[0.32, 0], [0.4, 3, 'out'], [0.5, -6, 'sine'], [0.62, 2, 'out'], [0.74, 0, 'sine']] } },
      build: [['shake', { at: 0.02, dur: 0.3, amp: 1.8, freq: 36 }], ['puff', { part: 'puff', at: 0.38, dur: 0.6, rise: 30, drift: 40, from: 0.6, to: 1.9, peak: 0.95 }],
        ['puff', { part: 'puff2', at: 0.6, dur: 0.6, rise: 44, drift: 20, from: 0.5, to: 1.7, peak: 0.8 }], ['glint', { part: 'spark', at: 0.9, dur: 0.3, scale: 1.2, spin: 60 }],
        ['shimmerSweep', { at: 0.94, dur: 0.3, peak: 0.85 }]],
      events: [ses(0.3, 'win_pipe'), fx(0.4, 'buhar', { part: 'puff', x: 20, y: -30, adet: 5 }), fx(0.62, 'buhar', { part: 'puff', x: 20, y: -30, adet: 4 })] },
    pop: pop(0.18, 38, 0.32),
    dim: dim(),
  } };
}

// ---------------------------------------------------------------------------------------------------- H5 corn (mash) + popcorn
{
  const parts = symParts('H5');                                  // corn (pivot bottom), pop1/pop2 (aux)
  parts.push(...dust(108, '#e8cf8a'), shimmer('corn', -40, 320, 22));
  const pp = (n, at, dx, up, spin) => ({ [n]: { alpha: [[at, 0], [at + 0.03, 1, 'out'], [at + 0.5, 1], [at + 0.62, 0, 'lin']],
    y: [[at, 40], [at + 0.26, 40 - up, 'quadOut'], [at + 0.62, 40 - up * 0.3, 'quadIn']], x: [[at, 0], [at + 0.62, dx, 'lin']], rot: [[at, 0], [at + 0.62, spin, 'lin']],
    sx: [[at, 0.4], [at + 0.08, 1.2, 'out'], [at + 0.2, 1]], sy: [[at, 0.4], [at + 0.08, 1.2, 'out'], [at + 0.2, 1]] } });
  S.H5 = { name: 'H5', size: [256, 256], fill: 1, parts, clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.38, amount: 0.16, rebound: 0.55, stretch: 0.05 }], ...dustPuffs(0.02, 0.32, 18, 0.5)], events: [ses(0, 'land_high')] },
    // the husk leaves rustle
    idle: { dur: 3.2, loop: true, build: [['jiggle', { part: 'corn', at: 1.6, dur: 0.5, amount: 0.02, waves: 3 }], ['shimmerSweep', { at: 0.5, dur: 0.7, peak: 0.45 }]] },
    // the cob heats up and jitters -> kernels pop off one after another -> it shakes out the last and settles
    win: { dur: 1.3, tracks: Object.assign({
        corn: { tint: [[0, null], [0.26, '#ffe6a8', 'sine'], [1.1, null, 'sine']] },
        $root: { sy: [[0, 1], [0.24, 0.92, 'sine'], [0.32, 1.08, 'out'], [0.4, 0.96, 'sine'], [0.5, 1.06, 'out'], [0.6, 0.97, 'sine'], [0.7, 1.04, 'out'], [0.84, 1, 'sine']],
                 sx: [[0, 1], [0.24, 1.06, 'sine'], [0.32, 0.95, 'out'], [0.4, 1.03, 'sine'], [0.5, 0.96, 'out'], [0.6, 1.02, 'sine'], [0.7, 0.98, 'out'], [0.84, 1, 'sine']],
                 rot: [[0.84, 0], [0.92, -2.5, 'sine'], [1.0, 2, 'sine'], [1.08, -1, 'sine'], [1.16, 0, 'sine']],
                 y: [[0, 0], [0.24, 4, 'sine'], [0.34, -8, 'out'], [0.52, 0, 'sine']] } },
        pp('pop1', 0.3, -60, 120, -260), pp('pop2', 0.48, 56, 136, 300)),
      build: [['shake', { at: 0.02, dur: 0.26, amp: 1.6, freq: 38 }], ...dustPuffs(0.86, 0.28, 16, 0.4)],
      events: [ses(0.22, 'win_corn'), fx(0.32, 'misir', { part: 'corn', x: 0, y: -160, adet: 3 }), fx(0.5, 'misir', { part: 'corn', x: 0, y: -160, adet: 3 }), fx(0.7, 'misir', { part: 'corn', x: 0, y: -160, adet: 2 })] },
    pop: pop(0.16, 42, 0.3),
    dim: dim(),
  } };
}

// ---------------------------------------------------------------------------------------------------- W wild: still badge, rays behind
{
  const parts = symParts('W');                                   // rays (aux, behind), badge (centre)
  parts.push(shimmer('badge', 0, 300, 24), aux('spark', 'sparkle', -60, -80, 46, 46, 6), aux('spark2', 'sparkle', 64, -60, 38, 38, 6),
    aux('halo', 'glow', 0, 0, 260, 260, 0.2, { blend: 'add', tint: '#ffc76a' }));
  const raysOn = (a, b, top) => ({ alpha: [[a, 0], [a + 0.12, top, 'out'], [b - 0.2, top], [b, 0, 'sine']], rot: [[a, 0], [b, 50, 'lin']], sx: [[a, 0.6], [a + 0.2, 1.15, 'out'], [b, 1.05]], sy: [[a, 0.6], [a + 0.2, 1.15, 'out'], [b, 1.05]] });
  S.W = { name: 'W', size: [256, 256], fill: 1, parts, clips: {
    land: { dur: 0.42, build: [['squashLand', { dur: 0.34, amount: 0.13, rebound: 0.5 }], ['glint', { part: 'spark', at: 0.06, dur: 0.26, scale: 0.9, spin: 50 }]],
      tracks: { halo: { alpha: [[0, 0], [0.08, 0.7, 'out'], [0.4, 0, 'sine']] } }, events: [ses(0, 'land_high')] },
    idle: { dur: 3.0, loop: true, tracks: { halo: { alpha: [[0, 0.1], [1.5, 0.35, 'sine'], [3.0, 0.1, 'sine']] }, badge: { rot: [[0, 0], [1.5, 2, 'sine'], [3.0, 0, 'sine']] } },
      build: [['shimmerSweep', { at: 2.0, dur: 0.6, peak: 0.5 }]] },
    // the badge throbs, rays flicker on behind it
    anticipate: { dur: 0.6, loop: true, tracks: { badge: { sx: [[0, 1.02], [0.3, 1.06, 'sine'], [0.6, 1.02, 'sine']], sy: [[0, 1.02], [0.3, 1.06, 'sine'], [0.6, 1.02, 'sine']] },
      rays: { alpha: [[0, 0.5], [0.3, 0.8, 'sine'], [0.6, 0.5, 'sine']], rot: [[0, 0], [0.6, 8, 'lin']] }, halo: { alpha: [[0, 0.4], [0.3, 0.7, 'sine'], [0.6, 0.4, 'sine']] } },
      build: [['shimmerSweep', { at: 0.05, dur: 0.45, peak: 0.55 }]] },
    // pressed in -> the badge punches out big, rays burst and turn behind it, a ring of light -> it seats with a wobble
    win: { dur: 1.34, tracks: {
        rays: raysOn(0.24, 1.3, 1),
        halo: { alpha: [[0.2, 0], [0.32, 0.9, 'out'], [1.0, 0.5, 'sine'], [1.3, 0, 'sine']] },
        badge: { sx: [[0, 1], [0.2, 0.86, 'sine'], [0.38, 1.24, BZ], [0.6, 1.12, 'sine'], [0.8, 1.16, 'sine'], [0.98, 0.95, 'sine'], [1.12, 1.02, 'sine'], [1.24, 1, 'sine']],
                 sy: [[0, 1], [0.2, 0.86, 'sine'], [0.38, 1.24, BZ], [0.6, 1.12, 'sine'], [0.8, 1.16, 'sine'], [0.98, 0.95, 'sine'], [1.12, 1.02, 'sine'], [1.24, 1, 'sine']],
                 rot: [[0.38, 0], [0.5, -5, 'sine'], [0.64, 4, 'sine'], [0.78, -2, 'sine'], [0.92, 0, 'sine']],
                 tint: [[0.34, null], [0.4, '#fff3c4', 'out'], [0.62, null, 'sine']] } },
      build: [['glint', { part: 'spark', at: 0.4, dur: 0.34, scale: 1.4, spin: 70 }], ['glint', { part: 'spark2', at: 0.72, dur: 0.3, scale: 1.2, spin: -60 }], ['shimmerSweep', { at: 0.8, dur: 0.32, peak: 0.9 }]],
      events: [ses(0.2, 'win_wild'), fx(0.38, 'halka', { part: 'badge', x: 0, y: 0 }), fx(0.4, 'kivilcim', { part: 'badge', x: 0, y: -40, adet: 8 })] },
    pop: pop(0.14, 44, 0.3),
    dim: dim(),
  } };
}

// ---------------------------------------------------------------------------------------------------- S bonus: the steam whistle on its sunburst
{
  const parts = symParts('S');                                   // rays (behind), whistle (pivot bottom), puff (aux, at the mouth)
  parts.push(aux('puff2', 'puff', -10, -100, 80, 78, 6), aux('halo', 'glow', 0, -10, 270, 270, 0.2, { blend: 'add', tint: '#ffd07a' }), ...dust(108, '#d8c9a8'));
  const toot = (a, b, big) => [['puff', { part: 'puff', at: a, dur: b - a, rise: big ? 60 : 30, from: 0.6, to: big ? 2.2 : 1.5, peak: 0.95 }],
    ['puff', { part: 'puff2', at: a + 0.14, dur: b - a, rise: big ? 80 : 40, drift: -20, from: 0.5, to: big ? 2 : 1.3, peak: 0.8 }]];
  S.S = { name: 'S', size: [256, 256], fill: 1, parts, clips: {
    land: { dur: 0.56, build: [['squashLand', { dur: 0.36, amount: 0.13, rebound: 0.45 }], ...toot(0.04, 0.4, false)],
      tracks: { halo: { alpha: [[0, 0], [0.08, 0.8, 'out'], [0.42, 0.2, 'sine']] }, rays: { sx: [[0, 0.8], [0.12, 1.1, 'out'], [0.36, 1, 'sine']], sy: [[0, 0.8], [0.12, 1.1, 'out'], [0.36, 1, 'sine']] } },
      events: [ses(0, 'scatter_land')] },
    // the rays breathe, a wisp from the whistle
    idle: { dur: 3.0, loop: true, tracks: { rays: { sx: [[0, 1], [1.5, 1.05, 'sine'], [3.0, 1, 'sine']], sy: [[0, 1], [1.5, 1.05, 'sine'], [3.0, 1, 'sine']] }, halo: { alpha: [[0, 0.15], [1.5, 0.4, 'sine'], [3.0, 0.15, 'sine']] } },
      build: [['puff', { part: 'puff', at: 1.8, dur: 0.7, rise: 18, from: 0.4, to: 0.9, peak: 0.45 }]] },
    // the whistle trembles, steam leaking, the rays pulse
    anticipate: { dur: 0.6, loop: true, tracks: {
        whistle: { rot: [[0, -1.5], [0.05, 1.5], [0.1, -1.5], [0.15, 1.5], [0.2, -1.5], [0.25, 1.5], [0.3, -1.5], [0.35, 1.5], [0.4, -1.5], [0.45, 1.5], [0.5, -1.5], [0.55, 1.5], [0.6, -1.5]],
                   sy: [[0, 1.02], [0.3, 1.06, 'sine'], [0.6, 1.02, 'sine']] },
        rays: { sx: [[0, 1.05], [0.3, 1.15, 'sine'], [0.6, 1.05, 'sine']], sy: [[0, 1.05], [0.3, 1.15, 'sine'], [0.6, 1.05, 'sine']] },
        halo: { alpha: [[0, 0.5], [0.3, 0.85, 'sine'], [0.6, 0.5, 'sine']] } },
      build: [['puff', { part: 'puff', at: 0.05, dur: 0.5, rise: 20, from: 0.5, to: 1.1, peak: 0.6 }]] },
    // two short toots
    win: { dur: 1.32, tracks: {
        whistle: { sy: [[0, 1], [0.16, 0.88, 'sine'], [0.26, 1.12, 'out'], [0.44, 1, 'sine'], [0.56, 0.9, 'sine'], [0.66, 1.12, 'out'], [0.86, 1, 'sine']],
                   sx: [[0, 1], [0.16, 1.08, 'sine'], [0.26, 0.93, 'out'], [0.44, 1, 'sine'], [0.56, 1.06, 'sine'], [0.66, 0.93, 'out'], [0.86, 1, 'sine']] },
        halo: { alpha: [[0.2, 0], [0.3, 0.9, 'out'], [1.1, 0, 'sine']] },
        $root: { y: [[0, 0], [0.16, 5, 'sine'], [0.28, -8, 'out'], [0.46, 0, 'sine'], [0.58, 3, 'sine'], [0.68, -6, 'out'], [0.86, 0, 'sine']] } },
      build: [...toot(0.26, 0.7, false), ...toot(0.66, 1.15, false)],
      events: [fx(0.28, 'buhar', { part: 'puff', x: 0, y: -10, adet: 3 })] },
    // bonus trigger: the whistle screams - a squeeze, a huge column of steam, the sunburst spins up, a ring of light
    trigger: { dur: 1.4, tracks: {
        whistle: { sy: [[0, 1], [0.2, 0.84, 'sine'], [0.32, 1.2, BZ], [0.9, 1.12, 'sine'], [1.06, 0.94, 'sine'], [1.2, 1.02, 'sine'], [1.32, 1, 'sine']],
                   sx: [[0, 1], [0.2, 1.12, 'sine'], [0.32, 0.9, BZ], [0.9, 0.94, 'sine'], [1.06, 1.05, 'sine'], [1.2, 0.99, 'sine'], [1.32, 1, 'sine']],
                   rot: [[0.32, 0], [0.36, -2], [0.4, 2], [0.44, -2], [0.48, 2], [0.52, -2], [0.56, 2], [0.6, -2], [0.64, 2], [0.68, -1], [0.72, 1], [0.8, 0]] },
        rays: { rot: [[0.24, 0], [1.4, 60, 'out']], sx: [[0.2, 1], [0.34, 1.3, 'out'], [1.2, 1.12, 'sine'], [1.4, 1, 'sine']], sy: [[0.2, 1], [0.34, 1.3, 'out'], [1.2, 1.12, 'sine'], [1.4, 1, 'sine']],
                tint: [[0.3, null], [0.36, '#fff4cc', 'out'], [0.8, null, 'sine']] },
        halo: { alpha: [[0.2, 0], [0.32, 1, 'out'], [1.0, 0.6, 'sine'], [1.4, 0, 'sine']], sx: [[0.2, 0.8], [0.4, 1.4, 'out'], [1.4, 1.2]], sy: [[0.2, 0.8], [0.4, 1.4, 'out'], [1.4, 1.2]] } },
      build: toot(0.3, 1.2, true),
      events: [ses(0.2, 'bonus_trigger'), fx(0.3, 'halka', { part: 'whistle', x: 0, y: -120 }), fx(0.32, 'buhar', { part: 'puff', x: 0, y: -20, adet: 8 }), fx(0.4, 'kivilcim', { part: 'rays', x: 0, y: -80, adet: 12 })] },
    pop: pop(0.12, 40, 0.3),
    dim: dim(),
  } };
}

// ---------------------------------------------------------------------------------------------------- mascot: the bootlegger alligator
function mParts() {
  const P = clone(PJ.maskot.parts);
  for (const p of P) if (p.tex) p.tex = base(p.tex);
  const by = n => P.find(p => p.name === n);
  // eyelids: shown only for a blink / squint (pivot already at the lid's top edge, thin at rest)
  for (const n of ['lidA', 'lidB']) { const p = by(n); delete p.hide; p.visible = false; p.sy = 0.25; }
  // secondary motion (never keyed): hat, tail
  Object.assign(by('hat'), { spring: { stiffness: 140, damping: 8, gain: 0.8, rotGain: 1, max: 10 }, dir: -90, len: 200, arc: [-12, 12] });
  Object.assign(by('tail'), { spring: { stiffness: 60, damping: 5.5, gain: 0.9, rotGain: 0.9, max: 9 }, dir: 20, len: 330, arc: [-14, 14] });
  // the forearms are drawn bent UP from the elbow (hand at shoulder height): they must lie IN FRONT of the sleeves, the elbow end
  // on the cuff, so the whole forearm shows from cuff to hand (behind the sleeve only the hand showed, floating; owner 4 Dec)
  for (const n of ['clawL', 'clawR']) by(n).z = 4.5;
  for (const n of ['clawTip', 'jarSlot']) if (by(n)) by(n).z = 4.6;
  // safe arcs: the arms turn at the shoulder and the elbow only, nothing swings over the face
  const arcs = { head: [-12, 12], jaw: [-16, 2], sleeveL: [-16, 24], clawL: [-26, 12], sleeveR: [-36, 12], clawR: [-28, 16], legL: [-6, 6], legR: [-6, 6] };
  for (const n in arcs) if (by(n)) by(n).arc = arcs[n];
  return P;
}

const C = {};
const K = (...k) => k;
// the only mouth swap: jaw_laugh fades in OVER the jaw (0.04 s), the jaw goes once it is covered; back the other way
const laughA = (a, b) => K([0, 0], [a, 0], [a + 0.04, 1, 'out'], [b, 1], [b + 0.04, 0, 'lin']);
const jawA = (a, b) => K([0, 1], [a + 0.04, 1], [a + 0.06, 0, 'lin'], [b - 0.02, 0], [b, 1, 'lin']);
// rot keys are OFFSETS from the rest angle (kit channel semantics); A() is kept as a readable marker for the arm tracks
const A = (part, ...k) => k;

C.idle = { dur: 4.2, loop: true, clock: 'ambient', layers: { breath: 1, blink: 1, look: 1 }, tracks: {
  torso: { rot: K([0, 0], [1.05, 0.8], [2.1, 0], [3.15, -0.8], [4.2, 0]) },
  head: { rot: K([0, 0], [1.3, 1.6], [2.8, -1.2], [4.2, 0]) },
  sleeveR: { rot: A('sleeveR', [0, 0], [1.6, -3.5], [3.2, 1], [4.2, 0]) },                     // the jar arm swings a little
  clawR: { rot: A('clawR', [0, 0], [1.8, -4], [3.4, 2], [4.2, 0]) },
  sleeveL: { rot: A('sleeveL', [0, 0], [2.0, 1.5], [4.2, 0]) },                                // the valve hand rests on the wheel
  clawL: { rot: A('clawL', [0, 0], [2.1, -2], [4.2, 0]) } } };
// fidgets: peers into the firefly jar / taps the gauge-side wheel and sniffs the air
C.kavanoz = { dur: 1.5, tracks: {
  sleeveR: { rot: A('sleeveR', [0, 0], [0.4, -16, 'sine'], [1.0, -16], [1.5, 0, 'sine']) },
  clawR: { rot: A('clawR', [0, 0], [0.4, -14, 'sine'], [0.6, -10, 'sine'], [0.75, -15, 'sine'], [1.0, -14], [1.5, 0, 'sine']) },
  head: { rot: K([0, 0], [0.45, 6, 'sine'], [1.05, 6], [1.5, 0, 'sine']), x: K([0, 0], [0.45, 10], [1.05, 10], [1.5, 0]) },
  lidA: { visible: K([0, false], [0.5, true], [1.0, false]), sy: K([0, 1], [0.5, 2.2]) }, lidB: { visible: K([0, false], [0.5, true], [1.0, false]), sy: K([0, 1], [0.5, 2.2]) } },
  layers: { blink: 0, look: 0, breath: 1 },
  events: [fx(0.6, 'sinek', { part: 'jarSlot', x: 0, y: -40, adet: 3 })] };
C.sniff = { dur: 1.2, tracks: {
  head: { rot: K([0, 0], [0.3, 4, 'sine'], [0.42, 2.5, 'sine'], [0.54, 4.5, 'sine'], [0.66, 2.5, 'sine'], [0.78, 4, 'sine'], [1.2, 0, 'sine']), x: K([0, 0], [0.3, -8], [0.9, -8], [1.2, 0]) },
  jaw: { rot: K([0, 0], [0.9, 0], [0.98, -5, 'out'], [1.1, 0, 'sine']) } },
  events: [fx(0.5, 'buhar', { part: 'mouth', x: 0, y: 0 })] };

// spin: leans to the still, a nudge on the valve wheel
C.spin = { dur: 0.84, tracks: {
  torso: { rot: K([0, 0], [0.14, 0.8, 'sine'], [0.38, -1.8, 'out'], [0.6, -1.2, 'sine'], [0.84, 0, 'sine']) },
  head: { x: K([0, 0], [0.14, 3], [0.38, -14, 'out'], [0.6, -10, 'sine'], [0.84, 0, 'sine']), rot: K([0, 0], [0.14, 2], [0.38, -4, 'out'], [0.84, 0, 'sine']) },
  sleeveL: { rot: A('sleeveL', [0, 0], [0.14, -3, 'sine'], [0.38, 9, 'out'], [0.6, 6, 'sine'], [0.84, 0, 'sine']) },
  clawL: { rot: A('clawL', [0, 0], [0.38, -10, 'out'], [0.84, 0, 'sine']) } } };

// anticipate (held loop): eyes narrowed, leaning in, the jar clutched, a tense tremble
C.anticipate = { dur: 0.6, loop: true, layers: { blink: 0, look: 0, breath: 0.4 }, tracks: {
  torso: { rot: K([0, -1.4], [0.15, -1.1], [0.3, -1.4], [0.45, -1.1], [0.6, -1.4]) },
  head: { x: K([0, -14], [0.3, -17], [0.6, -14]), rot: K([0, -3.5], [0.1, -3], [0.2, -3.5], [0.3, -3], [0.4, -3.5], [0.5, -3], [0.6, -3.5]) },
  lidA: { visible: K([0, true]), sy: K([0, 2.0], [0.3, 2.3], [0.6, 2.0]) }, lidB: { visible: K([0, true]), sy: K([0, 2.0], [0.3, 2.3], [0.6, 2.0]) },
  sleeveR: { rot: A('sleeveR', [0, 6], [0.3, 7], [0.6, 6]) }, clawR: { rot: A('clawR', [0, -8], [0.3, -10], [0.6, -8]) },
  sleeveL: { rot: A('sleeveL', [0, 5]) }, clawL: { rot: A('clawL', [0, -8], [0.3, -10], [0.6, -8]) } } };

// react_small: a throaty chuckle (jaw_laugh short), shoulders bob, the jar jiggles
C.react_small = { dur: 1.0, tracks: {
  jaw_laugh: { alpha: laughA(0.08, 0.6) }, jaw: { alpha: jawA(0.08, 0.6) },
  head: { rot: K([0, 0], [0.1, -1.5, 'sine'], [0.2, 3, 'out'], [0.3, 0.8, 'sine'], [0.4, 3, 'out'], [0.5, 0.8, 'sine'], [0.6, 2.4, 'sine'], [1.0, 0, 'sine']) },
  torso: { sy: K([0, 1], [0.2, 0.988], [0.3, 1.006], [0.4, 0.988], [0.5, 1.004], [0.7, 1]) },
  sleeveR: { rot: A('sleeveR', [0, 0], [0.2, -6, 'out'], [0.4, -2, 'sine'], [0.6, -5, 'sine'], [1.0, 0, 'sine']) },
  clawR: { rot: A('clawR', [0, 0], [0.2, -6, 'out'], [1.0, 0, 'sine']) } },
  events: [ses(0.08, 'gator_chuckle')] };

// react_big: gather (squat, head down) -> rears up, the firefly jar thrust overhead, head thrown back laughing -> settles apart
C.react_big = { dur: 1.9, tracks: {
  torso: { sy: K([0, 1], [0.3, 0.95, 'sine'], [0.52, 1.03, 'out'], [0.72, 1, 'sine'], [1.1, 0.98, 'out'], [1.28, 1, 'sine']), rot: K([0, 0], [0.3, -1.2, 'sine'], [0.56, 1.8, 'out'], [1.1, -0.6, 'sine'], [1.5, 0, 'sine']) },
  sleeveR: { rot: A('sleeveR', [0, 0], [0.3, 6, 'sine'], [0.56, -30, BZ], [0.9, -26, 'sine'], [1.06, -32, 'sine'], [1.4, 2, 'sine'], [1.6, 0, 'sine']) },
  clawR: { rot: A('clawR', [0, 0], [0.3, 6, 'sine'], [0.58, -22, 'out'], [0.72, -14, 'sine'], [0.86, -24, 'sine'], [1.0, -14, 'sine'], [1.4, 2, 'sine'], [1.6, 0, 'sine']) },
  sleeveL: { rot: A('sleeveL', [0, 0], [0.3, -4, 'sine'], [0.56, 12, 'out'], [1.1, 8, 'sine'], [1.5, 0, 'sine']) },
  clawL: { rot: A('clawL', [0, 0], [0.56, -14, 'out'], [1.1, -10, 'sine'], [1.5, 0, 'sine']) },
  head: { rot: K([0, 0], [0.3, -6, 'sine'], [0.56, 9, 'out'], [0.7, 5, 'sine'], [0.82, 9, 'sine'], [0.94, 5, 'sine'], [1.06, 8, 'sine'], [1.4, -1.5, 'sine'], [1.64, 0, 'sine']), y: K([0, 0], [0.3, 8], [0.56, -6, 'out'], [1.4, 0]) },
  jaw_laugh: { alpha: laughA(0.44, 1.4) }, jaw: { alpha: jawA(0.44, 1.4) } },
  events: [ses(0.46, 'gator_laugh'), fx(0.58, 'sinek', { part: 'jarSlot', x: 0, y: -30, adet: 6 }), fx(0.6, 'kivilcim', { part: 'jarSlot', x: 0, y: -30, adet: 8 })] };

// sad: head droops, a grumbling jaw, the jar arm hangs, he sags
C.sad = { dur: 1.7, layers: { blink: 0.4, look: 0, breath: 1 }, tracks: {
  head: { rot: K([0, 0], [0.4, -8, 'sine'], [1.2, -7], [1.65, 0, 'sine']), y: K([0, 0], [0.4, 8], [1.2, 8], [1.65, 0]) },
  jaw: { rot: K([0, 0], [0.36, 0], [0.44, -5], [0.54, -1], [0.64, -6], [0.74, -1], [0.86, -4], [0.98, -0.5], [1.1, -3], [1.22, 0]) },
  lidA: { visible: K([0, false], [0.3, true], [1.4, false]), sy: K([0, 1], [0.3, 2.4]) }, lidB: { visible: K([0, false], [0.3, true], [1.4, false]), sy: K([0, 1], [0.3, 2.4]) },
  sleeveR: { rot: A('sleeveR', [0, 0], [0.4, 8, 'sine'], [1.2, 7], [1.62, 0, 'sine']) }, clawR: { rot: A('clawR', [0, 0], [0.4, 12, 'sine'], [1.2, 10], [1.62, 0, 'sine']) },
  torso: { sy: K([0, 1], [0.4, 0.975, 'sine'], [1.2, 0.98], [1.6, 1, 'sine']) } },
  events: [ses(0.3, 'gator_growl')] };

// bonus: "ooh!" (head back) -> a shimmy, the jar shaken overhead twice, laughing, fireflies everywhere -> settles
C.bonus = { dur: 2.2, tracks: {
  head: { rot: K([0, 0], [0.12, 9, 'out'], [0.34, 5, 'sine'], [0.5, -3, 'sine'], [0.7, 8, 'out'], [0.86, 4, 'sine'], [1.12, -2, 'sine'], [1.3, 8, 'out'], [1.5, 4, 'sine'], [1.66, 7, 'sine'], [1.9, -1, 'sine'], [2.1, 0, 'sine']) },
  jaw: { rot: K([0, 0], [0.1, -12, 'out'], [0.36, -6, 'sine'], [0.44, 0, 'sine']), alpha: jawA(0.42, 1.8) },
  jaw_laugh: { alpha: laughA(0.42, 1.8) },
  torso: { sy: K([0, 1], [0.36, 0.96, 'sine'], [0.6, 1.03, 'out'], [0.92, 0.98, 'out'], [1.08, 0.96, 'sine'], [1.32, 1.04, 'out'], [1.66, 0.98, 'out'], [1.9, 1, 'sine']),
           rot: K([0, 0], [0.5, 1.4, 'sine'], [0.8, -1.4, 'sine'], [1.1, 1.4, 'sine'], [1.4, -1.4, 'sine'], [1.7, 1, 'sine'], [2.1, 0, 'sine']) },
  sleeveR: { rot: A('sleeveR', [0, 0], [0.14, -6, 'out'], [0.5, -32, 'out'], [1.7, -30], [2.1, 0, 'sine']) },
  clawR: { rot: A('clawR', [0, 0], [0.5, -20, 'out'], [0.68, -6, 'sine'], [0.86, -24, 'sine'], [1.04, -6, 'sine'], [1.22, -24, 'sine'], [1.4, -6, 'sine'], [1.6, -20, 'sine'], [2.1, 0, 'sine']) },
  sleeveL: { rot: A('sleeveL', [0, 0], [0.5, 14, 'out'], [0.8, 6, 'sine'], [1.1, 14, 'sine'], [1.4, 6, 'sine'], [1.7, 12, 'sine'], [2.1, 0, 'sine']) },
  clawL: { rot: A('clawL', [0, 0], [0.5, -16, 'out'], [1.7, -12], [2.1, 0, 'sine']) } },
  events: [ses(0.02, 'gator_hmm'), fx(0.6, 'sinek', { part: 'jarSlot', x: 0, y: -30, adet: 6 }), fx(1.3, 'kivilcim', { part: 'jarSlot', x: 0, y: -30, adet: 10 }), fx(1.4, 'sinek', { part: 'jarSlot', x: 0, y: -30, adet: 4 })] };

// vana: grips the wheel, cranks it a quarter turn (fx "vana" turns the real wheel), a satisfied grunt of the head
C.vana = { dur: 1.0, tracks: {
  sleeveL: { rot: A('sleeveL', [0, 0], [0.16, -5, 'sine'], [0.34, 14, 'out'], [0.56, 10, 'sine'], [1.0, 0, 'sine']) },
  clawL: { rot: A('clawL', [0, 0], [0.16, 6, 'sine'], [0.34, -20, 'out'], [0.56, -14, 'sine'], [1.0, 0, 'sine']) },
  torso: { rot: K([0, 0], [0.16, 0.6, 'sine'], [0.34, -1.6, 'out'], [0.6, -0.8, 'sine'], [1.0, 0, 'sine']), sy: K([0, 1], [0.16, 0.985], [0.34, 1.01, 'out'], [0.6, 1]) },
  head: { rot: K([0, 0], [0.2, -3, 'sine'], [0.4, 2, 'out'], [0.7, -1, 'sine'], [1.0, 0, 'sine']), x: K([0, 0], [0.34, -8, 'out'], [1.0, 0, 'sine']) },
  lidA: { visible: K([0, false], [0.3, true], [0.6, false]), sy: K([0, 1], [0.3, 1.8]) }, lidB: { visible: K([0, false], [0.3, true], [0.6, false]), sy: K([0, 1], [0.3, 1.8]) } },
  layers: { blink: 0, look: 0.3, breath: 1 },
  events: [fx(0.3, 'vana', { tur: 0.25 })] };

// tap: startled snort: head jerks up, mouth open, a little body jolt
C.tap = { dur: 0.8, tracks: {
  head: { rot: K([0, 0], [0.08, 8, 'out'], [0.28, -2.5, 'sine'], [0.48, 1.2, 'sine'], [0.76, 0, 'sine']) },
  jaw: { rot: K([0, 0], [0.08, -12, 'out'], [0.4, -6, 'sine'], [0.7, 0, 'sine']) },
  torso: { sy: K([0, 1], [0.06, 1.025, 'out'], [0.2, 0.985, 'sine'], [0.4, 1, 'sine']) },
  sleeveR: { rot: A('sleeveR', [0, 0], [0.08, -8, 'out'], [0.5, 0, 'sine']) } },
  events: [ses(0.02, 'gator_hmm'), fx(0.1, 'buhar', { part: 'mouth', x: 0, y: 0 })] };

const PIN = ['idle', 'kavanoz', 'sniff', 'spin', 'anticipate', 'react_small', 'react_big', 'sad', 'bonus', 'vana', 'tap'];

function mBuild() {
  const def = {
    name: 'gator', size: PJ.maskot.size, base: PJ.maskot.base, fill: 1, fade: 0.16,
    parts: mParts(), clips: C,
    layers: {
      breath: { period: 3.6, parts: { head: { y: -5, lag: 0.1 }, sleeveL: { y: -2 }, sleeveR: { y: -2, lag: 0.05 } } },
      blink: { every: [2.4, 5.2], dur: 0.17, double: 0.2, parts: { lidA: { visible: true, sy: 3 }, lidB: { visible: true, sy: 3 } } },
      look: { origin: 'head', range: 420, speed: 6, wander: true, parts: { head: { rot: -3 } } } },
    initial: 'idle',
    states: {
      idle: { fidgets: [{ clip: 'kavanoz', every: [6, 10] }, { clip: 'sniff', every: [9, 15] }] },
      spin: {}, anticipate: { loop: true }, react_small: {}, react_big: { priority: 2 }, sad: {},
      bonus: { clip: 'bonus', priority: 3, next: 'idle' }, vana: { priority: 2 }, tap: {} },
  };
  def._pin = pin(def);
  return def;
}

// ---------------------------------------------------------------------------------------------------- foot pin
// The legs are counter-rotated against the torso (they stay upright) and the torso is shifted so the feet stay planted.
function pin(def) {
  require(KIT + 'saat.js'); const SK = require(KIT + 'kukla.js');
  const legL = def.parts.find(p => p.name === 'legL'), legR = def.parts.find(p => p.name === 'legR');
  const footL = [0, legL.size[1] * (1 - legL.pivot[1]) - 20], footR = [0, legR.size[1] * (1 - legR.pivot[1]) - 20];
  for (const name of PIN) {
    const c = def.clips[name], tr = c.tracks.torso && c.tracks.torso.rot;
    if (tr) for (const lg of ['legL', 'legR']) {
      c.tracks[lg] = c.tracks[lg] || {}; c.tracks[lg].rot = tr.map(k => [k[0], r2(-k[1])].concat(k.slice(2)));
    }
  }
  const w = console.warn; console.warn = () => {};
  const mk = d => SK.Kukla.olustur(d, { gorunum: false, elle: true, otomatik: false });
  const foot = k => { const a = k.nokta('legL', footL[0], footL[1]), b = k.nokta('legR', footR[0], footR[1]); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const k = mk(def); k.poz(null, 0); const rest = foot(k);
  const report = {};
  for (const name of PIN) {
    const c = def.clips[name], dur = c.dur, n = Math.max(2, Math.round(dur * 30)), xs = [], ys = [];
    for (let i = 0; i <= n; i++) { const t = dur * i / n; k.poz(name, t); const p = foot(k); xs.push([r3(t), r2(rest.x - p.x)]); ys.push([r3(t), r2(rest.y - p.y)]); }
    if (c.loop) { xs[n][1] = xs[0][1]; ys[n][1] = ys[0][1]; }
    const mx = Math.max(...xs.map(a => Math.abs(a[1]))), my = Math.max(...ys.map(a => Math.abs(a[1])));
    if (mx + my < 0.5) { report[name] = { shift: 0 }; continue; }
    c.tracks.torso = c.tracks.torso || {}; c.tracks.torso.x = xs.map(a => [a[0], a[1], 'lin']); c.tracks.torso.y = ys.map(a => [a[0], a[1], 'lin']);
    c.tracks.torso.x[0].length = 2; c.tracks.torso.y[0].length = 2;
    report[name] = { maxDx: mx, maxDy: my };
  }
  const k2 = mk(clone(def));
  for (const name of PIN) { const dur = def.clips[name].dur; let m = 0;
    for (let i = 0; i <= dur * 120; i++) { k2.poz(name, i / 120); const p = foot(k2); m = Math.max(m, Math.hypot(p.x - rest.x, p.y - rest.y)); }
    report[name].footErr = r2(m); }
  console.warn = w;
  return report;
}

// ---------------------------------------------------------------------------------------------------- write
fs.mkdirSync(OUT + 'semboller', { recursive: true });
for (const f of fs.readdirSync(OUT + 'semboller')) if (f.endsWith('.json') && !S[f.replace('.json', '')]) fs.unlinkSync(OUT + 'semboller/' + f);
for (const id of Object.keys(S)) fs.writeFileSync(OUT + 'semboller/' + id + '.json', JSON.stringify(S[id], null, 1) + '\n');
const def = mBuild();
const rep = def._pin; delete def._pin;
fs.writeFileSync(OUT + 'maskot.json', JSON.stringify(def, null, 1) + '\n');
for (const n in rep) console.log('  pin ' + n.padEnd(12), JSON.stringify(rep[n]));
console.log('symbols:', Object.keys(S).join(' '), '+ maskot (' + Object.keys(def.clips).length + ' clips)');
