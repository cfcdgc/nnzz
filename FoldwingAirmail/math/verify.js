#!/usr/bin/env node
/* Validates the actual compressed books and integer lookup weights, independently of the builder (Foldwing Airmail;
   skeleton from AsteraBurst/Moonskip/math/verify.js). A local copy of what Studio checks at upload, plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate
     every book replayed with independent code (function `replay`): letter order and count, every landing value taken from the
     wall, the Air Mail parcels, the running total and the cap, the layer (= the best letter of the round), Express Post never
     misses and always reaches the top rows · sampled books rebuilt by the engine
     node math/verify.js [--modes glider,express]
   Writes math/validation.json; prints "All checks passed." only on a full verification with no error.               */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const E = require(path.join(ROOT, 'engine.js'));
const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8'));
const args = process.argv.slice(2), only = args.includes('--modes') ? args[args.indexOf('--modes') + 1].split(',') : null;
const U64 = (1n << 64n) - 1n;
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const need = f => { if (!fs.existsSync(f)) { console.error('verify.js: ' + path.relative(ROOT, f) + ' is missing: run node math/run.js first'); process.exit(1); } return f; };
const build = JSON.parse(fs.readFileSync(need(path.join(__dirname, 'report.json')), 'utf8'));
const index = JSON.parse(fs.readFileSync(need(path.join(OUT, 'index.json')), 'utf8'));
const BANT = build.rtpBand || AYAR.bant;
const result = { checkedAt: new Date().toISOString(), fullVerification: !only, engineSha256: sha(path.join(ROOT, 'engine.js')), rtpBand: BANT, modes: {}, errors: [] };
if (sha(path.join(ROOT, 'engine.js')) !== sha(path.join(ROOT, 'game/engine.js'))) result.errors.push('engine.js and game/engine.js differ');
if (build.simsScale !== 1) result.errors.push('the build used --sims-carpan ' + build.simsScale + ': a reduced build is a pipeline test, not a release');
const pct = (n, d) => Number(n * 100000000n / d) / 1000000;

// ---------------- game-specific: this engine's events, replayed with independent code ----------------
// The rules are re-implemented here from the rules text (not by calling playRound): every letter's value is checked against
// the wall / the parcels, the running total, the cap, the letter count, the layer (= best letter) and the Express Post promises.
const CAP = E.WINCAP, ORDER = ['miss', 'low', 'mid', 'high', 'top', 'gold', 'air', 'airmax'], ROWCLASS = { 4: 'low', 3: 'mid', 2: 'high', 1: 'top', 0: 'gold' };
const PARCELS = new Set([100000, 200000, 500000]), WHERE = new Set(['floor', 'basket', 'frame']);
function replay(b, mode, layer, check) {
  const M = E.MODES[mode], ev = b.events;
  let i = 0, x = 0, capped = false, best = 0, n = 0, air = 0;
  const f = ev[i++]; check(f && f.type === 'fly' && f.fold === M.fold && f.letters === M.letters && f.express === !!M.express, 'fly event ' + b.id);
  while (i < ev.length - 1) {
    const e = ev[i++];
    if (e.type === 'wincap') { check(!capped && x >= CAP && e.win === CAP, 'wincap event ' + b.id); capped = true; continue; }
    check(!capped, 'a letter after the max win ' + b.id);
    check(e.type === 'letter' && e.i === n && e.fold === M.fold, 'letter order ' + b.id); n++;
    const k = ORDER.indexOf(e.sinif); check(k >= 0, 'unknown class ' + b.id); best = Math.max(best, k);
    if (e.end === 'miss') {
      check(k === 0 && e.deger === 0 && WHERE.has(e.where) && e.near === null && e.r >= 0 && e.r < 5 && e.c >= 0 && e.c < 6, 'miss letter ' + b.id);
      check(!M.express, 'Express Post letter missed ' + b.id);
    } else if (e.end === 'land') {
      check(e.r >= 0 && e.r < 5 && e.c >= 0 && e.c < 6 && ROWCLASS[e.r] === e.sinif && e.deger === E.wallOf(M.fold)[e.r][e.c] && e.where === null, 'landing value / row ' + b.id);
      check(Array.isArray(e.near) && Math.abs(e.near[0] - e.r) + Math.abs(e.near[1] - e.c) === 1 && e.near[0] >= 0 && e.near[0] < 5 && e.near[1] >= 0 && e.near[1] < 6, 'wobble neighbour ' + b.id);
    } else if (e.end === 'airmail') {
      air++; check(e.sinif === 'airmax' ? e.deger === CAP : (e.sinif === 'air' && PARCELS.has(e.deger)), 'Air Mail parcel ' + b.id);
    } else check(false, 'unknown end ' + b.id);
    check([-1, 0, 1].includes(e.gust) && typeof e.graze === 'boolean' && typeof e.loop === 'boolean', 'flight look fields ' + b.id);
    x += e.deger; check(e.total === Math.min(x, CAP), 'running total ' + b.id);
    if (x >= CAP && !capped) check(ev[i] && ev[i].type === 'wincap', 'missing wincap ' + b.id);
  }
  if (x >= CAP) x = CAP;
  const fin = ev[ev.length - 1];
  check(fin.type === 'finalWin' && fin.win === x && fin.win === b.payoutMultiplier && i === ev.length - 1, 'round total / event order ' + b.id);
  check(n === M.letters || (capped && n <= M.letters), 'letter count ' + b.id);
  check(best === layer.tier, 'round is in the wrong layer ' + b.id + ' (' + layer.ad + ')');
  if (M.express) check(best >= 4 && b.payoutMultiplier > 0, 'Express Post promise broken ' + b.id);
  return { air, best };
}

