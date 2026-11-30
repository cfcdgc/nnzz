#!/usr/bin/env node
/* Quick natural measurements straight from engine.js (no weights, no tilt): used while tuning, before the full build.
   node math/olc.js spin [N]      opening spins without a bonus: line RTP, loupe share, hit rate, big wins
   node math/olc.js bonus [N]     the three bonuses (bought / Mystery strata): mean, quantiles, max-win rate
   node math/olc.js offer [N]     Final Offer
   node math/olc.js all [N]       everything + the natural RTP of every mode at the current prices
   Options after N: key=value pairs that overwrite engine tuning, e.g. lensReels=5  fs.iou.spins=10  valueW.base=[...]   */
'use strict';
const E = require('../engine.js');
const [what = 'all', N0 = '200000', ...sets] = process.argv.slice(2);
const N = +N0;
for (const s of sets) {
  const [k, v] = s.split('='); const path = k.split('.'); let o = E.T;
  for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
  o[path[path.length - 1]] = JSON.parse(v);
}
E._reset();
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
const f = (x, d = 2) => +x.toFixed(d);

function spin(n) {
  // stratum "none" of the base game, natural
  let pay = 0, raw = 0, hit = 0, thr = 0, lensPay = 0, one = 0, seen250 = 0, paid250 = 0, sq = 0, EA = 0, Ew = 0, EA2 = 0, EAw = 0, Ew2 = 0, nl = 0;
  const ge = { 10: 0, 20: 0, 50: 0, 100: 0, 150: 0, 500: 0, 1000: 0 }, big = { n: 0, pay: 0, fromMult: 0 };
  for (let id = 1; id <= n; id++) {
    const b = E.playRound('base', id), x = b.payoutMultiplier / 100, r = b.events[0], w = b.events[1].type === 'win' ? b.events[1] : null;
    pay += x; sq += x * x; if (x > 0) hit++; if (x >= 1) one++;
    for (const t in ge) if (x >= +t) ge[t]++;
    if (r.value >= 250) seen250++;
    if (w) {
      raw += w.pays / 100; nl += w.lines.length;
      { let a = 0, l = 0; for (const x of w.lines) { if (x.mult > 1) l += x.pay / 100; else a += x.pay / 100; } EA += a; Ew += l; EA2 += a * a; EAw += a * l; Ew2 += l * l; }
      const through = w.lines.some(l => l.mult > 1);
      if (through) { thr++; lensPay += (w.win - w.pays) / 100; if (r.value >= 250) paid250++; }
      if (x >= 100) { big.n++; big.pay += x; big.fromMult += (w.win - w.pays) / 100; }
    }
  }
  return { rounds: n, payX: f(pay / n, 4), rawLineX: f(raw / n, 4), fromLoupeX: f(lensPay / n, 4), hitRate: f(hit / n, 4), winThroughLoupe: f(thr / n, 4), win1xOneIn: f(n / one, 1),
    sd: f(Math.sqrt(sq / n - (pay / n) ** 2), 2), linesPerHit: f(nl / hit, 2), moments: { EA: EA / n, Ew: Ew / n, EA2: EA2 / n, EAw: EAw / n, Ew2: Ew2 / n }, x250SeenOneIn: f(n / seen250, 0), x250PaidOneIn: paid250 ? f(n / paid250, 0) : null,
    oneIn: Object.fromEntries(Object.entries(ge).map(([t, c]) => ['ge' + t, c ? f(n / c, 0) : null])), bigWinsShareFromMult: big.pay ? f(big.fromMult / big.pay, 4) : null };
}
function bonus(mode, from, n) {
  const xs = []; let sum = 0, sq = 0, cap = 0, spins = 0, thr = 0, unpaid = 0, zeroT = 0;
  for (let id = from; id < from + n; id++) {
    const b = E.playRound(mode, id), x = b.payoutMultiplier / 100;
    xs.push(x); sum += x; sq += x * x; if (b.payoutMultiplier >= E.WINCAP) cap++;
    let t = 0;
    for (const e of b.events) { if (e.type === 'fsSpin') spins++; if (e.type === 'ledger' && e.paid) t++; if (e.type === 'fsEnd' && e.unpaid) unpaid += e.unpaid; }
    thr += t; if (!t) zeroT++;
  }
  xs.sort((a, b) => a - b);
  const m = sum / n;
  return { rounds: n, meanX: f(m), sd: f(Math.sqrt(sq / n - m * m), 1), cv: f(Math.sqrt(sq / n - m * m) / m), min: xs[0], q05: q(xs, .05), q10: q(xs, .1), q25: q(xs, .25), median: q(xs, .5), q75: q(xs, .75), q90: q(xs, .9), q99: q(xs, .99), max: xs[n - 1],
    pBelow10x: f(xs.filter(x => x < 10).length / n, 4), pBelow20x: f(xs.filter(x => x < 20).length / n, 4), pAtLeast1000x: f(xs.filter(x => x >= 1000).length / n, 5), pMaxWin: f(cap / n, 6), spinsPerBonus: f(spins / n, 2),
    iouPaidPerBonus: f(thr / n, 2), iouNeverPaid: f(zeroT / n, 4), iouUnpaidMean: f(unpaid / n, 1) };
}
const out = {};
if (what === 'spin' || what === 'all') out.spin = spin(N);
if (what === 'bonus' || what === 'all') {
  const n = Math.max(2000, Math.round(N / 10));
  out.iou = bonus('iou', 1, n); out.tag = bonus('tag', 1, n); out.paid = bonus('mystery', 20000000, n);
  delete out.tag.iouPaidPerBonus; delete out.tag.iouNeverPaid; delete out.tag.iouUnpaidMean; delete out.paid.iouPaidPerBonus; delete out.paid.iouNeverPaid; delete out.paid.iouUnpaidMean;
}
if (what === 'offer' || what === 'all') {
  const n = Math.max(2000, Math.round(N / 4)); const o = bonus('offer', 1, n);
  let zero = 0; for (let id = 1; id <= n; id++) if (!E.playRound('offer', id).payoutMultiplier) zero++;
  out.offer = { rounds: n, meanX: o.meanX, sd: o.sd, min: o.min, q10: o.q10, median: o.median, q90: o.q90, q99: o.q99, max: o.max, pZero: f(zero / n, 5), pMaxWin: o.pMaxWin };
}
if (what === 'all') {
  // natural RTP of every mode at the current prices (strata weighted with their natural shares)
  const mean = (mode, from, n) => { let s = 0; for (let id = from; id < from + n; id++) s += E.playRound(mode, id).payoutMultiplier; return s / n / 100; };
  const n2 = Math.max(2000, Math.round(N / 10)), rtp = {};
  for (const mode of ['base', 'ante']) {
    const sh = E.strataShares(mode), S = E.strataFor(mode); let m = 0; const parts = {};
    S.forEach((s, k) => { const x = mean(mode, s.from, k === 0 ? N : n2); parts[s.key] = { oneIn: f(1 / sh[k], 1), meanX: f(x, 2), rtpPct: f(sh[k] * x * 100 / E.MODES[mode].cost, 2) }; m += sh[k] * x; });
    rtp[mode] = { rtpPct: f(m / E.MODES[mode].cost * 100, 2), parts };
  }
  rtp.offer = { rtpPct: f(out.offer.meanX / E.MODES.offer.cost * 100, 2), fairPrice: f(out.offer.meanX / 0.9669, 1) };
  rtp.iou = { rtpPct: f(out.iou.meanX / E.MODES.iou.cost * 100, 2), fairPrice: f(out.iou.meanX / 0.9669, 1) };
  rtp.tag = { rtpPct: f(out.tag.meanX / E.MODES.tag.cost * 100, 2), fairPrice: f(out.tag.meanX / 0.9669, 1) };
  const mp = E.T.mystery.p, S = E.strataFor('mystery'); let mm = 0; S.forEach((s, k) => { mm += mp[k] * mean('mystery', s.from, n2); });
  rtp.mystery = { rtpPct: f(mm / E.MODES.mystery.cost * 100, 2), fairPrice: f(mm / 0.9669, 1) };
  out.naturalRtp = rtp;
}
console.log(JSON.stringify(out, null, 1));
