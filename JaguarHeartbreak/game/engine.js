/* Jaguar Heartbreak game engine — AsteraWorks (AW29). The ONE source of the rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   Board: a stepped pyramid, 6 reels of 5-6-7-7-6-5 cells (44,100 ways). board[c][r], c = reel 0..5 (left to right),
   r = row 0 = TOP cell of that reel; every reel stands on the same base line (bottom aligned).
   Ways: 3+ of a kind on adjacent reels from the leftmost reel. WILD (golden jaguar head) lands on reels 2-5 and
   substitutes for every paying symbol; a way made only of WILDs pays as the top symbol (H1, ruby heart).
   BONUS (sun stone, pays nothing): one per reel at most. 3 = Fifth Sun, 4 = Feathered Serpent, 5-6 = Night of the Jaguar.

   The sun disk: 5 obsidian rings x2, x5, x10, x25, x100, then the sun core x200, x300, x400, x500 (disk level 0..9).
   Every winning symbol of a spin is one HEART: the jaguar tears it out and throws it at the disk, and every heart raises
   the disk one level (lights the next ring; once all five rings burn, every heart adds x100 up to x500). The whole win
   of the spin (sum of its ways) is multiplied by the disk value (level 0 = x1; any win lifts the disk to x2 at least).
     Base game / War Drums   the disk goes dark before every spin.
     Obsidian Strike (100x)  one spin, no BONUS; reel 1 is all WILD, the disk starts at level T.strike.start (x10) and the
                             spin always lands at least one win (reels 2-6 are spun again until it does).
     Fifth Sun (3 BONUS)     free spins; the disk never goes dark: its level stays for the whole bonus.
     Feathered Serpent (4)   Fifth Sun plus: on every free spin the serpent coils over one reel and turns 1-2 of its
                             regular cells WILD before the spin is judged.
     Night of the Jaguar (5+) hidden, never for sale. The pyramid flattens: every reel has 7 cells (117,649 ways), the
                             disk starts at x10, every heart raises it TWO levels, it never goes dark. It always pays at
                             least T.night.floor (a bonus that ends below is topped up to it, shown as its own event).
   3+ BONUS during free spins add spins. Mystery Sun (300x, menu only): one spin whose BONUS count picks the outcome:
   none (2 BONUS) / Fifth Sun (3) / Feathered Serpent (4) / Night of the Jaguar (5), odds T.mystery. Every Mystery spin
   lands a BONUS on reels 1 AND 2 (so the player sees 2 BONUS at once, empty outcome included); the rest of the outcome's
   BONUS fall on reels 3-6.

   Layered ids ("katmanli kimlikler"): id = layer * KATMAN_BOYU + n (n >= 1). A layer fixes one fact the rules draw
   FIRST (how many BONUS symbols the opening spin shows, or which Mystery outcome came up) and katmanlar(mode) gives
   its EXACT natural probability. Nothing else is conditioned, nothing is boosted. Events: math/OLAYLAR.md.          */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    // regular symbols, weight per cell (all reels). L1..L5 = 10 J Q K A; H5 cacao, H4 feather, H3 skull, H2 mask, H1 heart
    weight: { L1: 15, L2: 14, L3: 13, L4: 12, L5: 11, H5: 8, H4: 7, H3: 6, H2: 5, H1: 4 },
    // pay PER WAY for 3, 4, 5, 6 of a kind, in 1/1000 of the bet (4 = 0.004x bet). A spin pays
    // floor(sum of pay x ways x disk / 10) in 1/100 of the bet: wins are rounded DOWN to 0.01x bet.
    pay: {
      L1: [4, 8, 16, 30], L2: [4, 8, 16, 30], L3: [4, 10, 20, 40], L4: [6, 12, 24, 50], L5: [6, 12, 24, 50],
      H5: [8, 16, 40, 80], H4: [10, 20, 50, 100], H3: [12, 30, 60, 150], H2: [16, 40, 80, 200], H1: [20, 50, 120, 300],
    },
    // disk value by level: 0 = dark, 1..5 = the five rings lit (x2 x5 x10 x25 x100), 6..9 = the sun core burns hotter
    // (every heart after the fifth ring adds x100, up to x500)
    rings: [1, 2, 5, 10, 25, 100, 200, 300, 400, 500],
    wild: { base: 0.02, fs: 0.0028, serpent: 0.002, night: 0.018, strike: 0.002 },   // WILD per cell, reels 2-5 (index 1..4)
    // chance a cell repeats the regular symbol above it (stacked reel strips)
    stack: { base: 0.55, fs: 0.22, serpent: 0.38, night: 0.25, strike: 0.53 },
    scatter: { base: 0.0612, ante: 0.1081, fs: 0.04 },  // chance a reel shows a BONUS (one per reel at most)
    fifth: { spins: 8, start: 0, step: 1 },
    serpent: { spins: 8, start: 0, step: 1, coil: { v: [1, 2], p: [0.7, 0.3] } },
    night: { spins: 12, start: 3, step: 2, floor: 30000 },         // floor 300x bet
    strike: { start: 3, wildReels: 1, tries: 200 },
    retrigger: 3, maxSpins: 30,
    mystery: { kinds: ['none', 'fifth', 'serpent', 'night'], p: [0.25, 0.33, 0.34, 0.08] },
  };

  // ---------------- configuration ----------------
  const MAXLEVEL = T.rings.length - 1;
  const N = 6, HEIGHTS = [5, 6, 7, 7, 6, 5], NIGHT_HEIGHTS = [7, 7, 7, 7, 7, 7], WILD_REELS = [1, 2, 3, 4];
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];   // ascending value
  const TOP = 'H1';
  const NAMES = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H5: 'cacao pod', H4: 'quetzal feather', H3: 'skull',
    H2: 'jade mask', H1: 'ruby heart', W: 'WILD', S: 'BONUS' };
  const IDX = {}; REG.forEach((s, i) => { IDX[s] = i; });
  const WINCAP = 1000000;                     // 10,000x bet, in 1/100 of the bet
  const KATMAN_BOYU = 10000000;
  const MODES = {
    base:    { cost: 1,   label: 'Base game' },
    ante:    { cost: 3,   label: 'War Drums' },
    strike:  { cost: 100, label: 'Obsidian Strike' },
    fifth:   { cost: 100, label: 'Fifth Sun' },
    serpent: { cost: 300, label: 'Feathered Serpent' },
    mystery: { cost: 300, label: 'Mystery Sun' },
  };
  const BONUS_NAMES = { fifth: 'Fifth Sun', serpent: 'Feathered Serpent', night: 'Night of the Jaguar' };
  const SCATTERS_OF = { fifth: 3, serpent: 4, night: 5 };
  const KIND_BY_SCATTERS = n => (n >= 5 ? 'night' : n === 4 ? 'serpent' : n === 3 ? 'fifth' : null);

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'jaguar:' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pick = (rnd, D) => { let x = rnd(), i = 0; while (i < D.p.length - 1 && x >= D.p[i]) { x -= D.p[i]; i++; } return D.v[i]; };
  const REGW = REG.map(s => T.weight[s]), REGSUM = REGW.reduce((a, b) => a + b, 0);
  const regular = rnd => { let x = rnd() * REGSUM, i = 0; while (i < REG.length - 1 && x >= REGW[i]) { x -= REGW[i]; i++; } return REG[i]; };

  // ---------------- BONUS counts and layers ----------------
  const C6 = [1, 6, 15, 20, 15, 6, 1];
  const scatterPmf = p => C6.map((c, k) => c * Math.pow(p, k) * Math.pow(1 - p, N - k));
  const LAYERS = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (LAYERS[mode]) return LAYERS[mode];
    let list;
    if (mode === 'base' || mode === 'ante') {
      const f = scatterPmf(T.scatter[mode]);
      list = [
        { ad: 'dogal', kind: null, k: { v: [0, 1, 2], w: [f[0], f[1], f[2]] } },
        { ad: 'fifth', kind: 'fifth', k: { v: [3], w: [f[3]] } },
        { ad: 'serpent', kind: 'serpent', k: { v: [4], w: [f[4]] } },
        { ad: 'night', kind: 'night', k: { v: [5, 6], w: [f[5], f[6]] } },
      ];
      for (const L of list) { const s = L.k.w.reduce((a, b) => a + b, 0); L.olasilik = s; L.k.p = L.k.w.map(x => x / s); }
    } else if (mode === 'mystery') {
      const f = scatterPmf(T.scatter.base), s = f[0] + f[1] + f[2];
      list = T.mystery.kinds.map((kind, i) => ({ ad: kind, kind: kind === 'none' ? null : kind, mystery: kind, olasilik: T.mystery.p[i],
        k: kind === 'none' ? { v: [2], p: [1] } : { v: [SCATTERS_OF[kind]], p: [1] } }));
    } else if (mode === 'strike') {
      list = [{ ad: 'strike', kind: null, olasilik: 1 }];
    } else {
      list = [{ ad: mode, kind: mode, olasilik: 1, k: { v: [SCATTERS_OF[mode]], p: [1] } }];
    }
    list.forEach((L, i) => { L.taban = i * KATMAN_BOYU; });
    return (LAYERS[mode] = list);
  }
  const katmanOf = (mode, id) => {
    const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode)[k];
    if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode);
    return L;
  };

  // ---------------- board ----------------
  const copy = g => g.map(col => col.slice());
  // which reels show a BONUS: k of the six reels, every set equally likely
  function scatterReels(rnd, k) {
    const reels = [0, 1, 2, 3, 4, 5];
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rnd() * (N - i)); const t = reels[i]; reels[i] = reels[j]; reels[j] = t; }
    return reels.slice(0, k).sort((a, b) => a - b);
  }
  // Mystery Sun only: reels 1 and 2 always show a BONUS; the other k - 2 sit on reels 3-6, every set equally likely
  function mysteryReels(rnd, k) {
    const rest = [2, 3, 4, 5];
    for (let i = 0; i < k - 2; i++) { const j = i + Math.floor(rnd() * (rest.length - i)); const t = rest[i]; rest[i] = rest[j]; rest[j] = t; }
    return [0, 1].concat(rest.slice(0, k - 2).sort((a, b) => a - b));
  }
  // one reel: BONUS (if listed) on a random row, the rest WILD (reels 2-5, chance P.wild) or a regular symbol (repeats the
  // regular symbol above it with chance P.stack)
  function drawReel(rnd, c, h, P, bonus) {
    const col = [], sr = bonus ? Math.floor(rnd() * h) : -1;
    for (let r = 0; r < h; r++) {
      if (r === sr) col.push('S');
      else if (WILD_REELS.indexOf(c) >= 0 && rnd() < P.wild) col.push('W');
      else if (r > 0 && IDX[col[r - 1]] !== undefined && rnd() < P.stack) col.push(col[r - 1]);
      else col.push(regular(rnd));
    }
    return col;
  }
  function drawBoard(rnd, heights, P, scat) {
    const g = [];
    for (let c = 0; c < N; c++) g.push(drawReel(rnd, c, heights[c], P, scat.indexOf(c) >= 0));
    return g;
  }
  // way wins: [{ sym, n, ways, pay, base, cells }], base = pay * ways (1/1000 bet). WILD substitutes for every paying
  // symbol; a way made only of WILDs pays as the top symbol.
  function wayWins(g) {
    const n6 = g.length, cw = new Array(n6).fill(0), cnt = REG.map(() => new Array(n6).fill(0));
    for (let c = 0; c < n6; c++) for (let r = 0; r < g[c].length; r++) {
      const t = g[c][r];
      if (t === 'W') cw[c]++; else { const i = IDX[t]; if (i !== undefined) cnt[i][c]++; }
    }
    let m = 0; while (m < n6 && cw[m] > 0) m++;
    const out = [];
    for (let i = REG.length - 1; i >= 0; i--) {         // top symbol first
      let n = 0, ways = 1;
      while (n < n6 && cnt[i][n] + cw[n] > 0) { ways *= cnt[i][n] + cw[n]; n++; }
      if (n < 3) continue;
      if (m === n && REG[i] !== TOP) { let pw = 1; for (let c = 0; c < n; c++) pw *= cw[c]; ways -= pw; }
      if (ways <= 0) continue;
      const sym = REG[i], pay = T.pay[sym][n - 3], cells = [];
      for (let c = 0; c < n; c++) for (let r = 0; r < g[c].length; r++) if (g[c][r] === sym || g[c][r] === 'W') cells.push([c, r]);
      out.push({ sym, n, ways, pay, base: pay * ways, cells });
    }
    return out;
  }
  const bonusCells = g => { const out = []; g.forEach((col, c) => col.forEach((s, r) => { if (s === 'S') out.push([c, r]); })); return out; };
  const bonusReels = g => g.map(col => col.filter(s => s === 'S').length);

  // ---------------- one spin ----------------
  // ctx = { rnd, gameType, heights, P, rings, start, step, keep (disk stays lit), serpent (coil config or null) }
  // Pushes reveal / serpent / win events, updates ctx.rings. Returns { win, scatters }.
  function playSpin(ctx, ev, g) {
    ev.push({ type: 'reveal', gameType: ctx.gameType, board: copy(g), bonusReels: bonusReels(g) });
    if (ctx.serpent) {                         // the serpent coils over one reel: some of its regular cells turn WILD
      const c = Math.floor(ctx.rnd() * N), free = [];
      for (let r = 0; r < g[c].length; r++) if (g[c][r] !== 'S' && g[c][r] !== 'W') free.push(r);
      const k = Math.min(free.length, pick(ctx.rnd, ctx.serpent.coil)), cells = [];
      for (let i = 0; i < k; i++) { const j = i + Math.floor(ctx.rnd() * (free.length - i)); const t = free[i]; free[i] = free[j]; free[j] = t; cells.push([c, free[i]]); }
      cells.sort((a, b) => a[1] - b[1]);
      for (const [cc, r] of cells) g[cc][r] = 'W';
      ev.push({ type: 'serpent', reel: c, cells });
    }
    if (!ctx.keep) ctx.rings = ctx.start;
    const wins = wayWins(g);
    let win = 0;
    if (wins.length) {
      let base = 0; for (const w of wins) base += w.base;
      const before = ctx.rings, hearts = wins.map(w => w.sym);
      ctx.rings = Math.min(MAXLEVEL, ctx.rings + ctx.step * hearts.length);
      const mult = T.rings[ctx.rings];
      win = Math.floor(base * mult / 10);
      ev.push({ type: 'win', wins, base, hearts, ringsBefore: before, rings: ctx.rings, mult, spinWin: win });
    }
    return { win, scatters: bonusCells(g) };
  }

  // ---------------- free spins ----------------
  function playFree(rnd, ev, kind, total) {
    const S = T[kind], heights = kind === 'night' ? NIGHT_HEIGHTS : HEIGHTS;
    const P = kind === 'night' ? { wild: T.wild.night, stack: T.stack.night } : kind === 'serpent' ? { wild: T.wild.serpent, stack: T.stack.serpent } : { wild: T.wild.fs, stack: T.stack.fs };
    const ctx = { rnd, gameType: 'freegame', heights, P, rings: S.start, start: S.start,
      step: S.step, keep: true, serpent: kind === 'serpent' ? S : null };
    let left = S.spins, played = 0, fsWin = 0, capped = false;
    ev.push({ type: 'fsTrigger', kind, name: BONUS_NAMES[kind], spins: S.spins, heights: heights.slice(), rings: ctx.rings, mult: T.rings[ctx.rings], step: S.step });
    while (left > 0) {
      left--; played++;
      ev.push({ type: 'fsSpin', n: played, left, rings: ctx.rings });
      const scat = []; for (let c = 0; c < N; c++) if (rnd() < T.scatter.fs) scat.push(c);
      const g = drawBoard(rnd, heights, P, scat);
      const r = playSpin(ctx, ev, g);
      fsWin += r.win;
      if (total.v + fsWin >= WINCAP) { fsWin = WINCAP - total.v; capped = true; ev.push({ type: 'wincap', win: WINCAP }); break; }
      if (r.scatters.length >= 3) {
        const add = Math.max(0, Math.min(T.retrigger, T.maxSpins - played - left));
        left += add;
        ev.push({ type: 'addSpins', cells: r.scatters, add, left });
      }
    }
    if (kind === 'night' && !capped && fsWin < T.night.floor) {
      const add = T.night.floor - fsWin; fsWin = T.night.floor;
      ev.push({ type: 'nightFloor', add, win: fsWin });
    }
    ev.push({ type: 'fsEnd', kind, spins: played, win: fsWin, rings: ctx.rings });
    total.v = Math.min(WINCAP, total.v + fsWin); if (capped || total.v >= WINCAP) total.capped = true;
  }

  // ---------------- a full round ----------------
  function playRound(mode, id) {
    const L = katmanOf(mode, id), rnd = prng(seedOf(mode, id)), ev = [], total = { v: 0, capped: false };
    if (mode === 'strike') {
      // one spin: reel 1 all WILD, reels 2-6 spun again until the board shows a win (no BONUS in this spin)
      const P = { wild: T.wild.strike, stack: T.stack.strike };
      const ctx = { rnd, gameType: 'basegame', heights: HEIGHTS, P, rings: T.strike.start, start: T.strike.start, step: 1, keep: false, serpent: null };
      let g = null, tries = 0;
      do {
        tries++;
        g = [];
        for (let c = 0; c < N; c++) g.push(c < T.strike.wildReels ? new Array(HEIGHTS[c]).fill('W') : drawReel(rnd, c, HEIGHTS[c], P, false));
      } while (!wayWins(g).length && tries < T.strike.tries);
      ev.push({ type: 'strike', rings: T.strike.start, mult: T.rings[T.strike.start], wildReels: T.strike.wildReels });
      const r = playSpin(ctx, ev, g);
      total.v = Math.min(WINCAP, r.win);
      if (r.win >= WINCAP) ev.push({ type: 'wincap', win: WINCAP });
      ev.push({ type: 'finalWin', win: total.v });
      return { id, payoutMultiplier: total.v, events: ev };
    }
    const k = pick(rnd, L.k), kind = KIND_BY_SCATTERS(k);
    if (mode === 'mystery') ev.push({ type: 'mystery', kind: L.mystery, name: L.mystery === 'none' ? 'No bonus' : BONUS_NAMES[L.mystery], bonus: k });
    const scat = mode === 'mystery' ? mysteryReels(rnd, k) : scatterReels(rnd, k);
    const P = { wild: T.wild.base, stack: T.stack.base };
    const ctx = { rnd, gameType: 'basegame', heights: HEIGHTS, P, rings: 0, start: 0, step: 1, keep: false, serpent: null };
    const g = drawBoard(rnd, HEIGHTS, P, scat);
    const r = playSpin(ctx, ev, g);
    total.v = Math.min(WINCAP, r.win);
    if (r.win >= WINCAP) { total.capped = true; ev.push({ type: 'wincap', win: WINCAP }); }
    else if (kind) {
      ev.push({ type: 'trigger', kind, cells: r.scatters });
      playFree(rnd, ev, kind, total);
    }
    ev.push({ type: 'finalWin', win: total.v });
    return { id, payoutMultiplier: total.v, events: ev };
  }

  const API = { T, N, HEIGHTS, NIGHT_HEIGHTS, WILD_REELS, REG, TOP, NAMES, MODES, BONUS_NAMES, WINCAP, KATMAN_BOYU, SCATTERS_OF, MAXLEVEL,
    KIND_BY_SCATTERS, PAYTABLE: T.pay, RINGS: T.rings, MYSTERY: T.mystery, katmanlar, katmanOf, wayWins, scatterPmf, playRound,
    SYMBOLS: REG.concat(['W', 'S']) };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
