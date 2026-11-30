#!/usr/bin/env node
/* Bonelegs math build — AsteraWorks (AW18)
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        (zstd JSON-lines, one book per simulation)
     publish/lookUpTable_<mode>_0.csv      (id, weight, payoutMultiplier — uint64)
   plus math/report.json (RTP, hit rate, max win, risk figures, lantern share of big wins) and game/demo-pack.js.

   How the tables are built (no made-up rounds anywhere; every book is engine.playRound(mode, id)):
   1. Strata (engine.js STRATA): rare openings (3, 4, 5 BONUS symbols; the Mystery results) get their own id range and many
      rounds, and every stratum is given its exact natural probability (engine.strataShares).
   2. Tail search: inside a stratum the first `sims` ids are all published. The ids after them, up to `search`, are
      played too, but published only when they pay `keep` bets or more. A round of `keep`+ then stands for 1/search of the
      stratum. For the smaller rounds the payouts are split into narrow bands; how often a band comes up is measured over
      ALL searched ids and shared equally by the published rounds of that band. Every published round is a natural round
      and its weight is its measured natural probability. Max win is reached ONLY by such natural rounds.
   3. Tilt: inside every stratum the weights are bent by exp(lambda * log(1 + pay / cost)) so the weighted RTP is exactly
      the target; one lambda per mode, strata keep their shares. lambda is kept tiny by tuning engine.js.

   Usage:  node math/run.js [--scale 1] [--modes base,turn] [--no-books] [--test <folder>]
           --scale 0.1 shrinks every simulation (quick look); a partial or scaled run never writes index.json/report.json.
           --test <folder> writes a whole build (books, tables, index.json, report.json) there, publish/ stays untouched.
   Needs Node 22.15+ (built-in zstd).                                                                               */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const E = require('../engine.js');
const { once } = require('events');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SCALE = +opt('--scale', 1);
const ONLY = opt('--modes', null);
const BOOKS = !args.includes('--no-books');
const TEST = opt('--test', null);     // write a complete (usually scaled) build into this folder instead of publish/ (for trying verify.js)
const FULL = !ONLY && BOOKS && (SCALE === 1 || !!TEST);
// --modes at full size with books rebuilds just those modes and merges them into the existing report.json / index.json /
// demo-pack.js. Only valid when the engine change cannot touch the other modes; verify.js compares book samples with the engine.
const MERGE = !!ONLY && BOOKS && SCALE === 1 && !TEST;
const TARGET_RTP = 0.9622;            // AsteraWorks: 96.15%-96.30% in every mode
const BAND = [96.15, 96.30];
const TOTAL_WEIGHT = 1e15;            // sum of the integer weights of a mode (well inside uint64)
const PACK_SIZE = { base: 6000, ante: 6000, ride: 2500, turn: 2500, scorch: 2500, mystery: 3000 };
// rounds per stratum: `sims` ids are all published; ids up to `search` are published when they pay `keep` bets or more
const SPIN_PLAN = [
  { sims: 320000, search: 10000000, keep: 100 },   // no bonus (the ids of a stratum end at engine.STEP)
  { sims: 50000,  search: 1500000, keep: 2000 },   // 3 BONUS: Turn, Hut, Turn
  { sims: 20000,  search: 800000,  keep: 5000 },   // 4 BONUS: Scorched Trail
  { sims: 10000,  search: 10000,   keep: 0 },      // 5 BONUS: Black Rider's Hour
];
const PLAN = {
  base: SPIN_PLAN, ante: SPIN_PLAN,
  ride:    [{ sims: 120000, search: 4000000, keep: 3000 }],
  turn:    [{ sims: 100000, search: 3000000, keep: 3000 }],
  scorch:  [{ sims: 80000, search: 1000000, keep: 5000 }],
  mystery: [{ sims: 25000, search: 25000, keep: 0 }, { sims: 40000, search: 1000000, keep: 3000 }, { sims: 40000, search: 500000, keep: 5000 }, { sims: 20000, search: 20000, keep: 0 }],
};
const ROOT = path.join(__dirname, '..');
const OUT = TEST ? path.resolve(TEST) : path.join(ROOT, 'publish');
if (BOOKS) fs.mkdirSync(OUT, { recursive: true });
const modes = ONLY ? ONLY.split(',') : Object.keys(E.MODES);

