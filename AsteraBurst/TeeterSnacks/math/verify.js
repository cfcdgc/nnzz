#!/usr/bin/env node
/* Validates the actual compressed books and integer lookup weights, independently of the builder (Teeter Snacks; skeleton
   from AsteraBurst/Moonskip/math/verify.js). A local copy of what Studio checks at upload, plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate
     every book replayed with independent code (function `replay`): coin keys on distinct spirals of the chosen shelf, the
     printed tag of each spiral, the order stuck -> kick, the payout of every outcome from the tag, golden ticket and dump
     tables, the Night Shift only after a kick and at most once, the running total after every event, the max win, the
     round's layer, Shake (20 spirals at most once each, exactly one dump, always wins) · sampled books rebuilt by the engine
     node math/verify.js [--modes soda1,shake]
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

// ---------------- the rules, re-implemented from the rules text (not by calling playRound) ----------------
const CAP = E.WINCAP;
const TAGS = { goldrow: [500, 800, 1000, 2000, 5000], candy: [100, 200, 300, 500, 1000], soda: [50, 100, 150, 200, 500], chips: [20, 50, 80, 100, 200] };
const CODE = { goldrow: 'A', candy: 'B', soda: 'C', chips: 'D' };
const DUMP_N = new Set([3, 4, 5, 6]), TICKET_G = new Set([10, 20, 50]), NIGHT = new Set([100000, 200000, 500000]);
for (const s in TAGS) if (JSON.stringify(TAGS[s]) !== JSON.stringify(E.SHELVES[s].tags)) result.errors.push('the engine tags of ' + s + ' differ from the rules text');
function replay(b, mode, layer, check) {
  const M = E.MODES[mode], ev = b.events;
  let i = 0, x = 0, capped = false, nights = 0, tickets = 0, dumps = 0;
  const pay = (e, win) => { check(!capped, 'event after the max win ' + b.id); x = Math.min(CAP, x + win); check(e.x === x, 'running total ' + b.id); if (x >= CAP) { capped = true; const w = ev[i++]; check(w && w.type === 'wincap' && w.win === CAP, 'wincap event ' + b.id); } };
  if (M.shake) {
    check(ev[i++].type === 'shake', 'shake start ' + b.id);
    const seen = new Set();
    while (i < ev.length - 1) {
      const e = ev[i++];
      if (e.type === 'drop' || e.type === 'dump') {
        check(e.c === -1 && TAGS[e.shelf] && e.slot >= 0 && e.slot < 5 && !seen.has(e.shelf + e.slot) && !nights, 'shake spiral ' + b.id); seen.add(e.shelf + e.slot);
        const tag = TAGS[e.shelf][e.slot];
        if (e.type === 'drop') { check(e.n === 1 && e.win === tag, 'shake drop pay ' + b.id); }
        else { dumps++; check(DUMP_N.has(e.n) && e.win === e.n * tag, 'shake dump pay ' + b.id); }
        pay(e, e.win);
      } else if (e.type === 'nightShift') { nights++; check(e.c === -1 && NIGHT.has(e.pay), 'night pay ' + b.id); pay(e, e.pay); }
      else check(false, 'unexpected event ' + e.type + ' ' + b.id);
    }
    if (!capped) check(dumps === 1, 'shake without exactly one dump ' + b.id);
    check(b.payoutMultiplier > 0, 'a Shake won nothing ' + b.id);
  } else {
    const e0 = ev[i++]; check(e0.type === 'insert' && e0.shelf === M.shelf && e0.coins === M.coins, 'insert ' + b.id);
    const slots = new Set(); let c = -1, boxDown = false;
    while (i < ev.length - 1) {
      const k = ev[i++];
      if (k.type === 'wincap') { check(false, 'stray wincap ' + b.id); continue; }
      check(k.type === 'key' && k.c === c + 1 && k.c < M.coins && k.shelf === M.shelf && !slots.has(k.slot) && k.slot >= 0 && k.slot < 5, 'coin key ' + b.id);
      c = k.c; slots.add(k.slot);
      const tag = TAGS[M.shelf][k.slot]; check(k.tag === tag && k.code === CODE[M.shelf] + (k.slot + 1), 'printed tag / code ' + b.id);
      const e = ev[i++], same = o => o && o.c === c && o.slot === k.slot && o.shelf === M.shelf;
      check(same(e), 'outcome of coin ' + b.id);
      if (e.type === 'stuck') {
        const n = ev[i];
        if (n && n.type === 'kick' && n.c === c) {
          i++; check(same(n) && n.n === 2 && n.win === 2 * tag && (n.box === 'wobble' || n.box === 'fall'), 'kick ' + b.id);
          pay(n, n.win);
          if (n.box === 'fall') { check(!boxDown, 'the box fell twice ' + b.id); boxDown = true;
            if (!capped) { const ns = ev[i++]; check(ns && ns.type === 'nightShift' && ns.c === c && NIGHT.has(ns.pay), 'Night Shift after the fall ' + b.id); nights++; pay(ns, ns.pay); } }
        }
      } else if (e.type === 'drop') { check(e.n === 1 && e.win === tag, 'drop pay ' + b.id); pay(e, e.win); }
      else if (e.type === 'dump') { check(DUMP_N.has(e.n) && e.win === e.n * tag, 'dump pay ' + b.id); pay(e, e.win); }
      else if (e.type === 'ticket') { tickets++; check(TICKET_G.has(e.g) && e.win === tag * e.g, 'ticket pay ' + b.id); pay(e, e.win); }
      else check(false, 'unexpected outcome ' + e.type + ' ' + b.id);
      if (capped) break;
    }
    if (!capped) check(c === M.coins - 1, 'not every coin played ' + b.id);
  }
  const f = ev[ev.length - 1];
  check(f.type === 'finalWin' && f.win === x && f.win === b.payoutMultiplier && i === ev.length - 1, 'round total / event order ' + b.id);
  // layer: plain = no ticket, no Night Shift; ticket = >= 1 ticket, no Night Shift; night = the box falls (unless the max win came first)
  if (layer.ad === 'plain') check(!tickets && !nights, 'plain round with a ticket or Night Shift ' + b.id);
  if (layer.ad === 'ticket') check(!nights && (tickets > 0 || capped), 'ticket round without a ticket ' + b.id);
  if (layer.ad === 'night') check(nights === 1 || capped, 'night round without the Night Shift ' + b.id);
  return { nights, tickets };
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
    const ids = new Set(), Wl = layers.map(() => 0n); let W = 0n, WP = 0n, capW = 0n, hitW = 0n, prev = 0, nightW = 0n;
    for (const r of rows) {
      check(Number.isSafeInteger(r.id) && !ids.has(r.id) && r.id > prev, 'duplicate/unordered id ' + r.id); ids.add(r.id); prev = r.id;
      check(r.weight > 0n && r.weight <= U64, 'weight outside uint64 ' + r.id);
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= E.WINCAP, 'invalid payout ' + r.id);
      const L = layerOf(r.id); check(!!L, 'id outside every layer ' + r.id);
      W += r.weight; WP += r.weight * BigInt(r.payout); if (r.payout === E.WINCAP) capW += r.weight; if (r.payout) hitW += r.weight; if (L) Wl[layers.indexOf(L)] += r.weight;
    }
    check(W <= U64, 'total weight exceeds uint64');
    const lo = BigInt(Math.round(BANT[0] * 10000)), hi = BigInt(Math.round(BANT[1] * 10000)), den = W * BigInt(Math.round(m.cost * 100));
    check(WP * 1000000n >= den * lo && WP * 1000000n <= den * hi, 'RTP outside ' + BANT[0] + '%-' + BANT[1] + '%');
    const rtp = Number(WP * 100000000n / den) / 1000000;
    check(!!build.modes[m.name] && Math.abs(rtp - build.modes[m.name].rtp) < 0.0006, 'report RTP mismatch');
    if (AYAR.maksKazanc.zorunlu) check(capW > 0n && capW * BigInt(AYAR.maksKazanc.enSeyrek) >= W, 'max win unavailable or rarer than 1 in ' + AYAR.maksKazanc.enSeyrek);
    if (m.name === AYAR.tabanMod) check(hitW * 1000n >= W * 350n, 'base hit rate below 35%');
    const layerShare = layers.map((L, k) => ({ ad: L.ad, pct: pct(Wl[k], W), want: +(L.olasilik * 100).toFixed(6) }));
    for (const s of layerShare) check(Math.abs(s.pct - s.want) < 0.0005, 'layer share mismatch ' + s.ad + ' (' + s.pct + '% in the table, ' + s.want + '% by the rules)');

    const examples = {}; let n = 0, engineSamples = 0;
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(OUT, m.events)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      const b = JSON.parse(line), r = rows[n];
      check(!!r && b.id === r.id && b.payoutMultiplier === r.payout, 'book/CSV/order mismatch at ' + n);
      check(Array.isArray(b.events) && b.events.length > 0 && b.events[b.events.length - 1].type === 'finalWin' && b.events[b.events.length - 1].win === b.payoutMultiplier, 'finalWin mismatch ' + b.id);
      if (!r) { n++; continue; }
      if (n % 500 === 0 || b.payoutMultiplier === E.WINCAP) { engineSamples++; check(JSON.stringify(E.playRound(m.name, b.id)) === line, 'book differs from the deterministic engine ' + b.id); }
      const x = replay(b, m.name, layerOf(b.id), check);
      if (x.nights) { nightW += r.weight; if (!examples.nightShift) examples.nightShift = b.id; }
      if (!examples.loss && !b.payoutMultiplier) examples.loss = b.id;
      if (!examples.win && b.payoutMultiplier > 0 && !x.nights) examples.win = b.id;
      if (!examples.maxWin && b.payoutMultiplier === E.WINCAP) examples.maxWin = b.id;
      n++;
    }
    check(n === rows.length, 'book and CSV row counts differ');
    const nightOneIn = nightW ? Number(W * 100n / nightW) / 100 : null, exp = build.modes[m.name].outcomes.nightShiftOneIn;
    check(!!nightOneIn && !!exp && Math.abs(nightOneIn - exp) <= Math.max(1, exp * 0.002), 'Night Shift report mismatch');
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, rtp, hitPct: pct(hitW, W), maxWin: E.WINCAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, nightShiftOneIn: nightOneIn, layers: layerShare, examples, errors };
    console.log(m.name.padEnd(10) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
  }
  if (!only && index.modes.length !== Object.keys(E.MODES).length) result.errors.push('not all modes published');
  for (const [k, v] of Object.entries(build.checks || {})) if (!v) result.errors.push('report check failed: ' + k);
  const rtps = Object.values(result.modes).map(x => x.rtp).filter(x => x !== undefined);
  if (!only && rtps.length && Math.max(...rtps) - Math.min(...rtps) > AYAR.modFarki) result.errors.push('RTP differs by more than ' + AYAR.modFarki + '% between modes');
  result.passed = !result.errors.length && Object.values(result.modes).every(m => m.passed);
  fs.writeFileSync(path.join(__dirname, 'validation.json'), JSON.stringify(result, null, 2));
  if (result.errors.length) console.log(result.errors.join('\n'));
  console.log(result.passed && !only ? 'All checks passed.' : result.passed ? 'Checked modes passed (partial verification: not a release gate).' : 'Some checks failed.');
  process.exitCode = result.passed ? 0 : 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