(async () => {
  for (const m of index.modes) {
    if (only && !only.includes(m.name)) continue;
    const errors = [], check = (ok, message) => { if (!ok && errors.length < 30 && !errors.includes(message)) errors.push(message); };
    check(!!E.MODES[m.name] && m.cost === E.MODES[m.name].cost, 'mode/cost mismatch');
    for (const k of ['events', 'weights']) check(typeof m[k] === 'string' && path.basename(m[k]) === m[k] && fs.existsSync(path.join(OUT, m[k])), 'invalid index path ' + k);
    if (errors.length) { result.modes[m.name] = { passed: false, errors }; continue; }
    const layers = E.katmanlar(m.name), layerOf = id => layers.find(L => L.tier === Math.floor((id - 1) / E.KATMAN_BOYU));
    const rows = fs.readFileSync(path.join(OUT, m.weights), 'utf8').trim().split('\n').map((l, i) => {
      const p = l.trim().split(','); check(p.length === 3 && p.every(x => /^\d+$/.test(x)), 'invalid CSV row ' + i);
      return { id: Number(p[0]), weight: BigInt(p[1]), payout: Number(p[2]) };
    });
    const ids = new Set(), Wl = layers.map(() => 0n); let W = 0n, WP = 0n, capW = 0n, hitW = 0n, prev = 0;
    for (const r of rows) {
      check(Number.isSafeInteger(r.id) && !ids.has(r.id) && r.id > prev, 'duplicate/unordered id ' + r.id); ids.add(r.id); prev = r.id;
      check(r.weight > 0n && r.weight <= U64, 'weight outside uint64 ' + r.id);
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= E.WINCAP, 'invalid payout ' + r.id);
      const L = layerOf(r.id); check(!!L, 'id outside every layer ' + r.id);
      W += r.weight; WP += r.weight * BigInt(r.payout); if (r.payout === E.WINCAP) capW += r.weight; if (r.payout) hitW += r.weight; if (L) Wl[layers.indexOf(L)] += r.weight;
    }
    check(W <= U64, 'total weight exceeds uint64');
    // RTP = WP / (W * cost * 100), inside the band, in integer math (band given in 1/10000 of a percent)
    const lo = BigInt(Math.round(BANT[0] * 10000)), hi = BigInt(Math.round(BANT[1] * 10000)), den = W * BigInt(Math.round(m.cost * 100));   // cost may be 1.5 / 7.5: cost x 100 is an integer
    check(WP * 1000000n >= den * lo && WP * 1000000n <= den * hi, 'RTP outside ' + BANT[0] + '%-' + BANT[1] + '%');
    const rtp = Number(WP * 100000000n / den) / 1000000;
    check(!!build.modes[m.name] && Math.abs(rtp - build.modes[m.name].rtp) < 0.0006, 'report RTP mismatch');
    if (AYAR.maksKazanc.zorunlu) check(capW > 0n && capW * BigInt(AYAR.maksKazanc.enSeyrek) >= W, 'max win unavailable or rarer than 1 in ' + AYAR.maksKazanc.enSeyrek);
    if (m.name === (AYAR.tabanMod || 'base')) check(hitW * BigInt(AYAR.tabanIsabet) >= W, 'base hit rate below 1 in ' + AYAR.tabanIsabet);
    // layered ids: each layer's share of the table is the engine's exact probability
    const layerShare = layers.map((L, k) => ({ ad: L.ad, pct: pct(Wl[k], W), want: +(L.olasilik * 100).toFixed(6) }));
    for (const s of layerShare) check(Math.abs(s.pct - s.want) < 0.0005, 'layer share mismatch ' + s.ad + ' (' + s.pct + '% in the table, ' + s.want + '% by the rules)');

    const kinds = {}, examples = {}; let n = 0, engineSamples = 0;
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(OUT, m.events)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      const b = JSON.parse(line), r = rows[n];
      check(!!r && b.id === r.id && b.payoutMultiplier === r.payout, 'book/CSV/order mismatch at ' + n);
      check(Array.isArray(b.events) && b.events.length > 0 && b.events[b.events.length - 1].type === 'finalWin' && b.events[b.events.length - 1].win === b.payoutMultiplier, 'finalWin mismatch ' + b.id);
      if (!r) { n++; continue; }
      if (n % 500 === 0 || b.payoutMultiplier === E.WINCAP) { engineSamples++; check(JSON.stringify(E.playRound(m.name, b.id)) === line, 'book differs from the deterministic engine ' + b.id); }
      const x = replay(b, m.name, layerOf(b.id), check);
      if (x.best >= 6) { const kk = E.SINIF[x.best]; const s = kinds[kk] || (kinds[kk] = { weight: 0n, win: 0n }); s.weight += r.weight; s.win += r.weight * BigInt(b.payoutMultiplier); if (!examples[kk]) examples[kk] = b.id; }
      if (!examples.loss && !b.payoutMultiplier) examples.loss = b.id;
      if (!examples.win && b.payoutMultiplier > 0 && x.best < 6) examples.win = b.id;
      if (!examples.maxWin && b.payoutMultiplier === E.WINCAP) examples.maxWin = b.id;
      n++;
    }
    check(n === rows.length, 'book and CSV row counts differ');
    const bonuses = {};
    for (const [kind, s] of Object.entries(kinds)) {
      const meanWinX = Number(s.win * 10000n / (s.weight * 100n)) / 10000;
      bonuses[kind] = { meanWinX, oneIn: Number(W * 100n / s.weight) / 100 };
      const expected = build.modes[m.name].reach.topEventOneIn[kind];
      check(!!expected && Math.abs(expected - bonuses[kind].oneIn) <= Math.max(0.6, expected * 0.01), 'top event report mismatch ' + kind);   // the report rounds 1-in to whole rounds
    }
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, rtp, hitPct: pct(hitW, W), maxWin: E.WINCAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, layers: layerShare, bonuses, examples, errors };
    console.log(m.name.padEnd(10) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
  }
  if (!only && index.modes.length !== Object.keys(E.MODES).length) result.errors.push('not all modes published');
  // the builder's own copy of the Studio checks must be green too
  for (const [k, v] of Object.entries(build.checks || {})) if (!v) result.errors.push('report check failed: ' + k);
  const rtps = Object.values(result.modes).map(x => x.rtp).filter(x => x !== undefined);
  if (!only && rtps.length && Math.max(...rtps) - Math.min(...rtps) > AYAR.modFarki) result.errors.push('RTP differs by more than ' + AYAR.modFarki + '% between modes');
  result.passed = !result.errors.length && Object.values(result.modes).every(m => m.passed);
  fs.writeFileSync(path.join(__dirname, 'validation.json'), JSON.stringify(result, null, 2));
  if (result.errors.length) console.log(result.errors.join('\n'));
  console.log(result.passed && !only ? 'All checks passed.' : result.passed ? 'Checked modes passed (partial verification: not a release gate).' : 'Some checks failed.');
  process.exitCode = result.passed ? 0 : 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
