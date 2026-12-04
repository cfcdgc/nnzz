/* Hyena Overdue (BunsGame game 13, BG38) engine — the ONE source of the rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   The board is the back of the hyena's tow truck: six impound crates side by side = 6 reels x 5 rows, 15,625 ways.
   A way pays 3, 4, 5 or 6 of a kind on adjacent reels from the leftmost reel.
   LATE FEE stamp (WILD) lands on reels 2-6, one per reel at most, stands in for every paying symbol and carries an interest
   multiplier (x2, x3 ...). A way through stamps is multiplied by the product of their multipliers, so the win of one symbol is
       pay per way x PRODUCT over its reels of (symbols on the reel + sum of the stamp multipliers on the reel).
   BONUS (the tow-truck beacon) lands at most once per reel and pays nothing: 3 / 4 / 5+ start a bonus.
   SEIZED tag (TAG) lands only in the free spins, at most once per reel, pays nothing and is collected.

   THE SEIZURE LADDER (the bonus feature, "SEIZED"): 10 < J < Q < K < A < tub < gramophone < chandelier < record < collar.
   Seizure level L: the L lowest symbols of the ladder are seized and towed off the reels; the free spins from then on are drawn
   without them, so every symbol left on the reels lands more often. Collected tags raise the level; a seizure counts from the
   next free spin on (the spin that completed it has already been paid). Each level also has its OVERDUE RATE: every free-spin
   win is multiplied by the rate of the current level (the rate grows with the level).
     Tow Night  (3 BONUS): 10 free spins, level 0 (rate x5), a seizure every 3 tags, level 3 at most (10, J and Q gone, x13);
                stamps x2 / x3 do not stick.
     Impound    (4 BONUS): 12 free spins, level 0 (rate x6), a seizure every 2 tags, level 4 at most (every letter but A gone,
                x28); a stamp STICKS where it lands and its interest grows by +1 before every later free spin (x2 up to x3).
     Repo King  (5-6 BONUS, hidden, never for sale): 10 free spins, every letter already seized (level 5: the reels hold only the
                five treasures, rate x6), a seizure every 3 tags tows the tub away too (level 6, x9); stamps stick and grow
                (x2 up to x4). Repo King pays at least T.floor bets (round total, the opening spin included); a round below it
                is topped up, and the book says so.
   2+ BONUS in a free spin of Tow Night or Impound add 3 spins (30 spins at most). Repo King has no BONUS symbols.

   Modes: base (1x) / latenotice (Ante: BONUS lands more often) / finalnotice (one spin: 10 and J already seized, stamps on
   three reels, pays at least T.notice.floor bets) / townight / impound (a spin with exactly 3 / 4 BONUS, then the bonus) /
   mysterylot (one paid spin: BONUS symbols land and their number picks the bonus, 3 Tow Night / 4 Impound / 5 Repo King,
   exact published shares, never empty; reels 1 and 2 always show a BONUS and the BONUS that land on reels 3-6 decide it).

   Layered ids ("katmanli kimlikler"): id = layer * KATMAN_BOYU + n. A layer fixes the number of BONUS symbols the opening
   spin shows (drawn FIRST, from the mode's table), so rare boards get many rounds and still enter the table with their
   EXACT natural probability (katmanlar(mode).olasilik). Nothing else is conditioned; every round is a natural round.
   Event list and fields: math/OLAYLAR.md.                                                                              */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 500000,                                   // 5,000x (brand rule)
    // per-cell weights; WILD never on reel 1 and one per reel at most; TAG is placed separately (T.tags)
    weight: {
      base:    { L1: 100, L2: 100, L3: 96, L4: 92, L5: 88, H5: 62, H4: 56, H3: 50, H2: 44, H1: 38, WILD: 3.6 },
      notice:  { L1: 100, L2: 100, L3: 96, L4: 92, L5: 88, H5: 62, H4: 56, H3: 50, H2: 44, H1: 38, WILD: 0 },
      tow:     { L1: 100, L2: 100, L3: 96, L4: 92, L5: 88, H5: 62, H4: 56, H3: 50, H2: 44, H1: 38, WILD: 5 },
      impound: { L1: 100, L2: 100, L3: 96, L4: 92, L5: 88, H5: 62, H4: 56, H3: 50, H2: 44, H1: 38, WILD: 0.5 },
      repo:    { H5: 100, H4: 92, H3: 84, H2: 76, H1: 68, WILD: 0.25 },
    },
    // stamp multiplier tables [value, weight] by phase (sticky stamps start here and then grow)
    stamp: {
      base:    [[2, 70], [3, 30]],
      notice:  [[2, 70], [3, 22], [5, 6], [10, 1.6], [25, 0.4]],
      tow:     [[2, 60], [3, 40]],
      impound: [[2, 1]],
      repo:    [[2, 1]],
    },
    // pay PER WAY for 3, 4, 5, 6 of a kind, in 1/100 of the bet
    pay: {
      L1: [20, 25, 30, 40], L2: [20, 25, 30, 40], L3: [20, 25, 35, 45], L4: [25, 30, 40, 50], L5: [25, 30, 45, 55],
      H5: [30, 45, 55, 75], H4: [40, 50, 70, 95], H3: [45, 65, 80, 115], H2: [50, 70, 100, 140], H1: [65, 90, 125, 175],
    },
    // relative weight of 0..6 reels showing a BONUS on a spin
    lamps: {
      base: [1000000, 300000, 50000, 1020, 32, 2.8, 0.2],
      ante: [1000000, 380000, 110000, 15700, 376, 28, 2],
      fs:   [10000, 2500, 300, 5, 0.2, 0, 0],
    },
    // relative weight of 0..6 reels showing a SEIZED tag on a free spin
    tags: {
      tow:     [10000, 6000, 1500, 150, 5, 0, 0],
      impound: [10000, 4200, 700, 40, 1, 0, 0],
      repo:    [10000, 4200, 700, 40, 1, 0, 0],
    },
    spins: { tow: 10, impound: 12, repo: 10 },
    need: { tow: 3, impound: 2, repo: 3 },           // tags per seizure
    level: { tow: [0, 3], impound: [0, 4], repo: [5, 6] },   // [start, max]
    // OVERDUE RATE by level (index = level - start level): every free-spin win is multiplied by it
    rate: { tow: [5, 6, 9, 13], impound: [6, 9, 14, 20, 28], repo: [6, 9] },
    impound: { grow: 1, max: 3 },                     // sticky stamp interest: +1 a spin, up to x3
    repo: { grow: 1, max: 4 },
    retrigger: 3, maxSpins: 30,
    notice: { level: 2, reels: 3, floor: 1500 },      // Final Notice: pays at least 15x (20% of the 75x price)
    floor: 45000,                                     // Repo King pays at least 450x (round total)
    mystery: { tow: 0.60, impound: 0.32, repo: 0.08 },
    cost: { base: 1, latenotice: 2, finalnotice: 75, townight: 100, impound: 300, mysterylot: 260 },
  };

  // ---------------- configuration ----------------
  const COLS = 6, ROWS = 5;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];   // the seizure ladder, ascending value
  const WILD = 'WILD', BONUS = 'BONUS', TAG = 'TAG';
  const RANK = {}; REG.forEach((s, i) => { RANK[s] = i; });
  const MODES = {
    base:        { cost: T.cost.base,        label: 'Base game' },
    latenotice:  { cost: T.cost.latenotice,  label: 'Late Notice' },
    finalnotice: { cost: T.cost.finalnotice, label: 'Final Notice' },
    townight:    { cost: T.cost.townight,    label: 'Tow Night' },
    impound:     { cost: T.cost.impound,     label: 'Impound' },
    mysterylot:  { cost: T.cost.mysterylot,  label: 'Mystery Lot' },
  };
  const KIND_LABEL = { tow: 'Tow Night', impound: 'Impound', repo: 'Repo King' };
  const MODE_SALT = { base: 1301, latenotice: 1303, finalnotice: 1307, townight: 1319, impound: 1321, mysterylot: 1327 };
  const WINCAP = T.wincap;
  const KATMAN_BOYU = 10000000;
  const kindFor = n => (n >= 5 ? 'repo' : n === 4 ? 'impound' : n === 3 ? 'tow' : null);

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
  function pool(phase, wild, cut) {                  // cumulative weights of a fresh cell, with or without WILD, ranks < cut removed
    cut = cut || 0;
    const id = phase + (wild ? ':w' : ':n') + cut; if (TAB[id]) return TAB[id];
    const W = T.weight[phase], syms = [], cum = []; let tot = 0;
    for (const s of REG) if (W[s] && RANK[s] >= cut) { tot += W[s]; syms.push(s); cum.push(tot); }
    if (wild && W.WILD > 0) { tot += W.WILD; syms.push(WILD); cum.push(tot); }
    return (TAB[id] = { syms, cum, tot });
  }
  function pmf(group, key) {
    const id = group + ':' + key; if (TAB[id]) return TAB[id];
    const w = T[group][key]; let tot = 0; for (const x of w) tot += x;
    return (TAB[id] = w.map(x => x / tot));
  }
  function stampTable(phase) {
    const id = 's:' + phase; if (TAB[id]) return TAB[id];
    const t = T.stamp[phase]; let tot = 0; const cum = t.map(([, w]) => (tot += w));
    return (TAB[id] = { vals: t.map(([v]) => v), cum, tot });
  }

  // ---------------- layers ----------------
  const LAYER_RANGE = { dogal: [0, 2], tow: [3, 3], impound: [4, 4], repo: [5, 6] };
  const PAT = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (PAT[mode]) return PAT[mode];
    let list;
    if (mode === 'base' || mode === 'latenotice') {
      const p = pmf('lamps', mode === 'base' ? 'base' : 'ante');
      list = ['dogal', 'tow', 'impound', 'repo'].map(ad => { const [lo, hi] = LAYER_RANGE[ad]; let s = 0; for (let n = lo; n <= hi; n++) s += p[n]; return { ad, lo, hi, olasilik: s }; });
    } else if (mode === 'mysterylot') {
      list = ['tow', 'impound', 'repo'].map(ad => { const n = ad === 'tow' ? 3 : ad === 'impound' ? 4 : 5; return { ad, lo: n, hi: n, olasilik: T.mystery[ad] }; });
    } else if (mode === 'townight') list = [{ ad: 'tow', lo: 3, hi: 3, olasilik: 1 }];
    else if (mode === 'impound') list = [{ ad: 'impound', lo: 4, hi: 4, olasilik: 1 }];
    else list = [{ ad: 'notice', lo: 0, hi: 0, olasilik: 1 }];
    list.forEach((k, i) => { k.taban = i * KATMAN_BOYU; });
    return (PAT[mode] = list);
  }
  const katmanOf = (mode, id) => { const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode)[k]; if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode); return L; };

  // ---------------- draws ----------------
  function drawCount(rnd, group, key, lo, hi) {
    if (lo === hi) return lo;
    const p = pmf(group, key); let tot = 0;
    for (let n = lo; n <= hi; n++) tot += p[n];
    let x = rnd() * tot, last = lo;
    for (let n = lo; n <= hi; n++) { if (p[n] > 0) { last = n; x -= p[n]; if (x < 0) return n; } }
    return last;
  }
  function pickFrom(rnd, list, k) {
    const a = list.slice();
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rnd() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k).sort((x, y) => x - y);
  }
  const pickCols = (rnd, k) => pickFrom(rnd, [0, 1, 2, 3, 4, 5], k);
  // Mystery Lot: reels 1 and 2 always hold a BONUS, the other k - 2 go to distinct reels among 3-6
  const pickColsMystery = (rnd, k) => [0, 1].concat(pickFrom(rnd, [2, 3, 4, 5], k - 2));
  function pickSym(rnd, P) { const x = rnd() * P.tot; for (let i = 0; i < P.cum.length; i++) if (x < P.cum[i]) return P.syms[i]; return P.syms[P.syms.length - 1]; }
  function pickStamp(rnd, phase) { const S = stampTable(phase), x = rnd() * S.tot; for (let i = 0; i < S.cum.length; i++) if (x < S.cum[i]) return S.vals[i]; return S.vals[S.vals.length - 1]; }

  // One board. board[c][r] (c = reel 0..5 left to right, r = row 0 = top); the seized symbols (rank < level) never land.
  // S: { phase, level, lampCols, tagCols, stuck: {c: {r, m}} (sticky stamps), forceStamp: [reels] }
  // Returns { board, wilds: [[c, r, m, stuck 0/1]] }.
  function drawBoard(rnd, S) {
    const board = [], wilds = [];
    for (let c = 0; c < COLS; c++) {
      const col = new Array(ROWS), fixed = {};
      const st = S.stuck && S.stuck[c];
      if (st) fixed[st.r] = WILD;
      const lr = S.lampCols.indexOf(c) >= 0 ? pickFree(rnd, fixed) : -1; if (lr >= 0) fixed[lr] = BONUS;
      const tr = S.tagCols && S.tagCols.indexOf(c) >= 0 ? pickFree(rnd, fixed) : -1; if (tr >= 0) fixed[tr] = TAG;
      const fr = S.forceStamp && S.forceStamp.indexOf(c) >= 0 ? pickFree(rnd, fixed) : -1;
      if (fr >= 0) fixed[fr] = WILD;
      let hasWild = !!st || fr >= 0;
      for (let r = 0; r < ROWS; r++) {
        if (fixed[r]) {
          col[r] = fixed[r];
          if (st && r === st.r) wilds.push([c, r, st.m, 1]);
          else if (r === fr) wilds.push([c, r, pickStamp(rnd, S.phase), 0]);
          continue;
        }
        const s = pickSym(rnd, pool(S.phase, c > 0 && !hasWild, S.level));
        if (s === WILD) { hasWild = true; col[r] = WILD; wilds.push([c, r, pickStamp(rnd, S.phase), 0]); }
        else col[r] = s;
      }
      board.push(col);
    }
    wilds.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return { board, wilds };
  }
  function pickFree(rnd, fixed) { const free = []; for (let r = 0; r < ROWS; r++) if (!fixed[r]) free.push(r); return free[Math.floor(rnd() * free.length)]; }

  // ---------------- ways ----------------
  // paths of a board: [{ sym, n, ways, waysX, pay, win, cells }], biggest win first (ties: higher symbol first).
  // ways = plain number of ways; waysX = ways weighted by the stamp multipliers (product over reels of symbols + stamp sum).
  function evaluate(board, wilds) {
    const wm = {}; for (const [c, r, m] of wilds) wm[c * 8 + r] = m;
    const out = [], seen = {};
    for (let r = 0; r < ROWS; r++) {
      const sym = board[0][r]; if (RANK[sym] === undefined || seen[sym]) continue; seen[sym] = 1;
      let ways = 1, waysX = 1, n = 0;
      for (let c = 0; c < COLS; c++) {
        let k = 0, kx = 0; const col = board[c];
        for (let q = 0; q < ROWS; q++) {
          if (col[q] === sym) { k++; kx++; }
          else if (c > 0 && col[q] === WILD) { k++; kx += wm[c * 8 + q]; }
        }
        if (!k) break;
        ways *= k; waysX *= kx; n++;
      }
      if (n < 3) continue;
      const pay = T.pay[sym][n - 3], cells = [];
      for (let c = 0; c < n; c++) for (let q = 0; q < ROWS; q++) if (board[c][q] === sym || (c > 0 && board[c][q] === WILD)) cells.push([c, q]);
      out.push({ sym, n, ways, waysX, pay, win: pay * waysX, cells });
    }
    out.sort((a, b) => b.win - a.win || RANK[b.sym] - RANK[a.sym]);
    return out;
  }
  const cellsOf = (board, s) => { const out = []; board.forEach((col, c) => col.forEach((x, r) => { if (x === s) out.push([c, r]); })); return out; };

  // ---------------- one spin ----------------
  function playSpin(rnd, ev, S, ctx) {
    const { board, wilds } = drawBoard(rnd, S);
    const paths = evaluate(board, wilds);
    const lamps = []; for (let c = 0; c < COLS; c++) lamps.push(S.lampCols.indexOf(c) >= 0 ? 1 : 0);
    const reveal = { type: 'reveal', gameType: S.gameType, board, wilds, lamps, level: S.level };
    if (S.mystery) reveal.mystery = true;
    ev.push(reveal);
    let win = 0;
    if (paths.length) {
      let raw = 0; for (const p of paths) raw += p.win;
      const rate = S.rate || 1; win = raw * rate;
      ev.push({ type: 'win', paths, raw, rate, spinWin: win });
    }
    const capped = ctx.total + win >= WINCAP;
    return { win, board, lamps: cellsOf(board, BONUS), tags: cellsOf(board, TAG), wilds, capped };
  }

  // ---------------- free spins ----------------
  function playBonus(rnd, ev, kind, cells, ctx) {
    const start = ctx.total, need = T.need[kind], [lv0, lvMax] = T.level[kind];
    const sticky = kind === 'impound' || kind === 'repo', G = kind === 'impound' ? T.impound : T.repo;
    let left = T.spins[kind], n = 0, capped = false, level = lv0, got = 0;
    const stuck = {};
    ev.push({ type: 'fsTrigger', kind, name: KIND_LABEL[kind], cells, spins: left, level, need, maxLevel: lvMax, rate: T.rate[kind][0] });
    while (left > 0) {
      left--; n++;
      ev.push({ type: 'fsSpin', n, left });
      if (sticky && n > 1) {
        const grown = [];
        for (const c in stuck) { const s = stuck[c]; if (s.m < G.max) { s.m = Math.min(G.max, s.m + G.grow); } grown.push([+c, s.r, s.m]); }
        if (grown.length) ev.push({ type: 'interest', stamps: grown });
      }
      const lampN = kind === 'repo' ? 0 : drawCount(rnd, 'lamps', 'fs', 0, COLS);
      const lampCols = pickCols(rnd, lampN);
      const tagN = level < lvMax ? drawCount(rnd, 'tags', kind, 0, COLS) : 0;
      const tagCols = pickCols(rnd, tagN);
      const r = playSpin(rnd, ev, { phase: kind, level, rate: T.rate[kind][level - lv0], lampCols, tagCols, stuck: sticky ? stuck : null, gameType: 'freegame' }, ctx);
      if (r.capped) { capped = true; break; }
      ctx.total += r.win;
      if (sticky) for (const [c, row, m, isStuck] of r.wilds) if (!isStuck) { stuck[c] = { r: row, m }; }
      if (sticky && r.wilds.some(w => !w[3])) ev.push({ type: 'stick', stamps: r.wilds.filter(w => !w[3]).map(([c, row, m]) => [c, row, m]) });
      if (r.tags.length) {
        got += r.tags.length;
        ev.push({ type: 'seize', cells: r.tags, got, need });
        while (got >= need && level < lvMax) {
          got -= need; const sym = REG[level]; level++;
          ev.push({ type: 'seized', sym, level, got, rate: T.rate[kind][level - lv0] });
        }
        if (level >= lvMax) got = 0;
      }
      if (kind !== 'repo' && r.lamps.length >= 2) {
        const add = Math.max(0, Math.min(T.retrigger, T.maxSpins - n - left));
        left += add;
        ev.push({ type: 'addSpins', cells: r.lamps, add, left });
      }
    }
    if (capped) { ctx.total = WINCAP; ctx.capped = true; ev.push({ type: 'wincap', win: WINCAP }); }
    else if (kind === 'repo' && ctx.total < T.floor) {
      ev.push({ type: 'topUp', kind: 'repo', from: ctx.total, to: T.floor, add: T.floor - ctx.total });
      ctx.total = T.floor;
    }
    ev.push({ type: 'fsEnd', kind, spins: n, win: ctx.total - start, level });
  }

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const L = katmanOf(mode, id), rnd = prng(seedOf(mode, id)), ev = [];
    const ctx = { total: 0, capped: false };
    if (mode === 'finalnotice') {
      const N = T.notice, reels = pickFrom(rnd, [1, 2, 3, 4, 5], N.reels);
      ev.push({ type: 'notice', level: N.level, reels });
      const r = playSpin(rnd, ev, { phase: 'notice', level: N.level, lampCols: [], forceStamp: reels, gameType: 'basegame' }, ctx);
      if (r.capped) { ctx.total = WINCAP; ev.push({ type: 'wincap', win: WINCAP }); }
      else {
        ctx.total = r.win;
        if (ctx.total < N.floor) { ev.push({ type: 'topUp', kind: 'notice', from: ctx.total, to: N.floor, add: N.floor - ctx.total }); ctx.total = N.floor; }
      }
      ev.push({ type: 'finalWin', win: ctx.total });
      return { id, payoutMultiplier: ctx.total, events: ev };
    }
    const key = mode === 'latenotice' ? 'ante' : 'base';
    const nLamps = drawCount(rnd, 'lamps', key, L.lo, L.hi);
    const r = playSpin(rnd, ev, { phase: 'base', level: 0, lampCols: mode === 'mysterylot' ? pickColsMystery(rnd, nLamps) : pickCols(rnd, nLamps), gameType: 'basegame', mystery: mode === 'mysterylot' }, ctx);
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
    T, COLS, ROWS, REG, WILD, BONUS, TAG, MODES, KIND_LABEL, WINCAP, KATMAN_BOYU, katmanlar, katmanOf, evaluate, playRound, kindFor, _reset,
    SYMBOLS: REG.concat([WILD, BONUS, TAG]),
  };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
