/* Scene actors that are not symbols and not the hut:
     havan.json  the flying mortar (WILD in flight). The scene swaps the W symbol for this puppet after W.launch (both are lifted
                 26 units), slides it along the row (55 ms per cell) and plays `burst` where it leaves the board. Authored flying
                 RIGHT; for a flight to the left set view.scale.x = -1 (the mortar is symmetric, the tail follows).
     atli.json   the Black Rider (hidden bonus): crosses the sky in front of the moon; the scene slides it in x only.
   Units: havan = one cell box (256 x 256) like the symbols; atli = its own 300 x 320 box. */
'use strict';
const { PARCA, part, fx } = require('./lib.js');
const W = PARCA.semboller.W, P = n => part(W.parts.find(p => p.name === n));

function havan() {
  const parts = [P('body_back'), P('pestle'), P('body_front'),
    // tail and embers trail behind (to the left), all helper sprites
    fx('tail', 'comet', [220, 98], -96, -66, { parent: 'body_back', z: 0.4, pivot: [0.92, 0.5] }),
    fx('heat', 'rays_sym', [190, 175], 0, -150, { parent: 'body_back', z: 0.5, pivot: [0.5, 0.92], tint: '#ff8a3a' }),
    fx('e1', 'ember', [34, 32], -70, -40, { parent: 'body_back', z: 0.45 }),
    fx('e2', 'ember', [26, 25], -60, -100, { parent: 'body_back', z: 0.45 }),
    fx('e3', 'spark', [30, 30], -40, -70, { parent: 'body_back', z: 0.45 }),
    fx('burstfx', 'ring', [220, 218], 40, -70, { parent: 'body_back', z: 6 })];
  const ember = (n, t0, dx, dy) => ({ ['e' + n]: { alpha: [[t0, 0], [t0 + 0.04, 1, 'out'], [t0 + 0.3, 0]], x: [[t0, 0], [t0 + 0.3, dx, 'out']], y: [[t0, 0], [t0 + 0.3, dy, 'out']],
    sx: [[t0, 1], [t0 + 0.3, 0.3]], sy: [[t0, 1], [t0 + 0.3, 0.3]] } });
  const fly = { dur: 0.6, loop: true, tracks: Object.assign({
    $root: { y: [[0, 0], [0.15, -4], [0.3, 0], [0.45, -4], [0.6, 0]], sy: [[0, 1], [0.15, 1.02], [0.3, 0.98], [0.45, 1.02], [0.6, 1]] },
    pestle: { rot: [[0, -4], [0.1, 6], [0.2, -4], [0.3, 6], [0.4, -4], [0.5, 6], [0.6, -4]], y: [[0, -3], [0.1, -8], [0.2, -3], [0.3, -8], [0.4, -3], [0.5, -8], [0.6, -3]] },
    tail: { alpha: [[0, 1], [0.6, 1]], sx: [[0, 1], [0.13, 1.16], [0.27, 0.94], [0.42, 1.12], [0.6, 1]], sy: [[0, 1], [0.13, 0.9], [0.27, 1.08], [0.42, 0.92], [0.6, 1]] },
    heat: { alpha: [[0, 0.55], [0.3, 0.8], [0.6, 0.55]], sy: [[0, 0.8], [0.3, 0.95], [0.6, 0.8]] } }, ember(1, 0, -60, 6), ember(2, 0.15, -50, -10), ember(3, 0.3, -64, 14)),
    events: [[0, 'fx', 'ember_trail', { part: 'tail' }]] };
  // through the wall: squashes flat against it (anticipation), punches through with a ring of sparks, stretched (it leaves the screen)
  const burst = { dur: 0.36, events: [[0.1, 'sfx', 'wall_burst'], [0.1, 'fx', 'wall_burst']], tracks: {
    $root: { sx: [[0, 1], [0.08, 0.84, 'out'], [0.16, 1.22, 'out'], [0.36, 1.1]], sy: [[0, 1], [0.08, 1.12, 'out'], [0.16, 0.86, 'out'], [0.36, 0.94]] },
    pestle: { rot: [[0, 0], [0.08, -10], [0.18, 8], [0.36, 0]] },
    tail: { alpha: [[0, 1], [0.36, 1]], sx: [[0, 1], [0.08, 0.7], [0.18, 1.5, 'out'], [0.36, 1.3]] },
    burstfx: { alpha: [[0.08, 0], [0.12, 1, 'out'], [0.36, 0]], sx: [[0.08, 0.2], [0.36, 1.3, 'out']], sy: [[0.08, 0.2], [0.36, 1.3, 'out']] },
    heat: { alpha: [[0, 0.6], [0.12, 1], [0.36, 0.3]] } } };
  return { name: 'havan', size: [256, 256], base: [0, 124.6], fade: 0.06, parts, initial: 'fly', states: { fly: {}, burst: { priority: 2, next: 'fly' } }, clips: { fly, burst } };
}

