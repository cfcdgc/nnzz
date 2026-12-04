/* Porcelain Panic engine (AsteraBurst, physical-run Burst, verb CHARGE) — the ONE source of the rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; every amount is in 1/100 of the base bet (150 = x1.5).

   Rules
     A bull is let into an antique porcelain shop and charges down the aisle. The aisle has 4 sections of 6 steps each:
     TEACUPS, PLATES, VASES, IMPERIAL HALL. The RUN TOTAL (x the base bet) floats above the bull and starts at x0.
     At every step one thing happens:
       SHELF   the bull smashes a shelf: its value is ADDED to the run total (bigger in later sections).
       GOLD VASE the run total is MULTIPLIED by x2, x3, x5 (Imperial Hall up to x10).
       CRACKED PLATE the bull slips on a cheap plate: the run total is HALVED (rounded down to 1/100 of the bet).
       (While the run total is still x0 neither a gold vase nor a cracked plate can come: that step is a shelf or a banana.)
       BANANA  the bull skids into the next lane; nothing else changes.
       SHOPKEEPER she steps into the aisle with her broom. Either the bull barrels past her (the run goes on) or she stops him:
               the run ends there and the run total is paid.
     A bull that gets through all 24 steps reaches the THRONE at the end of the Imperial Hall and smashes the GRAND MING VASE:
     the run total is multiplied by x3, x5, x10, x100 or x500 (Stampede x2, x3, x5, x10, x50) and the run ends.
     The win of a round is the run total when the run ends. Max win 10,000x the base bet; reaching it ends the round.
   Tempers (the player's choice, one base bet each): CALM runs long with small shelves; ANGRY is in between; RAGING meets the
     shopkeeper often but smashes bigger shelves and finds more gold vases.
   Stampede (bought, 100x): the red cape gets the bull back on his feet: the shopkeeper has to stop him THREE times to end
     the run (the run total stays); she never appears in the Teacups; every shelf is worth more. Every Stampede wins.

   Layered ids ("katmanli kimlikler"): id = layer * KATMAN_BOYU + n. Layer = how the run ended: 0 the shopkeeper ended it,
     1-3 the Grand Vase at the throne (1 ordinary, 2 x100 / Stampede x10, 3 x500 / Stampede x50). Each layer enters the table
     with its EXACT natural probability; a round of a layer is an ordinary round drawn from the same rules, given that layer.
     Nothing is boosted.

   Events (contract: math/OLAYLAR.md)
     { type:'kosu', can, x }                                                the run starts (can = stops it takes to end it)
     { type:'bolum', s, ad }                                                a section starts (s 0..3)
     { type:'adim', s, k, serit, tur, deger, x }                            one step; tur = raf|vazo|catlak|muz|teyze
                                                                            (deger: raf = added, vazo = multiplier, else 0)
     { type:'dur', s, k, can, x }                                           the shopkeeper stops the bull (can = lives left,
                                                                            0 = the run ends)
     { type:'taht', carpan, once, x }                                       the throne: Grand Ming Vase
     { type:'wincap', win }                                                 max win reached (the round ends)
     { type:'finalWin', win }                                                                                            */
