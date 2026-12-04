#!/usr/bin/env node
/* Werewolf Curfew (AW27): writes game/assets/maskot.json, the werewolf (the old innkeeper) as a kukla.js puppet.
     node game/anim/uret-maskot.js                    -> game/assets/maskot.json
     node game/anim/uret-maskot.js --montaj <f.json>  -> also a flat rig with world transforms for a still
                                                         (python art/tools/maskot_v2.py montaj <f.json> <out.jpg>)
   Units: design px of the 1280 x 720 scene; origin = the base of his neck (NECK, door-group px). The stage puts the puppet's
   view at NECK inside the door group (it reads def.neck), so the definition is the scene itself.
   v2 (2 Dec 2026 night; the owner saw "a three-armed creature glued together": a torn plaid scrap and a splinter floating on
   the left shoulder, the claw on the post without an upper arm, the torso's own arm hanging on the right):
     ONE whole figure (art/gen/raw/m4_tam.png) was painted first, then ONE parts sheet from it (m5_parcalar.png, cut by
     art/tools/maskot_v2.py: torso, two arms, three hands). He stands to the RIGHT of the door, in front of the night street:
     - torso (z 0) from the neck column down below the bar (the floor band in front of the door group hides the flat cut);
     - head (the m1 head parts, x1.2) on the neck column; the ruff (mane, z 9) covers the neck joint;
     - HIS RIGHT ARM (viewer's left) hangs from the right shoulder (its rounded shoulder over the torso's), its fist grips the
       door's right post (z 12-13, in front of the frame); the open claw replaces the fist at the wrist in one frame;
     - HIS LEFT ARM (viewer's right) from the left shoulder, the forearm forward, the open claw in front of his belly.
     Two arms, two hands (three hand pictures, one shown per wrist). No floating splinter, no hole rim, no third arm.
   Cuts only where something covers the joint: wrist roots under the arm's fur ruff, the shoulders under the sleeve caps, the
   neck under the head and the ruff. Nothing bends: every part is rigid and turns about its joint. */
'use strict';
const fs = require('fs'), path = require('path');
const V2 = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'art', 'maskot', 'v2.json'), 'utf8')).parts;
const NECK = [1110, 252];                // door-group px: the neck point (frame 308.8..972.8; the post 904..972)
const HS = 1.2;                           // the m1 head parts against the m5 body (the whole figure's head : body)
const parts = [];
const P = o => { parts.push(o); return o; };
const v2 = (name, o) => Object.assign({ tex: 'maskot/' + name, size: V2[name].size, pivot: V2[name].pivot }, o);
const J = (part, j) => V2[part].joints[j];
const hs = a => a.map(v => +(v * HS).toFixed(1));

// the torso turns about his hips (below the bar): a lean of 5 degrees moves the neck 34 px toward the board
const HIP = -J('torso', 'neck')[1];                                                // 386
P(v2('torso', { name: 'torso', x: 0, y: HIP, z: 0 }));
P({ name: 'head', parent: 'torso', tex: 'maskot/head', size: hs([188, 220]), pivot: [0.56, 0.86], x: J('torso', 'neck')[0], y: J('torso', 'neck')[1] + 4, rot: 8, z: 5, arc: [-22, 18] });
P({ name: 'earL', parent: 'head', tex: 'maskot/earL', size: hs([55.3, 72.7]), pivot: [0.5, 0.92], x: -82.2 * HS, y: -154.1 * HS, rot: -22, z: 4.6, arc: [-30, 25],
  dir: -90, len: 60, spring: { stiffness: 120, damping: 7, gain: 1, rotGain: 1, max: 18 } });
P({ name: 'earR', parent: 'head', tex: 'maskot/earR', size: hs([51.3, 74]), pivot: [0.5, 0.92], x: 8 * HS, y: -172.8 * HS, rot: 8, z: 4.8, arc: [-25, 30],
  dir: -90, len: 62, spring: { stiffness: 120, damping: 7, gain: 1, rotGain: 1, max: 18 } });
