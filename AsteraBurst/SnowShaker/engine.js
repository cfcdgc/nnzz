/* Snow Shaker engine (AsteraBurst, Burst game, verb SHAKE) — the ONE source of the rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; every amount is in 1/100 of the base bet (150 = x1.5).

   Rules
     A snow globe holds a tiny winter town: 12 houses, a clock tower and a fir tree with a star. One round = one shake.
     The snow swirls, then the flakes that matter settle one after another (how many depends on the shake). The TOWN TOTAL
     (x the base bet, on the brass plaque) starts at x0. Each settling flake does one thing:
       ROOF        it lands on a dark roof: that window lights up and its value is ADDED to the total
                   (once every window is lit, it lands on a lit roof and adds its value there).
       GOLD FLAKE  it lands on a lit roof: the total is MULTIPLIED by x2, x3, x5 (Wild up to x25).
       CLOCK       it lands on the clock tower: the tower chimes, the total is DOUBLED (once per shake; Music Box: every time).
       GUST        a gust blows the snow off half of the lit roofs (rounded up): they go dark and the total is HALVED
                   (rounded down to 1/100 of the bet).
       GLASS       it melts on the glass; nothing changes.
       (While the total is x0 only roofs and glass can come.)
     After the last flake, the STAR OF THE TOWN can light: a golden flake settles on the tree star, it ADDS x1 to the total
     and then MULTIPLIES it by x5, x10, x25, x100, x1000 or x25,000 (Blizzard and Music Box: x2, x3, x5, x10, x50). Its chance is
     fixed per mode and does not depend on anything else in the round.
     The win of a round is the total after the last flake (and the star). Max win 25,000x the base bet; reaching it ends the round.
   Shakes (the player's choice, one base bet each): LIGHT settles many flakes with few gold ones; HARD is in between;
     WILD settles few flakes but many gold flakes and gusts.
   Blizzard (bought, 100x): three shakes in one round; lit windows stay lit and the total carries over; no gusts.
   Music Box (bought, 300x): one long shake (10-15 flakes), the clock tower can chime again and again, no gusts.
   In both the first flake always lights a window: every bought round wins.
   Shaking the globe by hand (drag) is only for show; it never changes a result.

   Layered ids: id = layer * KATMAN_BOYU + n. Layer 0 no star, 1 the star (ordinary multipliers), 2 the star x100 tier
     (x50 in bought rounds), 3 the top star value. Each layer enters the table with its EXACT natural probability.

   Events (contract: math/OLAYLAR.md)
     { type:'salla', n, of, x }                                   a shake starts (n 0.., of = shakes in the round)
     { type:'kar', n, i, tur, ev, deger, sonen, x }               one flake; tur = ev|altin|kule|ruzgar|cam; ev = house 0..11
                                                                  (-1 none); deger: ev = added, altin/kule = multiplier;
                                                                  sonen = houses that went dark (gust), else []
     { type:'yildiz', carpan, once, x }                           the Star of the Town (once = total before, x = after)
     { type:'wincap', win }
     { type:'finalWin', win }                                                                                            */
