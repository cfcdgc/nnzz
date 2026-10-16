/* Fizz Lab game engine — AsteraWorks
   One deterministic source of truth for the game rules.
   - Node (math/run.js) uses it to simulate every round and write the Stake Engine publish files.
   - The browser uses it as a local mock RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }  — payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).
*/
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    weight: { L1: 12, L2: 12, L3: 11, L4: 11, L5: 10, L6: 10, H1: 7, H2: 6, H3: 5, H4: 4 },
    // pays in 1/100 of bet for cluster sizes 8-9 / 10-11 / 12+
    pay: {
      L1: [25, 60, 150], L2: [30, 75, 180], L3: [40, 100, 240], L4: [50, 125, 300], L5: [60, 150, 360],
      L6: [75, 190, 450], H1: [100, 250, 600], H2: [150, 375, 900], H3: [250, 625, 1500], H4: [500, 1250, 3000],
    },
    hotP: 0.25, hotPFS: 0.5, hotB: 2.2, hotBFS: 5.0, // hot symbol: chance per spin and weight boost (base / free spins)
    stormHotB: 3.6,                             // Orb Storm spins always have a hot symbol with this boost
    scBase: 0.0081, scCat: 0.0136, scFS: 0.008, // Bonus symbol rate: base, Catalyst, free spins
    orbBase: 0.004, orbFS: 0.07,                // Fizz Orb rate (base / free spins); math to be rebalanced
    baseOrb: { v: [2, 3, 5, 10, 25, 50, 100, 250, 500, 1000], w: [22, 13, 7.5, 4, 1.25, 0.6, 2, 0.6, 0.2, 0.07] }, // Fizz Orb values outside free spins, with weights
    goldBase: 0.0005, goldFS: 0.001, goldHidden: 0.003, // M / A / X letter rate (all three letters together): base, free spins, Hidden Lab
    stormSpins: 5, stormOrb: 0.04, stormLevel: 2, stormStart: 1, // Orb Storm: spins, orb rate, orb level, orbs placed at start
    stormSurge: { n: 3, v: [25, 50, 100, 250], w: [30, 30, 25, 15] }, // Final Surge: big orbs that stick before the last storm spin
    hiddenOrb: 0.03, hiddenOrbs: [2, 3, 5, 10], // Hidden Lab orb rate and values (they feed the Lab multiplier)
    hiddenMeter: 2.2,                             // Hidden Lab: every burst symbol fills the rail this many times over
    mystery: [0.40, 0.20, 0.30, 0.10],          // Mystery Bonus: no bonus / Lab / Super / Hidden (user decision)
    bigMin: 100,                                // orbs of this value and up get the big landing and fizzle effects
    fs: { lab: [10, 0], super: [7, 1], hidden: [6, 1] }, // free spins: [spins, starting stage]
    stageGoal: [50, 60, 70, 80],                // burst symbols needed to clear each stage (stage 0 -> 1 ... 3 -> 4)
    stageSpins: [0, 2, 3, 3, 4],                // extra spins when entering each stage
    orbW4: [46, 34, 14, 4.8, 1.2],                // top-stage orb odds for 50 / 100 / 250 / 500 / 1000
  };

  // ---------------- configuration ----------------
  const COLS = 6, ROWS = 5;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'H1', 'H2', 'H3', 'H4'];
  const WEIGHT = T.weight;
  const PAYTABLE = T.pay;
  const ORBS = [[2, 3, 5, 10], [5, 10, 15, 20], [10, 20, 30, 50], [25, 50, 75, 100], [50, 100, 250, 500, 1000]];
  // top stage uses explicit odds so the 250x / 500x orbs stay rare
  const ORB_W4 = T.orbW4;
  const BASE_ORB_W = T.baseOrb.w.reduce((a, b) => a + b, 0);
  const RATE = {
    hotP: T.hotP, hotPFS: T.hotPFS, hotB: T.hotB, hotBFS: T.hotBFS, stormHotB: T.stormHotB, scBase: T.scBase, scCat: T.scCat, scFS: T.scFS, orbBase: T.orbBase, orbFS: T.orbFS,
    goldBase: T.goldBase, goldFS: T.goldFS, goldHidden: T.goldHidden,
  };
  // cumulative burst symbols at which each stage starts
  const STAGE_THRESHOLDS = T.stageGoal.reduce((a, g) => a.concat(a[a.length - 1] + g), [0]);
  const STAGE_SPINS = T.stageSpins;
  const MAX_TUMBLES = 14;
  const WINCAP = 2500000;         // 25,000x bet
  const FS = {
    lab: { spins: T.fs.lab[0], stage: T.fs.lab[1], scatters: 3 },
    super: { spins: T.fs.super[0], stage: T.fs.super[1], scatters: 4 },
    // Hidden Lab: every orb that multiplies joins the Lab multiplier, which stays for the whole bonus
    hidden: { spins: T.fs.hidden[0], stage: T.fs.hidden[1], scatters: 5, persistent: true, meterX: T.hiddenMeter },
  };
  const STORM = { spins: T.stormSpins, orbRate: T.stormOrb, orbLevel: T.stormLevel, start: T.stormStart, orbs: [5, 8, 10, 15], surge: T.stormSurge };
  const RETRIGGER = 3;
  const MYSTERY_ODDS = T.mystery; // after the two guaranteed Bonus: 0 / 1 / 2 / 3 extra
  // bet modes; cost is in multiples of the base bet
  const MODES = {
    base:     { cost: 1,   label: 'Base game' },
    catalyst: { cost: 3,   label: 'Catalyst' },
    mystery:  { cost: 750, label: 'Mystery Bonus' },
    storm:    { cost: 150, label: 'Orb Storm' },
    lab:      { cost: 250, label: 'Lab Bonus' },
    super:    { cost: 500, label: 'Super Lab Bonus' },
  };
  const MODE_SALT = { base: 11, catalyst: 23, mystery: 53, storm: 37, lab: 67, super: 79 };
  const FORCED_ID = 10000000;     // ids at or above this are max-win rounds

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

  // ---------------- helpers ----------------
  const isOrb = t => t[0] === 'B';
  const isGold = t => t === 'M' || t === 'A' || t === 'X'; // the MAX letters
  const orbVal = t => +t.slice(1);

  function makeCtx(rng, opts) {
    return {
      rng, isFS: false, storm: false, pool: REG.slice(), hot: null,
      sc: opts.sc, orbRate: opts.orbRate, orbLevel: 0, gold: opts.gold,
      level: 0, meter: 0, left: 0, boost: !!opts.boost, sticky: null, labMult: null,
    };
  }
  function pickOrb(ctx, level) {
    if (!ctx.isFS && !ctx.storm) {
      let r = ctx.rng() * BASE_ORB_W;
      for (let i = 0; i < T.baseOrb.v.length; i++) { r -= T.baseOrb.w[i]; if (r <= 0) return 'B' + T.baseOrb.v[i]; }
      return 'B' + T.baseOrb.v[0];
    }
    const a = ctx.storm ? STORM.orbs : ctx.labMult !== null ? T.hiddenOrbs : ORBS[level];
    if (ctx.boost) return 'B' + a[Math.floor(ctx.rng() * a.length)];
    if (level === 4 && ctx.labMult === null) {
      let r = ctx.rng() * 100;
      for (let i = 0; i < a.length; i++) { r -= ORB_W4[i]; if (r <= 0) return 'B' + a[i]; }
      return 'B' + a[0];
    }
    return 'B' + a[Math.floor(Math.pow(ctx.rng(), 1.7) * a.length)];
  }
  function randSym(ctx) {
    const x = ctx.rng();
    if (x < ctx.sc) return 'S';
    if (x < ctx.sc + ctx.gold) return 'MAX'[Math.floor(ctx.rng() * 3)];
    if (x < ctx.sc + ctx.gold + ctx.orbRate) return pickOrb(ctx, ctx.isFS ? ctx.level : ctx.orbLevel);
    const pool = ctx.pool;
    let tot = 0;
    const hb = ctx.boost ? 7 : ctx.storm ? RATE.stormHotB : ctx.isFS ? RATE.hotBFS : RATE.hotB;
    for (const s of pool) tot += WEIGHT[s] * (s === ctx.hot ? hb : 1);
    let r = ctx.rng() * tot;
    for (const s of pool) { r -= WEIGHT[s] * (s === ctx.hot ? hb : 1); if (r <= 0) return s; }
    return pool[pool.length - 1];
  }
  function plainSym(ctx) {
    let s = randSym(ctx);
    while (s === 'S' || isOrb(s) || isGold(s)) s = randSym(ctx);
    return s;
  }
  // a board with no paying cluster and no specials, used before placing forced Bonus symbols
  function cleanBoard(ctx) {
    for (let t = 0; t < 80; t++) {
      const b = []; const cnt = {};
      for (let c = 0; c < COLS; c++) { b.push([]); for (let r = 0; r < ROWS; r++) { const s = plainSym(ctx); b[c].push(s); cnt[s] = (cnt[s] || 0) + 1; } }
      if (Math.max(...Object.values(cnt)) < 8) return b;
    }
    const b = []; let i = 0;
    for (let c = 0; c < COLS; c++) { b.push([]); for (let r = 0; r < ROWS; r++) b[c].push(ctx.pool[i++ % ctx.pool.length]); }
    return b;
  }
  // a new symbol for the grid; each MAX letter can only be on the grid once
  function freshSym(ctx, have) {
    let s = randSym(ctx);
    if (isGold(s)) { if (have.has(s)) s = plainSym(ctx); else have.add(s); }
    return s;
  }
  function randomBoard(ctx) {
    const b = [], have = new Set();
    for (let c = 0; c < COLS; c++) { b.push([]); for (let r = 0; r < ROWS; r++) b[c].push(freshSym(ctx, have)); }
    return b;
  }
  function placeScatters(ctx, b, cols) {
    for (const c of cols) b[c][Math.floor(ctx.rng() * ROWS)] = 'S';
  }
  function shuffle(ctx, a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(ctx.rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function anticipation(b) {
    const out = []; let before = 0;
    for (let c = 0; c < COLS; c++) {
      out.push(before >= 2 && before < 5 ? 1 : 0);
      before += b[c].filter(t => t === 'S').length;
    }
    return out;
  }
  function positions(b, pred) {
    const p = [];
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (pred(b[c][r])) p.push([c, r]);
    return p;
  }
  function clusters(b) {
    const m = {};
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
      const t = b[c][r]; if (t === 'S' || isOrb(t) || isGold(t)) continue;
      (m[t] || (m[t] = [])).push([c, r]);
    }
    return REG.filter(s => m[s] && m[s].length >= 8).map(s => {
      const n = m[s].length, tier = n >= 12 ? 2 : n >= 10 ? 1 : 0;
      return { sym: s, n, win: PAYTABLE[s][tier], pos: m[s] };
    });
  }

  // ---------------- one spin: reveal, tumbles, Golden Orb fuse, orbs ----------------
  function playSpin(ctx, ev, board) {
    ctx.hot = (ctx.boost && (ctx.isFS || ctx.storm)) || ctx.storm || ctx.rng() < (ctx.isFS ? RATE.hotPFS : RATE.hotP) ? ctx.pool[Math.floor(ctx.rng() * ctx.pool.length)] : null;
    const b = board ? board(ctx) : randomBoard(ctx);
    const rv = { type: 'reveal', gameType: ctx.isFS || ctx.storm ? 'freegame' : 'basegame', board: b.map(c => c.slice()), anticipation: anticipation(b) };
    if (ctx.sticky) rv.sticky = ctx.sticky.map(p => p.slice(0, 2));
    ev.push(rv);
    let win = 0, burst = 0, tumbles = 0;
    // M, A and X on the grid at the same time = max win
    const maxSet = () => { const p = {}; for (const [c, r] of positions(b, isGold)) p[b[c][r]] = [c, r]; return p.M && p.A && p.X ? [p.M, p.A, p.X] : null; };
    let mx = maxSet();
    if (mx) { ev.push({ type: 'goldIgnite', pos: mx, fuse: 0 }); return { win, burst, scat: [], ignite: true, board: b }; }
    for (let step = 0; step < MAX_TUMBLES; step++) {
      const cl = clusters(b);
      if (!cl.length) break;
      const w = cl.reduce((a, g) => a + g.win, 0);
      win += w;
      ev.push({ type: 'clusterWin', wins: cl.map(g => ({ sym: g.sym, n: g.n, win: g.win })), spinWin: win });
      const n = cl.reduce((a, g) => a + g.n, 0);
      burst += n;
      const gone = new Set();
      cl.forEach(g => g.pos.forEach(([c, r]) => gone.add(c * ROWS + r)));
      if (ctx.isFS && ctx.level < 4) {
        const added = Math.min(n * (ctx.meterX || 1), STAGE_THRESHOLDS[4] - ctx.meter);
        ctx.meter += added;
        ev.push({ type: 'meter', value: ctx.meter, added });
        while (ctx.level < 4 && ctx.meter >= STAGE_THRESHOLDS[ctx.level + 1]) {
          ctx.level++;
          const removed = ctx.level <= 3 ? ctx.pool.shift() : null;
          const addSpins = STAGE_SPINS[ctx.level];
          ctx.left += addSpins;
          ev.push({ type: 'stageUp', stage: ctx.level, removed, addSpins, orbs: ORBS[ctx.level] });
        }
      }
      const drop = [], have = new Set(positions(b, isGold).map(([c, r]) => b[c][r]));
      for (let c = 0; c < COLS; c++) {
        const keep = []; for (let r = 0; r < ROWS; r++) if (!gone.has(c * ROWS + r)) keep.push(b[c][r]);
        const fresh = []; for (let i = 0; i < ROWS - keep.length; i++) fresh.push(freshSym(ctx, have));
        drop.push(fresh);
        b[c] = fresh.concat(keep);
      }
      ev.push({ type: 'tumble', drop });
      tumbles++;
      mx = maxSet();
      if (mx) { ev.push({ type: 'goldIgnite', pos: mx, fuse: tumbles }); return { win, burst, scat: [], ignite: true, board: b }; }
    }
    const gold = positions(b, isGold);
    if (gold.length) ev.push({ type: 'goldFizzle', pos: gold, fuse: tumbles });
    const all = positions(b, isOrb).map(([c, r]) => [c, r, orbVal(b[c][r])]);
    // on a losing spin the big orbs on the grid fizzle out
    const big = all.filter(o => o[2] >= T.bigMin);
    if (big.length && win === 0) ev.push({ type: 'orbFizzle', orbs: big });
    if (win > 0) {
      const orbs = all;
      const add = orbs.reduce((a, o) => a + o[2], 0);
      if (ctx.labMult !== null && ctx.level >= 4) {
        // Hidden Lab, top stage: the stored Lab multiplier is unlocked and multiplies every win
        const carry = ctx.labMult;
        ctx.labMult += add;
        if (ctx.labMult > 0) { win *= ctx.labMult; ev.push({ type: 'orbs', orbs, sum: ctx.labMult, carry, spinWin: win }); }
      } else if (orbs.length) {
        // Hidden Lab below the top stage also stores these orbs for later
        if (ctx.labMult !== null) { ctx.labMult += add; ev.push({ type: 'labStore', add, total: ctx.labMult }); }
        win *= add;
        ev.push({ type: 'orbs', orbs, sum: add, spinWin: win });
      }
    }
    return { win, burst, scat: positions(b, t => t === 'S'), ignite: false, board: b };
  }

  function kindFor(n) { return n >= 5 ? 'hidden' : n >= 4 ? 'super' : 'lab'; }
  function capOut(ev, total) { total.v = WINCAP; total.capped = true; ev.push({ type: 'wincap', win: WINCAP }); }

  // ---------------- free spins ----------------
  function playFree(ctx, ev, kind, scatPos, total) {
    const K = FS[kind];
    ctx.isFS = true; ctx.kind = kind; ctx.level = K.stage; ctx.meter = STAGE_THRESHOLDS[K.stage]; ctx.pool = REG.slice(K.stage);
    ctx.left = K.spins; ctx.sc = RATE.scFS; ctx.orbRate = ctx.boost ? 0.09 : kind === 'hidden' ? T.hiddenOrb : RATE.orbFS; ctx.labMult = K.persistent ? 0 : null;
    ctx.gold = ctx.boost ? 0.03 : kind === 'hidden' ? RATE.goldHidden : RATE.goldFS; ctx.meterX = K.meterX || 1;
    ev.push({ type: 'fsTrigger', kind, spins: K.spins, stage: K.stage, meter: ctx.meter, pos: scatPos });
    let fsWin = 0;
    while (ctx.left > 0) {
      ctx.left--;
      ev.push({ type: 'fsSpin', left: ctx.left });
      const r = playSpin(ctx, ev);
      if (r.ignite) { fsWin = WINCAP - total.v; ev.push({ type: 'wincap', win: WINCAP }); total.capped = true; break; }
      fsWin += r.win;
      if (total.v + fsWin >= WINCAP) { fsWin = WINCAP - total.v; ev.push({ type: 'wincap', win: WINCAP }); total.capped = true; break; }
      if (r.scat.length >= 3) { ctx.left += RETRIGGER; ev.push({ type: 'retrigger', add: RETRIGGER, pos: r.scat }); }
    }
    ev.push({ type: 'fsEnd', win: fsWin, stage: ctx.level });
    total.v += fsWin;
  }

  // ---------------- Orb Storm: spins where every landed orb sticks ----------------
  function playStorm(ctx, ev, total) {
    ctx.storm = true; ctx.sc = 0; ctx.orbRate = ctx.boost ? 0.09 : STORM.orbRate; ctx.orbLevel = STORM.orbLevel;
    ctx.gold = ctx.boost ? 0.03 : RATE.goldFS;
    ctx.sticky = shuffle(ctx, Array.from({ length: COLS * ROWS }, (_, i) => i)).slice(0, STORM.start)
      .map(i => [Math.floor(i / ROWS), i % ROWS, pickOrb(ctx, ctx.orbLevel)]);
    ev.push({ type: 'stormStart', spins: STORM.spins, orbs: ctx.sticky.map(([c, r, t]) => [c, r, orbVal(t)]) });
    let stWin = 0;
    for (let left = STORM.spins - 1; left >= 0; left--) {
      ev.push({ type: 'stormSpin', left });
      if (left === 0 && !ctx.boost) {
        // Final Surge: big orbs drop into free cells and stick for the last spin
        const taken = new Set(ctx.sticky.map(([c, r]) => c * ROWS + r)), add = [];
        const free = shuffle(ctx, Array.from({ length: COLS * ROWS }, (_, i) => i).filter(i => !taken.has(i))).slice(0, STORM.surge.n);
        for (const i of free) {
          let x = ctx.rng() * STORM.surge.w.reduce((a, b) => a + b, 0), v = STORM.surge.v[0];
          for (let k = 0; k < STORM.surge.v.length; k++) { x -= STORM.surge.w[k]; if (x <= 0) { v = STORM.surge.v[k]; break; } }
          add.push([Math.floor(i / ROWS), i % ROWS, 'B' + v]);
        }
        ctx.sticky = ctx.sticky.concat(add);
        ev.push({ type: 'stormSurge', orbs: add.map(([c, r, t]) => [c, r, orbVal(t)]) });
      }
      const r = playSpin(ctx, ev, c => { const b = randomBoard(c); for (const [x, y, t] of c.sticky) b[x][y] = t; return b; });
      if (r.ignite) { stWin = WINCAP; ev.push({ type: 'wincap', win: WINCAP }); total.capped = true; break; }
      stWin += r.win;
      if (stWin >= WINCAP) { stWin = WINCAP; ev.push({ type: 'wincap', win: WINCAP }); total.capped = true; break; }
      ctx.sticky = positions(r.board, isOrb).map(([c, y]) => [c, y, r.board[c][y]]);
    }
    ev.push({ type: 'stormEnd', win: stWin });
    total.v += stWin;
  }

  // ---------------- a full round ----------------
  function playRound(mode, id) {
    const M = MODES[mode];
    if (!M) throw new Error('unknown mode ' + mode);
    const forced = id >= FORCED_ID;
    const rng = mulberry32(seedFor(mode, id));
    const ctx = makeCtx(rng, {
      sc: mode === 'catalyst' ? RATE.scCat : RATE.scBase, orbRate: RATE.orbBase,
      gold: forced ? 0.03 : RATE.goldBase, boost: forced,
    });
    const ev = [];
    const total = { v: 0, capped: false };
    const buyFS = kind => {
      const r = playSpin(ctx, ev, c => { const b = cleanBoard(c); placeScatters(c, b, shuffle(c, [0, 1, 2, 3, 4, 5]).slice(0, FS[kind].scatters)); return b; });
      playFree(ctx, ev, kind, r.scat, total);
    };

    if (mode === 'lab' || mode === 'super') {
      buyFS(mode);
    } else if (mode === 'storm') {
      playStorm(ctx, ev, total);
    } else if (mode === 'mystery') {
      const x = rng(); let extra = 0, acc = 0;
      for (let i = 0; i < MYSTERY_ODDS.length; i++) { acc += MYSTERY_ODDS[i]; if (x < acc) { extra = i; break; } }
      const r = playSpin(ctx, ev, c => { const b = cleanBoard(c); placeScatters(c, b, [0, 1].concat(shuffle(c, [2, 3, 4, 5]).slice(0, extra))); return b; });
      if (r.scat.length >= 3) playFree(ctx, ev, kindFor(r.scat.length), r.scat, total);
    } else {
      const r = playSpin(ctx, ev);
      if (r.ignite) capOut(ev, total);
      else {
        total.v += r.win;
        if (total.v >= WINCAP) capOut(ev, total);
        else if (r.scat.length >= 3) playFree(ctx, ev, kindFor(r.scat.length), r.scat, total);
      }
    }
    const pm = Math.min(WINCAP, total.v);
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  const API = { playRound, MODES, FS, STORM, REG, PAYTABLE, ORBS, STAGE_THRESHOLDS, STAGE_SPINS, WINCAP, MYSTERY_ODDS, COLS, ROWS, FORCED_ID, RATE, BIG_MIN: T.bigMin, BASE_ORBS: T.baseOrb.v };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.FizzEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
