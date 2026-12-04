#!/usr/bin/env node
/* Jaguar Heartbreak (AW29): validates the actual compressed books and integer lookup weights, independently of the builder.
   A local copy of what Studio checks at upload, plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids; Mystery shares exact)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate · Obsidian Strike always pays
     Night of the Jaguar never pays below the Mystery price
     every book replayed: board shapes, BONUS / WILD placement, the serpent's WILDs, way wins re-priced from the board
     with an independent evaluator, the sun disk level and multiplier, the rounding, BONUS triggers, spin counters,
     the Night floor, bonus and round totals · sampled books (and every max-win book) rebuilt by the engine byte for byte
     node math/verify.js [--modes base,fifth]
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

// ---------------- the rules, written again (independent of engine.js code; numbers from its tuning table) ----------------
const T = E.T, CAP = E.WINCAP, RINGS = T.rings, MAXL = RINGS.length - 1;
const REGS = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];
const VALID = new Set(REGS.concat(['W', 'S']));
const PYR = [5, 6, 7, 7, 6, 5], FLAT = [7, 7, 7, 7, 7, 7];
const STATE = {
  base: { step: 1, keep: false, start: 0 }, strike: { step: 1, keep: false, start: T.strike.start },
  fifth: { step: T.fifth.step, keep: true, start: T.fifth.start }, serpent: { step: T.serpent.step, keep: true, start: T.serpent.start },
  night: { step: T.night.step, keep: true, start: T.night.start },
};
const TYPES = new Set(['mystery', 'strike', 'reveal', 'serpent', 'win', 'trigger', 'fsTrigger', 'fsSpin', 'addSpins', 'nightFloor', 'wincap', 'fsEnd', 'finalWin']);
const NEXT_KIND = n => (n >= 5 ? 'night' : n === 4 ? 'serpent' : n === 3 ? 'fifth' : null);
// ways of symbol s from the left: product over the reels of (cells showing s or WILD) while the run lasts
function ways(board) {
  const out = [];
  const wildRun = []; for (const col of board) { if (col.includes('W')) wildRun.push(col.filter(x => x === 'W').length); else break; }
  for (const s of REGS.slice().reverse()) {
    const per = [];
    for (const col of board) { const k = col.reduce((a, x) => a + (x === s || x === 'W' ? 1 : 0), 0); if (!k) break; per.push(k); }
    if (per.length < 3) continue;
    let w = per.reduce((a, b) => a * b, 1);
    // ways made only of WILDs belong to the top symbol: other symbols lose them when the WILD run is exactly their length
    if (s !== 'H1' && wildRun.length === per.length) w -= wildRun.reduce((a, b) => a * b, 1);
    if (w > 0) out.push({ sym: s, n: per.length, ways: w, pay: T.pay[s][per.length - 3] });
  }
  return out;
}

function replay(b, mode, layer, check) {
  const id = b.id, ev = b.events;
  let i = 0, total = 0, capped = false, board = null, spinWin = 0, state = mode === 'strike' ? 'strike' : 'base', level = 0, revealed = 0;
  let fsOn = false, kind = null, left = 0, played = 0, fsWin = 0, baseWin = 0, mysteryKind = null, firstBonus = -1, floorSeen = false, sawTrigger = false;
  const scatters = () => { const o = []; board.forEach((col, c) => col.forEach((x, r) => { if (x === 'S') o.push(c * 10 + r); })); return o; };
  for (const e of ev) {
    check(TYPES.has(e.type), 'unknown event ' + e.type + ' ' + id);
    if (e.type === 'mystery') { check(mode === 'mystery' && i === 0 && e.kind === layer.ad, 'mystery outcome / layer ' + id); mysteryKind = e.kind; }
    if (e.type === 'strike') { check(mode === 'strike' && i === 0 && e.rings === T.strike.start && e.mult === RINGS[T.strike.start], 'strike start ' + id); }
    if (e.type === 'reveal') {
      revealed++; spinWin = 0;
      const H = fsOn && kind === 'night' ? FLAT : PYR;
      check(e.gameType === (fsOn ? 'freegame' : 'basegame'), 'gameType ' + id);
      check(Array.isArray(e.board) && e.board.length === 6 && e.board.every((col, c) => col.length === H[c] && col.every(x => VALID.has(x))), 'board shape ' + id);
      board = e.board.map(c => c.slice());
      board.forEach((col, c) => {
        check(col.filter(x => x === 'S').length <= 1, 'two BONUS on one reel ' + id);
        if (col.includes('W')) check((c >= 1 && c <= 4) || (mode === 'strike' && c < T.strike.wildReels), 'WILD on reel ' + (c + 1) + ' ' + id);
      });
      check(JSON.stringify(e.bonusReels) === JSON.stringify(board.map(col => col.filter(x => x === 'S').length)), 'bonusReels ' + id);
      if (mode === 'strike') { check(board.slice(0, T.strike.wildReels).every(col => col.every(x => x === 'W')) && !scatters().length, 'strike board ' + id); }
      if (!fsOn) {
        firstBonus = scatters().length;
        if (layer.k) check(layer.k.v.includes(firstBonus), 'round is in the wrong layer (BONUS ' + firstBonus + ') ' + id);
        // Mystery Sun (kurallar.md §6): the buy spin always shows a BONUS on reels 1 and 2; the empty outcome stops at exactly 2
        if (mode === 'mystery') check(e.bonusReels[0] + e.bonusReels[1] >= 2 && (layer.ad !== 'none' || firstBonus === 2), 'Mystery buy spin without 2 BONUS on reels 1-2 ' + id);
      }
      if (!STATE[fsOn ? kind : state].keep) level = STATE[fsOn ? kind : state].start;
    }
    if (e.type === 'serpent') {
      check(fsOn && kind === 'serpent' && Number.isInteger(e.reel) && e.reel >= 0 && e.reel < 6 && e.cells.length >= 1 && e.cells.length <= Math.max(...T.serpent.coil.v), 'serpent event ' + id);
      for (const [c, r] of e.cells) { check(c === e.reel && REGS.includes(board[c][r]), 'serpent cell ' + id); board[c][r] = 'W'; }
    }
    if (e.type === 'win') {
      const want = ways(board); let base = 0;
      check(want.length === e.wins.length && want.length > 0, 'way win count ' + id);
      e.wins.forEach((w, k) => { const x = want[k] || {}; check(w.sym === x.sym && w.n === x.n && w.ways === x.ways && w.pay === x.pay && w.base === x.pay * x.ways, 're-price mismatch ' + id); base += x.pay * x.ways || 0; });
      const S = STATE[fsOn ? kind : state];
      check(e.ringsBefore === level && JSON.stringify(e.hearts) === JSON.stringify(want.map(w => w.sym)), 'hearts / disk before ' + id);
      level = Math.min(MAXL, level + S.step * want.length);
      check(e.rings === level && e.mult === RINGS[level] && e.base === base && e.spinWin === Math.floor(base * RINGS[level] / 10), 'disk / spin win ' + id);
      spinWin = e.spinWin;
      if (fsOn) fsWin += spinWin; else baseWin += spinWin;
    }
    if (e.type === 'trigger') {
      check(!fsOn && !sawTrigger && e.kind === NEXT_KIND(scatters().length) && JSON.stringify(e.cells.map(([c, r]) => c * 10 + r)) === JSON.stringify(scatters()), 'trigger ' + id);
      if (mode === 'mystery') check(e.kind === mysteryKind, 'Mystery outcome differs from the BONUS count ' + id);
      sawTrigger = true;
    }
    if (e.type === 'fsTrigger') {
      check(sawTrigger && !fsOn && T[e.kind] && e.spins === T[e.kind].spins && e.rings === T[e.kind].start && e.step === T[e.kind].step, 'bonus entry ' + id);
      fsOn = true; kind = e.kind; left = T[kind].spins; level = T[kind].start; played = 0;
      check(JSON.stringify(e.heights) === JSON.stringify(kind === 'night' ? FLAT : PYR), 'bonus board heights ' + id);
    }
    if (e.type === 'fsSpin') { left--; played++; check(fsOn && e.left === left && e.n === played && left >= 0 && e.rings === level, 'spin counter ' + id); }
    if (e.type === 'addSpins') {
      const add = Math.max(0, Math.min(T.retrigger, T.maxSpins - played - left));
      check(fsOn && scatters().length >= 3 && e.add === add, 'added spins ' + id); left += add; check(e.left === left, 'retrigger state ' + id);
    }
    if (e.type === 'wincap') { capped = true; check(e.win === CAP, 'wincap value ' + id); }
    if (e.type === 'nightFloor') {
      check(fsOn && kind === 'night' && !capped && fsWin < T.night.floor && e.add === T.night.floor - fsWin && e.win === T.night.floor, 'Night floor ' + id);
      fsWin = T.night.floor; floorSeen = true;
    }
    if (e.type === 'fsEnd') {
      check(fsOn && e.kind === kind && e.spins === played && (capped || left === 0) && e.rings === level, 'bonus end ' + id);
      if (!capped) check(e.win === fsWin, 'bonus win ' + id); else check(e.win === CAP - baseWin, 'capped bonus win ' + id);
      if (kind === 'night' && !capped) check(e.win >= T.night.floor, 'Night below its floor ' + id);
      total = capped ? CAP : baseWin + e.win;
    }
    if (e.type === 'finalWin') {
      if (!fsOn) total = Math.min(CAP, baseWin);
      check(e.win === total && e.win <= CAP && i === ev.length - 1, 'round total ' + id);
      // the opening spin's BONUS count decides the bonus (unless that spin already reached the max win)
      if (mode !== 'strike' && !capped) check((NEXT_KIND(firstBonus) || null) === (fsOn ? kind : null), 'bonus not started by its BONUS count ' + id);
    }
    i++;
  }
  void floorSeen;
  return { kind: fsOn ? kind : null, bonusWin: fsOn ? (ev.find(e => e.type === 'fsEnd') || {}).win || 0 : 0 };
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
    const nightIdx = layers.findIndex(L => L.ad === 'night'); let nightBelow = 0n, nightMin = Infinity;
    for (const r of rows) {
      check(Number.isSafeInteger(r.id) && !ids.has(r.id) && r.id > prev, 'duplicate/unordered id ' + r.id); ids.add(r.id); prev = r.id;
      check(r.weight > 0n && r.weight <= U64, 'weight outside uint64 ' + r.id);
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= E.WINCAP, 'invalid payout ' + r.id);
      const L = layerOf(r.id); check(!!L, 'id outside every layer ' + r.id);
      W += r.weight; WP += r.weight * BigInt(r.payout); if (r.payout === E.WINCAP) capW += r.weight; if (r.payout) hitW += r.weight; if (L) Wl[layers.indexOf(L)] += r.weight;
      if (L && layers.indexOf(L) === nightIdx) { if (r.payout < E.MODES.mystery.cost * 100) nightBelow += r.weight; nightMin = Math.min(nightMin, r.payout); }
    }
    check(W <= U64, 'total weight exceeds uint64');
    const lo = BigInt(Math.round(BANT[0] * 10000)), hi = BigInt(Math.round(BANT[1] * 10000)), den = W * BigInt(m.cost) * 100n;
    check(WP * 1000000n >= den * lo && WP * 1000000n <= den * hi, 'RTP outside ' + BANT[0] + '%-' + BANT[1] + '%');
    const rtp = Number(WP * 100000000n / den) / 1000000;
    check(!!build.modes[m.name] && Math.abs(rtp - build.modes[m.name].rtp) < 0.0006, 'report RTP mismatch');
    if (AYAR.maksKazanc.zorunlu) check(capW > 0n && capW * BigInt(AYAR.maksKazanc.enSeyrek) >= W, 'max win unavailable or rarer than 1 in ' + AYAR.maksKazanc.enSeyrek);
    if (m.name === (AYAR.tabanMod || 'base')) check(hitW * BigInt(AYAR.tabanIsabet) >= W, 'base hit rate below 1 in ' + AYAR.tabanIsabet);
    if (m.name === 'strike') check(hitW === W, 'an Obsidian Strike round pays nothing');
    if (nightIdx >= 0) check(nightBelow === 0n && nightMin >= E.MODES.mystery.cost * 100, 'Night of the Jaguar pays below the Mystery price');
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
      if (x.kind) { const s = kinds[x.kind] || (kinds[x.kind] = { weight: 0n, win: 0n }); s.weight += r.weight; s.win += r.weight * BigInt(x.bonusWin); if (!examples[x.kind]) examples[x.kind] = b.id; }
      if (!examples.loss && !b.payoutMultiplier) examples.loss = b.id;
      if (!examples.win && b.payoutMultiplier > 0 && !x.kind) examples.win = b.id;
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
  for (const [k, v] of Object.entries(build.checks || {})) if (!v) result.errors.push('report check failed: ' + k);
  const rtps = Object.values(result.modes).map(x => x.rtp).filter(x => x !== undefined);
  if (!only && rtps.length && Math.max(...rtps) - Math.min(...rtps) > AYAR.modFarki) result.errors.push('RTP differs by more than ' + AYAR.modFarki + '% between modes');
  // publish/ size (orchestra rule: about 300 MB at most)
  let bytes = 0; for (const f of fs.readdirSync(OUT)) bytes += fs.statSync(path.join(OUT, f)).size;
  result.publishMB = +(bytes / 1048576).toFixed(1);
  if (!only && bytes > 300 * 1048576) result.errors.push('publish/ is ' + result.publishMB + ' MB (limit 300 MB)');
  result.passed = !result.errors.length && Object.values(result.modes).every(m => m.passed);
  fs.writeFileSync(path.join(__dirname, 'validation.json'), JSON.stringify(result, null, 2));
  if (result.errors.length) console.log(result.errors.join('\n'));
  console.log('publish ' + result.publishMB + ' MB');
  console.log(result.passed && !only ? 'All checks passed.' : result.passed ? 'Checked modes passed (partial verification: not a release gate).' : 'Some checks failed.');
  process.exitCode = result.passed ? 0 : 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
