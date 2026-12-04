#!/usr/bin/env node
/* Quick exact statistics straight from the engine's design (no books): layer probabilities, RTP, lookup std,
   hit rates, max win frequency, book count. node math/olc.js [mode ...]                                        */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const modes = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(E.MODES);
for (const mode of modes) {
  const D = E.design(mode), cost = E.MODES[mode].cost;
  let W = 0, m1 = 0, m2 = 0, hit = 0, hit02 = 0, hit1 = 0, cap = 0, p100 = 0, p1000 = 0;
  for (const b of D.books) {
    const w = b.w * b.k, x = E.payOf(b.a) / 100;
    W += w; m1 += w * x; m2 += w * x * x;
    if (x > 0) hit += w; if (x >= 0.2 * cost) hit02 += w; if (x >= cost) hit1 += w; if (x * 100 >= E.CAP) cap += w;
    if (x >= 100) p100 += w; if (x >= 1000) p1000 += w;
  }
  const mean = m1 / W, sd = Math.sqrt(m2 / W - mean * mean);
  const p = Object.fromEntries(Object.entries(D.p).map(([k, v]) => [k, +v.toPrecision(4)]));
  console.log(`${mode.padEnd(12)} rtp ${(mean / cost * 100).toFixed(4)}%  std ${sd.toFixed(2)}  hit ${(hit / W * 100).toFixed(1)}%  >=0.2x ${(hit02 / W * 100).toFixed(1)}%  >=1x ${(hit1 / W * 100).toFixed(1)}%  >=100x 1/${Math.round(W / p100)}  >=1000x 1/${Math.round(W / p1000)}  max 1/${cap ? Math.round(W / cap) : '-'}  books ${D.n}`);
  console.log('   layers', JSON.stringify(p), ' mean', JSON.stringify(Object.fromEntries(Object.entries(D.mean).map(([k, v]) => [k, +(v / 100).toFixed(3)]))));
}
