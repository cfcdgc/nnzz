/* BunsGame game 14 engine: Peacock Limelight — the ONE source of the rules (Node for math/run.js, browser as local stand-in RGS).
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the bet (1150 = 11.5x). Event list: math/OLAYLAR.md.

   The game: the stage of a 1920s cabaret, 6 columns x 5 rows (cell = c * 5 + r, r = 0 is the top row), 25 fixed lines.
   A line pays 3, 4, 5 or 6 of the same symbol from the leftmost column. WILD stands for every symbol; a line of wilds alone
   (3+ from the left) pays as the Microphone. Every wild carries a multiplier (x1, x2, ...); a line win is its pay times the
   PRODUCT of the multipliers of the wilds in it. BONUS spotlights (scatter) never take part in a line, one per column at most.

   FAN SPREAD (the extra feature, the showgirl steps in; base and Front Row): after the stage lands, on some spins the peacock
   showgirl fans her tail and throws 3 to 8 of her feathers into the board: every cell a feather hits (never a spotlight,
   never a wild) becomes a WILD feather worth x1 or x2 (in the bonuses 1-3 feathers, and a rare golden feather is x5 or more,
   see T.feather). How many and where come from their own tables and never look at the symbols. The lines are paid after the
   feathers land.

   Bonuses (BONUS spotlights on the opening board):
   3 = Fan Dance (10 free spins): every wild — a landed one or a feather — STAYS in its cell, with its multiplier, until the
       bonus ends. Feathers fly in on some spins.
   4 = Grand Revue (10 free spins): a Fan Spread on every spin (1-3 feathers), and the LIMELIGHT multiplier (starts at x1)
       grows by the multiplier of every feather that lands (+1 for an x1 feather, +5 for a golden x5); it multiplies every win
       of the bonus and never goes down.
   5+ = Full Plumage (hidden, never for sale; 10 free spins): the tail opens in full — a curtain-up prize (150x, T.plumePrize)
       is paid at once and one x1 feather that stays lands in every column; the Limelight starts at x1; every new feather
       stays AND raises the Limelight by its multiplier.
       Full Plumage always pays at least the Mystery Curtain price: a shortfall is made up at the end and shown (`floor`).
   2 or more spotlights in a free spin give +3 spins (30 spins at most).
   Final Bow (a one-spin buy): the showgirl takes her bow and her tail sweeps columns 2 and 3 into full WILD feather columns,
   each with its own multiplier (column 2: x2 .. x10, never x1; column 3: x1 .. x25), and 2 more feathers (x1 or x2) land on
   columns 4-6. Every line therefore pays at least
   3 of the symbol in column 1: every buy pays at least 20% of its price by construction.
   Mystery Curtain is one spin that always shows 3, 4 or 5 spotlights (shares in T.mystery.p, never empty); two of them always
   land on columns 1 and 2 (seen at once), the rest on columns 3-6, and the bonus of that count follows.
   The round ends when it reaches the max win (5,000x). Every round is a natural round: nothing is scripted.           */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 500000,                               // 5,000x (studio rule for BunsGame)
    // symbols: T J Q K A (low: 10 J Q K A marquee letters) · C champagne coupe · G opera glove · N rhinestone necklace ·
    // M gold microphone (high, M the best)
    weight: { T: 150, J: 145, Q: 135, K: 125, A: 115, C: 70, G: 60, N: 50, M: 42 },
    wildW: { base: 28, free: 7 },                // a landed WILD (x1) on columns 2-6, weight next to the symbols above
    // line pay in 1/100 of the bet for 3 / 4 / 5 / 6 in a line
    pay: {
      T: [35, 85, 205, 495], J: [35, 85, 205, 495], Q: [40, 95, 245, 610], K: [40, 110, 280, 695], A: [50, 125, 305, 775],
      C: [85, 205, 495, 1235], G: [110, 280, 695, 1650], N: [140, 345, 825, 2210], M: [165, 410, 1110, 2760],
    },
    // Fan Spread: how many feathers a spin gets (index = count) by phase
    fan: {
      base:   [9050, 0, 0, 420, 250, 140, 80, 40, 20],
      dance:  [7000, 2200, 600, 200],
      revue:  [0, 4000, 4000, 2000],
      plume:  [7500, 2200, 300, 0],
    },
    // a feather's multiplier by phase (the rare golden feathers: x5, x10); in Grand Revue and Full Plumage a feather also adds its
    // multiplier to the Limelight
    feather: {
      base:  { v: [1, 2], w: [72, 28] },
      dance: { v: [1, 2, 5, 10, 25], w: [9790, 160, 36, 10, 4] },
      revue: { v: [1, 2, 5], w: [9600, 300, 100] },
      plume: { v: [1, 2, 5], w: [9000, 800, 200] },
    },
    // Final Bow: the multiplier of each of the two wild columns, and the 2 extra feathers
    // column 2 never shows x1, so every buy pays at least 25 lines x the smallest 3-of-a-kind x2
    bowCols: [1, 2], bowMult: [{ v: [2, 3, 5, 10], w: [9300, 500, 150, 50] }, { v: [1, 2, 3, 5, 10, 25], w: [9600, 250, 100, 40, 10, 3] }],
    bowExtra: 2, bowFeather: { v: [1, 2], w: [80, 20] },
    limeStart: { revue: 1, plume: 1 },            // the Limelight multiplier when the bonus opens
    plumeStart: 1,                                // Full Plumage: sticky feathers per column when it opens
    plumePrize: 15000,                            // ... and the curtain-up prize: 150x paid when it opens
    // how often 0..6 columns show a BONUS spotlight
    scat: {
      base: [640000, 300000, 52000, 4300, 500, 10, 0.4],
      ante: [560000, 345000, 65222, 26300, 3330, 140, 8],
      fs:   [8300, 1500, 190, 10, 0, 0, 0],
    },
    need: [3, 4, 5],
    spins: { dance: 10, revue: 10, plume: 10 }, retrig: 2, add: 3, maxSpins: 30,
    mystery: { p: [0.60, 0.32, 0.08] },           // Mystery Curtain: share of Fan Dance / Grand Revue / Full Plumage (never empty)
    cost: { base: 1, ante: 2, bow: 66, dance: 28, revue: 121, mystery: 116 },
  };
  T.floor = T.cost.mystery * 100;                 // Full Plumage pays at least the Mystery Curtain price

  // ---------------- configuration ----------------
  const COLS = 6, ROWS = 5, CELLS = COLS * ROWS;
  const REG = ['T', 'J', 'Q', 'K', 'A', 'C', 'G', 'N', 'M'];
  const WILD = 9, SCAT = 10, EMPTY = -1;
  const CH = REG.join('') + 'WS';                 // board string: one char a cell, column by column (cell = c * 5 + r)
  const TOP = REG.indexOf('M');                   // a line of wilds alone pays as the Microphone
  const LINES = [
    [1, 1, 1, 1, 1, 1], [0, 0, 0, 0, 0, 0], [2, 2, 2, 2, 2, 2], [3, 3, 3, 3, 3, 3], [4, 4, 4, 4, 4, 4],
    [0, 1, 2, 2, 1, 0], [4, 3, 2, 2, 3, 4], [1, 2, 3, 3, 2, 1], [3, 2, 1, 1, 2, 3], [0, 0, 1, 1, 0, 0],
    [4, 4, 3, 3, 4, 4], [1, 0, 0, 0, 0, 1], [3, 4, 4, 4, 4, 3], [2, 1, 0, 0, 1, 2], [2, 3, 4, 4, 3, 2],
    [0, 1, 0, 1, 0, 1], [4, 3, 4, 3, 4, 3], [1, 2, 1, 2, 1, 2], [3, 2, 3, 2, 3, 2], [2, 1, 2, 1, 2, 1],
    [2, 3, 2, 3, 2, 3], [1, 1, 0, 0, 1, 1], [3, 3, 4, 4, 3, 3], [0, 1, 1, 1, 1, 0], [4, 3, 3, 3, 3, 4],
  ];
  const MODES = {
    base:    { cost: T.cost.base,    label: 'Base game' },
    ante:    { cost: T.cost.ante,    label: 'Front Row' },
    bow:     { cost: T.cost.bow,     label: 'Final Bow' },
    dance:   { cost: T.cost.dance,   label: 'Fan Dance' },
    revue:   { cost: T.cost.revue,   label: 'Grand Revue' },
    mystery: { cost: T.cost.mystery, label: 'Mystery Curtain' },
  };
  const BONUS_NAME = { dance: 'Fan Dance', revue: 'Grand Revue', plume: 'Full Plumage' };
  const MODE_SALT = { base: 1401, ante: 1409, bow: 1423, dance: 1427, revue: 1429, mystery: 1433 };   // own salts: no round repeats another game's
  const KINDS = ['none', 'dance', 'revue', 'plume'];
  const kindFor = n => (n >= T.need[2] ? 'plume' : n >= T.need[1] ? 'revue' : n >= T.need[0] ? 'dance' : 'none');
  const STEP = 10000000;
  const STRATA = {
    spin: [{ from: 1, key: 'none' }, { from: STEP, key: 'dance' }, { from: 2 * STEP, key: 'revue' }, { from: 3 * STEP, key: 'plume' }],
    mystery: [{ from: 1, key: 'dance' }, { from: STEP, key: 'revue' }, { from: 2 * STEP, key: 'plume' }],
    buy: [{ from: 1, key: 'buy' }],
  };
  const isSpin = mode => mode === 'base' || mode === 'ante';
  const strataFor = mode => (mode === 'mystery' ? STRATA.mystery : isSpin(mode) ? STRATA.spin : STRATA.buy);
  function stratumOf(mode, id) { const S = strataFor(mode); let k = 0; for (let i = 0; i < S.length; i++) if (id >= S[i].from) k = i; return k; }

  let TAB = {};
  const _reset = () => { TAB = {}; T.floor = T.cost.mystery * 100; for (const m in MODES) MODES[m].cost = T.cost[m]; };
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
  function cumTab(id, w) {
    if (TAB[id]) return TAB[id];
    let tot = 0; const cum = []; for (const x of w) { tot += x; cum.push(tot); }
    return (TAB[id] = { cum, tot });
  }
  // a cell of column 1 never shows a landed wild; columns 2-6 do
  const symTab = (first, free) => cumTab('sym:' + first + free, REG.map(s => T.weight[s]).concat(first ? [] : [T.wildW[free ? 'free' : 'base']]));
  const fanTab = key => cumTab('f:' + key, T.fan[key]);
  const featherSpec = key => (key === 'bowF' ? T.bowFeather : T.feather[key]);
  const featherTab = key => cumTab('m:' + key, featherSpec(key).w);
  const featherMult = (rng, key) => featherSpec(key).v[pick(rng, featherTab(key))];
  const bowTab = k => cumTab('bow' + k, T.bowMult[k].w);
  const payTab = () => TAB.pay || (TAB.pay = REG.map(s => T.pay[s]));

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
  function pick(rng, M) {
    const x = rng() * M.tot, cum = M.cum, n = cum.length;
    for (let i = 0; i < n; i++) if (x < cum[i]) return i;
    return n - 1;
  }
  function drawScat(rng, key, lo, hi) {
    if (lo === hi) return lo;
    const p = scatTable(key); let tot = 0;
    for (let n = lo; n <= hi; n++) tot += p[n];
    let x = rng() * tot, last = lo;
    for (let n = lo; n <= hi; n++) { if (p[n] > 0) { last = n; x -= p[n]; if (x < 0) return n; } }
    return last;
  }
  function pickSome(rng, from, k) {
    const a = from.slice();
    k = Math.min(k, a.length);
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a.slice(0, k).sort((x, y) => x - y);
  }
  const ALL_COLS = [0, 1, 2, 3, 4, 5], MYSTERY_REST = [2, 3, 4, 5];
  const boardStr = b => { let s = ''; for (let i = 0; i < CELLS; i++) s += CH[b[i]]; return s; };
  const cellCR = i => [(i / ROWS) | 0, i % ROWS];

  // the line wins of a board: [{ line, sym, n, pay, wild, mult, win }] (cells: LINES[line][0..n-1], one per column from the left).
  // wm[i] is the multiplier of the wild in cell i; lime multiplies every win (Grand Revue, Full Plumage)
  function evalLines(b, wm, lime) {
    const out = [], PAY = payTab();
    for (let li = 0; li < LINES.length; li++) {
      const L = LINES[li];
      let k0 = 0; while (k0 < COLS && b[k0 * ROWS + L[k0]] === WILD) k0++;
      let best = null;
      if (k0 < COLS) {
        const s = b[k0 * ROWS + L[k0]];
        if (s < WILD) {
          let n = k0 + 1; while (n < COLS && (b[n * ROWS + L[n]] === s || b[n * ROWS + L[n]] === WILD)) n++;
          if (n >= 3) best = line(li, s, n, PAY, b, wm, lime);
        }
      }
      if (k0 >= 3) { const w = line(li, TOP, k0, PAY, b, wm, lime); if (!best || w.win > best.win) best = w; }
      if (best) out.push(best);
    }
    return out;
  }
  function line(li, s, n, PAY, b, wm, lime) {
    const L = LINES[li]; let wild = 1;
    for (let c = 0; c < n; c++) { const i = c * ROWS + L[c]; if (b[i] === WILD) wild *= wm[i]; }
    const pay = PAY[s][n - 3], mult = wild * lime;
    return { line: li, sym: REG[s], n, pay, wild, mult, win: pay * mult };
  }
  const lineCells = w => { const L = LINES[w.line], out = []; for (let c = 0; c < w.n; c++) out.push([c, L[c]]); return out; };

  // ---------------- one spin ----------------
  // S: { phase ('base' | 'ante' | 'bow' | 'dance' | 'revue' | 'plume'), cols (columns with a spotlight), open (the opening spin), before }
  // ctx.held[i] > 0: a wild that stays, with that multiplier (Fan Dance, Full Plumage); ctx.lime: the Limelight (Grand Revue, Full Plumage)
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, b = ctx.b, wm = ctx.wm, ph = S.phase, held = ctx.held;
    const free = ph === 'dance' || ph === 'revue' || ph === 'plume';
    b.fill(EMPTY); wm.fill(0);
    const bonus = [];
    for (const c of S.cols) {
      const open = []; for (let r = 0; r < ROWS; r++) if (!held[c * ROWS + r]) open.push(r);
      if (!open.length) continue;
      const r = open[Math.floor(rng() * open.length)];
      b[c * ROWS + r] = SCAT; bonus.push([c, r]);
    }
    const kept = [];
    for (let i = 0; i < CELLS; i++) {
      if (held[i]) { b[i] = WILD; wm[i] = held[i]; kept.push(cellCR(i).concat(held[i])); continue; }
      if (b[i] === EMPTY) { b[i] = pick(rng, symTab(i < ROWS, free)); if (b[i] === WILD) wm[i] = 1; }
    }
    const rev = { type: 'reveal', gameType: S.open ? 'basegame' : 'freegame', board: boardStr(b), bonus, scatters: bonus.length };
    if (S.open) {
      // the columns after the second spotlight slow down: only what is on screen decides it
      const ant = []; let seen = 0;
      for (let c = 0; c < COLS; c++) { ant.push(seen >= 2 ? 1 : 0); if (bonus.some(x => x[0] === c)) seen++; }
      rev.anticipation = ant;
    }
    if (kept.length) rev.held = kept;
    ev.push(rev);
    // a wild that lands in Fan Dance or Full Plumage stays
    if (ph === 'dance' || ph === 'plume') for (let i = 0; i < CELLS; i++) if (b[i] === WILD && !held[i]) held[i] = wm[i];
    if (ph === 'bow') {
      // Final Bow: columns 2 and 3 become wild columns, each with its own multiplier; 2 more feathers on columns 4-6
      const cols = T.bowCols.map((c, k) => [c, T.bowMult[k].v[pick(rng, bowTab(k))]]);
      for (const [c, m] of cols) for (let r = 0; r < ROWS; r++) { b[c * ROWS + r] = WILD; wm[c * ROWS + r] = m; }
      const open = []; for (let i = 3 * ROWS; i < CELLS; i++) if (b[i] < WILD) open.push(i);
      const fe = pickSome(rng, open, T.bowExtra).map(i => { const m = featherMult(rng, 'bowF'); b[i] = WILD; wm[i] = m; return cellCR(i).concat(m); });
      ev.push({ type: 'bow', cols, feathers: fe });
    } else {
      // Fan Spread: how many feathers and where; it never looks at the symbols
      const k = pick(rng, fanTab(ph === 'ante' ? 'base' : ph));
      if (k > 0) {
        const open = []; for (let i = 0; i < CELLS; i++) if (b[i] < WILD) open.push(i);
        const fresh = pickSome(rng, open, k).map(i => {
          const m = featherMult(rng, ph === 'ante' ? 'base' : ph);
          b[i] = WILD; wm[i] = m; if (ph === 'dance' || ph === 'plume') held[i] = m;
          return cellCR(i).concat(m);
        });
        const e = { type: 'fan', feathers: fresh };
        if (ph === 'revue' || ph === 'plume') { const from = ctx.lime; for (const f of fresh) ctx.lime += f[2]; e.limelight = { from, to: ctx.lime }; }
        ev.push(e);
      }
    }
    const lime = ph === 'revue' || ph === 'plume' ? ctx.lime : 1;
    const wins = evalLines(b, wm, lime);
    let pays = 0, win = 0;
    for (const w of wins) { pays += w.pay; win += w.win; }
    if (wins.length) { const e = { type: 'win', lines: wins, pays, win }; if (lime > 1) e.limelight = lime; ev.push(e); }
    return { win, capped: S.before + win >= T.wincap, bonus };
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, pos, total) {
    const rng = ctx.rng;
    ctx.held.fill(0); ctx.lime = T.limeStart[kind] || 1;
    const trig = { type: 'fsTrigger', kind, name: BONUS_NAME[kind], spins: T.spins[kind], bonus: pos };
    if (kind !== 'dance') trig.limelight = ctx.lime;
    if (kind === 'plume') {
      // the tail opens in full: one feather that stays in every column
      const fe = [];
      for (let c = 0; c < COLS; c++) { const rows = pickSome(rng, [0, 1, 2, 3, 4], T.plumeStart); for (const r of rows) { ctx.held[c * ROWS + r] = 1; fe.push([c, r, 1]); } }
      trig.feathers = fe;
      trig.prize = T.plumePrize;
    }
    ev.push(trig);
    let fsWin = kind === 'plume' ? T.plumePrize : 0, capped = false, left = T.spins[kind], n = 0;
    while (left > 0) {
      left--; n++;
      ev.push({ type: 'fsSpin', n, left });
      const open = ALL_COLS.filter(c => { for (let r = 0; r < ROWS; r++) if (!ctx.held[c * ROWS + r]) return true; return false; });
      const cols = pickSome(rng, open, drawScat(rng, 'fs', 0, COLS));
      const r = playSpin(ctx, ev, { phase: kind, cols, open: false, before: total.v + fsWin });
      if (r.capped) { capped = true; break; }
      fsWin += r.win;
      if (r.bonus.length >= T.retrig) {
        const add = Math.min(T.add, T.maxSpins - n - left);
        if (add > 0) { left += add; ev.push({ type: 'retrigger', add, left, bonus: r.bonus }); }
      }
    }
    if (capped) { fsWin = T.wincap - total.v; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    else if (kind === 'plume' && fsWin < T.floor) {
      // Full Plumage never pays less than its floor; the top-up is shown, never hidden in a line
      const to = Math.min(T.floor, T.wincap - total.v);
      ev.push({ type: 'floor', from: fsWin, to });
      fsWin = to;
    }
    ev.push({ type: 'fsEnd', kind, spins: n, win: fsWin });
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  function playRound(mode, id) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    const rng = mulberry32(seedFor(mode, id));
    const ctx = { rng, b: new Int8Array(CELLS), wm: new Int32Array(CELLS), held: new Int32Array(CELLS), lime: 1 };
    const ev = [], total = { v: 0, capped: false };
    const st = stratumOf(mode, id);
    let cols = [];
    if (isSpin(mode)) {
      const k = KINDS.indexOf(STRATA.spin[st].key);
      const lo = k === 0 ? 0 : T.need[k - 1], hi = k === 0 ? T.need[0] - 1 : k === 3 ? COLS : lo;
      cols = pickSome(rng, ALL_COLS, drawScat(rng, mode, lo, hi));
    } else if (mode === 'mystery') {
      cols = [0, 1].concat(pickSome(rng, MYSTERY_REST, T.need[st] - 2));   // columns 1 and 2 always, the rest on columns 3-6
    } else if (mode === 'dance' || mode === 'revue') {
      cols = pickSome(rng, ALL_COLS, mode === 'revue' ? T.need[1] : T.need[0]);
    }
    const r = playSpin(ctx, ev, { phase: isSpin(mode) ? mode : mode === 'bow' ? 'bow' : 'base', cols, open: true, before: 0 });
    if (r.capped) { total.v = T.wincap; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    else {
      total.v = r.win;
      if (r.bonus.length >= T.need[0]) playFree(ctx, ev, kindFor(r.bonus.length), r.bonus, total);
    }
    const pm = Math.min(T.wincap, total.v);
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  const API = {
    T, playRound, evalLines, lineCells, LINES, MODES, REG, CH, COLS, ROWS, CELLS, KINDS, BONUS_NAME, kindFor, PAYTABLE: T.pay,
    STRATA, strataFor, stratumOf, strataShares, classShares, scatTable, isSpin, _reset, SYMBOLS: REG.concat(['W', 'S']),
    get WINCAP() { return T.wincap; },
  };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