// payout bands for the natural-probability estimate: band 0 = no win, then geometric steps of x1.2 (pay in 1/100 bet)
const NB = 96, LOG12 = Math.log(1.2);
const band = pm => (pm <= 0 ? 0 : Math.min(NB - 1, 1 + Math.floor(Math.log(pm) / LOG12 + 1e-9)));

function sampleIds(ids, w, n, seed) {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cum = new Float64Array(w.length); let s = 0;
  for (let i = 0; i < w.length; i++) { s += w[i]; cum[i] = s; }
  const out = [];
  for (let k = 0; k < n; k++) {
    const x = rnd() * s; let lo = 0, hi = w.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
    out.push(ids[lo]);
  }
  return out;
}

// exponential tilt on log-payout so the weighted RTP lands on target while keeping the shape.
// nat[i] is the natural probability of round i inside its stratum grp[i]; every stratum keeps its exact share.
function optimise(pays, cost, nat, grp, shares) {
  const target = TARGET_RTP * cost * 100, n = pays.length, G = shares.length;
  const f = new Float64Array(n); for (let i = 0; i < n; i++) f[i] = Math.log1p(pays[i] / 100 / cost);
  const sums = lam => {
    const ws = new Float64Array(G), wp = new Float64Array(G);
    for (let i = 0; i < n; i++) { const w = nat[i] * Math.exp(lam * f[i]); ws[grp[i]] += w; wp[grp[i]] += w * pays[i]; }
    return { ws, wp };
  };
  const meanFor = lam => { const { ws, wp } = sums(lam); let m = 0; for (let k = 0; k < G; k++) if (ws[k] > 0) m += shares[k] * wp[k] / ws[k]; return m; };
  let lo = -2, hi = 2;
  if (meanFor(lo) > target || meanFor(hi) < target) throw new Error(`RTP target is outside the supported payout range (${target})`);
  for (let it = 0; it < 80; it++) { const m = (lo + hi) / 2; if (meanFor(m) < target) lo = m; else hi = m; }
  const lam = (lo + hi) / 2, { ws } = sums(lam);
  const raw = new Float64Array(n); for (let i = 0; i < n; i++) raw[i] = shares[grp[i]] * nat[i] * Math.exp(lam * f[i]) / ws[grp[i]];
  return { lam, raw };
}

// what happened in a book (for the report): bonus kind, bonus win, unmultiplied win, lanterns
function info(book) {
  const x = { kind: 'none', fsWin: 0, spins: 0, endTotal: 0, base: 0, maxMult: 1, mortars: 0, stomp: 0, litNoWin: 0, firstMult: 1, firstWin: 0, retrig: 0 };
  let first = true, spinMortars = 0, spinStomp = 0, spinWon = false, spinLit = 0, seen = false;
  const close = () => { if (seen && first) { x.mortars = spinMortars; x.stomp = spinStomp; x.litNoWin = spinLit > 1 && !spinWon ? 1 : 0; x.firstMult = spinLit; } if (seen) first = false; };
  for (const e of book.events) {
    if (e.type === 'reveal') { close(); seen = true; spinMortars = 0; spinStomp = 0; spinWon = false; spinLit = 1; }
    else if (e.type === 'mortar') { spinMortars++; spinLit = e.total; }
    else if (e.type === 'stomp') { spinStomp = 1; spinLit = e.total; }
    else if (e.type === 'win') { x.base += e.base; if (e.mult > x.maxMult) x.maxMult = e.mult; spinWon = true; if (first) x.firstWin = e.spinWin; }
    else if (e.type === 'fsTrigger') { close(); x.kind = e.kind; }
    else if (e.type === 'addSpins') x.retrig++;
    else if (e.type === 'fsEnd') { x.fsWin = e.win; x.spins = e.spins; x.endTotal = e.total; }
  }
  close();
  return x;
}

