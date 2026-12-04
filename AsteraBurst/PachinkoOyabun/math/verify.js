#!/usr/bin/env node
/* Pachinko Oyabun (AsteraBurst AB2): validates the actual compressed books and integer lookup weights, independently of
   the builder (from the template kits/sablon-oyun). A local copy of what Studio checks at upload, plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate
     every book replayed: every ball re-priced from its pocket, lights re-read, Kakuhen multiplier, Fever -> Kakuhen,
     Jackpot 300x floor, feature queue, layer conditions, totals · sampled books rebuilt by the engine, byte for byte
   The game-specific part is the function `replay` (events of THIS engine): a new game rewrites it with its own rules.
     node math/verify.js [--modes base,bonus]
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
// Every ball is re-priced from its pocket and the printed tables; the lights are re-read from the three values;
// the Kakuhen multiplier, Fever -> Kakuhen, the Jackpot floor, the feature queue, the layer condition, the max win
// and every total are rebuilt here without calling the engine.
const TYPES = new Set(['drop', 'bonusStart', 'bonusBall', 'bonusEnd', 'wincap', 'finalWin']);
const T = E.T, TOP = T.top, LIGHTS = new Set(['C', 'M', 'Y', 'A']);
for (const r of Object.keys(T.val)) { const v = T.val[r]; if (v.length !== 9 || v.some((x, i) => x !== v[8 - i] || x % TOP !== 0)) result.errors.push('pocket table ' + r + ' is not symmetric'); }
function lights(m) {                                        // 'none' | 'pair' | 'three' | 'gold3'
  if (m[0] === m[1] && m[1] === m[2]) return m[0] === 'A' ? 'gold3' : 'three';
  return m[0] === m[1] || m[1] === m[2] || m[0] === m[2] ? 'pair' : 'none';
}
function replay(b, mode, layer, check) {
  const Md = E.MODES[mode], id = b.id, ev = b.events;
  let total = 0, capped = false, k = 0;
  const queue = [], kinds = {};
  const ball = (x, risk, cepKat, carpan) => {
    check(Number.isInteger(x.cep) && x.cep >= 0 && x.cep < 9, 'pocket index ' + id);
    check(x.taban === T.val[risk][x.cep], 'pocket value ' + id);
    check(x.cepKat === cepKat && x.carpan === carpan, 'pocket factor / multiplier ' + id);
    check(x.deger * TOP === x.taban * x.cepKat * x.makaraKat * x.carpan, 'ball win ' + id);
    check(Number.isInteger(x.tohum) && x.tohum >= 0 && x.tohum < 4294967296, 'path seed ' + id);
    check((x.makara !== null) === x.lale && (!x.makara || (x.makara.length === 3 && x.makara.every(s => LIGHTS.has(s)))), 'lights only after a Start entry ' + id);
    return x.makara ? lights(x.makara) : null;
  };
  // the drop
  if (!Md.feature) {
    const e = ev[k++]; check(e && e.type === 'drop' && e.risk === Md.risk && e.ante === Md.ante && e.balls.length === TOP, 'drop event ' + id);
    let sum = 0, top = 0;
    e.balls.forEach((x, i) => {
      check(x.i === i, 'ball order ' + id);
      const L = ball(x, Md.risk, 1, 1); let kat = 1, son = 'yok', cls = 0;
      if (x.altin) { check(!x.lale, 'gold ball in the tulip ' + id); son = 'jackpot'; cls = 3; }
      else if (L === 'pair') { check(x.makara[0] === x.makara[2], 'Reach shows left and right ' + id); son = 'reach'; kat = 5; }
      else if (L === 'three') { son = 'fever'; cls = 1; }
      else if (L === 'gold3') { son = 'kakuhen'; cls = 2; }
      check(x.sonuc === son && x.makaraKat === kat, 'light result ' + id);
      if (cls) queue.push({ kind: son, from: 'ball', ball: i });
      top = Math.max(top, cls); sum += x.deger;
    });
    check(e.win === sum, 'drop win ' + id); total = sum;
    check(top === layer.sinif, 'round is in the wrong layer ' + id);
  } else queue.push({ kind: Md.feature, from: 'buy', ball: null });
  // the designated Kakuhen of a split layer: drops -> first Kakuhen ball; fever -> the upgrade; kakuhen -> the bought one
  let designated = layer.kak ? (Md.feature === 'fever' ? 'fever' : Md.feature === 'kakuhen' ? 'buy' : 'ball') : null;
  let feverGold = 0;
  while (k < ev.length && ev[k].type === 'bonusStart') {
    const s = ev[k++], q = queue.shift(), before = total;
    check(!!q && !capped && s.kind === q.kind && s.from === q.from && s.ball === q.ball, 'feature order ' + id);
    if (!q) break;
    const F = T[s.kind], isDesignated = s.kind === 'kakuhen' && designated && (designated === s.from);
    if (isDesignated) designated = 'done';
    let M = s.kind === 'kakuhen' ? F.bas : 1, n = 0, golds = 0, upgraded = false, sum = 0;
    const tablo = Md.feature ? E.BONUS_RISK : T.risk[Md.risk].tablo;      // every feature of a round plays on one table
    check(s.balls === F.top && s.carpan === M && s.tablo === tablo, 'feature start ' + id);
    while (k < ev.length && ev[k].type === 'bonusBall') {
      const e = ev[k++], x = e.ball; n++;
      check(e.kind === s.kind && e.n === n && e.left === F.top - n && x.i === n - 1, 'feature ball count ' + id);
      let kat = 1, son = 'yok', M2 = M;
      const L = x.makara ? lights(x.makara) : null;
      if (s.kind === 'kakuhen' && x.lale) { M2 = L === 'three' ? M + F.ucEk : M + 1; if (L === 'gold3') { M2 *= F.altinKat; golds++; } }
      ball(x, tablo, F.cepKat, s.kind === 'kakuhen' ? M2 : 1);
      check(x.altin === (s.kind === 'jackpot'), 'gold balls only in the Jackpot ' + id);
      if (L === 'pair') { kat = 5; son = 'reach'; check(x.makara[0] === x.makara[2], 'Reach shows left and right ' + id); }
      if (s.kind === 'fever') {
        if (L === 'three') { kat = 10; son = 'uc'; }
        if (L === 'gold3') { kat = 10; son = upgraded ? 'uc' : 'kakuhen'; if (!upgraded) { upgraded = true; queue.unshift({ kind: 'kakuhen', from: 'fever', ball: null }); } feverGold++; }
      } else if (s.kind === 'kakuhen') { if (L === 'three') son = 'uc'; if (L === 'gold3') son = 'altin'; }
      else if (L === 'three' || L === 'gold3') { kat = 10; son = 'uc'; }
      if (L === 'none') son = 'yok';
      check(x.sonuc === son && x.makaraKat === kat, 'feature light result ' + id);
      M = M2; check(e.carpan === M, 'Kakuhen multiplier ' + id);
      sum += x.deger; total += x.deger; if (total >= E.WINCAP) { total = E.WINCAP; capped = true; }
      check(e.win === total - before, 'feature running win ' + id);
      if (capped) break;
    }
    check(capped || n === F.top, 'feature ended early ' + id);
    if (capped) check(ev[k] && ev[k++].type === 'wincap' && ev[k - 1].win === E.WINCAP, 'wincap event ' + id);
    const end = ev[k++]; let topUp = 0;
    if (s.kind === 'jackpot' && !capped && total - before < AYAR.jackpotTaban) { topUp = AYAR.jackpotTaban - (total - before); total += topUp; }
    check(end && end.type === 'bonusEnd' && end.kind === s.kind && end.balls === n && end.tamamlama === topUp && end.win === total - before, 'feature end ' + id);
    if (s.kind === 'jackpot') check(end.win >= AYAR.jackpotTaban, 'Jackpot below its 300x floor ' + id);
    // a Kakuhen stopped by the max win may end before all its three-gold balls are shown
    if (isDesignated) check(layer.kak === 'ust' ? (golds >= T.kakuhen.ust || capped) : golds < T.kakuhen.ust, 'Kakuhen three-gold layer ' + id);
    if (s.kind === 'fever' && Md.feature === 'fever') check((layer.ad === 'fever') === (feverGold === 0), 'Fever upgrade layer ' + id);
    kinds[s.kind] = (kinds[s.kind] || 0) + end.win;
  }
  check(capped || queue.length === 0, 'features left unplayed ' + id);
  check(k === ev.length - 1 && ev[k].type === 'finalWin' && ev[k].win === total && b.payoutMultiplier === total, 'round total ' + id);
  for (const e of ev) check(TYPES.has(e.type), 'unknown event ' + e.type);
  return { kinds };
}

(async () => {
  for (const m of index.modes) {
    if (only && !only.includes(m.name)) continue;
    const errors = [], check = (ok, message) => { if (!ok && errors.length < 30 && !errors.includes(message)) errors.push(message); };
    check(!!E.MODES[m.name] && m.cost === E.MODES[m.name].cost && Number.isInteger(m.cost * 100), 'mode/cost mismatch');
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
    const lo = BigInt(Math.round(BANT[0] * 10000)), hi = BigInt(Math.round(BANT[1] * 10000)), den = W * BigInt(Math.round(m.cost * 100));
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
      for (const [kind, win] of Object.entries(x.kinds)) { const s = kinds[kind] || (kinds[kind] = { weight: 0n, win: 0n }); s.weight += r.weight; s.win += r.weight * BigInt(win); if (!examples[kind]) examples[kind] = b.id; }
      if (!examples.loss && !b.payoutMultiplier) examples.loss = b.id;
      if (!examples.win && b.payoutMultiplier > 0 && !Object.keys(x.kinds).length) examples.win = b.id;
      if (!examples.maxWin && b.payoutMultiplier === E.WINCAP) examples.maxWin = b.id;
      n++;
    }
    check(n === rows.length, 'book and CSV row counts differ');
    const bonuses = {};
    for (const [kind, s] of Object.entries(kinds)) {
      const meanWinX = Number(s.win * 10000n / (s.weight * 100n)) / 10000;
      bonuses[kind] = { meanWinX, oneIn: Number(W * 100n / s.weight) / 100 };
      const expected = build.modes[m.name].bonuses[kind];
      check(!!expected && Math.abs(expected.meanWinX - meanWinX) < 0.001, 'bonus report mismatch ' + kind);
    }
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, rtp, hitPct: pct(hitW, W), maxWin: E.WINCAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, layers: layerShare, bonuses, examples, errors };
    console.log(m.name.padEnd(8) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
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
