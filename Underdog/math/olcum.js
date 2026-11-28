#!/usr/bin/env node
/* Design measurements for the open questions in TASARIM.md (sum or product of the tags, big-win thresholds).
   Natural (untilted) engine statistics; the published numbers are in report.json. Writes math/olcum.json.
   node math/olcum.js [base spins=2000000] [bonus rounds=200000] */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const NB = +(process.argv[2] || 2000000), NF = +(process.argv[3] || 200000);
const keep = JSON.stringify(E.T.state);
const reset = () => { const s = JSON.parse(keep); for (const k of Object.keys(s)) E.T.state[k] = s[k]; };
function run(mode, off, n) {
  let sum = 0, hit = 0, c5 = 0, c10 = 0, raw = 0, paid = 0, m250 = 0, m50 = 0, mx = 0, maxMult = 1, bone = 0, boneWin = 0;
  const th = { 20: 0, 50: 0, 100: 0, 500: 0 }, pays = new Float64Array(n);
  for (let i = 1; i <= n; i++) {
    const b = E.playRound(mode, off + i), x = b.payoutMultiplier / 100;
    pays[i - 1] = x; sum += x; if (x > 0) hit++; if (x >= 5000) c5++; if (x >= 10000) c10++; if (x > mx) mx = x;
    for (const t of Object.keys(th)) if (x >= +t) th[t]++;
    let mm = 1, hadBone = 0, hadWin = 0, first = 0;
    for (const e of b.events) {
      if (e.type === 'reveal') first++;
      if (e.type === 'bones' && first === 1) hadBone = 1;
      if (e.type === 'win') { raw += e.base; paid += e.spinWin; if (first === 1) hadWin = 1; for (const p of e.parts) if (p.mult > mm) mm = p.mult; }
    }
    if (mm >= 250) m250++; if (mm >= 50) m50++; if (mm > maxMult) maxMult = mm;
    if (hadBone) { bone++; if (hadWin) boneWin++; }
  }
  pays.sort();
  const one = c => (c ? Math.round(n / c) : null);
  return { rounds: n, meanX: +(sum / n).toFixed(4), medianX: pays[Math.floor(n / 2)], hitPct: +(hit / n * 100).toFixed(2), multShareOfWayWin: paid ? +(1 - raw / paid).toFixed(4) : 0,
    winAtMult50OneIn: one(m50), winAtMult250OneIn: one(m250), biggestMultSeen: maxMult, pAtLeast5000xPct: +(c5 / n * 100).toFixed(4), pAtLeast10000xPct: +(c10 / n * 100).toFixed(4), maxX: mx,
    atLeast20xOneIn: one(th[20]), atLeast50xOneIn: one(th[50]), atLeast100xOneIn: one(th[100]), atLeast500xOneIn: one(th[500]),
    openingBoneSpinPct: +(bone / n * 100).toFixed(2), boneSpinsThatPaidPct: bone ? +(boneWin / bone * 100).toFixed(1) : null };
}
const SMALL = { v: [1, 2, 3], p: [0.7, 0.22, 0.08] };
const out = { note: 'natural engine statistics (no tilt); A = tags are added, B1 = tags start at x1, bones +1/+2/+3, tags multiplied, B2 = same bone numbers as A, tags multiplied', measuredAt: new Date().toISOString() };
// base game, ordinary spins (stratum 0)
out.baseSpin = {};
out.baseSpin.A_sum = run('base', 0, NB);
Object.assign(E.T.state.base, { rule: 'prod', start: 1, val: SMALL }); out.baseSpin.B1_product_small = run('base', 0, NB); reset();
Object.assign(E.T.state.base, { rule: 'prod', start: 0 }); out.baseSpin.B2_product_sameBones = run('base', 0, NB); reset();
// Dinner Bell (bought)
out.dinner = {};
out.dinner.A_sum = run('dinner', 0, NF);
Object.assign(E.T.state.dinner, { rule: 'prod', start: 1, val: SMALL }); out.dinner.B1_product_small = run('dinner', 0, NF); reset();
Object.assign(E.T.state.dinner, { rule: 'prod', start: 0 }); out.dinner.B2_product_sameBones = run('dinner', 0, NF); reset();
// Feeding Frenzy (bought)
out.frenzy = {};
out.frenzy.A_sum = run('frenzy', 0, NF);
Object.assign(E.T.state.frenzy, { rule: 'prod', start: 1, val: SMALL }); out.frenzy.B1_product_small = run('frenzy', 0, NF); reset();
// Off the Leash (Mystery stratum 3): as built (product) and with the same bones added instead
out.leash = {};
out.leash.B_product = run('mystery', 3 * E.STRATUM, NF);
Object.assign(E.T.state.leash, { rule: 'sum' }); out.leash.A_sum_sameBones = run('mystery', 3 * E.STRATUM, NF); reset();
// One Big Bite
out.bite = { A_sum: run('bite', 0, NB) };
fs.writeFileSync(path.join(__dirname, 'olcum.json'), JSON.stringify(out, null, 2));
for (const [k, v] of Object.entries(out)) if (typeof v === 'object') for (const [kk, r] of Object.entries(v)) console.log(k.padEnd(9), kk.padEnd(24), `mean ${r.meanX}x med ${r.medianX} hit ${r.hitPct}% multShare ${r.multShareOfWayWin} x50+ 1/${r.winAtMult50OneIn} x250+ 1/${r.winAtMult250OneIn} biggest x${r.biggestMultSeen} P5000 ${r.pAtLeast5000xPct}% P10000 ${r.pAtLeast10000xPct}% | >=20x 1/${r.atLeast20xOneIn} >=50x 1/${r.atLeast50xOneIn} >=100x 1/${r.atLeast100xOneIn} >=500x 1/${r.atLeast500xOneIn} | boneSpin ${r.openingBoneSpinPct}% paid ${r.boneSpinsThatPaidPct}%`);
