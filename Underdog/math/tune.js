#!/usr/bin/env node
/* Tuning helper: one bonus kind with overrides, natural statistics. Writes nothing.
   node math/tune.js <dinner|frenzy|leash|bite|base> '<json overrides for T.state[kind]>' [N=40000] ['<json overrides for T>'] */
'use strict';
const E = require('../engine.js');
const kind = process.argv[2], ov = JSON.parse(process.argv[3] || '{}'), N = +(process.argv[4] || 40000), top = JSON.parse(process.argv[5] || '{}');
Object.assign(E.T.state[kind], ov);
for (const k of Object.keys(top)) { if (typeof top[k] === 'object' && !Array.isArray(top[k])) Object.assign(E.T[k], top[k]); else E.T[k] = top[k]; }
const mode = kind === 'leash' ? 'mystery' : kind, off = kind === 'leash' ? 3 * E.STRATUM : 0;
const pays = new Float64Array(N); let sum = 0, c5 = 0, c10 = 0, spins = 0, tag = 0, raw = 0, zero = 0, maxTag = 0, wspins = 0, t250 = 0;
for (let i = 1; i <= N; i++) {
  const b = E.playRound(mode, off + i), x = b.payoutMultiplier / 100;
  pays[i - 1] = x; sum += x; if (x >= 5000) c5++; if (x >= 10000) c10++; if (!x) zero++;
  let seen = 0;
  for (const e of b.events) { if (e.type === 'win') { raw += e.base; wspins++; if (e.parts.some(p => p.mult >= 250)) seen = 1; } if (e.type === 'fsEnd') { spins += e.spins; const s = e.tags[0] + e.tags[1] + e.tags[2]; tag += s; if (s > maxTag) maxTag = s; } }
  t250 += seen;
}
pays.sort(); const q = p => pays[Math.min(N - 1, Math.floor(N * p))];
let v = 0; const mean = sum / N; for (const x of pays) v += (x - mean) * (x - mean);
console.log(`${kind} ${JSON.stringify(ov)}: mean ${mean.toFixed(1)}x  sd ${Math.sqrt(v / N).toFixed(0)}  p10 ${q(0.1).toFixed(1)}  med ${q(0.5).toFixed(1)}  p90 ${q(0.9).toFixed(0)}  p99 ${q(0.99).toFixed(0)}  zero ${(zero / N * 100).toFixed(2)}%  >=5000x ${(c5 / N * 100).toFixed(2)}%  cap ${(c10 / N * 100).toFixed(3)}% (${c10})  spins ${(spins / N).toFixed(2)}  winSpins ${(wspins / N).toFixed(2)}  raw/round ${(raw / N / 100).toFixed(2)}x  tagSumEnd ${(tag / N).toFixed(1)} (max ${maxTag})  x250+win ${(t250 / N * 100).toFixed(2)}%`);
