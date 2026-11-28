#!/usr/bin/env node
/* Roll Model — quick natural (unweighted) measurements with engine.js, used to decide the open design numbers.
   node math/olc.js <mode> [rounds] [--T '<json merged into E.T>'] [--json]
   Spin modes are measured stratum by stratum and combined with the natural shares. Nothing here is published. */
'use strict';
const E = require('../engine.js');
const a = process.argv.slice(2), mode = a[0] || 'base', N = +(a[1] && !a[1].startsWith('--') ? a[1] : 200000);
const ti = a.indexOf('--T');
function merge(d, s) { for (const k in s) { if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && d[k] && typeof d[k] === 'object') merge(d[k], s[k]); else d[k] = s[k]; } }
if (ti >= 0) { merge(E.T, JSON.parse(a[ti + 1])); E._reset(); }
const cost = E.MODES[mode].cost, S = E.strataFor(mode), shares = E.strataShares(mode);
const MULTS = E.T.mults;
const out = { mode, cost, strata: [] };
let rtp = 0, hit = 0, var2 = 0; const samples = [];
const t0 = Date.now();
S.forEach((s, k) => {
  const n = s.key === 'none' || s.key === 'buy' ? N : Math.max(2000, Math.round(N / (mode === 'mystery' ? 3 : 25)));
  let sum = 0, sum2 = 0, hits = 0, cap = 0, p5k = 0, big100 = 0, multShare = 0, big100pay = 0;
  let spins = 0, stuckSum = 0, stepSum = 0, winSpins = 0, nugSpins = 0;
  const sizeSeen = new Float64Array(13), endSize = new Float64Array(13), pays = [];
  let openSum = 0, fsSum = 0, fsSpins = 0, retr = 0, roll = [0, 0, 0];
  const openSize = new Float64Array(13), openPay = new Float64Array(13);
  for (let i = 0; i < n; i++) {
    const b = E.playRound(mode, s.from + i), x = b.payoutMultiplier;
    sum += x; sum2 += x * x; if (x > 0) hits++; if (x >= E.WINCAP) cap++; if (x >= 500000) p5k++;
    pays.push(x);
    let top = 1, raw = 0, inFs = false, sp = 0;
    for (const e of b.events) {
      if (e.type === 'reveal') { spins++; if (e.size > top) top = e.size; }
      else if (e.type === 'win') { stuckSum += e.stuck; stepSum++; if (e.size > top) top = e.size; if (e.nuggets.length) nugSpins++; }
      else if (e.type === 'spinEnd') { winSpins++; raw += e.pays; if (!inFs) { openSum += e.win; const z = MULTS.indexOf(e.mult) + 1; openSize[z]++; openPay[z] += e.win; } }
      else if (e.type === 'fsTrigger') inFs = true;
      else if (e.type === 'fsSpin') sp++;
      else if (e.type === 'retrigger') retr++;
      else if (e.type === 'fsEnd') { fsSum += e.win; endSize[e.size]++; }
      else if (e.type === 'steamroll') roll[['L1', 'L2', 'L3'].indexOf(e.sym)]++;
    }
    fsSpins += sp;
    sizeSeen[top]++;
    if (x >= 10000) { big100++; big100pay += x; multShare += x - Math.min(x, raw); }
  }
  samples.push(Float64Array.from(pays));
  pays.sort((p, q) => p - q);
  const q = p => pays[Math.min(n - 1, Math.floor(p * n))] / 100;
  const mean = sum / n / 100, sd = Math.sqrt(sum2 / n / 10000 - mean * mean);
  const seen = t => { let c = 0; for (let z = t; z <= 12; z++) c += sizeSeen[z]; return c / n; };
  const o = {
    key: s.key, share: shares[k], n, meanX: +mean.toFixed(3), se: +(sd / Math.sqrt(n)).toFixed(3), sd: +sd.toFixed(2), hit: +(hits / n).toFixed(4),
    q10: q(.1), q25: q(.25), med: q(.5), q75: q(.75), q90: q(.9), q99: q(.99), max: pays[n - 1] / 100,
    pCap: +(cap / n).toExponential(2), p100x: +(big100 / n).toExponential(2), multShareOfBig: big100pay ? +(multShare / big100pay).toFixed(4) : null,
    seenX20: +seen(7).toExponential(2), seenX100: +seen(10).toExponential(2), seenX250: +seen(11).toExponential(2), seenX500: +seen(12).toExponential(2),
    stuckPerSpin: +(stuckSum / spins).toFixed(2), stepsPerWinSpin: +(stepSum / Math.max(1, winSpins)).toFixed(3), spinHit: +(winSpins / spins).toFixed(4),
  };
  if (s.key !== 'none' && mode !== 'roll') { o.openX = +(openSum / n / 100).toFixed(3); o.fsX = +(fsSum / n / 100).toFixed(2); o.fsSpins = +(fsSpins / n).toFixed(2); o.retrig = +(retr / n).toFixed(3); o.endSize = Array.from(endSize).slice(1).map(v => +(v / n).toFixed(3)); if (roll[0]) o.roller = roll.map(v => +(v / n).toFixed(3)); }
  if (s.key === 'none' || mode === 'roll') { o.sizeShare = Array.from(openSize).slice(1).map(v => +(v / Math.max(1, winSpins)).toFixed(5)); o.payBySize = Array.from(openPay).slice(1).map(v => +(v / n / 100).toFixed(4)); }
  out.strata.push(o);
  rtp += shares[k] * mean; hit += shares[k] * hits / n; var2 += shares[k] * shares[k] * sd * sd / n;
});
out.rtp = +(rtp / cost * 100).toFixed(3); out.rtpSe = +(Math.sqrt(var2) / cost * 100).toFixed(3); out.hit = +hit.toFixed(4); out.seconds = +((Date.now() - t0) / 1000).toFixed(1);
if (a.includes('--sess') && E.isSpin(mode)) {
  // sessions drawn from the natural samples (strata by their shares): 1,000 spins, balances in bets
  let sd = 12345; const rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cum = []; let c = 0; for (const x of shares) { c += x; cum.push(c); }
  // --norm: the bonus strata are scaled so the total is 96.69% (a stand-in for re-tuned bonuses when comparing base variants)
  let f = 1; if (a.includes('--norm')) { const m0 = shares[0] * out.strata[0].meanX; let mb = 0; for (let k = 1; k < shares.length; k++) mb += shares[k] * out.strata[k].meanX; f = (0.9669 * cost - m0) / mb; console.log('  bonus scale', f.toFixed(3)); }
  const draw = () => { const u = rnd(); let k = 0; while (k < cum.length - 1 && u >= cum[k]) k++; const A = samples[k]; return A[Math.floor(rnd() * A.length)] / 100 * (k ? f : 1); };
  const NS = 6000, res = {};
  for (const bank of [100, 200]) {
    const at = [100, 300, 500, 1000].map(() => []); let bust = 0, life = [];
    for (let k = 0; k < NS; k++) { let bal = bank, n = 0, m = 0; for (let s = 1; s <= 1000; s++) { if (bal >= cost) { bal += draw() - cost; n++; } if (s === [100, 300, 500, 1000][m]) { at[m].push(bal); m++; } } if (bal < cost) bust++; life.push(n); }
    const med = v => v.sort((x, y) => x - y)[v.length >> 1];
    res['bank' + bank] = { med100: +med(at[0]).toFixed(1), med300: +med(at[1]).toFixed(1), med500: +med(at[2]).toFixed(1), med1000: +med(at[3]).toFixed(1), bust: +(bust / NS).toFixed(3), medSpins: med(life) };
  }
  out.sess = res; console.log('  sessions', JSON.stringify(res));
}
if (a.includes('--json')) console.log(JSON.stringify(out));
else {
  console.log(`${mode} cost ${cost}  natural RTP ${out.rtp}% (se ${out.rtpSe})  hit ${out.hit}  ${out.seconds}s`);
  for (const o of out.strata) {
    console.log(`  [${o.key}] share ${o.share.toExponential(3)} n ${o.n} mean ${o.meanX}x (se ${o.se}, sd ${o.sd}) contributes ${(o.share * o.meanX / cost * 100).toFixed(3)}%  hit ${o.hit}`);
    console.log(`     q10 ${o.q10} q25 ${o.q25} med ${o.med} q75 ${o.q75} q90 ${o.q90} q99 ${o.q99} max ${o.max}  pCap ${o.pCap} p>=100x ${o.p100x} multShare ${o.multShareOfBig}`);
    console.log(`     seen x20+ ${o.seenX20} x100+ ${o.seenX100} x250+ ${o.seenX250} x500 ${o.seenX500} | stuck/spin ${o.stuckPerSpin} steps/winSpin ${o.stepsPerWinSpin} spinHit ${o.spinHit}`);
    if (o.fsX != null) console.log(`     open ${o.openX}x fs ${o.fsX}x spins ${o.fsSpins} retrig ${o.retrig} endSize ${o.endSize.join(' ')}${o.roller ? ' roller ' + o.roller.join(' ') : ''}`);
    if (o.sizeShare) console.log(`     sizeShare ${o.sizeShare.join(' ')}\n     payBySize ${o.payBySize.join(' ')}`);
  }
}
