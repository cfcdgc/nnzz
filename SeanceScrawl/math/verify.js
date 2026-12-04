#!/usr/bin/env node
/* Validates the published files independently of the builder (Seance Scrawl). A local copy of what Studio checks at upload,
   plus what only we can check:
     file format · book / CSV agreement and order · every weight a positive uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the brand band · every weight equals the engine's exact probability
     every layer's share of the table equals the rules' probability · max win reachable
     every book replayed with independent code (function `replay`): the answer text after every mark (digits, moon, NO, YES,
     seal), its value, YES at most once and after the last digit, the seal only on the seal layer, NO never in the Midnight
     Sitting, the Midnight Sitting never ends before two digits, the Twins pay the bigger answer, GOODBYE ends every planchette
     sampled books rebuilt by the engine
   node math/verify.js        Writes math/validation.json; prints "All checks passed." only when nothing failed.   */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const E = require(path.join(ROOT, 'engine.js'));
const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8'));
const U64 = (1n << 64n) - 1n, CAP = 1000000;
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const need = f => { if (!fs.existsSync(f)) { console.error('verify.js: ' + path.relative(ROOT, f) + ' is missing: run node math/run.js first'); process.exit(1); } return f; };
const build = JSON.parse(fs.readFileSync(need(path.join(__dirname, 'report.json')), 'utf8'));
const index = JSON.parse(fs.readFileSync(need(path.join(OUT, 'index.json')), 'utf8'));
const result = { checkedAt: new Date().toISOString(), engineSha256: sha(path.join(ROOT, 'engine.js')), rtpBand: AYAR.bant, modes: {}, errors: [] };
if (sha(path.join(ROOT, 'engine.js')) !== sha(path.join(ROOT, 'game/engine.js'))) result.errors.push('engine.js and game/engine.js differ');

// ---------- independent rules (from the rules text, not from the engine's code) ----------
const val = s => { if (!s || s === '0.') return 0; const [i, d] = s.split('.'); return (i ? +i : 0) * 100 + (d ? +d * 10 : 0); };
const DIG = /^[0-9]$/;
function replay(b, mode, check) {
  const ev = b.events, special = mode === 'midnight', twins = mode === 'twins';
  check(ev[0] && ev[0].type === 'ask' && ev[0].spirit === mode && ev[0].tracks === (twins ? 2 : 1), 'ask event ' + b.id);
  const T = {}; const tr = t => T[t] || (T[t] = { text: '', mult: 1, yes: 0, seal: 0, bye: false, finished: false, last: null });
  let capped = false;
  for (let i = 1; i < ev.length - 1; i++) {
    const e = ev[i];
    if (e.type === 'wincap') { check(e.win === CAP && !capped, 'wincap ' + b.id); capped = true; continue; }
    check(e.type === 'step' && !capped, 'event after the end ' + b.id);
    check(e.t === 0 || (twins && e.t === 1), 'planchette index ' + b.id);
    const s = tr(e.t);
    check(!s.bye, 'a planchette moved after GOODBYE ' + b.id);
    if (DIG.test(e.to)) {
      check(!s.yes && !s.seal, 'a digit after YES / the seal ' + b.id);
      if (s.text.includes('.')) check(s.text.split('.')[1].length === 0, 'two decimal digits ' + b.id);
      else check(s.text.replace('.', '').length < 4, 'more than four digits ' + b.id);
      check(!(s.text === '' && e.to === '0'), 'leading zero ' + b.id);
      s.text += e.to;
    } else if (e.to === '.') { check(!s.text.includes('.') && !s.yes && !s.seal, 'second moon ' + b.id); s.text = s.text ? s.text + '.' : '0.'; }
    else if (e.to === 'no') { check(!special, 'NO in the Midnight Sitting ' + b.id); check(s.text.length > 0 && !s.yes && !s.seal, 'NO with nothing to rub ' + b.id); s.text = s.text.slice(0, -1); if (s.text === '0') s.text = ''; }
    else if (e.to === 'yes') { check(!s.yes && val(s.text) > 0 && !s.seal, 'YES twice / on nothing ' + b.id); s.yes = 1; s.mult *= 2; }
    else if (e.to === 'seal') { check(!s.seal && val(s.text) > 0, 'seal twice / on nothing ' + b.id); s.seal = 1; s.mult *= 10; }
    else if (e.to === 'goodbye') { s.bye = true; check(!s.text.endsWith('.'), 'GOODBYE after a bare moon ' + b.id); if (special) check(s.text.split('.')[0].length >= 2, 'Midnight Sitting ended before two digits ' + b.id); }
    else check(false, 'unknown mark ' + e.to + ' ' + b.id);
    check(e.text === s.text, 'answer text ' + b.id + ' (' + e.text + ' vs ' + s.text + ')');
    check(e.x === Math.min(CAP, val(s.text) * s.mult), 'answer value ' + b.id);
    check(e.near === null || typeof e.near === 'string', 'near field ' + b.id);
  }
  const f = ev[ev.length - 1];
  check(f.type === 'finalWin', 'last event ' + b.id);
  const tracks = Object.values(T);
  if (!capped) check(tracks.length === (twins ? 2 : 1) && tracks.every(s => s.bye), 'a planchette never said GOODBYE ' + b.id);
  const pay = capped ? CAP : Math.max(...tracks.map(s => Math.min(CAP, val(s.text) * s.mult)));
  if (twins && !capped) check(Math.min(CAP, val(T[0].text) * T[0].mult) >= Math.min(CAP, val((T[1] || {}).text) * ((T[1] || {}).mult || 1)), 'the second twin wrote the bigger answer ' + b.id);
  check(f.win === pay && b.payoutMultiplier === pay, 'paid answer ' + b.id);
  if (special) check(pay > 0, 'a Midnight Sitting won nothing ' + b.id);
  return { seal: tracks.some(s => s.seal), yes: tracks.some(s => s.yes) };
}

