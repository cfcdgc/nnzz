#!/usr/bin/env node
/* Underdog math build — AsteraWorks (AW17)
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        (zstd JSON-lines, one book per simulation)
     publish/lookUpTable_<mode>_0.csv      (id, weight, payoutMultiplier — uint64)
   plus math/report.json (RTP, hit rate, max win, risk figures, multiplier share of big wins) and game/demo-pack.js.

   Stratified ids: id = stratum * 10,000,000 + n (engine.strata(mode)). Every stratum is simulated with its own number of
   rounds and gets EXACTLY its natural probability, so rare outcomes (4 and 5 BONUS, the Mystery outcomes) are sampled well.
   Max win is reached ONLY by natural rounds (same engine, same rules, no boosted rounds). Inside a stratum the rounds that
   hit the cap form their own group: its probability is the natural frequency measured over every id searched in that
   stratum (the simulated ids plus, where set, an extended search that keeps only max-win rounds).
   RTP: one small exponential tilt per mode on log-payout, inside every stratum (the strata keep their exact shares).

   Usage:  node math/run.js [--scale 1] [--modes base,dinner] [--no-books] [--dry]
     --scale 0.1   shrink every simulation and search (quick iteration)
     --dry         simulate and print, write nothing
   Partial builds (--modes) do not write index.json, report.json or demo-pack.js. Needs Node 22.15+ (built-in zstd).   */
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
const DRY = args.includes('--dry');
const BOOKS = !args.includes('--no-books') && !DRY;
const TARGET_RTP = 0.9622;            // AsteraWorks: 96.15%-96.30% in every mode
const CAP_KEEP = 20;                  // an extended search stops when the stratum has this many max-win rounds
// rounds simulated per stratum (s = stratum index) and, where the max win is rare, the extra ids searched for max-win rounds
const PLAN = {
  base:    [{ n: 500000 }, { n: 60000, search: 1500000 }, { n: 25000, search: 300000 }, { n: 15000 }],
  ante:    [{ n: 500000 }, { n: 60000, search: 1500000 }, { n: 25000, search: 300000 }, { n: 15000 }],
  bite:    [{ n: 200000 }],
  dinner:  [{ n: 100000, search: 1500000 }],
  frenzy:  [{ n: 100000 }],
  mystery: [{ n: 20000 }, { n: 30000, search: 300000 }, { n: 30000 }, { n: 40000 }],
};
const PACK_SIZE = { base: 6000, ante: 6000, bite: 2500, dinner: 2500, frenzy: 2500, mystery: 3000 };
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'publish');
if (!DRY) fs.mkdirSync(OUT, { recursive: true });
const modes = ONLY ? ONLY.split(',') : Object.keys(E.MODES);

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

// Exponential tilt on log-payout so the weighted RTP lands on target while keeping the shape.
// rounds[i] = { pay, g } where g = group index; share[g] = exact probability of the group; fixed[g] = true for max-win
// groups (no tilt inside: all their rounds pay the same). Returns the tilt and one probability per round.
function optimise(pays, groups, share, cost) {
  const target = TARGET_RTP * cost * 100, n = pays.length, G = share.length;
  const f = new Float64Array(n); for (let i = 0; i < n; i++) f[i] = Math.log1p(pays[i] / 100 / cost);
  const cnt = new Float64Array(G); for (let i = 0; i < n; i++) cnt[groups[i]]++;
  for (let k = 0; k < G; k++) if (share[k] > 0 && !cnt[k]) throw new Error('No sampled rounds for group ' + k + '; increase the simulation');
  const sums = lam => {
    const mx = new Float64Array(G).fill(-Infinity);
    for (let i = 0; i < n; i++) { const v = lam * f[i]; if (v > mx[groups[i]]) mx[groups[i]] = v; }
    const ws = new Float64Array(G), wp = new Float64Array(G);
    for (let i = 0; i < n; i++) { const g = groups[i], w = Math.exp(lam * f[i] - mx[g]); ws[g] += w; wp[g] += w * pays[i]; }
    return { mx, ws, wp };
  };
  const meanFor = lam => { const { ws, wp } = sums(lam); let m = 0; for (let k = 0; k < G; k++) if (ws[k] > 0) m += share[k] * wp[k] / ws[k]; return m; };
  let lo = -4, hi = 4;
  if (meanFor(lo) > target || meanFor(hi) < target) throw new Error('RTP target is outside the supported payout range (' + target + ')');
  for (let it = 0; it < 80; it++) { const m = (lo + hi) / 2; if (meanFor(m) < target) lo = m; else hi = m; }
  const lam = (lo + hi) / 2, { mx, ws } = sums(lam);
  const raw = new Float64Array(n);
  for (let i = 0; i < n; i++) { const g = groups[i]; raw[i] = share[g] * Math.exp(lam * f[i] - mx[g]) / ws[g]; }
  return { lam, raw };
}

