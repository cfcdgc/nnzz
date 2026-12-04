/* Pachinko Oyabun game engine (AsteraBurst AB2) — the ONE source of the rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   Rules
     The board is the glass of a giant pachinko machine: a pin field, a Start tulip in the middle with a digital
     3-light display above it, and 9 pockets along the bottom. Pocket values are symmetric; the player picks the
     RISK (Low / Medium / High) and with it the value table (Low narrow, High with giant outer pockets).
     One DROP = 5 silver balls; every ball carries one fifth of the play and pays its pocket value x that fifth.
     A silver ball can fall into the Start tulip on its way down; then the 3 lights spin (the result is fixed by the
     book, the lights only show it) and the ball still falls on into a pocket:
       three different        -> nothing more
       two the same ("Reach") -> this ball's pocket pays x5
       three the same colour  -> Fever
       three gold             -> Kakuhen
     Very rarely a ball is a GOLD ball: it pays its pocket and starts Oyabun's Jackpot. A gold ball never enters
     the tulip. Features play after all 5 balls of the drop have landed, in ball order.
     Wide Tulip (ante, 1.5x the play): the Start tulip opens wider, so balls enter it more often; values unchanged.
     The risk also sets the features: Low has rarer features on the Medium values, Medium has the most frequent ones
     on the Medium values, High has rare features played on the High values (giant outer pockets). The bought
     Fever and Kakuhen use the Medium values. Feature balls are one-fifth balls too:
     Fever (also sold, 100x): 20 balls, all tulips open (balls enter Start far more often and spread to the outer
       pockets), pockets pay x2. Lights on a Start entry: two the same x5, three the same x10, three gold x10 and a
       Kakuhen follows this Fever (once per Fever).
     Kakuhen (also sold, 300x): Fever rules plus a multiplier that starts at x1 and stays for the whole round:
       every Start entry adds +1 before its ball pays, three the same colour adds +5 instead, three gold adds +1
       and then triples it; every pocket win is multiplied by it. Two the same still pays that ball x5.
     Oyabun's Jackpot (never sold): the oyabun kicks the machine: 15 gold balls, the kick throws them wide,
       pockets pay x30; Start entry: two the same x5, three the same x10. Every Jackpot pays at least 300x: if the
       15 balls pay less, the oyabun tops it up to 300x (event field tamamlama).
     Max win 10,000x the play (base bet) in every mode; a round stops when it reaches it.
   Modes: low, medium, high (1) · low_ante, medium_ante, high_ante (1.5) · fever (100) · kakuhen (300).

   Layered ids: id = layer * KATMAN_BOYU + n; katmanlar(mode) gives every layer's EXACT natural probability.
     drops (6 modes): the highest feature class among the 5 balls: dogal (none) · fever · kakuhen · jackpot. Given
       the layer the balls are drawn exactly from the conditional law (how many balls of that class, which ones, the
       others from the lower classes). Nothing is boosted.
     fever: fever (no three-gold in the Fever) · yukselme (a three-gold in the Fever: a Kakuhen follows).
     kakuhen: one layer.
     Every layer that holds a known Kakuhen (drops: the Kakuhen of the first three-gold ball; fever: the Kakuhen after
       the upgrade; kakuhen: the bought one) is split by that Kakuhen's number of three-gold balls D, which is
       Binomial(20, lale * altin) and independent of everything else: <name> (D <= 2) and <name>Ust (D >= 3).
       Given the split, D comes from the restricted binomial, its balls are uniform, the other balls are drawn given
       no three-gold. This lets the rare tripling rounds that reach the max win be sampled with enough books.

   Events (full description and examples: math/OLAYLAR.md)
     { type: 'drop', risk, ante, balls: [Ball], win }                                     the 5 balls of the drop
     { type: 'bonusStart', kind: 'fever'|'kakuhen'|'jackpot', from: 'ball'|'buy'|'fever', ball, tablo, balls, carpan }
     { type: 'bonusBall', kind, n, left, ball: Ball, carpan, win }                         one ball of a feature
     { type: 'bonusEnd', kind, balls, win, tamamlama }                                     tamamlama = Jackpot top-up
     { type: 'wincap', win }                                                               { type: 'finalWin', win }
     Ball = { i, altin, lale, makara: [3] | null, sonuc, cep, taban, cepKat, makaraKat, carpan, deger, tohum }
       taban = the pocket's printed value (1/100, x the ball's fifth); deger = the ball's win in 1/100 of the play
       = taban * cepKat * makaraKat * carpan / 5; tohum = uint32 path seed for the scene.                          */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    top: 5,                                   // balls in one drop; each carries 1/top of the play
    // pocket values by risk, pockets 0..8 (symmetric), in 1/100 of the ball's share
    val: {
      low:    [600, 400, 170, 80, 45, 80, 170, 400, 600],
      medium: [5000, 800, 200, 40, 0, 40, 200, 800, 5000],
      high:   [25000, 600, 120, 20, 0, 20, 120, 600, 25000],
    },
    // pocket chances (weights) by field state; the pins are the same at every risk
    cep: {
      alan:  [1, 19, 120, 300, 1120, 300, 120, 19, 1],        // a drop: the pins funnel to the middle "out" hole
      acik:  [40, 120, 150, 120, 140, 120, 150, 120, 40],     // Fever / Kakuhen: all tulips open, balls spread out
      tekme: [55, 150, 200, 95, 0, 95, 200, 150, 55],         // Jackpot: the kick throws the gold balls wide
    },
    lale: 0.10,                    // Start entry chance of a silver ball (Wide Tulip: risk.laleAnte)
    reach: 0.22,                   // chance of two the same on a Start entry (drops)
    // per risk: feature pocket table, three-colour / three-gold chance on a Start entry, gold ball chance per ball,
    // Start entry chance with Wide Tulip. Higher risk = rarer but bigger features (High plays them on the High table).
    risk: {
      low:    { tablo: 'medium', fever: 0.00186, kakuhen: 0.000182, altin: 1 / 750000, laleAnte: 0.355 },
      medium: { tablo: 'medium', fever: 0.0053,  kakuhen: 0.000364, altin: 1 / 150000, laleAnte: 0.233 },
      high:   { tablo: 'high',   fever: 0.0016,  kakuhen: 0.00011,  altin: 1 / 500000, laleAnte: 0.233 },
    },
    fever:   { top: 20, cepKat: 2, lale: 0.33, makara: { yok: 0.605, reach: 0.32, uc: 0.07, kakuhen: 0.005 } },
    kakuhen: { top: 20, cepKat: 2, lale: 0.195, bas: 1, makara: { yok: 0.59, reach: 0.32, uc: 0.03, altin: 0.06 }, ucEk: 5, altinKat: 3, ust: 3 },
    jackpot: { top: 15, cepKat: 30, lale: 0.30, makara: { yok: 0.60, reach: 0.32, uc: 0.08 }, taban: 30000 },
    reachKat: 5, ucKat: 10,
  };

  // ---------------- configuration ----------------
  const CEP = 9, RENK = ['C', 'M', 'Y'], SEMBOL = ['C', 'M', 'Y', 'A'];   // lights: cyan, magenta, lime, gold
  const MODES = {
    low:         { cost: 1,   label: 'Low',                risk: 'low',    ante: false },
    medium:      { cost: 1,   label: 'Medium',             risk: 'medium', ante: false },
    high:        { cost: 1,   label: 'High',               risk: 'high',   ante: false },
    low_ante:    { cost: 1.5, label: 'Low + Wide Tulip',   risk: 'low',    ante: true },
    medium_ante: { cost: 1.5, label: 'Medium + Wide Tulip', risk: 'medium', ante: true },
    high_ante:   { cost: 1.5, label: 'High + Wide Tulip',  risk: 'high',   ante: true },
    fever:       { cost: 100, label: 'Fever',              feature: 'fever' },
    kakuhen:     { cost: 300, label: 'Kakuhen',            feature: 'kakuhen' },
  };
  const BONUS_RISK = 'medium';           // the value table of the bought feature rounds
  const WINCAP = 1000000;                // 10,000x, in 1/100 of the base bet
  const KATMAN_BOYU = 10000000;          // ids of layer k: k * KATMAN_BOYU + 1 ... (k + 1) * KATMAN_BOYU

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'oyabun:' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickW = (rnd, w) => { let s = 0; for (const x of w) s += x; let x = rnd() * s, i = 0; while (i < w.length - 1 && x >= w[i]) { x -= w[i]; i++; } return i; };
  const pickD = (rnd, D) => { const k = Object.keys(D); return k[pickW(rnd, k.map(x => D[x]))]; };
  const seed32 = rnd => Math.floor(rnd() * 4294967296) >>> 0;
  const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };

  // lights for a result: 'yok' three different, 'reach' left and right the same (middle differs),
  // 'uc' three the same colour (Jackpot: any light), 'altin' three gold
  function reels(rnd, sonuc, anyGold) {
    if (sonuc === 'yok') { const s = SEMBOL.slice(); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } return s.slice(0, 3); }
    if (sonuc === 'reach') { const a = SEMBOL[Math.floor(rnd() * 4)], rest = SEMBOL.filter(x => x !== a), b = rest[Math.floor(rnd() * 3)]; return [a, b, a]; }
    if (sonuc === 'altin') return ['A', 'A', 'A'];
    const set = anyGold ? SEMBOL : RENK, a = set[Math.floor(rnd() * set.length)]; return [a, a, a];
  }
  function land(rnd, b, risk, cepW, cepKat, makaraKat, carpan) {
    b.cep = pickW(rnd, cepW); b.taban = T.val[risk][b.cep]; b.cepKat = cepKat; b.makaraKat = makaraKat; b.carpan = carpan;
    b.deger = b.taban * cepKat * makaraKat * carpan / T.top; b.tohum = seed32(rnd);
    if (!Number.isInteger(b.deger)) throw new Error('ball win is not a whole 1/100: ' + JSON.stringify(b));
    return b;
  }

  // ---------------- drops ----------------
  // ball classes, ranked: 0 plain, 1 fever, 2 kakuhen, 3 jackpot
  const SINIF = ['dogal', 'fever', 'kakuhen', 'jackpot'];
  const laleOf = (risk, ante) => (ante ? T.risk[risk].laleAnte : T.lale);
  // light chances on a Start entry in a drop of this risk (they add up to 1)
  const makaraOf = risk => { const R = T.risk[risk]; return { yok: 1 - T.reach - R.fever - R.kakuhen, reach: T.reach, fever: R.fever, kakuhen: R.kakuhen }; };
  function classProbs(risk, ante) {
    const g = T.risk[risk].altin, s = 1 - g, m = makaraOf(risk), l = laleOf(risk, ante);
    const pF = s * l * m.fever, pK = s * l * m.kakuhen, pJ = g;
    return [1 - pF - pK - pJ, pF, pK, pJ];
  }
  function ballOfClass(rnd, c, i, risk, ante) {
    const b = { i, altin: false, lale: false, makara: null, sonuc: 'yok' };
    if (c === 0) {
      const s = 1 - T.risk[risk].altin, m = makaraOf(risk), l = laleOf(risk, ante);
      const k = pickW(rnd, [s * (1 - l), s * l * m.yok, s * l * m.reach]);
      if (k > 0) { b.lale = true; b.sonuc = k === 1 ? 'yok' : 'reach'; b.makara = reels(rnd, b.sonuc); }
    } else if (c === 1) { b.lale = true; b.sonuc = 'fever'; b.makara = reels(rnd, 'uc'); }
    else if (c === 2) { b.lale = true; b.sonuc = 'kakuhen'; b.makara = reels(rnd, 'altin'); }
    else { b.altin = true; b.sonuc = 'jackpot'; }
    return land(rnd, b, risk, T.cep.alan, 1, b.sonuc === 'reach' ? T.reachKat : 1, 1);
  }
  // the classes of n balls given that the highest class is exactly c (exact conditional law)
  function throwClasses(rnd, n, c, risk, ante) {
    const P = classProbs(risk, ante), out = new Array(n).fill(0);
    if (c === 0) return out;
    let below = 0; for (let j = 0; j < c; j++) below += P[j];
    const a = P[c] / (below + P[c]);
    const w = []; for (let k = 1; k <= n; k++) w.push(binom(n, k) * Math.pow(a, k) * Math.pow(1 - a, n - k));
    const k = 1 + pickW(rnd, w);
    const idx = []; for (let i = 0; i < n; i++) idx.push(i);
    for (let i = 0; i < k; i++) { const j = i + Math.floor(rnd() * (n - i)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const chosen = new Set(idx.slice(0, k));
    for (let i = 0; i < n; i++) out[i] = chosen.has(i) ? c : pickW(rnd, P.slice(0, c));
    return out;
  }

  // ---------------- feature rounds ----------------
  // force: null natural · 'noUp' given no three-gold · 'up' forced three-gold
  function feverBall(rnd, n, upgraded, force, tablo) {
    const F = T.fever, b = { i: n - 1, altin: false, lale: false, makara: null, sonuc: 'yok' };
    let r = null;
    if (force === 'up') r = 'kakuhen';
    else if (force === 'noUp') { const k = pickW(rnd, [1 - F.lale, F.lale * F.makara.yok, F.lale * F.makara.reach, F.lale * F.makara.uc]); r = [null, 'yok', 'reach', 'uc'][k]; }
    else if (rnd() < F.lale) r = pickD(rnd, F.makara);
    let kat = 1;
    if (r) {
      b.lale = true;
      if (r === 'kakuhen' && upgraded) { b.sonuc = 'uc'; b.makara = reels(rnd, 'altin'); kat = T.ucKat; }
      else { b.sonuc = r; b.makara = reels(rnd, r === 'kakuhen' ? 'altin' : r); kat = r === 'reach' ? T.reachKat : r === 'yok' ? 1 : T.ucKat; }
    }
    return land(rnd, b, tablo, T.cep.acik, F.cepKat, kat, 1);
  }
  // three-gold balls of a Kakuhen: D ~ Binomial(top, a), a = lale * altin per ball. A layered Kakuhen is drawn given
  // D <= UST - 1 ('alt') or D >= UST ('ust'): D from the restricted binomial, its balls uniform, the others given no three-gold.
  const kakuhenA = () => T.kakuhen.lale * T.kakuhen.makara.altin;
  function kakuhenUst() { const K = T.kakuhen, a = kakuhenA(); let p = 0; for (let d = K.ust; d <= K.top; d++) p += binom(K.top, d) * Math.pow(a, d) * Math.pow(1 - a, K.top - d); return p; }
  function kakuhenPlan(rnd, force) {
    if (!force) return null;
    const K = T.kakuhen, a = kakuhenA(), ds = [], w = [];
    for (let d = 0; d <= K.top; d++) if ((force === 'ust') === (d >= K.ust)) { ds.push(d); w.push(binom(K.top, d) * Math.pow(a, d) * Math.pow(1 - a, K.top - d)); }
    const d = ds[pickW(rnd, w)], idx = []; for (let i = 1; i <= K.top; i++) idx.push(i);
    for (let i = 0; i < d; i++) { const j = i + Math.floor(rnd() * (K.top - i)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return new Set(idx.slice(0, d));
  }
  function kakuhenBall(rnd, n, M, plan, tablo) {
    const K = T.kakuhen, b = { i: n - 1, altin: false, lale: false, makara: null, sonuc: 'yok' };
    let kat = 1, r = null;
    if (!plan) { if (rnd() < K.lale) r = pickD(rnd, K.makara); }
    else if (plan.has(n)) r = 'altin';
    else { const m = K.makara, k = pickW(rnd, [1 - K.lale, K.lale * m.yok, K.lale * m.reach, K.lale * m.uc]); r = [null, 'yok', 'reach', 'uc'][k]; }
    if (r) {
      b.lale = true; b.sonuc = r; b.makara = reels(rnd, r);
      if (r === 'uc') M += K.ucEk; else M += 1;
      if (r === 'altin') M *= K.altinKat;
      if (r === 'reach') kat = T.reachKat;
    }
    return { b: land(rnd, b, tablo, T.cep.acik, K.cepKat, kat, M), M };
  }
  function jackpotBall(rnd, n, tablo) {
    const J = T.jackpot, b = { i: n - 1, altin: true, lale: false, makara: null, sonuc: 'yok' };
    let kat = 1;
    if (rnd() < J.lale) { const r = pickD(rnd, J.makara); b.lale = true; b.sonuc = r; b.makara = reels(rnd, r, true); kat = r === 'reach' ? T.reachKat : r === 'uc' ? T.ucKat : 1; }
    return land(rnd, b, tablo, T.cep.tekme, J.cepKat, kat, 1);
  }

  // ---------------- layers ----------------
  const LAYERS = {};
  function katmanlar(mode) {
    const Md = MODES[mode];
    if (!Md) throw new Error('unknown mode ' + mode);
    if (LAYERS[mode]) return LAYERS[mode];
    let list;
    if (Md.feature === 'fever') {
      const u = T.fever.lale * T.fever.makara.kakuhen, q = Math.pow(1 - u, T.fever.top);
      list = [{ ad: 'fever', olasilik: q }, { ad: 'yukselme', olasilik: 1 - q }];
    } else if (Md.feature === 'kakuhen') {
      list = [{ ad: 'kakuhen', olasilik: 1 }];
    } else {
      const P = classProbs(Md.risk, Md.ante); let S = 0, prev = 0;
      list = SINIF.map((ad, c) => { S += P[c]; const now = c === SINIF.length - 1 ? 1 : Math.pow(S, T.top), o = now - prev; prev = now; return { ad, sinif: c, olasilik: o }; });
    }
    // split the layer whose designated Kakuhen is known (its three-gold count is independent of everything else)
    const pU = kakuhenUst(), out = [];
    for (const L of list) {
      if (L.ad === 'kakuhen' || L.ad === 'yukselme') { out.push(Object.assign({}, L, { olasilik: L.olasilik * (1 - pU), kak: 'alt' })); out.push(Object.assign({}, L, { ad: L.ad + 'Ust', olasilik: L.olasilik * pU, kak: 'ust' })); }
      else out.push(L);
    }
    list = out;
    list.forEach((k, i) => { k.taban = i * KATMAN_BOYU; });
    return (LAYERS[mode] = list);
  }
  const katmanOf = (mode, id) => { const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode)[k]; if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode); return L; };

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const Md = MODES[mode], L = katmanOf(mode, id), rnd = prng(seedOf(mode, id)), events = [];
    let total = 0, capped = false;
    const queue = [];                                   // features to play: { kind, from, ball, force }

    if (Md.feature) {
      queue.push({ kind: Md.feature, from: 'buy', ball: null, tablo: BONUS_RISK, force: Md.feature === 'fever' ? (L.ad === 'fever' ? 'fever' : 'yukselme') : null, kak: L.kak || null });
    } else {
      const cls = throwClasses(rnd, T.top, L.sinif, Md.risk, Md.ante), balls = cls.map((c, i) => ballOfClass(rnd, c, i, Md.risk, Md.ante));
      const w = balls.reduce((a, b) => a + b.deger, 0); total = w;
      events.push({ type: 'drop', risk: Md.risk, ante: Md.ante, balls, win: w });
      let kak = L.kak || null;                          // the first Kakuhen ball's Kakuhen carries the layer's three-gold condition
      for (const b of balls) if (b.sonuc === 'fever' || b.sonuc === 'kakuhen' || b.sonuc === 'jackpot') { queue.push({ kind: b.sonuc, from: 'ball', ball: b.i, tablo: T.risk[Md.risk].tablo, kak: b.sonuc === 'kakuhen' ? kak : null }); if (b.sonuc === 'kakuhen') kak = null; }
    }

    const add = x => { total += x; if (total >= WINCAP) { total = WINCAP; capped = true; } };
    while (queue.length && !capped) {
      const q = queue.shift(), before = total;
      if (q.kind === 'fever') {
        const F = T.fever, u = F.lale * F.makara.kakuhen;
        let upAt = 0;                                     // 'yukselme' layer: the first three-gold ball, exact law
        if (q.force === 'yukselme') { const w = []; for (let i = 1; i <= F.top; i++) w.push(Math.pow(1 - u, i - 1) * u); upAt = 1 + pickW(rnd, w); }
        events.push({ type: 'bonusStart', kind: 'fever', from: q.from, ball: q.ball, tablo: q.tablo, balls: F.top, carpan: 1 });
        let upgraded = false, played = 0;
        for (let n = 1; n <= F.top; n++) {
          const force = q.force === 'fever' ? 'noUp' : q.force === 'yukselme' ? (n < upAt ? 'noUp' : n === upAt ? 'up' : null) : null;
          const b = feverBall(rnd, n, upgraded, force, q.tablo);
          if (b.sonuc === 'kakuhen' && !upgraded) { upgraded = true; queue.unshift({ kind: 'kakuhen', from: 'fever', ball: null, tablo: q.tablo, kak: q.force === 'yukselme' ? q.kak : null }); }
          played = n; add(b.deger);
          events.push({ type: 'bonusBall', kind: 'fever', n, left: F.top - n, ball: b, carpan: 1, win: total - before });
          if (capped) break;
        }
        if (capped) events.push({ type: 'wincap', win: WINCAP });
        events.push({ type: 'bonusEnd', kind: 'fever', balls: played, win: total - before, tamamlama: 0 });
      } else if (q.kind === 'kakuhen') {
        const K = T.kakuhen, plan = kakuhenPlan(rnd, q.kak); let M = K.bas, played = 0;
        events.push({ type: 'bonusStart', kind: 'kakuhen', from: q.from, ball: q.ball, tablo: q.tablo, balls: K.top, carpan: M });
        for (let n = 1; n <= K.top; n++) {
          const r = kakuhenBall(rnd, n, M, plan, q.tablo); M = r.M; played = n; add(r.b.deger);
          events.push({ type: 'bonusBall', kind: 'kakuhen', n, left: K.top - n, ball: r.b, carpan: M, win: total - before });
          if (capped) break;
        }
        if (capped) events.push({ type: 'wincap', win: WINCAP });
        events.push({ type: 'bonusEnd', kind: 'kakuhen', balls: played, win: total - before, tamamlama: 0 });
      } else {
        const J = T.jackpot; let played = 0;
        events.push({ type: 'bonusStart', kind: 'jackpot', from: q.from, ball: q.ball, tablo: q.tablo, balls: J.top, carpan: 1 });
        for (let n = 1; n <= J.top; n++) {
          const b = jackpotBall(rnd, n, q.tablo); played = n; add(b.deger);
          events.push({ type: 'bonusBall', kind: 'jackpot', n, left: J.top - n, ball: b, carpan: 1, win: total - before });
          if (capped) break;
        }
        let top = 0;
        if (!capped && total - before < J.taban) { top = J.taban - (total - before); add(top); }
        if (capped) events.push({ type: 'wincap', win: WINCAP });
        events.push({ type: 'bonusEnd', kind: 'jackpot', balls: played, win: total - before, tamamlama: top });
      }
    }
    events.push({ type: 'finalWin', win: total });
    return { id, payoutMultiplier: total, events };
  }

  const API = { T, CEP, SEMBOL, RENK, MODES, BONUS_RISK, WINCAP, KATMAN_BOYU, SINIF, classProbs, laleOf, makaraOf, katmanlar, katmanOf, playRound, kakuhenUst };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
