#!/usr/bin/env node
/* BunsGame game 12 (Chameleon Showcase) math build (adapted from game 10's math/run.js)
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        (zstd JSON-lines, one book per simulation)
     publish/lookUpTable_<mode>_0.csv      (id, weight, payoutMultiplier — uint64)
   plus math/report.json (RTP, hit rate, max win, bonuses, composition, sessions, risk figures, Mystery floor) and
   game/demo-pack.js (window.OYUN_PAKET: ids sampled from the lookup tables, so the browser preview plays the published distribution).

   Sampling. Every round is a natural round of engine.js; nothing is scripted.
   1. Strata (engine.js STRATA): rare opening boards get their own id range and many rounds, and every stratum is
      published with its exact natural probability (Mystery Deck: exactly the shares in T.mystery.p).
   2. Tail search: inside a stratum the first `sims` ids are all published. The ids after them, up to `search`, are
      played too, and those that pay `keep` bets or more are published as well. A round that pays `keep` or more
      therefore weighs 1 / search, and the others share the rest. Big wins and the max win get the frequency they
      have in a sample many times larger than the published one.
   3. Tilt: inside every stratum the weights are bent by exp(lambda * log(1 + pay / cost)) so the weighted RTP is
      exactly the target; one lambda per mode, strata keep their shares. lambda is kept tiny by tuning engine.js.
   The Smash Round (hold and win) is part of the round it starts in; it has no stratum of its own (about 1 in 65 spins).

   Usage:  node math/run.js [--scale 1] [--modes base,lights [--merge]] [--no-books] [--workers 2] [--parallel 2] [--level 16]
   --modes ... --merge (2 Dec, Mystery 2 columns): rebuilds only those modes (books + lookup table) and merges them into the
   existing full report.json (checks recomputed over every mode) and the demo pack; index.json and the other modes stay untouched.
   A trial run (--no-books or --modes or --scale) writes math/report.partial.json and leaves index.json, report.json and
   the demo pack alone; --no-books does not touch publish/ at all. --write-all makes a scaled run write them anyway (pipeline
   test only: verify.js then reports that the build is not a full one). Run the full build before publishing.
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
// 0 kind (0 none, 1 Lights Out, 2 Crown Room, 3 Blue Heart) · 1 bonus win · 2 opening spin run win · 3 wilds the opening tongue left
// 4 opening spin won with a wild in a winning run (0/1) · 5 pay added by wilds and the bell (sum of win - pay) · 6 gross run win
// 7 the largest run multiplier shown in the round · 8 the round ended on the Blue Heart floor (0/1) · 9 Smash Round played (0/1)
// 10 Smash Round win · 11 Smash Round alarm level · 12 Smash Round diamonds at the end
const FIELDS = 13;
function roundInfo(b, out) {
  const ev = b.events;
  let kind = 0, fsWin = 0, open = 0, wilds = 0, through = 0, multPart = 0, gross = 0, top = 1, first = true, floor = 0, smash = 0, smashWin = 0, level = 0, count = 0;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    if (e.type === 'fsTrigger') { kind = E.KINDS.indexOf(e.kind); first = false; }
    else if (e.type === 'tongue') { if (first) wilds = e.wilds.length; }
    else if (e.type === 'win') {
      multPart += e.win - e.pays; gross += e.win;
      for (const r of e.runs) if (r.mult > top) top = r.mult;
      if (first) { open = e.win; for (const r of e.runs) if (r.wilds > 0) { through = 1; break; } }
    }
    else if (e.type === 'smashStart') first = false;
    else if (e.type === 'smashEnd') { smash = 1; smashWin = e.win; level = e.level; count = e.count; if (e.mult > top) top = e.mult; }
    else if (e.type === 'floor') floor = 1;
    else if (e.type === 'fsEnd') fsWin = e.win;
  }
  out.push(kind, fsWin, Math.min(open, b.payoutMultiplier), wilds, through, multPart, gross, top, floor, smash, smashWin, level, count);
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
const MERGE = !!ONLY && args.includes('--merge');
const BOOKS = !args.includes('--no-books');
const WORKERS = Math.max(1, Math.min(4, +opt('--workers', BOOKS ? 2 : 3)));   // simulation threads
const PARALLEL = Math.max(1, Math.min(2, +opt('--parallel', 2)));               // modes built (and compressed) at the same time
const LEVEL = +opt('--level', 16);
const TARGET_RTP = 0.9669;            // BunsGame: the top of Stake's band (96.0%–96.7%); 96.69 so integer rounding never crosses it
const MAX_TILT = 0.10;                // the build fails above this; the design target is 0.03
const BYTES_PER_BOOK = { base: 600, ante: 700, onesmash: 900, lights: 4000, crown: 5000, mystery: 6000 };   // budget (compressed)
// rounds per stratum: `sims` ids are all published; ids up to `search` are published when they pay `keep` bets or more
const PLAN = {
  base: [
    { sims: 300000, search: 9000000, keep: 50 },      // no bonus (the Smash Round lives here)
    { sims: 30000,  search: 2000000, keep: 300 },     // Lights Out
    { sims: 15000,  search: 1000000, keep: 1000 },    // Crown Room
    { sims: 15000,  search: 200000,  keep: 2500 },    // Blue Heart
  ],
  ante: [
    { sims: 300000, search: 9000000, keep: 50 },
    { sims: 30000,  search: 2000000, keep: 300 },
    { sims: 15000,  search: 1000000, keep: 1000 },
    { sims: 15000,  search: 200000,  keep: 2500 },
  ],
  onesmash: [{ sims: 120000, search: 6000000, keep: 1000 }],  // One Smash: one round
  lights:   [{ sims: 60000, search: 4000000, keep: 300 }],
  crown:    [{ sims: 40000, search: 2500000, keep: 1000 }],
  mystery: [
    { sims: 25000, search: 800000, keep: 300 },        // Lights Out
    { sims: 25000, search: 500000, keep: 1000 },       // Crown Room
    { sims: 25000, search: 200000, keep: 2500 },       // Blue Heart
  ],
};
const PACK_SIZE = { base: 6000, ante: 6000, onesmash: 3000, lights: 2500, crown: 2500, mystery: 3000 };
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'publish');
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const HAS_GAME = fs.existsSync(path.join(ROOT, 'game'));
// the browser plays game/engine.js: it must be the very same file
if (HAS_GAME && (!fs.existsSync(path.join(ROOT, 'game', 'engine.js')) || sha(path.join(ROOT, 'engine.js')) !== sha(path.join(ROOT, 'game', 'engine.js')))) {
  fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
  console.log('engine.js copied to game/engine.js');
}
if (BOOKS) fs.mkdirSync(OUT, { recursive: true });
const modes = ONLY ? ONLY.split(',') : Object.keys(E.MODES);
const TRIAL = !!ONLY || !BOOKS || SCALE !== 1;
const WRITE_ALL = args.includes('--write-all') && BOOKS && !ONLY;   // pipeline test: a scaled build that still writes index.json and report.json (fullBuild stays false)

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

function rng32(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function sampler(w, seed) {
  // weighted sampling with replacement (deterministic)
  const rnd = rng32(seed), cum = new Float64Array(w.length); let s = 0;
  for (let i = 0; i < w.length; i++) { s += w[i]; cum[i] = s; }
  return () => { const x = rnd() * s; let lo = 0, hi = w.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } return lo; };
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
// weighted figures of one bonus kind: the bonus win itself (without the opening spin), in bets
function bonusFigures(rows, W) {
  rows.sort((a, b) => a.x - b.x);
  let w = 0, sum = 0, sq = 0, cap = 0; for (const r of rows) { w += r.w; sum += r.w * r.x; sq += r.w * r.x * r.x; if (r.cap) cap += r.w; }
  const qt = p => { let acc = 0; for (const r of rows) { acc += r.w; if (acc >= p * w) return r.x; } return rows[rows.length - 1].x; };
  const below = t => { let a = 0; for (const r of rows) { if (r.x >= t) break; a += r.w; } return a / w; };
  const mean = sum / w;
  return {
    oneIn: +(W / w).toFixed(2), rounds: rows.length, meanX: +mean.toFixed(2), stdDevX: +Math.sqrt(Math.max(0, sq / w - mean * mean)).toFixed(1), minX: rows[0].x, q10X: qt(0.1), q25X: qt(0.25), medianX: qt(0.5), q75X: qt(0.75), q90X: qt(0.9), q99X: qt(0.99), maxX: rows[rows.length - 1].x,
    pBelow10x: +below(10).toFixed(5), pBelow20x: +below(20).toFixed(5), pBelow100x: +below(100).toFixed(5), pAtLeast500x: +(1 - below(500)).toFixed(6), pAtLeast1000x: +(1 - below(1000)).toFixed(6),
    pAtLeast5000x: +(1 - below(5000)).toFixed(6), pMaxWin: +(cap / w).toFixed(6), maxWinOneIn: cap ? +(w / cap).toFixed(1) : null,
  };
}
// 1,000-spin sessions drawn from the published table exactly as the RGS draws rounds: the balance curve and the bust rate
function sessions(pays, w, cost, bank, marks, count, seed) {
  const draw = sampler(w, seed), at = marks.map(() => []), bust = marks.map(() => 0), lens = [];
  const limit = marks[marks.length - 1];
  for (let n = 0; n < count; n++) {
    let bal = bank, sp = 0, dead = false;
    for (let m = 0; m < marks.length; m++) {
      while (!dead && sp < marks[m]) { bal += pays[draw()] / 100 - cost; sp++; if (bal < cost) dead = true; }
      if (dead) bust[m]++; at[m].push(dead ? 0 : bal);
    }
    lens.push(dead ? sp : limit + 1);
  }
  const q = (arr, p) => { arr.sort((x, y) => x - y); return +arr[Math.min(arr.length - 1, Math.floor(p * arr.length))].toFixed(1); };
  lens.sort((x, y) => x - y);
  const med = lens[lens.length >> 1];
  return { bankBets: bank, sessions: count, spins: limit, medianSpinsUntilBust: med > limit ? null : med,
    curve: Object.fromEntries(marks.map((m, i) => [m, { bustPct: +(bust[i] / count * 100).toFixed(2), q25: q(at[i], 0.25), median: q(at[i], 0.5), q75: q(at[i], 0.75) }])) };
}

const report = { game: 'bunsgame_game12_chameleon_showcase', studio: 'BunsGame', targetRtp: TARGET_RTP, wincap: E.WINCAP / 100, scale: SCALE, engineSha256: sha(path.join(ROOT, 'engine.js')), tuning: E.T, modes: {} };
const index = { modes: [] };
const pack = { modes: {} };
const built = {};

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
    const from = S[k].from, heavy = S[k].key !== 'none' && mode !== 'onesmash', body = heavy ? 2500 : 20000, tail = heavy ? 25000 : 250000;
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
  let W = 0n, WP = 0n, Whit = 0n, Wcap = 0n, mx = 0, mn = Infinity, caps = 0;
  const gw = shares.map(() => 0n), gp = shares.map(() => 0n);
  const csv = new Array(n);
  for (let i = 0; i < n; i++) {
    const wi = BigInt(w[i]);
    W += wi; WP += wi * BigInt(pays[i]);
    if (pays[i] > 0) Whit += wi;
    if (pays[i] >= E.WINCAP) { Wcap += wi; caps++; }
    gw[groups[i]] += wi; gp[groups[i]] += wi * BigInt(pays[i]);
    if (pays[i] > mx) mx = pays[i];
    if (pays[i] < mn) mn = pays[i];
    csv[i] = ids[i] + ',' + w[i] + ',' + pays[i];
  }
  const lut = `lookUpTable_${mode}_0.csv`;
  if (BOOKS) fs.writeFileSync(path.join(OUT, lut), csv.join('\n') + '\n');     // a run without books leaves publish/ alone
  else { const td = path.join(ROOT, 'math', 'trial'); fs.mkdirSync(td, { recursive: true }); fs.writeFileSync(path.join(td, lut), csv.join('\n') + '\n'); }
  built[mode] = { index: { name: mode, cost, events: bookFile, weights: lut } };

  const ratio = (a, b) => Number(a * 1000000000000n / b) / 1e12;
  const rtp = ratio(WP, W * BigInt(cost) * 100n);
  const Wn = Number(W);
  // bonuses, the composition of the spins without a bonus, wins by size and where the big ones come from
  const kindRows = [[], [], [], []];
  const comp = { w: 0, pay: 0, hit: 0, one: 0, thr: 0, raw: 0, wild: 0 };
  const TIERS = [10, 20, 50, 100, 150, 250, 500, 1000, 2500], tierW = TIERS.map(() => 0);
  const big = { w: 0, pay: 0, mult: 0 }; let seenTop100 = 0, multAll = 0, payAll = 0, floorW = 0;
  const smash = { w: 0, pay: 0, rows: [], lv: [0, 0, 0, 0, 0, 0, 0, 0], full: 0 };
  for (let i = 0; i < n; i++) {
    const o = i * FIELDS, kind = info[o], wi = w[i], x = pays[i] / 100;
    const mShare = info[o + 6] > 0 ? info[o + 5] / info[o + 6] * (info[o + 6] / Math.max(pays[i], 1)) : 0;   // share of this round's win added by wilds and the bell
    for (let t = 0; t < TIERS.length; t++) if (x >= TIERS[t]) tierW[t] += wi;
    if (x >= 100) { big.w += wi; big.pay += wi * x; big.mult += wi * x * Math.min(1, mShare); }
    payAll += wi * x; multAll += wi * x * Math.min(1, mShare);
    if (info[o + 7] >= 100) seenTop100 += wi;
    if (info[o + 8]) floorW += wi;
    if (info[o + 9]) { smash.w += wi; smash.pay += wi * info[o + 10] / 100; smash.rows.push({ x: info[o + 10] / 100, w: wi, cap: false }); smash.lv[info[o + 11]] += wi; if (info[o + 12] >= 35) smash.full += wi; }
    if (kind) kindRows[kind].push({ x: info[o + 1] / 100, w: wi, cap: pays[i] >= E.WINCAP });
    else {
      comp.w += wi; comp.pay += wi * x; if (x > 0) comp.hit += wi; if (x >= 1) comp.one += wi;
      if (info[o + 4]) comp.thr += wi; if (info[o + 3] > 0) comp.wild += wi;
      comp.raw += wi * (info[o + 2] / 100 - info[o + 5] / 100 * (info[o + 9] ? 0 : 1));
    }
  }
  const bonuses = {};
  for (let k = 1; k < 4; k++) if (kindRows[k].length) bonuses[E.KINDS[k]] = bonusFigures(kindRows[k], Wn);
  const bytes = BOOKS ? fs.statSync(path.join(OUT, bookFile)).size : null;
  const M = built[mode].report = {
    cost, label: E.MODES[mode].label,
    rtp: +(rtp * 100).toFixed(4),
    hitRate: +ratio(Whit, W).toFixed(4), hitOneIn: +(1 / ratio(Whit, W)).toFixed(2),
    minWin: mn / 100, maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(Number(W) / Number(Wcap)) : null, maxWinRounds: caps,   // W / Wcap directly: ratio() keeps only 12 decimals, too few near 1 in 10 million
    tilt: +lam.toFixed(4), naturalRtp: +(natMean / cost * 100).toFixed(3), naturalRtpStdErr: +(Math.sqrt(natVar) / cost * 100).toFixed(3),
    weightModel: { lambda: lam, scale },          // math/verify.js rebuilds every weight from these two numbers
    books: n, bookBytes: bytes, bytesPerBook: bytes ? +(bytes / n).toFixed(1) : null, seconds: +((Date.now() - t0) / 1000).toFixed(1),
    strata: strataOut.map((s, k) => Object.assign(s, { pct: +(ratio(gw[k], W) * 100).toFixed(7), oneIn: +(1 / ratio(gw[k], W)).toFixed(2), meanWinX: +(ratio(gp[k], gw[k]) / 100).toFixed(3) })),
    bonuses,
    winAtLeastOneIn: Object.fromEntries(TIERS.map((t, k) => [t + 'x', tierW[k] ? +(Wn / tierW[k]).toFixed(1) : null])),
    // where the run wins come from: the share of the payout that the wilds and the bell added (run pay x (multiplier - 1))
    multiplierShare: { ofAllWins: payAll ? +(multAll / payAll).toFixed(4) : 0, ofWinsOf100xOrMore: big.pay ? +(big.mult / big.pay).toFixed(4) : null, winsOf100xOrMoreOneIn: big.w ? +(Wn / big.w).toFixed(1) : null },
    roundsShowingX100OrMoreOneIn: seenTop100 ? +(Wn / seenTop100).toFixed(1) : null,
    blueFloorShare: +(floorW / Wn).toExponential(3),
    // the extra bonus (hold and win): how often, how much of the RTP, what it pays, how high the alarm rang
    smashRound: smash.w ? Object.assign(bonusFigures(smash.rows, Wn), { rtpSharePct: +(smash.pay / payAll * 100).toFixed(2),
      alarmLevelPct: smash.lv.map(v => +(v / smash.w * 100).toFixed(4)), fullCaseOneIn: smash.full ? +(Wn / smash.full).toFixed(0) : null }) : null,
    risk: risk(pays, w, cost),
  };
  if (comp.w > 0 && comp.pay > 0 && E.isSpin(mode)) {
    M.spinsWithoutBonus = {
      payX: +(comp.pay / comp.w).toFixed(4), hitRate: +(comp.hit / comp.w).toFixed(4),
      // the signature event: the chameleon's tongue leaves at least one wild (the first 30 seconds should show it)
      tongueRate: +(comp.wild / comp.w).toFixed(4), tongueOneIn: comp.wild ? +(comp.w / comp.wild).toFixed(2) : null, winWithAWildRate: +(comp.thr / comp.w).toFixed(4),
      winOf1xOrMoreOneIn: +(comp.w / comp.one).toFixed(2),
    };
  }
  if (mode === 'base' || mode === 'ante') {
    M.sessions = [100, 200].map((bank, j) => sessions(pays, w, cost, bank * cost, [100, 250, 500, 1000], 20000, 9001 + j * 37 + mode.length));
  }
  if (mode === 'onesmash') {
    // One Smash is one round: every buy pays at least 20% of its price; what the buys look like (published weights)
    const rows = []; let ww = 0, zero = 0;
    for (let i = 0; i < n; i++) { rows.push({ x: pays[i] / 100, w: w[i] }); ww += w[i]; if (!pays[i]) zero += w[i]; }
    rows.sort((a, b) => a.x - b.x);
    const qt = p => { let acc = 0; for (const r of rows) { acc += r.w; if (acc >= p * ww) return r.x; } return rows[rows.length - 1].x; };
    const atl = t => { let a = 0; for (const r of rows) if (r.x >= t) a += r.w; return a / ww; };
    M.buys = { pZeroPay: +(zero / ww).toFixed(6), minX: rows[0].x, p10X: qt(0.1), medianX: qt(0.5), p90X: qt(0.9), p99X: qt(0.99),
      pAtLeastCost: +atl(cost).toFixed(5), pBelow20pctPrice: +(1 - atl(0.2 * cost)).toFixed(6), pAtLeast250x: +atl(250).toFixed(5), pAtLeast1000x: +atl(1000).toFixed(6), pMaxWin: +atl(E.WINCAP / 100).toFixed(6) };
  }
  if (mode === 'mystery') {
    // the Mystery floor (kurallar.md §6): every outcome, the whole round as paid, against the Mystery price (published weights)
    M.mysteryOutcomes = S.map((st, k) => {
      const rows = []; let ww = 0, below = 0;
      for (let i = 0; i < n; i++) if (groups[i] === k) { const x = pays[i] / 100; rows.push({ x, w: w[i] }); ww += w[i]; if (x < cost) below += w[i]; }
      rows.sort((a, b) => a.x - b.x);
      const qt = p => { let acc = 0; for (const r of rows) { acc += r.w; if (acc >= p * ww) return r.x; } return rows[rows.length - 1].x; };
      let mean = 0; for (const r of rows) mean += r.w * r.x; mean /= ww;
      return { key: st.key, name: E.BONUS_NAME[st.key], sirens: E.T.need[k], sharePct: +(ratio(gw[k], W) * 100).toFixed(4), meanX: +mean.toFixed(2), minX: rows[0].x, p10X: qt(0.1), medianX: qt(0.5), p90X: qt(0.9), belowPricePct: +(below / ww * 100).toFixed(3) };
    });
  }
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

// --merge: the rebuilt modes replace their entries in the full report; every other mode keeps its figures
let oldPack = null;
if (MERGE) {
  if (!BOOKS || SCALE !== 1) throw new Error('--merge needs a full-scale build with books');
  const old = JSON.parse(fs.readFileSync(path.join(ROOT, 'math', 'report.json'), 'utf8'));
  if (!old.fullBuild || old.scale !== SCALE) throw new Error('--merge: the existing report.json is not a full build');
  const fresh = report.modes;
  for (const k of Object.keys(report)) delete report[k];
  Object.assign(report, old, { engineSha256: sha(path.join(ROOT, 'engine.js')), tuning: E.T });
  for (const m of modes) { if (!report.modes[m]) throw new Error('--merge: ' + m + ' is not in report.json'); report.modes[m] = fresh[m]; }
  report.rebuilt = (old.rebuilt || []).concat([{ modes, at: new Date().toISOString() }]);
  const txt = fs.readFileSync(path.join(ROOT, 'game', 'demo-pack.js'), 'utf8'), key = '.OYUN_PAKET=';
  oldPack = JSON.parse(txt.slice(txt.indexOf(key) + key.length).trim().replace(/;$/, ''));
  for (const m of Object.keys(oldPack.modes)) if (!pack.modes[m]) pack.modes[m] = oldPack.modes[m];
  pack.modes = Object.fromEntries(Object.keys(report.modes).map(m => [m, pack.modes[m]]));
}
const all = Object.values(report.modes), rtps = all.map(m => m.rtp);
report.seconds = +((Date.now() - tAll) / 1000).toFixed(1);
report.checks = {
  rtpAt96_69: rtps.every(r => Math.abs(r - 96.69) < 0.005),
  rtpRange_96_0_96_7: rtps.every(r => r >= 96 && r <= 96.7 + 1e-9),
  rtpSpreadWithin0_1: Math.max(...rtps) - Math.min(...rtps) <= 0.1,
  baseHitAtLeast35pct: !report.modes.base || report.modes.base.hitRate >= 0.35,
  tiltWithinLimit: all.every(m => Math.abs(m.tilt) <= MAX_TILT),
  mysteryShares: !report.modes.mystery || E.T.mystery.p.every((p, k) => Math.abs(report.modes.mystery.strata[k].pct - p * 100) < 0.001),
  oneSmashAlwaysPays20pct: !report.modes.onesmash || (report.modes.onesmash.buys.pBelow20pctPrice === 0 && report.modes.onesmash.minWin >= 0.2 * report.modes.onesmash.cost),
  baseStdAtMost7_5: !report.modes.base || report.modes.base.risk.stdDevBet <= 7.5,
  signatureEventAtLeast8pct: !report.modes.base || report.modes.base.spinsWithoutBonus.tongueRate >= 0.08,
  mysteryTopNeverBelowPrice: !report.modes.mystery || report.modes.mystery.mysteryOutcomes[2].belowPricePct === 0,
  mysteryTopP10AtLeast1_5xPrice: !report.modes.mystery || report.modes.mystery.mysteryOutcomes[2].p10X >= 1.5 * report.modes.mystery.cost,
  blueNeverBelowFloor: all.every(m => !m.bonuses.blue || m.bonuses.blue.minX >= E.T.floor / 100),
  maxCostUnder1000: all.every(m => m.cost <= 1000),
  payoutsWithinCap: all.every(m => m.maxWin <= E.WINCAP / 100),
  p5000xWithinStrict1pct: all.every(m => m.risk.pAtLeast5000x <= 0.01),
  p10000xWithin0_2pct: all.every(m => m.risk.pAtLeast10000x <= 0.002),
  naturalMaxWinInEveryMode: all.every(m => m.maxWinRounds > 0),
  baseMaxWinMoreOftenThan1in10M: !report.modes.base || (!!report.modes.base.maxWinOneIn && report.modes.base.maxWinOneIn <= 1e7),
  bookSizeWithinBudget: !BOOKS || Object.entries(report.modes).every(([k, m]) => m.bytesPerBook <= BYTES_PER_BOOK[k]),
};
// facts the owner asked to see either way (not pass / fail)
report.notes = {
  tiltWithinDesignTarget0_03: all.every(m => Math.abs(m.tilt) <= 0.03),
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
report.fullBuild = !TRIAL || MERGE;
if (!TRIAL || WRITE_ALL || MERGE) {
  if (!MERGE) fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
  else console.log('merged build (--modes ' + modes.join(',') + ' --merge): report.json and the demo pack updated, index.json and the other modes untouched');
  fs.writeFileSync(path.join(ROOT, 'math', 'report.json'), JSON.stringify(report, null, 2));
  if (HAS_GAME) fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js — ids sampled from the published lookup tables, and the figures the rules page shows */\n(typeof window !== "undefined" ? window : globalThis).OYUN_PAKET=' +
    JSON.stringify({ modes: pack.modes, report: { targetRtp: +(TARGET_RTP * 100).toFixed(2), wincap: report.wincap, modes: Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { label: m.label, rtp: m.rtp, cost: m.cost, maxWin: m.maxWin, maxWinOneIn: m.maxWinOneIn, hitOneIn: m.hitOneIn, strata: m.strata.map(s => ({ key: s.key, pct: s.pct, meanWinX: s.meanWinX })), bonuses: Object.fromEntries(Object.entries(m.bonuses).map(([b, f]) => [b, { oneIn: f.oneIn, meanX: f.meanX }])) }])) } }) + ';\n');
} else fs.writeFileSync(path.join(ROOT, 'math', 'report.partial.json'), JSON.stringify(report, null, 2));
console.log('checks', report.checks);
console.log('notes', report.notes);
console.log('risk', report.riskClasses);
console.log(`total ${report.seconds}s`);
if (Object.values(report.checks).some(v => !v)) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
