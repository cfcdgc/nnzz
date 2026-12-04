#!/usr/bin/env node
/* Alligator Distillery (BG45) math build. Adapted from BunsGame/oyun13 math/run.js (layers, workers, tail search).
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        zstd JSON-lines, one book per simulation, in id order
     publish/lookUpTable_<mode>_0.csv      id, weight (uint64), payoutMultiplier
   plus math/report.json (RTP, hit rate, max win, layers, bonuses, pressure / heat growth, Pressure Boil frequency, One Jug floor,
   Mystery floor, risk, checks), math/oynaklik.json
   (Studio "Volatility" = weighted sd of the base table), game/demo-pack.js and game/engine.js (byte copy).

   Sampling. Every round is a natural round of engine.js; nothing is boosted or scripted.
   1. Layers (engine.js katmanlar): the number of BONUS reels of the opening spin is drawn first, so rare boards get their own
      id range and many rounds; every layer enters the table with its EXACT natural probability (Mystery: the published shares).
   2. Tail search: inside a layer the first `sims` ids are all published. The ids after them, up to `search`, are played too
      and those paying `keep` bets or more are published as well. A kept round weighs 1 / search inside its layer, the others
      share the rest. Big wins and the max win get the frequency they have in a sample `search` rounds large.
   3. Tilt: inside every layer the weights are bent by exp(lambda * log(1 + pay / cost)) so the weighted RTP is exactly the
      target; one lambda per mode, the layers keep their shares. lambda is kept small by tuning engine.js.
   Usage: node math/run.js [--scale 1] [--modes base,onejug [--merge]] [--no-books] [--workers 2] [--parallel 2] [--level 15]
   --merge (with --modes): rebuilds only those modes and merges them into math/report.json and game/demo-pack.js; the other
   modes' files and figures stay exactly as they are (index.json is not rewritten: its entries do not change).
   A trial (--scale, --modes or --no-books) writes math/report.partial.json and leaves index.json, report.json, the demo pack
   and (with --no-books) publish/ alone. Needs Node 22.15+ (zstd). Heavy: run through <root>/orkestra/sira.js.            */
'use strict';
const { Worker, isMainThread, parentPort } = require('worker_threads');
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), { once } = require('events');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const E = require(path.join(ROOT, 'engine.js'));
const KINDS = ['none', 'boil', 'bayou', 'hundred'];

// ---------- what the report needs to know about a round (filled in by the worker that played it) ----------
// 0 kind (KINDS index) · 1 bonus win (fsEnd.win) · 2 plain cluster pays of the round (no proof, no heat)
// 3 bonus growth: pressure notches in the bonus (end pressure - start pressure) · 4 top-up (Hundred Proof or One Jug)
// 5 BONUS on the opening spin · 6 retriggers · 7 BONUS on columns 1-2 of the opening spin · 8 pressure notches on the opening spin
// 9 heat gained in the bonus · 10 highest proof x heat that paid
const FIELDS = 11;
function roundInfo(b, out) {
  let kind = 0, fsWin = 0, plain = 0, grow = 0, floor = 0, nb = 0, re = 0, first = true, two = 0, notch = 0, heat = 0, mult = 0, p0 = 0, h0 = 0;
  for (const e of b.events) {
    if (e.type === 'reveal') { if (first) { nb = e.bonus.length; two = e.bonusCols[0] + e.bonusCols[1]; } }
    else if (e.type === 'win') { plain += e.pays; if (e.mult > mult) mult = e.mult; }
    else if (e.type === 'boil') { if (first) notch++; }
    else if (e.type === 'spinEnd') first = false;
    else if (e.type === 'fsTrigger') { kind = KINDS.indexOf(e.kind); p0 = e.pressure; h0 = e.heat || 0; first = false; }
    else if (e.type === 'fsEnd') { fsWin = e.win; grow = e.pressure - p0; heat = (e.heat || 0) - h0; }
    else if (e.type === 'topUp') floor = e.add;
    else if (e.type === 'retrigger') re++;
  }
  // Bayou Proof cools the window before every spin: its growth is the heat, the notches of every spin are summed
  if (kind === 2) { grow = 0; let f = false; for (const e of b.events) { if (e.type === 'fsTrigger') f = true; else if (f && e.type === 'boil') grow++; } }
  out.push(kind, fsWin, plain, grow, floor, nb, re, two, notch, heat, mult);
}
if (!isMainThread) {
  parentPort.on('message', job => {
    const ids = [], pays = [], info = [], lines = [];
    for (let id = job.from; id < job.to; id++) {
      const b = E.playRound(job.mode, id);
      if (job.keep != null && b.payoutMultiplier < job.keep) continue;
      ids.push(id); pays.push(b.payoutMultiplier); roundInfo(b, info);
      if (job.books) lines.push(JSON.stringify(b));
    }
    const text = lines.length ? Buffer.from(lines.join('\n') + '\n') : null;
    parentPort.postMessage({ seq: job.seq, ids: Float64Array.from(ids), pays: Int32Array.from(pays), info: Float64Array.from(info), text: text ? new Uint8Array(text.buffer, text.byteOffset, text.length) : null });
  });
  return;
}

