/* Matryoshka Agent engine (AsteraBurst AB3, box-opening Burst, verb OPEN) — the ONE source of the rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier is in 1/100 of the base bet (1150 = 11.5x).

   Rules
     The table holds 1, 5 or 10 nested dolls, one base bet each. Every doll is opened shell by shell (1-6 shells).
     Every opened shell shows a value plate: blank, or x0.1 ... x10 (gold dolls up to x25); deeper shells are blank less often.
     A doll wins (sum of its plates) x its doll multiplier. Ordinary dolls x1; the black DOUBLE AGENT doll x2, x3 or x5.
     A GOLD doll uses the gold plate table (larger plates, fewer blanks) and tends to have more shells.
     The face of an ordinary doll (general, ballerina, cipher clerk, cosmonaut) is only a picture: it never changes a value.
     MICROFILM can come out of the innermost shell (black dolls hide it more often than ordinary dolls). After the table is
     opened, a microfilm leads to a special round; the doll it came out of chooses which one:
       1-4 shells -> SAFEHOUSE · 5-6 shells -> DEEP COVER · a GOLD doll with 6 shells -> RED SQUARE (never sold).
     Several microfilms in one round: the strongest special round they point to is played (one per table round).
     Special rounds (one round, 8 dolls opened one after the other): every opened shell adds 1 to the FILE multiplier;
     every doll wins (sum of its plates) x doll multiplier x FILE (after its own shells). No blank plates in special rounds.
       SAFEHOUSE  : FILE starts at x1; ordinary / double agent / gold dolls, 1-6 shells.
       DEEP COVER : FILE starts at x3; every doll has at least 4 shells; plates up to x100.
       RED SQUARE : FILE starts at x3; 8 gold dolls with 6 shells each, every plate x0.5 or more
                    -> the smallest possible Red Square wins RS_TABAN (720x), always above 300x.
     In a Safehouse or a Deep Cover a GOLD doll with 6 shells can hide microfilm: Red Square follows that special round.
     Max win 10,000x the base bet per round, in every mode; reaching it ends the round.
   Modes: base (1, 1 doll) · x5 (5, 5 dolls) · x10 (10, 10 dolls) · base_ante / x5_ante / x10_ante (1.5 per doll,
          "Double Agents": black dolls come more often; every value table is the same) · safehouse (100: a Safehouse) ·
          deepcover (300: a Deep Cover). Red Square is never sold.

   Layered ids ("katmanli kimlikler"): id = layer * KATMAN_BOYU + n. A layer is the chain of special rounds a round plays
     (masa = none, safehouse, safehouse_rs = Safehouse then Red Square, deepcover, deepcover_rs, redsquare), with its EXACT
     natural probability. A round of a rare layer is an ordinary round drawn from the same rules, given that chain.
     Nothing is boosted.

   Events (field names are the contract of math/OLAYLAR.md):
     { type: 'masa', gameType: 'basegame'|'safehouse'|'deepcover'|'redsquare', dosya|null, bebekler: [{ i, yuz, siyah, altin }], sira }
     { type: 'bebek', gameType, i, yuz, siyah, altin, katmanlar: [{ k, deger, levha, dosya|null }], ciftAjan, mikrofilm,
       toplam, dosya|null, odeme, kazanc }
     { type: 'tetik', kind, gameType, kaynak, bebekler }
     { type: 'ozelBasla', kind, bebek, dosya }      { type: 'wincap', win }      { type: 'ozelBitti', kind, win, dosya }
     { type: 'finalWin', win }                                                                                            */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    yuzler: ['general', 'balerin', 'sifreci', 'kozmonot'],
    masa: {                                          // the table round
      tur:     { v: ['normal', 'siyah', 'altin'], p: [0.914, 0.08, 0.006] },
      turAnte: { v: ['normal', 'siyah', 'altin'], p: [0.564, 0.43, 0.006] },     // Double Agents: only black dolls change
      katman: {                                      // shells 1..6
        normal: [0.36, 0.25, 0.18, 0.12, 0.06, 0.03],
        siyah:  [0.36, 0.25, 0.18, 0.12, 0.06, 0.03],
        altin:  [0, 0.08, 0.17, 0.25, 0.27, 0.23],
      },
      mikrofilm: {                                   // chance of microfilm in the innermost shell, by shells 1..6
        normal: [0.0045, 0.0045, 0.0045, 0.0045, 0.001, 0.001],
        siyah:  [0.0135, 0.0135, 0.0135, 0.0135, 0.003, 0.003],
        altin:  [0.0045, 0.0045, 0.0045, 0.0045, 0.0045, 0.0045],
      },
      bos: [0.8, 0.7, 0.6, 0.5, 0.4, 0.3],           // blank plate chance by shell depth 1..6 (ordinary, double agent)
      bosAltin: [0.4, 0.35, 0.3, 0.25, 0.2, 0.15],
      levha: { v: [10, 20, 30, 50, 100, 200, 500, 1000], p: [0.36, 0.24, 0.14, 0.11, 0.08, 0.045, 0.02, 0.005] },
      levhaAltin: { v: [50, 100, 200, 300, 500, 1000, 2500], p: [0.3, 0.27, 0.18, 0.1, 0.09, 0.045, 0.015] },
      ciftAjan: { v: [2, 3, 5], p: [0.62, 0.3, 0.08] },
    },
    safehouse: {
      bebek: 8, dosya: 1,
      tur: { v: ['normal', 'siyah', 'altin'], p: [0.82, 0.14, 0.04] },
      katman: {
        normal: [0.36, 0.25, 0.18, 0.12, 0.06, 0.03],
        siyah:  [0.36, 0.25, 0.18, 0.12, 0.06, 0.03],
        altin:  [0, 0.08, 0.17, 0.25, 0.27, 0.23],
      },
      levha: { v: [10, 20, 30, 50, 100, 200, 500, 1000], p: [0.66, 0.185, 0.08, 0.04, 0.02, 0.009, 0.0035, 0.0025] },
      levhaAltin: { v: [50, 100, 200, 300, 500, 1000, 2500], p: [0.45, 0.27, 0.14, 0.07, 0.045, 0.02, 0.005] },
      ciftAjan: { v: [2, 3, 5], p: [0.62, 0.3, 0.08] },
      mikrofilm: 0.012,                               // a gold doll with 6 shells hides microfilm -> Red Square follows
    },
    deepcover: {
      bebek: 8, dosya: 3,
      tur: { v: ['normal', 'siyah', 'altin'], p: [0.83, 0.14, 0.03] },
      katman: {
        normal: [0, 0, 0, 0.7, 0.22, 0.08],
        siyah:  [0, 0, 0, 0.7, 0.22, 0.08],
        altin:  [0, 0, 0, 0.35, 0.35, 0.3],
      },
      levha: { v: [10, 20, 30, 50, 100, 200, 500, 1000, 10000], p: [0.703, 0.16, 0.068, 0.035, 0.019, 0.0085, 0.004, 0.002, 0.0005] },
      levhaAltin: { v: [50, 100, 200, 300, 500, 1000, 2500, 10000], p: [0.45, 0.27, 0.14, 0.07, 0.045, 0.02, 0.004, 0.001] },
      ciftAjan: { v: [2, 3, 5], p: [0.62, 0.3, 0.08] },
      mikrofilm: 0.03,
    },
    redsquare: {
      bebek: 8, dosya: 3,
      levhaAltin: { v: [50, 100, 200, 300, 500, 1000, 2500, 10000, 25000], p: [0.71, 0.17, 0.066, 0.026, 0.013, 0.008, 0.0035, 0.0028, 0.0007] },
    },
  };

  // ---------------- configuration ----------------
  const MODES = {
    base:      { cost: 1,   label: '1 doll',                  bebek: 1 },
    x5:        { cost: 5,   label: '5 dolls',                 bebek: 5 },
    x10:       { cost: 10,  label: '10 dolls',                bebek: 10 },
    base_ante: { cost: 1.5, label: '1 doll, Double Agents',   bebek: 1, ante: true },
    x5_ante:   { cost: 7.5, label: '5 dolls, Double Agents',  bebek: 5, ante: true },
    x10_ante:  { cost: 15,  label: '10 dolls, Double Agents', bebek: 10, ante: true },
    safehouse: { cost: 100, label: 'Safehouse',               ozel: 'safehouse' },
    deepcover: { cost: 300, label: 'Deep Cover',              ozel: 'deepcover' },
  };
  const OZEL = ['safehouse', 'deepcover', 'redsquare'];      // table tiers 1, 2, 3
  const WINCAP = 1000000;                // 10,000x, in 1/100 of the base bet
  const KATMAN_BOYU = 10000000;          // ids of layer k: k * KATMAN_BOYU + 1 ... (k + 1) * KATMAN_BOYU
  const MAX_KATMAN = 6;

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'matryoshka:' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickIdx = (rnd, p) => { let s = 0; for (const x of p) s += x; let x = rnd() * s, i = 0; while (i < p.length - 1 && (x >= p[i] || p[i] === 0)) { x -= p[i]; i++; } return i; };
  const pick = (rnd, D) => D.v[pickIdx(rnd, D.p)];
  const levhaOf = v => (v === 0 ? 'bos' : v < 100 ? 'mavi' : v < 500 ? 'mor' : 'altin');

  // ---------------- doll cells: (kind, shells, microfilm) with exact probabilities and tiers ----------------
  // table tier: 0 = no microfilm, 1 = Safehouse, 2 = Deep Cover, 3 = Red Square.  special-round tier: 0 = none, 1 = Red Square follows.
  const tierOf = (tur, L, mf) => (!mf ? 0 : tur === 'altin' && L === 6 ? 3 : L >= 5 ? 2 : 1);
  function cellsOf(turD, katman, mfOf, tierFn) {
    const cells = [];
    turD.v.forEach((tur, ti) => {
      const pk = katman[tur], tot = pk.reduce((a, b) => a + b, 0);
      for (let L = 1; L <= MAX_KATMAN; L++) {
        const pL = turD.p[ti] * pk[L - 1] / tot; if (!(pL > 0)) continue;
        const m = mfOf(tur, L);
        if (m < 1) cells.push({ tur, L, mf: false, p: pL * (1 - m), tier: 0 });
        if (m > 0) cells.push({ tur, L, mf: true, p: pL * m, tier: tierFn(tur, L) });
      }
    });
    const tiers = [], groups = [];
    for (const c of cells) { tiers[c.tier] = (tiers[c.tier] || 0) + c.p; }
    for (let t = 0; t < tiers.length; t++) { tiers[t] = tiers[t] || 0; const v = cells.filter(c => c.tier === t); groups.push({ v, p: v.map(c => c.p) }); }
    return { cells, tiers, groups };
  }
  const TABLO = {
    normal: cellsOf(T.masa.tur, T.masa.katman, (tur, L) => T.masa.mikrofilm[tur][L - 1], (tur, L) => tierOf(tur, L, true)),
    ante: cellsOf(T.masa.turAnte, T.masa.katman, (tur, L) => T.masa.mikrofilm[tur][L - 1], (tur, L) => tierOf(tur, L, true)),
  };
  const OZEL_HUCRE = {};
  for (const k of ['safehouse', 'deepcover']) {
    const B = T[k];
    OZEL_HUCRE[k] = cellsOf(B.tur, B.katman, (tur, L) => (tur === 'altin' && L === 6 ? B.mikrofilm : 0), () => 1);
  }
  OZEL_HUCRE.redsquare = cellsOf({ v: ['altin'], p: [1] }, { altin: [0, 0, 0, 0, 0, 1] }, () => 0, () => 0);

  const cum = (TP, t) => { let s = 0; for (let i = 0; i <= t; i++) s += TP[i]; return s; };
  const pMax = (TP, n, t) => Math.pow(cum(TP, t), n) - (t > 0 ? Math.pow(cum(TP, t - 1), n) : 0);
  // tiers of n dolls, given that the strongest is t (exact conditional, one doll after the other)
  function tierVector(rnd, TP, n, t) {
    const out = []; let m = 0;
    const R = (r, mm) => (mm === t ? Math.pow(cum(TP, t), r) : Math.pow(cum(TP, t), r) - (t > 0 ? Math.pow(cum(TP, t - 1), r) : 0));
    for (let i = 0; i < n; i++) {
      const w = []; for (let s = 0; s <= t; s++) w.push(TP[s] * R(n - i - 1, Math.max(m, s)));
      const s = pickIdx(rnd, w); out.push(s); if (s > m) m = s;
    }
    return out;
  }
  const qRS = k => pMax(OZEL_HUCRE[k].tiers, T[k].bebek, 1);   // chance that a special round leads to Red Square

  // ---------------- layers ----------------
  const LAYERS = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (LAYERS[mode]) return LAYERS[mode];
    const M = MODES[mode], list = [];
    const zincir = (base, k, p) => { const q = qRS(k); list.push({ ad: k, ozel: k, rs: false, tier: base, olasilik: p * (1 - q) }); list.push({ ad: k + '_rs', ozel: k, rs: true, tier: base, olasilik: p * q }); };
    if (M.ozel) zincir(null, M.ozel, 1);
    else {
      const TP = TABLO[M.ante ? 'ante' : 'normal'].tiers, n = M.bebek;
      list.push({ ad: 'masa', ozel: null, rs: false, tier: 0, olasilik: pMax(TP, n, 0) });
      zincir(1, 'safehouse', pMax(TP, n, 1));
      zincir(2, 'deepcover', pMax(TP, n, 2));
      list.push({ ad: 'redsquare', ozel: 'redsquare', rs: false, tier: 3, olasilik: pMax(TP, n, 3) });
    }
    list.forEach((k, i) => { k.taban = i * KATMAN_BOYU; });
    return (LAYERS[mode] = list);
  }
  const katmanOf = (mode, id) => { const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode)[k]; if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode); return L; };

  // ---------------- dolls ----------------
  const yuzOf = (rnd, tur) => (tur === 'normal' ? T.yuzler[Math.floor(rnd() * T.yuzler.length)] : tur);
  const closed = d => ({ i: d.i, yuz: d.yuz, siyah: d.siyah, altin: d.altin });
  // the dolls of one table / special round, given the strongest tier t of the round (cells first, then faces)
  function dollsOf(rnd, H, n, t) {
    const tiers = tierVector(rnd, H.tiers, n, t), out = [];
    for (let i = 0; i < n; i++) { const G = H.groups[tiers[i]], c = G.v[pickIdx(rnd, G.p)]; out.push({ i, tur: c.tur, L: c.L, mikrofilm: c.mf, tier: c.tier }); }
    for (const d of out) { d.yuz = yuzOf(rnd, d.tur); d.siyah = d.tur === 'siyah'; d.altin = d.tur === 'altin'; }
    return out;
  }

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const Lay = katmanOf(mode, id), Mo = MODES[mode], rnd = prng(seedOf(mode, id)), events = [];
    let total = 0, capped = false;
    const addWin = w => { if (capped) return; total += w; if (total >= WINCAP) { total = WINCAP; capped = true; events.push({ type: 'wincap', win: WINCAP }); } };

    function table(H, n, t) {
      const M = T.masa, dolls = dollsOf(rnd, H, n, t);
      events.push({ type: 'masa', gameType: 'basegame', dosya: null, bebekler: dolls.map(closed), sira: dolls.map(d => d.i) });
      for (const d of dolls) {
        const values = []; for (let k = 1; k <= d.L; k++) values.push(rnd() < (d.altin ? M.bosAltin : M.bos)[k - 1] ? 0 : pick(rnd, d.altin ? M.levhaAltin : M.levha));
        const ciftAjan = d.siyah ? pick(rnd, M.ciftAjan) : 1, toplam = values.reduce((a, b) => a + b, 0), odeme = toplam * ciftAjan;
        const ev = { type: 'bebek', gameType: 'basegame', i: d.i, yuz: d.yuz, siyah: d.siyah, altin: d.altin,
          katmanlar: values.map((v, k) => ({ k: k + 1, deger: v, levha: levhaOf(v), dosya: null })),
          ciftAjan, mikrofilm: d.mikrofilm, toplam, dosya: null, odeme, kazanc: 0 };
        events.push(ev); addWin(odeme); ev.kazanc = total;
        if (capped) break;
      }
      return dolls;
    }

    // one special round; rs: whether a gold 6-shell doll in it hides microfilm (only for safehouse / deepcover)
    function ozel(kind, rs) {
      const B = T[kind], H = OZEL_HUCRE[kind], before = total; let D = B.dosya;
      events.push({ type: 'ozelBasla', kind, bebek: B.bebek, dosya: D });
      const dolls = dollsOf(rnd, H, B.bebek, rs ? 1 : 0);
      events.push({ type: 'masa', gameType: kind, dosya: D, bebekler: dolls.map(closed), sira: dolls.map(d => d.i) });
      for (const d of dolls) {
        const lv = d.altin ? B.levhaAltin : B.levha, values = [];
        for (let k = 1; k <= d.L; k++) values.push(pick(rnd, lv));
        const ciftAjan = d.siyah ? pick(rnd, B.ciftAjan) : 1;
        const katmanlar = values.map((v, k) => ({ k: k + 1, deger: v, levha: levhaOf(v), dosya: ++D }));
        const toplam = values.reduce((a, b) => a + b, 0), odeme = toplam * ciftAjan * D;
        const ev = { type: 'bebek', gameType: kind, i: d.i, yuz: d.yuz, siyah: d.siyah, altin: d.altin, katmanlar, ciftAjan, mikrofilm: d.mikrofilm, toplam, dosya: D, odeme, kazanc: 0 };
        events.push(ev); addWin(odeme); ev.kazanc = total;
        if (capped) break;
      }
      events.push({ type: 'ozelBitti', kind, win: total - before, dosya: D });
      return dolls;
    }
    const rsAfter = (gameType, dolls) => {
      if (capped) return;
      const mf = dolls.filter(d => d.mikrofilm);
      events.push({ type: 'tetik', kind: 'redsquare', gameType, kaynak: mf[0].i, bebekler: mf.map(d => d.i) });
      ozel('redsquare', false);
    };

    if (Mo.ozel) { const dolls = ozel(Mo.ozel, Lay.rs); if (Lay.rs) rsAfter(Mo.ozel, dolls); }
    else {
      const dolls = table(TABLO[Mo.ante ? 'ante' : 'normal'], Mo.bebek, Lay.tier);
      if (Lay.tier > 0 && !capped) {
        const mf = dolls.filter(d => d.mikrofilm), src = mf.find(d => d.tier === Lay.tier), kind = OZEL[Lay.tier - 1];
        events.push({ type: 'tetik', kind, gameType: 'basegame', kaynak: src.i, bebekler: mf.map(d => d.i) });
        const sd = ozel(kind, Lay.rs);
        if (Lay.rs) rsAfter(kind, sd);
      }
    }
    events.push({ type: 'finalWin', win: total });
    return { id, payoutMultiplier: total, events };
  }

  // smallest possible Red Square (rules page floor): every plate the smallest gold plate, FILE climbing 6 per doll
  const RS_TABAN = (() => { const R = T.redsquare, minP = Math.min(...R.levhaAltin.v); let D = R.dosya, s = 0; for (let i = 0; i < R.bebek; i++) { D += MAX_KATMAN; s += MAX_KATMAN * minP * D; } return s; })();

  const API = { T, MODES, OZEL, WINCAP, KATMAN_BOYU, MAX_KATMAN, RS_TABAN, TABLO, OZEL_HUCRE, qRS, katmanlar, katmanOf, tierOf, levhaOf, playRound };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
