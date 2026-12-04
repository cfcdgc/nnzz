/* Knife Assistant engine (AsteraBurst AB1) — the ONE source of the rules.
   - Node (math/run.js) simulates every round and writes the Stake Engine publish files.
   - The browser uses it as the local stand-in RGS: given (mode, simulation id) it rebuilds the exact book.
   Book = { id, payoutMultiplier, events }; payoutMultiplier and every amount in the events are in 1/100 of the base bet (1150 = 11.5x).

   Rules
     The board is a spinning knife wheel with three rings, painted with fixed values (CARK, in 1/100 of the bet):
       outer ring 16 slices (low values, every other slice is 0), middle ring 12 slices, inner "Kil Payi" ring 8 slices
       (next to the assistant's silhouette; rare, x25 ... x1000).
     A round throws 1 (base), 5 (x5) or 10 (x10) knives one after another. A knife either bounces off the rim (pays 0) or sticks
     in one slice; inside a ring every slice is equally likely (the wheel turns). The bounce chance grows with the number of knives
     (T.sekme: the thrower hurries; this is what balances the stacking below, written in the rules); the split between the rings
     of a knife that sticks is the same for every number of knives.
     Stacking: the k-th knife in the same slice in the same round pays the slice value x 2^(k-1) (x1, x2, x4, x8 ...).
     Golden knife: every knife is golden with chance T.altin (Gold Knives, the ante, raises it; values never change). A golden knife
     never bounces; it pays its slice like any knife and its ring starts an act right after the round, in the same round:
     outer -> Blindfold Act, middle -> Fire Wheel, inner (Kil Payi) -> Death Wheel. Every golden knife starts its own act; with
     several golden knives the acts play one after another, innermost ring first (Death, Fire, Blindfold; same ring: throw order).
     Acts (a short series of throws inside the same round; fresh wheel: the knives already in it are pulled; the 0 slices are
     covered, so knives land only on paying slices; no bounce, no golden knives):
       Blindfold Act  10 throws, applause multiplier x1, +1 every throw.
       Fire Wheel     10 throws, applause x3, +2 every throw, outer ring values x2.
       Death Wheel     8 throws by the assistant, every knife in the middle or Kil Payi ring, applause x10, +5 every throw;
                      the act pays at least x300 (top-up shown on screen). Never sold: it only comes from a golden knife in Kil Payi.
     In an act a knife pays slice value x stack factor x applause. Max win 10,000x the base bet per round (the round stops there).
   Modes: base (1, 1 knife) · x5 (5, 5 knives) · x10 (10, 10 knives) · base_ante / x5_ante / x10_ante (1.5x the price: Gold Knives)
          · blindfold (100: one Blindfold Act) · firewheel (300: one Fire Wheel).

   Layered ids: id = layer * KATMAN_BOYU + n. Each layer is sampled on its own and katmanlar(mode) gives its EXACT natural
   probability (math/run.js writes it into the lookup table). A layer is a condition on what the knives are, nothing is boosted:
     knife modes : the "highest" knife of the round: sade (plain) < kilpayi (plain knife in Kil Payi) < blindfold < fire < death
                   (ring of a golden knife); the knives are drawn from the exact conditional distribution.
     act modes   : sade (no act knife in Kil Payi) / kilpayi (at least one).
   Events: see math/OLAYLAR.md.                                                                                              */
