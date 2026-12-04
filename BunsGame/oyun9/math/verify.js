#!/usr/bin/env node
/* Genie Loophole (BG28): validates the actual compressed books and integer lookup weights, independently of the builder
   (structure from kits/sablon-oyun math/verify.js). A local copy of what Studio checks at upload, plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids; Mystery shares)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate · base sd (Studio "Volatility") <= limit
     every book replayed with this file's own copy of the rules: ways re-counted from the board, seals lit / kept / doubled,
     seal products, spin wins, BONUS counts and the bonus they start, spin counters, retriggers, the Unbottled floor,
     the 5,000x cap and the round total · Mystery: the top outcome never pays below the price
     sampled books rebuilt by the engine, byte for byte
     node math/verify.js [--modes base,onewish]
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
if (build.engineSha256 !== result.engineSha256) result.errors.push('engine.js changed after the build: run node math/run.js');
if (build.simsScale !== 1 || !build.fullBuild) result.errors.push('the report is not a full build');
const pct = (n, d) => Number(n * 100000000n / d) / 1000000;

// ---------------- this game's rules, written again (independent of engine.js) ----------------
const T = E.T, CAP = E.WINCAP, COLS = 6;
const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'], RANK = Object.fromEntries(REG.map((s, i) => [s, i]));
const SYMS = new Set(REG.concat(['WILD', 'BONUS']));
const SEALS = { base: [2, 3, 5], wish: [5, 10, 10], three: [2, 5, 10], master: [5, 5, 10], unbottled: [2, 5, 10] };
const SPINS = { three: 10, master: 12, unbottled: 5 }, ROWS_OF = { three: 6, master: 6, unbottled: 7 };
const KIND_BY_LAMPS = n => (n >= 5 ? 'unbottled' : n === 4 ? 'master' : n === 3 ? 'three' : null);
const TYPES = new Set(['wish', 'reveal', 'win', 'trigger', 'fsTrigger', 'fsSpin', 'sealUp', 'addSpins', 'contractFloor', 'wincap', 'fsEnd', 'finalWin']);
for (const k in SEALS) if (JSON.stringify(SEALS[k]) !== JSON.stringify(T.seals[k])) result.errors.push('seal values differ from the rules: ' + k);
if (T.floor !== 45000 || T.retrigger !== 3 || T.maxSpins !== 30 || T.unbottled.rows !== 7 || T.unbottled.sealMax !== 20) result.errors.push('engine constants differ from the rules');
// ways: brute force over every combination of one cell per reel (only for small products), product formula otherwise
function paths(board) {
  const rows = board[0].length, out = [];
  for (const sym of REG) {
    if (!board[0].includes(sym)) continue;
    const cols = [];
    for (let c = 0; c < COLS; c++) {
      const cells = []; for (let r = 0; r < rows; r++) { const s = board[c][r]; if (s === sym || (c > 0 && s === 'WILD')) cells.push([c, r]); }
      if (!cells.length) break; cols.push(cells);
    }
    if (cols.length < 3) continue;
    let ways = 1; for (const x of cols) ways *= x.length;
    if (ways <= 64) { let k = 0; const walk = c => { if (c === cols.length) { k++; return; } for (let i = 0; i < cols[c].length; i++) walk(c + 1); }; walk(0); if (k !== ways) throw new Error('way count'); }
    const pay = T.pay[sym][cols.length - 3];
    out.push({ sym, n: cols.length, ways, pay, win: pay * ways, cells: cols.flat() });
  }
  out.sort((a, b) => b.win - a.win || RANK[b.sym] - RANK[a.sym]);
  return out;
}
const prod = seals => seals.reduce((m, s) => m * (s.lit ? s.v : 1), 1);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const MYS = { books: 0, firstTwo: 0, counts: {} };
function replay(b, mode, layer, check) {
  const ev = b.events, id = b.id;
  let total = 0, capped = false, kind = null, fsOn = false, left = 0, played = 0, start = 0, floorAdd = 0, reveals = 0;
  let seals = null, board = null, revealed = false, firstLamps = -1;
  if (mode === 'onewish') {
    check(ev[0].type === 'wish' && same(ev[0].seals, SEALS.wish.map(v => ({ v, lit: true }))) && ev[0].mult === 500, 'One Wish start ' + id);
    seals = SEALS.wish.map(v => ({ v, lit: true }));
  }
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    check(TYPES.has(e.type), 'unknown event ' + e.type + ' ' + id);
    if (e.type === 'wish') { check(i === 0 && mode === 'onewish', 'wish event outside One Wish ' + id); continue; }
    if (e.type === 'reveal') {
      reveals++; revealed = true;
      const rows = fsOn ? ROWS_OF[kind] : 6;
      check(e.gameType === (fsOn ? 'freegame' : 'basegame') && e.rows === rows, 'gameType / rows ' + id);
      check(Array.isArray(e.board) && e.board.length === COLS && e.board.every(c => c.length === rows && c.every(s => SYMS.has(s))), 'board shape ' + id);
      board = e.board;
      for (let c = 0; c < COLS; c++) {
        const nb = board[c].filter(s => s === 'BONUS').length, nw = board[c].filter(s => s === 'WILD').length;
        check(nb <= 1 && nw <= 1 && (c > 0 || nw === 0), 'BONUS / WILD per reel ' + id);
        check(e.lamps[c] === nb, 'lamps array ' + id);
      }
      const lamps = e.lamps.reduce((a, x) => a + x, 0);
      if (fsOn && kind === 'unbottled') check(lamps === 0, 'BONUS in Unbottled ' + id);
      if (reveals === 1) {
        firstLamps = lamps;
        if (mode !== 'onewish') check(lamps >= layer.lo && lamps <= layer.hi, 'round is in the wrong layer ' + id);
        else check(lamps === 0, 'BONUS in One Wish ' + id);
        check(!!e.mystery === (mode === 'mysterylamp'), 'mystery flag ' + id);
        if (mode === 'mysterylamp') {
          // owner rule (2 Dec 2026): the Mystery spin shows a BONUS on reels 1 and 2 in every outcome
          const two = e.lamps[0] + e.lamps[1]; check(two >= 2, 'Mystery spin without 2 BONUS on reels 1-2 ' + id);
          MYS.books++; if (two >= 2) MYS.firstTwo++; const c = MYS.counts[layer.ad] || (MYS.counts[layer.ad] = {}); c[lamps] = (c[lamps] || 0) + 1;
        }
      }
      if (!fsOn && mode !== 'onewish') seals = SEALS.base.map(v => ({ v, lit: false }));
      check(same(e.seals, seals) && e.mult === prod(seals), 'seal state at reveal ' + id);
      const want = paths(board);
      const nx = ev[i + 1];
      if (want.length) check(nx && nx.type === 'win', 'missing win event ' + id);
      else check(!nx || nx.type !== 'win', 'win event on a board without a path ' + id);
      if (mode === 'onewish') check(want.length > 0, 'One Wish spin without a path ' + id);
      continue;
    }
    if (e.type === 'win') {
      const want = paths(board); let raw = 0; const light = [];
      check(want.length === e.paths.length, 'path count ' + id);
      e.paths.forEach((p, k) => {
        const w = want[k] || {};
        check(p.sym === w.sym && p.n === w.n && p.ways === w.ways && p.pay === w.pay && p.win === w.win && p.cells.length === w.cells.length, 'path re-price ' + id);
        raw += w.win || 0;
        const d = seals.findIndex(s => !s.lit);
        if (d >= 0) { seals[d].lit = true; light.push(d); check(p.light === d, 'seal lit by a path ' + id); } else check(p.light === null, 'seal lit by a path ' + id);
      });
      check(e.raw === raw && same(e.light, light) && same(e.seals, seals) && e.mult === prod(seals) && e.spinWin === raw * prod(seals), 'spin win / seals ' + id);
      if (total + e.spinWin >= CAP) { check(ev[i + 1] && ev[i + 1].type === 'wincap', 'cap not applied ' + id); capped = true; }
      else total += e.spinWin;
      continue;
    }
    if (e.type === 'trigger') {
      check(!fsOn && reveals === 1 && e.count === firstLamps && e.cells.length === firstLamps && e.kind === KIND_BY_LAMPS(firstLamps), 'trigger ' + id);
      continue;
    }
    if (e.type === 'fsTrigger') {
      check(ev[i - 1].type === 'trigger' && e.kind === ev[i - 1].kind, 'bonus entry ' + id);
      kind = e.kind; fsOn = true; left = SPINS[kind]; played = 0; start = total;
      seals = SEALS[kind].map(v => ({ v, lit: kind === 'unbottled' }));
      check(e.spins === left && e.rows === ROWS_OF[kind] && same(e.seals, seals) && e.mult === prod(seals), 'bonus entry state ' + id);
      continue;
    }
    if (e.type === 'fsSpin') { left--; played++; check(fsOn && e.n === played && e.left === left && left >= 0, 'spin counter ' + id); continue; }
    if (e.type === 'sealUp') {
      const k = [0, 1, 2][(played - 1) % 3], from = seals[k].v, to = Math.min(20, from * 2);
      check(kind === 'unbottled' && e.seal === k && e.from === from && e.to === to, 'Unbottled seal step ' + id);
      seals[k].v = to; check(same(e.seals, seals) && e.mult === prod(seals), 'Unbottled seal state ' + id);
      continue;
    }
    if (e.type === 'addSpins') {
      const lamps = board.flat().filter(s => s === 'BONUS').length, add = Math.max(0, Math.min(3, 30 - played - left));
      check(fsOn && kind !== 'unbottled' && lamps >= 3 && e.add === add && e.cells.length === lamps, 'retrigger ' + id);
      left += add; for (const s of seals) s.v *= 2;
      check(e.left === left && played + left <= 30 && same(e.seals, seals) && e.mult === prod(seals), 'retrigger state ' + id);
      continue;
    }
    if (e.type === 'contractFloor') {
      check(kind === 'unbottled' && !capped && left === 0 && e.from === total && total < T.floor && e.to === T.floor && e.add === T.floor - total, 'Unbottled floor ' + id);
      floorAdd = e.add; total = T.floor; continue;
    }
    if (e.type === 'wincap') { check(capped && e.win === CAP, 'wincap ' + id); total = CAP; continue; }
    if (e.type === 'fsEnd') {
      check(fsOn && e.kind === kind && e.spins === played && (capped || left === 0) && e.win === total - start && same(e.seals, seals), 'bonus end ' + id);
      if (kind === 'unbottled') check(total >= T.floor, 'Unbottled below its floor ' + id);
      continue;
    }
    if (e.type === 'finalWin') { check(i === ev.length - 1 && e.win === total && e.win === b.payoutMultiplier && e.win <= CAP, 'round total ' + id); }
  }
  // the lamps of the opening spin decide the bonus, and nothing else does
  const want = mode === 'onewish' ? null : KIND_BY_LAMPS(firstLamps);
  check(kind === want || (capped && !kind && reveals === 1), 'bonus kind vs BONUS count ' + id);
  if (mode === 'mysterylamp') check(!!kind, 'Mystery without a bonus ' + id);
  const end = ev.find(x => x.type === 'fsEnd');
  return { kind: end ? end.kind : null, bonusWin: end ? end.win : 0, floor: floorAdd };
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
    const ids = new Set(), Wl = layers.map(() => 0n); let W = 0n, WP = 0n, W2 = 0n, capW = 0n, hitW = 0n, prev = 0;
    for (const r of rows) {
      check(Number.isSafeInteger(r.id) && !ids.has(r.id) && r.id > prev, 'duplicate/unordered id ' + r.id); ids.add(r.id); prev = r.id;
      check(r.weight > 0n && r.weight <= U64, 'weight outside uint64 ' + r.id);
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= CAP, 'invalid payout ' + r.id);
      const L = layerOf(r.id); check(!!L, 'id outside every layer ' + r.id);
      W += r.weight; WP += r.weight * BigInt(r.payout); W2 += r.weight * BigInt(r.payout) * BigInt(r.payout);
      if (r.payout === CAP) capW += r.weight; if (r.payout) hitW += r.weight; if (L) Wl[layers.indexOf(L)] += r.weight;
    }
    check(W <= U64, 'total weight exceeds uint64');
    const lo = BigInt(Math.round(BANT[0] * 10000)), hi = BigInt(Math.round(BANT[1] * 10000)), den = W * BigInt(m.cost) * 100n;
    check(WP * 1000000n >= den * lo && WP * 1000000n <= den * hi, 'RTP outside ' + BANT[0] + '%-' + BANT[1] + '%');
    check(WP * 1000n <= den * 967n, 'RTP above 96.7%');
    const rtp = Number(WP * 100000000n / den) / 1000000;
    check(!!build.modes[m.name] && Math.abs(rtp - build.modes[m.name].rtp) < 0.0006, 'report RTP mismatch');
    check(capW > 0n && capW * BigInt(AYAR.maksKazanc.enSeyrek) >= W, 'max win unavailable or rarer than 1 in ' + AYAR.maksKazanc.enSeyrek);
    // sd of the payout in bets (Studio "Volatility" for the base table)
    const mean = Number(WP) / Number(W) / 100, sd = Math.sqrt(Math.max(0, Number(W2) / Number(W) / 10000 - mean * mean));
    if (m.name === 'base') { check(hitW * BigInt(AYAR.tabanIsabet) >= W, 'base hit rate below 1 in ' + AYAR.tabanIsabet); check(sd <= AYAR.tabanStdSiniri, 'base sd ' + sd.toFixed(3) + ' above ' + AYAR.tabanStdSiniri); }
    const layerShare = layers.map((L, k) => ({ ad: L.ad, pct: pct(Wl[k], W), want: +(L.olasilik * 100).toFixed(6) }));
    for (const s of layerShare) check(Math.abs(s.pct - s.want) < 0.0005, 'layer share mismatch ' + s.ad + ' (' + s.pct + '% in the table, ' + s.want + '% by the rules)');
    if (m.name === 'mysterylamp') for (const s of layerShare) check(Math.abs(s.pct - T.mystery[s.ad] * 100) < 0.0005, 'Mystery share ' + s.ad);

    const kinds = {}, examples = {}, mysteryRows = {}; let n = 0, engineSamples = 0;
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(OUT, m.events)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      const b = JSON.parse(line), r = rows[n];
      check(!!r && b.id === r.id && b.payoutMultiplier === r.payout, 'book/CSV/order mismatch at ' + n);
      check(Array.isArray(b.events) && b.events.length > 0 && b.events[b.events.length - 1].type === 'finalWin' && b.events[b.events.length - 1].win === b.payoutMultiplier, 'finalWin mismatch ' + b.id);
      if (!r) { n++; continue; }
      if (n % 400 === 0 || b.payoutMultiplier === CAP) { engineSamples++; check(JSON.stringify(E.playRound(m.name, b.id)) === line, 'book differs from the deterministic engine ' + b.id); }
      const x = replay(b, m.name, layerOf(b.id), check);
      if (x.kind) { const s = kinds[x.kind] || (kinds[x.kind] = { weight: 0n, win: 0n, min: Infinity }); s.weight += r.weight; s.win += r.weight * BigInt(x.bonusWin); if (b.payoutMultiplier < s.min) s.min = b.payoutMultiplier; if (!examples[x.kind]) examples[x.kind] = b.id; }
      if (m.name === 'mysterylamp') (mysteryRows[layerOf(b.id).ad] = mysteryRows[layerOf(b.id).ad] || []).push([b.payoutMultiplier / 100, Number(r.weight)]);
      if (!examples.loss && !b.payoutMultiplier) examples.loss = b.id;
      if (!examples.win && b.payoutMultiplier > 0 && !x.kind) examples.win = b.id;
      if (!examples.floor && x.floor) examples.floor = b.id;
      if (!examples.maxWin && b.payoutMultiplier === CAP) examples.maxWin = b.id;
      n++;
    }
    check(n === rows.length, 'book and CSV row counts differ');
    const bonuses = {};
    for (const [kind, s] of Object.entries(kinds)) {
      const meanWinX = Number(s.win * 10000n / (s.weight * 100n)) / 10000;
      bonuses[kind] = { meanWinX, oneIn: Number(W * 100n / s.weight) / 100, minRoundX: s.min / 100 };
      const expected = build.modes[m.name].bonuses[kind];
      check(!!expected && Math.abs(expected.meanWinX - meanWinX) < 0.001, 'bonus report mismatch ' + kind);
      if (kind === 'unbottled') check(s.min >= E.MODES.mysterylamp.cost * 100, 'Unbottled round below the Mystery price');
    }
    let mystery;
    if (m.name === 'mysterylamp') {
      mystery = {};
      for (const [k, a] of Object.entries(mysteryRows)) {
        a.sort((p, q) => p[0] - q[0]); let s = 0, below = 0; for (const [p, w] of a) { s += w; if (p < m.cost) below += w; }
        const q = f => { let c = 0; for (const [p, w] of a) { c += w; if (c >= f * s) return p; } };
        mystery[k] = { minX: a[0][0], q10X: q(0.1), medianX: q(0.5), belowPricePct: +(100 * below / s).toFixed(3) };
      }
      check(mystery.unbottled.belowPricePct === 0 && mystery.unbottled.minX >= m.cost, 'Mystery top outcome pays below the price');
      check(mystery.unbottled.q10X >= 1.5 * m.cost, 'Mystery top outcome p10 below 1.5x the price');
    }
    let mysteryFirstTwo;
    if (m.name === 'mysterylamp') {
      mysteryFirstTwo = { books: MYS.books, withTwoOnReels12: MYS.firstTwo, bonusCountByResult: MYS.counts };
      if (!(MYS.books === n && MYS.firstTwo === n)) errors.push('Mystery books without 2 BONUS on reels 1-2');
    }
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, mysteryFirstTwo, rtp, hitPct: pct(hitW, W), sdX: +sd.toFixed(3), maxWin: CAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, layers: layerShare, bonuses, mystery, examples, errors };
    console.log(m.name.padEnd(12) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  sd ' + sd.toFixed(3) + '  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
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
