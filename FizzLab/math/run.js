#!/usr/bin/env node
/* Fizz Lab math build — AsteraWorks
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        (zstd JSON-lines, one book per simulation)
     publish/lookUpTable_<mode>_0.csv      (id, weight, payoutMultiplier — uint64)
   plus report.json (RTP, hit rate, max win, max-win odds) and ../game/demo-pack.js
   (ids sampled from the lookup tables, so the browser plays the published distribution).

   Usage:  node math/run.js [--sims 100000] [--modes base,lab] [--no-books]
   Needs Node 22.15+ (built-in zstd).                                                      */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const E = require('../engine.js');
const { once } = require('events');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SIMS = +opt('--sims', 100000);
const ONLY = opt('--modes', null);
const BOOKS = !args.includes('--no-books');
const TARGET_RTP = 0.9615;             // Stake critical test: every mode 96.0%–96.7%
const CAP_ROUNDS = 6;                 // forced max-win rounds kept per mode
// extra probability given to the forced max-win rounds, by mode. Natural max wins (mostly Golden Orb
// ignitions) are already inside the simulated rounds; base is set near its natural ignition rate.
const CAP_ODDS = { base: 1 / 4.5e6, catalyst: 1 / 3e6, mystery: 1 / 1e6, storm: 1 / 1e6, lab: 1 / 1e6, super: 1 / 5e5 };
const PACK_SIZE = { base: 6000, catalyst: 6000, mystery: 3000, storm: 2500, lab: 2500, super: 2500 };
// Mystery Flask outcome shares are published exactly as designed: no bonus / Lab / Super / Hidden
const MYSTERY_GROUPS = ['none', 'lab', 'super', 'hidden'];
const ROOT = path.join(__dirname, '..');
const BUILD_ROOT = path.resolve(opt('--output', ROOT));
const OUT = path.join(BUILD_ROOT, 'publish');
fs.mkdirSync(OUT, { recursive: true });
const modes = ONLY ? ONLY.split(',') : Object.keys(E.MODES);

function sampleIds(ids, w, n, seed) {
  // weighted sampling with replacement (deterministic)
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cum = new Float64Array(w.length); let s = 0;
  for (let i = 0; i < w.length; i++) { s += Number(w[i]); cum[i] = s; }
  const out = [];
  for (let k = 0; k < n; k++) {
    const x = rnd() * s; let lo = 0, hi = w.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
    out.push(ids[lo]);
  }
  return out;
}

// exponential tilt on log-payout so the weighted RTP lands on target while keeping the shape.
// With groups/shares the tilt runs inside each group and every group keeps its exact share.
function optimise(pays, cost, capPay, capProb, groups, shares, target = TARGET_RTP * cost * 100) {
  const n = pays.length;
  const f = pays.map(p => Math.log1p(p / 100 / cost));
  const G = groups ? shares.length : 1, g = i => (groups ? groups[i] : 0), share = k => (groups ? shares[k] : 1);
  if (groups) for (let k = 0; k < G; k++) if (share(k) > 0 && !groups.includes(k)) throw new Error(`No sampled rounds for group ${k}; increase --sims`);
  const sums = lam => {
    let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, lam * f[i]);
    const ws = new Float64Array(G), wp = new Float64Array(G);
    for (let i = 0; i < n; i++) { const w = Math.exp(lam * f[i] - mx); ws[g(i)] += w; wp[g(i)] += w * pays[i]; }
    return { mx, ws, wp };
  };
  const meanFor = lam => {
    const { ws, wp } = sums(lam); let m = 0;
    for (let k = 0; k < G; k++) if (ws[k] > 0) m += share(k) * wp[k] / ws[k];
    return (1 - capProb) * m + capProb * capPay;
  };
  let lo = -4, hi = 4;
  if (meanFor(lo) > target || meanFor(hi) < target) throw new Error(`RTP target is outside the supported payout range (${target})`);
  for (let it = 0; it < 80; it++) { const m = (lo + hi) / 2; if (meanFor(m) < target) lo = m; else hi = m; }
  const lam = (lo + hi) / 2;
  const { mx, ws } = sums(lam);
  const raw = f.map((x, i) => share(g(i)) * Math.exp(lam * x - mx) / ws[g(i)]);
  return { lam, raw };
}

