/* Moonskip engine (AsteraBurst, Burst game, verb SKIP) — the ONE source of the rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; every amount is in 1/100 of the base bet (150 = x1.5).
   Layer structure from Porcelain Panic (same studio, verified pipeline).

   Rules
     A flat stone is skipped across a lake at night. The lake has 4 stretches of 5 skips each: SHALLOWS, LILY POND,
     DEEP WATER, MOON PATH. The STONE TOTAL (x the base bet) floats above the stone and starts at x0.
     Before every skip the stone may SINK: the round ends there and the stone total is paid.
     Otherwise it touches the water and one thing happens:
       SPLASH      a plain touch: a small value is ADDED to the total.
       LILY        the ripple opens a water lily: a bigger value is ADDED (bigger in later stretches).
       GOLD LILY   the total is MULTIPLIED by x2, x3, x5 (Moon Path up to x10).
       REEDS       the stone scrapes through reeds: the total is HALVED (rounded down to 1/100 of the bet).
       (While the total is still x0 neither a gold lily nor reeds can come: that touch is a splash or a lily.)
       WAVE        a wave pushes the stone onto another line; nothing else changes.
       ROCK        the stone grazes a rock and skips on; nothing else changes.
     A stone that makes all 20 skips reaches the far shore and rings the MOON BELL: the total is multiplied by
     x2, x3, x5, x10, x100 or x1000 (Lantern Night x2, x3, x5, x10, x100; Moon Path x2, x3, x5, x10, x50) and the round ends.
     The win of a round is the total when the round ends. Max win 25,000x the base bet; reaching it ends the round.
   Throws (the player's choice, one base bet each): GENTLE sinks rarely with small values; STRONG is in between;
     WILD sinks often but finds more gold lilies.
   Lantern Night (bought, 100x): the stone glows: it has to sink THREE times to end the round (each time a lantern spark
     lifts it back up and the total stays); it never sinks in the Shallows; every value is bigger. The first skip of a bought round always opens a lily. Every Lantern Night wins.
   Moon Path (bought, 300x): one stone thrown straight onto the moon's reflection: it never sinks before the Deep Water,
     there are no splashes and no reeds (only lilies, gold lilies, waves, rocks) and the Moon Bell pays more. Every Moon Path wins.
   The aim the player drags on the water only picks the line the stone flies along on screen; it never changes a result.

   Layered ids: id = layer * KATMAN_BOYU + n. Layer = how the round ended: 0 the stone sank, 1-3 the Moon Bell
     (1 ordinary, 2 the x100 tier, 3 the top tier). Each layer enters the table with its EXACT natural probability;
     a round of a layer is an ordinary round drawn from the same rules, given that layer. Nothing is boosted.

   Events (contract: math/OLAYLAR.md)
     { type:'atis', can, x }                                   the throw (can = sinks it takes to end the round)
     { type:'bolum', s, ad }                                   a stretch starts (s 0..3)
     { type:'sekis', s, k, serit, tur, deger, x }              one skip; tur = su|nilufer|altin|saz|dalga|kaya
                                                               (deger: su/nilufer = added, altin = multiplier, else 0)
     { type:'bat', s, k, can, x }                              the stone sinks (can = sparks left, 0 = the round ends)
     { type:'can', carpan, once, x }                           the Moon Bell
     { type:'wincap', win }                                    max win reached (the round ends)
     { type:'finalWin', win }                                                                                            */
