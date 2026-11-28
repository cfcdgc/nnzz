#!/usr/bin/env node
/* Roll Model — picks example round ids for tests and proof from the PUBLISHED lookup tables (every id below can be
   forced in the mock RGS or opened as a replay) and writes math/ornek-turlar.json.   node math/ornekler.js
   Rounds are found by their payout in the table and then inspected by replaying them with engine.js. */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const lut = mode => fs.readFileSync(path.join(OUT, `lookUpTable_${mode}_0.csv`), 'utf8').trim().split('\n').map(l => { const p = l.split(','); return { id: +p[0], w: +p[1], pay: +p[2] }; });
function facts(mode, id) {
  const b = E.playRound(mode, id), ev = b.events;
  const f = { mode, id, payoutMultiplier: b.payoutMultiplier, winX: b.payoutMultiplier / 100, kind: 'none', spins: 0, steps: 0, longestChain: 0, mostStuckInSpin: 0, nuggets: 0, topMult: 1, retriggers: 0, steamroll: [], scatters: 0, wildInCluster: false, capped: false, nuggetOnBoard: false, openMult: 0, openPays: 0, startMult: null, events: ev.length };
  let chain = 0, stuck = 0, first = true;
  for (const e of ev) {
    if (e.type === 'bigRoll') f.startMult = e.mult;
    else if (e.type === 'reveal') { f.spins++; chain = 0; stuck = 0; if (first) { f.scatters = e.scatters; f.nuggetOnBoard = e.board.includes('N'); } first = false; if (e.mult > f.topMult) f.topMult = e.mult; }
    else if (e.type === 'win') {
      f.steps++; chain++; stuck += e.stuck; f.nuggets += e.nuggets.length; if (chain > f.longestChain) f.longestChain = chain; if (stuck > f.mostStuckInSpin) f.mostStuckInSpin = stuck; if (e.mult > f.topMult) f.topMult = e.mult;
    }
    else if (e.type === 'spinEnd') { if (f.kind === 'none' && !f.openMult) { f.openMult = e.mult; f.openPays = e.pays; } }
    else if (e.type === 'fsTrigger') f.kind = e.kind;
    else if (e.type === 'retrigger') f.retriggers++;
    else if (e.type === 'steamroll') f.steamroll.push(e.sym);
    else if (e.type === 'wincap') f.capped = true;
    else if (e.type === 'fsEnd') f.endMult = e.mult;
  }
  return f;
}
const out = { note: 'ids from the published lookup tables; winX is the payout in bets (payoutMultiplier / 100). Sub-cent examples: a bet of 0.10 x 1.25 = 0.125, 0.10 x 1.75 = 0.175 and 0.10 x 0.15 = 0.015 must be shown in full (every payout is a multiple of 0.05x).', generatedFrom: 'publish/lookUpTable_*_0.csv', examples: [] };
const add = (what, f, extra) => { if (f) out.examples.push(Object.assign({ what }, f, extra || {})); else out.examples.push({ what, missing: true }); };
const T = {};
for (const mode of Object.keys(E.MODES)) T[mode] = lut(mode);
const find = (mode, test, opt = {}) => {
  const rows = T[mode]; let n = 0;
  for (const r of rows) { if (opt.pay && !opt.pay(r.pay, r)) continue; if (opt.from != null && (r.id < opt.from || r.id >= opt.from + 10000000)) continue; if (++n > (opt.limit || 60000)) break; const f = facts(mode, r.id); if (test(f)) return f; }
  return null;
};
const S = 10000000;
// ---- base game ----
add('base: no win', find('base', f => f.scatters === 0 && !f.nuggetOnBoard, { pay: p => p === 0, from: 1 }));
add('base: no win with a Gold Nugget on the board (it does nothing)', find('base', f => f.nuggetOnBoard, { pay: p => p === 0, from: 1 }));
add('base: no win with 2 BONUS symbols (anticipation, no bonus)', find('base', f => f.scatters === 2, { pay: p => p === 0, from: 1 }));
add('base: smallest win 0.10x (one cluster of five, ball x1)', find('base', f => f.steps === 1, { pay: p => p === 10, from: 1 }));
add('base: sub-cent win 0.15x (bet 0.10 -> 0.015)', find('base', () => true, { pay: p => p === 15, from: 1 }));
// (pays are multiples of 0.05x and the ball multiplies them, so 1.45x cannot occur; these can)
add('base: sub-cent win 0.45x (bet 0.10 -> 0.045)', find('base', () => true, { pay: p => p === 45, from: 1 }));
add('base: sub-cent win 1.25x (bet 0.10 -> 0.125)', find('base', () => true, { pay: p => p === 125, from: 1 }));
add('base: sub-cent win 1.75x (bet 0.10 -> 0.175)', find('base', () => true, { pay: p => p === 175, from: 1 }));
add('base: sub-cent win 13.75x (bet 0.10 -> 1.375)', find('base', () => true, { pay: p => p === 1375, from: 1 }));
add('base: small win, ball grows to x2 by symbols', find('base', f => f.openMult === 2 && f.nuggets === 0, { pay: p => p > 0 && p < 300, from: 1 }));
add('base: win with a Gold Nugget (ball one size up)', find('base', f => f.nuggets === 1 && f.steps === 1, { pay: p => p > 0 && p < 500, from: 1 }));
add('base: win with a WILD in the cluster', find('base', f => { const b = E.playRound('base', f.id); const w = b.events.find(e => e.type === 'win'); const board = b.events[0].board; return !!w && w.clusters.some(c => c.cells.some(i => board[i] === 'W')); }, { pay: p => p > 0, from: 1, limit: 2000 }));
add('base: chain of 3 steps', find('base', f => f.longestChain === 3, { pay: p => p > 0, from: 1 }));
add('base: chain of 5+ steps', find('base', f => f.longestChain >= 5, { pay: p => p > 0, from: 1 }));
add('base: big win about 20x', find('base', f => f.kind === 'none', { pay: p => p >= 2000 && p <= 2300, from: 1 }));
add('base: big win about 50x', find('base', f => f.kind === 'none', { pay: p => p >= 5000 && p <= 5800, from: 1 }));
add('base: big win about 150x', find('base', f => f.kind === 'none', { pay: p => p >= 14000 && p <= 17000, from: 1 }));
add('base: one spin, ball grows to x35 or more (no bonus)', find('base', f => f.kind === 'none' && f.openMult >= 35, { pay: p => p >= 2500, from: 1 }));
add('base: 3 BONUS -> Night Drive (ordinary)', find('base', f => f.kind === 'night' && f.retriggers === 0, { pay: p => p >= 2000 && p <= 6000, from: S }));
add('base: Night Drive with extra spins (+3)', find('base', f => f.kind === 'night' && f.retriggers > 0, { from: S }));
add('base: Night Drive, big win about 150x', find('base', f => f.kind === 'night', { pay: p => p >= 14000 && p <= 17000, from: S }));
add('base: Night Drive, ball reaches x500', find('base', f => f.kind === 'night' && f.topMult === 500, { from: S }));
add('base: 4 BONUS -> High Roller Suite (Steamroller takes 10 and J)', find('base', f => f.kind === 'suite' && f.steamroll.length === 2, { pay: p => p >= 5000 && p <= 30000, from: 2 * S }));
add('base: High Roller Suite with extra spins, Steamroller takes Q too', find('base', f => f.kind === 'suite' && f.steamroll.length === 3, { from: 2 * S }));
add('base: 5 BONUS -> Golden Mile (hidden bonus)', find('base', f => f.kind === 'mile' && f.scatters === 5, { pay: p => p >= 50000 && p <= 130000, from: 3 * S }));
add('base: 6 BONUS -> Golden Mile (hidden bonus)', find('base', f => f.kind === 'mile' && f.scatters === 6, { from: 3 * S }));
add('base: max win 5,000x', find('base', f => f.capped, { pay: p => p === E.WINCAP }));
// ---- ante ----
add('ante (Fast Lane): no win', find('ante', () => true, { pay: p => p === 0, from: 1 }));
add('ante (Fast Lane): Night Drive', find('ante', f => f.kind === 'night', { from: S }));
add('ante (Fast Lane): max win 5,000x', find('ante', f => f.capped, { pay: p => p === E.WINCAP }));
// ---- One Big Roll ----
{
  let min = Infinity; for (const r of T.roll) if (r.pay < min) min = r.pay;
  add('One Big Roll: smallest payout in the table (every buy pays)', find('roll', () => true, { pay: p => p === min }));
  for (const m of [20, 35, 60, 100, 250, 500]) add('One Big Roll: ball rolls in at x' + m, find('roll', f => f.startMult === m, { pay: p => p >= 1000 && p <= 40000 }));
  add('One Big Roll: ball grows during the spin to x500', find('roll', f => f.startMult <= 60 && f.topMult === 500, {}));
  add('One Big Roll: big win about 1,000x', find('roll', () => true, { pay: p => p >= 90000 && p <= 120000 }));
  add('One Big Roll: max win 5,000x in one spin', find('roll', f => f.capped, { pay: p => p === E.WINCAP }));
}
// ---- bought bonuses ----
add('Night Drive (bought): ordinary', find('night', f => f.kind === 'night', { pay: p => p >= 2500 && p <= 9000 }));
add('Night Drive (bought): low end', find('night', f => f.kind === 'night', { pay: p => p <= 500 }));
add('Night Drive (bought): big, about 500x', find('night', f => f.kind === 'night', { pay: p => p >= 45000 && p <= 60000 }));
add('Night Drive (bought): max win 5,000x', find('night', f => f.capped, { pay: p => p === E.WINCAP }));
add('High Roller Suite (bought): ordinary', find('suite', f => f.kind === 'suite', { pay: p => p >= 6000 && p <= 25000 }));
add('High Roller Suite (bought): extra spins, three Steamroller steps', find('suite', f => f.steamroll.length === 3, {}));
add('High Roller Suite (bought): max win 5,000x', find('suite', f => f.capped, { pay: p => p === E.WINCAP }));
// ---- Mystery Ride: every result ----
add('Mystery Ride -> Night Drive', find('mystery', f => f.kind === 'night', { from: 1, pay: p => p >= 2000 }));
add('Mystery Ride -> High Roller Suite', find('mystery', f => f.kind === 'suite', { from: S, pay: p => p >= 5000 }));
add('Mystery Ride -> Golden Mile (hidden bonus)', find('mystery', f => f.kind === 'mile', { from: 2 * S, pay: p => p >= 50000 }));
add('Mystery Ride: max win 5,000x', find('mystery', f => f.capped, { pay: p => p === E.WINCAP }));
// ---- records (from math/report.json) ----
try {
  const rep = JSON.parse(fs.readFileSync(path.join(ROOT, 'math/report.json'), 'utf8'));
  for (const mode of Object.keys(rep.modes)) {
    const R = rep.modes[mode].records;
    if (mode === 'base' || mode === 'suite' || mode === 'roll') {
      add(mode + ': longest chain in the published rounds', facts(mode, R.longestChain.id));
      add(mode + ': most symbols stuck in one spin', facts(mode, R.mostSymbolsStuckInOneSpin.id));
      add(mode + ': most Gold Nuggets in one round', facts(mode, R.mostNuggets.id));
    }
  }
} catch (e) { out.recordsError = String(e); }
fs.writeFileSync(path.join(ROOT, 'math', 'ornek-turlar.json'), JSON.stringify(out, null, 1));
const miss = out.examples.filter(e => e.missing).map(e => e.what);
console.log(out.examples.length + ' examples written' + (miss.length ? '; MISSING: ' + miss.join(' | ') : ''));
