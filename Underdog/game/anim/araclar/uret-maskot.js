#!/usr/bin/env node
/* Underdog (AW17): writes game/anim/maskot.json, the three-headed hound as ONE kukla.js puppet (three heads = three branches).
     node game/anim/araclar/uret-maskot.js [--hs 1.15]
   Geometry (part sizes, pivots, rest positions, z) comes from art/parcalar.json (dog), so a re-cut only needs a re-run.
   Units: landscape design px. The puppet box is 840 x 560 centred on design (640, 240): put k.view at (640, 240) and call
   k.boyut(840, 560) and every part sits exactly where the layout has it. z < 0 parts belong BEHIND the board frame (see OKU.md).
   The heads are drawn 1.15x the cut-out size (HS) and 7-10 px lower, so the chins ride ~20 px further onto the lintel.
   Clips are written by hand below (one block per clip); the keys are composed as additive layers, each layer starts and ends
   neutral, so a bark, a blink and a tail wag can sit on the same channel without fighting.
   Event names: `sfx` = ids of game/assets/ses/manifest.json; `fx` = hooks for efekt.js / the scene (see OKU.md). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..'), OUT = path.join(__dirname, '..', 'maskot.json');
const DOG = JSON.parse(fs.readFileSync(path.join(ROOT, 'art', 'parcalar.json'), 'utf8')).dog;
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? +process.argv[i + 1] : d; };
const HS = arg('hs', 1.15);
const CX = 640, CY = 240, BOX = [840, 560];
const r2 = v => Math.round(v * 100) / 100;
const BEZ = [0.32, 0, 0.25, 1.35];
const byName = {}; for (const p of DOG.parts) byName[p.name] = p;

// ------------------------------------------------------------------------------------------- heads
const HEADS = {
  //        reel index, jaw drop (head-local px, inside the painted mouth allowance), reaction lag, iris range, lid rest sy, head shift down
  snarl:  { i: 0, D: 15, late: 0,    range: 2.7, lid: 0.03, dy: 10, side: -1 },
  chomp:  { i: 1, D: 19, late: 0.05, range: 3.7, lid: 0.03, dy: 5,  side: 0 },
  snooze: { i: 2, D: 12, late: 0.2,  range: 2.9, lid: 0.5,  dy: 10, side: 1 },
};
const HN = Object.keys(HEADS);

// ------------------------------------------------------------------------------------------- parts
const parts = [];
function fromDog(name, o) {
  const p = byName[name]; o = o || {};
  const parent = o.parent !== undefined ? o.parent : p.parent;
  const q = { name, tex: p.key, size: p.design_size.map(r2), pivot: p.pivot_norm, z: p.z };
  if (parent) { const pp = byName[parent]; q.parent = parent; q.x = r2(p.rest.x - pp.rest.x); q.y = r2(p.rest.y - pp.rest.y); }
  else { q.x = r2(p.rest.x - CX); q.y = r2(p.rest.y - CY); }
  if (p.rest.rot) q.rot = p.rest.rot; if (p.rest.sx !== 1) q.sx = p.rest.sx; if (p.rest.sy !== 1) q.sy = p.rest.sy;
  if (p.arc) q.arc = p.arc;
  Object.assign(q, o.extra || {});
  parts.push(q); return q;
}
fromDog('body');
// v0.2.0: the game draws the dog at 0.76 of the frame scale (sahne-oyun.js DOG_K); the tail root moves --tail-dx px right in
// the dog's own units so it stays hidden behind the frame's right post (design x ~958) instead of behind the board
const TAIL_DX = arg('tail-dx', 104);
{ const t = fromDog('tail', { parent: null, extra: { arc: [-25, 25], dir: -60, len: 90, spring: { stiffness: 90, damping: 5, gain: 0.8, max: 14 } } }); t.x = r2(t.x + TAIL_DX); }
for (const h of HN) {
  const H = HEADS[h];
  fromDog(h + '_neck', { extra: { tex: 'neck_soft' } });
  const head = fromDog(h + '_head'); head.sx = HS; head.sy = HS; head.y = r2(head.y + H.dy); head.arc = [-12, 12];
  fromDog(h + '_earL', { extra: { spring: { stiffness: 120, damping: 6, gain: 1.1, max: 22 }, dir: -90, len: 50 } });
  fromDog(h + '_earR', { extra: { spring: { stiffness: 120, damping: 6, gain: 1.1, max: 22 }, dir: -90, len: 50 } });
  fromDog(h + '_collar');
  fromDog(h + '_jaw', { extra: { arc: [0, 8] } });
  fromDog(h + '_tongue', { extra: { spring: { stiffness: 150, damping: 7, gain: 1.2, max: 16 }, dir: 90, len: 20 } });
  for (const s of 'LR') {
    fromDog(h + '_iris' + s);
    fromDog(h + '_lid' + s);
    fromDog(h + '_brow' + s);
  }
  // the brass tag hangs on the CHIN (child of the jaw): when the mouth opens the gap opens above the disc, never behind it.
  // Not scaled with the head (1 / HS), disc centre ~3 px above the chin edge; it swings on its loop (spring).
  const jaw = byName[h + '_jaw'], tag = byName[h + '_tag'];
  const chin = jaw.design_size[1] * (1 - jaw.pivot_norm[1]);                     // jaw pivot -> chin edge, head-local px
  parts.push({ name: h + '_tag', parent: h + '_jaw', tex: 'tag', size: tag.design_size.map(r2), pivot: tag.pivot_norm, x: 0, y: r2(chin - 30 / HS),
    sx: r2(1 / HS), sy: r2(1 / HS), z: tag.z, arc: [-18, 18], dir: 90, len: 44, spring: { stiffness: 110, damping: 5, gain: 1, max: 18 } });
  // locators for the scene (invisible): the painted multiplier numeral sits on _num, a snatched bone flies into _mouth
  parts.push({ name: h + '_num', parent: h + '_tag', x: 0, y: r2(tag.design_size[1] * (0.55 - tag.pivot_norm[1])), size: [30, 30], z: tag.z + 0.5, aux: true, hide: true, ph: { shape: 'ellipse', color: '#ffffff' } });
  parts.push({ name: h + '_mouth', parent: h + '_jaw', x: 0, y: r2(jaw.design_size[1] * 0.1), size: [40, 20], z: jaw.z + 0.2, aux: true, hide: true, ph: { shape: 'ellipse', color: '#ff0000' } });
  // Off the Leash: soft white-blue light over each eye (the iris tint can only darken, so the glow is an additive sprite)
  for (const s of 'LR') { const ir = byName[h + '_iris' + s];
    parts.push({ name: h + '_glow' + s, parent: h + '_head', tex: 'soft_dot', size: [26, 26], x: r2(ir.rest.x - byName[h + '_head'].rest.x), y: r2(ir.rest.y - byName[h + '_head'].rest.y), z: ir.z + 2.5, aux: true, hide: true, blend: 'add', tint: '#cfe8ff' }); }
}
// Chomp's drool string: grows from the left mouth corner, drips, grows again (hidden root behind the upper lip)
parts.push({ name: 'chomp_drool', parent: 'chomp_jaw', tex: 'drool', size: [11, 16], pivot: [0.5, 0.04], x: -28, y: 14, z: 63.5, aux: true, hide: true });
for (const s of 'LR') {
  fromDog('paw' + s);
  for (let t = 1; t <= 4; t++) fromDog('paw' + s + '_toe' + t);
  const pw = byName['paw' + s];
  parts.push({ name: 'dust' + s, tex: 'dust', size: [90, 80], x: r2(pw.rest.x - CX), y: r2(150 - CY), z: 84, aux: true, hide: true });
}

// ------------------------------------------------------------------------------------------- key helpers
/* A clip is built from layers. add(T, part, ch, keys) puts one more layer on a channel; every layer starts and ends at the
   neutral value (0 for x/y/rot, 1 for sx/sy/alpha), outside its keys it holds its end values (= neutral). */
