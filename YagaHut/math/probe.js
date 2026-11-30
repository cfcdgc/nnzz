#!/usr/bin/env node
/* Quick measurement tool (not part of the build): natural statistics of one stratum of one mode, with optional tuning overrides.
   node math/probe.js <mode> <stratum> <rounds> [path=value ...]      e.g.  node math/probe.js turn 0 200000 bonus.turn.mortar=0.12
   A value may be JSON (arrays). Prints mean payout (x bet), hit rate, quantiles, tails and what share of the win the lanterns add. */
'use strict';
const E = require('../engine.js');
const [mode, st, n, ...sets] = process.argv.slice(2);
for (const s of sets) {
  const [p, v] = s.split('='); const ks = p.split('.'); let o = E.T;
  for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]];
  o[ks[ks.length - 1]] = JSON.parse(v);
}
const N = +n, off = (+st) * E.STEP, cost = E.MODES[mode].cost;
const pays = new Float64Array(N);
let sum = 0, sq = 0, hit = 0, cap = 0, t5 = 0, mort = 0, burnt = 0, base = 0, wMort = 0, wNo = 0, nMort = 0, stomps = 0, big = 0, bigWin = 0, bigBase = 0, mm = {};
const t0 = Date.now();
for (let i = 1; i <= N; i++) {
  const b = E.playRound(mode, off + i, true), x = b.payoutMultiplier / 100;
  pays[i - 1] = x; sum += x; sq += x * x; if (x > 0) hit++; if (b.payoutMultiplier >= E.WINCAP) cap++; if (x >= 5000) t5++;
  mort += b.stat.mortars; burnt += b.stat.burnt; base += b.stat.base / 100; stomps += b.stat.stomps;
  if (b.stat.mortars) { nMort++; wMort += x; } else wNo += x;
  if (x >= 100) { big++; bigWin += x; bigBase += b.stat.base / 100; }
  const k = b.stat.maxMult >= 500 ? '500+' : b.stat.maxMult >= 250 ? '250+' : b.stat.maxMult >= 100 ? '100+' : b.stat.maxMult >= 25 ? '25+' : '<25'; mm[k] = (mm[k] || 0) + 1;
}
const mean = sum / N, sd = Math.sqrt(sq / N - mean * mean);
const s = Array.from(pays).sort((a, b) => a - b), q = p => s[Math.min(N - 1, Math.floor(p * N))];
const tail = t => { let c = 0; for (let i = N - 1; i >= 0 && s[i] >= t; i--) c++; return c / N; };
console.log(`${mode}/${st} n=${N}  mean ${mean.toFixed(3)}x (+-${(sd / Math.sqrt(N)).toFixed(3)})  = ${(mean / cost * 100).toFixed(2)}% of cost  sd ${sd.toFixed(1)}  hit ${(hit / N * 100).toFixed(2)}%  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
console.log(`  q10 ${q(.1)}  q25 ${q(.25)}  q50 ${q(.5)}  q75 ${q(.75)}  q90 ${q(.9)}  q99 ${q(.99)}  q999 ${q(.999)}  max ${s[N - 1]}`);
console.log(`  P>=20x ${(tail(20) * 100).toFixed(3)}%  >=50x ${(tail(50) * 100).toFixed(3)}%  >=100x ${(tail(100) * 100).toFixed(3)}%  >=200x ${(tail(200) * 100).toFixed(4)}%  >=1000x ${(tail(1000) * 100).toFixed(4)}%  >=5000x ${(t5 / N * 100).toFixed(4)}%  max ${(cap / N * 100).toFixed(5)}% (${cap})`);
console.log(`  mortars/round ${(mort / N).toFixed(3)}  rounds with mortar ${(nMort / N * 100).toFixed(2)}%  burnt/mortar ${(burnt / Math.max(1, mort)).toFixed(2)}  stomps/round ${(stomps / N).toFixed(3)}  unmultiplied win/round ${(base / N).toFixed(4)}x`);
console.log(`  mean from mortar rounds ${(wMort / N).toFixed(4)}x (each ${(wMort / Math.max(1, nMort)).toFixed(2)}x)  from others ${(wNo / N).toFixed(4)}x   wins>=100x: lantern share ${big ? ((1 - bigBase / bigWin) * 100).toFixed(2) : '-'}%  top lantern sum seen`, JSON.stringify(mm));
