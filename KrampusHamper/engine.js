/* Krampus Hamper engine — AsteraWorks (AW35). The ONE source of the rules (game/engine.js is a byte copy).
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   The board is the front of Krampus's wicker hamper: 8 columns x 6 rows (The Long Night: 8 x 7).
   Cluster pays: 5 or more of the same symbol touching side to side or up and down pay (T.pay, by cluster size). No Wild.
   Winning clusters leave the board, what is above falls and new symbols drop in, until nothing pays.
   New symbols land in stacks: a new cell copies the paying symbol right below it with chance T.clump.

   COALS (C<v>): burning coals with a value v (1/100 bet). They never pay alone, never join a cluster and never leave the
   board in a tumble: they fall with their column. HAMPER (X<t>): a small basket with a "naughty" tag t (x1 ... x500).
   Coals and hampers land on the opening drop (counts from T.coalN / T.hampN) and in new cells of a tumble (T.refill).
   BELL (S, the bonus symbol): opening drop only, one per column at most, falls with the tumbles.

   THE HAMPER (the extra feature, collector): base game and One Lash: when the tumbles are over and at least one hamper
   and one coal are on the board, Krampus throws every coal into the hamper:  win = (sum of coals) x (sum of hamper tags).
   FREE SPINS: the big parchment tag on the hamper's rim is the lid tag M; it never resets during the bonus.
   At the end of every free spin: every hamper on the board adds its tag to M; then, if coals are on the board, Krampus
   collects them all:  win = (sum of coals) x M, and M grows by 1 (each collection). The Long Night has TWO lid tags
   (left half, right half of the board): hampers add to the tag of their half, a collection pays sum x M1 x M2 and both grow.
     3 bells = Krampusnacht:   10 free spins, M starts at x1.
     4 bells = Black Sleigh:    8 free spins, M starts at x10, hotter coals.
     5+ bells = The Long Night (hidden, never for sale): 10 free spins on 8 x 7, M1 = M2 = x1. Every Long Night pays at
                least T.floor (300x) in total: when its spins run out below that, one more spin follows at a time
                ('overtime') until the round total reaches it (after T.floorSpins extra spins the difference is added).
   3+ bells in a free spin give 5 more spins (30 free spins per bonus at most).
   One Lash (bought, 100x): ONE spin, no bells, the opening drop holds exactly 8 coals and 1 hamper (richer tables):
   every purchase pays at least 8 x 0.2 x 1 = 1.6x.
   Mystery Hamper (bought, 300x): nothing / Krampusnacht / Black Sleigh / The Long Night with the published shares
   T.mystery.p. Every Mystery buy spin lands a bell in BOTH of the first two columns; the rest of the columns turn under
   tension and the result is how many more land (nothing = it stays at 2; 3, 4, 5).
   Max win 25,000x: the round ends there. Every round is a natural round.

   Layered ids ("katmanli kimlikler"): id = layer * KATMAN_BOYU + n. katmanlar(mode) gives every layer its EXACT natural
   probability; math/run.js writes it into the lookup table. Layers: base/ante by bells on the opening drop
   (0-2 / 3 / 4 / 5+), Mystery by its result; the bought modes have one layer.
   Events: math/OLAYLAR.md.                                                                                          */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 2500000,                                   // 25,000x bet, in 1/100 of the bet
    // weights of a freshly drawn cell: 10 paying symbols, low to high
    weight: {
      base:   { L1: 120, L2: 120, L3: 110, L4: 110, L5: 100, H5: 85, H4: 75, H3: 65, H2: 55, H1: 45 },
      night:  { L1: 120, L2: 120, L3: 110, L4: 110, L5: 100, H5: 85, H4: 75, H3: 65, H2: 55, H1: 45 },
      sleigh: { L1: 120, L2: 120, L3: 110, L4: 110, L5: 100, H5: 85, H4: 75, H3: 65, H2: 55, H1: 45 },
      long:   { L1: 120, L2: 120, L3: 110, L4: 110, L5: 100, H5: 85, H4: 75, H3: 65, H2: 55, H1: 45 },
    },
    clump: { base: 0.28, lash: 0.28, night: 0.28, sleigh: 0.28, long: 0.28 },
    // pay in 1/100 bet by cluster size: 5, 6, 7, 8-9, 10-12, 13-16, 17-20, 21+
    sizeFrom: [5, 6, 7, 8, 10, 13, 17, 21],
    pay: {
      L1: [15, 20, 25, 30, 65, 320, 1280, 4000],
      L2: [15, 20, 25, 30, 65, 320, 1280, 4000],
      L3: [15, 25, 30, 40, 80, 400, 1600, 4800],
      L4: [15, 25, 30, 40, 80, 400, 1600, 4800],
      L5: [25, 30, 40, 55, 95, 480, 1920, 6400],
      H5: [30, 40, 55, 80, 130, 800, 3200, 9600],
      H4: [40, 50, 65, 95, 160, 960, 4000, 12800],
      H3: [50, 65, 80, 120, 200, 1200, 4800, 16000],
      H2: [65, 80, 95, 160, 240, 1600, 8000, 24000],
      H1: [80, 95, 130, 200, 320, 2400, 12800, 40000],
    },
    // how often 0..8 columns show a bell on the opening drop (relative weights)
    bells: {
      base: [1000000, 320000, 45000, 5000, 140, 12, 1, 0.05, 0],
      ante: [1000000, 440000, 110000, 34000, 950, 85, 8, 0.4, 0],
      fs:   [6000, 1700, 220, 60, 2, 0, 0, 0, 0],
    },
    // coals and hampers on the opening drop: relative weights of 0, 1, 2, ... of them
    coalN: {
      base:   [600, 260, 100, 30, 8, 2],
      night:  [310, 295, 205, 105, 50, 20, 5, 2],
      sleigh: [200, 280, 250, 150, 75, 32, 10, 3],
      long:   [80, 200, 260, 200, 130, 70, 35, 15, 10],
    },
    hampN: {
      base:   [840, 150, 10],
      night:  [820, 170, 10],
      sleigh: [820, 170, 10],
      long:   [760, 220, 20],
    },
    // a new cell of a tumble: chance of a coal / a hamper
    refill: {
      base:   { coal: 0.012, hamp: 0.004 },
      lash:   { coal: 0.012, hamp: 0.000 },
      night:  { coal: 0.030, hamp: 0.008 },
      sleigh: { coal: 0.030, hamp: 0.008 },
      long:   { coal: 0.030, hamp: 0.008 },
    },
    // coal values (1/100 bet) and their relative weights, by phase
    coal: {
      v: [20, 50, 100, 200, 300, 500, 1000, 2500, 5000, 10000],
      w: {
        base:   [500, 300, 120, 45, 18, 8, 3, 1, 0.15, 0.04],
        lash:   [300, 280, 180, 100, 60, 40, 20, 8, 2, 0.5],
        night:  [520, 290, 110, 45, 18, 8, 2.5, 1.5, 0.5, 0.2],
        sleigh: [300, 300, 180, 90, 50, 25, 9, 2.5, 0.4, 0.06],
        long:   [450, 300, 140, 60, 30, 14, 4, 1, 0.1, 0.01],
      },
    },
    // hamper tags and their relative weights, by phase
    tag: {
      v: [1, 2, 3, 5, 10, 25, 50, 100, 250, 500],
      w: {
        base:   [500, 260, 120, 60, 25, 8, 3, 1, 0.25, 0.08],
        lash:   [0, 340, 240, 190, 130, 55, 22, 8, 2, 0.7],
        night:  [520, 300, 110, 45, 12, 3, 1, 0.5, 0.5, 2.0],
        sleigh: [520, 300, 110, 45, 12, 3, 1, 0.5, 0.5, 1.5],
        long:   [700, 250, 60, 15, 3, 0.3, 0, 0, 0, 0],
      },
    },
    lash: { coals: 8, hampers: 1 },
    fs: {
      night:  { spins: 10, start: [1],    rows: 6 },
      sleigh: { spins: 8,  start: [10],   rows: 6 },
      long:   { spins: 10, start: [3, 3], rows: 7 },
    },
    retrigger: 5, maxSpins: 30, maxSteps: 60,
    floor: 30000, floorSpins: 100,                     // every Long Night pays at least 300x (round total)
    mystery: { kinds: ['none', 'night', 'sleigh', 'long'], p: [0.25, 0.33, 0.34, 0.08] },
    cost: { base: 1, ante: 3, lash: 100, night: 100, sleigh: 300, mystery: 300 },
  };

  // ---------------- configuration ----------------
  const COLS = 8, ROWS = 6, MAX_ROWS = 7, MINC = 5;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];   // lowest to highest
  const NREG = REG.length, BELL = 10, COAL = 11, HAMP = 12, EMPTY = -1;
  const MODES = {
    base:    { cost: T.cost.base,    label: 'Base game' },
    ante:    { cost: T.cost.ante,    label: 'Naughty List' },
    lash:    { cost: T.cost.lash,    label: 'One Lash' },
    night:   { cost: T.cost.night,   label: 'Krampusnacht' },
    sleigh:  { cost: T.cost.sleigh,  label: 'Black Sleigh' },
    mystery: { cost: T.cost.mystery, label: 'Mystery Hamper' },
  };
  const KINDS = { night: 'Krampusnacht', sleigh: 'Black Sleigh', long: 'The Long Night' };
  const MODE_SALT = { base: 3501, ante: 3511, lash: 3517, night: 3527, sleigh: 3529, mystery: 3533 };
  const WINCAP = T.wincap;
  const KATMAN_BOYU = 10000000;
  const kindFor = n => (n >= 5 ? 'long' : n === 4 ? 'sleigh' : n === 3 ? 'night' : null);
  const BELLS_OF = { night: 3, sleigh: 4, long: 5 };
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
  const tbl = (k, w) => TAB[k] || (TAB[k] = norm(w));
  const bellTable = key => tbl('b:' + key, T.bells[key]);
  function pool(phase) {
    const id = 'p:' + phase; if (TAB[id]) return TAB[id];
    const W = T.weight[phase === 'lash' ? 'base' : phase], cum = []; let tot = 0;
    for (let i = 0; i < NREG; i++) { tot += W[REG[i]]; cum.push(tot); }
    return (TAB[id] = { cum, tot });
  }

  // ---------------- layers ----------------
  const PAT = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (PAT[mode]) return PAT[mode];
    let list;
    if (isSpin(mode)) {
      const p = bellTable(mode); let p5 = 0; for (let n = 5; n <= COLS; n++) p5 += p[n];
      list = [
        { ad: 'none', kind: null, lo: 0, hi: 2, olasilik: p[0] + p[1] + p[2] },
        { ad: 'night', kind: 'night', lo: 3, hi: 3, olasilik: p[3] },
        { ad: 'sleigh', kind: 'sleigh', lo: 4, hi: 4, olasilik: p[4] },
        { ad: 'long', kind: 'long', lo: 5, hi: COLS, olasilik: p5 },
      ];
    } else if (mode === 'mystery') {
      list = T.mystery.kinds.map((k, i) => ({ ad: k, kind: k === 'none' ? null : k, olasilik: T.mystery.p[i] }));
    } else {
      list = [{ ad: mode, kind: mode === 'lash' ? null : mode, olasilik: 1 }];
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
  function pickSym(rng, P) { const x = rng() * P.tot; for (let i = 0; i < NREG; i++) if (x < P.cum[i]) return i; return NREG - 1; }
  const coalV = (rng, phase) => T.coal.v[pickIdx(rng, tbl('c:' + phase, T.coal.w[phase]))];
  const tagV = (rng, phase) => T.tag.v[pickIdx(rng, tbl('t:' + phase, T.tag.w[phase]))];
  function drawBells(rng, key, lo, hi) {
    if (lo === hi) return lo;
    const p = bellTable(key); let tot = 0;
    for (let n = lo; n <= hi; n++) tot += p[n];
    let x = rng() * tot, last = lo;
    for (let n = lo; n <= hi; n++) if (p[n] > 0) { last = n; x -= p[n]; if (x < 0) return n; }
    return last;
  }
  function shuffledPrefix(rng, a, k) {
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k);
  }
  // Mystery buy spin: columns 1 and 2 always, the other k - 2 bells among columns 3..8
  function pickColsMystery(rng, k) { return [0, 1].concat(shuffledPrefix(rng, [2, 3, 4, 5, 6, 7], k - 2).sort((x, y) => x - y)); }
  function pickCols(rng, k) { return shuffledPrefix(rng, [0, 1, 2, 3, 4, 5, 6, 7], k).sort((x, y) => x - y); }

  // ---------------- board ----------------
  // b[c * R + r] = code, v[c * R + r] = coal value / hamper tag; r = 0 top row; R = rows of this spin
  const tok = (t, x) => (t < NREG ? REG[t] : t === BELL ? 'S' : t === COAL ? 'C' + x : t === HAMP ? 'X' + x : '?');
  function newCell(rng, b, v, i, below, P, phase, refill) {
    if (refill) {
      const q = T.refill[phase], x = rng();
      if (x < q.coal) { b[i] = COAL; v[i] = coalV(rng, phase); return; }
      if (x < q.coal + q.hamp) { b[i] = HAMP; v[i] = tagV(rng, phase); return; }
    }
    b[i] = below >= 0 && below < NREG && rng() < T.clump[phase] ? below : pickSym(rng, P); v[i] = 0;
  }
  function fillCol(rng, b, v, R, c, P, phase, refill) {
    const o = c * R, out = [];
    for (let r = R - 1; r >= 0; r--) {
      const i = o + r; if (b[i] !== EMPTY) continue;
      newCell(rng, b, v, i, r < R - 1 ? b[i + 1] : EMPTY, P, phase, refill);
      out.unshift(tok(b[i], v[i]));
    }
    return out;
  }
  const boardIds = (b, v, R) => { const out = []; for (let c = 0; c < COLS; c++) { const col = []; for (let r = 0; r < R; r++) col.push(tok(b[c * R + r], v[c * R + r])); out.push(col); } return out; };
  function payOf(s, n) { const f = T.sizeFrom; let k = f.length - 1; while (n < f[k]) k--; return T.pay[REG[s]][k]; }

  // clusters on the board: [{ s, cells: [index] }]; marks every winning cell in hit
  const _stack = new Int32Array(COLS * MAX_ROWS), _seen = new Uint8Array(COLS * MAX_ROWS), _cnt = new Int32Array(NREG);
  function evaluate(b, R, hit) {
    const N = COLS * R, wins = [];
    hit.fill(0); _cnt.fill(0);
    for (let i = 0; i < N; i++) { const t = b[i]; if (t >= 0 && t < NREG) _cnt[t]++; }
    for (let s = 0; s < NREG; s++) {
      if (_cnt[s] < MINC) continue;
      _seen.fill(0);
      for (let i0 = 0; i0 < N; i0++) {
        if (b[i0] !== s || _seen[i0]) continue;
        let top = 0; const comp = [];
        _stack[top++] = i0; _seen[i0] = 1;
        while (top) {
          const i = _stack[--top]; comp.push(i);
          const r = i % R;
          if (r > 0 && !_seen[i - 1] && b[i - 1] === s) { _seen[i - 1] = 1; _stack[top++] = i - 1; }
          if (r < R - 1 && !_seen[i + 1] && b[i + 1] === s) { _seen[i + 1] = 1; _stack[top++] = i + 1; }
          if (i >= R && !_seen[i - R] && b[i - R] === s) { _seen[i - R] = 1; _stack[top++] = i - R; }
          if (i < N - R && !_seen[i + R] && b[i + R] === s) { _seen[i + R] = 1; _stack[top++] = i + R; }
        }
        if (comp.length < MINC) continue;
        comp.sort((x, y) => x - y);
        for (const i of comp) hit[i] = 1;
        wins.push({ s, cells: comp });
      }
    }
    return wins;
  }

  // ---------------- one spin (opening drop + tumbles + the hamper) ----------------
  // S: { phase, nBells, before, gameType, ilkIki, lash }
  // ctx.lid: null in the base game; [M] or [M1, M2] in the free spins (changed in place)
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, R = ctx.rows, N = COLS * R, b = ctx.b, v = ctx.v, hit = ctx.hit, phase = S.phase;
    const P = pool(phase);
    for (let i = 0; i < N; i++) { b[i] = EMPTY; v[i] = 0; }
    const bells = [];
    for (const c of (S.ilkIki ? pickColsMystery(rng, S.nBells) : pickCols(rng, S.nBells || 0))) { const r = Math.floor(rng() * R); b[c * R + r] = BELL; bells.push([c, r]); }
    // coals and hampers of the opening drop, in random free cells
    let nc, nh;
    if (S.lash) { nc = T.lash.coals; nh = T.lash.hampers; }
    else { nc = pickIdx(rng, tbl('cn:' + phase, T.coalN[phase])); nh = pickIdx(rng, tbl('hn:' + phase, T.hampN[phase])); }
    const free = []; for (let i = 0; i < N; i++) if (b[i] === EMPTY) free.push(i);
    const spots = shuffledPrefix(rng, free, nc + nh);
    for (let k = 0; k < spots.length; k++) { const i = spots[k]; if (k < nc) { b[i] = COAL; v[i] = coalV(rng, phase); } else { b[i] = HAMP; v[i] = tagV(rng, phase); } }
    for (let c = 0; c < COLS; c++) fillCol(rng, b, v, R, c, P, phase, false);
    let wins = evaluate(b, R, hit);
    if (ev) { const e = { type: 'reveal', gameType: S.gameType, rows: R, board: boardIds(b, v, R), bells }; if (ctx.lid) e.lid = ctx.lid.slice(); ev.push(e); }
    let spinWin = 0, steps = 0, capped = false;
    const room = () => WINCAP - S.before - spinWin;
    while (wins.length) {
      steps++;
      let stepWin = 0; const clusters = [];
      for (const w of wins) {
        const win = payOf(w.s, w.cells.length); stepWin += win;
        if (ev) clusters.push({ sym: REG[w.s], size: w.cells.length, cells: w.cells.map(i => [(i / R) | 0, i % R]), win });
      }
      spinWin += stepWin;
      if (ev) ev.push({ type: 'clusterWin', step: steps, clusters, stepWin, spinWin });
      if (room() <= 0) { capped = true; break; }
      if (steps >= T.maxSteps) break;
      // tumble: winners leave, the rest falls (bells, coals and hampers too), new cells drop in from the top
      const removed = [], drop = [];
      for (let i = 0; i < N; i++) if (hit[i]) removed.push([(i / R) | 0, i % R]);
      for (let c = 0; c < COLS; c++) {
        const o = c * R; let w = R - 1;
        for (let r = R - 1; r >= 0; r--) { const i = o + r; if (!hit[i]) { b[o + w] = b[i]; v[o + w] = v[i]; w--; } }
        for (let r = 0; r <= w; r++) { b[o + r] = EMPTY; v[o + r] = 0; }
        drop.push(fillCol(rng, b, v, R, c, P, phase, true));
      }
      if (ev) ev.push({ type: 'tumble', step: steps, removed, drop });
      wins = evaluate(b, R, hit);
    }
    // the hamper
    if (!capped) {
      const coals = [], hamps = []; let sum = 0, tags = 0;
      for (let i = 0; i < N; i++) {
        if (b[i] === COAL) { coals.push([(i / R) | 0, i % R, v[i]]); sum += v[i]; }
        else if (b[i] === HAMP) { hamps.push([(i / R) | 0, i % R, v[i]]); tags += v[i]; }
      }
      if (ctx.stat) { if (coals.length) ctx.stat.coalSpins++; if (hamps.length) ctx.stat.hampSpins++; }
      if (ctx.lid) {
        // free spin: hampers raise the lid tag(s), then every coal is collected at the lid tag
        if (hamps.length) {
          const from = ctx.lid.slice();
          for (const h of hamps) { const k = ctx.lid.length === 2 && h[0] >= COLS / 2 ? 1 : 0; ctx.lid[k] += h[2]; }
          if (ev) ev.push({ type: 'tagUp', hampers: hamps, from, to: ctx.lid.slice() });
        }
        if (coals.length) {
          const mult = ctx.lid.length === 2 ? ctx.lid[0] * ctx.lid[1] : ctx.lid[0];
          const win = Math.min(sum * mult, room()); spinWin += win;
          const from = ctx.lid.slice(); for (let k = 0; k < ctx.lid.length; k++) ctx.lid[k] += 1;
          if (ev) ev.push({ type: 'collect', coals, hampers: [], coalSum: sum, mult, win, spinWin, lidFrom: from, lidTo: ctx.lid.slice() });
          if (ctx.stat) { ctx.stat.collects++; if (mult > ctx.stat.maxMult) ctx.stat.maxMult = mult; }
          if (room() <= 0) capped = true;
        }
      } else if (coals.length && hamps.length) {
        const mult = tags, win = Math.min(sum * mult, room()); spinWin += win;
        if (ev) ev.push({ type: 'collect', coals, hampers: hamps, coalSum: sum, mult, win, spinWin });
        if (ctx.stat) { ctx.stat.collects++; ctx.stat.collectWin += win; if (mult > ctx.stat.maxMult) ctx.stat.maxMult = mult; }
        if (room() <= 0) capped = true;
      }
    }
    if (capped) spinWin = WINCAP - S.before;          // a cluster step can pass the max win: the round ends at it
    if (ev && spinWin > 0) ev.push({ type: 'spinEnd', win: spinWin, steps });
    if (ctx.stat) ctx.stat.steps += steps;
    return { win: spinWin, capped, bells, steps };
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, bells, total) {
    const K = T.fs[kind], floor = kind === 'long' ? T.floor : 0;
    ctx.lid = K.start.slice(); ctx.rows = K.rows;
    if (ev) ev.push({ type: 'fsTrigger', kind, name: KINDS[kind], spins: K.spins, bells, lid: ctx.lid.slice(), rows: ctx.rows });
    let left = K.spins, n = 0, fsWin = 0, capped = false, extra = 0;
    for (;;) {
      if (left <= 0) {
        if (!floor || total.v + fsWin >= floor) break;
        if (extra >= T.floorSpins) {
          const add = floor - total.v - fsWin;
          if (ev) ev.push({ type: 'floorTopUp', add, total: floor });
          fsWin += add; break;
        }
        extra++; left = 1;
        if (ev) ev.push({ type: 'overtime', total: total.v + fsWin, floor, extra });
      }
      left--; n++;
      if (ev) ev.push({ type: 'fsSpin', n, left, rows: ctx.rows, lid: ctx.lid.slice() });
      const nb = drawBells(ctx.rng, 'fs', 0, COLS);
      const r = playSpin(ctx, ev, { phase: kind, nBells: nb, before: total.v + fsWin, gameType: 'freegame' });
      fsWin += r.win;
      if (r.capped) { capped = true; break; }
      if (r.bells.length >= 3) {
        const add = Math.min(T.retrigger, T.maxSpins - n - left);
        if (add > 0) left += add;
        if (ev) ev.push({ type: 'retrigger', add: Math.max(0, add), bells: r.bells, left });
        if (ctx.stat) ctx.stat.retriggers++;
      }
    }
    if (capped) { total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); }
    if (ev) { const fe = { type: 'fsEnd', kind, spins: n, win: fsWin, lid: ctx.lid.slice() }; if (floor) fe.extra = extra; ev.push(fe); }
    if (ctx.stat) { ctx.stat.extra = extra; ctx.stat.kind = kind; ctx.stat.fsWin = fsWin; ctx.stat.spins = n; ctx.stat.endLid = ctx.lid.reduce((a, x) => a * x, 1); }
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  // lite = true: the same draws without events (payout and statistics only), for fast measurements
  function playRound(mode, id, lite) {
    const L = katmanOf(mode, id), rng = mulberry32(seedFor(mode, id));
    const ctx = { rng, rows: ROWS, b: new Int8Array(COLS * MAX_ROWS), v: new Int32Array(COLS * MAX_ROWS), hit: new Uint8Array(COLS * MAX_ROWS), lid: null,
      stat: lite ? { kind: null, fsWin: 0, spins: 0, steps: 0, retriggers: 0, collects: 0, collectWin: 0, coalSpins: 0, hampSpins: 0, maxMult: 0, endLid: 0, baseWin: 0, extra: 0 } : null };
    const ev = lite ? null : [], total = { v: 0, capped: false };
    const capNow = () => { total.v = WINCAP; total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); };
    if (mode === 'lash') {
      if (ev) ev.push({ type: 'lash', coals: T.lash.coals, hampers: T.lash.hampers });
      const r = playSpin(ctx, ev, { phase: 'lash', nBells: 0, lash: true, before: 0, gameType: 'basegame' });
      total.v = r.win; if (r.capped) capNow();
    } else {
      let nBells, kind;
      if (isSpin(mode)) { nBells = drawBells(rng, mode, L.lo, L.hi); kind = L.kind; }
      else if (mode === 'mystery') { kind = L.kind; nBells = kind ? BELLS_OF[kind] : 2; if (ev) ev.push({ type: 'mystery', kind: L.ad, index: T.mystery.kinds.indexOf(L.ad), shares: T.mystery.p.slice() }); }
      else { kind = mode; nBells = BELLS_OF[kind]; }
      const r = playSpin(ctx, ev, { phase: 'base', nBells, before: 0, gameType: 'basegame', ilkIki: mode === 'mystery' });
      total.v = r.win; if (ctx.stat) ctx.stat.baseWin = r.win;
      if (r.capped) capNow();
      else if (kind) playFree(ctx, ev, kind, r.bells, total);
    }
    const pm = Math.min(WINCAP, total.v);
    if (lite) return { id, payoutMultiplier: pm, stat: ctx.stat };
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  // the board after a tumble, from the board before it (board[c][r], r = 0 top), the removed cells and the new cells:
  // in every column the cells that stay fall in their order, the new cells sit on top of them (the engine's own rule)
  function tumbleBoard(board, removed, drop) {
    const gone = new Set(removed.map(([c, r]) => c * 16 + r));
    return board.map((col, c) => drop[c].concat(col.filter((_, r) => !gone.has(c * 16 + r))));
  }

  const _reset = () => { TAB = {}; for (const k of Object.keys(PAT)) delete PAT[k]; for (const m in MODES) MODES[m].cost = T.cost[m]; };
  const API = { T, COLS, ROWS, MAX_ROWS, MINC, REG, MODES, KINDS, WINCAP, KATMAN_BOYU, BELLS_OF,
    katmanlar, katmanOf, kindFor, payOf, evaluate, tumbleBoard, playRound, isSpin, _reset };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
