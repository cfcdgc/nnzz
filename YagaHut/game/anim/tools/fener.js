/* The skull lantern (one kit, used six times on the fence: 3 left, 3 right). fener.json and fener-b.json (second stake shape).
   States: idle (unlit: coals pulse in the eye sockets, the jaw clacks now and then), light_<v> (unlit -> lit at value v),
   step_<v> (one rung up to v; the flame of the previous rung shrinks into the skull while the new one grows), flare_<v>
   (lit lantern spews flame: big win, or a rung at x500 that cannot go higher), lit_<v> (held loop), out (goes dark, smoke).
   v = 2 3 5 10 25 50 100 250 500. Flame stage by tier: x2-x5 small orange, x10-x50 big orange, x100-x500 ghost green;
   inside a tier the flame grows with the value. The value itself is painted by the scene on the `plaque` part (k.parca('plaque')).
   Units: the 160 x 460 box of art/parcalar.json (fener), origin = box centre. */
'use strict';
const { PARCA, part, fx } = require('./lib.js');
const F = PARCA.fener, P = n => F.parts.find(p => p.name === n);
const VALUES = [2, 3, 5, 10, 25, 50, 100, 250, 500];
const TIER = v => (v <= 5 ? 's' : v <= 50 ? 'b' : 'g');
const SIZE = { 2: 0.72, 3: 0.86, 5: 1.0, 10: 0.78, 25: 0.9, 50: 1.03, 100: 0.8, 250: 0.92, 500: 1.06 };
const TINT = { 2: '#ffd2a0', 50: '#fff4d8', 500: '#e8fff0' };          // a touch of heat at the ends of the ladder
const SFX = { s: 'skull_ignite_small', b: 'skull_ignite_mid', g: 'skull_ignite_big' };
const r3 = v => Math.round(v * 1000) / 1000;

function parts(stakeTex) {
  const L = [];
  for (const n of ['stake', 'plaque', 'jaw', 'skull', 'embers', 'flame_s', 'flame_b', 'flame_g']) {
    const p = part(P(n));
    if (n === 'stake' && stakeTex) p.tex = stakeTex;
    if (n.startsWith('flame')) { p.hide = true; p.blend = 'add'; }
    if (n === 'plaque') Object.assign(p, { spring: { stiffness: 90, damping: 5, gain: 1, rotGain: 1.2, max: 14 }, dir: 90, len: 70 });
    if (n === 'embers') { p.sx = 0.45; p.sy = 0.45; p.tint = '#7a2a14'; }
    L.push(p);
  }
  L.push(fx('smoke', 'smoke', [70, 74], 0, -70, { parent: 'skull', z: 6, blend: null }));
  L.push(fx('glow', 'ember', [90, 86], 0, -46, { parent: 'skull', z: 3.5 }));
  return L;
}

/* the lit look of value v at t (embers full, flame shown at its size), as constant keys over [a, b] */
const litKeys = (v, a, b) => {
  const f = 'flame_' + TIER(v), s = SIZE[v], o = {
    embers: { sx: [[a, 2.2], [b, 2.2]], sy: [[a, 2.2], [b, 2.2]], tint: [[a, TINT[v] || '#ffffff'], [b, TINT[v] || '#ffffff']] },
    [f]: { alpha: [[a, 1], [b, 1]], sx: [[a, s], [b, s]], sy: [[a, s], [b, s]] } };
  if (TINT[v]) o[f].tint = [[a, TINT[v]], [b, TINT[v]]];
  return o;
};
const merge = (...T) => { const o = {}; for (const t of T) for (const p of Object.keys(t)) { o[p] = o[p] || {}; for (const c of Object.keys(t[p])) o[p][c] = t[p][c]; } return o; };

