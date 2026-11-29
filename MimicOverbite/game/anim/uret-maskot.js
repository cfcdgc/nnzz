#!/usr/bin/env node
/* Mimic Overbite (AW21): writes game/assets/maskot.json, the chest mimic as a kukla.js puppet.
     node game/anim/uret-maskot.js
   The puppet holds only what MOVES: the lid (upper jaw) with its seven tooth slots, the two eyes (ball, pupil, lid) behind
   the lid's round holes, the hinges, the chained tongue and the lock on the base. The board, the mouth floor and the chest
   body are the stage's objects put BETWEEN the parts (Kukla.araya): floor z -10 < board 0 < tongue 1..3 < body 4 < lock 5
   < teeth 8 < eyes 9..11 < lid 12 < hinges 13.
   Units: design px of the 1280 x 720 scene at the 76 px cell; origin = the board's centre (rows 0..5 span y -228..228).
   The lid is one rigid piece: it lifts (pre-tension), slams (the teeth bite into the top row), bounces and settles. It only
   translates, tilts at most 2.5 degrees and flattens a little (perspective of a lid swinging back); the body never bends. */
'use strict';
const fs = require('fs'), path = require('path');
const C = 76, GT = -3 * C, LIDB = GT - 25;                       // grid top, lid bottom (teeth hang 25 px below the lid)
const parts = [];
const P = o => parts.push(o);

P({ name: 'lid', tex: 'chest/lid', size: [610, 100], pivot: [0.5, 1], x: 0, y: LIDB, z: 12 });
for (let c = 0; c < 7; c++) P({ name: 'tooth' + c, parent: 'lid', slot: true, x: (c - 3) * C, y: -38, z: 8 });
for (const [s, x] of [['L', -112.6], ['R', 104.3]]) {
  P({ name: 'eye' + s, parent: 'lid', tex: 'chest/eye', size: [79, 54], pivot: [0.5, 0.5], x, y: -65, z: 9 });
  P({ name: 'pupil' + s, parent: 'eye' + s, tex: 'chest/pupil', size: [20, 34], pivot: [0.5, 0.5], x: 0, y: 3, z: 10 });
  P({ name: 'blink' + s, parent: 'eye' + s, tex: 'chest/eyelid', size: [79, 54], pivot: [0.5, 0], x: 0, y: -27, sy: 0.08, visible: false, z: 11 });
}
P({ name: 'hingeL', parent: 'lid', tex: 'chest/hinge', size: [40, 49], pivot: [0.5, 0.5], x: -301, y: -6, z: 13 });
P({ name: 'hingeR', parent: 'lid', tex: 'chest/hinge', size: [40, 49], pivot: [0.5, 0.5], x: 301, y: -6, sx: -1, z: 13 });
// the tongue: three links, each pivot 8 % from its top; the next link hangs from 88 % of the one above (12 % overlap)
// at rest the whole tongue sits ABOVE the mouth (behind the lid, clipped away by the stage's mouth mask) and slides down out of it
const TUP = 300;
P({ name: 'tongueA', parent: 'lid', tex: 'chest/tongue_A', size: [83, 123], pivot: [0.5, 0.08], x: 0, y: -62 - TUP, z: 1, hide: true, arc: [-30, 30] });
P({ name: 'tongueB', parent: 'tongueA', tex: 'chest/tongue_B', size: [62, 122], pivot: [0.5, 0.08], x: 0, y: 98, z: 2, dir: 90, len: 100, spring: { stiffness: 110, damping: 8, gain: 1, rotGain: 1, max: 26 } });
P({ name: 'tongueC', parent: 'tongueB', tex: 'chest/tongue_C', size: [67, 116], pivot: [0.5, 0.08], x: 0, y: 98, z: 3, dir: 90, len: 96, spring: { stiffness: 90, damping: 7, gain: 1.2, rotGain: 1, max: 28 } });
P({ name: 'lock', tex: 'chest/lock', size: [32, 29], pivot: [0.5, 0.5], x: 0, y: 238, z: 5 });
P({ name: 'lockGlow', parent: 'lock', tex: 'chest/lock_glow', size: [32, 29], pivot: [0.5, 0.5], x: 0, y: 0, z: 6, aux: true, hide: true, blend: 'add' });

