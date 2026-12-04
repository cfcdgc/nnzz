/* Werewolf Curfew engine — AsteraWorks (AW27). The ONE source of the rules (game/engine.js is a byte copy).
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   The board is the barricaded oak door of an inn: 6 reels x 5 rows, 40 fixed lines (Unhinged: 6 x 6, 50 lines).
   A line pays 3, 4, 5 or 6 of a kind from the leftmost reel (T.pay). Every cell is drawn on its own (T.weight).
   CLAW (W, wild): at the start of every spin the werewolf drives his claws through the door into cells of reels 2-6
     (T.claws: 0-3 in the base game, 1-3 in Curfew Bell, 2-5 in Unhinged, exactly 3 in One Bad Night). A claw is a Wild
     for every paying symbol and carries x2, x3 or x5 (Curfew Bell: rarely x10); the claws on one line MULTIPLY.
   BONUS (S, full moon): at most one per reel, never under a claw; pays nothing.
   THE MOON WINDOW over the door: phases dark x1 · new x1 · crescent x2 · half x5 · gibbous x10 · full x25 (· blood x100).
     Every winning line moves the moon one phase; the spin's line total is multiplied by the phase the moon reached.
     Base game: the moon goes dark at the start of every spin (1 line x1, 2 lines x2, 3 lines x5, 4 lines x10, 5+ x25).
   Free spins (3+ BONUS on a free spin: +5 spins, 30 free spins at most; Unhinged's floor spins come on top):
     3 BONUS  = Curfew Bell: 12 free spins, the moon starts dark and NEVER resets: it keeps filling until full x25.
     4 BONUS  = Full Moon:   12 free spins, the moon is full x25 on every spin; every claw stays where it struck
                             (sticky, with its value) until the bonus ends; 8 claws on the door at most.
     5+ BONUS = Unhinged (hidden, never for sale): the werewolf tears the door off its hinges: 6 x 6, 50 lines, 15 free
                spins, the moon starts full x25 and the next winning line turns it blood moon x100 for the rest.
                Unhinged always pays at least 300x bet: while its free spins total less, one more free spin is played
                (after 200 such spins the difference would be added, written in the rules; it never happens in the books).
   One Bad Night (bought, 100x): ONE spin, no BONUS, exactly 3 claws (x3 or x5), the moon is full x25, the letters are
     rarer (T.weight.night); the spin always holds a winning line (spins without one are not dealt: no purchase pays 0).
   Mystery Moon (bought, 300x): one spin whose BONUS count gives the result: 2 (nothing) / 3 Curfew Bell / 4 Full Moon /
     5 Unhinged, with the published shares T.mystery. Reels 1 and 2 always show a BONUS (2 on the first two reels in every
     result, the empty one included); the result is decided by the BONUS that land on reels 3-6 (none for the empty one).
   Max win 10,000x: the round ends there. Every round is a natural round.

   Layered ids ("katmanli kimlikler"): id = layer * KATMAN_BOYU + n. katmanlar(mode) gives every layer its EXACT natural
   probability; math/run.js writes it into the lookup table. Layers: base/ante by BONUS count on the opening spin
   (0-2 / 3 / 4 / 5+), Mystery by its result; the bought modes have one layer.
   Events: math/OLAYLAR.md.                                                                                          */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 1000000,                                     // 10,000x bet, in 1/100 of the bet
    moon: [1, 1, 2, 5, 10, 25, 100],                     // dark, new, crescent, half, gibbous, full, blood
    // weights of a freshly drawn cell: 10 paying symbols (low to high)
    weight: {
      base: { L1: 130, L2: 125, L3: 120, L4: 115, L5: 110, H5: 70, H4: 60, H3: 50, H2: 40, H1: 32 },
      fs:   { L1: 130, L2: 125, L3: 120, L4: 115, L5: 110, H5: 70, H4: 60, H3: 50, H2: 40, H1: 32 },
      night: { L1: 30, L2: 30, L3: 30, L4: 30, L5: 30, H5: 70, H4: 60, H3: 50, H2: 40, H1: 32 },
    },
    // line pays for 3, 4, 5, 6 of a kind, in 1/100 of the base bet
    pay: {
      L1: [4, 8, 16, 40],   L2: [4, 8, 16, 40],   L3: [4, 10, 20, 50],  L4: [6, 12, 25, 60],  L5: [6, 12, 25, 60],
      H5: [8, 20, 40, 100], H4: [10, 24, 50, 120], H3: [12, 30, 60, 150], H2: [16, 40, 80, 200], H1: [20, 50, 120, 300],
    },
    // claws: how many strike a spin (relative weights of 0, 1, 2, ...) and their values
    claws: {
      base:  { n: [100, 38, 9, 1.5],      v: [2, 3, 5], w: [60, 28, 12] },
      bell:  { n: [0, 32, 40, 28],        v: [2, 3, 5, 10], w: [60, 28, 10.5, 1.5] },
      full:  { n: [100, 46, 8],           v: [2, 3, 5], w: [80, 20, 0] },
      unh:   { n: [0, 0, 5, 25, 35, 35],  v: [2, 3, 5], w: [60, 30, 10] },
      night: { n: [0, 0, 0, 1],           v: [2, 3, 5], w: [0, 44, 56] },
    },
    nightMoon: 5,                                        // One Bad Night: the moon is full x25
    // how often 0..6 reels show a BONUS on an opening spin (relative weights); fs = every free spin
    bonusN: {
      base: [1000000, 320000, 45000, 4589, 171.2, 16.9, 0.9],
      ante: [1000000, 420000, 110000, 32690, 1204, 88, 5.9],
      fs:   [8000, 2200, 300, 70, 3, 0, 0],
    },
    fs: {
      bell: { spins: 12, start: 0, top: 5, sticky: false, rows: 5 },
      full: { spins: 12, start: 5, top: 5, sticky: true,  rows: 5, maxSticky: 8 },
      unh:  { spins: 15, start: 5, top: 6, sticky: false, rows: 6, floor: 30000, floorSpins: 200 },
    },
    retrigger: 5, maxSpins: 30,
    mystery: { kinds: ['none', 'bell', 'full', 'unh'], p: [0.25, 0.33, 0.34, 0.08] },
    cost: { base: 1, ante: 3, night: 100, bell: 100, full: 300, mystery: 300 },
  };

  // ---------------- configuration ----------------
  const COLS = 6, ROWS = 5, MAX_ROWS = 6;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];   // lowest to highest
  const WILD = 10, BONUS = 11, EMPTY = -1;
  const ID = REG.concat(['W', 'S']);                                            // code -> symbol id
  const SYMBOLS = ID.slice();
  // board[c][r], r = 0 top. Lines 0-39: the 6 x 5 door; lines 40-49 touch the 6th row (Unhinged only)
  const LINES = [
    [0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1], [2, 2, 2, 2, 2, 2], [3, 3, 3, 3, 3, 3], [4, 4, 4, 4, 4, 4], [0, 1, 2, 2, 1, 0],
    [4, 3, 2, 2, 3, 4], [1, 2, 3, 3, 2, 1], [3, 2, 1, 1, 2, 3], [2, 1, 0, 0, 1, 2], [2, 3, 4, 4, 3, 2], [0, 1, 0, 1, 0, 1],
    [1, 0, 1, 0, 1, 0], [1, 2, 1, 2, 1, 2], [2, 1, 2, 1, 2, 1], [2, 3, 2, 3, 2, 3], [3, 2, 3, 2, 3, 2], [3, 4, 3, 4, 3, 4],
    [4, 3, 4, 3, 4, 3], [0, 0, 1, 1, 0, 0], [1, 1, 0, 0, 1, 1], [1, 1, 2, 2, 1, 1], [2, 2, 1, 1, 2, 2], [2, 2, 3, 3, 2, 2],
    [3, 3, 2, 2, 3, 3], [3, 3, 4, 4, 3, 3], [4, 4, 3, 3, 4, 4], [0, 1, 2, 3, 4, 4], [4, 3, 2, 1, 0, 0], [0, 0, 1, 2, 3, 4],
    [4, 4, 3, 2, 1, 0], [1, 0, 0, 0, 0, 1], [3, 4, 4, 4, 4, 3], [2, 1, 1, 1, 1, 2], [2, 3, 3, 3, 3, 2], [0, 1, 1, 1, 1, 0],
    [4, 3, 3, 3, 3, 4], [1, 2, 2, 2, 2, 1], [3, 2, 2, 2, 2, 3], [2, 2, 2, 1, 0, 0],
    [5, 5, 5, 5, 5, 5], [3, 4, 5, 5, 4, 3], [5, 4, 3, 3, 4, 5], [4, 5, 4, 5, 4, 5], [5, 4, 5, 4, 5, 4], [4, 4, 5, 5, 4, 4],
    [5, 5, 4, 4, 5, 5], [4, 5, 5, 5, 5, 4], [5, 4, 4, 4, 4, 5], [1, 2, 3, 4, 5, 5],
  ];
  const linesFor = rows => (rows >= 6 ? 50 : 40);
  const MODES = {
    base:    { cost: T.cost.base,    label: 'Base game' },
    ante:    { cost: T.cost.ante,    label: 'Howl' },
    night:   { cost: T.cost.night,   label: 'One Bad Night' },
    bell:    { cost: T.cost.bell,    label: 'Curfew Bell' },
    full:    { cost: T.cost.full,    label: 'Full Moon' },
    mystery: { cost: T.cost.mystery, label: 'Mystery Moon' },
  };
  const KINDS = { bell: 'Curfew Bell', full: 'Full Moon', unh: 'Unhinged' };
  const PHASES = ['dark', 'new', 'crescent', 'half', 'gibbous', 'full', 'blood'];
  const MODE_SALT = { base: 2701, ante: 2707, night: 2711, bell: 2713, full: 2719, mystery: 2729 };
  const WINCAP = T.wincap;
  const KATMAN_BOYU = 10000000;
  const kindFor = n => (n >= 5 ? 'unh' : n === 4 ? 'full' : n === 3 ? 'bell' : null);
  const BONUS_OF = { bell: 3, full: 4, unh: 5 };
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
  function clawTab(key) {
    const id = 'c:' + key; if (TAB[id]) return TAB[id];
    return (TAB[id] = { n: norm(T.claws[key].n), v: T.claws[key].v, w: norm(T.claws[key].w) });
  }

  // ---------------- layers ----------------
  const PAT = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (PAT[mode]) return PAT[mode];
    let list;
    if (isSpin(mode)) {
      const p = bonusTable(mode);
      list = [
        { ad: 'none', kind: null,   lo: 0, hi: 2, olasilik: p[0] + p[1] + p[2] },
        { ad: 'bell', kind: 'bell', lo: 3, hi: 3, olasilik: p[3] },
        { ad: 'full', kind: 'full', lo: 4, hi: 4, olasilik: p[4] },
        { ad: 'unh',  kind: 'unh',  lo: 5, hi: 6, olasilik: p[5] + p[6] },
      ];
    } else if (mode === 'mystery') {
      list = T.mystery.kinds.map((k, i) => ({ ad: k, kind: k === 'none' ? null : k, olasilik: T.mystery.p[i] }));
    } else {
      list = [{ ad: mode, kind: mode === 'night' ? null : mode, olasilik: 1 }];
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
  // k distinct reels out of `a` (the reels that still have a free cell; all six unless Full Moon claws fill a reel)
  function pickCols(rng, k, a) {
    a = a.slice(); k = Math.min(k, a.length);
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k).sort((x, y) => x - y);
  }

  // ---------------- lines ----------------
  function payOf(s, n) { return T.pay[REG[s]][n - 3]; }
  // winning lines of the board b[c * R + r] with claw values cv[c * R + r]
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
  // S: { phase, clawKey, nBonus, firstTwo (Mystery: BONUS on reels 1 and 2), sure, before, gameType, reset }
  // ctx: { rng, rows, moon (phase index), top, sticky: [{ c, r, mult }] | null }
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, R = ctx.rows, N = COLS * R, b = ctx.b, cv = ctx.cv, P = pool(S.phase), CT = clawTab(S.clawKey);
    let bonus, claws, wins, redraws = 0;
    for (;;) {
      for (let i = 0; i < N; i++) { b[i] = EMPTY; cv[i] = 0; }
      bonus = []; claws = [];
      if (ctx.sticky) for (const k of ctx.sticky) { const i = k.c * R + k.r; b[i] = WILD; cv[i] = k.mult; }
      const open = []; for (let c = 0; c < COLS; c++) { let f = false; for (let r = 0; r < R; r++) if (b[c * R + r] === EMPTY) f = true; if (f) open.push(c); }
      // Mystery Moon: reels 1 and 2 always hold a BONUS; the rest of the count goes to reels 3-6
      const bcols = S.firstTwo ? [0, 1].concat(pickCols(rng, S.nBonus - 2, open.filter(c => c > 1))) : pickCols(rng, S.nBonus || 0, open);
      for (const c of bcols) {
        // a BONUS never lands under a claw that stays
        const free = []; for (let r = 0; r < R; r++) if (b[c * R + r] === EMPTY) free.push(r);
        const r = free[Math.floor(rng() * free.length)]; b[c * R + r] = BONUS; bonus.push([c, r]);
      }
      // the werewolf's new claws: reels 2-6, on cells without a BONUS or a claw
      const nc = Math.min(pickIdx(rng, CT.n), ctx.sticky && ctx.maxSticky ? Math.max(0, ctx.maxSticky - ctx.sticky.length) : 9);
      for (let k = 0; k < nc; k++) {
        const free = []; for (let i = R; i < N; i++) if (b[i] === EMPTY) free.push(i);
        if (!free.length) break;
        const i = free[Math.floor(rng() * free.length)], m = CT.v[pickIdx(rng, CT.w)];
        b[i] = WILD; cv[i] = m; claws.push({ c: (i / R) | 0, r: i % R, mult: m });
      }
      for (let i = 0; i < N; i++) if (b[i] === EMPTY) b[i] = pickSym(rng, P);
      wins = evaluate(b, cv, R);
      if (!S.sure || wins.length) break;
      redraws++;
    }
    const startMoon = ctx.moon;
    if (ev) ev.push({ type: 'reveal', gameType: S.gameType, rows: R, board: boardIds(b, R), claws: claws.map(x => ({ c: x.c, r: x.r, mult: x.mult })),
      sticky: ctx.sticky ? ctx.sticky.map(x => ({ c: x.c, r: x.r, mult: x.mult })) : [], bonus: bonus.slice(), bonusCols: [0, 1, 2, 3, 4, 5].map(c => (bonus.some(x => x[0] === c) ? 1 : 0)),
      moon: startMoon, moonMult: T.moon[startMoon] });
    let sum = 0, phase = startMoon;
    const lines = [];
    for (const w of wins) {
      const win = w.pay * w.mult; sum += win;
      phase = Math.min(ctx.top, phase + 1);
      if (ev) { const L = LINES[w.li], cells = []; for (let c = 0; c < w.n; c++) cells.push([c, L[c]]); lines.push({ line: w.li, sym: REG[w.s], n: w.n, cells, pay: w.pay, claw: w.mult, win, moon: phase }); }
      if (ctx.stat && w.mult > ctx.stat.maxClaw) ctx.stat.maxClaw = w.mult;
    }
    ctx.moon = phase;
    const mm = T.moon[phase], spinWin = sum * mm;
    let capped = false, paid = spinWin;
    if (S.before + spinWin >= WINCAP) { capped = true; paid = WINCAP - S.before; }
    if (ev && wins.length) {
      ev.push({ type: 'lines', lines, sum });
      ev.push({ type: 'moonWin', sum, moon: phase, moonMult: mm, win: spinWin, paid });
    }
    if (ctx.stat) {
      ctx.stat.redraws += redraws;
      if (wins.length && phase > ctx.stat.maxMoon) ctx.stat.maxMoon = phase;
      if (spinWin > ctx.stat.bestSpin) { ctx.stat.bestSpin = spinWin; ctx.stat.bestMult = mm * wins.reduce((a, w) => Math.max(a, w.mult), 1); }
    }
    // claws that strike in Full Moon stay where they are
    if (ctx.sticky) for (const x of claws) ctx.sticky.push(x);
    return { win: paid, capped, bonus: bonus.length, bonusCells: bonus, lines: wins.length };
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, bonusCells, total) {
    const K = T.fs[kind];
    ctx.moon = K.start; ctx.top = K.top; ctx.sticky = K.sticky ? [] : null; ctx.maxSticky = K.maxSticky || 0;
    if (ev) ev.push({ type: 'fsTrigger', kind, name: KINDS[kind], spins: K.spins, bonus: bonusCells, moon: K.start, moonMult: T.moon[K.start], sticky: K.sticky, rows: K.rows, lines: linesFor(K.rows) });
    if (K.rows > ctx.rows) { if (ev) ev.push({ type: 'unhinge', from: ctx.rows, to: K.rows, lines: linesFor(K.rows) }); ctx.rows = K.rows; }
    let left = K.spins, n = 0, fsWin = 0, capped = false, extra = 0;
    for (;;) {
      if (left <= 0) {
        // Unhinged never ends under its floor: one more spin while the bonus total is below it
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
      if (ev) ev.push({ type: 'fsSpin', n, left, rows: ctx.rows, moon: ctx.moon });
      const nb = drawBonus(ctx.rng, 'fs', 0, COLS);
      const r = playSpin(ctx, ev, { phase: T.weight[kind] ? kind : 'fs', clawKey: kind, nBonus: nb, before: total.v + fsWin, gameType: 'freegame' });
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
    if (ev) ev.push({ type: 'fsEnd', kind, spins: n, extra, win: fsWin, moon: ctx.moon, rows: ctx.rows });
    if (ctx.stat) { ctx.stat.kind = kind; ctx.stat.fsWin = fsWin; ctx.stat.spins = n; ctx.stat.extra = extra; ctx.stat.endMoon = ctx.moon; ctx.stat.claws = ctx.sticky ? ctx.sticky.length : 0; }
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  // lite = true: the same draws without events (payout and statistics only), for fast measurements
  function playRound(mode, id, lite) {
    const L = katmanOf(mode, id), rng = mulberry32(seedFor(mode, id));
    const ctx = { rng, rows: ROWS, b: new Int8Array(COLS * MAX_ROWS), cv: new Uint8Array(COLS * MAX_ROWS), moon: 0, top: 5, sticky: null,
      stat: lite ? { kind: null, fsWin: 0, spins: 0, extra: 0, redraws: 0, retriggers: 0, maxClaw: 1, maxMoon: 0, endMoon: 0, claws: 0, baseWin: 0, bestSpin: 0, bestMult: 1 } : null };
    const ev = lite ? null : [], total = { v: 0, capped: false };
    const capNow = () => { total.v = WINCAP; total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); };
    if (mode === 'night') {
      ctx.moon = T.nightMoon; ctx.top = 5;
      const r = playSpin(ctx, ev, { phase: 'night', clawKey: 'night', nBonus: 0, sure: true, before: 0, gameType: 'basegame' });
      total.v = r.win; if (r.capped) capNow();
    } else {
      let nBonus, kind;
      if (isSpin(mode)) { nBonus = drawBonus(rng, mode, L.lo, L.hi); kind = L.kind; }
      else if (mode === 'mystery') { kind = L.kind; nBonus = kind ? BONUS_OF[kind] : 2; if (ev) ev.push({ type: 'mystery', kind: L.ad, index: T.mystery.kinds.indexOf(L.ad), shares: T.mystery.p.slice() }); }
      else { kind = mode; nBonus = BONUS_OF[kind]; }
      ctx.moon = 0; ctx.top = 5;
      const r = playSpin(ctx, ev, { phase: 'base', clawKey: 'base', nBonus, firstTwo: mode === 'mystery', before: 0, gameType: 'basegame' });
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
  const API = { T, COLS, ROWS, MAX_ROWS, REG, ID, SYMBOLS, LINES, MODES, KINDS, PHASES, WINCAP, KATMAN_BOYU, BONUS_OF, MOON: T.moon,
    linesFor, katmanlar, katmanOf, kindFor, payOf, evaluate, playRound, isSpin, _reset };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