// what the report needs from a book
function info(book) {
  const ev = book.events, t = ev.find(e => e.type === 'trigger') || ev.find(e => e.type === 'fsTrigger'), end = ev.find(e => e.type === 'fsEnd');
  let base = 0, win = 0, maxMult = 1, firstBones = 0, firstWin = 0, first250 = 0, seen = 0;
  for (const e of ev) {
    if (e.type === 'reveal') seen++;
    if (e.type === 'bones' && seen === 1) { firstBones = 1; if (e.grabs.some(g => g.v >= 250)) first250 = 1; }
    if (e.type === 'win') { base += e.base; win += e.spinWin; if (seen === 1) firstWin = 1; for (const p of e.parts) if (p.mult > maxMult) maxMult = p.mult; }
  }
  return { kind: t ? t.kind : 'none', fsWin: end ? end.win : 0, spins: end ? end.spins : 0, tagSum: end ? end.tags[0] + end.tags[1] + end.tags[2] : 0,
    base, win, maxMult, firstBones, firstWin, first250 };
}

// risk figures the Engine math checks look at (estimates: the official formulas are not published in full)
function risk(P, Wt, cost) {
  let W = 0; for (const w of Wt) W += w;
  let mean = 0; for (let i = 0; i < P.length; i++) mean += P[i] / 100 * Wt[i]; mean /= W;
  let v = 0; for (let i = 0; i < P.length; i++) { const d = P[i] / 100 - mean; v += d * d * Wt[i]; }
  const sd = Math.sqrt(v / W);
  const tail = t => { let s = 0; for (let i = 0; i < P.length; i++) if (P[i] / 100 >= t) s += Wt[i]; return s / W; };
  let etl40 = 0; for (let i = 0; i < P.length; i++) if (P[i] / 100 / cost > 40) etl40 += P[i] / 100 / cost * Wt[i]; etl40 /= W;
  const order = Array.from(P.keys()).sort((a, b) => P[b] - P[a]); let left = W * 0.01, acc = 0;
  for (const i of order) { const w = Math.min(left, Wt[i]); acc += w * P[i] / 100; left -= w; if (left <= 0) break; }
  const cvar = acc / (W * 0.01);
  return { stdDevBet: +sd.toFixed(3), stdDevPerCost: +(sd / cost).toFixed(3), pAtLeast5000x: +tail(5000).toExponential(3), pAtLeast10000x: +tail(10000).toExponential(3),
    pAtLeast100xCost: +tail(100 * cost).toExponential(3), etlOver40xCost: +etl40.toFixed(4), cvar1pctBet: +cvar.toFixed(1), cvar1pctPerCost: +(cvar / cost).toFixed(2) };
}

const report = { game: 'underdog', studio: 'AsteraWorks', builtAt: new Date().toISOString(), targetRtp: TARGET_RTP, wincap: E.WINCAP / 100, scale: SCALE, modes: {} };
const index = { modes: [] };
const pack = { modes: {} };

