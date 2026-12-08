#!/usr/bin/env node
/* Quick natural measurement (no files written): node math/probe.js <mode[,mode]> [n per layer]
   Prints per layer: natural mean (x bet), hit %, P(>=cost), P(max win), mean bonus spins, banshees, and the mode's natural RTP. */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const modes = (process.argv[2] || 'base').split(','), N = +(process.argv[3] || 20000);
for (const mode of modes) {
  const cost = E.MODES[mode].cost, layers = E.katmanlar(mode);
  let rtp = 0, sig = 0;
  for (const L of layers) {
    let s = 0, s2 = 0, hit = 0, big = 0, cap = 0, spins = 0, landed = 0, mx = 0, rose = 0, resp = 0, baseLanded = 0, deals = 0;
    for (let i = 1; i <= N; i++) {
      const r = E.playRound(mode, L.taban + i, true), p = r.payoutMultiplier / 100, st = r.stat;
      s += p; s2 += p * p; if (p > 0) hit++; if (p >= cost) big++; if (r.payoutMultiplier >= E.WINCAP) cap++; if (p > mx) mx = p;
      spins += st.spins; landed += st.landed; rose += st.endRose; resp += st.respins; if (st.baseLanded) baseLanded++; deals += st.deals;
    }
    rtp += L.olasilik * s / N; if (L.ad === 'none' || layers.length === 1) sig = baseLanded / N;
    const sd = Math.sqrt(s2 / N - (s / N) ** 2);
    console.log(`${mode}/${L.ad} p=${L.olasilik.toPrecision(4)} mean ${(s / N).toFixed(3)}x sd ${sd.toFixed(1)} hit ${(hit / N * 100).toFixed(2)}% >=cost ${(big / N * 100).toFixed(2)}% cap ${cap} max ${mx}x ` +
      `spins ${(spins / N).toFixed(2)} landed ${(landed / N).toFixed(2)} rose ${(rose / N).toFixed(2)} respins ${(resp / N).toFixed(2)} keen ${(baseLanded / N * 100).toFixed(2)}% deals ${(deals / N).toFixed(3)}`);
  }
  console.log(`${mode}: natural RTP ${(rtp / cost * 100).toFixed(2)}%  signature ${(sig * 100).toFixed(2)}%`);
}
