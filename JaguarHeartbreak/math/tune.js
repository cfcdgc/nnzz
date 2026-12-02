#!/usr/bin/env node
/* Quick raw statistics for tuning (no weights, no files). Every layer is sampled on its own and combined with its exact
   probability, so rare layers are measured well.
     node math/tune.js [modes] [n per layer] [json overrides of T, deep-merged]
   e.g. node math/tune.js base,fifth 20000 '{"scatter":{"base":0.055}}'                                             */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const args = process.argv.slice(2);
const modes = (args[0] || Object.keys(E.MODES).join(',')).split(','), N = +(args[1] || 20000);
if (args[2]) {
  const merge = (a, b) => { for (const k of Object.keys(b)) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else a[k] = b[k]; } };
  merge(E.T, JSON.parse(args[2]));
}
for (const mode of modes) {
  const cost = E.MODES[mode].cost, layers = E.katmanlar(mode);
  let mean = 0, m2 = 0, hit = 0, cap = 0, p5k = 0;
  const rows = [];
  for (const L of layers) {
    const n = L.ad === 'dogal' || L.ad === 'none' || L.ad === 'strike' ? N : Math.max(2000, Math.round(N / 4));
    let s = 0, s2 = 0, h = 0, c = 0, k5 = 0, below = 0; const pays = [];
    const t0 = Date.now();
    for (let i = 1; i <= n; i++) {
      const b = E.playRound(mode, L.taban + i), x = b.payoutMultiplier / 100;
      s += x; s2 += x * x; if (x > 0) h++; if (b.payoutMultiplier >= E.WINCAP) c++; if (x >= 5000) k5++; if (x < 300) below++; pays.push(x);
    }
    pays.sort((a, b) => a - b);
    const q = f => pays[Math.min(n - 1, Math.floor(f * n))];
    mean += L.olasilik * s / n; m2 += L.olasilik * s2 / n; hit += L.olasilik * h / n; cap += L.olasilik * c / n; p5k += L.olasilik * k5 / n;
    rows.push(`  ${L.ad.padEnd(8)} p=${L.olasilik.toExponential(3)} mean ${(s / n).toFixed(2)}x  hit ${(h / n * 100).toFixed(1)}%  p10 ${q(0.1).toFixed(1)} med ${q(0.5).toFixed(1)} p90 ${q(0.9).toFixed(1)} p99 ${q(0.99).toFixed(0)} max ${pays[n - 1].toFixed(0)}  caps ${c}/${n}  <300x ${(below / n * 100).toFixed(1)}%  ${((Date.now() - t0) / n).toFixed(2)}ms/rd`);
  }
  const sd = Math.sqrt(m2 - mean * mean);
  console.log(`${mode.padEnd(8)} cost ${cost}  RTP ${(mean / cost * 100).toFixed(2)}%  hit 1/${(1 / hit).toFixed(2)}  std ${sd.toFixed(2)}  P>=5000x ${(p5k * 100).toFixed(4)}%  cap 1/${cap ? Math.round(1 / cap) : '-'}`);
  console.log(rows.join('\n'));
}
