/* maskot-uret.js — writes game/assets/maskot.json: the peacock showgirl as a cut-out puppet (Sahne.Kukla), seated on her swing.
   Units: texture px of game/assets/art/maskot/*.webp (art/is/parca.py cuts them from art/gen/raw/m1_govde + m2_uzuv).
   Chef note 1 (4 Dec): bird legs, cream gloves, closed sequined corset; every joint under the costume: shoulders under the boa,
   elbows inside the glove knobs, hips under the feather skirt, knees under the garters. The tail is NOT a part here: the stage
   draws it feather by feather behind the board (sahne-oyun.js kuyruk), pinned to the hip point behind the corset.
   Run: node tools/maskot-uret.js   preview: python art/is/onizle.py game/assets/maskot.json out.jpg 0.4 */
'use strict';
const fs = require('fs'), path = require('path');
const BOY = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'art', 'is', 'maskot-boy.json'), 'utf8'));
const sz = t => BOY[t].slice();
const P = (name, tex, o) => Object.assign({ name, tex: 'm_' + tex, size: sz(tex) }, o);
const REST = module.exports.REST = {
  ustR: -28, onR: 50, ustL: 60, onL: -101, uylF: 64, incF: -58, uylN: 78, incN: -70, bas: 0,
};
const parts = [
  P('govde', 'govde', { x: 0, y: 0, pivot: [0.5, 0.9], z: 6 }),
  P('bas', 'bas', { parent: 'govde', x: 11, y: -425, pivot: [0.566, 0.865], z: 5, arc: [-14, 14] }),
  P('kapak', 'kapak', { parent: 'bas', x: -11, y: -128, pivot: [0.5, 0.5], z: 8, hide: true }),
  P('kapakK', 'kapakL', { parent: 'bas', x: -116, y: -113, pivot: [0.5, 0.5], z: 8, hide: true }),
  P('gaga', 'gaga', { parent: 'bas', x: -78, y: -70, pivot: [0.5, 0.5], z: 8, hide: true }),
  // far arm (her right): shoulder under the boa, raised forearm holds the fan beside her head (the cover's pose)
  P('ustR', 'ustkol', { parent: 'govde', x: 118, y: -340, pivot: [0.5, 0.06], rot: REST.ustR, z: 4 }),
  P('onR', 'onkol_yelpaze', { parent: 'ustR', x: 0, y: 258, pivot: [0.564, 0.955], rot: REST.onR, z: 5.5 }),
  // near arm (her left), chef fix 4 Dec: the shoulder sits at necklace height under the boa's upper-left; the upper arm leaves
  // the boa sideways so the elbow knob shows outside it, and the forearm (in front of the body) rests the hand just below the
  // hip. 0.9 scale keeps the long glove at a natural length. The open glove still swings out to present the board.
  P('ustL', 'ustkol', { parent: 'govde', x: -150, y: -385, pivot: [0.5, 0.06], rot: REST.ustL, sx: 0.9, sy: 0.9, z: 4 }),
  P('onL', 'onkol', { parent: 'ustL', x: 0, y: 258, pivot: [0.74, 0.035], rot: REST.onL, z: 7 }),
  // legs crossed at the knee: thighs out from under the feather skirt, shins out from under the garters (toes to the board)
  P('uylF', 'uyluk', { parent: 'govde', x: -10, y: -50, pivot: [0.53, 0.08], rot: REST.uylF, z: 1 }),
  P('incF', 'incik', { parent: 'uylF', x: 0, y: 345, pivot: [0.43, 0.05], rot: REST.incF, sx: -1, z: 0 }),
  P('uylN', 'uyluk', { parent: 'govde', x: -45, y: -30, pivot: [0.53, 0.08], rot: REST.uylN, z: 3 }),
  P('incN', 'incik', { parent: 'uylN', x: 0, y: 345, pivot: [0.43, 0.05], rot: REST.incN, sx: -1, z: 2 }),
];

