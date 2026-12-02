#!/usr/bin/env node
/* Octopus Underhand — quick natural figures for tuning engine.js (no books, nothing written).
   Plays N rounds of every stratum and combines them with the exact stratum shares.
   node math/olc.js [N=40000] [modes=base,ante,aceup,river,arms,mystery]                       */
'use strict';
const E = require('../engine.js');
// optional tuning patch: OLC_PATCH='{"pay":{"T":[..]}}' (deep merge into E.T, arrays replaced)
for (const key of ['OLC_PATCH', 'OLC_PATCH2', 'OLC_PATCH3']) {
  const v = process.env[key]; if (!v) continue;
  const fs = require('fs'), merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) merge(a[k], b[k]); else a[k] = b[k]; } };
  merge(E.T, JSON.parse(v.trim().startsWith('{') ? v : fs.readFileSync(v, 'utf8')));
  E._reset();
}
const N = +(process.argv[2] || 40000);
const modes = (process.argv[3] || Object.keys(E.MODES).join(',')).split(',');
for (const mode of modes) {
  const S = E.strataFor(mode), sh = E.strataShares(mode), cost = E.MODES[mode].cost;
  let mean = 0, m2 = 0, hit = 0, cap = 0, ge = { 100: 0, 1000: 0 };
  const parts = [];
  S.forEach((s, k) => {
    const n = s.key === 'none' ? N : Math.max(2000, Math.round(N / 8));
    let a = 0, a2 = 0, h = 0, c = 0, below = 0, aces = 0, mx = 0; const xs = [];
    for (let i = 0; i < n; i++) {
      const b = E.playRound(mode, s.from + i), x = b.payoutMultiplier / 100;
      a += x; a2 += x * x; if (x > 0) h++; if (b.payoutMultiplier >= E.WINCAP) c++; if (x < cost) below++; if (x > mx) mx = x;
      if (x >= 100) ge[100] += sh[k] / n; if (x >= 1000) ge[1000] += sh[k] / n;
      xs.push(x);
    }
    xs.sort((p, q) => p - q);
    mean += sh[k] * a / n; m2 += sh[k] * a2 / n; hit += sh[k] * h / n; cap += sh[k] * c / n;
    parts.push(`${s.key} ${(sh[k] * 100).toPrecision(3)}% mean ${(a / n).toFixed(2)} sd ${Math.sqrt(a2 / n - (a / n) ** 2).toFixed(1)} min ${xs[0]} p10 ${xs[Math.floor(n * 0.1)]} med ${xs[n >> 1]} max ${mx} cap ${c}/${n}`);
  });
  const sd = Math.sqrt(m2 - mean * mean);
  console.log(`${mode.padEnd(8)} cost ${cost} rtp ${(mean / cost * 100).toFixed(2)}% hit ${(hit * 100).toFixed(1)}% sd ${sd.toFixed(2)} pCap ${cap.toExponential(2)} >=100x 1/${(1 / ge[100]).toFixed(0)}`);
  for (const p of parts) console.log('   ' + p);
}
