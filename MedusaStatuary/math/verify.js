#!/usr/bin/env node
/* Medusa Statuary — validates the actual compressed books and integer lookup weights, independently of the builder
   (a local stand-in for the Stake Engine Studio checks plus our own rules):
   - file format, book / CSV agreement and order, uint64 weights, payouts inside the max win;
   - RTP recomputed from the CSV in integer math: inside the brand band in every mode, spread between modes;
   - every layer's share of the table equals the engine's exact probability; Mystery shares exact;
   - max win reached by a natural round in every mode and not rarer than the limit; base hit rate;
   - every round replayed from its events with its OWN rule code: board shape, one BONUS per column on the paid spin only,
     BONUS held through the respins, statues tracked from event to event (a statue keeps its symbol and plinth until it
     climbs), every line re-priced with an independent window evaluator (best window per line, statue plinths summed),
     one new statue per paying run taken from its fresh symbols, climbs, respin / bonus counters, bonus openings (Stone
     Garden 2 stone WILDs on separate columns, Gorgon Glare one stone WILD column, Unveiled the middle row), Unveiled's
     floor, win cap, bonus and round totals; sampled books (and every max win) rebuilt by the engine byte for byte;
   - Mystery: columns 1-2 show 2 BONUS in every book (empty outcome exactly 2); every outcome's floor figures from the table; the top outcome never pays below the Mystery price.
   Writes math/validation.json; prints "All checks passed." only on a full verification with no error.
     node math/verify.js [--modes base,garden]                                                                       */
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
const BANT = AYAR.bant;
const result = { checkedAt: new Date().toISOString(), fullVerification: !only, engineSha256: sha(path.join(ROOT, 'engine.js')), rtpBand: BANT, modes: {}, errors: [] };
if (!fs.existsSync(path.join(ROOT, 'game/engine.js')) || sha(path.join(ROOT, 'engine.js')) !== sha(path.join(ROOT, 'game/engine.js'))) result.errors.push('engine.js and game/engine.js differ');
if (build.scale !== 1) result.errors.push('the build was scaled: a reduced build is a pipeline test, not a release');
const pct = (n, d) => Number(n * 100000000n / d) / 1000000;

// ---------------- the rules, written again on their own ----------------
const T = E.T, C = 6, R = 5, REG = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'], LADDER = T.ladder, CAP = 1000000;
const SYMS = new Set([...REG, 'W', 'S']);
const TYPES = new Set(['mystery', 'glance', 'reveal', 'win', 'petrify', 'spinEnd', 'trigger', 'fsTrigger', 'floor', 'wincap', 'fsEnd', 'finalWin']);
const BONUS_OF = n => (n >= 5 ? 'unveiled' : n === 4 ? 'glare' : n === 3 ? 'garden' : null);
const CLIMB = { base: 1, glance: 1, garden: 1, glare: 1, unveiled: 2 };
const RESPINS = { garden: 3, glare: 3, unveiled: 4 };
const FLOOR = { unveiled: 30000 };
const cellsOf = line => { const out = []; if (line < R) for (let c = 0; c < C; c++) out.push([c, line]); else for (let r = 0; r < R; r++) out.push([line - R, r]); return out; };
// every window of 3+ cells: all WILD (pays as H1) or one regular symbol with WILDs; holds a fresh cell; win = pay x (sum of
// the statue plinths inside, or 1); the line pays its best window (equal wins: the higher symbol)
function evalBoard(g, st) {
  const out = [];
  for (let line = 0; line < R + C; line++) {
    const cells = cellsOf(line), L = cells.length; let best = null;
    for (let n = L; n >= 3; n--) for (let a = 0; a + n <= L; a++) {
      const w = cells.slice(a, a + n), syms = w.map(([c, r]) => g[c][r]);
      if (syms.includes('S')) continue;
      const reg = [...new Set(syms.filter(s => s !== 'W'))];
      if (reg.length > 1) continue;
      const sym = reg.length ? reg[0] : 'H1';
      if (!w.some(([c, r]) => !st[c][r])) continue;
      let M = 0; for (const [c, r] of w) M += st[c][r];
      const pay = T.pay[sym][n - 3], win = pay * (M || 1);
      if (!best || win > best.win || (win === best.win && REG.indexOf(sym) > REG.indexOf(best.sym))) best = { line, sym, n, pay, mult: M || 1, win, cells: w };
    }
    if (best) out.push(best);
  }
  return out;
}
const allowed = state => new Set(LADDER.filter((v, i) => T.plinth[state][i] > 0));
const upk = (v, k) => LADDER[Math.min(LADDER.length - 1, LADDER.indexOf(v) + k)];

