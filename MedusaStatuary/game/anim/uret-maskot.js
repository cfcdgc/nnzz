#!/usr/bin/env node
/* Medusa Statuary (AW31): writes game/assets/maskot.json, the kukla.js definition of Medusa, from the art agent's
   game/assets/art/maskot/parcalar.json (pivot, place, z, rotation of every cut-out part, in 1280x720 design px).
     node game/anim/uret-maskot.js
   Units: design px of the 1280x720 composition; the figure's origin = the centre of bbox_rest, so the stage puts the
   puppet's view at that centre and everything lands where the art agent composed it. A part's size = texture px x s.
   Chef's notes (SEF-NOTLARI, art review 2 Dec): the 12 snakes sway one by one, slowly and out of phase (2-4 s cycles, no
   jitter); when she petrifies two snakes reach toward the board and the eyes glow; the snake roots stay behind the head
   (z order of the art agent kept). Reactions follow parcalar.json "reactions". */
'use strict';
const fs = require('fs'), path = require('path');
const boyut = require('./webp-boyut.js');
const ART = path.join(__dirname, '..', 'assets', 'art');
const PC = JSON.parse(fs.readFileSync(path.join(ART, 'maskot', 'parcalar.json'), 'utf8'));
const OUT = path.join(__dirname, '..', 'assets', 'maskot.json');
const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
const BB = PC.bbox_rest, O = [(BB[0] + BB[2]) / 2, (BB[1] + BB[3]) / 2];
const BEZ = [0.32, 0, 0.25, 1.35];
const SNAKES = Array.from({ length: 12 }, (_, i) => 'snake' + String(i).padStart(2, '0'));

const parts = [];
for (const [name, p] of Object.entries(PC.parts)) {
  if (name.startsWith('eyeMask')) continue;                           // pupils stay inside the white with a small look range
  const [tw, th] = boyut(path.join(ART, p.tex)), s = p.s || 0.5;
  const par = p.parent ? PC.parts[p.parent] : null, ref = par ? par.at : O;
  const d = { name, tex: p.tex.replace(/\.webp$/, ''), size: [r1(tw * s), r1(th * s)], pivot: p.piv, x: r1(p.at[0] - ref[0]), y: r1(p.at[1] - ref[1]), z: p.z };
  if (p.parent) d.parent = p.parent;
  if (p.rot) d.rot = p.rot;
  if (p.sy) d.sy = p.sy;
  if (p.arc) d.arc = p.arc;
  if (p.aux) d.aux = true;
  if (p.hide) d.hide = true;
  if (name.startsWith('glow')) { d.blend = 'add'; d.tint = '#ffd257'; }
  parts.push(d);
}

// ---- helpers: a sine sway sampled every 1/8 period (smooth, no jitter), closing exactly on the clip length
const sway = (dur, period, amp, phase) => { const k = [], n = Math.round(dur / period * 8); for (let i = 0; i <= n; i++) { const t = dur * i / n; k.push([r3(t), r3(amp * Math.sin(2 * Math.PI * (t / period + phase))), 'sine']); } return k; };
const SIDE = { snake00: -1, snake01: -1, snake02: -1, snake03: -1, snake04: 1, snake05: 1, snake06: 1, snake07: 1, snake08: -1, snake09: 1, snake10: -1, snake11: 1 };
// the idle: 12 s loop. Each snake its own period (2 / 2.4 / 3 / 4 s, all divide 12), its own phase and amplitude
// chef 2 Dec (AW31-maskot.jpg): the sway must be SEEN: tip angle +-8..12 deg (was 3..5)
const PER = [3, 4, 2.4, 3, 4, 2.4, 3, 4, 2.4, 3, 4, 3], AMP = [11, 10, 9, 8, 8, 9, 8, 10, 11, 10, 8, 8];
const idleTracks = {};
SNAKES.forEach((s, i) => { idleTracks[s] = { rot: sway(12, PER[i], AMP[i], (i * 0.137) % 1) }; });
// the body floats: torso (and with it head, arms, hair) rises and sinks 7 px on a 4 s cycle and drifts 2 px sideways on 6 s;
// the tail (a child of the torso, wrapped round the plinth) gets the opposite move so it stays put: the waist slides under the drape
const neg = k => k.map(([t, v, e]) => [t, r3(-v), e]);
const floatY = sway(12, 4, 7, 0), floatX = sway(12, 6, 2, 0.25);
idleTracks.torso = { y: floatY, x: floatX };
idleTracks.tail = { y: neg(floatY), x: neg(floatX) };
idleTracks.head = { rot: sway(12, 6, 2.5, 0.1) };
idleTracks.armL = { rot: sway(12, 3, 2.5, 0.3) };          // the reaching arm: a slow rhythm of the pointing hand
idleTracks.armR = { rot: sway(12, 4, 3, 0.6) };            // the hand on the hip: the elbow breathes in and out

