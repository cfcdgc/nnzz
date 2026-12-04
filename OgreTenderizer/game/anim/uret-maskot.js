#!/usr/bin/env node
/* Ogre Tenderizer (AW37): writes game/assets/maskot.json, the ogre butcher as a kukla.js puppet.
     node game/anim/uret-maskot.js                       -> game/assets/maskot.json
     node game/anim/uret-maskot.js --montaj <f.json> [crop] [clip@t]   -> also a flat rig (world transforms) for a still
                                                            (python art/tools/montaj.py <f.json> <out.jpg>)
   Units: design px of the rail group (the 1280 x 720 scene); origin = the base of his neck (NECK). The stage puts the puppet's view
   at NECK inside the rail group (def.neck), so the definition is the scene itself.
   He stands BEHIND the meat rail and leans on it (K2): the rail group puts the board backing, the board and the rail frame between
   his parts (Kukla.araya, z 0.5 - 3.5). Order, back to front:
     forearms (z -2) < hands (z -1.5) < torso = the fur mantle, sausage scarf and apron (z 0) < board + rail (araya 0.5 - 3.5)
     < head (z 5) < jaw (z 6) < lids (z 7) < cap (z 8).
   Both forearms come out from UNDER the fur mantle (chef note 3, rule 29): their elbows sit deep behind the mantle, the arm slides
   up out of the fur along its own axis (y track) and turns about the elbow inside the fur; the fists are above the fur, their
   wrists under its edge. Nothing bends: every part is rigid and turns about its joint.
   The signature: the CHOP. He raises the cleaver out of the fur, swings it down onto the rail's left post (the blade sinks behind
   the rail's top edge) and the stage throws the cleavers into their cells from his fist (fx 'atis'). */
'use strict';
const fs = require('fs'), path = require('path');
const PT = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'art', 'maskot', 'parts.json'), 'utf8')).parts;
const NECK = [640, 164];                 // rail-group px of the neck point (the torso's pivot in the sheet)
const parts = [];
const P = o => { parts.push(o); return o; };
const tex = (name, o) => Object.assign({ tex: 'maskot/' + name, size: PT[name].size, pivot: PT[name].pivot }, o);
const J = (part, j) => PT[part].joints[j];
const r3 = v => +(+v).toFixed(3);

// the torso turns about its foot (below the rail, hidden): pivot at the bottom centre of the mantle
const TS = PT.torso.size, TP = PT.torso.pivot, HIP = r3((1 - TP[1]) * TS[1]);           // neck -> torso bottom
P({ name: 'torso', tex: 'maskot/torso', size: TS, pivot: [TP[0], 1], x: 0, y: HIP, z: 0 });
const N = [0, -HIP];                                                                    // the neck in torso units
// rest pose of the arms (v1.1, he stands BESIDE the board, the whole bust in view): the elbows under the shoulder fur just below its
// top edge, the forearms rise out of the fur (a good part of each sleeve shows above it), the fists up at his shoulders
const ARM = { R: { at: [-200, 84], rot: -6, hand: -8 }, L: { at: [204, 90], rot: 9, hand: -24 } };
P(tex('armR', { name: 'armR', parent: 'torso', x: ARM.R.at[0], y: N[1] + ARM.R.at[1], rot: ARM.R.rot, z: -2, arc: [-60, 40] }));
P(tex('handR', { name: 'handR', parent: 'armR', x: J('armR', 'wrist')[0], y: J('armR', 'wrist')[1], rot: ARM.R.hand, z: -1.5, arc: [-90, 60] }));
P(tex('armL', { name: 'armL', parent: 'torso', x: ARM.L.at[0], y: N[1] + ARM.L.at[1], rot: ARM.L.rot, z: -2.1, arc: [-50, 40] }));
P(tex('handL', { name: 'handL', parent: 'armL', x: J('armL', 'wrist')[0], y: J('armL', 'wrist')[1], rot: ARM.L.hand, z: -1.6, arc: [-80, 60] }));
P(tex('head', { name: 'head', parent: 'torso', x: N[0], y: N[1] + 6, z: 5, arc: [-20, 20] }));
P(tex('jaw', { name: 'jaw', parent: 'head', x: J('head', 'jaw')[0], y: J('head', 'jaw')[1], z: 6, arc: [-8, 8] }));
P(tex('lidR', { name: 'lidR', parent: 'head', x: J('head', 'eyeR')[0], y: J('head', 'eyeR')[1], z: 7, hide: true }));
P(tex('lidL', { name: 'lidL', parent: 'head', x: J('head', 'eyeL')[0], y: J('head', 'eyeL')[1], z: 7, hide: true }));
P(tex('cap', { name: 'cap', parent: 'head', x: J('head', 'cap')[0], y: J('head', 'cap')[1], rot: 6, z: 8, arc: [-25, 25],
  dir: -90, len: 40, spring: { stiffness: 90, damping: 9, gain: 0.8, rotGain: 0.8, max: 12 } }));

