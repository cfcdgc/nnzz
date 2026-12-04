#!/usr/bin/env node
// Tail figures of one stratum (tuning aid): node math/kuyruk.js <mode> <stratum key> <n>
'use strict';
const E = require('../engine.js');
const [mode, key, n] = [process.argv[2], process.argv[3] || 'buy', +(process.argv[4] || 100000)];
const st = E.strataFor(mode).find(s => s.key === key);
const xs = new Float64Array(n); const t0 = Date.now();
for (let i = 0; i < n; i++) xs[i] = E.playRound(mode, st.from + i).payoutMultiplier / 100;
xs.sort();
const q = p => xs[Math.min(n - 1, Math.floor(p * n))], at = t => { let c = 0; for (const x of xs) if (x >= t) c++; return c / n; };
let m = 0; for (const x of xs) m += x; m /= n;
console.log(mode, key, n, 'mean', m.toFixed(2), 'min', xs[0], 'p10', q(.1), 'p50', q(.5), 'p90', q(.9), 'p99', q(.99), 'max', xs[n - 1],
  '>=1000', at(1000), '>=2500', at(2500), 'cap', at(5000), (Date.now() - t0) / 1000 + 's');