// every reaction carries a short version of the sway so the hair never freezes (one cycle of each snake's own period, faded)
const swayIn = (dur, scale) => { const t = {}; SNAKES.forEach((s, i) => { const k = sway(dur, Math.max(dur / Math.round(dur / PER[i] * 2) * 2, 0.6), AMP[i] * (scale || 0.5), (i * 0.137) % 1).map(([tt, v, e]) => [tt, r3(v * Math.sin(Math.PI * tt / dur)), e]); t[s] = { rot: k }; }); return t; };
const merge = (a, b) => { const o = JSON.parse(JSON.stringify(a)); for (const [p, ch] of Object.entries(b)) { o[p] = o[p] || {}; for (const [c, k] of Object.entries(ch)) o[p][c] = o[p][c] ? { layers: [o[p][c].layers ? o[p][c].layers : o[p][c], k].flatMap(x => (x.layers ? x.layers : [x])) } : k; } return o; };

const clips = {
  idle: { dur: 12, loop: true, tracks: idleTracks },
  // spin: she leans toward the board, the two reaching snakes lunge, pupils follow (look layer)
  spin: { dur: 1.0, tracks: merge(swayIn(1.0, 0.3), {
    head: { rot: [[0, 0], [0.3, -3, 'out'], [0.7, -3], [1.0, 0]] },
    snake00: { rot: [[0, 0], [0.12, 3], [0.34, -10, BEZ], [0.7, -8], [1.0, 0]] },
    snake01: { rot: [[0, 0], [0.16, 3], [0.38, -9, BEZ], [0.72, -7], [1.0, 0]] },
    torso: { y: [[0, 0], [0.3, 1.5], [1.0, 0]] } }) },
  // anticipate (held): she leans in, the lids open, the hair trembles slowly in two groups
  anticipate: { dur: 0.8, loop: true, tracks: Object.assign({
    head: { rot: [[0, -3], [0.4, -3.6], [0.8, -3]] },
    lidL: { sy: [[0, 0.55], [0.4, 0.5], [0.8, 0.55]] }, lidR: { sy: [[0, 0.55], [0.4, 0.5], [0.8, 0.55]] },
    glowL: { alpha: [[0, 0.25], [0.4, 0.45], [0.8, 0.25]] }, glowR: { alpha: [[0, 0.25], [0.4, 0.45], [0.8, 0.25]] } },
    Object.fromEntries(SNAKES.map((s, i) => [s, { rot: [[0, SIDE[s] * 3], [0.4, SIDE[s] * (i % 2 ? 5 : 1)], [0.8, SIDE[s] * 3]] }]))) },
  // petrify: the lids open wide, the eyes glow gold, the pupils narrow, the reaching snakes strike toward the board, she hisses
  petrify: { dur: 1.3, tracks: merge(swayIn(1.3, 0.3), {
    head: { rot: [[0, 0], [0.16, 1.5, 'quadOut'], [0.36, -4, BEZ], [0.9, -3], [1.3, 0]], tex: [[0, 'maskot/head_hiss'], [1.05, 'maskot/head']] },
    lidL: { sy: [[0, 1], [0.12, 1.3], [0.3, 0.04, 'out'], [0.95, 0.04], [1.3, 1]] }, lidR: { sy: [[0, 1], [0.12, 1.3], [0.3, 0.04, 'out'], [0.95, 0.04], [1.3, 1]] },
    pupilL: { sx: [[0.2, 1], [0.36, 0.55], [0.95, 0.55], [1.3, 1]] }, pupilR: { sx: [[0.2, 1], [0.36, 0.55], [0.95, 0.55], [1.3, 1]] },
    glowL: { alpha: [[0.2, 0], [0.34, 1, 'out'], [0.9, 0.85], [1.3, 0]], sx: [[0.2, 0.7], [0.4, 1.15], [1.3, 1]], sy: [[0.2, 0.7], [0.4, 1.15], [1.3, 1]] },
    glowR: { alpha: [[0.2, 0], [0.34, 1, 'out'], [0.9, 0.85], [1.3, 0]], sx: [[0.2, 0.7], [0.4, 1.15], [1.3, 1]], sy: [[0.2, 0.7], [0.4, 1.15], [1.3, 1]] },
    // the two reaching snakes: wind-up (back, shorter), strike toward the board (rotate down-left and stretch: tip ~65 px), hold, back
    snake00: { rot: [[0, 0], [0.16, 9, 'quadOut'], [0.38, -34, BEZ], [0.85, -30], [1.3, 0, 'inOut']], sy: [[0, 1], [0.16, 0.9], [0.38, 1.38, BEZ], [0.85, 1.32], [1.3, 1, 'inOut']] },
    snake08: { rot: [[0, 0], [0.2, 8, 'quadOut'], [0.42, -28, BEZ], [0.88, -25], [1.3, 0, 'inOut']], sy: [[0, 1], [0.2, 0.9], [0.42, 1.45, BEZ], [0.88, 1.38], [1.3, 1, 'inOut']] },
    snake01: { rot: [[0, 0], [0.22, 5, 'quadOut'], [0.44, -16, BEZ], [0.85, -13], [1.3, 0]] },
    // the body leans toward the board (rises, then forward and down), the tail stays where it is
    torso: { y: [[0, 0], [0.16, -4, 'quadOut'], [0.4, 5, BEZ], [0.9, 4], [1.3, 0, 'inOut']], x: [[0, 0], [0.16, 3], [0.4, -9, BEZ], [0.9, -8], [1.3, 0, 'inOut']], rot: [[0, 0], [0.16, 1], [0.4, -2.5, BEZ], [0.9, -2.2], [1.3, 0, 'inOut']] },
    tail: { y: [[0, 0], [0.16, 4, 'quadOut'], [0.4, -5, BEZ], [0.9, -4], [1.3, 0, 'inOut']], x: [[0, 0], [0.16, -3], [0.4, 9, BEZ], [0.9, 8], [1.3, 0, 'inOut']], rot: [[0, 0], [0.16, -1], [0.4, 2.5, BEZ], [0.9, 2.2], [1.3, 0, 'inOut']] } }),
    events: [[0.3, 'fx', 'bakis'], [0.12, 'sfx', 'hiss']], layers: { blink: 0 } },
  // small win: a pleased nod, the hair flicks outward once
  react_small: { dur: 1.0, tracks: merge(swayIn(1.0, 0.3), Object.assign({
    head: { rot: [[0, 0], [0.16, 2, 'quadOut'], [0.36, -3, BEZ], [0.6, 1], [1.0, 0]], tex: [[0.1, 'maskot/head_laugh'], [0.8, 'maskot/head']] },
    torso: { y: [[0, 0], [0.16, 2], [0.4, -2.5, 'out'], [0.7, 0.5], [1.0, 0]] } },
    Object.fromEntries(SNAKES.map((s, i) => [s, { rot: [[0, 0], [0.18 + i * 0.01, -SIDE[s] * 2], [0.4 + i * 0.01, SIDE[s] * 7, BEZ], [0.7, SIDE[s] * -1.5], [1.0, 0]] }])))) },
  // big win: she laughs, the head tilts back, all the snakes open outward, the body bounces twice
  react_big: { dur: 1.9, tracks: Object.assign({
    head: { rot: [[0, 0], [0.2, -3, 'quadOut'], [0.5, 9, BEZ], [1.2, 7], [1.5, -1.5], [1.9, 0, 'inOut']], tex: [[0.12, 'maskot/head_laugh'], [1.6, 'maskot/head']] },
    // she rises and arches back laughing, the reaching arm thrown up, two bounces, settles
    torso: { y: [[0, 0], [0.2, 4, 'quadOut'], [0.5, -15, BEZ], [0.8, -9], [1.0, -13], [1.3, -4], [1.9, 0, 'inOut']], rot: [[0, 0], [0.2, -1], [0.5, 2.8, BEZ], [1.3, 2], [1.9, 0, 'inOut']] },
    tail: { y: [[0, 0], [0.2, -4, 'quadOut'], [0.5, 15, BEZ], [0.8, 9], [1.0, 13], [1.3, 4], [1.9, 0, 'inOut']], rot: [[0, 0], [0.2, 1], [0.5, -2.8, BEZ], [1.3, -2], [1.9, 0, 'inOut']] },
    armL: { rot: [[0, 0], [0.2, -5, 'quadOut'], [0.5, 22, BEZ], [0.8, 16], [1.0, 22], [1.4, 9], [1.9, 0, 'inOut']] },          // + = the pointing arm up
    armR: { rot: [[0, 0], [0.3, -6], [0.8, 5], [1.3, -3], [1.9, 0]] },
    glowL: { alpha: [[0.4, 0], [0.6, 0.5], [1.4, 0]] }, glowR: { alpha: [[0.4, 0], [0.6, 0.5], [1.4, 0]] } },
    Object.fromEntries(SNAKES.map((s, i) => [s, { rot: [[0, 0], [0.2, -SIDE[s] * 4, 'quadOut'], [0.5 + i * 0.015, SIDE[s] * 16, BEZ], [0.9, SIDE[s] * 10], [1.2, SIDE[s] * 14], [1.6, SIDE[s] * 3], [1.9, 0, 'inOut']] }]))),
    events: [[0.15, 'sfx', 'laugh']] },
  // a spin that paid nothing (now and then): a small shrug, the lids droop, the pupils roll up
  sad: { dur: 1.1, tracks: merge(swayIn(1.1, 0.25), {
    torso: { y: [[0, 0], [0.25, -2, 'out'], [0.6, -2], [1.1, 0]] },
    lidL: { sy: [[0, 1], [0.3, 1.3], [0.8, 1.3], [1.1, 1]] }, lidR: { sy: [[0, 1], [0.3, 1.3], [0.8, 1.3], [1.1, 1]] },
    pupilL: { y: [[0, 0], [0.3, -2], [0.8, -2], [1.1, 0]] }, pupilR: { y: [[0, 0], [0.3, -2], [0.8, -2], [1.1, 0]] },
    head: { rot: [[0, 0], [0.3, 1.5], [0.8, 1.5], [1.1, 0]] } }) },
  // bonus: the reaching arm lifts and beckons, the hair hangs toward the board, the eyes glow
  bonus: { dur: 1.7, tracks: Object.assign({
    armL: { rot: [[0, 0], [0.2, 4, 'quadOut'], [0.5, -26, BEZ], [0.8, -18], [1.0, -26], [1.2, -18], [1.7, 0]] },
    head: { rot: [[0, 0], [0.3, -3], [1.3, -3], [1.7, 0]], tex: [[0.2, 'maskot/head_laugh'], [1.4, 'maskot/head']] },
    glowL: { alpha: [[0.3, 0], [0.5, 0.8], [1.3, 0.6], [1.7, 0]] }, glowR: { alpha: [[0.3, 0], [0.5, 0.8], [1.3, 0.6], [1.7, 0]] },
    torso: { y: [[0, 0], [0.2, 2], [0.5, -2.5], [1.7, 0]] } },
    Object.fromEntries(SNAKES.map((s, i) => [s, { rot: [[0, 0], [0.3 + i * 0.02, -6 + (i % 3)], [1.2, -5 + (i % 3)], [1.7, 0]] }]))),
    events: [[0.1, 'sfx', 'hiss']] },
  // a big plinth multiplier appears: a flash of the eyes, the two front snakes rise
  multiplier: { dur: 1.0, tracks: merge(swayIn(1.0, 0.3), {
    glowL: { alpha: [[0.1, 0], [0.24, 0.9, 'out'], [0.7, 0]] }, glowR: { alpha: [[0.1, 0], [0.24, 0.9, 'out'], [0.7, 0]] },
    lidL: { sy: [[0, 1], [0.2, 0.4, 'out'], [0.7, 0.4], [1.0, 1]] }, lidR: { sy: [[0, 1], [0.2, 0.4, 'out'], [0.7, 0.4], [1.0, 1]] },
    snake10: { rot: [[0, 0], [0.14, 3], [0.34, -10, BEZ], [0.7, -6], [1.0, 0]] },
    snake11: { rot: [[0, 0], [0.14, -3], [0.34, 10, BEZ], [0.7, 6], [1.0, 0]] },
    head: { rot: [[0, 0], [0.2, -1.5], [0.6, 1], [1.0, 0]] } }) },
};