const BEZ = [0.36, 0.12, 0.3, 1.16];
// merge more tracks into a clip's tracks (the same channel twice: layered)
function katla(tr, more) {
  for (const [p, ch] of Object.entries(more)) { tr[p] = tr[p] || {};
    for (const [k, v] of Object.entries(ch)) { if (!tr[p][k]) tr[p][k] = v; else { const a = tr[p][k].layers || [tr[p][k]], b = v.layers || [v]; tr[p][k] = { layers: a.concat(b) }; } } }
  return tr;
}
// the jaw drops (y, px) for a while with `n` chews; the lower lip and the tusk drop, the upper teeth show
const cene = (at, hold, a, n) => { const k = [[r3(at), 0], [r3(at + 0.1), a, 'out']]; const step = hold / Math.max(1, n * 2);
  for (let i = 1; i <= n * 2; i++) k.push([r3(at + 0.1 + step * i), i % 2 ? a * 0.45 : a, 'sine']); k.push([r3(at + 0.1 + hold + 0.2), 0, 'inOut']); return { jaw: { y: k } }; };
// both lids shut for a while (sy 1 = fully shut)
const kapak = (at, hold, sy) => { const tr = {}; for (const l of ['lidR', 'lidL']) tr[l] = { alpha: [[r3(at), 0], [r3(at + 0.06), 1], [r3(at + hold), 1], [r3(at + hold + 0.08), 0]],
  sy: [[r3(at), 0.3], [r3(at + 0.08), sy, 'out'], [r3(at + hold), sy], [r3(at + hold + 0.08), 0.3]] }; return tr; };
/* the chop: the right arm slides up out of the fur (y), the cleaver cocks back, then the arm swings out and down onto the rail's
   left post (rot about the elbow under the fur) and the fist turns the blade down; recoil, back into the fur */
const chop = (at, lift, out) => ({
  armR: { y: [[r3(at), 0], [r3(at + 0.25), -lift, 'out'], [r3(at + 0.32), -lift - 4], [r3(at + 0.56), -lift * 0.8, 'quadIn'], [r3(at + 0.72), -lift * 0.78], [r3(at + 1.25), 0, 'inOut']],
          rot: [[r3(at), 0], [r3(at + 0.25), 8, 'out'], [r3(at + 0.32), 10], [r3(at + 0.56), -out, 'quadIn'], [r3(at + 0.64), -out + 3], [r3(at + 0.78), -out + 1], [r3(at + 1.25), 0, 'inOut']] },
  handR: { rot: [[r3(at), 0], [r3(at + 0.25), 26, 'out'], [r3(at + 0.32), 30], [r3(at + 0.56), -38, 'quadIn'], [r3(at + 0.64), -33], [r3(at + 0.8), -35], [r3(at + 1.25), 0, 'inOut']] },
  torso: { y: [[r3(at), 0], [r3(at + 0.28), -6, 'out'], [r3(at + 0.56), 8, 'quadIn'], [r3(at + 0.7), 5], [r3(at + 1.2), 0, 'inOut']],
           rot: [[r3(at), 0], [r3(at + 0.28), 1.2, 'out'], [r3(at + 0.56), -2.4, 'quadIn'], [r3(at + 1.2), 0, 'inOut']] },
  head: { rot: [[r3(at), 0], [r3(at + 0.28), -5, 'out'], [r3(at + 0.56), 4, 'quadIn'], [r3(at + 0.72), 2], [r3(at + 1.2), 0, 'inOut']] } });
