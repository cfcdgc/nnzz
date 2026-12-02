#!/usr/bin/env node
/* Quick natural measurement of the engine (no tilt, no files): node math/probe.js [mode,...] [rounds per layer]
   Prints per layer: natural mean (x bet), hit rate, std, P(>= cost), quantiles; per mode: the natural RTP from the
   exact layer shares. Used while tuning engine.js T.                                                                 */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const args = process.argv.slice(2);
const modes = (args[0] || Object.keys(E.MODES).join(',')).split(',');
const N = +(args[1] || 20000);
for (const mode of modes) {
  const cost = E.MODES[mode].cost, layers = E.katmanlar(mode);
  let rtp = 0;
  const lines = [];
  for (const L of layers) {
    const n = L.ad === 'none' && E.isSpin(mode) ? N * 5 : N;
    const xs = new Float64Array(n); let s = 0, s2 = 0, hit = 0, caps = 0, extra = 0, redraw = 0, ex = 0, moonFull = 0, spins = 0;
    for (let i = 1; i <= n; i++) {
      const r = E.playRound(mode, L.taban + i, true), x = r.payoutMultiplier / 100;
      xs[i - 1] = x; s += x; s2 += x * x; if (x > 0) hit++; if (r.payoutMultiplier >= E.WINCAP) caps++;
      extra += r.stat.extra; if (r.stat.extra) ex++; redraw += r.stat.redraws; spins += r.stat.spins;
      if (r.stat.maxMoon >= 5) moonFull++;
    }
    xs.sort();
    const m = s / n, sd = Math.sqrt(Math.max(0, s2 / n - m * m)), q = f => xs[Math.min(n - 1, Math.floor(f * n))];
    let below = 0; for (const x of xs) if (x < cost) below++;
    rtp += L.olasilik * m;
    lines.push(`  ${L.ad.padEnd(5)} p=${L.olasilik.toExponential(3)} mean ${m.toFixed(3)} sd ${sd.toFixed(2)} hit ${(hit / n * 100).toFixed(1)}% <cost ${(below / n * 100).toFixed(1)}% ` +
      `q10 ${q(0.1).toFixed(2)} q50 ${q(0.5).toFixed(2)} q90 ${q(0.9).toFixed(2)} q99 ${q(0.99).toFixed(1)} max ${xs[n - 1].toFixed(1)} caps ${caps} moon>=full ${(moonFull / n * 100).toFixed(1)}% ` +
      `spins ${(spins / n).toFixed(1)} floorRounds ${(ex / n * 100).toFixed(1)}% redraw/round ${(redraw / n).toFixed(2)}`);
  }
  console.log(`${mode} cost ${cost}: natural RTP ${(rtp / cost * 100).toFixed(2)}%  (mean ${rtp.toFixed(3)}x)`);
  console.log(lines.join('\n'));
}
