#!/usr/bin/env node
/* Picks example round ids for tests and proof from the PUBLISHED lookup tables and writes math/ornek-turlar.json.
   Every id is a row of publish/lookUpTable_<mode>_0.csv; the round is rebuilt with engine.playRound(mode, id).
   node math/ornek.js   (run after math/run.js) */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const KEEP = 3, CAP = E.WINCAP;
const out = { note: 'ids from the published tables; x = payout in bet multiples (payoutMultiplier / 100). Sub-cent: with a 0.10 bet a round of 1.45x pays 0.145, which must be shown in full.',
  builtFrom: JSON.parse(fs.readFileSync(path.join(ROOT, 'math/report.json'), 'utf8')).builtAt, modes: {} };
for (const mode of Object.keys(E.MODES)) {
  const rows = fs.readFileSync(path.join(OUT, `lookUpTable_${mode}_0.csv`), 'utf8').trim().split('\n').map(l => { const p = l.split(','); return [+p[0], +p[2]]; });
  const cat = {}, best = {};
  const add = (k, id, x, extra) => { const a = cat[k] || (cat[k] = []); if (a.length < KEEP) a.push(Object.assign({ id, x }, extra || {})); };
  const top = (k, score, id, x, extra) => { if (!best[k] || score > best[k].score) best[k] = Object.assign({ score, id, x }, extra || {}); };
  const cost = E.MODES[mode].cost;
  for (const [id, pm] of rows) {
    const s = Math.floor(id / E.STRATUM), x = pm / 100;
    const full = v => (cat[v] || []).length >= KEEP;
    // cheap categories from the table alone
    if (pm === CAP) add('maxWin', id, x);
    const b = E.playRound(mode, id), ev = b.events;
    if (b.payoutMultiplier !== pm) throw new Error('table and engine differ: ' + mode + ' ' + id);
    const kindEv = ev.find(e => e.type === 'fsTrigger'), kind = kindEv ? kindEv.kind : null, end = ev.find(e => e.type === 'fsEnd');
    let spin = 0, board = null, openBones = null, openWin = null, scat0 = 0, retr = 0, maxGrab = 0, pureWild = false, paw = false, twoParts = false, five = false, big250 = false, fullReel = false, maxMult = 1;
    for (const e of ev) {
      if (e.type === 'reveal') { spin++; board = e.board; if (spin === 1) scat0 = board.reduce((a, c) => a + c.filter(t => t === 'S').length, 0);
        for (const col of board) if (col.filter(t => t[0] === 'B').length === 4) fullReel = true; }
      if (e.type === 'bones') { if (spin === 1) openBones = e; if (e.grabs.length > maxGrab) maxGrab = e.grabs.length; if (e.grabs.some(g => g.c === 0 || g.c === 4)) paw = true; if (e.grabs.some(g => g.v >= 250)) big250 = true; }
      if (e.type === 'win') { if (spin === 1) openWin = e; if (e.parts.length === 2 && e.parts[0].mult !== e.parts[1].mult) twoParts = true;
        for (const p of e.parts) if (p.mult > maxMult) maxMult = p.mult;
        for (const w of e.wins) { if (w.n === 5) five = true; if (w.sym === E.TOP && !w.cells.some(([c, r]) => board[c][r] === E.TOP)) pureWild = true; } }
      if (e.type === 'addSpins') retr++;
    }
    if (mode === 'base' || mode === 'ante') {
      if (s === 0) {
        if (pm === 0) { add('zeroWin', id, x); if (openBones) add('boneButNoWin_tagWasted', id, x, { tags: openBones.tags }); }
        if (pm > 0 && pm < 100) add('smallWin', id, x);
        if (pm === 145) add('subCent_1_45x', id, x); else if (pm % 10 === 5 && pm > 100 && pm < 400) add('subCent', id, x);
        if (pm >= 2000 && pm < 3000) add('bigWin20x', id, x, { mult: maxMult });
        if (pm >= 5000 && pm < 7500) add('bigWin50x', id, x, { mult: maxMult });
        if (pm >= 15000 && pm < 30000) add('bigWin150x', id, x, { mult: maxMult });
        if (pm >= 50000) add('bigWin500xPlus', id, x, { mult: maxMult });
        if (scat0 === 2) add('twoBonusNoTrigger', id, x);
        if (big250 && openWin) add('bone250Paid', id, x, { mult: maxMult });
        if (big250 && !openWin) add('bone250NotPaid', id, x);
        if (twoParts) add('twoMultipliersInOneSpin', id, x);
        if (five) add('fiveOfAKind', id, x);
        top('mostBonesInOneSpin', maxGrab, id, x, { bones: maxGrab });
      } else {
        add('trigger_' + kind, id, x);
        if (retr) add('retrigger_' + kind, id, x);
      }
    } else if (mode === 'bite') {
      if (pm >= 3000 && pm <= 5000) add('typical', id, x);
      if (pm < 500) add('low', id, x);
      if (pm >= 100000 && pm < CAP) add('big1000x', id, x, { mult: maxMult });
      if (big250) add('bone250', id, x, { mult: maxMult });
      if (fullReel) add('fullReelOfBones', id, x);
      if (pm % 10 === 5 && pm < 2000) add('subCent', id, x);
      top('mostBonesInOneSpin', maxGrab, id, x, { bones: maxGrab });
      top('lowestPayout', -pm, id, x);
    } else {
      const kk = mode === 'mystery' ? (ev[0].kind) : kind;
      const pre = mode === 'mystery' ? kk + '_' : '';
      if (mode === 'mystery') add('outcome_' + kk, id, x);
      if (kind) {
        const price = cost;
        if (pm >= 0.3 * price * 100 && pm <= 0.6 * price * 100) add(pre + 'typical', id, x);
        if (pm < 0.05 * price * 100) add(pre + 'low', id, x);
        if (pm >= 100000 && pm < CAP) add(pre + 'big1000x', id, x, { mult: maxMult });
        if (retr) add(pre + 'retrigger', id, x, { spins: end.spins });
        if (big250) add(pre + 'bone250', id, x);
        if (pureWild) add(pre + 'allWildWay', id, x);
        if (paw) add(pre + 'pawSwat', id, x);
        if (twoParts) add(pre + 'twoMultipliersInOneSpin', id, x);
        top(pre + 'longest', end.spins, id, x, { spins: end.spins });
        top(pre + 'mostBonesInOneSpin', maxGrab, id, x, { bones: maxGrab });
        top(pre + 'biggestTags', kind === 'leash' ? end.tags[0] * end.tags[1] * end.tags[2] : end.tags[0] + end.tags[1] + end.tags[2], id, x, { tags: end.tags });
        if (pm === 0) add(pre + 'zeroWin', id, x);
      }
    }
  }
  for (const [k, v] of Object.entries(best)) { const o = Object.assign({}, v); delete o.score; cat[k] = [o]; }
  out.modes[mode] = Object.fromEntries(Object.keys(cat).sort().map(k => [k, cat[k]]));
  console.log(mode.padEnd(8), Object.keys(cat).sort().map(k => k + ':' + cat[k].length).join(' '));
}
fs.writeFileSync(path.join(ROOT, 'math', 'ornek-turlar.json'), JSON.stringify(out, null, 1));
