/* Mimic Overbite engine — AsteraWorks (AW21). The ONE source of the rules (game/engine.js is a byte copy).
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   The board is the mouth of a treasure-chest mimic: 7 columns x 6 rows (Open Wide: 7 or 8 rows).
   Cluster pays: 5 or more of the same symbol touching side to side or up and down pay (T.pay, by cluster size).
   WILD (gold denture) joins every cluster and never pays on its own. BONUS (padlock) pays nothing and joins no cluster.
   Winning clusters leave the board, what is above falls (padlocks too) and new symbols drop in, until nothing pays.
   New symbols land in stacks: a new cell copies the paying symbol right below it with chance T.clump.

   THE TEETH: 7 molars on the lid, one over each column. Ladder x1 x2 x3 x5 x10 x25 x50 x100 (gold crown) x250 x500.
   A cluster pays  pay(symbol, size) x (SUM of the teeth over the columns the cluster touches).
   All clusters of one drop are paid with the teeth as they are, then the mimic bites: every column touched by a paying
   cluster of that drop climbs `step` rungs (1; Gold Fillings and Open Wide 2), x500 at most.
   Base game: every spin starts with all teeth at x1. In the free spins the teeth never reset.

   BONUS padlocks land on the opening drop only, at most one per column, and fall with the tumbles.
     3 padlocks  = Feeding Time:   10 free spins, teeth start at x1, one rung per bite.
     4 padlocks  = Gold Fillings:  6 free spins, teeth start at x5, two rungs per bite.
     5+ padlocks = Open Wide (hidden, never for sale): 10 free spins, the jaw opens a 7th row at once, teeth start at x10,
                   two rungs per bite; every retrigger opens one more row (8 at most).
   3+ padlocks in a free spin give 5 more spins (30 free spins per bonus at most).
   Gold Crown (bought, 100x): ONE spin, no padlocks; every tooth starts as a gold crown x5 ... x500 (T.crown); the opening
   drop always holds a paying cluster (drops without one are not dealt, so no purchase pays 0); bites climb as usual.
   Mystery Chest (bought, 300x): nothing / Feeding Time / Gold Fillings / Open Wide, with the published shares T.mystery.
   Every Mystery buy spin lands a padlock in BOTH of the first two columns (v0.5.0, the owner 2 Dec: "an empty Mystery looked like a
   plain spin"); the rest of the columns turn under tension and the result is how many more land there (nothing = it stays at 2;
   Feeding Time 3, Gold Fillings 4, Open Wide 5). Board set-up only: the shares and the RTP do not change. Open Wide from the Mystery Chest always pays at least T.mystery.floor (300x) in
   total: when its spins run out below that, extra spins follow one at a time ('overtime') until the round total reaches it
   (after T.mystery.floorSpins extra spins the difference would be added: 'floorTopUp'). Only the Mystery Chest has this
   floor; Open Wide from padlocks in the base game or Extra Bait is unchanged.
   Max win 10,000x: the round ends there. Every round is a natural round.

   Layered ids ("katmanli kimlikler"): id = layer * KATMAN_BOYU + n. katmanlar(mode) gives every layer its EXACT natural
   probability; math/run.js writes it into the lookup table. Layers: base/ante by padlocks on the opening drop
   (0-2 / 3 / 4 / 5+), Mystery by its result; the bought modes have one layer.
   Events: math/OLAYLAR.md.                                                                                          */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 1000000,                                   // 10,000x bet, in 1/100 of the bet
    ladder: [1, 2, 3, 5, 10, 25, 50, 100, 250, 500],   // tooth rungs, x500 the top
    // weights of a freshly drawn cell: 9 paying symbols (low to high) and WILD
    weight: {
      base:  { L1: 120, L2: 120, L3: 110, L4: 110, L5: 100, H4: 80, H3: 70, H2: 60, H1: 45, W: 14 },
      crown: { L1: 120, L2: 120, L3: 110, L4: 110, L5: 100, H4: 80, H3: 70, H2: 60, H1: 45, W: 14 },
      feed:  { L1: 120, L2: 120, L3: 110, L4: 110, L5: 100, H4: 80, H3: 70, H2: 60, H1: 45, W: 18.2 },
      gold:  { L1: 120, L2: 120, L3: 110, L4: 110, L5: 100, H4: 80, H3: 70, H2: 60, H1: 45, W: 9.5 },
      open:  { L1: 120, L2: 120, L3: 110, L4: 110, L5: 100, H4: 80, H3: 70, H2: 60, H1: 45, W: 18.5 },
    },
    clump: { base: 0.22, crown: 0.22, feed: 0.22, gold: 0.22, open: 0.22 },
    // pay in 1/100 bet by cluster size: 5, 6, 7, 8-9, 10-12, 13-16, 17-20, 21+
    sizeFrom: [5, 6, 7, 8, 10, 13, 17, 21],
    pay: {
      L1: [8, 10, 12, 15, 30, 200, 800, 2500],
      L2: [8, 10, 12, 15, 30, 200, 800, 2500],
      L3: [8, 12, 15, 20, 40, 250, 1000, 3000],
      L4: [8, 12, 15, 20, 40, 250, 1000, 3000],
      L5: [10, 15, 20, 30, 50, 300, 1200, 4000],
      H4: [15, 20, 30, 45, 75, 500, 2000, 6000],
      H3: [20, 30, 40, 60, 100, 750, 3000, 10000],
      H2: [30, 40, 50, 75, 120, 1000, 5000, 15000],
      H1: [40, 50, 60, 100, 150, 1500, 8000, 25000],
    },
    // how often 0..7 columns show a padlock on the opening drop (relative weights)
    locks: {
      base: [1000000, 300000, 40000, 4753, 134.5, 12, 1.4, 0.05],
      ante: [1000000, 420000, 100000, 31850, 901, 81.5, 8.2, 0.39],
      fs:   [6000, 1600, 200, 60, 2, 0, 0, 0],
    },
    fs: {
      feed: { spins: 10, start: 1,  step: 1, top: 500, rows: 6 },
      gold: { spins: 6,  start: 5,  step: 2, top: 500, rows: 6 },
      open: { spins: 10, start: 10, step: 2, top: 500, rows: 7, grow: true },
    },
    retrigger: 5, maxSpins: 30, maxSteps: 60,
    // Gold Crown: every tooth starts as one of these crowns (relative weights)
    crown: { v: [5, 10, 25, 50, 100, 250, 500], w: [25, 45, 60, 80, 100, 45, 20] },
    mystery: { kinds: ['none', 'feed', 'gold', 'open'], p: [0.25, 0.33, 0.34, 0.08], floor: 30000, floorSpins: 100 },
    cost: { base: 1, ante: 3, crown: 100, feed: 100, gold: 300, mystery: 300 },
  };

  // ---------------- configuration ----------------
  const COLS = 7, ROWS = 6, MAX_ROWS = 8, MINC = 5;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];   // lowest to highest
  const WILD = 9, LOCK = 10, EMPTY = -1;
  const ID = REG.concat(['W', 'S']);                                      // code -> symbol id
  const SYMBOLS = ID.slice();
  const MODES = {
    base:    { cost: T.cost.base,    label: 'Base game' },
    ante:    { cost: T.cost.ante,    label: 'Extra Bait' },
    crown:   { cost: T.cost.crown,   label: 'Gold Crown' },
    feed:    { cost: T.cost.feed,    label: 'Feeding Time' },
    gold:    { cost: T.cost.gold,    label: 'Gold Fillings' },
    mystery: { cost: T.cost.mystery, label: 'Mystery Chest' },
  };
  const KINDS = { feed: 'Feeding Time', gold: 'Gold Fillings', open: 'Open Wide' };
  const MODE_SALT = { base: 2101, ante: 2111, crown: 2113, feed: 2129, gold: 2131, mystery: 2137 };
  const WINCAP = T.wincap;
  const KATMAN_BOYU = 10000000;
  const kindFor = n => (n >= 5 ? 'open' : n === 4 ? 'gold' : n === 3 ? 'feed' : null);
  const LOCKS_OF = { feed: 3, gold: 4, open: 5 };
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
  const lockTable = key => TAB['l:' + key] || (TAB['l:' + key] = norm(T.locks[key]));
  function pool(phase) {
    const id = 'p:' + phase; if (TAB[id]) return TAB[id];
    const W = T.weight[phase], syms = [], cum = []; let tot = 0;
    for (let i = 0; i < REG.length; i++) { tot += W[REG[i]]; syms.push(i); cum.push(tot); }
    if (W.W > 0) { tot += W.W; syms.push(WILD); cum.push(tot); }
    return (TAB[id] = { syms, cum, tot, n: syms.length });
  }
  const crownP = () => TAB.crown || (TAB.crown = norm(T.crown.w));

  // ---------------- layers ----------------
  const PAT = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (PAT[mode]) return PAT[mode];
    let list;
    if (isSpin(mode)) {
      const p = lockTable(mode);
      list = [
        { ad: 'none', kind: null, lo: 0, hi: 2, olasilik: p[0] + p[1] + p[2] },
        { ad: 'feed', kind: 'feed', lo: 3, hi: 3, olasilik: p[3] },
        { ad: 'gold', kind: 'gold', lo: 4, hi: 4, olasilik: p[4] },
        { ad: 'open', kind: 'open', lo: 5, hi: 7, olasilik: p[5] + p[6] + p[7] },
      ];
    } else if (mode === 'mystery') {
      list = T.mystery.kinds.map((k, i) => ({ ad: k, kind: k === 'none' ? null : k, olasilik: T.mystery.p[i] }));
    } else {
      list = [{ ad: mode, kind: mode, olasilik: 1 }];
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
  function pickSym(rng, P) { const x = rng() * P.tot; for (let i = 0; i < P.n; i++) if (x < P.cum[i]) return P.syms[i]; return P.syms[P.n - 1]; }
  // number of padlocks in [lo, hi] from the table of `key`
  function drawLocks(rng, key, lo, hi) {
    if (lo === hi) return lo;
    const p = lockTable(key); let tot = 0;
    for (let n = lo; n <= hi; n++) tot += p[n];
    let x = rng() * tot, last = lo;
    for (let n = lo; n <= hi; n++) if (p[n] > 0) { last = n; x -= p[n]; if (x < 0) return n; }
    return last;
  }
  // Mystery buy spin: columns 1 and 2 always, the other k - 2 padlocks among columns 3..7
  function pickColsMystery(rng, k) {
    const a = [2, 3, 4, 5, 6], m = k - 2;
    for (let i = 0; i < m; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return [0, 1].concat(a.slice(0, m).sort((x, y) => x - y));
  }
  function pickCols(rng, k) {
    const a = [0, 1, 2, 3, 4, 5, 6];
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (COLS - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k).sort((x, y) => x - y);
  }
  // the 7 crowns of Gold Crown, each drawn on its own from T.crown
  function drawCrowns(rng) { const p = crownP(), out = []; for (let c = 0; c < COLS; c++) out.push(T.crown.v[pickIdx(rng, p)]); return out; }

  // ---------------- teeth ----------------
  function stepUp(v, k, top) {
    if (v >= top) return v;
    let i = T.ladder.indexOf(v);
    if (i < 0) { i = 0; while (i < T.ladder.length - 1 && T.ladder[i + 1] <= v) i++; }
    let j = Math.min(T.ladder.length - 1, i + k); while (T.ladder[j] > top) j--;
    return T.ladder[j];
  }

  // ---------------- board ----------------
  // b[c * R + r], r = 0 top row; R = rows of this spin
  function fillCol(rng, b, R, c, P, clump) {
    const o = c * R, out = [];
    for (let r = R - 1; r >= 0; r--) {
      const i = o + r; if (b[i] !== EMPTY) continue;
      const below = r < R - 1 ? b[i + 1] : EMPTY;
      const t = below >= 0 && below < WILD && rng() < clump ? below : pickSym(rng, P);
      b[i] = t; out.unshift(ID[t]);
    }
    return out;
  }
  const boardIds = (b, R) => { const out = []; for (let c = 0; c < COLS; c++) { const col = []; for (let r = 0; r < R; r++) col.push(ID[b[c * R + r]]); out.push(col); } return out; };
  function payOf(s, n) { const f = T.sizeFrom; let k = f.length - 1; while (n < f[k]) k--; return T.pay[REG[s]][k]; }

  // clusters on the board: [{ s, cells: [index], cols: bitmask }]; marks every winning cell in hit
  const _stack = new Int32Array(COLS * MAX_ROWS), _seen = new Uint8Array(COLS * MAX_ROWS), _cnt = new Int32Array(REG.length);
  function evaluate(b, R, hit) {
    const N = COLS * R, wins = [];
    hit.fill(0); _cnt.fill(0);
    let wild = 0;
    for (let i = 0; i < N; i++) { const t = b[i]; if (t >= 0 && t < WILD) _cnt[t]++; else if (t === WILD) wild++; }
    for (let s = 0; s < REG.length; s++) {
      if (!_cnt[s] || _cnt[s] + wild < MINC) continue;
      _seen.fill(0);
      for (let i0 = 0; i0 < N; i0++) {
        if (b[i0] !== s || _seen[i0]) continue;
        let top = 0; const comp = [];
        _stack[top++] = i0; _seen[i0] = 1;
        while (top) {
          const i = _stack[--top]; comp.push(i);
          const r = i % R;
          if (r > 0) { const j = i - 1; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[top++] = j; } }
          if (r < R - 1) { const j = i + 1; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[top++] = j; } }
          if (i >= R) { const j = i - R; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[top++] = j; } }
          if (i < N - R) { const j = i + R; if (!_seen[j] && (b[j] === s || b[j] === WILD)) { _seen[j] = 1; _stack[top++] = j; } }
        }
        if (comp.length < MINC) continue;
        comp.sort((x, y) => x - y);
        let cols = 0; for (const i of comp) { hit[i] = 1; cols |= 1 << ((i / R) | 0); }
        wins.push({ s, cells: comp, cols });
      }
    }
    return wins;
  }

  // ---------------- one spin (opening drop + tumbles) ----------------
  // S: { phase, nLocks, sure, before, gameType, ilkIki (Mystery buy spin: padlocks in columns 1 and 2) }
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, R = ctx.rows, N = COLS * R, b = ctx.b, hit = ctx.hit, teeth = ctx.teeth, step = ctx.step, top = ctx.top;
    const P = pool(S.phase), clump = T.clump[S.phase];
    let locks, wins, redraws = 0;
    for (;;) {
      for (let i = 0; i < N; i++) b[i] = EMPTY;
      locks = [];
      for (const c of (S.ilkIki ? pickColsMystery(rng, S.nLocks) : pickCols(rng, S.nLocks || 0))) { const r = Math.floor(rng() * R); b[c * R + r] = LOCK; locks.push([c, r]); }
      for (let c = 0; c < COLS; c++) fillCol(rng, b, R, c, P, clump);
      wins = evaluate(b, R, hit);
      if (!S.sure || wins.length) break;
      redraws++;
    }
    if (ev) ev.push({ type: 'reveal', gameType: S.gameType, rows: R, board: boardIds(b, R), locks, teeth: teeth.slice() });
    let spinWin = 0, steps = 0, capped = false;
    while (wins.length) {
      steps++;
      let stepWin = 0, bitten = 0;
      const clusters = [];
      for (const w of wins) {
        let mult = 0; const cols = [];
        for (let c = 0; c < COLS; c++) if (w.cols >> c & 1) { mult += teeth[c]; cols.push(c); }
        const base = payOf(w.s, w.cells.length), win = base * mult;
        stepWin += win; bitten |= w.cols;
        if (ev) clusters.push({ sym: REG[w.s], size: w.cells.length, cells: w.cells.map(i => [(i / R) | 0, i % R]), cols, base, mult, win });
      }
      spinWin += stepWin;
      if (ev) ev.push({ type: 'clusterWin', step: steps, clusters, stepWin, spinWin });
      if (S.before + spinWin >= WINCAP) { capped = true; break; }
      // the bite: every column under a paying cluster climbs `step` rungs
      const ups = [];
      for (let c = 0; c < COLS; c++) if (bitten >> c & 1) { const from = teeth[c], to = stepUp(from, step, top); teeth[c] = to; ups.push({ col: c, from, to }); }
      if (ev) ev.push({ type: 'bite', step: steps, ups, teeth: teeth.slice() });
      if (ctx.stat) for (const u of ups) if (u.to > ctx.stat.maxTooth) ctx.stat.maxTooth = u.to;
      if (steps >= T.maxSteps) break;
      // tumble: winners leave, the rest falls (padlocks too), new symbols drop in from the top
      const removed = [], drop = [];
      for (let i = 0; i < N; i++) if (hit[i]) removed.push([(i / R) | 0, i % R]);
      for (let c = 0; c < COLS; c++) {
        const o = c * R; let w = R - 1;
        for (let r = R - 1; r >= 0; r--) { const i = o + r; if (!hit[i]) { b[o + w] = b[i]; w--; } }
        for (let r = 0; r <= w; r++) b[o + r] = EMPTY;
        drop.push(fillCol(rng, b, R, c, P, clump));
      }
      if (ev) ev.push({ type: 'tumble', step: steps, removed, drop });
      wins = evaluate(b, R, hit);
    }
    if (ev && spinWin > 0) ev.push({ type: 'spinEnd', win: Math.min(spinWin, WINCAP - S.before), steps, teeth: teeth.slice() });
    if (ctx.stat) { ctx.stat.steps += steps; ctx.stat.redraws += redraws; }
    return { win: capped ? WINCAP - S.before : spinWin, capped, locks, steps };
  }

  // ---------------- free spins ----------------
  // floor (Mystery Open Wide only): the round total this bonus never ends under
  function playFree(ctx, ev, kind, locks, total, floor) {
    const K = T.fs[kind];
    ctx.teeth = new Array(COLS).fill(K.start); ctx.step = K.step; ctx.top = K.top;
    if (ev) ev.push({ type: 'fsTrigger', kind, name: KINDS[kind], spins: K.spins, locks, teeth: ctx.teeth.slice(), step: K.step, rows: ctx.rows });
    if (K.rows > ctx.rows) { if (ev) ev.push({ type: 'jawOpen', from: ctx.rows, to: K.rows, reason: 'start' }); ctx.rows = K.rows; }
    let left = K.spins, n = 0, fsWin = 0, capped = false, extra = 0;
    for (;;) {
      if (left <= 0) {
        // the Mystery Chest's Open Wide never ends under its floor: one more spin while the round total is below it
        if (!floor || total.v + fsWin >= floor) break;
        if (extra >= T.mystery.floorSpins) {
          const add = floor - total.v - fsWin;
          if (ev) ev.push({ type: 'floorTopUp', add, total: floor });
          fsWin += add; break;
        }
        extra++; left = 1;
        if (ev) ev.push({ type: 'overtime', total: total.v + fsWin, floor, extra });
      }
      left--; n++;
      if (ev) ev.push({ type: 'fsSpin', n, left, rows: ctx.rows });
      const nl = drawLocks(ctx.rng, 'fs', 0, COLS);
      const r = playSpin(ctx, ev, { phase: kind, nLocks: nl, before: total.v + fsWin, gameType: 'freegame' });
      fsWin += r.win;
      if (r.capped) { capped = true; break; }
      if (r.locks.length >= 3) {
        const add = Math.min(T.retrigger, T.maxSpins - n - left);
        if (add > 0) left += add;
        if (ev) ev.push({ type: 'retrigger', add: Math.max(0, add), locks: r.locks, left });
        if (K.grow && ctx.rows < MAX_ROWS) { if (ev) ev.push({ type: 'jawOpen', from: ctx.rows, to: ctx.rows + 1, reason: 'retrigger' }); ctx.rows++; }
        if (ctx.stat) ctx.stat.retriggers++;
      }
    }
    if (capped) { total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); }
    if (ev) { const fe = { type: 'fsEnd', kind, spins: n, win: fsWin, teeth: ctx.teeth.slice(), rows: ctx.rows }; if (floor) fe.extra = extra; ev.push(fe); }
    if (ctx.stat) { if (floor) ctx.stat.extra = extra; ctx.stat.kind = kind; ctx.stat.fsWin = fsWin; ctx.stat.spins = n; ctx.stat.endTeeth = ctx.teeth.reduce((a, x) => a + x, 0); }
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  // lite = true: the same draws without events (payout and statistics only), for fast measurements
  function playRound(mode, id, lite) {
    const L = katmanOf(mode, id), rng = mulberry32(seedFor(mode, id));
    const ctx = { rng, rows: ROWS, b: new Int8Array(COLS * MAX_ROWS), hit: new Uint8Array(COLS * MAX_ROWS), teeth: new Array(COLS).fill(1), step: 1, top: 500,
      stat: lite ? { kind: null, fsWin: 0, spins: 0, steps: 0, redraws: 0, retriggers: 0, maxTooth: 1, endTeeth: 0, baseWin: 0 } : null };
    const ev = lite ? null : [], total = { v: 0, capped: false };
    const capNow = () => { total.v = WINCAP; total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); };
    if (mode === 'crown') {
      ctx.teeth = drawCrowns(rng);
      if (ev) ev.push({ type: 'crown', teeth: ctx.teeth.slice() });
      const r = playSpin(ctx, ev, { phase: 'crown', nLocks: 0, sure: true, before: 0, gameType: 'basegame' });
      total.v = r.win; if (r.capped) capNow();
    } else {
      let nLocks, kind;
      if (isSpin(mode)) { nLocks = drawLocks(rng, mode, L.lo, L.hi); kind = L.kind; }
      else if (mode === 'mystery') { kind = L.kind; nLocks = kind ? LOCKS_OF[kind] : 2; if (ev) ev.push({ type: 'mystery', kind: L.ad, index: T.mystery.kinds.indexOf(L.ad), shares: T.mystery.p.slice() }); }
      else { kind = mode; nLocks = LOCKS_OF[kind]; }
      const r = playSpin(ctx, ev, { phase: 'base', nLocks, before: 0, gameType: 'basegame', ilkIki: mode === 'mystery' });
      total.v = r.win; if (ctx.stat) ctx.stat.baseWin = r.win;
      if (r.capped) capNow();
      else if (kind) playFree(ctx, ev, kind, r.locks, total, mode === 'mystery' && kind === 'open' ? T.mystery.floor : 0);
    }
    const pm = Math.min(WINCAP, total.v);
    if (lite) return { id, payoutMultiplier: pm, stat: ctx.stat };
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  // the board after a tumble, from the board before it (board[c][r], r = 0 top), the removed cells and the new symbols:
  // in every column the cells that stay fall in their order, the new symbols sit on top of them (the engine's own rule)
  function tumbleBoard(board, removed, drop) {
    const gone = new Set(removed.map(([c, r]) => c * 16 + r));
    return board.map((col, c) => drop[c].concat(col.filter((_, r) => !gone.has(c * 16 + r))));
  }

  const _reset = () => { TAB = {}; for (const k of Object.keys(PAT)) delete PAT[k]; for (const m in MODES) MODES[m].cost = T.cost[m]; };
  const API = { T, COLS, ROWS, MAX_ROWS, MINC, REG, ID, SYMBOLS, MODES, KINDS, WINCAP, KATMAN_BOYU, LOCKS_OF, LADDER: T.ladder,
    katmanlar, katmanOf, kindFor, payOf, stepUp, evaluate, tumbleBoard, playRound, isSpin, _reset };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
