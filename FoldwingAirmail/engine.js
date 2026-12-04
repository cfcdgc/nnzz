/* Foldwing Airmail engine (AsteraWorks, Burst game, verb FLY) - the ONE source of the rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; every amount is in 1/100 of the base bet (150 = x1.5).
   Layered ids and the publish pipeline follow AsteraBurst/Moonskip (verified pipeline); the rules are new.

   Rules
     A night post office. On the right stands a brass PIGEONHOLE WALL: 5 rows x 6 cubbies, every cubby stamped with its
     value (x the base bet) on a brass label drum. The values depend on the fold the player picks (the drums turn):
       DART   x0.2 ... x25 (bottom row to the gold top row)      GLIDER x0.2 ... x150      STUNT x0.2 ... x500
     Above the wall the SKYLIGHT is always open.
     The player folds every letter into a paper plane and FLIES it at the wall. A letter ends in one of three ways:
       LAND      it slides into a cubby: the cubby's stamped value is won.
       MISS      it falls to the floor, drops into the wastebasket or bounces off a cubby frame: nothing is won.
       AIR MAIL  it flies out through the skylight and a pigeon brings back a parcel stamped x1,000, x2,000, x5,000 or x10,000.
     The FOLD is the player's choice (each costs one base bet per letter, same RTP): DART flies flat at a modest card and
     lands most often; GLIDER climbs at a bigger card; STUNT loops at the biggest card: it misses most often but its
     cubbies pay the most and it finds the skylight far more often.
     LETTERS 1, 3 or 5 (cost = letters x base bet): every letter is a separate flight; the round pays the sum.
     EXPRESS POST (bought, 90x): five letters are thrown at once as one bundle; none can miss and at least one lands in the
     top two rows or better.
     The fan gust, the chandelier graze, the loop and the wobble between two cubbies only change the flight on screen.
     Max win 10,000x the base bet; reaching it ends the round (letters still in the air are not played).

   Layered ids: id = layer * KATMAN_BOYU + n. Layer = the best letter of the round (0 every letter missed, 1 best is the
     bottom row ... 5 gold row, 6 Air Mail x1,000-x5,000, 7 Air Mail x10,000). Each layer enters the table with its EXACT
     natural probability; a round of a layer is an ordinary round drawn from the same rules, given that layer. Nothing is boosted.

   Events (contract: math/OLAYLAR.md)
     { type:'fly', fold, letters, express }                            the throw (express: all letters leave at once)
     { type:'letter', i, fold, sinif, end, r, c, deger, near, where, gust, graze, loop, total }
        end = 'land' | 'miss' | 'airmail'; r,c = cubby (land) or the cubby the letter was heading for (miss);
        near = [r,c] the neighbour cubby it wobbles past (land) or null; where = 'floor'|'basket'|'frame' (miss) or null;
        deger = value won by this letter; total = round total after this letter (capped)
     { type:'wincap', win }                                            max win reached (the round ends)
     { type:'finalWin', win }                                                                                            */
