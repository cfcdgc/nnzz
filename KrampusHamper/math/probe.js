#!/usr/bin/env node
/* Quick natural measurement (no books, no weights): mean payout of every layer of every mode, hit rate, tail shares.
     node math/probe.js [modes] [rounds per layer] [--layer ad] [--set path=value ...]
   --set overrides a tuning number of engine.js T for this run only (e.g. --set fs.long.spins=8). */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const args = process.argv.slice(2), pos = [], sets = []; let only = null;
for (let i = 0; i < args.length; i++) { if (args[i] === '--set') sets.push(args[++i]); else if (args[i] === '--layer') only = args[++i]; else pos.push(args[i]); }
for (const s of sets) { const [k, v] = s.split('='); const ks = k.split('.'); let o = E.T; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks[ks.length - 1]] = JSON.parse(v); }
E._reset();
const modes = pos[0] ? pos[0].split(',') : Object.keys(E.MODES), N = +(pos[1] || 20000);
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
for (const mode of modes) {
  const cost = E.MODES[mode].cost, layers = E.katmanlar(mode); let nat = 0, hitW = 0; const lines = [];
  for (const L of layers) {
    if (only && L.ad !== only) continue;
    const n = only ? N : L.olasilik > 0.5 ? N : Math.max(2000, Math.round(N / 4));
    let sum = 0, hit = 0, caps = 0, p5k = 0, p1k = 0, sq = 0, spins = 0, retr = 0, col = 0, colW = 0, coalS = 0, hampS = 0, maxM = 0, endL = 0, ext = 0, sub = 0; const pays = [];
    const t0 = Date.now();
    for (let i = 1; i <= n; i++) {
      const b = E.playRound(mode, L.taban + i, true), p = b.payoutMultiplier / 100, s = b.stat;
      sum += p; sq += p * p; if (p > 0) hit++; if (p < cost) sub++; if (b.payoutMultiplier >= E.WINCAP) caps++; if (p >= 5000) p5k++; if (p >= 1000) p1k++;
      pays.push(p); spins += s.spins; retr += s.retriggers; col += s.collects ? 1 : 0; colW += s.collectWin / 100; coalS += s.coalSpins ? 1 : 0; hampS += s.hampSpins ? 1 : 0;
      maxM = Math.max(maxM, s.maxMult); endL += s.endLid; ext += s.extra ? 1 : 0;
    }
    pays.sort((a, b) => a - b);
    const m = sum / n; nat += L.olasilik * m; hitW += L.olasilik * hit / n;
    lines.push(`  ${L.ad.padEnd(6)} p=${L.olasilik.toExponential(3)} (1/${(1 / L.olasilik).toFixed(0)}) n=${n} mean ${m.toFixed(3)}x sd ${Math.sqrt(sq / n - m * m).toFixed(1)} hit ${(hit / n * 100).toFixed(1)}% <cost ${(sub / n * 100).toFixed(1)}% min ${pays[0]} p10 ${q(pays, 0.1).toFixed(1)} med ${q(pays, 0.5).toFixed(2)} p90 ${q(pays, 0.9).toFixed(1)} p99 ${q(pays, 0.99).toFixed(0)} ` +
      `>=1k ${(p1k / n * 100).toFixed(3)}% >=5k ${(p5k / n * 100).toFixed(3)}% cap ${caps} | collect ${(col / n * 100).toFixed(2)}% (${(colW / n).toFixed(3)}x) coal ${(coalS / n * 100).toFixed(1)}% hamp ${(hampS / n * 100).toFixed(1)}% maxMult ${maxM} endLid ${(endL / n).toFixed(1)} spins ${(spins / n).toFixed(2)} retr ${(retr / n * 100).toFixed(1)}% overtime ${(ext / n * 100).toFixed(1)}% ${((Date.now() - t0) / n * 1000).toFixed(0)}us`);
  }
  console.log(`${mode} cost ${cost}: natural RTP ${(nat / cost * 100).toFixed(2)}%  hit ${(hitW * 100).toFixed(1)}%`);
  for (const l of lines) console.log(l);
}