// both arms up out of the fur and shaking (the big moments): every arm slides along its own axis, turns a little outward
const armsUp = (at, hold, lift, shakes) => { const tr = { armR: { y: [], rot: [] }, armL: { y: [], rot: [] }, handR: { rot: [] }, handL: { rot: [] } };
  for (const [a, s] of [['R', -1], ['L', 1]]) {
    tr['arm' + a].y.push([r3(at), 0], [r3(at + 0.24), -lift, BEZ]); tr['arm' + a].rot.push([r3(at), 0], [r3(at + 0.24), -22 * s, BEZ]);
    tr['hand' + a].rot.push([r3(at), 0], [r3(at + 0.24), 10 * s, BEZ]);
    const st = hold / Math.max(1, shakes * 2);
    for (let i = 1; i <= shakes * 2; i++) { const t = r3(at + 0.24 + st * i), on = i % 2; tr['arm' + a].y.push([t, on ? -lift + 10 : -lift, 'sine']); tr['hand' + a].rot.push([t, on ? 22 * s : 6 * s, 'sine']); }
    tr['arm' + a].y.push([r3(at + 0.24 + hold + 0.36), 0, 'inOut']); tr['arm' + a].rot.push([r3(at + 0.24 + hold), -22 * s], [r3(at + 0.24 + hold + 0.36), 0, 'inOut']);
    tr['hand' + a].rot.push([r3(at + 0.24 + hold + 0.36), 0, 'inOut']);
  }
  return tr; };
// the ham hand reaches over to the scale (weigh-in): out of the fur, out to his left (viewer's right), the ham dips
const reach = (at, hold) => ({ armL: { y: [[r3(at), 0], [r3(at + 0.3), -34, 'out'], [r3(at + 0.3 + hold), -30], [r3(at + 0.6 + hold), 0, 'inOut']],
  rot: [[r3(at), 0], [r3(at + 0.3), -20, 'out'], [r3(at + 0.3 + hold), -18], [r3(at + 0.6 + hold), 0, 'inOut']] },
  handL: { rot: [[r3(at), 0], [r3(at + 0.3), 14, 'out'], [r3(at + 0.45), 22, 'sine'], [r3(at + 0.6), 12, 'sine'], [r3(at + 0.3 + hold), 14], [r3(at + 0.6 + hold), 0, 'inOut']] },
  torso: { rot: [[r3(at), 0], [r3(at + 0.3), 2.4, 'out'], [r3(at + 0.3 + hold), 2.2], [r3(at + 0.6 + hold), 0, 'inOut']], x: [[r3(at), 0], [r3(at + 0.3), 8, 'out'], [r3(at + 0.3 + hold), 8], [r3(at + 0.6 + hold), 0, 'inOut']] },
  head: { rot: [[r3(at), 0], [r3(at + 0.3), 9, 'out'], [r3(at + 0.3 + hold), 8], [r3(at + 0.6 + hold), 0, 'inOut']] } });