P({ name: 'jaw', parent: 'head', tex: 'maskot/jaw', size: hs([81.3, 106]), pivot: [0.78, 0.12], x: 13.5 * HS, y: -76.6 * HS, rot: -12, z: 6, arc: [-4, 22] });
P({ name: 'pupil', parent: 'head', tex: 'maskot/pupil', size: hs([5.3, 16]), pivot: [0.5, 0.5], x: -14.7 * HS, y: -140.1 * HS, z: 7 });
P({ name: 'lid', parent: 'head', tex: 'maskot/lid', size: hs([48.7, 31.3]), pivot: [0.5, 0.15], x: -14.8 * HS, y: -149.6 * HS, z: 8, hide: true });
P({ name: 'mane', parent: 'torso', tex: 'maskot/mane', size: hs([202, 106]), pivot: [0.5, 0.4], x: J('torso', 'neck')[0] - 2, y: J('torso', 'neck')[1] + 2, z: 9,
  dir: 90, len: 50, spring: { stiffness: 160, damping: 9, gain: 0.6, rotGain: 0.6, max: 4 } });
P({ name: 'cap', parent: 'earR', tex: 'maskot/cap', size: hs([112.7, 76]), pivot: [0.22, 0.62], x: -0.3 * HS, y: -8.2 * HS, rot: -4, z: 10,
  // the cap is thick wool: damping 9 (was 5) — its bounce after the roar's lift flung it 17 units above every posed frame and
  // that reach cost the 16:9 board its 76 px cell (2 Dec night); it still swings, it no longer flips up
  dir: 0, len: 90, spring: { stiffness: 70, damping: 9, gain: 1, rotGain: 1, max: 22 } });
P({ name: 'pompom', parent: 'cap', tex: 'maskot/pompom', size: hs([40, 36.7]), pivot: [0.5, 0.1], x: 59.8 * HS, y: 11.8 * HS, rot: -12, z: 11,
  dir: 90, len: 30, spring: { stiffness: 50, damping: 4, gain: 1.2, rotGain: 1, max: 30 } });
// his LEFT arm (viewer's right): forearm forward, the open claw in front of his belly
const ARM_L = { rot: 34, hand: -100 };
P(v2('armL', { name: 'armL', parent: 'torso', x: J('torso', 'shoulderL')[0], y: J('torso', 'shoulderL')[1], rot: ARM_L.rot, z: 9.4, arc: [-30, 60] }));
P(v2('handL', { name: 'handL', parent: 'armL', x: J('armL', 'wrist')[0], y: J('armL', 'wrist')[1], rot: ARM_L.hand, z: 9.3, arc: [-35, 35] }));
// his RIGHT arm (viewer's left): hangs from the shoulder, the fist grips the door post; the open claw for the swipe
const ARM_R = { rot: 3, fist: 172, open: 160 };
P(v2('armR', { name: 'armR', parent: 'torso', x: J('torso', 'shoulderR')[0], y: J('torso', 'shoulderR')[1], rot: ARM_R.rot, z: 12, arc: [-45, 60] }));
P(v2('handR_open', { name: 'handR_open', parent: 'armR', x: J('armR', 'wrist')[0], y: J('armR', 'wrist')[1], rot: ARM_R.open, z: 11.9, hide: true, arc: [-35, 35] }));
P(v2('handR', { name: 'handR', parent: 'armR', x: J('armR', 'wrist')[0], y: J('armR', 'wrist')[1], rot: ARM_R.fist, z: 11.9, arc: [-35, 35] }));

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
/* the claw swipe: the right arm lets go of the post and draws back (pre-tension), the fist turns into the open claw AT THE
   WRIST in one frame (never a see-through double hand), the arm swings across the board's right side, back to the post */
const swipe = (at, back, across) => ({
  armR: { rot: [[r3(at), 0], [r3(at + 0.22), -back, 'inOut'], [r3(at + 0.3), -back - 3], [r3(at + 0.58), across, BEZ], [r3(at + 0.74), across - 4], [r3(at + 1.02), 0, 'inOut']] },
  handR_open: { alpha: [[r3(at + 0.22), 0], [r3(at + 0.23), 1], [r3(at + 0.84), 1], [r3(at + 0.85), 0]], rot: [[r3(at + 0.3), 0], [r3(at + 0.58), 16, 'inOut'], [r3(at + 0.82), 0]] },
  handR: { alpha: [[r3(at + 0.22), 1], [r3(at + 0.23), 0], [r3(at + 0.84), 0], [r3(at + 0.85), 1]] } });
// the left claw is thrown out to his side (a threat; never over his face) and comes back in front of his belly
const tehdit = (at, out, hold) => ({ armL: { rot: [[r3(at), 0], [r3(at + 0.16), 6, 'sine'], [r3(at + 0.46), -out, BEZ], [r3(at + 0.46 + hold), -out + 4], [r3(at + 0.7 + hold), 0, 'inOut']] },
  handL: { rot: [[r3(at), 0], [r3(at + 0.46), 22, 'inOut'], [r3(at + 0.46 + hold), 18], [r3(at + 0.7 + hold), 0, 'inOut']] } });
