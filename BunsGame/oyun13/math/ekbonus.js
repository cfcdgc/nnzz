#!/usr/bin/env node
/* Hyena Overdue: the extra bonus ("SEIZED", symbol removal) and the signature event, summarised from math/report.json
   (published weights only; nothing is simulated here). Writes report.extraBonus. Run after node math/run.js.
     signature  = base spins whose opening board shows a LATE FEE stamp (the hyena slams it on the board)
     seizure    = a bonus in which at least one SEIZED step happens (a symbol is towed off the reels)               */
'use strict';
const fs = require('fs'), path = require('path');
const f = path.join(__dirname, 'report.json'), R = JSON.parse(fs.readFileSync(f, 'utf8'));
const out = { note: 'from the published lookup weights of this build', modes: {} };
for (const [mode, m] of Object.entries(R.modes)) {
  const kinds = {}; let perSpin = 0;
  for (const [k, b] of Object.entries(m.bonuses || {})) {
    kinds[k] = { bonusOneIn: b.oneIn, withSeizure: b.seizures.atLeastOne, meanSeizures: b.seizures.mean, byCount: b.seizures.byCount };
    perSpin += b.seizures.atLeastOne / b.oneIn;
  }
  out.modes[mode] = { stampOnOpeningSpin: m.stampOnOpeningSpin, seizureRoundOneIn: perSpin ? +(1 / perSpin).toFixed(1) : null, kinds };
}
R.extraBonus = out;
fs.writeFileSync(f, JSON.stringify(R, null, 2));
for (const [k, v] of Object.entries(out.modes)) console.log(k.padEnd(12), 'stamp on opening spin', v.stampOnOpeningSpin, ' round with a seizure 1 in', v.seizureRoundOneIn,
  Object.entries(v.kinds).map(([a, b]) => `${a} ${(b.withSeizure * 100).toFixed(1)}% (mean ${b.meanSeizures})`).join(' / '));
