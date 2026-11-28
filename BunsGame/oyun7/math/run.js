#!/usr/bin/env node
/* BunsGame game 7 (Roll Model) math build (adapted from Ishtar's Gate math/run.js)
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        (zstd JSON-lines, one book per simulation)
     publish/lookUpTable_<mode>_0.csv      (id, weight, payoutMultiplier — uint64)
   plus math/report.json (RTP, hit rate, max win, the ball, composition, sessions, risk figures) and game/demo-pack.js
   (ids sampled from the lookup tables, so the browser preview plays the published distribution).

   Sampling. Every round is a natural round of engine.js; nothing is boosted or scripted.
   1. Strata (engine.js STRATA): rare opening boards get their own id range and many rounds, and every stratum is
      published with its exact natural probability (Mystery Ride: exactly T.mystery.p).
   2. Tail search: inside a stratum the first `sims` ids are all published. The ids after them, up to `search`, are
      played too, and those that pay `keep` bets or more are published as well. A round that pays `keep` or more
      therefore weighs 1 / search, and the others share the rest. Big wins and the max win get the frequency they
      have in a sample many times larger than the published one.
   3. Tilt: inside every stratum the weights are bent by exp(lambda * log(1 + pay / cost)) so the weighted RTP is
      exactly the target; one lambda per mode, strata keep their shares. lambda is kept tiny by tuning engine.js.

   Usage:  node math/run.js [--scale 1] [--modes base,night] [--no-books] [--workers 2] [--parallel 2] [--level 16]
   A trial run (--no-books, --modes or --scale) writes math/report.partial.json and leaves index.json, report.json and
   the demo pack alone; --no-books does not touch publish/ at all. Run the full build before publishing.
   Needs Node 22.15+ (built-in zstd).                                                                       */
'use strict';
const { Worker, isMainThread, parentPort } = require('worker_threads');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { once } = require('events');
const E = require('../engine.js');

