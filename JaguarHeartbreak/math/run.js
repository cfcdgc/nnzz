#!/usr/bin/env node
/* Jaguar Heartbreak math build (AW29; from the template run.js + Underdog's max-win search, 2 Dec 2026).
   Simulates every bet mode with engine.js and writes the files Stake Engine asks for:
     publish/index.json
     publish/books_<mode>.jsonl.zst        zstd JSON-lines, one book per simulation, in id order
     publish/lookUpTable_<mode>_0.csv      id, weight (uint64), payoutMultiplier
   plus math/report.json (RTP, hit rate, std, max win, layers, Mystery outcomes and their floor, multiplier share of big
   wins, risk figures, the local copy of the Studio checks), game/demo-pack.js and game/engine.js (byte copy).

   Layered ids (engine.katmanlar): every layer is sampled on its own and enters the table with its EXACT natural
   probability. Inside a layer the rounds that reach the max win form their own group whose probability is the natural
   frequency measured over EVERY id looked at in that layer: the simulated ids plus, where math/ayar.json sims.arama
   asks for it, an extended search that keeps only max-win rounds. Max win comes only from natural rounds.
   RTP: one exponential tilt per mode on log-payout inside every group (the groups keep their exact shares).

     node math/run.js [--modes base,fifth [--merge]] [--rtp 96.22] [--sims-carpan 0.1] [--no-books]
   --modes builds only those modes and leaves index.json, report.json and the demo pack alone.
   --modes ... --merge (2 Dec, Mystery 2 columns): rebuilds only those modes and merges them into the existing full
   report.json (checks recomputed over every mode) and demo pack; the other modes' files and index.json stay untouched.
   Needs Node 22.15+ (built-in zstd). A full build is a heavy job: run it through <root>/orkestra/sira.js.            */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { once } = require('events');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const E = require(path.join(ROOT, 'engine.js'));
const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8'));

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ONLY = opt('--modes', null), MERGE = !!ONLY && args.includes('--merge'), BOOKS = !args.includes('--no-books'), KATSAYI = +opt('--sims-carpan', 1);
const TARGET = +opt('--rtp', AYAR.hedefRtp) / 100, BANT = AYAR.bant;
if (!(BANT[0] <= TARGET * 100 && TARGET * 100 <= BANT[1])) { console.error('run.js: the target RTP must lie inside the band'); process.exit(2); }
const modes = ONLY ? ONLY.split(',') : Object.keys(E.MODES);
for (const m of modes) if (!E.MODES[m]) { console.error('run.js: unknown mode ' + m); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const simsOf = (mode, layer) => Math.max(200, Math.round(KATSAYI * (((AYAR.sims.mod || {})[mode] || {})[layer] || (AYAR.sims.katman || {})[layer] || AYAR.sims.varsayilan)));
const searchOf = (mode, layer) => Math.round(KATSAYI * (((AYAR.sims.arama || {})[mode] || {})[layer] || 0));
const CAP_KEEP = AYAR.sims.capTut || 25;

function sampleIds(ids, w, n, seed) {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cum = new Float64Array(w.length); let s = 0;
  for (let i = 0; i < w.length; i++) { s += w[i]; cum[i] = s; }
  const out = [];
  for (let k = 0; k < n; k++) { const x = rnd() * s; let lo = 0, hi = w.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } out.push(ids[lo]); }
  return out;
}