function add(T, part, ch, keys) {
  if (!keys || !keys.length) return;
  keys = keys.map(k => [r2(k[0]), typeof k[1] === 'number' ? r2(k[1]) : k[1]].concat(k.length > 2 ? [k[2]] : []));
  T[part] = T[part] || {}; const cur = T[part][ch];
  if (!cur) T[part][ch] = keys; else if (cur.layers) cur.layers.push(keys); else T[part][ch] = { layers: [cur, keys] };
}
const LR = f => { f('L'); f('R'); };
const lidRest = h => HEADS[h].lid;
/* the cut lid at sy 1 covers only the upper ~60 % of the painted eyeball (checked full size): shut = sy 1.5 */
const LID_SHUT = 1.5;
const lidF = (h, closed) => (0.03 + (LID_SHUT - 0.03) * closed) / lidRest(h);   // sy factor for an absolute closedness 0 (open) .. 1 (shut)
const lid0 = h => (lidRest(h) - 0.03) / (LID_SHUT - 0.03);                            // closedness at rest
/* eyelids: keys = [[t, closedness]...]; starts and ends at rest closedness */
function lids(T, h, keys) { const k = keys.map(q => [q[0], lidF(h, q[1])].concat(q.length > 2 ? [q[2]] : [])); LR(s => add(T, h + '_lid' + s, 'sy', k)); }
function blink(T, h, t, d) { d = d || 0.16; const c0 = lid0(h); lids(T, h, [[t, c0], [t + d * 0.35, 1, 'in'], [t + d * 0.5, 1], [t + d, c0, 'out']]); }
/* irises: keys = [[t, dx, dy]...] in units of the eyeball range (1 = to the edge) */
function eyes(T, h, keys) { const R = HEADS[h].range; LR(s => { add(T, h + '_iris' + s, 'x', keys.map(q => [q[0], q[1] * R].concat(q[3] ? [q[3]] : []))); add(T, h + '_iris' + s, 'y', keys.map(q => [q[0], q[2] * R].concat(q[3] ? [q[3]] : []))); }); }
/* brows: keys = [[t, dy, frown]] frown > 0 = inner ends down (angry), < 0 = inner ends up (worried) */
function brows(T, h, keys) { add(T, h + '_browL', 'y', keys.map(q => [q[0], q[1]])); add(T, h + '_browR', 'y', keys.map(q => [q[0], q[1]]));
  add(T, h + '_browL', 'rot', keys.map(q => [q[0], q[2]])); add(T, h + '_browR', 'rot', keys.map(q => [q[0], -q[2]])); }
/* ears: keys = [[t, perk]] perk > 0 = upright (towards vertical), < 0 = flattened outward */
function ears(T, h, keys) { add(T, h + '_earL', 'rot', keys.map(q => [q[0], q[1]].concat(q[2] ? [q[2]] : []))); add(T, h + '_earR', 'rot', keys.map(q => [q[0], -q[1]].concat(q[2] ? [q[2]] : []))); }
/* jaw: keys = [[t, open 0..1(+)]], open 1 = the full painted-mouth allowance of that head */
function jaw(T, h, keys, tilt) { const D = HEADS[h].D; add(T, h + '_jaw', 'y', keys.map(q => [q[0], q[1] * D].concat(q[2] ? [q[2]] : []))); if (tilt) add(T, h + '_jaw', 'rot', keys.map(q => [q[0], Math.max(0, q[1]) * tilt].concat(q[2] ? [q[2]] : []))); }
/* one bark: pull back, thrust 5 % forward with the jaw open, snap shut; the ears and tag follow by their springs */
function bark(T, h, t, p, ev) {
  p = p || 1;
  add(T, h + '_head', 'y', [[t, 0], [t + 0.07, -4.5 * p, 'out'], [t + 0.15, 9 * p, 'quadIn'], [t + 0.26, 2.5 * p, 'sine'], [t + 0.34, -1 * p, 'sine'], [t + 0.42, 0, 'sine']]);
  add(T, h + '_head', 'sx', [[t, 1], [t + 0.07, 1.015, 'out'], [t + 0.15, 0.97, 'quadIn'], [t + 0.26, 1.01, 'sine'], [t + 0.42, 1, 'sine']]);
  add(T, h + '_head', 'sy', [[t, 1], [t + 0.07, 0.975, 'out'], [t + 0.15, 1.05, 'quadIn'], [t + 0.26, 0.995, 'sine'], [t + 0.42, 1, 'sine']]);
  jaw(T, h, [[t, 0], [t + 0.08, 0], [t + 0.15, 0.95 * p, 'out'], [t + 0.22, 0.75 * p], [t + 0.3, 0, 'quadIn'], [t + 0.36, 0.08], [t + 0.42, 0, 'sine']]);
  brows(T, h, [[t, 0, 0], [t + 0.15, -2.5, 0], [t + 0.42, 0, 0]]);
  if (ev) ev.push([t + 0.15, 'sfx', 'bark_' + h, { birKez: false }]);
}
/* paw: lift and slam on the lintel (dust), or a drum of the four toes */
function pawSlam(T, s, t, p, ev) {
  p = p || 1; const pw = 'paw' + s;
  add(T, pw, 'y', [[t, 0], [t + 0.12, -14 * p, 'out'], [t + 0.2, -15 * p], [t + 0.27, 2, 'quadIn'], [t + 0.36, -1.5, 'sine'], [t + 0.46, 0, 'sine']]);
  add(T, pw, 'sy', [[t, 1], [t + 0.12, 1.05, 'out'], [t + 0.27, 0.9, 'quadIn'], [t + 0.36, 1.02, 'sine'], [t + 0.46, 1, 'sine']]);
  add(T, pw, 'sx', [[t, 1], [t + 0.12, 0.97, 'out'], [t + 0.27, 1.08, 'quadIn'], [t + 0.36, 0.99, 'sine'], [t + 0.46, 1, 'sine']]);
  add(T, 'dust' + s, 'alpha', [[t + 0.26, 0], [t + 0.3, 0.85], [t + 0.62, 0, 'out']]);
  add(T, 'dust' + s, 'sx', [[t + 0.26, 0.6], [t + 0.62, 1.35, 'out']]); add(T, 'dust' + s, 'sy', [[t + 0.26, 0.5], [t + 0.62, 1.1, 'out']]);
  add(T, 'dust' + s, 'y', [[t + 0.26, 0], [t + 0.62, -10, 'out']]);
  if (ev) ev.push([t + 0.27, 'fx', 'pati', { part: pw, taraf: s }]);
}
function toeDrum(T, s, t, gap, p) {
  gap = gap || 0.07; p = p || 1;
  for (let i = 1; i <= 4; i++) { const tt = t + (s === 'L' ? i - 1 : 4 - i) * gap, tp = 'paw' + s + '_toe' + i;
    add(T, tp, 'y', [[tt, 0], [tt + 0.06, -4 * p, 'out'], [tt + 0.11, 0.6, 'quadIn'], [tt + 0.16, 0, 'sine']]);
    add(T, tp, 'sy', [[tt, 1], [tt + 0.06, 0.88, 'out'], [tt + 0.11, 1.03, 'quadIn'], [tt + 0.16, 1, 'sine']]); }
}
/* v0.4.0 body weight: keys = [[t, dy, rot?]...] on the body (it carries the necks and heads; the paws stay planted on the lintel,
   so the dog's weight shows without any foot sliding). dy > 0 = down toward the board. */
function bodyMove(T, keys) { add(T, 'body', 'y', keys.map(q => [q[0], q[1]].concat(q[3] ? [q[3]] : [])));
  if (keys.some(q => q[2])) add(T, 'body', 'rot', keys.map(q => [q[0], q[2] || 0].concat(q[3] ? [q[3]] : []))); }
/* tail wag: n swings of +-a degrees from t over dur */
function wag(T, t, dur, n, a) { const k = [[t, 0]]; for (let i = 1; i <= n; i++) k.push([t + dur * (i - 0.5) / n, (i % 2 ? a : -a) * (i === n ? 0.6 : 1), 'sine']); k.push([t + dur, 0, 'sine']); add(T, 'tail', 'rot', k); }
function lastKey(T) { let m = 0; for (const p of Object.values(T)) for (const ch of Object.values(p)) for (const L of (ch.layers || [ch])) m = Math.max(m, L[L.length - 1][0]); return m; }
/* one-shot clips grow to their last key (a trailing dust puff must not be cut); loops must close on their own duration */
function clip(dur, build, o) { const T = {}, ev = []; build(T, ev); const loop = o && o.loop, lk = lastKey(T);
  if (loop && lk > dur + 1e-6) throw new Error('loop keys run past dur: ' + lk + ' > ' + dur);
  const c = { dur: loop ? dur : r2(Math.max(dur, lk)), tracks: T }; if (ev.length) c.events = ev.sort((a, b) => a[0] - b[0]); return Object.assign(c, o || {}); }

const C = {};

// =========================================================================================== idle: 9.6 s loop, three characters
/* Snarl scans the reels left and right; Chomp pants in two bursts, swallows, drool grows and drips; Snooze's lids sink and the
   head nods down, then at ~8 s he jerks awake. Breathing (layer) is phase-shifted per head; Snarl blinks via the blink layer,
   Chomp blinks inside this loop at 2.1 and 6.9 s. The tail wags slowly. Nothing here is big: the board must stay the subject. */