const def = {
  name: 'medusa', size: [r1(BB[2] - BB[0]), r1(BB[3] - BB[1])], base: [0, r1(BB[3] - O[1])], fade: 0.18,
  parts, clips,
  layers: {
    breath: { period: 3.5, parts: { torso: { y: -1.6 }, head: { y: -0.8, lag: 0.12 }, armL: { rot: 0.8, lag: 0.2 } } },
    blink: { every: [4, 7], dur: 0.18, double: 0.15, parts: { lidL: { sy: 1.083 }, lidR: { sy: 1.083 } } },
    look: { origin: 'head', range: 420, speed: 6, wander: true, parts: { pupilL: { x: 3, y: 1 }, pupilR: { x: 3, y: 1 }, head: { rot: 1.5 } } },
  },
  initial: 'idle',
  states: {
    idle: {}, spin: { priority: 1 }, anticipate: { loop: true, priority: 2 }, petrify: { priority: 2 },
    react_small: { priority: 1 }, react_big: { priority: 3 }, sad: { priority: 1 }, bonus: { priority: 3 }, multiplier: { priority: 2 },
  },
};
fs.writeFileSync(OUT, JSON.stringify(def, null, 1));
console.log('wrote ' + OUT + ': ' + parts.length + ' parts, ' + Object.keys(clips).length + ' clips, origin ' + O.map(r1).join(',') + ', size ' + def.size.join('x'));