function bonusInfo(book) {
  const trigger = book.events.find(e => e.type === 'fsTrigger');
  const end = book.events.find(e => e.type === 'fsEnd');
  return { kind: trigger ? trigger.kind : 'none', stage: end ? end.stage : -1, win: end ? end.win : 0,
    upgraded: book.events.some(e => e.type === 'stageUp'), spins: book.events.filter(e => e.type === 'fsSpin').length };
}
// group shares for Mystery with the forced max-win rounds taken out of the group they belong to
function mystShares(capInfo, capProb) {
  return E.MYSTERY_ODDS.map((p, k) => (p - capProb * capInfo.filter(x => MYSTERY_GROUPS.indexOf(x.kind) === k).length / capInfo.length) / (1 - capProb));
}
function bonusStats(info, weights) {
  const stats = {};
  info.forEach((x, i) => {
    if (x.kind === 'none') return;
    const s = stats[x.kind] || (stats[x.kind] = { weight: 0, win: 0, upgraded: 0, spins: 0, stages: [0, 0, 0, 0, 0] });
    const w = weights[i]; s.weight += w; s.win += w * x.win; s.spins += w * x.spins;
    if (x.upgraded) s.upgraded += w;
    s.stages[x.stage] += w;
  });
  return Object.fromEntries(Object.entries(stats).map(([k, s]) => [k, {
    meanWinX: +(s.win / s.weight / 100).toFixed(4), upgradePct: +(100 * s.upgraded / s.weight).toFixed(4),
    meanSpins: +(s.spins / s.weight).toFixed(4), endStagePct: s.stages.map(w => +(100 * w / s.weight).toFixed(4)),
  }]));
}

function toInts(raw, capProb, capCount) {
  // scale so the smallest natural weight is still well above 1
  const minRaw = Math.min(...raw.filter(x => x > 0));
  const scale = Math.max(1e6 / minRaw, 1);
  const w = raw.map(x => Math.max(1, Math.round(x * scale)));
  const natSum = w.reduce((a, b) => a + b, 0);
  const capEach = Math.max(1, Math.round((capProb / (1 - capProb)) * natSum / capCount));
  return { w, capEach };
}

const report = { game: 'fizz_lab', studio: 'AsteraWorks', targetRtp: TARGET_RTP, wincap: E.WINCAP / 100, sims: SIMS,
  stages: { thresholds: E.STAGE_THRESHOLDS, extraSpins: E.STAGE_SPINS }, modes: {} };
const index = { modes: [] };
const pack = { modes: {} };

(async () => {
for (const mode of modes) {
  const cost = E.MODES[mode].cost;
  const t0 = Date.now();
  const bookFile = `books_${mode}.jsonl.zst`;
  let zs = null, outStream = null;
  if (BOOKS) {
    zs = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: 12 } });
    outStream = fs.createWriteStream(path.join(OUT, bookFile));
    zs.pipe(outStream);
  }
  const ids = [], pays = [], fsKinds = {}, groups = [], gold = [], info = [], capInfo = [];
  let buf = [];
  const flush = async () => { if (zs && buf.length) { const ok = zs.write(buf.join('')); buf = []; if (!ok) await once(zs, 'drain'); } };
  const record = b => {
    ids.push(b.id); pays.push(b.payoutMultiplier);
    info.push(bonusInfo(b));
    const t = b.events.find(e => e.type === 'fsTrigger'); if (t) fsKinds[t.kind] = (fsKinds[t.kind] || 0) + 1;
    groups.push(MYSTERY_GROUPS.indexOf(t ? t.kind : 'none'));
    gold.push(b.events.some(e => e.type === 'goldIgnite') ? 2 : b.events.some(e => e.type === 'goldFizzle') ? 1 : 0);
    if (zs) buf.push(JSON.stringify(b) + '\n');
  };
  for (let id = 1; id <= SIMS; id++) {
    record(E.playRound(mode, id));
    if (buf.length >= 2000) await flush();
  }
  // forced max-win rounds
  const capIds = [];
  for (let id = E.FORCED_ID; capIds.length < CAP_ROUNDS && id < E.FORCED_ID + 5e6; id++) {
    const b = E.playRound(mode, id);
    if (b.payoutMultiplier >= E.WINCAP) { capIds.push(id); capInfo.push(bonusInfo(b)); if (zs) buf.push(JSON.stringify(b) + '\n'); }
  }
  await flush();
  if (zs) { zs.end(); await once(outStream, 'finish'); }

  // natural rounds that already hit the cap are counted inside the tilt
  const capProb = CAP_ODDS[mode];
  // Mystery keeps its designed outcome shares exactly (no bonus / Lab / Super / Hidden); one tilt for all
  const fit = mode === 'mystery' ? optimise(pays, cost, E.WINCAP, capProb, groups, mystShares(capInfo, capProb))
    : optimise(pays, cost, E.WINCAP, capProb);
  const { lam, raw } = fit;
  capIds.forEach(id => { const b = E.playRound(mode, id); gold.push(b.events.some(e => e.type === 'goldIgnite') ? 2 : 1 * b.events.some(e => e.type === 'goldFizzle')); });
  const { w, capEach } = toInts(raw, capProb, capIds.length);
  const allIds = ids.concat(capIds), allW = w.concat(capIds.map(() => capEach)), allP = pays.concat(capIds.map(() => E.WINCAP));

  // exact stats from the integer table
  let W = 0, WP = 0, Whit = 0, Wcap = 0, Wgold = 0, Wign = 0, mx = 0;
  for (let i = 0; i < allIds.length; i++) {
    W += allW[i]; WP += allW[i] * allP[i];
    if (gold[i]) Wgold += allW[i];
    if (gold[i] === 2) Wign += allW[i];
    if (allP[i] > 0) Whit += allW[i];
    if (allP[i] >= E.WINCAP) Wcap += allW[i];
    mx = Math.max(mx, allP[i]);
  }
  const csv = allIds.map((id, i) => `${id},${allW[i]},${allP[i]}`).join('\n') + '\n';
  const lut = `lookUpTable_${mode}_0.csv`;
  fs.writeFileSync(path.join(OUT, lut), csv);
  index.modes.push({ name: mode, cost, events: bookFile, weights: lut });

  const rtp = WP / W / 100 / cost;
  report.modes[mode] = {
    cost, label: E.MODES[mode].label,
    rtp: +(rtp * 100).toFixed(3),
    hitRate: +(Whit / W).toFixed(4), hitOneIn: +(W / Whit).toFixed(2),
    maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(W / Wcap) : null,
    tilt: +lam.toFixed(4), sims: SIMS, maxWinRounds: capIds.length,
    sampledRounds: ids.length,
    naturalRtp: +(pays.reduce((a, b) => a + b, 0) / pays.length / 100 / cost * 100).toFixed(2),
    freeSpins: fsKinds, seconds: +((Date.now() - t0) / 1000).toFixed(1),
    // published odds that a round shows a Golden Orb at all, and that one ignites (max win)
    goldenOrb: { seenOneIn: Wgold ? Math.round(W / Wgold) : null, igniteOneIn: Wign ? Math.round(W / Wign) : null },
    bonuses: bonusStats(info.concat(capInfo), allW),
  };
  if (mode === 'mystery') {
    // published odds of each Mystery outcome after weighting
    const kindW = { none: 0, lab: 0, super: 0, hidden: 0 };
    info.concat(capInfo).forEach((x, i) => kindW[x.kind] += allW[i]);
    const tot = Object.values(kindW).reduce((a, b) => a + b, 0);
    report.modes[mode].outcomes = Object.fromEntries(Object.entries(kindW).map(([k, v]) => [k, +(v / tot * 100).toFixed(1)]));
    report.modes[mode].hiddenToSuperMeanRatio = +(report.modes[mode].bonuses.hidden.meanWinX / report.modes[mode].bonuses.super.meanWinX).toFixed(4);
  }
  pack.modes[mode] = sampleIds(allIds, allW, PACK_SIZE[mode] || 3000, 1234 + mode.length * 977);
  console.log(`${mode.padEnd(8)} rtp ${report.modes[mode].rtp}%  hit 1/${report.modes[mode].hitOneIn}  max ${mx / 100}x (1 in ${report.modes[mode].maxWinOneIn})  natural ${report.modes[mode].naturalRtp}%  tilt ${lam.toFixed(3)}  ${report.modes[mode].seconds}s`);
}