const BEZ = [0.32, 0, 0.25, 1.35];
// the bite: lift with pre-tension (ease-in), slam (fast), two bounces, settle. tilt: the side of the bitten columns
const bite = (tilt, dur) => ({ dur: dur || 0.82,
  tracks: {
    lid: { y: [[0, 0], [0.2, -11, 'quadOut'], [0.27, -12], [0.35, 22, 'quadIn'], [0.43, 6, 'quadOut'], [0.5, 15, 'quadIn'], [0.58, 9, 'quadOut'], [0.66, 12, 'quadIn'], [0.82, 0, 'inOut']],
           sy: [[0, 1], [0.2, 0.94], [0.35, 1.05, 'quadIn'], [0.43, 0.98], [0.56, 1.01], [0.82, 1]],
           rot: [[0, 0], [0.2, -tilt * 0.6], [0.35, tilt, 'quadIn'], [0.5, tilt * 0.4], [0.82, 0, 'inOut']] },
    eyeL: { sy: [[0, 1], [0.2, 1.12], [0.35, 0.7, 'quadIn'], [0.5, 1.05], [0.7, 1]], sx: [[0, 1], [0.2, 1.06], [0.35, 1.1], [0.5, 0.98], [0.7, 1]] },
    eyeR: { sy: [[0, 1], [0.22, 1.12], [0.35, 0.7, 'quadIn'], [0.52, 1.05], [0.72, 1]], sx: [[0, 1], [0.22, 1.06], [0.35, 1.1], [0.52, 0.98], [0.72, 1]] },
    lock: { y: [[0.35, 0], [0.4, -3, 'out'], [0.5, 0, 'quadIn']] } },
  events: [[0, 'sfx', 'bite_lift'], [0.34, 'sfx', 'bite_chomp'], [0.35, 'fx', 'chomp', { tilt }]],
  layers: { blink: 0, look: 0.6, breath: 0 } });
// the lick: the tongue unrolls from behind the front teeth, sweeps over the board's top rows, rolls back in
const lick = (dur, sweep) => ({ dur,
  tracks: {
    tongueA: { alpha: [[0, 1], [dur, 1]], y: [[0, 0], [0.34, TUP, BEZ], [dur - 0.36, TUP - 6], [dur - 0.04, 0, 'inOut']],
               rot: [[0, 0], [0.34, 0], [0.34 + sweep * 0.25, -24, 'inOut'], [0.34 + sweep * 0.6, 22, 'inOut'], [0.34 + sweep * 0.85, -12, 'inOut'], [0.34 + sweep, 0, 'inOut'], [dur, 0]] },
    lid: { y: [[0, 0], [0.24, -9, 'out'], [dur - 0.3, -8], [dur - 0.1, 3, 'quadIn'], [dur, 0, 'out']] },
    blinkL: { visible: [[0, true], [dur, true]], sy: [[0, 1], [0.3, 4, 'out'], [dur - 0.3, 4], [dur, 1]] },
    blinkR: { visible: [[0, true], [dur, true]], sy: [[0, 1], [0.3, 4, 'out'], [dur - 0.3, 4], [dur, 1]] } },
  events: [[0.2, 'sfx', 'tongue_lick'], [0.34 + sweep * 0.6, 'fx', 'drool']],
  layers: { blink: 0, look: 0.3, breath: 0 } });

/* v0.3.0 (the review: "character animations could be improved"): the chest acts with every part it has.
   - TEETH: the seven tooth slots move on their own: an eager chatter (spin, tension, joy), a crunch at the slam (they bite
     into the top row and recoil one after the other), a wave like drumming fingers (idle), a droop (sad).
   - EYES: the pupils dilate (greed, joy) and shrink (focus), the lids squint (pleased, sleepy, sad), the eyes roll and glance.
   - IDLE: a bigger slow breath of the lid; the stage plays an idle behaviour every 5-9 s when nothing happens (tongue peek,
     drumming teeth, sniff, glance around, a yawn), never during a round.
   - the whole chest (board and body with it) hops and squashes from its foot: that is the stage's (sahne-oyun.js, beden*),
     because the board and the body are put between the parts and do not follow the puppet's $root.
   Nothing bends, nothing comes apart: the lid is one rigid piece, teeth hang from their slots on the lid, the tongue's links
   overlap. */