// Exponential tilt on log-payout inside every group; share[g] = exact probability of group g. Returns the tilt and raw weights.
function optimise(pays, groups, share, cost) {
  const target = TARGET * cost * 100, n = pays.length, G = share.length;
  const f = new Float64Array(n); for (let i = 0; i < n; i++) f[i] = Math.log1p(pays[i] / 100 / cost);
  const cnt = new Float64Array(G); for (let i = 0; i < n; i++) cnt[groups[i]]++;
  for (let k = 0; k < G; k++) if (share[k] > 0 && !cnt[k]) throw new Error('no sampled rounds for group ' + k);
  const sums = lam => {
    const mx = new Float64Array(G).fill(-Infinity);
    for (let i = 0; i < n; i++) { const v = lam * f[i]; if (v > mx[groups[i]]) mx[groups[i]] = v; }
    const ws = new Float64Array(G), wp = new Float64Array(G);
    for (let i = 0; i < n; i++) { const g = groups[i], w = Math.exp(lam * f[i] - mx[g]); ws[g] += w; wp[g] += w * pays[i]; }
    return { mx, ws, wp };
  };
  const meanFor = lam => { const { ws, wp } = sums(lam); let m = 0; for (let k = 0; k < G; k++) if (ws[k] > 0) m += share[k] * wp[k] / ws[k]; return m; };
  let lo = -4, hi = 4;
  if (meanFor(lo) > target || meanFor(hi) < target) throw new Error('RTP target is outside the range the sampled rounds can reach (' + target + ')');
  for (let it = 0; it < 80; it++) { const m = (lo + hi) / 2; if (meanFor(m) < target) lo = m; else hi = m; }
  const lam = (lo + hi) / 2, { mx, ws } = sums(lam), raw = new Float64Array(n);
  for (let i = 0; i < n; i++) { const g = groups[i]; raw[i] = share[g] * Math.exp(lam * f[i] - mx[g]) / ws[g]; }
  return { lam, raw };
}
function toInts(raw) { let min = Infinity; for (const x of raw) if (x > 0 && x < min) min = x; const scale = Math.max(1e5 / min, 1); return Array.from(raw, x => Math.max(1, Math.round(x * scale))); }

// what the report needs from a book: bonus kind, bonus win, spins, raw way win (before the disk), paid way win, top disk
function info(book) {
  const ev = book.events, t = ev.find(e => e.type === 'fsTrigger'), end = ev.find(e => e.type === 'fsEnd');
  let raw = 0, paid = 0, maxMult = 1, floorAdd = 0;
  for (const e of ev) {
    if (e.type === 'win') { raw += e.base / 10; paid += e.spinWin; if (e.mult > maxMult) maxMult = e.mult; }
    if (e.type === 'nightFloor') floorAdd += e.add;
  }
  return { kind: t ? t.kind : 'none', win: end ? end.win : 0, spins: end ? end.spins : 0, raw, paid, maxMult, floorAdd };
}
function bonusStats(inf, w) {
  const stats = {}; let W = 0;
  inf.forEach((x, i) => { W += w[i]; if (x.kind === 'none') return; const s = stats[x.kind] || (stats[x.kind] = { weight: 0, win: 0, spins: 0 }); s.weight += w[i]; s.win += w[i] * x.win; s.spins += w[i] * x.spins; });
  return Object.fromEntries(Object.entries(stats).map(([k, s]) => [k, { oneIn: +(W / s.weight).toFixed(2), meanWinX: +(s.win / s.weight / 100).toFixed(4), meanSpins: +(s.spins / s.weight).toFixed(4) }]));
}
// weighted payout distribution of a subset (x bet): share, mean, min, p10, median, p90, share below a price
function dist(idx, pays, w, W, price) {
  const a = idx.map(i => [pays[i] / 100, w[i]]).sort((x, y) => x[0] - y[0]);
  let s = 0, m = 0, below = 0; for (const [p, x] of a) { s += x; m += p * x; if (p < price) below += x; }
  const q = f => { let c = 0; for (const [p, x] of a) { c += x; if (c >= f * s) return p; } return a[a.length - 1][0]; };
  return { pct: +(s / W * 100).toFixed(4), meanX: +(m / s).toFixed(2), minX: a[0][0], p10X: q(0.1), medianX: q(0.5), p90X: q(0.9), belowPricePct: +(below / s * 100).toFixed(4) };
}
// risk figures the Engine math checks look at (estimates: the official formulas are not published in full)
function risk(P, Wt, cost) {
  let W = 0; for (const w of Wt) W += w;
  let mean = 0; for (let i = 0; i < P.length; i++) mean += P[i] / 100 * Wt[i]; mean /= W;
  let v = 0; for (let i = 0; i < P.length; i++) { const d = P[i] / 100 - mean; v += d * d * Wt[i]; }
  const sd = Math.sqrt(v / W), tail = t => { let s = 0; for (let i = 0; i < P.length; i++) if (P[i] / 100 >= t) s += Wt[i]; return s / W; };
  let etl40 = 0; for (let i = 0; i < P.length; i++) if (P[i] / 100 / cost > 40) etl40 += P[i] / 100 / cost * Wt[i]; etl40 /= W;
  const order = Array.from(P.keys()).sort((a, b) => P[b] - P[a]); let left = W * 0.01, acc = 0;
  for (const i of order) { const w = Math.min(left, Wt[i]); acc += w * P[i] / 100; left -= w; if (left <= 0) break; }
  const cvar = acc / (W * 0.01);
  return { stdDevBet: +sd.toFixed(3), stdDevPerCost: +(sd / cost).toFixed(3), pAtLeast5000x: +tail(5000).toExponential(3), pAtLeast10000x: +tail(10000).toExponential(3),
    etlOver40xCost: +etl40.toFixed(4), cvar1pctBet: +cvar.toFixed(1), cvar1pctPerCost: +(cvar / cost).toFixed(2) };
}