// checks Stake reviewers look at (RTP band is a critical test: submission is blocked outside it)
const rtps = Object.values(report.modes).map(m => m.rtp);
report.checks = {
  rtpRange_96_0_96_7: rtps.every(r => r >= 96 && r <= 96.7),
  rtpSpreadUnder0_5: Math.max(...rtps) - Math.min(...rtps) <= 0.5,
  baseHitAtLeast1in20: !report.modes.base || report.modes.base.hitOneIn <= 20,
  maxWinObtainable: Object.values(report.modes).every(m => m.maxWinRounds > 0),
  maxWinAtLeast1in10M: Object.values(report.modes).every(m => m.maxWinOneIn && m.maxWinOneIn <= 1e7),
  // Lab and Super mostly end without an upgrade; Hidden Lab is meant to climb to the top stage
  stagesMostlyNotCleared: Object.values(report.modes).every(m => Object.entries(m.bonuses).every(([k, b]) => k === 'hidden' || b.upgradePct < 50)),
  hiddenMostlyReachesTop: !report.modes.mystery || report.modes.mystery.bonuses.hidden.endStagePct[4] >= 50,
  hiddenPaysWellAboveSuper: !report.modes.mystery || report.modes.mystery.hiddenToSuperMeanRatio >= 2.5,
  simsPerMode: SIMS,
};
if (!ONLY) fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
fs.mkdirSync(path.join(BUILD_ROOT, 'math'), { recursive: true });
fs.writeFileSync(path.join(BUILD_ROOT, 'math', 'report.json'), JSON.stringify(report, null, 2));
const packOut = path.join(BUILD_ROOT, 'game', 'demo-pack.js');
fs.mkdirSync(path.dirname(packOut), { recursive: true });
fs.writeFileSync(packOut, '/* generated by math/run.js — ids sampled from the published lookup tables */\nwindow.FIZZ_PACK=' +
  JSON.stringify({ modes: pack.modes, report: { targetRtp: TARGET_RTP, wincap: report.wincap, modes: Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, maxWin: m.maxWin, hitOneIn: m.hitOneIn, outcomes: m.outcomes }])) } }) + ';\n');
console.log('checks', report.checks);
if (Object.entries(report.checks).some(([k, v]) => k !== 'simsPerMode' && !v)) process.exitCode = 1;
})();