// ---------- what the build needs to know about a round (filled in by the worker that played it) ----------
// 0 kind (0 none, 1 Night Drive, 2 High Roller Suite, 3 Golden Mile) · 1 bonus win · 2 win of the opening spin ·
// 3 ball multiplier the opening spin paid with (0 = no win) · 4 biggest ball size seen in the round ·
// 5 cluster pays of the whole round before any multiplier · 6 longest chain (winning steps in one spin) ·
// 7 most symbols stuck in one spin · 8 nuggets stuck in the round
const FIELDS = 9;
function roundInfo(b, out) {
  const ev = b.events;
  let kind = 0, fsWin = 0, open = 0, mult = 0, top = 1, raw = 0, cur = 0, chain = 0, steps = 0, stuck = 0, most = 0, nug = 0, inFs = false;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    if (e.type === 'reveal') { raw += cur; cur = 0; steps = 0; stuck = 0; if (e.size > top) top = e.size; }
    else if (e.type === 'win') { cur = e.pays; steps++; stuck += e.stuck; nug += e.nuggets.length; if (e.size > top) top = e.size; if (steps > chain) chain = steps; if (stuck > most) most = stuck; }
    else if (e.type === 'spinEnd') { if (!inFs) { open = e.win; mult = e.mult; } }
    else if (e.type === 'fsTrigger') { kind = E.KINDS.indexOf(e.kind); inFs = true; if (e.size > top) top = e.size; }
    else if (e.type === 'fsEnd') fsWin = e.win;
  }
  raw += cur;
  if (!kind) open = b.payoutMultiplier;
  out.push(kind, fsWin, open, mult, top, raw, chain, most, nug);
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
    const msg = { seq: job.seq, ids: Uint32Array.from(ids), pays: Int32Array.from(pays), info: Float64Array.from(info), text: text ? new Uint8Array(text.buffer, text.byteOffset, text.length) : null };
    parentPort.postMessage(msg);
  });
  return;
}

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SCALE = +opt('--scale', 1);
const ONLY = opt('--modes', null);
const BOOKS = !args.includes('--no-books');
const WORKERS = Math.max(1, Math.min(4, +opt('--workers', BOOKS ? 2 : 3)));   // simulation threads
const PARALLEL = Math.max(1, Math.min(2, +opt('--parallel', 2)));               // modes built (and compressed) at the same time
const LEVEL = +opt('--level', 16);
const TARGET_RTP = 0.9669;            // brand rule: Stake's ceiling is 96.7% (band 96.0%–96.7%); 96.69 so integer rounding never crosses it
const CAP = E.WINCAP;                 // max win in 1/100 bet: 5,000x (brand rule)
const MAX_TILT = 0.10;                // the build fails above this; the design target is 0.03
const BYTES_PER_BOOK = { base: 700, ante: 900, roll: 700, night: 5000, suite: 5000, mystery: 5000 };   // budget (compressed)
// rounds per stratum: `sims` ids are all published; ids up to `search` are published when they pay `keep` bets or more
const PLAN = {
  base: [
    { sims: 300000, search: 3000000, keep: 25 },      // no bonus
    { sims: 30000,  search: 300000,  keep: 1000 },    // Night Drive
    { sims: 15000,  search: 300000,  keep: 2500 },    // High Roller Suite
    { sims: 15000,  search: 150000,  keep: 2500 },    // Golden Mile
  ],
  ante: [
    { sims: 300000, search: 3000000, keep: 25 },
    { sims: 30000,  search: 300000,  keep: 1000 },
    { sims: 15000,  search: 300000,  keep: 2500 },
    { sims: 15000,  search: 150000,  keep: 2500 },
  ],
  roll:    [{ sims: 200000, search: 6000000, keep: 1000 }],   // One Big Roll: one spin a round
  night:   [{ sims: 80000, search: 8000000, keep: 1000 }],   // v1.1: Night Drive reaches 5,000x about once in 800,000 buys
  suite:   [{ sims: 60000, search: 1500000, keep: 2500 }],
  mystery: [
    { sims: 40000, search: 400000, keep: 1000 },       // Night Drive
    { sims: 25000, search: 400000, keep: 2500 },       // High Roller Suite
    { sims: 25000, search: 250000, keep: 2500 },       // Golden Mile
  ],
};
const PACK_SIZE = { base: 6000, ante: 6000, roll: 3000, night: 2500, suite: 2500, mystery: 3000 };
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'publish');
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const HAS_GAME = fs.existsSync(path.join(ROOT, 'game'));
if (HAS_GAME && (!fs.existsSync(path.join(ROOT, 'game', 'engine.js')) || sha(path.join(ROOT, 'engine.js')) !== sha(path.join(ROOT, 'game', 'engine.js')))) {
  console.error('engine.js and game/engine.js differ: copy engine.js to game/engine.js before building.');
  process.exit(1);
}
if (BOOKS) fs.mkdirSync(OUT, { recursive: true });
const modes = ONLY ? ONLY.split(',') : Object.keys(E.MODES);

// ---------- worker pool: jobs are played in the order they are queued ----------
const queue = [], idle = [], waiting = new Map(), pool = [];
let seq = 0;
const pump = () => { while (idle.length && queue.length) idle.pop().postMessage(queue.shift()); };
for (let i = 0; i < WORKERS; i++) {
  const w = new Worker(__filename);
  w.on('message', m => { const r = waiting.get(m.seq); waiting.delete(m.seq); idle.push(w); r(m); pump(); });
  w.on('error', e => { console.error(e); process.exit(1); });
  pool.push(w); idle.push(w);
}
const submit = job => new Promise(res => { job.seq = ++seq; waiting.set(job.seq, res); queue.push(job); pump(); });

function rnd32(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function sampler(w, seed) {
  // weighted sampling with replacement (deterministic)
  const rnd = rnd32(seed), cum = new Float64Array(w.length); let s = 0;
  for (let i = 0; i < w.length; i++) { s += w[i]; cum[i] = s; }
  return () => { const x = rnd() * s; let lo = 0, hi = w.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] <= x) lo = m + 1; else hi = m; } return lo; };
}
function sampleIds(ids, w, n, seed) { const draw = sampler(w, seed), out = []; for (let k = 0; k < n; k++) out.push(ids[draw()]); return out; }

