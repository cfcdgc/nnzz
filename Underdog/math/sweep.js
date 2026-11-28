// tuning helper: raw base-spin pay for several weight sets (no bones). node math/sweep.js
'use strict';
const E = require('../engine.js');
const sets = {
  first: { L1: 20, L2: 19, L3: 18, L4: 16, L5: 14, H4: 10, H3: 8, H2: 6, H1: 4 },
  flat1: { L1: 16, L2: 15, L3: 15, L4: 14, L5: 13, H4: 11, H3: 10, H2: 8, H1: 6 },
  flat2: { L1: 14, L2: 14, L3: 13, L4: 13, L5: 12, H4: 11, H3: 10, H2: 9, H1: 7 },
  mid: { L1: 18, L2: 17, L3: 16, L4: 15, L5: 13, H4: 10, H3: 9, H2: 7, H1: 5 },
};
const N = 300000;
for (const [name, w] of Object.entries(sets)) for (const wild of [0.02, 0.01]) {
  Object.assign(E.T.weight, w); E.T.wild = wild; E.T.state.base.p = 0;
  let raw = 0, hit = 0, n5 = 0;
  for (let i = 1; i <= N; i++) { const b = E.playRound('base', i); if (b.payoutMultiplier) { hit++; raw += b.payoutMultiplier; } }
  console.log(name, 'wild', wild, 'raw', (raw / N / 100).toFixed(4), 'hit', (hit / N * 100).toFixed(1) + '%');
}
