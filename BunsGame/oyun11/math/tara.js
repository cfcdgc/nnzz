#!/usr/bin/env node
/* Quick natural scan (no tilt, no files): per mode and layer, N rounds -> mean, std, hit rate, percentiles, max-win share,
   and the layer-weighted mode estimate (mean, RTP, std = the Studio "Volatility" for base).
     node math/tara.js <mode[,mode]> [N per layer] [--layers dogal,race] [--from <first id offset>]          */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const modes = (args[0] || 'base').split(','), N = +(args[1] && !args[1].startsWith('--') ? args[1] : 20000);
const onlyL = opt('--layers', null), from = +opt('--from', 0);
for (const mode of modes) {
  const cost = E.MODES[mode].cost, layers = E.katmanlar(mode); let m1 = 0, m2 = 0, hitT = 0;
  const t0 = Date.now();
  for (const L of layers) {
    if (onlyL && !onlyL.split(',').includes(L.ad)) continue;
    const n = N, xs = new Float64Array(n); let s = 0, s2 = 0, hit = 0, cap = 0, steps = 0, below = 0;
    for (let i = 1; i <= n; i++) {
      const b = E.playRound(mode, L.taban + from + i), x = b.payoutMultiplier / 100;
      xs[i - 1] = x; s += x; s2 += x * x; if (x > 0) hit++; if (b.payoutMultiplier >= E.WINCAP) cap++;
      if (x < cost) below++;
    }
    xs.sort();
    const q = f => xs[Math.min(n - 1, Math.floor(f * n))], mean = s / n, sd = Math.sqrt(Math.max(0, s2 / n - mean * mean));
    m1 += L.olasilik * mean; m2 += L.olasilik * s2 / n; hitT += L.olasilik * hit / n;
    console.log(`${mode.padEnd(7)} ${L.ad.padEnd(6)} p=${L.olasilik.toExponential(3)} (1/${(1 / L.olasilik).toFixed(0)})  mean ${mean.toFixed(3)}  std ${sd.toFixed(2)}  hit ${(hit / n * 100).toFixed(2)}%  ` +
      `p10 ${q(0.1)} p50 ${q(0.5)} p90 ${q(0.9)} p99 ${q(0.99)} max ${xs[n - 1]}  cap 1/${cap ? (n / cap).toFixed(0) : '-'}  belowCost ${(below / n * 100).toFixed(2)}%  E[x2]part ${(L.olasilik * s2 / n).toFixed(3)}`);
  }
  if (!onlyL) console.log(`${mode.padEnd(7)} TOTAL  mean ${m1.toFixed(4)}  rtp ${(m1 / cost * 100).toFixed(3)}%  std ${Math.sqrt(m2 - m1 * m1).toFixed(3)}  hit ${(hitT * 100).toFixed(2)}%  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
