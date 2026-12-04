#!/usr/bin/env node
/* Rat Knotwork math build (from the template kits/sablon-oyun/math/run.js via Vampire Teller, 2 Dec 2026).
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        zstd JSON-lines, one book per published round, in id order
     publish/lookUpTable_<mode>_0.csv      id, weight (uint64), payoutMultiplier
   plus math/report.json (RTP, hit rate, max win, layers, the knot, Mystery floor, risk figures, the local copy of the Studio
   checks), math/oynaklik.json (per mode: std of the payout x bet = Studio "Volatility" for base), game/demo-pack.js (ids sampled
   from the lookup tables, for the preview client) and game/engine.js (byte copy).

   Sampling. Every round is a natural round of engine.js; nothing is boosted or scripted.
   1. Layered ids: every layer of engine.katmanlar(mode) is sampled on its own and enters the table with its exact natural
      probability (so the Mystery Grate shares are exact).
   2. Tail search (math/ayar.json "arama": { mode: { layer: { kadar, esik } } }): inside a layer the first `sims` ids are all
      published; the ids after them, up to `kadar`, are played too and those paying `esik` x bet or more are published as well.
      A round paying `esik` or more therefore weighs 1 / kadar of the layer, the other rounds share the rest equally. Big wins and
      the max win get the frequency they have in a sample many times larger than the published one (unbiased).
   3. Tilt: inside every layer the natural weights are bent by exp(lambda * log(1 + pay / cost)) so the weighted RTP is exactly
      the target; one lambda per mode, layers keep their shares, max-win rounds keep their natural frequency.

   Settings: math/ayar.json. Command line overrides:
     node math/run.js [--modes base,race] [--rtp 96.69] [--bant 96.68,96.70] [--sims-carpan 0.1] [--no-books]
   --modes builds only those modes and leaves index.json, report.json, oynaklik.json and the demo pack alone.
   --modes ... --merge (full scale, with books): rebuilds only those modes and merges them into the existing report.json,
   index.json, oynaklik.json and game/demo-pack.js (the other modes' figures and files stay as they are; the checks run again
   over every mode). Used for the Mystery-only rebuild of 2 Dec 2026.
   Needs Node 22.15+ (built-in zstd). A full build is a heavy job: run it through <root>/orkestra/sira.js.            */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), { once } = require('events');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const E = require(path.join(ROOT, 'engine.js'));
const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8'));

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ONLY = opt('--modes', null), BOOKS = !args.includes('--no-books'), KATSAYI = +opt('--sims-carpan', 1);
const MERGE = !!ONLY && BOOKS && KATSAYI === 1 && args.includes('--merge');
const TARGET = +opt('--rtp', AYAR.hedefRtp) / 100;
const BANT = opt('--bant', null) ? opt('--bant').split(',').map(Number) : AYAR.bant;
if (!(TARGET > 0.5 && TARGET < 1) || !(BANT[0] <= TARGET * 100 && TARGET * 100 <= BANT[1])) { console.error('run.js: the target RTP must lie inside the band (' + TARGET * 100 + ' in ' + BANT + ')'); process.exit(2); }
const modes = ONLY ? ONLY.split(',') : Object.keys(E.MODES);
for (const m of modes) if (!E.MODES[m]) { console.error('run.js: unknown mode ' + m); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const simsOf = (mode, layer) => Math.max(200, Math.round(KATSAYI * (((AYAR.sims.mod || {})[mode] || {})[layer] || (AYAR.sims.katman || {})[layer] || AYAR.sims.varsayilan)));
const searchOf = (mode, layer) => { const a = ((AYAR.arama || {})[mode] || {})[layer]; return a ? { kadar: Math.round(KATSAYI * a.kadar), esik: a.esik } : null; };
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

function sampleIds(ids, w, n, seed) {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cum = new Float64Array(w.length); let s = 0;
  for (let i = 0; i < w.length; i++) { s += w[i]; cum[i] = s; }
  const out = [];
  for (let k = 0; k < n; k++) { const x = rnd() * s; let lo = 0, hi = w.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } out.push(ids[lo]); }
  return out;
}

/* Exponential tilt inside each layer. pays[i] (1/100 bet), layer[i], q[i] = natural weight of the round inside its layer
   (sums to 1 per layer), share[k] = the layer's natural probability. Max-win rounds keep share * q (their natural frequency).
   Returns raw (real-valued) weights for every round. */
