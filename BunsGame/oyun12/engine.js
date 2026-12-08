/* BunsGame game 12 engine: Chameleon Showcase — the ONE source of the rules (Node for math/run.js, browser as local stand-in RGS).
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the bet (1150 = 11.5x). Event list: math/OLAYLAR.md.

   The game: a jeweller's display case of 7 columns x 5 rows (cell = c * 5 + r, r = 0 is the top row).
   A RUN is 3 or more of the same jewel next to each other in a ROW (3..7 long) or in a COLUMN (3..5 long). Every run pays
   on its own (one cell may be in a row run and in a column run). Runs are read from both directions at once: a run is a
   longest stretch of one jewel and wilds that holds at least one of that jewel; a stretch of wilds alone (3+) pays as Crown.
   WILD only comes from the chameleon's tongue: it stands for every jewel and every wild in a run doubles that run
   (two wilds x4, three x8). DIAMONDS and BONUS sirens never take part in a run.

   THE TONGUE (every spin, every mode; the signature event): after the case lands, the chameleon licks 0-3 cells and turns
   them into WILDs. How many and where (any cell without a siren, a diamond or a wild) come from their own tables and never
   look at the jewels.
   SMASH ROUND (hold and win; base, Inside Job and One Smash): 6 or more DIAMONDS on the opening board lock in place with the
   value printed on them, every other cell empties and 3 respins start. Every respin each empty cell may get a new diamond;
   any new diamond sets the respins back to 3. Every column that fills up rings the alarm one level higher and the alarm
   multiplies the value of every diamond (x1, x2, x3, x5, x10, x15, x25, x50 with 0..7 full columns). A full case (35
   diamonds) adds the Crown Jewel prize. The round pays (sum of the diamonds) x alarm.
   One Smash (a buy, one round): the case opens with exactly 10 diamonds and the alarm already one level up.

   BONUS sirens (scatter) land at most one per column:
   3 = Lights Out (10 free spins): every wild the tongue leaves STAYS in its cell until the bonus ends.
   4 = Crown Room (12 free spins): the ALARM bell multiplies every win of the bonus; every wild the tongue leaves rings it one
       step higher (x1, x2, x3, x4, x5, x6, x8, x10 ... x250) and it never goes down.
   5+ = Blue Heart (hidden, never for sale; 10 free spins): the Blue Heart diamond pays 100x when it opens; then both at
       once — 3 wilds that stay, the bell at x2, and every new wild stays and rings the bell.
       Blue Heart always pays at least the Mystery Case price: a shortfall would be made up at the end and shown.
   2 or more sirens in a free spin give +3 spins (25 spins at most). No diamonds land in free spins.
   Mystery Case is one spin that always shows 3, 4 or 5 sirens (shares in T.mystery.p, never empty); two of them always
   land on columns 1 and 2 (seen at once), the rest on columns 3-7, and the bonus of that count follows.
   The round ends when it reaches the max win (5,000x). Every round is a natural round: nothing is scripted.          */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 500000,                               // 5,000x (studio rule for BunsGame)
    // jewels: T J Q K A (low) · P pearl necklace · S emerald scarab · H ruby heart · C crown (high, C the best)
    weight: { T: 150, J: 140, Q: 130, K: 120, A: 110, P: 62, S: 54, H: 46, C: 38 },
    // run pay in 1/100 of the bet for 3 / 4 / 5 / 6 / 7 in a run (columns stop at 5)
    pay: {
      T: [45, 110, 265, 660, 1650], J: [45, 110, 265, 660, 1650], Q: [45, 130, 310, 770, 1980], K: [65, 155, 350, 880, 2200], A: [65, 155, 350, 880, 2200],
      P: [110, 265, 660, 1760, 4400], S: [130, 330, 880, 2200, 5500], H: [175, 440, 1100, 2640, 6600], C: [220, 550, 1320, 3300, 8800],
    },
    wildMult: 2,                                  // every wild in a run doubles it
    // the tongue: how many wilds a spin gets (0, 1, 2, 3) by phase
    tongue: {
      base:   [8700, 950, 300, 50],
      smash:  [10000, 0, 0, 0],                   // One Smash: no tongue
      lights: [8100, 1580, 290, 30],
      crown:  [6000, 2800, 1000, 200],
      blue:   [8000, 1700, 270, 30],
    },
    // diamonds: the chance a cell of the opening board shows a diamond (base / Inside Job); never in free spins
    dia: { base: 0.06, ante: 0.06 },
    smashNeed: 6, smashRespins: 3, buyDiamonds: 10,
    // the value printed on a diamond, in 1/100 of the bet
    values: [50, 100, 200, 300, 500, 1000, 2500, 5000, 10000, 25000, 50000],
    valueW: {
      base: [5000, 3000, 1200, 400, 200, 80, 20, 6, 2, 0.5, 0.15],
      buy:  [0, 5600, 2500, 900, 450, 200, 60, 20, 8, 2, 0.6],
    },
    respinP: { base: 0.02, buy: 0.022 },         // the chance an empty cell gets a diamond on a respin
    alarm: [1, 2, 3, 5, 10, 15, 25, 50],           // Smash Round: alarm multiplier by full columns (0..7)
    buyAlarm: 1,                                  // One Smash: the alarm starts one level up
    jewel: 100000,                                // Crown Jewel prize for a full case (1,000x, before the alarm)
    // free spins: the alarm bell ladder (Crown Room, Blue Heart); every new wild rings it one step higher
    bell: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250],
    bellStart: { crown: 0, blue: 1 }, blueWilds: 3,      // Blue Heart opens with 3 wilds that stay and the bell at x2
    bluePrize: 10000,                             // ... and the Blue Heart diamond itself: 100x paid when the bonus opens
    // how often 0..7 columns show a BONUS siren
    scat: {
      base: [640000, 300000, 52000, 5500, 330, 10, 0.3, 0],
      ante: [560000, 345000, 55500, 38500, 1000, 31, 1, 0],
      fs:   [8200, 1600, 190, 10, 0, 0, 0, 0],
    },
    need: [3, 4, 5],
    spins: { lights: 10, crown: 12, blue: 10 }, retrig: 2, add: 3, maxSpins: 25,
    mystery: { p: [0.57, 0.35, 0.08] },           // Mystery Case: share of Lights Out / Crown Room / Blue Heart (never empty)
    cost: { base: 1, ante: 2, onesmash: 70, lights: 29, crown: 93, mystery: 109 },
  };
  T.floor = T.cost.mystery * 100;                 // Blue Heart pays at least the Mystery Case price

  // ---------------- configuration ----------------
  const COLS = 7, ROWS = 5, CELLS = COLS * ROWS;
  const REG = ['T', 'J', 'Q', 'K', 'A', 'P', 'S', 'H', 'C'];
  const WILD = 9, SCAT = 10, DIA = 11, EMPTY = -1;
  const CH = REG.join('') + 'WBD';                // board string: one char a cell, column by column (cell = c * 5 + r)
  const TOP = REG.indexOf('C');                   // a run of wilds alone pays as Crown
  const MODES = {
    base:     { cost: T.cost.base,     label: 'Base game' },
    ante:     { cost: T.cost.ante,     label: 'Inside Job' },
    onesmash: { cost: T.cost.onesmash, label: 'One Smash' },
    lights:   { cost: T.cost.lights,   label: 'Lights Out' },
    crown:    { cost: T.cost.crown,    label: 'Crown Room' },
    mystery:  { cost: T.cost.mystery,  label: 'Mystery Case' },
  };
  const BONUS_NAME = { lights: 'Lights Out', crown: 'Crown Room', blue: 'Blue Heart' };
  const MODE_SALT = { base: 1201, ante: 1213, onesmash: 1217, lights: 1223, crown: 1229, mystery: 1231 };   // own salts: no round repeats another game's
  const KINDS = ['none', 'lights', 'crown', 'blue'];
  const kindFor = n => (n >= T.need[2] ? 'blue' : n >= T.need[1] ? 'crown' : n >= T.need[0] ? 'lights' : 'none');
  const STEP = 10000000;
  const STRATA = {
    spin: [{ from: 1, key: 'none' }, { from: STEP, key: 'lights' }, { from: 2 * STEP, key: 'crown' }, { from: 3 * STEP, key: 'blue' }],
    mystery: [{ from: 1, key: 'lights' }, { from: STEP, key: 'crown' }, { from: 2 * STEP, key: 'blue' }],
    buy: [{ from: 1, key: 'buy' }],
  };
  const isSpin = mode => mode === 'base' || mode === 'ante';
  const strataFor = mode => (mode === 'mystery' ? STRATA.mystery : isSpin(mode) ? STRATA.spin : STRATA.buy);
  function stratumOf(mode, id) { const S = strataFor(mode); let k = 0; for (let i = 0; i < S.length; i++) if (id >= S[i].from) k = i; return k; }

  // every run line: 5 rows of 7 cells, 7 columns of 5 cells
  const RUNLINES = [];
  for (let r = 0; r < ROWS; r++) { const cells = []; for (let c = 0; c < COLS; c++) cells.push(c * ROWS + r); RUNLINES.push({ dir: 'row', idx: r, cells }); }
  for (let c = 0; c < COLS; c++) { const cells = []; for (let r = 0; r < ROWS; r++) cells.push(c * ROWS + r); RUNLINES.push({ dir: 'col', idx: c, cells }); }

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
  const symTab = () => cumTab('sym', REG.map(s => T.weight[s]));
  const valueTab = key => cumTab('v:' + key, T.valueW[key]);
  const tongueTab = key => cumTab('t:' + key, T.tongue[key]);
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
  const ALL_COLS = [0, 1, 2, 3, 4, 5, 6], MYSTERY_REST = [2, 3, 4, 5, 6];
  const boardStr = b => { let s = ''; for (let i = 0; i < CELLS; i++) s += CH[b[i]]; return s; };
  const cellCR = i => [(i / ROWS) | 0, i % ROWS];

  // the runs of a board: [{ dir, idx, from, len, sym, pay, wilds, mult, win }] (from = position along the row/column;
  // the run covers cells RUNLINES[...].cells[from .. from+len-1]); `bell` multiplies every win (free spins)
  function evalRuns(b, bell) {
    const out = [], PAY = payTab();
    for (let li = 0; li < RUNLINES.length; li++) {
      const L = RUNLINES[li], cells = L.cells, n = cells.length;
      // longest stretches of {jewel s, wild} that hold at least one s
      for (let s = 0; s < REG.length; s++) {
        let i = 0;
        while (i < n) {
          const t = b[cells[i]];
          if (t !== s && t !== WILD) { i++; continue; }
          let j = i, has = false, w = 0;
          while (j < n && (b[cells[j]] === s || b[cells[j]] === WILD)) { if (b[cells[j]] === s) has = true; else w++; j++; }
          if (has && j - i >= 3) out.push(run(L, i, j - i, s, w, PAY, bell));
          i = j;
        }
      }
      // a stretch of wilds alone, bounded by anything that is not a jewel of a run through it, pays as Crown
      let i = 0;
      while (i < n) {
        if (b[cells[i]] !== WILD) { i++; continue; }
        let j = i; while (j < n && b[cells[j]] === WILD) j++;
        const left = i > 0 ? b[cells[i - 1]] : EMPTY, right = j < n ? b[cells[j]] : EMPTY;
        if (j - i >= 3 && !(left >= 0 && left < WILD) && !(right >= 0 && right < WILD)) out.push(run(L, i, j - i, TOP, j - i, PAY, bell));
        i = j;
      }
    }
    return out;
  }
  function run(L, from, len, s, w, PAY, bell) {
    const pay = PAY[s][len - 3], mult = Math.pow(T.wildMult, w) * bell;
    return { dir: L.dir, idx: L.idx, from, len, sym: REG[s], pay, wilds: w, mult, win: pay * mult };
  }
  const runCells = r => { const L = RUNLINES[r.dir === 'row' ? r.idx : ROWS + r.idx]; return L.cells.slice(r.from, r.from + r.len).map(cellCR); };

  // ---------------- one spin ----------------
  // S: { phase ('base' | 'ante' | 'smash' | 'lights' | 'crown' | 'blue'), cols (columns with a siren), open (the opening spin),
  //      dia (cells that open with a diamond: One Smash), before }
  // ctx.sticky marks the wilds that stay (Lights Out, Blue Heart); ctx.bell is the alarm step (Crown Room, Blue Heart)
  function playSpin(ctx, ev, S) {
    const rng = ctx.rng, b = ctx.b, ph = S.phase, sticky = ctx.sticky;
    const free = ph === 'lights' || ph === 'crown' || ph === 'blue';
    b.fill(EMPTY);
    const bonus = [], diamonds = [];
    for (const c of S.cols) {
      const open = []; for (let r = 0; r < ROWS; r++) if (!sticky[c * ROWS + r]) open.push(r);
      if (!open.length) continue;
      const r = open[Math.floor(rng() * open.length)];
      b[c * ROWS + r] = SCAT; bonus.push([c, r]);
    }
    const held = [];
    if (S.dia) for (const i of S.dia) b[i] = DIA;
    const pD = !free && !S.dia && !S.noDia ? T.dia[ph] || 0 : 0;
    const vKey = ph === 'smash' ? 'buy' : 'base';
    for (let i = 0; i < CELLS; i++) {
      if (sticky[i]) { b[i] = WILD; held.push(cellCR(i)); continue; }
      if (b[i] === EMPTY) b[i] = pD && rng() < pD ? DIA : pick(rng, symTab());
      if (b[i] === DIA) diamonds.push(cellCR(i).concat(T.values[pick(rng, valueTab(vKey))]));
    }
    const rev = { type: 'reveal', gameType: S.open ? 'basegame' : 'freegame', board: boardStr(b), bonus, scatters: bonus.length };
    if (diamonds.length) rev.diamonds = diamonds;
    if (S.open) {
      // the columns after the second siren slow down: only what is on screen decides it
      const ant = []; let seen = 0;
      for (let c = 0; c < COLS; c++) { ant.push(seen >= 2 ? 1 : 0); if (bonus.some(x => x[0] === c)) seen++; }
      rev.anticipation = ant;
    }
    if (held.length) rev.held = held;
    ev.push(rev);
    // the tongue: how many wilds and where; it never looks at the jewels
    const k = pick(rng, tongueTab(ph === 'ante' ? 'base' : ph));
    let fresh = [];
    if (k > 0) {
      const open = []; for (let i = 0; i < CELLS; i++) if (b[i] < WILD) open.push(i);
      fresh = pickSome(rng, open, k);
      for (const i of fresh) { b[i] = WILD; if (ph === 'lights' || ph === 'blue') sticky[i] = 1; }
      const e = { type: 'tongue', wilds: fresh.map(cellCR) };
      if (ph === 'crown' || ph === 'blue') {
        const from = ctx.bell;
        ctx.bell = Math.min(T.bell.length - 1, ctx.bell + fresh.length);
        if (ctx.bell !== from) e.bell = { from: T.bell[from], to: T.bell[ctx.bell] };
      }
      ev.push(e);
    }
    const bell = ph === 'crown' || ph === 'blue' ? T.bell[ctx.bell] : 1;
    const runs = evalRuns(b, bell);
    let pays = 0, win = 0;
    for (const r of runs) { pays += r.pay; win += r.win; }
    if (runs.length) { const e = { type: 'win', runs, pays, win }; if (bell > 1) e.bell = bell; ev.push(e); }
    return { win, capped: S.before + win >= T.wincap, bonus, diamonds };
  }

  // ---------------- Smash Round ----------------
  function playSmash(ctx, ev, diamonds, vKey, level0, total) {
    const rng = ctx.rng, held = new Int32Array(CELLS);
    for (const d of diamonds) held[d[0] * ROWS + d[1]] = d[2];
    const fullCols = () => { let n = 0; for (let c = 0; c < COLS; c++) { let f = true; for (let r = 0; r < ROWS; r++) if (!held[c * ROWS + r]) { f = false; break; } if (f) n++; } return n; };
    const top = T.alarm.length - 1;
    let level = Math.min(top, level0 + fullCols()), left = T.smashRespins, n = 0, count = diamonds.length;
    ev.push({ type: 'smashStart', diamonds, left, level, mult: T.alarm[level] });
    const p = T.respinP[vKey];
    while (left > 0 && count < CELLS) {
      n++;
      const add = [];
      for (let i = 0; i < CELLS; i++) if (!held[i] && rng() < p) { held[i] = T.values[pick(rng, valueTab(vKey))]; add.push(cellCR(i).concat(held[i])); }
      count += add.length;
      left = add.length ? T.smashRespins : left - 1;
      const e = { type: 'smashSpin', n, add, left };
      const lv = Math.min(top, level0 + fullCols());
      if (lv !== level) { e.level = lv; e.mult = T.alarm[lv]; level = lv; }
      ev.push(e);
    }
    let sum = 0; for (let i = 0; i < CELLS; i++) sum += held[i];
    const jewel = count === CELLS ? T.jewel : 0;
    let win = (sum + jewel) * T.alarm[level];
    const e = { type: 'smashEnd', count, sum, level, mult: T.alarm[level], win };
    if (jewel) e.jewel = jewel;
    ev.push(e);
    if (total.v + win >= T.wincap) { win = T.wincap - total.v; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    total.v += win;
  }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, pos, total) {
    const rng = ctx.rng;
    ctx.sticky.fill(0); ctx.bell = T.bellStart[kind] || 0;
    const trig = { type: 'fsTrigger', kind, name: BONUS_NAME[kind], spins: T.spins[kind], bonus: pos };
    if (kind !== 'lights') trig.bell = T.bell[ctx.bell];
    if (kind === 'blue') {
      const all = []; for (let i = 0; i < CELLS; i++) all.push(i);
      const w = pickSome(rng, all, T.blueWilds); for (const i of w) ctx.sticky[i] = 1;
      trig.wilds = w.map(cellCR);
      trig.prize = T.bluePrize;
    }
    ev.push(trig);
    let fsWin = kind === 'blue' ? T.bluePrize : 0, capped = false, left = T.spins[kind], n = 0;
    while (left > 0) {
      left--; n++;
      ev.push({ type: 'fsSpin', n, left });
      const open = ALL_COLS.filter(c => { for (let r = 0; r < ROWS; r++) if (!ctx.sticky[c * ROWS + r]) return true; return false; });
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
    else if (kind === 'blue' && fsWin < T.floor) {
      // Blue Heart never pays less than its floor; the top-up is shown, never hidden in a run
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
    const ctx = { rng, b: new Int8Array(CELLS), sticky: new Uint8Array(CELLS), bell: 0 };
    const ev = [], total = { v: 0, capped: false };
    const st = stratumOf(mode, id);
    let cols = [], S;
    if (mode === 'onesmash') {
      const all = []; for (let i = 0; i < CELLS; i++) all.push(i);
      S = { phase: 'smash', cols: [], open: true, dia: pickSome(rng, all, T.buyDiamonds), before: 0 };
    } else {
      if (isSpin(mode)) {
        const k = KINDS.indexOf(STRATA.spin[st].key);
        const lo = k === 0 ? 0 : T.need[k - 1], hi = k === 0 ? T.need[0] - 1 : k === 3 ? COLS : lo;
        cols = pickSome(rng, ALL_COLS, drawScat(rng, mode, lo, hi));
      } else if (mode === 'mystery') {
        cols = [0, 1].concat(pickSome(rng, MYSTERY_REST, T.need[st] - 2));   // columns 1 and 2 always, the rest on columns 3-7
      } else {
        cols = pickSome(rng, ALL_COLS, mode === 'crown' ? T.need[1] : T.need[0]);
      }
      S = { phase: isSpin(mode) ? mode : 'base', cols, open: true, before: 0, noDia: !isSpin(mode) };   // a bought bonus opens without diamonds
    }
    const r = playSpin(ctx, ev, S);
    if (r.capped) { total.v = T.wincap; total.capped = true; ev.push({ type: 'wincap', win: T.wincap }); }
    else {
      total.v = r.win;
      if (r.diamonds.length >= T.smashNeed) playSmash(ctx, ev, r.diamonds, mode === 'onesmash' ? 'buy' : 'base', mode === 'onesmash' ? T.buyAlarm : 0, total);
      if (!total.capped && r.bonus.length >= T.need[0]) playFree(ctx, ev, kindFor(r.bonus.length), r.bonus, total);
    }
    const pm = Math.min(T.wincap, total.v);
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  const API = {
    T, playRound, evalRuns, runCells, RUNLINES, MODES, REG, CH, COLS, ROWS, CELLS, KINDS, BONUS_NAME, kindFor, PAYTABLE: T.pay, VALUES: T.values,
    STRATA, strataFor, stratumOf, strataShares, classShares, scatTable, isSpin, _reset, SYMBOLS: REG.concat(['W', 'B', 'D']),
    get WINCAP() { return T.wincap; },
  };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
