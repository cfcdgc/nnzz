#!/usr/bin/env node
/* Quick natural statistics for tuning (no files written): node math/probe.js [n] [modes]
   base/ante: per layer mean (the layer's natural share x its mean = its RTP part), hit rate of the no-bonus layer, pluck rate. */
'use strict';
const E = require('../engine.js');
const n = +(process.argv[2] || 20000), modes = (process.argv[3] || 'base,bite,aria,duet,finale,black,hidden').split(',');
function run(mode, layerIdx, count) {
  const L = E.katmanlar(mode)[layerIdx]; let s = 0, s2 = 0, hit = 0, pl = 0, mx = 0, cap = 0, ret = 0, ex = 0, ge = {};
  for (let i = 1; i <= count; i++) {
    const r = E.playRound(mode, L.taban + i, true), p = r.payoutMultiplier / 100;
    s += p; s2 += p * p; if (p > 0) hit++; if (r.stat.pluck) pl++; if (p > mx) mx = p; if (r.payoutMultiplier >= E.WINCAP) cap++; if (r.stat.retriggers) ret++; if (r.stat.extra) ex++;
    for (const t of [100, 300, 1000, 5000]) if (p >= t) ge[t] = (ge[t] || 0) + 1;
  }
  const m = s / count;
  return { mean: +m.toFixed(3), sd: +Math.sqrt(s2 / count - m * m).toFixed(2), hit: +(hit / count).toFixed(4), pluck: +(pl / count).toFixed(4), max: mx, cap, retrig: +(ret / count).toFixed(3), overtime: +(ex / count).toFixed(4), ge: Object.fromEntries(Object.entries(ge).map(([k, v]) => [k, +(v / count).toExponential(2)])) };
}
const t0 = Date.now();
for (const m of modes) {
  if (m === 'base' || m === 'ante') {
    const Ls = E.katmanlar(m); let rtp = 0; const parts = {};
    Ls.forEach((L, k) => { const c = k === 0 ? n * 5 : Math.max(500, n / 4); const r = run(m, k, c); parts[L.ad] = Object.assign({ share: +L.olasilik.toExponential(3) }, r); rtp += L.olasilik * r.mean; });
    console.log(m, 'naturalRTP', (rtp / E.MODES[m].cost * 100).toFixed(2) + '%', JSON.stringify(parts));
  } else if (m === 'hidden') {
    console.log('hidden', JSON.stringify(run('base', 3, Math.max(500, n / 4))));
  } else {
    const r = run(m, 0, n / 2); console.log(m, 'RTP', (r.mean / E.MODES[m].cost * 100).toFixed(2) + '%', JSON.stringify(r));
  }
}
console.log('s', ((Date.now() - t0) / 1000).toFixed(1));