const K = (t, v, e) => (e ? [t, v, e] : [t, v]);
const show = (t0, t1) => [[t0 - 0.01, 0], [t0, 1, 'out'], [t1, 1], [t1 + 0.05, 0]];
const clips = {
  // idle: the fan waves slowly, the feet swing with the swing, the head sways a little
  idle: { dur: 4, loop: true, tracks: {
    onR: { rot: [[0, 0], [1, -7, 'sine'], [2, 0, 'sine'], [3, -7, 'sine'], [4, 0, 'sine']] },
    onL: { rot: [[0, 0], [2, 5, 'sine'], [4, 0, 'sine']] },
    bas: { rot: [[0, 0], [2, -2.5, 'sine'], [4, 0, 'sine']] },
    incN: { rot: [[0, 0], [1, 7, 'sine'], [2, 0, 'sine'], [3, 7, 'sine'], [4, 0, 'sine']] },
    incF: { rot: [[0, 3], [1, 0, 'sine'], [2, 3, 'sine'], [3, 0, 'sine'], [4, 3, 'sine']] } } },
  // fidget: she fans her face, eyes closed, flattered
  preen: { dur: 1.7, tracks: {
    onR: { rot: [[0, 0], [0.3, -22, 'out'], [0.5, -12, 'sine'], [0.7, -22, 'sine'], [0.9, -12, 'sine'], [1.1, -22, 'sine'], [1.7, 0, 'sine']] },
    bas: { rot: [[0, 0], [0.3, 5, 'out'], [1.2, 4], [1.7, 0, 'sine']] },
    kapak: { alpha: show(0.32, 1.15) }, kapakK: { alpha: show(0.32, 1.15) } } },
  // spin: a "go on" flick of the open glove at the board, a kick of the feet
  spin: { dur: 0.9, tracks: {
    onL: { rot: [[0, 0], [0.18, 16, 'sine'], [0.42, -14, 'out'], [0.9, 0, 'sine']] },
    bas: { rot: [[0, 0], [0.2, 3, 'sine'], [0.45, -4, 'out'], [0.9, 0, 'sine']] },
    incN: { rot: [[0, 0], [0.3, 16, 'out'], [0.9, 0, 'sine']] }, incF: { rot: [[0, 0], [0.36, 10, 'out'], [0.9, 0, 'sine']] } } },
  // anticipation: she leans to the board, the fan pressed to her beak, the glove trembles
  anticipate: { dur: 0.6, loop: true, tracks: {
    govde: { rot: [[0, -3], [0.3, -4.5, 'sine'], [0.6, -3, 'sine']] },
    bas: { rot: [[0, -7], [0.3, -9, 'sine'], [0.6, -7, 'sine']] },
    onR: { rot: [[0, -26], [0.3, -30, 'sine'], [0.6, -26, 'sine']] },
    onL: { rot: [[0, 10], [0.15, 14], [0.3, 10], [0.45, 14], [0.6, 10]] },
    incN: { rot: [[0, -6], [0.3, -9, 'sine'], [0.6, -6, 'sine']] } } },
  // Fan Spread: she winds the fan back, flings it at the board (the stage opens the tail and throws the feathers), flicks
  // twice more, then a wink
  fan: { dur: 1.7, tracks: {
    onR: { rot: [[0, 0], [0.2, 16, 'sine'], [0.42, -36, 'out'], [0.66, -24, 'sine'], [0.86, -36, 'out'], [1.08, -24, 'sine'], [1.7, 0, 'sine']] },
    ustR: { rot: [[0, 0], [0.2, 3, 'sine'], [0.42, -5, 'out'], [1.7, 0, 'sine']] },
    govde: { rot: [[0, 0], [0.42, -4, 'out'], [1.2, -3], [1.7, 0, 'sine']] },
    bas: { rot: [[0, 0], [0.4, -7, 'out'], [1.2, -5], [1.7, 0, 'sine']] },
    onL: { rot: [[0, 0], [0.42, -10, 'out'], [1.3, -8], [1.7, 0, 'sine']] },
    gaga: { alpha: show(0.42, 1.0) }, kapak: { alpha: show(1.2, 1.5) } } },
  // small win: a wink and a blown kiss from the open glove
  react_small: { dur: 1.25, tracks: {
    kapak: { alpha: show(0.16, 0.62) },
    onL: { rot: [[0, 0], [0.3, 62, 'out'], [0.55, 58, 'sine'], [0.78, -6, 'out'], [1.25, 0, 'sine']] },
    ustL: { rot: [[0, 0], [0.3, -4, 'out'], [0.78, 0, 'sine']] },
    bas: { rot: [[0, 0], [0.3, -4, 'out'], [0.7, 3, 'sine'], [1.25, 0, 'sine']] } } },
  // big win: both arms up, the fan flourishes, the feet kick, beak open
  react_big: { dur: 1.8, tracks: {
    onR: { rot: [[0, 0], [0.2, 12, 'sine'], [0.45, -30, 'out'], [0.7, 18, 'sine'], [0.95, -22, 'sine'], [1.2, 10, 'sine'], [1.8, 0, 'sine']] },
    onL: { rot: [[0, 0], [0.3, 70, 'out'], [0.6, 62, 'sine'], [0.9, 72, 'sine'], [1.3, 66, 'sine'], [1.8, 0, 'sine']] },
    incN: { rot: [[0, 0], [0.3, 28, 'out'], [0.6, 0, 'sine'], [0.9, 24, 'out'], [1.2, 0, 'sine']] },
    incF: { rot: [[0, 0], [0.45, 20, 'out'], [0.75, 0, 'sine'], [1.05, 16, 'out'], [1.4, 0, 'sine']] },
    bas: { rot: [[0, 0], [0.3, -6, 'out'], [0.7, 5, 'sine'], [1.1, -3, 'sine'], [1.8, 0, 'sine']] },
    govde: { y: [[0, 0], [0.3, -10, 'out'], [0.55, 0, 'quadIn'], [0.85, -8, 'out'], [1.1, 0, 'quadIn']] },
    gaga: { alpha: show(0.26, 1.4) } } },
  // Final Bow: a deep bow from the seat, the fan sweeps low toward the board
  bow: { dur: 1.5, tracks: {
    govde: { rot: [[0, 0], [0.4, -13, 'out'], [0.95, -13, 'sine'], [1.5, 0, 'sine']] },
    bas: { rot: [[0, 0], [0.4, -9, 'out'], [0.95, -9], [1.5, 0, 'sine']] },
    onR: { rot: [[0, 0], [0.4, -44, 'out'], [0.95, -40, 'sine'], [1.5, 0, 'sine']] },
    onL: { rot: [[0, 0], [0.4, -16, 'out'], [0.95, -14], [1.5, 0, 'sine']] },
    kapak: { alpha: show(0.35, 1.0) }, kapakK: { alpha: show(0.35, 1.0) } } },
  // bonus: arms up, two kicks, beak open, a wink at the end
  bonus: { dur: 2, tracks: {
    onR: { rot: [[0, 0], [0.25, -30, 'out'], [0.5, 16, 'sine'], [0.75, -26, 'sine'], [1.0, 14, 'sine'], [1.3, -10, 'sine'], [2, 0, 'sine']] },
    onL: { rot: [[0, 0], [0.3, 72, 'out'], [1.4, 64, 'sine'], [2, 0, 'sine']] },
    incN: { rot: [[0, 0], [0.3, 30, 'out'], [0.6, 0, 'sine'], [0.9, 30, 'out'], [1.2, 0, 'sine']] },
    incF: { rot: [[0, 0], [0.45, 22, 'out'], [0.75, 0, 'sine'], [1.05, 22, 'out'], [1.4, 0, 'sine']] },
    bas: { rot: [[0, 0], [0.4, 5, 'sine'], [0.7, -5, 'sine'], [1.0, 5, 'sine'], [1.3, -3, 'sine'], [2, 0, 'sine']] },
    gaga: { alpha: show(0.2, 1.3) }, kapak: { alpha: show(1.45, 1.8) } } },
  // sad: the head droops, the fan drops, eyes half closed
  sad: { dur: 1.5, tracks: {
    bas: { rot: [[0, 0], [0.4, 8, 'out'], [1.1, 7], [1.5, 0, 'sine']], y: [[0, 0], [0.4, 8, 'out'], [1.1, 6], [1.5, 0, 'sine']] },
    onR: { rot: [[0, 0], [0.45, 30, 'out'], [1.1, 26], [1.5, 0, 'sine']] },
    onL: { rot: [[0, 0], [0.45, -12, 'out'], [1.1, -10], [1.5, 0, 'sine']] },
    govde: { sy: [[0, 1], [0.4, 0.975, 'out'], [1.1, 0.98], [1.5, 1, 'sine']] },
    kapak: { alpha: show(0.3, 1.15) }, kapakK: { alpha: show(0.3, 1.15) } } },
};
const def = { name: 'maskot', texBase: 'maskot/', size: [1400, 1300], base: [0, 0], fade: 0.16, parts, clips,
  layers: { breath: { period: 3.8, parts: { govde: { sy: 0.012 }, bas: { y: -4, lag: 0.15 } } },
    blink: { every: [2.6, 5.4], dur: 0.15, double: 0.18, parts: { kapak: { visible: true, alpha: 1 }, kapakK: { visible: true, alpha: 1 } } },
    look: { origin: 'bas', range: 900, speed: 7, wander: true, parts: { bas: { rot: 3 } } } },
  initial: 'idle',
  states: { idle: { fidgets: [{ clip: 'preen', every: [7, 12] }] }, spin: { priority: 1 }, anticipate: { loop: true, priority: 2 }, fan: { priority: 3 },
    react_small: { priority: 2 }, react_big: { priority: 3 }, bow: { priority: 4 }, bonus: { priority: 4 }, sad: { priority: 1 } } };
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, '..', 'game', 'assets', 'maskot.json'), JSON.stringify(def, null, 1) + '\n');
  console.log('maskot.json', parts.length, 'parts');
}
module.exports.def = def;
