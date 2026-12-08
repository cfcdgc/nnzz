/* Tarantula Overture engine — AsteraWorks (AW44). The ONE source of the rules (game/engine.js is a byte copy).
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   The board is a giant spider web strung across an opera stage: 7 columns x 6 rows (c = 0 left, r = 0 top).
   SILK PATH (the paying rule): a symbol that shows in column 1 spins a silk path through every touching cell (up, down, left,
     right) that holds the same symbol or a WILD. The path pays by the furthest column it reaches: 4, 5, 6 or 7 (T.pay).
     One path per symbol (all its column-1 cells together); paths of different symbols are added.
     Opening Night only: the same rule is read a second time from column 7 to the left (paths pay both ways).
   Cells are drawn column by column: a cell copies its left neighbour's symbol (T.link.left) or the cell above it
     (T.link.up), otherwise it is drawn from T.weight. WILD (spider medallion) lands in columns 2-7 only, never on a COCOON.
   COCOON (S, bonus): at most one per column, pays nothing.
   DEW DROPS sit on the 30 inner crossings of the web (node i = 1..5 between rows i-1 and i, j = 1..6 between columns j-1
     and j). A drop JOINS a path when at least 2 of the 4 cells around its crossing belong to the path.
     Base game: the Queen plucks the web on some spins (T.drops.base: how many drops, values); the drops a winning path
       joins MULTIPLY that path's win (two drops x10 and x25 = x250). Drops on no winning path do nothing.
     Free spins: THE QUEEN'S DROP (one big multiplier in the middle of the arch, start value per act) never resets.
       Every drop a winning path joins is drunk into it first (its value is ADDED), then every path of the spin is paid
       x the Queen's Drop. Sticky acts keep uncollected drops on the web; growing acts add a drop's base value to it after
       every spin it stays uncollected.
   Free spins (3+ COCOON on a free spin: +5 spins, 30 at most):
     3 COCOON = DUET (also the act of Mystery's normal result): 10 spins, Queen's Drop x2, medium drops.
     4 COCOON = BLACK OPERA: 10 spins, Queen's Drop x5, drops stick and grow.
     5+ COCOON = OPENING NIGHT (hidden, never for sale): 12 spins, Queen's Drop x10, drops stick and grow, paths pay both
       ways. Opening Night always pays at least 300x bet: while its total is lower one more spin is played (after 200 such
       spins the difference would be added, written in the rules; it does not happen in the books).
   THREE ACTS (bought, 100x each, the player picks the act before the round): ARIA 15 spins from x1 with many small drops,
     DUET as above, FINALE 6 spins from x5 with few big sticky drops. Same price, different volatility; each is its own mode.
   ONE BITE (bought, 100x): ONE spin, no COCOON, the Queen plucks the whole web (T.drops.bite) and the spin always holds a
     winning path (spins without one are not dealt: no purchase pays 0).
   MYSTERY COCOON (bought, 300x): one spin whose COCOON count gives the result: 2 (nothing) / 3 Duet / 4 Black Opera /
     5 Opening Night, shares T.mystery. Columns 1 and 2 always show a COCOON; the result is decided by columns 3-7.
   Max win 25,000x: the round ends there. Every round is a natural round.

   Layered ids: id = layer * KATMAN_BOYU + n. katmanlar(mode) gives every layer its EXACT natural probability; math/run.js
   writes it into the lookup table. Layers: base/ante by COCOON count on the opening spin (0-2 / 3 / 4 / 5+), Mystery by
   its result; the bought modes have one layer. Events: math/OLAYLAR.md.                                              */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 2500000,                                     // 25,000x bet, in 1/100 of the bet
    weight: {                                            // a freshly drawn cell: 10 paying symbols (low to high)
      base: { L1: 150, L2: 140, L3: 130, L4: 120, L5: 110, H5: 80, H4: 70, H3: 60, H2: 50, H1: 40 },
      fs:   { L1: 150, L2: 140, L3: 130, L4: 120, L5: 110, H5: 80, H4: 70, H3: 60, H2: 50, H1: 40 },
      bite: { L1: 150, L2: 140, L3: 130, L4: 120, L5: 110, H5: 80, H4: 70, H3: 60, H2: 50, H1: 40 },
    },
    link: { base: { left: 0.3208, up: 0.12 }, fs: { left: 0.4884, up: 0.12 }, bite: { left: 0.51, up: 0.12 }, aria: { left: 0.4407, up: 0.12 },
            duet: { left: 0.4884, up: 0.12 }, finale: { left: 0.4286, up: 0.12 }, black: { left: 0.4413, up: 0.12 }, hidden: { left: 0.4789, up: 0.12 } },
    // path pays for reaching column 4, 5, 6, 7; 1/100 of the base bet
    pay: {
      L1: [10, 25, 60, 200], L2: [10, 25, 60, 200], L3: [15, 30, 75, 250], L4: [15, 30, 75, 250], L5: [20, 40, 100, 300],
      H5: [25, 50, 125, 400], H4: [30, 60, 150, 600], H3: [40, 80, 200, 800], H2: [50, 100, 250, 1200], H1: [75, 150, 400, 2500],
    },
    // wilds per spin (relative weights of 0, 1, 2, ...)
    wilds: { base: [100, 30, 6], fs: [100, 40, 10], bite: [0, 30, 40, 30], hidden: [60, 50, 20] },
    // dew drops: how many land on a spin (relative weights of 0, 1, 2, ...), their values and value weights
    drops: {
      base:   { n: [880, 70, 35, 15],         v: [2, 3, 5, 10, 25, 50, 100], w: [40, 25, 18, 10, 4.5, 1.8, 0.7] },
      bite:   { n: [0, 0, 0, 0, 0, 20, 40, 40], v: [2, 3, 5, 10, 25, 100, 250, 1000], w: [40, 30, 15, 9, 4, 1.5, 0.3, 0.15] },
      aria:   { n: [30, 40, 25, 10],          v: [1, 2, 3, 5, 25, 100, 1000],        w: [45, 30, 17, 8, 0.4, 0.08, 0.004] },
      duet:   { n: [55, 35, 15],              v: [2, 3, 5, 10, 50, 250, 1000],       w: [40, 30, 20, 10, 0.4, 0.06, 0.01] },
      finale: { n: [70, 25, 6],               v: [5, 10, 25, 50, 250, 1000],         w: [50, 30, 15, 5, 1.0, 0.15] },
      black:  { n: [60, 32, 10],              v: [2, 3, 5, 10, 25, 100, 1000],       w: [35, 30, 20, 11, 4, 0.3, 0.004] },
      hidden: { n: [40, 40, 15],              v: [3, 5, 10, 25],          w: [40, 30, 20, 10] },
    },
    // how often 0..7 columns show a COCOON on an opening spin (relative weights); fs = every free spin
    bonusN: {
      base: [1000000, 330000, 46000, 4700, 175, 17, 1, 0.05],
      ante: [1000000, 430000, 112000, 32300, 1188, 87, 5.8, 0.29],
      fs:   [8000, 2300, 320, 75, 3, 0, 0, 0],
    },
    fs: {
      aria:   { spins: 15, start: 1,  sticky: false, grow: false, both: false },
      duet:   { spins: 10, start: 2,  sticky: false, grow: false, both: false },
      finale: { spins: 6,  start: 5,  sticky: true,  grow: false, both: false },
      black:  { spins: 10, start: 5,  sticky: true,  grow: true,  both: false },
      hidden: { spins: 12, start: 10, sticky: true,  grow: true,  both: true, floor: 30000, floorSpins: 200 },
    },
    biteQueen: 20,                                       // One Bite: the Queen's Drop starts at x20
    maxDrops: 12,                                        // drops on the web at most (sticky acts)
    retrigger: 5, maxSpins: 30,
    mystery: { kinds: ['none', 'duet', 'black', 'hidden'], p: [0.25, 0.33, 0.34, 0.08] },
    cost: { base: 1, ante: 3, bite: 100, aria: 100, duet: 100, finale: 100, black: 300, mystery: 300 },
  };

  // ---------------- configuration ----------------
  const COLS = 7, ROWS = 6, N = COLS * ROWS, NI = ROWS - 1, NJ = COLS - 1;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];   // lowest to highest
  const WILD = 10, BONUS = 11, EMPTY = -1;
  const ID = REG.concat(['W', 'S']);
  const SYMBOLS = ID.slice();
  const MODES = {
    base:    { cost: T.cost.base,    label: 'Base game' },
    ante:    { cost: T.cost.ante,    label: 'Silk Thread' },
    bite:    { cost: T.cost.bite,    label: 'One Bite' },
    aria:    { cost: T.cost.aria,    label: 'Aria' },
    duet:    { cost: T.cost.duet,    label: 'Duet' },
    finale:  { cost: T.cost.finale,  label: 'Finale' },
    black:   { cost: T.cost.black,   label: 'Black Opera' },
    mystery: { cost: T.cost.mystery, label: 'Mystery Cocoon' },
  };
  const KINDS = { aria: 'Aria', duet: 'Duet', finale: 'Finale', black: 'Black Opera', hidden: 'Opening Night' };
  const ACTS = ['aria', 'duet', 'finale'];
  const MODE_SALT = { base: 4401, ante: 4409, bite: 4421, aria: 4423, duet: 4441, finale: 4447, black: 4451, mystery: 4457 };
  const WINCAP = T.wincap;
  const KATMAN_BOYU = 10000000;
  const kindFor = n => (n >= 5 ? 'hidden' : n === 4 ? 'black' : n === 3 ? 'duet' : null);
  const BONUS_OF = { duet: 3, black: 4, hidden: 5 };
  const isSpin = mode => mode === 'base' || mode === 'ante';

  // ---------------- deterministic random numbers ----------------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seedFor(mode, id) {
    let h = (Math.imul(id >>> 0, 2654435761) ^ Math.imul(MODE_SALT[mode], 40503) ^ Math.imul(Math.floor(id / 4294967296), 97)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }

  // ---------------- tables ----------------
  let TAB = {};
  const norm = w => { let s = 0; for (const x of w) s += x; return w.map(x => x / s); };
  const bonusTable = key => TAB['b:' + key] || (TAB['b:' + key] = norm(T.bonusN[key]));
  function pool(phase) {
    const id = 'p:' + phase; if (TAB[id]) return TAB[id];
    const W = T.weight[phase], cum = []; let tot = 0;
    for (let i = 0; i < REG.length; i++) { tot += W[REG[i]]; cum.push(tot); }
    return (TAB[id] = { cum, tot });
  }
  function dropTab(key) {
    const id = 'd:' + key; if (TAB[id]) return TAB[id];
    return (TAB[id] = { n: norm(T.drops[key].n), v: T.drops[key].v, w: norm(T.drops[key].w) });
  }
  const wildTab = key => TAB['w:' + key] || (TAB['w:' + key] = norm(T.wilds[key]));

  // ---------------- layers ----------------
  const PAT = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (PAT[mode]) return PAT[mode];
    let list;
    if (isSpin(mode)) {
      const p = bonusTable(mode);
      list = [
        { ad: 'none',   kind: null,     lo: 0, hi: 2, olasilik: p[0] + p[1] + p[2] },
        { ad: 'duet',   kind: 'duet',   lo: 3, hi: 3, olasilik: p[3] },
        { ad: 'black',  kind: 'black',  lo: 4, hi: 4, olasilik: p[4] },
        { ad: 'hidden', kind: 'hidden', lo: 5, hi: 7, olasilik: p[5] + p[6] + p[7] },
      ];
    } else if (mode === 'mystery') {
      list = T.mystery.kinds.map((k, i) => ({ ad: k, kind: k === 'none' ? null : k, olasilik: T.mystery.p[i] }));
    } else {
      list = [{ ad: mode, kind: mode === 'bite' ? null : mode, olasilik: 1 }];
    }
    list.forEach((k, i) => { k.taban = i * KATMAN_BOYU; });
    return (PAT[mode] = list);
  }
  function katmanOf(mode, id) {
    const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode)[k];
    if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode);
    return L;
  }

  // ---------------- draws ----------------
  function pickIdx(rng, p) { let x = rng(); for (let i = 0; i < p.length; i++) { x -= p[i]; if (x < 0) return i; } return p.length - 1; }
  function pickSym(rng, P) { const x = rng() * P.tot; for (let i = 0; i < REG.length; i++) if (x < P.cum[i]) return i; return REG.length - 1; }
  function drawBonus(rng, key, lo, hi) {
    if (lo === hi) return lo;
    const p = bonusTable(key); let tot = 0;
    for (let n = lo; n <= hi; n++) tot += p[n];
    let x = rng() * tot, last = lo;
    for (let n = lo; n <= hi; n++) if (p[n] > 0) { last = n; x -= p[n]; if (x < 0) return n; }
    return last;
  }
  function pickCols(rng, k, a) {
    a = a.slice(); k = Math.min(k, a.length);
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k).sort((x, y) => x - y);
  }

  // ---------------- silk paths ----------------
  // cells of the path of symbol s grown from column `start` (0 or COLS-1); b[c * ROWS + r]
  const QUEUE = new Int16Array(N), SEEN = new Uint8Array(N);
  function pathOf(b, s, start) {
    SEEN.fill(0); let qh = 0, qt = 0;
    for (let r = 0; r < ROWS; r++) { const i = start * ROWS + r; if (b[i] === s) { SEEN[i] = 1; QUEUE[qt++] = i; } }
    if (!qt) return null;
    while (qh < qt) {
      const i = QUEUE[qh++], c = (i / ROWS) | 0, r = i % ROWS;
      const nb = [r > 0 ? i - 1 : -1, r < ROWS - 1 ? i + 1 : -1, c > 0 ? i - ROWS : -1, c < COLS - 1 ? i + ROWS : -1];
      for (const k of nb) if (k >= 0 && !SEEN[k] && (b[k] === s || b[k] === WILD)) { SEEN[k] = 1; QUEUE[qt++] = k; }
    }
    const cells = QUEUE.slice(0, qt);
    let lo = COLS, hi = -1; for (const i of cells) { const c = (i / ROWS) | 0; if (c < lo) lo = c; if (c > hi) hi = c; }
    const reach = start === 0 ? hi + 1 : COLS - lo;
    return { cells, reach };
  }
  // all winning paths of board b; both = read from the right too
  function evaluate(b, both) {
    const out = [];
    for (const start of both ? [0, COLS - 1] : [0]) {
      for (let s = 0; s < REG.length; s++) {
        const p = pathOf(b, s, start);
        if (!p || p.reach < 4) continue;
        out.push({ s, from: start === 0 ? 'L' : 'R', reach: p.reach, cells: Array.from(p.cells).sort((x, y) => x - y), pay: T.pay[REG[s]][p.reach - 4] });
      }
    }
    return out;
  }
  // a drop on node (i, j) joins a path when 2+ of its 4 cells are on the path
  function joins(set, i, j) {
    let n = 0;
    if (set.has((j - 1) * ROWS + i - 1)) n++; if (set.has(j * ROWS + i - 1)) n++;
    if (set.has((j - 1) * ROWS + i)) n++; if (set.has(j * ROWS + i)) n++;
    return n >= 2;
  }
  const cellList = cells => cells.map(i => [(i / ROWS) | 0, i % ROWS]);
  const boardIds = b => { const out = []; for (let c = 0; c < COLS; c++) { let col = []; for (let r = 0; r < ROWS; r++) col.push(ID[b[c * ROWS + r]]); out.push(col); } return out; };

  // ---------------- one spin ----------------
  // S: { phase, linkKey, wildKey, dropKey, nBonus, firstTwo, sure, before, gameType, both }
  // ctx: { rng, b, fs (null in the base game) { M, sticky: [{ i, j, v, base }] | null, grow } }
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, b = ctx.b, P = pool(S.phase), LK = T.link[S.linkKey], WT = wildTab(S.wildKey), DT = dropTab(S.dropKey), F = ctx.fs;
    let bonus, wilds, drops, fresh, wins, redraws = 0;
    for (;;) {
      b.fill(EMPTY); bonus = []; wilds = [];
      const bcols = S.firstTwo ? [0, 1].concat(pickCols(rng, S.nBonus - 2, [2, 3, 4, 5, 6])) : pickCols(rng, S.nBonus || 0, [0, 1, 2, 3, 4, 5, 6]);
      for (const c of bcols) { const r = Math.floor(rng() * ROWS); b[c * ROWS + r] = BONUS; bonus.push([c, r]); }
      const nw = pickIdx(rng, WT);
      for (let k = 0; k < nw; k++) {
        const free = []; for (let i = ROWS; i < N; i++) if (b[i] === EMPTY) free.push(i);
        const i = free[Math.floor(rng() * free.length)]; b[i] = WILD; wilds.push([(i / ROWS) | 0, i % ROWS]);
      }
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
        const i = c * ROWS + r; if (b[i] !== EMPTY) continue;
        const x = rng(), L = c > 0 ? b[i - ROWS] : EMPTY, U = r > 0 ? b[i - 1] : EMPTY;
        if (L >= 0 && L < WILD && x < LK.left) b[i] = L;
        else if (U >= 0 && U < WILD && x < LK.left + LK.up) b[i] = U;
        else b[i] = pickSym(rng, P);
      }
      // dew drops: the ones that stay (sticky acts) first, then the new ones on free crossings
      drops = F && F.sticky ? F.sticky.map(d => ({ i: d.i, j: d.j, v: d.v, base: d.base, old: true })) : [];
      fresh = [];
      const nd = Math.min(pickIdx(rng, DT.n), Math.max(0, T.maxDrops - drops.length));
      for (let k = 0; k < nd; k++) {
        const free = []; for (let i = 1; i <= NI; i++) for (let j = 1; j <= NJ; j++) if (!drops.some(d => d.i === i && d.j === j)) free.push([i, j]);
        const [i, j] = free[Math.floor(rng() * free.length)], v = DT.v[pickIdx(rng, DT.w)];
        const d = { i, j, v, base: v, old: false }; drops.push(d); fresh.push(d);
      }
      wins = evaluate(b, S.both);
      if (!S.sure || wins.length) break;
      redraws++;
    }
    if (ev) ev.push({ type: 'reveal', gameType: S.gameType, board: boardIds(b), bonus: bonus.slice(), wilds: wilds.slice(),
      drops: drops.map(d => ({ i: d.i, j: d.j, v: d.v, new: !d.old })), pluck: !F && fresh.length > 0, queen: F ? F.M : null });
    // paths, the drops they join
    const taken = new Set(); let sum = 0;
    const paths = [];
    for (const w of wins) {
      const set = new Set(w.cells), joined = [];
      for (const d of drops) if (joins(set, d.i, d.j)) joined.push(d);
      let mult = 1;
      if (!F) for (const d of joined) mult *= d.v;
      for (const d of joined) taken.add(d);
      const win = w.pay * mult; sum += win;
      paths.push({ sym: REG[w.s], from: w.from, reach: w.reach, cells: cellList(w.cells), pay: w.pay, drops: joined.map(d => [d.i, d.j, d.v]), mult, win });
      if (ctx.stat && mult > ctx.stat.maxMult) ctx.stat.maxMult = mult;
    }
    let spinWin = sum, from = F ? F.M : 1;
    if (F && wins.length) {
      let add = 0; for (const d of taken) add += d.v;
      F.M += add; spinWin = sum * F.M;
    }
    let capped = false, paid = spinWin;
    if (S.before + spinWin >= WINCAP) { capped = true; paid = WINCAP - S.before; }
    if (ev && wins.length) {
      ev.push({ type: 'paths', paths, sum });
      if (F) ev.push({ type: 'collect', drops: drops.filter(d => taken.has(d)).map(d => [d.i, d.j, d.v]), from, queen: F.M });
      ev.push({ type: 'spinWin', sum, queen: F ? F.M : 1, win: spinWin, paid });
    }
    if (ctx.stat) {
      ctx.stat.redraws += redraws;
      if (!F && fresh.length) ctx.stat.pluck = 1;
      if (spinWin > ctx.stat.bestSpin) ctx.stat.bestSpin = spinWin;
    }
    // sticky acts: uncollected drops stay; growing acts swell them by their base value
    if (F && F.sticky) {
      F.sticky = drops.filter(d => !taken.has(d)).map(d => ({ i: d.i, j: d.j, v: d.v, base: d.base }));
      if (F.grow && F.sticky.length && !capped) {
        for (const d of F.sticky) d.v += d.base;
        if (ev) ev.push({ type: 'grow', drops: F.sticky.map(d => [d.i, d.j, d.v]) });
      }
    }
    return { win: paid, capped, bonus: bonus.length, bonusCells: bonus, paths: wins.length };
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, bonusCells, total) {
    const K = T.fs[kind];
    ctx.fs = { M: K.start, sticky: K.sticky ? [] : null, grow: K.grow };
    if (ev) ev.push({ type: 'fsTrigger', kind, name: KINDS[kind], spins: K.spins, bonus: bonusCells, queen: K.start, sticky: K.sticky, grow: K.grow, both: K.both });
    let left = K.spins, n = 0, fsWin = 0, capped = false, extra = 0;
    for (;;) {
      if (left <= 0) {
        if (!K.floor || fsWin >= K.floor) break;
        if (extra >= K.floorSpins) {
          if (ev) ev.push({ type: 'floorTopUp', add: K.floor - fsWin, total: K.floor });
          fsWin = K.floor; break;
        }
        extra++; left = 1;
        if (ev) ev.push({ type: 'overtime', total: fsWin, floor: K.floor, extra });
      }
      left--; n++;
      if (ev) ev.push({ type: 'fsSpin', n, left, queen: ctx.fs.M });
      const nb = drawBonus(ctx.rng, 'fs', 0, COLS);
      const r = playSpin(ctx, ev, { phase: 'fs', linkKey: T.link[kind] ? kind : 'fs', wildKey: T.wilds[kind] ? kind : 'fs', dropKey: kind, nBonus: nb, before: total.v + fsWin, gameType: 'freegame', both: K.both });
      fsWin += r.win;
      if (r.capped) { capped = true; break; }
      if (r.bonus >= 3) {
        const add = Math.max(0, Math.min(T.retrigger, T.maxSpins - n - left));
        left += add;
        if (ev) ev.push({ type: 'retrigger', add, left });
        if (ctx.stat) ctx.stat.retriggers++;
      }
    }
    if (capped) { total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); }
    if (ev) ev.push({ type: 'fsEnd', kind, spins: n, extra, win: fsWin, queen: ctx.fs.M });
    if (ctx.stat) { ctx.stat.kind = kind; ctx.stat.fsWin = fsWin; ctx.stat.spins = n; ctx.stat.extra = extra; ctx.stat.endQueen = ctx.fs.M; }
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  // lite = true: the same draws without events (payout and statistics only)
  function playRound(mode, id, lite) {
    const L = katmanOf(mode, id), rng = mulberry32(seedFor(mode, id));
    const ctx = { rng, b: new Int8Array(N), fs: null,
      stat: lite ? { kind: null, fsWin: 0, spins: 0, extra: 0, redraws: 0, retriggers: 0, maxMult: 1, endQueen: 0, baseWin: 0, bestSpin: 0, pluck: 0 } : null };
    const ev = lite ? null : [], total = { v: 0, capped: false };
    const capNow = () => { total.v = WINCAP; total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); };
    if (mode === 'bite') {
      ctx.fs = { M: T.biteQueen, sticky: null, grow: false };       // One Bite: the Queen's Drop for this one spin
      const r = playSpin(ctx, ev, { phase: 'bite', linkKey: 'bite', wildKey: 'bite', dropKey: 'bite', nBonus: 0, sure: true, before: 0, gameType: 'basegame' });
      total.v = r.win; if (r.capped) capNow();
    } else if (ACTS.includes(mode) || mode === 'black') {
      const kind = mode, nBonus = mode === 'black' ? 4 : 3;
      const r = playSpin(ctx, ev, { phase: 'base', linkKey: 'base', wildKey: 'base', dropKey: 'base', nBonus, before: 0, gameType: 'basegame' });
      total.v = r.win; if (ctx.stat) ctx.stat.baseWin = r.win;
      if (r.capped) capNow(); else playFree(ctx, ev, kind, r.bonusCells, total);
    } else {
      let nBonus, kind;
      if (isSpin(mode)) { nBonus = drawBonus(rng, mode, L.lo, L.hi); kind = L.kind; }
      else { kind = L.kind; nBonus = kind ? BONUS_OF[kind] : 2; if (ev) ev.push({ type: 'mystery', kind: L.ad, index: T.mystery.kinds.indexOf(L.ad), shares: T.mystery.p.slice() }); }
      const r = playSpin(ctx, ev, { phase: 'base', linkKey: 'base', wildKey: 'base', dropKey: 'base', nBonus, firstTwo: mode === 'mystery', before: 0, gameType: 'basegame' });
      total.v = r.win; if (ctx.stat) ctx.stat.baseWin = r.win;
      if (r.capped) capNow();
      else if (kind) playFree(ctx, ev, kind, r.bonusCells, total);
    }
    const pm = Math.min(WINCAP, total.v);
    if (lite) return { id, payoutMultiplier: pm, stat: ctx.stat };
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  const _reset = () => { TAB = {}; for (const k of Object.keys(PAT)) delete PAT[k]; for (const m in MODES) MODES[m].cost = T.cost[m]; };
  const API = { T, COLS, ROWS, REG, ID, SYMBOLS, MODES, KINDS, ACTS, WINCAP, KATMAN_BOYU, BONUS_OF,
    katmanlar, katmanOf, kindFor, evaluate, joins, playRound, isSpin, _reset };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
