#!/usr/bin/env node
/* Math build for Pachinko Oyabun (AsteraBurst AB2; from the template kits/sablon-oyun, 1 Dec 2026).
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        zstd JSON-lines, one book per simulation, in id order
     publish/lookUpTable_<mode>_0.csv      id, weight (uint64), payoutMultiplier
   plus math/report.json (RTP, hit rate, max win, layers, risk figures, the local copy of the Studio checks),
   game/demo-pack.js (ids sampled from the lookup tables, for the preview client) and game/engine.js (byte copy).

   What it needs from engine.js:  MODES { id: { cost } }, WINCAP, playRound(mode, id) -> { id, payoutMultiplier, events },
   katmanlar(mode) -> [{ ad, taban, olasilik }]  (layered ids: every layer is sampled on its own, ids taban + 1 ... taban + n,
   and enters the table with its exact natural probability `olasilik`; a game without layers returns one layer with
   olasilik 1 and taban 0).
   RTP: an exponential tilt on log-payout inside each layer moves the weighted RTP onto the target while every layer keeps
   its share. Rounds that reach the max win are never tilted: they keep the natural frequency measured in their layer.
   Nothing is boosted and no round is invented: max win comes only from natural rounds.

   Settings: math/ayar.json (target RTP, band, simulations per layer, limits of the checks). Command line overrides:
     node math/run.js [--modes base,bonus] [--rtp 96.20] [--bant 96.15,96.30] [--sims-carpan 0.1] [--no-books]
   --modes builds only those modes and leaves index.json, report.json and the demo pack alone (a partial build is never published).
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

// what the report says about a book: feature rounds in it (kind, win), and how much of the ball wins came from
// multipliers (a ball's plain share is taban / top; everything above it is pocket x2/x30, Reach x5, x10, Kakuhen multiplier)
function info(book) {
  const kinds = [], wins = {}; let ballWin = 0, plain = 0, topUp = 0, maxKat = 1;
  for (const e of book.events) {
    const balls = e.type === 'drop' ? e.balls : e.type === 'bonusBall' ? [e.ball] : [];
    for (const b of balls) { ballWin += b.deger; plain += b.taban / E.T.top; const k = b.cepKat * b.makaraKat * b.carpan; if (b.deger > 0 && k > maxKat) maxKat = k; }
    if (e.type === 'bonusEnd') { kinds.push(e.kind); wins[e.kind] = (wins[e.kind] || 0) + e.win; topUp += e.tamamlama; }
  }
  return { kinds, wins, ballWin, multWin: ballWin - Math.min(plain, ballWin), topUp, maxKat };
}
function bonusStats(inf, w) {
  const stats = {}; let W = 0;
  inf.forEach((x, i) => { W += w[i]; for (const k of new Set(x.kinds)) { const s = stats[k] || (stats[k] = { weight: 0, win: 0 }); s.weight += w[i]; s.win += w[i] * x.wins[k]; } });
  return Object.fromEntries(Object.entries(stats).map(([k, s]) => [k, { oneIn: +(W / s.weight).toFixed(2), meanWinX: +(s.win / s.weight / 100).toFixed(4) }]));
}
// weighted distribution of one feature's win (Jackpot floor, feature rounds that pay nothing)
function featureDist(inf, w, kind) {
  const a = []; inf.forEach((x, i) => { if (x.kinds.includes(kind)) a.push([x.wins[kind], w[i]]); });
  if (!a.length) return null;
  a.sort((p, q) => p[0] - q[0]); let s = 0; for (const [, x] of a) s += x;
  const q = f => { let c = 0; for (const [p, x] of a) { c += x; if (c >= f * s) return p / 100; } return a[a.length - 1][0] / 100; };
  let below = 0, zero = 0; for (const [p, x] of a) { if (p < AYAR.jackpotTaban) below += x; if (p === 0) zero += x; }
  return { rounds: a.length, minX: a[0][0] / 100, p10X: q(0.1), medianX: q(0.5), p90X: q(0.9), maxX: a[a.length - 1][0] / 100, below300xPct: +(100 * below / s).toFixed(4), zeroPct: +(100 * zero / s).toFixed(4) };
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
const index = { modes: [] }, pack = { modes: {} }, examples = {};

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
    let W = 0, WP = 0, Whit = 0, Wcost = 0, Wcap = 0, mx = 0, Wbig = 0, WbigWin = 0, WbigMult = 0, Wk10 = 0, W1000 = 0, minPay = Infinity; const Wl = layers.map(() => 0);
    for (let i = 0; i < ids.length; i++) {
      W += w[i]; WP += w[i] * pays[i]; Wl[lay[i]] += w[i]; if (pays[i] < minPay) minPay = pays[i];
      if (pays[i] > 0) Whit += w[i]; if (pays[i] >= cost * 100) Wcost += w[i]; if (isCap[i]) Wcap += w[i]; if (pays[i] > mx) mx = pays[i];
      if (pays[i] >= 100 * 100) { Wbig += w[i]; WbigWin += w[i] * inf[i].ballWin; WbigMult += w[i] * inf[i].multWin; if (inf[i].maxKat >= 10) Wk10 += w[i]; }
      if (pays[i] >= 1000 * 100) W1000 += w[i];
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
      winAtLeastCostOneIn: +(W / Wcost).toFixed(2), minPayX: minPay / 100,
      bonuses: bonusStats(inf, w),
      jackpot: featureDist(inf, w, 'jackpot'), feverDist: featureDist(inf, w, 'fever'), kakuhenDist: featureDist(inf, w, 'kakuhen'),
      bigWins: { atLeast100xOneIn: Wbig ? Math.round(W / Wbig) : null, atLeast1000xOneIn: W1000 ? Math.round(W / W1000) : null,
        multShareOfBallWin: WbigWin ? +(WbigMult / WbigWin).toFixed(4) : null, shareWithBallMultAtLeast10: Wbig ? +(Wk10 / Wbig).toFixed(4) : null },
      risk: risk(pays, w, cost), seconds: +((Date.now() - t0) / 1000).toFixed(1),
    };
    pack.modes[mode] = sampleIds(ids, w, AYAR.paket[mode] || AYAR.paket.varsayilan, 1234 + mode.length * 977);
    // named examples for the scene and the preview (first book of each kind, in id order)
    const ex = {}, put = (k, i) => { if (!(k in ex)) ex[k] = ids[i]; };
    for (let i = 0; i < ids.length; i++) {
      const x = inf[i], p = pays[i];
      if (p === 0) put('kayip', i); else if (!x.kinds.length && p < cost * 100) put('kucuk', i); else if (!x.kinds.length) put('kazanc', i);
      if (!x.kinds.length && x.maxKat >= 5) put('reach', i);
      for (const k of x.kinds) put(k, i);
      if (x.kinds.includes('jackpot') && x.topUp > 0) put('jackpotTamamlama', i);
      if (x.kinds[0] === 'fever' && x.kinds.includes('kakuhen')) put('feverKakuhen', i);
      if (p >= 1000 * 100 && p < E.WINCAP) put('ustu1000x', i);
      if (isCap[i]) put('maks', i);
    }
    examples[mode] = ex;
    const r = report.modes[mode];
    console.log(`${mode.padEnd(8)} rtp ${r.rtp}%  hit 1/${r.hitOneIn}  max ${r.maxWin}x (1 in ${r.maxWinOneIn})  natural ${r.naturalRtp}%  tilt ${lam.toFixed(3)}  books ${ids.length}  ` +
      layerRep.map(x => `${x.ad} 1/${x.oneIn} n=${x.sims} caps=${x.maxWinRounds}`).join(' · ') + `  ${r.seconds}s`);
  }

  // ---- the local copy of the Studio checks (limits in math/ayar.json) ----
  const all = Object.values(report.modes), rtps = all.map(m => m.rtp), R = AYAR.risk, base = report.modes[AYAR.tabanMod || 'base'];
  const jps = all.map(m => m.jackpot).filter(Boolean);
  report.checks = {
    baseStdInBand: !base || (base.risk.stdDevBet >= AYAR.tabanStd[0] && base.risk.stdDevBet <= AYAR.tabanStd[1]),
    featuresAlwaysPay: ['fever', 'kakuhen'].every(k => !report.modes[k] || report.modes[k].minPayX > 0),
    jackpotFloor: jps.length > 0 && jps.every(j => j.below300xPct === 0 && j.minX >= AYAR.jackpotTaban / 100),
    rtpInBrandBand: rtps.every(r => r >= BANT[0] && r <= BANT[1]),
    rtpInStakeBand: rtps.every(r => r >= AYAR.stakeBandi[0] && r <= AYAR.stakeBandi[1]),
    rtpSpreadBetweenModes: Math.max(...rtps) - Math.min(...rtps) <= AYAR.modFarki,
    baseHitRate: !base || base.hitOneIn <= AYAR.tabanIsabet,
    baseStdDev: !base || base.risk.stdDevBet >= R.tabanSapma,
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
    fs.mkdirSync(path.join(ROOT, 'game'), { recursive: true });
    const kisa = Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, maxWin: m.maxWin, hitOneIn: m.hitOneIn, bonuses: m.bonuses }]));
    fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js: ids sampled from the published lookup tables, named examples, and the figures the rules page shows */\nwindow.OYUN_PAKET=' +
      JSON.stringify({ modes: pack.modes, ornek: examples, report: { targetRtp: report.targetRtp, wincap: report.wincap, modes: kisa } }) + ';\n');
    const oyn = { olcu: 'std = sqrt(sum w*p^2 / sum w - mean^2), p = payoutMultiplier / 100 (x the base bet), lookUpTable_<mode>_0.csv', tabanMod: AYAR.tabanMod, bant: AYAR.tabanStd, modes: {} };
    for (const [k, m] of Object.entries(report.modes)) oyn.modes[k] = { cost: m.cost, std: m.risk.stdDevBet, stdPerCost: m.risk.stdDevPerCost };
    fs.writeFileSync(path.join(__dirname, 'oynaklik.json'), JSON.stringify(oyn, null, 2));
    fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
  } else console.log('partial build (--modes): index.json, report.json and the demo pack were left alone');
  if (failed.length) { console.log('FAILED: ' + failed.join(', ')); process.exitCode = 1; }
})().catch(e => { console.error(e); process.exitCode = 1; });
