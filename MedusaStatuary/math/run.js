#!/usr/bin/env node
/* Medusa Statuary math build — AsteraWorks (AW31). Structure from Bonelegs (asteraworks/YagaHut/math/run.js).
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        zstd JSON-lines, one book per simulation, in id order
     publish/lookUpTable_<mode>_0.csv      id, weight (uint64), payoutMultiplier
   plus math/report.json (RTP, hit rate, max win, std, risk figures, statue-multiplier share of big wins, Mystery outcome
   floor figures, the local copy of the Studio checks), game/demo-pack.js and game/engine.js (byte copy).

   How the tables are built (no made-up rounds anywhere; every book is engine.playRound(mode, id)):
   1. Layers (engine.js STRATA): rare openings (3, 4, 5+ BONUS; the Mystery outcomes) get their own id range and many
      rounds, and every layer is given its exact natural probability (engine.strataShares).
   2. Tail search: inside a layer the first `sims` ids are all published. The ids after them, up to `search`, are played
      too, but published only when they pay `keep` bets or more; such a round stands for 1/search of the layer. For the
      smaller rounds the payouts are split into narrow bands; how often a band comes up is measured over ALL searched ids
      and shared equally by the published rounds of that band. Max win is reached ONLY by such natural rounds.
   3. Tilt: inside every layer the weights are bent by exp(lambda * log(1 + pay / cost)) so the weighted RTP is exactly the
      target; one lambda per mode, layers keep their shares. lambda is kept small by tuning engine.js.
   Settings: math/ayar.json (target, band, plan per layer, limits).
   Usage:  node math/run.js [--scale 0.1] [--modes base,garden] [--no-books] [--merge]
           a scaled or partial run never writes index.json / report.json / demo-pack.js (it writes math/report.partial.json).
           --merge with --modes (full scale, with books): rebuilds only those modes and merges them into the existing
           report.json, index.json and game/demo-pack.js (the other modes' figures and files are left as they are; the
           checks are run again over every mode). Used for the Mystery-only rebuild of 2 Dec 2026.
   Needs Node 22.15+ (built-in zstd). A full build is a heavy job: run it through <root>/orkestra/sira.js.            */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { once } = require('events');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const E = require(path.join(ROOT, 'engine.js'));
const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8'));

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SCALE = +opt('--scale', 1), ONLY = opt('--modes', null), BOOKS = !args.includes('--no-books');
const FULL = !ONLY && BOOKS && SCALE === 1;
const MERGE = !!ONLY && BOOKS && SCALE === 1 && args.includes('--merge');
const TARGET = AYAR.hedefRtp / 100, BAND = AYAR.bant, TOTAL_WEIGHT = 1e15;
const modes = ONLY ? ONLY.split(',') : Object.keys(E.MODES);
for (const m of modes) if (!E.MODES[m]) { console.error('run.js: unknown mode ' + m); process.exit(2); }
const planOf = mode => (E.isSpin(mode) ? AYAR.plan.spin : AYAR.plan[mode]);
if (BOOKS) fs.mkdirSync(OUT, { recursive: true });

// payout bands for the natural-probability estimate: band 0 = no win, then geometric steps of x1.2 (pay in 1/100 bet)
const NB = 110, LOG12 = Math.log(1.2);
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

