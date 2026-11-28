#!/usr/bin/env node
/* Base-spin anatomy for tuning: raw way pay, multiplier share, bone statistics. node math/probe.js [mode=base] [N=400000] */
'use strict';
const E = require('../engine.js');
const mode = process.argv[2] || 'base', N = +(process.argv[3] || 400000);
let raw = 0, win = 0, hit = 0, boneSpins = 0, boneWin = 0, big = 0, seen250 = 0, paid250 = 0, n3 = 0, n4 = 0, n5 = 0, multWin = 0, waste = 0;
const bySym = {};
for (let i = 1; i <= N; i++) {
  const b = E.playRound(mode, i);
  const bn = b.events.find(e => e.type === 'bones'), w = b.events.find(e => e.type === 'win');
  if (bn) { boneSpins++; if (w) boneWin++; else waste++; if (bn.grabs.some(g => g.v >= 250)) { seen250++; if (w) paid250++; } }
  if (w) { hit++; raw += w.base; win += w.spinWin; if (w.spinWin > w.base) multWin += w.spinWin;
    for (const x of w.wins) { if (x.n === 3) n3 += x.base; else if (x.n === 4) n4 += x.base; else n5 += x.base; bySym[x.sym] = (bySym[x.sym] || 0) + x.base; } }
  if (b.payoutMultiplier >= 10000) big++;
}
const f = x => (x / N / 100).toFixed(4);
console.log(`${mode} stratum 0, ${N} spins: hit ${(hit / N * 100).toFixed(2)}%  raw pay ${f(raw)}x  with tags ${f(win)}x  (multiplied spins pay ${f(multWin)}x)`);
console.log(`raw by length: 3 ${f(n3)}  4 ${f(n4)}  5 ${f(n5)}   by symbol: ${E.REG.map(s => s + ' ' + f(bySym[s] || 0)).join('  ')}`);
console.log(`bone spins ${(boneSpins / N * 100).toFixed(2)}% (1 in ${(N / boneSpins).toFixed(1)}), of which won ${(boneWin / boneSpins * 100).toFixed(1)}%; x250+ bone seen 1 in ${seen250 ? Math.round(N / seen250) : '-'}, paid ${paid250}/${seen250}; >=100x 1 in ${big ? Math.round(N / big) : '-'}`);