(function (root) {
  'use strict';

  const BOLUM = ['shallows', 'lilypond', 'deep', 'moonpath'];
  const ADIM = 5;
  const N = BOLUM.length * ADIM;                    // 20 skips to the Moon Bell

  // ---------------- tuning ----------------
  const SU = [                                       // splash values (1/100 bet, before the mode scale)
    { v: [5, 10, 15],  p: [0.5, 0.35, 0.15] },
    { v: [8, 15, 20],  p: [0.5, 0.35, 0.15] },
    { v: [10, 20, 30], p: [0.5, 0.35, 0.15] },
    { v: [15, 30, 45], p: [0.5, 0.35, 0.15] },
  ];
  const NILUFER = [                                  // lily values
    { v: [20, 40, 80, 150],   p: [0.42, 0.30, 0.20, 0.08] },
    { v: [30, 60, 120, 220],  p: [0.42, 0.30, 0.20, 0.08] },
    { v: [40, 80, 160, 300],  p: [0.42, 0.30, 0.20, 0.08] },
    { v: [60, 120, 240, 450], p: [0.42, 0.30, 0.20, 0.08] },
  ];
  const ALTIN = [                                    // gold lily multipliers
    { v: [2, 3], p: [0.80, 0.20] },
    { v: [2, 3], p: [0.75, 0.25] },
    { v: [2, 3, 5], p: [0.65, 0.25, 0.10] },
    { v: [2, 3, 5, 10], p: [0.55, 0.28, 0.13, 0.04] },
  ];
  // Moon Bell; kat = the layer tier of each value (1 ordinary, 2 the x100 tier, 3 the top value)
  const CAN = { v: [2, 3, 5, 10, 100, 1000], p: [0.40, 0.30, 0.17, 0.098, 0.028, 0.004], kat: [1, 1, 1, 1, 2, 3] };
  const CAN_FENER = { v: [2, 3, 5, 10, 100], p: [0.60, 0.28, 0.09, 0.027, 0.003], kat: [1, 1, 1, 2, 3] };
  const CAN_AY = { v: [2, 3, 5, 10, 50], p: [0.62, 0.27, 0.085, 0.022, 0.003], kat: [1, 1, 1, 2, 3] };

  // per throw: q = chance per skip that the stone sinks, by stretch; kaya = chance of a rock graze (no effect);
  // dokunus = shares of splash / lily / gold lily / reeds / wave among the other touches.
  const ATIS = {
    gentle: { q: [0.090, 0.140, 0.200, 0.280], kaya: 0.05, dokunus: { su: 0.52, nilufer: 0.34, altin: 0.025, saz: 0.045, dalga: 0.07 } },
    strong: { q: [0.130, 0.160, 0.200, 0.250], kaya: 0.06, dokunus: { su: 0.44, nilufer: 0.34, altin: 0.060, saz: 0.080, dalga: 0.08 } },
    wild:   { q: [0.180, 0.200, 0.220, 0.240], kaya: 0.07, dokunus: { su: 0.34, nilufer: 0.34, altin: 0.140, saz: 0.110, dalga: 0.07 } },
    fener:  { q: [0.000, 0.200, 0.250, 0.300], kaya: 0.06, dokunus: { su: 0.44, nilufer: 0.34, altin: 0.060, saz: 0.080, dalga: 0.08 } },
    ay:     { q: [0.000, 0.000, 0.260, 0.360], kaya: 0.06, dokunus: { su: 0.00, nilufer: 0.77, altin: 0.130, saz: 0.000, dalga: 0.10 } },
  };

  // ---------------- configuration ----------------
  const MODES = {
    gentle:  { cost: 1,   label: 'Gentle',        atis: 'gentle', can: 1, canTablo: CAN },
    strong:  { cost: 1,   label: 'Strong',        atis: 'strong', can: 1, canTablo: CAN },
    wild:    { cost: 1,   label: 'Wild',          atis: 'wild',   can: 1, canTablo: CAN },
    lantern: { cost: 100, label: 'Lantern Night', atis: 'fener',  can: 3, canTablo: CAN_FENER, ozel: true },
    moon:    { cost: 300, label: 'Moon Path',     atis: 'ay',     can: 1, canTablo: CAN_AY, ozel: true },
  };
  const WINCAP = 2500000;                // 25,000x, in 1/100 of the base bet
  const KATMAN_BOYU = 10000000;

  // value scale per mode, set by math/olcek-yaz.js so that the natural RTP sits next to the target (the tilt does the rest)
  const OLCEK = {gentle: 0.2854, strong: 0.2895, wild: 0.256, lantern: 8.6368, moon: 13.1895};

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'moonskip:' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickIdx = (rnd, p) => { let s = 0; for (const x of p) s += x; let x = rnd() * s, i = 0; while (i < p.length - 1 && (x >= p[i] || p[i] === 0)) { x -= p[i]; i++; } return i; };
  const pick = (rnd, D) => D.v[pickIdx(rnd, D.p)];

  // ---------------- outcome probabilities ----------------
  const canOf = mode => MODES[mode].can;
  const sinkQ = (mode, k) => ATIS[MODES[mode].atis].q[Math.floor(k / ADIM)];
  // G[k][c] = chance that the round ends by sinking, standing before skip k with c sinks so far (c < can)
  const GT = {};
  function endTable(mode) {
    if (GT[mode]) return GT[mode];
    const L = canOf(mode), G = [];
    for (let k = N; k >= 0; k--) { G[k] = []; for (let c = 0; c < L; c++) { if (k === N) { G[k][c] = 0; continue; } const q = sinkQ(mode, k); G[k][c] = q * (c + 1 >= L ? 1 : G[k + 1][c + 1]) + (1 - q) * G[k + 1][c]; } }
    return (GT[mode] = G);
  }
  function tiersOf(mode) {
    const surv = 1 - endTable(mode)[0][0], D = MODES[mode].canTablo, tot = D.p.reduce((a, b) => a + b, 0), out = [1 - surv, 0, 0, 0];
    D.p.forEach((p, i) => { out[D.kat[i]] += surv * p / tot; });
    return out;
  }

  // ---------------- layers ----------------
  const LAYERS = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (LAYERS[mode]) return LAYERS[mode];
    const TP = tiersOf(mode);
    const list = ['batti', 'can', 'can100', 'canTepe'].map((ad, t) => ({ ad, tier: t, olasilik: TP[t] }));
    list.forEach((k, i) => { k.taban = i * KATMAN_BOYU; });
    return (LAYERS[mode] = list);
  }
  const katmanOf = (mode, id) => { const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode)[k]; if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode); return L; };
  const valueOf = (mode, v) => Math.max(1, Math.round(v * OLCEK[mode]));

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const Lay = katmanOf(mode, id), M = MODES[mode], A = ATIS[M.atis], rnd = prng(seedOf(mode, id)), events = [];
    const L = canOf(mode), G = endTable(mode), ends = Lay.tier === 0;
    const D = A.dokunus, shares = [D.su, D.nilufer, D.altin, D.saz, D.dalga];
    const h = (k, c) => (c >= L ? (ends ? 1 : 0) : ends ? G[k][c] : 1 - G[k][c]);
    let x = 0, capped = false, c = 0, serit = 1, ended = false;
    const cap = () => { if (!capped && x >= WINCAP) { x = WINCAP; capped = true; events.push({ type: 'wincap', win: WINCAP }); } };

    events.push({ type: 'atis', can: L, x: 0 });
    for (let k = 0; k < N && !capped; k++) {
      const s = Math.floor(k / ADIM);
      if (k % ADIM === 0) events.push({ type: 'bolum', s, ad: BOLUM[s] });
      const q = sinkQ(mode, k);
      if (q > 0 && rnd() < q * h(k + 1, c + 1) / h(k, c)) {
        c++; events.push({ type: 'bat', s, k, can: L - c, x });
        if (c >= L) { ended = true; break; }
        continue;
      }
      if (M.ozel && k === 0) { const v = valueOf(mode, pick(rnd, NILUFER[0])); x += v; events.push({ type: 'sekis', s, k, serit, tur: 'nilufer', deger: v, x: Math.min(x, WINCAP) }); continue; }
      if (rnd() < A.kaya) { events.push({ type: 'sekis', s, k, serit, tur: 'kaya', deger: 0, x }); continue; }
      const t = pickIdx(rnd, x === 0 ? [shares[0], shares[1], 0, 0, shares[4]] : shares);
      if (t === 0) { const v = valueOf(mode, pick(rnd, SU[s])); x += v; events.push({ type: 'sekis', s, k, serit, tur: 'su', deger: v, x: Math.min(x, WINCAP) }); }
      else if (t === 1) { const v = valueOf(mode, pick(rnd, NILUFER[s])); x += v; events.push({ type: 'sekis', s, k, serit, tur: 'nilufer', deger: v, x: Math.min(x, WINCAP) }); }
      else if (t === 2) { const m = pick(rnd, ALTIN[s]); x *= m; events.push({ type: 'sekis', s, k, serit, tur: 'altin', deger: m, x: Math.min(x, WINCAP) }); }
      else if (t === 3) { x = Math.floor(x / 2); events.push({ type: 'sekis', s, k, serit, tur: 'saz', deger: 0, x }); }
      else { serit = (serit + (rnd() < 0.5 ? 1 : 2)) % 3; events.push({ type: 'sekis', s, k, serit, tur: 'dalga', deger: 0, x }); }
      cap();
    }
    if (!ended && !capped) {
      if (ends) throw new Error('layer mismatch ' + mode + ' ' + id);
      const T = M.canTablo, TT = { v: T.v.filter((_, i) => T.kat[i] === Lay.tier), p: T.p.filter((_, i) => T.kat[i] === Lay.tier) };
      const m = pick(rnd, TT), once = x; x *= m;
      events.push({ type: 'can', carpan: m, once, x: Math.min(x, WINCAP) }); cap();
    }
    events.push({ type: 'finalWin', win: x });
    return { id, payoutMultiplier: x, events };
  }

  const API = { BOLUM, ADIM, N, SU, NILUFER, ALTIN, CAN, CAN_FENER, CAN_AY, ATIS, MODES, OLCEK, WINCAP, KATMAN_BOYU, katmanlar, katmanOf, tiersOf, canOf, valueOf, playRound };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