(function (root) {
  'use strict';

  // ---------------- the wall (row 0 = top), one rate card per fold. Values in 1/100 of the base bet, left to right ----------------
  // Choosing a fold turns the brass label drums of the wall: the same 5 x 6 cubbies show that fold's stamped values.
  const x100 = rows => rows.map(r => r.map(v => Math.round(v * 100)));
  const WALLS = {
    dart:   x100([[10, 25, 6, 15, 8, 12], [3, 5, 2.5, 4, 2, 3.5], [1.5, 2, 1.2, 1.8, 1.4, 1.6], [0.8, 1, 0.6, 1.2, 0.7, 0.9], [0.3, 0.5, 0.2, 0.4, 0.2, 0.3]]),
    glider: x100([[50, 150, 40, 100, 60, 80], [8, 20, 6, 12, 7, 10], [2.5, 4, 2, 3, 2.2, 5], [1.2, 1.6, 1, 1.4, 1.1, 1.5], [0.3, 0.6, 0.2, 0.5, 0.4, 0.4]]),
    stunt:  x100([[200, 500, 150, 400, 250, 300], [25, 80, 20, 50, 30, 40], [5, 12, 4, 8, 6, 10], [1.5, 3, 1.2, 2.5, 2, 1.8], [0.2, 0.5, 0.3, 0.4, 0.2, 0.6]]),
  };
  WALLS.express = WALLS.stunt;                       // Express Post flies at the stunt card
  const wallOf = fold => WALLS[fold];
  const ROWS = 5, COLS = 6;
  // chance of each cubby inside its row, by the cubby's rank in the row (smallest value first)
  const RANK_W = { hi: [30, 24, 18, 13, 9, 6], lo: [20, 19, 18, 16, 14, 13] };
  const AIR = { v: [100000, 200000, 500000], p: [0.6, 0.3, 0.1] };   // Air Mail parcels below the max
  const WINCAP = 1000000;                                            // 10,000x
  const KATMAN_BOYU = 10000000;

  // classes = layers: 0 miss, 1 row 4, 2 row 3, 3 row 2, 4 row 1, 5 row 0 (gold), 6 Air Mail, 7 Air Mail x10,000
  const SINIF = ['miss', 'low', 'mid', 'high', 'top', 'gold', 'air', 'airmax'];
  const ROW_OF = { 1: 4, 2: 3, 3: 2, 4: 1, 5: 0 };
  // per fold: chance of each class for one letter (miss = the rest)
  const FOLD = {
    dart:    { low: 0.220, mid: 0.2803, high: 0.260, top: 0.060, gold: 0.0090, air: 1 / 90000,  airmax: 1 / 3000000 },
    glider:  { low: 0.150, mid: 0.3295, high: 0.080, top: 0.016, gold: 0.0015, air: 1 / 40000,  airmax: 1 / 2500000 },
    stunt:   { low: 0.245, mid: 0.0663, high: 0.035, top: 0.006, gold: 0.00105, air: 1 / 20000, airmax: 1 / 2000000 },
    express: { low: 0.250, mid: 0.300, high: 0.300, top: 0.100, gold: 0.0115, air: 1 / 2500, airmax: 1 / 80000, rest: 'mid' },
  };
  // cosmetic chances per fold (they never change a result)
  const LOOK = {
    dart:    { gust: 0.20, graze: 0.12, loop: 0.00 },
    glider:  { gust: 0.45, graze: 0.20, loop: 0.00 },
    stunt:   { gust: 0.30, graze: 0.30, loop: 0.85 },
    express: { gust: 0.30, graze: 0.10, loop: 0.20 },
  };
  const MISS_WHERE = { v: ['floor', 'basket', 'frame'], p: [0.35, 0.30, 0.35] };

  const MODES = {};
  for (const f of ['dart', 'glider', 'stunt']) for (const n of [1, 3, 5]) {
    const name = n === 1 ? f : f + n;
    MODES[name] = { cost: n, label: f[0].toUpperCase() + f.slice(1) + (n > 1 ? ' x' + n : ''), fold: f, letters: n };
  }
  MODES.express = { cost: 90, label: 'Express Post', fold: 'express', letters: 5, express: true, ozel: true, enAz: 4 };

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'foldwing:' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickIdx = (rnd, p) => { let s = 0; for (const x of p) s += x; let x = rnd() * s, i = 0; while (i < p.length - 1 && (x >= p[i] || p[i] === 0)) { x -= p[i]; i++; } return i; };

  // ---------------- one-letter class distribution ----------------
  function sinifP(fold) {
    const F = FOLD[fold], p = SINIF.map(k => (k === 'miss' ? 0 : F[k]));
    const left = Math.max(0, 1 - p.reduce((a, b) => a + b, 0));
    if (F.rest) p[SINIF.indexOf(F.rest)] += left; else p[0] = left;   // Express Post never misses
    return p;
  }
  // cubbies of a row with their chance inside the row
  const ROWP = {};
  function rowPick(fold, r) {
    const key = fold + r; if (ROWP[key]) return ROWP[key];
    const W = wallOf(fold), order = W[r].map((v, c) => c).sort((a, b) => W[r][a] - W[r][b] || a - b);
    const w = r >= 3 ? RANK_W.lo : RANK_W.hi, p = new Array(COLS).fill(0);
    order.forEach((c, k) => { p[c] = w[k]; });
    return (ROWP[key] = p);
  }

  // ---------------- layers ----------------
  // the round's best class = the layer. P(max <= k) = F(k)^n; Express Post is conditioned on max >= 'top'.
  const LAYERS = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (LAYERS[mode]) return LAYERS[mode];
    const M = MODES[mode], p = sinifP(M.fold), n = M.letters, cum = [];
    let s = 0; for (const x of p) { s += x; cum.push(s); }
    const raw = p.map((_, k) => Math.pow(cum[k], n) - (k ? Math.pow(cum[k - 1], n) : 0));
    const lo = M.enAz || 0, keep = raw.map((x, k) => (k >= lo ? x : 0)), tot = keep.reduce((a, b) => a + b, 0);
    const list = SINIF.map((ad, k) => ({ ad, tier: k, olasilik: keep[k] / tot })).filter(L => L.olasilik > 0);
    list.forEach(L => { L.taban = L.tier * KATMAN_BOYU; });
    return (LAYERS[mode] = list);
  }
  const katmanOf = (mode, id) => { const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode).find(x => x.tier === k); if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode); return L; };

  // draw the classes of n letters given that the best one is exactly `top` (sequential, exact)
  function drawClasses(rnd, p, n, top) {
    const F = p.slice(0, top + 1).reduce((a, b) => a + b, 0), Fm = F - p[top], out = [];
    let have = false;
    for (let i = 0; i < n; i++) {
      const r = n - i - 1;                                   // letters after this one
      if (have) { out.push(pickIdx(rnd, p.slice(0, top + 1))); continue; }
      const den = Math.pow(F, r + 1) - Math.pow(Fm, r + 1);
      const pTop = p[top] * Math.pow(F, r) / den;
      if (rnd() < pTop) { out.push(top); have = true; }
      else out.push(pickIdx(rnd, p.slice(0, top)));
    }
    return out;
  }

  // neighbours of a cubby on the wall
  const neighbours = (r, c) => [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && a < ROWS && b >= 0 && b < COLS);

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const Lay = katmanOf(mode, id), M = MODES[mode], rnd = prng(seedOf(mode, id)), events = [], look = LOOK[M.fold];
    const p = sinifP(M.fold), classes = drawClasses(rnd, p, M.letters, Lay.tier);
    let x = 0, capped = false;
    events.push({ type: 'fly', fold: M.fold, letters: M.letters, express: !!M.express });
    for (let i = 0; i < classes.length; i++) {
      const k = classes[i];
      const e = { type: 'letter', i, fold: M.fold, sinif: SINIF[k], end: 'land', r: -1, c: -1, deger: 0, near: null, where: null,
        gust: rnd() < look.gust ? (rnd() < 0.5 ? -1 : 1) : 0, graze: rnd() < look.graze, loop: rnd() < look.loop, total: 0 };
      if (k === 0) {                                          // miss: the cubby it was heading for, then how it fell
        // the cubby a missed letter heads for follows the fold's own landing odds (a miss aims at the gold row exactly as often
        // as letters land there), never a uniform pick that would show the top rows far more often than they pay
        e.end = 'miss'; e.where = MISS_WHERE.v[pickIdx(rnd, MISS_WHERE.p)];
        const kk = 1 + pickIdx(rnd, p.slice(1, 6)); e.r = ROW_OF[kk]; e.c = pickIdx(rnd, rowPick(M.fold, e.r));
      } else if (k >= 6) {
        e.end = 'airmail'; e.deger = k === 7 ? WINCAP : AIR.v[pickIdx(rnd, AIR.p)];
      } else {
        // the neighbour it wobbles past is drawn evenly (no steering toward bigger values: no artificial near miss)
        const r = ROW_OF[k], c = pickIdx(rnd, rowPick(M.fold, r)), nb = neighbours(r, c), nn = nb[Math.floor(rnd() * nb.length)];
        e.r = r; e.c = c; e.deger = wallOf(M.fold)[r][c]; e.near = nn;
      }
      x += e.deger; e.total = Math.min(x, WINCAP);
      events.push(e);
      if (x >= WINCAP) { x = WINCAP; capped = true; events.push({ type: 'wincap', win: WINCAP }); break; }   // the round ends at the max win
    }
    events.push({ type: 'finalWin', win: x });
    return { id, payoutMultiplier: x, events };
  }

  // exact one-letter mean (x base bet) and its square, from the tables (for the rules page and the tuning notes)
  function letterMoments(fold) {
    const p = sinifP(fold); let m = 0, m2 = 0;
    for (let k = 1; k <= 5; k++) { const r = ROW_OF[k], w = rowPick(fold, r), s = w.reduce((a, b) => a + b, 0); w.forEach((q, c) => { const v = wallOf(fold)[r][c] / 100; m += p[k] * q / s * v; m2 += p[k] * q / s * v * v; }); }
    AIR.v.forEach((v, j) => { m += p[6] * AIR.p[j] * v / 100; m2 += p[6] * AIR.p[j] * (v / 100) ** 2; });
    m += p[7] * WINCAP / 100; m2 += p[7] * (WINCAP / 100) ** 2;
    return { mean: m, std: Math.sqrt(m2 - m * m), miss: p[0] };
  }

  const API = { WALLS, wallOf, ROWS, COLS, RANK_W, AIR, SINIF, ROW_OF, FOLD, LOOK, MISS_WHERE, MODES, WINCAP, KATMAN_BOYU,
    katmanlar, katmanOf, sinifP, rowPick, neighbours, playRound, letterMoments };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