C.idle = clip(9.6, (T, ev) => {
  eyes(T, 'snarl', [[0, 0, 0], [0.5, -0.55, 0.15, 'inOut'], [1.6, -0.55, 0.15], [2.3, 0.55, 0.15, 'inOut'], [3.5, 0.55, 0.15], [4.0, 0, 0, 'inOut'], [6.2, 0, 0], [6.6, 0.4, 0.35, 'inOut'], [7.8, 0.4, 0.35], [8.3, 0, 0, 'inOut'], [9.6, 0, 0]]);
  brows(T, 'snarl', [[0, 0, 0], [2.2, 0, 0], [2.4, 0.8, 4], [3.6, 0.8, 4], [4.0, 0, 0], [9.6, 0, 0]]);
  add(T, 'snarl_head', 'rot', [[0, 0], [0.6, -1.6, 'inOut'], [2.3, 1.4, 'inOut'], [4.0, 0, 'inOut'], [9.6, 0]]);
  // Chomp: panting, 3.2 Hz, two bursts
  const pant = [[0, 0]]; for (const [a, b] of [[0.2, 3.0], [4.9, 7.6]]) { for (let t = a; t < b - 0.01; t += 0.31) pant.push([t, 0], [t + 0.12, 0.2, 'out'], [t + 0.31, 0, 'sine']); }
  pant.push([9.6, 0]); jaw(T, 'chomp', pant);
  add(T, 'chomp_tongue', 'sy', [[0, 1], [0.2, 1.08, 'sine'], [3.0, 1.08], [3.3, 1, 'sine'], [4.9, 1], [5.1, 1.08, 'sine'], [7.6, 1.08], [7.9, 1, 'sine'], [9.6, 1]]);
  add(T, 'chomp_head', 'y', [[0, 0], [3.2, 0], [3.32, 1.4, 'out'], [3.5, -0.6, 'sine'], [3.7, 0, 'sine'], [9.6, 0]]);       // swallow
  add(T, 'chomp_collar', 'sy', [[0, 1], [3.3, 1], [3.4, 1.06, 'out'], [3.6, 1, 'sine'], [9.6, 1]]);
  blink(T, 'chomp', 2.1); blink(T, 'chomp', 6.9, 0.18);
  eyes(T, 'chomp', [[0, 0, 0], [3.9, 0, 0], [4.3, -0.5, 0.3, 'inOut'], [5.2, -0.5, 0.3], [5.6, 0, 0, 'inOut'], [9.6, 0, 0]]);
  add(T, 'chomp_drool', 'alpha', [[0.4, 0], [0.8, 1], [6.25, 1], [6.55, 0, 'in'], [9.6, 0]]);
  add(T, 'chomp_drool', 'sy', [[0.4, 0.3], [6.0, 1.9, 'sine'], [6.25, 2.2, 'in'], [6.55, 2.4]]);
  add(T, 'chomp_drool', 'y', [[6.15, 0], [6.55, 18, 'quadIn'], [6.56, 0]]);
  // Snooze: sinking lids, nodding head, startle
  lids(T, 'snooze', [[0, lid0('snooze')], [5.6, 0.88, 'inOut'], [7.95, 0.92], [8.05, 0.08, 'out'], [8.5, 0.15], [9.6, lid0('snooze'), 'inOut']]);
  add(T, 'snooze_head', 'y', [[0, 0], [5.6, 4, 'inOut'], [7.95, 4.5], [8.06, -3, 'out'], [8.35, 0.6, 'sine'], [8.7, 0, 'sine'], [9.6, 0]]);
  add(T, 'snooze_head', 'rot', [[0, 0], [5.6, 3, 'inOut'], [7.95, 3.4], [8.08, -1.5, 'out'], [8.6, 0, 'sine'], [9.6, 0]]);
  brows(T, 'snooze', [[0, 0, 0], [7.95, 1.2, 0], [8.06, -3, -5, 'out'], [8.8, 0, 0], [9.6, 0, 0]]);
  ears(T, 'snooze', [[0, 0], [7.95, -3], [8.08, 8, 'out'], [8.7, 0, 'sine'], [9.6, 0]]);
  eyes(T, 'snooze', [[0, 0, 0], [8.05, 0, 0], [8.15, 0.3, -0.4, 'out'], [8.9, 0.3, -0.4], [9.3, 0, 0, 'inOut'], [9.6, 0, 0]]);
  ev.push([8.05, 'fx', 'irkilme', { bas: 'snooze' }]);                 // no sound in the idle loop (it would repeat every 9.6 s)
  wag(T, 0, 9.6, 6, 10);
  // v0.4.0: the weight shifts slowly from side to side (body lean), Snarl's scanning turns the head further, Snooze nods deeper
  bodyMove(T, [[0, 0, 0], [2.4, 1.5, -1.1, 'inOut'], [4.8, 0, 0, 'inOut'], [7.2, 1.5, 1.1, 'inOut'], [9.6, 0, 0, 'inOut']]);
  add(T, 'snarl_head', 'rot', [[0, 0], [0.6, -1.6, 'inOut'], [2.3, 1.8, 'inOut'], [4.0, 0, 'inOut'], [9.6, 0]]);
  add(T, 'snooze_head', 'y', [[0, 0], [5.6, 3, 'inOut'], [7.95, 3.5], [8.06, -2, 'out'], [8.6, 0, 'sine'], [9.6, 0]]);
  add(T, 'chomp_head', 'rot', [[0, 0], [1.2, 2, 'inOut'], [3.0, -1.5, 'inOut'], [4.6, 0, 'inOut'], [9.6, 0]]);
}, { loop: true, layers: { breath: 1, blink: 1, look: 1 } });

// small idle overlays (fidgets): one at a time, every 2.5-5 s, chosen at random
C.ear_snarl = clip(0.42, T => add(T, 'snarl_earR', 'rot', [[0, 0], [0.06, -14, 'out'], [0.16, 5, 'sine'], [0.28, -2, 'sine'], [0.42, 0, 'sine']]));
C.ear_chomp = clip(0.5, T => { add(T, 'chomp_earL', 'rot', [[0, 0], [0.08, 12, 'out'], [0.22, -4, 'sine'], [0.5, 0, 'sine']]); add(T, 'chomp_earR', 'rot', [[0.06, 0], [0.14, -12, 'out'], [0.28, 4, 'sine'], [0.5, 0, 'sine']]); });
C.tap_L = clip(0.62, T => toeDrum(T, 'L', 0.02, 0.08));
C.tap_R = clip(0.62, T => toeDrum(T, 'R', 0.02, 0.08));
C.lick_chomp = clip(0.7, T => { jaw(T, 'chomp', [[0, 0], [0.12, 0.45, 'out'], [0.5, 0.4], [0.64, 0, 'sine'], [0.7, 0]]);
  add(T, 'chomp_tongue', 'x', [[0, 0], [0.18, -14, 'sine'], [0.36, 10, 'sine'], [0.54, 0, 'sine']]); add(T, 'chomp_tongue', 'y', [[0, 0], [0.18, -3, 'sine'], [0.54, 0, 'sine']]); });
C.blink_chomp = clip(0.2, T => blink(T, 'chomp', 0.01, 0.17));
C.blink_snooze = clip(0.42, T => blink(T, 'snooze', 0.01, 0.4));
C.look_snarl = clip(1.2, T => { add(T, 'snarl_head', 'rot', [[0, 0], [0.25, 5, 'out'], [0.85, 5], [1.2, 0, 'inOut']]); eyes(T, 'snarl', [[0, 0, 0], [0.2, 0.9, 0.2, 'out'], [0.85, 0.9, 0.2], [1.2, 0, 0, 'inOut']]); });

// =========================================================================================== spin: heads drop their gaze to their reel
C.spin = clip(0.7, T => {
  for (const h of HN) { const l = HEADS[h].late;
    add(T, h + '_head', 'y', [[l, 0], [l + 0.12, -2, 'out'], [l + 0.32, 4, 'sine'], [0.7, 3, 'sine']]);
    eyes(T, h, [[l, 0, 0], [l + 0.16, 0, 0.85, 'out'], [0.7, 0, 0.8]]);
    ears(T, h, [[l, 0], [l + 0.14, 10, 'out'], [l + 0.3, 7, 'sine'], [0.7, 8, 'sine']]);
    if (h === 'snooze') lids(T, h, [[0, lid0(h)], [l + 0.1, 0.2, 'out'], [0.7, 0.25]]); }
  wag(T, 0, 0.7, 2, 8);
  bodyMove(T, [[0, 0], [0.1, -4, 0, 'out'], [0.3, 6, 0, 'quadIn'], [0.45, 2.5, 0, 'sine'], [0.7, 3.5, 0, 'sine']]);
}, { layers: { look: 0, blink: 1, breath: 1 }, fade: 0.1 });
// reels running (held): the pupils follow the strip (8 Hz jitter), ears up, the snout a little lower
C.reels = clip(0.5, T => {
  for (const h of HN) { const R = HEADS[h].range, ph = HEADS[h].i * 0.04;
    add(T, h + '_head', 'y', [[0, 3], [0.5, 3]]); ears(T, h, [[0, 8], [0.5, 8]]);
    if (h === 'snarl') bodyMove(T, [[0, 3.5], [0.25, 3], [0.5, 3.5]]);
    const j = []; for (let i = 0; i <= 4; i++) j.push([Math.min(0.5, i * 0.125 + (i && i < 4 ? ph : 0)), (i % 2 ? 0.55 : 0.85)]);
    LR(s => add(T, h + '_iris' + s, 'y', j.map(q => [q[0], q[1] * R]))); }
  lids(T, 'snooze', [[0, 0.25], [0.5, 0.25]]);
}, { loop: true, layers: { look: 0, blink: 1, breath: 1 }, fade: 0.15 });