// exponential tilt on log-payout; nat[i] = natural probability of round i inside its layer grp[i]; layers keep their shares
function optimise(pays, cost, nat, grp, shares) {
  const target = TARGET * cost * 100, n = pays.length, G = shares.length;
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

// what happened in a book (for the report)
function info(book) {
  const x = { kind: 'none', fsWin: 0, steps: 0, statues: 0, floored: 0, lineWin: 0, payWin: 0, multWin10: 0, maxMult: 1, bonusCount: 0 };
  for (const e of book.events) {
    if (e.type === 'reveal' && e.bonus) x.bonusCount = e.bonus.length;
    else if (e.type === 'win') for (const l of e.lines) { x.lineWin += l.win; x.payWin += l.pay; if (l.mult >= 10) x.multWin10 += l.win; if (l.mult > x.maxMult) x.maxMult = l.mult; }
    else if (e.type === 'fsTrigger') x.kind = e.kind;
    else if (e.type === 'floor') x.floored = 1;
    else if (e.type === 'fsEnd') { x.fsWin = e.win; x.steps = e.steps; x.statues = e.statues.length; }
  }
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
// weighted quantiles of a subset (pays in x bet)
function quant(list, price) {
  if (!list.length) return null;
  list.sort((a, b) => a[0] - b[0]); let W = 0, m = 0, below = 0; for (const [p, w] of list) { W += w; m += p * w; if (p < price) below += w; }
  const q = f => { let c = 0; for (const [p, w] of list) { c += w; if (c >= f * W) return p; } return list[list.length - 1][0]; };
  return { meanX: +(m / W).toFixed(3), minX: list[0][0], p10X: q(0.1), medianX: q(0.5), p90X: q(0.9), belowPricePct: +(below / W * 100).toFixed(4) };
}

const report = { game: AYAR.oyun, studio: AYAR.studyo, builtAt: new Date().toISOString(), targetRtp: +(TARGET * 100).toFixed(4), rtpBand: BAND, wincap: E.WINCAP / 100, scale: SCALE, modes: {} };
let index = { modes: [] }; const pack = { modes: {} };
if (MERGE) {      // start from the published build: the modes rebuilt now replace their own entries only
  const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'report.json'), 'utf8'));
  Object.assign(report, { builtAt: old.builtAt, rebuiltAt: report.builtAt, rebuiltModes: modes }); report.modes = old.modes;
  index = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8'));
  const dp = fs.readFileSync(path.join(ROOT, 'game', 'demo-pack.js'), 'utf8'), j = dp.indexOf('window.OYUN_PAKET=');
  Object.assign(pack.modes, JSON.parse(dp.slice(j + 18).replace(/;\s*$/, '')).modes);
}
const oneIn = (W, w) => (w > 0 ? +(W / w).toPrecision(6) : null);