const report = { game: AYAR.oyun, studio: AYAR.studyo, builtAt: new Date().toISOString(), targetRtp: +(TARGET * 100).toFixed(4), rtpBand: BANT, wincap: E.WINCAP / 100, simsScale: KATSAYI, modes: {} };
const index = { modes: [] }, pack = { modes: {} };

(async () => {
  for (const mode of modes) {
    const cost = E.MODES[mode].cost, layers = E.katmanlar(mode), t0 = Date.now(), bookFile = `books_${mode}.jsonl.zst`;
    let zs = null, outStream = null, buf = [], bytesRaw = 0;
    if (BOOKS) { zs = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: 12 } }); outStream = fs.createWriteStream(path.join(OUT, bookFile)); zs.pipe(outStream); }
    const flush = async () => { if (zs && buf.length) { const s = buf.join(''); bytesRaw += s.length; const ok = zs.write(s); buf = []; if (!ok) await once(zs, 'drain'); } };
    const add = (b, g) => { ids.push(b.id); pays.push(b.payoutMultiplier); grp.push(g); inf.push(info(b)); if (zs) buf.push(JSON.stringify(b) + '\n'); };
    const ids = [], pays = [], grp = [], inf = [], share = [], layerRep = [], layerOfGroup = [];
    if (Math.abs(layers.reduce((a, L) => a + L.olasilik, 0) - 1) > 1e-9) throw new Error(mode + ': the layer probabilities do not add up to 1');
    for (let k = 0; k < layers.length; k++) {
      const L = layers[k], n = simsOf(mode, L.ad), extra = searchOf(mode, L.ad), gNat = share.length, gCap = gNat + 1;
      if (k > 0 && L.taban < layers[k - 1].taban + simsOf(mode, layers[k - 1].ad) + searchOf(mode, layers[k - 1].ad)) throw new Error(mode + ': layer ' + L.ad + ' overlaps the previous one');
      let caps = 0, sum = 0;
      for (let i = 1; i <= n; i++) {
        const b = E.playRound(mode, L.taban + i), cap = b.payoutMultiplier >= E.WINCAP;
        if (cap) caps++; else sum += b.payoutMultiplier;
        add(b, cap ? gCap : gNat);
        if (buf.length >= 2000) await flush();
      }
      const capsSim = caps; let searched = n, kept = caps;
      if (extra && caps < CAP_KEEP) {
        for (let i = n + 1; i <= n + extra && kept < CAP_KEEP; i++) {
          const b = E.playRound(mode, L.taban + i); searched = i;
          if (b.payoutMultiplier >= E.WINCAP) { caps++; kept++; add(b, gCap); }
        }
      }
      await flush();
      const capP = caps / searched, capsInSims = capsSim;
      share.push(L.olasilik * (1 - capP), L.olasilik * capP); layerOfGroup.push(k, k);
      // natural mean of the layer: rounds below the cap at (1 - capP), the cap at capP
      const natMean = (n > capsInSims ? sum / (n - capsInSims) : 0) * (1 - capP) + E.WINCAP * capP;
      layerRep.push({ ad: L.ad, firstId: L.taban + 1, sims: n, searched, probability: +L.olasilik.toPrecision(10), oneIn: +(1 / L.olasilik).toFixed(2),
        naturalMeanX: +(natMean / 100).toFixed(4), maxWinRounds: caps, maxWinProbInLayer: +capP.toPrecision(6) });
    }
    if (zs) { zs.end(); await once(outStream, 'finish'); }
    // a cap group may be empty (no max-win round found): give its share back to the natural group of its layer
    for (let g = 0; g < share.length; g += 2) if (share[g + 1] > 0 && !grp.includes(g + 1)) { share[g] += share[g + 1]; share[g + 1] = 0; }

    const { lam, raw } = optimise(pays, grp, share, cost), w = toInts(raw), N = ids.length;
    let W = 0, WP = 0, Whit = 0, Wcap = 0, mx = 0, Wbig = 0, WbigRaw = 0, WbigPaid = 0, Wbig250 = 0, Wm500 = 0;
    const Wl = layers.map(() => 0), WPl = layers.map(() => 0);
    for (let i = 0; i < N; i++) {
      const x = inf[i], lk = layerOfGroup[grp[i]];
      W += w[i]; WP += w[i] * pays[i]; Wl[lk] += w[i]; WPl[lk] += w[i] * pays[i];
      if (pays[i] > 0) Whit += w[i]; if (pays[i] >= E.WINCAP) Wcap += w[i]; if (pays[i] > mx) mx = pays[i];
      if (pays[i] >= 100 * 100) { Wbig += w[i]; WbigRaw += w[i] * x.raw; WbigPaid += w[i] * x.paid; if (x.maxMult >= 250) Wbig250 += w[i]; }
      if (x.maxMult >= 500) Wm500 += w[i];
    }
    const lut = `lookUpTable_${mode}_0.csv`;
    fs.writeFileSync(path.join(OUT, lut), ids.map((id, i) => `${id},${w[i]},${pays[i]}`).join('\n') + '\n');
    index.modes.push({ name: mode, cost, events: bookFile, weights: lut });
    layerRep.forEach((r, k) => { r.tableShare = +(Wl[k] / W).toPrecision(10); r.tableMeanX = +(WPl[k] / Wl[k] / 100).toFixed(4); });
    // natural RTP (before the tilt): every group at its exact share, plain mean of its sampled rounds
    let nat = 0; { const gs = new Float64Array(share.length), gn = new Float64Array(share.length); for (let i = 0; i < N; i++) { gs[grp[i]] += pays[i]; gn[grp[i]]++; } for (let g = 0; g < share.length; g++) if (gn[g]) nat += share[g] * gs[g] / gn[g]; }
    const r = report.modes[mode] = {
      cost, label: E.MODES[mode].label, rtp: +(WP / W / 100 / cost * 100).toFixed(4),
      hitRate: +(Whit / W).toFixed(4), hitOneIn: +(W / Whit).toFixed(2),
      maxWin: mx / 100, maxWinOneIn: Wcap ? Math.round(W / Wcap) : null,
      tilt: +lam.toFixed(5), naturalRtp: +(nat / 100 / cost * 100).toFixed(3), books: N, layers: layerRep,
      bonuses: bonusStats(inf, w),
      // rounds paying 100x+: share of their paid way wins that came from the sun disk (1 - raw / paid), share that saw x250+
      bigWins: { atLeast100xOneIn: Wbig ? +(W / Wbig).toFixed(1) : null, multShareOfWin: WbigPaid ? +(1 - WbigRaw / WbigPaid).toFixed(4) : null, shareWithDiskAtLeast250: Wbig ? +(Wbig250 / Wbig).toFixed(4) : null },
      diskX500OneIn: Wm500 ? +(W / Wm500).toFixed(1) : null,
      winAtLeastOneIn: Object.fromEntries([20, 50, 100, 500, 1000, 5000].map(t => { let s = 0; for (let i = 0; i < N; i++) if (pays[i] >= t * 100) s += w[i]; return ['x' + t, s ? +(W / s).toFixed(1) : null]; })),
      risk: risk(pays, w, cost), bookBytesRaw: bytesRaw, seconds: +((Date.now() - t0) / 1000).toFixed(1),
    };
    // Mystery outcomes (and the hidden bonus wherever it can come up): weighted share and floor figures (kurallar.md §6)
    const byLayer = k => { const o = []; for (let i = 0; i < N; i++) if (layerOfGroup[grp[i]] === k) o.push(i); return o; };
    if (mode === 'mystery') r.outcomes = layers.map((L, k) => Object.assign({ kind: L.ad, bonusSymbols: L.k.v }, dist(byLayer(k), pays, w, W, E.MODES.mystery.cost)));
    const nk = layers.findIndex(L => L.ad === 'night');
    if (nk >= 0) r.hiddenBonusFloor = Object.assign({ layer: 'night', floorX: E.T.night.floor / 100, price: E.MODES.mystery.cost }, dist(byLayer(nk), pays, w, W, E.MODES.mystery.cost));
    pack.modes[mode] = sampleIds(ids, w, AYAR.paket[mode] || AYAR.paket.varsayilan, 1234 + mode.length * 977);
    console.log(`${mode.padEnd(8)} rtp ${r.rtp}%  hit 1/${r.hitOneIn}  sd ${r.risk.stdDevBet}  max ${r.maxWin}x (1 in ${r.maxWinOneIn})  natural ${r.naturalRtp}%  tilt ${lam.toFixed(4)}  books ${N}  ` +
      layerRep.map(x => `${x.ad} n=${x.sims}/${x.searched} caps=${x.maxWinRounds}`).join(' · ') + `  ${r.seconds}s`);
  }

  // ---- --merge: the rebuilt modes replace their entries in the full report; every other mode keeps its figures ----
  if (MERGE) {
    if (!BOOKS) throw new Error('--merge needs the books');
    const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'report.json'), 'utf8'));
    if (old.simsScale !== KATSAYI || old.targetRtp !== report.targetRtp) throw new Error('--merge: the existing report.json was built with another scale or target');
    const fresh = report.modes;
    for (const k of Object.keys(report)) delete report[k];
    Object.assign(report, old);
    for (const m of modes) { if (!report.modes[m]) throw new Error('--merge: ' + m + ' is not in report.json'); report.modes[m] = fresh[m]; }
    report.rebuilt = (old.rebuilt || []).concat([{ modes, at: new Date().toISOString(), why: 'Mystery 2 columns (kurallar.md §6)' }]);
  }
  // ---- the local copy of the Studio checks (limits in math/ayar.json) ----
  const all = Object.values(report.modes), rtps = all.map(m => m.rtp), R = AYAR.risk, base = report.modes[AYAR.tabanMod || 'base'];
  report.checks = {
    rtpInBrandBand: rtps.every(r => r >= BANT[0] && r <= BANT[1]),
    rtpInStakeBand: rtps.every(r => r >= AYAR.stakeBandi[0] && r <= AYAR.stakeBandi[1]),
    rtpSpreadBetweenModes: Math.max(...rtps) - Math.min(...rtps) <= AYAR.modFarki,
    baseHitRate: !base || base.hitOneIn <= AYAR.tabanIsabet,
    baseStdDev: !base || base.risk.stdDevBet >= R.tabanSapma,
    maxWinObtainable: all.every(m => m.maxWinOneIn !== null && m.maxWin === report.wincap),
    maxWinFrequency: all.every(m => m.maxWinOneIn !== null && m.maxWinOneIn <= AYAR.maksKazanc.enSeyrek),
    tiltSmall: all.every(m => Math.abs(m.tilt) <= AYAR.tiltSiniri),
    strikeAlwaysPays: !report.modes.strike || report.modes.strike.hitRate === 1,
    hiddenFloorNeverBelowPrice: all.every(m => !m.hiddenBonusFloor || (m.hiddenBonusFloor.belowPricePct === 0 && m.hiddenBonusFloor.minX >= m.hiddenBonusFloor.price)),
    hiddenFloorP10: all.every(m => !m.hiddenBonusFloor || m.hiddenBonusFloor.p10X >= 1.5 * m.hiddenBonusFloor.price),
    mysterySharesExact: !report.modes.mystery || report.modes.mystery.outcomes.every((o, i) => Math.abs(o.pct - E.MYSTERY.p[i] * 100) < 0.0005),
    pAtLeast5000x: all.every(m => m.risk.pAtLeast5000x <= R.p5000x),
    pAtLeast10000x: all.every(m => m.risk.pAtLeast10000x <= R.p10000x),
    etlOver40x: all.every(m => m.risk.etlOver40xCost <= R.etl40),
    cvarPerCost: all.every(m => m.risk.cvar1pctPerCost <= R.cvarMaliyet),
    maxCost: all.every(m => m.cost <= R.enCokMaliyet),
  };
  console.log('checks', report.checks);
  const failed = Object.entries(report.checks).filter(([, v]) => !v).map(([k]) => k);
  if (MERGE) {
    fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(report, null, 2));
    const PF = path.join(ROOT, 'game', 'demo-pack.js'), txt = fs.readFileSync(PF, 'utf8'), at = txt.indexOf('window.OYUN_PAKET=');
    const P = JSON.parse(txt.slice(at + 'window.OYUN_PAKET='.length).trim().replace(/;$/, ''));
    for (const m of modes) { const x = report.modes[m]; P.modes[m] = pack.modes[m]; P.report.modes[m] = { rtp: x.rtp, cost: x.cost, label: x.label, maxWin: x.maxWin, hitOneIn: x.hitOneIn, maxWinOneIn: x.maxWinOneIn, bonuses: x.bonuses, outcomes: x.outcomes }; }
    fs.writeFileSync(PF, txt.slice(0, at) + 'window.OYUN_PAKET=' + JSON.stringify(P) + ';\n');
    fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
    console.log('merged build (--modes ' + modes.join(',') + ' --merge): report.json and the demo pack updated, index.json and the other modes untouched');
  } else if (!ONLY) {
    fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
    fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(report, null, 2));
    fs.mkdirSync(path.join(ROOT, 'game'), { recursive: true });
    const kisa = Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, label: m.label, maxWin: m.maxWin, hitOneIn: m.hitOneIn, maxWinOneIn: m.maxWinOneIn, bonuses: m.bonuses, outcomes: m.outcomes }]));
    fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js: ids sampled from the published lookup tables, and the figures the rules page shows */\nwindow.OYUN_PAKET=' +
      JSON.stringify({ modes: pack.modes, report: { targetRtp: report.targetRtp, wincap: report.wincap, modes: kisa } }) + ';\n');
    fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
  } else console.log('partial build (--modes): index.json, report.json and the demo pack were left alone');
  if (failed.length) { console.log('FAILED: ' + failed.join(', ')); process.exitCode = 1; }
})().catch(e => { console.error(e); process.exitCode = 1; });
