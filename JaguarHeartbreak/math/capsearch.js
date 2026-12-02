#!/usr/bin/env node
/* Natural max-win frequency inside one layer (no files):  node math/capsearch.js <mode> <layer> <rounds> [json T overrides] */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const [mode, layer, n, ov] = process.argv.slice(2);
if (ov) {
  const merge = (a, b) => { for (const k of Object.keys(b)) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else a[k] = b[k]; } };
  merge(E.T, JSON.parse(ov));
}
const L = E.katmanlar(mode).find(x => x.ad === layer);
let caps = 0, k5 = 0, first = null; const t0 = Date.now();
for (let i = 1; i <= +n; i++) {
  const p = E.playRound(mode, L.taban + i).payoutMultiplier;
  if (p >= E.WINCAP) { caps++; if (!first) first = L.taban + i; }
  if (p >= 500000) k5++;
}
console.log(`${mode}/${layer} n=${n} caps=${caps} (1 in ${caps ? Math.round(n / caps) : '-'}) >=5000x ${k5} first ${first}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