(function (root) {
  'use strict';

  const BOLUM = ['teacups', 'plates', 'vases', 'imperial'];
  const ADIM = 6;                                   // steps per section
  const N = BOLUM.length * ADIM;                    // 24 steps to the throne

  // ---------------- tuning ----------------
  // raf: value tables in 1/100 of the base bet before the temper scale; vazo: multipliers.
  const RAF = [
    { v: [10, 20, 30, 50],          p: [0.40, 0.30, 0.20, 0.10] },
    { v: [15, 30, 45, 75],          p: [0.40, 0.30, 0.20, 0.10] },
    { v: [20, 40, 60, 100],         p: [0.40, 0.30, 0.20, 0.10] },
    { v: [30, 60, 90, 150],         p: [0.40, 0.30, 0.20, 0.10] },
  ];
  const VAZO = [
    { v: [2, 3], p: [0.80, 0.20] },
    { v: [2, 3], p: [0.80, 0.20] },
    { v: [2, 3, 5], p: [0.70, 0.22, 0.08] },
    { v: [2, 3, 5], p: [0.60, 0.30, 0.10] },
  ];
  // Grand Ming Vase at the throne; kat = the layer tier of each value (1 ordinary, 2 x100, 3 the top value)
  const TAHT = { v: [3, 5, 10, 100, 500], p: [0.55, 0.30, 0.12, 0.028, 0.002], kat: [1, 1, 1, 2, 3] };
  const TAHT_ST = { v: [2, 3, 5, 10, 50], p: [0.60, 0.28, 0.09, 0.025, 0.005], kat: [1, 1, 1, 2, 3] };   // Stampede

  // per temper: q = chance per step that the shopkeeper STOPS the bull, by section; gecis = chance she appears and the bull
  // gets past; adim = shares of shelf / gold vase / cracked plate / banana among the other steps; olcek = shelf scale.
  const OFKE = {
    calm:   { q: [0.100, 0.140, 0.200, 0.300], gecis: 0.04, adim: { raf: 0.84, vazo: 0.030, catlak: 0.06, muz: 0.07 }, olcek: 1.00 },
    angry:  { q: [0.150, 0.180, 0.210, 0.240], gecis: 0.06, adim: { raf: 0.76, vazo: 0.060, catlak: 0.09, muz: 0.09 }, olcek: 1.00 },
    raging: { q: [0.200, 0.220, 0.240, 0.260], gecis: 0.08, adim: { raf: 0.66, vazo: 0.140, catlak: 0.12, muz: 0.08 }, olcek: 1.00 },
  };
  const STAMPEDE = { ofke: 'calm', can: 3, korumali: 1, olcek: 1.00 };    // can: stops it takes; korumali: sections without her

  // ---------------- configuration ----------------
  const MODES = {
    calm:        { cost: 1,   label: 'Calm',                 ofke: 'calm' },
    angry:       { cost: 1,   label: 'Angry',                ofke: 'angry' },
    raging:      { cost: 1,   label: 'Raging',               ofke: 'raging' },
    stampede:    { cost: 100, label: 'Stampede',             ofke: STAMPEDE.ofke, stampede: true },
  };
  const WINCAP = 1000000;                // 10,000x, in 1/100 of the base bet
  const KATMAN_BOYU = 10000000;

  // shelf scale per mode, set by math/olcek.js so that the natural RTP sits next to the target (the tilt does the rest)
  const OLCEK = {calm: 0.484, angry: 0.6523, raging: 0.7796, stampede: 11.085};

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'porcelain:' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickIdx = (rnd, p) => { let s = 0; for (const x of p) s += x; let x = rnd() * s, i = 0; while (i < p.length - 1 && (x >= p[i] || p[i] === 0)) { x -= p[i]; i++; } return i; };
  const pick = (rnd, D) => D.v[pickIdx(rnd, D.p)];

  // ---------------- run outcome probabilities ----------------
  // the run ends when the shopkeeper has stopped the bull `can` times (1 in the base game; Stampede: the red cape gets him
  // back on his feet, 3 lives) or when he reaches the throne after step N.
  const canOf = mode => (MODES[mode].stampede ? STAMPEDE.can : 1);
  function stopQ(mode, k) {
    const M = MODES[mode], O = OFKE[M.ofke], s = Math.floor(k / ADIM);
    if (M.stampede && s < STAMPEDE.korumali) return 0;
    return O.q[s];
  }
  const tahtOf = mode => (MODES[mode].stampede ? TAHT_ST : TAHT);
  // G[k][c] = chance that the run ends at the shopkeeper, standing before step k with c stops so far (c < can)
  const GT = {};
  function endTable(mode) {
    if (GT[mode]) return GT[mode];
    const L = canOf(mode), G = [];
    for (let k = N; k >= 0; k--) { G[k] = []; for (let c = 0; c < L; c++) { if (k === N) { G[k][c] = 0; continue; } const q = stopQ(mode, k); G[k][c] = q * (c + 1 >= L ? 1 : G[k + 1][c + 1]) + (1 - q) * G[k + 1][c]; } }
    return (GT[mode] = G);
  }
  // round tiers: 0 the shopkeeper ended the run, else the tier (kat) of the Grand Vase broken at the throne
  function tiersOf(mode) {
    const surv = 1 - endTable(mode)[0][0], D = tahtOf(mode), tot = D.p.reduce((a, b) => a + b, 0), out = [1 - surv, 0, 0, 0];
    D.p.forEach((p, i) => { out[D.kat[i]] += surv * p / tot; });
    return out;
  }

  // ---------------- layers ----------------
  const LAYERS = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (LAYERS[mode]) return LAYERS[mode];
    const TP = tiersOf(mode);
    const list = ['durdu', 'taht', 'taht100', 'tahtTepe'].map((ad, t) => ({ ad, tier: t, olasilik: TP[t] }));
    list.forEach((k, i) => { k.taban = i * KATMAN_BOYU; });
    return (LAYERS[mode] = list);
  }
  const katmanOf = (mode, id) => { const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode)[k]; if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode); return L; };

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const Lay = katmanOf(mode, id), M = MODES[mode], O = OFKE[M.ofke], rnd = prng(seedOf(mode, id)), events = [];
    const L = canOf(mode), G = endTable(mode), ends = Lay.tier === 0;
    const sc = OLCEK[mode] * (M.stampede ? STAMPEDE.olcek : O.olcek);
    const A = O.adim;
    const shares = [A.raf, A.vazo, A.catlak, A.muz];
    // chance of the layer's outcome from state (k, c)
    const h = (k, c) => (c >= L ? (ends ? 1 : 0) : ends ? G[k][c] : 1 - G[k][c]);
    let x = 0, capped = false, c = 0, serit = 1, ended = false;
    const cap = () => { if (!capped && x >= WINCAP) { x = WINCAP; capped = true; events.push({ type: 'wincap', win: WINCAP }); } };

    events.push({ type: 'kosu', can: L, x: 0 });
    for (let k = 0; k < N && !capped; k++) {
      const s = Math.floor(k / ADIM);
      if (k % ADIM === 0) events.push({ type: 'bolum', s, ad: BOLUM[s] });
      const q = stopQ(mode, k);
      // the shopkeeper stops the bull here? (exact conditional on the layer)
      if (q > 0 && rnd() < q * h(k + 1, c + 1) / h(k, c)) {
        c++; events.push({ type: 'dur', s, k, can: L - c, x });
        if (c >= L) { ended = true; break; }
        continue;
      }
      // she can still appear and be passed (only where she can stop the bull at all)
      if (q > 0 && rnd() < O.gecis) { events.push({ type: 'adim', s, k, serit, tur: 'teyze', deger: 0, x }); continue; }
      const t = pickIdx(rnd, x === 0 ? [shares[0], 0, 0, shares[3]] : shares);   // nothing to multiply or halve yet: no gold vase / cracked plate
      if (t === 0) { const v = Math.max(1, Math.round(pick(rnd, RAF[s]) * sc)); x += v; events.push({ type: 'adim', s, k, serit, tur: 'raf', deger: v, x: Math.min(x, WINCAP) }); }
      else if (t === 1) { const m = pick(rnd, VAZO[s]); x *= m; events.push({ type: 'adim', s, k, serit, tur: 'vazo', deger: m, x: Math.min(x, WINCAP) }); }
      else if (t === 2) { x = Math.floor(x / 2); events.push({ type: 'adim', s, k, serit, tur: 'catlak', deger: 0, x }); }
      else { serit = (serit + (rnd() < 0.5 ? 1 : 2)) % 3; events.push({ type: 'adim', s, k, serit, tur: 'muz', deger: 0, x }); }
      cap();
    }
    if (!ended && !capped) {
      if (ends) throw new Error('layer mismatch ' + mode + ' ' + id);
      const D = tahtOf(mode), TT = { v: D.v.filter((_, i) => D.kat[i] === Lay.tier), p: D.p.filter((_, i) => D.kat[i] === Lay.tier) };
      const m = pick(rnd, TT), once = x; x *= m;
      events.push({ type: 'taht', carpan: m, once, x: Math.min(x, WINCAP) }); cap();
    }
    events.push({ type: 'finalWin', win: x });
    return { id, payoutMultiplier: x, events };
  }

  const API = { BOLUM, ADIM, N, RAF, VAZO, TAHT, TAHT_ST, OFKE, STAMPEDE, MODES, OLCEK, WINCAP, KATMAN_BOYU, katmanlar, katmanOf, tiersOf, canOf, playRound };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