// exponential tilt on log-payout so the weighted RTP lands on target while keeping the shape.
// nat[i] is the natural probability of round i inside its stratum; every stratum keeps its exact share.
function optimise(pays, cost, groups, shares, nat) {
  const target = TARGET_RTP * cost * 100;
  const n = pays.length, G = shares.length;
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
  if (meanFor(lo) > target || meanFor(hi) < target) throw new Error(`RTP target is outside the supported payout range (${target})`);
  for (let it = 0; it < 80; it++) { const m = (lo + hi) / 2; if (meanFor(m) < target) lo = m; else hi = m; }
  const lam = (lo + hi) / 2;
  const { mx, ws } = sums(lam);
  const raw = new Float64Array(n);
  for (let i = 0; i < n; i++) raw[i] = shares[groups[i]] * nat[i] * Math.exp(lam * f[i] - mx[groups[i]]) / ws[groups[i]];
  return { lam, raw };
}
function toInts(raw) {
  // scale so the smallest weight is still well above 1
  let minRaw = Infinity; for (let i = 0; i < raw.length; i++) if (raw[i] > 0 && raw[i] < minRaw) minRaw = raw[i];
  const scale = Math.max(1e4 / minRaw, 1);
  const w = new Float64Array(raw.length); for (let i = 0; i < raw.length; i++) w[i] = Math.max(1, Math.round(raw[i] * scale));
  return { w, scale };
}