const clips = {
  // idle: a slow heavy breath of the whole bulk, the head turns now and then, he chews, the cleaver and the ham sway in his fists
  idle: { dur: 5.2, loop: true, tracks: {
    torso: { y: [[0, 0], [1.3, -5, 'sine'], [2.6, 0, 'sine'], [3.9, -4, 'sine'], [5.2, 0, 'sine']], rot: [[0, 0], [1.7, -0.8, 'sine'], [3.4, 0.6, 'sine'], [5.2, 0, 'sine']] },
    head: { rot: [[0, 0], [1.6, 0], [2.2, -4, 'inOut'], [3.2, -4], [3.9, 0, 'inOut'], [5.2, 0]] },
    jaw: { y: [[0, 0], [2.9, 0], [3.05, 5, 'out'], [3.2, 1], [3.35, 4], [3.55, 0, 'inOut'], [5.2, 0]] },
    armR: { y: [[0, 0], [1.3, -4, 'sine'], [2.6, 0, 'sine'], [3.9, -3, 'sine'], [5.2, 0, 'sine']], rot: [[0, 0], [1.3, -2, 'sine'], [2.6, 0, 'sine'], [3.9, 1.5, 'sine'], [5.2, 0, 'sine']] },
    handR: { rot: [[0, 0], [1.3, 4, 'sine'], [2.6, 0, 'sine'], [3.9, -3, 'sine'], [5.2, 0, 'sine']] },
    armL: { y: [[0, 0], [1.4, -3, 'sine'], [2.8, 0, 'sine'], [4.1, -4, 'sine'], [5.2, 0, 'sine']], rot: [[0, 0], [1.4, 2, 'sine'], [2.8, 0, 'sine'], [4.1, -1.5, 'sine'], [5.2, 0, 'sine']] },
    handL: { rot: [[0, 0], [1.3, 5, 'sine'], [2.6, -2, 'sine'], [3.9, 4, 'sine'], [5.2, 0, 'sine']] } } },
  // idle acts (the stage plays one every 6-10 s of calm). tap: the cleaver taps the rail post twice (a small thunk)
  tap: { dur: 1.6, tracks: katla({ armR: { y: [[0, 0], [0.25, -30, 'out'], [0.4, -12, 'quadIn'], [0.55, -26, 'out'], [0.7, -10, 'quadIn'], [1.2, 0, 'inOut']], rot: [[0, 0], [0.25, -8, 'out'], [0.4, -18, 'quadIn'], [0.55, -10, 'out'], [0.7, -18, 'quadIn'], [1.2, 0, 'inOut']] },
    handR: { rot: [[0, 0], [0.25, 10, 'out'], [0.4, -30, 'quadIn'], [0.55, 4, 'out'], [0.7, -30, 'quadIn'], [1.2, 0, 'inOut']] }, head: { rot: [[0, 0], [0.3, -6, 'inOut'], [1.1, -6], [1.5, 0, 'inOut']] } }, cene(0.2, 0.5, 4, 1)),
    events: [[0.4, 'sfx', 'cleaver_thunk', { vol: 0.35, semis: 3 }], [0.4, 'fx', 'tik', {}], [0.7, 'sfx', 'cleaver_thunk', { vol: 0.3, semis: 5 }], [0.7, 'fx', 'tik', {}]], layers: { blink: 1, look: 0, breath: 1 } },
  // sniff: he smells the ham in his other fist, eyes shut with delight
  sniff: { dur: 1.8, tracks: katla(katla({ armL: { y: [[0, 0], [0.3, -26, 'out'], [1.3, -24], [1.7, 0, 'inOut']], rot: [[0, 0], [0.3, -26, 'out'], [1.3, -24], [1.7, 0, 'inOut']] },
    handL: { rot: [[0, 0], [0.3, -10, 'out'], [1.3, -8], [1.7, 0, 'inOut']] }, head: { rot: [[0, 0], [0.3, 7, 'out'], [0.45, 5], [0.6, 8, 'out'], [0.75, 5], [1.3, 6], [1.7, 0, 'inOut']], y: [[0, 0], [0.4, -3, 'out'], [1.6, 0, 'inOut']] } },
    kapak(0.4, 0.8, 0.9)), cene(0.9, 0.3, 4, 1)), events: [[0.3, 'sfx', 'sniff', { vol: 0.6 }]], layers: { blink: 0, look: 0, breath: 1 } },
  // glance at the scale (viewer's right), then back at the player
  glance: { dur: 1.9, tracks: { head: { rot: [[0, 0], [0.4, 9, 'inOut'], [0.9, 9], [1.3, -4, 'inOut'], [1.6, -4], [1.9, 0, 'inOut']] }, torso: { rot: [[0, 0], [0.5, 1.4, 'inOut'], [1.3, -0.6, 'inOut'], [1.9, 0, 'inOut']] } },
    layers: { blink: 1, look: 0, breath: 1 } },
  // a chuckle to himself: the bulk bounces, jaw chatters
  chuckle: { dur: 1.4, tracks: katla({ torso: { y: [[0, 0], [0.15, -5], [0.3, 0], [0.45, -5], [0.6, 0], [0.75, -4], [0.9, 0], [1.4, 0]] }, head: { rot: [[0, 0], [0.2, -4], [0.9, -3], [1.3, 0, 'inOut']] } }, cene(0.1, 0.8, 8, 3)),
    events: [[0.1, 'sfx', 'chuckle', { vol: 0.6 }]], layers: { blink: 0, look: 0.3, breath: 0 } },
  // a spin: he leans in over the rail, the cleaver lifts a little
  spin: { dur: 1.0, tracks: { torso: { y: [[0, 0], [0.16, 3, 'sine'], [0.5, -5, 'sine'], [1.0, 0, 'sine']], rot: [[0, 0], [0.5, -1, 'sine'], [1.0, 0, 'sine']] }, head: { rot: [[0, 0], [0.16, 2, 'sine'], [0.5, -4, 'sine'], [1.0, 0, 'sine']] },
    armR: { y: [[0, 0], [0.45, -12, 'sine'], [1.0, 0, 'sine']] }, handR: { rot: [[0, 0], [0.45, 8, 'sine'], [1.0, 0, 'sine']] }, jaw: { y: [[0.1, 0], [0.3, 4, 'sine'], [0.56, 0, 'sine']] } }, layers: { blink: 0, look: 0.6, breath: 0 } },
  // THE CHOP (cleavers this spin, and the One Chop): the stage throws the cleavers from his fist at fx 'atis'
  chop: { dur: 1.3, tracks: katla(chop(0, 40, 46), cene(0.36, 0.3, 10, 1)),
    events: [[0.36, 'sfx', 'cleaver_whoosh'], [0.56, 'fx', 'atis', {}], [0.56, 'sfx', 'cleaver_thunk'], [0.6, 'sfx', 'grunt', { vol: 0.7 }]], layers: { blink: 0, look: 0, breath: 0 } },
  // a winning line: a short slice motion of the cleaver (the stage draws the cut along the line)
  slice: { dur: 0.9, tracks: { armR: { y: [[0, 0], [0.18, -30, 'out'], [0.32, -12, 'quadIn'], [0.9, 0, 'inOut']], rot: [[0, 0], [0.18, 6, 'out'], [0.32, -16, 'quadIn'], [0.9, 0, 'inOut']] },
    handR: { rot: [[0, 0], [0.18, 16, 'out'], [0.32, -40, 'quadIn'], [0.45, -36], [0.9, 0, 'inOut']] }, torso: { y: [[0, 0], [0.32, 4, 'quadIn'], [0.9, 0, 'inOut']] } }, layers: { blink: 0, look: 0.5, breath: 0 } },
  // tension (2 BONUS on screen): he stares at the board, the cleaver hand trembles, jaw chatters
  anticipate: { dur: 0.6, loop: true, tracks: { torso: { y: [[0, 2], [0.15, 0, 'sine'], [0.3, 2, 'sine'], [0.45, -0.5, 'sine'], [0.6, 2, 'sine']] }, head: { rot: [[0, -3], [0.3, -4.5, 'sine'], [0.6, -3, 'sine']] },
    jaw: { y: [[0, 2], [0.075, 5], [0.15, 2], [0.225, 5], [0.3, 2], [0.375, 5], [0.45, 2], [0.525, 5], [0.6, 2]] },
    armR: { y: [[0, -14], [0.3, -18, 'sine'], [0.6, -14, 'sine']] }, handR: { rot: [[0, 4], [0.15, -3, 'sine'], [0.3, 4, 'sine'], [0.45, -3, 'sine'], [0.6, 4, 'sine']] } }, layers: { blink: 0, look: 1, breath: 0 } },
  // weigh-in: he reaches over to the scale with the ham hand, sniffs, grins
  weigh: { dur: 1.6, tracks: katla(reach(0, 0.7), cene(0.5, 0.5, 6, 2)), events: [[0.2, 'sfx', 'sniff', { vol: 0.5 }]], layers: { blink: 0, look: 0, breath: 0 } },
  // a level up: both fists up, a roar
  levelUp: { dur: 1.7, tracks: katla(katla(armsUp(0.05, 0.75, 46, 2), { torso: { y: [[0, 0], [0.2, 5, 'sine'], [0.45, -10, BEZ], [1.1, -8], [1.4, 2, 'quadIn'], [1.7, 0, 'inOut']] },
    head: { rot: [[0, 0], [0.45, -6, BEZ], [1.1, -5], [1.5, 0, 'inOut']] } }), cene(0.3, 0.8, 16, 2)), events: [[0.3, 'sfx', 'roar', { vol: 0.8 }]], layers: { blink: 0, look: 0, breath: 0 } },
  // a small win: a grin and a chuckle, the cleaver wags
  react_small: { dur: 1.2, tracks: katla({ torso: { y: [[0, 0], [0.14, 3, 'sine'], [0.42, -7, 'inOut'], [0.6, 1, 'quadIn'], [1.15, 0, 'inOut']] }, head: { rot: [[0, 0], [0.14, 3], [0.42, -5, 'inOut'], [0.6, 2], [0.75, -2], [1.15, 0, 'inOut']] },
    armR: { y: [[0, 0], [0.4, -20, 'out'], [0.8, -16], [1.15, 0, 'inOut']] }, handR: { rot: [[0, 0], [0.3, 12, 'sine'], [0.5, -8, 'sine'], [0.7, 10, 'sine'], [1.15, 0, 'inOut']] } }, cene(0.3, 0.42, 10, 2)),
    events: [[0.3, 'sfx', 'chuckle', { vol: 0.7 }]], layers: { blink: 0, look: 0.5, breath: 0 } },
  // a big win: both arms up out of the fur, cleaver and ham shaking, a belly laugh
  react_big: { dur: 2.2, tracks: katla(katla(armsUp(0.1, 1.3, 52, 3), { torso: { y: [[0, 0], [0.2, 6, 'sine'], [0.5, -12, BEZ], [1.5, -10], [1.8, 3, 'quadIn'], [2.15, 0, 'inOut']], rot: [[0, 0], [0.5, -1.5, BEZ], [1.5, -1], [2.0, 0, 'inOut']] },
    head: { rot: [[0, 0], [0.2, 4, 'sine'], [0.5, -8, BEZ], [0.8, -6], [1.1, -9], [1.5, -6], [1.8, 2, 'quadIn'], [2.15, 0, 'inOut']] } }), cene(0.35, 1.2, 18, 4)),
    events: [[0.35, 'sfx', 'laugh'], [1.8, 'sfx', 'huff', { vol: 0.5 }]], layers: { blink: 0, look: 0.2, breath: 0 } },
  // a bonus: a roar with both fists up, pounded twice
  bonus: { dur: 2.3, tracks: katla(katla(katla(armsUp(0.1, 1.4, 56, 2), { torso: { y: [[0, 0], [0.24, 7, 'sine'], [0.6, -12, BEZ], [1.7, -11], [1.95, 3, 'quadIn'], [2.3, 0, 'inOut']] },
    head: { rot: [[0, 0], [0.24, 5, 'sine'], [0.64, -10, BEZ], [1.7, -9], [2.0, 2, 'quadIn'], [2.3, 0, 'inOut']] } }), cene(0.45, 1.2, 20, 2)), kapak(0.6, 0.9, 0.7)),
    events: [[0.45, 'sfx', 'roar']], layers: { blink: 0, look: 0, breath: 0 } },
  // nothing: the head sags, a huff
  sad: { dur: 1.6, tracks: { head: { rot: [[0, 0], [0.4, 5, 'inOut'], [1.1, 5], [1.6, 0, 'inOut']], y: [[0, 0], [0.4, 4, 'inOut'], [1.1, 4], [1.6, 0, 'inOut']] }, torso: { y: [[0, 0], [0.4, 6, 'inOut'], [1.1, 6], [1.6, 0, 'inOut']] },
    armR: { y: [[0, 0], [0.4, 10, 'inOut'], [1.1, 10], [1.6, 0, 'inOut']] }, armL: { y: [[0, 0], [0.4, 8, 'inOut'], [1.1, 8], [1.6, 0, 'inOut']] }, jaw: { y: [[0, 0], [0.3, -2], [1.2, -2], [1.6, 0]] } },
    events: [[0.2, 'sfx', 'huff', { vol: 0.45 }]], layers: { blink: 0, look: 0.2, breath: 1 } },
};
// the lids follow kapak() inside clips; their own tracks are merged above (sniff, bonus)
const def = { name: 'ogre', size: [640, 520], base: [0, HIP], fade: 0.14, neck: NECK, parts, clips,
  layers: {
    breath: { period: 4.6, parts: { torso: { sy: 0.01 }, head: { y: -1.4, lag: 0.15 } } },
    blink: { every: [2.8, 6], dur: 0.16, double: 0.2, parts: { lidR: { alpha: 1, sy: 1 }, lidL: { alpha: 1, sy: 1 } } },
    look: { origin: 'head', range: 500, speed: 6, wander: { every: [2, 4.5], amount: 0.7, hold: [0.8, 2] }, parts: { head: { rot: 3 } } },
  },
  initial: 'idle',
  states: { idle: {}, tap: {}, sniff: {}, glance: {}, chuckle: {}, spin: {}, anticipate: { loop: true }, slice: { priority: 1 }, react_small: {}, react_big: { priority: 2 },
    weigh: { priority: 2 }, levelUp: { priority: 2 }, bonus: { priority: 3 }, chop: { priority: 2 }, sad: {} } };