(async () => {
  for (const m of index.modes) {
    const errors = [], check = (ok, msg) => { if (!ok && errors.length < 30 && !errors.includes(msg)) errors.push(msg); };
    check(!!E.MODES[m.name] && m.cost === E.MODES[m.name].cost, 'mode/cost mismatch');
    for (const k of ['events', 'weights']) check(typeof m[k] === 'string' && path.basename(m[k]) === m[k] && fs.existsSync(path.join(OUT, m[k])), 'invalid index path ' + k);
    if (errors.length) { result.modes[m.name] = { passed: false, errors }; continue; }
    const D = E.design(m.name);
    const rows = fs.readFileSync(path.join(OUT, m.weights), 'utf8').trim().split('\n').map((l, i) => { const p = l.trim().split(','); check(p.length === 3 && p.every(x => /^\d+$/.test(x)), 'invalid CSV row ' + i); return { id: Number(p[0]), weight: BigInt(p[1]), payout: Number(p[2]) }; });
    let W = 0n, WP = 0n, capW = 0n, prev = 0; const LW = {};
    for (const r of rows) {
      check(Number.isSafeInteger(r.id) && r.id === prev + 1, 'ids are not 1..n in order at ' + r.id); prev = r.id;
      check(r.weight > 0n && r.weight <= U64, 'weight outside uint64 ' + r.id);
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= CAP, 'invalid payout ' + r.id);
      const bk = E.bookOf(m.name, r.id); check(BigInt(bk.entry.w) === r.weight, 'weight differs from the rules\' probability ' + r.id);
      LW[bk.entry.layer] = (LW[bk.entry.layer] || 0n) + r.weight;
      W += r.weight; WP += r.weight * BigInt(r.payout); if (r.payout === CAP) capW += r.weight;
    }
    check(rows.length === D.n, 'row count differs from the enumerated answers');
    check(W <= U64, 'total weight exceeds uint64');
    const den = W * BigInt(m.cost * 100), lo = BigInt(Math.round(AYAR.bant[0] * 10000)), hi = BigInt(Math.round(AYAR.bant[1] * 10000));
    check(WP * 1000000n >= den * lo && WP * 1000000n <= den * hi, 'RTP outside the band');
    const rtp = Number(WP * 100000000n / den) / 1000000;
    check(Math.abs(rtp - build.modes[m.name].rtp) < 0.000002, 'report RTP mismatch');
    check(capW > 0n, 'max win unavailable');
    const layers = {};
    for (const [L, w] of Object.entries(LW)) { const got = Number(w * 100000000000n / W) / 1e9, want = D.p[L] * 100; layers[L] = { pct: got, want }; check(Math.abs(got - want) < 1e-6 * Math.max(1, want), 'layer share ' + L); }
    let n = 0, engineSamples = 0, seals = 0, yeses = 0;
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(OUT, m.events)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      const b = JSON.parse(line), r = rows[n];
      check(!!r && b.id === r.id && b.payoutMultiplier === r.payout, 'book/CSV/order mismatch at ' + n);
      if (n % 400 === 0 || b.payoutMultiplier === CAP) { engineSamples++; check(JSON.stringify(E.playRound(m.name, b.id)) === line, 'book differs from the deterministic engine ' + b.id); }
      const x = replay(b, m.name, check); if (x.seal) seals++; if (x.yes) yeses++;
      n++;
    }
    check(n === rows.length, 'book and CSV row counts differ');
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, rtp, maxWinOneIn: capW ? Number(W / capW) : null, layers, sealBooks: seals, yesBooks: yeses, errors };
    console.log(m.name.padEnd(12) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
  }
  if (index.modes.length !== Object.keys(E.MODES).length) result.errors.push('not all modes published');
  for (const [k, v] of Object.entries(build.checks || {})) if (!v) result.errors.push('report check failed: ' + k);
  result.passed = !result.errors.length && Object.values(result.modes).every(x => x.passed);
  result.fullVerification = true;                  // every book of every mode was read and replayed (there is no sampled run)
  fs.writeFileSync(path.join(__dirname, 'validation.json'), JSON.stringify(result, null, 2));
  if (result.errors.length) console.log(result.errors.join('\n'));
  console.log(result.passed ? 'All checks passed.' : 'Some checks failed.');
  process.exitCode = result.passed ? 0 : 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
