// quick natural measurement: node math/probe.js mode N [layer]
const E = require('../engine.js');
const [mode, Ns, lay] = process.argv.slice(2); const N = +Ns || 20000;
const Ls = E.katmanlar(mode);
for (const L of Ls) {
  if (lay && L.ad !== lay) continue;
  let s = 0, s2 = 0, mx = 0, hit = 0, t5 = 0, t10 = 0, cap = 0, lv = [0,0,0,0,0,0], lw=[0,0,0,0,0,0], cl = 0, spins = 0, ext = 0, under = 0;
  const t0 = Date.now();
  for (let i = 1; i <= N; i++) {
    const r = E.playRound(mode, L.taban + i, true), p = r.payoutMultiplier / 100;
    s += p; s2 += p * p; if (p > mx) mx = p; if (p > 0) hit++; if (p >= 5000) t5++; if (p >= 10000) t10++; if (r.payoutMultiplier >= E.WINCAP) cap++;
    lv[r.stat.endLevel]++; for (let k=0;k<6;k++) lw[k]+=r.stat.levelWin[k]/100; if (r.stat.baseCleavers) cl++; spins += r.stat.spins; if (r.stat.extra) ext++;
    if (p < 300) under++;
  }
  const m = s / N, sd = Math.sqrt(s2 / N - m * m);
  console.log(`${mode}/${L.ad} p=${L.olasilik.toExponential(3)} mean ${m.toFixed(3)} sd ${sd.toFixed(1)} max ${mx} hit ${(hit/N*100).toFixed(1)}% >=5k ${(t5/N*100).toFixed(3)}% >=10k ${(t10/N*100).toFixed(3)}% cap ${cap} endLv ${lv.map(x=>(x/N*100).toFixed(1)).join('/')} lvWin% ${lw.map(x=>(x/s*100).toFixed(0)).join('/')} cleaverSpin ${(cl/N*100).toFixed(1)}% spins ${(spins/N).toFixed(1)} overtime ${(ext/N*100).toFixed(2)}% <300 ${(under/N*100).toFixed(1)}% ${((Date.now()-t0)/1000).toFixed(0)}s`);
}
