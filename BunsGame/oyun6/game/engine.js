/* BunsGame game 6 engine: Eye Owe You — one deterministic source of truth for the rules.
   Node (math/run.js) simulates every round and writes the Stake Engine files; the browser rebuilds a book from (mode, id).
   Book = { id, payoutMultiplier, events } — payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   The game: 5 reels x 4 rows, 40 fixed lines, left to right, 3 or more of a kind from reel 1. WILD (reels 2-5) stands in
   for every paying symbol. Every line pay is a share of the total bet.
   THE APPRAISAL (every spin, every mode): before the reels stop the pawnbroker's loupe picks one cell on reels 1-3 (12 cells,
   each as likely as the others) and a price tag shows a value, x2 ... x500. Cell and value come from their own tables and never
   look at the board. A winning line whose winning cells include the loupe cell is paid x the value; other lines pay x1.

   BONUS tickets (scatter) land at most one per reel:
   3 = I.O.U. Spins (10 free spins): a spin with no win through the loupe writes its value into the debt ledger. The next
       spin that wins through the loupe pays those lines x (its own value + the ledger) and the ledger is cleared. Debt still
       in the ledger when the bonus ends is not paid.
   4 = Tag Sale (10 free spins): every spin the loupe sticks its value on its cell as a price tag that stays for the whole
       bonus (the bonus opens with 3 tags; tags on the same cell add up). A winning line is paid x the SUM of the tags on its
       winning cells (x1 with no tag).
   5 = Paid in Full (hidden, never for sale; 10 free spins): the loupe is 2x2. Every value is added to a ledger that starts
       at x5 and is never cleared; every line through the loupe is paid x the whole ledger.
   3 or more tickets in a free spin give +4 spins (30 spins at most). Final Offer is a bet of its own: ONE spin, reels 2 and 3
   are full WILD and the loupe covers reels 1-3, so all 40 lines win and all of them are multiplied (x5 ... x500).
   The round ends when it reaches the max win. Every round is a natural round.                                    */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 500000,                               // max win in 1/100 bet: 5,000x (studio rule for BunsGame)
    // symbol weights (every cell is drawn on its own); WILD by reel, never on reel 1
    weight: {
      base: { L1: 190, L2: 165, L3: 140, L4: 115, L5: 95, H4: 52, H3: 42, H2: 32, H1: 24, W: [0, 140, 140, 70, 70] },
      fs:   { L1: 190, L2: 165, L3: 140, L4: 115, L5: 95, H4: 52, H3: 42, H2: 32, H1: 24, W: [0, 330, 330, 160, 160] },
      paid: { L1: 190, L2: 165, L3: 140, L4: 115, L5: 95, H4: 70, H3: 60, H2: 50, H1: 40, W: [0, 420, 420, 300, 300] },
    },
    // line pay in 1/100 bet for 3 / 4 / 5 of a kind
    pay: {
      L1: [8, 15, 40], L2: [8, 15, 40], L3: [10, 20, 50], L4: [12, 25, 60], L5: [15, 30, 80],
      H4: [25, 50, 120], H3: [30, 60, 160], H2: [40, 80, 250], H1: [60, 120, 500],
    },
    // the appraisal: values and how often each phase shows them
    values: [2, 3, 5, 10, 25, 50, 100, 250, 500],
    valueW: {
      base:  [6800, 1700, 850, 420, 140, 50, 25, 11, 4],
      offer: [0, 0, 4720, 3500, 1295, 350, 98, 28, 9],
      iou:   [1800, 3200, 2700, 1600, 480, 150, 50, 12, 4],
      tag:   [2300, 3300, 2600, 1300, 380, 100, 30, 8, 2],
      paid:  [3200, 3000, 2000, 1200, 400, 80, 30, 20, 130],
    },
    lensReels: 3,                                 // the loupe lands on reels 1..lensReels
    // how often 0..5 reels show a BONUS ticket
    scat: {
      base: [1000000, 330000, 45000, 4440, 230, 10.6],
      ante: [1000000, 420000, 110000, 32000, 1615, 74],
      fs:   [4000, 1500, 240, 20, 1, 0],
    },
    need: [3, 4, 5],
    fs: {
      iou:  { spins: 10, add: 4 },
      tag:  { spins: 10, add: 4, tags: 3 },
      paid: { spins: 10, add: 4, start: 5 },
    },
    maxSpins: 30,
    offerWild: [1, 2],                            // Final Offer: these reels are full WILD (0-based)
    mystery: { p: [0.48, 0.34, 0.18] },           // Mystery Ticket: share of I.O.U. Spins / Tag Sale / Paid in Full (never empty)
    cost: { base: 1, ante: 2, offer: 100, iou: 50, tag: 150, mystery: 200 },
  };

  // ---------------- configuration ----------------
  const COLS = 5, ROWS = 4, CELLS = COLS * ROWS;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];
  const CH = '123456789';                         // board string: 1-9 regular (in REG order), W wild, S scatter
  const WILD = 9, SCAT = 10, EMPTY = -1;
  // 40 lines: the row on each reel. Every step moves one row at most; every cell carries exactly 10 lines.
  const LINES = [
    '00000', '11111', '22222', '33333', '01210', '32123', '12321', '21012', '00100', '33233',
    '11011', '22322', '01110', '32223', '10001', '23332', '10101', '23232', '10000', '23333',
    '10010', '23323', '11210', '22123', '21100', '12233', '21233', '12100', '00001', '33332',
    '00011', '33322', '00112', '33221', '00121', '33212', '01000', '32333', '01001', '32332',
  ].map(s => s.split('').map(Number));
  const NL = LINES.length;
  const LINE_CELLS = LINES.map(l => l.map((r, c) => c * ROWS + r));
  const MODES = {
    base:    { cost: T.cost.base,    label: 'Base game' },
    ante:    { cost: T.cost.ante,    label: 'Extra Tickets' },
    offer:   { cost: T.cost.offer,   label: 'Final Offer' },
    iou:     { cost: T.cost.iou,     label: 'I.O.U. Spins' },
    tag:     { cost: T.cost.tag,     label: 'Tag Sale' },
    mystery: { cost: T.cost.mystery, label: 'Mystery Ticket' },
  };
  const MODE_SALT = { base: 601, ante: 607, offer: 613, iou: 617, tag: 619, mystery: 631 };   // own salts: no round repeats an earlier game's
  const KINDS = ['none', 'iou', 'tag', 'paid'];
  const kindFor = n => (n >= T.need[2] ? 'paid' : n >= T.need[1] ? 'tag' : n >= T.need[0] ? 'iou' : 'none');
  const STEP = 10000000;
  const STRATA = {
    spin: [{ from: 1, key: 'none' }, { from: STEP, key: 'iou' }, { from: 2 * STEP, key: 'tag' }, { from: 3 * STEP, key: 'paid' }],
    mystery: [{ from: 1, key: 'iou' }, { from: STEP, key: 'tag' }, { from: 2 * STEP, key: 'paid' }],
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
  const weightKey = phase => (phase === 'paid' ? 'paid' : phase === 'iou' || phase === 'tag' ? 'fs' : 'base');
  // per reel: cumulative weights over the 9 regular symbols and the wild
  function poolFor(phase) {
    const id = 'p:' + phase; if (TAB[id]) return TAB[id];
    const W = T.weight[weightKey(phase)];
    const reels = [];
    for (let c = 0; c < COLS; c++) {
      const syms = [], cum = []; let tot = 0;
      for (let i = 0; i < REG.length; i++) { tot += W[REG[i]]; syms.push(i); cum.push(tot); }
      if (W.W[c] > 0) { tot += W.W[c]; syms.push(WILD); cum.push(tot); }
      reels.push({ syms, cum, tot, n: syms.length });
    }
    return (TAB[id] = reels);
  }
  function valueTab(phase) {
    const id = 'v:' + phase; if (TAB[id]) return TAB[id];
    const w = T.valueW[phase]; let tot = 0; const cum = []; for (const x of w) { tot += x; cum.push(tot); }
    return (TAB[id] = { cum, tot });
  }
  function payTab() {
    if (TAB.pay) return TAB.pay;
    return (TAB.pay = REG.map(s => T.pay[s]));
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
  function pickSym(rng, R) {
    const x = rng() * R.tot, cum = R.cum, n = R.n;
    for (let i = 0; i < n; i++) if (x < cum[i]) return R.syms[i];
    return R.syms[n - 1];
  }
  function pickValue(rng, phase) {
    const M = valueTab(phase), x = rng() * M.tot;
    let i = 0; while (i < M.cum.length - 1 && x >= M.cum[i]) i++;
    return T.values[i];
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
  const ALL_COLS = [0, 1, 2, 3, 4];
  const boardStr = b => { let s = ''; for (let i = 0; i < CELLS; i++) s += b[i] === SCAT ? 'S' : b[i] === WILD ? 'W' : CH[b[i]]; return s; };

  // ---------------- one spin ----------------
  // S: { phase ('base' | 'offer' | 'iou' | 'tag' | 'paid'), cols (reels with a ticket), st (bonus state), before }
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, b = ctx.b, lens = ctx.lens, ph = S.phase, st = S.st, R = poolFor(ph), PAY = payTab();
    // the appraisal is drawn first, from its own tables: the cell, then the value
    let lc = 0, lr = 0, lw = 1, lh = 1;
    if (ph === 'offer') { lw = T.lensReels; lh = ROWS; }
    else if (ph === 'paid') { lc = Math.floor(rng() * (T.lensReels - 1)); lr = Math.floor(rng() * (ROWS - 1)); lw = 2; lh = 2; }
    else { lc = Math.floor(rng() * T.lensReels); lr = Math.floor(rng() * ROWS); }
    const value = pickValue(rng, ph);
    lens.fill(0);
    for (let c = lc; c < lc + lw; c++) for (let r = lr; r < lr + lh; r++) lens[c * ROWS + r] = 1;
    const rev = { type: 'reveal', board: '', lens: [lc, lr, lw, lh], value, scatters: S.cols.length };
    if (ph === 'iou') rev.ledger = st.ledger;                                   // the debt this spin could collect
    else if (ph === 'tag') { st.tags[lc * ROWS + lr] += value; rev.tag = st.tags[lc * ROWS + lr]; }
    else if (ph === 'paid') { st.ledger += value; rev.ledger = st.ledger; }
    // the board
    b.fill(EMPTY);
    const scat = [];
    for (const c of S.cols) { const r = Math.floor(rng() * ROWS); b[c * ROWS + r] = SCAT; scat.push([c, r]); }
    if (ph === 'offer') for (const c of T.offerWild) for (let r = 0; r < ROWS; r++) b[c * ROWS + r] = WILD;
    for (let i = 0; i < CELLS; i++) if (b[i] === EMPTY) b[i] = pickSym(rng, R[(i / ROWS) | 0]);
    rev.board = boardStr(b);
    ev.push(rev);
    // the lines
    const lines = [];
    let pays = 0, win = 0, through = false;
    const mLens = ph === 'iou' ? value + st.ledger : ph === 'paid' ? st.ledger : value;
    for (let i = 0; i < NL; i++) {
      const L = LINE_CELLS[i], s = b[L[0]];
      if (s >= WILD) continue;                                                  // a ticket on reel 1 (a wild never lands there)
      let n = 1;
      while (n < COLS) { const t = b[L[n]]; if (t !== s && t !== WILD) break; n++; }
      if (n < 3) continue;
      const pay = PAY[s][n - 3];
      let m = 1;
      if (ph === 'tag') { let sum = 0; for (let k = 0; k < n; k++) sum += st.tags[L[k]]; if (sum > 0) m = sum; }
      else { for (let k = 0; k < n; k++) if (lens[L[k]]) { m = mLens; through = true; break; } }
      lines.push({ line: i, sym: REG[s], count: n, pay, mult: m });
      pays += pay; win += pay * m;
    }
    if (lines.length) ev.push({ type: 'win', lines, pays, win });
    if (ph === 'iou') {
      if (through) { ev.push({ type: 'ledger', paid: mLens, total: 0 }); st.ledger = 0; }
      else { st.ledger += value; ev.push({ type: 'ledger', add: value, total: st.ledger }); }
    }
    return { win, pays, through, capped: S.before + win >= T.wincap, scat, value };
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, pos, total) {
    const K = T.fs[kind], rng = ctx.rng;
    const st = { ledger: 0, tags: null };
    const trig = { type: 'fsTrigger', kind, spins: K.spins, pos };
    if (kind === 'paid') { st.ledger = K.start; trig.ledger = K.start; }
    if (kind === 'tag') {
      st.tags = ctx.tags; st.tags.fill(0);
      const n = T.lensReels * ROWS, cells = []; for (let i = 0; i < n; i++) cells.push(i);
      trig.tags = [];
      for (let i = 0; i < K.tags; i++) {
        const j = i + Math.floor(rng() * (n - i)), x = cells[i]; cells[i] = cells[j]; cells[j] = x;
        const v = pickValue(rng, 'tag');
        st.tags[cells[i]] = v; trig.tags.push([(cells[i] / ROWS) | 0, cells[i] % ROWS, v]);
      }
    }
    ev.push(trig);
    let fsWin = 0, capped = false, left = K.spins, n = 0;
    while (left > 0) {
      left--; n++;
      ev.push({ type: 'fsSpin', left });
      const cols = pickCols(rng, ALL_COLS, drawScat(rng, 'fs', 0, COLS));
      const r = playSpin(ctx, ev, { phase: kind, cols, st, before: total.v + fsWin });
      if (r.capped) { capped = true; break; }
      fsWin += r.win;
      if (r.scat.length >= T.need[0]) {
        const add = Math.min(K.add, T.maxSpins - n - left);
        if (add > 0) { left += add; ev.push({ type: 'retrigger', add, pos: r.scat, left }); }
      }
    }
    if (capped) { fsWin = T.wincap - total.v; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    const end = { type: 'fsEnd', win: fsWin };
    if (kind === 'iou') end.unpaid = st.ledger;                                 // debt left in the ledger: shown, not paid
    if (kind === 'paid') end.ledger = st.ledger;
    ev.push(end);
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  function playRound(mode, id) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    const rng = mulberry32(seedFor(mode, id));
    const ctx = { rng, b: new Int8Array(CELLS), lens: new Uint8Array(CELLS), tags: new Int32Array(CELLS) };
    const ev = [], total = { v: 0, capped: false };
    const st = stratumOf(mode, id);
    if (mode === 'offer') {
      const r = playSpin(ctx, ev, { phase: 'offer', cols: [], st: null, before: 0 });
      const pay = r.capped ? T.wincap : r.win;
      if (r.capped) ev.push({ type: 'wincap', win: T.wincap });
      ev.push({ type: 'finalWin', win: pay });
      return { id, payoutMultiplier: pay, events: ev };
    }
    let cols;
    if (isSpin(mode)) {
      const k = KINDS.indexOf(STRATA.spin[st].key);
      const lo = k === 0 ? 0 : T.need[k - 1], hi = k === 0 ? T.need[0] - 1 : lo;
      cols = pickCols(rng, ALL_COLS, drawScat(rng, mode, lo, hi));
    } else if (mode === 'mystery') {
      cols = [0, 1].concat(pickCols(rng, [2, 3, 4], st + 1));
    } else {
      cols = pickCols(rng, ALL_COLS, mode === 'tag' ? T.need[1] : T.need[0]);
    }
    const r = playSpin(ctx, ev, { phase: 'base', cols, st: null, before: 0 });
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
    T, playRound, MODES, REG, CH, LINES, COLS, ROWS, CELLS, KINDS, kindFor, PAYTABLE: T.pay, VALUES: T.values,
    STRATA, strataFor, stratumOf, strataShares, classShares, scatTable, isSpin, _reset,
    get WINCAP() { return T.wincap; },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.EyeOweEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