function clips() {
  const C = {};
  // unlit: coals breathe (scale, never alpha), the skull is still
  C.idle = { dur: 3.2, loop: true, tracks: {
    embers: { sx: [[0, 1], [1.1, 1.3], [1.6, 1.18], [2.2, 1.34], [3.2, 1]], sy: [[0, 1], [1.1, 1.3], [1.6, 1.18], [2.2, 1.34], [3.2, 1]],
      tint: [[0, null], [1.1, '#c4441c'], [2.2, '#d8521e'], [3.2, null]] } } };
  // fidget: the jaw drops open and snaps shut ("tak"), the plaque gets a nudge
  C.jaw_clack = { dur: 0.55, tracks: { jaw: { y: [[0, 0], [0.12, 7, 'out'], [0.22, 6], [0.27, -0.6, 'quadIn'], [0.34, 1.2, 'out'], [0.42, 0]] },
    skull: { y: [[0.25, 0], [0.28, -1.5, 'out'], [0.4, 0]] } } };
  for (const v of VALUES) {
    const t = TIER(v), f = 'flame_' + t, s = SIZE[v], big = t === 'g' ? 1.25 : t === 'b' ? 1.1 : 1;
    // held lit loop: flame flickers about its base and leans a little, coals glow; skull/jaw still
    const fl = { dur: 1.2, loop: true, build: [['flicker', { part: f, dur: 1.2, amp: 0.06 + 0.02 * big, freq: 7, seed: v }]], tracks: merge(litKeys(v, 0, 1.2), {
      [f]: { rot: [[0, 0], [0.3, 2.5], [0.62, -2], [0.92, 1.5], [1.2, 0]], alpha: [[0, 1], [1.2, 1]] },
      glow: { alpha: [[0, 0.35], [0.6, 0.5], [1.2, 0.35]], sx: [[0, s * 0.9], [0.6, s], [1.2, s * 0.9]], sy: [[0, s * 0.9], [0.6, s], [1.2, s * 0.9]] } }) };
    C['lit_' + v] = fl;
    // light: coals sucked in -> jaw drops -> flame shoots up from the cranium (overshoot) -> the jaw snaps shut, the skull hops
    C['light_' + v] = { dur: 0.95, events: [[0.24, 'sfx', SFX[t]], [0.24, 'fx', 'ignite', { part: f, tier: t, value: v }], [0.5, 'fx', 'jaw_clack']], tracks: {
      embers: { sx: [[0, 1], [0.2, 0.55, 'sine'], [0.32, 2.6, 'out'], [0.6, 2.2]], sy: [[0, 1], [0.2, 0.55, 'sine'], [0.32, 2.6, 'out'], [0.6, 2.2]],
        tint: [[0, null], [0.2, '#5a1e0e'], [0.3, '#ffffff', 'out'], [0.95, TINT[v] || '#ffffff']] },
      jaw: { y: [[0, 0], [0.2, 9, 'out'], [0.46, 9], [0.52, -0.8, 'quadIn'], [0.6, 1.5, 'out'], [0.7, 0]] },
      skull: { y: [[0, 0], [0.18, 3, 'sine'], [0.3, -9 * big, 'out'], [0.46, 0, 'quadIn'], [0.54, -2.5, 'out'], [0.64, 0]],
        sy: [[0, 1], [0.18, 0.94], [0.3, 1.05, 'out'], [0.47, 0.96], [0.6, 1]] },
      [f]: { alpha: [[0.22, 0], [0.24, 1], [0.95, 1]], sy: [[0.22, 0.05], [0.42, s * (1.6 - 0.2 * (big - 1) / 0.25), 'out'], [0.58, s * 0.85], [0.72, s * 1.1], [0.84, s * 0.96], [0.95, s]],
        sx: [[0.22, 0.25], [0.42, s * 0.82, 'out'], [0.58, s * 1.08], [0.72, s * 0.96], [0.95, s]] },
      glow: { alpha: [[0.22, 0], [0.3, 0.95, 'out'], [0.95, 0.4]], sx: [[0.22, 0.4], [0.36, s * 1.6, 'out'], [0.95, s * 0.95]], sy: [[0.22, 0.4], [0.36, s * 1.6, 'out'], [0.95, s * 0.95]] } } };
    // flare: whole flame breathes in, roars up and out, settles; jaw chatters
    C['flare_' + v] = { dur: 1.0, events: [[0.22, 'sfx', 'skull_step_up', { flare: true }], [0.22, 'fx', 'flare', { part: f, tier: t, value: v }]], tracks: merge(litKeys(v, 0, 1), {
      [f]: { alpha: [[0, 1], [1, 1]], sy: [[0, s], [0.18, s * 0.72, 'sine'], [0.36, s * (t === 'g' ? 1.3 : t === 'b' ? 1.4 : 1.55), 'out'], [0.56, s * 1.2], [0.72, s * 1.35], [0.88, s * 0.95], [1, s]],
        sx: [[0, s], [0.18, s * 1.12, 'sine'], [0.36, s * 0.86, 'out'], [0.56, s * 1.1], [0.72, s * 0.98], [1, s]] },
      jaw: { y: [[0.2, 0], [0.28, 6, 'out'], [0.36, 0.5], [0.44, 5], [0.52, 0.5], [0.6, 4], [0.7, 0]] },
      skull: { y: [[0, 0], [0.18, 2.5], [0.34, -6 * big, 'out'], [0.5, 0, 'quadIn'], [0.58, -1.5], [0.7, 0]] },
      glow: { alpha: [[0, 0.4], [0.36, 1, 'out'], [1, 0.4]], sx: [[0, s], [0.4, s * 1.8, 'out'], [1, s * 0.95]], sy: [[0, s], [0.4, s * 1.8, 'out'], [1, s * 0.95]] } }) };
  }
  // step: one rung up. Previous flame shrinks down into the cranium (scale, no fade) while the new one grows up through it
  for (let i = 1; i < VALUES.length; i++) {
    const v = VALUES[i], u = VALUES[i - 1], fu = 'flame_' + TIER(u), fv = 'flame_' + TIER(v), s = SIZE[v], su = SIZE[u], same = fu === fv, big = TIER(v) === 'g' ? 1.2 : 1;
    const T = {
      embers: { sx: [[0, 2.2], [0.16, 1.7], [0.3, 2.8, 'out'], [0.8, 2.2]], sy: [[0, 2.2], [0.16, 1.7], [0.3, 2.8, 'out'], [0.8, 2.2]], tint: [[0, TINT[u] || '#ffffff'], [0.8, TINT[v] || '#ffffff']] },
      skull: { y: [[0, 0], [0.14, 2.5], [0.28, -7 * big, 'out'], [0.42, 0, 'quadIn'], [0.5, -1.6], [0.6, 0]] },
      jaw: { y: [[0.26, 0], [0.32, 6, 'out'], [0.44, 0.2], [0.5, 2], [0.58, 0]] },
      glow: { alpha: [[0, 0.4], [0.3, 1, 'out'], [0.8, 0.4]], sx: [[0, su], [0.34, s * 1.7, 'out'], [0.8, s * 0.95]], sy: [[0, su], [0.34, s * 1.7, 'out'], [0.8, s * 0.95]] } };
    if (same) T[fv] = { alpha: [[0, 1], [0.8, 1]], sy: [[0, su], [0.16, su * 0.7, 'sine'], [0.34, s * 1.5, 'out'], [0.5, s * 0.9], [0.64, s * 1.08], [0.8, s]], sx: [[0, su], [0.16, su * 1.1], [0.34, s * 0.88, 'out'], [0.5, s * 1.05], [0.8, s]] };
    else {
      T[fu] = { alpha: [[0, 1], [0.3, 1], [0.31, 0]], sy: [[0, su], [0.3, 0.04, 'quadIn']], sx: [[0, su], [0.3, su * 0.6, 'quadIn']] };
      T[fv] = { alpha: [[0.1, 0], [0.11, 1], [0.8, 1]], sy: [[0.1, 0.04], [0.36, s * 1.55, 'out'], [0.52, s * 0.88], [0.66, s * 1.08], [0.8, s]], sx: [[0.1, 0.3], [0.36, s * 0.86, 'out'], [0.52, s * 1.06], [0.8, s]] };
      if (TINT[u]) T[fu].tint = [[0, TINT[u]], [0.3, TINT[u]]];
    }
    if (TINT[v]) T[fv].tint = [[0, TINT[v]], [0.8, TINT[v]]];
    C['step_' + v] = { dur: 0.8, events: [[0.26, 'sfx', 'skull_step_up', { rung: i }], [0.26, 'fx', 'step_up', { part: fv, tier: TIER(v), value: v, from: u }]], tracks: T };
  }
  // out: the flame is pulled down into the skull, a puff of smoke comes out of the cranium, the coals cool
  const out = { dur: 0.8, events: [[0.2, 'fx', 'lantern_out']], tracks: {
    embers: { sx: [[0, 2.2], [0.3, 1.3], [0.8, 1]], sy: [[0, 2.2], [0.3, 1.3], [0.8, 1]], tint: [[0, '#ffffff'], [0.4, '#c4441c'], [0.8, null]] },
    smoke: { alpha: [[0.16, 0], [0.26, 0.8, 'out'], [0.5, 0.6], [0.8, 0]], y: [[0.16, 0], [0.8, -46, 'out']], sx: [[0.16, 0.4], [0.8, 1.4, 'out']], sy: [[0.16, 0.4], [0.8, 1.4, 'out']] },
    skull: { y: [[0.16, 0], [0.22, 1.5], [0.32, 0]] } } };
  for (const t of ['s', 'b', 'g']) out.tracks['flame_' + t] = { alpha: [[0, 1], [0.24, 1], [0.25, 0]], sy: [[0, 1], [0.06, 1.12, 'out'], [0.24, 0.04, 'quadIn']], sx: [[0, 1], [0.24, 0.5, 'quadIn']] };
  C.out = out;
  return C;
}

function build(name, stakeTex) {
  const C = clips(), states = { idle: { fidgets: [{ clip: 'jaw_clack', every: [8, 12] }] }, out: { priority: 2, next: 'idle' } };
  for (const v of VALUES) {
    states['lit_' + v] = { loop: true };
    states['light_' + v] = { priority: 2, next: 'lit_' + v };
    states['flare_' + v] = { priority: 3, next: 'lit_' + v };
    if (v !== 2) states['step_' + v] = { priority: 2, next: 'lit_' + v };
  }
  return { name, size: F.size, base: [0, F.size[1] / 2], fade: 0.1, parts: parts(stakeTex), layers: {
    breath: { period: 5.2, parts: { plaque: { rot: 1.5 } } } }, initial: 'idle', states, clips: C };
}
module.exports = { 'fener.json': build('fener', null), 'fener-b.json': build('fener-b', 'fener/stakeB') };