// risk figures the Engine math checks look at (estimates: the official formulas are not published in full)
function risk(P, Wt, cost) {
  let W = 0; for (const w of Wt) W += w;
  let mean = 0; for (let i = 0; i < P.length; i++) mean += P[i] / 100 * Wt[i]; mean /= W;
  let v = 0, etl40 = 0, t5 = 0, t10 = 0;
  for (let i = 0; i < P.length; i++) {
    const x = P[i] / 100; v += (x - mean) * (x - mean) * Wt[i];
    if (x / cost > 40) etl40 += x / cost * Wt[i];
    if (x >= 5000) t5 += Wt[i]; if (x >= 10000) t10 += Wt[i];
  }
  const sd = Math.sqrt(v / W);
  const order = Array.from(P.keys()).sort((a, b) => P[b] - P[a]); let left = W * 0.01, acc = 0;
  for (const i of order) { const w = Math.min(left, Wt[i]); acc += w * P[i] / 100; left -= w; if (left <= 0) break; }
  const cvar = acc / (W * 0.01);
  return { stdDevBet: +sd.toFixed(3), stdDevPerCost: +(sd / cost).toFixed(3), pAtLeast5000x: +(t5 / W).toExponential(3), pAtLeast10000x: +(t10 / W).toExponential(3),
    etlOver40xCost: +(etl40 / W).toFixed(4), cvar1pctBet: +cvar.toFixed(1), cvar1pctPerCost: +(cvar / cost).toFixed(2) };
}

const report = { game: 'bonelegs', studio: 'AsteraWorks', builtAt: new Date().toISOString(), targetRtp: TARGET_RTP, rtpBand: BAND, wincap: E.WINCAP / 100, scale: SCALE, modes: {} };
const index = { modes: [] };
const pack = { modes: {} };
const oneIn = (W, w) => (w > 0 ? +(W / w).toPrecision(6) : null);