// =========================================================================================== bone grabs (one per head, own style)
/* Shared timeline: anticipation (head pulls back) -> lunge into the reel with the jaw open -> BITE (event `isirik`: the scene removes
   the bone and plays the crunch) -> back up -> gulp (collar and tag hop) -> tag beat (event `kunye`: the scene writes the new number).
   The other two heads glance at the grabber (jealous: eyes sideways, brows down); Chomp licks his lips when he is not the grabber. */
function jealous(T, h, grabber, t0, t1) {
  const dir = Math.sign(HEADS[grabber].i - HEADS[h].i), l = HEADS[h].late;
  eyes(T, h, [[t0 + l, 0, 0], [t0 + l + 0.12, dir * 0.9, 0.2, 'out'], [t1, dir * 0.9, 0.2], [t1 + 0.2, 0, 0, 'sine']]);
  brows(T, h, [[t0 + l, 0, 0], [t0 + l + 0.14, 1.5, 6, 'out'], [t1, 1.5, 6], [t1 + 0.2, 0, 0, 'sine']]);
  add(T, h + '_head', 'rot', [[t0 + l, 0], [t0 + l + 0.18, dir * 3, 'out'], [t1, dir * 3], [t1 + 0.2, 0, 'sine']]);
}
function gulpTag(T, h, tg, tb, ev) {
  add(T, h + '_collar', 'sy', [[tg, 1], [tg + 0.06, 1.1, 'out'], [tg + 0.16, 0.97, 'sine'], [tg + 0.26, 1, 'sine']]);
  add(T, h + '_head', 'y', [[tg, 0], [tg + 0.07, 2.5, 'out'], [tg + 0.16, -1, 'sine'], [tg + 0.26, 0, 'sine']]);
  add(T, h + '_tag', 'y', [[tg, 0], [tg + 0.07, -5, 'out'], [tg + 0.17, 1, 'quadIn'], [tg + 0.26, 0, 'sine']]);
  add(T, h + '_tag', 'sx', [[tb, 1], [tb + 0.08, 1.28, 'out'], [tb + 0.2, 0.96, 'sine'], [tb + 0.3, 1, 'sine']]);
  add(T, h + '_tag', 'sy', [[tb, 1], [tb + 0.08, 1.28, 'out'], [tb + 0.2, 0.96, 'sine'], [tb + 0.3, 1, 'sine']]);
  ev.push([tg, 'sfx', 'dog_gulp'], [tb, 'fx', 'kunye', { bas: h, part: h + '_num' }]);
}
// Snarl: one hard snap, 140 ms, no fuss
C.grab_snarl = clip(0.86, (T, ev) => {
  const h = 'snarl';
  add(T, h + '_head', 'y', [[0, 0], [0.09, -11, 'out'], [0.22, 44, 'quadIn'], [0.27, 39, 'out'], [0.44, -8, 'sine'], [0.54, 2.5, 'sine'], [0.64, 0, 'sine']]);
  add(T, h + '_head', 'sy', [[0, 1], [0.09, 0.93, 'out'], [0.2, 1.07, 'quadIn'], [0.25, 0.9, 'out'], [0.36, 1.04, 'sine'], [0.46, 0.98, 'sine'], [0.56, 1, 'sine']]);
  add(T, h + '_head', 'sx', [[0, 1], [0.2, 0.97, 'quadIn'], [0.25, 1.06, 'out'], [0.36, 0.99, 'sine'], [0.5, 1, 'sine']]);
  add(T, h + '_neck', 'y', [[0, 0], [0.22, 20, 'quadIn'], [0.46, 0, 'sine']]);
  jaw(T, h, [[0, 0], [0.08, 0], [0.18, 1, 'out'], [0.22, 1], [0.245, -0.05, 'quadIn'], [0.3, 0.04], [0.38, 0, 'sine']], 4);
  brows(T, h, [[0, 0, 0], [0.1, 2, 8, 'out'], [0.3, 2, 8], [0.5, 0, 0, 'sine']]);
  eyes(T, h, [[0, 0, 0], [0.08, 0, 1, 'out'], [0.3, 0, 1], [0.5, 0, 0, 'sine']]);
  ears(T, h, [[0, 0], [0.08, -8, 'out'], [0.3, -6], [0.55, 0, 'sine']]);
  ev.push([0.22, 'sfx', 'bone_grab_snarl'], [0.235, 'fx', 'isirik', { bas: h, part: h + '_mouth' }]);
  gulpTag(T, h, 0.5, 0.6, ev);
  jealous(T, 'chomp', h, 0.06, 0.6); jealous(T, 'snooze', h, 0.06, 0.6);
  jaw(T, 'chomp', [[0.5, 0], [0.58, 0.35, 'out'], [0.74, 0, 'sine']]);
  add(T, 'chomp_tongue', 'x', [[0.5, 0], [0.62, -12, 'sine'], [0.78, 0, 'sine']]);
}, { layers: { look: 0, blink: 0, breath: 0.5 } });
// Chomp: tongue first, licks the bone in, chews twice
C.grab_chomp = clip(1.16, (T, ev) => {
  const h = 'chomp';
  add(T, h + '_head', 'y', [[0, 0], [0.11, -10, 'out'], [0.3, 40, 'sine'], [0.38, 37], [0.58, -8, 'sine'], [0.68, 2, 'sine'], [0.78, 0, 'sine']]);
  add(T, h + '_head', 'sy', [[0, 1], [0.11, 0.93, 'out'], [0.3, 1.06, 'sine'], [0.38, 0.91, 'out'], [0.5, 1.04, 'sine'], [0.62, 0.99, 'sine'], [0.72, 1, 'sine']]);
  add(T, h + '_neck', 'y', [[0, 0], [0.3, 18, 'sine'], [0.6, 0, 'sine']]);
  jaw(T, h, [[0, 0], [0.1, 0.2], [0.26, 1, 'out'], [0.34, 1], [0.38, 0, 'quadIn'], [0.48, 0.55, 'out'], [0.56, 0, 'quadIn'], [0.66, 0.5, 'out'], [0.74, 0, 'quadIn'], [0.8, 0]]);
  add(T, h + '_tongue', 'y', [[0, 0], [0.12, 0], [0.26, 12, 'out'], [0.34, 12], [0.38, 0, 'quadIn']]);
  add(T, h + '_tongue', 'sy', [[0, 1], [0.12, 1], [0.26, 1.55, 'out'], [0.34, 1.5], [0.38, 1, 'quadIn']]);
  add(T, h + '_tongue', 'x', [[0, 0], [0.26, -18, 'out'], [0.36, -10], [0.42, 0, 'sine']]);
  lids(T, h, [[0, 0], [0.36, 0], [0.42, 0.55, 'out'], [0.76, 0.55], [0.86, 0, 'sine']]);          // eyes half shut while chewing: bliss
  brows(T, h, [[0, 0, 0], [0.1, -2.5, -5, 'out'], [0.36, -2.5, -5], [0.5, 0, 0, 'sine']]);
  ears(T, h, [[0, 0], [0.1, 10, 'out'], [0.4, 6], [0.8, 0, 'sine']]);
  ev.push([0.36, 'sfx', 'bone_grab_chomp'], [0.38, 'fx', 'isirik', { bas: h, part: h + '_mouth' }], [0.56, 'fx', 'cigne', { bas: h }], [0.74, 'fx', 'cigne', { bas: h }]);
  gulpTag(T, h, 0.84, 0.94, ev);
  jealous(T, 'snarl', h, 0.08, 0.9); jealous(T, 'snooze', h, 0.08, 0.9);
  wag(T, 0.3, 0.8, 3, 14);
}, { layers: { look: 0, blink: 0, breath: 0.5 } });
// Snooze: yawns, the bone more or less falls into the open mouth, a lazy late chomp
C.grab_snooze = clip(1.3, (T, ev) => {
  const h = 'snooze';
  add(T, h + '_head', 'y', [[0, 0], [0.2, -7, 'sine'], [0.5, 33, 'sine'], [0.62, 33], [0.68, 29, 'out'], [0.96, -5, 'sine'], [1.08, 1.5, 'sine'], [1.2, 0, 'sine']]);
  add(T, h + '_head', 'rot', [[0, 0], [0.2, -3, 'sine'], [0.6, 2, 'sine'], [1.0, 0, 'sine']]);
  add(T, h + '_neck', 'y', [[0, 0], [0.5, 14, 'sine'], [0.98, 0, 'sine']]);
  jaw(T, h, [[0, 0], [0.16, 0], [0.44, 1.1, 'sine'], [0.62, 1.1], [0.67, -0.05, 'quadIn'], [0.74, 0.05], [0.8, 0, 'sine']], 3);
  lids(T, h, [[0, lid0(h)], [0.2, 0.85, 'sine'], [0.62, 0.9], [0.7, 0.3, 'out'], [0.9, 0.35], [1.2, lid0(h), 'sine']]);
  brows(T, h, [[0, 0, 0], [0.3, -2, -4, 'sine'], [0.62, -2, -4], [0.7, -3.5, -6, 'out'], [1.1, 0, 0, 'sine']]);
  ears(T, h, [[0, 0], [0.62, -4], [0.7, 6, 'out'], [1.0, 0, 'sine']]);
  ev.push([0.2, 'sfx', 'woof_snooze', { yawn: true }], [0.64, 'sfx', 'bone_grab_snooze'], [0.67, 'fx', 'isirik', { bas: h, part: h + '_mouth' }]);
  gulpTag(T, h, 0.92, 1.0, ev);
  jealous(T, 'snarl', h, 0.1, 0.95); jealous(T, 'chomp', h, 0.1, 0.95);
}, { layers: { look: 0, blink: 0, breath: 0.5 } });