const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SCALE = +opt('--scale', 1), ONLY = opt('--modes', null), BOOKS = !args.includes('--no-books'), MERGE = !!ONLY && args.includes('--merge');
const WORKERS = Math.max(1, Math.min(4, +opt('--workers', 2))), PARALLEL = Math.max(1, Math.min(2, +opt('--parallel', 2))), LEVEL = +opt('--level', 15);
const TARGET = AYAR.hedefRtp / 100, BANT = AYAR.bant, CAP = E.WINCAP;
const PLAN = AYAR.plan;                      // mode -> layer -> { sims, search, keep (bets) }
const modes = ONLY ? ONLY.split(',') : Object.keys(E.MODES);
for (const m of modes) if (!E.MODES[m] || !PLAN[m]) { console.error('run.js: unknown mode or no plan: ' + m); process.exit(2); }
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
if (BOOKS) fs.mkdirSync(OUT, { recursive: true });
// the browser copy is refreshed BEFORE the build so a build always matches game/engine.js
fs.mkdirSync(path.join(ROOT, 'game'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));

// ---------- worker pool: results are consumed in the order the jobs are queued ----------
const queue = [], idle = [], waiting = new Map(), pool = []; let seq = 0;
const pump = () => { while (idle.length && queue.length) idle.pop().postMessage(queue.shift()); };
for (let i = 0; i < WORKERS; i++) {
  const w = new Worker(__filename);
  w.on('message', m => { const r = waiting.get(m.seq); waiting.delete(m.seq); idle.push(w); r(m); pump(); });
  w.on('error', e => { console.error(e); process.exit(1); });
  pool.push(w); idle.push(w);
}
const submit = job => new Promise(res => { job.seq = ++seq; waiting.set(job.seq, res); queue.push(job); pump(); });

