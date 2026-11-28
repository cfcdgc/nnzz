#!/usr/bin/env node
/* Vampire Teller math build (from the template kits/sablon-oyun/math/run.js, 27 Nov 2026).
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        zstd JSON-lines, one book per simulation, in id order
     publish/lookUpTable_<mode>_0.csv      id, weight (uint64), payoutMultiplier
   plus math/report.json (RTP, hit rate, max win, layers, risk figures, the local copy of the Studio checks),
   math/oynaklik.json (per mode: std of the payout x bet = Studio "Volatility" for base, hit rate, mean, 99% / 99.9% percentiles,
   max-win frequency), game/demo-pack.js (ids sampled from the lookup tables, for the preview client) and game/engine.js (byte copy).

   Layered ids: every layer of engine.katmanlar(mode) is sampled on its own (ids taban + 1 ... taban + n) and enters the table
   with its exact natural probability. RTP: an exponential tilt on log-payout inside each layer moves the weighted RTP onto
   the target while every layer keeps its share (so the Mystery Donor shares stay exact). Rounds that reach the max win are
   never tilted: they keep the natural frequency measured in their layer. Nothing is boosted, no round is invented.

   Settings: math/ayar.json. Command line overrides:
     node math/run.js [--modes base,snack] [--rtp 96.69] [--bant 96.68,96.70] [--sims-carpan 0.1] [--no-books]
   --modes builds only those modes and leaves index.json, report.json, oynaklik.json and the demo pack alone.
   Needs Node 22.15+ (built-in zstd). A full build is a heavy job: run it through <root>/orkestra/sira.js.            */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { once } = require('events');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const E = require(path.join(ROOT, 'engine.js'));
const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8'));

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ONLY = opt('--modes', null), BOOKS = !args.includes('--no-books'), KATSAYI = +opt('--sims-carpan', 1);
const TARGET = +opt('--rtp', AYAR.hedefRtp) / 100;
const BANT = opt('--bant', null) ? opt('--bant').split(',').map(Number) : AYAR.bant;
if (!(TARGET > 0.5 && TARGET < 1) || !(BANT[0] <= TARGET * 100 && TARGET * 100 <= BANT[1])) { console.error('run.js: the target RTP must lie inside the band (' + TARGET * 100 + ' in ' + BANT + ')'); process.exit(2); }
const modes = ONLY ? ONLY.split(',') : Object.keys(E.MODES);
for (const m of modes) if (!E.MODES[m]) { console.error('run.js: unknown mode ' + m); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const simsOf = (mode, layer) => Math.max(200, Math.round(KATSAYI * (((AYAR.sims.mod || {})[mode] || {})[layer] || (AYAR.sims.katman || {})[layer] || AYAR.sims.varsayilan)));

function sampleIds(ids, w, n, seed) {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cum = new Float64Array(w.length); let s = 0;
  for (let i = 0; i < w.length; i++) { s += w[i]; cum[i] = s; }
  const out = [];
  for (let k = 0; k < n; k++) { const x = rnd() * s; let lo = 0, hi = w.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } out.push(ids[lo]); }
  return out;
}

/* Exponential tilt inside each layer. pays[i] (1/100 bet), layer[i], share[k] = the layer's natural probability,
   capP[k] = natural max-win frequency inside layer k (those rounds keep it; pays of capped rounds are skipped here).
   Returns raw (real-valued) weights for every round. */