// tag overlays (play with { ek: true }): the numeral changed (tag beat) / the base-game tags empty at the spin start
for (const h of HN) C['tag_' + h] = clip(0.5, (T, ev) => {
  add(T, h + '_tag', 'rot', [[0, 0], [0.06, 14, 'out'], [0.2, -9, 'sine'], [0.34, 4.5, 'sine'], [0.5, 0, 'sine']]);
  add(T, h + '_tag', 'sx', [[0, 1], [0.08, 1.22, 'out'], [0.22, 0.97, 'sine'], [0.34, 1, 'sine']]); add(T, h + '_tag', 'sy', [[0, 1], [0.08, 1.22, 'out'], [0.22, 0.97, 'sine'], [0.34, 1, 'sine']]);
  ev.push([0.06, 'fx', 'kunye', { bas: h, part: h + '_num' }]);
});
C.tags_clear = clip(0.46, (T, ev) => {
  for (const h of HN) { const t = HEADS[h].i * 0.05;
    add(T, h + '_tag', 'sx', [[t, 1], [t + 0.12, 0.72, 'in'], [t + 0.3, 1.04, 'out'], [t + 0.4, 1, 'sine']]);
    add(T, h + '_tag', 'sy', [[t, 1], [t + 0.12, 0.72, 'in'], [t + 0.3, 1.04, 'out'], [t + 0.4, 1, 'sine']]);
    add(T, h + '_tag', 'y', [[t, 0], [t + 0.12, -3, 'in'], [t + 0.3, 0.5, 'out'], [t + 0.4, 0, 'sine']]);
    ev.push([t + 0.12, 'fx', 'kunye_bos', { bas: h, part: h + '_num' }]); }
});

// =========================================================================================== anticipation (held): lean in, sniff
/* 2 BONUS visible: all three lean toward the board, noses pump (sniff), Chomp drools, the paws drum the lintel, the tail goes fast. */
C.anticipate = clip(1.2, (T, ev) => {
  for (const h of HN) { const H = HEADS[h], ph = H.i * 0.13;
    add(T, h + '_head', 'y', [[0, 7], [1.2, 7]]);
    add(T, h + '_head', 'rot', [[0, -H.side * 3], [1.2, -H.side * 3]]);
    const sn = [[0, 1]]; for (let t = ph; t < 1.2 - 0.12; t += 0.3) sn.push([t, 1], [t + 0.07, 1.03, 'out'], [t + 0.15, 1, 'sine']); sn.push([1.2, 1]);
    add(T, h + '_head', 'sy', sn.map(q => [Math.min(1.2, q[0]), q[1]].concat(q[2] ? [q[2]] : [])));
    ears(T, h, [[0, 12], [1.2, 12]]);
    eyes(T, h, [[0, -H.side * 0.4, 0.9], [1.2, -H.side * 0.4, 0.9]]);
    brows(T, h, [[0, -2, -3], [1.2, -2, -3]]); }
  lids(T, 'snooze', [[0, 0.15], [1.2, 0.15]]);
  add(T, 'chomp_drool', 'alpha', [[0, 1], [1.2, 1]]); add(T, 'chomp_drool', 'sy', [[0, 1.6], [0.6, 2.1, 'sine'], [1.2, 1.6, 'sine']]);
  jaw(T, 'chomp', [[0, 0.15], [1.2, 0.15]]);
  toeDrum(T, 'L', 0.0, 0.07); toeDrum(T, 'R', 0.28, 0.07); toeDrum(T, 'L', 0.56, 0.07); toeDrum(T, 'R', 0.82, 0.07);
  const w = [[0, 0]]; for (let i = 1; i <= 8; i++) w.push([i * 0.15, i % 2 ? 18 : -14, 'sine']); w[8] = [1.2, 0, 'sine']; add(T, 'tail', 'rot', w);
  ev.push([0, 'fx', 'koklama', { sfx: 'dog_sniff' }]);                  // a loop event fires every 1.2 s: the scene decides whether to play the sniff
}, { loop: true, fade: 0.25, layers: { look: 0, blink: 1, breath: 0.4 } });

// =========================================================================================== win reactions
// 3 of a kind (heads 0-1 passed): Snarl and Chomp bark; Snooze turns his head toward them, a beat late
C.bark2 = clip(0.95, (T, ev) => {
  bark(T, 'snarl', 0.02, 0.9, ev); bark(T, 'chomp', 0.14, 1.1, ev);
  bodyMove(T, [[0, 0], [0.08, -3, -0.6, 'out'], [0.2, 4, -0.4, 'quadIn'], [0.34, -1.5, 0.3, 'sine'], [0.5, 1, 0, 'sine'], [0.68, 0, 0, 'sine']]);
  add(T, 'snooze_head', 'rot', [[0.2, 0], [0.4, -6, 'out'], [0.7, -6], [0.95, 0, 'sine']]);
  eyes(T, 'snooze', [[0.2, 0, 0], [0.34, -0.9, 0, 'out'], [0.72, -0.9, 0], [0.95, 0, 0, 'sine']]);
  lids(T, 'snooze', [[0.2, lid0('snooze')], [0.3, 0.2, 'out'], [0.75, 0.25], [0.95, lid0('snooze'), 'sine']]);
  wag(T, 0.1, 0.8, 3, 14);
}, { layers: { look: 0, blink: 1, breath: 1 } });
// 4-5 of a kind (all three passed): bark in a row, Snooze a sleepy "vuf" last
C.bark3 = clip(1.05, (T, ev) => {
  bark(T, 'snarl', 0.02, 0.9, ev); bark(T, 'chomp', 0.14, 1.1, ev); bark(T, 'snooze', 0.42, 0.7, ev);
  bodyMove(T, [[0, 0], [0.08, -3.5, -0.7, 'out'], [0.2, 5, -0.4, 'quadIn'], [0.34, -1, 0.3, 'sine'], [0.48, 3, 0.6, 'quadIn'], [0.62, -1, 0, 'sine'], [0.8, 0, 0, 'sine']]);
  lids(T, 'snooze', [[0.3, lid0('snooze')], [0.42, 0.15, 'out'], [0.8, 0.2], [1.05, lid0('snooze'), 'sine']]);
  wag(T, 0.1, 0.9, 4, 16);
}, { layers: { look: 0, blink: 1, breath: 1 } });
// BIG / MEGA: Chomp flings his tongue side to side, the three bark twice, the tail thumps
C.react_big = clip(1.6, (T, ev) => {
  bark(T, 'snarl', 0.04, 1, ev); bark(T, 'chomp', 0.16, 1.2, ev); bark(T, 'snooze', 0.36, 0.8, ev);
  bodyMove(T, [[0, 0], [0.1, 5, 0, 'out'], [0.26, -8, 0, 'quadOut'], [0.42, 4, 0, 'quadIn'], [0.56, -2, 0, 'sine'], [0.72, -4, -1.5, 'sine'], [0.86, -4, 1.5, 'sine'], [1.0, -4, -1.2, 'sine'], [1.14, -3, 1, 'sine'], [1.34, 0, 0, 'sine']]);
  toeDrum(T, 'L', 0.3, 0.06); toeDrum(T, 'R', 0.42, 0.06);
  jaw(T, 'chomp', [[0.6, 0], [0.7, 0.8, 'out'], [1.2, 0.8], [1.34, 0, 'sine']]);
  add(T, 'chomp_head', 'rot', [[0.6, 0], [0.72, -8, 'sine'], [0.86, 8, 'sine'], [1.0, -7, 'sine'], [1.14, 6, 'sine'], [1.3, 0, 'sine']]);
  add(T, 'chomp_head', 'x', [[0.6, 0], [0.72, -3, 'sine'], [0.86, 3, 'sine'], [1.0, -3, 'sine'], [1.14, 2, 'sine'], [1.3, 0, 'sine']]);
  add(T, 'chomp_tongue', 'sy', [[0.6, 1], [0.7, 1.6, 'out'], [1.2, 1.6], [1.34, 1, 'sine']]);
  add(T, 'chomp_tongue', 'y', [[0.6, 0], [0.7, 8, 'out'], [1.2, 8], [1.34, 0, 'sine']]);
  lids(T, 'chomp', [[0.6, 0], [0.7, 0.6, 'out'], [1.2, 0.6], [1.34, 0, 'sine']]);
  bark(T, 'snarl', 0.92, 0.8, ev); bark(T, 'snooze', 1.12, 0.6, ev);
  wag(T, 0.0, 1.6, 8, 22);
  ev.push([0.7, 'fx', 'salya', { part: 'chomp_mouth' }]);
}, { layers: { look: 0, blink: 0, breath: 1 } });
// EPIC / MAX: the whole dog hops (-3 % of the screen), both paws pound the lintel, dust, then a three-voice howl
C.react_epic = clip(2.1, (T, ev) => {
  add(T, '$root', 'y', [[0, 0], [0.12, 4, 'out'], [0.3, -21, 'quadOut'], [0.46, 2, 'quadIn'], [0.56, -2, 'sine'], [0.66, 0, 'sine']]);
  add(T, '$root', 'sy', [[0, 1], [0.12, 0.96, 'out'], [0.3, 1.03, 'quadOut'], [0.46, 0.95, 'quadIn'], [0.58, 1.01, 'sine'], [0.7, 1, 'sine']]);
  pawSlam(T, 'L', 0.32, 1, ev); pawSlam(T, 'R', 0.34, 1, ev); pawSlam(T, 'L', 0.8, 0.8, ev); pawSlam(T, 'R', 0.82, 0.8, ev);
  for (const h of HN) { const l = HEADS[h].late, H = HEADS[h];
    add(T, h + '_head', 'y', [[1.0 + l, 0], [1.2 + l, -6, 'out'], [1.85, -6], [2.05, 0, 'sine']]);
    add(T, h + '_head', 'rot', [[1.0 + l, 0], [1.2 + l, H.side * 6, 'out'], [1.85, H.side * 6], [2.05, 0, 'sine']]);
    const vib = [[1.0 + l, 1]]; for (let t = 1.25 + l; t < 1.8; t += 0.09) vib.push([t, 1.025, 'sine'], [t + 0.045, 1, 'sine']); vib.push([2.05, 1]);
    add(T, h + '_head', 'sy', vib);
    jaw(T, h, [[1.0 + l, 0], [1.22 + l, 1.05, 'out'], [1.82, 1.0], [2.0, 0, 'sine']], 2);
    lids(T, h, [[1.0 + l, lid0(h)], [1.2 + l, 0.95, 'out'], [1.85, 0.95], [2.05, lid0(h), 'sine']]);
    brows(T, h, [[1.0 + l, 0, 0], [1.2 + l, -3, -6, 'out'], [1.85, -3, -6], [2.05, 0, 0, 'sine']]);
    ears(T, h, [[0, 0], [0.3, -10, 'out'], [0.5, 6, 'sine'], [0.7, 0, 'sine']]); }
  wag(T, 0, 2.1, 10, 24);
  ev.push([0.46, 'fx', 'sarsinti', { guc: 4 }], [1.2, 'fx', 'uluma', { bas: 'hepsi' }], [1.2, 'fx', 'lav', { guc: 1 }]);
}, { layers: { look: 0, blink: 0, breath: 0 } });

