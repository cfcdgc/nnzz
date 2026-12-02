#!/usr/bin/env node
/* Quick natural statistics per layer (no books, no weights): node math/probe.js [n] [modes] [layers]
   Prints mean pay (x bet), hit rate, std, share >= cost, P(cap), quantiles and bonus stats.                        */
'use strict';
const E = require('../engine.js');
// TUNE='{"pay":{...},"plinth":{"garden":[...]}}' overrides parts of engine T (deep merge) for a trial
if (process.env.TUNE) { const merge = (a, b) => { for (const k of Object.keys(b)) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) merge(a[k], b[k]); else a[k] = b[k]; } }; merge(E.T, JSON.parse(process.env.TUNE)); E.retune(); }
const n = +(process.argv[2] || 20000);
const modes = (process.argv[3] || Object.keys(E.MODES).join(',')).split(',');
const onlyLayers = process.argv[4] ? process.argv[4].split(',') : null;
for (const mode of modes) {
  const S = E.strataFor(mode), sh = E.strataShares(mode), cost = E.MODES[mode].cost;
  let tot = 0;
  for (let k = 0; k < S.length; k++) {
    if (onlyLayers && !onlyLayers.includes(S[k].key)) continue;
    const a = new Float64Array(n); let u300 = 0, s = 0, s2 = 0, hit = 0, caps = 0, steps = 0, statues = 0, bigM = 0, lw = 0, t0 = Date.now();
    for (let i = 1; i <= n; i++) {
      const b = E.playRound(mode, k * E.STEP + i, true), p = b.payoutMultiplier / 100;
      a[i - 1] = p; s += p; s2 += p * p; if (p > 0) hit++; if (p < 300) u300++; if (b.payoutMultiplier >= E.WINCAP) caps++;
      steps += b.stat.fsSteps || b.stat.baseSteps; statues += b.stat.fsStatues; bigM += b.stat.bigMultWin; lw += b.stat.lineWin;
    }
    a.sort(); const q = f => a[Math.min(n - 1, Math.floor(f * n))];
    const mean = s / n, sd = Math.sqrt(s2 / n - mean * mean);
    tot += sh[k] * mean;
    console.log(`${mode.padEnd(8)} ${S[k].key.padEnd(9)} share ${sh[k].toExponential(3)} mean ${mean.toFixed(3)}x sd ${sd.toFixed(1)} hit ${(hit / n * 100).toFixed(1)}% ` +
      `caps ${caps} <300 ${(u300 / n * 100).toFixed(2)}% min ${q(0).toFixed(2)} p10 ${q(0.1).toFixed(1)} med ${q(0.5).toFixed(1)} p90 ${q(0.9).toFixed(1)} p99 ${q(0.99).toFixed(0)} max ${a[n - 1].toFixed(0)} ` +
      `steps ${(steps / n).toFixed(2)} statues ${(statues / n).toFixed(1)} bigMultShare ${(bigM / Math.max(1, lw)).toFixed(3)} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  if (!onlyLayers) console.log(`${mode.padEnd(8)} NATURAL RTP ${(tot / cost * 100).toFixed(2)}%`);
}
