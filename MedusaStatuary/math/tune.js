#!/usr/bin/env node
/* Grid search helper for the plinth tables (natural statistics only, nothing is written):
   node math/tune.js <mode> <layer index> <state> <n> "<a list>" "<rho list>" [TUNE json in env]
   plinth[state] = [a, then the rest of the ladder geometric with ratio rho] ; prints mean, tail and floor figures.     */
'use strict';
const E = require('../engine.js');
if (process.env.TUNE) { const merge = (a, b) => { for (const k of Object.keys(b)) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) merge(a[k], b[k]); else a[k] = b[k]; } }; merge(E.T, JSON.parse(process.env.TUNE)); }
const [mode, k, state, n] = [process.argv[2], +process.argv[3], process.argv[4], +process.argv[5]];
const As = process.argv[6].split(',').map(Number), Rs = process.argv[7].split(',').map(Number);
const L = E.T.ladder.length;
for (const a of As) for (const rho of Rs) {
  const p = [a]; let s = 0; for (let i = 1; i < L; i++) { const v = Math.pow(rho, i - 1); p.push(v); s += v; }
  for (let i = 1; i < L; i++) p[i] = p[i] / s * (1 - a);
  E.T.plinth[state] = p; E.retune();
  const x = new Float64Array(n); let m = 0, caps = 0, t5 = 0, zero = 0;
  for (let i = 1; i <= n; i++) { const v = E.playRound(mode, k * E.STEP + i, true).payoutMultiplier / 100; x[i - 1] = v; m += v; if (v >= 10000) caps++; if (v >= 5000) t5++; if (v === 0) zero++; }
  x.sort();
  console.log(`a ${a} rho ${rho}  mean ${(m / n).toFixed(1)}  p10 ${x[Math.floor(n * 0.1)].toFixed(1)} med ${x[Math.floor(n / 2)].toFixed(1)} p99 ${x[Math.floor(n * 0.99)].toFixed(0)}  >=5000 ${(t5 / n * 100).toFixed(2)}%  cap ${(caps / n * 100).toFixed(3)}%  zero ${(zero / n * 100).toFixed(2)}%`);
}
