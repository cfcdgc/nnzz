/* BunsGame game 11 engine: Rat Knotwork — the ONE deterministic source of the rules (game/engine.js is a byte copy).
   Node (math/run.js) simulates every round and writes the Stake Engine files; the browser rebuilds a book from (mode, id).
   Book = { id, payoutMultiplier, events } — payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   The game: an upright cast-iron sewer grate, 7 columns x 6 rows, cluster pays. 5 or more of the same symbol touching
   side to side or up and down pay (table T.pay, by cluster size). WILD stands in for every paying symbol and never pays on
   its own. New symbols land in stacks: a new cell copies the paying symbol right below it with chance T.clump, otherwise it
   is drawn from the weight table. The draw never looks at the result.

   THE KNOT: the Rat King's tail knot holds rats; the number of rats sets the multiplier (T.ladder: 1 rat x1, 2 rats x2,
   3 rats x3, 4 rats x5 ... 15 rats or more x500). Every winning step pays (sum of its cluster pays) x (the knot multiplier
   at that moment). Then the winners are dragged down through the grate, ONE RAT JOINS THE KNOT (two in King of the Drains),
   what is above falls and new symbols drop in, until nothing pays. In the base game the knot breaks up at the end of every
   spin (back to 1 rat). In the free spins it never breaks up.

   BONUS symbols (manhole covers with yellow eyes) land on the opening drop only, at most one per column, and stay through
   the tumbles (they fall like the others). 3 = Rat Race (10 free spins, knot from 1 rat), 4 = Sewer Court (10 free spins,
   knot from 4 rats = x5), 5 or more = King of the Drains (hidden, never sold: 6 free spins, knot from 8 rats = x30, TWO rats
   join on every tumble, every free spin's opening drop holds a cluster, and the bonus pays at least T.fs.king.floor).
   3 or more BONUS in a free spin add spins. Big Squeak is a mode of its own: ONE spin, the knot starts with a mystery
   number of rats (T.squeak), the opening drop always holds a cluster. Mystery Grate: one spin in which 3, 4 or 5 BONUS land
   (exact published shares T.mystery, never empty), then that bonus; columns 1 and 2 always hold a BONUS (owner rule, 2 Dec
   2026: two BONUS in view, then the other reels hold the tension), the rest land on columns 3-7. The round ends when it
   reaches the max win.

   Layered ids ("katmanli kimlikler"): id = k * KATMAN_BOYU + n belongs to layer k of katmanlar(mode), whose EXACT natural
   probability math/run.js writes into the table. base / ante: dogal (0-2 BONUS on the opening drop), race (3), court (4),
   king (5+). mystery: race, court, king. squeak / race / court: one layer. A round of a layer is an ordinary round drawn from
   the same rules, given its BONUS count (the count is drawn first, then the board; nothing is boosted).
   Every event is listed in math/OLAYLAR.md.                                                                              */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 500000,                               // max win in 1/100 bet: 5,000x (brand rule)
    // weights of a freshly drawn cell: 9 paying symbols (low to high: 10 J Q K A, sack, cheese, piggy bank, ruby ring) and WILD
    weight: {
      base:   { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H4: 90, H3: 80, H2: 70, H1: 50, W: 40 },
      squeak: { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H4: 90, H3: 80, H2: 70, H1: 50, W: 30 },
      race:   { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H4: 90, H3: 80, H2: 70, H1: 50, W: 30 },
      court:  { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H4: 90, H3: 80, H2: 70, H1: 50, W: 20 },
      king:   { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H4: 90, H3: 80, H2: 70, H1: 50, W: 20 },
    },
    // chance that a new cell copies the paying symbol right below it (stacks)
    clump: { base: 0.287, squeak: 0.30, race: 0.072, court: 0.057, king: 0.345 },
    // pay in 1/100 bet by cluster size: 5, 6, 7, 8-9, 10-12, 13-16, 17+
    pay: {
      L1: [10, 15, 20, 25, 50, 150, 500],
      L2: [10, 15, 20, 30, 60, 200, 600],
      L3: [10, 20, 25, 40, 80, 250, 800],
      L4: [15, 20, 30, 50, 100, 300, 1000],
      L5: [15, 25, 40, 65, 120, 400, 1200],
      H4: [25, 40, 65, 100, 200, 600, 2000],
      H3: [30, 50, 80, 120, 250, 800, 2500],
      H2: [40, 65, 100, 160, 320, 1000, 3000],
      H1: [80, 120, 200, 320, 650, 2000, 5000],
    },
    sizeFrom: [5, 6, 7, 8, 10, 13, 17],            // smallest cluster of each pay column
    // the knot: multiplier for 1, 2, 3 ... rats (more rats than the list keep the last value)
    ladder: [1, 2, 3, 5, 8, 12, 20, 30, 45, 65, 100, 150, 250, 350, 500, 750, 1000],
    // how often 0..7 columns show a BONUS symbol on the opening drop
    scat: {
      base: [1000000, 330000, 46000, 983, 34.4, 1.6, 0.16, 0.018],
      ante: [1000000, 420000, 110000, 15500, 400, 10.4, 1, 0.12],
      fs:   [4000, 1500, 300, 60, 3, 0, 0, 0],
    },
    need: [3, 4, 5],
    fs: {
      race:  { spins: 8, add: 3, rats: 8, per: 1 },
      court: { spins: 10, add: 3, rats: 4, per: 1, grow: 1 },
      king:  { spins: 6, add: 2, rats: 8, per: 2, sure: true, floor: 30000 },
    },
    squeak: { rats: [8, 9, 10, 11, 12, 13, 15, 17], w: [26, 26, 18, 12, 8, 5, 3, 2] },   // Big Squeak: starting rats and their share
    maxSpins: 30,
    maxSteps: 60,
    mystery: { race: 0.684, court: 0.268, king: 0.048 },   // Mystery Grate: exact shares of 3 / 4 / 5 BONUS (never empty)
    cost: { base: 1, ante: 2, squeak: 100, race: 100, court: 300, mystery: 300 },
  };

  // ---------------- configuration ----------------
  const COLS = 7, ROWS = 6, CELLS = COLS * ROWS, MINC = 5;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];
  const TOK = REG.concat(['W', 'S']);              // token of a cell: paying symbols, W wild, S bonus
  const WILD = 9, SCAT = 10, EMPTY = -1;
  const MODES = {
    base:    { cost: T.cost.base,    label: 'Base game' },
    ante:    { cost: T.cost.ante,    label: 'Gutter Run' },
    squeak:  { cost: T.cost.squeak,  label: 'Big Squeak' },
    race:    { cost: T.cost.race,    label: 'Rat Race' },
    court:   { cost: T.cost.court,   label: 'Sewer Court' },
    mystery: { cost: T.cost.mystery, label: 'Mystery Grate' },
  };
  const BONUS = { race: 'Rat Race', court: 'Sewer Court', king: 'King of the Drains' };
  const KINDS = ['race', 'court', 'king'];
  const kindFor = n => (n >= T.need[2] ? 'king' : n >= T.need[1] ? 'court' : n >= T.need[0] ? 'race' : null);
  const WINCAP = T.wincap;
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
      list = [{ ad: 'dogal', lo: 0, hi: 2 }, { ad: 'race', lo: 3, hi: 3 }, { ad: 'court', lo: 4, hi: 4 }, { ad: 'king', lo: 5, hi: COLS }]
        .map(L => Object.assign(L, { olasilik: sum(L.lo, L.hi) }));
    } else if (mode === 'mystery') {
      list = KINDS.map((k, i) => ({ ad: k, lo: 3 + i, hi: 3 + i, olasilik: T.mystery[k] }));
    } else list = [{ ad: mode, lo: 0, hi: 0, olasilik: 1 }];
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
  function squeakTab() {
    if (TAB.sq) return TAB.sq;
    let tot = 0; const cum = []; for (const x of T.squeak.w) { tot += x; cum.push(tot); }
    return (TAB.sq = { cum, tot });
  }
  const multOf = rats => T.ladder[Math.min(rats, T.ladder.length) - 1];

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'ratknot|' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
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
  // Mystery Grate only: columns 0 and 1 always hold a BONUS, the other k - 2 BONUS columns are drawn uniformly from columns 2-6
  function mysteryCols(rng, k) {
    const a = [2, 3, 4, 5, 6], m = k - 2;
    for (let i = 0; i < m; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return [0, 1].concat(a.slice(0, m).sort((x, y) => x - y));
  }
  // fills the empty cells of column c from the bottom up; returns the new tokens top to bottom
  function fillCol(rng, b, c, P, clump) {
    const o = c * ROWS, s = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      const i = o + r; if (b[i] !== EMPTY) continue;
      const below = r < ROWS - 1 ? b[i + 1] : EMPTY;
      const t = below >= 0 && below < WILD && rng() < clump ? below : pickSym(rng, P);
      b[i] = t; s.unshift(TOK[t]);
    }
    return s;
  }

  // ---------------- cluster evaluation ----------------
  const _stack = new Int32Array(CELLS), _seen = new Uint8Array(CELLS), _cnt = new Int32Array(REG.length);
  function payOf(s, n) { const f = T.sizeFrom; let k = f.length - 1; while (n < f[k]) k--; return T.pay[REG[s]][k]; }
  // clusters on the board b: [{ s, cells, pay }]; marks every winning cell in hit
  function evaluate(b, hit) {
    const wins = [];
    hit.fill(0); _cnt.fill(0);
    let wild = 0;
    for (let i = 0; i < CELLS; i++) { const t = b[i]; if (t >= 0 && t < WILD) _cnt[t]++; else if (t === WILD) wild++; }
    for (let s = 0; s < REG.length; s++) {
      if (!_cnt[s] || _cnt[s] + wild < MINC) continue;
      _seen.fill(0);
      for (let i0 = 0; i0 < CELLS; i0++) {
        if (b[i0] !== s || _seen[i0]) continue;
        let top = 0; const comp = [];
        _stack[top++] = i0; _seen[i0] = 1;
        while (top) {
          const i = _stack[--top]; comp.push(i);
          const r = i % ROWS;
          if (r > 0) { const j = i - 1; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[top++] = j; } }
          if (r < ROWS - 1) { const j = i + 1; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[top++] = j; } }
          if (i >= ROWS) { const j = i - ROWS; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[top++] = j; } }
          if (i < CELLS - ROWS) { const j = i + ROWS; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[top++] = j; } }
        }
        if (comp.length < MINC) continue;
        comp.sort((x, y) => x - y);
        for (let k = 0; k < comp.length; k++) hit[comp[k]] = 1;
        wins.push({ s, cells: comp, pay: payOf(s, comp.length) });
      }
    }
    return wins;
  }
  const boardOf = b => { const out = []; for (let c = 0; c < COLS; c++) { const col = []; for (let r = 0; r < ROWS; r++) col.push(TOK[b[c * ROWS + r]]); out.push(col); } return out; };
  const cr = i => [Math.floor(i / ROWS), i % ROWS];

  // ---------------- one spin ----------------
  // S: { phase, gameType, cols (columns with a BONUS symbol), knot { rats }, per (rats per tumble), before, sure }
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, b = ctx.b, hit = ctx.hit, knot = S.knot;
    const P = poolFor(S.phase), clump = T.clump[S.phase];
    let bonus, wins;
    for (;;) {
      b.fill(EMPTY); bonus = [];
      for (const c of S.cols) { const r = Math.floor(rng() * ROWS); b[c * ROWS + r] = SCAT; bonus.push([c, r]); }
      for (let c = 0; c < COLS; c++) fillCol(rng, b, c, P, clump);
      wins = evaluate(b, hit);
      if (!S.sure || wins.length) break;
    }
    const bonusCols = ALL_COLS.map(c => (S.cols.indexOf(c) >= 0 ? 1 : 0));
    ev.push({ type: 'reveal', gameType: S.gameType, board: boardOf(b), bonus, bonusCols, rats: knot.rats, mult: multOf(knot.rats) });
    let spinWin = 0, steps = 0, capped = false;
    while (wins.length) {
      steps++;
      const mult = multOf(knot.rats); let pays = 0;
      for (const w of wins) pays += w.pay;
      const win = pays * mult; spinWin += win;
      ev.push({ type: 'win', step: steps, clusters: wins.map(w => ({ sym: REG[w.s], n: w.cells.length, cells: w.cells.map(cr), pay: w.pay })), pays, rats: knot.rats, mult, win, spinWin });
      if (S.before + spinWin >= T.wincap) { capped = true; break; }
      if (steps >= T.maxSteps) break;
      // the winners are dragged down through the grate, rats join the knot, the rest falls (BONUS symbols too), new symbols drop in
      knot.rats += S.per;
      const drop = [];
      for (let c = 0; c < COLS; c++) {
        const o = c * ROWS; let w = ROWS - 1;
        for (let r = ROWS - 1; r >= 0; r--) { const i = o + r; if (!hit[i]) { b[o + w] = b[i]; w--; } }
        for (let r = 0; r <= w; r++) b[o + r] = EMPTY;
        drop.push(fillCol(rng, b, c, P, clump));
      }
      ev.push({ type: 'tumble', add: S.per, rats: knot.rats, mult: multOf(knot.rats), drop });
      wins = evaluate(b, hit);
    }
    if (!capped) ev.push({ type: 'spinEnd', steps, win: spinWin, rats: knot.rats, mult: multOf(knot.rats) });
    return { win: spinWin, steps, capped, bonus };
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, pos, total) {
    const K = T.fs[kind], rng = ctx.rng, knot = { rats: K.rats };
    let fsWin = 0, capped = false;
    ev.push({ type: 'fsTrigger', kind, name: BONUS[kind], spins: K.spins, bonus: pos, rats: knot.rats, mult: multOf(knot.rats) });
    let left = K.spins, n = 0;
    while (left > 0) {
      left--; n++;
      if (K.grow) knot.rats += K.grow;            // Sewer Court: a rat joins the knot before every free spin
      ev.push({ type: 'fsSpin', n, left, add: K.grow || 0, rats: knot.rats, mult: multOf(knot.rats) });
      const cols = pickCols(rng, drawScat(rng, 'fs', 0, COLS));
      const r = playSpin(ctx, ev, { phase: kind, gameType: 'freegame', cols, knot, per: K.per, before: total.v + fsWin, sure: !!K.sure });
      if (r.capped) { capped = true; break; }
      fsWin += r.win;
      if (r.bonus.length >= T.need[0]) {
        const add = Math.min(K.add, T.maxSpins - n - left);
        if (add > 0) { left += add; ev.push({ type: 'retrigger', add, bonus: r.bonus, left }); }
      }
    }
    if (capped) { fsWin = T.wincap - total.v; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    else if (K.floor && fsWin < K.floor) {
      const to = Math.min(K.floor, T.wincap - total.v);
      ev.push({ type: 'floor', from: fsWin, to });
      fsWin = to;
    }
    ev.push({ type: 'fsEnd', kind, spins: n, win: fsWin, rats: knot.rats, mult: multOf(knot.rats) });
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  function playRound(mode, id) {
    const L = katmanOf(mode, id);
    const rng = prng(seedOf(mode, id));
    const ctx = { rng, b: new Int8Array(CELLS), hit: new Uint8Array(CELLS) };
    const ev = [], total = { v: 0, capped: false };
    if (mode === 'squeak') {
      const R = squeakTab(), x = rng() * R.tot; let k = 0; while (k < R.cum.length - 1 && x >= R.cum[k]) k++;
      const knot = { rats: T.squeak.rats[k] };
      ev.push({ type: 'squeak', rats: knot.rats, mult: multOf(knot.rats) });
      const r = playSpin(ctx, ev, { phase: 'squeak', gameType: 'basegame', cols: [], knot, per: 1, before: 0, sure: true });
      const pay = r.capped ? T.wincap : Math.min(T.wincap, r.win);
      if (r.capped) ev.push({ type: 'wincap', win: T.wincap });
      ev.push({ type: 'finalWin', win: pay });
      return { id, payoutMultiplier: pay, events: ev };
    }
    let cols;
    if (mode === 'base' || mode === 'ante') cols = pickCols(rng, drawScat(rng, mode, L.lo, L.hi));
    else if (mode === 'mystery') { ev.push({ type: 'mystery', kind: L.ad, name: BONUS[L.ad], bonusCount: L.lo }); cols = mysteryCols(rng, L.lo); }
    else cols = pickCols(rng, mode === 'court' ? T.need[1] : T.need[0]);
    const r = playSpin(ctx, ev, { phase: 'base', gameType: 'basegame', cols, knot: { rats: 1 }, per: 1, before: 0, sure: false });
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
    T, COLS, ROWS, CELLS, MINC, REG, TOK, SYMBOLS: TOK, MODES, BONUS, KINDS, WINCAP, KATMAN_BOYU, LADDER: T.ladder, PAYTABLE: T.pay,
    katmanlar, katmanOf, kindFor, multOf, mysteryCols, payOf: (sym, n) => payOf(REG.indexOf(sym), n), scatTable, playRound, _reset,
  };
  root.Motor = API;                                // the template's global name (game/oyun.js reads root.Motor)
  root.RatKnotworkEngine = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