const T7 = [0, 1, 2, 3, 4, 5, 6];
const r3 = v => +v.toFixed(3);
// merge more tracks into a clip's tracks (same channel twice: layered, offsets add / scales multiply)
function katla(tr, more) {
  for (const [p, ch] of Object.entries(more)) {
    tr[p] = tr[p] || {};
    for (const [k, v] of Object.entries(ch)) {
      if (!tr[p][k]) tr[p][k] = v;
      else { const a = tr[p][k].layers ? tr[p][k].layers : [tr[p][k]], b = v.layers ? v.layers : [v]; tr[p][k] = { layers: a.concat(b) }; }
    }
  }
  return tr;
}
// teeth chatter: each tooth hops down and back, neighbours out of phase (an eager clatter), dying at the end
const cene = (at, dur, amp, hz) => {
  const o = {}, n = Math.max(2, Math.round(dur * hz * 2));
  for (const c of T7) {
    const k = [[r3(at), 0]];
    for (let i = 1; i < n; i++) { const fade = 1 - i / n; k.push([r3(at + dur * i / n), r3(((i + c) % 2 ? amp : -amp * 0.35) * fade), 'sine']); }
    k.push([r3(at + dur), 0, 'sine']);
    o['tooth' + c] = { y: k };
  }
  return o;
};
// a wave over the teeth (left to right, or back): each tooth dips, turns a little and comes back, like drumming fingers
const dalga = (at, step, amp, dur, rot, ters) => {
  const o = {};
  for (const c of T7) {
    const i = ters ? 6 - c : c, t0 = at + i * step;
    o['tooth' + c] = { y: [[r3(t0), 0], [r3(t0 + dur * 0.35), amp, 'out'], [r3(t0 + dur), 0, 'inOut']], rot: [[r3(t0), 0], [r3(t0 + dur * 0.35), (c % 2 ? -1 : 1) * rot, 'out'], [r3(t0 + dur), 0, 'inOut']] };
  }
  return o;
};
// the crunch: at the slam every tooth is pushed up into its root and springs back, one after the other from the bitten side
const crunch = (at, tilt) => {
  const o = {};
  for (const c of T7) {
    const i = tilt < 0 ? c : tilt > 0 ? 6 - c : Math.abs(c - 3), t0 = at + i * 0.018;
    o['tooth' + c] = { y: [[r3(t0), 0], [r3(t0 + 0.04), -5, 'quadIn'], [r3(t0 + 0.12), 2.5, 'out'], [r3(t0 + 0.22), -1], [r3(t0 + 0.34), 0, 'inOut']],
      rot: [[r3(t0), 0], [r3(t0 + 0.05), (c % 2 ? -1 : 1) * 3.5, 'out'], [r3(t0 + 0.2), (c % 2 ? 1 : -1) * 1.5], [r3(t0 + 0.34), 0, 'inOut']] };
  }
  return o;
};
// pupils: dilate (k > 1) or shrink (k < 1) and come back
const bebek = (at, hold, k, back) => { const s = [[r3(at), 1], [r3(at + 0.14), k, 'out'], [r3(at + hold), k], [r3(at + hold + (back || 0.3)), 1, 'inOut']]; return { pupilL: { sx: s, sy: s }, pupilR: { sx: s, sy: s } }; };
// eyelids: half closed (sy k: 1 = open, 11.5 = shut) for a while
const kapak = (at, hold, k, inn, out) => { const v = [[0, true], [r3(at + hold + (out || 0.3) + 0.02), true]], s = [[r3(at), 1], [r3(at + (inn || 0.14)), k, 'inOut'], [r3(at + hold), k], [r3(at + hold + (out || 0.3)), 1, 'inOut']]; return { blinkL: { visible: v, sy: s }, blinkR: { visible: v, sy: s } }; };

const biteV3 = (tilt) => { const c = bite(tilt); katla(c.tracks, crunch(0.35, tilt)); katla(c.tracks, bebek(0.02, 0.2, 0.78, 0.2)); return c; };
const lickV3 = () => { const c = lick(1.9, 1.2); katla(c.tracks, bebek(0.2, 1.2, 1.3, 0.3)); katla(c.tracks, { lid: { rot: [[0.4, 0], [0.8, 1.4], [1.2, -1.4], [1.5, 0]] } }); return c; };