function optimise(pays, layer, isCap, share, capP, cost) {
  const target = TARGET * cost * 100, n = pays.length, G = share.length;
  const f = pays.map(p => Math.log1p(p / 100 / cost));
  const sums = lam => {
    let mx = 0; for (let i = 0; i < n; i++) if (!isCap[i]) mx = Math.max(mx, lam * f[i]);
    const ws = new Float64Array(G), wp = new Float64Array(G);
    for (let i = 0; i < n; i++) { if (isCap[i]) continue; const w = Math.exp(lam * f[i] - mx); ws[layer[i]] += w; wp[layer[i]] += w * pays[i]; }
    return { mx, ws, wp };
  };
  const meanFor = lam => { const { ws, wp } = sums(lam); let m = 0; for (let k = 0; k < G; k++) m += share[k] * ((1 - capP[k]) * (ws[k] > 0 ? wp[k] / ws[k] : 0) + capP[k] * E.WINCAP); return m; };
  let lo = -4, hi = 4;
  if (meanFor(lo) > target || meanFor(hi) < target) throw new Error('RTP target is outside the range the sampled rounds can reach (' + target + ')');
  for (let it = 0; it < 80; it++) { const m = (lo + hi) / 2; if (meanFor(m) < target) lo = m; else hi = m; }
  const lam = (lo + hi) / 2, { mx, ws } = sums(lam), capN = new Float64Array(G);
  for (let i = 0; i < n; i++) if (isCap[i]) capN[layer[i]]++;
  const raw = f.map((x, i) => (isCap[i] ? share[layer[i]] * capP[layer[i]] / capN[layer[i]] : share[layer[i]] * (1 - capP[layer[i]]) * Math.exp(lam * x - mx) / ws[layer[i]]));
  return { lam, raw };
}
function toInts(raw) { let min = Infinity; for (const x of raw) if (x > 0 && x < min) min = x; const scale = Math.max(1e5 / min, 1); return raw.map(x => Math.max(1, Math.round(x * scale))); }