// risk figures the Engine math checks look at (estimates: the official formulas are not published in full)
function risk(P, Wt, cost) {
  let W = 0, mean = 0; for (let i = 0; i < P.length; i++) { W += Wt[i]; mean += Wt[i] * P[i] / 100; }
  mean /= W;
  let v = 0, etl40 = 0, t5 = 0, t10 = 0, tc = 0;
  for (let i = 0; i < P.length; i++) {
    const x = P[i] / 100, w = Wt[i];
    v += w * (x - mean) * (x - mean); if (x / cost > 40) etl40 += w * x / cost; if (x >= 5000) t5 += w; if (x >= 10000) t10 += w; if (P[i] >= E.WINCAP) tc += w;
  }
  const sd = Math.sqrt(v / W);
  // CVaR: mean payout of the best 1% of rounds
  const order = Array.from(P.keys()).sort((a, b) => P[b] - P[a]); let left = W * 0.01, acc = 0;
  for (const i of order) { const w = Math.min(left, Wt[i]); acc += w * P[i] / 100; left -= w; if (left <= 0) break; }
  const cvar = acc / (W * 0.01);
  return { stdDevBet: +sd.toFixed(3), stdDevPerCost: +(sd / cost).toFixed(3), pAtLeast5000x: +(t5 / W).toExponential(3), pAtLeast10000x: +(t10 / W).toExponential(3),
    pMaxWin: +(tc / W).toExponential(3), etlOver40xCost: +(etl40 / W).toFixed(4), cvar1pctBet: +cvar.toFixed(1), cvar1pctPerCost: +(cvar / cost).toFixed(2) };
}
// weighted quantiles and tail shares of rows { x, w }
function figures(rows) {
  rows.sort((a, b) => a.x - b.x);
  let w = 0, sum = 0; for (const r of rows) { w += r.w; sum += r.w * r.x; }
  const qt = p => { let acc = 0; for (const r of rows) { acc += r.w; if (acc >= p * w) return r.x; } return rows[rows.length - 1].x; };
  const below = t => { let a = 0; for (const r of rows) { if (r.x >= t) break; a += r.w; } return a / w; };
  return { w, sum, qt, below };
}
// weighted figures of one bonus kind: the bonus win itself (without the opening spin), in bets
function bonusFigures(rows, W, price) {
  const F = figures(rows); let cap = 0; for (const r of rows) if (r.cap) cap += r.w;
  const o = {
    oneIn: +(W / F.w).toFixed(2), rounds: rows.length, meanX: +(F.sum / F.w).toFixed(2), minX: rows[0].x, q10X: F.qt(0.1), q25X: F.qt(0.25), medianX: F.qt(0.5), q75X: F.qt(0.75), q90X: F.qt(0.9), q99X: F.qt(0.99), maxX: rows[rows.length - 1].x,
    pBelow10x: +F.below(10).toFixed(5), pBelow100x: +F.below(100).toFixed(5), pAtLeast500x: +(1 - F.below(500)).toFixed(5), pAtLeast1000x: +(1 - F.below(1000)).toFixed(5),
    pAtLeast5000x: +(1 - F.below(5000)).toFixed(6), pMaxWin: +(cap / F.w).toFixed(6), maxWinOneIn: cap ? +(F.w / cap).toFixed(1) : null,
  };
  if (price) o.pAtLeastPrice = +(1 - F.below(price)).toFixed(5);
  return o;
}
// sessions: a player starts with `bank` bets and plays `spins` rounds at 1 bet (x cost), drawn with the table weights
function sessions(pays, w, cost, seed) {
  const N = 20000, SPINS = 1000, marks = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
  const draw = sampler(w, seed), out = {};
  for (const bank of [100, 200, 500]) {
    const at = marks.map(() => new Float64Array(N)); let bust = 0, up = 0; const life = new Float64Array(N);
    for (let k = 0; k < N; k++) {
      let bal = bank, dead = false, spins = 0;
      for (let s = 1, m = 0; s <= SPINS; s++) {
        if (!dead) { if (bal < cost) { dead = true; } else { bal += pays[draw()] / 100 - cost; spins++; } }
        if (s === marks[m]) { at[m][k] = bal; m++; }
      }
      if (dead || bal < cost) bust++;
      if (bal > bank) up++;
      life[k] = spins;
    }
    const med = a => { const s = Float64Array.from(a).sort(); return +s[N >> 1].toFixed(2); }, q = (a, p) => { const s = Float64Array.from(a).sort(); return +s[Math.floor(p * N)].toFixed(2); };
    out['bank' + bank] = {
      medianBalanceAtSpin: Object.fromEntries(marks.map((m, j) => [m, med(at[j])])),
      q25BalanceAt1000: q(at[9], 0.25), q75BalanceAt1000: q(at[9], 0.75),
      bustBefore1000: +(bust / N).toFixed(4), aheadAfter1000: +(up / N).toFixed(4), medianSpinsPlayed: med(life),
    };
  }
  return { sessions: N, spins: SPINS, betPerSpin: cost, note: 'balances in bets; a session stops when the balance is below one spin', ...out };
}

const report = { game: 'bunsgame_game7_roll_model', studio: 'BunsGame', targetRtp: TARGET_RTP, wincap: E.WINCAP / 100, scale: SCALE, engineSha256: sha(path.join(ROOT, 'engine.js')), tuning: E.T, modes: {} };
const index = { modes: [] };
const pack = { modes: {} };
const built = {};
const MULTS = E.T.mults;

