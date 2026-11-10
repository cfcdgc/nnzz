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
      // provisional (stacked-symbol test), sized so the base game sits near 96.15% before the tilt
      L1: [7, 16, 40], L2: [8, 20, 48], L3: [11, 27, 64], L4: [13, 34, 80], L5: [16, 40, 96],
      L6: [20, 51, 120], H1: [65, 165, 400], H2: [100, 250, 600], H3: [165, 415, 1000], H4: [335, 835, 2000],
    },
    hotP: 0.25, hotPFS: 0.5, hotB: 2.2, hotBFS: 4.0, // hot symbol: chance per spin and weight boost (base / free spins)
    stormHotB: 3.0,                             // Orb Storm spins always have a hot symbol with this boost
    scBase: 0.010,  scCat: 0.0182, scFS: 0.008, // Bonus symbol rate: base, Catalyst, free spins
    orbBase: 0.002, orbFS: 0.07,                // Fizz Orb rate (base / free spins); math to be rebalanced
    // Lab and Super Lab: orbs mostly arrive with the tumble refills (during a chain), rarely on the opening board
    orbFSReveal: 0.003, orbFSDrop: 0.019,
    baseOrb: { v: [2, 3, 5, 10, 25, 50, 100, 250, 500, 1000], w: [10, 10, 9, 7, 3, 1.4, 2, 0.6, 0.2, 0.07] }, // Fizz Orb values outside free spins, with weights
    goldBase: 0.0003, goldFS: 0.0006, goldHidden: 0.0018, // MAX letter rate: base, free spins, Hidden Lab (x0.6 since the letters land in order, same max-win odds)
    stormSpins: 6, stormOrb: 0.012, stormLevel: 2, stormStart: 1, // Orb Storm: spins, orb rate, orb level, orbs placed at start
    stormSurge: { n: 3, v: [25, 50, 100, 250], w: [30, 30, 25, 15] }, // Final Surge: big orbs that stick before the last storm spin
    hiddenOrb: 0.014, hiddenOrbs: [15, 20, 30, 50], // Hidden Lab orb rate and values (they feed the Lab multiplier)
    hiddenMeter: 2.2,                             // Hidden Lab: every burst symbol fills the rail this many times over
    mystery: [0.40, 0.20, 0.32, 0.08],          // Mystery Bonus: no bonus / Lab / Super / Hidden (user decision)
    bigMin: 100,                                // orbs of this value and up get the big landing and fizzle effects
    fs: { lab: [9, 0], super: [8, 1], hidden: [8, 1] }, // free spins: [spins, starting stage]
    // free-spin orb values by stage. 10 Nov 2026: orbs come about half as often and are worth about twice as much
    orbs: [[15, 30, 60, 150], [20, 50, 100, 200], [50, 100, 200, 300], [100, 200, 300, 500], [100, 250, 500, 750, 1000]],
    stageGoal: [65, 75, 85, 95],                // burst symbols needed to clear each stage (stage 0 -> 1 ... 3 -> 4)
    stageSpins: [0, 2, 3, 3, 4],                // extra spins when entering each stage
    orbW4: [40, 30, 18, 8, 4],                    // top-stage orb odds for 100 / 250 / 500 / 750 / 1000
    // stacked symbols: chance a new regular symbol repeats the one below it
    stack: 0.3, stackFS: 0.085, stackSuper: 0.08, stackHidden: 0.18, stackStorm: 0.41, // base / Lab / Super Lab / Hidden Lab / Orb Storm
  };

  // ---------------- configuration ----------------
  const COLS = 6, ROWS = 5;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'H1', 'H2', 'H3', 'H4'];
  const WEIGHT = T.weight;
  const PAYTABLE = T.pay;
  const ORBS = T.orbs;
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
  const STORM = { spins: T.stormSpins, orbRate: T.stormOrb, orbLevel: T.stormLevel, start: T.stormStart, orbs: [6, 10, 15, 25], surge: T.stormSurge };
  const RETRIGGER = 3;
  const MYSTERY_ODDS = T.mystery; // after the two guaranteed Bonus: 0 / 1 / 2 / 3 extra
  // bet modes; cost is in multiples of the base bet
  const MODES = {
    base:     { cost: 1,   label: 'Base game' },
    catalyst: { cost: 3,   label: 'Catalyst' },
    // feature prices (user decision); each feature's payouts are tuned to 96.15% of its price
    mystery:  { cost: 500, label: 'Mystery Bonus' },
    storm:    { cost: 125, label: 'Orb Storm' },
    lab:      { cost: 100, label: 'Lab Bonus' },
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
    const orbRate = ctx.isFS && !ctx.storm && ctx.labMult === null && !ctx.boost ? (ctx.refill ? T.orbFSDrop : T.orbFSReveal) : ctx.orbRate;
    if (x < ctx.sc + ctx.gold + orbRate) return pickOrb(ctx, ctx.isFS ? ctx.level : ctx.orbLevel);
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
    // MAX letters land in order: the first is always M, then A, then X (was a random letter, a repeat became a plain symbol)
    if (isGold(s)) { const next = ['M', 'A', 'X'].find(l => !have.has(l)); if (next) { s = next; have.add(s); } else s = plainSym(ctx); }
    return s;
  }
  // stacked symbols: a new regular symbol repeats the one below it, so symbols mostly come in stacks
  function stackSym(ctx, below, have) {
    const p = ctx.storm ? T.stackStorm : !ctx.isFS ? T.stack : ctx.labMult !== null ? T.stackHidden : ctx.kind === 'super' ? T.stackSuper : T.stackFS;
    return below && ctx.pool.includes(below) && ctx.rng() < p ? below : freshSym(ctx, have);
  }
  // n new symbols for the top of a column, built upwards from the symbol they land on
  function freshCol(ctx, n, below, have) {
    const col = [];
    for (let i = 0; i < n; i++) { const s = stackSym(ctx, below, have); col.unshift(s); below = s; }
    return col;
  }
  function randomBoard(ctx) {
    const b = [], have = new Set();
    for (let c = 0; c < COLS; c++) b.push(freshCol(ctx, ROWS, null, have));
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
        ctx.refill = true; const fresh = freshCol(ctx, ROWS - keep.length, keep[0], have); ctx.refill = false;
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

  const API = { playRound, MODES, FS, STORM, REG, PAYTABLE, ORBS, STAGE_THRESHOLDS, STAGE_SPINS, WINCAP, MYSTERY_ODDS, COLS, ROWS, FORCED_ID, RATE, BIG_MIN: T.bigMin, BASE_ORBS: T.baseOrb.v, HIDDEN_ORBS: T.hiddenOrbs };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.FizzEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
