#!/usr/bin/env node
/* Octopus Underhand — natural Stacked Deck distribution without the floor (tuning only). node math/olc-gizli.js N 'patch json' */
'use strict';
const E = require('../engine.js');
const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) merge(a[k], b[k]); else a[k] = b[k]; } };
if (process.argv[3]) merge(E.T, JSON.parse(process.argv[3]));
E._reset(); E.T.floor = 0;
const N = +(process.argv[2] || 20000), xs = [];
for (let i = 0; i < N; i++) { const b = E.playRound('mystery', 2 * E.STRATA.mystery[1].from + i); const e = b.events.find(x => x.type === 'fsEnd'); xs.push(e ? e.win / 100 : 0); }
xs.sort((a, b) => a - b); const q = p => xs[Math.min(N - 1, Math.floor(p * N))];
let m = 0, m2 = 0; for (const x of xs) { m += x; m2 += x * x; } m /= N;
console.log(`mean ${m.toFixed(1)} sd ${Math.sqrt(m2 / N - m * m).toFixed(1)} p5 ${q(.05)} p10 ${q(.1)} p25 ${q(.25)} med ${q(.5)} p75 ${q(.75)} p90 ${q(.9)} p99 ${q(.99)} cap ${xs.filter(x => x >= 5000).length / N}`);
