#!/usr/bin/env node
/* Try tuning overrides without editing engine.js: node math/tune.js '<json merged into T>' <mode[,mode]> [n] [layer]
   Prints natural mean, sd, tail shares and max per layer (lite rounds, nothing written). */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const merge = (a, b) => { for (const k of Object.keys(b)) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k]) merge(a[k], b[k]); else a[k] = b[k]; } };
merge(E.T, JSON.parse(process.argv[2] || '{}')); E._reset();
const modes = (process.argv[3] || 'base').split(','), N = +(process.argv[4] || 5000), only = process.argv[5];
for (const mode of modes) {
  const cost = E.MODES[mode].cost; let rtp = 0;
  for (const L of E.katmanlar(mode)) {
    if (only && L.ad !== only) continue;
    const a = [];
    let spins = 0, rose = 0, landed = 0;
    for (let i = 1; i <= N; i++) { const r = E.playRound(mode, L.taban + i, true); a.push(r.payoutMultiplier / 100); spins += r.stat.spins; rose += r.stat.endRose; landed += r.stat.landed; }
    a.sort((x, y) => x - y);
    const m = a.reduce((s, x) => s + x, 0) / N, sd = Math.sqrt(a.reduce((s, x) => s + x * x, 0) / N - m * m), q = f => a[Math.min(N - 1, Math.floor(f * N))];
    rtp += L.olasilik * m;
    console.log(`${mode}/${L.ad} mean ${m.toFixed(2)}x sd ${sd.toFixed(1)} p10 ${q(0.1)} med ${q(0.5)} p90 ${q(0.9)} p99 ${q(0.99)} max ${a[N - 1]} ` +
      `>=1000x ${(a.filter(x => x >= 1000).length / N * 100).toFixed(3)}% >=5000x ${(a.filter(x => x >= 5000).length / N * 100).toFixed(4)}% cap ${a.filter(x => x >= 25000).length}  spins ${(spins / N).toFixed(1)} rose ${(rose / N).toFixed(1)} landed ${(landed / N).toFixed(1)}`);
  }
  if (!only) console.log(`${mode}: natural RTP ${(rtp / cost * 100).toFixed(2)}%`);
}
