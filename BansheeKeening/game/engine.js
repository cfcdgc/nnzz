/* Banshee Keening engine — AsteraWorks (AW42). The ONE source of the rules (game/engine.js is a byte copy).
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   The board is the pointed arch window of a ruined chapel: 6 reels of 5-6-6-6-6-5 cells (32,400 ways). The two outer reels are
   one cell shorter at the top (the arch). The Last Keen opens the window to 6-7-7-7-7-6 (86,436 ways).
   WAYS: a symbol pays for 3, 4, 5 or 6 adjacent reels from the leftmost reel (T.pay, per way); ways = the product of how many
     cells of each reel hold it. Every cell is drawn on its own (T.weight).
   BANSHEE (W, wild): lands on reels 2-6 only (never on a reel holding a BONUS) and at once covers her WHOLE reel: the reel
     becomes ONE Wild with her multiplier (x2 when she lands). A way through her reel counts her once and is multiplied by her
     multiplier; the multipliers of several banshees on one way are ADDED. A way needs at least one real symbol.
   THE KEEN (walking wild): after every spin each banshee on the window walks one reel to the LEFT and her multiplier grows
     by +1 (x2, x3, x4 ...). A banshee walking off reel 1 is gone (in Storm of Wails and The Last Keen she bounces back from
     the window's edge T.fs[kind].bounces times, walking the other way, still growing; T.walkCap is her largest multiplier).
     Base game, One Scream: while a banshee is on the window the other reels respin (no BONUS on a respin; a new banshee can
     land on a free reel 2-6); the round ends when the last banshee has walked off. Free spins: the banshees stay from free
     spin to free spin (each free spin is one step).
   BONUS (S, silver comb): at most one per reel, reels 1-6, never under a banshee; pays nothing; opening spins only in the
     base game (never on a Keen respin).
   ROSE WINDOW (free spins and One Scream): one multiplier for every win of the bonus. In the free spins every banshee that
     walks off the window adds her multiplier to it; a retrigger multiplies it (x2; x3 in The Last Keen; at most T.roseCap);
     it never goes down. Wake starts at x1, Storm of Wails at x4, The Last Keen at x10. One Scream's rose is fixed.
   Free spins (3+ BONUS on a free spin: +5 spins; 40 free spins at most; The Last Keen floor spins come on top):
     3 BONUS  = Wake:           10 free spins, rose x1, banshees walk off reel 1.
     4 BONUS  = Storm of Wails: 10 free spins, rose x4, a banshee lands on every free spin and bounces back once.
     5+ BONUS = The Last Keen (hidden, never for sale): window 6-7-7-7-7-6, 12 free spins, rose x10, three banshees land on the
                first free spin (reels 4, 5, 6), they bounce back once. It always pays at least 300x bet: while its free spins total
                less, one more free spin is played (after 200 such spins the difference would be added; never happens in the books).
   One Scream (bought, 100x): ONE round, no BONUS: two banshees land together on the opening spin and walk with the Keen
     respins, and the rose window flashes to a level first (T.screamRose: x2 to x100) that multiplies every win of the round;
     the letters are rarer (T.weight.scream); a round without any win is not dealt (no purchase pays 0).
   Mystery Omen (bought, 300x): one spin whose BONUS count gives the result: 2 (nothing) / 3 Wake / 4 Storm of Wails /
     5 The Last Keen, with the published shares T.mystery. Reels 1 and 2 always show a BONUS (2 on the first two reels in
     every result, the empty one included); the result is decided by the BONUS that land on reels 3-6 (none for the empty one).
   Omen (ante, 3x): the base game with BONUS far more often (T.bonusN.omen).
   Max win 25,000x: the round ends there. Every round is a natural round.

   Layered ids ("katmanli kimlikler"): id = layer * KATMAN_BOYU + n. katmanlar(mode) gives every layer its EXACT natural
   probability; math/run.js writes it into the lookup table. Layers: base/omen by BONUS count on the opening spin
   (0-2 / 3 / 4 / 5+), Mystery by its result; the bought modes have one layer.
   Events: math/OLAYLAR.md.                                                                                          */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 2500000,                                     // 25,000x bet, in 1/100 of the bet
    // weights of a freshly drawn cell: 9 paying symbols (low to high)
    weight: {
      base:   { L1: 120, L2: 115, L3: 110, L4: 100, L5: 95, H4: 60, H3: 50, H2: 40, H1: 32 },
      fs:     { L1: 120, L2: 115, L3: 110, L4: 100, L5: 95, H4: 60, H3: 50, H2: 40, H1: 32 },
      scream: { L1: 40,  L2: 40,  L3: 40,  L4: 40,  L5: 40, H4: 60, H3: 50, H2: 40, H1: 32 },
    },
    // pay per way for 3, 4, 5, 6 reels, in 1/1000 of the base bet; a spin's total (x the rose window) is rounded DOWN to 1/100
    pay: {
      L1: [10, 12, 20, 40],  L2: [10, 12, 20, 40],  L3: [10, 15, 25, 50],  L4: [10, 15, 30, 60],  L5: [10, 15, 30, 60],
      H4: [12, 25, 50, 100], H3: [15, 30, 60, 120], H2: [20, 40, 80, 160], H1: [25, 60, 120, 250],
    },
    // how many banshees land (relative weights of 0, 1, 2, ...): on an opening spin, on a Keen respin, on a free spin
    land: {
      base:   [1000, 100, 6],
      respin: [1000, 35],
      wake:   [1000, 460, 65],
      storm:  [0, 1000, 100],
      lastkeen: [1000, 300, 40],
    },
    stack: { base: 0.45, fs: 0.45, scream: 0.65 },
    walkCap: 20, roseCap: 1000,
    screamRose: { v: [2, 3, 5, 10, 25, 50, 100], w: [18, 22, 22, 18, 12, 4, 1] },
    // how often 0..6 reels show a BONUS on an opening spin (relative weights); fs = every free spin
    bonusN: {
      base: [1000000, 300000, 42000, 2990, 192, 125, 9],
      omen: [1000000, 400000, 100000, 23600, 1680, 425, 22],
      wake:     [8000, 2000, 300, 90, 5, 0, 0],
      storm:    [8000, 2000, 300, 90, 5, 0, 0],
      lastkeen: [6000, 2000, 400, 150, 10, 0, 0],
    },
    fs: {
      wake:     { spins: 10, rose: 1,  bounces: 0, layout: 0, retriggerRose: 2 },
      storm:    { spins: 10, rose: 4,  bounces: 1, layout: 0, retriggerRose: 2 },
      lastkeen: { spins: 12, rose: 10, bounces: 1, layout: 1, retriggerRose: 3, opening: [3, 4, 5], floor: 30000, floorSpins: 200 },
    },
    retrigger: 5, maxSpins: 40,
    mystery: { kinds: ['none', 'wake', 'storm', 'lastkeen'], p: [0.25, 0.33, 0.34, 0.08] },
    cost: { base: 1, omen: 3, scream: 100, wake: 100, storm: 300, mystery: 300 },
  };

  // ---------------- configuration ----------------
  const COLS = 6;
  const LAYOUTS = [[5, 6, 6, 6, 6, 5], [6, 7, 7, 7, 7, 6]];     // 0 = the window, 1 = The Last Keen's open window
  const MAX_CELLS = 40;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];   // lowest to highest
  const WILD = 9, BONUS = 10, EMPTY = -1;
  const ID = REG.concat(['W', 'S']);                                     // code -> symbol id
  const SYMBOLS = ID.slice();
  const NAMES = { L1: '10', L2: 'J', L3: 'Q', L4: 'K', L5: 'A', H4: 'Bell', H3: 'Lantern', H2: 'Harp', H1: 'Brooch', W: 'Banshee', S: 'Silver Comb' };
  const waysOf = L => L.reduce((a, n) => a * n, 1);
  const MODES = {
    base:    { cost: T.cost.base,    label: 'Base game' },
    omen:    { cost: T.cost.omen,    label: 'Omen' },
    scream:  { cost: T.cost.scream,  label: 'One Scream' },
    wake:    { cost: T.cost.wake,    label: 'Wake' },
    storm:   { cost: T.cost.storm,   label: 'Storm of Wails' },
    mystery: { cost: T.cost.mystery, label: 'Mystery Omen' },
  };
  const KINDS = { wake: 'Wake', storm: 'Storm of Wails', lastkeen: 'The Last Keen' };
  const MODE_SALT = { base: 4201, omen: 4211, scream: 4217, wake: 4219, storm: 4229, mystery: 4231 };
  const WINCAP = T.wincap;
  const KATMAN_BOYU = 10000000;
  const kindFor = n => (n >= 5 ? 'lastkeen' : n === 4 ? 'storm' : n === 3 ? 'wake' : null);
  const BONUS_OF = { wake: 3, storm: 4, lastkeen: 5 };
  const isSpin = mode => mode === 'base' || mode === 'omen';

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
  const bonusTable = key => TAB['b:' + key] || (TAB['b:' + key] = norm(T.bonusN[key]));
  const landTable = key => TAB['l:' + key] || (TAB['l:' + key] = norm(T.land[key]));
  const roseTable = () => TAB.rose || (TAB.rose = norm(T.screamRose.w));
  function pool(phase) {
    const id = 'p:' + phase; if (TAB[id]) return TAB[id];
    const W = T.weight[phase], cum = []; let tot = 0;
    for (let i = 0; i < REG.length; i++) { tot += W[REG[i]]; cum.push(tot); }
    return (TAB[id] = { cum, tot });
  }

  // ---------------- layers ----------------
  const PAT = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (PAT[mode]) return PAT[mode];
    let list;
    if (isSpin(mode)) {
      const p = bonusTable(mode);
      list = [
        { ad: 'none',     kind: null,       lo: 0, hi: 2, olasilik: p[0] + p[1] + p[2] },
        { ad: 'wake',     kind: 'wake',     lo: 3, hi: 3, olasilik: p[3] },
        { ad: 'storm',    kind: 'storm',    lo: 4, hi: 4, olasilik: p[4] },
        { ad: 'lastkeen', kind: 'lastkeen', lo: 5, hi: 6, olasilik: p[5] + p[6] },
      ];
    } else if (mode === 'mystery') {
      list = T.mystery.kinds.map((k, i) => ({ ad: k, kind: k === 'none' ? null : k, olasilik: T.mystery.p[i] }));
    } else {
      list = [{ ad: mode, kind: mode === 'scream' ? null : mode, olasilik: 1 }];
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
  function pickSym(rng, P) { const x = rng() * P.tot; for (let i = 0; i < REG.length; i++) if (x < P.cum[i]) return i; return REG.length - 1; }
  function drawBonus(rng, key, lo, hi) {
    if (lo === hi) return lo;
    const p = bonusTable(key); let tot = 0;
    for (let n = lo; n <= hi; n++) tot += p[n];
    let x = rng() * tot, last = lo;
    for (let n = lo; n <= hi; n++) if (p[n] > 0) { last = n; x -= p[n]; if (x < 0) return n; }
    return last;
  }
  // k distinct reels out of `a`
  function pickCols(rng, k, a) {
    a = a.slice(); k = Math.min(k, a.length);
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k).sort((x, y) => x - y);
  }

  // ---------------- ways ----------------
  function payOf(s, n) { return T.pay[REG[s]][n - 3]; }
  // b: flat board, OFF: reel offsets, L: layout, wm[c]: banshee multiplier on reel c (0 = none)
  function evaluate(b, L, OFF, wm) {
    const out = [];
    for (let s = 0; s < REG.length; s++) {
      let n = 0, ways = 1, real = false;
      for (let c = 0; c < COLS; c++) {
        let k;
        if (wm[c]) k = 1;
        else { k = 0; for (let r = 0; r < L[c]; r++) if (b[OFF[c] + r] === s) k++; if (k) real = true; }
        if (!k) break;
        ways *= k; n++;
      }
      if (n < 3 || !real) continue;
      // the multiplier counts only the banshees inside the paying span (reels 1..n); several banshees ADD their multipliers
      let m = 0; for (let c = 0; c < n; c++) if (wm[c]) m += wm[c];
      if (!m) m = 1;
      out.push({ s, n, ways, mult: m, pay: payOf(s, n) });
    }
    return out;
  }
  function boardIds(b, L, OFF) {
    const out = [];
    for (let c = 0; c < COLS; c++) { const col = []; for (let r = 0; r < L[c]; r++) col.push(ID[b[OFF[c] + r]]); out.push(col); }
    return out;
  }
  const offsets = L => { const o = []; let s = 0; for (const n of L) { o.push(s); s += n; } return o; };
  const OFFS = LAYOUTS.map(offsets);

  // ---------------- the Keen: every banshee walks one reel ----------------
  // walkers: [{ c, mult, dir, bounces }]; returns the step for the event
  function walk(ctx) {
    const steps = [], keep = [];
    for (const w of ctx.walkers) {
      let to = w.c + w.dir, dir = w.dir, bounced = false;
      if (to < 0 || to >= COLS) {
        if (w.bounces > 0) { dir = -dir; to = w.c + dir; w.bounces--; bounced = true; }
        else {
          // she walks off the window; in the free spins her multiplier flies into the rose window
          const add = ctx.roseGrow ? w.mult : 0;
          if (add) ctx.rose += add;
          steps.push({ from: w.c, to: null, mult: w.mult, dir: w.dir, rose: add });
          continue;
        }
      }
      const mult = Math.min(T.walkCap, w.mult + 1);
      steps.push({ from: w.c, to, mult, dir, bounced });
      keep.push({ c: to, mult, dir, bounces: w.bounces });
    }
    ctx.walkers = keep;
    return steps;
  }

  // ---------------- one spin ----------------
  // S: { phase, landKey, nBonus, noBonus, firstTwo (Mystery), forceLand [reels], landN (exact count), before, gameType, respin }
  // ctx: { rng, layout, rose, walkers, stat }
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, L = LAYOUTS[ctx.layout], OFF = OFFS[ctx.layout], b = ctx.b, P = pool(S.phase);
    const wm = [0, 0, 0, 0, 0, 0];
    for (const w of ctx.walkers) wm[w.c] = w.mult;
    const covered = c => wm[c] > 0;
    for (let c = 0; c < COLS; c++) for (let r = 0; r < L[c]; r++) b[OFF[c] + r] = covered(c) ? WILD : EMPTY;
    // BONUS: at most one per reel, never on a banshee's reel
    const bonus = [];
    if (!S.noBonus && !S.respin) {
      const open = []; for (let c = 0; c < COLS; c++) if (!covered(c)) open.push(c);
      const bcols = S.firstTwo ? [0, 1].concat(pickCols(rng, S.nBonus - 2, open.filter(c => c > 1))) : pickCols(rng, S.nBonus || 0, open);
      for (const c of bcols) { const r = Math.floor(rng() * L[c]); b[OFF[c] + r] = BONUS; bonus.push([c, r]); }
    }
    // new banshees: reels 2-6 that are free (no banshee, no BONUS)
    const free = []; for (let c = 1; c < COLS; c++) if (!covered(c) && !bonus.some(x => x[0] === c)) free.push(c);
    let lcols;
    if (S.forceLand) lcols = S.forceLand.filter(c => free.includes(c));
    else lcols = pickCols(rng, S.landN != null ? S.landN : pickIdx(rng, landTable(S.landKey)), free);
    const landed = [];
    for (const c of lcols) {
      const r = Math.floor(rng() * L[c]);                // the cell she lands on before she covers the reel
      landed.push({ c, r, mult: 2 });
      ctx.walkers.push({ c, mult: 2, dir: -1, bounces: ctx.bounces || 0 });
      wm[c] = 2;
    }
    // cells are drawn top to bottom; a cell repeats the paying symbol above it with probability T.stack[phase] (stacks)
    const q = T.stack[S.phase];
    for (let c = 0; c < COLS; c++) for (let r = 0; r < L[c]; r++) {
      const i = OFF[c] + r;
      if (wm[c]) { b[i] = WILD; continue; }
      if (b[i] !== EMPTY) continue;
      const up = r > 0 ? b[i - 1] : EMPTY;
      b[i] = up >= 0 && up < WILD && rng() < q ? up : pickSym(rng, P);
    }
    ctx.walkers.sort((x, y) => x.c - y.c);
    const wins = evaluate(b, L, OFF, wm);
    if (ev) {
      ev.push({ type: 'reveal', gameType: S.gameType, respin: !!S.respin, rows: L.slice(), board: boardIds(b, L, OFF), bonus: bonus.slice(),
        bonusCols: [0, 1, 2, 3, 4, 5].map(c => (bonus.some(x => x[0] === c) ? 1 : 0)), landed,
        walkers: ctx.walkers.map(w => ({ c: w.c, mult: w.mult, dir: w.dir })), rose: ctx.roseOn ? ctx.rose : 1 });
    }
    let sum = 0;
    const ways = [];
    for (const w of wins) {
      const win = w.pay * w.ways * w.mult; sum += win;
      if (ev) ways.push({ sym: REG[w.s], n: w.n, ways: w.ways, pay: w.pay, mult: w.mult, win });
      if (ctx.stat && w.mult > ctx.stat.maxWalk) ctx.stat.maxWalk = w.mult;
    }
    const rose = ctx.roseOn ? ctx.rose : 1, spinWin = Math.floor(sum * rose / 10);    // 1/1000 -> 1/100 of the bet, rounded down
    let capped = false, paid = spinWin;
    if (S.before + spinWin >= WINCAP) { capped = true; paid = WINCAP - S.before; }
    if (ev && wins.length) {
      ev.push({ type: 'ways', wins: ways, milli: sum });
      ev.push({ type: 'spinWin', milli: sum, rose, win: spinWin, paid });
    }
    if (ctx.stat) {
      ctx.stat.landed += landed.length;
      if (wins.length) { const lm = wins.reduce((a, w) => Math.max(a, w.mult), 1) * rose; if (spinWin > 0 && lm > ctx.stat.maxMult) ctx.stat.maxMult = lm; }
    }
    return { win: paid, capped, bonus: bonus.length, bonusCells: bonus, landed: landed.length };
  }

  // ---------------- the Keen respins of a base-game round (base, omen, Mystery's opening, One Scream) ----------------
  function keenRespins(ctx, ev, total, phase) {
    let k = 0;
    while (ctx.walkers.length) {
      const steps = walk(ctx);
      if (ev) ev.push({ type: 'walk', steps, walkers: ctx.walkers.map(w => ({ c: w.c, mult: w.mult, dir: w.dir })), rose: ctx.roseOn ? ctx.rose : 1 });
      if (!ctx.walkers.length) break;
      k++;
      const r = playSpin(ctx, ev, { phase, landKey: 'respin', respin: true, before: total.v, gameType: 'basegame' });
      total.v += r.win;
      if (r.capped) return true;
    }
    if (ctx.stat) ctx.stat.respins += k;
    return false;
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, bonusCells, total) {
    const K = T.fs[kind];
    ctx.walkers = []; ctx.rose = K.rose; ctx.roseOn = true; ctx.roseGrow = true; ctx.bounces = K.bounces;
    if (ev) ev.push({ type: 'fsTrigger', kind, name: KINDS[kind], spins: K.spins, bonus: bonusCells, rose: K.rose, bounces: K.bounces, rows: LAYOUTS[K.layout].slice(), ways: waysOf(LAYOUTS[K.layout]) });
    if (K.layout !== ctx.layout) { if (ev) ev.push({ type: 'expand', from: LAYOUTS[ctx.layout].slice(), to: LAYOUTS[K.layout].slice(), ways: waysOf(LAYOUTS[K.layout]) }); ctx.layout = K.layout; }
    let left = K.spins, n = 0, fsWin = 0, capped = false, extra = 0;
    for (;;) {
      if (left <= 0) {
        if (!K.floor || fsWin >= K.floor) break;
        if (extra >= K.floorSpins) {
          const add = K.floor - fsWin;
          if (ev) ev.push({ type: 'floorTopUp', add, total: K.floor });
          fsWin = K.floor; break;
        }
        extra++; left = 1;
        if (ev) ev.push({ type: 'overtime', total: fsWin, floor: K.floor, extra });
      }
      left--; n++;
      if (ev) ev.push({ type: 'fsSpin', n, left, rose: ctx.rose });
      if (n > 1 && ctx.walkers.length) {
        const steps = walk(ctx);
        if (ev) ev.push({ type: 'walk', steps, walkers: ctx.walkers.map(w => ({ c: w.c, mult: w.mult, dir: w.dir })), rose: ctx.roseOn ? ctx.rose : 1 });
      }
      const nb = drawBonus(ctx.rng, kind, 0, COLS);
      const r = playSpin(ctx, ev, { phase: 'fs', landKey: kind, nBonus: nb, forceLand: n === 1 && K.opening ? K.opening : null, before: total.v + fsWin, gameType: 'freegame' });
      fsWin += r.win;
      if (r.capped) { capped = true; break; }
      if (r.bonus >= 3) {
        const add = Math.max(0, Math.min(T.retrigger, T.maxSpins - n - left));
        left += add;
        // a retrigger also doubles the rose window (K.retriggerRose)
        const roseFrom = ctx.rose;
        if (K.retriggerRose) ctx.rose = Math.min(T.roseCap, ctx.rose * K.retriggerRose);
        if (ev) ev.push({ type: 'retrigger', add, left, rose: ctx.rose, roseFrom });
        if (ctx.stat) ctx.stat.retriggers++;
      }
    }
    if (capped) { total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); }
    if (ev) ev.push({ type: 'fsEnd', kind, spins: n, extra, win: fsWin, rose: ctx.rose });
    if (ctx.stat) { ctx.stat.kind = kind; ctx.stat.fsWin = fsWin; ctx.stat.spins = n; ctx.stat.extra = extra; ctx.stat.endRose = ctx.rose; }
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  // lite = true: the same draws without events (payout and statistics only), for fast measurements
  function playRound(mode, id, lite) {
    const L = katmanOf(mode, id), rng = mulberry32(seedFor(mode, id));
    const newStat = () => (lite ? { kind: null, fsWin: 0, spins: 0, extra: 0, retriggers: 0, respins: 0, landed: 0, baseLanded: 0, maxWalk: 1, maxMult: 1, endRose: 1, baseWin: 0, screamRose: 1, deals: 1 } : null);
    const ctx = { rng, layout: 0, b: new Int8Array(MAX_CELLS), walkers: [], rose: 1, roseOn: false, roseGrow: false, bounces: 0, stat: newStat() };
    let ev = lite ? null : [];
    const total = { v: 0, capped: false };
    const capNow = () => { total.v = WINCAP; total.capped = true; if (ev) ev.push({ type: 'wincap', win: WINCAP }); };
    if (mode === 'scream') {
      // One Scream: a round without any win is not dealt; the draws simply continue (deterministic)
      for (let deal = 1; ; deal++) {
        ctx.walkers = []; ctx.layout = 0; ctx.bounces = 0; ctx.stat = newStat(); if (ctx.stat) ctx.stat.deals = deal;
        const e2 = lite ? null : []; total.v = 0; total.capped = false;
        ctx.rose = T.screamRose.v[pickIdx(rng, roseTable())]; ctx.roseOn = true; ctx.roseGrow = false;
        if (e2) e2.push({ type: 'roseJump', rose: ctx.rose });
        if (ctx.stat) ctx.stat.screamRose = ctx.rose;
        const spin0 = playSpin(ctx, e2, { phase: 'scream', landN: 2, noBonus: true, before: 0, gameType: 'basegame' });
        total.v = spin0.win;
        let capped = spin0.capped;
        if (!capped) capped = keenRespins(ctx, e2, total, 'scream');
        if (capped) { total.v = WINCAP; total.capped = true; if (e2) e2.push({ type: 'wincap', win: WINCAP }); }
        if (total.v > 0) { ev = e2; break; }
      }
    } else {
      let nBonus, kind;
      if (isSpin(mode)) { nBonus = drawBonus(rng, mode, L.lo, L.hi); kind = L.kind; }
      else if (mode === 'mystery') { kind = L.kind; nBonus = kind ? BONUS_OF[kind] : 2; if (ev) ev.push({ type: 'mystery', kind: L.ad, index: T.mystery.kinds.indexOf(L.ad), shares: T.mystery.p.slice() }); }
      else { kind = mode; nBonus = BONUS_OF[kind]; }
      const r = playSpin(ctx, ev, { phase: 'base', landKey: 'base', nBonus, firstTwo: mode === 'mystery', before: 0, gameType: 'basegame' });
      total.v = r.win; if (ctx.stat) ctx.stat.baseLanded = r.landed;
      let capped = r.capped;
      if (!capped) capped = keenRespins(ctx, ev, total, 'base');
      if (ctx.stat) ctx.stat.baseWin = total.v;
      if (capped) capNow();
      else if (kind) playFree(ctx, ev, kind, r.bonusCells, total);
    }
    const pm = Math.min(WINCAP, total.v);
    if (lite) return { id, payoutMultiplier: pm, stat: ctx.stat };
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }
  const _reset = () => { TAB = {}; for (const k of Object.keys(PAT)) delete PAT[k]; for (const m in MODES) MODES[m].cost = T.cost[m]; };
  const API = { T, COLS, LAYOUTS, REG, ID, SYMBOLS, NAMES, MODES, KINDS, WINCAP, KATMAN_BOYU, BONUS_OF,
    waysOf, katmanlar, katmanOf, kindFor, payOf, evaluate, playRound, isSpin, _reset };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
