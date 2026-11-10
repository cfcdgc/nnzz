// Shape of a mode's payouts before the RTP tilt: node math/dist.js lab,super 20000
// natural RTP, median, share of rounds at or above the cost, 1000x+ and 5000x+ rounds, biggest orb seen per round.
const E = require('../engine.js');
const modes = (process.argv[2] || 'lab,super').split(','), N = +process.argv[3] || 20000;
for (const m of modes) {
  const cost = E.MODES[m].cost, pays = []; let big = 0, orb1000 = 0, orb250 = 0, cap = 0;
  for (let i = 1; i <= N; i++) {
    const b = E.playRound(m, i); pays.push(b.payoutMultiplier / 100);
    let mx = 0; for (const e of b.events) if (e.type === 'orbs') for (const o of e.orbs) mx = Math.max(mx, o[2]);
    if (mx >= 1000) orb1000++; if (mx >= 250) orb250++;
    if (b.payoutMultiplier >= E.WINCAP) cap++;
  }
  pays.sort((a, b) => a - b);
  const sum = pays.reduce((a, b) => a + b, 0), q = p => pays[Math.floor(p * (N - 1))];
  console.log(m.padEnd(8), 'natRTP', (sum / N / cost * 100).toFixed(1) + '%', 'median', q(.5).toFixed(1) + 'x', 'p90', q(.9).toFixed(0) + 'x',
    'win>=cost', (pays.filter(p => p >= cost).length / N * 100).toFixed(1) + '%', '>=5000x', (pays.filter(p => p >= 5000).length / N * 100).toFixed(2) + '%',
    'paying 250x+ orb', (orb250 / N * 100).toFixed(1) + '%', 'paying 1000x orb', (orb1000 / N * 100).toFixed(2) + '%', 'cap', cap);
}
