/* BunsGame game 22 engine: Vampire Teller — the ONE source of the rules (Node + browser, UMD).
   Node (math/run.js) simulates every round and writes the Stake Engine publish files; the browser rebuilds the exact book
   from (mode, simulation id). Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet
   (1150 = 11.5x). The full event dictionary is math/OLAYLAR.md.

   The game (hold-and-respin + collector): a 5 x 4 board, every cell filled. A cell holds one of:
     a BLOOD COIN 'C<v>'      carries a value v (1/100 bet; C50 = 0.5x),
     a GOLDEN GOBLET 'G<n>'   adds n to the bat's BELLY multiplier,
     a BONUS MOON 'M'         scatter, at most one per reel (base reveals only),
     a blank: garlic 'GAR', wooden stake 'STK', holy water 'HOL', mirror with no reflection 'MIR' (they pay nothing).
   The bat drinks every coin on the board: drink = (sum of the coin values) x BELLY.
   3 or more coins in a reveal start HOLD AND RESPIN: coins and goblets lock, every other cell (moons excepted) respins;
   the respin counter starts at 3, a respin that lands a new coin sets it back to 3, a respin with no new coin takes one off.
   It ends at 0 or when no open cell is left (FULL BOARD: the belly doubles). Then the bat drinks.
   Base game: the belly is x1 at the start of every round (goblets of this round add to it). Every round is independent.
   Bonuses (10 free spins, no retrigger; moons do not land in free spins; every free spin shows at least one coin: when a free
   reveal has none, one random open cell turns into a coin):
     3 moons  NIGHT SHIFT        the belly is never reset during the bonus: goblets keep adding to it; hold and respin as in
                                 the base game, every drink is paid x the belly so far.
     4 moons  COMPOUND INTEREST  coins stick for the whole bonus and the bat drinks ALL of them again on every spin; the belly
                                 is x1 at the start of every spin (that spin's goblets add, then drain away). No hold.
     5 moons  BLOOD MOON (hidden, never for sale): sticky coins as in Compound Interest AND a belly that starts at x5 and is
                                 never reset.
   Bet modes: base 1x · ante "Night Rate" (moons land more often) · snack "Midnight Snack" (one hold and respin that opens
   with 6+ coins and a x3 belly: every buy pays) · shift "Night Shift" (the round opens with 3 moons) · compound "Compound
   Interest" (4 moons) · mystery "Mystery Donor" (Night Shift / Compound Interest / Blood Moon, exact published shares, never
   empty). The round ends when it reaches the max win (5,000x). Every round is a natural round; nothing is boosted.

   Layered ids ("katmanli kimlikler"): id = layer * KATMAN_BOYU + n. base / ante: layer by the number of moons of the first
   reveal (dogal 0-2, shift 3, compound 4, blood 5); mystery: one layer per outcome; the other modes: one layer.
   katmanlar(mode) gives every layer's EXACT probability (from T.moons / T.mystery); math/run.js writes it into the table. */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    wincap: 500000,                                   // 5,000x in 1/100 bet (BunsGame rule)
    // how often 0..5 reels show a BONUS moon in a base-game reveal (weights)
    moons: {
      base: [1000000, 260000, 40000, 433, 108, 3.71],
      ante: [1000000, 300000, 60000, 9666, 1611, 48.3],
    },
    // what an open cell becomes: chance of a coin and of a goblet (else a blank); coin and goblet value tables by name
    prof: {
      base:     { coin: 0.0281, gob: 0.0080, cv: 'small', gv: 'base' },
      hold:     { coin: 0.0340, gob: 0.0050, cv: 'small', gv: 'base' },
      snack:    { coin: 0,      gob: 0.0200, cv: 'snack', gv: 'big' },   // the opening reveal: exactly T.snack.start coins
      snackHold:{ coin: 0.0280, gob: 0.0110, cv: 'snack', gv: 'big' },
      shift:    { coin: 0.0350, gob: 0.0180, cv: 'tiny', gv: 'big' },
      shiftHold:{ coin: 0.0750, gob: 0.0200, cv: 'tiny', gv: 'big' },
      compound: { coin: 0.1000, gob: 0.0400, cv: 'deposit', gv: 'big' },
      blood:    { coin: 0.0600, gob: 0.0500, cv: 'deposit', gv: 'big' },
    },
    coinV: {   // values in 1/100 bet
      small:   { v: [20, 30, 50, 80, 100, 150, 200, 300, 500, 1000, 2500], w: [16, 16, 16, 13, 12, 9, 7, 5, 3, 1, 0.25] },
      tiny:    { v: [10, 20, 30, 50, 80, 100, 150, 200, 500, 1000, 2500], w: [20, 20, 16, 14, 10, 8, 5, 4, 1.5, 0.4, 0.1] },
      snack:   { v: [20, 50, 100, 150, 200, 300, 500, 1000, 2500, 5000, 10000], w: [16, 20, 20, 14, 11, 8, 6, 3, 0.5, 0.08, 0.02] },
      deposit: { v: [20, 30, 50, 80, 100, 150, 200, 300, 500, 1000, 2500, 5000, 10000], w: [16, 16, 16, 13, 12, 9, 7, 5, 3, 1, 0.3, 0.06, 0.015] },
    },
    gobV: {
      base:  { v: [1, 2], w: [85, 15] },
      big:   { v: [1, 2, 5, 10, 25, 50], w: [60, 25, 8, 4, 2, 2] },
    },
    snack: { start: { v: [6, 7, 8], w: [60, 28, 12] }, belly: 3 },
    lives: 3,                // respin counter
    fullBoard: 2,            // a hold that fills the board doubles the belly (in Night Shift the doubled belly stays)
    fsSpins: 10,
    bloodBelly: 5,           // Blood Moon starts with this belly
    mystery: { shift: 0.60, compound: 0.33, blood: 0.07 },   // Mystery Donor: exact shares (never empty)
    cost: { base: 1, ante: 2, snack: 100, shift: 100, compound: 250, mystery: 250 },
  };

  // ---------------- configuration ----------------
  const N = 5, ROWS = 4, WINCAP = T.wincap, KATMAN_BOYU = 10000000;
  const BLANKS = ['GAR', 'STK', 'HOL', 'MIR'];
  const KIND = { 3: 'shift', 4: 'compound', 5: 'blood' };
  const MODES = {
    base:     { cost: T.cost.base,     label: 'Base game' },
    ante:     { cost: T.cost.ante,     label: 'Night Rate' },
    snack:    { cost: T.cost.snack,    label: 'Midnight Snack' },
    shift:    { cost: T.cost.shift,    label: 'Night Shift' },
    compound: { cost: T.cost.compound, label: 'Compound Interest' },
    mystery:  { cost: T.cost.mystery,  label: 'Mystery Donor' },
  };
  const BONUS = { shift: 'Night Shift', compound: 'Compound Interest', blood: 'Blood Moon' };

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'vampire-teller:' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const table = D => { const s = D.w.reduce((a, b) => a + b, 0); return { v: D.v, p: D.w.map(x => x / s) }; };
  const pick = (rnd, D) => { let x = rnd(), i = 0; while (i < D.p.length - 1 && x >= D.p[i]) { x -= D.p[i]; i++; } return D.v[i]; };
  const CV = {}, GV = {}; let SNACK_START;
  function rebuild() {   // value tables from T (math/tara.js calls it after a tuning experiment)
    for (const k of Object.keys(T.coinV)) CV[k] = table(T.coinV[k]);
    for (const k of Object.keys(T.gobV)) GV[k] = table(T.gobV[k]);
    SNACK_START = table(T.snack.start);
    for (const k of Object.keys(LAYERS)) delete LAYERS[k];
  }

  // ---------------- layers ----------------
  const sum = a => a.reduce((x, y) => x + y, 0);
  const LAYERS = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (LAYERS[mode]) return LAYERS[mode];
    let list;
    if (mode === 'base' || mode === 'ante') {
      const w = T.moons[mode], W = sum(w);
      list = [
        { ad: 'dogal', moons: [0, 1, 2], olasilik: (w[0] + w[1] + w[2]) / W },
        { ad: 'shift', moons: [3], olasilik: w[3] / W },
        { ad: 'compound', moons: [4], olasilik: w[4] / W },
        { ad: 'blood', moons: [5], olasilik: w[5] / W },
      ];
      for (const L of list) L.desen = table({ v: L.moons, w: L.moons.map(k => w[k]) });
    } else if (mode === 'mystery') {
      list = ['shift', 'compound', 'blood'].map(k => ({ ad: k, moons: [k === 'shift' ? 3 : k === 'compound' ? 4 : 5], olasilik: T.mystery[k] }));
      for (const L of list) L.desen = table({ v: L.moons, w: [1] });
    } else if (mode === 'shift' || mode === 'compound') {
      list = [{ ad: mode, moons: [mode === 'shift' ? 3 : 4], olasilik: 1 }];
      list[0].desen = table({ v: list[0].moons, w: [1] });
    } else list = [{ ad: mode, moons: [0], olasilik: 1 }];
    list.forEach((L, i) => { L.taban = i * KATMAN_BOYU; });
    return (LAYERS[mode] = list);
  }
  rebuild();
  const katmanOf = (mode, id) => { const L = katmanlar(mode)[Math.floor((id - 1) / KATMAN_BOYU)]; if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode); return L; };

  // ---------------- tokens ----------------
  const isCoin = s => /^C\d+$/.test(s), isGob = s => /^G\d+$/.test(s);
  const valOf = s => +s.slice(1);
  function draw(rnd, P) {
    const x = rnd();
    if (x < P.coin) return 'C' + pick(rnd, CV[P.cv]);
    if (x < P.coin + P.gob) return 'G' + pick(rnd, GV[P.gv]);
    return BLANKS[Math.floor(rnd() * BLANKS.length)];
  }
  const empty = () => { const b = []; for (let c = 0; c < N; c++) b.push(new Array(ROWS).fill(null)); return b; };
  const copy = b => b.map(col => col.slice());
  function coinsOf(board) { const out = []; for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) if (isCoin(board[c][r])) out.push({ c, r, v: valOf(board[c][r]) }); return out; }

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const L = katmanOf(mode, id), rnd = prng(seedOf(mode, id)), events = [];
    let total = 0, capped = false, belly = 1;
    const pay = w => { if (capped || w <= 0) return; total += w; if (total >= WINCAP) { total = WINCAP; capped = true; events.push({ type: 'wincap', win: WINCAP }); } };

    // a reveal: fixed cells (sticky coins) stay, moons as asked, every other cell drawn with profile P
    function reveal(P, o) {
      const board = empty(), moons = [], sticky = [];
      if (o.fixed) for (const k of Object.keys(o.fixed)) { const c = +k[0], r = +k[2]; board[c][r] = o.fixed[k]; sticky.push([c, r]); }
      if (o.moons) {   // k distinct reels, one random row each
        const reels = [0, 1, 2, 3, 4];
        for (let i = 0; i < o.moons; i++) { const j = i + Math.floor(rnd() * (N - i)); const t = reels[i]; reels[i] = reels[j]; reels[j] = t; }
        for (let i = 0; i < o.moons; i++) { const c = reels[i], r = Math.floor(rnd() * ROWS); board[c][r] = 'M'; }
        for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) if (board[c][r] === 'M') moons.push([c, r]);
      }
      if (o.coins) {   // Midnight Snack: exactly o.coins coins on distinct cells
        const cells = []; for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) cells.push([c, r]);
        for (let i = 0; i < o.coins; i++) { const j = i + Math.floor(rnd() * (cells.length - i)); const t = cells[i]; cells[i] = cells[j]; cells[j] = t; const [c, r] = cells[i]; board[c][r] = 'C' + pick(rnd, CV[P.cv]); }
      }
      const open = [];
      for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) if (board[c][r] === null) { board[c][r] = draw(rnd, P); open.push([c, r]); }
      // free spins: the bat never goes hungry. A free spin whose board shows no coin at all turns one random open cell into a coin
      if (o.free && open.length && !coinsOf(board).length) { const [c, r] = open[Math.floor(rnd() * open.length)]; board[c][r] = 'C' + pick(rnd, CV[P.cv]); }
      const ev = { type: 'reveal', gameType: o.free ? 'freegame' : 'basegame', board: copy(board), belly };
      if (sticky.length) ev.sticky = sticky;
      if (!o.free) { const a = []; let seen = 0; for (let c = 0; c < N; c++) { a.push(seen >= 2 ? 1 : 0); if (board[c].includes('M')) seen++; } ev.anticipation = a; }
      events.push(ev);
      // goblets tip into the belly, column by column
      for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) if (isGob(board[c][r]) && !(o.fixed && o.fixed[c + ',' + r])) { const add = valOf(board[c][r]); belly += add; events.push({ type: 'gobletAdd', c, r, add, belly }); }
      return { board, moons };
    }
    // hold and respin on board (coins and goblets lock; moons stay); returns true when the board filled
    function hold(board, P) {
      const open = [];
      for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) { const s = board[c][r]; if (!isCoin(s) && !isGob(s) && s !== 'M') open.push([c, r]); }
      let lives = T.lives, n = 0, left = open;
      events.push({ type: 'holdStart', coins: coinsOf(board), belly, lives });
      while (lives > 0 && left.length) {
        n++;
        const cells = [], landed = [], gobs = [];
        for (const [c, r] of left) { const s = draw(rnd, P); board[c][r] = s; cells.push({ c, r, s }); if (isCoin(s)) landed.push({ c, r, v: valOf(s) }); else if (isGob(s)) gobs.push({ c, r, add: valOf(s) }); }
        lives = landed.length ? T.lives : lives - 1;
        events.push({ type: 'respin', n, cells, lives });
        if (landed.length) events.push({ type: 'lock', cells: landed, lives });
        for (const g of gobs) { belly += g.add; events.push({ type: 'gobletAdd', c: g.c, r: g.r, add: g.add, belly }); }
        left = left.filter(([c, r]) => !isCoin(board[c][r]) && !isGob(board[c][r]));
      }
      const full = left.length === 0;
      if (full) { const from = belly; belly *= T.fullBoard; events.push({ type: 'fullBoard', from, belly }); }
      events.push({ type: 'holdEnd', respins: n, full, coins: coinsOf(board).length, belly });
      return full;
    }
    function drink(board) {
      const coins = coinsOf(board); if (!coins.length) return 0;
      const s = coins.reduce((a, x) => a + x.v, 0), win = s * belly;
      events.push({ type: 'drink', coins, sum: s, belly, win });
      pay(win);
      return win;
    }
    // one spin of the base type (base / ante / the opening spin of a buy): reveal, hold on 3+ coins, drink
    function baseSpin(P, o) {
      const s = reveal(P, o);
      if (coinsOf(s.board).length >= 3) hold(s.board, P === PROF.snack ? PROF.snackHold : o.free ? PROF.shiftHold : PROF.hold);
      drink(s.board);
      return s;
    }
    function bonus(kind) {
      const spins = T.fsSpins, start = total, sticky = kind !== 'shift', keep = {};
      belly = kind === 'blood' ? T.bloodBelly : 1;
      let n = 0;
      for (n = 1; n <= spins && !capped; n++) {
        if (kind === 'compound') belly = 1;
        events.push({ type: 'fsSpin', n, left: spins - n, belly });
        if (kind === 'shift') { baseSpin(PROF.shift, { free: true }); continue; }
        const s = reveal(kind === 'blood' ? PROF.blood : PROF.compound, { free: true, fixed: keep });
        for (const x of coinsOf(s.board)) keep[x.c + ',' + x.r] = 'C' + x.v;
        drink(s.board);
      }
      events.push({ type: 'fsEnd', kind, spins: n - 1, win: total - start, belly });
    }

    if (mode === 'snack') {
      belly = T.snack.belly;
      baseSpin(PROF.snack, { coins: pick(rnd, SNACK_START) });
    } else {
      const k = pick(rnd, L.desen);
      if (mode === 'mystery') events.push({ type: 'mystery', pick: KIND[k], name: BONUS[KIND[k]] });
      const s = baseSpin(PROF.base, { moons: k });
      if (k >= 3 && !capped) {
        events.push({ type: 'fsTrigger', kind: KIND[k], name: BONUS[KIND[k]], spins: T.fsSpins, moons: s.moons });
        bonus(KIND[k]);
      }
    }
    events.push({ type: 'finalWin', win: total });
    return { id, payoutMultiplier: total, events };
  }
  const PROF = T.prof;

  const API = { T, _rebuild: rebuild, N, ROWS, MODES, BONUS, KIND, WINCAP, KATMAN_BOYU, BLANKS, katmanlar, katmanOf, playRound,
    SYMBOLS: ['COIN', 'GOBLET', 'MOON'].concat(BLANKS),
    symbolOf: s => (s === 'M' ? 'MOON' : isCoin(s) ? 'COIN' : isGob(s) ? 'GOBLET' : s), valueOf: s => (isCoin(s) || isGob(s) ? valOf(s) : 0) };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
