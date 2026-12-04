#!/usr/bin/env node
/* Validates the actual compressed books and integer lookup weights, independently of the builder (Moonskip;
   skeleton from PorcelainPanic/math/verify.js). A local copy of what Studio checks at upload, plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate
     every book replayed with independent code (function `replay`): step order, section starts, shelf values / gold vase
     multipliers from the tables, halving, the run total after every event, shopkeeper stops and lives, the throne only after
     24 steps with a Grand Vase of the round's layer, the max win, Stampede always wins · sampled books rebuilt by the engine
     node math/verify.js [--modes angry,stampede]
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
// The rules are re-implemented here from the rules text (not by calling playRound): value sets come from the engine's
// tables, the arithmetic, order, sparks (lives) and the Moon Bell are checked skip by skip.
const CAP = E.WINCAP, N = 20, ADIM = 5;
const TYPES = new Set(['atis', 'bolum', 'sekis', 'bat', 'can', 'wincap', 'finalWin']);
const TURLER = new Set(['su', 'nilufer', 'altin', 'saz', 'dalga', 'kaya']);
const SETS = {};
const setsOf = mode => SETS[mode] || (SETS[mode] = { su: E.SU.map(T => new Set(T.v.map(v => E.valueOf(mode, v)))), nil: E.NILUFER.map(T => new Set(T.v.map(v => E.valueOf(mode, v)))) });
function replay(b, mode, layer, check) {
  const M = E.MODES[mode], ev = b.events, can = M.can, Q = E.ATIS[M.atis].q, S = setsOf(mode), BELL = M.canTablo;
  let i = 0, x = 0, capped = false, lives = can, lastK = -1, s = -1, taht = 0, ended = false;
  const capNow = () => { if (x >= CAP) { x = CAP; capped = true; } };
  const e0 = ev[i++]; check(e0 && e0.type === 'atis' && e0.can === can && e0.x === 0, 'throw start ' + b.id);
  while (i < ev.length - 1) {
    const e = ev[i++];
    check(TYPES.has(e.type), 'unknown event ' + e.type);
    if (e.type === 'bolum') { check(e.s === s + 1 && e.ad === E.BOLUM[e.s] && lastK === e.s * ADIM - 1 && !ended && !capped, 'stretch order ' + b.id); s = e.s; continue; }
    if (e.type === 'sekis' || e.type === 'bat') {
      check(!ended && !capped && e.k === lastK + 1 && e.k < N && e.s === Math.floor(e.k / ADIM) && e.s === s, 'skip order ' + b.id); lastK = e.k;
      if (e.type === 'bat') { check(Q[e.s] > 0, 'sank where it cannot sink ' + b.id); lives--; check(e.can === lives && e.x === x, 'sink / sparks ' + b.id); if (lives === 0) ended = true; continue; }
      check(TURLER.has(e.tur), 'unknown touch ' + e.tur);
      if (M.ozel && e.k === 0) check(e.tur === 'nilufer', 'first skip of a bought round is not a lily ' + b.id);
      if (e.tur === 'altin' || e.tur === 'saz') check(x > 0, 'gold lily / reeds while the total is x0 ' + b.id);
      if (e.tur === 'su') { check(S.su[e.s].has(e.deger), 'splash value not in the table ' + b.id); x += e.deger; }
      else if (e.tur === 'nilufer') { check(S.nil[e.s].has(e.deger), 'lily value not in the table ' + b.id); x += e.deger; }
      else if (e.tur === 'altin') { check(E.ALTIN[e.s].v.includes(e.deger), 'gold lily not in the table ' + b.id); x *= e.deger; }
      else if (e.tur === 'saz') { check(e.deger === 0, 'reeds value ' + b.id); x = Math.floor(x / 2); }
      else check(e.deger === 0, 'touch value ' + b.id);
      if (M.atis === 'ay') check(e.tur !== 'su' && e.tur !== 'saz', 'splash / reeds on the Moon Path ' + b.id);
      check(e.x === Math.min(x, CAP), 'total after a skip ' + b.id);
      capNow(); if (capped) { const w = ev[i++]; check(w && w.type === 'wincap' && w.win === CAP, 'wincap event ' + b.id); }
      continue;
    }
    if (e.type === 'can') {
      check(!ended && !capped && lastK === N - 1 && !taht, 'Moon Bell before the far shore ' + b.id);
      const at = BELL.v.indexOf(e.carpan); check(at >= 0 && BELL.kat[at] === layer.tier, 'Moon Bell value not in the layer table ' + b.id);
      check(e.once === Math.min(x, CAP), 'bell before-total ' + b.id); x *= e.carpan; taht = e.carpan;
      check(e.x === Math.min(x, CAP), 'bell total ' + b.id);
      capNow(); if (capped) { const w = ev[i++]; check(w && w.type === 'wincap' && w.win === CAP, 'wincap event ' + b.id); }
      continue;
    }
    check(false, 'unexpected event ' + e.type + ' ' + b.id);
  }
  const f = ev[ev.length - 1];
  check(f.type === 'finalWin' && f.win === x && f.win === b.payoutMultiplier && i === ev.length - 1, 'round total / event order ' + b.id);
  check(ended || taht || capped, 'the stone neither sank, rang the bell nor hit the max win ' + b.id);
  if (!capped) check(ended ? layer.tier === 0 : layer.tier > 0, 'round is in the wrong layer ' + b.id + ' (' + layer.ad + ')');
  if (M.ozel) check(b.payoutMultiplier > 0, 'a bought round won nothing ' + b.id);
  return { taht };
}

(async () => {
  for (const m of index.modes) {
    if (only && !only.includes(m.name)) continue;
    const errors = [], check = (ok, message) => { if (!ok && errors.length < 30 && !errors.includes(message)) errors.push(message); };
    check(!!E.MODES[m.name] && m.cost === E.MODES[m.name].cost, 'mode/cost mismatch');
    for (const k of ['events', 'weights']) check(typeof m[k] === 'string' && path.basename(m[k]) === m[k] && fs.existsSync(path.join(OUT, m[k])), 'invalid index path ' + k);
    if (errors.length) { result.modes[m.name] = { passed: false, errors }; continue; }
    const layers = E.katmanlar(m.name), layerOf = id => layers[Math.floor((id - 1) / E.KATMAN_BOYU)];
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
      if (x.taht) { const s = kinds['x' + x.taht] || (kinds['x' + x.taht] = { weight: 0n, win: 0n }); s.weight += r.weight; s.win += r.weight * BigInt(b.payoutMultiplier); if (!examples['taht_x' + x.taht]) examples['taht_x' + x.taht] = b.id; }
      if (!examples.loss && !b.payoutMultiplier) examples.loss = b.id;
      if (!examples.win && b.payoutMultiplier > 0 && !x.taht) examples.win = b.id;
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
