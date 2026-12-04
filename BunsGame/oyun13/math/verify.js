#!/usr/bin/env node
/* Hyena Overdue (BG38): validates the actual compressed books and integer lookup weights, independently of the builder
   (structure from BunsGame/oyun9 math/verify.js). A local copy of what Studio checks at upload, plus what only we can check:
     file format / book and CSV agreement and order / every weight a uint64 / payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids; Mystery shares)
     max win reachable and not rarer than the limit (math/ayar.json) / base hit rate / base sd (Studio "Volatility") <= limit
     every book replayed with this file's own copy of the rules: ways with stamp multipliers re-counted from the board, stamp
     values, sticky stamps and their interest, SEIZED tags, seizures and the symbols removed from the reels, the Overdue rate,
     spin wins, BONUS counts and the bonus they start, spin counters, retriggers, the Repo King and Final Notice floors,
     the 5,000x cap and the round total / Mystery: reels 1-2 always BONUS, the top outcome never pays below the price
     sampled books rebuilt by the engine, byte for byte
     node math/verify.js [--modes base,finalnotice]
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
const T = E.T, CAP = E.WINCAP, COLS = 6, ROWS = 5;
const REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'], RANK = Object.fromEntries(REG.map((s, i) => [s, i]));
const SYMS = new Set(REG.concat(['WILD', 'BONUS', 'TAG']));
const PAY = {
  L1: [20, 25, 30, 40], L2: [20, 25, 30, 40], L3: [20, 25, 35, 45], L4: [25, 30, 40, 50], L5: [25, 30, 45, 55],
  H5: [30, 45, 55, 75], H4: [40, 50, 70, 95], H3: [45, 65, 80, 115], H2: [50, 70, 100, 140], H1: [65, 90, 125, 175],
};
const STAMP_START = { base: [2, 3], notice: [2, 3, 5, 10, 25], tow: [2, 3], impound: [2], repo: [2] };
const STAMP_MAX = { impound: 3, repo: 4 };
const SPINS = { tow: 10, impound: 12, repo: 10 }, NEED = { tow: 3, impound: 2, repo: 3 };
const LEVEL = { tow: [0, 3], impound: [0, 4], repo: [5, 6] };
const RATE = { tow: [5, 6, 9, 13], impound: [6, 9, 14, 20, 28], repo: [6, 9] };
const FLOOR = 45000, NOTICE = { level: 2, reels: 3, floor: 1500 }, RETRIGGER = 3, MAX_SPINS = 30;
const KIND_BY_LAMPS = n => (n >= 5 ? 'repo' : n === 4 ? 'impound' : n === 3 ? 'tow' : null);
const TYPES = new Set(['notice', 'reveal', 'win', 'trigger', 'fsTrigger', 'fsSpin', 'interest', 'stick', 'seize', 'seized', 'addSpins', 'topUp', 'wincap', 'fsEnd', 'finalWin']);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
if (!same(PAY, T.pay)) result.errors.push('pay table differs from the rules');
for (const k in STAMP_START) if (!same(STAMP_START[k], T.stamp[k].map(x => x[0]))) result.errors.push('stamp values differ from the rules: ' + k);
if (!same(SPINS, T.spins) || !same(NEED, T.need) || !same(LEVEL, T.level) || !same(RATE, T.rate) || T.floor !== FLOOR || !same(NOTICE, T.notice) ||
    T.retrigger !== RETRIGGER || T.maxSpins !== MAX_SPINS || T.impound.max !== STAMP_MAX.impound || T.repo.max !== STAMP_MAX.repo || T.impound.grow !== 1 || T.repo.grow !== 1)
  result.errors.push('engine constants differ from the rules');
// ways with stamps: for every symbol on reel 1, reels in a row from the left that show it or a stamp (reels 2-6);
// ways = product of the counts, waysX = product over the reels of (symbols + sum of the stamp multipliers)
function paths(board, wm) {
  const out = [];
  for (const sym of REG) {
    if (!board[0].includes(sym)) continue;
    let ways = 1, waysX = 1, n = 0; const cells = [];
    for (let c = 0; c < COLS; c++) {
      let k = 0, kx = 0;
      for (let r = 0; r < ROWS; r++) {
        const s = board[c][r];
        if (s === sym) { k++; kx++; cells.push([c, r]); }
        else if (c > 0 && s === 'WILD') { k++; kx += wm[c * 8 + r]; cells.push([c, r]); }
      }
      if (!k) { while (cells.length && cells[cells.length - 1][0] === c) cells.pop(); break; }
      ways *= k; waysX *= kx; n++;
    }
    if (n < 3) continue;
    const pay = PAY[sym][n - 3];
    out.push({ sym, n, ways, waysX, pay, win: pay * waysX, cells: cells.filter(x => x[0] < n).length });
  }
  out.sort((a, b) => b.win - a.win || RANK[b.sym] - RANK[a.sym]);
  return out;
}

const MYS = { books: 0, firstTwo: 0, counts: {} };
const SIG = { spins: 0, stamped: 0 };
function replay(b, mode, layer, check) {
  const ev = b.events, id = b.id;
  let total = 0, capped = false, kind = null, fsOn = false, left = 0, played = 0, start = 0, floorAdd = 0, reveals = 0;
  let board = null, wilds = null, firstLamps = -1, level = 0, lv0 = 0, got = 0, rate = 1, stuck = {}, notice = null, lastSpin = null, seizures = 0;
  const sticky = () => kind === 'impound' || kind === 'repo';
  // what a free spin owes after its win: stick (new stamps in Impound / Repo King), seize (tags), addSpins (2+ BONUS)
  let due = null;
  const settle = where => { if (due && !capped) check(!due.stick && !due.seize && !due.add, 'missing ' + (due.stick ? 'stick' : due.seize ? 'seize' : 'addSpins') + ' before ' + where + ' ' + id); due = null; };
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    check(TYPES.has(e.type), 'unknown event ' + e.type + ' ' + id);
    if (e.type === 'notice') {
      check(i === 0 && mode === 'finalnotice' && e.level === NOTICE.level && Array.isArray(e.reels) && e.reels.length === NOTICE.reels &&
        e.reels.every((c, k) => c >= 1 && c <= 5 && (k === 0 || c > e.reels[k - 1])), 'Final Notice start ' + id);
      notice = e.reels; level = NOTICE.level; continue;
    }
    if (e.type === 'reveal') {
      reveals++;
      const phase = mode === 'finalnotice' ? 'notice' : fsOn ? kind : 'base';
      check(e.gameType === (fsOn ? 'freegame' : 'basegame') && e.level === level, 'gameType / level ' + id);
      check(Array.isArray(e.board) && e.board.length === COLS && e.board.every(c => c.length === ROWS && c.every(s => SYMS.has(s))), 'board shape ' + id);
      board = e.board; wilds = e.wilds;
      // every seized symbol is gone from the reels
      check(board.every(col => col.every(s => RANK[s] === undefined || RANK[s] >= level)), 'a seized symbol on the reels ' + id);
      const wm = {}, seen = {};
      for (const w of wilds) { check(board[w[0]][w[1]] === 'WILD' && !seen[w[0]], 'stamp list vs board ' + id); seen[w[0]] = 1; wm[w[0] * 8 + w[1]] = w[2]; }
      check(board.flat().filter(s => s === 'WILD').length === wilds.length, 'stamp count ' + id);
      check(same(wilds, wilds.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])), 'stamp order ' + id);
      for (let c = 0; c < COLS; c++) {
        const col = board[c], nb = col.filter(s => s === 'BONUS').length, nw = col.filter(s => s === 'WILD').length, nt = col.filter(s => s === 'TAG').length;
        check(nb <= 1 && nw <= 1 && nt <= 1 && (c > 0 || nw === 0), 'BONUS / stamp / tag per reel ' + id);
        check(e.lamps[c] === nb, 'lamps array ' + id);
        if (!fsOn || level >= LEVEL[kind][1]) check(nt === 0, 'SEIZED tag outside the free spins or above the top level ' + id);
      }
      for (const [c, r, m, st] of wilds) {
        if (sticky() && stuck[c]) {
          check(st === 1 && stuck[c].r === r && stuck[c].m === m, 'sticky stamp moved or changed ' + id);
        } else check(st === 0 && STAMP_START[phase].includes(m), 'stamp value ' + id);
      }
      if (sticky()) for (const c in stuck) check(wilds.some(w => w[0] === +c && w[3] === 1), 'sticky stamp lost ' + id);
      const lamps = e.lamps.reduce((a, x) => a + x, 0);
      if (fsOn && kind === 'repo') check(lamps === 0, 'BONUS in Repo King ' + id);
      if (mode === 'finalnotice') {
        check(lamps === 0 && same(wilds.map(w => w[0]), notice), 'Final Notice stamps on the named reels only ' + id);
      }
      if (reveals === 1) {
        firstLamps = lamps;
        if (mode !== 'finalnotice') check(lamps >= layer.lo && lamps <= layer.hi, 'round is in the wrong layer ' + id);
        check(!!e.mystery === (mode === 'mysterylot'), 'mystery flag ' + id);
        if (mode === 'base') { SIG.spins++; if (wilds.length) SIG.stamped++; }
        if (mode === 'mysterylot') {
          // owner rule (2 Dec 2026): the Mystery spin shows a BONUS on reels 1 and 2 in every outcome
          const two = e.lamps[0] + e.lamps[1]; check(two >= 2, 'Mystery spin without 2 BONUS on reels 1-2 ' + id);
          MYS.books++; if (two >= 2) MYS.firstTwo++; const c = MYS.counts[layer.ad] || (MYS.counts[layer.ad] = {}); c[lamps] = (c[lamps] || 0) + 1;
        }
      }
      rate = fsOn ? RATE[kind][level - lv0] : 1;
      lastSpin = { win: 0, newStamps: wilds.filter(w => w[3] === 0).map(([c, r, m]) => [c, r, m]), tags: board.flat().filter(s => s === 'TAG').length, lamps };
      const want = paths(board, wm), nx = ev[i + 1];
      if (want.length) check(nx && nx.type === 'win', 'missing win event ' + id);
      else check(!nx || nx.type !== 'win', 'win event on a board without a path ' + id);
      lastSpin.want = want;
      if (fsOn) due = { stick: sticky() && lastSpin.newStamps.length > 0, seize: lastSpin.tags > 0, add: kind !== 'repo' && lamps >= 2 };
      continue;
    }
    if (e.type === 'win') {
      const want = lastSpin.want; let raw = 0;
      check(want.length === e.paths.length, 'path count ' + id);
      e.paths.forEach((p, k) => {
        const w = want[k] || {};
        check(p.sym === w.sym && p.n === w.n && p.ways === w.ways && p.waysX === w.waysX && p.pay === w.pay && p.win === w.win && p.cells.length === w.cells, 'path re-price ' + id);
        raw += w.win || 0;
      });
      check(e.raw === raw && e.rate === rate && e.spinWin === raw * rate, 'spin win / Overdue rate ' + id);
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
      kind = e.kind; fsOn = true; left = SPINS[kind]; played = 0; start = total; [lv0] = LEVEL[kind]; level = lv0; got = 0; stuck = {};
      check(e.spins === left && e.level === lv0 && e.need === NEED[kind] && e.maxLevel === LEVEL[kind][1] && e.rate === RATE[kind][0], 'bonus entry state ' + id);
      continue;
    }
    if (e.type === 'fsSpin') {
      settle('the next spin');
      left--; played++; check(fsOn && e.n === played && e.left === left && left >= 0, 'spin counter ' + id);
      // sticky stamps grow before every free spin after the first
      const has = Object.keys(stuck).length, nx = ev[i + 1];
      if (sticky() && played > 1 && has) check(nx && nx.type === 'interest', 'missing interest ' + id);
      else check(!nx || nx.type !== 'interest', 'interest without sticky stamps ' + id);
      continue;
    }
    if (e.type === 'interest') {
      const want = [];
      for (const c of Object.keys(stuck).map(Number).sort((a, b) => a - b)) { const s = stuck[c]; s.m = Math.min(STAMP_MAX[kind], s.m + 1); want.push([c, s.r, s.m]); }
      check(sticky() && same(e.stamps, want), 'interest growth ' + id);
      continue;
    }
    if (e.type === 'stick') {
      check(sticky() && same(e.stamps, lastSpin.newStamps) && lastSpin.newStamps.length > 0, 'stick ' + id);
      for (const [c, r, m] of e.stamps) stuck[c] = { r, m };
      check(due && due.stick && !capped, 'unexpected stick ' + id); if (due) due.stick = false;
      continue;
    }
    if (e.type === 'seize') {
      check(fsOn && lastSpin.tags > 0 && e.cells.length === lastSpin.tags && e.need === NEED[kind], 'seize ' + id);
      got += lastSpin.tags; check(e.got === got, 'tag count ' + id);
      check(due && due.seize && !due.stick && !capped, 'seize out of order ' + id); if (due) due.seize = false;
      const out = [];
      while (got >= NEED[kind] && level < LEVEL[kind][1]) { got -= NEED[kind]; out.push({ sym: REG[level], level: level + 1, got }); level++; }
      for (let k = 0; k < out.length; k++) {
        const s = ev[i + 1 + k];
        check(s && s.type === 'seized' && s.sym === out[k].sym && s.level === out[k].level && s.got === out[k].got && s.rate === RATE[kind][out[k].level - lv0], 'seizure ' + id);
      }
      const after = ev[i + 1 + out.length]; check(!after || after.type !== 'seized', 'extra seizure ' + id);
      seizures += out.length;
      if (level >= LEVEL[kind][1]) got = 0;
      i += out.length;
      continue;
    }
    if (e.type === 'seized') { check(false, 'seizure without tags ' + id); continue; }
    if (e.type === 'addSpins') {
      const add = Math.max(0, Math.min(RETRIGGER, MAX_SPINS - played - left));
      check(fsOn && kind !== 'repo' && lastSpin.lamps >= 2 && e.add === add && e.cells.length === lastSpin.lamps, 'retrigger ' + id);
      check(due && due.add && !due.stick && !due.seize && !capped, 'retrigger out of order ' + id); if (due) due.add = false;
      left += add; check(e.left === left && played + left <= MAX_SPINS, 'retrigger state ' + id);
      continue;
    }
    if (e.type === 'topUp') {
      settle('the floor');
      if (mode === 'finalnotice') check(e.kind === 'notice' && !capped && e.from === total && total < NOTICE.floor && e.to === NOTICE.floor && e.add === NOTICE.floor - total, 'Final Notice floor ' + id);
      else check(e.kind === 'repo' && kind === 'repo' && !capped && left === 0 && e.from === total && total < FLOOR && e.to === FLOOR && e.add === FLOOR - total, 'Repo King floor ' + id);
      floorAdd = e.add; total = e.to; continue;
    }
    if (e.type === 'wincap') { check(capped && e.win === CAP, 'wincap ' + id); total = CAP; continue; }
    if (e.type === 'fsEnd') {
      settle('the bonus end');
      check(fsOn && e.kind === kind && e.spins === played && (capped || left === 0) && e.win === total - start && e.level === level, 'bonus end ' + id);
      if (kind === 'repo') check(total >= FLOOR, 'Repo King below its floor ' + id);
      continue;
    }
    if (e.type === 'finalWin') { check(i === ev.length - 1 && e.win === total && e.win === b.payoutMultiplier && e.win <= CAP, 'round total ' + id); }
  }
  // the BONUS count of the opening spin decides the bonus, and nothing else does
  const want = mode === 'finalnotice' ? null : KIND_BY_LAMPS(firstLamps);
  check(kind === want || (capped && !kind && reveals === 1), 'bonus kind vs BONUS count ' + id);
  if (mode === 'finalnotice') check(total >= NOTICE.floor, 'Final Notice below its floor ' + id);
  if (mode === 'mysterylot') check(!!kind, 'Mystery without a bonus ' + id);
  // every seizure the rules allow happened (the level reached matches the tags collected)
  const end = ev.find(x => x.type === 'fsEnd');
  return { kind: end ? end.kind : null, bonusWin: end ? end.win : 0, floor: floorAdd, seizures };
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
    if (m.name === 'mysterylot') for (const s of layerShare) check(Math.abs(s.pct - T.mystery[s.ad] * 100) < 0.0005, 'Mystery share ' + s.ad);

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
      if (m.name === 'mysterylot') (mysteryRows[layerOf(b.id).ad] = mysteryRows[layerOf(b.id).ad] || []).push([b.payoutMultiplier / 100, Number(r.weight)]);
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
      if (kind === 'repo') check(s.min >= E.MODES.mysterylot.cost * 100, 'Repo King round below the Mystery price');
    }
    let mystery;
    if (m.name === 'mysterylot') {
      mystery = {};
      for (const [k, a] of Object.entries(mysteryRows)) {
        a.sort((p, q) => p[0] - q[0]); let s = 0, below = 0; for (const [p, w] of a) { s += w; if (p < m.cost) below += w; }
        const q = f => { let c = 0; for (const [p, w] of a) { c += w; if (c >= f * s) return p; } };
        mystery[k] = { minX: a[0][0], q10X: q(0.1), medianX: q(0.5), belowPricePct: +(100 * below / s).toFixed(3) };
      }
      check(mystery.repo.belowPricePct === 0 && mystery.repo.minX >= m.cost, 'Mystery top outcome pays below the price');
      check(mystery.repo.q10X >= 1.5 * m.cost, 'Mystery top outcome p10 below 1.5x the price');
    }
    let mysteryFirstTwo;
    if (m.name === 'mysterylot') {
      mysteryFirstTwo = { books: MYS.books, withTwoOnReels12: MYS.firstTwo, bonusCountByResult: MYS.counts };
      if (!(MYS.books === n && MYS.firstTwo === n)) errors.push('Mystery books without 2 BONUS on reels 1-2');
    }
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, mysteryFirstTwo, rtp, hitPct: pct(hitW, W), sdX: +sd.toFixed(3), maxWin: CAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, layers: layerShare, bonuses, mystery, examples, errors };
    console.log(m.name.padEnd(12) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  sd ' + sd.toFixed(3) + '  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
  }
  if (SIG.spins) { result.signatureStamp = { baseBooks: SIG.spins, withStamp: SIG.stamped }; }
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