const clips = {
  // idle: a slow heavy breath of the whole body, the head turns a little now and then, the jaw works, both arms sway
  idle: { dur: 4.8, loop: true, tracks: {
    torso: { y: [[0, 2], [1.2, -8, 'sine'], [2.4, 2, 'sine'], [3.6, -7, 'sine'], [4.8, 2, 'sine']], rot: [[0, 0], [1.6, -1.3, 'sine'], [3.2, 0.7, 'sine'], [4.8, 0, 'sine']] },
    earL: { rot: [[0, 0], [0.9, 0], [1.0, -12, 'out'], [1.12, 4], [1.3, 0, 'inOut'], [3.3, 0], [3.4, -9, 'out'], [3.55, 0, 'inOut'], [4.8, 0]] },
    earR: { rot: [[0, 0], [2.0, 0], [2.1, 10, 'out'], [2.25, -3], [2.45, 0, 'inOut'], [4.8, 0]] },
    head: { rot: [[0, 0], [1.6, 0], [2.2, -5, 'inOut'], [3.2, -5], [3.9, 0, 'inOut'], [4.8, 0]] },
    jaw: { rot: [[0, 0], [2.9, 0], [3.1, 6, 'out'], [3.3, 1], [3.45, 5], [3.7, 0, 'inOut'], [4.8, 0]] },
    armR: { rot: [[0, 0], [1.2, -2.5, 'sine'], [2.4, 0, 'sine'], [3.6, 2, 'sine'], [4.8, 0, 'sine']] },
    handR: { rot: [[0, 0], [1.2, 4, 'sine'], [2.4, 0, 'sine'], [3.6, -3, 'sine'], [4.8, 0, 'sine']] },
    armL: { rot: [[0, 0], [1.2, -6, 'sine'], [2.4, 0, 'sine'], [3.6, 5, 'sine'], [4.8, 0, 'sine']] },
    handL: { rot: [[0, 0], [1.3, 7, 'sine'], [2.6, -2, 'sine'], [3.8, 6, 'sine'], [4.8, 0, 'sine']] } } },
  // idle behaviours (the stage plays one every 6-10 s of calm)
  sniff: { dur: 1.5, tracks: { head: { rot: [[0, 0], [0.18, -4, 'out'], [0.3, -2], [0.42, -5, 'out'], [0.54, -2], [0.66, -5, 'out'], [1.0, -3], [1.4, 0, 'inOut']], y: [[0, 0], [0.4, -4, 'out'], [1.4, 0, 'inOut']] },
    jaw: { rot: [[0, 0], [0.2, -3], [0.7, -3], [1.2, 0]] } }, events: [[0.15, 'sfx', 'huff', { vol: 0.5 }]], layers: { blink: 0, look: 0.3, breath: 1 } },
  // he squeezes the post: the fist tightens (the post creaks, a few splinters from under the fist)
  grip: { dur: 1.6, tracks: { armR: { rot: [[0, 0], [0.3, -4, 'inOut'], [0.55, 3, 'out'], [0.75, -1], [1.0, 0, 'inOut']] }, handR: { rot: [[0, 0], [0.3, -6], [0.55, 6, 'out'], [0.8, -2], [1.1, 0, 'inOut']] },
    head: { rot: [[0, 0], [0.4, 4, 'inOut'], [1.2, 4], [1.6, 0, 'inOut']] } }, events: [[0.55, 'sfx', 'splinter', { vol: 0.45 }], [0.56, 'fx', 'kiymikKol', {}]], layers: { blink: 1, look: 0, breath: 1 } },
  glance: { dur: 1.9, tracks: { head: { rot: [[0, 0], [0.4, -9, 'inOut'], [0.9, -9], [1.3, 5, 'inOut'], [1.6, 5], [1.9, 0, 'inOut']] }, pupil: { x: [[0, 0], [0.35, -4, 'inOut'], [0.9, -4], [1.25, 3, 'inOut'], [1.9, 0, 'inOut']] },
    armL: { rot: [[0, 0], [0.5, -8, 'inOut'], [1.3, -8], [1.9, 0, 'inOut']] } }, layers: { blink: 1, look: 0, breath: 1 } },
  yawn: { dur: 2.4, tracks: katla(katla({ head: { rot: [[0, 0], [0.5, 6, 'inOut'], [1.5, 7], [1.9, -1, 'inOut'], [2.3, 0, 'inOut']] }, torso: { y: [[0, 0], [0.6, -5, 'inOut'], [1.5, -5], [2.2, 0, 'inOut']] },
    armL: { rot: [[0, 0], [0.6, 10, 'inOut'], [1.5, 12], [2.2, 0, 'inOut']] } },
    { jaw: { rot: [[0.2, 0], [0.7, 20, 'inOut'], [1.5, 22], [1.8, -3, 'quadIn'], [1.9, 1], [2.1, 0]] } }), kapak(0.4, 1.2, 1)), events: [[0.5, 'sfx', 'growl', { vol: 0.35 }]], layers: { blink: 0, look: 0, breath: 0 } },
  // a spin: he leans in and grips the post harder; a small huff
  spin: { dur: 1.1, tracks: { torso: { y: [[0, 0], [0.16, 3, 'sine'], [0.52, -6, 'sine'], [0.72, 2, 'sine'], [1.1, 0, 'sine']], rot: [[0, 0], [0.16, 1, 'sine'], [0.54, -3, 'sine'], [1.1, 0, 'sine']] }, head: { rot: [[0, 0], [0.16, 2, 'sine'], [0.54, -5, 'sine'], [0.8, -2, 'sine'], [1.1, 0, 'sine']] },
    armR: { rot: [[0, 0], [0.16, -1.5, 'sine'], [0.54, 2.5, 'sine'], [1.1, 0, 'sine']] }, armL: { rot: [[0, 0], [0.16, 4, 'sine'], [0.54, -8, 'sine'], [1.1, 0, 'sine']] }, jaw: { rot: [[0.1, 0], [0.3, 5, 'sine'], [0.56, 0, 'sine']] } }, layers: { blink: 0, look: 0.6, breath: 0 } },
  // tension (2 BONUS on screen): he stares at the board, jaw chattering, the body trembles, the claws drum
  anticipate: { dur: 0.6, loop: true, tracks: { torso: { y: [[0, -3], [0.15, -5, 'sine'], [0.3, -3, 'sine'], [0.45, -5.5, 'sine'], [0.6, -3, 'sine']], rot: [[0, -4], [0.3, -4.6, 'sine'], [0.6, -4, 'sine']] },
    head: { rot: [[0, -6], [0.3, -7.5, 'sine'], [0.6, -6, 'sine']] }, jaw: { rot: [[0, 3], [0.075, 7], [0.15, 3], [0.225, 7], [0.3, 3], [0.375, 7], [0.45, 3], [0.525, 7], [0.6, 3]] },
    handL: { rot: [[0, 0], [0.15, -6, 'sine'], [0.3, 0, 'sine'], [0.45, -6, 'sine'], [0.6, 0, 'sine']] }, armL: { rot: [[0, -6], [0.3, -9, 'sine'], [0.6, -6, 'sine']] } }, layers: { blink: 0, look: 1, breath: 0 } },
  // a small win: a growling grin, the head jerks, the left claw jabs, a short chuckle
  react_small: { dur: 1.2, tracks: katla(katla({ torso: { y: [[0, 0], [0.14, 4, 'sine'], [0.44, -10, 'inOut'], [0.62, 2, 'quadIn'], [0.76, -2], [1.15, 0, 'inOut']], rot: [[0, 0], [0.14, 1.5, 'sine'], [0.46, -4, BEZ], [0.72, -3.2], [1.15, 0, 'inOut']] },
    head: { rot: [[0, 0], [0.14, 3], [0.44, -7, 'inOut'], [0.6, 3], [0.74, -2.5], [0.88, 1.2], [1.15, 0, 'inOut']] },
    armR: { rot: [[0, 0], [0.14, -3, 'sine'], [0.48, 4, BEZ], [0.72, 3], [1.15, 0, 'inOut']] } }, tehdit(0, 34, 0.3)), cene(0.3, 0.42, 14, 2)),
    events: [[0.3, 'sfx', 'chuckle', { vol: 0.8 }]], layers: { blink: 0, look: 0.5, breath: 0 } },
  // the big one: he crouches, rears back, throws his head up and howls, the left claw high, settles with a snort
  react_big: { dur: 2.2, tracks: katla(katla({ torso: { y: [[0, 0], [0.2, 8, 'sine'], [0.58, -11, BEZ], [1.5, -10], [1.76, 4, 'quadIn'], [1.9, -2], [2.15, 0, 'inOut']], rot: [[0, 0], [0.2, 2.5, 'sine'], [0.6, -4, BEZ], [1.5, -3.4], [1.84, 0.8, 'inOut'], [2.15, 0, 'inOut']] },
    head: { rot: [[0, 0], [0.2, 5, 'sine'], [0.62, -19, BEZ], [0.95, -21], [1.2, -18], [1.5, -20], [1.78, 3, 'quadIn'], [1.92, -2], [2.15, 0, 'inOut']] },
    armR: { rot: [[0, 0], [0.2, -4, 'sine'], [0.6, 5, BEZ], [1.5, 4], [1.84, -1, 'inOut'], [2.15, 0, 'inOut']] } }, tehdit(0.04, 46, 0.9)), cene(0.4, 1.0, 22, 3)),
    events: [[0.42, 'sfx', 'howl'], [0.5, 'fx', 'kiymik', {}], [1.74, 'sfx', 'huff', { vol: 0.6 }]], layers: { blink: 0, look: 0.2, breath: 0 } },
  // a whole bonus: the howl at the moon, both arms up
  bonus: { dur: 2.4, tracks: katla(katla(katla({ torso: { y: [[0, 0], [0.24, 8, 'sine'], [0.64, -12, BEZ], [1.8, -11], [2.0, 3, 'quadIn'], [2.4, 0, 'inOut']], rot: [[0, 0], [0.24, 2.5, 'sine'], [0.64, -4.6, BEZ], [1.8, -4.2], [2.1, 0.6, 'inOut'], [2.4, 0, 'inOut']] },
    head: { rot: [[0, 0], [0.24, 6, 'sine'], [0.68, -20, BEZ], [1.8, -20], [2.04, 2, 'quadIn'], [2.4, 0, 'inOut']] } }, tehdit(0.1, 48, 1.1)), cene(0.5, 1.2, 22, 2)), kapak(0.6, 1.1, 0.8)),
    events: [[0.5, 'sfx', 'howl'], [0.6, 'fx', 'kiymik', {}]], layers: { blink: 0, look: 0, breath: 0 } },
  // the claw swipe (claws land / a line is raked): the right arm draws back, the open claw tears across the board's edge, back to the post
  slash: { dur: 1.15, tracks: katla(katla(swipe(0, 14, 34), { torso: { y: [[0, 0], [0.22, 3, 'sine'], [0.54, -6, 'inOut'], [0.8, 0, 'inOut']], rot: [[0, 0], [0.22, 2.4, 'sine'], [0.56, -4.4, BEZ], [0.8, -2.6], [1.1, 0, 'inOut']] }, head: { rot: [[0, 0], [0.22, 4], [0.54, -8, 'inOut'], [0.86, -2], [1.1, 0, 'inOut']] },
    armL: { rot: [[0, 0], [0.22, 6, 'sine'], [0.56, -10, 'inOut'], [1.1, 0, 'inOut']] } }), cene(0.34, 0.3, 16, 1)),
    events: [[0.42, 'sfx', 'claw_slash'], [0.54, 'fx', 'pence', {}]], layers: { blink: 0, look: 0.4, breath: 0 } },
  // the moon climbs to a big multiplier: he looks up, eye wide, a slow grin, the claw points up
  multiplier: { dur: 1.5, tracks: katla(katla({ head: { rot: [[0, 0], [0.18, 3, 'sine'], [0.54, -12, 'inOut'], [1.05, -11], [1.42, 0, 'inOut']] }, torso: { y: [[0, 0], [0.18, 3], [0.54, -7, 'inOut'], [1.05, -6], [1.26, 2, 'quadIn'], [1.48, 0, 'inOut']], rot: [[0, 0], [0.18, 1.5], [0.54, -4, 'inOut'], [1.05, -3.5], [1.42, 0, 'inOut']] },
    pupil: { y: [[0, 0], [0.4, -3, 'out'], [1.0, -3], [1.36, 0]], sy: [[0, 1], [0.4, 1.3, 'out'], [1.0, 1.3], [1.36, 1]] } }, tehdit(0.02, 40, 0.5)), cene(0.34, 0.6, 10, 1)),
    events: [[0.32, 'sfx', 'growl', { vol: 0.7 }]], layers: { blink: 0, look: 0, breath: 0 } },
  // nothing: the head sags, the eye half shuts, the claw drops, a sigh
  sad: { dur: 1.6, tracks: katla({ head: { rot: [[0, 0], [0.4, 7, 'inOut'], [1.1, 7], [1.6, 0, 'inOut']] }, torso: { y: [[0, 0], [0.4, 8, 'inOut'], [1.1, 8], [1.6, 0, 'inOut']], rot: [[0, 0], [0.4, 2.2, 'inOut'], [1.1, 2.2], [1.6, 0, 'inOut']] },
    jaw: { rot: [[0, 0], [0.3, -3], [1.2, -3], [1.6, 0]] }, armL: { rot: [[0, 0], [0.4, -12, 'inOut'], [1.1, -12], [1.6, 0, 'inOut']] }, armR: { rot: [[0, 0], [0.4, 1.5, 'inOut'], [1.1, 1.5], [1.6, 0, 'inOut']] } }, kapak(0.2, 1.0, 0.75)),
    events: [[0.2, 'sfx', 'huff', { vol: 0.45 }]], layers: { blink: 0, look: 0.2, breath: 1 } },
};
const def = { name: 'werewolf', size: [520, 760], base: [0, 470], fade: 0.14, neck: NECK, parts, clips,
  layers: {
    breath: { period: 4.2, parts: { torso: { sy: 0.012 }, mane: { y: -1.5, lag: 0.1 }, head: { y: -1.2, lag: 0.15 } } },
    blink: { every: [2.8, 6], dur: 0.16, double: 0.2, parts: { lid: { alpha: 1, sy: 1 }, pupil: { sy: -0.6 } } },
    look: { origin: 'head', range: 500, speed: 6, wander: { every: [2, 4.5], amount: 0.8, hold: [0.8, 2] }, parts: { pupil: { x: 4, y: 3 }, head: { rot: 2.5 } } },
  },
  initial: 'idle',
  states: { idle: {}, sniff: {}, grip: {}, glance: {}, yawn: {}, spin: {}, anticipate: { loop: true }, react_small: {}, react_big: { priority: 2 },
    bonus: { priority: 3 }, slash: { priority: 1 }, multiplier: { priority: 1 }, sad: {} } };

