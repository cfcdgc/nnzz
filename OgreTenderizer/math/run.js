#!/usr/bin/env node
/* Ogre Tenderizer math build (AW37; WerewolfCurfew/math/run.js adapted: template kits/sablon-oyun + the tail search of YagaHut).
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        zstd JSON-lines, one book per simulation, in id order
     publish/lookUpTable_<mode>_0.csv      id, weight (uint64), payoutMultiplier
   plus math/report.json (RTP, hit rate, max win, layers, bonuses, risk figures, local copy of the Studio checks),
   game/demo-pack.js (ids sampled from the lookup tables, for the preview client) and game/engine.js (byte copy).

   How the tables are built (no made-up rounds anywhere; every book is engine.playRound(mode, id)):
   1. Layers (engine.katmanlar): rare openings (3, 4, 5+ BONUS; the Mystery results) get their own id range and many
      rounds; every layer enters the table with its EXACT natural probability.
   2. Tail search (math/ayar.json plan): inside a layer the first `sims` ids are all published. The ids after them, up to
      `search`, are played too (without events) and published only when they pay `keep` bets or more; such a round stands
      for exactly 1/search of its layer. For the smaller rounds the payouts are split into narrow bands (x1.2 steps); how
      often a band comes up is counted over ALL searched ids and shared equally by the published rounds of that band.
      Every published round is a natural round with its measured natural probability. Max win comes only from such rounds.
   3. Tilt: inside every layer the weights are bent by exp(lambda * log(1 + pay / cost)) so the weighted RTP is exactly the
      target; one lambda per mode, layers keep their shares. engine.js is tuned so lambda stays tiny.

   Usage:  node math/run.js [--modes base,market [--merge]] [--scale 0.1] [--no-books]
     --merge (with --modes): rebuilds only those modes and merges them into math/report.json and game/demo-pack.js; the other
     modes' files and figures stay exactly as they are (index.json is not rewritten: its entries do not change).
     --scale shrinks every plan (pipeline test only: verify.js refuses a scaled build); --modes builds only those modes and
     leaves index.json, report.json and the demo pack alone. Needs Node 22.15+ (zstd). Heavy: run through orkestra/sira.js. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { once } = require('events');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const E = require(path.join(ROOT, 'engine.js'));
const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const MERGE = args.includes('--merge'), ONLY = opt('--modes', null), BOOKS = !args.includes('--no-books'), SCALE = +opt('--scale', 1);
const TARGET = AYAR.hedefRtp / 100, BANT = AYAR.bant, TOTAL = AYAR.toplamAgirlik;
const modes = ONLY ? ONLY.split(',') : Object.keys(E.MODES);
for (const m of modes) if (!E.MODES[m] || !AYAR.plan[m]) { console.error('run.js: unknown mode or no plan ' + m); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });

const NB = 120, LOG12 = Math.log(1.2);
const band = pm => (pm <= 0 ? 0 : Math.min(NB - 1, 1 + Math.floor(Math.log(pm) / LOG12 + 1e-9)));

function sampleIds(ids, w, n, seed) {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cum = new Float64Array(w.length); let s = 0;
  for (let i = 0; i < w.length; i++) { s += w[i]; cum[i] = s; }
  const out = [];
  for (let k = 0; k < n; k++) { const x = rnd() * s; let lo = 0, hi = w.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } out.push(ids[lo]); }
  return out;
}

// exponential tilt; nat[i] = natural probability of round i inside its layer grp[i]; every layer keeps its exact share
function optimise(pays, cost, nat, grp, shares) {
  const target = TARGET * cost * 100, n = pays.length, G = shares.length;
  const f = new Float64Array(n); for (let i = 0; i < n; i++) f[i] = Math.log1p(pays[i] / 100 / cost);
  const sums = lam => { const ws = new Float64Array(G), wp = new Float64Array(G); for (let i = 0; i < n; i++) { const w = nat[i] * Math.exp(lam * f[i]); ws[grp[i]] += w; wp[grp[i]] += w * pays[i]; } return { ws, wp }; };
  const meanFor = lam => { const { ws, wp } = sums(lam); let m = 0; for (let k = 0; k < G; k++) if (ws[k] > 0) m += shares[k] * wp[k] / ws[k]; return m; };
  let lo = -2, hi = 2;
  if (meanFor(lo) > target || meanFor(hi) < target) throw new Error('RTP target is outside the range the published rounds can reach (' + target + ')');
  for (let it = 0; it < 90; it++) { const m = (lo + hi) / 2; if (meanFor(m) < target) lo = m; else hi = m; }
  const lam = (lo + hi) / 2, { ws } = sums(lam), raw = new Float64Array(n);
  for (let i = 0; i < n; i++) raw[i] = shares[grp[i]] * nat[i] * Math.exp(lam * f[i]) / ws[grp[i]];
  return { lam, raw };
}

// what the report says about a book
function info(b) {
  const x = { kind: 'none', firstBonus: -1, firstTwo: 0, firstCleavers: -1, fsWin: 0, spins: 0, extra: 0, retrig: 0, sticky: 0, endLevel: 0, weight: 0, levelUps: 0,
    cuts: 0, maxCleaver: 1, maxMult: 1, lines: 0, levelPaid: [0, 0, 0, 0, 0, 0] };
  let lastCleaver = 1;
  for (const e of b.events) {
    if (e.type === 'fsTrigger') x.kind = e.kind;
    else if (e.type === 'fsEnd') { x.fsWin = e.win; x.spins = e.spins; x.extra = e.extra; x.endLevel = e.level; x.weight = e.weight; }
    else if (e.type === 'retrigger') x.retrig++;
    else if (e.type === 'levelUp') x.levelUps++;
    else if (e.type === 'weighIn') x.cuts += e.cuts;
    else if (e.type === 'reveal') {
      if (x.firstBonus < 0) { x.firstBonus = e.bonus.length; x.firstTwo = e.bonusCols[0] + e.bonusCols[1]; x.firstCleavers = e.cleavers.length; }
      if (x.kind === 'dozen' && e.sticky.length + e.cleavers.length > x.sticky) x.sticky = e.sticky.length + e.cleavers.length;
    }
    else if (e.type === 'lines') { lastCleaver = 1; for (const l of e.lines) { x.lines++; if (l.cleaver > x.maxCleaver) x.maxCleaver = l.cleaver; if (l.cleaver > lastCleaver) lastCleaver = l.cleaver; } }
    // the largest multiplier the screen showed on one line: cleavers on the line x the scale level of that spin
    else if (e.type === 'spinWin') { if (e.win > 0 && lastCleaver * e.levelMult > x.maxMult) x.maxMult = lastCleaver * e.levelMult; if (x.kind !== 'none') x.levelPaid[e.level] += e.paid; lastCleaver = 1; }
  }
  return x;
}
function risk(P, Wt, cost) {
  let W = 0; for (const w of Wt) W += w;
  const x = P.map(p => p / 100); let mean = 0; for (let i = 0; i < x.length; i++) mean += x[i] * Wt[i]; mean /= W;
  let v = 0; for (let i = 0; i < x.length; i++) v += (x[i] - mean) * (x[i] - mean) * Wt[i];
  const sd = Math.sqrt(v / W), tail = t => { let s = 0; for (let i = 0; i < x.length; i++) if (x[i] >= t) s += Wt[i]; return s / W; };
  let etl40 = 0; for (let i = 0; i < x.length; i++) if (x[i] / cost > 40) etl40 += x[i] / cost * Wt[i]; etl40 /= W;
  const order = x.map((_, i) => i).sort((a, b) => x[b] - x[a]); let left = W * 0.01, acc = 0;
  for (const i of order) { const w = Math.min(left, Wt[i]); acc += w * x[i]; left -= w; if (left <= 0) break; }
  const cvar = acc / (W * 0.01);
  return { stdDevBet: +sd.toFixed(3), stdDevPerCost: +(sd / cost).toFixed(3), pAtLeast5000x: +tail(5000).toExponential(3), pAtLeast10000x: +tail(10000).toExponential(3),
    etlOver40xCost: +etl40.toFixed(4), cvar1pctBet: +cvar.toFixed(1), cvar1pctPerCost: +(cvar / cost).toFixed(2) };
}
const oneIn = (W, w) => (w > 0 ? +(W / w).toPrecision(6) : null);

const report = { game: AYAR.oyun, studio: AYAR.studyo, builtAt: new Date().toISOString(), targetRtp: AYAR.hedefRtp, rtpBand: BANT, wincap: E.WINCAP / 100, simsScale: SCALE, modes: {} };
const index = { modes: [] }, pack = { modes: {} };

(async () => {
  for (const mode of modes) {
    const cost = E.MODES[mode].cost, layers = E.katmanlar(mode), shares = layers.map(L => L.olasilik), t0 = Date.now(), bookFile = `books_${mode}.jsonl.zst`;
    if (Math.abs(shares.reduce((a, b) => a + b, 0) - 1) > 1e-9) throw new Error(mode + ': the layer probabilities do not add up to 1');
    let zs = null, outStream = null, buf = [];
    if (BOOKS) { zs = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: 12 } }); outStream = fs.createWriteStream(path.join(OUT, bookFile)); zs.pipe(outStream); }
    const flush = async () => { if (zs && buf.length) { const ok = zs.write(buf.join('')); buf = []; if (!ok) await once(zs, 'drain'); } };
    const ids = [], pays = [], inf = [], grp = [], natL = [], layerRep = [];
    let natMean = 0;
    for (let k = 0; k < layers.length; k++) {
      const L = layers[k], P = AYAR.plan[mode][L.ad]; if (!P) throw new Error('no plan for ' + mode + '/' + L.ad);
      const sims = Math.max(200, Math.round(P.sims * SCALE)), search = Math.max(sims, Math.round((P.search || P.sims) * SCALE)), keep = (P.keep || 0) * 100, tailOn = search > sims;
      if (search >= E.KATMAN_BOYU) throw new Error(mode + '/' + L.ad + ': search runs past the id range of its layer');
      const from = ids.length, nBand = new Float64Array(NB), simBand = new Float64Array(NB);
      let caps = 0, kept = 0;
      for (let i = 1; i <= search; i++) {
        const id = L.taban + i; let pm;
        if (i <= sims) {
          const b = E.playRound(mode, id); pm = b.payoutMultiplier;
          ids.push(id); pays.push(pm); inf.push(info(b)); grp.push(k);
          if (zs) { buf.push(JSON.stringify(b) + '\n'); if (buf.length >= 2000) await flush(); }
        } else {
          pm = E.playRound(mode, id, true).payoutMultiplier;
          if (pm >= keep) {
            const b = E.playRound(mode, id); kept++;
            ids.push(id); pays.push(pm); inf.push(info(b)); grp.push(k);
            if (zs) { buf.push(JSON.stringify(b) + '\n'); if (buf.length >= 2000) await flush(); }
          }
        }
        if (!(tailOn && pm >= keep)) { const bn = band(pm); nBand[bn]++; if (i <= sims) simBand[bn]++; }
        if (pm >= E.WINCAP) caps++;
      }
      // natural probability of every published round inside its layer
      const bandP = new Float64Array(NB); let carry = 0, lowPub = 0;
      for (let bn = NB - 1; bn >= 0; bn--) { lowPub += simBand[bn]; if (simBand[bn] > 0) { bandP[bn] = (nBand[bn] + carry) / search / simBand[bn]; carry = 0; } else carry += nBand[bn]; }
      const extra = lowPub ? carry / search / lowPub : 0;
      let mean = 0, psum = 0;
      for (let j = from; j < ids.length; j++) { const p = tailOn && pays[j] >= keep ? 1 / search : bandP[band(pays[j])] + extra; natL.push(p); mean += p * pays[j]; psum += p; }
      if (Math.abs(psum - 1) > 1e-9) throw new Error(`natural probabilities of ${mode}/${L.ad} sum to ${psum}`);
      natMean += shares[k] * mean;
      layerRep.push({ ad: L.ad, firstId: L.taban + 1, probability: +L.olasilik.toPrecision(10), oneIn: +(1 / L.olasilik).toPrecision(6), sims, search, keepX: keep / 100, keptFromSearch: kept, published: ids.length - from, maxWinRoundsFound: caps, naturalMeanX: +(mean / 100).toFixed(4) });
      process.stdout.write(`  ${mode}/${L.ad}: ${sims} + ${kept} kept of ${search}, caps ${caps}, natural mean ${(mean / 100).toFixed(3)}x  ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
    }
    await flush();
    if (zs) { zs.end(); await once(outStream, 'finish'); }

    const nat = Float64Array.from(natL), { lam, raw } = optimise(pays, cost, nat, grp, shares);
    const w = new Array(raw.length); for (let i = 0; i < raw.length; i++) w[i] = Math.max(1, Math.round(raw[i] * TOTAL));
    let W = 0, WP = 0, Whit = 0, Wcap = 0, mx = 0, Wbig = 0, Wbig250 = 0, W20 = 0, W100 = 0, W1000 = 0, Wsub = 0, Wsig = 0; const Wl = layers.map(() => 0), Pl = layers.map(() => 0);
    const bon = {};
    for (let i = 0; i < w.length; i++) {
      const p = pays[i], x = inf[i], wi = w[i];
      W += wi; WP += wi * p; Wl[grp[i]] += wi; Pl[grp[i]] += wi * p; if (x.firstCleavers > 0) Wsig += wi;
      if (p > 0) Whit += wi; if (p > 0 && p < 100 * cost) Wsub += wi; if (p >= E.WINCAP) Wcap += wi; if (p > mx) mx = p;
      if (p >= 2000) W20 += wi; if (p >= 10000) W100 += wi; if (p >= 100000) W1000 += wi;
      if (p >= 10000 * cost) { Wbig += wi; if (x.maxMult >= 250) Wbig250 += wi; }
      if (x.kind !== 'none') {
        const s = bon[x.kind] || (bon[x.kind] = { weight: 0, win: 0, spins: 0, retrig: 0, t5: 0, cap: 0, extra: 0, sticky: 0, cuts: 0, ups: 0, end: [0, 0, 0, 0, 0, 0], paid: [0, 0, 0, 0, 0, 0] });
        s.weight += wi; s.win += wi * x.fsWin; s.spins += wi * x.spins; if (x.retrig) s.retrig += wi; if (x.extra) s.extra += wi; s.sticky += wi * x.sticky;
        s.cuts += wi * x.cuts; s.ups += wi * x.levelUps; s.end[x.endLevel] += wi; for (let k = 0; k < 6; k++) s.paid[k] += wi * x.levelPaid[k];
        if (p >= 500000) s.t5 += wi; if (p >= E.WINCAP) s.cap += wi;
      }
    }
    // the exact integer RTP (the CSV is what Stake reads)
    let Wb = 0n, WPb = 0n; for (let i = 0; i < w.length; i++) { Wb += BigInt(w[i]); WPb += BigInt(w[i]) * BigInt(pays[i]); }
    const rtp = Number(WPb * 100000000n / (Wb * BigInt(cost) * 100n)) / 1000000;
    if (BOOKS) {
      const lines = new Array(ids.length); for (let i = 0; i < ids.length; i++) lines[i] = ids[i] + ',' + w[i] + ',' + pays[i];
      fs.writeFileSync(path.join(OUT, `lookUpTable_${mode}_0.csv`), lines.join('\n') + '\n');
    }
    index.modes.push({ name: mode, cost, events: bookFile, weights: `lookUpTable_${mode}_0.csv` });
    layerRep.forEach((r, k) => { r.tableShare = +(Wl[k] / W).toPrecision(10); r.meanWinX = +(Pl[k] / Wl[k] / 100).toFixed(4); });
    const M = report.modes[mode] = {
      cost, label: E.MODES[mode].label, rtp: +rtp.toFixed(4),
      hitRate: +(Whit / W).toFixed(4), hitOneIn: +(W / Whit).toFixed(3), winBelowCostPct: +(Wsub / W * 100).toFixed(2),
      maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(W / Wcap) : null,
      maxWinNatural: { found: layerRep.reduce((a, s) => a + s.maxWinRoundsFound, 0), searched: layerRep.reduce((a, s) => a + s.search, 0) },
      tilt: +lam.toFixed(5), naturalRtp: +(natMean / 100 / cost * 100).toFixed(3), books: ids.length, layers: layerRep,
      bonuses: Object.fromEntries(Object.entries(bon).map(([k, s]) => [k, { name: E.KINDS[k], oneIn: oneIn(W, s.weight), meanWinX: +(s.win / s.weight / 100).toFixed(4), meanSpins: +(s.spins / s.weight).toFixed(3),
        retriggerPct: +(s.retrig / s.weight * 100).toFixed(2), floorSpinsPct: +(s.extra / s.weight * 100).toFixed(3), meanStickyCleavers: +(s.sticky / s.weight).toFixed(3),
        weighIn: { meanPrimeCuts: +(s.cuts / s.weight).toFixed(3), meanLevelUps: +(s.ups / s.weight).toFixed(3),
          endLevelPct: Object.fromEntries(E.LEVELS.name.map((nm, k) => [nm, +(s.end[k] / s.weight * 100).toFixed(3)])),
          reachLevelPct: Object.fromEntries(E.LEVELS.name.map((nm, k) => [nm, +(s.end.slice(k).reduce((a, v) => a + v, 0) / s.weight * 100).toFixed(3)])),
          winShareByLevelPct: Object.fromEntries(E.LEVELS.name.map((nm, k) => [nm, +(s.paid[k] / Math.max(1, s.win) * 100).toFixed(2)])) },
        pAtLeast5000xPct: +(s.t5 / s.weight * 100).toFixed(4), maxWinPct: +(s.cap / s.weight * 100).toFixed(4) }])),
      bigWins: { atLeast100xCostOneIn: oneIn(W, Wbig), withLineMultAtLeast250Pct: Wbig ? +(Wbig250 / Wbig * 100).toFixed(2) : null, note: 'line multiplier = cleavers on the line x the scale level of that spin' },
      signatureEvent: { name: 'the ogre chops at least one cleaver into the opening spin', pct: +(Wsig / W * 100).toFixed(3), oneIn: oneIn(W, Wsig) },
      winTiers: { atLeast20xOneIn: oneIn(W, W20), atLeast100xOneIn: oneIn(W, W100), atLeast1000xOneIn: oneIn(W, W1000) },
      risk: risk(pays, w, cost), seconds: +((Date.now() - t0) / 1000).toFixed(1),
    };
    if (mode === 'mystery') {
      M.mysteryShares = Object.fromEntries(layers.map((L, k) => [L.ad, +(Wl[k] / W).toPrecision(10)]));
      // owner rule (2 Dec 2026): every Mystery opening spin shows a BONUS on reels 1 and 2
      const byResult = {}; let two = 0;
      for (let i = 0; i < inf.length; i++) { const a = layers[grp[i]].ad, c = byResult[a] || (byResult[a] = {}); c[inf[i].firstBonus] = (c[inf[i].firstBonus] || 0) + 1; if (inf[i].firstTwo >= 2) two++; }
      M.mysteryFirstTwo = { books: inf.length, withTwoOnReels12: two, bonusCountByResult: byResult };
    }
    if (mode === 'chop') M.chopZeroPayPct = +((W - Whit) / W * 100).toFixed(6);
    // Mystery top-result floor (kurallar.md 6): per layer weighted min, p10, median and the share paid below the Mystery price
    if (mode === 'mystery' || E.isSpin(mode)) {
      const price = E.MODES.mystery.cost, fl = {};
      layers.forEach((L, k) => {
        const idx = []; for (let i = 0; i < w.length; i++) if (grp[i] === k) idx.push(i);
        idx.sort((a, b) => pays[a] - pays[b]);
        let tot = 0; for (const i of idx) tot += w[i];
        const q = f => { let c = 0; for (const i of idx) { c += w[i]; if (c >= f * tot) return pays[i] / 100; } return pays[idx[idx.length - 1]] / 100; };
        let below = 0; for (const i of idx) if (pays[i] < price * 100) below += w[i];
        fl[L.ad] = { minX: pays[idx[0]] / 100, p10X: q(0.1), medianX: q(0.5), meanX: +(Pl[k] / Wl[k] / 100).toFixed(3), belowPricePct: +(below / tot * 100).toFixed(4) };
      });
      M.resultFloor = { price, layers: fl };
    }
    pack.modes[mode] = sampleIds(ids, w, AYAR.paket[mode] || AYAR.paket.varsayilan, 1234 + mode.length * 977);
    console.log(`${mode.padEnd(8)} rtp ${M.rtp}%  hit 1/${M.hitOneIn}  max ${M.maxWin}x 1 in ${M.maxWinOneIn} (found ${M.maxWinNatural.found})  natural ${M.naturalRtp}%  tilt ${lam.toFixed(5)}  ` +
      `P>=5000x ${(M.risk.pAtLeast5000x * 100).toFixed(4)}%  P>=10000x ${(M.risk.pAtLeast10000x * 100).toFixed(4)}%  sd ${M.risk.stdDevBet}  books ${ids.length}  ${M.seconds}s`);
  }

  // ---- --merge: the modes not rebuilt keep their figures and demo ids from the last full build ----
  if (MERGE && ONLY && BOOKS) {
    const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'report.json'), 'utf8'));
    const oldPack = JSON.parse(fs.readFileSync(path.join(ROOT, 'game', 'demo-pack.js'), 'utf8').replace(/^[\s\S]*?window\.OYUN_PAKET=/, '').replace(/;\s*$/, ''));
    const built = report.modes, builtPack = pack.modes; report.modes = {}; pack.modes = {};
    for (const m of Object.keys(E.MODES)) {
      if (built[m]) { report.modes[m] = built[m]; pack.modes[m] = builtPack[m]; }
      else if (old.modes[m]) { report.modes[m] = old.modes[m]; pack.modes[m] = oldPack.modes[m]; }
    }
    report.mergedFrom = { builtAt: old.builtAt, rebuilt: modes };
  }
  // ---- the local copy of the Studio checks (limits in math/ayar.json) ----
  const all = Object.values(report.modes), rtps = all.map(m => m.rtp), R = AYAR.risk, base = report.modes[AYAR.tabanMod];
  report.checks = {
    rtpInBrandBand: rtps.every(r => r >= BANT[0] && r <= BANT[1]),
    rtpInStakeBand: rtps.every(r => r >= AYAR.stakeBandi[0] && r <= AYAR.stakeBandi[1]),
    rtpSpreadBetweenModes: Math.max(...rtps) - Math.min(...rtps) <= AYAR.modFarki,
    baseHitRate: !base || base.hitOneIn <= AYAR.tabanIsabet,
    baseStdDev: !base || base.risk.stdDevBet >= R.tabanSapma,
    maxWinObtainable: all.every(m => m.maxWinOneIn !== null && m.maxWin === report.wincap),
    maxWinFrequency: all.every(m => m.maxWinOneIn !== null && m.maxWinOneIn <= AYAR.maksKazanc.enSeyrek),
    tiltSmall: all.every(m => Math.abs(m.tilt) <= AYAR.tiltSiniri),
    pAtLeast5000x: all.every(m => m.risk.pAtLeast5000x <= R.p5000x),
    pAtLeast10000x: all.every(m => m.risk.pAtLeast10000x <= R.p10000x),
    etlOver40x: all.every(m => m.risk.etlOver40xCost <= R.etl40),
    cvarPerCost: all.every(m => m.risk.cvar1pctPerCost <= R.cvarMaliyet),
    maxCost: all.every(m => m.cost <= R.enCokMaliyet),
    mysterySharesExact: !report.modes.mystery || E.T.mystery.kinds.every((k, i) => Math.abs(report.modes.mystery.mysteryShares[k] - E.T.mystery.p[i]) < 1e-8),
    chopAlwaysPays: !report.modes.chop || report.modes.chop.chopZeroPayPct === 0,
    signatureEventBase: !base || base.signatureEvent.pct >= AYAR.imzaOlayHedef * 100,
    mysteryFirstTwoReels: !report.modes.mystery || (report.modes.mystery.mysteryFirstTwo && report.modes.mystery.mysteryFirstTwo.withTwoOnReels12 === report.modes.mystery.mysteryFirstTwo.books),
    mysteryTopFloor: all.every(m => !m.resultFloor || !m.resultFloor.layers.banquet || (m.resultFloor.layers.banquet.belowPricePct === 0 && m.resultFloor.layers.banquet.p10X >= 1.5 * m.resultFloor.price)),
  };
  console.log('checks', report.checks);
  const failed = Object.entries(report.checks).filter(([, v]) => !v).map(([k]) => k);
  if ((!ONLY || MERGE) && BOOKS) {
    if (!ONLY) fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
    fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(report, null, 2));
    const kisa = Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, maxWin: m.maxWin, hitOneIn: m.hitOneIn, maxWinOneIn: m.maxWinOneIn, bonuses: m.bonuses }]));
    fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js: ids sampled from the published lookup tables, and the figures the rules page shows */\nwindow.OYUN_PAKET=' +
      JSON.stringify({ modes: pack.modes, report: { targetRtp: report.targetRtp, wincap: report.wincap, mystery: { kinds: E.T.mystery.kinds, shares: E.T.mystery.p }, modes: kisa } }) + ';\n');
    fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
  } else {
    fs.writeFileSync(path.join(__dirname, 'report-partial.json'), JSON.stringify(report, null, 2));
    console.log('partial build (--modes / --no-books): index.json, report.json and the demo pack were left alone; figures in math/report-partial.json');
  }
  if (failed.length) { console.log('FAILED: ' + failed.join(', ')); process.exitCode = 1; }
})().catch(e => { console.error(e); process.exitCode = 1; });
