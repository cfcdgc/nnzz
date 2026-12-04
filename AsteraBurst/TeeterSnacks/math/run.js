#!/usr/bin/env node
/* Teeter Snacks math build (skeleton: AsteraBurst/Moonskip/math/run.js; game-specific parts: info, outcome stats, examples).
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        zstd JSON-lines, one book per simulation, in id order
     publish/lookUpTable_<mode>_0.csv      id, weight (uint64), payoutMultiplier
   plus math/report.json, math/oynaklik.json (lookup std per mode), game/demo-pack.js (ids sampled from the lookup tables +
   example ids per mode) and game/engine.js (byte copy).

   Layered ids: every layer (engine.katmanlar: plain / ticket / night) is sampled on its own, ids taban + 1 ... taban + n, and
   enters the table with its exact natural probability. RTP: an exponential tilt on log-payout inside each layer moves the
   weighted RTP onto the target while every layer keeps its share. Rounds that reach the max win are never tilted: they keep
   the natural frequency measured in their layer. Nothing is boosted and no round is invented: max win comes only from
   natural rounds (the Night Shift box paying x5000).

   Settings: math/ayar.json. Command line: node math/run.js [--modes soda1,shake] [--rtp 96.4] [--sims-carpan 0.1] [--no-books]
   --modes builds only those modes and leaves index.json, report.json and the demo pack alone.
   Needs Node 22.15+ (built-in zstd). A full build is a heavy job: run it through <root>/orkestra/sira.js.            */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { once } = require('events');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const E = require(path.join(ROOT, 'engine.js'));
const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8'));

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ONLY = opt('--modes', null), BOOKS = !args.includes('--no-books'), KATSAYI = +opt('--sims-carpan', 1);
const TARGET = +opt('--rtp', AYAR.hedefRtp) / 100, BANT = AYAR.bant;
if (!(BANT[0] <= TARGET * 100 && TARGET * 100 <= BANT[1])) { console.error('run.js: the target RTP must lie inside the band'); process.exit(2); }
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

/* Exponential tilt inside each layer. */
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

