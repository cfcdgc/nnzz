#!/usr/bin/env node
/* Tail scan: node math/scan.js <mode> <layer index> <n> [from]
   Plays n lite rounds of one layer and counts the big ones (>= 1000x, 2500x, 5000x, max win) and lists the max-win ids. */
'use strict';
const E = require('../engine.js');
if (process.env.TUNE) { const merge = (a, b) => { for (const k of Object.keys(b)) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) merge(a[k], b[k]); else a[k] = b[k]; } }; merge(E.T, JSON.parse(process.env.TUNE)); E.retune(); }
const [mode, k, n, from] = [process.argv[2], +process.argv[3], +process.argv[4], +(process.argv[5] || 1)];
const off = k * E.STEP, thr = [100000, 250000, 500000, E.WINCAP], cnt = [0, 0, 0, 0], caps = [];
let s = 0, mx = 0; const t0 = Date.now();
for (let i = from; i < from + n; i++) {
  const p = E.playRound(mode, off + i, true).payoutMultiplier; s += p; if (p > mx) mx = p;
  for (let j = 0; j < 4; j++) if (p >= thr[j]) cnt[j]++;
  if (p >= E.WINCAP && caps.length < 20) caps.push(off + i);
}
console.log(`${mode}/${E.strataFor(mode)[k].key} n=${n} mean ${(s / n / 100).toFixed(2)}x max ${mx / 100}x  >=1000x 1/${(n / cnt[0]).toFixed(0)}  >=2500x 1/${(n / cnt[1]).toFixed(0)}  >=5000x 1/${(n / cnt[2]).toFixed(0)}  cap ${cnt[3]} (1/${(n / cnt[3]).toFixed(0)}) ${caps.join(' ')}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
