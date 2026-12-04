#!/usr/bin/env node
/* Seance Scrawl math build. Every book is ENUMERATED (not simulated): engine.design(mode) lists every possible answer with
   its exact probability; each answer has a few narrative variants (same answer, equal share). This script writes
     publish/index.json
     publish/books_<mode>.jsonl.zst        zstd JSON-lines, one book per id, in id order
     publish/lookUpTable_<mode>_0.csv      id, weight (uint64 integer = probability x 1e15), payoutMultiplier
   plus math/report.json, math/oynaklik.json (lookup std per mode), game/demo-pack.js and game/engine.js (byte copy).
   No tilt and no boosting: the weights are the rules' own probabilities, so the RTP is exact by construction and the max win
   comes from natural answers only (a four-digit answer doubled by YES).
   node math/run.js [--no-books]    (heavy only by size; run it through <root>/orkestra/sira.js)                     */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { once } = require('events');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const E = require(path.join(ROOT, 'engine.js'));
const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8'));
const BOOKS = !process.argv.includes('--no-books');
fs.mkdirSync(OUT, { recursive: true });

function risk(pays, ws, cost) {
  let W = 0, m = 0; for (let i = 0; i < pays.length; i++) { W += ws[i]; m += ws[i] * pays[i]; } m /= W;
  let v = 0, t5 = 0, t10 = 0, etl = 0; for (let i = 0; i < pays.length; i++) { const x = pays[i]; v += ws[i] * (x - m) * (x - m); if (x >= 5000) t5 += ws[i]; if (x >= 10000) t10 += ws[i]; if (x / cost > 40) etl += ws[i] * x / cost; }
  const ord = pays.map((_, i) => i).sort((a, b) => pays[b] - pays[a]); let left = W * 0.01, acc = 0;
  for (const i of ord) { const w = Math.min(left, ws[i]); acc += w * pays[i]; left -= w; if (left <= 0) break; }
  const sd = Math.sqrt(v / W), cvar = acc / (W * 0.01);
  return { stdDevBet: +sd.toFixed(3), stdDevPerCost: +(sd / cost).toFixed(3), pAtLeast5000x: +(t5 / W).toExponential(3), pAtLeast10000x: +(t10 / W).toExponential(3), etlOver40xCost: +(etl / W).toFixed(4), cvar1pctBet: +cvar.toFixed(1), cvar1pctPerCost: +(cvar / cost).toFixed(2) };
}
function sampleIds(D, n, seed) {
  let a = seed >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cum = []; let s = 0; for (const b of D.books) { s += b.w * b.k; cum.push(s); }
  const out = []; for (let k = 0; k < n; k++) { const x = rnd() * s; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } const b = D.books[lo]; out.push(b.first + Math.floor(rnd() * b.k)); }
  return out;
}

