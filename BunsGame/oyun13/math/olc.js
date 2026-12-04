#!/usr/bin/env node
/* Quick natural (unweighted) scan for tuning engine.js: per layer mean, sd, max, hit rate, stamp sight rate, bonus figures.
   node math/olc.js [modes] [rounds per layer]       e.g. node math/olc.js base,townight 20000                         */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
// OVR='{"pay":{...},"weight":{"tow":{"WILD":5}}}' deep-merges into E.T for a trial (arrays are replaced)
if (process.env.OVR) { const mrg = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k]) mrg(a[k], b[k]); else a[k] = b[k]; } }; mrg(E.T, JSON.parse(process.env.OVR)); E._reset(); }
const modes = (process.argv[2] || Object.keys(E.MODES).join(',')).split(',');
const N = +(process.argv[3] || 20000);
for (const mode of modes) {
  const layers = E.katmanlar(mode), cost = E.MODES[mode].cost; let natural = 0;
  const lines = [];
  for (const L of layers) {
    const n = L.ad === 'dogal' ? N * 5 : N;
    let s = 0, s2 = 0, hit = 0, mx = 0, stamp = 0, cap = 0, top = 0, lv = {}, re = 0, below = 0; const xs = [];
    for (let i = 1; i <= n; i++) {
      const b = E.playRound(mode, L.taban + i), x = b.payoutMultiplier / 100;
      s += x; s2 += x * x; if (x > 0) hit++; if (x > mx) mx = x; if (b.payoutMultiplier >= E.WINCAP) cap++;
      const r0 = b.events.find(e => e.type === 'reveal'); if (r0 && r0.wilds.length) stamp++;
      const end = b.events.find(e => e.type === 'fsEnd'); if (end) lv[end.level] = (lv[end.level] || 0) + 1;
      if (b.events.some(e => e.type === 'topUp')) top++;
      if (b.events.some(e => e.type === 'addSpins')) re++;
      if (x < cost) below++;
      xs.push(x);
    }
    xs.sort((a, b) => a - b);
    const m = s / n, sd = Math.sqrt(s2 / n - m * m);
    natural += L.olasilik * m;
    lines.push(`  ${L.ad.padEnd(8)} p ${L.olasilik.toExponential(3)} mean ${m.toFixed(3)} sd ${sd.toFixed(2)} hit ${(hit / n * 100).toFixed(1)}% max ${mx} caps ${cap} stamp ${(stamp / n * 100).toFixed(1)}% q10 ${xs[Math.floor(n * 0.1)]} med ${xs[Math.floor(n / 2)]} q90 ${xs[Math.floor(n * 0.9)]} topUp ${(top / n * 100).toFixed(2)}% retrig ${(re / n * 100).toFixed(1)}% belowCost ${(below / n * 100).toFixed(1)}% levels ${JSON.stringify(lv)}`);
  }
  console.log(`${mode} cost ${cost}: natural RTP ${(natural / cost * 100).toFixed(2)}%`);
  console.log(lines.join('\n'));
}