// =========================================================================================== bonus trigger: the three-voice howl
C.bonus_trigger = clip(2.1, (T, ev) => {
  for (const h of HN) { const l = [0, 0.08, 0.22][HEADS[h].i], H = HEADS[h];
    add(T, h + '_head', 'y', [[0, 0], [0.14 + l, 3, 'out'], [0.42 + l, -8, 'sine'], [1.7, -8], [2.0, 0, 'sine']]);
    add(T, h + '_head', 'rot', [[0, 0], [0.42 + l, H.side * 8, 'sine'], [1.7, H.side * 8], [2.0, 0, 'sine']]);
    const vib = [[0.42 + l, 1]]; for (let t = 0.5 + l; t < 1.66; t += 0.08) vib.push([t, 1.03, 'sine'], [t + 0.04, 1, 'sine']); vib.push([2.0, 1]);
    add(T, h + '_head', 'sy', vib);
    jaw(T, h, [[0, 0], [0.18 + l, 0], [0.48 + l, 1.15, 'sine'], [1.65, 1.1], [1.9, 0, 'sine']], 2);
    lids(T, h, [[0, lid0(h)], [0.4 + l, 0.97, 'sine'], [1.66, 0.97], [1.9, lid0(h), 'sine']]);
    brows(T, h, [[0, 0, 0], [0.42 + l, -3.5, -7, 'sine'], [1.7, -3.5, -7], [2.0, 0, 0, 'sine']]);
    ears(T, h, [[0, 0], [0.3 + l, -12, 'out'], [1.7, -10], [2.0, 0, 'sine']]); }
  pawSlam(T, 'L', 0.06, 1.1, ev); pawSlam(T, 'R', 0.2, 1.1, ev); pawSlam(T, 'L', 1.5, 0.9, ev); pawSlam(T, 'R', 1.6, 0.9, ev);
  wag(T, 0, 2.1, 10, 24);
  bodyMove(T, [[0, 0], [0.16, 6, 0, 'out'], [0.46, -9, 0, 'sine'], [1.68, -8, 0], [1.86, 3, 0, 'quadIn'], [2.0, -1, 0, 'sine'], [2.1, 0, 0, 'sine']]);
  ev.push([0.33, 'fx', 'sarsinti', { guc: 6 }], [0.4, 'sfx', 'bonus_trigger'], [0.4, 'sfx', 'chain_rattle'], [0.45, 'fx', 'zincir', { guc: 1 }]);
}, { layers: { look: 0, blink: 0, breath: 0 }, fade: 0.08 });

// =========================================================================================== proud: the tags multiplied the win
/* v0.4.0: when the gauge stamps the multiplier, the three straighten up with pride: a small dip (anticipation), the body rises,
   chins up, ears perk, eyes to the gauge on the left (under the logo), Chomp's tongue out, the tail wags fast; then they settle. */
C.proud = clip(1.1, (T, ev) => {
  bodyMove(T, [[0, 0], [0.1, 3, 0, 'out'], [0.3, -7, -1, 'quadOut'], [0.8, -6, -1], [1.0, 1, 0, 'sine'], [1.1, 0, 0, 'sine']]);
  for (const h of HN) { const l = HEADS[h].late;
    add(T, h + '_head', 'rot', [[l, 0], [0.32 + l, -4 + HEADS[h].side * 2, 'out'], [0.8, -4 + HEADS[h].side * 2], [1.05, 0, 'sine']]);
    add(T, h + '_head', 'y', [[l, 0], [0.1 + l, 2, 'out'], [0.32 + l, -4, 'quadOut'], [0.8, -3.5], [1.05, 0, 'sine']]);
    eyes(T, h, [[l, 0, 0], [0.2 + l, -0.9, -0.1, 'out'], [0.8, -0.9, -0.1], [1.05, 0, 0, 'sine']]);
    ears(T, h, [[l, 0], [0.25 + l, 12, 'out'], [0.8, 10], [1.05, 0, 'sine']]);
    brows(T, h, [[l, 0, 0], [0.25 + l, -2.5, -3, 'out'], [0.8, -2.5, -3], [1.05, 0, 0, 'sine']]); }
  lids(T, 'snooze', [[0.2, lid0('snooze')], [0.4, 0.15, 'out'], [0.85, 0.2], [1.05, lid0('snooze'), 'sine']]);
  jaw(T, 'chomp', [[0.2, 0], [0.36, 0.55, 'out'], [0.85, 0.5], [1.02, 0, 'sine']]);
  add(T, 'chomp_tongue', 'sy', [[0.2, 1], [0.36, 1.4, 'out'], [0.85, 1.35], [1.02, 1, 'sine']]);
  wag(T, 0.05, 1.0, 6, 20);
}, { layers: { look: 0, blink: 1, breath: 1 } });

// =========================================================================================== meh: a dead spin (no bone, no win)
/* v0.2.0: the dog notices a spin that gave nothing, without drama (0.8 s): Snarl huffs through the nose (head dips, brows down),
   Chomp licks his lips and looks at the next reel, Snooze's lids sink a little further. The scene plays it on some dead spins. */
