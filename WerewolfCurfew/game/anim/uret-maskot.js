#!/usr/bin/env node
/* Werewolf Curfew (AW27): writes game/assets/maskot.json, the werewolf (the old innkeeper, locked in) as a kukla.js puppet.
     node game/anim/uret-maskot.js            -> game/assets/maskot.json
     node game/anim/uret-maskot.js --montaj   -> also prints the assembly as a flat rig (for a quick still check)
   Units: design px of the 1280 x 720 scene; origin = the base of his neck (scene point NECK). The stage puts the puppet's view at
   NECK inside the door group, so the definition is the scene itself.
   ASSEMBLY (2 Dec, the chief: "the head floats outside the smashed corner without neck or shoulders, a gap to the arm"):
     - a TORSO (art/gen/raw/m3_govde.png: shoulders, chest mane, torn plaid shirt, left arm hanging) stands behind the door's
       right post: z 0, BEHIND the frame. It reaches from under the head down below the bar, so the head sits on a body;
     - the stage puts the planks, the board, the moon and the frame BETWEEN the parts (Kukla.araya, z 1..3.5);
     - head (z 5), jaw, ears, cap and the ruff (mane, z 9) are in front of the frame: he leans out through the smashed corner;
     - two broken plank ends (fx/splinter_*) stick out of the smashed corner IN FRONT of the neck and the ruff's left edge (z 9.5),
       so the neck reads as coming out through the hole, not pasted on the door;
     - the forearm comes out of the post hole (z 12) and the hole's rim (z 14) is drawn over its root;
   Nothing bends: every part is rigid and turns about its joint, which hides under the part in front of it. */
'use strict';
const fs = require('fs'), path = require('path');
const NECK = [1000, 214];
const W = (x, y) => [+(x - NECK[0]).toFixed(1), +(y - NECK[1]).toFixed(1)];
const parts = [];
const P = o => { parts.push(o); return o; };
const [hx, hy] = W(936, 296);                                                      // the post hole (art/out/layout.json frame.post_hole)

// the torso turns about his hips (off the bottom of the screen): a lean of 5 degrees moves the neck 44 px toward the board
const HIP = 501;
P({ name: 'torso', tex: 'maskot/torso', size: [470, 522], pivot: [0.46, 1.0], x: 0, y: HIP, z: 0 });
P({ name: 'head', parent: 'torso', tex: 'maskot/head', size: [188, 220], pivot: [0.56, 0.86], x: 2, y: -HIP, rot: 8, z: 5, arc: [-22, 18] });
P({ name: 'earL', parent: 'head', tex: 'maskot/earL', size: [55.3, 72.7], pivot: [0.5, 0.92], x: -82.2, y: -154.1, rot: -22, z: 4.6, arc: [-30, 25],
  dir: -90, len: 60, spring: { stiffness: 120, damping: 7, gain: 1, rotGain: 1, max: 18 } });
P({ name: 'earR', parent: 'head', tex: 'maskot/earR', size: [51.3, 74], pivot: [0.5, 0.92], x: 8, y: -172.8, rot: 8, z: 4.8, arc: [-25, 30],
  dir: -90, len: 62, spring: { stiffness: 120, damping: 7, gain: 1, rotGain: 1, max: 18 } });
P({ name: 'jaw', parent: 'head', tex: 'maskot/jaw', size: [81.3, 106], pivot: [0.78, 0.12], x: 13.5, y: -76.6, rot: -12, z: 6, arc: [-4, 22] });
P({ name: 'pupil', parent: 'head', tex: 'maskot/pupil', size: [5.3, 16], pivot: [0.5, 0.5], x: -14.7, y: -140.1, z: 7 });
P({ name: 'lid', parent: 'head', tex: 'maskot/lid', size: [48.7, 31.3], pivot: [0.5, 0.15], x: -14.8, y: -149.6, z: 8, hide: true });
P({ name: 'mane', parent: 'torso', tex: 'maskot/mane', size: [202, 106], pivot: [0.5, 0.4], x: -2, y: -6 - HIP, z: 9,
  dir: 90, len: 50, spring: { stiffness: 160, damping: 9, gain: 0.6, rotGain: 0.6, max: 4 } });