function replay(b, mode, layerKey, check) {
  const id = b.id, ev = b.events;
  let i = 0, total = 0, capped = false;
  const want = t => { const e = ev[i]; check(!!e && e.type === t, `expected ${t} at event ${i} (${e && e.type}) ` + id); return e; };
  for (const e of ev) check(TYPES.has(e.type), 'unknown event ' + e.type + ' ' + id);
  if (mode === 'mystery') { const e = want('mystery'); check(e.kind === layerKey && e.index === E.T.mystery.kinds.indexOf(layerKey), 'mystery outcome / layer ' + id); i++; }
  let glanceRow = -1;
  if (mode === 'glance') { const e = want('glance'); check(T.glanceRows.includes(e.row), 'glance row ' + id); glanceRow = e.row; i++; }
  // plays one board (base round or bonus) from the events; returns { win, steps, bonus: n, statues }
  function board(state, fs, stones) {
    const g = [], st = []; for (let c = 0; c < C; c++) { g.push(new Array(R).fill('')); st.push(new Array(R).fill(0)); }
    for (const s of stones) { g[s.c][s.r] = s.sym; st[s.c][s.r] = s.mult; }
    let win = 0, steps = 0, left = fs ? RESPINS[state] : 0, nBonus = 0;
    const held = [];
    while (true) {
      let free = 0; for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) if (!st[c][r] && g[c][r] !== 'S') free++;
      if (!free) break;
      const e = want('reveal'); if (!e) return { win, steps, nBonus };
      i++;
      check(e.gameType === (fs ? 'freegame' : 'basegame') && e.step === steps, 'reveal type/step ' + id);
      check(Array.isArray(e.board) && e.board.length === C && e.board.every(col => col.length === R && col.every(s => SYMS.has(s))), 'board shape ' + id);
      check(Array.isArray(e.plinths) && e.plinths.length === C && e.plinths.every((col, c) => col.length === R && col.every((v, r) => v === st[c][r])), 'plinths differ from the tracked statues ' + id);
      for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) if (st[c][r]) check(e.board[c][r] === g[c][r], 'a statue changed its symbol ' + id);
      const sCells = []; for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) if (e.board[c][r] === 'S') sCells.push([c, r]);
      if (steps === 0) {
        if (fs || mode === 'glance') check(sCells.length === 0, 'BONUS where none can land ' + id);
        else {
          for (let c = 0; c < C; c++) check(sCells.filter(x => x[0] === c).length <= 1, 'two BONUS on one column ' + id);
          check(JSON.stringify(e.bonus) === JSON.stringify(sCells) && Array.isArray(e.bonusPerCol) && e.bonusPerCol.every((v, c) => v === (sCells.some(x => x[0] === c) ? 1 : 0)), 'BONUS fields ' + id);
          held.push(...sCells); nBonus = sCells.length;
        }
        if (glanceRow >= 0) for (let c = 0; c < C; c++) check(e.board[c][glanceRow] === 'W', 'One Glance row is not all WILD ' + id);
      } else check(sCells.length === held.length && held.every(([c, r]) => e.board[c][r] === 'S'), 'BONUS not held through the respins ' + id);
      for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) g[c][r] = e.board[c][r];
      if (fs) { left--; check(e.left === left, 'respin count ' + id); }
      steps++;
      const lines = evalBoard(g, st);
      if (!lines.length) { if (!fs || left <= 0) break; continue; }
      const w = want('win'); if (!w) return { win, steps, nBonus };
      i++;
      check(w.lines.length === lines.length, 'line count ' + id);
      let sw = 0;
      lines.forEach((l, k) => { const x = w.lines[k] || {};
        check(x.line === l.line && x.sym === l.sym && x.n === l.n && x.pay === l.pay && x.mult === l.mult && x.win === l.win && JSON.stringify(x.cells) === JSON.stringify(l.cells), 'line re-price mismatch ' + id);
        sw += l.win; });
      check(w.spinWin === sw, 'spin win ' + id);
      let pay = sw; if (total + win + pay >= CAP) { pay = CAP - total - win; capped = true; }
      check(w.paid === pay && w.total === total + win + pay, 'paid / running total ' + id);
      win += pay;
      if (capped) return { win, steps, nBonus };
      const p = want('petrify'); if (!p) return { win, steps, nBonus };
      i++;
      // one new statue per paying run, taken from that run's fresh symbols; statues of the paying runs climb once
      const stones = new Map(), climbs = new Map();
      w.lines.forEach(l => {
        check(Array.isArray(l.stone) && l.cells.some(([c, r]) => c === l.stone[0] && r === l.stone[1]) && !st[l.stone[0]][l.stone[1]], 'stone is not a fresh cell of its run ' + id);
        if (l.stone) stones.set(l.stone[0] * R + l.stone[1], l.stone);
        for (const [c, r] of l.cells) if (st[c][r]) climbs.set(c * R + r, [c, r]);
      });
      check(p.cells.length === stones.size && p.cells.every(x => stones.has(x.c * R + x.r) && x.sym === g[x.c][x.r] && allowed(state).has(x.mult)), 'new statues ' + id);
      check(p.climbs.length === climbs.size && p.climbs.every(x => climbs.has(x.c * R + x.r) && x.from === st[x.c][x.r] && x.to === upk(x.from, CLIMB[state])), 'climbs ' + id);
      for (const x of p.climbs) st[x.c][x.r] = x.to;
      for (const x of p.cells) st[x.c][x.r] = x.mult;
      if (fs) left = RESPINS[state];
    }
    const statues = []; for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) if (st[c][r]) statues.push({ c, r, sym: g[c][r], mult: st[c][r] });
    return { win, steps, nBonus, statues };
  }
  const r0 = board(mode === 'glance' ? 'glance' : 'base', false, []);
  total += r0.win;
  if (mode === 'glance') check(r0.win > 0, 'One Glance paid nothing ' + id);
  // layer: the paid spin's BONUS count
  if (mode === 'base' || mode === 'hiss') check(BONUS_OF(r0.nBonus) === (layerKey === 'none' ? null : layerKey), 'round is in the wrong layer ' + id);
  if (mode === 'mystery') check(BONUS_OF(r0.nBonus) === (layerKey === 'none' ? null : layerKey) && (layerKey !== 'unveiled' || r0.nBonus === 5), 'Mystery BONUS count ' + id);
  // owner rule (2 Dec 2026): every Mystery spin shows a BONUS on columns 1 and 2; the empty outcome stops at exactly 2
  if (mode === 'mystery') { const r = ev.find(e => e.type === 'reveal'); check(r && r.bonusPerCol && r.bonusPerCol[0] + r.bonusPerCol[1] >= 2 && (layerKey !== 'none' || r0.nBonus === 2), 'Mystery: fewer than 2 BONUS on columns 1-2 (or the empty outcome is not exactly 2) ' + id); }
  if (mode === 'garden' || mode === 'glare') check(BONUS_OF(r0.nBonus) === mode && r0.nBonus === { garden: 3, glare: 4 }[mode], 'bought bonus opens with the wrong BONUS count ' + id);
  if (capped) { want('wincap'); i++; }
  else {
    if (r0.win > 0) { const e = want('spinEnd'); check(e && e.win === r0.win && e.steps === r0.steps, 'spinEnd ' + id); i++; }
    const kind = BONUS_OF(r0.nBonus);
    if (kind && mode !== 'glance') {
      const t = want('trigger'); check(t && t.kind === kind, 'trigger ' + id); i++;
      const f = want('fsTrigger'); i++;
      const s = (f && f.statues) || [];
      check(f && f.kind === kind && f.respins === RESPINS[kind] && s.every(x => x.sym === 'W' && allowed(kind).has(x.mult)), 'bonus opening ' + id);
      if (kind === 'garden') check(s.length === 2 && s[0].c !== s[1].c, 'Stone Garden opening ' + id);
      if (kind === 'glare') check(s.length === 5 && s.every(x => x.c === s[0].c) && [1, 2, 3, 4].includes(s[0].c), 'Gorgon Glare opening ' + id);
      if (kind === 'unveiled') check(s.length === 6 && s.every(x => x.r === 2), 'Unveiled opening ' + id);
      const rb = board(kind, true, s);
      let fw = rb.win;
      if (!capped && FLOOR[kind] && fw < FLOOR[kind]) { const fl = want('floor'); check(fl && fl.from === fw && fl.to === Math.min(FLOOR[kind], CAP - total), 'floor ' + id); i++; fw = Math.min(FLOOR[kind], CAP - total); if (total + fw >= CAP) capped = true; }
      if (capped) { want('wincap'); i++; }
      const end = want('fsEnd'); check(end && end.kind === kind && end.win === fw && end.steps === rb.steps, 'bonus end ' + id); i++;
      total += fw;
    }
  }
  const fin = want('finalWin'); check(fin && i === ev.length - 1 && fin.win === Math.min(CAP, total) && fin.win === b.payoutMultiplier, 'round total ' + id);
  const ft = ev.find(e => e.type === 'fsTrigger'), fe = ev.find(e => e.type === 'fsEnd');
  return { kind: ft ? ft.kind : null, bonusWin: fe ? fe.win : 0 };
}

