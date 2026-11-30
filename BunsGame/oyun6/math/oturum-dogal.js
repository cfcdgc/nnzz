#!/usr/bin/env node
/* Session shape straight from engine.js while tuning (natural rounds, strata drawn with their natural shares; no tilt).
   A pool of natural base-game rounds is played once, sessions then draw from the pool.
   node math/oturum-dogal.js [pool 2000000] [sessions 20000] [key=value engine overrides ...]
   Prints: natural RTP and standard deviation of the pool, the balance curve of 1,000-spin sessions that start with 100 bets
   (median and quartiles after 100 / 250 / 500 / 1,000 spins, bust = balance below one bet) and the bust rates.            */
'use strict';
const E = require('../engine.js');
const a = process.argv.slice(2), POOL = +(a[0] || 2000000), SESS = +(a[1] || 20000);
for (const s of a.slice(2)) { const [k, v] = s.split('='); const path = k.split('.'); let o = E.T; for (let i = 0; i < path.length - 1; i++) o = o[path[i]]; o[path[path.length - 1]] = JSON.parse(v); }
E._reset();
let s = 24681357;
const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sh = E.strataShares('base'), S = E.strataFor('base'), next = S.map(x => x.from);
const pool = new Float32Array(POOL); let sum = 0, sq = 0, hit = 0;
for (let i = 0; i < POOL; i++) {
  let x = rnd(), k = 0; while (k < sh.length - 1 && x >= sh[k]) { x -= sh[k]; k++; }
  const p = E.playRound('base', next[k]++).payoutMultiplier / 100;
  pool[i] = p; sum += p; sq += p * p; if (p > 0) hit++;
}
const mean = sum / POOL;
function sessions(bank, limit, marks) {
  const at = marks.map(() => []), lens = []; let bust = marks.map(() => 0);
  for (let n = 0; n < SESS; n++) {
    let bal = bank, sp = 0, dead = false;
    for (let m = 0; m < marks.length; m++) {
      while (!dead && sp < marks[m]) { bal += pool[(rnd() * POOL) | 0] - 1; sp++; if (bal < 1) dead = true; }
      if (dead) bust[m]++; at[m].push(dead ? 0 : bal);
    }
    lens.push(sp);
  }
  const q = (arr, p) => { arr.sort((x, y) => x - y); return +arr[Math.min(arr.length - 1, Math.floor(p * arr.length))].toFixed(1); };
  lens.sort((x, y) => x - y);
  return { bankBets: bank, medianSpinsUntilBust: lens[lens.length >> 1], curve: Object.fromEntries(marks.map((m, i) => [m, { bust: +(bust[i] / SESS).toFixed(4), q25: q(at[i], .25), median: q(at[i], .5), q75: q(at[i], .75) }])) };
}
console.log(JSON.stringify({ pool: POOL, naturalRtpPct: +(mean * 100).toFixed(2), sd: +Math.sqrt(sq / POOL - mean * mean).toFixed(2), hitRate: +(hit / POOL).toFixed(4),
  bank100: sessions(100, 1000, [100, 250, 500, 1000]), bank200: sessions(200, 1000, [250, 500, 1000]) }));