const report = { game: AYAR.oyun, studio: AYAR.studyo, builtAt: new Date().toISOString(), targetRtp: E.TARGET_RTP * 100, rtpBand: AYAR.bant, wincap: E.CAP / 100, method: 'enumerated exact distribution (no simulation, no tilt)', modes: {} };
const index = { modes: [] }, pack = { modes: {}, ornekler: {} };
(async () => {
  for (const mode of Object.keys(E.MODES)) {
    const M = E.MODES[mode], cost = M.cost, D = E.design(mode), t0 = Date.now(), bookFile = `books_${mode}.jsonl.zst`, lut = `lookUpTable_${mode}_0.csv`;
    let zs = null, os = null, buf = [];
    if (BOOKS) { zs = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: 12 } }); os = fs.createWriteStream(path.join(OUT, bookFile)); zs.pipe(os); }
    const flush = async () => { if (zs && buf.length) { const ok = zs.write(buf.join('')); buf = []; if (!ok) await once(zs, 'drain'); } };
    const rows = [], pays = [], ws = [], ex = {}, layerW = {};
    let W = 0n, WP = 0n, Whit = 0n, Wcap = 0n, W02 = 0n, W1 = 0n, W100 = 0n, W1000 = 0n, mx = 0, near = 0n, rub = 0n;
    for (const b of D.books) {
      for (let v = 0; v < b.k; v++) {
        const id = b.first + v, book = E.playRound(mode, id), p = book.payoutMultiplier, w = BigInt(b.w);
        if (p !== E.payOf(b.a)) throw new Error(mode + ' ' + id + ': book payout differs from the answer');
        rows.push(`${id},${b.w},${p}`); pays.push(p / 100); ws.push(b.w);
        W += w; WP += w * BigInt(p); if (p > 0) Whit += w; if (p >= E.CAP) Wcap += w; if (p >= 20 * cost) W02 += w; if (p >= 100 * cost) W1 += w; if (p >= 10000) W100 += w; if (p >= 100000) W1000 += w; if (p > mx) mx = p;
        layerW[b.layer] = (layerW[b.layer] || 0n) + w;
        if (book.events.some(e => e.near)) near += w; if (book.events.some(e => e.to === 'no')) rub += w;
        const put = k => { if (ex[k] === undefined) ex[k] = id; };
        if (p === 0) put(book.events.some(e => e.to === 'no') ? 'rubbedOut' : 'silent'); else if (p < 100) put('whisper'); else if (p < 1000) put('small'); else if (p < 10000) put('twoDigit'); else if (p < 100000) put('x100'); else if (p < E.CAP) put('x1000'); else put('maxWin');
        if (book.events.some(e => e.to === 'yes')) put('yes'); if (book.events.some(e => e.to === 'seal')) put('seal');
        if (zs) { buf.push(JSON.stringify(book) + '\n'); if (buf.length >= 2000) await flush(); }
      }
    }
    await flush(); if (zs) { zs.end(); await once(os, 'finish'); }
    fs.writeFileSync(path.join(OUT, lut), rows.join('\n') + '\n');
    index.modes.push({ name: mode, cost, events: bookFile, weights: lut });
    const pct = x => Number(x * 100000000n / W) / 1000000, oneIn = x => (x ? Number((W * 200n + x) / (2n * x)) / 100 : null);   // rounded to 2 decimals (AI-REVIEW 266: no truncation)
    const rtp = Number(WP * 100000000n / (W * BigInt(cost * 100))) / 1000000;
    report.modes[mode] = {
      cost, label: M.label, rtp, books: rows.length, hitRate: pct(Whit) / 100, hitOneIn: oneIn(Whit),
      winAtLeast02xCostPct: pct(W02), winAtLeastCostPct: pct(W1), atLeast100xOneIn: oneIn(W100), atLeast1000xOneIn: oneIn(W1000),
      maxWin: mx / 100, maxWinOneIn: Wcap ? Number((W * 2n + Wcap) / (2n * Wcap)) : null,
      layers: Object.fromEntries(Object.entries(layerW).map(([k, v]) => [k, { pct: pct(v), want: +(D.p[k] * 100).toFixed(6) }])),
      drama: { nearMissPct: pct(near), rubbedOutPct: pct(rub) },
      risk: risk(pays, ws, cost), examples: ex, seconds: +((Date.now() - t0) / 1000).toFixed(1),
    };
    pack.modes[mode] = sampleIds(D, (AYAR.paket[mode] || AYAR.paket.varsayilan), 4321 + mode.length * 131);
    pack.ornekler[mode] = ex;
    const r = report.modes[mode];
    console.log(`${mode.padEnd(12)} rtp ${r.rtp}%  hit 1/${r.hitOneIn}  >=0.2x ${r.winAtLeast02xCostPct.toFixed(1)}%  >=cost ${r.winAtLeastCostPct.toFixed(1)}%  std ${r.risk.stdDevBet}  max ${r.maxWin}x (1 in ${r.maxWinOneIn})  books ${r.books}  ${r.seconds}s`);
  }
  const all = Object.values(report.modes), base = AYAR.tabanModlar.map(m => report.modes[m]), R = AYAR.risk;
  report.checks = {
    rtpInBrandBand: all.every(m => m.rtp >= AYAR.bant[0] && m.rtp <= AYAR.bant[1]),
    rtpInStakeBand: all.every(m => m.rtp >= AYAR.stakeBandi[0] && m.rtp <= AYAR.stakeBandi[1]),
    rtpSpreadBetweenModes: Math.max(...all.map(m => m.rtp)) - Math.min(...all.map(m => m.rtp)) <= AYAR.modFarki,
    spiritsEqualCost: base.every(m => m.cost === 1),
    baseStdInBand: base.every(m => m.risk.stdDevBet >= AYAR.tabanStd[0] && m.risk.stdDevBet <= AYAR.tabanStd[1]),
    baseWinAtLeast02x: base.every(m => m.winAtLeast02xCostPct / 100 >= AYAR.tabanIsabet02),
    baseWinAboveCost: base.every(m => m.winAtLeastCostPct / 100 >= AYAR.tabanBedelUstu),
    specialAlwaysWins: Object.entries(report.modes).filter(([k]) => E.MODES[k].ozel).every(([, m]) => m.hitRate === 1),
    maxWinObtainable: all.every(m => m.maxWin === AYAR.maksKazanc.deger && m.maxWinOneIn !== null),
    maxWinFrequency: all.every(m => m.maxWinOneIn <= AYAR.maksKazanc.enSeyrek),
    pAtLeast5000x: all.every(m => m.risk.pAtLeast5000x <= R.p5000x),
    pAtLeast10000x: all.every(m => m.risk.pAtLeast10000x <= R.p10000x),
    etlOver40x: all.every(m => m.risk.etlOver40xCost <= R.etl40),
    cvarPerCost: all.every(m => m.risk.cvar1pctPerCost <= R.cvarMaliyet),
    maxCost: all.every(m => m.cost <= R.enCokMaliyet),
  };
  let size = 0; for (const f of fs.readdirSync(OUT)) size += fs.statSync(path.join(OUT, f)).size;
  report.publishMB = +(size / 1048576).toFixed(2); report.checks.publishSize = report.publishMB <= AYAR.yayinTavanMB;
  console.log('checks', report.checks, 'publish', report.publishMB, 'MB');
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2));
  fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(__dirname, 'oynaklik.json'), JSON.stringify({ olcu: 'lookup std = sqrt(sum w*p^2 / sum w - mean^2), p = payoutMultiplier / 100 (x base bet)', tabanBandi: AYAR.tabanStd, modlar: Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { std: m.risk.stdDevBet, stdPerCost: m.risk.stdDevPerCost }])) }, null, 2));
  const kisa = Object.fromEntries(Object.entries(report.modes).map(([k, m]) => [k, { rtp: m.rtp, cost: m.cost, maxWin: m.maxWin, hitOneIn: m.hitOneIn, winAtLeastCostPct: m.winAtLeastCostPct, atLeast100xOneIn: m.atLeast100xOneIn, atLeast1000xOneIn: m.atLeast1000xOneIn, maxWinOneIn: m.maxWinOneIn, std: m.risk.stdDevBet, examples: m.examples }]));
  fs.writeFileSync(path.join(ROOT, 'game', 'demo-pack.js'), '/* generated by math/run.js: ids sampled from the published lookup tables, example ids per mode, and the figures the rules page shows */\nwindow.OYUN_PAKET=' + JSON.stringify({ modes: pack.modes, ornekler: pack.ornekler, report: { targetRtp: report.targetRtp, wincap: report.wincap, modes: kisa } }) + ';\n');
  fs.copyFileSync(path.join(ROOT, 'engine.js'), path.join(ROOT, 'game', 'engine.js'));
  const failed = Object.entries(report.checks).filter(([, v]) => !v).map(([k]) => k);
  if (failed.length) { console.log('FAILED: ' + failed.join(', ')); process.exitCode = 1; }
})().catch(e => { console.error(e); process.exitCode = 1; });