(function (root) {
  'use strict';

  // ---------------- tuning (every number that shapes the math) ----------------
  const T = {
    sekme: { 1: 0.2, 5: 0.23, 10: 0.26 },                         // bounce chance of a plain knife, by number of knives
    halka: { dis: 0.83985, orta: 0.16, ic: 0.00015 },               // ring of a plain knife that sticks
    altin: { normal: 1 / 330, ante: 1 / 140 },                     // golden knife chance per knife (ante: Gold Knives)
    altinHalka: { dis: 0.93, orta: 0.066, ic: 0.004 },              // ring of a golden knife
    act: {
      blindfold: { atis: 10, alkisBas: 1, alkisArtis: 1, disCarpan: 1, halka: { dis: 0.71, orta: 0.28975, ic: 0.00025 }, taban: 0 },
      fire:      { atis: 10, alkisBas: 3, alkisArtis: 2, disCarpan: 2, halka: { dis: 0.6905, orta: 0.309, ic: 0.0005 }, taban: 0 },
      death:     { atis: 8, alkisBas: 10, alkisArtis: 5, disCarpan: 1, halka: { dis: 0, orta: 0.992, ic: 0.008 }, taban: 30000 },
    },
  };

  // ---------------- the wheel (fixed; values in 1/100 of the bet; slice i of a ring of n covers [i, i+1) * 360/n degrees
  // clockwise from the wheel's zero mark) ----------------
  const CARK = {
    dis:  [0, 20, 0, 50, 0, 30, 0, 100, 0, 40, 0, 60, 0, 20, 0, 80],
    orta: [100, 250, 150, 300, 150, 500, 200, 500, 150, 400, 200, 1000],
    ic:   [2500, 10000, 5000, 100000, 7500, 25000, 4000, 50000],
  };
  const HALKALAR = ['dis', 'orta', 'ic'];
  const ACIK = { dis: CARK.dis.map((v, i) => i).filter(i => CARK.dis[i] > 0), orta: CARK.orta.map((v, i) => i), ic: CARK.ic.map((v, i) => i) };
  const ACTS = ['blindfold', 'fire', 'death'];
  const ACT_OF_RING = { dis: 'blindfold', orta: 'fire', ic: 'death' };
  const MODES = {
    base:       { cost: 1,   bicak: 1,  ante: false, label: '1 knife' },
    x5:         { cost: 5,   bicak: 5,  ante: false, label: '5 knives' },
    x10:        { cost: 10,  bicak: 10, ante: false, label: '10 knives' },
    base_ante:  { cost: 1.5, bicak: 1,  ante: true,  label: '1 knife, Gold Knives' },
    x5_ante:    { cost: 7.5, bicak: 5,  ante: true,  label: '5 knives, Gold Knives' },
    x10_ante:   { cost: 15,  bicak: 10, ante: true,  label: '10 knives, Gold Knives' },
    blindfold:  { cost: 100, act: 'blindfold', label: 'Blindfold Act' },
    firewheel:  { cost: 300, act: 'fire',      label: 'Fire Wheel' },
  };
  const WINCAP = 1000000;                // 10,000x, in 1/100 of the base bet
  const KATMAN_BOYU = 10000000;          // ids of layer k: k * KATMAN_BOYU + 1 ... (k + 1) * KATMAN_BOYU

  // ---------------- deterministic random numbers ----------------
  function seedOf(mode, id) { let h = 2166136261 >>> 0; const s = 'ka:' + mode + ':' + id; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pickW = (rnd, w) => { let s = 0; for (const x of w) s += x; let x = rnd() * s, i = 0; while (i < w.length - 1 && x >= w[i]) { x -= w[i]; i++; } return i; };
  const r3 = x => Math.round(x * 1000) / 1000;

  // ---------------- knife "ranks" and layers ----------------
  // A knife of a knife mode has one of 5 ranks: 0 plain (bounce / outer / middle), 1 plain in Kil Payi, 2 golden outer,
  // 3 golden middle, 4 golden inner. The layer of a round is the highest rank among its knives.
  const RANK_AD = ['sade', 'kilpayi', 'blindfold', 'fire', 'death'];
  const altinOf = mode => (MODES[mode].ante ? T.altin.ante : T.altin.normal);
  const sekmeOf = mode => T.sekme[MODES[mode].bicak];
  function rankProbs(mode) {
    const g = altinOf(mode), b = sekmeOf(mode), q1 = (1 - g) * (1 - b) * T.halka.ic;
    const q2 = g * T.altinHalka.dis, q3 = g * T.altinHalka.orta, q4 = g * T.altinHalka.ic;
    return [1 - q1 - q2 - q3 - q4, q1, q2, q3, q4];
  }
  const cum = q => { const F = []; let s = 0; for (const x of q) { s += x; F.push(s); } F[F.length - 1] = 1; return F; };
  // n ranks, iid with probabilities q, conditioned on max == hedef (hedef null: no condition)
  function ranks(rnd, q, n, hedef) {
    if (hedef === null) return Array.from({ length: n }, () => pickW(rnd, q));
    const F = cum(q), Fh = F[hedef], Fl = hedef > 0 ? F[hedef - 1] : 0;
    const P = (k, m) => (m > hedef ? 0 : m === hedef ? Math.pow(Fh, k) : Math.pow(Fh, k) - Math.pow(Fl, k));
    const out = []; let m = -1;
    for (let j = 0; j < n; j++) {
      const k = n - j - 1, r = pickW(rnd, q.map((x, i) => x * P(k, Math.max(m, i))));
      out.push(r); m = Math.max(m, r);
    }
    return out;
  }
  const layerProb = (q, n, h) => { const F = cum(q); return Math.pow(F[h], n) - Math.pow(h > 0 ? F[h - 1] : 0, n); };

  const LAY = {};
  function katmanlar(mode) {
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (LAY[mode]) return LAY[mode];
    let list;
    if (MODES[mode].act) {
      const A = T.act[MODES[mode].act], q = [1 - A.halka.ic, A.halka.ic];
      list = [{ ad: 'sade', hedef: 0, olasilik: layerProb(q, A.atis, 0) }, { ad: 'kilpayi', hedef: 1, olasilik: layerProb(q, A.atis, 1) }];
    } else {
      const q = rankProbs(mode), n = MODES[mode].bicak;
      list = RANK_AD.map((ad, h) => ({ ad, hedef: h, olasilik: layerProb(q, n, h) }));
    }
    list.forEach((k, i) => { k.taban = i * KATMAN_BOYU; });
    return (LAY[mode] = list);
  }
  const katmanOf = (mode, id) => { const k = Math.floor((id - 1) / KATMAN_BOYU), L = katmanlar(mode)[k]; if (!L || !(id >= 1) || !Number.isSafeInteger(id)) throw new Error('invalid simulation id ' + id + ' for mode ' + mode); return L; };

  // ---------------- one round ----------------
  function playRound(mode, id) {
    const L = katmanOf(mode, id), rnd = prng(seedOf(mode, id)), events = [], M = MODES[mode];
    let total = 0, capped = false;
    const cap = () => { if (!capped && total >= WINCAP) { total = WINCAP; capped = true; events.push({ type: 'wincap', win: WINCAP }); } return capped; };
    // one knife lands: stack it, pay it. yigin: knives and paid total per slice in this round / act
    const land = (yigin, halka, dilim, disCarpan, alkis) => {
      if (!halka) return { deger: 0, kat: 0, kazanc: 0, dilimToplam: 0 };
      const key = halka + dilim, s = yigin[key] || (yigin[key] = { n: 0, t: 0 });
      s.n++;
      const kat = Math.pow(2, s.n - 1), deger = CARK[halka][dilim] * (halka === 'dis' ? disCarpan : 1), kazanc = deger * kat * alkis;
      s.t += kazanc;
      return { deger, kat, kazanc, dilimToplam: s.t };
    };
    const gorsel = () => ({ sapma: r3(rnd() * 1.6 - 0.8), yaricap: r3(0.25 + rnd() * 0.5), tohum: Math.floor(rnd() * 65536) });

    // ---- the knives of the round (knife modes) ----
    let acts = M.act ? [M.act] : [];
    if (!M.act) {
      const n = M.bicak, b = sekmeOf(mode);
      const rk = ranks(rnd, rankProbs(mode), n, L.hedef).map(r => (r === 0 ? { altin: false, halka: [null, 'dis', 'orta'][pickW(rnd, [b, (1 - b) * T.halka.dis, (1 - b) * T.halka.orta])] }
        : r === 1 ? { altin: false, halka: 'ic' } : { altin: true, halka: HALKALAR[r - 2] }));
      events.push({ type: 'tur', bicakSayisi: n, ante: !!M.ante, yon: rnd() < 0.5 ? 1 : -1 });
      const yigin = {}, golds = [];
      rk.forEach((k, i) => {
        const dilim = k.halka ? Math.floor(rnd() * CARK[k.halka].length) : -1, p = land(yigin, k.halka, dilim, 1, 1);
        if (!capped) total += p.kazanc;
        events.push(Object.assign({ type: 'bicak', sira: i + 1, act: null, altin: k.altin, sekme: !k.halka, halka: k.halka, dilim, deger: p.deger,
          katSayisi: p.kat, alkis: 1, kazanc: p.kazanc, dilimToplam: p.dilimToplam, toplam: Math.min(total, WINCAP) }, gorsel()));
        if (k.altin) golds.push({ sira: i + 1, halka: k.halka });
        cap();
      });
      events.push({ type: 'carkDur', aci: Math.floor(rnd() * 3600) / 10 });
      events.push({ type: 'turKazanc', win: total });
      if (golds.length) {
        const sirali = golds.slice().sort((a, b) => HALKALAR.indexOf(b.halka) - HALKALAR.indexOf(a.halka) || a.sira - b.sira);
        acts = sirali.map(x => ACT_OF_RING[x.halka]);
        events.push({ type: 'actTetik', acts: sirali.map(x => ({ kind: ACT_OF_RING[x.halka], sira: x.sira, halka: x.halka })) });
      }
    }

    // ---- the acts (each a short series of throws in the same round) ----
    acts.forEach((act, ai) => {
      if (capped) return;
      const A = T.act[act], before = total, satin = !!M.act;
      events.push({ type: 'actBasla', kind: act, sira: ai + 1, actSayisi: acts.length, satin, atis: A.atis, alkisBas: A.alkisBas, alkisArtis: A.alkisArtis, disCarpan: A.disCarpan, taban: A.taban });
      const rr = ranks(rnd, [1 - A.halka.ic, A.halka.ic], A.atis, satin ? L.hedef : null);
      const yigin = {}; let played = 0;
      for (let t = 0; t < A.atis; t++) {
        const halka = rr[t] === 1 ? 'ic' : (A.halka.dis > 0 && rnd() < A.halka.dis / (A.halka.dis + A.halka.orta) ? 'dis' : 'orta');
        const acik = ACIK[halka], dilim = acik[Math.floor(rnd() * acik.length)], alkis = A.alkisBas + A.alkisArtis * t;
        const p = land(yigin, halka, dilim, A.disCarpan, alkis);
        total += p.kazanc; played++;
        events.push(Object.assign({ type: 'bicak', sira: t + 1, act, altin: false, sekme: false, halka, dilim, deger: p.deger, katSayisi: p.kat, alkis,
          kazanc: p.kazanc, dilimToplam: p.dilimToplam, toplam: Math.min(total, WINCAP), kalan: A.atis - t - 1 }, gorsel()));
        if (cap()) break;
      }
      events.push({ type: 'carkDur', aci: Math.floor(rnd() * 3600) / 10 });
      if (!capped && A.taban && total - before < A.taban) { const eski = total - before; total = before + A.taban; events.push({ type: 'taban', kind: act, onceki: eski, yeni: A.taban }); cap(); }
      events.push({ type: 'actSon', kind: act, atis: played, win: total - before, kalanAct: acts.length - ai - 1 });
    });
    events.push({ type: 'finalWin', win: total });
    return { id, payoutMultiplier: total, events };
  }

  const API = { T, CARK, HALKALAR, ACIK, ACTS, ACT_OF_RING, MODES, WINCAP, KATMAN_BOYU, RANK_AD, rankProbs, altinOf, sekmeOf, katmanlar, katmanOf, playRound };
  root.Motor = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