(async () => {
for (const mode of modes) {
  const cost = E.MODES[mode].cost, S = E.strataFor(mode), shares = E.strataShares(mode), plan = PLAN[mode];
  const t0 = Date.now();
  const bookFile = `books_${mode}.jsonl.zst`;
  let zs = null, outStream = null;
  if (BOOKS) {
    zs = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: 12 } });
    outStream = fs.createWriteStream(path.join(OUT, bookFile));
    zs.pipe(outStream);
  }
  let buf = [];
  const flush = async () => { if (zs && buf.length) { const ok = zs.write(buf.join('')); buf = []; if (!ok) await once(zs, 'drain'); } };
  const ids = [], pays = [], inf = [], grp = [], natL = [];
  const strataOut = [];
  let natMean = 0, natVar = 0;
  for (let k = 0; k < S.length; k++) {
    const sims = Math.max(200, Math.round(plan[k].sims * SCALE)), search = Math.max(sims, Math.round(plan[k].search * SCALE)), keep = plan[k].keep * 100, off = k * E.STEP;
    if (search > E.STEP) throw new Error(`search of ${mode}/${S[k].key} runs past the id range of its stratum`);
    const from = ids.length;
    // payout bands (0, then steps of x1.2): how often each band comes up is counted over EVERY id searched
    const nBand = new Float64Array(NB), simBand = new Float64Array(NB), tailOn = search > sims;
    let caps = 0, s1 = 0, s2 = 0;
    for (let i = 1; i <= search; i++) {
      const id = off + i;
      let pm;
      if (i <= sims) {
        const b = E.playRound(mode, id); pm = b.payoutMultiplier;
        ids.push(id); pays.push(pm); inf.push(info(b)); grp.push(k);
        if (zs) { buf.push(JSON.stringify(b) + '\n'); if (buf.length >= 2000) await flush(); }
      } else {
        pm = E.playRound(mode, id, true).payoutMultiplier;
        if (pm >= keep) {
          const b = E.playRound(mode, id);
          ids.push(id); pays.push(pm); inf.push(info(b)); grp.push(k);
          if (zs) { buf.push(JSON.stringify(b) + '\n'); if (buf.length >= 2000) await flush(); }
        }
      }
      // rounds below `keep` are counted per payout band over every id searched; the published ones (i <= sims) too
      if (!(tailOn && pm >= keep)) { const bnd = band(pm); nBand[bnd]++; if (i <= sims) simBand[bnd]++; }
      if (pm >= E.WINCAP) caps++;
      s1 += pm; s2 += pm * pm;
    }
    // natural probability of every published round inside its stratum:
    // a round of `keep`+ stands for exactly 1/search; a smaller round shares the measured probability of its payout band
    // with the other published rounds of that band (a band with no published round hands its count to the next band below
    // that has one; anything still left over is spread over all published small rounds)
    const bandP = new Float64Array(NB);
    let carry = 0, lowPub = 0;
    for (let bnd = NB - 1; bnd >= 0; bnd--) {
      lowPub += simBand[bnd];
      if (simBand[bnd] > 0) { bandP[bnd] = (nBand[bnd] + carry) / search / simBand[bnd]; carry = 0; } else carry += nBand[bnd];
    }
    const extra = lowPub ? carry / search / lowPub : 0;
    let mean = 0, psum = 0;
    for (let j = from; j < ids.length; j++) {
      const p = tailOn && pays[j] >= keep ? 1 / search : bandP[band(pays[j])] + extra;
      natL.push(p); mean += p * pays[j]; psum += p;
    }
    if (Math.abs(psum - 1) > 1e-9) throw new Error(`natural probabilities of ${mode}/${S[k].key} sum to ${psum}`);
    const v = Math.max(0, s2 / search - (s1 / search) * (s1 / search));
    natMean += shares[k] * mean; natVar += shares[k] * shares[k] * v / search;
    strataOut.push({ key: S[k].key, naturalShare: shares[k], sims, search, keepX: keep / 100, published: ids.length - from, maxWinsFound: caps, naturalMeanX: +(mean / 100).toFixed(4) });
  }
  await flush();
  if (zs) { zs.end(); await once(outStream, 'finish'); }

  const nat = Float64Array.from(natL);
  const { lam, raw } = optimise(pays, cost, nat, grp, shares);
  // integer weights (ids are already in ascending order: strata in order, ids ascending inside each)
  const w = new Array(raw.length);
  for (let i = 0; i < raw.length; i++) w[i] = Math.max(1, Math.round(raw[i] * TOTAL_WEIGHT));
  let W = 0n, WP = 0n; for (let i = 0; i < w.length; i++) { W += BigInt(w[i]); WP += BigInt(w[i]) * BigInt(pays[i]); }
  const Wn = Number(W);
  let Whit = 0, Wcap = 0, mx = 0, Wbig = 0, WbigWin = 0, WbigBase = 0, Wbig100 = 0, Wbig250 = 0, W20 = 0, W50 = 0, W200 = 0, W1000 = 0;
  let Wmortar = 0, WmortarNoWin = 0, Wstomp = 0, WmortarWin = 0, Wm250 = 0, Wsub = 0;
  const gw = shares.map(() => 0), gp = shares.map(() => 0);
  const bon = {};
  for (let i = 0; i < w.length; i++) {
    const p = pays[i], x = inf[i], wi = w[i];
    gw[grp[i]] += wi; gp[grp[i]] += wi * p;
    if (p > 0) Whit += wi;
    if (p > 0 && p < 100 * cost) Wsub += wi;
    if (p >= E.WINCAP) Wcap += wi;
    if (p > mx) mx = p;
    if (p >= 2000) W20 += wi; if (p >= 5000) W50 += wi; if (p >= 20000) W200 += wi; if (p >= 100000) W1000 += wi;
    if (p >= 10000) { Wbig += wi; WbigWin += wi * p; WbigBase += wi * Math.min(p, x.base); if (x.maxMult >= 100) Wbig100 += wi; if (x.maxMult >= 250) Wbig250 += wi; }
    if (x.mortars) { Wmortar += wi; WmortarWin += wi * x.firstWin; if (x.litNoWin) WmortarNoWin += wi; }
    if (x.stomp) Wstomp += wi;
    if (x.firstMult >= 250) Wm250 += wi;
    if (x.kind !== 'none') {
      const s = bon[x.kind] || (bon[x.kind] = { weight: 0, win: 0, spins: 0, total: 0, retrig: 0, t5: 0, cap: 0 });
      s.weight += wi; s.win += wi * x.fsWin; s.spins += wi * x.spins; s.total += wi * x.endTotal; if (x.retrig) s.retrig += wi;
      if (p >= 500000) s.t5 += wi; if (p >= E.WINCAP) s.cap += wi;
    }
  }
  if (BOOKS) {
    const lines = new Array(ids.length); for (let i = 0; i < ids.length; i++) lines[i] = ids[i] + ',' + w[i] + ',' + pays[i];
    fs.writeFileSync(path.join(OUT, `lookUpTable_${mode}_0.csv`), lines.join('\n') + '\n');
  }
  index.modes.push({ name: mode, cost, events: bookFile, weights: `lookUpTable_${mode}_0.csv` });

  const rtp = Number(WP * 100000000n / (W * BigInt(cost) * 100n)) / 1000000;
  const M = report.modes[mode] = {
    cost, label: E.MODES[mode].label,
    rtp: +rtp.toFixed(4),
    hitRate: +(Whit / Wn).toFixed(4), hitOneIn: +(Wn / Whit).toFixed(3),
    winBelowCostPct: +(Wsub / Wn * 100).toFixed(2),
    maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(Wn / Wcap) : null,
    maxWinNatural: { found: strataOut.reduce((a, s) => a + s.maxWinsFound, 0), searched: strataOut.reduce((a, s) => a + s.search, 0) },
    tilt: +lam.toFixed(5), books: ids.length,
    naturalRtp: +(natMean / 100 / cost * 100).toFixed(3), naturalRtpStdErr: +(Math.sqrt(natVar) / 100 / cost * 100).toFixed(3),
    seconds: +((Date.now() - t0) / 1000).toFixed(1),
    strata: strataOut.map((s, k) => Object.assign(s, { pct: +(gw[k] / Wn * 100).toFixed(7), oneIn: oneIn(Wn, gw[k]), meanWinX: +(gp[k] / gw[k] / 100).toFixed(3) })),
    bonuses: Object.fromEntries(Object.entries(bon).map(([k, s]) => [k, {
      oneIn: oneIn(Wn, s.weight), meanWinX: +(s.win / s.weight / 100).toFixed(3), meanSpins: +(s.spins / s.weight).toFixed(3), meanEndLanternTotal: +(s.total / s.weight).toFixed(1),
      retriggerPct: +(s.retrig / s.weight * 100).toFixed(2), pAtLeast5000xPct: +(s.t5 / s.weight * 100).toFixed(4), maxWinPct: +(s.cap / s.weight * 100).toFixed(4) }])),
    // watch value: how much of a 100x+ win is added by the lanterns (win minus the unmultiplied run pays)
    bigWins: { atLeast100xOneIn: oneIn(Wn, Wbig), lanternShareOfWin: Wbig ? +(1 - WbigBase / WbigWin).toFixed(4) : null,
      withLanternTotal100PlusPct: Wbig ? +(Wbig100 / Wbig * 100).toFixed(2) : null, withLanternTotal250PlusPct: Wbig ? +(Wbig250 / Wbig * 100).toFixed(2) : null },
    winTiers: { atLeast20xOneIn: oneIn(Wn, W20), atLeast50xOneIn: oneIn(Wn, W50), atLeast200xOneIn: oneIn(Wn, W200), atLeast1000xOneIn: oneIn(Wn, W1000) },
    // first spin of the round (the paid spin in base/ante)
    firstSpin: { mortarOneIn: oneIn(Wn, Wmortar), mortarNoWinPct: Wmortar ? +(WmortarNoWin / Wmortar * 100).toFixed(2) : null, mortarMeanWinX: Wmortar ? +(WmortarWin / Wmortar / 100).toFixed(3) : null,
      stompOneIn: oneIn(Wn, Wstomp), lanternTotal250PlusOneIn: oneIn(Wn, Wm250) },
    risk: risk(pays, w, cost),
  };
  pack.modes[mode] = sampleIds(ids, w, PACK_SIZE[mode] || 3000, 1234 + mode.length * 977);
  console.log(`${mode.padEnd(8)} rtp ${M.rtp}%  hit 1/${M.hitOneIn}  max ${mx / 100}x 1 in ${M.maxWinOneIn} (found ${M.maxWinNatural.found})  natural ${M.naturalRtp}% +-${M.naturalRtpStdErr}  tilt ${lam.toFixed(5)}  P>=5000x ${(M.risk.pAtLeast5000x * 100).toFixed(4)}%  P>=10000x ${(M.risk.pAtLeast10000x * 100).toFixed(4)}%  books ${ids.length}  ${M.seconds}s`);
  console.log('         ' + M.strata.map(s => `${s.key} ${(s.pct).toPrecision(4)}% mean ${s.naturalMeanX}x (${s.published}, caps ${s.maxWinsFound})`).join('  '));
}