function optimise(pays, layer, isCap, q, share, cost) {
  const target = TARGET * cost * 100, n = pays.length, G = share.length;
  const f = pays.map(p => Math.log1p(p / 100 / cost)), capP = new Float64Array(G);
  for (let i = 0; i < n; i++) if (isCap[i]) capP[layer[i]] += q[i];
  const sums = lam => {
    let mx = -Infinity; for (let i = 0; i < n; i++) if (!isCap[i]) mx = Math.max(mx, lam * f[i]);
    const ws = new Float64Array(G), wp = new Float64Array(G);
    for (let i = 0; i < n; i++) { if (isCap[i]) continue; const w = q[i] * Math.exp(lam * f[i] - mx); ws[layer[i]] += w; wp[layer[i]] += w * pays[i]; }
    return { mx, ws, wp };
  };
  const meanFor = lam => { const { ws, wp } = sums(lam); let m = 0; for (let k = 0; k < G; k++) m += share[k] * ((1 - capP[k]) * (ws[k] > 0 ? wp[k] / ws[k] : 0) + capP[k] * E.WINCAP); return m; };
  let lo = -4, hi = 4;
  if (meanFor(lo) > target || meanFor(hi) < target) throw new Error('RTP target is outside the range the sampled rounds can reach (' + target + ')');
  for (let it = 0; it < 90; it++) { const m = (lo + hi) / 2; if (meanFor(m) < target) lo = m; else hi = m; }
  const lam = (lo + hi) / 2, { mx, ws } = sums(lam);
  const raw = f.map((x, i) => (isCap[i] ? share[layer[i]] * q[i] : share[layer[i]] * (1 - capP[layer[i]]) * q[i] * Math.exp(lam * x - mx) / ws[layer[i]]));
  return { lam, raw, capP };
}
function toInts(raw) { let min = Infinity; for (const x of raw) if (x > 0 && x < min) min = x; const scale = Math.max(1e5 / min, 1); return raw.map(x => Math.max(1, Math.round(x * scale))); }

// what the report says about a book: bonus kind and win, the knot's part of the wins, the biggest knot multiplier that paid
function info(book) {
  let kind = 'none', fsWin = 0, spins = 0, winSum = 0, multPart = 0, maxMult = 0, floor = 0;
  for (const e of book.events) {
    if (e.type === 'win') { winSum += e.win; multPart += e.win - e.pays; if (e.mult > maxMult) maxMult = e.mult; }
    else if (e.type === 'fsTrigger') kind = e.kind;
    else if (e.type === 'fsEnd') { fsWin = e.win; spins = e.spins; }
    else if (e.type === 'floor') floor = 1;
  }
  return { kind, win: fsWin, spins, winSum, multPart, maxMult, floor };
}
function bonusStats(inf, w) {
  const stats = {}; let W = 0;
  inf.forEach((x, i) => { W += w[i]; if (x.kind === 'none') return; const s = stats[x.kind] || (stats[x.kind] = { weight: 0, win: 0, spins: 0, floor: 0 }); s.weight += w[i]; s.win += w[i] * x.win; s.spins += w[i] * x.spins; s.floor += w[i] * x.floor; });
  return Object.fromEntries(Object.entries(stats).map(([k, s]) => [k, { oneIn: +(W / s.weight).toFixed(2), meanWinX: +(s.win / s.weight / 100).toFixed(4), meanSpins: +(s.spins / s.weight).toFixed(4), floorShare: +(s.floor / s.weight).toFixed(6) }]));
}
// weighted percentile of the payout (x bet) over the rounds idx (all rounds when omitted)
function percentile(P, Wt, q, idx) {
  const order = (idx || P.map((_, i) => i)).slice().sort((a, b) => P[a] - P[b]); let W = 0; for (const i of order) W += Wt[i];
  let acc = 0; for (const i of order) { acc += Wt[i]; if (acc >= q * W) return P[i] / 100; }
  return P[order[order.length - 1]] / 100;
}
// risk figures the Engine math checks look at (estimates: the official formulas are not published in full)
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

const report = { game: AYAR.oyun, studio: AYAR.studyo, builtAt: new Date().toISOString(), targetRtp: +(TARGET * 100).toFixed(4), rtpBand: BANT, wincap: E.WINCAP / 100, simsScale: KATSAYI,
  engineSha256: sha(path.join(ROOT, 'engine.js')), tuning: E.T, modes: {} };
