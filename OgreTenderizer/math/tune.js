// tuning helper (not part of the build): node math/tune.js '<js that edits T>' mode:N[:layer] ...
const E = require('../engine.js');
const [code, ...specs] = process.argv.slice(2);
const T = E.T; eval(code); E._reset();
for (const sp of specs) {
  const [mode, Ns, lay] = sp.split(':'); const N = +Ns;
  for (const L of E.katmanlar(mode)) {
    if (lay && L.ad !== lay) continue;
    let s = 0, s2 = 0, mx = 0, hit = 0, t5 = 0, t10 = 0, cap = 0, lv = [0,0,0,0,0,0], lw=[0,0,0,0,0,0], cl = 0, spins = 0, ext = 0, under = 0, sub=0;
    const ps=[];
    for (let i = 1; i <= N; i++) {
      const r = E.playRound(mode, L.taban + i, true), p = r.payoutMultiplier / 100; ps.push(p);
      s += p; s2 += p * p; if (p > mx) mx = p; if (p > 0) hit++; if (p >= 5000) t5++; if (p >= 10000) t10++; if (r.payoutMultiplier >= E.WINCAP) cap++;
      lv[r.stat.endLevel]++; for (let k=0;k<6;k++) lw[k]+=r.stat.levelWin[k]/100; if (r.stat.baseCleavers) cl++; spins += r.stat.spins; if (r.stat.extra) ext++;
      if (p < 300) under++;
    }
    ps.sort((a,b)=>a-b); const q=f=>ps[Math.floor(f*(N-1))];
    const m = s / N, sd = Math.sqrt(s2 / N - m * m);
    console.log(`${mode}/${L.ad} mean ${m.toFixed(3)} sd ${sd.toFixed(1)} max ${mx} hit ${(hit/N*100).toFixed(1)}% p10 ${q(.1)} med ${q(.5)} >=5k ${(t5/N*100).toFixed(3)}% >=10k ${(t10/N*100).toFixed(3)}% cap ${cap} endLv ${lv.map(x=>(x/N*100).toFixed(0)).join('/')} lvWin% ${lw.map(x=>(x/s*100).toFixed(0)).join('/')} clv ${(cl/N*100).toFixed(1)}% spins ${(spins/N).toFixed(1)} ot ${(ext/N*100).toFixed(1)}% <300 ${(under/N*100).toFixed(1)}%`);
  }
}
