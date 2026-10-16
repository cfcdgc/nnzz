#!/usr/bin/env node
/* Finds simulation ids (replay "event" ids) for the review: for every mode one loss, normal win,
   big win, max win and bonus trigger, taken from the published lookup tables (weight > 0).
   Usage: node tools/find-replays.js      → prints a table and writes math/replay-ids.json   */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const ROOT = path.join(__dirname, '..');
const out = {};
for (const [mode, m] of Object.entries(E.MODES)) {
  const file = path.join(ROOT, 'publish', `lookUpTable_${mode}_0.csv`);
  if (!fs.existsSync(file)) continue;
  const rows = fs.readFileSync(file, 'utf8').trim().split('\n').map(l => l.split(',').map(Number)).filter(r => r[1] > 0);
  const x = r => r[2] / 100 / m.cost;                       // win in multiples of the mode's cost
  const pick = f => { const r = rows.find(f); return r ? r[0] : null; };
  const pickBy = (f, score) => { let best = null; for (const r of rows) if (f(r) && (!best || score(r) > score(best))) best = r; return best ? best[0] : null; };
  const res = {
    loss: pick(r => r[2] === 0),
    normalWin: pick(r => x(r) >= 1 && x(r) < 5),
    // about 50x the cost if there is one, otherwise the biggest win below the cap
    bigWin: pickBy(r => r[2] < E.WINCAP && x(r) >= 20, r => -Math.abs(x(r) - 50)) || pickBy(r => r[2] < E.WINCAP, r => r[2]),
    maxWin: pick(r => r[2] >= E.WINCAP),
  };
  if (mode === 'base' || mode === 'catalyst' || mode === 'mystery') {
    for (const r of rows.slice(0, 20000)) {
      const b = E.playRound(mode, r[0]);
      if (b.events.some(e => e.type === 'fsTrigger')) { res.bonusTrigger = r[0]; break; }
    }
  }
  out[mode] = res;
}
fs.writeFileSync(path.join(ROOT, 'math', 'replay-ids.json'), JSON.stringify(out, null, 2));
console.table(out);
console.log('Replay URL: https://<game url>/?replay=true&game=<game id>&version=<math version>&mode=<mode>&event=<id>&rgs_url=<rgs host>&amount=1000000');