// world transforms (rail-group px) of a pose: for the still and the tests. poz = { part: { x, y, rot } } deltas
function dunya(poz) {
  const by = {}, out = []; poz = poz || {};
  for (const p of parts) {
    const par = p.parent ? by[p.parent] : { x: NECK[0], y: NECK[1], rot: 0 }, a = par.rot * Math.PI / 180;
    const q = poz[p.name] || {}, lx = (p.x || 0) + (q.x || 0), ly = (p.y || 0) + (q.y || 0);
    const x = par.x + lx * Math.cos(a) - ly * Math.sin(a), y = par.y + lx * Math.sin(a) + ly * Math.cos(a);
    by[p.name] = { x, y, rot: par.rot + (p.rot || 0) + (q.rot || 0) };
    out.push(Object.assign({ name: p.name, tex: p.tex, size: p.size, pivot: p.pivot, z: p.z, alpha: q.alpha !== undefined ? q.alpha : p.hide ? 0 : 1 }, by[p.name]));
  }
  return out;
}
// a clip's pose at time t (deltas, linear between keys; enough for a still)
function pozAt(clip, t) {
  const c = clips[clip], out = {}; if (!c) return out;
  const val = k => { if (!Array.isArray(k)) k = k.layers ? k.layers : k; if (k.length && Array.isArray(k[0]) && Array.isArray(k[0][0])) return k.reduce((s, l) => s + val(l), 0);
    if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const a = k[i - 1], b = k[i], u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * u; } return k[k.length - 1][1]; };
  for (const [p, ch] of Object.entries(c.tracks || {})) { out[p] = {}; for (const [k, v] of Object.entries(ch)) out[p][k] = val(v.layers || v); }
  return out;
}
module.exports = { def, NECK, dunya, pozAt };
if (require.main === module) {
  const i = process.argv.indexOf('--montaj');
  if (i > 0) {
    const L = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'art', 'out', 'layout.json'), 'utf8')), F = L.frame;
    const sahne = [
      { name: 'bg', tex: 'bg/room', size: [1280, 720], pivot: [0, 0], x: 0, y: 0, rot: 0, z: -9 },
      { name: 'backing', tex: 'board/backing', size: [F.inner[2], F.inner[3]], pivot: [0, 0], x: F.inner[0], y: F.inner[1], rot: 0, z: 0.5 },
      { name: 'frame', tex: 'board/frame', size: [F.w, F.h], pivot: [0, 0], x: F.x, y: F.y, rot: 0, z: 3.5 },
    ];
    const ek = process.env.EK ? JSON.parse(process.env.EK) : [];
    const pz = process.argv[i + 3] ? (([c, t]) => pozAt(c, +t))(process.argv[i + 3].split('@')) : {};
    const items = sahne.concat(ek, dunya(pz)).sort((a, b) => a.z - b.z);
    const crop = (process.argv[i + 2] || '300,-60,1140,760').split(',').map(Number);
    fs.writeFileSync(process.argv[i + 1], JSON.stringify({ crop, scale: 1, items }));
  }
  fs.writeFileSync(path.join(__dirname, '..', 'assets', 'maskot.json'), JSON.stringify(def, null, 1) + '\n');
  console.log('maskot.json: ' + parts.length + ' parts, ' + Object.keys(clips).length + ' clips');
}