let index = { modes: [] }; const pack = { modes: {} };
if (MERGE) {      // start from the published build: the modes rebuilt now replace their own entries only
  const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'report.json'), 'utf8'));
  Object.assign(report, { builtAt: old.builtAt, rebuiltAt: report.builtAt, rebuiltModes: modes }); report.modes = old.modes;
  index = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8'));
  const dp = fs.readFileSync(path.join(ROOT, 'game', 'demo-pack.js'), 'utf8'), j = dp.indexOf('window.OYUN_PAKET=');
  Object.assign(pack.modes, JSON.parse(dp.slice(j + 18).replace(/;\s*$/, '')).modes);
}

(async () => {
  for (const mode of modes) {
    const cost = E.MODES[mode].cost, layers = E.katmanlar(mode), t0 = Date.now(), bookFile = `books_${mode}.jsonl.zst`;
    let zs = null, outStream = null, buf = [];
    if (BOOKS) { zs = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: 12 } }); outStream = fs.createWriteStream(path.join(OUT, bookFile)); zs.pipe(outStream); }
    const flush = async () => { if (zs && buf.length) { const ok = zs.write(buf.join('')); buf = []; if (!ok) await once(zs, 'drain'); } };
    const ids = [], pays = [], lay = [], isCap = [], inf = [], q = [], layerRep = [];
    const share = layers.map(L => L.olasilik);
    if (Math.abs(share.reduce((a, b) => a + b, 0) - 1) > 1e-9) throw new Error(mode + ': the layer probabilities do not add up to 1');
    // layers in id order (and inside a layer: the body, then the tail search), so books and the table are in id order without sorting
    for (let k = 0; k < layers.length; k++) {
      const L = layers[k], n = simsOf(mode, L.ad), S = searchOf(mode, L.ad), upto = S ? Math.max(n, S.kadar) : n, keep = S ? S.esik * 100 : Infinity;
      if (upto >= E.KATMAN_BOYU) throw new Error(mode + ': layer ' + L.ad + ' needs more ids than KATMAN_BOYU');
      const first = ids.length; let tails = 0, bodies = 0, sum = 0, caps = 0, natCap = 0;
      for (let i = 1; i <= upto; i++) {
        const b = E.playRound(mode, L.taban + i), p = b.payoutMultiplier, tail = p >= keep;
        if (tail) tails++;
        if (i > n && !tail) continue;
        if (!tail) bodies++;
        const cap = p >= E.WINCAP;
        ids.push(b.id); pays.push(p); lay.push(k); isCap.push(cap); inf.push(info(b)); q.push(tail ? 1 : 0); if (cap) caps++;
        if (zs) { buf.push(JSON.stringify(b) + '\n'); if (buf.length >= 2000) await flush(); }
      }
      // natural weight inside the layer: a tail round 1 / upto, a body round (1 - tails / upto) / bodies
      for (let i = first; i < ids.length; i++) { q[i] = q[i] ? 1 / upto : (1 - tails / upto) / bodies; sum += q[i] * pays[i]; if (isCap[i]) natCap += q[i]; }
      layerRep.push({ ad: L.ad, firstId: L.taban + 1, sims: n, search: S ? upto : null, keepX: S ? S.esik : null, tailRounds: S ? tails : null, published: ids.length - first,
        probability: +L.olasilik.toPrecision(10), oneIn: +(1 / L.olasilik).toFixed(2), naturalMeanX: +(sum / 100).toFixed(4), maxWinRounds: caps, maxWinNaturalP: +natCap.toPrecision(6) });
    }
    await flush();
    if (zs) { zs.end(); await once(outStream, 'finish'); }

    const { lam, raw } = optimise(pays, lay, isCap, q, share, cost), w = toInts(raw);
    let W = 0, WP = 0, Whit = 0, Wcap = 0, mx = 0, Wbig = 0, WbigWin = 0, WbigMult = 0; const Wl = layers.map(() => 0), Wm = { 100: 0, 250: 0, 500: 0, 1000: 0 };
    for (let i = 0; i < ids.length; i++) {
      W += w[i]; WP += w[i] * pays[i]; Wl[lay[i]] += w[i];
      if (pays[i] > 0) Whit += w[i]; if (isCap[i]) Wcap += w[i]; if (pays[i] > mx) mx = pays[i];
      if (pays[i] >= 100 * 100) { Wbig += w[i]; WbigWin += w[i] * inf[i].winSum; WbigMult += w[i] * inf[i].multPart; }
      for (const t in Wm) if (inf[i].maxMult >= +t) Wm[t] += w[i];
    }
    const lut = `lookUpTable_${mode}_0.csv`;
    fs.writeFileSync(path.join(OUT, lut), ids.map((id, i) => `${id},${w[i]},${pays[i]}`).join('\n') + '\n');
    { const e = { name: mode, cost, events: bookFile, weights: lut }, at = index.modes.findIndex(x => x.name === mode);
      if (at >= 0) index.modes[at] = e; else index.modes.push(e); }
    layerRep.forEach((r, k) => { r.tableShare = +(Wl[k] / W).toPrecision(10); });
    const natural = layers.reduce((a, L, k) => a + L.olasilik * layerRep[k].naturalMeanX, 0) / cost * 100;
    // Mystery floor (kurallar.md §6): per outcome min, p10, median and the share paid below the Mystery price
    let floorRep = null;
    if (mode === 'mystery' || mode === 'base' || mode === 'ante') {
      floorRep = {};
      layers.forEach((L, k) => {
        if (L.ad === 'dogal') return;
        const idx = []; for (let i = 0; i < ids.length; i++) if (lay[i] === k) idx.push(i);
        let ws = 0, wb = 0, mean = 0, min = Infinity; for (const i of idx) { ws += w[i]; mean += w[i] * pays[i]; if (pays[i] < E.MODES.mystery.cost * 100) wb += w[i]; if (pays[i] < min) min = pays[i]; }
        floorRep[L.ad] = { share: +(ws / W).toPrecision(8), meanX: +(mean / ws / 100).toFixed(2), minX: min / 100, p10X: percentile(pays, w, 0.1, idx), medianX: percentile(pays, w, 0.5, idx),
          belowMysteryPricePct: +(wb / ws * 100).toFixed(4), mysteryPrice: E.MODES.mystery.cost };
      });
    }
    report.modes[mode] = {
      cost, label: E.MODES[mode].label, rtp: +(WP / W / 100 / cost * 100).toFixed(4),
      hitRate: +(Whit / W).toFixed(4), hitOneIn: +(W / Whit).toFixed(3),
      maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(W / Wcap) : null, maxWinRounds: isCap.filter(Boolean).length,
      tilt: +lam.toFixed(4), naturalRtp: +natural.toFixed(3), books: ids.length, layers: layerRep,
      bonuses: bonusStats(inf, w),
      bigWins: { atLeast100xOneIn: Wbig ? Math.round(W / Wbig) : null, knotShareOfWin: WbigWin ? +(WbigMult / WbigWin).toFixed(4) : null },
      knotSeen: Object.fromEntries(Object.entries(Wm).map(([t, x]) => ['x' + t + 'OneIn', x ? +(W / x).toFixed(2) : null])),
      zeroPayShare: +((W - Whit) / W).toFixed(8),
      percentiles: { p50: percentile(pays, w, 0.5), p90: percentile(pays, w, 0.9), p99: percentile(pays, w, 0.99), p999: percentile(pays, w, 0.999) },
      mysteryFloor: floorRep,
      risk: risk(pays, w, cost), seconds: +((Date.now() - t0) / 1000).toFixed(1),
    };
    if (BOOKS) report.modes[mode].booksMB = +(fs.statSync(path.join(OUT, bookFile)).size / 1048576).toFixed(1);
    pack.modes[mode] = sampleIds(ids, w, AYAR.paket[mode] || AYAR.paket.varsayilan, 1234 + mode.length * 977);
    const r = report.modes[mode];
    console.log(`${mode.padEnd(8)} rtp ${r.rtp}%  hit 1/${r.hitOneIn}  max ${r.maxWin}x (1 in ${r.maxWinOneIn}, ${r.maxWinRounds} rounds)  natural ${r.naturalRtp}%  tilt ${lam.toFixed(4)}  std ${r.risk.stdDevBet}  books ${ids.length}${BOOKS ? ' ' + r.booksMB + ' MB' : ''}  ` +
      layerRep.map(x => `${x.ad} 1/${x.oneIn} n=${x.published} caps=${x.maxWinRounds}`).join(' · ') + `  ${r.seconds}s`);
  }

  // ---- the local copy of the Studio checks (limits in math/ayar.json) ----
  const all = Object.values(report.modes), rtps = all.map(m => m.rtp), R = AYAR.risk, base = report.modes[AYAR.tabanMod || 'base'], my = report.modes.mystery;
  const top = my && my.mysteryFloor ? my.mysteryFloor.king : null;
  report.checks = {
    rtpInBrandBand: rtps.every(r => r >= BANT[0] && r <= BANT[1]),
    rtpInStakeBand: rtps.every(r => r >= AYAR.stakeBandi[0] && r <= AYAR.stakeBandi[1]),
    rtpSpreadBetweenModes: Math.max(...rtps) - Math.min(...rtps) <= AYAR.modFarki,
    baseHitRate: !base || base.hitOneIn <= AYAR.tabanIsabet,
    baseStdDev: !base || base.risk.stdDevBet >= R.tabanSapma,
    baseStdDevLow: !base || base.risk.stdDevBet <= AYAR.tabanStdEnCok,            // Studio "Volatility" (BunsGame: Low)
    mysteryTopNeverBelowPrice: !top || (top.belowMysteryPricePct === 0 && top.minX >= my.cost),
    mysteryTopP10: !top || top.p10X >= 1.5 * my.cost,
    hiddenFloorInBaseToo: ['base', 'ante'].every(k => !report.modes[k] || !report.modes[k].mysteryFloor || report.modes[k].mysteryFloor.king.minX >= E.MODES.mystery.cost),
    maxWinObtainable: !AYAR.maksKazanc.zorunlu || all.every(m => m.maxWinOneIn !== null && m.maxWin === report.wincap),
    maxWinFrequency: !AYAR.maksKazanc.zorunlu || all.every(m => m.maxWinOneIn !== null && m.maxWinOneIn <= AYAR.maksKazanc.enSeyrek),
    tiltSmall: all.every(m => Math.abs(m.tilt) <= AYAR.tiltSiniri),
    pAtLeast5000x: all.every(m => m.risk.pAtLeast5000x <= R.p5000x),
    pAtLeast10000x: all.every(m => m.risk.pAtLeast10000x <= R.p10000x),
    etlOver40x: all.every(m => m.risk.etlOver40xCost <= R.etl40),
    cvarPerCost: all.every(m => m.risk.cvar1pctPerCost <= R.cvarMaliyet),
    maxCost: all.every(m => m.cost <= R.enCokMaliyet),
  };
  console.log('checks', report.checks);
  const failed = Object.entries(report.checks).filter(([, v]) => !v).map(([k]) => k);
  if (!ONLY || MERGE) {
    fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
    fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(report, null, 2));
    const oyn = { game: AYAR.oyun, builtAt: report.builtAt, not: 'std = weighted standard deviation of the payout (x base bet) in lookUpTable_<mode>_0.csv: sqrt(sum w*p^2 / sum w - mean^2), p = payout / 100. Studio shows it for base as Volatility (Eye Owe You 7.696 -> Low 7.70, Roll Model 7.162 -> Low 7.16). BunsGame target: base <= ' + AYAR.tabanStdEnCok, targetBaseStd: AYAR.tabanStdEnCok, modes: {} };
    for (const [k, m] of Object.entries(report.modes)) oyn.modes[k] = { cost: m.cost, rtp: m.rtp, std: m.risk.stdDevBet, stdPerCost: m.risk.stdDevPerCost, hitPct: +(m.hitRate * 100).toFixed(2), meanX: +(m.rtp / 100 * m.cost).toFixed(4), p50: m.percentiles.p50, p90: m.percentiles.p90, p99: m.percentiles.p99, p999: m.percentiles.p999, maxWin: m.maxWin, maxWinOneIn: m.maxWinOneIn, pAtLeast5000x: m.risk.pAtLeast5000x, zeroPayShare: m.zeroPayShare };
    oyn.baseStdWithinTarget = !!base && base.risk.stdDevBet <= AYAR.tabanStdEnCok;
    fs.writeFileSync(path.join(__dirname, 'oynaklik.json'), JSON.stringify(oyn, null, 2));
    fs.mkdirSync(path.join(ROOT, 'game'), { recursive: true });
    const kisa = Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, label: m.label, maxWin: m.maxWin, maxWinOneIn: m.maxWinOneIn, hitOneIn: m.hitOneIn, bonuses: m.bonuses }]));
    fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js: ids sampled from the published lookup tables, and the figures the rules page shows */\nwindow.OYUN_PAKET=' +
      JSON.stringify({ modes: pack.modes, report: { targetRtp: report.targetRtp, wincap: report.wincap, mystery: E.T.mystery, modes: kisa } }) + ';\n');
    fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
  } else console.log('partial build (--modes): index.json, report.json, oynaklik.json and the demo pack were left alone');
  if (failed.length) { console.log('FAILED: ' + failed.join(', ')); process.exitCode = 1; }
})().catch(e => { console.error(e); process.exitCode = 1; });