P({ name: 'cap', parent: 'earR', tex: 'maskot/cap', size: [112.7, 76], pivot: [0.22, 0.62], x: -0.3, y: -8.2, rot: -4, z: 10,
  dir: 0, len: 90, spring: { stiffness: 70, damping: 5, gain: 1, rotGain: 1, max: 22 } });
P({ name: 'pompom', parent: 'cap', tex: 'maskot/pompom', size: [40, 36.7], pivot: [0.5, 0.1], x: 59.8, y: 11.8, rot: -12, z: 11,
  dir: 90, len: 30, spring: { stiffness: 50, damping: 4, gain: 1.2, rotGain: 1, max: 30 } });
// the broken plank ends of the smashed corner, over the neck (art: fx/splinter_a 324x301, splinter_b 206x168)
P({ name: 'splA', tex: 'fx/splinter_a', size: [54, 50], pivot: [0.12, 0.85], x: W(944, 0)[0], y: W(0, 254)[1], rot: 34, z: 9.5 });
P({ name: 'splB', tex: 'fx/splinter_b', size: [44, 35], pivot: [0.12, 0.85], x: W(946, 0)[0], y: W(0, 236)[1], rot: 18, z: 9.6 });
P({ name: 'splC', tex: 'fx/splinter_c', size: [32, 26], pivot: [0.12, 0.85], x: W(942, 0)[0], y: W(0, 274)[1], rot: 46, z: 9.7 });
P({ name: 'forearm', tex: 'maskot/forearm', size: [147.3, 86.7], pivot: [0.93, 0.5], x: hx, y: hy, rot: -96, z: 12, arc: [-60, 25] });
P({ name: 'hand_open', parent: 'forearm', tex: 'maskot/hand_open', size: [122, 127.3], pivot: [0.5, 0.9], x: -144.3, y: -5.1, rot: 276, z: 13, hide: true, arc: [-35, 35] });
P({ name: 'hand', parent: 'forearm', tex: 'maskot/hand', size: [114, 102], pivot: [0.5, 0.08], x: -144.3, y: -5.1, rot: 96, z: 13, arc: [-35, 35] });
P({ name: 'rim', tex: 'maskot/hole_rim', size: [58.7, 56.7], pivot: [0.5, 0.5], x: hx, y: hy, z: 14 });

const BEZ = [0.36, 0.12, 0.3, 1.16];
const r3 = v => +(+v).toFixed(3);
// merge more tracks into a clip's tracks (the same channel twice: layered)
function katla(tr, more) {
  for (const [p, ch] of Object.entries(more)) { tr[p] = tr[p] || {};
    for (const [k, v] of Object.entries(ch)) { if (!tr[p][k]) tr[p][k] = v; else { const a = tr[p][k].layers || [tr[p][k]], b = v.layers || [v]; tr[p][k] = { layers: a.concat(b) }; } } }
  return tr;
}
// the jaw: open to `a` degrees (positive = wider) for a while, with a chatter of `n` small bites
const cene = (at, hold, a, n) => { const k = [[r3(at), 0], [r3(at + 0.12), a, 'out']]; const step = hold / Math.max(1, n * 2);
  for (let i = 1; i <= n * 2; i++) k.push([r3(at + 0.12 + step * i), i % 2 ? a * 0.45 : a, 'sine']); k.push([r3(at + 0.12 + hold + 0.22), 0, 'inOut']); return { jaw: { rot: k } }; };