// world transforms of the rest pose (design px of the door group): for the still and for the tests
function dunya(poz) {
  const by = {}, out = []; poz = poz || {};
  for (const p of parts) {
    const par = p.parent ? by[p.parent] : { x: NECK[0], y: NECK[1], rot: 0 }, a = par.rot * Math.PI / 180;
    const x = par.x + (p.x || 0) * Math.cos(a) - (p.y || 0) * Math.sin(a), y = par.y + (p.x || 0) * Math.sin(a) + (p.y || 0) * Math.cos(a);
    const q = poz[p.name] || {};
    by[p.name] = { x, y, rot: par.rot + (p.rot || 0) + (q.rot || 0) };
    out.push(Object.assign({ name: p.name, tex: p.tex, size: p.size, pivot: p.pivot, z: p.z, alpha: q.alpha !== undefined ? q.alpha : p.hide ? 0 : 1 }, by[p.name]));
  }
  return out;
}
module.exports = { def, NECK, dunya };
if (require.main === module) {
  if (process.argv.includes('--montaj')) {
    // a flat still: the night street, the planks and the door frame with the puppet's parts in their z order
    const sahne = [
      { name: 'bg', tex: 'bg/far_land', size: [1280, 720], pivot: [0, 0], x: 0, y: 0, rot: 0, z: -9 },
      { name: 'planks', tex: 'board/planks', size: [544, 456], pivot: [0, 0], x: 368, y: 125.23, rot: 0, z: 0.5 },
      { name: 'frame', tex: 'board/frame', size: [664, 622.67], pivot: [0, 0], x: 308.76, y: 0, rot: 0, z: 3.5 },
    ];
    const pz = process.env.POZ ? JSON.parse(process.env.POZ) : {};
    const items = sahne.concat(dunya(pz)).sort((a, b) => a.z - b.z);
    const crop = (process.argv[process.argv.indexOf('--montaj') + 2] || '760,0,1280,720').split(',').map(Number);
    fs.writeFileSync(process.argv[process.argv.indexOf('--montaj') + 1], JSON.stringify({ crop, scale: 1, items }));
  }
  fs.writeFileSync(path.join(__dirname, '..', 'assets', 'maskot.json'), JSON.stringify(def, null, 1) + '\n');
  console.log('maskot.json: ' + parts.length + ' parts, ' + Object.keys(clips).length + ' clips');
}
