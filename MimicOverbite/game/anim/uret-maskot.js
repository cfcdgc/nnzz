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

const def = {
  name: 'mimic', size: [700, 720], base: [0, 249], fade: 0.12,
  parts,
  layers: {
    breath: { period: 3.4, parts: { $root: { sy: 0.006 }, lid: { y: -2.6 }, eyeL: { sy: 0.03, lag: 0.1 }, eyeR: { sy: 0.03, lag: 0.14 } } },   // the whole chest breathes (uniform, nothing bends)
    blink: { every: [2.6, 5.8], dur: 0.17, double: 0.22, parts: { blinkL: { visible: true, sy: 11.5 }, blinkR: { visible: true, sy: 11.5 }, pupilL: { sy: -0.5 }, pupilR: { sy: -0.5 } } },
    look: { origin: 'lid', range: 420, speed: 7, wander: { every: [2.2, 5.5], amount: 0.7, hold: [0.8, 2.2] }, parts: { pupilL: { x: 13, y: 7 }, pupilR: { x: 13, y: 7 }, eyeL: { x: 1.5 }, eyeR: { x: 1.5 } } },
  },
  clips: {
    idle: { dur: 4.2, loop: true, tracks: { lid: { y: [[0, 0], [2.1, -1.5], [4.2, 0]] } } },
    // a fidget now and then: the tip of the tongue peeks under the front teeth and goes back
    peek: { dur: 1.3, tracks: { tongueA: { alpha: [[0, 1], [1.3, 1]], y: [[0, 0], [0.4, TUP * 0.55, 'inOut'], [0.8, TUP * 0.55], [1.2, 0, 'inOut']], rot: [[0.4, 0], [0.6, 6], [0.8, -4], [1.0, 0]] } }, events: [[0.3, 'sfx', 'chest_gulp', { vol: 0.5 }]] },
    // the lid twitches eagerly while the symbols fall in
    spin: { dur: 0.7, tracks: { lid: { y: [[0, 0], [0.12, -6, 'out'], [0.3, 2, 'quadIn'], [0.42, -1.5], [0.7, 0]], sy: [[0, 1], [0.12, 0.97], [0.3, 1.01], [0.7, 1]] } } },
    bite: bite(0), bite_L: bite(-2.4), bite_R: bite(2.4),
    lick: lick(1.9, 1.2),
    // the eyes go wide, the lid hops once
    react_small: { dur: 0.9, tracks: {
      lid: { y: [[0, 0], [0.12, 3, 'sine'], [0.3, -10, 'out'], [0.48, 2, 'quadIn'], [0.6, -2], [0.9, 0]] },
      eyeL: { sx: [[0, 1], [0.3, 1.14, 'out'], [0.9, 1]], sy: [[0, 1], [0.3, 1.2, 'out'], [0.9, 1]] }, eyeR: { sx: [[0, 1], [0.32, 1.14, 'out'], [0.9, 1]], sy: [[0, 1], [0.32, 1.2, 'out'], [0.9, 1]] } },
      events: [[0.25, 'sfx', 'chest_growl', { vol: 0.7 }]] },
    // the big one: crouch, the lid flies up, the tongue licks the board, two greedy chomps, settle
    react_big: { dur: 2.2, tracks: {
      lid: { y: [[0, 0], [0.18, 5, 'sine'], [0.42, -26, BEZ], [1.2, -22], [1.36, 18, 'quadIn'], [1.46, 0, 'out'], [1.6, 14, 'quadIn'], [1.72, 2, 'out'], [1.86, 6], [2.2, 0, 'inOut']],
             sy: [[0, 1], [0.18, 1.03], [0.42, 0.9], [1.2, 0.92], [1.36, 1.04], [1.6, 1.02], [2.2, 1]] },
      tongueA: { alpha: [[0, 1], [2.2, 1]], y: [[0.3, 0], [0.6, TUP, BEZ], [1.04, TUP - 6], [1.26, 0, 'inOut']], rot: [[0.55, 0], [0.75, 22, 'inOut'], [0.95, -20, 'inOut'], [1.1, 0, 'inOut']] },
      eyeL: { sx: [[0, 1], [0.42, 1.18, 'out'], [1.3, 1.1], [1.36, 0.9], [1.8, 1.04], [2.2, 1]], sy: [[0, 1], [0.42, 1.3, 'out'], [1.3, 1.2], [1.36, 0.75], [1.8, 1.04], [2.2, 1]] },
      eyeR: { sx: [[0, 1], [0.44, 1.18, 'out'], [1.3, 1.1], [1.37, 0.9], [1.82, 1.04], [2.2, 1]], sy: [[0, 1], [0.44, 1.3, 'out'], [1.3, 1.2], [1.37, 0.75], [1.82, 1.04], [2.2, 1]] } },
      events: [[0.4, 'sfx', 'tongue_lick'], [1.34, 'sfx', 'bite_chomp'], [1.36, 'fx', 'chomp', { tilt: 0 }], [1.6, 'sfx', 'bite_chomp'], [1.62, 'fx', 'chomp', { tilt: 0 }], [1.9, 'sfx', 'chest_chuckle']],
      layers: { blink: 0, look: 0.5, breath: 0 } },
    // tension (2+ padlocks on screen): the lid rattles on its hinge, the eyes stare, the lock glows
    anticipate: { dur: 0.6, loop: true, tracks: {
      lid: { y: [[0, -3], [0.075, -5], [0.15, -2], [0.225, -5.5], [0.3, -3], [0.375, -5], [0.45, -2.5], [0.525, -5], [0.6, -3]] },
      eyeL: { sx: [[0, 1.12], [0.3, 1.15], [0.6, 1.12]], sy: [[0, 1.22], [0.3, 1.26], [0.6, 1.22]] }, eyeR: { sx: [[0, 1.12], [0.3, 1.15], [0.6, 1.12]], sy: [[0, 1.22], [0.3, 1.26], [0.6, 1.22]] },
      lockGlow: { alpha: [[0, 0.5], [0.3, 1], [0.6, 0.5]] } }, layers: { blink: 0, look: 1, breath: 0 } },
    // a bonus: the mouth gapes, the tongue rolls out and back, a satisfied gulp and a burp
    bonus: { dur: 2.4, tracks: {
      lid: { y: [[0, 0], [0.22, 6, 'sine'], [0.5, -28, BEZ], [1.7, -26], [1.94, 4, 'quadIn'], [2.06, -3], [2.4, 0, 'inOut']], sy: [[0, 1], [0.22, 1.03], [0.5, 0.88], [1.7, 0.9], [1.94, 1.03], [2.4, 1]], rot: [[0.5, 0], [0.9, 1.5], [1.3, -1.5], [1.7, 0]] },
      tongueA: { alpha: [[0, 1], [2.4, 1]], y: [[0.4, 0], [0.74, TUP, BEZ], [1.48, TUP - 6], [1.78, 0, 'inOut']], rot: [[0.74, 0], [0.94, -24, 'inOut'], [1.14, 22, 'inOut'], [1.34, 0, 'inOut']] },
      lockGlow: { alpha: [[0, 1], [0.6, 1], [1.4, 0]] },
      eyeL: { sx: [[0, 1], [0.5, 1.2, 'out'], [1.9, 1.15], [2.4, 1]], sy: [[0, 1], [0.5, 1.32, 'out'], [1.9, 1.25], [2.4, 1]] }, eyeR: { sx: [[0, 1], [0.52, 1.2, 'out'], [1.9, 1.15], [2.4, 1]], sy: [[0, 1], [0.52, 1.32, 'out'], [1.9, 1.25], [2.4, 1]] } },
      events: [[0.5, 'fx', 'spray'], [0.8, 'sfx', 'tongue_lick'], [1.95, 'sfx', 'chest_burp'], [1.96, 'fx', 'burp']], layers: { blink: 0, look: 0.4, breath: 0 } },
    // nothing to eat: the lid sags, the eyes droop half shut, a small sigh of the lid
    sad: { dur: 1.4, tracks: {
      lid: { y: [[0, 0], [0.3, 4, 'inOut'], [1.0, 4], [1.4, 0, 'inOut']], sy: [[0, 1], [0.3, 1.02], [1.4, 1]] },
      blinkL: { visible: [[0, true], [1.4, true]], sy: [[0, 1], [0.3, 6.5, 'inOut'], [1.0, 6.5], [1.4, 1, 'inOut']] },
      blinkR: { visible: [[0, true], [1.4, true]], sy: [[0, 1], [0.32, 6.5, 'inOut'], [1.0, 6.5], [1.4, 1, 'inOut']] } }, layers: { blink: 0, look: 0.2, breath: 1 } },
  },
  initial: 'idle',
  states: {
    idle: { fidgets: [{ clip: 'peek', every: [9, 16] }] },
    spin: {}, bite: {}, bite_L: {}, bite_R: {}, lick: { priority: 1 }, react_small: {}, react_big: { priority: 2 },
    anticipate: { loop: true }, bonus: { priority: 3 }, sad: {},
  },
};
fs.writeFileSync(path.join(__dirname, '..', 'assets', 'maskot.json'), JSON.stringify(def, null, 1) + '\n');
console.log('maskot.json: ' + parts.length + ' parts, ' + Object.keys(def.clips).length + ' clips');
