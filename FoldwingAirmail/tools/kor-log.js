#!/usr/bin/env node
/* What the screen shows, round by round, for a blind play-test reader (G0). Natural layer probabilities, a fixed seed.
   node tools/kor-log.js [rounds=50] > qa/proto/kor-oyun-log.txt                                                       */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js')), S = require(path.join(ROOT, 'game', 'proto-sched.js'));
let a = 20261204; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const fx = v => '×' + (v / 100 >= 10 ? Math.round(v / 100) : +(v / 100).toFixed(2));
const ROWN = ['gold top row', 'second row', 'middle row', 'fourth row', 'bottom row'];
const N = +(process.argv[2] || 50);
// a player who changes fold now and then and sometimes sends 3 or 5 letters
let fold = 'glider', n = 1, bal = 100, out = [];
for (let k = 1; k <= N; k++) {
  if (rnd() < 0.2) fold = ['dart', 'glider', 'stunt'][Math.floor(rnd() * 3)];
  if (rnd() < 0.15) n = [1, 3, 5][Math.floor(rnd() * 3)];
  const mode = n === 1 ? fold : fold + n, L = E.katmanlar(mode);
  let x = rnd(), i = 0; for (; i < L.length - 1; i++) { if (x < L[i].olasilik) break; x -= L[i].olasilik; }
  const b = E.playRound(mode, L[i].taban + 1 + Math.floor(rnd() * 4000)), sc = S.schedule(b);
  bal += b.payoutMultiplier / 100 - E.MODES[mode].cost;
  const parts = b.events.filter(e => e.type === 'letter').map(e => {
    let s = (e.loop ? 'loops' : 'flies') + (e.gust ? ', the fan pushes it ' + (e.gust > 0 ? 'down' : 'up') : '') + (e.graze ? ', it clips the chandelier' : '');
    if (e.end === 'land') { const nv = E.wallOf(e.fold)[e.near[0]][e.near[1]]; s += `, wobbles between ${fx(e.deger)} and ${fx(nv)} (${ROWN[e.near[0]]}), slides into ${fx(e.deger)}; the raven stamps ${fx(e.deger)}`; }
    else if (e.end === 'airmail') s += `, climbs out through the skylight; a pigeon brings back a parcel stamped ${fx(e.deger)}`;
    else if (e.where === 'frame') s += `, heads for ${fx(E.wallOf(e.fold)[e.r][e.c])} (${ROWN[e.r]}), bonks the frame and falls to the floor`;
    else s += e.where === 'basket' ? ', loses lift and drops into the wastebasket' : ', loses lift and skids on the floor';
    return s;
  });
  out.push(`Round ${k}: ${fold.toUpperCase()}, ${n} letter${n > 1 ? 's' : ''} (cost ${n}). ` + parts.map((p, j) => (n > 1 ? `Letter ${j + 1} ` : 'The plane ') + p).join('. ') + `. Round win ${fx(b.payoutMultiplier)}. Took ${sc.dur.toFixed(1)} s. Balance ${bal.toFixed(2)}.`);
}
console.log(out.join('\n'));
