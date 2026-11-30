/* Bonelegs game engine — AsteraWorks (AW18)
   One deterministic source of truth for the game rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as a local mock RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events } — payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   Board: 5 columns x 5 rows, every cell is redrawn on every spin (no tumble).
   Puzzle pay: the 5 rows and the 5 columns are 10 lines. A line pays ONE run of 3, 4 or 5 equal symbols side by side
   (the run may start anywhere on the line); a cell can pay in its row and in its column.
   Mortar (W, wild): lands on a cell (more often near the middle) and flies along its row to the left or to the right.
   Every regular symbol it passes (its own cell included) burns into an ember wild (We). BONUS and STOMP symbols do not
   burn. The mortar leaves the board and lights one skull lantern on the fence of that side. At most one mortar per row.
   A run made only of wilds pays as the top symbol (H1).
   Skull lanterns: 3 on the left fence, 3 on the right. A lantern that lights gets a value from the ladder
   x2 x3 x5 x10 x25 x50 x100 x250 x500. If the three lanterns of that side already burn, the lowest one climbs one step.
   The SUM of the burning lanterns multiplies the whole win of the spin (no lantern = x1).
   STOMP (X): the hut stamps and every burning lantern climbs one step; if none burns, one lantern lights at x2.
   STOMP acts after the mortars. At most one STOMP per spin.
   Base game: lanterns and embers are cleared before every spin.
   BONUS (S, scatter, one per column at most): 3 = Turn, Hut, Turn; 4 = Scorched Trail; 5 = Black Rider's Hour.
     Turn, Hut, Turn      8 free spins; lanterns never go out, every spin is paid times the current sum.
     Scorched Trail       8 free spins; lanterns never go out AND embers stay on the board; two lanterns start at x5 and
                          the first spin always has a mortar.
     Black Rider's Hour   hidden, never for sale. 10 free spins; all six lanterns start at x2; EVERY spin has at least
                          one mortar and mortars fly BOTH ways (whole row burns, one lantern on each side climbs).
     Wild Ride            menu only, ONE spin: 3 to 5 mortars on separate rows, each trail at least 3 cells, no BONUS.
   3+ BONUS symbols during free spins add 4 spins (24 per bonus at most). Max win 10,000x: the round ends there.
   Mystery Bonus (bought): nothing / Turn, Hut, Turn / Scorched Trail / Black Rider's Hour with published odds.       */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    // symbol weights, the same for every cell
    weight: { L1: 20, L2: 20, L3: 18, L4: 16, L5: 14, H5: 10, H4: 9, H3: 8, H2: 7, H1: 5 },
    // run pays for 3, 4, 5 in a row, in 1/100 of the bet. A run made only of wilds pays as H1.
    pay: {
      L1: [5, 10, 25], L2: [5, 10, 25], L3: [5, 10, 30], L4: [5, 15, 40], L5: [10, 15, 50],
      H5: [10, 20, 60], H4: [10, 25, 80], H3: [15, 30, 100], H2: [15, 40, 150], H1: [20, 50, 500],
    },
    ladder: [2, 3, 5, 10, 25, 50, 100, 250, 500],
    land: [0.05, 0.20, 0.50, 0.20, 0.05],    // column a mortar lands on (it flies left or right with equal chance)
    // value a lantern gets when it lights (probabilities over the ladder); the same in every game state
    lantern: [0.40, 0.25, 0.15, 0.09, 0.05, 0.03, 0.02, 0.007, 0.003],
    // per spin: scatter = chance a column shows a BONUS, mortar = chance a row gets a mortar, stomp = chance of a STOMP;
    // bonus.sure: 'first' = the first free spin always has a mortar, 'all' = every free spin has one
    base: { scatter: 0.07, mortar: 0.0169, stomp: 0.025 },
    ante: { scatter: 0.1344 },
    bonus: {
      turn:   { spins: 8,  scatter: 0.07, mortar: 0.1041, stomp: 0.025, start: [0, 0, 0, 0, 0, 0], sticky: false, both: false },
      scorch: { spins: 8,  scatter: 0.07, mortar: 0.0207, stomp: 0.025, start: [5, 0, 0, 5, 0, 0], sticky: true,  both: false, sure: 'first' },
      rider:  { spins: 10, scatter: 0.07, mortar: 0.0, stomp: 0.01, start: [2, 2, 2, 2, 2, 2], sticky: false, both: true, sure: 'all' },
      // Wild Ride: one spin, `count` mortars on separate rows, each trail `trail` cells long (3 at least)
      ride:   { spins: 1,  scatter: 0,    mortar: 0,    stomp: 0.025, start: [0, 0, 0, 0, 0, 0], sticky: false, both: false,
                count: { v: [3, 4, 5], p: [0.865, 0.115, 0.02] }, trail: { v: [3, 4, 5], p: [0.80, 0.15, 0.05] } },
    },
    retrigger: 4, maxSpins: 24,
    mystery: { kinds: ['none', 'turn', 'scorch', 'rider'], p: [0.25, 0.34, 0.33, 0.08] },
    lanternMode: 'sum',                      // 'sum' (published rule) or 'product' (measured as an alternative, never published)
  };

  // ---------------- configuration ----------------
  const N = 5, ROWS = 5, CELLS = N * ROWS;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];        // lowest to highest
  const RANK = REG.slice().reverse();                                               // highest first (tie order)
  const TOP = 'H1';
  const WINCAP = 1000000;                    // 10,000x bet
  const MODES = {
    base:    { cost: 1,   label: 'Base game' },
    ante:    { cost: 3,   label: 'Ante Bet' },
    ride:    { cost: 100, label: 'Wild Ride' },
    turn:    { cost: 100, label: 'Turn, Hut, Turn' },
    scorch:  { cost: 300, label: 'Scorched Trail' },
    mystery: { cost: 300, label: 'Mystery Bonus' },
  };
  const MODE_SALT = { base: 17, ante: 37, ride: 53, turn: 67, scorch: 79, mystery: 97 };
  const KIND_BY_SCATTERS = n => (n >= 5 ? 'rider' : n === 4 ? 'scorch' : 'turn');
  const SCATTERS_OF = { turn: 3, scorch: 4, rider: 5 };

  // Simulation ids are stratified so the rare outcomes are well sampled; math/run.js gives every stratum its exact
  // natural probability (strataShares). Ids of stratum k run from k * STEP + 1.
  const STEP = 10000000;
  const STRATA = {
    spin:    [{ key: 'none' }, { key: 'turn', n: 3 }, { key: 'scorch', n: 4 }, { key: 'rider', n: 5 }],
    mystery: T.mystery.kinds.map(k => ({ key: k })),
    buy:     [{ key: 'all' }],
  };
  const isSpin = mode => mode === 'base' || mode === 'ante';
  const strataFor = mode => (mode === 'mystery' ? STRATA.mystery : isSpin(mode) ? STRATA.spin : STRATA.buy);
  const stratumOf = (mode, id) => Math.floor((id - 1) / STEP);
  const scatterRate = mode => (mode === 'ante' ? T.ante.scatter : T.base.scatter);
  // P(k of the 5 columns show a BONUS), k = 0..5
  function scatterDist(q) {
    const C = [1, 5, 10, 10, 5, 1], out = [];
    for (let k = 0; k <= 5; k++) out.push(C[k] * Math.pow(q, k) * Math.pow(1 - q, 5 - k));
    return out;
  }
  function strataShares(mode) {
    if (mode === 'mystery') return T.mystery.p.slice();
    if (!isSpin(mode)) return [1];
    const d = scatterDist(scatterRate(mode));
    return [d[0] + d[1] + d[2], d[3], d[4], d[5]];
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
  const SYM_CUM = (() => { let s = 0; const tot = REG.reduce((a, k) => a + T.weight[k], 0); return REG.map(k => (s += T.weight[k] / tot)); })();
  function pickSym(rng) { const x = rng(); for (let i = 0; i < SYM_CUM.length; i++) if (x < SYM_CUM[i]) return REG[i]; return REG[REG.length - 1]; }
  // k distinct columns, uniformly
  function pickCols(rng, k) {
    const a = [0, 1, 2, 3, 4];
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (N - i)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a.slice(0, k).sort((x, y) => x - y);
  }

  // ---------------- lanterns ----------------
  const stepUp = v => { const i = T.ladder.indexOf(v); return i < 0 || i === T.ladder.length - 1 ? v : T.ladder[i + 1]; };
  function lanternTotal(L) {
    let lit = 0, sum = 0, prod = 1;
    for (let i = 0; i < 6; i++) if (L[i]) { lit++; sum += L[i]; prod *= L[i]; }
    if (!lit) return 1;
    return T.lanternMode === 'product' ? prod : sum;
  }
  // a mortar leaves on `side`: the first dark lantern of that side lights, otherwise the lowest one climbs a step
  function lightSide(ctx, side) {
    const o = side === 'L' ? 0 : 3, L = ctx.lanterns;
    for (let i = o; i < o + 3; i++) if (!L[i]) { const v = T.ladder[pickIdx(ctx.rng, T.lantern)]; L[i] = v; return { side, lantern: i, action: 'light', from: 0, to: v }; }
    let lo = o; for (let i = o + 1; i < o + 3; i++) if (L[i] < L[lo]) lo = i;
    const from = L[lo], to = stepUp(from); L[lo] = to;
    return { side, lantern: lo, action: to > from ? 'step' : 'max', from, to };
  }
  function stomp(ctx) {
    const L = ctx.lanterns, ups = [];
    if (!L.some(v => v > 0)) { const i = Math.floor(ctx.rng() * 6); L[i] = T.ladder[0]; ups.push({ lantern: i, action: 'light', from: 0, to: L[i] }); return ups; }
    for (let i = 0; i < 6; i++) if (L[i]) { const from = L[i], to = stepUp(from); L[i] = to; ups.push({ lantern: i, action: to > from ? 'step' : 'max', from, to }); }
    return ups;
  }

  // ---------------- wins ----------------
  const isWild = t => t === 'We' || t === 'W';
  // line 0..4 = rows top to bottom (cells left to right), line 5..9 = columns left to right (cells top to bottom)
  const lineCell = (line, i) => (line < ROWS ? [i, line] : [line - ROWS, i]);
  // the cells [c, r] of a paid run, from the fields of a win line
  const lineCells = l => { const out = []; for (let i = l.start; i < l.start + l.n; i++) out.push(lineCell(l.line, i)); return out; };
  // best single run on every line of the opened board g[c][r]
  function lineWins(g) {
    const out = [], t = new Array(5);
    for (let line = 0; line < 10; line++) {
      for (let i = 0; i < 5; i++) t[i] = line < ROWS ? g[i][line] : g[line - ROWS][i];
      let best = null;
      for (const s of RANK) {
        // longest run of s-or-wild that holds at least one s (a wild-only run counts as H1)
        let len = 0, has = false, bLen = 0, bStart = 0;
        for (let i = 0; i <= 5; i++) {
          const ok = i < 5 && (t[i] === s || isWild(t[i]));
          if (ok) { len++; if (t[i] === s || s === TOP) has = true; }
          else { if (has && len > bLen) { bLen = len; bStart = i - len; } len = 0; has = false; }
        }
        if (bLen >= 3) { const pay = T.pay[s][bLen - 3]; if (!best || pay > best.pay) best = { line, sym: s, n: bLen, start: bStart, pay }; }
      }
      if (best) out.push(best);
    }
    return out;
  }

  // ---------------- one spin ----------------
  const copy = g => g.map(col => col.slice());
  const key = (c, r) => c * ROWS + r;
  // opt: scatters (forced columns), plain (no mortar, no STOMP), ride (Wild Ride board)
  function playSpin(ctx, ev, total, opt) {
    opt = opt || {};
    const rng = ctx.rng, P = ctx.P, L = ctx.lanterns;
    const g = [['', '', '', '', ''], ['', '', '', '', ''], ['', '', '', '', ''], ['', '', '', '', ''], ['', '', '', '', '']];
    for (const k of ctx.sticky) g[(k / ROWS) | 0][k % ROWS] = 'We';
    // BONUS symbols, one per column at most
    const scatters = [];
    for (let c = 0; c < N; c++) {
      const on = opt.scatters ? opt.scatters.includes(c) : (P.scatter > 0 && rng() < P.scatter);
      if (!on) continue;
      const free = []; for (let r = 0; r < ROWS; r++) if (g[c][r] === '') free.push(r);
      if (free.length) { const r = free[Math.floor(rng() * free.length)]; g[c][r] = 'S'; scatters.push([c, r]); }
    }
    // mortars, one per row at most
    const mortars = [];
    if (opt.ride) {
      const R = T.bonus.ride, n = R.count.v[pickIdx(rng, R.count.p)];
      const rows = [0, 1, 2, 3, 4];
      for (let i = 0; i < n; i++) { const j = i + Math.floor(rng() * (ROWS - i)); const t = rows[i]; rows[i] = rows[j]; rows[j] = t; }
      for (const r of rows.slice(0, n).sort((a, b) => a - b)) {
        // trail length first, then the side: a trail of t cells flying left starts on column t - 1, flying right on column 5 - t
        const t = R.trail.v[pickIdx(rng, R.trail.p)], dir = rng() < 0.5 ? 'L' : 'R', c = dir === 'L' ? t - 1 : N - t;
        g[c][r] = 'W'; mortars.push({ c, r, dir });
      }
    } else if (!opt.plain && (P.mortar > 0 || opt.sure)) {
      // opt.sure: one row, drawn first, always gets a mortar
      let sure = -1;
      if (opt.sure) {
        const open = []; for (let r = 0; r < ROWS; r++) { let f = 0; for (let c = 0; c < N; c++) if (g[c][r] === '') f++; if (f) open.push(r); }
        if (open.length) sure = open[Math.floor(rng() * open.length)];
      }
      for (let r = 0; r < ROWS; r++) {
        if (r !== sure && !(P.mortar > 0 && rng() < P.mortar)) continue;
        const free = []; for (let c = 0; c < N; c++) if (g[c][r] === '') free.push(c);
        if (!free.length) continue;
        let tot = 0; for (const c of free) tot += T.land[c];
        let x = rng() * tot, c = free[free.length - 1];
        for (const f of free) { x -= T.land[f]; if (x < 0) { c = f; break; } }
        const dir = ctx.both ? 'B' : (rng() < 0.5 ? 'L' : 'R');
        g[c][r] = 'W'; mortars.push({ c, r, dir });
      }
    }
    // STOMP, one per spin at most (Wild Ride: never on a mortar row, so every trail stays whole)
    let stompCell = null;
    if (!opt.plain && P.stomp > 0 && rng() < P.stomp) {
      const free = [];
      for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) if (g[c][r] === '' && !(opt.ride && mortars.some(m => m.r === r))) free.push([c, r]);
      if (free.length) { stompCell = free[Math.floor(rng() * free.length)]; g[stompCell[0]][stompCell[1]] = 'X'; }
    }
    for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) if (g[c][r] === '') g[c][r] = pickSym(rng);
    if (ev) ev.push({ type: 'reveal', gameType: ctx.fs ? 'freegame' : 'basegame', board: copy(g), lanterns: L.slice() });

    // flights, top row first
    let burnt = 0;
    for (const m of mortars) {
      const cells = [];
      const burn = c => { const t = g[c][m.r]; if (t === 'S' || t === 'X' || t === 'We') return; g[c][m.r] = 'We'; cells.push([c, m.r]); };
      burn(m.c);
      if (m.dir !== 'R') for (let c = m.c - 1; c >= 0; c--) burn(c);
      if (m.dir !== 'L') for (let c = m.c + 1; c < N; c++) burn(c);
      const exits = [];
      if (m.dir !== 'R') exits.push(lightSide(ctx, 'L'));
      if (m.dir !== 'L') exits.push(lightSide(ctx, 'R'));
      burnt += cells.length;
      if (ev) ev.push({ type: 'mortar', c: m.c, r: m.r, dir: m.dir, cells, exits, lanterns: L.slice(), total: lanternTotal(L) });
    }
    if (stompCell) {
      const ups = stomp(ctx);
      if (ev) ev.push({ type: 'stomp', cell: stompCell, ups, lanterns: L.slice(), total: lanternTotal(L) });
    }
    const lines = lineWins(g);
    let base = 0; for (const l of lines) base += l.pay;
    const mult = lanternTotal(L);
    let win = base * mult, capped = false;
    if (win && ev) ev.push({ type: 'win', lines, base, mult, spinWin: win });
    if (total.v + win >= WINCAP) { win = WINCAP - total.v; capped = true; }
    if (ctx.stickyOn) for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) if (g[c][r] === 'We') ctx.sticky.add(key(c, r));
    if (ctx.stat) { ctx.stat.mortars += mortars.length; ctx.stat.burnt += burnt; ctx.stat.base += base; if (mult > ctx.stat.maxMult) ctx.stat.maxMult = mult; if (stompCell) ctx.stat.stomps++; }
    return { win, capped, scatters, base, mult, mortars: mortars.length };
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, total) {
    const K = T.bonus[kind];
    ctx.fs = true; ctx.kind = kind; ctx.P = K; ctx.both = K.both; ctx.stickyOn = K.sticky; ctx.sticky = new Set();
    ctx.lanterns = K.start.slice();
    let left = K.spins, played = 0, fsWin = 0;
    if (ev) ev.push({ type: 'fsTrigger', kind, spins: K.spins, lanterns: K.start.slice(), total: lanternTotal(ctx.lanterns), sticky: K.sticky, both: K.both });
    while (left > 0) {
      left--; played++;
      if (ev) ev.push({ type: 'fsSpin', n: played, left });
      const r = playSpin(ctx, ev, { v: total.v + fsWin }, kind === 'ride' ? { ride: true } : { sure: K.sure === 'all' || (K.sure === 'first' && played === 1) });
      fsWin += r.win;
      if (r.capped) { if (ev) ev.push({ type: 'wincap', win: WINCAP }); total.capped = true; break; }
      if (r.scatters.length >= 3) {
        const add = Math.max(0, Math.min(T.retrigger, T.maxSpins - played - left));
        left += add;
        if (ev) ev.push({ type: 'addSpins', add, cells: r.scatters, left });
      }
    }
    if (ev) ev.push({ type: 'fsEnd', kind, win: fsWin, spins: played, lanterns: ctx.lanterns.slice(), total: lanternTotal(ctx.lanterns) });
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  // lite = true: same random draws, no events (payoutMultiplier only) — used by the math build to search many ids fast
  function playRound(mode, id, lite) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    const st = stratumOf(mode, id), S = strataFor(mode);
    if (id < 1 || st >= S.length) throw new Error('id outside the strata of ' + mode + ': ' + id);
    const rng = mulberry32(seedFor(mode, id));
    const P0 = { scatter: scatterRate(mode), mortar: T.base.mortar, stomp: T.base.stomp };
    const ctx = { rng, P: P0, fs: false, kind: null, lanterns: [0, 0, 0, 0, 0, 0], sticky: new Set(), stickyOn: false, both: false,
      stat: { mortars: 0, burnt: 0, base: 0, maxMult: 1, stomps: 0 } };
    const ev = lite ? null : [], total = { v: 0, capped: false };
    const cap = () => { total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); };
    if (mode === 'ride') {
      playFree(ctx, ev, 'ride', total);                          // straight into its one spin: no BONUS symbols to show first
    } else if (mode === 'turn' || mode === 'scorch' || mode === 'mystery') {
      const kind = mode === 'mystery' ? S[st].key : mode;
      if (mode === 'mystery' && ev) ev.push({ type: 'mystery', kind, index: st });
      if (kind === 'none') {
        // Mystery Bonus came up empty: the round is one ordinary base spin. v1.1.0: it shows 0, 1 or 2 BONUS with the base
        // game's natural odds (the same draw as the base game's 0-2 stratum; it used to show none at all)
        const d = scatterDist(P0.scatter), x = rng() * (d[0] + d[1] + d[2]), n = x < d[0] ? 0 : x < d[0] + d[1] ? 1 : 2;
        const r = playSpin(ctx, ev, total, { scatters: pickCols(rng, n) });
        total.v += r.win; if (r.capped) cap();
      } else {
        // a bought bonus opens with a plain spin that shows its BONUS symbols (no mortar, no STOMP)
        const r = playSpin(ctx, ev, total, { scatters: pickCols(rng, SCATTERS_OF[kind]), plain: true });
        total.v += r.win;
        if (ev) ev.push({ type: 'trigger', kind, cells: r.scatters });
        playFree(ctx, ev, kind, total);
      }
    } else {
      // base game and Ante Bet: the stratum fixes how many columns show a BONUS; everything else is drawn as usual
      let n = S[st].n;
      if (!n) { const d = scatterDist(P0.scatter), x = rng() * (d[0] + d[1] + d[2]); n = x < d[0] ? 0 : x < d[0] + d[1] ? 1 : 2; }
      const r = playSpin(ctx, ev, total, { scatters: pickCols(rng, n) });
      total.v += r.win;
      if (r.capped) cap();
      else if (r.scatters.length >= 3) {
        const k = KIND_BY_SCATTERS(r.scatters.length);
        if (ev) ev.push({ type: 'trigger', kind: k, cells: r.scatters });
        playFree(ctx, ev, k, total);
      }
    }
    const pm = Math.min(WINCAP, total.v);
    if (lite) return { id, payoutMultiplier: pm, stat: ctx.stat };
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  const API = { T, playRound, MODES, REG, RANK, PAYTABLE: T.pay, BONUS: T.bonus, MYSTERY: T.mystery, LADDER: T.ladder, WINCAP,
    N, ROWS, STEP, STRATA, strataFor, stratumOf, strataShares, scatterDist, scatterRate, isSpin, lineWins, lineCell, lineCells, lanternTotal, stepUp,
    KIND_BY_SCATTERS, SCATTERS_OF };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.BonelegsEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
