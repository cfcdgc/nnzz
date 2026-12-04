#!/usr/bin/env node
/* Round length and near-miss statistics of the grey-box prototype, from the timeline model, over rounds drawn with the
   published weights (exact distribution). node tools/proto-sure.js [rounds per mode, default 20000]
   Writes qa/proto/sure.json. The headless run (tools/proto-oyna.js) checks that the browser plays the same lengths. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js')), P = require(path.join(ROOT, 'game', 'proto-timeline.js'));
const N = +(process.argv[2] || 20000);
function sampler(mode) {
  const B = E.design(mode).books, cum = []; let s = 0;
  for (const b of B) { s += b.w * b.k; cum.push(s); }
  let a = 99991 + mode.length;
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return () => { const x = rnd() * s; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } const b = B[lo]; return b.first + Math.floor(rnd() * b.k); };
}
const q = (arr, f) => { const v = arr.slice().sort((x, y) => x - y); return v[Math.min(v.length - 1, Math.floor(f * v.length))]; };
const out = {};
for (const mode of Object.keys(E.MODES)) {
  const pick = sampler(mode), d = [], dt = [], app = [], kinds = {};
  let nearN = 0, appOk = 0, longest = 0, wins = 0; const dr = { byeDrift: 0, byeEnded: 0, markDrift: 0, markLanded: 0 };
  for (let i = 0; i < N; i++) {
    const b = E.playRound(mode, pick());
    const tl = P.build(b, mode, 1), tt = P.build(b, mode, 2.2);
    d.push(tl.total); dt.push(tt.total); app.push(tl.approach);
    if (tl.approach >= 0.5) appOk++;
    if (tl.near.length) { nearN++; for (const k of tl.near) kinds[k] = (kinds[k] || 0) + 1; }
    if (tl.total > longest) longest = tl.total;
    if (b.payoutMultiplier > 0) wins++;
    for (const e of b.events) if (e.type === 'step' && e.near) { if (e.near === 'goodbye') { dr.byeDrift++; if (e.to === 'goodbye') dr.byeEnded++; } else { dr.markDrift++; if (e.to === e.near) dr.markLanded++; } }
  }
  out[mode] = {
    rounds: N, median: +q(d, 0.5).toFixed(2), p90: +q(d, 0.9).toFixed(2), p99: +q(d, 0.99).toFixed(2), max: +longest.toFixed(2),
    share6s: +(d.filter(x => x <= 6).length / N * 100).toFixed(1), turboMedian: +q(dt, 0.5).toFixed(2), turboP90: +q(dt, 0.9).toFixed(2),
    approachAtLeast05: +(appOk / N * 100).toFixed(1), approachMedian: +q(app, 0.5).toFixed(2),
    nearMissPct: +(nearN / N * 100).toFixed(1), nearKindsPct: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, +(v / N * 100).toFixed(1)])),
    winPct: +(wins / N * 100).toFixed(1),
    driftToGoodbyeEndsPct: +(dr.byeEnded / dr.byeDrift * 100).toFixed(1), driftToMarkLandsPct: +(dr.markLanded / dr.markDrift * 100).toFixed(1),
  };
  console.log(mode.padEnd(12), JSON.stringify(out[mode]));
}
fs.mkdirSync(path.join(ROOT, 'qa', 'proto'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'qa', 'proto', 'sure.json'), JSON.stringify(out, null, 2));