// the eye: the lid half or fully shut for a while (sy 1 = rest lid; it is hidden at rest, alpha shows it)
const kapak = (at, hold, sy) => ({ lid: { alpha: [[r3(at), 0], [r3(at + 0.08), 1], [r3(at + hold), 1], [r3(at + hold + 0.1), 0]], sy: [[r3(at), 0.3], [r3(at + 0.1), sy, 'out'], [r3(at + hold), sy], [r3(at + hold + 0.1), 0.3]] } });
// the claw swipe: the forearm draws back (pre-tension), the hand opens, the whole forearm swings across the board, back
const swipe = (at, back, across) => ({
  forearm: { rot: [[r3(at), 0], [r3(at + 0.22), -back, 'inOut'], [r3(at + 0.3), -back - 4], [r3(at + 0.58), across, BEZ], [r3(at + 0.74), across - 4], [r3(at + 1.02), 0, 'inOut']] },
  // the hand opens and closes in one frame (a pose swap at the wrist, never a see-through double hand: 2 Dec chef review)
  hand_open: { alpha: [[r3(at + 0.22), 0], [r3(at + 0.23), 1], [r3(at + 0.84), 1], [r3(at + 0.85), 0]], rot: [[r3(at + 0.3), 0], [r3(at + 0.58), 14, 'inOut'], [r3(at + 0.82), 0]] },
  hand: { alpha: [[r3(at + 0.22), 1], [r3(at + 0.23), 0], [r3(at + 0.84), 0], [r3(at + 0.85), 1]] } });