function atli() {
  const R = PARCA.bonus.parts.find(p => p.name === 'rider');
  const parts = [
    fx('aura', 'rays', [300, 276], 0, 120, { pivot: [0.5, 1], z: 0, tint: '#58ff7a' }),
    Object.assign(part(R), { x: 0, y: 0, hide: false }),
    fx('hoof', 'dust', [120, 64], -10, 140, { pivot: [0.5, 1], z: 2, blend: null, tint: '#3a5a40' })];
  // gallop: two-beat rise and fall of the whole silhouette, a small squash on each landing, the green aura breathing
  const gallop = { dur: 0.7, loop: true, tracks: {
    rider: { y: [[0, 0], [0.12, -10, 'out'], [0.3, 2, 'quadIn'], [0.35, 0], [0.47, -6, 'out'], [0.65, 1.5, 'quadIn'], [0.7, 0]],
      sy: [[0, 1], [0.12, 1.02], [0.3, 0.97], [0.36, 1], [0.47, 1.012], [0.65, 0.98], [0.7, 1]], sx: [[0, 1], [0.3, 1.015], [0.36, 1], [0.65, 1.01], [0.7, 1]] },
    aura: { alpha: [[0, 0.35], [0.3, 0.6], [0.7, 0.35]], sy: [[0, 0.9], [0.3, 1.05], [0.7, 0.9]] },
    hoof: { alpha: [[0.3, 0], [0.34, 0.6, 'out'], [0.66, 0]], sx: [[0.3, 0.5], [0.66, 1.3, 'out']], sy: [[0.3, 0.5], [0.66, 1.1, 'out']] } } };
  // rear: at the start of Black Rider's Hour the horse rears (lift, hold, slam down)
  const rear = { dur: 1.1, events: [[0.72, 'fx', 'board_shake', { amp: 3 }]], tracks: {
    rider: { y: [[0, 0], [0.18, 4], [0.45, -22, 'out'], [0.62, -24], [0.72, 2, 'quadIn'], [0.84, -3], [1.0, 0]], sy: [[0, 1], [0.18, 0.95], [0.45, 1.05, 'out'], [0.72, 0.94, 'quadIn'], [0.86, 1.02], [1.1, 1]] },
    aura: { alpha: [[0, 0.4], [0.45, 1, 'out'], [1.1, 0.4]], sx: [[0, 1], [0.5, 1.3, 'out'], [1.1, 1]], sy: [[0, 1], [0.5, 1.3, 'out'], [1.1, 1]] },
    hoof: { alpha: [[0.72, 0], [0.76, 0.8, 'out'], [1.1, 0]], sx: [[0.72, 0.5], [1.1, 1.6, 'out']], sy: [[0.72, 0.5], [1.1, 1.2, 'out']] } } };
  return { name: 'atli', size: [300, 320], base: [0, 160], fade: 0.12, parts, initial: 'gallop', states: { gallop: {}, rear: { priority: 2, next: 'gallop' } }, clips: { gallop, rear } };
}
module.exports = { 'havan.json': havan(), 'atli.json': atli() };