async function buildMode(mode) {
  const cost = E.MODES[mode].cost, t0 = Date.now();
  const bookFile = `books_${mode}.jsonl.zst`;
  let zs = null, outStream = null;
  if (BOOKS) {
    zs = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: LEVEL } });
    outStream = fs.createWriteStream(path.join(OUT, bookFile));
    zs.pipe(outStream);
  }
  const S = E.strataFor(mode), shares = E.strataShares(mode);
  const plan = PLAN[mode].map(p => { const sims = Math.max(200, Math.round(p.sims * SCALE)); return { sims, search: p.search ? Math.max(sims, Math.round(p.search * SCALE)) : sims, keep: p.search ? p.keep : null }; });
  // the jobs, in the order the books are written
  const jobs = [];
  plan.forEach((p, k) => {
    const from = S[k].from, heavy = S[k].key !== 'none' && mode !== 'roll', body = heavy ? 2500 : 20000, tail = heavy ? 25000 : 250000;
    for (let a = from; a < from + p.sims; a += body) jobs.push({ mode, k, from: a, to: Math.min(a + body, from + p.sims), keep: null, books: BOOKS });
    for (let a = from + p.sims; a < from + p.search; a += tail) jobs.push({ mode, k, from: a, to: Math.min(a + tail, from + p.search), keep: p.keep * 100, books: BOOKS });
  });
  const ids = [], pays = [], groups = [], info = [];
  // a few jobs are kept in flight; the results are written in job order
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

  // natural probability of every round inside its stratum, and the natural RTP with its standard error
  const nat = new Float64Array(n), tails = plan.map(() => 0), bodies = plan.map(() => 0);
  for (let i = 0; i < n; i++) { const p = plan[groups[i]]; if (p.keep != null && pays[i] >= p.keep * 100) tails[groups[i]]++; else bodies[groups[i]]++; }
  for (let i = 0; i < n; i++) { const k = groups[i], p = plan[k]; nat[i] = p.keep != null && pays[i] >= p.keep * 100 ? 1 / p.search : (1 - tails[k] / p.search) / bodies[k]; }
  let natMean = 0, natVar = 0; const strataOut = [];
  plan.forEach((p, k) => {
    let sb = 0, sb2 = 0, st = 0, st2 = 0;
    for (let i = 0; i < n; i++) if (groups[i] === k) { const x = pays[i] / 100; if (p.keep != null && pays[i] >= p.keep * 100) { st += x; st2 += x * x; } else { sb += x; sb2 += x * x; } }
    const share = 1 - tails[k] / p.search, mb = bodies[k] ? sb / bodies[k] : 0, vb = bodies[k] ? sb2 / bodies[k] - mb * mb : 0, mt = st / p.search, vt = st2 / p.search - mt * mt;
    const mean = mt + share * mb, v = share * share * vb / Math.max(1, bodies[k]) + vt / p.search;
    natMean += shares[k] * mean; natVar += shares[k] * shares[k] * v;
    strataOut.push({ key: S[k].key, naturalShare: shares[k], sims: p.sims, search: p.search, keepX: p.keep, kept: tails[k], naturalMeanX: +mean.toFixed(4) });
  });

  const { lam, raw } = optimise(pays, cost, groups, shares, nat);
  const { w, scale } = toInts(raw);

  // exact stats from the integer table
  let W = 0n, WP = 0n, Whit = 0n, Wcap = 0n, mx = 0, caps = 0;
  const gw = shares.map(() => 0n), gp = shares.map(() => 0n);
  const csv = new Array(n);
  for (let i = 0; i < n; i++) {
    const wi = BigInt(w[i]);
    W += wi; WP += wi * BigInt(pays[i]);
    if (pays[i] > 0) Whit += wi;
    if (pays[i] >= E.WINCAP) { Wcap += wi; caps++; }
    gw[groups[i]] += wi; gp[groups[i]] += wi * BigInt(pays[i]);
    if (pays[i] > mx) mx = pays[i];
    csv[i] = ids[i] + ',' + w[i] + ',' + pays[i];
  }
  const lut = `lookUpTable_${mode}_0.csv`;
  if (BOOKS) fs.writeFileSync(path.join(OUT, lut), csv.join('\n') + '\n');     // a run without books leaves publish/ alone
  else { const td = path.join(ROOT, 'math', 'trial'); fs.mkdirSync(td, { recursive: true }); fs.writeFileSync(path.join(td, lut), csv.join('\n') + '\n'); }
  built[mode] = { index: { name: mode, cost, events: bookFile, weights: lut } };

  const ratio = (a, b) => Number(a * 1000000000000n / b) / 1e12;
  const rtp = ratio(WP, W * BigInt(cost) * 100n);
  const Wn = Number(W);
  // bonuses, the ball, big wins, the spins without a bonus
  const kindRows = [[], [], [], []];
  const comp = { w: 0, pay: 0, hit: 0, one: 0, bySize: new Float64Array(13), nSize: new Float64Array(13), rows: [] };
  const seen = new Float64Array(13);                    // weight of rounds whose biggest ball was size z
  const big = [20, 50, 100, 500, 1000].map(t => ({ t, w: 0, pay: 0, raw: 0 }));
  let chainMax = 0, stuckMax = 0, nugMax = 0, chainId = 0, stuckId = 0, nugId = 0;
  for (let i = 0; i < n; i++) {
    const o = i * FIELDS, kind = info[o], wi = w[i], x = pays[i] / 100;
    seen[info[o + 4]] += wi;
    for (const g of big) if (x >= g.t) { g.w += wi; g.pay += wi * pays[i]; g.raw += wi * Math.min(pays[i], info[o + 5]); }
    if (info[o + 6] > chainMax) { chainMax = info[o + 6]; chainId = ids[i]; }
    if (info[o + 7] > stuckMax) { stuckMax = info[o + 7]; stuckId = ids[i]; }
    if (info[o + 8] > nugMax) { nugMax = info[o + 8]; nugId = ids[i]; }
    if (kind) kindRows[kind].push({ x: info[o + 1] / 100, w: wi, cap: pays[i] >= E.WINCAP });
    else {
      comp.w += wi; comp.pay += wi * x; if (x > 0) comp.hit += wi; if (x >= 1) comp.one += wi;
      const z = info[o + 3] ? MULTS.indexOf(info[o + 3]) + 1 : 0;
      if (z) { comp.bySize[z] += wi * x; comp.nSize[z] += wi; }
      if (mode !== 'roll' && x > 0) comp.rows.push({ x, w: wi });
    }
  }
  const bonuses = {};
  const PRICE = { night: E.T.cost.night, suite: E.T.cost.suite };
  for (let k = 1; k < 4; k++) if (kindRows[k].length) bonuses[E.KINDS[k]] = bonusFigures(kindRows[k], Wn, PRICE[E.KINDS[k]]);
  const bytes = BOOKS ? fs.statSync(path.join(OUT, bookFile)).size : null;
  const seenAt = z => { let a = 0; for (let k = z; k <= 12; k++) a += seen[k]; return a; };
  const oneIn = a => (a > 0 ? +(Wn / a).toFixed(a > Wn / 100 ? 2 : 0) : null);
  const M = built[mode].report = {
    cost, label: E.MODES[mode].label,
    rtp: +(rtp * 100).toFixed(4),
    hitRate: +ratio(Whit, W).toFixed(4), hitOneIn: +(1 / ratio(Whit, W)).toFixed(2),
    maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(Number(W) / Number(Wcap)) : null, maxWinRounds: caps,   // W / Wcap directly: ratio() keeps only 12 decimals, too few near 1 in 10 million
    tilt: +lam.toFixed(4), naturalRtp: +(natMean / cost * 100).toFixed(3), naturalRtpStdErr: +(Math.sqrt(natVar) / cost * 100).toFixed(3),
    weightModel: { lambda: lam, scale },          // math/verify.js rebuilds every weight from these two numbers
    books: n, bookBytes: bytes, bytesPerBook: bytes ? +(bytes / n).toFixed(1) : null, seconds: +((Date.now() - t0) / 1000).toFixed(1),
    strata: strataOut.map((s, k) => Object.assign(s, { pct: +(ratio(gw[k], W) * 100).toFixed(7), oneIn: +(1 / ratio(gw[k], W)).toFixed(2), meanWinX: +(ratio(gp[k], gw[k]) / 100).toFixed(3) })),
    bonuses,
    // how often a round shows the ball at this multiplier or more (rounds, published weights)
    ballSeenOneInRounds: { x20: oneIn(seenAt(7)), x60: oneIn(seenAt(9)), x100: oneIn(seenAt(10)), x250: oneIn(seenAt(11)), x500: oneIn(seenAt(12)) },
    // big wins (in bets): how often, and the share of their payout that the ball multiplier added on top of the cluster pays
    bigWins: Object.fromEntries(big.map(g => ['atLeast' + g.t + 'x', { oneIn: oneIn(g.w), payoutShareOfMode: +(g.pay / Number(WP)).toFixed(4), multiplierShareOfWin: g.pay ? +(1 - g.raw / g.pay).toFixed(4) : null }])),
    records: { longestChain: { steps: chainMax, id: chainId }, mostSymbolsStuckInOneSpin: { symbols: stuckMax, id: stuckId }, mostNuggets: { nuggets: nugMax, id: nugId } },
    risk: risk(pays, w, cost),
  };
  if (comp.w > 0 && comp.pay > 0 && (E.isSpin(mode) || mode === 'roll')) {
    const o = { payX: +(comp.pay / comp.w).toFixed(4), hitRate: +(comp.hit / comp.w).toFixed(4), winOf1xOrMoreOneIn: +(comp.w / comp.one).toFixed(2) };
    o.winsByBall = Object.fromEntries(MULTS.map((m, z) => ['x' + m, { shareOfWins: +(comp.nSize[z + 1] / comp.hit).toFixed(6), shareOfPayout: +(comp.bySize[z + 1] / comp.pay).toFixed(4) }]).filter(e => e[1].shareOfWins > 0));
    if (comp.rows.length) { const F = figures(comp.rows); o.winnerMedianX = F.qt(0.5); o.winnerQ75X = F.qt(0.75); o.winnerQ90X = F.qt(0.9); o.winnerQ99X = F.qt(0.99); }
    M[mode === 'roll' ? 'theSpin' : 'spinsWithoutBonus'] = o;
  }
  if (mode === 'roll') {
    // One Big Roll is one spin: what a buy looks like (published weights)
    const rows = []; for (let i = 0; i < n; i++) rows.push({ x: pays[i] / 100, w: w[i] });
    const F = figures(rows);
    M.buy = { payingBuys: +ratio(Whit, W).toFixed(6), minX: rows[0].x, q10X: F.qt(0.1), q25X: F.qt(0.25), medianX: F.qt(0.5), q75X: F.qt(0.75), q90X: F.qt(0.9), q99X: F.qt(0.99),
      pBelow10x: +F.below(10).toFixed(5), pAtLeastPrice: +(1 - F.below(cost)).toFixed(5), pAtLeast500x: +(1 - F.below(500)).toFixed(5), pAtLeast1000x: +(1 - F.below(1000)).toFixed(5) };
  }
  if (E.isSpin(mode)) M.sessions1000Spins = sessions(pays, w, cost, 4242 + mode.length);
  built[mode].pack = sampleIds(ids, w, PACK_SIZE[mode] || 3000, 1234 + mode.length * 977);
  console.log(`${mode.padEnd(8)} rtp ${M.rtp}%  hit 1/${M.hitOneIn}  max ${mx / 100}x (1 in ${M.maxWinOneIn}, ${caps} natural rounds)  natural ${M.naturalRtp}% (se ${M.naturalRtpStdErr})  tilt ${lam.toFixed(4)}  sd ${M.risk.stdDevBet}  books ${n}${bytes ? '  ' + (bytes / 1048576).toFixed(1) + ' MB, ' + M.bytesPerBook + ' B/book' : ''}  ${M.seconds}s\n` +
    '         ' + M.strata.map(s => `${s.key} ${s.sims}+${s.kept} mean ${s.naturalMeanX}x`).join('  '));
}

