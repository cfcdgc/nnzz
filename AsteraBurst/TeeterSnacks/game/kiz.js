/* kiz.js — the night-shift girl: one cut-out puppet for Sahne.Kukla (kits/sahne/API-kukla.md).
   Parts are the painted pieces of art/gen/raw/c2_parcalar + c3_baslar (cut by art/tools/kes.py, written by art/tools/build.py);
   units = the cut pieces' own pixels (the game textures are 0.6 of that, Kukla stretches them to `size`).
   Assembly (art/tools/rig.json, checked with art/tools/rig.py): the torso turns about the hips; the legs hang from the hips UNDER
   the shorts; the arms hang from the shoulders UNDER the jacket; the head sits BEHIND the collar. Faces are whole painted heads
   (calm, blink, wince, joy, wow) padded to one canvas with the neck at the same point, swapped as `tex` and held >= 4 frames.
   She faces right, toward the machine: legR kicks to the right (negative rotation), armR is the arm next to the machine.
   Clips: idle (+ breath, blink, look), shift (fidget), toss (a coin into the slot), watch (held while a snack teeters), wince,
   yay (small win), joy (fist pump), wow (both arms up, a hop), kick (step in, wind up, the sneaker hits at KICK_HIT s), shove
   (the shoulder hits the side at SHOVE_HIT s).                                                                             */