if (MERGE) {
  const old = JSON.parse(fs.readFileSync(path.join(ROOT, 'math', 'report.json'), 'utf8'));
  const oldIndex = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8'));
  const oldPack = JSON.parse(fs.readFileSync(path.join(ROOT, 'game', 'demo-pack.js'), 'utf8').replace(/^[\s\S]*?window\.BONELEGS_PACK=/, '').replace(/;\s*$/, ''));
  const fresh = report.modes; report.modes = {};
  for (const k of Object.keys(E.MODES)) { report.modes[k] = fresh[k] || old.modes[k]; if (!fresh[k]) pack.modes[k] = oldPack.modes[k]; }
  index.modes = Object.keys(E.MODES).map(k => index.modes.find(m => m.name === k) || oldIndex.modes.find(m => m.name === k));
  report.merged = Object.keys(fresh);
}
const all = Object.values(report.modes), rtps = all.map(m => m.rtp);
const mys = report.modes.mystery;
report.checks = {
  rtpBand_96_15_96_30: rtps.every(r => r >= BAND[0] && r <= BAND[1]),
  rtpSpreadAtMost0_15: Math.max(...rtps) - Math.min(...rtps) <= 0.15,
  baseHitAtLeast1in20: !report.modes.base || report.modes.base.hitOneIn <= 20,
  baseStdDevAtLeast0_6: !report.modes.base || report.modes.base.risk.stdDevBet >= 0.6,
  maxWinObtainableEveryMode: all.every(m => m.maxWin === E.WINCAP / 100 && m.maxWinNatural.found > 0),
  maxWinAtLeast1in10M: all.every(m => m.maxWinOneIn && m.maxWinOneIn <= 1e7),
  tiltSmall: all.every(m => Math.abs(m.tilt) <= 0.05),
  p5000xUnder1pct: all.every(m => m.risk.pAtLeast5000x <= 0.01),
  p10000xUnder0_2pct: all.every(m => m.risk.pAtLeast10000x <= 0.002),
  etlOver40xUnder0_8: all.every(m => m.risk.etlOver40xCost <= 0.8),
  cvarPerCostUnder700: all.every(m => m.risk.cvar1pctPerCost <= 700),
  maxCostUnder1000: all.every(m => m.cost <= 1000),
  wildRideAlwaysPays: !report.modes.ride || report.modes.ride.hitRate === 1,
  mysterySharesExact: !mys || E.MYSTERY.p.every((p, k) => Math.abs(mys.strata[k].pct - p * 100) < 0.001),
};
console.log('checks', report.checks);
if (Object.values(report.checks).some(v => !v)) process.exitCode = 1;
if (FULL || MERGE) {
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
  fs.writeFileSync(TEST ? path.join(OUT, 'report.json') : path.join(ROOT, 'math', 'report.json'), JSON.stringify(report, null, 2));
  if (TEST) return;
  fs.mkdirSync(path.join(ROOT, 'game'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
  fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js — ids sampled from the published lookup tables */\nwindow.BONELEGS_PACK=' +
    JSON.stringify({ modes: Object.fromEntries(Object.keys(E.MODES).map(k => [k, pack.modes[k]])), report: { targetRtp: TARGET_RTP, wincap: report.wincap, modes: Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, maxWin: m.maxWin, maxWinOneIn: m.maxWinOneIn, hitOneIn: m.hitOneIn, strata: m.strata.map(s => ({ key: s.key, pct: s.pct, meanWinX: s.meanWinX })) }])) } }) + ';\n');
} else {
  fs.writeFileSync(path.join(ROOT, 'math', 'report.partial.json'), JSON.stringify(report, null, 2));
  console.log('partial or scaled run: index.json, report.json and demo-pack.js were NOT written (see math/report.partial.json)');
}
})();
