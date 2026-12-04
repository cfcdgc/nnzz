#!/usr/bin/env node
/* Tail count of one layer (lite rounds, nothing written): node math/kuyruk.js <mode> <layer> <from id> <n>
   Prints mean and how many rounds reach 1000x, 5000x, 10000x, 15000x, 20000x and the max win. */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const [mode, ad, from, n] = [process.argv[2], process.argv[3], +process.argv[4] || 1, +process.argv[5] || 100000];
const L = E.katmanlar(mode).find(x => x.ad === ad);
const th = [1000, 5000, 10000, 15000, 20000, 25000], cnt = th.map(() => 0); let s = 0, t0 = Date.now();
for (let i = from; i < from + n; i++) { const p = E.playRound(mode, L.taban + i, true).payoutMultiplier / 100; s += p; th.forEach((t, k) => { if (p >= t) cnt[k]++; }); }
console.log(`${mode}/${ad} n ${n} mean ${(s / n).toFixed(3)}x ` + th.map((t, k) => `>=${t}: ${cnt[k]}`).join('  ') + `  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