const clips = {
  // idle: a slow heavy breath of the whole body, the head turns a little now and then, the jaw works
  idle: { dur: 4.8, loop: true, tracks: {
    torso: { y: [[0, 2], [1.2, -8, 'sine'], [2.4, 2, 'sine'], [3.6, -7, 'sine'], [4.8, 2, 'sine']], rot: [[0, 0], [1.6, -1.3, 'sine'], [3.2, 0.7, 'sine'], [4.8, 0, 'sine']] },
    earL: { rot: [[0, 0], [0.9, 0], [1.0, -12, 'out'], [1.12, 4], [1.3, 0, 'inOut'], [3.3, 0], [3.4, -9, 'out'], [3.55, 0, 'inOut'], [4.8, 0]] },
    earR: { rot: [[0, 0], [2.0, 0], [2.1, 10, 'out'], [2.25, -3], [2.45, 0, 'inOut'], [4.8, 0]] },
    head: { rot: [[0, 0], [1.6, 0], [2.2, -5, 'inOut'], [3.2, -5], [3.9, 0, 'inOut'], [4.8, 0]] },
    hand: { rot: [[0, 0], [1.2, 7, 'sine'], [2.4, 0, 'sine'], [3.6, 6, 'sine'], [4.8, 0, 'sine']] },
    jaw: { rot: [[0, 0], [2.9, 0], [3.1, 6, 'out'], [3.3, 1], [3.45, 5], [3.7, 0, 'inOut'], [4.8, 0]] },
    forearm: { rot: [[0, 0], [1.2, -5, 'sine'], [2.4, 0, 'sine'], [3.6, 5, 'sine'], [4.8, 0, 'sine']] } } },
  // idle behaviours (the stage plays one every 6-10 s of calm)
  sniff: { dur: 1.5, tracks: { head: { rot: [[0, 0], [0.18, -4, 'out'], [0.3, -2], [0.42, -5, 'out'], [0.54, -2], [0.66, -5, 'out'], [1.0, -3], [1.4, 0, 'inOut']], y: [[0, 0], [0.4, -4, 'out'], [1.4, 0, 'inOut']] },
    jaw: { rot: [[0, 0], [0.2, -3], [0.7, -3], [1.2, 0]] } }, events: [[0.15, 'sfx', 'huff', { vol: 0.5 }]], layers: { blink: 0, look: 0.3, breath: 1 } },
  grip: { dur: 1.6, tracks: { forearm: { rot: [[0, 0], [0.3, -10, 'inOut'], [0.55, 4, 'out'], [0.75, -2], [1.0, 0, 'inOut']] }, hand: { rot: [[0, 0], [0.3, 8], [0.55, -6, 'out'], [0.8, 2], [1.1, 0, 'inOut']] },
    head: { rot: [[0, 0], [0.4, 4, 'inOut'], [1.2, 4], [1.6, 0, 'inOut']] } }, events: [[0.55, 'sfx', 'splinter', { vol: 0.45 }], [0.56, 'fx', 'kiymikKol', {}]], layers: { blink: 1, look: 0, breath: 1 } },
  glance: { dur: 1.9, tracks: { head: { rot: [[0, 0], [0.4, -9, 'inOut'], [0.9, -9], [1.3, 5, 'inOut'], [1.6, 5], [1.9, 0, 'inOut']] }, pupil: { x: [[0, 0], [0.35, -4, 'inOut'], [0.9, -4], [1.25, 3, 'inOut'], [1.9, 0, 'inOut']] } }, layers: { blink: 1, look: 0, breath: 1 } },
  yawn: { dur: 2.4, tracks: katla(katla({ head: { rot: [[0, 0], [0.5, 6, 'inOut'], [1.5, 7], [1.9, -1, 'inOut'], [2.3, 0, 'inOut']] }, torso: { y: [[0, 0], [0.6, -5, 'inOut'], [1.5, -5], [2.2, 0, 'inOut']] } },
    { jaw: { rot: [[0.2, 0], [0.7, 20, 'inOut'], [1.5, 22], [1.8, -3, 'quadIn'], [1.9, 1], [2.1, 0]] } }), kapak(0.4, 1.2, 1)), events: [[0.5, 'sfx', 'growl', { vol: 0.35 }]], layers: { blink: 0, look: 0, breath: 0 } },
  // a spin: he leans in and the hand grips the post harder; a small huff
  spin: { dur: 1.1, tracks: { torso: { y: [[0, 0], [0.16, 3, 'sine'], [0.52, -6, 'sine'], [0.72, 2, 'sine'], [1.1, 0, 'sine']], rot: [[0, 0], [0.16, 1, 'sine'], [0.54, -3, 'sine'], [1.1, 0, 'sine']] }, head: { rot: [[0, 0], [0.16, 2, 'sine'], [0.54, -5, 'sine'], [0.8, -2, 'sine'], [1.1, 0, 'sine']] },
    forearm: { rot: [[0, 0], [0.16, -3, 'sine'], [0.54, 3, 'sine'], [1.1, 0, 'sine']] }, jaw: { rot: [[0.1, 0], [0.3, 5, 'sine'], [0.56, 0, 'sine']] } }, layers: { blink: 0, look: 0.6, breath: 0 } },
  // tension (2 BONUS on screen): he stares at the board, jaw chattering, the body trembles, the hand drums the post
  anticipate: { dur: 0.6, loop: true, tracks: { torso: { y: [[0, -3], [0.15, -5, 'sine'], [0.3, -3, 'sine'], [0.45, -5.5, 'sine'], [0.6, -3, 'sine']], rot: [[0, -4], [0.3, -4.6, 'sine'], [0.6, -4, 'sine']] },
    head: { rot: [[0, -6], [0.3, -7.5, 'sine'], [0.6, -6, 'sine']] }, jaw: { rot: [[0, 3], [0.075, 7], [0.15, 3], [0.225, 7], [0.3, 3], [0.375, 7], [0.45, 3], [0.525, 7], [0.6, 3]] },
    hand: { rot: [[0, 0], [0.15, -5, 'sine'], [0.3, 0, 'sine'], [0.45, -5, 'sine'], [0.6, 0, 'sine']] } }, layers: { blink: 0, look: 1, breath: 0 } },
  // a small win: a growling grin, the head jerks, a short chuckle
  react_small: { dur: 1.2, tracks: katla({ torso: { y: [[0, 0], [0.14, 4, 'sine'], [0.44, -10, 'inOut'], [0.62, 2, 'quadIn'], [0.76, -2], [1.15, 0, 'inOut']], rot: [[0, 0], [0.14, 1.5, 'sine'], [0.46, -5, BEZ], [0.72, -4], [1.15, 0, 'inOut']] },
    head: { rot: [[0, 0], [0.14, 3], [0.44, -7, 'inOut'], [0.6, 3], [0.74, -2.5], [0.88, 1.2], [1.15, 0, 'inOut']] },
    forearm: { rot: [[0, 0], [0.14, -8, 'sine'], [0.48, 20, BEZ], [0.72, 15], [1.15, 0, 'inOut']] }, hand: { rot: [[0.14, 0], [0.46, -10, 'inOut'], [1.15, 0, 'inOut']] } }, cene(0.3, 0.42, 14, 2)),
    events: [[0.3, 'sfx', 'chuckle', { vol: 0.8 }]], layers: { blink: 0, look: 0.5, breath: 0 } },
  // the big one: he crouches, rears back, throws his head up and howls, the ears flatten (springs), settles with a snort
  react_big: { dur: 2.2, tracks: katla({ torso: { y: [[0, 0], [0.2, 8, 'sine'], [0.58, -16, BEZ], [1.5, -14], [1.76, 4, 'quadIn'], [1.9, -2], [2.15, 0, 'inOut']], rot: [[0, 0], [0.2, 2.5, 'sine'], [0.6, -5, BEZ], [1.5, -4.2], [1.84, 0.8, 'inOut'], [2.15, 0, 'inOut']] },
    head: { rot: [[0, 0], [0.2, 5, 'sine'], [0.62, -19, BEZ], [0.95, -21], [1.2, -18], [1.5, -20], [1.78, 3, 'quadIn'], [1.92, -2], [2.15, 0, 'inOut']] },
    forearm: { rot: [[0, 0], [0.2, -14, 'sine'], [0.6, 20, BEZ], [0.85, 14], [1.1, 22], [1.5, 16], [1.84, -2, 'inOut'], [2.15, 0, 'inOut']] },
    hand: { rot: [[0.2, 0], [0.6, -14, 'inOut'], [1.5, -10], [1.9, 0, 'inOut']] } }, cene(0.4, 1.0, 22, 3)),
    events: [[0.42, 'sfx', 'howl'], [0.5, 'fx', 'kiymik', {}], [1.74, 'sfx', 'huff', { vol: 0.6 }]], layers: { blink: 0, look: 0.2, breath: 0 } },
  // a whole bonus: the howl at the moon
  bonus: { dur: 2.4, tracks: katla(katla({ torso: { y: [[0, 0], [0.24, 8, 'sine'], [0.64, -18, BEZ], [1.8, -16], [2.0, 3, 'quadIn'], [2.4, 0, 'inOut']], rot: [[0, 0], [0.24, 2.5, 'sine'], [0.64, -4.6, BEZ], [1.8, -4.2], [2.1, 0.6, 'inOut'], [2.4, 0, 'inOut']] },
    forearm: { rot: [[0, 0], [0.24, -10, 'sine'], [0.66, 18, BEZ], [1.8, 14], [2.2, 0, 'inOut']] },
    head: { rot: [[0, 0], [0.24, 6, 'sine'], [0.68, -20, BEZ], [1.8, -20], [2.04, 2, 'quadIn'], [2.4, 0, 'inOut']] } }, cene(0.5, 1.2, 22, 2)), kapak(0.6, 1.1, 0.8)),
    events: [[0.5, 'sfx', 'howl'], [0.6, 'fx', 'kiymik', {}]], layers: { blink: 0, look: 0, breath: 0 } },
  // the claw swipe (claws land / a line is raked): draw back, the open claw tears across the board, back to the post
  slash: { dur: 1.15, tracks: katla(katla(swipe(0, 40, 25), { torso: { y: [[0, 0], [0.22, 3, 'sine'], [0.54, -6, 'inOut'], [0.8, 0, 'inOut']], rot: [[0, 0], [0.22, 2.4, 'sine'], [0.56, -4.4, BEZ], [0.8, -2.6], [1.1, 0, 'inOut']] }, head: { rot: [[0, 0], [0.22, 4], [0.54, -8, 'inOut'], [0.86, -2], [1.1, 0, 'inOut']] } }), cene(0.34, 0.3, 16, 1)),
    events: [[0.42, 'sfx', 'claw_slash'], [0.54, 'fx', 'pence', {}]], layers: { blink: 0, look: 0.4, breath: 0 } },
  // the moon climbs to a big multiplier: he looks up, eye wide, a slow grin
  multiplier: { dur: 1.5, tracks: katla({ head: { rot: [[0, 0], [0.18, 3, 'sine'], [0.54, -12, 'inOut'], [1.05, -11], [1.42, 0, 'inOut']] }, torso: { y: [[0, 0], [0.18, 3], [0.54, -7, 'inOut'], [1.05, -6], [1.26, 2, 'quadIn'], [1.48, 0, 'inOut']], rot: [[0, 0], [0.18, 1.5], [0.54, -4, 'inOut'], [1.05, -3.5], [1.42, 0, 'inOut']] },
    pupil: { y: [[0, 0], [0.4, -3, 'out'], [1.0, -3], [1.36, 0]], sy: [[0, 1], [0.4, 1.3, 'out'], [1.0, 1.3], [1.36, 1]] },
    forearm: { rot: [[0, 0], [0.18, -8, 'sine'], [0.56, 20, 'inOut'], [1.05, 17], [1.42, 0, 'inOut']] } }, cene(0.34, 0.6, 10, 1)),
    events: [[0.32, 'sfx', 'growl', { vol: 0.7 }]], layers: { blink: 0, look: 0, breath: 0 } },
  // nothing: the head sags, the eye half shuts, a sigh
  sad: { dur: 1.6, tracks: katla({ head: { rot: [[0, 0], [0.4, 7, 'inOut'], [1.1, 7], [1.6, 0, 'inOut']] }, torso: { y: [[0, 0], [0.4, 8, 'inOut'], [1.1, 8], [1.6, 0, 'inOut']], rot: [[0, 0], [0.4, 2.2, 'inOut'], [1.1, 2.2], [1.6, 0, 'inOut']] },
    jaw: { rot: [[0, 0], [0.3, -3], [1.2, -3], [1.6, 0]] }, forearm: { rot: [[0, 0], [0.4, 3, 'inOut'], [1.1, 3], [1.6, 0, 'inOut']] } }, kapak(0.2, 1.0, 0.75)),
    events: [[0.2, 'sfx', 'huff', { vol: 0.45 }]], layers: { blink: 0, look: 0.2, breath: 1 } },
};
const def = { name: 'werewolf', size: [520, 760], base: [0, 470], fade: 0.14, parts, clips,
  layers: {
    breath: { period: 4.2, parts: { torso: { sy: 0.012 }, mane: { y: -1.5, lag: 0.1 }, head: { y: -1.2, lag: 0.15 } } },
    blink: { every: [2.8, 6], dur: 0.16, double: 0.2, parts: { lid: { alpha: 1, sy: 1 }, pupil: { sy: -0.6 } } },
    look: { origin: 'head', range: 500, speed: 6, wander: { every: [2, 4.5], amount: 0.8, hold: [0.8, 2] }, parts: { pupil: { x: 4, y: 3 }, head: { rot: 2.5 } } },
  },
  initial: 'idle',
  states: { idle: {}, sniff: {}, grip: {}, glance: {}, yawn: {}, spin: {}, anticipate: { loop: true }, react_small: {}, react_big: { priority: 2 },
    bonus: { priority: 3 }, slash: { priority: 1 }, multiplier: { priority: 1 }, sad: {} } };

