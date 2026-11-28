/* Underdog game engine — AsteraWorks (AW17)
   One deterministic source of truth for the game rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as a local mock RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events } — payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   Board: 5 reels x 4 rows, 1,024 ways: 3+ of a kind on adjacent reels from the leftmost reel. WILD on reels 2-5.
   A three-headed dog hangs over reels 2, 3 and 4. Every head wears a collar tag.
   BONE (reels 2-4, pays nothing): the head above that reel snaps it up, the bone's number is ADDED to that head's tag and
   the bone's cell turns WILD.
   Every way win is multiplied by the tags of the heads it passes under: 3 of a kind passes heads 1 and 2, 4 and 5 of a
   kind pass all three. The tags are ADDED together (an empty tag counts as nothing; no tag at all = x1).
   Base game: the tags are emptied before every spin.
     Dinner Bell     3 BONUS  free spins, tags are never emptied.
     Feeding Frenzy  4 BONUS  free spins, tags start filled, bones land on all five reels: the paws swat a bone on reel 1
                              to the left head and a bone on reel 5 to the right head; those cells turn WILD too.
     Off the Leash   5 BONUS  hidden, never for sale. Tags start at x2 and are MULTIPLIED with each other; bones are +1/+2/+3.
   3+ BONUS during free spins add spins.
   One Big Bite (menu only): one spin, every head gets at least one bone, so every symbol on reel 1 pays 4 of a kind or better.
   Mystery Bone (menu only): empty / Dinner Bell / Feeding Frenzy / Off the Leash with published odds.

   Simulation ids are stratified: id = stratum * 10,000,000 + n. A stratum fixes one fact that the rules draw FIRST
   (how many reels show a BONUS on the opening spin, or which Mystery outcome came up), so rare outcomes can be sampled
   with many rounds and still get exactly their natural probability (strata()). Nothing else is conditioned.            */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    // regular symbols, weight per cell (L1 = 10 ... L5 = A, H4 = soul lantern, H3 = lyre, H2 = ferryman's purse, H1 = helmet)
    weight: { L1: 18, L2: 17, L3: 16, L4: 15, L5: 13, H4: 10, H3: 9, H2: 7, H1: 5 },
    // pays PER WAY for 3, 4, 5 of a kind, in 1/100 of the bet
    pay: {
      L1: [5, 10, 25], L2: [5, 10, 25], L3: [5, 15, 30], L4: [10, 15, 40], L5: [10, 20, 50],
      H4: [15, 30, 75], H3: [20, 40, 100], H2: [25, 60, 150], H1: [40, 100, 250],
    },
    wild: 0.01,                               // WILD per cell, reels 2-5
    scatter: { base: 0.075, ante: 0.136, fs: 0.075 },   // chance a reel shows a BONUS (one per reel at most)
    // what happens over the reels in each state. reels = where bones can land; p = chance such a reel has bones;
    // count = how many; val = the number on a bone; start = every tag at the start; rule = how the passed tags combine
    state: {
      base: {
        rule: 'sum', start: 0, reels: [1, 2, 3], p: 0.033,
        count: { v: [1, 2], p: [0.92, 0.08] },
        val: { v: [2, 3, 5, 10, 25, 50, 100, 250, 500], p: [0.56, 0.25, 0.11, 0.05, 0.018, 0.007, 0.003, 0.0013, 0.0007] },
      },
      dinner: {
        rule: 'sum', start: 0, reels: [1, 2, 3], p: 0.192, spins: 8,
        count: { v: [1, 2], p: [0.9, 0.1] },
        val: { v: [2, 3, 5, 10, 25, 50, 100, 250, 500], p: [0.55, 0.25, 0.11, 0.05, 0.02, 0.01, 0.005, 0.003, 0.002] },
      },
      frenzy: {
        rule: 'sum', start: 2, reels: [0, 1, 2, 3, 4], p: 0.19, spins: 8,
        count: { v: [1, 2], p: [0.9, 0.1] },
        val: { v: [2, 3, 5, 10, 25, 50, 100, 250, 500], p: [0.55, 0.25, 0.11, 0.05, 0.02, 0.01, 0.005, 0.003, 0.002] },
      },
      leash: {
        rule: 'prod', start: 2, reels: [1, 2, 3], p: 0.465, spins: 10,
        count: { v: [1], p: [1] },
        val: { v: [1, 2, 3], p: [0.88, 0.10, 0.02] },
      },
      // One Big Bite: one spin, reels 2-4 always have bones, no BONUS symbols
      bite: {
        rule: 'sum', start: 0, reels: [1, 2, 3], p: 1, spins: 1,
        count: { v: [1, 2, 3, 4], p: [0.835, 0.118, 0.034, 0.013] },
        val: { v: [2, 3, 5, 10, 25, 50, 100, 250, 500], p: [0.62, 0.24, 0.09, 0.035, 0.009, 0.003, 0.0015, 0.0009, 0.0006] },
      },
    },
    retrigger: 4, maxSpins: 24,               // 3+ BONUS in a free spin: +4 spins (24 played at most)
    // Mystery Bone: 'none' = no bonus this time, the round is one ordinary paid spin (0-2 BONUS, natural base-game odds)
    mystery: { kinds: ['none', 'dinner', 'frenzy', 'leash'], p: [0.25, 0.33, 0.34, 0.08] },
  };

  // ---------------- configuration ----------------
  const N = 5, ROWS = 4, STRATUM = 10000000;
  const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];   // ascending value
  const TOP = 'H1';                           // a way made only of WILDs pays as the top symbol
  const IDX = {}; REG.forEach((s, i) => { IDX[s] = i; });
  const HEAD_OF_REEL = [0, 0, 1, 2, 2];       // which head gets a bone from that reel (reels 1 and 5: the paws, Feeding Frenzy)
  const WINCAP = 1000000;                     // 10,000x bet
  const MODES = {
    base:    { cost: 1,   label: 'Base game' },
    ante:    { cost: 3,   label: 'Dog Whistle' },
    bite:    { cost: 100, label: 'One Big Bite' },
    dinner:  { cost: 100, label: 'Dinner Bell' },
    frenzy:  { cost: 300, label: 'Feeding Frenzy' },
    mystery: { cost: 300, label: 'Mystery Bone' },
  };
  const MODE_SALT = { base: 17, ante: 37, bite: 53, dinner: 67, frenzy: 79, mystery: 97 };
  const KIND_BY_SCATTERS = n => (n >= 5 ? 'leash' : n === 4 ? 'frenzy' : 'dinner');
  const SCATTERS_OF = { dinner: 3, frenzy: 4, leash: 5 };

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
    h = Math.imul(h ^ (h >>> 13), 0x2c1b3c6d) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  function pickP(rng, D) { let x = rng(); for (let i = 0; i < D.p.length; i++) { x -= D.p[i]; if (x < 0) return D.v[i]; } return D.v[D.v.length - 1]; }
  function pickSym(rng) {
    let tot = 0; for (const s of REG) tot += T.weight[s];
    let x = rng() * tot;
    for (const s of REG) { x -= T.weight[s]; if (x < 0) return s; }
    return REG[REG.length - 1];
  }

  // ---------------- strata ----------------
  // number of reels that show a BONUS on a base-game spin: Binomial(5, p), one BONUS per reel at most
  function scatterPmf(p) {
    const C = [1, 5, 10, 10, 5, 1], out = [];
    for (let k = 0; k <= N; k++) out.push(C[k] * Math.pow(p, k) * Math.pow(1 - p, N - k));
    return out;
  }
  // exact natural probability of every stratum of a mode (run.js gives each stratum exactly this share)
  function strata(mode) {
    if (mode === 'base' || mode === 'ante') {
      const f = scatterPmf(T.scatter[mode]);
      return [{ s: 0, key: 'none', p: f[0] + f[1] + f[2] }, { s: 1, key: 'dinner', p: f[3] }, { s: 2, key: 'frenzy', p: f[4] }, { s: 3, key: 'leash', p: f[5] }];
    }
    if (mode === 'mystery') return T.mystery.kinds.map((k, i) => ({ s: i, key: k, p: T.mystery.p[i] }));
    return [{ s: 0, key: mode, p: 1 }];
  }

  // ---------------- board ----------------
  const copy = g => g.map(col => col.slice());
  // draw a board g[c][r] (c = reel 0..4, r = row 0..3, 0 = top). scat = the reels that show a BONUS.
  function drawBoard(rng, S, scat) {
    const g = [];
    for (let c = 0; c < N; c++) {
      const col = ['', '', '', ''];
      let free = ROWS;
      const put = tok => {                    // into a random empty row
        let k = Math.floor(rng() * free);
        for (let r = 0; r < ROWS; r++) if (col[r] === '') { if (k === 0) { col[r] = tok; break; } k--; }
        free--;
      };
      if (scat && scat.indexOf(c) >= 0) put('S');
      if (S.reels.indexOf(c) >= 0 && (S.p >= 1 || rng() < S.p)) {
        const cnt = Math.min(pickP(rng, S.count), free);
        for (let i = 0; i < cnt; i++) put('B' + pickP(rng, S.val));
      }
      for (let r = 0; r < ROWS; r++) if (col[r] === '') col[r] = (c >= 1 && rng() < T.wild) ? 'W' : pickSym(rng);
      g.push(col);
    }
    return g;
  }
  // which reels show a BONUS: k of the five reels, every set equally likely
  function scatterReels(rng, k) {
    const reels = [0, 1, 2, 3, 4];
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (N - i)); const t = reels[i]; reels[i] = reels[j]; reels[j] = t; }
    return reels.slice(0, k).sort();
  }
  // way wins on an opened board (bones already WILD). Returns [{sym, n, ways, pay, base, cells}], base = pay * ways.
  // WILD substitutes for every paying symbol; a way made only of WILDs pays as the top symbol.
  function wayWins(g) {
    const cw = [0, 0, 0, 0, 0], cnt = [];
    for (let i = 0; i < REG.length; i++) cnt.push([0, 0, 0, 0, 0]);
    for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) {
      const t = g[c][r];
      if (t === 'W') cw[c]++; else { const i = IDX[t]; if (i !== undefined) cnt[i][c]++; }
    }
    let m = 0; while (m < N && cw[m] > 0) m++;           // reels covered by WILDs from the left
    const out = [];
    for (let i = 0; i < REG.length; i++) {
      let n = 0, ways = 1;
      while (n < N && cnt[i][n] + cw[n] > 0) { ways *= cnt[i][n] + cw[n]; n++; }
      if (n < 3) continue;
      if (m === n && REG[i] !== TOP) { let pw = 1; for (let c = 0; c < n; c++) pw *= cw[c]; ways -= pw; }
      if (ways <= 0) continue;
      const sym = REG[i], pay = T.pay[sym][n - 3], cells = [];
      for (let c = 0; c < n; c++) for (let r = 0; r < ROWS; r++) if (g[c][r] === sym || g[c][r] === 'W') cells.push([c, r]);
      out.push({ sym, n, ways, pay, base: pay * ways, cells });
    }
    return out;
  }
  // the multiplier of a win that passes the first `heads` heads (2 for 3 of a kind, 3 for 4 and 5 of a kind)
  function tagMult(rule, tags, heads) {
    if (rule === 'prod') { let m = 1; for (let h = 0; h < heads; h++) m *= Math.max(1, tags[h]); return m; }
    let s = 0; for (let h = 0; h < heads; h++) s += tags[h];
    return s > 0 ? s : 1;
  }

  // ---------------- one spin ----------------
  // ctx = { rng, S (state config), tags, fs }. Returns { win, capped, scatters }.
  function playSpin(ctx, ev, sofar, scat) {
    const rng = ctx.rng, S = ctx.S;
    const g = drawBoard(rng, S, scat);
    ev.push({ type: 'reveal', gameType: ctx.fs ? 'freegame' : 'basegame', board: copy(g) });
    // the heads snap up the bones, reel by reel, top to bottom
    const grabs = [];
    for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) if (g[c][r].charCodeAt(0) === 66) {
      const v = +g[c][r].slice(1), head = HEAD_OF_REEL[c];
      ctx.tags[head] += v; g[c][r] = 'W';
      grabs.push({ c, r, v, head, tag: ctx.tags[head] });
    }
    if (grabs.length) ev.push({ type: 'bones', grabs, tags: ctx.tags.slice() });
    const wins = wayWins(g);
    let win = 0, base = 0;
    if (wins.length) {
      const parts = [];
      for (const w of wins) {
        const heads = w.n === 3 ? 2 : 3;
        w.heads = heads; w.mult = tagMult(S.rule, ctx.tags, heads); w.win = w.base * w.mult;
        win += w.win; base += w.base;
        let p = parts.find(x => x.heads === heads);
        if (!p) { p = { heads, mult: w.mult, base: 0, win: 0 }; parts.push(p); }
        p.base += w.base; p.win += w.win;
      }
      ev.push({ type: 'win', wins, parts, base, spinWin: win, tags: ctx.tags.slice() });
    }
    let capped = false;
    if (sofar + win >= WINCAP) { win = WINCAP - sofar; capped = true; }
    const scatters = [];
    for (let c = 0; c < N; c++) for (let r = 0; r < ROWS; r++) if (g[c][r] === 'S') scatters.push([c, r]);
    return { win, capped, scatters };
  }

  // ---------------- free spins ----------------
  function playFree(rng, ev, kind, total) {
    const S = T.state[kind];
    const ctx = { rng, S, fs: true, tags: [S.start, S.start, S.start] };
    let left = S.spins, played = 0, fsWin = 0;
    ev.push({ type: 'fsTrigger', kind, spins: S.spins, rule: S.rule, tags: ctx.tags.slice() });
    while (left > 0) {
      left--; played++;
      ev.push({ type: 'fsSpin', left, tags: ctx.tags.slice() });
      let scat = null;
      if (kind !== 'bite') { scat = []; for (let c = 0; c < N; c++) if (rng() < T.scatter.fs) scat.push(c); }
      const r = playSpin(ctx, ev, total.v + fsWin, scat);
      fsWin += r.win;
      if (r.capped) { ev.push({ type: 'wincap', win: WINCAP }); total.capped = true; break; }
      if (r.scatters.length >= 3) {
        const add = Math.max(0, Math.min(T.retrigger, T.maxSpins - played - left));
        left += add;
        ev.push({ type: 'addSpins', add, cells: r.scatters, left });
      }
    }
    ev.push({ type: 'fsEnd', kind, win: fsWin, spins: played, tags: ctx.tags.slice() });
    total.v += fsWin;
  }

  // ---------------- a full round ----------------
  function playRound(mode, id) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    const s = Math.floor(id / STRATUM), rng = mulberry32(seedFor(mode, id));
    const ev = [], total = { v: 0, capped: false };
    let k = 0, kind = null;                    // BONUS reels on the opening spin, bonus that follows
    if (mode === 'bite') {
      if (s !== 0) throw new Error('unknown stratum');
      playFree(rng, ev, 'bite', total);        // straight into its one spin
      const pm0 = Math.min(WINCAP, total.v);
      ev.push({ type: 'finalWin', win: pm0 });
      return { id, payoutMultiplier: pm0, events: ev };
    }
    if (mode === 'mystery') {
      if (s < 0 || s > 3) throw new Error('unknown stratum');
      kind = T.mystery.kinds[s];
      ev.push({ type: 'mystery', kind, index: s });
      if (kind === 'none') {                   // v0.3.0: no bonus this time; 0, 1 or 2 BONUS reels with the base game's natural odds
        const f = scatterPmf(T.scatter.base); const x = rng() * (f[0] + f[1] + f[2]);
        k = x < f[0] ? 0 : x < f[0] + f[1] ? 1 : 2;
        kind = null;
      } else k = SCATTERS_OF[kind];
    } else if (mode === 'dinner' || mode === 'frenzy') {
      if (s !== 0) throw new Error('unknown stratum');
      kind = mode; k = SCATTERS_OF[kind];
    } else {
      if (s < 0 || s > 3) throw new Error('unknown stratum');
      if (s === 0) {                            // 0, 1 or 2 BONUS reels, with their natural odds
        const f = scatterPmf(T.scatter[mode]); let x = rng() * (f[0] + f[1] + f[2]);
        k = x < f[0] ? 0 : x < f[0] + f[1] ? 1 : 2;
      } else { k = s + 2; kind = KIND_BY_SCATTERS(k); }
    }
    const ctx = { rng, S: T.state.base, fs: false, tags: [T.state.base.start, T.state.base.start, T.state.base.start] };
    const r = playSpin(ctx, ev, 0, scatterReels(rng, k));
    total.v += r.win;
    if (r.capped) { total.capped = true; ev.push({ type: 'wincap', win: WINCAP }); }
    else if (kind) {
      ev.push({ type: 'trigger', kind, cells: r.scatters });
      playFree(rng, ev, kind, total);
    }
    const pm = Math.min(WINCAP, total.v);
    ev.push({ type: 'finalWin', win: pm });
    return { id, payoutMultiplier: pm, events: ev };
  }

  const API = { T, playRound, strata, MODES, REG, TOP, PAYTABLE: T.pay, STATE: T.state, MYSTERY: T.mystery, WINCAP, STRATUM,
    N, ROWS, HEAD_OF_REEL, SCATTERS_OF, KIND_BY_SCATTERS, wayWins, tagMult, scatterPmf };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.UnderdogEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
