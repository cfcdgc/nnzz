#!/usr/bin/env node
/* Quick natural measurement (no files written): per mode, per stratum, the natural mean, hit, std and Fan Spread figures.
   node math/olc.js [modes] [n]   — tuning aid only; the published figures come from math/run.js and math/verify.js */
'use strict';
const E = require('../engine.js');
const modes = (process.argv[2] || Object.keys(E.MODES).join(',')).split(',');
const N = +(process.argv[3] || 20000);
for (const mode of modes) {
  const S = E.strataFor(mode), sh = E.strataShares(mode), cost = E.MODES[mode].cost;
  let mean = 0, m2 = 0, hit = 0, fan = 0, fanDead = 0, caps = 0, below20 = 0, minX = Infinity, floor = 0;
  const per = [];
  S.forEach((st, k) => {
    const n = st.key === 'none' ? N * 5 : N;
    let s = 0, s2 = 0, h = 0, f = 0, fd = 0, c = 0, mx = 0, b20 = 0, mn = Infinity, fl = 0;
    for (let i = 0; i < n; i++) {
      const b = E.playRound(mode, st.from + i), x = b.payoutMultiplier / 100;
      s += x; s2 += x * x; if (x > 0) h++; if (x > mx) mx = x; if (x < mn) mn = x; if (x < 0.2 * cost) b20++;
      if (b.payoutMultiplier >= E.WINCAP) c++;
      if (b.events.some(e => e.type === 'floor')) fl++;
      const fi = b.events.findIndex(e => e.type === 'fan'), ti = b.events.findIndex(e => e.type === 'fsTrigger');
      if (fi >= 0 && (ti < 0 || fi < ti)) { f++; const w = b.events[fi + 1]; if (!w || w.type !== 'win') fd++; }
    }
    per.push({ key: st.key, share: sh[k], mean: +(s / n).toFixed(3), sd: +Math.sqrt(s2 / n - (s / n) ** 2).toFixed(1), max: mx, caps: c, floor: fl, oneIn: +(1 / sh[k]).toFixed(1) });
    mean += sh[k] * s / n; m2 += sh[k] * s2 / n; hit += sh[k] * h / n; fan += sh[k] * f / n; fanDead += sh[k] * fd / n;
    caps += sh[k] * c / n; below20 += sh[k] * b20 / n; minX = Math.min(minX, mn);
  });
  const sd = Math.sqrt(m2 - mean * mean);
  console.log(`${mode.padEnd(8)} cost ${cost}  natural RTP ${(mean / cost * 100).toFixed(2)}%  mean ${mean.toFixed(3)}x  std ${sd.toFixed(2)}  hit ${(hit * 100).toFixed(1)}%  fan ${(fan * 100).toFixed(1)}% (no win ${fan ? (fanDead / fan * 100).toFixed(1) : '-'}%)  min ${minX}x  <20%cost ${(below20 * 100).toFixed(2)}%  caps~${caps.toExponential(2)}`);
  for (const p of per) console.log('          ', p.key.padEnd(6), '1/' + p.oneIn, 'mean', p.mean, 'sd', p.sd, 'max', p.max, 'caps', p.caps, 'floor', p.floor);
}