module.exports = { def, NECK };
if (require.main === module) {
  if (process.argv.includes('--montaj')) {
    // a flat rig for a PIL still: the scene's frame, planks and background with the puppet's parts (world = NECK + part)
    const sahne = [
      { name: 'bg', tex: 'bg/far_land', size: [1280, 720], pivot: [0, 0], x: -NECK[0], y: -NECK[1], z: -9 },
      { name: 'planks', tex: 'board/planks', size: [544, 456], pivot: [0, 0], x: 368 - NECK[0], y: 125.23 - NECK[1], z: 1 },
      { name: 'frame', tex: 'board/frame', size: [664, 622.67], pivot: [0, 0], x: 308.76 - NECK[0], y: -NECK[1], z: 3.5 },
    ];
    const rig = { ox: NECK[0], oy: NECK[1], parts: sahne.concat(parts), crop: [760, 0, 1280, 720], scale: 0.7 };
    fs.writeFileSync(process.argv[process.argv.indexOf('--montaj') + 1], JSON.stringify(rig));
  }
  fs.writeFileSync(path.join(__dirname, '..', 'assets', 'maskot.json'), JSON.stringify(def, null, 1) + '\n');
  console.log('maskot.json: ' + parts.length + ' parts, ' + Object.keys(clips).length + ' clips');
}
