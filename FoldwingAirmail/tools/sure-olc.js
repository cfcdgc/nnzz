#!/usr/bin/env node
/* Round length, readable approach and near miss per mode, from the engine + the timeline (natural layer probabilities).
   node tools/sure-olc.js [rounds per mode=4000] -> qa/proto/sure-dagilim.json                                         */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js')), S = require(path.join(ROOT, 'game', 'proto-sched.js'));
let a = 4122026; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const N = +(process.argv[2] || 4000), out = {};
const q = (s, f) => s[Math.min(s.length - 1, Math.floor(f * s.length))];
for (const m of Object.keys(E.MODES)) {
  const L = E.katmanlar(m), d = []; let appr = 0, near = 0;
  for (let k = 0; k < N; k++) {
    let x = rnd(), i = 0; for (; i < L.length - 1; i++) { if (x < L[i].olasilik) break; x -= L[i].olasilik; }
    const b = E.playRound(m, L[i].taban + 1 + Math.floor(rnd() * 4000)), s = S.schedule(b); d.push(s.dur);
    if (s.approachLead >= 0.5) appr++;
    if (b.events.some(e => e.type === 'letter' && ((e.end === 'land' && E.wallOf(e.fold)[e.near[0]][e.near[1]] > e.deger) || e.where === 'frame'))) near++;
  }
  d.sort((x, y) => x - y);
  out[m] = { median: +q(d, 0.5).toFixed(2), p90: +q(d, 0.9).toFixed(2), max: +d[d.length - 1].toFixed(2), turboMedian: +(q(d, 0.5) / S.T.TURBO).toFixed(2),
    approachAtLeast05sPct: +(appr / N * 100).toFixed(1), nearMissPct: +(near / N * 100).toFixed(1) };
  console.log(m.padEnd(8), JSON.stringify(out[m]));
}
fs.writeFileSync(path.join(ROOT, 'qa', 'proto', 'sure-dagilim.json'), JSON.stringify({ rounds: N, modes: out }, null, 1));
