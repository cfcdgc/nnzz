#!/usr/bin/env node
/* Quick natural statistics of every mode, no books (tuning aid; the published numbers come from run.js / verify.js only).
     node math/tara.js [modes] [sims per layer]      e.g. node math/tara.js base,ante 200000
   Per layer it samples n rounds and mixes the layers with their exact probabilities: mean (x bet), RTP vs cost, std (x bet),
   hit rate, max-win frequency, P(>=100x), the share of the bet returned by each layer, mean belly of the drinks. */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
// tuning experiment: TARA_SET=<file.js> exporting function (T) { ... } changes E.T before the scan (the engine file is untouched)
if (process.env.TARA_SET) { require(path.resolve(process.env.TARA_SET))(E.T); E._rebuild(); }
const modes = (process.argv[2] || Object.keys(E.MODES).join(',')).split(','), N = +(process.argv[3] || 50000);
for (const mode of modes) {
  const cost = E.MODES[mode].cost; let m1 = 0, m2 = 0, hit = 0, cap = 0, big = 0, p1k = 0; const rows = [];
  for (const L of E.katmanlar(mode)) {
    const n = L.ad === 'dogal' ? N * 4 : N; let s1 = 0, s2 = 0, h = 0, c = 0, b = 0, k1 = 0, k2 = 0, k3 = 0, bel = 0, nd = 0, maxB = 0, hold = 0, full = 0;
    for (let i = 1; i <= n; i++) {
      const bk = E.playRound(mode, L.taban + i), x = bk.payoutMultiplier / 100;
      s1 += x; s2 += x * x; if (x > 0) h++; if (bk.payoutMultiplier >= E.WINCAP) c++; if (x >= 100) b++; if (x >= 1000) k1++; if (x >= 2000) k2++; if (x >= 3000) k3++;
      for (const e of bk.events) { if (e.type === 'drink') { bel += e.belly; nd++; if (e.belly > maxB) maxB = e.belly; } if (e.type === 'holdStart') hold++; if (e.type === 'holdEnd' && e.full) full++; }
    }
    const p = L.olasilik; m1 += p * s1 / n; m2 += p * s2 / n; hit += p * h / n; cap += p * c / n; big += p * b / n; p1k += p * k1 / n;
    rows.push(`  ${L.ad.padEnd(9)} p=1/${(1 / p).toFixed(1).padEnd(10)} mean ${(s1 / n).toFixed(2).padStart(8)}x  rtpShare ${(p * s1 / n / cost * 100).toFixed(2).padStart(6)}%  E[x2]*p ${(p * s2 / n).toFixed(2).padStart(7)}  hit ${(h / n * 100).toFixed(1)}%  hold 1/${(n / hold).toFixed(1)}  full 1/${(n / full).toFixed(0)}  caps ${c} (1/${(n / c).toFixed(0)})  >=1000x 1/${(n / k1).toFixed(0)} >=2000x 1/${(n / k2).toFixed(0)} >=3000x 1/${(n / k3).toFixed(0)}  belly avg ${(bel / nd).toFixed(2)} max ${maxB}`);
  }
  const sd = Math.sqrt(m2 - m1 * m1);
  console.log(`${mode} cost ${cost}: RTP ${(m1 / cost * 100).toFixed(2)}%  mean ${m1.toFixed(3)}x  std ${sd.toFixed(3)} (per cost ${(sd / cost).toFixed(3)})  hit ${(hit * 100).toFixed(2)}%  cap 1/${(1 / cap).toFixed(0)}  >=100x 1/${(1 / big).toFixed(0)}  >=1000x 1/${(1 / p1k).toFixed(0)}`);
  console.log(rows.join('\n'));
}