(async () => {
const tAll = Date.now();
// the modes are built two at a time (one compression stream each); the report keeps the order of engine.js
const todo = modes.slice();
await Promise.all(Array.from({ length: PARALLEL }, async () => { while (todo.length) await buildMode(todo.shift()); }));
for (const w of pool) w.terminate();
for (const mode of modes) { index.modes.push(built[mode].index); report.modes[mode] = built[mode].report; pack.modes[mode] = built[mode].pack; }

const all = Object.values(report.modes), rtps = all.map(m => m.rtp);
report.seconds = +((Date.now() - tAll) / 1000).toFixed(1);
report.checks = {
  rtpAt96_69: rtps.every(r => Math.abs(r - 96.69) < 0.005),
  rtpRange_96_0_96_7: rtps.every(r => r >= 96 && r <= 96.7 + 1e-9),
  baseHitAtLeast35pct: !report.modes.base || report.modes.base.hitRate >= 0.35,
  tiltWithinLimit: all.every(m => Math.abs(m.tilt) <= MAX_TILT),
  mysteryShares: !report.modes.mystery || E.T.mystery.p.every((p, k) => Math.abs(report.modes.mystery.strata[k].pct - p * 100) < 0.001),
  rollAlwaysPays: !report.modes.roll || report.modes.roll.hitRate === 1,
  maxCostUnder1000: all.every(m => m.cost <= 1000),
  payoutsWithinCap: all.every(m => m.maxWin <= E.WINCAP / 100),
  naturalMaxWinInEveryMode: all.every(m => m.maxWinRounds > 0),
  baseMaxWinMoreOftenThan1in10M: !report.modes.base || (!!report.modes.base.maxWinOneIn && report.modes.base.maxWinOneIn <= 1e7),
  p5000xAtMost1pct: all.every(m => m.risk.pAtLeast5000x <= 0.01),
  p10000xAtMost0_2pct: all.every(m => m.risk.pAtLeast10000x <= 0.002),
  bookSizeWithinBudget: !BOOKS || Object.entries(report.modes).every(([k, m]) => m.bytesPerBook <= BYTES_PER_BOOK[k]),
};
// facts worth seeing either way (not pass / fail)
report.notes = {
  tiltWithinDesignTarget0_03: all.every(m => Math.abs(m.tilt) <= 0.03),
  rtpSpreadBetweenModesPct: +(Math.max(...rtps) - Math.min(...rtps)).toFixed(4),
};
// Engine risk classes (estimated formulas). The first limit is the stricter template class, the second the looser one;
// failing the first only lowers the highest bet template, it does not block publishing.
const cls = (v, a, b) => (v <= a ? 'inside strict limit' : v <= b ? 'inside loose limit only' : 'OUTSIDE');
report.riskClasses = Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, {
  p5000x: `${m.risk.pAtLeast5000x} — ${cls(m.risk.pAtLeast5000x, 0.01, 0.05)} (0.01 / 0.05)`,
  p10000x: `${m.risk.pAtLeast10000x} — ${cls(m.risk.pAtLeast10000x, 0.002, 0.01)} (target 0.002 / 0.01)`,
  etlOver40x: `${m.risk.etlOver40xCost} — ${cls(m.risk.etlOver40xCost, 0.8, 0.9)} (0.8 / 0.9)`,
  cvarPerCost: `${m.risk.cvar1pctPerCost} — ${cls(m.risk.cvar1pctPerCost, 700, 700)} (700)`,
  cvarAbsolute: `${m.risk.cvar1pctBet} — ${cls(m.risk.cvar1pctBet, 20000, 50000)} (20,000 / 50,000)`,
  stdDevPerCost: `${m.risk.stdDevPerCost} — ${cls(m.risk.stdDevPerCost, 50, 60)} (50 / 60, unit unconfirmed)`,
}]));
report.fullBuild = !ONLY && BOOKS && SCALE === 1;
if (report.fullBuild) {
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
  fs.writeFileSync(path.join(ROOT, 'math', 'report.json'), JSON.stringify(report, null, 2));
  if (HAS_GAME) fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js — ids sampled from the published lookup tables */\n(typeof window !== "undefined" ? window : globalThis).BUNS_PACK=' +
    JSON.stringify({ modes: pack.modes, report: { targetRtp: TARGET_RTP, wincap: report.wincap, modes: Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, maxWin: m.maxWin, maxWinOneIn: m.maxWinOneIn, hitOneIn: m.hitOneIn, strata: m.strata.map(s => ({ key: s.key, pct: s.pct, meanWinX: s.meanWinX })), bonuses: m.bonuses }])) } }) + ';\n');
} else fs.writeFileSync(path.join(ROOT, 'math', 'report.partial.json'), JSON.stringify(report, null, 2));
console.log('checks', report.checks);
console.log('notes', report.notes);
console.log('risk', report.riskClasses);
console.log(`total ${report.seconds}s`);
if (Object.values(report.checks).some(v => !v)) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