C.meh = clip(0.8, (T, ev) => {
  add(T, 'snarl_head', 'y', [[0, 0], [0.1, -3, 'out'], [0.22, 4, 'quadIn'], [0.4, 0, 'sine']]);
  brows(T, 'snarl', [[0, 0, 0], [0.12, 2, 7, 'out'], [0.5, 2, 7], [0.78, 0, 0, 'sine']]);
  jaw(T, 'chomp', [[0.1, 0], [0.22, 0.4, 'out'], [0.5, 0.35], [0.62, 0, 'sine']]);
  add(T, 'chomp_tongue', 'x', [[0.12, 0], [0.3, 12, 'sine'], [0.48, -8, 'sine'], [0.62, 0, 'sine']]);
  eyes(T, 'chomp', [[0, 0, 0], [0.16, 0.7, 0.4, 'out'], [0.6, 0.7, 0.4], [0.8, 0, 0, 'sine']]);
  lids(T, 'snooze', [[0, lid0('snooze')], [0.3, 0.72, 'sine'], [0.6, 0.72], [0.8, lid0('snooze'), 'sine']]);
  add(T, 'snooze_head', 'y', [[0, 0], [0.3, 3, 'sine'], [0.8, 0, 'sine']]);
}, { layers: { look: 0, blink: 1, breath: 1 } });

// =========================================================================================== miss: a tag was lost (base game, no win)
/* 0.9 s, understated: Snarl growls and turns his head away (teeth bared), Chomp's eyes go big and his ears drop, Snooze does not notice. */
C.miss = clip(0.9, (T, ev) => {
  add(T, 'snarl_head', 'rot', [[0, 0], [0.16, -7, 'out'], [0.6, -7], [0.9, 0, 'sine']]);
  add(T, 'snarl_head', 'x', [[0, 0], [0.16, -3, 'out'], [0.6, -3], [0.9, 0, 'sine']]);
  jaw(T, 'snarl', [[0, 0], [0.12, 0.22, 'out'], [0.55, 0.22], [0.75, 0, 'sine']]);
  const gr = [[0.12, 0]]; for (let t = 0.16; t < 0.52; t += 0.06) gr.push([t, 0.8, 'sine'], [t + 0.03, -0.8, 'sine']); gr.push([0.6, 0, 'sine']); add(T, 'snarl_head', 'y', gr);
  brows(T, 'snarl', [[0, 0, 0], [0.12, 2.5, 10, 'out'], [0.65, 2.5, 10], [0.9, 0, 0, 'sine']]);
  eyes(T, 'snarl', [[0, 0, 0], [0.12, -0.9, 0.3, 'out'], [0.6, -0.9, 0.3], [0.9, 0, 0, 'sine']]);
  LR(s => { add(T, 'chomp_iris' + s, 'sx', [[0.08, 1], [0.2, 1.3, 'out'], [0.62, 1.3], [0.86, 1, 'sine']]); add(T, 'chomp_iris' + s, 'sy', [[0.08, 1], [0.2, 1.3, 'out'], [0.62, 1.3], [0.86, 1, 'sine']]); });
  eyes(T, 'chomp', [[0.08, 0, 0], [0.2, 0, 0.6, 'out'], [0.62, 0, 0.6], [0.86, 0, 0, 'sine']]);
  ears(T, 'chomp', [[0.08, 0], [0.26, -14, 'out'], [0.62, -13], [0.88, 0, 'sine']]);
  brows(T, 'chomp', [[0.08, 0, 0], [0.22, -2, -8, 'out'], [0.62, -2, -8], [0.88, 0, 0, 'sine']]);
  add(T, 'chomp_head', 'y', [[0.08, 0], [0.3, 3, 'sine'], [0.62, 3], [0.88, 0, 'sine']]);
  ev.push([0.1, 'sfx', 'tag_lost']);
}, { layers: { look: 0, blink: 1, breath: 1 } });

// =========================================================================================== bonus stance (held) and Off the Leash (held)
C.bonus = clip(2.4, (T, ev) => {
  for (const h of HN) { const H = HEADS[h], ph = H.i * 0.2;
    add(T, h + '_head', 'y', [[0, -2], [0.6 + ph, -3.2, 'sine'], [1.2 + ph, -2, 'sine'], [1.8 + ph, -3.2, 'sine'], [2.4, -2, 'sine']]);
    ears(T, h, [[0, 9], [2.4, 9]]); brows(T, h, [[0, -1.5, -2], [2.4, -1.5, -2]]); }
  lids(T, 'snooze', [[0, 0.22], [2.4, 0.22]]);
  jaw(T, 'chomp', [[0, 0.18], [0.3, 0.26, 'sine'], [0.6, 0.18, 'sine'], [0.9, 0.26, 'sine'], [1.2, 0.18, 'sine'], [1.5, 0.26, 'sine'], [1.8, 0.18, 'sine'], [2.1, 0.26, 'sine'], [2.4, 0.18, 'sine']]);
  toeDrum(T, 'L', 0.4, 0.07, 0.7); toeDrum(T, 'R', 1.6, 0.07, 0.7);
  const w = [[0, 0]]; for (let i = 1; i <= 8; i++) w.push([i * 0.3, i % 2 ? 15 : -12, 'sine']); w[8] = [2.4, 0, 'sine']; add(T, 'tail', 'rot', w);
}, { loop: true, fade: 0.3, layers: { look: 1, blink: 1, breath: 1 } });
C.leash = clip(1.6, (T, ev) => {
  for (const h of HN) { const H = HEADS[h], ph = H.i * 0.13;
    add(T, h + '_head', 'y', [[0, -3], [0.4 + ph, -4.5, 'sine'], [0.8 + ph, -3, 'sine'], [1.2, -4.5, 'sine'], [1.6, -3, 'sine']]);
    ears(T, h, [[0, 13], [1.6, 13]]); brows(T, h, [[0, 2, 9], [1.6, 2, 9]]);
    LR(s => { add(T, h + '_glow' + s, 'alpha', [[0, 0.75], [0.4 + ph, 1, 'sine'], [0.8 + ph, 0.7, 'sine'], [1.6, 0.75, 'sine']]);
      add(T, h + '_glow' + s, 'sx', [[0, 1], [0.4 + ph, 1.2, 'sine'], [1.6, 1, 'sine']]); add(T, h + '_glow' + s, 'sy', [[0, 1], [0.4 + ph, 1.2, 'sine'], [1.6, 1, 'sine']]);
      add(T, h + '_iris' + s, 'sx', [[0, 0.75], [1.6, 0.75]]); add(T, h + '_iris' + s, 'sy', [[0, 0.75], [1.6, 0.75]]); });
    jaw(T, h, [[0, 0.2], [0.8, 0.3, 'sine'], [1.6, 0.2, 'sine']], 1); }
  lids(T, 'snooze', [[0, 0.05], [1.6, 0.05]]);
  const w = [[0, 0]]; for (let i = 1; i <= 8; i++) w.push([i * 0.2, i % 2 ? 20 : -16, 'sine']); w[8] = [1.6, 0, 'sine']; add(T, 'tail', 'rot', w);
}, { loop: true, fade: 0.3, layers: { look: 1, blink: 0, breath: 1 } });
// bonus total (held): full and happy. Tongues out, Chomp blissful, Snooze asleep (snore), Snarl almost smiles
C.full = clip(3.2, (T, ev) => {
  for (const h of HN) { jaw(T, h, [[0, 0.5], [3.2, 0.5]]); add(T, h + '_tongue', 'y', [[0, 11], [3.2, 11]]); add(T, h + '_tongue', 'sy', [[0, 1.75], [1.6, 1.9, 'sine'], [3.2, 1.75, 'sine']]); }
  lids(T, 'chomp', [[0, 0.55], [3.2, 0.55]]); lids(T, 'snarl', [[0, 0.35], [3.2, 0.35]]); brows(T, 'snarl', [[0, -1, -4], [3.2, -1, -4]]);
  lids(T, 'snooze', [[0, 1], [3.2, 1]]);
  add(T, 'snooze_head', 'y', [[0, 5], [1.6, 7, 'sine'], [3.2, 5, 'sine']]); add(T, 'snooze_head', 'rot', [[0, 4], [3.2, 4]]);
  add(T, 'snooze_head', 'sx', [[0, 1], [1.6, 1.02, 'sine'], [3.2, 1, 'sine']]);
  wag(T, 0, 3.2, 4, 8);
  ev.push([0.8, 'sfx', 'dog_snore']);
}, { loop: true, fade: 0.4, layers: { look: 0, blink: 0, breath: 1 } });
// leaving the bonus: shakes himself off (figure pulse, heads shake, ears flap by their springs)
C.shake_off = clip(0.95, (T, ev) => {
  add(T, '$root', 'sy', [[0, 1], [0.1, 0.97, 'out'], [0.24, 1.02, 'sine'], [0.38, 0.985, 'sine'], [0.52, 1.01, 'sine'], [0.66, 1, 'sine']]);
  for (const h of HN) { const l = HEADS[h].i * 0.04, a = 7 - HEADS[h].i;
    add(T, h + '_head', 'rot', [[l, 0], [l + 0.08, a, 'sine'], [l + 0.18, -a, 'sine'], [l + 0.28, a * 0.8, 'sine'], [l + 0.38, -a * 0.6, 'sine'], [l + 0.5, a * 0.3, 'sine'], [l + 0.64, 0, 'sine']]);
    add(T, h + '_head', 'x', [[l, 0], [l + 0.08, 2, 'sine'], [l + 0.18, -2, 'sine'], [l + 0.28, 1.6, 'sine'], [l + 0.38, -1, 'sine'], [l + 0.64, 0, 'sine']]);
    lids(T, h, [[l, lid0(h)], [l + 0.06, 1, 'out'], [l + 0.5, 1], [l + 0.64, lid0(h), 'sine']]); }
  ev.push([0.05, 'sfx', 'chain_rattle']);
}, { layers: { look: 0, blink: 0, breath: 1 } });