function rnd32(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function sampleIds(ids, w, n, seed) {
  const rnd = rnd32(seed), cum = new Float64Array(w.length); let s = 0;
  for (let i = 0; i < w.length; i++) { s += w[i]; cum[i] = s; }
  const out = [];
  for (let k = 0; k < n; k++) { const x = rnd() * s; let lo = 0, hi = w.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] <= x) lo = m + 1; else hi = m; } out.push(ids[lo]); }
  return out;
}
// exponential tilt; nat[i] = natural probability of round i inside its layer; every layer keeps its exact share
function optimise(pays, cost, groups, shares, nat) {
  const target = TARGET * cost * 100, n = pays.length, G = shares.length;
  const f = new Float64Array(n); for (let i = 0; i < n; i++) f[i] = Math.log1p(pays[i] / 100 / cost);
  const sums = lam => {
    const mx = new Float64Array(G).fill(-Infinity);
    for (let i = 0; i < n; i++) { const v = lam * f[i]; if (v > mx[groups[i]]) mx[groups[i]] = v; }
    const ws = new Float64Array(G), wp = new Float64Array(G);
    for (let i = 0; i < n; i++) { const w = nat[i] * Math.exp(lam * f[i] - mx[groups[i]]); ws[groups[i]] += w; wp[groups[i]] += w * pays[i]; }
    return { mx, ws, wp };
  };
  const meanFor = lam => { const { ws, wp } = sums(lam); let m = 0; for (let k = 0; k < G; k++) if (ws[k] > 0) m += shares[k] * wp[k] / ws[k]; return m; };
  let lo = -4, hi = 4;
  if (meanFor(lo) > target || meanFor(hi) < target) throw new Error('RTP target is outside the range the sampled rounds can reach (' + target + ')');
  for (let it = 0; it < 90; it++) { const m = (lo + hi) / 2; if (meanFor(m) < target) lo = m; else hi = m; }
  const lam = (lo + hi) / 2, { mx, ws } = sums(lam), raw = new Float64Array(n);
  for (let i = 0; i < n; i++) raw[i] = shares[groups[i]] * nat[i] * Math.exp(lam * f[i] - mx[groups[i]]) / ws[groups[i]];
  return { lam, raw };
}
function toInts(raw) {
  let min = Infinity; for (let i = 0; i < raw.length; i++) if (raw[i] > 0 && raw[i] < min) min = raw[i];
  const scale = Math.max(1e4 / min, 1), w = new Float64Array(raw.length);
  for (let i = 0; i < raw.length; i++) w[i] = Math.max(1, Math.round(raw[i] * scale));
  return w;
}
// weighted quantiles of rows { x, w } (x in bets)
function figures(rows) {
  rows.sort((a, b) => a.x - b.x);
  let w = 0, sum = 0, s2 = 0; for (const r of rows) { w += r.w; sum += r.w * r.x; s2 += r.w * r.x * r.x; }
  const qt = p => { let acc = 0; for (const r of rows) { acc += r.w; if (acc >= p * w) return r.x; } return rows[rows.length - 1].x; };
  const below = t => { let a = 0; for (const r of rows) { if (r.x >= t) break; a += r.w; } return a / w; };
  return { w, mean: sum / w, sd: Math.sqrt(Math.max(0, s2 / w - (sum / w) ** 2)), qt, below, min: rows[0].x, max: rows[rows.length - 1].x };
}
function risk(P, Wt, cost) {
  let W = 0, mean = 0; for (let i = 0; i < P.length; i++) { W += Wt[i]; mean += Wt[i] * P[i] / 100; }
  mean /= W;
  let v = 0, etl40 = 0, t5 = 0, t10 = 0;
  for (let i = 0; i < P.length; i++) { const x = P[i] / 100, w = Wt[i]; v += w * (x - mean) * (x - mean); if (x / cost > 40) etl40 += w * x / cost; if (x >= 5000) t5 += w; if (x >= 10000) t10 += w; }
  const sd = Math.sqrt(v / W);
  const order = Array.from(P.keys()).sort((a, b) => P[b] - P[a]); let left = W * 0.01, acc = 0;
  for (const i of order) { const w = Math.min(left, Wt[i]); acc += w * P[i] / 100; left -= w; if (left <= 0) break; }
  const cvar = acc / (W * 0.01);
  return { stdDevBet: +sd.toFixed(3), stdDevPerCost: +(sd / cost).toFixed(3), pAtLeast5000x: +(t5 / W).toExponential(3), pAtLeast10000x: +(t10 / W).toExponential(3),
    etlOver40xCost: +(etl40 / W).toFixed(4), cvar1pctBet: +cvar.toFixed(1), cvar1pctPerCost: +(cvar / cost).toFixed(2) };
}

const report = { game: AYAR.oyun, studio: AYAR.studyo, builtAt: new Date().toISOString(), targetRtp: +(TARGET * 100).toFixed(4), rtpBand: BANT, wincap: CAP / 100, simsScale: SCALE,
  engineSha256: sha(path.join(ROOT, 'engine.js')), tuning: E.T, modes: {} };
const built = {};

