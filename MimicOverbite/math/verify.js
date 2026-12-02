#!/usr/bin/env node
/* Mimic Overbite: validates the compressed books and integer lookup weights independently of the builder (template
   kits/sablon-oyun/math/verify.js, game part rewritten for this engine). A local copy of what Studio checks at upload plus
   what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids; Mystery shares exact)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate · Gold Crown never pays 0
     every book replayed with independent code: clusters found again on the board (flood fill), pays, the tooth sums,
     every bite, every tumble (gravity + new symbols), the next drop holds no cluster, padlock counts and bonus kind,
     spin counters, retriggers, the jaw rows, bonus and round totals · sampled books rebuilt by the engine, byte for byte
   Also writes math/oynaklik.json: the weighted standard deviation of the payout (x bet) of every lookup table
   (Studio "Volatility" = this figure for the base table; AW has no target, it is reported).
     node math/verify.js [--modes base,feed]
   Prints "All checks passed." only on a full verification with no error.                                           */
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
if (build.simsScale !== 1) result.errors.push('the build used --scale ' + build.simsScale + ': a reduced build is a pipeline test, not a release');
// v0.5.0 (the owner, 2 Dec): every Mystery buy spin shows a padlock in BOTH of the first two columns; nothing = exactly 2
// (replaces the v0.2.0 rule "nothing shows 0-2 padlocks with the base game's natural odds")
const ILK_IKI = { books: 0, ok: 0, none: 0, noneTwo: 0 };
const pct = (n, d) => Number(n * 100000000n / d) / 1000000;

// ---------------- game-specific: the rules written again, without the engine's code ----------------
const COLS = 7, CAP = 1000000, MINC = 5, LADDER = [1, 2, 3, 5, 10, 25, 50, 100, 250, 500];
const PAYING = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'], SIZE_FROM = [5, 6, 7, 8, 10, 13, 17, 21];
const PAY = E.T.pay, FS = E.T.fs, RETRIGGER = 5, MAX_SPINS = 30, CROWNS = E.T.crown.v;
const TYPES = new Set(['reveal', 'clusterWin', 'bite', 'tumble', 'spinEnd', 'fsTrigger', 'jawOpen', 'fsSpin', 'retrigger', 'fsEnd', 'mystery', 'crown', 'wincap', 'finalWin', 'overtime', 'floorTopUp']);
// v0.5.0: Open Wide from the Mystery Chest never ends under 300x the bet (round total): one extra spin at a time
const MYSTERY_FLOOR = 30000, FLOOR_SPINS = 100;
const OVERTIME = { books: 0, withExtra: 0, extraSpins: 0, maxExtra: 0, topUps: 0, minTotal: Infinity };
const payFor = (sym, n) => { let k = SIZE_FROM.length - 1; while (n < SIZE_FROM[k]) k--; return PAY[sym][k]; };
const climb = (v, k, top) => { if (v >= top) return v; let i = LADDER.indexOf(v); let j = Math.min(i + k, LADDER.length - 1); while (LADDER[j] > top) j--; return LADDER[j]; };
// clusters of the board g[c][r]: 4-neighbour flood fill per paying symbol, Wild joins, at least one paying symbol
function clustersOf(g) {
  const R = g[0].length, out = [];
  for (const s of PAYING) {
    const seen = new Set();
    for (let c = 0; c < COLS; c++) for (let r = 0; r < R; r++) {
      if (g[c][r] !== s || seen.has(c * 16 + r)) continue;
      const comp = [], todo = [[c, r]]; seen.add(c * 16 + r);
      while (todo.length) {
        const [x, y] = todo.pop(); comp.push([x, y]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || nx >= COLS || ny < 0 || ny >= R) continue;
          const t = g[nx][ny], k = nx * 16 + ny;
          if (!seen.has(k) && (t === s || t === 'W')) { seen.add(k); todo.push([nx, ny]); }
        }
      }
      if (comp.length >= MINC) { comp.sort((a, b) => a[0] - b[0] || a[1] - b[1]); out.push({ sym: s, cells: comp }); }
    }
  }
  return out;
}
const key = cells => cells.map(([c, r]) => c + ':' + r).join(',');

