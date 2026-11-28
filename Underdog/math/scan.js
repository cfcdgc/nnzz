#!/usr/bin/env node
/* Quick natural (unweighted) statistics per mode and stratum, for tuning. Writes nothing.
   node math/scan.js [modes=all] [N per stratum=100000] */
'use strict';
const E = require('../engine.js');
const modes = (process.argv[2] && process.argv[2] !== 'all') ? process.argv[2].split(',') : Object.keys(E.MODES);
const N = +(process.argv[3] || 100000);
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
for (const mode of modes) {
  const cost = E.MODES[mode].cost; let rtp = 0, hit = 0, p5 = 0, p10 = 0;
  const t0 = Date.now();
  for (const st of E.strata(mode)) {
    const n = st.p >= 0.5 || mode !== 'base' && mode !== 'ante' ? N : Math.max(2000, Math.round(N / 5));
    const pays = new Float64Array(n); let sum = 0, h = 0, c5 = 0, c10 = 0, spins = 0, fsw = 0, tagEnd = 0, big = 0;
    for (let i = 1; i <= n; i++) {
      const b = E.playRound(mode, st.s * E.STRATUM + i), x = b.payoutMultiplier / 100;
      pays[i - 1] = x; sum += x; if (x > 0) h++; if (x >= 5000) c5++; if (x >= 10000) c10++; if (x >= 100 * cost) big++;
      const e = b.events.find(v => v.type === 'fsEnd'); if (e) { spins += e.spins; fsw += e.win / 100; tagEnd += e.tags[0] + e.tags[1] + e.tags[2]; }
    }
    pays.sort();
    rtp += st.p * sum / n / cost; hit += st.p * h / n; p5 += st.p * c5 / n; p10 += st.p * c10 / n;
    console.log(`${mode}/${st.key}`.padEnd(16) + ` p ${st.p.toExponential(3)}  1 in ${(1 / st.p).toFixed(1)}  mean ${(sum / n).toFixed(2)}x  hit ${(h / n * 100).toFixed(1)}%  med ${q(pays, 0.5).toFixed(2)}  p90 ${q(pays, 0.9).toFixed(1)}  p99 ${q(pays, 0.99).toFixed(0)}  max ${pays[n - 1]}  >=100cost ${(big / n * 100).toFixed(2)}%  >=5000x ${(c5 / n * 100).toFixed(3)}%  cap ${(c10 / n * 100).toFixed(3)}% (${c10})  spins ${(spins / n).toFixed(2)}  tagSumEnd ${(tagEnd / n).toFixed(1)}  share ${(st.p * sum / n / cost * 100).toFixed(2)}%`);
  }
  console.log(`== ${mode}: natural RTP ${(rtp * 100).toFixed(2)}%  hit ${(hit * 100).toFixed(2)}%  P>=5000x ${(p5 * 100).toFixed(4)}%  P>=10000x ${(p10 * 100).toFixed(4)}% (1 in ${p10 ? Math.round(1 / p10) : '-'})  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