(function (root) {
  'use strict';
  const KICK_HIT = 0.46, SHOVE_HIT = 0.36;
  const P = (name, o) => Object.assign({ name }, o);
  const tanim = {
    name: 'kiz',
    size: [820, 1360], base: [0, 680], fade: 0.14,
    parts: [
      // the torso (jacket + shorts) turns about the hips; z 3 covers the tops of arms and legs
      P('torso', { x: 0, y: 110, size: [429, 599], pivot: [214 / 429, 520 / 599], z: 3, tex: 'girl/torso', arc: [-16, 18] }),
      P('legL', { x: -102, y: 110, size: [229, 610], pivot: [117 / 229, 40 / 610], z: 1, tex: 'girl/legL', arc: [-14, 16] }),
      P('legR', { x: 108, y: 110, size: [238, 609], pivot: [68 / 238, 40 / 609], z: 1, tex: 'girl/legR', arc: [-80, 28] }),
      P('armL', { parent: 'torso', x: -174, y: -415, size: [180, 526], pivot: [100 / 180, 40 / 526], z: 0, tex: 'girl/armL', arc: [-30, 165] }),
      P('armR', { parent: 'torso', x: 178, y: -415, size: [179, 526], pivot: [80 / 179, 40 / 526], z: 0, tex: 'girl/armR', arc: [-170, 30] }),
      P('head', { parent: 'torso', x: -8, y: -458, sx: 0.9, sy: 0.9, size: [327, 355], pivot: [225 / 327, 300 / 355], z: 2, tex: 'girl/head_calm', arc: [-14, 14] }),
      // where the gum bubble grows (the stage draws it; a slot follows the head)
      P('agiz', { parent: 'head', slot: true, x: -46, y: -58, z: 4 }),
      // the hand of the right arm (coin toss start point)
      P('elR', { parent: 'armR', slot: true, x: 10, y: 450, z: 4 }),
    ],
    layers: {
      breath: { period: 3.4, parts: { torso: { sy: 0.012 }, head: { y: -4, lag: 0.12 }, armL: { rot: 1.2 }, armR: { rot: -1.2 } } },
      blink: { every: [2.4, 5.2], dur: 0.17, double: 0.18, parts: { head: { tex: 'girl/head_blink' } } },
      look: { origin: 'head', range: 900, speed: 6, wander: { every: [3, 7], amount: 0.6, hold: [0.8, 2] }, parts: { head: { rot: 5 } } },
    },
    clips: {
      idle: { dur: 4.2, loop: true, layers: { breath: 1, blink: 1, look: 1 },
        tracks: {
          torso: { rot: [[0, 0], [1.4, 1.4], [2.8, -0.8], [4.2, 0]] },
          head: { rot: [[0, 0], [1.6, -1.5], [3.0, 1.2], [4.2, 0]] },
          armL: { rot: [[0, 0], [1.2, 2.5], [2.9, -1.5], [4.2, 0]] },
          armR: { rot: [[0, 0], [1.5, -2.2], [3.1, 1.6], [4.2, 0]] },
          legL: { rot: [[0, 0], [2.1, 1.2], [4.2, 0]] },
          $root: { x: [[0, 0], [2.1, 6], [4.2, 0]] },
        } },
      // fidget: she shifts her weight and rolls a shoulder
      shift: { dur: 1.6,
        tracks: {
          torso: { rot: [[0, 0], [0.5, -3], [1.1, 1.5], [1.6, 0]] },
          armR: { rot: [[0, 0], [0.45, -9], [1.0, 3], [1.6, 0]] },
          armL: { rot: [[0, 0], [0.6, 6], [1.6, 0]] },
          legL: { rot: [[0, 0], [0.5, 4], [1.6, 0]] },
          $root: { x: [[0, 0], [0.6, -10], [1.6, 0]] },
        } },
      // a coin into the slot: the right arm flicks forward (the coin leaves the hand at 0.28 s)
      toss: { dur: 0.62,
        tracks: {
          armR: { rot: [[0, 0], [0.14, 14, 'out'], [0.28, -78, 'in'], [0.4, -70], [0.62, 0, 'inOut']] },
          torso: { rot: [[0, 0], [0.14, -2], [0.3, 4], [0.62, 0]] },
          head: { rot: [[0, 0], [0.3, 4], [0.62, 0]] },
        } },
      // a snack teeters: she leans in, fists up, a tight tremble (held state, loops)
      watch: { dur: 0.64, loop: true, fade: 0.2, layers: { breath: 0.4, blink: 0.3, look: 1 },
        tracks: {
          torso: { rot: [[0, 6], [0.16, 6.8], [0.32, 5.6], [0.48, 6.6], [0.64, 6]] },
          head: { rot: [[0, 4], [0.32, 5], [0.64, 4]] },
          armR: { rot: [[0, -34], [0.16, -37], [0.32, -33], [0.48, -36], [0.64, -34]] },
          armL: { rot: [[0, -22], [0.2, -25], [0.44, -21], [0.64, -22]] },
          legL: { rot: [[0, 3], [0.64, 3]] },
          $root: { sy: [[0, 0.985], [0.32, 0.98], [0.64, 0.985]] },
        } },
      // it stuck: she flinches back, the face winces, the shoulders drop
      wince: { dur: 1.05,
        layers: { blink: 0, look: 0.3 },
        tracks: {
          head: { tex: [[0, 'girl/head_wince'], [0.95, 'girl/head_calm']], rot: [[0, 0], [0.12, -8, 'out'], [0.6, -5], [1.05, 0]] },
          torso: { rot: [[0, 0], [0.12, -4.5, 'out'], [0.55, -3], [1.05, 0]] },
          armL: { rot: [[0, 0], [0.14, 10], [0.6, 6], [1.05, 0]] },
          armR: { rot: [[0, 0], [0.14, 14], [0.6, 8], [1.05, 0]] },
          $root: { sy: [[0, 1], [0.14, 0.965], [0.6, 0.975], [1.05, 1]], x: [[0, 0], [0.14, -8], [1.05, 0]] },
        } },
      // a small win: one quick fist
      yay: { dur: 0.85,
        layers: { blink: 0, look: 0.3 },
        tracks: {
          head: { tex: [[0, 'girl/head_joy'], [0.8, 'girl/head_calm']], rot: [[0, 0], [0.2, 4], [0.85, 0]] },
          armR: { rot: [[0, 0], [0.1, 10, 'out'], [0.26, -118, 'in'], [0.4, -108], [0.52, -120], [0.85, 0, 'inOut']] },
          torso: { rot: [[0, 0], [0.26, -3], [0.85, 0]] },
          $root: { y: [[0, 0], [0.1, 6], [0.28, -16, 'out'], [0.46, 0, 'in'], [0.85, 0]] },
        } },
      // a good win: fist pump twice and a hop
      joy: { dur: 1.35,
        layers: { blink: 0, look: 0.3 },
        tracks: {
          head: { tex: [[0, 'girl/head_joy'], [1.28, 'girl/head_calm']], rot: [[0, 0], [0.3, 6], [0.8, -4], [1.35, 0]] },
          armR: { rot: [[0, 0], [0.12, 12, 'out'], [0.3, -150, 'in'], [0.5, -128], [0.68, -155], [0.9, -132], [1.35, 0, 'inOut']] },
          armL: { rot: [[0, 0], [0.3, 24], [0.9, 18], [1.35, 0]] },
          torso: { rot: [[0, 0], [0.12, 3], [0.3, -4], [0.9, -2], [1.35, 0]] },
          legR: { rot: [[0, 0], [0.3, -8], [0.6, 0]] },
          $root: { y: [[0, 0], [0.12, 10], [0.32, -34, 'out'], [0.52, 0, 'in'], [0.62, 6], [0.75, 0]], sy: [[0, 1], [0.12, 0.95], [0.3, 1.03], [0.52, 0.96], [0.7, 1]] },
        } },
      // something huge: both arms up, a big hop, the wow face
      wow: { dur: 1.8,
        layers: { blink: 0, look: 0.3 },
        tracks: {
          head: { tex: [[0, 'girl/head_wow'], [1.7, 'girl/head_calm']], rot: [[0, 0], [0.35, -5], [1.0, 4], [1.8, 0]] },
          armR: { rot: [[0, 0], [0.14, 14, 'out'], [0.36, -158, 'in'], [0.7, -146], [1.0, -160], [1.8, 0, 'inOut']] },
          armL: { rot: [[0, 0], [0.14, -10, 'out'], [0.36, 150, 'in'], [0.7, 138], [1.0, 152], [1.8, 0, 'inOut']] },
          torso: { rot: [[0, 0], [0.36, -3], [1.0, 2], [1.8, 0]] },
          legR: { rot: [[0, 0], [0.36, -10], [0.7, 0]] },
          legL: { rot: [[0, 0], [0.36, 8], [0.7, 0]] },
          $root: { y: [[0, 0], [0.14, 14], [0.4, -60, 'out'], [0.66, 0, 'in'], [0.76, 10], [0.9, 0]], sy: [[0, 1], [0.14, 0.93], [0.36, 1.05], [0.66, 0.94], [0.86, 1]] },
        } },
      // the kick: step in (0-0.24), the leg winds back (0.24-0.36), the sneaker hits the machine at KICK_HIT, recoil, step back
      kick: { dur: 1.15,
        layers: { blink: 0, look: 0.3 },
        tracks: {
          $root: { x: [[0, 0], [0.24, 150, 'inOut'], [0.46, 160], [0.8, 150], [1.15, 0, 'inOut']], y: [[0, 0], [0.12, -10], [0.24, 0]] },
          torso: { rot: [[0, 0], [0.24, 4], [0.36, 7], [0.46, -12, 'in'], [0.62, -10], [0.9, -2], [1.15, 0]] },
          legR: { rot: [[0, 0], [0.24, 6], [0.36, 24, 'out'], [0.46, -62, 'in'], [0.58, -58], [0.82, -6, 'inOut'], [1.15, 0]] },
          legL: { rot: [[0, 0], [0.36, -3], [0.46, 6], [0.8, 2], [1.15, 0]] },
          armL: { rot: [[0, 0], [0.36, 10], [0.46, 42, 'out'], [0.7, 30], [1.15, 0]] },
          armR: { rot: [[0, 0], [0.36, 12], [0.46, -30, 'out'], [0.7, -20], [1.15, 0]] },
          head: { tex: [[0, 'girl/head_calm'], [0.38, 'girl/head_wince'], [0.78, 'girl/head_calm']], rot: [[0, 0], [0.46, -6], [0.8, -2], [1.15, 0]] },
        } },
      // the shoulder shove (Shake): step in, the shoulder slams the side at SHOVE_HIT
      shove: { dur: 0.95,
        layers: { blink: 0, look: 0.3 },
        tracks: {
          $root: { x: [[0, 0], [0.22, 130, 'inOut'], [0.36, 182, 'in'], [0.5, 165], [0.95, 0, 'inOut']] },
          torso: { rot: [[0, 0], [0.22, -5], [0.36, 13, 'in'], [0.5, 9], [0.95, 0]] },
          armR: { rot: [[0, 0], [0.22, 12], [0.36, 22], [0.95, 0]] },
          armL: { rot: [[0, 0], [0.36, -18], [0.95, 0]] },
          legL: { rot: [[0, 0], [0.36, 10], [0.6, 4], [0.95, 0]] },
          legR: { rot: [[0, 0], [0.36, -8], [0.95, 0]] },
          head: { tex: [[0, 'girl/head_wince'], [0.7, 'girl/head_calm']], rot: [[0, 0], [0.36, -7], [0.95, 0]] },
        } },
    },
    initial: 'idle',
    states: {
      idle: { fidgets: [{ clip: 'shift', every: [5, 10] }] },
      watch: { clip: 'watch', loop: true, priority: 1 },
      wince: { clip: 'wince', priority: 2 },
      yay: { clip: 'yay', priority: 2 },
      joy: { clip: 'joy', priority: 3 },
      wow: { clip: 'wow', priority: 4 },
      toss: { clip: 'toss', priority: 2 },
      kick: { clip: 'kick', priority: 5 },
      shove: { clip: 'shove', priority: 5 },
    },
  };
  root.KizTanim = { tanim, KICK_HIT, SHOVE_HIT };
})(typeof window !== 'undefined' ? window : globalThis);