function replay(b, mode, layer, check) {
  const ev = b.events, id = b.id;
  let i = 0, total = 0, capped = false;
  const T = () => ev[i];
  const want = (type, msg) => { check(ev[i] && ev[i].type === type, (msg || 'expected ' + type) + ' at event ' + i + ' of ' + id); return ev[i]; };
  for (const e of ev) check(TYPES.has(e.type), 'unknown event ' + e.type + ' ' + id);
  // one spin from its reveal; returns { win, locks, capped }
  function spin(st) {
    const r0 = want('reveal'); if (!r0 || r0.type !== 'reveal') return null; i++;
    check(r0.gameType === st.gameType && r0.rows === st.rows && r0.board.length === COLS && r0.board.every(col => col.length === st.rows), 'reveal shape ' + id);
    check(JSON.stringify(r0.teeth) === JSON.stringify(st.teeth), 'teeth shown at the reveal ' + id);
    let g = r0.board.map(col => col.slice());
    const locks = []; g.forEach((col, c) => col.forEach((s, r) => { if (s === 'S') locks.push([c, r]); }));
    check(key(locks) === key(r0.locks.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])) && g.every(col => col.filter(s => s === 'S').length <= 1), 'padlocks ' + id);
    check(g.every(col => col.every(s => PAYING.includes(s) || s === 'W' || s === 'S')), 'unknown symbol ' + id);
    if (st.sure) check(clustersOf(g).length > 0, 'Gold Crown drop without a cluster ' + id);
    let spinWin = 0, steps = 0, cap = false;
    for (;;) {
      const cl = clustersOf(g);
      if (!cl.length) break;
      steps++;
      const e = want('clusterWin'); if (!e || e.type !== 'clusterWin') return null; i++;
      check(e.step === steps && e.clusters.length === cl.length, 'cluster count ' + id);
      let stepWin = 0, bitten = new Set();
      const got = e.clusters.map(x => ({ x, k: x.sym + '|' + key(x.cells.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])) }));
      for (const c of cl) {
        const m = got.find(o => o.k === c.sym + '|' + key(c.cells)); check(!!m, 'cluster not found again ' + id); if (!m) continue;
        const cols = [...new Set(c.cells.map(x => x[0]))].sort((a, b) => a - b), mult = cols.reduce((a, x) => a + st.teeth[x], 0), base = payFor(c.sym, c.cells.length);
        check(m.x.size === c.cells.length && JSON.stringify(m.x.cols) === JSON.stringify(cols) && m.x.base === base && m.x.mult === mult && m.x.win === base * mult, 'cluster pay / tooth sum ' + id);
        stepWin += base * mult; cols.forEach(x => bitten.add(x));
      }
      spinWin += stepWin;
      check(e.stepWin === stepWin && e.spinWin === spinWin, 'step / spin win ' + id);
      if (st.before + spinWin >= CAP) { cap = true; break; }
      const bt = want('bite'); if (!bt || bt.type !== 'bite') return null; i++;
      const ups = [...bitten].sort((a, b) => a - b).map(c => { const from = st.teeth[c], to = climb(from, st.step, st.top); st.teeth[c] = to; return { col: c, from, to }; });
      check(bt.step === steps && JSON.stringify(bt.ups) === JSON.stringify(ups) && JSON.stringify(bt.teeth) === JSON.stringify(st.teeth), 'bite ' + id);
      if (steps >= E.T.maxSteps) break;
      const tu = want('tumble'); if (!tu || tu.type !== 'tumble') return null; i++;
      const removed = new Set(); for (const c of cl) for (const [x, y] of c.cells) removed.add(x * 16 + y);
      const rem = tu.removed.map(([x, y]) => x * 16 + y);
      check(rem.length === removed.size && rem.every(k => removed.has(k)), 'tumble removed cells ' + id);
      g = g.map((col, c) => { const keep = col.filter((_, r) => !removed.has(c * 16 + r)); const d = tu.drop[c]; check(d.length === st.rows - keep.length && d.every(s => PAYING.includes(s) || s === 'W'), 'tumble drop ' + id); return d.concat(keep); });
    }
    if (spinWin > 0) { const se = want('spinEnd'); if (se && se.type === 'spinEnd') { check(se.win === Math.min(spinWin, CAP - st.before) && se.steps === steps, 'spin end ' + id); i++; } }
    return { win: cap ? CAP - st.before : spinWin, locks: locks.length, ilkIki: g[0].filter(s => s === 'S').length + g[1].filter(s => s === 'S').length, capped: cap };
  }
  function free(kind, before, floor) {
    const K = FS[kind], e = want('fsTrigger'); if (!e || e.type !== 'fsTrigger') return null; i++;
    const st = { gameType: 'freegame', rows: 6, teeth: new Array(COLS).fill(K.start), step: K.step, top: K.top, before };
    check(e.kind === kind && e.spins === K.spins && e.step === K.step && JSON.stringify(e.teeth) === JSON.stringify(st.teeth), 'bonus entry ' + id);
    if (K.rows > 6) { const j = want('jawOpen'); if (j && j.type === 'jawOpen') { check(j.from === 6 && j.to === K.rows, 'jaw at entry ' + id); i++; } st.rows = K.rows; }
    let left = K.spins, n = 0, win = 0, cap = false, extra = 0;
    for (;;) {
      if (left <= 0) {
        if (!floor || before + win >= floor) break;
        if (extra >= FLOOR_SPINS) {
          const t = want('floorTopUp'); if (!t || t.type !== 'floorTopUp') return null; i++;
          check(t.add === floor - before - win && t.total === floor, 'floor top-up ' + id); win += t.add; OVERTIME.topUps++; break;
        }
        extra++; left = 1;
        const o = want('overtime'); if (!o || o.type !== 'overtime') return null; i++;
        check(o.total === before + win && o.floor === floor && o.extra === extra, 'overtime ' + id);
      }
      left--; n++;
      const s = want('fsSpin'); if (!s || s.type !== 'fsSpin') return null; i++;
      check(s.n === n && s.left === left && s.rows === st.rows, 'free spin counter ' + id);
      st.before = before + win; const r = spin(st); if (!r) return null;
      win += r.win; if (r.capped) { cap = true; break; }
      if (r.locks >= 3) {
        const add = Math.min(RETRIGGER, MAX_SPINS - n - left), rt = want('retrigger'); if (!rt || rt.type !== 'retrigger') return null; i++;
        if (add > 0) left += add;
        check(rt.add === Math.max(0, add) && rt.left === left && rt.locks.length === r.locks, 'retrigger ' + id);
        if (K.grow && st.rows < 8) { const j = want('jawOpen'); if (j && j.type === 'jawOpen') { check(j.from === st.rows && j.to === st.rows + 1, 'jaw on retrigger ' + id); i++; } st.rows++; }
      }
    }
    if (cap) { const w = want('wincap'); if (w && w.type === 'wincap') { check(w.win === CAP, 'wincap ' + id); i++; } capped = true; }
    const f = want('fsEnd'); if (f && f.type === 'fsEnd') { check(f.kind === kind && f.spins === n && f.win === win && f.rows === st.rows && JSON.stringify(f.teeth) === JSON.stringify(st.teeth) && (floor ? f.extra === extra : !('extra' in f)), 'bonus end ' + id); i++; }
    if (floor) { OVERTIME.books++; if (extra) OVERTIME.withExtra++; OVERTIME.extraSpins += extra; if (extra > OVERTIME.maxExtra) OVERTIME.maxExtra = extra; check(cap || before + win >= floor, 'Mystery Open Wide under its floor ' + id); if (before + win < OVERTIME.minTotal) OVERTIME.minTotal = before + win; }
    return { win, spins: n };
  }
  let kind = null, bonusWin = 0;
  if (mode === 'crown') {
    const c = want('crown'); if (!c || c.type !== 'crown') return {}; i++;
    check(c.teeth.length === COLS && c.teeth.every(t => CROWNS.includes(t)), 'crowns ' + id);
    const r = spin({ gameType: 'basegame', rows: 6, teeth: c.teeth.slice(), step: 1, top: 500, before: 0, sure: true }); if (!r) return {};
    check(r.locks === 0, 'padlock in Gold Crown ' + id);
    total = r.win; if (r.capped) { const w = want('wincap'); if (w && w.type === 'wincap') i++; capped = true; }
  } else {
    if (mode === 'mystery') { const m = want('mystery'); if (!m || m.type !== 'mystery') return {}; check(m.kind === layer.ad, 'Mystery result is not its layer ' + id); i++; }
    const r = spin({ gameType: 'basegame', rows: 6, teeth: new Array(COLS).fill(1), step: 1, top: 500, before: 0 }); if (!r) return {};
    total = r.win;
    if (E.isSpin(mode)) { kind = r.locks >= 5 ? 'open' : r.locks === 4 ? 'gold' : r.locks === 3 ? 'feed' : null; check(kind === layer.kind && r.locks >= layer.lo && r.locks <= layer.hi, 'round is in the wrong layer ' + id); }
    else if (mode === 'mystery') { kind = layer.kind; check(r.locks === (kind ? E.LOCKS_OF[kind] : 2), 'Mystery padlocks ' + id); ILK_IKI.books++; if (r.ilkIki >= 2) ILK_IKI.ok++; else check(false, 'Mystery buy spin without 2 padlocks in columns 1-2 ' + id); if (!kind) { ILK_IKI.none++; if (r.locks === 2) ILK_IKI.noneTwo++; } }
    else { kind = mode; check(r.locks === E.LOCKS_OF[kind], 'bought bonus padlocks ' + id); }
    if (r.capped) { const w = want('wincap'); if (w && w.type === 'wincap') i++; capped = true; kind = null; }
    else if (kind) { const f = free(kind, total, mode === 'mystery' && kind === 'open' ? MYSTERY_FLOOR : 0); if (!f) return {}; bonusWin = f.win; total += f.win; }
  }
  const fw = want('finalWin');
  check(fw && fw.type === 'finalWin' && i === ev.length - 1 && fw.win === Math.min(total, CAP) && (capped ? fw.win === CAP : fw.win < CAP || total >= CAP), 'round total / trailing events ' + id);
  return { kind, bonusWin: capped && kind ? CAP - (total - bonusWin) : bonusWin };
}