// what the report says about a book (bonus kind, bonus win, the belly's share of the wins, the largest belly seen)
function info(book) {
  const t = book.events.find(e => e.type === 'fsTrigger'), end = book.events.find(e => e.type === 'fsEnd');
  let drinkWin = 0, bellyPart = 0, maxBelly = 1;
  for (const e of book.events) if (e.type === 'drink') { drinkWin += e.win; bellyPart += e.win - e.sum; if (e.belly > maxBelly) maxBelly = e.belly; }
  return { kind: t ? t.kind : 'none', win: end ? end.win : 0, spins: end ? end.spins : 0, lineWin: drinkWin, bigMult: bellyPart, maxMult: maxBelly };
}
function bonusStats(inf, w) {
  const stats = {}; let W = 0;
  inf.forEach((x, i) => { W += w[i]; if (x.kind === 'none') return; const s = stats[x.kind] || (stats[x.kind] = { weight: 0, win: 0, spins: 0 }); s.weight += w[i]; s.win += w[i] * x.win; s.spins += w[i] * x.spins; });
  return Object.fromEntries(Object.entries(stats).map(([k, s]) => [k, { oneIn: +(W / s.weight).toFixed(2), meanWinX: +(s.win / s.weight / 100).toFixed(4), meanSpins: +(s.spins / s.weight).toFixed(4) }]));
}
// weighted percentile of the payout (x bet)
function percentile(P, Wt, q) {
  const order = P.map((_, i) => i).sort((a, b) => P[a] - P[b]); let W = 0; for (const w of Wt) W += w;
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

const report = { game: AYAR.oyun, studio: AYAR.studyo, builtAt: new Date().toISOString(), targetRtp: +(TARGET * 100).toFixed(4), rtpBand: BANT, wincap: E.WINCAP / 100, simsScale: KATSAYI, modes: {} };
const index = { modes: [] }, pack = { modes: {} };

(async () => {
  for (const mode of modes) {
    const cost = E.MODES[mode].cost, layers = E.katmanlar(mode), t0 = Date.now(), bookFile = `books_${mode}.jsonl.zst`;
    let zs = null, outStream = null, buf = [];
    if (BOOKS) { zs = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: 12 } }); outStream = fs.createWriteStream(path.join(OUT, bookFile)); zs.pipe(outStream); }
    const flush = async () => { if (zs && buf.length) { const ok = zs.write(buf.join('')); buf = []; if (!ok) await once(zs, 'drain'); } };
    const ids = [], pays = [], lay = [], isCap = [], inf = [], layerRep = [];
    const share = layers.map(L => L.olasilik), capP = [];
    if (Math.abs(share.reduce((a, b) => a + b, 0) - 1) > 1e-9) throw new Error(mode + ': the layer probabilities do not add up to 1');
    // layers in id order, so books and the table are in id order without sorting
    for (let k = 0; k < layers.length; k++) {
      const L = layers[k], n = simsOf(mode, L.ad); let caps = 0, sum = 0;
      if (k > 0 && L.taban < layers[k - 1].taban + simsOf(mode, layers[k - 1].ad)) throw new Error(mode + ': layer ' + L.ad + ' overlaps the previous one');
      for (let i = 1; i <= n; i++) {
        const b = E.playRound(mode, L.taban + i), cap = b.payoutMultiplier >= E.WINCAP;
        ids.push(b.id); pays.push(b.payoutMultiplier); lay.push(k); isCap.push(cap); inf.push(info(b)); sum += b.payoutMultiplier; if (cap) caps++;
        if (zs) { buf.push(JSON.stringify(b) + '\n'); if (buf.length >= 2000) await flush(); }
      }
      capP.push(caps / n);
      layerRep.push({ ad: L.ad, firstId: L.taban + 1, sims: n, probability: +L.olasilik.toPrecision(10), oneIn: +(1 / L.olasilik).toFixed(2), naturalMeanX: +(sum / n / 100).toFixed(4), maxWinRounds: caps });
    }
    await flush();
    if (zs) { zs.end(); await once(outStream, 'finish'); }

    const { lam, raw } = optimise(pays, lay, isCap, share, capP, cost), w = toInts(raw);
    let W = 0, WP = 0, Whit = 0, Wcap = 0, mx = 0, Wbig = 0, WbigWin = 0, WbigMult = 0, Wb10 = 0, Wb50 = 0, Wb100 = 0; const Wl = layers.map(() => 0);
    for (let i = 0; i < ids.length; i++) {
      W += w[i]; WP += w[i] * pays[i]; Wl[lay[i]] += w[i];
      if (pays[i] > 0) Whit += w[i]; if (isCap[i]) Wcap += w[i]; if (pays[i] > mx) mx = pays[i];
      if (pays[i] >= 100 * 100) { Wbig += w[i]; WbigWin += w[i] * inf[i].lineWin; WbigMult += w[i] * inf[i].bigMult; }
      if (inf[i].maxMult >= 10) Wb10 += w[i]; if (inf[i].maxMult >= 50) Wb50 += w[i]; if (inf[i].maxMult >= 100) Wb100 += w[i];
    }
    const lut = `lookUpTable_${mode}_0.csv`;
    fs.writeFileSync(path.join(OUT, lut), ids.map((id, i) => `${id},${w[i]},${pays[i]}`).join('\n') + '\n');
    index.modes.push({ name: mode, cost, events: bookFile, weights: lut });
    layerRep.forEach((r, k) => { r.tableShare = +(Wl[k] / W).toPrecision(10); });
    const natural = layers.reduce((a, L, k) => a + L.olasilik * layerRep[k].naturalMeanX, 0) / cost * 100;
    report.modes[mode] = {
      cost, label: E.MODES[mode].label, rtp: +(WP / W / 100 / cost * 100).toFixed(4),
      hitRate: +(Whit / W).toFixed(4), hitOneIn: +(W / Whit).toFixed(2),
      maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(W / Wcap) : null,
      tilt: +lam.toFixed(4), naturalRtp: +natural.toFixed(2), books: ids.length, layers: layerRep,
      bonuses: bonusStats(inf, w),
      bigWins: { atLeast100xOneIn: Wbig ? Math.round(W / Wbig) : null, bellyShareOfWin: WbigWin ? +(WbigMult / WbigWin).toFixed(4) : null },
      belly: { atLeast10OneIn: Wb10 ? +(W / Wb10).toFixed(2) : null, atLeast50OneIn: Wb50 ? +(W / Wb50).toFixed(2) : null, atLeast100OneIn: Wb100 ? +(W / Wb100).toFixed(2) : null },
      zeroPayShare: +((W - Whit) / W).toFixed(8),
      percentiles: { p50: percentile(pays, w, 0.5), p90: percentile(pays, w, 0.9), p99: percentile(pays, w, 0.99), p999: percentile(pays, w, 0.999) },
      risk: risk(pays, w, cost), seconds: +((Date.now() - t0) / 1000).toFixed(1),
    };
    pack.modes[mode] = sampleIds(ids, w, AYAR.paket[mode] || AYAR.paket.varsayilan, 1234 + mode.length * 977);
    const r = report.modes[mode];
    console.log(`${mode.padEnd(8)} rtp ${r.rtp}%  hit 1/${r.hitOneIn}  max ${r.maxWin}x (1 in ${r.maxWinOneIn})  natural ${r.naturalRtp}%  tilt ${lam.toFixed(3)}  books ${ids.length}  ` +
      layerRep.map(x => `${x.ad} 1/${x.oneIn} n=${x.sims} caps=${x.maxWinRounds}`).join(' · ') + `  ${r.seconds}s`);
  }

  // ---- the local copy of the Studio checks (limits in math/ayar.json) ----
  const all = Object.values(report.modes), rtps = all.map(m => m.rtp), R = AYAR.risk, base = report.modes[AYAR.tabanMod || 'base'];
  report.checks = {
    rtpInBrandBand: rtps.every(r => r >= BANT[0] && r <= BANT[1]),
    rtpInStakeBand: rtps.every(r => r >= AYAR.stakeBandi[0] && r <= AYAR.stakeBandi[1]),
    rtpSpreadBetweenModes: Math.max(...rtps) - Math.min(...rtps) <= AYAR.modFarki,
    baseHitRate: !base || base.hitOneIn <= AYAR.tabanIsabet,
    baseStdDev: !base || base.risk.stdDevBet >= R.tabanSapma,
    baseStdDevLow: !base || base.risk.stdDevBet <= AYAR.tabanStdEnCok,            // Studio "Volatility" (BunsGame: Low)
    everyBuyPays: all.filter(m => m.cost >= 10).every(m => m.zeroPayShare === 0),  // Midnight Snack and every bonus buy pay something
    bellyFiftyInBonuses: ['shift', 'mystery'].every(k => !report.modes[k] || report.modes[k].belly.atLeast50OneIn !== null),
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
  if (!ONLY) {
    fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
    fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(report, null, 2));
    const oyn = { game: AYAR.oyun, builtAt: report.builtAt, not: 'std = weighted standard deviation of the payout (x base bet) in lookUpTable_<mode>_0.csv; Studio shows it for base as Volatility (Eye Owe You 7.696 -> Low 7.70). BunsGame target: base <= ' + AYAR.tabanStdEnCok, modes: {} };
    for (const [k, m] of Object.entries(report.modes)) oyn.modes[k] = { cost: m.cost, rtp: m.rtp, std: m.risk.stdDevBet, stdPerCost: m.risk.stdDevPerCost, hitPct: +(m.hitRate * 100).toFixed(2), meanX: +(m.rtp / 100 * m.cost).toFixed(4), p50: m.percentiles.p50, p90: m.percentiles.p90, p99: m.percentiles.p99, p999: m.percentiles.p999, maxWin: m.maxWin, maxWinOneIn: m.maxWinOneIn, pAtLeast5000x: m.risk.pAtLeast5000x, zeroPayShare: m.zeroPayShare };
    fs.writeFileSync(path.join(__dirname, 'oynaklik.json'), JSON.stringify(oyn, null, 2));
    fs.mkdirSync(path.join(ROOT, 'game'), { recursive: true });
    const kisa = Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, maxWin: m.maxWin, hitOneIn: m.hitOneIn, bonuses: m.bonuses }]));
    fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js: ids sampled from the published lookup tables, and the figures the rules page shows */\nwindow.OYUN_PAKET=' +
      JSON.stringify({ modes: pack.modes, report: { targetRtp: report.targetRtp, wincap: report.wincap, modes: kisa } }) + ';\n');
    fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
  } else console.log('partial build (--modes): index.json, report.json and the demo pack were left alone');
  if (failed.length) { console.log('FAILED: ' + failed.join(', ')); process.exitCode = 1; }
})().catch(e => { console.error(e); process.exitCode = 1; });