async function buildMode(mode) {
  const cost = E.MODES[mode].cost, layers = E.katmanlar(mode), t0 = Date.now(), bookFile = `books_${mode}.jsonl.zst`;
  let zs = null, outStream = null;
  if (BOOKS) { zs = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: LEVEL } }); outStream = fs.createWriteStream(path.join(OUT, bookFile)); zs.pipe(outStream); }
  const plan = layers.map(L => {
    const p = PLAN[mode][L.ad]; if (!p) throw new Error(mode + ': no plan for layer ' + L.ad);
    const sims = Math.max(200, Math.round(p.sims * SCALE)), search = p.search ? Math.max(sims, Math.round(p.search * SCALE)) : sims;
    if (search >= E.KATMAN_BOYU) throw new Error(mode + ': layer ' + L.ad + ' needs more ids than a layer has');
    return { sims, search, keep: p.search ? p.keep : null };
  });
  const jobs = [];
  plan.forEach((p, k) => {
    const from = layers[k].taban + 1, heavy = layers[k].ad !== 'dogal' && layers[k].ad !== 'jug', body = heavy ? 2000 : 20000, tail = heavy ? 20000 : 200000;
    for (let a = from; a < from + p.sims; a += body) jobs.push({ mode, k, from: a, to: Math.min(a + body, from + p.sims), keep: null, books: BOOKS });
    for (let a = from + p.sims; a < from + p.search; a += tail) jobs.push({ mode, k, from: a, to: Math.min(a + tail, from + p.search), keep: p.keep * 100, books: BOOKS });
  });
  const ids = [], pays = [], groups = [], info = [];
  const pending = []; let next = 0;
  const fill = () => { while (next < jobs.length && pending.length < WORKERS + 2) { const j = jobs[next++]; pending.push(submit(j).then(r => ({ r, k: j.k }))); } };
  fill();
  while (pending.length) {
    const { r, k } = await pending.shift(); fill();
    for (let x = 0; x < r.ids.length; x++) { ids.push(r.ids[x]); pays.push(r.pays[x]); groups.push(k); }
    for (let x = 0; x < r.info.length; x++) info.push(r.info[x]);
    if (zs && r.text) { if (!zs.write(r.text)) await once(zs, 'drain'); }
  }
  if (zs) { zs.end(); await once(outStream, 'finish'); }
  const n = ids.length;

  // natural probability of every round inside its layer
  const nat = new Float64Array(n), tails = plan.map(() => 0), bodies = plan.map(() => 0);
  const isTail = i => { const p = plan[groups[i]]; return p.keep != null && pays[i] >= p.keep * 100; };
  for (let i = 0; i < n; i++) { if (isTail(i)) tails[groups[i]]++; else bodies[groups[i]]++; }
  for (let i = 0; i < n; i++) { const k = groups[i], p = plan[k]; nat[i] = isTail(i) ? 1 / p.search : (1 - tails[k] / p.search) / bodies[k]; }
  const shares = layers.map(L => L.olasilik);
  const layerRep = layers.map((L, k) => {
    let m = 0, caps = 0; for (let i = 0; i < n; i++) if (groups[i] === k) { m += nat[i] * pays[i] / 100; if (pays[i] >= CAP) caps++; }
    return { ad: L.ad, firstId: L.taban + 1, sims: plan[k].sims, search: plan[k].search, keepX: plan[k].keep, kept: tails[k], probability: +L.olasilik.toPrecision(10), oneIn: +(1 / L.olasilik).toFixed(2), naturalMeanX: +m.toFixed(4), maxWinRounds: caps };
  });
  const natural = layerRep.reduce((a, r, k) => a + shares[k] * r.naturalMeanX, 0) / cost * 100;

  const { lam, raw } = optimise(pays, cost, groups, shares, nat), w = toInts(raw);
  // exact figures from the integer table
  let W = 0n, WP = 0n, Whit = 0n, Wcap = 0n, mx = 0, caps = 0;
  const gw = shares.map(() => 0n), csv = new Array(n);
  for (let i = 0; i < n; i++) {
    const wi = BigInt(w[i]); W += wi; WP += wi * BigInt(pays[i]); gw[groups[i]] += wi;
    if (pays[i] > 0) Whit += wi; if (pays[i] >= CAP) { Wcap += wi; caps++; } if (pays[i] > mx) mx = pays[i];
    csv[i] = ids[i] + ',' + w[i] + ',' + pays[i];
  }
  const lut = `lookUpTable_${mode}_0.csv`;
  if (BOOKS) fs.writeFileSync(path.join(OUT, lut), csv.join('\n') + '\n');
  else { const td = path.join(__dirname, 'trial'); fs.mkdirSync(td, { recursive: true }); fs.writeFileSync(path.join(td, lut), csv.join('\n') + '\n'); }
  const ratio = (a, b) => Number(a * 1000000000000n / b) / 1e12, Wn = Number(W);
  layerRep.forEach((r, k) => { r.tableShare = +ratio(gw[k], W).toPrecision(10); });

  // bonuses and their growth, the multipliers' share of big wins, the round without a bonus, Pressure Boil on the opening spin
  const kindRows = KINDS.map(() => []), big = [20, 50, 100, 500, 1000].map(t => ({ t, w: 0, pay: 0, raw: 0 }));
  let floorW = 0, retrigW = 0, stampW = 0, notch2W = 0, multW = { 10: 0, 100: 0, 250: 0 }; const noBonus = { w: 0, pay: 0, hit: 0, rows: [] };
  for (let i = 0; i < n; i++) {
    const o = i * FIELDS, kind = info[o], wi = w[i], x = pays[i] / 100;
    for (const g of big) if (x >= g.t) { g.w += wi; g.pay += wi * pays[i]; g.raw += wi * Math.min(pays[i], info[o + 2]); }
    if (info[o + 8] > 0) stampW += wi; if (info[o + 8] > 1) notch2W += wi; for (const t in multW) if (info[o + 10] >= +t) multW[t] += wi;
    if (info[o + 4] > 0) floorW += wi;
    if (info[o + 6] > 0) retrigW += wi;
    if (kind) kindRows[kind].push({ x, bonusX: info[o + 1] / 100, w: wi, floor: info[o + 4] > 0, seiz: info[o + 3], heat: info[o + 9], re: info[o + 6] });
    else { noBonus.w += wi; noBonus.pay += wi * x; if (x > 0) { noBonus.hit += wi; noBonus.rows.push({ x, w: wi }); } }
  }
  const bonuses = {};
  for (let k = 1; k < KINDS.length; k++) {
    if (!kindRows[k].length) continue;
    const F = figures(kindRows[k].map(r => ({ x: r.x, w: r.w }))); let fl = 0; for (const r of kindRows[k]) if (r.floor) fl += r.w;
    const B = figures(kindRows[k].map(r => ({ x: r.bonusX, w: r.w })));
    // what grows in the bonus: pressure notches (Full Boil / Hundred Proof keep them; Bayou Proof: notches summed over its
    // spins) and heat (Bayou Proof / Hundred Proof), published weights
    let any = 0, sum = 0, rw = 0, hs = 0, hAny = 0, big = 0;
    for (const r of kindRows[k]) { if (r.seiz > 0) any += r.w; sum += r.w * r.seiz; hs += r.w * r.heat; if (r.heat > 0) hAny += r.w; if (r.seiz >= 8) big += r.w; if (r.re > 0) rw += r.w; }
    const growth = { notchAtLeastOne: +(any / F.w).toFixed(4), notchMean: +(sum / F.w).toFixed(3), notch8OrMore: +(big / F.w).toFixed(4), heatAtLeastOne: +(hAny / F.w).toFixed(4), heatMean: +(hs / F.w).toFixed(3) };
    bonuses[KINDS[k]] = { oneIn: +(Wn / F.w).toFixed(2), rounds: kindRows[k].length, meanWinX: +B.mean.toFixed(4),
      roundMeanX: +F.mean.toFixed(3), roundSdX: +F.sd.toFixed(2), minX: F.min, q10X: F.qt(0.1), medianX: F.qt(0.5), q90X: F.qt(0.9), q99X: F.qt(0.99), maxX: F.max,
      pBelowCost: +F.below(cost).toFixed(5), floorShare: +(fl / F.w).toFixed(5), retriggerShare: +(rw / F.w).toFixed(4), growth };
  }
  const M = report.modes[mode] = built[mode] = {
    cost, label: E.MODES[mode].label, rtp: +(ratio(WP, W * BigInt(cost) * 100n) * 100).toFixed(4),
    hitRate: +ratio(Whit, W).toFixed(4), hitOneIn: +(1 / ratio(Whit, W)).toFixed(2),
    maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(Wn / Number(Wcap)) : null, maxWinRounds: caps,
    tilt: +lam.toFixed(4), naturalRtp: +natural.toFixed(3), books: n, layers: layerRep, bonuses,
    pressureBoilOnOpeningSpin: +(stampW / Wn).toFixed(4), pressureBoil2OnOpeningSpin: +(notch2W / Wn).toFixed(4), multAtLeast: Object.fromEntries(Object.entries(multW).map(([t, v]) => ['x' + t, v ? +(Wn / v).toFixed(1) : null])), floorToppedUpOneIn: floorW ? +(Wn / floorW).toFixed(1) : null, retriggerOneIn: retrigW ? +(Wn / retrigW).toFixed(1) : null,
    bigWins: Object.fromEntries(big.map(g => ['atLeast' + g.t + 'x', { oneIn: g.w ? +(Wn / g.w).toFixed(1) : null, multiplierShareOfWin: g.pay ? +(1 - g.raw / g.pay).toFixed(4) : null }])),
    risk: risk(pays, w, cost), seconds: +((Date.now() - t0) / 1000).toFixed(1),
  };
  if (noBonus.w > 0 && noBonus.rows.length && (mode === 'base' || mode === 'ante')) {
    const F = figures(noBonus.rows);
    M.spinsWithoutBonus = { payX: +(noBonus.pay / noBonus.w).toFixed(4), hitRate: +(noBonus.hit / noBonus.w).toFixed(4), winnerMedianX: F.qt(0.5), winnerQ90X: F.qt(0.9), winnerQ99X: F.qt(0.99), winnerMaxX: F.max };
  }
  if (mode === 'onejug') {
    const F = figures(pays.map((p, i) => ({ x: p / 100, w: w[i] })));
    M.buy = { minX: F.min, q10X: F.qt(0.1), medianX: F.qt(0.5), q90X: F.qt(0.9), q99X: F.qt(0.99), pBelowCost: +F.below(cost).toFixed(5), topUpShare: +(floorW / Wn).toFixed(4) };
  }
  if (mode === 'mystery') {
    // Mystery floor (kurallar.md §6): every outcome, figures of the round total (lookup weighted)
    M.mysteryOutcomes = {};
    layers.forEach((L, k) => {
      const rows = []; for (let i = 0; i < n; i++) if (groups[i] === k) rows.push({ x: pays[i] / 100, w: w[i] });
      const F = figures(rows);
      M.mysteryOutcomes[L.ad] = { bonus: E.KIND_LABEL[L.ad], bonusSymbols: L.lo, share: +ratio(gw[k], W).toFixed(6), meanX: +F.mean.toFixed(2), minX: F.min, q10X: F.qt(0.1), medianX: F.qt(0.5), q90X: F.qt(0.9), maxX: F.max, belowPricePct: +(F.below(cost) * 100).toFixed(3) };
    });
    // owner rule (2 Dec 2026): every Mystery spin shows a BONUS on reels 1 and 2
    const byResult = {}; let two = 0;
    for (let i = 0; i < n; i++) { const a = layers[groups[i]].ad, nb = info[i * FIELDS + 5], c = byResult[a] || (byResult[a] = {}); c[nb] = (c[nb] || 0) + 1; if (info[i * FIELDS + 7] >= 2) two++; }
    M.mysteryFirstTwo = { books: n, withTwoOnReels12: two, bonusCountByResult: byResult };
  }
  M.pack = sampleIds(ids, w, AYAR.paket[mode] || AYAR.paket.varsayilan, 1234 + mode.length * 977);
  M.index = { name: mode, cost, events: bookFile, weights: lut };
  if (BOOKS) { const bytes = fs.statSync(path.join(OUT, bookFile)).size; M.bookBytes = bytes; M.bytesPerBook = +(bytes / n).toFixed(1); }
  console.log(`${mode.padEnd(12)} rtp ${M.rtp}%  hit 1/${M.hitOneIn}  max ${M.maxWin}x (1 in ${M.maxWinOneIn}, ${caps} rounds)  natural ${M.naturalRtp}%  tilt ${lam.toFixed(4)}  sd ${M.risk.stdDevBet}  books ${n}` +
    (M.bookBytes ? `  ${(M.bookBytes / 1048576).toFixed(1)} MB` : '') + `  ${M.seconds}s\n             ` + layerRep.map(x => `${x.ad} ${x.sims}+${x.kept} mean ${x.naturalMeanX}x caps ${x.maxWinRounds}`).join(' · '));
}