(async () => {
  const oyn = { formula: 'sqrt(sum(w * p^2) / sum(w) - mean^2), p = payout / 100 (x bet), from lookUpTable_<mode>_0.csv', modes: {} };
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
    const ids = new Set(), Wl = layers.map(() => 0n); let W = 0n, WP = 0n, WP2 = 0n, capW = 0n, hitW = 0n, prev = 0;
    for (const r of rows) {
      check(Number.isSafeInteger(r.id) && !ids.has(r.id) && r.id > prev, 'duplicate/unordered id ' + r.id); ids.add(r.id); prev = r.id;
      check(r.weight > 0n && r.weight <= U64, 'weight outside uint64 ' + r.id);
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= E.WINCAP, 'invalid payout ' + r.id);
      const L = layerOf(r.id); check(!!L, 'id outside every layer ' + r.id);
      W += r.weight; WP += r.weight * BigInt(r.payout); WP2 += r.weight * BigInt(r.payout) * BigInt(r.payout);
      if (r.payout === E.WINCAP) capW += r.weight; if (r.payout) hitW += r.weight; if (L) Wl[layers.indexOf(L)] += r.weight;
    }
    check(W <= U64, 'total weight exceeds uint64');
    const lo = BigInt(Math.round(BANT[0] * 10000)), hi = BigInt(Math.round(BANT[1] * 10000)), den = W * BigInt(m.cost) * 100n;
    check(WP * 1000000n >= den * lo && WP * 1000000n <= den * hi, 'RTP outside ' + BANT[0] + '%-' + BANT[1] + '%');
    const rtp = Number(WP * 100000000n / den) / 1000000;
    check(!!build.modes[m.name] && Math.abs(rtp - build.modes[m.name].rtp) < 0.0006, 'report RTP mismatch');
    if (AYAR.maksKazanc.zorunlu) check(capW > 0n && capW * BigInt(AYAR.maksKazanc.enSeyrek) >= W, 'max win unavailable or rarer than 1 in ' + AYAR.maksKazanc.enSeyrek);
    if (m.name === AYAR.tabanMod) check(hitW * BigInt(AYAR.tabanIsabet) >= W, 'base hit rate below 1 in ' + AYAR.tabanIsabet);
    if (m.name === 'crown') check(hitW === W, 'a Gold Crown round pays nothing');
    const layerShare = layers.map((L, k) => ({ ad: L.ad, pct: pct(Wl[k], W), want: +(L.olasilik * 100).toFixed(6) }));
    for (const s of layerShare) check(Math.abs(s.pct - s.want) < 0.0005, 'layer share mismatch ' + s.ad + ' (' + s.pct + '% in the table, ' + s.want + '% by the rules)');
    // weighted standard deviation of the payout in x bet (Studio "Volatility" for the base table)
    const mean = Number(WP) / Number(W) / 100, sd = Math.sqrt(Math.max(0, Number(WP2) / Number(W) / 10000 - mean * mean));
    oyn.modes[m.name] = { cost: m.cost, meanX: +mean.toFixed(4), stdDevX: +sd.toFixed(3), stdDevPerCost: +(sd / m.cost).toFixed(3) };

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
      check(!!expected && Math.abs(expected.meanWinX - meanWinX) < 0.002, 'bonus report mismatch ' + kind);
    }
    let firstTwoColumns;
    if (m.name === 'mystery') {
      firstTwoColumns = { books: ILK_IKI.books, atLeastTwo: ILK_IKI.ok, pct: ILK_IKI.books ? +(ILK_IKI.ok / ILK_IKI.books * 100).toFixed(4) : 0, noneBooks: ILK_IKI.none, noneExactlyTwo: ILK_IKI.noneTwo };
      check(ILK_IKI.books === n && ILK_IKI.ok === n && ILK_IKI.noneTwo === ILK_IKI.none, 'Mystery first two columns: not every book shows 2 padlocks');
    }
    let overtime;
    if (m.name === 'mystery') { overtime = { openBooks: OVERTIME.books, withExtraSpins: OVERTIME.withExtra, extraSpins: OVERTIME.extraSpins, maxExtra: OVERTIME.maxExtra, topUps: OVERTIME.topUps, minRoundTotalX: OVERTIME.minTotal / 100 }; check(OVERTIME.books > 0 && OVERTIME.minTotal >= MYSTERY_FLOOR, 'Mystery Open Wide floor not met'); }
    result.modes[m.name] = { passed: !errors.length, books: n, firstTwoColumns, overtime, engineSamples, rtp, hitPct: pct(hitW, W), stdDevX: +sd.toFixed(3), maxWin: E.WINCAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, layers: layerShare, bonuses, examples, errors };
    console.log(m.name.padEnd(8) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  sd ' + sd.toFixed(3) + 'x  engine samples ' + engineSamples + '  ' + (firstTwoColumns ? 'first-two-columns ' + firstTwoColumns.atLeastTwo + '/' + firstTwoColumns.books + '  ' : '') + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
  }
  if (!only && index.modes.length !== Object.keys(E.MODES).length) result.errors.push('not all modes published');
  for (const [k, v] of Object.entries(build.checks || {})) if (!v) result.errors.push('report check failed: ' + k);
  const rtps = Object.values(result.modes).map(x => x.rtp).filter(x => x !== undefined);
  if (!only && rtps.length && Math.max(...rtps) - Math.min(...rtps) > AYAR.modFarki) result.errors.push('RTP differs by more than ' + AYAR.modFarki + '% between modes');
  result.passed = !result.errors.length && Object.values(result.modes).every(m => m.passed);
  fs.writeFileSync(path.join(__dirname, 'validation.json'), JSON.stringify(result, null, 2));
  if (!only) {
    oyn.checkedAt = result.checkedAt; oyn.base = oyn.modes[AYAR.tabanMod] ? oyn.modes[AYAR.tabanMod].stdDevX : null;
    oyn.note = 'AsteraWorks has no volatility target (reported only). BunsGame target: base std <= 7.5 (Studio Low seen up to 7.70).';
    fs.writeFileSync(path.join(__dirname, 'oynaklik.json'), JSON.stringify(oyn, null, 2) + '\n');
  }
  if (result.errors.length) console.log(result.errors.join('\n'));
  console.log(result.passed && !only ? 'All checks passed.' : result.passed ? 'Checked modes passed (partial verification: not a release gate).' : 'Some checks failed.');
  process.exitCode = result.passed ? 0 : 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
