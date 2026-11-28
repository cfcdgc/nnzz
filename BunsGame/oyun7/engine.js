/* BunsGame game 7 engine: Roll Model — one deterministic source of truth for the rules.
   Node (math/run.js) simulates every round and writes the Stake Engine files; the browser rebuilds a book from (mode, id).
   Book = { id, payoutMultiplier, events } — payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   The game: 6 columns x 5 rows, cluster pays. 5 or more of the same symbol touching side to side or up and down pay
   (table T.pay, by cluster size). WILD stands in for every paying symbol and never pays on its own. Winning clusters leave
   the board, what is above falls and new symbols drop in until nothing pays (one spin = the opening drop plus its tumbles).
   New symbols land in stacks: a new cell copies the paying symbol right below it with chance T.clump, otherwise it is
   drawn from the weight table. The draw never looks at the result.

   THE BALL sits on top of the board and never enters it. Every symbol of every winning cluster (wilds included) sticks to
   it. The ball has 12 sizes; size = multiplier (T.mults). It grows a size each time the symbols stuck so far reach the
   next step of T.steps. A GOLD NUGGET pays nothing and builds no cluster; on every winning step all nuggets on the board
   stick to the ball too and each grows it one whole size. When the chain ends the ball rolls over the board:
   spin win = (sum of the cluster pays of the spin) x (ball multiplier at the end of the chain). One multiplier, used once.
   In the base game the ball is back at x1 on every spin. In the bonuses it is never reset.

   BONUS symbols (scatters) land on the opening drop only, at most one per column, and stay through the tumbles:
   3 = Night Drive: free spins, the ball starts at size T.fs.night.start and keeps its size for the whole bonus.
   4 = High Roller Suite: free spins, the ball starts bigger and keeps its size; the Steamroller takes low symbols off the
       reels for the rest of the bonus, one after each of the free spins listed in T.fs.suite.roller (10 first, then J, then Q).
   5+ = Golden Mile (hidden, never for sale): a few free spins, the ball starts small but EVERY winning step grows it one
       whole size, whatever the number of symbols (nuggets add theirs on top).
   3 or more BONUS in a free spin give extra spins. One Big Roll is a bet of its own: ONE spin, the ball rolls in at a
   mystery size (T.roll), the opening drop always holds a cluster (drops without one are not dealt) and the ball keeps
   growing by the normal rule. The round ends when it reaches the max win. Every round is a natural round.          */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 500000,                               // max win in 1/100 bet: 5,000x (brand rule)
    // weights of a freshly drawn cell: 9 paying symbols (low to high), WILD, Gold Nugget
    weight: {
      base:  { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H4: 90, H3: 80, H2: 70, H1: 50, W: 50, N: 4 },
      roll:  { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H4: 90, H3: 80, H2: 70, H1: 50, W: 40, N: 8 },
      night: { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H4: 90, H3: 80, H2: 70, H1: 50, W: 20, N: 1 },
      suite: { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H4: 90, H3: 80, H2: 70, H1: 50, W: 15, N: 1 },
      mile:  { L1: 130, L2: 130, L3: 120, L4: 120, L5: 110, H4: 90, H3: 80, H2: 70, H1: 50, W: 17, N: 2 },
    },
    // chance that a new cell copies the paying symbol right below it (stacks)
    clump: { base: 0.385, roll: 0.449, night: 0.2311, suite: 0.2348, mile: 0.6371 },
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
    // the ball: multiplier of each size, and the number of stuck symbols at which it is reached
    mults: [1, 2, 3, 5, 8, 12, 20, 35, 60, 100, 250, 500],
    steps: [0, 24, 48, 72, 98, 126, 156, 188, 222, 258, 296, 336],
    // how often 0..6 columns show a BONUS symbol on the opening drop
    scat: {
      base: [1000000, 330000, 46000, 1530.65, 45.92, 8.57, 0.612],
      ante: [1000000, 420000, 110000, 17688.7, 61.91, 7.22, 0.516],
      fs:   [4000, 1500, 300, 60, 3, 0, 0],
    },
    need: [3, 4, 5],
    fs: {
      night: { spins: 12, add: 3, start: 7 },
      suite: { spins: 8, add: 3, start: 9, roller: [4, 7, 10] },   // after these free spins the Steamroller takes L1, then L2, then L3 off the reels (the third only with extra spins)
      mile:  { spins: 3, add: 3, start: 2, perStep: true },
    },
    roll: { sizes: [7, 8, 9, 10, 11, 12], w: [31, 31, 22, 10, 4, 2] },   // One Big Roll: starting size (x20 ... x500) and its share
    maxSpins: 30,
    maxSteps: 60,
    mystery: { p: [0.50, 0.30, 0.20] },           // Mystery Ride: share of Night Drive / High Roller Suite / Golden Mile (never empty)
    cost: { base: 1, ante: 2, roll: 100, night: 100, suite: 300, mystery: 330 },
  };

  // ---------------- configuration ----------------
  const COLS = 6, ROWS = 5, CELLS = COLS * ROWS, MINC = 5;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];
  const CH = '123456789WSN';                      // board string: 1-9 paying symbols, W wild, S bonus, N nugget
  const WILD = 9, SCAT = 10, NUG = 11, EMPTY = -1;
  const MODES = {
    base:    { cost: T.cost.base,    label: 'Base game' },
    ante:    { cost: T.cost.ante,    label: 'Fast Lane' },
    roll:    { cost: T.cost.roll,    label: 'One Big Roll' },
    night:   { cost: T.cost.night,   label: 'Night Drive' },
    suite:   { cost: T.cost.suite,   label: 'High Roller Suite' },
    mystery: { cost: T.cost.mystery, label: 'Mystery Ride' },
  };
  const MODE_SALT = { base: 701, ante: 709, roll: 719, night: 727, suite: 733, mystery: 739 };   // own salts: no round repeats an earlier game's
  const KINDS = ['none', 'night', 'suite', 'mile'];
  const kindFor = n => (n >= T.need[2] ? 'mile' : n >= T.need[1] ? 'suite' : n >= T.need[0] ? 'night' : 'none');
  const STEP = 10000000;
  const STRATA = {
    spin: [{ from: 1, key: 'none' }, { from: STEP, key: 'night' }, { from: 2 * STEP, key: 'suite' }, { from: 3 * STEP, key: 'mile' }],
    mystery: [{ from: 1, key: 'night' }, { from: STEP, key: 'suite' }, { from: 2 * STEP, key: 'mile' }],
    buy: [{ from: 1, key: 'buy' }],
  };
  const isSpin = mode => mode === 'base' || mode === 'ante';
  const strataFor = mode => (mode === 'mystery' ? STRATA.mystery : isSpin(mode) ? STRATA.spin : STRATA.buy);
  function stratumOf(mode, id) { const S = strataFor(mode); let k = 0; for (let i = 0; i < S.length; i++) if (id >= S[i].from) k = i; return k; }

  let TAB = {};
  const _reset = () => { TAB = {}; for (const m in MODES) MODES[m].cost = T.cost[m]; };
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
  // cumulative weights of a fresh cell; mask = paying symbols the Steamroller has taken off (bit i = REG[i])
  function poolFor(phase, mask) {
    const id = 'p:' + phase + ':' + mask; if (TAB[id]) return TAB[id];
    const W = T.weight[phase], syms = [], cum = []; let tot = 0;
    for (let i = 0; i < REG.length; i++) { if ((mask >> i) & 1) continue; tot += W[REG[i]]; syms.push(i); cum.push(tot); }
    if (W.W > 0) { tot += W.W; syms.push(WILD); cum.push(tot); }
    if (W.N > 0) { tot += W.N; syms.push(NUG); cum.push(tot); }
    return (TAB[id] = { syms, cum, tot, n: syms.length });
  }
  function rollTab() {
    if (TAB.roll) return TAB.roll;
    let tot = 0; const cum = []; for (const x of T.roll.w) { tot += x; cum.push(tot); }
    return (TAB.roll = { cum, tot });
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
  function pickCols(rng, from, k) {
    const a = from.slice();
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k).sort((x, y) => x - y);
  }
  const ALL_COLS = [0, 1, 2, 3, 4, 5];
  // fills the empty cells of column c from the bottom up; returns the new symbols top to bottom
  function fillCol(rng, b, c, P, clump) {
    const o = c * ROWS; let s = '';
    for (let r = ROWS - 1; r >= 0; r--) {
      const i = o + r; if (b[i] !== EMPTY) continue;
      const below = r < ROWS - 1 ? b[i + 1] : EMPTY;
      const t = below >= 0 && below < WILD && rng() < clump ? below : pickSym(rng, P);
      b[i] = t; s = CH[t] + s;
    }
    return s;
  }

  // ---------------- the ball ----------------
  // ball: { count (symbols stuck), start (size it started at), nug (nuggets stuck), steps (winning steps), perStep }
  function sizeOf(ball) {
    let k;
    if (ball.perStep) k = ball.start + ball.steps + ball.nug;
    else { k = 1; while (k < T.steps.length && ball.count >= T.steps[k]) k++; k += ball.start - 1 + ball.nug; }
    return k > T.mults.length ? T.mults.length : k;
  }
  const newBall = (start, perStep) => ({ count: 0, start, nug: 0, steps: 0, perStep: !!perStep });

  // ---------------- cluster evaluation ----------------
  const _stack = new Int32Array(CELLS), _seen = new Uint8Array(CELLS), _cnt = new Int32Array(REG.length);
  function payOf(s, n) { const f = T.sizeFrom; let k = f.length - 1; while (n < f[k]) k--; return T.pay[REG[s]][k]; }
  // clusters on the board b: [{ sym, cells, pay }]; marks every winning cell in hit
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
        wins.push({ sym: REG[s], cells: comp, pay: payOf(s, comp.length) });
      }
    }
    return wins;
  }
  const boardStr = b => { let s = ''; for (let i = 0; i < CELLS; i++) s += CH[b[i]]; return s; };

  // ---------------- one spin ----------------
  // S: { phase, cols (columns with a BONUS symbol), ball, before, mask (Steamroller), sure (opening drop holds a cluster) }
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, b = ctx.b, hit = ctx.hit, ball = S.ball;
    const P = poolFor(S.phase, S.mask || 0), clump = T.clump[S.phase];
    let scat, wins;
    for (;;) {
      b.fill(EMPTY); scat = [];
      for (const c of S.cols) { const r = Math.floor(rng() * ROWS); b[c * ROWS + r] = SCAT; scat.push([c, r]); }
      for (let c = 0; c < COLS; c++) fillCol(rng, b, c, P, clump);
      wins = evaluate(b, hit);
      if (!S.sure || wins.length) break;
    }
    const s0 = sizeOf(ball);
    ev.push({ type: 'reveal', board: boardStr(b), scatters: scat.length, count: ball.count, size: s0, mult: T.mults[s0 - 1] });
    let pays = 0, steps = 0, capped = false, mult = T.mults[s0 - 1];
    while (wins.length) {
      steps++;
      let stuck = 0; for (let i = 0; i < CELLS; i++) if (hit[i]) stuck++;
      const nug = [];
      for (let i = 0; i < CELLS; i++) if (b[i] === NUG) { nug.push(i); hit[i] = 1; }
      ball.count += stuck; ball.nug += nug.length; ball.steps++;
      for (const w of wins) pays += w.pay;
      const size = sizeOf(ball); mult = T.mults[size - 1];
      ev.push({ type: 'win', clusters: wins, nuggets: nug, stuck, count: ball.count, size, mult, pays });
      if (S.before + pays * mult >= T.wincap) { capped = true; break; }
      if (steps >= T.maxSteps) break;
      // the winners and the nuggets leave, the rest falls (BONUS symbols too), new symbols drop in
      const drop = [];
      for (let c = 0; c < COLS; c++) {
        const o = c * ROWS; let w = ROWS - 1;
        for (let r = ROWS - 1; r >= 0; r--) { const i = o + r; if (!hit[i]) { b[o + w] = b[i]; w--; } }
        for (let r = 0; r <= w; r++) b[o + r] = EMPTY;
        drop.push(fillCol(rng, b, c, P, clump));
      }
      ev.push({ type: 'tumble', drop });
      wins = evaluate(b, hit);
    }
    const win = steps ? pays * mult : 0;
    if (steps && !capped) ev.push({ type: 'spinEnd', pays, mult, win });
    return { win, pays, mult, steps, capped, scat, size: sizeOf(ball) };
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, pos, total) {
    const K = T.fs[kind], rng = ctx.rng;
    const ball = newBall(K.start, K.perStep);
    let fsWin = 0, capped = false, mask = 0, rolled = 0;
    ev.push({ type: 'fsTrigger', kind, spins: K.spins, pos, size: K.start, mult: T.mults[K.start - 1] });
    let left = K.spins, n = 0;
    while (left > 0) {
      left--; n++;
      ev.push({ type: 'fsSpin', n, left });
      if (K.roller) {
        // the Steamroller: after the free spins listed in K.roller the next low symbol is taken off the reels for the rest of the bonus
        while (rolled < K.roller.length && n > K.roller[rolled]) {
          mask |= 1 << rolled;
          ev.push({ type: 'steamroll', sym: REG[rolled] });
          rolled++;
        }
      }
      const cols = pickCols(rng, ALL_COLS, drawScat(rng, 'fs', 0, COLS));
      const r = playSpin(ctx, ev, { phase: kind, cols, ball, before: total.v + fsWin, mask });
      if (r.capped) { capped = true; break; }
      fsWin += r.win;
      if (r.scat.length >= T.need[0]) {
        const add = Math.min(K.add, T.maxSpins - n - left);
        if (add > 0) { left += add; ev.push({ type: 'retrigger', add, pos: r.scat, left }); }
      }
    }
    if (capped) { fsWin = T.wincap - total.v; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    const size = sizeOf(ball);
    ev.push({ type: 'fsEnd', win: fsWin, size, mult: T.mults[size - 1] });
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  function playRound(mode, id) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    const rng = mulberry32(seedFor(mode, id));
    const ctx = { rng, b: new Int8Array(CELLS), hit: new Uint8Array(CELLS) };
    const ev = [], total = { v: 0, capped: false };
    const st = stratumOf(mode, id);
    if (mode === 'roll') {
      // One Big Roll: the starting size is drawn first, from its own table
      const R = rollTab(), x = rng() * R.tot; let k = 0; while (k < R.cum.length - 1 && x >= R.cum[k]) k++;
      const start = T.roll.sizes[k];
      ev.push({ type: 'bigRoll', size: start, mult: T.mults[start - 1] });
      const r = playSpin(ctx, ev, { phase: 'roll', cols: [], ball: newBall(start), before: 0, sure: true });
      const pay = r.capped ? T.wincap : Math.min(T.wincap, r.win);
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
      cols = [0, 1].concat(pickCols(rng, [2, 3, 4, 5], st + 1));
    } else {
      cols = pickCols(rng, ALL_COLS, mode === 'suite' ? T.need[1] : T.need[0]);
    }
    const r = playSpin(ctx, ev, { phase: 'base', cols, ball: newBall(1), before: 0 });
    if (r.capped) { total.v = T.wincap; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    else {
      total.v = r.win;
      if (r.scat.length >= T.need[0]) playFree(ctx, ev, kindFor(r.scat.length), r.scat, total);
    }
    const pm = Math.min(T.wincap, total.v);
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  const API = {
    T, playRound, evaluate, sizeOf, newBall, MODES, REG, CH, COLS, ROWS, CELLS, MINC, KINDS, kindFor, PAYTABLE: T.pay, MULTS: T.mults, STEPS: T.steps,
    STRATA, strataFor, stratumOf, strataShares, classShares, scatTable, isSpin, _reset,
    get WINCAP() { return T.wincap; },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.RollModelEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
