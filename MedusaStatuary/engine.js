/* Medusa Statuary game engine — AsteraWorks (AW31)
   One deterministic source of truth for the game rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   Board: 6 columns x 5 rows (board[c][r], r = 0 is the top row).
   Pay rule ("run pay"): the 5 rows (6 cells) and the 6 columns (5 cells) are 11 lines. A line pays ONE run of 3, 4, 5 or 6
   equal symbols side by side (the run may start anywhere on the line); a cell can pay in its row and in its column.
   WILD substitutes for every regular symbol; a run made only of WILDs pays as the top symbol (H1). BONUS never pays.
   Statues (the core of the game): after a win, Medusa looks at the board and every freshly landed symbol of a paying run
   turns to stone where it stands. A statue keeps its symbol (a stone WILD stays wild) and a plinth with a multiplier from
   the ladder x2 x3 x5 x10 x25 x50 x100 x250 x500. Statues that took part in the win climb up the ladder.
   Then every cell that is not a statue spins again (a respin). A run only pays when it holds at least one freshly landed
   symbol, and it is paid times the SUM of the plinths of the statues inside it (no statue = x1).
   Base game: the respins go on while every respin turns at least one new statue; the first respin that turns none ends the
   round and the statues crumble. BONUS symbols land only on the paid spin (one per column at most) and hold their cells
   until the round's respins are over: 3 = Stone Garden, 4 = Gorgon Glare, 5 or 6 = Unveiled.
   Bonuses (hold and respin, the statues stay until the bonus ends; no BONUS symbols land in a bonus):
     Stone Garden   3 respins; every respin that turns a new statue sets the count back to 3.
     Gorgon Glare   3 respins as above; the garden opens with 3 stone WILD statues already standing (separate columns).
     Unveiled       hidden, never for sale. 4 respins; the middle row opens as 6 stone WILD statues and statues climb two
                    steps instead of one.
     A bonus ends when the count runs out or no cell is left to spin.
   One Glance (menu, one spin): the paid spin lands a whole row of WILDs (rows 2-4), so it always pays; its respins play out
   as in the base game, with bigger plinths and no BONUS.
   Mystery Stare (menu): one spin whose BONUS symbols decide: 2 = no bonus, 3 = Stone Garden, 4 = Gorgon Glare, 5 = Unveiled;
   the shares are exact and published. Every Mystery spin, the empty one too, lands a BONUS on columns 1 and 2 (owner rule,
   2 Dec 2026: two BONUS in view, then the other reels hold the tension); the extra BONUS of a bonus land on columns 3-6.
   Max win 10,000x: the round ends there.                                                                                  */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    // symbol weights for a freshly landed regular symbol (the same in every mode)
    weight: { L1: 15, L2: 15, L3: 14, L4: 14, L5: 13, H4: 10, H3: 9, H2: 7, H1: 5 },
    // run pays for 3, 4, 5, 6 in a row, in 1/100 of the bet. A WILD-only run pays as H1. Columns hold 5 cells (no 6).
    pay: {
      L1: [5, 10, 20, 60], L2: [5, 10, 20, 60], L3: [5, 10, 25, 80], L4: [5, 15, 30, 80], L5: [10, 15, 30, 100],
      H4: [10, 20, 50, 200], H3: [15, 25, 60, 300], H2: [15, 30, 80, 1000], H1: [20, 50, 100, 2500],
    },
    ladder: [2, 3, 5, 10, 25, 50, 100, 250, 500, 1000],
    // plinth of a new statue (and of the stone WILDs a bonus opens with): probabilities over the ladder, by game state
    plinth: {
      base:     [0.875, 0.103, 0.018, 0.003, 0.0005, 0.00012, 0.00003, 0.00001, 0.000005, 0.000002],
      glance:   [0, 0.19, 0.29, 0.28, 0.14, 0.065, 0.026, 0.0075, 0.002, 0.0006],
      garden:   [0.855, 0.122, 0.0188, 0.0035, 0.0008, 0.0003, 0.0001, 0.00005, 0.00003, 0.00002],
      glare:    [0.33, 0.30, 0.205, 0.099, 0.042, 0.016, 0.006, 0.0019, 0.0005, 0.0002],
      unveiled: [0, 0, 0, 0, 0.52, 0.30, 0.13, 0.04, 0.008, 0.002],
    },
    wild: { base: 0.012, glance: 0.012, garden: 0.02, glare: 0.02, unveiled: 0.02 },   // chance a fresh cell lands a WILD
    climb: { base: 1, glance: 1, garden: 1, glare: 1, unveiled: 2 },                  // ladder steps for a statue in a win
    scatter: { base: 0.058, hiss: 0.108 },          // chance that a column shows a BONUS on the paid spin
    bonus: {
      // respins: the count (back to full on every new statue) · startWilds: stone WILDs on separate random columns ·
      // wildCol: one whole column of stone WILDs (one of these columns) · wildRow: one whole row of stone WILDs ·
      // floor: the bonus pays at least this (1/100 bet; topped up at the end, shown on screen)
      garden:   { respins: 3, startWilds: 2, wildCol: null, wildRow: -1, floor: 0 },
      glare:    { respins: 3, startWilds: 0, wildCol: [1, 2, 3, 4], wildRow: -1, floor: 0 },
      unveiled: { respins: 4, startWilds: 0, wildCol: null, wildRow: 2, floor: 30000 },
    },
    glanceRows: [1, 2, 3],                          // One Glance: the WILD row is one of these (rows 2-4 on screen)
    combine: 'sum',                                 // statues of one run: 'sum' or 'product' of their plinths
    petrify: 'one',                                 // 'one' = Medusa turns ONE fresh symbol of every paying run to stone
    mystery: { kinds: ['none', 'garden', 'glare', 'unveiled'], p: [0.25, 0.33, 0.34, 0.08], emptyBonus: 2 },   // empty = 2 BONUS (columns 1-2)
  };

  // ---------------- configuration ----------------
  const COLS = 6, ROWS = 5, CELLS = COLS * ROWS;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];   // lowest to highest
  const RANK = REG.slice().reverse();                                 // highest first (tie order)
  const TOP = 'H1';
  const WINCAP = 1000000;                                             // 10,000x bet
  const MODES = {
    base:    { cost: 1,   label: 'Base game' },
    hiss:    { cost: 3,   label: 'Hiss' },
    glance:  { cost: 100, label: 'One Glance' },
    garden:  { cost: 100, label: 'Stone Garden' },
    glare:   { cost: 300, label: 'Gorgon Glare' },
    mystery: { cost: 300, label: 'Mystery Stare' },
  };
  const BONUS_NAMES = { garden: 'Stone Garden', glare: 'Gorgon Glare', unveiled: 'Unveiled' };
  const MODE_SALT = { base: 19, hiss: 41, glance: 59, garden: 71, glare: 83, mystery: 101 };
  const KIND_BY_SCATTERS = n => (n >= 5 ? 'unveiled' : n === 4 ? 'glare' : 'garden');
  const SCATTERS_OF = { garden: 3, glare: 4, unveiled: 5 };

  // Layered ids: rare outcomes get their own id range; math/run.js gives every layer its exact natural probability.
  // Ids of layer k run from k * STEP + 1.
  const STEP = 10000000, KATMAN_BOYU = STEP;
  const STRATA = {
    spin:    [{ key: 'none' }, { key: 'garden', n: 3 }, { key: 'glare', n: 4 }, { key: 'unveiled', n: 5 }],
    mystery: T.mystery.kinds.map(k => ({ key: k })),
    buy:     [{ key: 'all' }],
  };
  const isSpin = mode => mode === 'base' || mode === 'hiss';
  const strataFor = mode => (mode === 'mystery' ? STRATA.mystery : isSpin(mode) ? STRATA.spin : STRATA.buy);
  const stratumOf = (mode, id) => Math.floor((id - 1) / STEP);
  const scatterRate = mode => (mode === 'hiss' ? T.scatter.hiss : T.scatter.base);
  const BIN = [1, 6, 15, 20, 15, 6, 1];
  // P(k of the 6 columns show a BONUS), k = 0..6
  function scatterDist(q) { const out = []; for (let k = 0; k <= COLS; k++) out.push(BIN[k] * Math.pow(q, k) * Math.pow(1 - q, COLS - k)); return out; }
  function strataShares(mode) {
    if (mode === 'mystery') return T.mystery.p.slice();
    if (!isSpin(mode)) return [1];
    const d = scatterDist(scatterRate(mode));
    return [d[0] + d[1] + d[2], d[3], d[4], d[5] + d[6]];
  }
  // the template interface: katmanlar(mode) -> [{ ad, taban, olasilik }]
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    const sh = strataShares(mode);
    return strataFor(mode).map((s, k) => ({ ad: s.key, taban: k * STEP, olasilik: sh[k] }));
  }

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
  function pickIdx(rng, p) { let x = rng(); for (let i = 0; i < p.length; i++) { x -= p[i]; if (x < 0) return i; } return p.length - 1; }
  let SYM_CUM = null;
  function pickSym(rng) { const x = rng(); for (let i = 0; i < SYM_CUM.length; i++) if (x < SYM_CUM[i]) return REG[i]; return REG[REG.length - 1]; }
  function pickCols(rng, k) {                       // k distinct columns, uniformly
    const a = [0, 1, 2, 3, 4, 5];
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (COLS - i)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a.slice(0, k).sort((x, y) => x - y);
  }
  // 0, 1 or 2 BONUS with the natural odds of the no-bonus layer
  function lowScatters(rng, q) { const d = scatterDist(q), x = rng() * (d[0] + d[1] + d[2]); return x < d[0] ? 0 : x < d[0] + d[1] ? 1 : 2; }
  // Mystery Stare only: columns 0 and 1 always show a BONUS; the other n - 2 BONUS columns are drawn uniformly from columns 2-5
  function mysteryCols(rng, n) {
    const a = [2, 3, 4, 5], k = n - 2;
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (a.length - i)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return [0, 1].concat(a.slice(0, k).sort((x, y) => x - y));
  }

  // ---------------- wins ----------------
  const isWild = t => t === 'W';
  let PRODUCT = T.combine === 'product';
  // line 0..4 = rows top to bottom (cells left to right), line 5..10 = columns left to right (cells top to bottom)
  const lineLen = line => (line < ROWS ? COLS : ROWS);
  const lineCell = (line, i) => (line < ROWS ? [i, line] : [line - ROWS, i]);
  /* best qualifying run on every line. g[c][r] = symbol ('S' for a BONUS), st[c][r] = plinth of a statue (0 = fresh).
     A run of s-or-WILD (3+, holds an s; a WILD-only run counts as H1) qualifies when it holds a fresh symbol; its win is
     pay x (sum of the plinths inside it, or 1). The line pays its best qualifying run (ties: the higher symbol).        */
  function lineWins(g, st) {
    const out = [];
    for (let line = 0; line < ROWS + COLS; line++) {
      const L = lineLen(line), t = [], m = [];
      for (let i = 0; i < L; i++) { const [c, r] = lineCell(line, i); t.push(g[c][r]); m.push(st[c][r]); }
      let best = null;
      for (const s of RANK) {
        let i = 0;
        while (i < L) {
          if (!(t[i] === s || isWild(t[i]))) { i++; continue; }
          let j = i, has = false, fresh = false, M = 0;
          while (j < L && (t[j] === s || isWild(t[j]))) {
            if (t[j] === s || s === TOP) has = true;
            if (!m[j]) fresh = true; else M = !M ? m[j] : PRODUCT ? M * m[j] : M + m[j];
            j++;
          }
          const n = j - i;
          if (n >= 3 && has && fresh) {
            const pay = T.pay[s][n - 3], mult = M || 1, win = pay * mult;
            if (!best || win > best.win) best = { line, sym: s, n, start: i, pay, mult, win };
          }
          i = j;
        }
      }
      if (best) {
        best.cells = []; for (let k = best.start; k < best.start + best.n; k++) best.cells.push(lineCell(line, k));
        out.push(best);
      }
    }
    return out;
  }

  // ---------------- one board (a round's spin and its respins, or a whole bonus) ----------------
  const copy = g => g.map(col => col.slice());
  const statueList = (g, st) => { const out = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (st[c][r]) out.push({ c, r, sym: g[c][r], mult: st[c][r] }); return out; };
  const emptyGrid = v => { const g = []; for (let c = 0; c < COLS; c++) { const col = []; for (let r = 0; r < ROWS; r++) col.push(v); g.push(col); } return g; };
  const up = (v, k) => { let i = T.ladder.indexOf(v); i = Math.min(T.ladder.length - 1, i + k); return T.ladder[i]; };
  // plinth tables are normalised once, so a table that does not add up to exactly 1 cannot spill onto the top step
  let PLINTH = null;
  // derived tables (built from T once; math/probe.js calls it again after trying other numbers)
  function retune() {
    let s = 0; const tot = REG.reduce((a, k) => a + T.weight[k], 0); SYM_CUM = REG.map(k => (s += T.weight[k] / tot));
    PRODUCT = T.combine === 'product';
    PLINTH = {}; for (const k of Object.keys(T.plinth)) { const a = T.plinth[k], t = a.reduce((x, y) => x + y, 0); PLINTH[k] = a.map(x => x / t); }
  }
  retune();
  const plinth = (rng, state) => T.ladder[pickIdx(rng, PLINTH[state])];

  /* plays the board until it stops. opt:
       state     plinth / wild / climb table ('base' | 'glance' | 'garden' | 'glare' | 'unveiled')
       respins   0 = base rule (respin only after a new statue), n = bonus rule (count of n, back to n on a new statue)
       scatters  columns that show a BONUS on the first spin (base rounds only)
       wildRow   row that lands all WILDs on the first spin (One Glance)
       stones    statues standing before the first spin: [{ c, r, sym, mult }]
     returns { win, capped, scatters: [[c, r]], steps, statues }                                                       */
  function playBoard(ctx, ev, total, opt) {
    const rng = ctx.rng, state = opt.state, wildP = T.wild[state], climb = T.climb[state], fs = opt.respins > 0;
    const g = emptyGrid(''), st = emptyGrid(0);
    for (const s of opt.stones || []) { g[s.c][s.r] = s.sym; st[s.c][s.r] = s.mult; }
    let win = 0, capped = false, steps = 0, left = opt.respins;
    const scat = [];
    while (true) {
      // land fresh symbols on every cell that is not a statue (BONUS cells hold during the round's respins)
      const fresh = [];
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (!st[c][r] && g[c][r] !== 'S') fresh.push([c, r]);
      if (!fresh.length) break;
      if (steps === 0 && opt.scatters) for (const c of opt.scatters) { const r = Math.floor(rng() * ROWS); g[c][r] = 'S'; scat.push([c, r]); }
      for (const [c, r] of fresh) {
        if (g[c][r] === 'S') continue;
        if (steps === 0 && opt.wildRow === r) g[c][r] = 'W';
        else g[c][r] = rng() < wildP ? 'W' : pickSym(rng);
      }
      if (fs) left--;
      if (ev) {
        const e = { type: 'reveal', gameType: fs ? 'freegame' : 'basegame', step: steps, board: copy(g), plinths: copy(st) };
        if (steps === 0 && opt.scatters) { e.bonus = scat.map(x => x.slice()); e.bonusPerCol = [0, 0, 0, 0, 0, 0]; for (const [c] of scat) e.bonusPerCol[c] = 1; }
        if (fs) e.left = left;
        ev.push(e);
      }
      steps++;
      const lines = lineWins(g, st);
      if (lines.length) {
        let sw = 0; for (const l of lines) sw += l.win;
        let pay = sw;
        if (total.v + win + pay >= WINCAP) { pay = WINCAP - total.v - win; capped = true; }
        win += pay;
        if (ev) {
          for (const l of lines) delete l.start;
          ev.push({ type: 'win', lines, spinWin: sw, paid: pay, total: total.v + win });
        }
        if (ctx.stat) { for (const l of lines) { ctx.stat.lineWin += l.win; if (l.mult >= 25) ctx.stat.bigMultWin += l.win; if (l.mult > ctx.stat.maxMult) ctx.stat.maxMult = l.mult; } }
        if (capped) break;
        // Medusa looks: fresh cells of the paying runs turn to stone, statues of the paying runs climb (once per respin)
        const newSet = new Map(), climbSet = new Map();
        for (const l of lines) {
          const fr = [];
          for (const [c, r] of l.cells) { const k = c * ROWS + r; if (st[c][r]) climbSet.set(k, [c, r]); else fr.push([c, r]); }
          if (T.petrify === 'all') for (const [c, r] of fr) newSet.set(c * ROWS + r, [c, r]);
          else { const [c, r] = fr[Math.floor(rng() * fr.length)]; newSet.set(c * ROWS + r, [c, r]); l.stone = [c, r]; }
        }
        const climbs = [], made = [];
        for (const [c, r] of climbSet.values()) { const from = st[c][r], to = up(from, climb); st[c][r] = to; climbs.push({ c, r, from, to }); }
        for (const [c, r] of newSet.values()) { const v = plinth(rng, state); st[c][r] = v; made.push({ c, r, sym: g[c][r], mult: v }); }
        if (ev) ev.push({ type: 'petrify', cells: made, climbs });
        if (fs) left = opt.respins;
      } else if (!fs || left <= 0) break;
      if (fs && left <= 0) break;
    }
    return { win, capped, scatters: scat, steps, statues: statueList(g, st) };
  }

  // ---------------- bonus ----------------
  function playBonus(ctx, ev, kind, total) {
    const K = T.bonus[kind], rng = ctx.rng, stones = [];
    if (K.wildRow >= 0) for (let c = 0; c < COLS; c++) stones.push({ c, r: K.wildRow, sym: 'W', mult: plinth(rng, kind) });
    if (K.wildCol) { const c = K.wildCol[Math.floor(rng() * K.wildCol.length)]; for (let r = 0; r < ROWS; r++) stones.push({ c, r, sym: 'W', mult: plinth(rng, kind) }); }
    if (K.startWilds) for (const c of pickCols(rng, K.startWilds)) stones.push({ c, r: Math.floor(rng() * ROWS), sym: 'W', mult: plinth(rng, kind) });
    if (ev) ev.push({ type: 'fsTrigger', kind, name: BONUS_NAMES[kind], respins: K.respins, statues: stones.map(s => Object.assign({}, s)), climb: T.climb[kind] });
    const r = playBoard(ctx, ev, total, { state: kind, respins: K.respins, stones });
    let win = r.win, capped = r.capped;
    // Unveiled's written floor: a garden that paid less than the floor is topped up to it (shown on screen)
    if (!capped && K.floor && win < K.floor) {
      const to = Math.min(K.floor, WINCAP - total.v);
      if (ev) ev.push({ type: 'floor', kind, from: win, to });
      win = to; if (total.v + win >= WINCAP) capped = true;
      if (ctx.stat) ctx.stat.floored = 1;
    }
    if (capped && ev) ev.push({ type: 'wincap', win: WINCAP });
    if (ev) ev.push({ type: 'fsEnd', kind, name: BONUS_NAMES[kind], win, steps: r.steps, statues: r.statues });
    total.v += win; if (capped) total.capped = true;
    if (ctx.stat) { ctx.stat.kind = kind; ctx.stat.fsWin = win; ctx.stat.fsSteps = r.steps; ctx.stat.fsStatues = r.statues.length; }
  }

  // ---------------- a full round ----------------
  // lite = true: the same random draws, no events (payoutMultiplier only), used by the math build to search many ids fast
  function playRound(mode, id, lite) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    const st = stratumOf(mode, id), S = strataFor(mode);
    if (!Number.isSafeInteger(id) || id < 1 || st >= S.length) throw new Error('id outside the layers of ' + mode + ': ' + id);
    const rng = mulberry32(seedFor(mode, id));
    const ctx = { rng, stat: { kind: 'none', fsWin: 0, fsSteps: 0, fsStatues: 0, lineWin: 0, bigMultWin: 0, maxMult: 1, baseWin: 0, baseSteps: 0 } };
    const ev = lite ? null : [], total = { v: 0, capped: false };
    const q = scatterRate(mode);
    // the paid spin: a base round (spin + respins) with n BONUS columns; then the bonus it starts, if any
    const baseRound = (n, state, wildRow, cols) => {
      const r = playBoard(ctx, ev, total, { state, respins: 0, scatters: cols || pickCols(rng, n), wildRow });
      total.v += r.win; ctx.stat.baseWin = r.win; ctx.stat.baseSteps = r.steps;
      if (r.capped) { total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); return; }
      if (ev && r.win > 0) ev.push({ type: 'spinEnd', win: r.win, steps: r.steps });
      if (r.scatters.length >= 3) {
        const k = KIND_BY_SCATTERS(r.scatters.length);
        if (ev) ev.push({ type: 'trigger', kind: k, name: BONUS_NAMES[k], cells: r.scatters });
        playBonus(ctx, ev, k, total);
      }
    };
    if (mode === 'glance') {
      const row = T.glanceRows[Math.floor(rng() * T.glanceRows.length)];
      if (ev) ev.push({ type: 'glance', row });
      const r = playBoard(ctx, ev, total, { state: 'glance', respins: 0, wildRow: row });
      total.v += r.win; ctx.stat.baseWin = r.win; ctx.stat.baseSteps = r.steps;
      if (r.capped) { total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); }
      else if (ev) ev.push({ type: 'spinEnd', win: r.win, steps: r.steps });
    } else if (mode === 'mystery') {
      const kind = S[st].key;
      if (ev) ev.push({ type: 'mystery', kind, index: st, shares: T.mystery.p.slice() });
      const n = kind === 'none' ? T.mystery.emptyBonus : SCATTERS_OF[kind];
      baseRound(n, 'base', undefined, mysteryCols(rng, n));
    } else if (mode === 'garden' || mode === 'glare') {
      baseRound(SCATTERS_OF[mode], 'base');
    } else {
      // base game and Hiss: the layer fixes how many columns show a BONUS; everything else is drawn as usual
      const n = S[st].n ? (S[st].n === 5 ? (rng() < scatterDist(q)[6] / (scatterDist(q)[5] + scatterDist(q)[6]) ? 6 : 5) : S[st].n) : lowScatters(rng, q);
      baseRound(n, 'base');
    }
    const pm = Math.min(WINCAP, total.v);
    if (lite) return { id, payoutMultiplier: pm, stat: ctx.stat };
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  const API = { T, playRound, MODES, BONUS_NAMES, REG, RANK, TOP, PAYTABLE: T.pay, LADDER: T.ladder, MYSTERY: T.mystery, WINCAP,
    COLS, ROWS, N: COLS, CELLS, STEP, KATMAN_BOYU, STRATA, strataFor, stratumOf, strataShares, katmanlar, scatterDist, scatterRate, isSpin,
    lineWins, lineCell, lineLen, retune, mysteryCols, KIND_BY_SCATTERS, SCATTERS_OF, SYMBOLS: REG.concat(['W', 'S']) };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