(async () => {
  for (const m of index.modes) {
    if (only && !only.includes(m.name)) continue;
    const mode = m.name, errors = [], check = (ok, message) => { if (!ok && errors.length < 30 && !errors.includes(message)) errors.push(message); };
    check(!!E.MODES[mode] && m.cost === E.MODES[mode].cost, 'mode/cost mismatch');
    for (const k of ['events', 'weights']) check(typeof m[k] === 'string' && path.basename(m[k]) === m[k] && fs.existsSync(path.join(OUT, m[k])), 'invalid index path ' + k);
    if (errors.length) { result.modes[mode] = { passed: false, errors }; continue; }
    const S = E.strataFor(mode), shares = E.strataShares(mode), layerOf = id => Math.floor((id - 1) / E.STEP);
    const rows = fs.readFileSync(path.join(OUT, m.weights), 'utf8').trim().split('\n').map((l, k) => {
      const p = l.trim().split(','); check(p.length === 3 && p.every(x => /^\d+$/.test(x)), 'invalid CSV row ' + k);
      return { id: Number(p[0]), weight: BigInt(p[1]), payout: Number(p[2]) };
    });
    const ids = new Set(), Wl = S.map(() => 0n); let W = 0n, WP = 0n, capW = 0n, hitW = 0n, prev = 0;
    for (const r of rows) {
      check(Number.isSafeInteger(r.id) && !ids.has(r.id) && r.id > prev, 'duplicate/unordered id ' + r.id); ids.add(r.id); prev = r.id;
      check(r.weight > 0n && r.weight <= U64, 'weight outside uint64 ' + r.id);
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= CAP, 'invalid payout ' + r.id);
      const k = layerOf(r.id); check(k >= 0 && k < S.length, 'id outside every layer ' + r.id);
      W += r.weight; WP += r.weight * BigInt(r.payout); if (r.payout === CAP) capW += r.weight; if (r.payout) hitW += r.weight; if (k < S.length) Wl[k] += r.weight;
    }
    check(W <= U64, 'total weight exceeds uint64');
    const lo = BigInt(Math.round(BANT[0] * 10000)), hi = BigInt(Math.round(BANT[1] * 10000)), den = W * BigInt(m.cost) * 100n;
    check(WP * 1000000n >= den * lo && WP * 1000000n <= den * hi, 'RTP outside ' + BANT[0] + '%-' + BANT[1] + '%');
    const rtp = Number(WP * 100000000n / den) / 1000000;
    check(!!build.modes[mode] && Math.abs(rtp - build.modes[mode].rtp) < 0.0006, 'report RTP mismatch');
    check(capW > 0n && capW * BigInt(AYAR.maksKazanc.enSeyrek) >= W, 'max win unavailable or rarer than 1 in ' + AYAR.maksKazanc.enSeyrek);
    if (mode === AYAR.tabanMod) check(hitW * BigInt(AYAR.tabanIsabet) >= W, 'base hit rate below 1 in ' + AYAR.tabanIsabet);
    const layerShare = S.map((s, k) => ({ key: s.key, pct: pct(Wl[k], W), want: +(shares[k] * 100).toFixed(6) }));
    for (const s of layerShare) check(Math.abs(s.pct - s.want) < 0.0005, 'layer share mismatch ' + s.key + ' (' + s.pct + '% in the table, ' + s.want + '% by the rules)');

    const kinds = {}, examples = {}, outcome = S.map(() => []); let n = 0, engineSamples = 0;
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(OUT, m.events)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      const b = JSON.parse(line), r = rows[n];
      check(!!r && b.id === r.id && b.payoutMultiplier === r.payout, 'book/CSV/order mismatch at ' + n);
      check(Array.isArray(b.events) && b.events.length > 0 && b.events[b.events.length - 1].type === 'finalWin' && b.events[b.events.length - 1].win === b.payoutMultiplier, 'finalWin mismatch ' + b.id);
      if (!r) { n++; continue; }
      if (n % 500 === 0 || b.payoutMultiplier === CAP) { engineSamples++; check(JSON.stringify(E.playRound(mode, b.id)) === line, 'book differs from the deterministic engine ' + b.id); }
      const k = layerOf(b.id);
      const x = replay(b, mode, S[k] ? S[k].key : null, check);
      if (mode === 'mystery') outcome[k].push([b.payoutMultiplier / 100, r.weight]);
      if (x.kind) { const s = kinds[x.kind] || (kinds[x.kind] = { weight: 0n, win: 0n }); s.weight += r.weight; s.win += r.weight * BigInt(x.bonusWin); if (!examples[x.kind]) examples[x.kind] = b.id; }
      if (!examples.loss && !b.payoutMultiplier) examples.loss = b.id;
      if (!examples.win && b.payoutMultiplier > 0 && !x.kind) examples.win = b.id;
      if (!examples.maxWin && b.payoutMultiplier === CAP) examples.maxWin = b.id;
      n++;
    }
    check(n === rows.length, 'book and CSV row counts differ');
    const bonuses = {};
    for (const [kind, s] of Object.entries(kinds)) {
      const meanWinX = Number(s.win * 10000n / (s.weight * 100n)) / 10000;
      bonuses[kind] = { meanWinX, oneIn: Number(W * 100n / s.weight) / 100 };
      const expected = build.modes[mode].bonuses[kind];
      check(!!expected && Math.abs(expected.meanWinX - meanWinX) < 0.002, 'bonus report mismatch ' + kind);
    }
    const res = result.modes[mode] = { passed: false, books: n, engineSamples, rtp, hitPct: pct(hitW, W), maxWin: CAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, layers: layerShare, bonuses, examples, errors };
    if (mode === 'mystery') {
      const price = AYAR.mystery.fiyat;
      res.outcomes = Object.fromEntries(S.map((s, k) => {
        const a = outcome[k].sort((p, q) => p[0] - q[0]); let w = 0n, below = 0n; for (const [p, x] of a) { w += x; if (p < price) below += x; }
        const q = f => { let c = 0n; const lim = BigInt(Math.ceil(Number(w) * f)); for (const [p, x] of a) { c += x; if (c >= lim) return p; } return a[a.length - 1][0]; };
        return [s.key, { minX: a[0][0], p10X: q(0.1), medianX: q(0.5), belowPricePct: pct(below, w) }];
      }));
      const top = res.outcomes[AYAR.mystery.ustSonuc];
      check(top.belowPricePct === 0 && top.minX >= price, 'Mystery top outcome pays below the price');
      check(top.p10X >= AYAR.mystery.p10Hedef, 'Mystery top outcome p10 below ' + AYAR.mystery.p10Hedef + 'x');
    }
    res.passed = !errors.length;
    console.log(mode.padEnd(8) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
  }
  if (!only && index.modes.length !== Object.keys(E.MODES).length) result.errors.push('not all modes published');
  for (const [k, v] of Object.entries(build.checks || {})) if (!v) result.errors.push('report check failed: ' + k);
  const rtps = Object.values(result.modes).map(x => x.rtp).filter(x => x !== undefined);
  if (!only && rtps.length && Math.max(...rtps) - Math.min(...rtps) > AYAR.modFarki) result.errors.push('RTP differs by more than ' + AYAR.modFarki + '% between modes');
  result.passed = !result.errors.length && Object.values(result.modes).every(x => x.passed);
  fs.writeFileSync(path.join(__dirname, 'validation.json'), JSON.stringify(result, null, 2));
  if (result.errors.length) console.log(result.errors.join('\n'));
  console.log(result.passed && !only ? 'All checks passed.' : result.passed ? 'Checked modes passed (partial verification: not a release gate).' : 'Some checks failed.');
  process.exitCode = result.passed ? 0 : 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
