/* Ogre Tenderizer engine — AsteraWorks (AW37). The ONE source of the rules (game/engine.js is a byte copy).
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   The board is the ogre's meat rail: 6 reels (six hanging chains) x 5 rows, 30 fixed lines (Ogre's Banquet: 6 x 6, 40 lines).
   A line pays 3, 4, 5 or 6 of a kind from the leftmost reel (T.pay). Every cell is drawn on its own (T.weight).
   CLEAVER (W, wild): at the start of every spin the ogre chops cleavers into cells of reels 2-6 (T.cleavers: 0-3 in the
     base game). A cleaver is a Wild for every paying symbol and carries x2, x3, x5 or x10; the cleavers on one line MULTIPLY.
   BONUS (S, brass scale weight): at most one per reel, never under a cleaver; pays nothing.
   WEIGH-IN (free spins only): PRIME CUTS land on cells of the rail (an overlay on the symbol, never on a BONUS or a cleaver).
     Before the spin's lines are paid the ogre throws every prime cut onto the brass scale: weight +1 each. At weight
     4 / 9 / 15 / 22 / 30 the scale reaches the next level: Light x2 · Heavy x3 · Monster x5 · Banquet x10 · Feast x25.
     Every level: +3 free spins (40 free spins at most), the spin's line total is multiplied by the level, and the lowest
     letter still on the rail leaves it for the rest of the bonus (Light: 10 · Heavy: J · Monster: Q · Banquet: K; Feast
     removes none). The level never goes down.
     Base game: no scale, no prime cuts (the round is one book; nothing is carried between rounds).
   Free spins (3+ BONUS on a free spin: +5 spins; 40 free spins at most; Ogre's Banquet floor spins come on top):
     3 BONUS  = Market Day:      10 free spins, the scale starts at Scraps x1.
     4 BONUS  = Butcher's Dozen: 13 free spins, the scale starts at Heavy x3 (weight 9; 10 and J already off the rail); every
                                 cleaver stays where it struck (sticky, with its value) until the bonus ends; 4 cleavers at most.
     5+ BONUS = Ogre's Banquet (hidden, never for sale): the rail drops a sixth row: 6 x 6, 40 lines, 15 free spins, the scale
                starts at Banquet x10 (weight 22; 10, J, Q, K off the rail), Feast x25 at weight 30; cleavers up to x25.
                Ogre's Banquet always pays at least 300x bet: while its free spins total less, one more free spin is played
                (after 200 such spins the difference would be added, written in the rules; it never happens in the books).
   One Chop (bought, 100x): ONE spin, no BONUS, exactly 3 cleavers, the scale jumps straight to a level (T.chopLevel: Light to
     Feast) that multiplies the spin; the letters are rarer (T.weight.chop); the spin always holds a winning line (spins
     without one are not dealt: no purchase pays 0).
   Mystery Cut (bought, 300x): one spin whose BONUS count gives the result: 2 (nothing) / 3 Market Day / 4 Butcher's Dozen /
     5 Ogre's Banquet, with the published shares T.mystery. Reels 1 and 2 always show a BONUS (2 on the first two reels in
     every result, the empty one included); the result is decided by the BONUS that land on reels 3-6 (none for the empty one).
   Max win 25,000x: the round ends there. Every round is a natural round.

   Layered ids ("katmanli kimlikler"): id = layer * KATMAN_BOYU + n. katmanlar(mode) gives every layer its EXACT natural
   probability; math/run.js writes it into the lookup table. Layers: base/fresh by BONUS count on the opening spin
   (0-2 / 3 / 4 / 5+), Mystery by its result; the bought modes have one layer.
   Events: math/OLAYLAR.md.                                                                                          */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 2500000,                                     // 25,000x bet, in 1/100 of the bet
    // the brass scale: level multipliers, weight needed, names, spins added, letter that leaves the rail
    levels: {
      mult: [1, 2, 3, 5, 10, 25],
      need: [0, 4, 9, 15, 22, 30],
      name: ['Scraps', 'Light', 'Heavy', 'Monster', 'Banquet', 'Feast'],
      spins: 3,
      removes: [null, 'L1', 'L2', 'L3', 'L4', null],
    },
    // weights of a freshly drawn cell: 9 paying symbols (low to high)
    weight: {
      base:    { L1: 130, L2: 125, L3: 120, L4: 115, L5: 110, H4: 75, H3: 62, H2: 50, H1: 40 },
      fs:      { L1: 130, L2: 125, L3: 120, L4: 115, L5: 110, H4: 75, H3: 62, H2: 50, H1: 40 },
      chop:    { L1: 40,  L2: 40,  L3: 40,  L4: 40,  L5: 40,  H4: 75, H3: 62, H2: 50, H1: 40 },
    },
    // line pays for 3, 4, 5, 6 of a kind, in 1/100 of the base bet
    pay: {
      L1: [35, 70, 140, 350],  L2: [35, 70, 140, 350],  L3: [35, 85, 175, 420],  L4: [55, 105, 210, 525],  L5: [55, 105, 210, 525],
      H4: [70, 175, 350, 875], H3: [105, 280, 525, 1400], H2: [140, 350, 700, 1750], H1: [175, 420, 1050, 2800],
    },
    // cleavers: how many strike a spin (relative weights of 0, 1, 2, ...) and their values
    cleavers: {
      base:    { n: [100, 16, 5, 1],         v: [2, 3, 5, 10], w: [60, 28, 10, 2] },
      market:  { n: [100, 60, 15, 4],        v: [2, 3, 5, 10], w: [60, 28, 10, 2] },
      dozen:   { n: [100, 13, 2.3],          v: [2, 3, 5, 10], w: [70, 22, 6, 2] },
      banquet: { n: [100, 70, 25, 6],        v: [2, 3, 5, 10, 25], w: [35, 30, 20, 10, 5] },
      chop:    { n: [0, 0, 0, 1],            v: [2, 3, 5, 10], w: [50, 30, 16, 4] },
    },
    // prime cuts landing on a free spin (relative weights of 0, 1, 2, 3)
    cuts: {
      market:  [100, 96, 43, 12],
      dozen:   [100, 53, 11, 2],
      banquet: [100, 60, 16, 4],
    },
    chopLevel: [0, 20, 30, 30, 15, 5],                    // One Chop: the level the scale jumps to (Scraps never)
    // how often 0..6 reels show a BONUS on an opening spin (relative weights); fs = every free spin
    bonusN: {
      base:  [1000000, 320000, 45000, 4589, 342, 85, 6],
      fresh: [1000000, 420000, 110000, 25000, 1830, 465, 25],
      fs:    [8000, 2200, 300, 70, 3, 0, 0],
    },
    fs: {
      market:  { spins: 10, start: 0, top: 5, sticky: false, rows: 5 },
      dozen:   { spins: 13, start: 2, top: 5, sticky: true,  rows: 5, maxSticky: 4 },
      banquet: { spins: 15, start: 4, top: 5, sticky: false, rows: 6, floor: 30000, floorSpins: 200 },
    },
    retrigger: 5, maxSpins: 40,
    mystery: { kinds: ['none', 'market', 'dozen', 'banquet'], p: [0.25, 0.33, 0.34, 0.08] },
    cost: { base: 1, fresh: 3, chop: 100, market: 100, dozen: 300, mystery: 300 },
  };

  // ---------------- configuration ----------------
  const COLS = 6, ROWS = 5, MAX_ROWS = 6;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];   // lowest to highest
  const WILD = 9, BONUS = 10, EMPTY = -1;
  const ID = REG.concat(['W', 'S']);                                     // code -> symbol id
  const SYMBOLS = ID.slice();
  const NAMES = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H4: 'Smoke Keg', H3: 'Smoked Goose', H2: 'Sausage Coil', H1: 'Ham', W: 'Cleaver', S: 'Bonus Weight' };
  // board[c][r], r = 0 top. Lines 0-29: the 6 x 5 rail; lines 30-39 touch the 6th row (Ogre's Banquet only)
  const LINES = [
    [0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1], [2, 2, 2, 2, 2, 2], [3, 3, 3, 3, 3, 3], [4, 4, 4, 4, 4, 4], [0, 1, 2, 2, 1, 0],
    [4, 3, 2, 2, 3, 4], [1, 2, 3, 3, 2, 1], [3, 2, 1, 1, 2, 3], [2, 1, 0, 0, 1, 2], [2, 3, 4, 4, 3, 2], [0, 1, 0, 1, 0, 1],
    [1, 0, 1, 0, 1, 0], [1, 2, 1, 2, 1, 2], [2, 1, 2, 1, 2, 1], [2, 3, 2, 3, 2, 3], [3, 2, 3, 2, 3, 2], [3, 4, 3, 4, 3, 4],
    [4, 3, 4, 3, 4, 3], [0, 0, 1, 1, 0, 0], [1, 1, 0, 0, 1, 1], [1, 1, 2, 2, 1, 1], [2, 2, 1, 1, 2, 2], [2, 2, 3, 3, 2, 2],
    [3, 3, 2, 2, 3, 3], [3, 3, 4, 4, 3, 3], [4, 4, 3, 3, 4, 4], [0, 1, 2, 3, 4, 4], [4, 3, 2, 1, 0, 0], [1, 0, 0, 0, 0, 1],
    [5, 5, 5, 5, 5, 5], [3, 4, 5, 5, 4, 3], [5, 4, 3, 3, 4, 5], [4, 5, 4, 5, 4, 5], [5, 4, 5, 4, 5, 4], [4, 4, 5, 5, 4, 4],
    [5, 5, 4, 4, 5, 5], [4, 5, 5, 5, 5, 4], [5, 4, 4, 4, 4, 5], [1, 2, 3, 4, 5, 5],
  ];
  const linesFor = rows => (rows >= 6 ? 40 : 30);
  const MODES = {
    base:    { cost: T.cost.base,    label: 'Base game' },
    fresh:   { cost: T.cost.fresh,   label: 'Fresh Cuts' },
    chop:    { cost: T.cost.chop,    label: 'One Chop' },
    market:  { cost: T.cost.market,  label: 'Market Day' },
    dozen:   { cost: T.cost.dozen,   label: "Butcher's Dozen" },
    mystery: { cost: T.cost.mystery, label: 'Mystery Cut' },
  };
  const KINDS = { market: 'Market Day', dozen: "Butcher's Dozen", banquet: "Ogre's Banquet" };
  const MODE_SALT = { base: 3701, fresh: 3709, chop: 3719, market: 3727, dozen: 3733, mystery: 3739 };
  const WINCAP = T.wincap;
  const KATMAN_BOYU = 10000000;
  const kindFor = n => (n >= 5 ? 'banquet' : n === 4 ? 'dozen' : n === 3 ? 'market' : null);
  const BONUS_OF = { market: 3, dozen: 4, banquet: 5 };
  const isSpin = mode => mode === 'base' || mode === 'fresh';
  const removedAt = level => Math.min(level, 4);          // letters off the rail at a level (L1..L4 in order)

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
  // pool of the paying symbols; `gone` = how many of the lowest letters have left the rail
  function pool(phase, gone) {
    const id = 'p:' + phase + ':' + gone; if (TAB[id]) return TAB[id];
    const W = T.weight[phase], cum = []; let tot = 0;
    for (let i = 0; i < REG.length; i++) { tot += i < gone ? 0 : W[REG[i]]; cum.push(tot); }
    return (TAB[id] = { cum, tot });
  }
  function cleaverTab(key) {
    const id = 'c:' + key; if (TAB[id]) return TAB[id];
    return (TAB[id] = { n: norm(T.cleavers[key].n), v: T.cleavers[key].v, w: norm(T.cleavers[key].w) });
  }
  const cutTab = key => TAB['u:' + key] || (TAB['u:' + key] = norm(T.cuts[key]));
  const chopTab = () => TAB.chop || (TAB.chop = norm(T.chopLevel));

  // ---------------- layers ----------------
  const PAT = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (PAT[mode]) return PAT[mode];
    let list;
    if (isSpin(mode)) {
      const p = bonusTable(mode);
      list = [
        { ad: 'none',    kind: null,      lo: 0, hi: 2, olasilik: p[0] + p[1] + p[2] },
        { ad: 'market',  kind: 'market',  lo: 3, hi: 3, olasilik: p[3] },
        { ad: 'dozen',   kind: 'dozen',   lo: 4, hi: 4, olasilik: p[4] },
        { ad: 'banquet', kind: 'banquet', lo: 5, hi: 6, olasilik: p[5] + p[6] },
      ];
    } else if (mode === 'mystery') {
      list = T.mystery.kinds.map((k, i) => ({ ad: k, kind: k === 'none' ? null : k, olasilik: T.mystery.p[i] }));
    } else {
      list = [{ ad: mode, kind: mode === 'chop' ? null : mode, olasilik: 1 }];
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
  // number of BONUS symbols in [lo, hi] from the table of `key`
  function drawBonus(rng, key, lo, hi) {
    if (lo === hi) return lo;
    const p = bonusTable(key); let tot = 0;
    for (let n = lo; n <= hi; n++) tot += p[n];
    let x = rng() * tot, last = lo;
    for (let n = lo; n <= hi; n++) if (p[n] > 0) { last = n; x -= p[n]; if (x < 0) return n; }
    return last;
  }
  // k distinct reels out of `a`
  function pickCols(rng, k, a) {
    a = a.slice(); k = Math.min(k, a.length);
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k).sort((x, y) => x - y);
  }

  // ---------------- lines ----------------
  function payOf(s, n) { return T.pay[REG[s]][n - 3]; }
  // winning lines of the board b[c * R + r] with cleaver values cv[c * R + r]
  function evaluate(b, cv, R) {
    const nl = linesFor(R), out = [];
    for (let li = 0; li < nl; li++) {
      const L = LINES[li], s = b[L[0]];
      if (s < 0 || s >= WILD) continue;
      let n = 1, mult = 1;
      while (n < COLS) { const i = n * R + L[n], t = b[i]; if (t === s) n++; else if (t === WILD) { mult *= cv[i]; n++; } else break; }
      if (n < 3) continue;
      out.push({ li, s, n, mult, pay: payOf(s, n) });
    }
    return out;
  }
  const boardIds = (b, R) => { const out = []; for (let c = 0; c < COLS; c++) { const col = []; for (let r = 0; r < R; r++) col.push(ID[b[c * R + r]]); out.push(col); } return out; };

  // ---------------- one spin ----------------
  // S: { phase, cleaverKey, cutKey, nBonus, firstTwo (Mystery), sure, chop (One Chop), before, gameType }
  // ctx: { rng, rows, level, weight, top, sticky: [{ c, r, mult }] | null, maxSticky, added (spins added by levels) }
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, R = ctx.rows, N = COLS * R, b = ctx.b, cv = ctx.cv, P = pool(S.phase, removedAt(ctx.level)), CT = cleaverTab(S.cleaverKey);
    let bonus, cleavers, cuts, wins, redraws = 0;
    for (;;) {
      for (let i = 0; i < N; i++) { b[i] = EMPTY; cv[i] = 0; }
      bonus = []; cleavers = []; cuts = [];
      if (ctx.sticky) for (const k of ctx.sticky) { const i = k.c * R + k.r; b[i] = WILD; cv[i] = k.mult; }
      const open = []; for (let c = 0; c < COLS; c++) { let f = false; for (let r = 0; r < R; r++) if (b[c * R + r] === EMPTY) f = true; if (f) open.push(c); }
      // Mystery Cut: reels 1 and 2 always hold a BONUS; the rest of the count goes to reels 3-6
      const bcols = S.firstTwo ? [0, 1].concat(pickCols(rng, S.nBonus - 2, open.filter(c => c > 1))) : pickCols(rng, S.nBonus || 0, open);
      for (const c of bcols) {
        const free = []; for (let r = 0; r < R; r++) if (b[c * R + r] === EMPTY) free.push(r);
        const r = free[Math.floor(rng() * free.length)]; b[c * R + r] = BONUS; bonus.push([c, r]);
      }
      // the ogre's new cleavers: reels 2-6, on cells without a BONUS or a cleaver
      const nc = Math.min(pickIdx(rng, CT.n), ctx.sticky && ctx.maxSticky ? Math.max(0, ctx.maxSticky - ctx.sticky.length) : 9);
      for (let k = 0; k < nc; k++) {
        const free = []; for (let i = R; i < N; i++) if (b[i] === EMPTY) free.push(i);
        if (!free.length) break;
        const i = free[Math.floor(rng() * free.length)], m = CT.v[pickIdx(rng, CT.w)];
        b[i] = WILD; cv[i] = m; cleavers.push({ c: (i / R) | 0, r: i % R, mult: m });
      }
      for (let i = 0; i < N; i++) if (b[i] === EMPTY) b[i] = pickSym(rng, P);
      // prime cuts (free spins): an overlay on paying symbols only
      if (S.cutKey) {
        const nk = pickIdx(rng, cutTab(S.cutKey));
        for (let k = 0; k < nk; k++) {
          const free = []; for (let i = 0; i < N; i++) if (b[i] < WILD && !cuts.includes(i)) free.push(i);
          if (!free.length) break;
          cuts.push(free[Math.floor(rng() * free.length)]);
        }
      }
      wins = evaluate(b, cv, R);
      if (!S.sure || wins.length) break;
      redraws++;
    }
    const startLevel = ctx.level;
    if (ev) ev.push({ type: 'reveal', gameType: S.gameType, rows: R, board: boardIds(b, R), cleavers: cleavers.map(x => ({ c: x.c, r: x.r, mult: x.mult })),
      sticky: ctx.sticky ? ctx.sticky.map(x => ({ c: x.c, r: x.r, mult: x.mult })) : [], bonus: bonus.slice(), bonusCols: [0, 1, 2, 3, 4, 5].map(c => (bonus.some(x => x[0] === c) ? 1 : 0)),
      cuts: cuts.slice().sort((x, y) => x - y).map(i => [(i / R) | 0, i % R]), level: startLevel, levelMult: T.levels.mult[startLevel] });
    // One Chop: the scale jumps straight to its level
    if (S.chop) {
      ctx.level = pickIdx(rng, chopTab());
      if (ev) ev.push({ type: 'scaleJump', level: ctx.level, name: T.levels.name[ctx.level], mult: T.levels.mult[ctx.level] });
    }
    // Weigh-In: every prime cut goes onto the scale before the lines are paid
    let added = 0;
    if (cuts.length) {
      ctx.weight += cuts.length;
      if (ev) ev.push({ type: 'weighIn', cuts: cuts.length, weight: ctx.weight, level: ctx.level });
      while (ctx.level < ctx.top && ctx.weight >= T.levels.need[ctx.level + 1]) {
        ctx.level++;
        const room = Math.max(0, Math.min(T.levels.spins, T.maxSpins - ctx.spinsSoFar() - added));
        added += room;
        const rem = T.levels.removes[ctx.level];
        if (ev) ev.push({ type: 'levelUp', level: ctx.level, name: T.levels.name[ctx.level], mult: T.levels.mult[ctx.level], add: room, removed: rem, weight: ctx.weight });
        if (ctx.stat) ctx.stat.levelUps++;
      }
    }
    let sum = 0;
    const lines = [];
    for (const w of wins) {
      const win = w.pay * w.mult; sum += win;
      if (ev) { const L = LINES[w.li], cells = []; for (let c = 0; c < w.n; c++) cells.push([c, L[c]]); lines.push({ line: w.li, sym: REG[w.s], n: w.n, cells, pay: w.pay, cleaver: w.mult, win }); }
      if (ctx.stat && w.mult > ctx.stat.maxCleaver) ctx.stat.maxCleaver = w.mult;
    }
    const lm = T.levels.mult[ctx.level], spinWin = sum * lm;
    let capped = false, paid = spinWin;
    if (S.before + spinWin >= WINCAP) { capped = true; paid = WINCAP - S.before; }
    if (ev && wins.length) {
      ev.push({ type: 'lines', lines, sum });
      ev.push({ type: 'spinWin', sum, level: ctx.level, levelMult: lm, win: spinWin, paid });
    }
    if (ctx.stat) {
      ctx.stat.redraws += redraws;
      if (ctx.stat.levelWin) ctx.stat.levelWin[ctx.level] += paid;
      if (spinWin > ctx.stat.bestSpin) { ctx.stat.bestSpin = spinWin; ctx.stat.bestMult = lm * wins.reduce((a, w) => Math.max(a, w.mult), 1); }
    }
    // cleavers that strike in Butcher's Dozen stay where they are
    if (ctx.sticky) for (const x of cleavers) ctx.sticky.push(x);
    return { win: paid, capped, bonus: bonus.length, bonusCells: bonus, lines: wins.length, cleavers: cleavers.length, added };
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, bonusCells, total) {
    const K = T.fs[kind];
    ctx.level = K.start; ctx.weight = T.levels.need[K.start]; ctx.top = K.top; ctx.sticky = K.sticky ? [] : null; ctx.maxSticky = K.maxSticky || 0;
    if (ev) ev.push({ type: 'fsTrigger', kind, name: KINDS[kind], spins: K.spins, bonus: bonusCells, level: K.start, levelName: T.levels.name[K.start], levelMult: T.levels.mult[K.start],
      weight: ctx.weight, top: K.top, removed: REG.slice(0, removedAt(K.start)), sticky: K.sticky, rows: K.rows, lines: linesFor(K.rows) });
    if (K.rows > ctx.rows) { if (ev) ev.push({ type: 'expand', from: ctx.rows, to: K.rows, lines: linesFor(K.rows) }); ctx.rows = K.rows; }
    let left = K.spins, n = 0, fsWin = 0, capped = false, extra = 0;
    ctx.spinsSoFar = () => n + left;
    for (;;) {
      if (left <= 0) {
        // Ogre's Banquet never ends under its floor: one more spin while the bonus total is below it
        if (!K.floor || fsWin >= K.floor) break;
        if (extra >= K.floorSpins) {
          const add = K.floor - fsWin;
          if (ev) ev.push({ type: 'floorTopUp', add, total: K.floor });
          fsWin = K.floor; break;
        }
        extra++; left = 1;
        if (ev) ev.push({ type: 'overtime', total: fsWin, floor: K.floor, extra });
      }
      left--; n++;
      if (ev) ev.push({ type: 'fsSpin', n, left, rows: ctx.rows, level: ctx.level, weight: ctx.weight });
      const nb = drawBonus(ctx.rng, 'fs', 0, COLS);
      const r = playSpin(ctx, ev, { phase: 'fs', cleaverKey: kind, cutKey: kind, nBonus: nb, before: total.v + fsWin, gameType: 'freegame' });
      fsWin += r.win; left += r.added;
      if (r.capped) { capped = true; break; }
      if (r.bonus >= 3) {
        const add = Math.max(0, Math.min(T.retrigger, T.maxSpins - n - left));
        left += add;
        if (ev) ev.push({ type: 'retrigger', add, left });
        if (ctx.stat) ctx.stat.retriggers++;
      }
    }
    if (capped) { total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); }
    if (ev) ev.push({ type: 'fsEnd', kind, spins: n, extra, win: fsWin, level: ctx.level, weight: ctx.weight, rows: ctx.rows });
    if (ctx.stat) { ctx.stat.kind = kind; ctx.stat.fsWin = fsWin; ctx.stat.spins = n; ctx.stat.extra = extra; ctx.stat.endLevel = ctx.level; ctx.stat.weight = ctx.weight; ctx.stat.cleavers = ctx.sticky ? ctx.sticky.length : 0; }
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  // lite = true: the same draws without events (payout and statistics only), for fast measurements
  function playRound(mode, id, lite) {
    const L = katmanOf(mode, id), rng = mulberry32(seedFor(mode, id));
    const ctx = { rng, rows: ROWS, b: new Int8Array(COLS * MAX_ROWS), cv: new Uint8Array(COLS * MAX_ROWS), level: 0, weight: 0, top: 0, sticky: null, spinsSoFar: () => 0,
      stat: lite ? { kind: null, fsWin: 0, spins: 0, extra: 0, redraws: 0, retriggers: 0, levelUps: 0, maxCleaver: 1, endLevel: 0, weight: 0, cleavers: 0, baseWin: 0, baseCleavers: 0, bestSpin: 0, bestMult: 1, levelWin: [0, 0, 0, 0, 0, 0] } : null };
    const ev = lite ? null : [], total = { v: 0, capped: false };
    const capNow = () => { total.v = WINCAP; total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); };
    if (mode === 'chop') {
      ctx.level = 0; ctx.top = 5;
      const r = playSpin(ctx, ev, { phase: 'chop', cleaverKey: 'chop', nBonus: 0, sure: true, chop: true, before: 0, gameType: 'basegame' });
      total.v = r.win; if (ctx.stat) { ctx.stat.endLevel = ctx.level; ctx.stat.baseCleavers = r.cleavers; }
      if (r.capped) capNow();
    } else {
      let nBonus, kind;
      if (isSpin(mode)) { nBonus = drawBonus(rng, mode, L.lo, L.hi); kind = L.kind; }
      else if (mode === 'mystery') { kind = L.kind; nBonus = kind ? BONUS_OF[kind] : 2; if (ev) ev.push({ type: 'mystery', kind: L.ad, index: T.mystery.kinds.indexOf(L.ad), shares: T.mystery.p.slice() }); }
      else { kind = mode; nBonus = BONUS_OF[kind]; }
      ctx.level = 0; ctx.top = 0;
      const r = playSpin(ctx, ev, { phase: 'base', cleaverKey: 'base', nBonus, firstTwo: mode === 'mystery', before: 0, gameType: 'basegame' });
      total.v = r.win; if (ctx.stat) { ctx.stat.baseWin = r.win; ctx.stat.baseCleavers = r.cleavers; }
      if (ctx.stat) ctx.stat.levelWin[0] = 0;              // level wins are counted for the bonus only
      if (r.capped) capNow();
      else if (kind) playFree(ctx, ev, kind, r.bonusCells, total);
    }
    const pm = Math.min(WINCAP, total.v);
    if (lite) return { id, payoutMultiplier: pm, stat: ctx.stat };
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  const _reset = () => { TAB = {}; for (const k of Object.keys(PAT)) delete PAT[k]; for (const m in MODES) MODES[m].cost = T.cost[m]; };
  const API = { T, COLS, ROWS, MAX_ROWS, REG, ID, SYMBOLS, NAMES, LINES, MODES, KINDS, LEVELS: T.levels, WINCAP, KATMAN_BOYU, BONUS_OF,
    linesFor, katmanlar, katmanOf, kindFor, payOf, evaluate, playRound, isSpin, removedAt, _reset };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
