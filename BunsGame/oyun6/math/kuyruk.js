#!/usr/bin/env node
/* Tail scan: how often a mode (or one stratum of it) pays at least 500x / 1,000x / 2,500x / the max win, natural rounds.
   node math/kuyruk.js <mode> <firstId> <rounds> [key=value engine overrides ...]                                  */
'use strict';
const E = require('../engine.js');
const [mode, from0, n0, ...sets] = process.argv.slice(2), from = +from0, n = +n0;
for (const s of sets) { const [k, v] = s.split('='); const path = k.split('.'); let o = E.T; for (let i = 0; i < path.length - 1; i++) o = o[path[i]]; o[path[path.length - 1]] = JSON.parse(v); }
E._reset();
const T = [500, 1000, 2500, 5000], c = T.map(() => 0); let sum = 0, sq = 0, mx = 0;
for (let id = from; id < from + n; id++) { const x = E.playRound(mode, id).payoutMultiplier / 100; sum += x; sq += x * x; if (x > mx) mx = x; for (let i = 0; i < T.length; i++) if (x >= T[i]) c[i]++; }
const m = sum / n;
console.log(JSON.stringify({ mode, from, rounds: n, meanX: +m.toFixed(3), sd: +Math.sqrt(sq / n - m * m).toFixed(2), maxX: mx, atLeast: Object.fromEntries(T.map((t, i) => [t + 'x', { rounds: c[i], oneIn: c[i] ? Math.round(n / c[i]) : null }])) }));