// what the report needs from a book: per-coin outcomes, the Night Shift, golden tickets
function info(book) {
  const x = { stuck: 0, drop: 0, kick: 0, dump: 0, ticket: 0, night: 0, coins: 0 };
  for (const e of book.events) {
    if (e.type === 'key') x.coins++;
    if (e.type === 'stuck') x.stuck++;          // a kick also starts with a stuck: counted below
    if (e.type === 'kick') { x.kick++; x.stuck--; }
    if (e.type === 'drop') x.drop++;
    if (e.type === 'dump') x.dump++;
    if (e.type === 'ticket') x.ticket++;
    if (e.type === 'nightShift') x.night++;
  }
  return x;
}
// weighted share of coin outcomes and how often the Night Shift box falls
function outcomeStats(inf, w, shake) {
  let W = 0, C = 0; const s = { stuck: 0, drop: 0, kick: 0, dump: 0, ticket: 0 }; let night = 0, ticketRound = 0;
  inf.forEach((x, i) => { W += w[i]; C += w[i] * x.coins; for (const k in s) s[k] += w[i] * x[k]; if (x.night) night += w[i]; if (x.ticket) ticketRound += w[i]; });
  const perCoin = shake ? null : Object.fromEntries(Object.entries(s).map(([k, v]) => [k, +(v / C * 100).toFixed(3)]));
  return { perCoinPct: perCoin, nightShiftOneIn: night ? Math.round(W / night) : null, ticketRoundOneIn: ticketRound ? +(W / ticketRound).toFixed(1) : null };
}
function dist(v, w, price) {
  const o = v.map((x, i) => i).sort((a, b) => v[a] - v[b]); let W = 0; for (const x of w) W += x;
  if (!W) return null;
  const q = f => { let c = 0; for (const i of o) { c += w[i]; if (c >= f * W) return v[i]; } return v[o[o.length - 1]]; };
  let below = 0, mean = 0; for (let i = 0; i < v.length; i++) { mean += v[i] * w[i]; if (v[i] < price) below += w[i]; }
  return { min: v[o[0]], p10: q(0.1), median: q(0.5), mean: +(mean / W).toFixed(2), belowPricePct: +(below / W * 100).toFixed(4), price };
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
// example ids for the stage / replay checks: the first book of each kind (tables are in id order)
function examples(ids, pays, inf, w, cost) {
  const ex = {}, put = (k, i) => { if (ex[k] === undefined && w[i] > 0) ex[k] = ids[i]; };
  for (let i = 0; i < ids.length; i++) {
    const p = pays[i], x = inf[i];
    if (p === 0) put('kayip', i);
    if (p > 0 && p < cost * 100) put('kucuk', i);
    if (p >= cost * 100 && !x.night) put('kazanc', i);
    if (x.kick && !x.night) put('tekme', i);
    if (x.dump) put('bosalma', i);
    if (x.ticket) put('bilet', i);
    if (x.night) put('geceVardiyasi', i);
    if (p >= 100000 && p < E.WINCAP) put('x1000', i);
    if (p === E.WINCAP) put('maks', i);
  }
  return ex;
}

const report = { game: AYAR.oyun, studio: AYAR.studyo, builtAt: new Date().toISOString(), targetRtp: +(TARGET * 100).toFixed(4), rtpBand: BANT, wincap: E.WINCAP / 100, simsScale: KATSAYI, modes: {} };
const index = { modes: [] }, pack = { modes: {}, ornekler: {} };

(async () => {
  for (const mode of modes) {
    const Mo = E.MODES[mode], cost = Mo.cost, layers = E.katmanlar(mode), t0 = Date.now(), bookFile = `books_${mode}.jsonl.zst`;
    let zs = null, outStream = null, buf = [];
    if (BOOKS) { zs = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: 12 } }); outStream = fs.createWriteStream(path.join(OUT, bookFile)); zs.pipe(outStream); }
    const flush = async () => { if (zs && buf.length) { const ok = zs.write(buf.join('')); buf = []; if (!ok) await once(zs, 'drain'); } };
    const ids = [], pays = [], lay = [], isCap = [], inf = [], layerRep = [];
    const share = layers.map(L => L.olasilik), capP = [];
    if (Math.abs(share.reduce((a, b) => a + b, 0) - 1) > 1e-9) throw new Error(mode + ': the layer probabilities do not add up to 1');
    for (let k = 0; k < layers.length; k++) {
      const L = layers[k], n = simsOf(mode, L.ad); let caps = 0, sum = 0;
      if (n >= E.KATMAN_BOYU) throw new Error(mode + ': too many sims for a layer');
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
    let W = 0, WP = 0, Whit = 0, Wcap = 0, mx = 0, Wover = 0, W02 = 0; const Wl = layers.map(() => 0);
    const all = { v: [], w: [] };
    for (let i = 0; i < ids.length; i++) {
      W += w[i]; WP += w[i] * pays[i]; Wl[lay[i]] += w[i];
      if (pays[i] > 0) Whit += w[i]; if (pays[i] >= 20 * cost) W02 += w[i]; if (pays[i] > 100 * cost) Wover += w[i];
      if (isCap[i]) Wcap += w[i]; if (pays[i] > mx) mx = pays[i];
      all.v.push(pays[i] / 100); all.w.push(w[i]);
    }
    const lut = `lookUpTable_${mode}_0.csv`;
    fs.writeFileSync(path.join(OUT, lut), ids.map((id, i) => `${id},${w[i]},${pays[i]}`).join('\n') + '\n');
    index.modes.push({ name: mode, cost, events: bookFile, weights: lut });
    layerRep.forEach((r, k) => { r.tableShare = +(Wl[k] / W).toPrecision(10); });
    const natural = layers.reduce((a, L, k) => a + L.olasilik * layerRep[k].naturalMeanX, 0) / cost * 100;
    report.modes[mode] = {
      cost, label: Mo.label, rtp: +(WP / W / 100 / cost * 100).toFixed(4),
      hitRate: +(Whit / W).toFixed(4), hitOneIn: +(W / Whit).toFixed(2),
      hitAtLeast02Cost: +(W02 / W).toFixed(4), overCost: +(Wover / W).toFixed(4),
      maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(W / Wcap) : null, maxWinNaturalRounds: layerRep.reduce((a, r) => a + r.maxWinRounds, 0),
      tilt: +lam.toFixed(4), naturalRtp: +natural.toFixed(2), books: ids.length, layers: layerRep,
      outcomes: outcomeStats(inf, w, !!Mo.shake),
      dist: dist(all.v, all.w, cost),
      risk: risk(pays, w, cost), seconds: +((Date.now() - t0) / 1000).toFixed(1),
    };
    pack.modes[mode] = sampleIds(ids, w, AYAR.paket[mode] || AYAR.paket.varsayilan, 1234 + mode.length * 977 + mode.charCodeAt(0));
    pack.ornekler[mode] = examples(ids, pays, inf, w, cost);
    const r = report.modes[mode];
    console.log(`${mode.padEnd(9)} rtp ${r.rtp}%  hit ${(r.hitRate * 100).toFixed(1)}%  >cost ${(r.overCost * 100).toFixed(1)}%  std ${r.risk.stdDevBet} (/cost ${r.risk.stdDevPerCost})  median ${r.dist.median}  max ${r.maxWin}x (1 in ${r.maxWinOneIn}, ${r.maxWinNaturalRounds} natural)  night 1/${r.outcomes.nightShiftOneIn}  natural ${r.naturalRtp}%  tilt ${lam.toFixed(3)}  ${r.seconds}s`);
  }

  // ---- the local copy of the Studio checks + the AsteraBurst product rules (limits in math/ayar.json) ----
  const all = Object.values(report.modes), rtps = all.map(m => m.rtp), R = AYAR.risk, base = report.modes[AYAR.tabanMod];
  const buys = Object.entries(report.modes).filter(([k]) => E.MODES[k].ozel).map(([, m]) => m);
  report.checks = {
    rtpInBrandBand: rtps.every(r => r >= BANT[0] && r <= BANT[1]),
    rtpInStakeBand: rtps.every(r => r >= AYAR.stakeBandi[0] && r <= AYAR.stakeBandi[1]),
    rtpSpreadBetweenModes: Math.max(...rtps) - Math.min(...rtps) <= AYAR.modFarki,
    baseHitRate: !base || base.hitOneIn <= AYAR.tabanIsabet,
    baseHitAtLeast02: !base || base.hitAtLeast02Cost >= 0.35,
    baseOverCost: !base || base.overCost >= 0.18,
    baseStdInBand: !base || (base.risk.stdDevBet >= AYAR.tabanStd[0] && base.risk.stdDevBet <= AYAR.tabanStd[1]),
    buysAlwaysWin: buys.every(m => m.hitRate === 1 && m.dist && m.dist.min > 0),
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
    const oyn = { olcu: 'lookup std = sqrt(sum w*p^2 / sum w - mean^2), p = payoutMultiplier / 100 (x base bet)', tabanMod: AYAR.tabanMod, tabanBandi: AYAR.tabanStd,
      modlar: Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { std: m.risk.stdDevBet, stdPerCost: m.risk.stdDevPerCost }])) };
    fs.writeFileSync(path.join(__dirname, 'oynaklik.json'), JSON.stringify(oyn, null, 2));
    fs.mkdirSync(path.join(ROOT, 'game'), { recursive: true });
    const kisa = Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, maxWin: m.maxWin, hitOneIn: m.hitOneIn, outcomes: m.outcomes }]));
    fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js: ids sampled from the published lookup tables, example ids per mode, and the figures the rules page shows */\nwindow.OYUN_PAKET=' +
      JSON.stringify({ modes: pack.modes, ornekler: pack.ornekler, report: { targetRtp: report.targetRtp, wincap: report.wincap, modes: kisa } }) + ';\n');
    fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
  } else console.log('partial build (--modes): index.json, report.json and the demo pack were left alone');
  if (failed.length) { console.log('FAILED: ' + failed.join(', ')); process.exitCode = 1; }
})().catch(e => { console.error(e); process.exitCode = 1; });