(async () => {
for (const mode of modes) {
  const cost = E.MODES[mode].cost, strata = E.strata(mode), plan = PLAN[mode];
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
  // rounds are simulated in id order (stratum by stratum), so the books and the CSV share one order
  const ids = [], pays = [], inf = [], grp = [], share = [], stInfo = [];
  for (const st of strata) {
    const n = Math.max(200, Math.round(plan[st.s].n * SCALE)), off = st.s * E.STRATUM;
    const gNat = share.length, gCap = gNat + 1;
    let caps = 0, sum = 0;
    for (let k = 1; k <= n; k++) {
      const b = E.playRound(mode, off + k), cap = b.payoutMultiplier >= E.WINCAP;
      if (cap) caps++; else sum += b.payoutMultiplier;
      ids.push(b.id); pays.push(b.payoutMultiplier); inf.push(info(b)); grp.push(cap ? gCap : gNat);
      if (zs) { buf.push(JSON.stringify(b) + '\n'); if (buf.length >= 2000) await flush(); }
    }
    // extended natural search: only rounds that reach the cap are kept
    let searched = n, kept = caps;
    if (plan[st.s].search && caps < CAP_KEEP) {
      const limit = n + Math.round(plan[st.s].search * SCALE);
      for (let k = n + 1; k <= limit && kept < CAP_KEEP; k++) {
        const b = E.playRound(mode, off + k); searched = k;
        if (b.payoutMultiplier >= E.WINCAP) {
          caps++; kept++;
          ids.push(b.id); pays.push(b.payoutMultiplier); inf.push(info(b)); grp.push(gCap);
          if (zs) buf.push(JSON.stringify(b) + '\n');
        }
      }
    }
    const capProb = caps / searched;          // natural max-win frequency over every id looked at in this stratum
    share.push(st.p * (1 - capProb), st.p * capProb);
    stInfo.push({ key: st.key, p: st.p, oneIn: +(1 / st.p).toFixed(2), sims: n, searched, maxWins: caps, maxWinsKept: kept, maxWinProbInStratum: capProb });
    await flush();
  }
  if (zs) { zs.end(); await once(outStream, 'finish'); }

  const N = ids.length;
  const { lam, raw } = optimise(pays, grp, share, cost);
  // integers: the smallest weight becomes about 100,000
  let minRaw = Infinity; for (let i = 0; i < N; i++) if (raw[i] > 0 && raw[i] < minRaw) minRaw = raw[i];
  const scale = 1e5 / minRaw, w = new Array(N);
  for (let i = 0; i < N; i++) w[i] = Math.max(1, Math.round(raw[i] * scale));

  let W = 0, WP = 0, Whit = 0, Wcap = 0, mx = 0, Wbig = 0, WbigWin = 0, WbigBase = 0, WbigTag50 = 0, Wbone = 0, WboneWin = 0, W250 = 0, Wmult250 = 0;
  const bon = {};
  for (let i = 0; i < N; i++) {
    const x = inf[i];
    W += w[i]; WP += w[i] * pays[i];
    if (pays[i] > 0) Whit += w[i];
    if (pays[i] >= E.WINCAP) Wcap += w[i];
    if (pays[i] > mx) mx = pays[i];
    if (pays[i] >= 100 * 100) { Wbig += w[i]; WbigWin += w[i] * x.win; WbigBase += w[i] * x.base; if (x.maxMult >= 50) WbigTag50 += w[i]; }
    if (x.firstBones) { Wbone += w[i]; if (x.firstWin) WboneWin += w[i]; }
    if (x.first250) W250 += w[i];
    if (x.maxMult >= 250) Wmult250 += w[i];
    if (x.kind !== 'none') { const s = bon[x.kind] || (bon[x.kind] = { w: 0, win: 0, spins: 0, tag: 0 }); s.w += w[i]; s.win += w[i] * x.fsWin; s.spins += w[i] * x.spins; s.tag += w[i] * x.tagSum; }
  }
  const lut = `lookUpTable_${mode}_0.csv`;
  if (!DRY) {
    const parts = []; for (let i = 0; i < N; i++) parts.push(ids[i] + ',' + w[i] + ',' + pays[i]);
    fs.writeFileSync(path.join(OUT, lut), parts.join('\n') + '\n');
  }
  index.modes.push({ name: mode, cost, events: bookFile, weights: lut });

  // natural RTP (before the tilt): every stratum at its exact share, max-win rounds at their measured frequency
  let nat = 0;
  { const gs = new Float64Array(share.length), gn = new Float64Array(share.length);
    for (let i = 0; i < N; i++) { gs[grp[i]] += pays[i]; gn[grp[i]]++; }
    for (let g = 0; g < share.length; g++) if (gn[g]) nat += share[g] * gs[g] / gn[g]; }
  const rtp = WP / W / 100 / cost;
  const r = report.modes[mode] = {
    cost, label: E.MODES[mode].label,
    rtp: +(rtp * 100).toFixed(4),
    hitRate: +(Whit / W).toFixed(4), hitOneIn: +(W / Whit).toFixed(2),
    maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(W / Wcap) : null,
    tilt: +lam.toFixed(5), naturalRtp: +(nat / 100 / cost * 100).toFixed(3), rounds: N,
    seconds: +((Date.now() - t0) / 1000).toFixed(1),
    strata: stInfo,
    bonuses: Object.fromEntries(Object.entries(bon).map(([k, s]) => [k, { oneIn: +(W / s.w).toFixed(2), meanWinX: +(s.win / s.w / 100).toFixed(4), meanSpins: +(s.spins / s.w).toFixed(4), meanEndTagSum: +(s.tag / s.w).toFixed(2) }])),
    // rounds of 100x bet or more: how much of their way wins came from the tags (1 - raw way pay / paid), and how many had a x50+ multiplier
    bigWins: { atLeast100xOneIn: Wbig ? +(W / Wbig).toFixed(1) : null, multShareOfWin: Wbig ? +(1 - WbigBase / WbigWin).toFixed(4) : null, shareWithMultAtLeast50: Wbig ? +(WbigTag50 / Wbig).toFixed(4) : null },
    // opening spin: how often a head got a bone, how often such a spin paid, how often a x250+ bone was seen; any win paid at x250 or more
    bones: { openingSpinWithBoneOneIn: Wbone ? +(W / Wbone).toFixed(2) : null, boneSpinsThatPaid: Wbone ? +(WboneWin / Wbone).toFixed(4) : null,
      bone250SeenOneIn: W250 ? Math.round(W / W250) : null, winAtMult250OneIn: Wmult250 ? Math.round(W / Wmult250) : null },
    // how often a round pays at least 20x / 50x / 100x / 500x the bet (the big-win tiers of the presentation)
    winAtLeastOneIn: Object.fromEntries([20, 50, 100, 500, 1000].map(t => { let s = 0; for (let i = 0; i < N; i++) if (pays[i] >= t * 100) s += w[i]; return ['x' + t, s ? +(W / s).toFixed(1) : null]; })),
    risk: risk(pays, w, cost),
  };
  if (mode === 'mystery') {
    r.outcomes = strata.map((st, k) => {
      let gw = 0, gp = 0; for (let i = 0; i < N; i++) if (Math.floor(ids[i] / E.STRATUM) === k) { gw += w[i]; gp += w[i] * pays[i]; }
      return { kind: st.key, pct: +(gw / W * 100).toFixed(4), meanWinX: +(gp / gw / 100).toFixed(2) };
    });
  }
  pack.modes[mode] = sampleIds(ids, w, PACK_SIZE[mode] || 3000, 1234 + mode.length * 977);
  console.log(`${mode.padEnd(8)} rtp ${r.rtp}%  hit 1/${r.hitOneIn}  max ${mx / 100}x (1 in ${r.maxWinOneIn})  natural ${r.naturalRtp}%  tilt ${lam.toFixed(4)}  P>=5000x ${(r.risk.pAtLeast5000x * 100).toFixed(4)}%  P>=10000x ${(r.risk.pAtLeast10000x * 100).toFixed(4)}%  ${N} rounds  ${r.seconds}s`);
}

const all = Object.values(report.modes), rtps = all.map(m => m.rtp);
report.checks = {
  rtpBand_96_15_96_30: rtps.every(r => r >= 96.15 && r <= 96.30),
  rtpSpreadAtMost0_15: Math.max(...rtps) - Math.min(...rtps) <= 0.15,
  baseHitAtLeast1in20: !report.modes.base || report.modes.base.hitOneIn <= 20,
  baseStdDevAtLeast0_6: !report.modes.base || report.modes.base.risk.stdDevBet >= 0.6,
  maxWinObtainable: all.every(m => m.maxWin === E.WINCAP / 100 && m.maxWinOneIn),
  maxWinAtLeast1in10M: all.every(m => m.maxWinOneIn && m.maxWinOneIn <= 1e7),
  tiltSmall: all.every(m => Math.abs(m.tilt) <= 0.05),
  biteAlwaysPays: !report.modes.bite || report.modes.bite.hitRate === 1,
  p5000xUnder1pct: all.every(m => m.risk.pAtLeast5000x <= 0.01),
  p10000xUnder0_2pct: all.every(m => m.risk.pAtLeast10000x <= 0.002),
  etlOver40xUnder0_8: all.every(m => m.risk.etlOver40xCost <= 0.8),
  cvarPerCostUnder700: all.every(m => m.risk.cvar1pctPerCost <= 700),
  maxCostUnder1000: all.every(m => m.cost <= 1000),
};
if (!ONLY && !DRY) {
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
  fs.writeFileSync(path.join(ROOT, 'math', 'report.json'), JSON.stringify(report, null, 2));
  fs.mkdirSync(path.join(ROOT, 'game'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js — ids sampled from the published lookup tables */\nwindow.UNDERDOG_PACK=' +
    JSON.stringify({ modes: pack.modes, report: { targetRtp: TARGET_RTP, wincap: report.wincap, modes: Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, maxWin: m.maxWin, hitOneIn: m.hitOneIn, maxWinOneIn: m.maxWinOneIn, outcomes: m.outcomes }])) } }) + ';\n');
  fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
}
console.log('checks', report.checks);
if (Object.values(report.checks).some(v => !v)) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
