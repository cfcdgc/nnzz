/* Alligator Distillery (BunsGame game 15, BG45) engine — the ONE source of the rules (game/engine.js is a byte copy).
   Node (math/run.js) simulates every round and writes the Stake Engine files; the browser rebuilds a book from (mode, id).
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   THE BOARD is the sight-glass window of a giant copper moonshine still: 7 columns, 6 rows open, room for 8. The top two rows
   of the window are sealed under the still's copper LID. Cluster pays: 5 or more of the same symbol touching side to side or
   up and down pay (T.pay, by cluster size). WILD (the alligator badge) stands in for every paying symbol, never pays on its own.
   New symbols land in stacks: a new cell copies the paying symbol right below it with chance T.clump, otherwise it is drawn
   from the weight table. The draw never looks at the result.

   PRESSURE BOIL (the extra feature, catalogue type 9 "growing board"). Every winning step pays (sum of its cluster pays) x PROOF.
   Then the winners boil away, what is above falls, new symbols drop in (a tumble). Every T.per[phase]-th tumble of a spin
   raises the PRESSURE by one notch:
     - while the window has fewer than 8 open rows, the lid lifts and ONE new row opens at the top, filled with new symbols
       (7x6 -> 7x7 -> 7x8: 42 -> 49 -> 56 cells);
     - PROOF = T.ladder[pressure] (x1, x2, x3, x5, x8 ...).
   In the base game the still cools down at the end of every spin: the next spin starts again at 7x6, pressure 0, proof x1.

   BONUS (the brass steam whistle) lands on the opening drop only, at most one per column, and stays through the tumbles.
     3 BONUS = FULL BOIL     10 free spins. The pressure never drops in the bonus: the window never shrinks and the proof
                             keeps climbing from spin to spin.
     4 BONUS = BAYOU PROOF   12 free spins. The window cools back to 7x6 / x1 before every free spin, but the THERMOMETER in
                             the middle of the still never cools: every winning cluster adds +1 heat, and every win pays
                             x PROOF x HEAT. Heat starts at T.fs.bayou.heat.
     5+ BONUS = HUNDRED PROOF (hidden, never sold) 10 free spins from a full 7x8 window at pressure T.fs.hundred.pressure, the
                             pressure never drops AND the thermometer runs; the bonus pays at least T.fs.hundred.floor
                             (topUp event when the spins paid less).
   2+ BONUS on a free spin add T.retrigger spins (T.maxSpins at most).
   ONE JUG (mode 'onejug', one spin): the window is already 7x8 at pressure T.jug.pressure, every tumble is a notch, the opening
   drop always holds a cluster, and the spin pays at least T.jug.floor (20% of the price; topUp event when it paid less).
   MYSTERY JUG (mode 'mystery'): one paid spin in which 3, 4 or 5 BONUS land (exact published shares T.mystery, never empty);
   columns 1 and 2 always hold a BONUS (owner rule, 2 Dec 2026), the rest land on columns 3-7; then that bonus.
   The round ends when it reaches the max win (T.wincap).

   Layered ids ("katmanli kimlikler"): id = k * KATMAN_BOYU + n belongs to layer k of katmanlar(mode), whose EXACT natural
   probability math/run.js writes into the table. base / ante: dogal (0-2 BONUS on the opening drop), boil (3), bayou (4),
   hundred (5+). mystery: boil, bayou, hundred. onejug / fullboil / bayouproof: one layer. A round of a layer is an ordinary
   round drawn from the same rules, given its BONUS count (the count is drawn first, then the board; nothing is boosted).
   Coordinates: [c, r] with r the row of the full 8-row window (0 = top, under the lid); the open rows are 8 - rows .. 7.
   Every event is listed in math/OLAYLAR.md.                                                                              */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 500000,                               // max win in 1/100 bet: 5,000x (brand rule)
    // weights of a freshly drawn cell: 10 paying symbols (low to high: 10 J Q K A, corn, coil, jar, cap, jug) and WILD
    weight: {
      base:    { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H5: 90, H4: 80, H3: 70, H2: 60, H1: 45, W: 26 },
      jug:     { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H5: 90, H4: 80, H3: 70, H2: 60, H1: 45, W: 30 },
      boil:    { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H5: 90, H4: 80, H3: 70, H2: 60, H1: 45, W: 26 },
      bayou:   { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H5: 90, H4: 80, H3: 70, H2: 60, H1: 45, W: 22 },
      hundred: { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H5: 90, H4: 80, H3: 70, H2: 60, H1: 45, W: 22 },
    },
    // chance that a new cell copies the paying symbol right below it (stacks)
    clump: { base: 0.402, jug: 0.605, boil: 0.39, bayou: 0.42, hundred: 0.30 },
    // pay in 1/100 bet by cluster size: 5, 6, 7, 8-9, 10-12, 13-16, 17+
    pay: {
      L1: [10, 15, 20, 30, 50, 120, 400],
      L2: [10, 15, 20, 30, 60, 150, 450],
      L3: [10, 20, 25, 40, 70, 180, 500],
      L4: [15, 20, 30, 45, 80, 200, 600],
      L5: [15, 25, 35, 50, 100, 250, 700],
      H5: [20, 30, 45, 70, 140, 350, 1000],
      H4: [25, 40, 60, 90, 180, 450, 1200],
      H3: [30, 50, 75, 110, 220, 600, 1500],
      H2: [40, 60, 100, 150, 300, 800, 2000],
      H1: [60, 100, 150, 250, 500, 1200, 3000],
    },
    sizeFrom: [5, 6, 7, 8, 10, 13, 17],            // smallest cluster of each pay column
    // PROOF by pressure notch: x1, x2, x3 (window full) and on
    ladder: [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 500],
    per: { base: 2, boil: 2, bayou: 2, hundred: 2, jug: 1 },     // tumbles per pressure notch
    top: { base: 21, boil: 21, bayou: 21, hundred: 21, jug: 21 }, // highest pressure (index into the ladder)
    // how often 0..7 columns show a BONUS symbol on the opening drop
    scat: {
      base: [1000000, 330000, 46000, 720, 26, 1.4, 0.14, 0.016],
      ante: [1000000, 420000, 110000, 14300, 445, 22, 2, 0.2],
      fs:   [4000, 1500, 260, 40, 2, 0, 0, 0],
    },
    need: [3, 4, 5],
    fs: {
      boil:    { spins: 10 },
      bayou:   { spins: 12, heat: 1 },
      hundred: { spins: 10, pressure: 4, heat: 1, floor: 40500 },
    },
    retrigger: 3,                                  // 2+ BONUS in a free spin
    jug: { pressure: 2, floor: 1200 },             // One Jug: 7x8 at x3, every tumble a notch, pays at least 12x (20% of 60x)
    maxSpins: 30,
    maxSteps: 60,
    mystery: { boil: 0.60, bayou: 0.32, hundred: 0.08 },   // Mystery Jug: exact shares of 3 / 4 / 5 BONUS (never empty)
    cost: { base: 1, ante: 2, onejug: 60, fullboil: 104, bayouproof: 305, mystery: 270 },
  };

  // ---------------- configuration ----------------
  const COLS = 7, MAXR = 8, ROWS0 = 6, CELLS = COLS * MAXR, MINC = 5;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];
  const TOK = REG.concat(['W', 'S']);              // token of a cell: paying symbols, W wild, S bonus
  const WILD = 10, SCAT = 11, EMPTY = -1;
  const MODES = {
    base:       { cost: T.cost.base,       label: 'Base game' },
    ante:       { cost: T.cost.ante,       label: 'Swamp Fire' },
    onejug:     { cost: T.cost.onejug,     label: 'One Jug' },
    fullboil:   { cost: T.cost.fullboil,   label: 'Full Boil' },
    bayouproof: { cost: T.cost.bayouproof, label: 'Bayou Proof' },
    mystery:    { cost: T.cost.mystery,    label: 'Mystery Jug' },
  };
  const BONUS = { boil: 'Full Boil', bayou: 'Bayou Proof', hundred: 'Hundred Proof' };
  const KINDS = ['boil', 'bayou', 'hundred'];
  const kindFor = n => (n >= T.need[2] ? 'hundred' : n >= T.need[1] ? 'bayou' : n >= T.need[0] ? 'boil' : null);
  const MODE_SALT = { base: 4501, ante: 4507, onejug: 4513, fullboil: 4517, bayouproof: 4519, mystery: 4523 };
  const KATMAN_BOYU = 10000000;                   // ids of layer k: k * KATMAN_BOYU + 1 ...

  let TAB = {};
  function scatTable(key) {
    const id = 's:' + key; if (TAB[id]) return TAB[id];
    const w = T.scat[key]; let tot = 0; for (const x of w) tot += x;
    return (TAB[id] = w.map(x => x / tot));
  }
  // layers of a mode: { ad, taban, olasilik, lo, hi } (lo..hi = BONUS count on the opening drop)
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    const id = 'k:' + mode; if (TAB[id]) return TAB[id];
    let list;
    if (mode === 'base' || mode === 'ante') {
      const p = scatTable(mode), sum = (a, b) => { let s = 0; for (let n = a; n <= b; n++) s += p[n]; return s; };
      list = [{ ad: 'dogal', lo: 0, hi: 2 }, { ad: 'boil', lo: 3, hi: 3 }, { ad: 'bayou', lo: 4, hi: 4 }, { ad: 'hundred', lo: 5, hi: COLS }]
        .map(L => Object.assign(L, { olasilik: sum(L.lo, L.hi) }));
    } else if (mode === 'mystery') {
      list = KINDS.map((k, i) => ({ ad: k, lo: 3 + i, hi: 3 + i, olasilik: T.mystery[k] }));
    } else if (mode === 'onejug') list = [{ ad: 'jug', lo: 0, hi: 0, olasilik: 1 }];
    else if (mode === 'fullboil') list = [{ ad: 'boil', lo: 3, hi: 3, olasilik: 1 }];
    else list = [{ ad: 'bayou', lo: 4, hi: 4, olasilik: 1 }];
    list.forEach((L, k) => { L.taban = k * KATMAN_BOYU; });
    return (TAB[id] = list);
  }
  function katmanOf(mode, id) {
    const L = katmanlar(mode)[Math.floor((id - 1) / KATMAN_BOYU)];
    if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode);
    return L;
  }
  function poolFor(phase) {
    const id = 'p:' + phase; if (TAB[id]) return TAB[id];
    const W = T.weight[phase], syms = [], cum = []; let tot = 0;
    for (let i = 0; i < REG.length; i++) { tot += W[REG[i]]; syms.push(i); cum.push(tot); }
    if (W.W > 0) { tot += W.W; syms.push(WILD); cum.push(tot); }
    return (TAB[id] = { syms, cum, tot, n: syms.length });
  }
  const proofOf = p => T.ladder[Math.min(p, T.ladder.length - 1)];
  const rowsOf = p => Math.min(MAXR, ROWS0 + p);

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) {
    let h = (Math.imul(id >>> 0, 2654435761) ^ Math.imul(MODE_SALT[mode] || 1, 40503) ^ Math.imul(Math.floor(id / 4294967296) + 1, 97)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0x2c1b3c6d) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------------- draws ----------------
  function pickSym(rng, P) {
    const x = rng() * P.tot, cum = P.cum, n = P.n;
    for (let i = 0; i < n; i++) if (x < cum[i]) return P.syms[i];
    return P.syms[n - 1];
  }
  function drawScat(rng, key, lo, hi) {
    if (lo === hi) return lo;
    const p = scatTable(key); let tot = 0;
    for (let n = lo; n <= hi; n++) tot += p[n];
    let x = rng() * tot, last = lo;
    for (let n = lo; n <= hi; n++) { if (p[n] > 0) { last = n; x -= p[n]; if (x < 0) return n; } }
    return last;
  }
  const ALL_COLS = [0, 1, 2, 3, 4, 5, 6];
  function pickCols(rng, k) {
    const a = ALL_COLS.slice();
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k).sort((x, y) => x - y);
  }
  // Mystery Jug only: columns 0 and 1 always hold a BONUS, the other k - 2 BONUS columns are drawn uniformly from columns 2-6
  function mysteryCols(rng, k) {
    const a = [2, 3, 4, 5, 6], m = k - 2;
    for (let i = 0; i < m; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return [0, 1].concat(a.slice(0, m).sort((x, y) => x - y));
  }
  // fills the empty open cells of column c from the bottom up; returns the new tokens top to bottom
  function fillCol(rng, b, c, top, P, clump) {
    const o = c * MAXR, s = [];
    for (let r = MAXR - 1; r >= top; r--) {
      const i = o + r; if (b[i] !== EMPTY) continue;
      const below = r < MAXR - 1 ? b[i + 1] : EMPTY;
      const t = below >= 0 && below < WILD && rng() < clump ? below : pickSym(rng, P);
      b[i] = t; s.unshift(TOK[t]);
    }
    return s;
  }

  // ---------------- cluster evaluation (open rows top..7 only) ----------------
  const _stack = new Int32Array(CELLS), _seen = new Uint8Array(CELLS), _cnt = new Int32Array(REG.length);
  function payOf(s, n) { const f = T.sizeFrom; let k = f.length - 1; while (n < f[k]) k--; return T.pay[REG[s]][k]; }
  function evaluate(b, hit, top) {
    const wins = [];
    hit.fill(0); _cnt.fill(0);
    let wild = 0;
    for (let c = 0; c < COLS; c++) for (let r = top; r < MAXR; r++) { const t = b[c * MAXR + r]; if (t >= 0 && t < WILD) _cnt[t]++; else if (t === WILD) wild++; }
    for (let s = 0; s < REG.length; s++) {
      if (!_cnt[s] || _cnt[s] + wild < MINC) continue;
      _seen.fill(0);
      for (let c0 = 0; c0 < COLS; c0++) for (let r0 = top; r0 < MAXR; r0++) {
        const i0 = c0 * MAXR + r0;
        if (b[i0] !== s || _seen[i0]) continue;
        let sp = 0; const comp = [];
        _stack[sp++] = i0; _seen[i0] = 1;
        while (sp) {
          const i = _stack[--sp]; comp.push(i);
          const r = i % MAXR;
          if (r > top) { const j = i - 1; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[sp++] = j; } }
          if (r < MAXR - 1) { const j = i + 1; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[sp++] = j; } }
          if (i >= MAXR) { const j = i - MAXR; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[sp++] = j; } }
          if (i < CELLS - MAXR) { const j = i + MAXR; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[sp++] = j; } }
        }
        if (comp.length < MINC) continue;
        comp.sort((x, y) => x - y);
        for (let k = 0; k < comp.length; k++) hit[comp[k]] = 1;
        wins.push({ s, cells: comp, pay: payOf(s, comp.length) });
      }
    }
    return wins;
  }
  // open rows of every column, top to bottom
  const boardOf = (b, top) => { const out = []; for (let c = 0; c < COLS; c++) { const col = []; for (let r = top; r < MAXR; r++) col.push(TOK[b[c * MAXR + r]]); out.push(col); } return out; };
  const cr = i => [Math.floor(i / MAXR), i % MAXR];

  // ---------------- one spin ----------------
  // S: { phase, gameType, cols (columns with a BONUS symbol), st { pressure, heat|null }, keep (pressure stays after the spin),
  //      before (round total so far), sure (opening drop must hold a cluster) }
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, b = ctx.b, hit = ctx.hit, st = S.st;
    const P = poolFor(S.phase), clump = T.clump[S.phase], per = T.per[S.phase], topP = T.top[S.phase];
    let bonus, wins, top = MAXR - rowsOf(st.pressure);
    for (;;) {
      b.fill(EMPTY); bonus = [];
      for (const c of S.cols) { const r = top + Math.floor(rng() * (MAXR - top)); b[c * MAXR + r] = SCAT; bonus.push([c, r]); }
      for (let c = 0; c < COLS; c++) fillCol(rng, b, c, top, P, clump);
      wins = evaluate(b, hit, top);
      if (!S.sure || wins.length) break;
    }
    const bonusCols = ALL_COLS.map(c => (S.cols.indexOf(c) >= 0 ? 1 : 0));
    ev.push({ type: 'reveal', gameType: S.gameType, rows: MAXR - top, board: boardOf(b, top), bonus, bonusCols, pressure: st.pressure, proof: proofOf(st.pressure), heat: st.heat });
    let spinWin = 0, steps = 0, tumbles = 0, notches = 0, capped = false;
    while (wins.length) {
      steps++;
      const proof = proofOf(st.pressure), heat = st.heat || 1, mult = proof * heat; let pays = 0;
      for (const w of wins) pays += w.pay;
      const win = pays * mult; spinWin += win;
      ev.push({ type: 'win', step: steps, clusters: wins.map(w => ({ sym: REG[w.s], n: w.cells.length, cells: w.cells.map(cr), pay: w.pay })), pays, proof, heat: st.heat, mult, win, spinWin });
      if (S.before + spinWin >= T.wincap) { capped = true; break; }
      if (st.heat !== null) { st.heat += wins.length; ev.push({ type: 'heat', add: wins.length, heat: st.heat }); }
      if (steps >= T.maxSteps) break;
      // the winners boil away, the rest falls (BONUS symbols too), new symbols drop in
      const drop = [];
      for (let c = 0; c < COLS; c++) {
        const o = c * MAXR; let w = MAXR - 1;
        for (let r = MAXR - 1; r >= top; r--) { const i = o + r; if (!hit[i]) { b[o + w] = b[i]; w--; } }
        for (let r = top; r <= w; r++) b[o + r] = EMPTY;
        drop.push(fillCol(rng, b, c, top, P, clump));
      }
      tumbles++;
      ev.push({ type: 'tumble', n: tumbles, drop });
      // every per-th tumble: one pressure notch; the lid lifts one row while the window is not full
      if (tumbles % per === 0 && st.pressure < topP) {
        st.pressure++; notches++;
        const nt = MAXR - rowsOf(st.pressure), row = [];
        if (nt < top) { top = nt; for (let c = 0; c < COLS; c++) { const t = pickSym(rng, P); b[c * MAXR + top] = t; row.push(TOK[t]); } }
        ev.push({ type: 'boil', pressure: st.pressure, proof: proofOf(st.pressure), rows: MAXR - top, newRow: row.length ? row : null });
      }
      wins = evaluate(b, hit, top);
    }
    if (!capped) ev.push({ type: 'spinEnd', steps, win: spinWin, pressure: st.pressure, proof: proofOf(st.pressure), heat: st.heat, rows: MAXR - top });
    return { win: spinWin, steps, notches, capped, bonus };
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, pos, total) {
    const K = T.fs[kind], rng = ctx.rng;
    const keep = kind !== 'bayou', st = { pressure: K.pressure || 0, heat: K.heat ? K.heat : null };
    let fsWin = 0, capped = false;
    ev.push({ type: 'fsTrigger', kind, name: BONUS[kind], spins: K.spins, bonus: pos, pressure: st.pressure, proof: proofOf(st.pressure), rows: rowsOf(st.pressure), heat: st.heat });
    let left = K.spins, n = 0;
    while (left > 0) {
      left--; n++;
      if (!keep) st.pressure = 0;                  // Bayou Proof: the window cools back to 7x6 / x1, the thermometer does not
      ev.push({ type: 'fsSpin', n, left, pressure: st.pressure, proof: proofOf(st.pressure), rows: rowsOf(st.pressure), heat: st.heat });
      const cols = pickCols(rng, drawScat(rng, 'fs', 0, COLS));
      const r = playSpin(ctx, ev, { phase: kind, gameType: 'freegame', cols, st, before: total.v + fsWin, sure: false });
      if (r.capped) { capped = true; break; }
      fsWin += r.win;
      if (r.bonus.length >= 2) {
        const add = Math.min(T.retrigger, T.maxSpins - n - left);
        if (add > 0) { left += add; ev.push({ type: 'retrigger', add, bonus: r.bonus, left }); }
      }
    }
    if (capped) { fsWin = T.wincap - total.v; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    else if (K.floor && fsWin < K.floor) {
      const to = Math.min(K.floor, T.wincap - total.v);
      ev.push({ type: 'topUp', from: fsWin, to, add: to - fsWin });
      fsWin = to;
    }
    ev.push({ type: 'fsEnd', kind, spins: n, win: fsWin, pressure: st.pressure, proof: proofOf(st.pressure), heat: st.heat });
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  function playRound(mode, id) {
    const L = katmanOf(mode, id);
    const rng = prng(seedOf(mode, id));
    const ctx = { rng, b: new Int8Array(CELLS), hit: new Uint8Array(CELLS) };
    const ev = [], total = { v: 0, capped: false };
    if (mode === 'onejug') {
      const st = { pressure: T.jug.pressure, heat: null };
      ev.push({ type: 'jug', pressure: st.pressure, proof: proofOf(st.pressure), rows: rowsOf(st.pressure) });
      const r = playSpin(ctx, ev, { phase: 'jug', gameType: 'basegame', cols: [], st, before: 0, sure: true });
      let pay = r.capped ? T.wincap : Math.min(T.wincap, r.win);
      if (r.capped) ev.push({ type: 'wincap', win: T.wincap });
      else if (pay < T.jug.floor) { ev.push({ type: 'topUp', from: pay, to: T.jug.floor, add: T.jug.floor - pay }); pay = T.jug.floor; }
      ev.push({ type: 'finalWin', win: pay });
      return { id, payoutMultiplier: pay, events: ev };
    }
    let cols;
    if (mode === 'base' || mode === 'ante') cols = pickCols(rng, drawScat(rng, mode, L.lo, L.hi));
    else if (mode === 'mystery') { ev.push({ type: 'mystery', kind: L.ad, name: BONUS[L.ad], bonusCount: L.lo }); cols = mysteryCols(rng, L.lo); }
    else cols = pickCols(rng, L.lo);
    const r = playSpin(ctx, ev, { phase: 'base', gameType: 'basegame', cols, st: { pressure: 0, heat: null }, before: 0, sure: false });
    if (r.capped) { total.v = T.wincap; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    else {
      total.v = r.win;
      const kind = kindFor(r.bonus.length);
      if (kind) playFree(ctx, ev, kind, r.bonus, total);
    }
    const pm = Math.min(T.wincap, total.v);
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  const _reset = () => { TAB = {}; for (const m in MODES) MODES[m].cost = T.cost[m]; };
  const API = {
    T, COLS, MAXR, ROWS0, CELLS, MINC, REG, TOK, SYMBOLS: TOK, MODES, BONUS, KIND_LABEL: BONUS, KINDS, WINCAP: T.wincap, KATMAN_BOYU,
    LADDER: T.ladder, PAYTABLE: T.pay, katmanlar, katmanOf, kindFor, proofOf, rowsOf, mysteryCols, scatTable,
    payOf: (sym, n) => payOf(REG.indexOf(sym), n), playRound, _reset,
  };
  root.Motor = API;                                // the template's global name (game/oyun.js reads root.Motor)
  root.AlligatorDistilleryEngine = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