(async () => {
  const tAll = Date.now(), todo = modes.slice();
  await Promise.all(Array.from({ length: PARALLEL }, async () => { while (todo.length) await buildMode(todo.shift()); }));
  for (const w of pool) w.terminate();
  const ordered = {}; for (const m of Object.keys(E.MODES)) if (built[m]) ordered[m] = built[m];
  const index = { modes: Object.values(ordered).map(m => m.index) }, pack = { modes: {} };
  for (const [k, m] of Object.entries(ordered)) { pack.modes[k] = m.pack; delete m.pack; delete m.index; }
  // ---- --merge: the modes not rebuilt keep their figures and demo ids from the last full build ----
  if (MERGE && BOOKS && SCALE === 1) {
    const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'report.json'), 'utf8'));
    const oldPack = JSON.parse(fs.readFileSync(path.join(ROOT, 'game', 'demo-pack.js'), 'utf8').replace(/^[\s\S]*?OYUN_PAKET=/, '').replace(/;\s*$/, ''));
    for (const m of Object.keys(E.MODES)) {
      if (ordered[m]) continue;
      if (!old.modes[m] || !oldPack.modes[m]) throw new Error('--merge: the last full build has no ' + m);
      ordered[m] = old.modes[m]; pack.modes[m] = oldPack.modes[m];
    }
    const re = {}; for (const m of Object.keys(E.MODES)) re[m] = ordered[m]; for (const k in ordered) delete ordered[k]; Object.assign(ordered, re);
    const rp = {}; for (const m of Object.keys(E.MODES)) rp[m] = pack.modes[m]; pack.modes = rp;
    report.mergedFrom = { builtAt: old.builtAt, rebuilt: modes };
  }
  report.modes = ordered;

  const all = Object.values(report.modes), rtps = all.map(m => m.rtp), R = AYAR.risk, base = report.modes.base, my = report.modes.mystery, fn = report.modes.onejug;
  // volatility as Studio shows it: weighted sd of the base table (x bet)
  report.studioVolatility = base ? { baseStdX: base.risk.stdDevBet, limit: AYAR.tabanStdSiniri } : null;
  report.checks = {
    rtpInBrandBand: rtps.every(r => r >= BANT[0] && r <= BANT[1]),
    rtpInStakeBand: rtps.every(r => r >= AYAR.stakeBandi[0] && r <= AYAR.stakeBandi[1]),
    rtpSpreadBetweenModes: Math.max(...rtps) - Math.min(...rtps) <= AYAR.modFarki,
    baseHitRate: !base || base.hitOneIn <= AYAR.tabanIsabet,
    baseStdAtMostLimit: !base || base.risk.stdDevBet <= AYAR.tabanStdSiniri,
    maxWinObtainable: all.every(m => m.maxWinRounds > 0 && m.maxWin === report.wincap),
    maxWinFrequency: all.every(m => m.maxWinOneIn !== null && m.maxWinOneIn <= AYAR.maksKazanc.enSeyrek),
    tiltSmall: all.every(m => Math.abs(m.tilt) <= AYAR.tiltSiniri),
    pAtLeast5000x: all.every(m => m.risk.pAtLeast5000x <= R.p5000x),
    pAtLeast10000x: all.every(m => m.risk.pAtLeast10000x <= R.p10000x),
    etlOver40x: all.every(m => m.risk.etlOver40xCost <= R.etl40),
    cvarPerCost: all.every(m => m.risk.cvar1pctPerCost <= R.cvarMaliyet),
    maxCost: all.every(m => m.cost <= R.enCokMaliyet),
    oneJugAlwaysPays: !fn || fn.hitRate === 1,
    oneJugAtLeast20pctOfPrice: !fn || fn.buy.minX >= AYAR.tekSpinTabani * fn.cost,
    pressureBoilAtLeast8pctOfBaseSpins: !base || base.pressureBoilOnOpeningSpin >= AYAR.imzaOlayEnAz,
    everyBonusGrows: all.every(m => Object.entries(m.bonuses).every(([k, b]) => (k === 'bayou' ? b.growth.heatAtLeastOne : b.growth.notchAtLeastOne) > 0)),
    mysteryShares: !my || ['boil', 'bayou', 'hundred'].every(k => Math.abs(my.mysteryOutcomes[k].share - E.T.mystery[k]) < 1e-5),
    mysteryNeverEmpty: !my || my.hitRate === 1,
    mysteryTopNeverBelowPrice: !my || my.mysteryOutcomes.hundred.belowPricePct === 0,
    mysteryTopP10AtLeast1_5xPrice: !my || my.mysteryOutcomes.hundred.q10X >= 1.5 * my.cost,
    mysteryColumns12AlwaysBonus: !my || my.mysteryFirstTwo.withTwoOnReels12 === my.mysteryFirstTwo.books,
    hundredProofNeverBelowMysteryPrice: all.every(m => !m.bonuses.hundred || m.bonuses.hundred.minX >= E.MODES.mystery.cost),
    bookSizeWithinBudget: true,
  };
  report.fullBuild = (!ONLY || MERGE) && BOOKS && SCALE === 1;
  if (BOOKS) {
    let bytes = 0; for (const f of fs.readdirSync(OUT)) bytes += fs.statSync(path.join(OUT, f)).size;
    report.publishMB = +(bytes / 1048576).toFixed(1);
    report.checks.bookSizeWithinBudget = bytes <= AYAR.paketSiniriMB * 1048576;
  }
  report.seconds = +((Date.now() - tAll) / 1000).toFixed(1);
  console.log('checks', report.checks);
  const failed = Object.entries(report.checks).filter(([, v]) => !v).map(([k]) => k);
  if (report.fullBuild) {
    if (!MERGE) fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
    fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(report, null, 2));
    const kisa = Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, label: m.label, maxWin: m.maxWin, maxWinOneIn: m.maxWinOneIn, hitOneIn: m.hitOneIn, bonuses: m.bonuses, mysteryOutcomes: m.mysteryOutcomes }]));
    fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js: ids sampled from the published lookup tables, and the figures the rules page shows */\n' +
      '(typeof window !== "undefined" ? window : globalThis).OYUN_PAKET=' + JSON.stringify({ modes: pack.modes, report: { targetRtp: report.targetRtp, wincap: report.wincap, modes: kisa } }) + ';\n');
    console.log('publish/ ' + report.publishMB + ' MB, total ' + report.seconds + ' s');
  } else { fs.writeFileSync(path.join(__dirname, 'report.partial.json'), JSON.stringify(report, null, 2)); console.log('trial build: math/report.partial.json (index.json, report.json and the demo pack left alone)'); }
  if (failed.length) { console.log('FAILED: ' + failed.join(', ')); process.exitCode = 1; }
})().catch(e => { console.error(e); process.exit(1); });
