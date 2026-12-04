/* Genie Loophole (BunsGame game 9, BG28) engine — the ONE source of the rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   The board is the inside of a giant brass lamp: 6 reels x 6 rows, 46,656 ways. A way pays 3, 4, 5 or 6 of a kind on
   adjacent reels from the leftmost reel. WILD (the genie's winking portrait) lands on reels 2-6, one per reel at most, and
   stands in for every paying symbol. BONUS (a small lamp) lands at most once per reel and pays nothing; it starts the free spins.
   A WINNING PATH is every way of one symbol: its win is (pay per way) x (number of ways). The genie joins its cells with a
   smoke ribbon. One path per paying symbol.

   THE THREE WISH SEALS on the lamp's handle (bottom, middle, top). Every winning path lights the next dark seal, the
   biggest path first. Spin win = (sum of the path wins) x (product of the lit seals' values). A dark seal counts as 1.
     Base game:     seals x2 · x3 · x5, all dark again before every spin (3 paths in one spin = x30).
     One Wish:      one spin, all three seals already lit at x5 · x10 · x10 (x500); WILD lands more often and the spin
                    always holds a winning path.
     Three Wishes   (3 BONUS): 10 free spins, seals x2 · x5 · x10 (x100), a lit seal STAYS lit to the end of the bonus.
     Master Wish    (4 BONUS): 12 free spins, seals x5 · x5 · x10 (x250), lit seals stay lit.
     Unbottled      (5-6 BONUS, hidden, never for sale): the genie leaves the lamp and the lamp's body stretches: 6 reels x
                    7 rows (117,649 ways). 5 free spins, all seals start lit at x2 · x5 · x10, and before every free spin
                    one seal doubles (bottom, middle, top, bottom, middle; a seal goes up to x20 at most): x200, x400,
                    x800, x1600, x3200. The genie's contract: Unbottled pays at least T.floor bets (round total, the
                    spin that started it included); a round below it is topped up, and the book says so.
   3+ BONUS in a free spin of Three Wishes or Master Wish add 3 spins (30 spins at most) and DOUBLE the value of every seal
   (lit or dark). Unbottled has no BONUS symbols.

   Modes: base (1x) · rubthelamp (Ante: BONUS lands more often) · onewish · threewishes · masterwish (a spin with exactly
   3 / 4 BONUS, then the bonus) · mysterylamp (one paid spin: BONUS symbols land and their number picks the bonus,
   3 Three Wishes / 4 Master Wish / 5 Unbottled, exact published shares, never empty; reels 1 and 2 always show a BONUS
   and the BONUS that land on reels 3-6 decide the outcome).

   Layered ids ("katmanli kimlikler"): id = layer * KATMAN_BOYU + n. A layer fixes the number of BONUS symbols the opening
   spin shows (drawn FIRST, from the mode's table), so rare boards get many rounds and still enter the table with their
   EXACT natural probability (katmanlar(mode).olasilik). Nothing else is conditioned; every round is a natural round.
   Event list and fields: math/OLAYLAR.md.                                                                              */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 500000,                                   // 5,000x (brand rule)
    // per-cell weights of the regular symbols and WILD (WILD never on reel 1, one per reel at most); every cell is drawn on its own
    weight: {
      base:      { L1: 100, L2: 100, L3: 96, L4: 92, L5: 88, H5: 62, H4: 56, H3: 50, H2: 44, H1: 38, WILD: 3.6 },
      wish:      { L1: 100, L2: 100, L3: 96, L4: 92, L5: 88, H5: 62, H4: 56, H3: 50, H2: 44, H1: 38, WILD: 14 },
      three:     { L1: 100, L2: 100, L3: 96, L4: 92, L5: 88, H5: 62, H4: 56, H3: 50, H2: 44, H1: 38, WILD: 3.5 },
      master:    { L1: 100, L2: 100, L3: 96, L4: 92, L5: 88, H5: 62, H4: 56, H3: 50, H2: 44, H1: 38, WILD: 3 },
      unbottled: { L1: 100, L2: 100, L3: 96, L4: 92, L5: 88, H5: 62, H4: 56, H3: 50, H2: 44, H1: 38, WILD: 12 },
    },
    // pay PER WAY for 3, 4, 5, 6 of a kind, in 1/100 of the bet
    pay: {
      L1: [1, 1, 2, 3], L2: [1, 1, 2, 3], L3: [1, 2, 2, 4], L4: [1, 2, 3, 4], L5: [1, 2, 3, 5],
      H5: [2, 3, 4, 6], H4: [2, 3, 5, 8], H3: [3, 4, 6, 10], H2: [3, 5, 8, 12], H1: [4, 6, 10, 15],
    },
    // relative weight of 0..6 reels showing a BONUS on a spin
    lamps: {
      base: [1000000, 300000, 50000, 1050, 32, 2.8, 0.2],
      ante: [1000000, 380000, 110000, 14900, 376, 28, 2],
      fs:   [10000, 2500, 300, 5, 0.2, 0, 0],
    },
    seals: { base: [2, 3, 5], wish: [5, 10, 10], three: [2, 5, 10], master: [5, 5, 10], unbottled: [2, 5, 10] },
    spins: { three: 10, master: 12, unbottled: 5 },
    retrigger: 3, maxSpins: 30,
    unbottled: { rows: 7, order: [0, 1, 2], sealMax: 20 },
    floor: 45000,                                     // Unbottled pays at least 450x (round total), in 1/100 bet
    mystery: { three: 0.60, master: 0.32, unbottled: 0.08 },
    cost: { base: 1, rubthelamp: 2, onewish: 100, threewishes: 100, masterwish: 300, mysterylamp: 300 },
  };

  // ---------------- configuration ----------------
  const COLS = 6, ROWS = 6;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];   // ascending value
  const WILD = 'WILD', BONUS = 'BONUS';
  const RANK = {}; REG.forEach((s, i) => { RANK[s] = i; });
  const MODES = {
    base:        { cost: T.cost.base,        label: 'Base game' },
    rubthelamp:  { cost: T.cost.rubthelamp,  label: 'Rub the Lamp' },
    onewish:     { cost: T.cost.onewish,     label: 'One Wish' },
    threewishes: { cost: T.cost.threewishes, label: 'Three Wishes' },
    masterwish:  { cost: T.cost.masterwish,  label: 'Master Wish' },
    mysterylamp: { cost: T.cost.mysterylamp, label: 'Mystery Lamp' },
  };
  const KIND_LABEL = { three: 'Three Wishes', master: 'Master Wish', unbottled: 'Unbottled' };
  const MODE_SALT = { base: 911, rubthelamp: 919, onewish: 929, threewishes: 937, masterwish: 941, mysterylamp: 947 };
  const WINCAP = T.wincap;
  const KATMAN_BOYU = 10000000;
  const kindFor = n => (n >= 5 ? 'unbottled' : n === 4 ? 'master' : n === 3 ? 'three' : null);

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) {
    let h = (Math.imul(id >>> 0, 2654435761) ^ Math.imul(MODE_SALT[mode] || 1, 40503) ^ Math.imul(Math.floor(id / 4294967296) + 1, 97)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0x2c1b3c6d) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------------- tables ----------------
  let TAB = {};
  function pool(phase, reel) {                        // cumulative weights of a fresh cell on reel 1 (no WILD) or reels 2-6
    const id = phase + (reel === 0 ? ':1' : ':n'); if (TAB[id]) return TAB[id];
    const W = T.weight[phase], syms = [], cum = []; let tot = 0;
    for (const s of REG) { tot += W[s]; syms.push(s); cum.push(tot); }
    if (reel > 0 && W.WILD > 0) { tot += W.WILD; syms.push(WILD); cum.push(tot); }
    return (TAB[id] = { syms, cum, tot });
  }
  function lampPmf(key) {
    const id = 'l:' + key; if (TAB[id]) return TAB[id];
    const w = T.lamps[key]; let tot = 0; for (const x of w) tot += x;
    return (TAB[id] = w.map(x => x / tot));
  }

  // ---------------- layers ----------------
  // base / ante: the number of BONUS reels of the opening spin: 0-2 'dogal', 3 'three', 4 'master', 5-6 'unbottled'.
  // mysterylamp: one layer per outcome (exact published shares). onewish / threewishes / masterwish: one layer.
  const LAYER_RANGE = { dogal: [0, 2], three: [3, 3], master: [4, 4], unbottled: [5, 6] };
  const PAT = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (PAT[mode]) return PAT[mode];
    let list;
    if (mode === 'base' || mode === 'rubthelamp') {
      const p = lampPmf(mode === 'base' ? 'base' : 'ante');
      list = ['dogal', 'three', 'master', 'unbottled'].map(ad => { const [lo, hi] = LAYER_RANGE[ad]; let s = 0; for (let n = lo; n <= hi; n++) s += p[n]; return { ad, lo, hi, olasilik: s }; });
    } else if (mode === 'mysterylamp') {
      list = ['three', 'master', 'unbottled'].map(ad => ({ ad, lo: ad === 'three' ? 3 : ad === 'master' ? 4 : 5, hi: ad === 'three' ? 3 : ad === 'master' ? 4 : 5, olasilik: T.mystery[ad] }));
    } else if (mode === 'threewishes') list = [{ ad: 'three', lo: 3, hi: 3, olasilik: 1 }];
    else if (mode === 'masterwish') list = [{ ad: 'master', lo: 4, hi: 4, olasilik: 1 }];
    else list = [{ ad: 'wish', lo: 0, hi: 0, olasilik: 1 }];
    list.forEach((k, i) => { k.taban = i * KATMAN_BOYU; });
    return (PAT[mode] = list);
  }
  const katmanOf = (mode, id) => { const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode)[k]; if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode); return L; };

  // ---------------- draws ----------------
  function drawCount(rnd, key, lo, hi) {
    if (lo === hi) return lo;
    const p = lampPmf(key); let tot = 0;
    for (let n = lo; n <= hi; n++) tot += p[n];
    let x = rnd() * tot, last = lo;
    for (let n = lo; n <= hi; n++) { if (p[n] > 0) { last = n; x -= p[n]; if (x < 0) return n; } }
    return last;
  }
  function pickCols(rnd, k) {
    const a = [0, 1, 2, 3, 4, 5];
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rnd() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k).sort((x, y) => x - y);
  }
  // Mystery Lamp: reels 1 and 2 always hold a BONUS, the other k - 2 go to distinct reels among 3-6
  function pickColsMystery(rnd, k) {
    const a = [2, 3, 4, 5];
    for (let i = 0; i < k - 2; i++) { const j = i + Math.floor(rnd() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return [0, 1].concat(a.slice(0, k - 2).sort((x, y) => x - y));
  }
  function pickSym(rnd, P) { const x = rnd() * P.tot; for (let i = 0; i < P.cum.length; i++) if (x < P.cum[i]) return P.syms[i]; return P.syms[P.syms.length - 1]; }
  // board[c][r] (c = reel 0..5 left to right, r = row 0 = top). lampCols: the reels that show a BONUS.
  function drawBoard(rnd, phase, rows, lampCols) {
    const board = [];
    for (let c = 0; c < COLS; c++) {
      const col = new Array(rows);
      let P = pool(phase, c);
      const lr = lampCols.indexOf(c) >= 0 ? Math.floor(rnd() * rows) : -1;
      for (let r = 0; r < rows; r++) {
        if (r === lr) { col[r] = BONUS; continue; }
        col[r] = pickSym(rnd, P);
        if (col[r] === WILD) P = pool(phase, 0);          // one WILD per reel at most: the rest of the reel draws without it
      }
      board.push(col);
    }
    return board;
  }

  // ---------------- ways ----------------
  // paths of a board: [{ sym, n, ways, pay, win, cells }], sorted biggest win first (ties: higher symbol first)
  function evaluate(board) {
    const rows = board[0].length, out = [];
    const seen = {};
    for (let r = 0; r < rows; r++) {
      const sym = board[0][r]; if (RANK[sym] === undefined || seen[sym]) continue; seen[sym] = 1;
      let ways = 1, n = 0; const counts = [];
      for (let c = 0; c < COLS; c++) {
        let k = 0; const col = board[c];
        for (let q = 0; q < rows; q++) if (col[q] === sym || (c > 0 && col[q] === WILD)) k++;
        if (!k) break;
        counts.push(k); ways *= k; n++;
      }
      if (n < 3) continue;
      const pay = T.pay[sym][n - 3], cells = [];
      for (let c = 0; c < n; c++) for (let q = 0; q < rows; q++) if (board[c][q] === sym || (c > 0 && board[c][q] === WILD)) cells.push([c, q]);
      out.push({ sym, n, ways, pay, win: pay * ways, cells });
    }
    out.sort((a, b) => b.win - a.win || RANK[b.sym] - RANK[a.sym]);
    return out;
  }
  const lampCells = board => { const out = []; board.forEach((col, c) => col.forEach((s, r) => { if (s === BONUS) out.push([c, r]); })); return out; };
  const product = seals => seals.reduce((m, s) => m * (s.lit ? s.v : 1), 1);
  const sealState = seals => seals.map(s => ({ v: s.v, lit: s.lit }));

  // ---------------- one spin ----------------
  // S: { phase, rows, lampCols, seals, keep (lit seals stay lit), sure (redraw until a path wins), gameType }
  function playSpin(rnd, ev, S, ctx) {
    let board, paths;
    for (;;) {
      board = drawBoard(rnd, S.phase, S.rows, S.lampCols);
      paths = evaluate(board);
      if (!S.sure || paths.length) break;
    }
    if (!S.keep) for (const s of S.seals) s.lit = false;
    const lamps = []; for (let c = 0; c < COLS; c++) lamps.push(S.lampCols.indexOf(c) >= 0 ? 1 : 0);
    const reveal = { type: 'reveal', gameType: S.gameType, rows: S.rows, board, lamps, seals: sealState(S.seals), mult: product(S.seals) };
    if (S.mystery) reveal.mystery = true;
    ev.push(reveal);
    if (!paths.length) return { win: 0, lamps: lampCells(board), capped: false };
    let raw = 0;
    const light = [];
    for (const p of paths) {
      raw += p.win;
      const k = S.seals.findIndex(s => !s.lit);
      if (k >= 0) { S.seals[k].lit = true; p.light = k; light.push(k); } else p.light = null;
    }
    const mult = product(S.seals), win = raw * mult;
    ev.push({ type: 'win', paths, raw, light, seals: sealState(S.seals), mult, spinWin: win });
    const capped = ctx.total + win >= WINCAP;
    return { win, lamps: lampCells(board), capped };
  }

  // ---------------- free spins ----------------
  function playBonus(rnd, ev, kind, cells, ctx) {
    const vals = T.seals[kind], seals = vals.map(v => ({ v, lit: kind === 'unbottled' }));
    const rows = kind === 'unbottled' ? T.unbottled.rows : ROWS;
    const start = ctx.total;
    let left = T.spins[kind], n = 0, capped = false;
    ev.push({ type: 'fsTrigger', kind, name: KIND_LABEL[kind], cells, spins: left, rows, seals: sealState(seals), mult: product(seals) });
    while (left > 0) {
      left--; n++;
      ev.push({ type: 'fsSpin', n, left });
      if (kind === 'unbottled') {
        const U = T.unbottled, k = U.order[(n - 1) % U.order.length], from = seals[k].v, to = Math.min(U.sealMax, from * 2);
        seals[k].v = to;
        ev.push({ type: 'sealUp', seal: k, from, to, seals: sealState(seals), mult: product(seals) });
      }
      const lampN = kind === 'unbottled' ? 0 : drawCount(rnd, 'fs', 0, COLS);
      const r = playSpin(rnd, ev, { phase: kind, rows, lampCols: pickCols(rnd, lampN), seals, keep: true, gameType: 'freegame' }, ctx);
      if (r.capped) { capped = true; break; }
      ctx.total += r.win;
      if (kind !== 'unbottled' && r.lamps.length >= 3) {
        const add = Math.max(0, Math.min(T.retrigger, T.maxSpins - n - left));
        // 3+ BONUS: +3 spins (30 at most) and every seal doubles its value (lit or dark)
        for (const s of seals) s.v *= 2;
        left += add;
        ev.push({ type: 'addSpins', cells: r.lamps, add, left, seals: sealState(seals), mult: product(seals) });
      }
    }
    if (capped) { ctx.total = WINCAP; ctx.capped = true; ev.push({ type: 'wincap', win: WINCAP }); }
    else if (kind === 'unbottled' && ctx.total < T.floor) {
      ev.push({ type: 'contractFloor', from: ctx.total, to: T.floor, add: T.floor - ctx.total });
      ctx.total = T.floor;
    }
    ev.push({ type: 'fsEnd', kind, spins: n, win: ctx.total - start, seals: sealState(seals), mult: product(seals) });
  }

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const L = katmanOf(mode, id), rnd = prng(seedOf(mode, id)), ev = [];
    const ctx = { total: 0, capped: false };
    if (mode === 'onewish') {
      const seals = T.seals.wish.map(v => ({ v, lit: true }));
      ev.push({ type: 'wish', seals: sealState(seals), mult: product(seals) });
      const r = playSpin(rnd, ev, { phase: 'wish', rows: ROWS, lampCols: [], seals, keep: true, sure: true, gameType: 'basegame' }, ctx);
      if (r.capped) { ctx.total = WINCAP; ev.push({ type: 'wincap', win: WINCAP }); } else ctx.total = r.win;
      ev.push({ type: 'finalWin', win: ctx.total });
      return { id, payoutMultiplier: ctx.total, events: ev };
    }
    const key = mode === 'rubthelamp' ? 'ante' : 'base';
    const nLamps = drawCount(rnd, key, L.lo, L.hi);
    const seals = T.seals.base.map(v => ({ v, lit: false }));
    const r = playSpin(rnd, ev, { phase: 'base', rows: ROWS, lampCols: mode === 'mysterylamp' ? pickColsMystery(rnd, nLamps) : pickCols(rnd, nLamps), seals, keep: false, gameType: 'basegame', mystery: mode === 'mysterylamp' }, ctx);
    if (r.capped) { ctx.total = WINCAP; ctx.capped = true; ev.push({ type: 'wincap', win: WINCAP }); }
    else {
      ctx.total = r.win;
      const kind = kindFor(r.lamps.length);
      if (kind) {
        ev.push({ type: 'trigger', cells: r.lamps, count: r.lamps.length, kind });
        playBonus(rnd, ev, kind, r.lamps, ctx);
      }
    }
    ev.push({ type: 'finalWin', win: ctx.total });
    return { id, payoutMultiplier: ctx.total, events: ev };
  }

  const _reset = () => { TAB = {}; for (const k in PAT) delete PAT[k]; for (const m in MODES) MODES[m].cost = T.cost[m]; };
  const API = {
    T, COLS, ROWS, REG, WILD, BONUS, MODES, KIND_LABEL, WINCAP, KATMAN_BOYU, katmanlar, katmanOf, evaluate, playRound, kindFor, lampPmf, _reset,
    SYMBOLS: REG.concat([WILD, BONUS]),
  };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
