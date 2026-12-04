/* BunsGame game 10 engine: Octopus Underhand — the ONE source of the rules (Node for math/run.js, browser as local stand-in RGS).
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x). Event list: math/OLAYLAR.md.

   The game: 7 reels x 5 rows, 25 fixed lines, left to right, 3 or more of a kind from reel 1. Every line pay is a share of the
   total bet. There is no wild on the reels: every WILD is an ACE that the octopus dealer slips out of his sleeve.
   THE UNDERHAND (every spin, every mode): after the reels land the dealer slides 0-3 aces onto the table. How many, where
   (any free cell on reels 2-6) and the multiplier printed on each ace (x2 ... x500) come from their own tables and never look
   at the board. An ace is a WILD for every paying symbol. A winning line is paid x the PRODUCT of the aces in its winning run
   (two x5 aces on one line = x25); a line without an ace pays x1.

   BONUS dice (scatter) land at most one per reel, never on an ace, and break lines:
   3 = Riverboat Night (10 free spins): every ace stays where it lands, with its multiplier, until the bonus ends.
   4 = All Eight Arms (8 free spins): every free spin all eight arms slide an ace (8 new aces a spin, cleared after the spin).
   5+ = Stacked Deck (hidden, never for sale; 10 free spins): reels 2 and 3 open full of aces and every ace stays; every new
       ace doubles the multiplier of each ace next to it (up, down, left, right; x8 at most). Stacked Deck always pays at
       least T.floor (the Mystery Deck price): a shortfall would be made up at the end and shown.
   3 or more dice in a free spin give +3 spins (20 spins at most). Ace Up is a mode of its own: ONE spin, reels 2 and 3 are
   full of aces, so all 25 lines win and every line is multiplied. Mystery Deck is one spin that always shows 3, 4 or 5 dice
   (shares in T.mystery.p, never empty); the bonus of that count follows. Two of its dice always land on reels 1 and 2 (seen at
   once); the rest fall on reels 3-7.
   The round ends when it reaches the max win (5,000x). Every round is a natural round: nothing is scripted.         */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 500000,                               // 5,000x (studio rule for BunsGame)
    // regular symbols: T J Q K A (low) · C chips · G derringer · R cash roll · P pearl oyster (high, P the best)
    weight: { T: 140, J: 130, Q: 120, K: 100, A: 90, C: 72, G: 62, R: 52, P: 42 },
    // line pay in 1/100 of the total bet for 3 / 4 / 5 / 6 / 7 of a kind
    pay: {
      T: [20, 40, 75, 150, 300], J: [20, 40, 75, 150, 300], Q: [20, 45, 90, 180, 375], K: [25, 55, 110, 225, 450], A: [25, 55, 110, 225, 450],
      C: [40, 75, 150, 375, 750], G: [45, 90, 190, 450, 1100], R: [55, 110, 280, 750, 1900], P: [75, 190, 375, 1100, 3750],
    },
    // the sleeve: how many aces a spin gets (0, 1, 2, 3) by phase
    slip: {
      base:    [700, 3000, 4000, 2300],
      river:   [4000, 6000, 0, 0],
      stacked: [8000, 2000, 0, 0],
    },
    aceCols: [1, 2, 3, 4, 5],                     // the sleeve reaches reels 2-6
    armsAces: 8,                                  // All Eight Arms: aces every free spin
    upReels: [1, 2],                              // Ace Up: these reels are full of aces (0-based)
    // the multiplier printed on an ace, by phase
    values: [2, 3, 4, 5, 10, 25, 50, 100, 250, 500],
    valueW: {
      base:    [6500, 2300, 700, 300, 130, 30, 0, 0, 0, 0],
      up:      [5600, 2600, 900, 450, 240, 75, 30, 12, 5, 1.2],
      river:   [9988, 0, 0, 0, 7, 3, 1.5, 0.5, 0, 0],
      arms:    [9975, 0, 0, 0, 17, 5, 2, 1, 0, 0],
      stacked: [10000, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    },
    aceTop: 8,                                    // Stacked Deck: an ace is never doubled past this
    // how often 0..7 reels show a BONUS die
    scat: {
      base: [647599, 300000, 50000, 2381, 212.8, 9.7, 0.3, 0],
      ante: [571563, 340000, 64000, 23140, 2080, 92, 3, 0],
      fs:   [6000, 2200, 380, 45, 2, 0, 0, 0],
    },
    need: [3, 4, 5],
    spins: { river: 10, arms: 8, stacked: 10 }, add: 3, maxSpins: 20,
    mystery: { p: [0.50, 0.35, 0.15] },           // Mystery Deck: share of Riverboat Night / All Eight Arms / Stacked Deck (never empty)
    cost: { base: 1, ante: 2, aceup: 100, river: 32, arms: 145, mystery: 175 },
  };
  T.floor = T.cost.mystery * 100;                 // Stacked Deck pays at least the Mystery Deck price

  // ---------------- configuration ----------------
  const COLS = 7, ROWS = 5, CELLS = COLS * ROWS;
  const REG = ['T', 'J', 'Q', 'K', 'A', 'C', 'G', 'R', 'P'];
  const WILD = 9, SCAT = 10, EMPTY = -1;
  const CH = REG.join('') + 'WS';                 // board string: one char a cell, column by column (cell = c * 5 + r)
  // 25 lines: the row on each reel (0 = top). Every step moves one row at most.
  const LINES = [
    '2222222', '1111111', '3333333', '0000000', '4444444', '0123210', '4321234', '1234321', '3210123', '2101012',
    '2343432', '0011100', '4433344', '1122211', '3322233', '2211122', '2233322', '0101010', '4343434', '1212121',
    '3232323', '1001001', '3443443', '2123212', '2321232',
  ].map(s => s.split('').map(Number));
  const NL = LINES.length;
  const LINE_CELLS = LINES.map(l => l.map((r, c) => c * ROWS + r));
  const ROW_LINE = [3, 1, 0, 2, 4];                // the straight line of each row (the arm's path for an ace on no winning line)
  const MODES = {
    base:    { cost: T.cost.base,    label: 'Base game' },
    ante:    { cost: T.cost.ante,    label: 'Marked Cards' },
    aceup:   { cost: T.cost.aceup,   label: 'Ace Up' },
    river:   { cost: T.cost.river,   label: 'Riverboat Night' },
    arms:    { cost: T.cost.arms,    label: 'All Eight Arms' },
    mystery: { cost: T.cost.mystery, label: 'Mystery Deck' },
  };
  const BONUS_NAME = { river: 'Riverboat Night', arms: 'All Eight Arms', stacked: 'Stacked Deck' };
  const MODE_SALT = { base: 1009, ante: 1013, aceup: 1019, river: 1021, arms: 1031, mystery: 1033 };   // own salts: no round repeats another game's
  const KINDS = ['none', 'river', 'arms', 'stacked'];
  const kindFor = n => (n >= T.need[2] ? 'stacked' : n >= T.need[1] ? 'arms' : n >= T.need[0] ? 'river' : 'none');
  const STEP = 10000000;
  const STRATA = {
    spin: [{ from: 1, key: 'none' }, { from: STEP, key: 'river' }, { from: 2 * STEP, key: 'arms' }, { from: 3 * STEP, key: 'stacked' }],
    mystery: [{ from: 1, key: 'river' }, { from: STEP, key: 'arms' }, { from: 2 * STEP, key: 'stacked' }],
    buy: [{ from: 1, key: 'buy' }],
  };
  const isSpin = mode => mode === 'base' || mode === 'ante';
  const strataFor = mode => (mode === 'mystery' ? STRATA.mystery : isSpin(mode) ? STRATA.spin : STRATA.buy);
  function stratumOf(mode, id) { const S = strataFor(mode); let k = 0; for (let i = 0; i < S.length; i++) if (id >= S[i].from) k = i; return k; }

  let TAB = {};
  const _reset = () => { TAB = {}; T.floor = T.cost.mystery * 100; for (const m in MODES) MODES[m].cost = T.cost[m]; };
  function scatTable(key) {
    const id = 's:' + key; if (TAB[id]) return TAB[id];
    const w = T.scat[key]; let tot = 0; for (const x of w) tot += x;
    return (TAB[id] = w.map(x => x / tot));
  }
  function classShares(mode) {
    const p = scatTable(mode), s = [0, 0, 0, 0];
    for (let n = 0; n <= COLS; n++) s[KINDS.indexOf(kindFor(n))] += p[n];
    return s;
  }
  function strataShares(mode) {
    if (mode === 'mystery') return T.mystery.p.slice();
    if (!isSpin(mode)) return [1];
    return classShares(mode);
  }
  function cumTab(id, w) {
    if (TAB[id]) return TAB[id];
    let tot = 0; const cum = []; for (const x of w) { tot += x; cum.push(tot); }
    return (TAB[id] = { cum, tot });
  }
  const symTab = () => cumTab('sym', REG.map(s => T.weight[s]));
  const valueTab = key => cumTab('v:' + key, T.valueW[key]);
  const slipTab = key => cumTab('k:' + key, T.slip[key]);
  const payTab = () => TAB.pay || (TAB.pay = REG.map(s => T.pay[s]));

  // ---------------- rng ----------------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seedFor(mode, id) {
    let h = (Math.imul(id >>> 0, 2654435761) ^ Math.imul(MODE_SALT[mode], 40503)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }

  // ---------------- draws ----------------
  function pick(rng, M) {
    const x = rng() * M.tot, cum = M.cum, n = cum.length;
    for (let i = 0; i < n; i++) if (x < cum[i]) return i;
    return n - 1;
  }
  function drawScat(rng, key, lo, hi) {
    if (lo === hi) return lo;
    const p = scatTable(key); let tot = 0;
    for (let n = lo; n <= hi; n++) tot += p[n];
    let x = rng() * tot, last = lo;
    for (let n = lo; n <= hi; n++) { if (p[n] > 0) { last = n; x -= p[n]; if (x < 0) return n; } }
    return last;
  }
  function pickCols(rng, from, k) {
    const a = from.slice();
    k = Math.min(k, a.length);
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k).sort((x, y) => x - y);
  }
  const ALL_COLS = [0, 1, 2, 3, 4, 5, 6], MYSTERY_REST = [2, 3, 4, 5, 6];
  const boardStr = b => { let s = ''; for (let i = 0; i < CELLS; i++) s += CH[b[i]]; return s; };
  const cellCR = i => [(i / ROWS) | 0, i % ROWS];
  const lineCells = (line, count) => LINES[line].slice(0, count == null ? COLS : count).map((r, c) => [c, r]);

  // the lines of a board: [{ line, sym, count, pay, mult, win, aces }] (aces = [c, r] of the run's cells that hold an ace;
  // the run itself is lineCells(line, count))
  function evalLines(b, mult) {
    const out = [], PAY = payTab();
    for (let i = 0; i < NL; i++) {
      const L = LINE_CELLS[i], s = b[L[0]];
      if (s >= WILD) continue;                    // a die on reel 1 (an ace never lands there)
      let n = 1;
      while (n < COLS) { const t = b[L[n]]; if (t !== s && t !== WILD) break; n++; }
      if (n < 3) continue;
      const pay = PAY[s][n - 3];
      let m = 1; const aces = [];
      for (let k = 1; k < n; k++) if (b[L[k]] === WILD) { m *= mult[L[k]]; aces.push(cellCR(L[k])); }
      out.push({ line: i, sym: REG[s], count: n, pay, mult: m, win: pay * m, aces });
    }
    return out;
  }

  // ---------------- one spin ----------------
  // S: { phase ('base' | 'up' | 'river' | 'arms' | 'stacked'), cols (reels with a die), open (the opening spin), before }
  // ctx.mult holds the ace on every cell (0 = none); sticky phases keep it between spins.
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, b = ctx.b, mult = ctx.mult, ph = S.phase;
    const sticky = ph === 'river' || ph === 'stacked';
    if (!sticky) mult.fill(0);
    // the board: dice first (one per reel, never on an ace already on the table), then the symbols
    b.fill(EMPTY);
    const bonus = [];
    for (const c of S.cols) {
      const free = []; for (let r = 0; r < ROWS; r++) if (!mult[c * ROWS + r]) free.push(r);
      if (!free.length) continue;
      const r = free[Math.floor(rng() * free.length)];
      b[c * ROWS + r] = SCAT; bonus.push([c, r]);
    }
    const held = [];
    for (let i = 0; i < CELLS; i++) {
      if (mult[i]) { b[i] = WILD; held.push(cellCR(i).concat(mult[i])); }
      else if (b[i] === EMPTY) b[i] = pick(rng, symTab());
    }
    const rev = { type: 'reveal', gameType: S.open ? 'basegame' : 'freegame', board: boardStr(b), bonus, scatters: bonus.length };
    if (S.open) {
      // the reels after the second die slow down: only what is on screen decides it
      const ant = []; let seen = 0;
      for (let c = 0; c < COLS; c++) { ant.push(seen >= 2 ? 1 : 0); if (bonus.some(x => x[0] === c)) seen++; }
      rev.anticipation = ant;
    }
    if (held.length) rev.held = held;
    ev.push(rev);
    // the underhand: how many aces, where and how big; never looks at the symbols
    let k;
    if (ph === 'up') k = T.upReels.length * ROWS;
    else if (ph === 'arms') k = T.armsAces;
    else k = pick(rng, slipTab(ph));
    const vKey = ph === 'up' ? 'up' : ph === 'base' ? 'base' : ph;
    const fresh = [];
    if (k > 0) {
      let cells;
      if (ph === 'up') { cells = []; for (const c of T.upReels) for (let r = 0; r < ROWS; r++) cells.push(c * ROWS + r); }
      else {
        const free = []; for (const c of T.aceCols) for (let r = 0; r < ROWS; r++) { const i = c * ROWS + r; if (b[i] !== SCAT && !mult[i]) free.push(i); }
        cells = pickCols(rng, free, k);
      }
      for (const i of cells) {
        const v = T.values[pick(rng, valueTab(vKey))];
        const a = { c: (i / ROWS) | 0, r: i % ROWS, mult: v };
        if (ph === 'stacked') {
          // every new ace doubles the aces next to it
          const c = a.c, r = a.r, nb = [];
          if (r > 0) nb.push(i - 1); if (r < ROWS - 1) nb.push(i + 1); if (c > 1) nb.push(i - ROWS); if (c < COLS - 1) nb.push(i + ROWS);
          const doubles = [];
          for (const j of nb) if (mult[j]) { mult[j] = Math.min(T.aceTop, mult[j] * 2); doubles.push(cellCR(j).concat(mult[j])); }
          if (doubles.length) a.doubles = doubles;
        }
        mult[i] = v; b[i] = WILD; fresh.push(a);
      }
    }
    const slv = fresh.length ? { type: 'sleeve', aces: fresh } : null;
    if (slv) ev.push(slv);
    // the lines
    const lines = evalLines(b, mult);
    let pays = 0, win = 0;
    for (const l of lines) { pays += l.pay; win += l.win; }
    if (slv) {
      // the arm's path: the best paying line through the ace, or the ace's own row
      for (const a of fresh) {
        let best = -1, bw = -1;
        for (const l of lines) if (l.win > bw && l.aces.some(x => x[0] === a.c && x[1] === a.r)) { bw = l.win; best = l.line; }
        a.line = best >= 0 ? best : ROW_LINE[a.r]; a.wins = best >= 0;
      }
    }
    if (lines.length) ev.push({ type: 'win', lines, pays, win });
    return { win, capped: S.before + win >= T.wincap, bonus };
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, pos, total) {
    const rng = ctx.rng, mult = ctx.mult;
    mult.fill(0);
    const trig = { type: 'fsTrigger', kind, name: BONUS_NAME[kind], spins: T.spins[kind], bonus: pos };
    if (kind === 'stacked') {
      // the deck is stacked: reels 2 and 3 open full of aces, and they stay
      trig.aces = [];
      for (const c of T.upReels) for (let r = 0; r < ROWS; r++) { const i = c * ROWS + r; mult[i] = T.values[pick(rng, valueTab('stacked'))]; trig.aces.push([c, r, mult[i]]); }
    }
    ev.push(trig);
    let fsWin = 0, capped = false, left = T.spins[kind], n = 0;
    while (left > 0) {
      left--; n++;
      ev.push({ type: 'fsSpin', n, left });
      const open = ALL_COLS.filter(c => { for (let r = 0; r < ROWS; r++) if (!mult[c * ROWS + r]) return true; return false; });   // a die never lands on an ace
      const cols = pickCols(rng, open, drawScat(rng, 'fs', 0, COLS));
      const r = playSpin(ctx, ev, { phase: kind, cols, open: false, before: total.v + fsWin });
      if (r.capped) { capped = true; break; }
      fsWin += r.win;
      if (r.bonus.length >= T.need[0]) {
        const add = Math.min(T.add, T.maxSpins - n - left);
        if (add > 0) { left += add; ev.push({ type: 'retrigger', add, left, bonus: r.bonus }); }
      }
    }
    if (capped) { fsWin = T.wincap - total.v; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    else if (kind === 'stacked' && fsWin < T.floor) {
      // the stacked deck never pays less than its floor; the top-up is shown, never hidden in a line
      const to = Math.min(T.floor, T.wincap - total.v);
      ev.push({ type: 'floor', from: fsWin, to });
      fsWin = to;
    }
    ev.push({ type: 'fsEnd', kind, spins: n, win: fsWin });
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  function playRound(mode, id) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    const rng = mulberry32(seedFor(mode, id));
    const ctx = { rng, b: new Int8Array(CELLS), mult: new Int32Array(CELLS) };
    const ev = [], total = { v: 0, capped: false };
    const st = stratumOf(mode, id);
    if (mode === 'aceup') {
      const r = playSpin(ctx, ev, { phase: 'up', cols: [], open: true, before: 0 });
      const pay = r.capped ? T.wincap : r.win;
      if (r.capped) ev.push({ type: 'wincap', win: T.wincap });
      ev.push({ type: 'finalWin', win: pay });
      return { id, payoutMultiplier: pay, events: ev };
    }
    let cols;
    if (isSpin(mode)) {
      const k = KINDS.indexOf(STRATA.spin[st].key);
      const lo = k === 0 ? 0 : T.need[k - 1], hi = k === 0 ? T.need[0] - 1 : k === 3 ? COLS : lo;
      cols = pickCols(rng, ALL_COLS, drawScat(rng, mode, lo, hi));
    } else if (mode === 'mystery') {
      cols = [0, 1].concat(pickCols(rng, MYSTERY_REST, T.need[st] - 2));   // reels 1 and 2 always, the rest on reels 3-7
    } else {
      cols = pickCols(rng, ALL_COLS, mode === 'arms' ? T.need[1] : T.need[0]);
    }
    const r = playSpin(ctx, ev, { phase: 'base', cols, open: true, before: 0 });
    if (r.capped) { total.v = T.wincap; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    else {
      total.v = r.win;
      if (r.bonus.length >= T.need[0]) playFree(ctx, ev, kindFor(r.bonus.length), r.bonus, total);
    }
    const pm = Math.min(T.wincap, total.v);
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  const API = {
    T, playRound, evalLines, lineCells, MODES, REG, CH, LINES, ROW_LINE, COLS, ROWS, CELLS, KINDS, BONUS_NAME, kindFor, PAYTABLE: T.pay, VALUES: T.values,
    STRATA, strataFor, stratumOf, strataShares, classShares, scatTable, isSpin, _reset, SYMBOLS: REG.concat(['W', 'S']),
    get WINCAP() { return T.wincap; },
  };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
