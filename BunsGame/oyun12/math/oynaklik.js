#!/usr/bin/env node
/* Chameleon Showcase — volatility figures straight from the published lookup tables (what Stake Studio reads).
   Studio "Volatility" = weighted standard deviation of the payout multiplier (x bet) of the BASE mode table
   (row: id,weight,payout with payout 100 = 1x). Checked on 26 Nov 2026: Eye Owe You 7.696 -> "Low 7.70",
   Roll Model v1.0 10.435 -> "Medium 10.43". Brand target (BunsGame): base std <= 7.5.
   node math/oynaklik.js [dir]   (dir defaults to publish/; math/trial/ for a trial build)
   Writes math/oynaklik.json (only when reading publish/).                                                  */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const dir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'publish');
const E = require('../engine.js');
const TARGET = 7.5;

function figures(file, cost) {
  const rows = fs.readFileSync(file, 'utf8').trim().split('\n').map(l => { const p = l.split(','); return [+p[1], +p[2] / 100]; });
  let W = 0, S = 0, S2 = 0, H = 0, mx = 0;
  for (const [w, x] of rows) { W += w; S += w * x; S2 += w * x * x; if (x > 0) H += w; if (x > mx) mx = x; }
  const mean = S / W, sd = Math.sqrt(S2 / W - mean * mean);
  rows.sort((a, b) => a[1] - b[1]);
  const q = p => { let acc = 0; for (const [w, x] of rows) { acc += w; if (acc >= p * W) return x; } return rows[rows.length - 1][1]; };
  return {
    cost, rows: rows.length, meanX: +mean.toFixed(4), rtpPct: +(mean / cost * 100).toFixed(4),
    stdX: +sd.toFixed(3), stdPerCost: +(sd / cost).toFixed(3), hitRate: +(H / W).toFixed(4),
    p99X: q(0.99), p999X: q(0.999), maxX: mx,
  };
}

const out = { measuredAt: new Date().toISOString(), source: path.relative(ROOT, dir).replace(/\\/g, '/') || '.', unit: 'x base bet (payout / 100)', studioVolatility: 'std of the base table', targetBaseStd: TARGET, modes: {} };
for (const mode of Object.keys(E.MODES)) {
  const f = path.join(dir, `lookUpTable_${mode}_0.csv`);
  if (!fs.existsSync(f)) continue;
  out.modes[mode] = figures(f, E.MODES[mode].cost);
}
if (out.modes.base) out.baseStdWithinTarget = out.modes.base.stdX <= TARGET;
for (const [k, m] of Object.entries(out.modes)) console.log(`${k.padEnd(8)} std ${m.stdX} (per cost ${m.stdPerCost})  hit ${(m.hitRate * 100).toFixed(2)}%  mean ${m.meanX}x (RTP ${m.rtpPct}%)  p99 ${m.p99X}x  p99.9 ${m.p999X}x  max ${m.maxX}x`);
if (out.modes.base) console.log(`base std ${out.modes.base.stdX} ${out.baseStdWithinTarget ? '<=' : '>'} ${TARGET}`);
if (dir === path.join(ROOT, 'publish')) fs.writeFileSync(path.join(__dirname, 'oynaklik.json'), JSON.stringify(out, null, 2) + '\n');
