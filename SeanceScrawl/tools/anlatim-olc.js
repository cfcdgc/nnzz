#!/usr/bin/env node
/* Narrative statistics the blind player read (stage A, look 3), over rounds drawn with the published weights:
   - opening drift: the FIRST step of planchette 0 drifts toward a digit; how often does it land there (target 30-50%)
   - later drifts toward a digit: landing share
   - zero shows: share of rounds where a 0 is visibly in play (written, drifted at, rubbed out); P(>=1 in the first 10 rounds)
   node tools/anlatim-olc.js [rounds per mode, default 40000]                                                                  */
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
const N = +(process.argv[2] || 40000);
function sampler(mode) {
  const B = E.design(mode).books, cum = []; let s = 0;
  for (const b of B) { s += b.w * b.k; cum.push(s); }
  let a = 777 + mode.length;
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return () => { const x = rnd() * s; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } const b = B[lo]; return b.first + Math.floor(rnd() * b.k); };
}
const isD = m => /^[0-9]$/.test(m || '');
const out = {};
for (const mode of Object.keys(E.MODES)) {
  const pick = sampler(mode); let od = 0, ol = 0, ld = 0, ll = 0, zero = 0;
  for (let i = 0; i < N; i++) {
    const b = E.playRound(mode, pick()), st = b.events.filter(e => e.type === 'step');
    const first = st.find(e => e.t === 0);
    if (first && isD(first.near)) { od++; if (first.to === first.near) ol++; }
    for (const e of st) if (e !== first && e.t === 0 && isD(e.near)) { ld++; if (e.to === e.near) ll++; }
    if (st.some(e => e.to === '0' || e.near === '0')) zero++;
  }
  const z = zero / N;
  out[mode] = { openingDriftPct: +(od / N * 100).toFixed(1), openingLandsPct: +(ol / od * 100).toFixed(1), laterDigitLandsPct: +(ll / ld * 100).toFixed(1), zeroRoundPct: +(z * 100).toFixed(1), zeroIn10Pct: +((1 - Math.pow(1 - z, 10)) * 100).toFixed(1), zeroPer10: +(z * 10).toFixed(2) };
  console.log(mode.padEnd(12), JSON.stringify(out[mode]));
}
if (process.argv.includes('--json')) require('fs').writeFileSync(path.join(__dirname, '..', 'qa', 'anlatim-olc.json'), JSON.stringify(out, null, 2));
