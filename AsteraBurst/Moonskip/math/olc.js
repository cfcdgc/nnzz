// Fast natural measurement (no tilt, no books), figures AFTER the shelf scale that would put RTP on 96.22%:
// node math/olc.js [n0] [modes]
const E = require('../engine.js');
const n0 = +(process.argv[2] || 100000), only = process.argv[3] ? process.argv[3].split(',') : Object.keys(E.MODES);
for (const mode of only) {
  const M = E.MODES[mode], L = E.katmanlar(mode), xs = [], ws = [], lay = [];
  let steps = 0;
  L.forEach((Ly, li) => { const n = Ly.tier === 0 ? n0 : Math.round(n0 / 4);
    for (let i = 1; i <= n; i++) { const r = E.playRound(mode, Ly.taban + i); xs.push(r.payoutMultiplier / 100); ws.push(Ly.olasilik / n); lay.push(li);
      steps += Ly.olasilik / n * r.events.filter(e => e.type === "sekis" || e.type === "bat").length; } });
  let m1 = 0; for (let i = 0; i < xs.length; i++) m1 += xs[i] * ws[i];
  const k = 0.9622 * M.cost / m1, y = xs.map(x => Math.min(x * k, 25000));
  let a = 0, a2 = 0, hit = 0, below = 0, g10 = 0, g100 = 0, g1000 = 0, cap = 0, thr = 0;
  for (let i = 0; i < y.length; i++) { const w = ws[i]; a += w * y[i]; a2 += w * y[i] * y[i]; if (y[i] > 0) hit += w; if (y[i] < M.cost) below += w; if (y[i] >= 10 * M.cost) g10 += w; if (y[i] >= 100 * M.cost) g100 += w; if (y[i] >= 1000) g1000 += w; if (y[i] >= 25000) cap += w; if (lay[i] > 0) thr += w * y[i]; }
  const sorted = y.map((v, i) => [v, ws[i]]).sort((p, q) => p[0] - q[0]); let c = 0, med = 0; for (const [v, w] of sorted) { c += w; if (c >= 0.5) { med = v; break; } }
  const f = v => v ? '1/' + (1 / v).toFixed(0) : '-';
  console.log(`${mode.padEnd(12)} olcek* ${k.toFixed(4)}  std/cost ${(Math.sqrt(a2 - a * a) / M.cost).toFixed(2)}  hit ${(hit * 100).toFixed(1)}%  <cost ${(below * 100).toFixed(1)}%  med ${med.toFixed(2)}  >=10c ${f(g10)}  >=100c ${f(g100)}  >=1000x ${f(g1000)}  cap ${f(cap)}  throne ${f(1 - L[0].olasilik)} share ${(thr / a * 100).toFixed(0)}%  steps ${steps.toFixed(1)}`);
}
