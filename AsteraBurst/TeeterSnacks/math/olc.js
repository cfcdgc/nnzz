// Fast natural measurement per mode (no tilt, no books): node math/olc.js [n0] [modes]
// Layer-weighted: every layer sampled on its own and weighted by its exact probability.
const E = require('../engine.js');
const n0 = +(process.argv[2] || 100000), only = process.argv[3] ? process.argv[3].split(',') : Object.keys(E.MODES);
for (const mode of only) {
  const M = E.MODES[mode], L = E.katmanlar(mode), xs = [], ws = [];
  L.forEach(Ly => { const n = Ly.ad === 'plain' ? n0 : Math.max(2000, Math.round(n0 / 10));
    for (let i = 1; i <= n; i++) { const r = E.playRound(mode, Ly.taban + i); xs.push(r.payoutMultiplier / 100); ws.push(Ly.olasilik / n); } });
  let a = 0, a2 = 0, hit = 0, hit02 = 0, over = 0, cap = 0, mx = 0;
  for (let i = 0; i < xs.length; i++) { const w = ws[i], y = xs[i]; a += w * y; a2 += w * y * y; if (y > 0) hit += w; if (y >= 0.2 * M.cost) hit02 += w; if (y > M.cost) over += w; if (y >= E.WINCAP / 100) cap += w; if (y > mx) mx = y; }
  console.log(`${mode.padEnd(9)} rtp ${(a / M.cost * 100).toFixed(2)}%  std ${Math.sqrt(a2 - a * a).toFixed(2)} (/cost ${(Math.sqrt(a2 - a * a) / M.cost).toFixed(2)})  hit ${(hit * 100).toFixed(1)}%  >=0.2c ${(hit02 * 100).toFixed(1)}%  >cost ${(over * 100).toFixed(1)}%  max ${mx}  cap 1/${cap ? Math.round(1 / cap) : '-'}  layers ${L.map(l => l.ad + ' ' + l.olasilik.toExponential(3)).join(', ')}`);
}