(async () => {
  for (const mode of modes) {
    const cost = E.MODES[mode].cost, S = E.strataFor(mode), shares = E.strataShares(mode), plan = planOf(mode), t0 = Date.now();
    const bookFile = `books_${mode}.jsonl.zst`;
    let zs = null, outStream = null, buf = [];
    if (BOOKS) { zs = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: 12 } }); outStream = fs.createWriteStream(path.join(OUT, bookFile)); zs.pipe(outStream); }
    const flush = async () => { if (zs && buf.length) { const ok = zs.write(buf.join('')); buf = []; if (!ok) await once(zs, 'drain'); } };
    const ids = [], pays = [], inf = [], grp = [], natL = [], strataOut = [];
    let natMean = 0, natVar = 0;
    for (let k = 0; k < S.length; k++) {
      const sims = Math.max(200, Math.round(plan[k].sims * SCALE)), search = Math.max(sims, Math.round(plan[k].search * SCALE)), keep = plan[k].keep * 100, off = k * E.STEP;
      if (search > E.STEP) throw new Error(`search of ${mode}/${S[k].key} runs past the id range of its layer`);
      const from = ids.length, nBand = new Float64Array(NB), simBand = new Float64Array(NB), tailOn = search > sims;
      let caps = 0, s1 = 0, s2 = 0;
      for (let i = 1; i <= search; i++) {
        const id = off + i; let pm;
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
        if (!(tailOn && pm >= keep)) { const bnd = band(pm); nBand[bnd]++; if (i <= sims) simBand[bnd]++; }
        if (pm >= E.WINCAP) caps++;
        s1 += pm; s2 += pm * pm;
      }
      // natural probability of every published round inside its layer (see the header)
      const bandP = new Float64Array(NB); let carry = 0, lowPub = 0;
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
      strataOut.push({ key: S[k].key, naturalShare: shares[k], firstId: off + 1, sims, search, keepX: keep / 100, published: ids.length - from, maxWinsFound: caps, naturalMeanX: +(mean / 100).toFixed(4) });
    }
    await flush();
    if (zs) { zs.end(); await once(outStream, 'finish'); }

    const nat = Float64Array.from(natL), { lam, raw } = optimise(pays, cost, nat, grp, shares);
    const w = new Array(raw.length); for (let i = 0; i < raw.length; i++) w[i] = Math.max(1, Math.round(raw[i] * TOTAL_WEIGHT));
    let W = 0n, WP = 0n; for (let i = 0; i < w.length; i++) { W += BigInt(w[i]); WP += BigInt(w[i]) * BigInt(pays[i]); }
    const Wn = Number(W);
    let Whit = 0, Wcap = 0, mx = 0, Wsub = 0, W20 = 0, W100 = 0, W1000 = 0, Wbig = 0, WbigWin = 0, WbigPay = 0, WbigM10 = 0, Wbig250 = 0;
    const gw = shares.map(() => 0), gp = shares.map(() => 0), bon = {}, outcome = S.map(() => []);
    for (let i = 0; i < w.length; i++) {
      const p = pays[i], x = inf[i], wi = w[i];
      gw[grp[i]] += wi; gp[grp[i]] += wi * p;
      if (p > 0) Whit += wi; if (p > 0 && p < 100 * cost) Wsub += wi; if (p >= E.WINCAP) Wcap += wi; if (p > mx) mx = p;
      if (p >= 2000) W20 += wi; if (p >= 10000) W100 += wi; if (p >= 100000) W1000 += wi;
      if (p >= 10000 && x.lineWin > 0) { Wbig += wi; WbigWin += wi * x.lineWin; WbigPay += wi * x.payWin; WbigM10 += wi * x.multWin10; if (x.maxMult >= 250) Wbig250 += wi; }
      if (x.kind !== 'none') {
        const s = bon[x.kind] || (bon[x.kind] = { weight: 0, win: 0, steps: 0, statues: 0, floored: 0, t5: 0, cap: 0, list: [] });
        s.weight += wi; s.win += wi * x.fsWin; s.steps += wi * x.steps; s.statues += wi * x.statues; s.floored += wi * x.floored;
        if (p >= 500000) s.t5 += wi; if (p >= E.WINCAP) s.cap += wi; s.list.push([x.fsWin / 100, wi]);
      }
      if (mode === 'mystery') outcome[grp[i]].push([p / 100, wi]);
    }
    if (BOOKS) {
      const lines = new Array(ids.length); for (let i = 0; i < ids.length; i++) lines[i] = ids[i] + ',' + w[i] + ',' + pays[i];
      fs.writeFileSync(path.join(OUT, `lookUpTable_${mode}_0.csv`), lines.join('\n') + '\n');
    }
    { const e = { name: mode, cost, events: bookFile, weights: `lookUpTable_${mode}_0.csv` }, at = index.modes.findIndex(x => x.name === mode);
      if (at >= 0) index.modes[at] = e; else index.modes.push(e); }
    const rtp = Number(WP * 100000000n / (W * BigInt(cost) * 100n)) / 1000000;
    const M = report.modes[mode] = {
      cost, label: E.MODES[mode].label, rtp: +rtp.toFixed(4),
      hitRate: +(Whit / Wn).toFixed(4), hitOneIn: +(Wn / Whit).toFixed(3), winBelowCostPct: +(Wsub / Wn * 100).toFixed(2),
      maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(Wn / Wcap) : null,
      maxWinNatural: { found: strataOut.reduce((a, s) => a + s.maxWinsFound, 0), searched: strataOut.reduce((a, s) => a + s.search, 0) },
      tilt: +lam.toFixed(5), books: ids.length,
      naturalRtp: +(natMean / 100 / cost * 100).toFixed(3), naturalRtpStdErr: +(Math.sqrt(natVar) / 100 / cost * 100).toFixed(3),
      seconds: +((Date.now() - t0) / 1000).toFixed(1),
      layers: strataOut.map((s, k) => Object.assign(s, { pct: +(gw[k] / Wn * 100).toFixed(7), oneIn: oneIn(Wn, gw[k]), meanWinX: +(gp[k] / gw[k] / 100).toFixed(3) })),
      bonuses: Object.fromEntries(Object.entries(bon).map(([k, s]) => [k, Object.assign({
        oneIn: oneIn(Wn, s.weight), meanWinX: +(s.win / s.weight / 100).toFixed(3), meanSteps: +(s.steps / s.weight).toFixed(3), meanStatues: +(s.statues / s.weight).toFixed(2),
        flooredPct: +(s.floored / s.weight * 100).toFixed(4), pAtLeast5000xPct: +(s.t5 / s.weight * 100).toFixed(4), maxWinPct: +(s.cap / s.weight * 100).toFixed(4) },
        { bonusWin: quant(s.list, E.MODES.mystery.cost) })])),
      // small base x big multiplier: of every 100x+ round, how much of the line win the statue plinths add, and how much
      // of it comes from runs multiplied x10 or more
      bigWins: { atLeast100xOneIn: oneIn(Wn, Wbig), statueShareOfWin: Wbig ? +(1 - WbigPay / WbigWin).toFixed(4) : null,
        winFromRunsX10PlusPct: Wbig ? +(WbigM10 / WbigWin * 100).toFixed(2) : null, withRunMult250PlusPct: Wbig ? +(Wbig250 / Wbig * 100).toFixed(2) : null },
      winTiers: { atLeast20xOneIn: oneIn(Wn, W20), atLeast100xOneIn: oneIn(Wn, W100), atLeast1000xOneIn: oneIn(Wn, W1000) },
      risk: risk(pays, w, cost),
    };
    if (mode === 'mystery') M.outcomes = Object.fromEntries(S.map((s, k) => [s.key, Object.assign({ sharePct: +(gw[k] / Wn * 100).toFixed(6) }, quant(outcome[k], cost))]));
    pack.modes[mode] = sampleIds(ids, w, AYAR.paket[mode] || AYAR.paket.varsayilan, 1234 + mode.length * 977);
    console.log(`${mode.padEnd(8)} rtp ${M.rtp}%  hit 1/${M.hitOneIn}  max ${mx / 100}x 1 in ${M.maxWinOneIn} (found ${M.maxWinNatural.found})  natural ${M.naturalRtp}% +-${M.naturalRtpStdErr}  tilt ${lam.toFixed(5)}  sd ${M.risk.stdDevBet}  P>=5000x ${(M.risk.pAtLeast5000x * 100).toFixed(4)}%  P>=10000x ${(M.risk.pAtLeast10000x * 100).toFixed(4)}%  books ${ids.length}  ${M.seconds}s`);
    console.log('         ' + M.layers.map(s => `${s.key} ${s.pct.toPrecision(4)}% mean ${s.naturalMeanX}x (${s.published}, caps ${s.maxWinsFound})`).join('  '));
  }

  const all = Object.values(report.modes), rtps = all.map(m => m.rtp), R = AYAR.risk, base = report.modes[AYAR.tabanMod], mys = report.modes.mystery;
  const top = mys && mys.outcomes ? mys.outcomes[AYAR.mystery.ustSonuc] : null;
  report.checks = {
    rtpInBrandBand: rtps.every(r => r >= BAND[0] && r <= BAND[1]),
    rtpInStakeBand: rtps.every(r => r >= AYAR.stakeBandi[0] && r <= AYAR.stakeBandi[1]),
    rtpSpreadBetweenModes: Math.max(...rtps) - Math.min(...rtps) <= AYAR.modFarki,
    baseHitRate: !base || base.hitOneIn <= AYAR.tabanIsabet,
    baseStdDevHigh: !base || base.risk.stdDevBet >= AYAR.tabanStdEnAz,
    maxWinObtainableEveryMode: all.every(m => m.maxWin === E.WINCAP / 100 && m.maxWinNatural.found > 0),
    maxWinAtLeast1in10M: all.every(m => m.maxWinOneIn && m.maxWinOneIn <= AYAR.maksKazanc.enSeyrek),
    tiltSmall: all.every(m => Math.abs(m.tilt) <= AYAR.tiltSiniri),
    pAtLeast5000x: all.every(m => m.risk.pAtLeast5000x <= R.p5000x),
    pAtLeast10000x: all.every(m => m.risk.pAtLeast10000x <= R.p10000x),
    etlOver40x: all.every(m => m.risk.etlOver40xCost <= R.etl40),
    cvarPerCost: all.every(m => m.risk.cvar1pctPerCost <= R.cvarMaliyet),
    maxCost: all.every(m => m.cost <= R.enCokMaliyet),
    oneGlanceAlwaysPays: !report.modes.glance || report.modes.glance.hitRate === 1,
    mysterySharesExact: !mys || E.MYSTERY.p.every((p, k) => Math.abs(mys.layers[k].pct - p * 100) < 0.001),
    mysteryTopNeverBelowPrice: !top || (top.belowPricePct === 0 && top.minX >= AYAR.mystery.fiyat),
    mysteryTopP10: !top || top.p10X >= AYAR.mystery.p10Hedef,
  };
  console.log('checks', report.checks);
  const failed = Object.entries(report.checks).filter(([, v]) => !v).map(([k]) => k);
  if (FULL || MERGE) {
    fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
    fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(report, null, 2));
    const kisa = Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, label: m.label, maxWin: m.maxWin, maxWinOneIn: m.maxWinOneIn, hitOneIn: m.hitOneIn,
      bonuses: Object.fromEntries(Object.entries(m.bonuses).map(([b, s]) => [b, { oneIn: s.oneIn, meanWinX: s.meanWinX }])) }]));
    fs.mkdirSync(path.join(ROOT, 'game'), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js: ids sampled from the published lookup tables, and the figures the rules page shows */\nwindow.OYUN_PAKET=' +
      JSON.stringify({ modes: pack.modes, report: { targetRtp: report.targetRtp, wincap: report.wincap, mystery: E.MYSTERY, modes: kisa } }) + ';\n');
    fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
  } else {
    fs.writeFileSync(path.join(__dirname, 'report.partial.json'), JSON.stringify(report, null, 2));
    console.log('partial or scaled run: index.json, report.json and demo-pack.js were NOT written (see math/report.partial.json)');
  }
  if (failed.length) { console.log('FAILED: ' + failed.join(', ')); process.exitCode = 1; }
})().catch(e => { console.error(e); process.exitCode = 1; });
