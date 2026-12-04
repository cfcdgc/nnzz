#!/usr/bin/env node
/* Rat Knotwork: validates the actual compressed books and integer lookup weights, independently of the builder (from the
   template kits/sablon-oyun/math/verify.js). A local copy of what Studio checks at upload, plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate
     every book replayed: the board rebuilt through every tumble, clusters re-found and re-priced with an independent
     evaluator, the knot (rats, ladder multiplier, one / two rats per tumble, Sewer Court's rat per spin), BONUS triggers,
     Mystery outcome = BONUS count, spin counters, King of the Drains floor, bonus and round totals ·
     base std (Studio Volatility) <= tabanStdEnCok · sampled books rebuilt by the engine, byte for byte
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
const TYPES = new Set(['mystery', 'squeak', 'reveal', 'win', 'tumble', 'spinEnd', 'fsTrigger', 'fsSpin', 'retrigger', 'floor', 'wincap', 'fsEnd', 'finalWin']);
const T = E.T, C = E.COLS, R = E.ROWS, PAYING = new Set(E.REG), TOKS = new Set(E.TOK);
const ladder = rats => T.ladder[Math.min(rats, T.ladder.length) - 1];
// independent cluster evaluator on board[c][r]: 5+ orthogonally connected cells of one paying symbol, WILD joins any cluster
function clustersOf(board) {
  const out = [];
  for (const sym of E.REG) {
    const seen = board.map(col => col.map(() => false));
    for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) {
      if (board[c][r] !== sym || seen[c][r]) continue;
      const cells = [], st = [[c, r]]; seen[c][r] = true;
      while (st.length) {
        const [x, y] = st.pop(); cells.push([x, y]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const u = x + dx, v = y + dy;
          if (u < 0 || v < 0 || u >= C || v >= R || seen[u][v]) continue;
          if (board[u][v] === sym || board[u][v] === 'W') { seen[u][v] = true; st.push([u, v]); }
        }
      }
      if (cells.length < E.MINC) continue;
      cells.sort((p, q) => (p[0] * R + p[1]) - (q[0] * R + q[1]));
      let k = T.sizeFrom.length - 1; while (cells.length < T.sizeFrom[k]) k--;
      out.push({ sym, n: cells.length, cells, pay: T.pay[sym][k] });
    }
  }
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function replay(b, mode, layer, check) {
  const ev = b.events, id = b.id;
  let board = null, expect = null, fsOn = false, kind = null, K = null, rats = 1, per = 1, left = 0, played = 0, total = 0, fsWin = 0, spinWin = 0, steps = 0;
  let capped = false, floorTo = null, reveals = 0, sure = false, bonusCount = -1, pending = false;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    check(TYPES.has(e.type), 'unknown event ' + e.type + ' ' + id);
    if (e.type === 'mystery') { check(mode === 'mystery' && i === 0 && e.kind === layer.ad && e.bonusCount === layer.lo, 'mystery outcome ' + id); }
    else if (e.type === 'squeak') { check(mode === 'squeak' && i === 0 && T.squeak.rats.includes(e.rats) && e.mult === ladder(e.rats), 'squeak start ' + id); rats = e.rats; sure = true; }
    else if (e.type === 'reveal') {
      reveals++; spinWin = 0; steps = 0; pending = true;
      check(e.gameType === (fsOn ? 'freegame' : 'basegame'), 'gameType ' + id);
      check(Array.isArray(e.board) && e.board.length === C && e.board.every(col => col.length === R && col.every(t => TOKS.has(t))), 'board shape ' + id);
      board = e.board.map(col => col.slice());
      const sc = []; board.forEach((col, c) => col.forEach((t, r) => { if (t === 'S') sc.push([c, r]); }));
      for (let c = 0; c < C; c++) check(board[c].filter(t => t === 'S').length <= 1, 'two BONUS in one column ' + id);
      check(same(sc, e.bonus) && same(e.bonusCols, board.map(col => (col.includes('S') ? 1 : 0))), 'BONUS cells / columns ' + id);
      if (!fsOn && reveals === 1) {
        bonusCount = sc.length;
        if (mode === 'base' || mode === 'ante' || mode === 'mystery') check(sc.length >= layer.lo && sc.length <= layer.hi, 'round is in the wrong layer ' + id);
        // owner rule (2 Dec 2026): the Mystery spin shows a BONUS on columns 1 and 2 (at least 2 of its 3/4/5 there)
        if (mode === 'mystery') check(e.bonusCols[0] + e.bonusCols[1] >= 2, 'Mystery: fewer than 2 BONUS on columns 1-2 ' + id);
        if (mode === 'race') check(sc.length === 3, 'Rat Race opening needs 3 BONUS ' + id);
        if (mode === 'court') check(sc.length === 4, 'Sewer Court opening needs 4 BONUS ' + id);
        if (mode === 'squeak') check(sc.length === 0, 'Big Squeak shows no BONUS ' + id);
        if (mode !== 'squeak') { rats = 1; per = 1; }
      }
      check(e.rats === rats && e.mult === ladder(rats), 'knot at reveal ' + id);
      expect = clustersOf(board);
      if (sure || (fsOn && K.sure)) check(expect.length > 0, 'opening drop must hold a cluster ' + id);
    }
    else if (e.type === 'win') {
      check(pending && expect && expect.length > 0, 'win without a cluster ' + id);
      check(e.clusters.length === expect.length && e.clusters.every((c, k) => c.sym === expect[k].sym && c.n === expect[k].n && c.pay === expect[k].pay && same(c.cells, expect[k].cells)), 'cluster re-price mismatch ' + id);
      const pays = expect.reduce((a, c) => a + c.pay, 0); steps++;
      check(e.step === steps && e.pays === pays && e.rats === rats && e.mult === ladder(rats) && e.win === pays * ladder(rats), 'knot multiplier mismatch ' + id);
      spinWin += e.win; check(e.spinWin === spinWin, 'spin win mismatch ' + id);
    }
    else if (e.type === 'tumble') {
      const prev = ev[i - 1]; check(prev && prev.type === 'win', 'tumble without a win ' + id);
      rats += per; check(e.add === per && e.rats === rats && e.mult === ladder(rats), 'rat did not join the knot ' + id);
      const gone = board.map(col => col.map(() => false)); for (const cl of prev.clusters) for (const [c, r] of cl.cells) gone[c][r] = true;
      check(Array.isArray(e.drop) && e.drop.length === C, 'drop shape ' + id);
      for (let c = 0; c < C; c++) {
        const keep = board[c].filter((t, r) => !gone[c][r]), add = e.drop[c] || [];
        check(add.length === R - keep.length && add.every(t => TOKS.has(t) && t !== 'S'), 'drop count / BONUS in a drop ' + id);
        board[c] = add.concat(keep);
      }
      expect = clustersOf(board);
    }
    else if (e.type === 'spinEnd') {
      check(pending && e.steps === steps && e.win === spinWin && e.rats === rats && e.mult === ladder(rats), 'spin end mismatch ' + id);
      check(expect.length === 0 || steps >= T.maxSteps, 'spin ended with a cluster on the board ' + id);
      pending = false; if (fsOn) fsWin += spinWin; else total += spinWin;
    }
    else if (e.type === 'fsTrigger') {
      check(!fsOn && !pending && e.kind === E.kindFor(bonusCount) && same(e.bonus, ev.find(x => x.type === 'reveal').bonus), 'bonus entry mismatch ' + id);
      kind = e.kind; K = T.fs[kind]; fsOn = true; rats = K.rats; per = K.per; left = K.spins; sure = false;
      check(e.spins === K.spins && e.rats === rats && e.mult === ladder(rats) && e.name === E.BONUS[kind], 'bonus start ' + id);
      if (mode === 'mystery') check(kind === layer.ad, 'Mystery outcome differs from the BONUS count ' + id);
    }
    else if (e.type === 'fsSpin') {
      check(fsOn && !pending, 'free spin order ' + id); left--; played++;
      rats += K.grow || 0;
      check(e.n === played && e.left === left && left >= 0 && e.add === (K.grow || 0) && e.rats === rats && e.mult === ladder(rats), 'spin count / knot mismatch ' + id);
    }
    else if (e.type === 'retrigger') {
      const last = [...ev.slice(0, i)].reverse().find(x => x.type === 'reveal');
      const add = Math.min(K.add, T.maxSpins - played - left);
      check(fsOn && last.bonus.length >= T.need[0] && e.add === add && add > 0 && same(e.bonus, last.bonus), 'retrigger mismatch ' + id);
      left += add; check(e.left === left && played + left <= T.maxSpins, 'retrigger state ' + id);
    }
    else if (e.type === 'wincap') { capped = true; check(e.win === E.WINCAP && total + (fsOn ? fsWin : 0) + spinWin >= E.WINCAP, 'wincap value / reached ' + id); }
    else if (e.type === 'floor') { check(fsOn && K.floor && e.from === fsWin && fsWin < K.floor && e.to === Math.min(K.floor, E.WINCAP - total), 'floor mismatch ' + id); floorTo = e.to; }
    else if (e.type === 'fsEnd') {
      check(fsOn && e.kind === kind && e.spins === played && (capped || left === 0) && e.rats === rats, 'bonus end mismatch ' + id);
      const want = capped ? E.WINCAP - total : floorTo !== null ? floorTo : fsWin;
      check(e.win === want, 'bonus win mismatch ' + id); fsWin = e.win;
      if (kind === 'king') check(e.win >= Math.min(K.floor, E.WINCAP - total), 'King of the Drains below its floor ' + id);
    }
    else if (e.type === 'finalWin') {
      check(i === ev.length - 1, 'finalWin is not last ' + id);
      if (capped && !fsOn) total = E.WINCAP;
      const want = capped ? E.WINCAP : total + (fsOn ? fsWin : 0);
      check(e.win === Math.min(want, E.WINCAP), 'round total mismatch ' + id);
    }
  }
  if (mode !== 'base' && mode !== 'ante' && mode !== 'squeak') check(fsOn || capped, 'bought bonus never started ' + id);
  return { kind: fsOn ? kind : null, bonusWin: fsOn ? fsWin : 0 };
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
    const lo = BigInt(Math.round(BANT[0] * 10000)), hi = BigInt(Math.round(BANT[1] * 10000)), den = W * BigInt(m.cost) * 100n;
    check(WP * 1000000n >= den * lo && WP * 1000000n <= den * hi, 'RTP outside ' + BANT[0] + '%-' + BANT[1] + '%');
    const rtp = Number(WP * 100000000n / den) / 1000000;
    check(!!build.modes[m.name] && Math.abs(rtp - build.modes[m.name].rtp) < 0.0006, 'report RTP mismatch');
    if (AYAR.maksKazanc.zorunlu) check(capW > 0n && capW * BigInt(AYAR.maksKazanc.enSeyrek) >= W, 'max win unavailable or rarer than 1 in ' + AYAR.maksKazanc.enSeyrek);
    if (m.name === (AYAR.tabanMod || 'base')) check(hitW * BigInt(AYAR.tabanIsabet) >= W, 'base hit rate below 1 in ' + AYAR.tabanIsabet);
    // weighted std of the payout x bet: what Studio shows as Volatility for the base mode (BunsGame: <= tabanStdEnCok)
    let s1 = 0, s2 = 0, sw = 0; for (const r of rows) { const w = Number(r.weight), x = r.payout / 100; sw += w; s1 += w * x; s2 += w * x * x; }
    const std = Math.sqrt(Math.max(0, s2 / sw - (s1 / sw) * (s1 / sw)));
    if (m.name === (AYAR.tabanMod || 'base') && AYAR.tabanStdEnCok) check(std <= AYAR.tabanStdEnCok, 'base std ' + std.toFixed(3) + ' above ' + AYAR.tabanStdEnCok);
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
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, rtp, std: +std.toFixed(3), hitPct: pct(hitW, W), maxWin: E.WINCAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, layers: layerShare, bonuses, examples, errors };
    console.log(m.name.padEnd(8) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  std ' + std.toFixed(3) + '  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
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