(function (root) {
  'use strict';

  const EVLER = 12;
  // ---------------- tuning ----------------
  const EV = { v: [10, 20, 40, 80, 150, 400, 1000], p: [0.36, 0.28, 0.18, 0.11, 0.045, 0.02, 0.005] };      // window values (1/100 bet, before the scale)
  const ALTIN = { v: [2, 3, 5], p: [0.72, 0.21, 0.07] };
  const ALTIN_W = { v: [2, 3, 5, 10, 25], p: [0.60, 0.24, 0.10, 0.045, 0.015] };
  const YILDIZ = { v: [5, 10, 25, 100, 1000, 25000], p: [0.45, 0.30, 0.16, 0.07, 0.01995, 0.00005], kat: [1, 1, 1, 2, 3, 3] };
  const YILDIZ_AL = { v: [2, 3, 5, 10, 50], p: [0.55, 0.28, 0.13, 0.035, 0.005], kat: [1, 1, 1, 2, 3] };
  const YILDIZ_EK = 100;               // the star adds x1 before multiplying

  // per shake: kar = [min, max] flakes that matter (uniform); pay = shares of roof / gold / clock / gust / glass;
  // yildiz = chance of the Star of the Town per round.
  const SALLAMA = {
    light: { kar: [3, 9],   pay: { ev: 0.74, altin: 0.050, kule: 0.030, ruzgar: 0.080, cam: 0.100 }, altin: ALTIN,   yildiz: 1 / 110 },
    hard:  { kar: [2, 8],   pay: { ev: 0.64, altin: 0.090, kule: 0.040, ruzgar: 0.110, cam: 0.120 }, altin: ALTIN,   yildiz: 1 / 130 },
    wild:  { kar: [1, 7],   pay: { ev: 0.52, altin: 0.160, kule: 0.050, ruzgar: 0.130, cam: 0.140 }, altin: ALTIN_W, yildiz: 1 / 160 },
    blizzard: { kar: [5, 9], pay: { ev: 0.76, altin: 0.090, kule: 0.050, ruzgar: 0, cam: 0.100 }, altin: ALTIN, yildiz: 1 / 24 },
    music:    { kar: [10, 15], pay: { ev: 0.70, altin: 0.080, kule: 0.120, ruzgar: 0, cam: 0.100 }, altin: ALTIN, yildiz: 1 / 12, kuleHep: true },
  };

  // ---------------- configuration ----------------
  const MODES = {
    light:    { cost: 1,   label: 'Light',     sallama: 'light', tur: 1, yildizTablo: YILDIZ },
    hard:     { cost: 1,   label: 'Hard',      sallama: 'hard',  tur: 1, yildizTablo: YILDIZ },
    wild:     { cost: 1,   label: 'Wild',      sallama: 'wild',  tur: 1, yildizTablo: YILDIZ },
    blizzard: { cost: 100, label: 'Blizzard',  sallama: 'blizzard', tur: 3, yildizTablo: YILDIZ_AL, ozel: true },
    music:    { cost: 300, label: 'Music Box', sallama: 'music',    tur: 1, yildizTablo: YILDIZ_AL, ozel: true },
  };
  const WINCAP = 2500000;                // 25,000x, in 1/100 of the base bet
  const KATMAN_BOYU = 10000000;

  // value scale per mode, set by math/olcek-yaz.js so that the natural RTP sits next to the target (the tilt does the rest)
  const OLCEK = {light: 0.2013, hard: 0.2651, wild: 0.2419, blizzard: 1.515, music: 12.6994};

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'snowshaker:' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickIdx = (rnd, p) => { let s = 0; for (const x of p) s += x; let x = rnd() * s, i = 0; while (i < p.length - 1 && (x >= p[i] || p[i] === 0)) { x -= p[i]; i++; } return i; };
  const pick = (rnd, D) => D.v[pickIdx(rnd, D.p)];
  const randInt = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));

  // ---------------- layers ----------------
  function tiersOf(mode) {
    const M = MODES[mode], p = SALLAMA[M.sallama].yildiz, D = M.yildizTablo, tot = D.p.reduce((a, b) => a + b, 0), out = [1 - p, 0, 0, 0];
    D.p.forEach((q, i) => { out[D.kat[i]] += p * q / tot; });
    return out;
  }
  const LAYERS = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (LAYERS[mode]) return LAYERS[mode];
    const TP = tiersOf(mode);
    const list = ['yildizsiz', 'yildiz', 'yildiz100', 'yildizTepe'].map((ad, t) => ({ ad, tier: t, olasilik: TP[t] }));
    list.forEach((k, i) => { k.taban = i * KATMAN_BOYU; });
    return (LAYERS[mode] = list);
  }
  const katmanOf = (mode, id) => { const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode)[k]; if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode); return L; };
  const valueOf = (mode, v) => Math.max(1, Math.round(v * OLCEK[mode]));

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const Lay = katmanOf(mode, id), M = MODES[mode], S = SALLAMA[M.sallama], rnd = prng(seedOf(mode, id)), events = [];
    const P = S.pay, shares = [P.ev, P.altin, P.kule, P.ruzgar, P.cam], TUR = ['ev', 'altin', 'kule', 'ruzgar', 'cam'];
    const lit = new Array(EVLER).fill(false);
    let x = 0, capped = false, i = 0;
    const cap = () => { if (!capped && x >= WINCAP) { x = WINCAP; capped = true; events.push({ type: 'wincap', win: WINCAP }); } };
    for (let n = 0; n < M.tur && !capped; n++) {
      events.push({ type: 'salla', n, of: M.tur, x: Math.min(x, WINCAP) });
      const F = randInt(rnd, S.kar[0], S.kar[1]);
      let chimed = false;
      for (let f = 0; f < F && !capped; f++, i++) {
        const litList = []; for (let h = 0; h < EVLER; h++) if (lit[h]) litList.push(h);
        let t;
        if (M.ozel && i === 0) t = 0;
        else {
          const sh = shares.slice();
          if (x === 0) { sh[1] = 0; sh[2] = 0; sh[3] = 0; }
          if (chimed && !S.kuleHep) sh[2] = 0;
          if (!litList.length) { sh[1] = 0; sh[3] = 0; }
          t = pickIdx(rnd, sh);
        }
        const tur = TUR[t];
        if (tur === 'ev') {
          const dark = []; for (let h = 0; h < EVLER; h++) if (!lit[h]) dark.push(h);
          const ev = dark.length ? dark[Math.floor(rnd() * dark.length)] : litList[Math.floor(rnd() * litList.length)];
          const v = valueOf(mode, pick(rnd, EV)); lit[ev] = true; x += v;
          events.push({ type: 'kar', n, i, tur, ev, deger: v, sonen: [], x: Math.min(x, WINCAP) });
        } else if (tur === 'altin') {
          const ev = litList[Math.floor(rnd() * litList.length)], m = pick(rnd, S.altin); x *= m;
          events.push({ type: 'kar', n, i, tur, ev, deger: m, sonen: [], x: Math.min(x, WINCAP) });
        } else if (tur === 'kule') {
          chimed = true; x *= 2;
          events.push({ type: 'kar', n, i, tur, ev: -1, deger: 2, sonen: [], x: Math.min(x, WINCAP) });
        } else if (tur === 'ruzgar') {
          const pool = litList.slice(), k = Math.ceil(pool.length / 2), sonen = [];
          for (let j = 0; j < k; j++) { const at = Math.floor(rnd() * pool.length); sonen.push(pool[at]); pool.splice(at, 1); }
          sonen.sort((a, b) => a - b); for (const h of sonen) lit[h] = false; x = Math.floor(x / 2);
          events.push({ type: 'kar', n, i, tur, ev: -1, deger: 0, sonen, x });
        } else {
          events.push({ type: 'kar', n, i, tur, ev: -1, deger: 0, sonen: [], x: Math.min(x, WINCAP) });
        }
        cap();
      }
    }
    if (Lay.tier > 0 && !capped) {
      const T = M.yildizTablo, TT = { v: T.v.filter((_, k) => T.kat[k] === Lay.tier), p: T.p.filter((_, k) => T.kat[k] === Lay.tier) };
      const m = pick(rnd, TT), once = x; x = (x + YILDIZ_EK) * m;
      events.push({ type: 'yildiz', carpan: m, once, x: Math.min(x, WINCAP) }); cap();
    }
    events.push({ type: 'finalWin', win: x });
    return { id, payoutMultiplier: x, events };
  }

  const API = { EVLER, EV, ALTIN, ALTIN_W, YILDIZ, YILDIZ_AL, YILDIZ_EK, SALLAMA, MODES, OLCEK, WINCAP, KATMAN_BOYU, katmanlar, katmanOf, tiersOf, valueOf, playRound };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
