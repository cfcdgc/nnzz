#!/usr/bin/env node
/* Quick natural measurement (no books, no tilt): node math/olc.js [modes] [rounds per layer]
   Per layer: natural mean, hit, sd, max, capped rounds; per mode: natural RTP (layer-weighted), estimated sd. */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const modes = (process.argv[2] || Object.keys(E.MODES).join(',')).split(',');
const N = +(process.argv[3] || 20000);
for (const mode of modes) {
  const cost = E.MODES[mode].cost, layers = E.katmanlar(mode);
  let mean = 0, m2 = 0, hit = 0; const out = [];
  for (const L of layers) {
    let s = 0, s2 = 0, h = 0, mx = 0, caps = 0, paths = [0, 0, 0, 0, 0], low = 0;
    const xs = [];
    for (let i = 1; i <= N; i++) {
      const b = E.playRound(mode, L.taban + i), x = b.payoutMultiplier / 100;
      s += x; s2 += x * x; if (x > 0) h++; if (x > mx) mx = x; if (b.payoutMultiplier >= E.WINCAP) caps++;
      xs.push(x);
      if (L.ad === 'dogal' || mode === 'onewish') { const w = b.events.find(e => e.type === 'win'); paths[Math.min(4, w ? w.paths.length : 0)]++; }
      if (x < cost) low++;
    }
    xs.sort((a, b) => a - b);
    const m = s / N, v = s2 / N - m * m;
    mean += L.olasilik * m; m2 += L.olasilik * (s2 / N); hit += L.olasilik * h / N;
    out.push(`  ${L.ad.padEnd(10)} p=${L.olasilik.toExponential(3)} mean ${m.toFixed(3)} sd ${Math.sqrt(v).toFixed(2)} hit ${(h / N).toFixed(3)} min ${xs[0]} p10 ${xs[Math.floor(N * 0.1)]} med ${xs[N >> 1]} p90 ${xs[Math.floor(N * 0.9)]} max ${mx} caps ${caps} belowCost ${(low / N).toFixed(3)}` + (paths[0] + paths[1] ? ' paths0..4+ ' + paths.map(x => (x / N).toFixed(3)).join('/') : ''));
  }
  const sd = Math.sqrt(m2 - mean * mean);
  console.log(`${mode} cost ${cost}: natural RTP ${(mean / cost * 100).toFixed(2)}%  hit ${hit.toFixed(3)}  sd ${sd.toFixed(2)}`);
  console.log(out.join('\n'));
}