// =========================================================================================== long-idle tricks (>= 12 s without input; in turn)
/* karar: ajan - TASARIM 6c-9 asks Snarl to headbutt Snooze awake, but Chomp sits between them; the neighbour Chomp does the nudge. */
C.trick_nudge = clip(2.6, (T, ev) => {
  lids(T, 'snooze', [[0, lid0('snooze')], [0.6, 1, 'sine'], [1.42, 1], [1.5, 0.05, 'out'], [1.9, 0.1], [2.5, lid0('snooze'), 'sine']]);
  add(T, 'snooze_head', 'y', [[0, 0], [0.7, 6, 'sine'], [1.38, 6.5], [1.46, 1, 'out'], [1.7, 0, 'sine']]);
  add(T, 'snooze_head', 'rot', [[0, 0], [0.7, 4, 'sine'], [1.38, 4], [1.46, 9, 'out'], [1.62, -2, 'sine'], [1.8, 0, 'sine']]);
  add(T, 'snooze_head', 'x', [[1.38, 0], [1.46, 6, 'out'], [1.7, 0, 'sine']]);
  ev.push([0.3, 'sfx', 'dog_snore']);
  eyes(T, 'chomp', [[0.5, 0, 0], [0.7, 0.9, 0.1, 'out'], [1.6, 0.9, 0.1], [1.9, 0, 0, 'sine']]);
  add(T, 'chomp_head', 'x', [[0.9, 0], [1.2, -3, 'sine'], [1.38, 9, 'quadIn'], [1.5, 7, 'out'], [1.8, 0, 'sine']]);
  add(T, 'chomp_head', 'rot', [[0.9, 0], [1.2, -3, 'sine'], [1.38, 8, 'quadIn'], [1.5, 6, 'out'], [1.8, 0, 'sine']]);
  brows(T, 'snooze', [[1.42, 0, 0], [1.5, -3.5, -6, 'out'], [2.1, 0, 0, 'sine']]);
  ears(T, 'snooze', [[1.42, 0], [1.5, 10, 'out'], [1.9, 0, 'sine']]);
  ev.push([1.38, 'sfx', 'idle_headbutt'], [1.46, 'sfx', 'woof_snooze']);
  eyes(T, 'snarl', [[1.3, 0, 0], [1.45, 0.9, 0, 'out'], [2.2, 0.9, 0], [2.5, 0, 0, 'sine']]);
  brows(T, 'snarl', [[1.3, 0, 0], [1.45, 1.5, 6, 'out'], [2.2, 1.5, 6], [2.5, 0, 0, 'sine']]);
}, { layers: { look: 0, blink: 1, breath: 1 } });
C.trick_chew = clip(2.4, (T, ev) => {
  add(T, 'chomp_head', 'rot', [[0, 0], [0.3, -5, 'sine'], [2.0, -5], [2.3, 0, 'sine']]);
  add(T, 'chomp_tag', 'y', [[0, 0], [0.3, -12, 'sine'], [2.0, -12], [2.3, 0, 'sine']]);
  add(T, 'chomp_tag', 'rot', [[0, 0], [0.3, 10, 'sine'], [2.0, 10], [2.3, 0, 'sine']]);
  const ch = [[0, 0]]; for (let t = 0.35; t < 1.9; t += 0.3) ch.push([t, 0.45, 'out'], [t + 0.15, 0.05, 'quadIn']); ch.push([2.0, 0, 'sine']); jaw(T, 'chomp', ch);
  lids(T, 'chomp', [[0, 0], [0.3, 0.5, 'sine'], [2.0, 0.5], [2.3, 0, 'sine']]);
  eyes(T, 'snarl', [[0.4, 0, 0], [0.6, 0.9, 0.3, 'out'], [1.8, 0.9, 0.3], [2.1, 0, 0, 'sine']]);
  brows(T, 'snarl', [[0.4, 0, 0], [0.6, 1, 5, 'out'], [1.8, 1, 5], [2.1, 0, 0, 'sine']]);
  ev.push([0.35, 'sfx', 'chain_rattle', { kisa: true }]);
}, { layers: { look: 0, blink: 1, breath: 1 } });

// =========================================================================================== poke (tap on a head)
for (const h of HN) C['poke_' + h] = clip(0.62, (T, ev) => {
  const l = HEADS[h].late;
  add(T, h + '_earL', 'rot', [[l, 0], [l + 0.06, 12, 'out'], [l + 0.18, -4, 'sine'], [l + 0.34, 0, 'sine']]);
  add(T, h + '_head', 'y', [[l, 0], [l + 0.07, -2, 'out'], [l + 0.16, 3, 'quadIn'], [l + 0.34, 0, 'sine']]);
  add(T, h + '_head', 'sy', [[l, 1], [l + 0.07, 0.97, 'out'], [l + 0.16, 1.04, 'quadIn'], [l + 0.34, 1, 'sine']]);
  jaw(T, h, [[l, 0], [l + 0.1, 0], [l + 0.17, 0.6, 'out'], [l + 0.3, 0, 'quadIn']]);
  if (h === 'snooze') lids(T, h, [[0, lid0(h)], [l + 0.1, 0.1, 'out'], [0.62, lid0(h), 'sine']]);
  ev.push([l + 0.16, 'sfx', 'woof_' + h]);
}, { layers: { look: 1, blink: 1, breath: 1 } });

// ------------------------------------------------------------------------------------------- definition
const def = {
  name: 'maskot', size: BOX, base: [0, r2(158 - CY)], fade: 0.14,
  parts,
  layers: {
    breath: { period: 3.2, parts: { body: { sy: 0.014, y: -2.2 },
      snarl_head: { y: -1.3, lag: 0 }, chomp_head: { y: -1.5, lag: 0.33 }, snooze_head: { y: -1.1, lag: 0.62 },
      snarl_earL: { rot: 1.2, lag: 0.1 }, snarl_earR: { rot: -1.2, lag: 0.1 }, chomp_earL: { rot: 1.4, lag: 0.43 }, chomp_earR: { rot: -1.4, lag: 0.43 },
      snooze_earL: { rot: 1, lag: 0.72 }, snooze_earR: { rot: -1, lag: 0.72 }, pawL: { y: -0.8, lag: 0.05 }, pawR: { y: -0.8, lag: 0.05 } } },
    blink: { every: [2.4, 5.2], dur: 0.14, double: 0.15, parts: { snarl_lidL: { sy: lidF('snarl', 1) - 1 }, snarl_lidR: { sy: lidF('snarl', 1) - 1 } } },
    look: { origin: 'chomp_head', range: 420, speed: 8, wander: { every: [2.5, 6], amount: 0.6, hold: [0.6, 1.6] },
      parts: Object.assign({}, ...HN.map(h => ({ [h + '_irisL']: { x: HEADS[h].range * 0.55, y: HEADS[h].range * 0.45 }, [h + '_irisR']: { x: HEADS[h].range * 0.55, y: HEADS[h].range * 0.45 }, [h + '_head']: { rot: 2 } }))) },
  },
  initial: 'idle',
  states: {
    idle: { fidgets: [{ clip: 'ear_snarl', every: [2.5, 5] }, { clip: 'ear_chomp' }, { clip: 'tap_L' }, { clip: 'tap_R' }, { clip: 'lick_chomp' }, { clip: 'blink_chomp' }, { clip: 'blink_snooze' }, { clip: 'look_snarl' }] },
    spin: { next: 'reels' }, reels: { loop: true },
    grab_snarl: { priority: 2 }, grab_chomp: { priority: 2 }, grab_snooze: { priority: 2 },
    anticipate: { loop: true, priority: 1 },
    bark2: {}, bark3: {}, proud: {}, react_big: { priority: 2 }, react_epic: { priority: 2 },
    bonus_trigger: { priority: 3 },
    miss: {}, meh: {},
    bonus: { loop: true, priority: 1 }, leash: { loop: true, priority: 1 }, full: { loop: true, priority: 2 },
    shake_off: { priority: 2 },
    trick_nudge: {}, trick_chew: {},
    poke_snarl: {}, poke_chomp: {}, poke_snooze: {},
  },
  clips: C,
};
fs.writeFileSync(OUT, JSON.stringify(def) + '\n');
console.log('wrote ' + OUT + ': ' + parts.length + ' parts, ' + Object.keys(C).length + ' clips, ' + Object.keys(def.states).length + ' states, head scale ' + HS);
