#!/usr/bin/env node
/* Quick natural scan for tuning (no files written): node math/olc.js <mode> <rounds per layer> [layer]
   Prints per layer: mean x, hit rate, sd, share of rounds with a pressure notch on the opening spin, max; and the mode's natural
   mean (layers weighted by their exact probability), its natural RTP and the base sd estimate.                         */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
// T_OVR='{"clump":{"boil":0.3}}' merges into E.T for a trial (engine.js itself is not changed)
if (process.env.T_OVR) { const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) merge(a[k], b[k]); else a[k] = b[k]; } }; merge(E.T, JSON.parse(process.env.T_OVR)); E._reset(); }
const [mode = 'base', N = '20000', only] = process.argv.slice(2);
const n = +N, cost = E.MODES[mode].cost;
let mean = 0, m2 = 0;
for (const L of E.katmanlar(mode)) {
  if (only && L.ad !== only) continue;
  let s = 0, s2 = 0, hit = 0, mx = 0, notch = 0, top = 0, caps = 0, steps2 = 0;
  for (let i = 1; i <= n; i++) {
    const b = E.playRound(mode, L.taban + i), x = b.payoutMultiplier / 100;
    s += x; s2 += x * x; if (x > 0) hit++; if (x > mx) mx = x; if (x >= E.WINCAP / 100) caps++;
    let first = true, nn = 0;
    for (const e of b.events) { if (e.type === 'boil' && first) nn++; if (e.type === 'spinEnd' || e.type === 'fsTrigger') first = false; if (e.type === 'topUp') top++; }
    if (nn > 0) notch++;
  }
  const mu = s / n, sd = Math.sqrt(Math.max(0, s2 / n - mu * mu));
  mean += L.olasilik * mu; m2 += L.olasilik * s2 / n;
  console.log(`${mode}/${L.ad} p=${L.olasilik.toExponential(3)} 1/${(1 / L.olasilik).toFixed(0)} mean ${mu.toFixed(3)}x hit ${(hit / n).toFixed(3)} sd ${sd.toFixed(2)} notch ${(notch / n).toFixed(3)} topUp ${(top / n).toFixed(3)} max ${mx} caps ${caps}`);
}
if (!only) console.log(`${mode}: natural mean ${mean.toFixed(4)}x  RTP ${(mean / cost * 100).toFixed(2)}%  sd ${Math.sqrt(m2 - mean * mean).toFixed(2)}  price for 96.69% ${(mean / 0.9669).toFixed(1)}`);