const def = {
  name: 'mimic', size: [700, 720], base: [0, 249], fade: 0.12,
  parts,
  layers: {
    breath: { period: 3.6, parts: { $root: { sy: 0.006 }, lid: { y: -3.6 }, eyeL: { sy: 0.035, lag: 0.1 }, eyeR: { sy: 0.035, lag: 0.14 }, pupilL: { sy: 0.04, lag: 0.2 }, pupilR: { sy: 0.04, lag: 0.22 } } },   // the whole chest breathes (uniform, nothing bends)
    blink: { every: [2.6, 5.8], dur: 0.17, double: 0.22, parts: { blinkL: { visible: true, sy: 11.5 }, blinkR: { visible: true, sy: 11.5 }, pupilL: { sy: -0.5 }, pupilR: { sy: -0.5 } } },
    look: { origin: 'lid', range: 420, speed: 7, wander: { every: [1.8, 4.2], amount: 0.85, hold: [0.7, 1.8] }, parts: { pupilL: { x: 13, y: 7 }, pupilR: { x: 13, y: 7 }, eyeL: { x: 1.5 }, eyeR: { x: 1.5 } } },
  },
  clips: {
    idle: { dur: 4.4, loop: true, tracks: { lid: { y: [[0, 0], [2.2, -2.5], [4.4, 0]] } } },
    // idle behaviours (the stage plays one every 5-9 s when nothing happens)
    peek: { dur: 1.3, tracks: { tongueA: { alpha: [[0, 1], [1.3, 1]], y: [[0, 0], [0.4, TUP * 0.55, 'inOut'], [0.8, TUP * 0.55], [1.2, 0, 'inOut']], rot: [[0.4, 0], [0.6, 6], [0.8, -4], [1.0, 0]] } }, events: [[0.3, 'sfx', 'chest_gulp', { vol: 0.5 }]] },
    drum: { dur: 1.6, tracks: katla({ lid: { y: [[0, 0], [0.2, -3, 'out'], [1.3, -2], [1.6, 0, 'inOut']] }, pupilL: { x: [[0, 0], [0.3, -10, 'inOut'], [0.9, 10, 'inOut'], [1.4, 0, 'inOut']] }, pupilR: { x: [[0, 0], [0.3, -10, 'inOut'], [0.9, 10, 'inOut'], [1.4, 0, 'inOut']] } },
      Object.assign({}, dalga(0.15, 0.07, 5, 0.32, 3, false))), layers: { blink: 1, look: 0, breath: 1 } },
    sniff: { dur: 1.4, tracks: katla(katla({ lid: { y: [[0, 0], [0.12, -6, 'out'], [0.24, 0, 'quadIn'], [0.36, -6, 'out'], [0.5, 0, 'quadIn'], [0.78, -9, BEZ], [1.1, 0, 'inOut']] },
      eyeL: { sx: [[0.6, 1], [0.78, 1.14, 'out'], [1.3, 1]], sy: [[0.6, 1], [0.78, 1.22, 'out'], [1.3, 1]] }, eyeR: { sx: [[0.62, 1], [0.8, 1.14, 'out'], [1.32, 1]], sy: [[0.62, 1], [0.8, 1.22, 'out'], [1.32, 1]] } },
      kapak(0.02, 0.46, 6, 0.1, 0.12)), bebek(0.7, 0.3, 1.3, 0.3)), layers: { blink: 0, look: 0.3, breath: 1 } },
    glance: { dur: 1.8, tracks: katla({ pupilL: { x: [[0, 0], [0.35, -12, 'inOut'], [0.7, 0, 'inOut'], [1.05, 12, 'inOut'], [1.45, 0, 'inOut']], y: [[0, 0], [0.35, 3], [0.7, 8, 'inOut'], [1.05, 3], [1.45, 0, 'inOut']] },
      pupilR: { x: [[0.04, 0], [0.39, -12, 'inOut'], [0.74, 0, 'inOut'], [1.09, 12, 'inOut'], [1.49, 0, 'inOut']], y: [[0.04, 0], [0.39, 3], [0.74, 8, 'inOut'], [1.09, 3], [1.49, 0, 'inOut']] },
      lid: { rot: [[0, 0], [0.35, -1.2, 'inOut'], [1.05, 1.2, 'inOut'], [1.5, 0, 'inOut']] } }, {}), layers: { blink: 1, look: 0, breath: 1 } },
    yawn: { dur: 2.6, tracks: katla(katla({ lid: { y: [[0, 0], [0.55, -20, 'inOut'], [1.45, -22], [1.72, 5, 'quadIn'], [1.82, -4, 'out'], [1.92, 3, 'quadIn'], [2.02, -1], [2.3, 0, 'inOut']], sy: [[0, 1], [0.55, 0.93], [1.45, 0.92], [1.72, 1.03], [2.3, 1]] },
      tongueA: { alpha: [[0, 1], [2.6, 1]], y: [[0.45, 0], [0.95, TUP * 0.42, 'inOut'], [1.3, TUP * 0.42], [1.62, 0, 'inOut']], rot: [[0.95, 0], [1.1, 5], [1.25, -4], [1.4, 0]] } },
      kapak(0.3, 1.25, 11.5, 0.35, 0.35)), cene(1.72, 0.3, 3, 12)), events: [[1.74, 'sfx', 'chest_gulp', { vol: 0.4 }]], layers: { blink: 0, look: 0, breath: 0 } },
    // a spin: the lid lifts eagerly, the eyes go wide and look down at the board, the teeth chatter
    spin: { dur: 0.9, tracks: katla(katla({ lid: { y: [[0, 0], [0.1, 3, 'sine'], [0.26, -13, 'out'], [0.42, 3, 'quadIn'], [0.54, -2], [0.9, 0]], sy: [[0, 1], [0.1, 1.02], [0.26, 0.95], [0.42, 1.01], [0.9, 1]] },
      eyeL: { sx: [[0, 1], [0.26, 1.1, 'out'], [0.9, 1]], sy: [[0, 1], [0.26, 1.16, 'out'], [0.9, 1]] }, eyeR: { sx: [[0, 1], [0.28, 1.1, 'out'], [0.9, 1]], sy: [[0, 1], [0.28, 1.16, 'out'], [0.9, 1]] },
      pupilL: { y: [[0, 0], [0.26, 6, 'out'], [0.7, 6], [0.9, 0]] }, pupilR: { y: [[0, 0], [0.26, 6, 'out'], [0.7, 6], [0.9, 0]] } },
      cene(0.12, 0.6, 3.5, 11)), bebek(0.1, 0.4, 1.22, 0.3)), layers: { blink: 0, look: 0.3, breath: 0 } },
    bite: biteV3(0), bite_L: biteV3(-2.4), bite_R: biteV3(2.4),
    lick: lickV3(),
    // the eyes go wide, the pupils swell, the lid hops, the teeth clatter with joy
    react_small: { dur: 1.0, tracks: katla(katla({
      lid: { y: [[0, 0], [0.12, 4, 'sine'], [0.3, -12, 'out'], [0.48, 3, 'quadIn'], [0.6, -2], [1.0, 0]] },
      eyeL: { sx: [[0, 1], [0.3, 1.16, 'out'], [1.0, 1]], sy: [[0, 1], [0.3, 1.24, 'out'], [1.0, 1]] }, eyeR: { sx: [[0, 1], [0.32, 1.16, 'out'], [1.0, 1]], sy: [[0, 1], [0.32, 1.24, 'out'], [1.0, 1]] } },
      cene(0.3, 0.45, 3, 12)), bebek(0.24, 0.4, 1.32, 0.3)),
      events: [[0.25, 'sfx', 'chest_growl', { vol: 0.7 }]], layers: { blink: 0, look: 0.6, breath: 0 } },
    // the big one: crouch, the lid flies up, the tongue licks the board, two greedy chomps, a pleased squint, settle
    react_big: { dur: 2.4, tracks: katla(katla(katla(katla({
      lid: { y: [[0, 0], [0.18, 6, 'sine'], [0.42, -28, BEZ], [1.2, -24], [1.36, 18, 'quadIn'], [1.46, 0, 'out'], [1.6, 14, 'quadIn'], [1.72, 2, 'out'], [1.86, 6], [2.3, 0, 'inOut']],
             sy: [[0, 1], [0.18, 1.03], [0.42, 0.9], [1.2, 0.92], [1.36, 1.04], [1.6, 1.02], [2.3, 1]], rot: [[0.42, 0], [0.7, 1.6], [1.0, -1.6], [1.2, 0]] },
      tongueA: { alpha: [[0, 1], [2.4, 1]], y: [[0.3, 0], [0.6, TUP, BEZ], [1.04, TUP - 6], [1.26, 0, 'inOut']], rot: [[0.55, 0], [0.75, 22, 'inOut'], [0.95, -20, 'inOut'], [1.1, 0, 'inOut']] },
      eyeL: { sx: [[0, 1], [0.42, 1.2, 'out'], [1.3, 1.1], [1.36, 0.9], [1.8, 1.04], [2.3, 1]], sy: [[0, 1], [0.42, 1.32, 'out'], [1.3, 1.2], [1.36, 0.75], [1.8, 1.04], [2.3, 1]] },
      eyeR: { sx: [[0, 1], [0.44, 1.2, 'out'], [1.3, 1.1], [1.37, 0.9], [1.82, 1.04], [2.3, 1]], sy: [[0, 1], [0.44, 1.32, 'out'], [1.3, 1.2], [1.37, 0.75], [1.82, 1.04], [2.3, 1]] } },
      cene(0.42, 0.7, 4, 12)), crunch(1.36, 0)), bebek(0.3, 0.9, 1.42, 0.3)), kapak(1.86, 0.32, 6.5, 0.12, 0.2)),
      events: [[0.4, 'sfx', 'tongue_lick'], [1.34, 'sfx', 'bite_chomp'], [1.36, 'fx', 'chomp', { tilt: 0 }], [1.6, 'sfx', 'bite_chomp'], [1.62, 'fx', 'chomp', { tilt: 0 }], [1.9, 'sfx', 'chest_chuckle']],
      layers: { blink: 0, look: 0.5, breath: 0 } },
    // tension (2+ padlocks on screen): the lid rattles on its hinge, the teeth chatter, the eyes stare with small pupils, the lock glows
    anticipate: { dur: 0.6, loop: true, tracks: katla({
      lid: { y: [[0, -3], [0.075, -5], [0.15, -2], [0.225, -5.5], [0.3, -3], [0.375, -5], [0.45, -2.5], [0.525, -5], [0.6, -3]] },
      eyeL: { sx: [[0, 1.12], [0.3, 1.15], [0.6, 1.12]], sy: [[0, 1.22], [0.3, 1.26], [0.6, 1.22]] }, eyeR: { sx: [[0, 1.12], [0.3, 1.15], [0.6, 1.12]], sy: [[0, 1.22], [0.3, 1.26], [0.6, 1.22]] },
      pupilL: { sx: [[0, 0.8], [0.6, 0.8]], sy: [[0, 0.8], [0.6, 0.8]] }, pupilR: { sx: [[0, 0.8], [0.6, 0.8]], sy: [[0, 0.8], [0.6, 0.8]] },
      lockGlow: { alpha: [[0, 0.5], [0.3, 1], [0.6, 0.5]] } },
      (() => { const o = {}; for (const c of T7) { const a = c % 2 ? 2.4 : -2.4; o['tooth' + c] = { y: [[0, 0], [0.075, a, 'sine'], [0.15, 0, 'sine'], [0.225, -a * 0.6, 'sine'], [0.3, 0, 'sine'], [0.375, a, 'sine'], [0.45, 0, 'sine'], [0.525, -a * 0.6, 'sine'], [0.6, 0, 'sine']] }; } return o; })()),
      layers: { blink: 0, look: 1, breath: 0 } },
    // a bonus: the mouth gapes, the teeth ripple, the tongue rolls out and back, a satisfied gulp and a burp
    bonus: { dur: 2.4, tracks: katla(katla({
      lid: { y: [[0, 0], [0.22, 6, 'sine'], [0.5, -30, BEZ], [1.7, -28], [1.94, 4, 'quadIn'], [2.06, -3], [2.4, 0, 'inOut']], sy: [[0, 1], [0.22, 1.03], [0.5, 0.88], [1.7, 0.9], [1.94, 1.03], [2.4, 1]], rot: [[0.5, 0], [0.9, 1.5], [1.3, -1.5], [1.7, 0]] },
      tongueA: { alpha: [[0, 1], [2.4, 1]], y: [[0.4, 0], [0.74, TUP, BEZ], [1.48, TUP - 6], [1.78, 0, 'inOut']], rot: [[0.74, 0], [0.94, -24, 'inOut'], [1.14, 22, 'inOut'], [1.34, 0, 'inOut']] },
      lockGlow: { alpha: [[0, 1], [0.6, 1], [1.4, 0]] },
      eyeL: { sx: [[0, 1], [0.5, 1.2, 'out'], [1.9, 1.15], [2.4, 1]], sy: [[0, 1], [0.5, 1.32, 'out'], [1.9, 1.25], [2.4, 1]] }, eyeR: { sx: [[0, 1], [0.52, 1.2, 'out'], [1.9, 1.15], [2.4, 1]], sy: [[0, 1], [0.52, 1.32, 'out'], [1.9, 1.25], [2.4, 1]] } },
      dalga(0.5, 0.06, 6, 0.36, 4, false)), bebek(0.4, 1.3, 1.45, 0.4)),
      events: [[0.5, 'fx', 'spray'], [0.8, 'sfx', 'tongue_lick'], [1.95, 'sfx', 'chest_burp'], [1.96, 'fx', 'burp']], layers: { blink: 0, look: 0.4, breath: 0 } },
    // nothing to eat: the lid sags and tilts, the eyes droop half shut and look down, the teeth hang
    sad: { dur: 1.6, tracks: katla(katla({
      lid: { y: [[0, 0], [0.3, 5, 'inOut'], [1.1, 5], [1.6, 0, 'inOut']], sy: [[0, 1], [0.3, 1.02], [1.6, 1]], rot: [[0, 0], [0.4, -1.2, 'inOut'], [1.1, -1.2], [1.6, 0, 'inOut']] },
      blinkL: { visible: [[0, true], [1.6, true]], sy: [[0, 1], [0.3, 6.5, 'inOut'], [1.1, 6.5], [1.6, 1, 'inOut']] },
      blinkR: { visible: [[0, true], [1.6, true]], sy: [[0, 1], [0.32, 6.5, 'inOut'], [1.1, 6.5], [1.6, 1, 'inOut']] },
      pupilL: { y: [[0, 0], [0.4, 6, 'inOut'], [1.1, 6], [1.6, 0, 'inOut']] }, pupilR: { y: [[0, 0], [0.4, 6, 'inOut'], [1.1, 6], [1.6, 0, 'inOut']] } },
      dalga(0.1, 0.03, 3, 1.3, 2.5, true)), bebek(0.2, 0.9, 0.85, 0.4)), layers: { blink: 0, look: 0.2, breath: 1 } },
    // a tooth climbs to gold / a crown (played on top of whatever runs): a pleased squint and a proud little lift of the lid
    gleam: { dur: 0.9, tracks: katla({ lid: { y: [[0, 0], [0.1, -5, 'out'], [0.26, 1.5, 'quadIn'], [0.42, -1.5], [0.62, 0, 'inOut']] },
      eyeL: { sy: [[0, 1], [0.12, 0.74, 'out'], [0.55, 0.76], [0.9, 1, 'inOut']], sx: [[0, 1], [0.12, 1.08, 'out'], [0.9, 1, 'inOut']] }, eyeR: { sy: [[0, 1], [0.14, 0.74, 'out'], [0.57, 0.76], [0.9, 1, 'inOut']], sx: [[0, 1], [0.14, 1.08, 'out'], [0.9, 1, 'inOut']] } },
      bebek(0.05, 0.4, 1.3, 0.35)) },
  },
  initial: 'idle',
  states: {
    idle: {},
    peek: {}, drum: {}, sniff: {}, glance: {}, yawn: {},
    spin: {}, bite: {}, bite_L: {}, bite_R: {}, lick: { priority: 1 }, react_small: {}, react_big: { priority: 2 },
    anticipate: { loop: true }, bonus: { priority: 3 }, sad: {},
  },
};
// the whole chest hops / squashes with the clip (the stage's beden(), started by this event at the clip's first frame)
for (const [clip, tur] of [['spin', 'spin'], ['react_small', 'small'], ['react_big', 'big'], ['bonus', 'bonus'], ['sad', 'sad'], ['yawn', 'yawn']]) {
  const c = def.clips[clip]; c.events = [[0, 'fx', 'beden', { tur }]].concat(c.events || []);
}
fs.writeFileSync(path.join(__dirname, '..', 'assets', 'maskot.json'), JSON.stringify(def, null, 1) + '\n');
console.log('maskot.json: ' + parts.length + ' parts, ' + Object.keys(def.clips).length + ' clips');
