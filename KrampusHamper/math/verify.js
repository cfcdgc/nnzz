#!/usr/bin/env node
/* Krampus Hamper: validates the compressed books and integer lookup weights independently of the builder (template
   kits/sablon-oyun/math/verify.js, game part rewritten for this engine). A local copy of what Studio checks at upload plus
   what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids; Mystery shares exact)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate · One Lash never pays 0
     every book replayed with independent code: clusters found again on the board (flood fill), pays, every tumble
     (gravity + new cells; coals, hampers and bells fall and stay), the hamper collect (sum of coals x hamper tags in the
     base game, x the lid tag(s) in the free spins), lid tags raised by hampers and +1 per collection, bell counts and
     bonus kind, spin counters, retriggers, the Long Night floor (overtime), bonus and round totals ·
     Mystery: two bells in columns 1-2 on every buy spin · sampled books rebuilt by the engine, byte for byte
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
const pct = (n, d) => Number(n * 100000000n / d) / 1000000;

// ---------------- game-specific: the rules written again, without the engine's code ----------------
const COLS = 8, CAP = 2500000, MINC = 5;
const PAYING = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'], SIZE_FROM = [5, 6, 7, 8, 10, 13, 17, 21];
const PAY = E.T.pay, FS = E.T.fs, RETRIGGER = 5, MAX_SPINS = 30, MAX_STEPS = E.T.maxSteps;
const COAL_V = new Set(E.T.coal.v), TAG_V = new Set(E.T.tag.v), LASH = { coals: 8, hampers: 1 };
const BELLS_OF = { night: 3, sleigh: 4, long: 5 };
const TYPES = new Set(['reveal', 'clusterWin', 'tumble', 'tagUp', 'collect', 'spinEnd', 'fsTrigger', 'fsSpin', 'retrigger', 'fsEnd', 'mystery', 'lash', 'wincap', 'finalWin', 'overtime', 'floorTopUp']);
// every Long Night (natural or Mystery) never ends under 300x the bet (round total): one extra spin at a time
const LONG_FLOOR = 30000, FLOOR_SPINS = 100;
const OVERTIME = { books: 0, withExtra: 0, extraSpins: 0, maxExtra: 0, topUps: 0, minTotal: Infinity };
const FIRST2 = { books: 0, ok: 0, none: 0, noneTwo: 0 };
const payFor = (sym, n) => { let k = SIZE_FROM.length - 1; while (n < SIZE_FROM[k]) k--; return PAY[sym][k]; };
const isCoal = t => /^C\d+$/.test(t) && COAL_V.has(+t.slice(1));
const isHamp = t => /^X\d+$/.test(t) && TAG_V.has(+t.slice(1));
const validTok = t => PAYING.includes(t) || isCoal(t) || isHamp(t);
// clusters of the board g[c][r]: 4-neighbour flood fill per paying symbol (no Wild)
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
          const k = nx * 16 + ny;
          if (!seen.has(k) && g[nx][ny] === s) { seen.add(k); todo.push([nx, ny]); }
        }
      }
      if (comp.length >= MINC) { comp.sort((a, b) => a[0] - b[0] || a[1] - b[1]); out.push({ sym: s, cells: comp }); }
    }
  }
  return out;
}
const key = cells => cells.map(([c, r]) => c + ':' + r).join(',');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function replay(b, mode, layer, check) {
  const ev = b.events, id = b.id;
  let i = 0, total = 0, capped = false;
  const want = (type, msg) => { check(ev[i] && ev[i].type === type, (msg || 'expected ' + type) + ' at event ' + i + ' of ' + id); return ev[i]; };
  for (const e of ev) check(TYPES.has(e.type), 'unknown event ' + e.type + ' ' + id);
  // one spin from its reveal; st.lid (free spins) changes in place; returns { win, bells, capped, first2 }
  function spin(st) {
    const r0 = want('reveal'); if (!r0 || r0.type !== 'reveal') return null; i++;
    check(r0.gameType === st.gameType && r0.rows === st.rows && r0.board.length === COLS && r0.board.every(col => col.length === st.rows), 'reveal shape ' + id);
    if (st.lid) check(same(r0.lid, st.lid), 'lid tag shown at the reveal ' + id); else check(!('lid' in r0), 'lid tag in the base game ' + id);
    let g = r0.board.map(col => col.slice());
    const bells = []; g.forEach((col, c) => col.forEach((s, r) => { if (s === 'S') bells.push([c, r]); }));
    check(key(bells) === key(r0.bells.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])) && g.every(col => col.filter(s => s === 'S').length <= 1), 'bells ' + id);
    check(g.every(col => col.every(s => validTok(s) || s === 'S')), 'unknown symbol ' + id);
    if (st.lash) {
      const flat = g.flat();
      check(flat.filter(isCoal).length === LASH.coals && flat.filter(isHamp).length === LASH.hampers && !bells.length, 'One Lash opening drop ' + id);
    }
    let spinWin = 0, steps = 0, cap = false;
    const R = st.rows, room = () => CAP - st.before - spinWin;
    for (;;) {
      const cl = clustersOf(g);
      if (!cl.length) break;
      steps++;
      const e = want('clusterWin'); if (!e || e.type !== 'clusterWin') return null; i++;
      check(e.step === steps && e.clusters.length === cl.length, 'cluster count ' + id);
      let stepWin = 0;
      const got = e.clusters.map(x => ({ x, k: x.sym + '|' + key(x.cells.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])) }));
      for (const c of cl) {
        const m = got.find(o => o.k === c.sym + '|' + key(c.cells)); check(!!m, 'cluster not found again ' + id); if (!m) continue;
        const win = payFor(c.sym, c.cells.length);
        check(m.x.size === c.cells.length && m.x.win === win, 'cluster pay ' + id);
        stepWin += win;
      }
      spinWin += stepWin;
      check(e.stepWin === stepWin && e.spinWin === spinWin, 'step / spin win ' + id);
      if (room() <= 0) { cap = true; break; }
      if (steps >= MAX_STEPS) break;
      const tu = want('tumble'); if (!tu || tu.type !== 'tumble') return null; i++;
      const removed = new Set(); for (const c of cl) for (const [x, y] of c.cells) removed.add(x * 16 + y);
      const rem = tu.removed.map(([x, y]) => x * 16 + y);
      check(rem.length === removed.size && rem.every(k => removed.has(k)), 'tumble removed cells ' + id);
      g = g.map((col, c) => { const keep = col.filter((_, r) => !removed.has(c * 16 + r)); const d = tu.drop[c]; check(d.length === R - keep.length && d.every(validTok), 'tumble drop ' + id); return d.concat(keep); });
    }
    if (!cap) {
      // the hamper: coals and hampers in board order (column by column, top to bottom)
      const coals = [], hamps = []; let sum = 0, tags = 0;
      for (let c = 0; c < COLS; c++) for (let r = 0; r < R; r++) {
        const t = g[c][r];
        if (isCoal(t)) { coals.push([c, r, +t.slice(1)]); sum += +t.slice(1); }
        else if (isHamp(t)) { hamps.push([c, r, +t.slice(1)]); tags += +t.slice(1); }
      }
      if (st.lid) {
        if (hamps.length) {
          const tu = want('tagUp'); if (!tu || tu.type !== 'tagUp') return null; i++;
          const from = st.lid.slice();
          for (const [c, , t] of hamps) st.lid[st.lid.length === 2 && c >= COLS / 2 ? 1 : 0] += t;
          check(same(tu.hampers, hamps) && same(tu.from, from) && same(tu.to, st.lid), 'tag up ' + id);
        }
        if (coals.length) {
          const co = want('collect'); if (!co || co.type !== 'collect') return null; i++;
          const mult = st.lid.reduce((a, x) => a * x, 1), win = Math.min(sum * mult, room()), from = st.lid.slice();
          spinWin += win; for (let k = 0; k < st.lid.length; k++) st.lid[k] += 1;
          check(same(co.coals, coals) && co.hampers.length === 0 && co.coalSum === sum && co.mult === mult && co.win === win && co.spinWin === spinWin && same(co.lidFrom, from) && same(co.lidTo, st.lid), 'free spin collect ' + id);
          if (room() <= 0) cap = true;
        }
      } else if (coals.length && hamps.length) {
        const co = want('collect'); if (!co || co.type !== 'collect') return null; i++;
        const win = Math.min(sum * tags, room()); spinWin += win;
        check(same(co.coals, coals) && same(co.hampers, hamps) && co.coalSum === sum && co.mult === tags && co.win === win && co.spinWin === spinWin && !('lidFrom' in co), 'base collect ' + id);
        if (room() <= 0) cap = true;
      }
      if (st.lash) check(!!coals.length && !!hamps.length, 'One Lash without a collect ' + id);
    }
    if (cap) spinWin = CAP - st.before;
    if (spinWin > 0) { const se = want('spinEnd'); if (se && se.type === 'spinEnd') { check(se.win === spinWin && se.steps === steps, 'spin end ' + id); i++; } }
    return { win: spinWin, bells: bells.length, first2: r0.board[0].filter(s => s === 'S').length + r0.board[1].filter(s => s === 'S').length, capped: cap };
  }
  function free(kind, before) {
    const K = FS[kind], floor = kind === 'long' ? LONG_FLOOR : 0, e = want('fsTrigger'); if (!e || e.type !== 'fsTrigger') return null; i++;
    const st = { gameType: 'freegame', rows: K.rows, lid: K.start.slice(), before };
    check(e.kind === kind && e.spins === K.spins && same(e.lid, st.lid) && e.rows === K.rows, 'bonus entry ' + id);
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
      check(s.n === n && s.left === left && s.rows === st.rows && same(s.lid, st.lid), 'free spin counter ' + id);
      st.before = before + win; const r = spin(st); if (!r) return null;
      win += r.win; if (r.capped) { cap = true; break; }
      if (r.bells >= 3) {
        const add = Math.min(RETRIGGER, MAX_SPINS - n - left), rt = want('retrigger'); if (!rt || rt.type !== 'retrigger') return null; i++;
        if (add > 0) left += add;
        check(rt.add === Math.max(0, add) && rt.left === left && rt.bells.length === r.bells, 'retrigger ' + id);
      }
    }
    if (cap) { const w = want('wincap'); if (w && w.type === 'wincap') { check(w.win === CAP, 'wincap ' + id); i++; } capped = true; }
    const f = want('fsEnd'); if (f && f.type === 'fsEnd') { check(f.kind === kind && f.spins === n && f.win === win && same(f.lid, st.lid) && (floor ? f.extra === extra : !('extra' in f)), 'bonus end ' + id); i++; }
    if (floor) { OVERTIME.books++; if (extra) OVERTIME.withExtra++; OVERTIME.extraSpins += extra; if (extra > OVERTIME.maxExtra) OVERTIME.maxExtra = extra; check(cap || before + win >= floor, 'Long Night under its floor ' + id); if (before + win < OVERTIME.minTotal) OVERTIME.minTotal = before + win; }
    return { win, spins: n };
  }
  let kind = null, bonusWin = 0;
  if (mode === 'lash') {
    const c = want('lash'); if (!c || c.type !== 'lash') return {}; i++;
    check(c.coals === LASH.coals && c.hampers === LASH.hampers, 'One Lash header ' + id);
    const r = spin({ gameType: 'basegame', rows: 6, lid: null, before: 0, lash: true }); if (!r) return {};
    total = r.win; if (r.capped) { const w = want('wincap'); if (w && w.type === 'wincap') i++; capped = true; }
  } else {
    if (mode === 'mystery') { const m = want('mystery'); if (!m || m.type !== 'mystery') return {}; check(m.kind === layer.ad, 'Mystery result is not its layer ' + id); i++; }
    const r = spin({ gameType: 'basegame', rows: 6, lid: null, before: 0 }); if (!r) return {};
    total = r.win;
    if (E.isSpin(mode)) { kind = r.bells >= 5 ? 'long' : r.bells === 4 ? 'sleigh' : r.bells === 3 ? 'night' : null; check(kind === layer.kind && r.bells >= layer.lo && r.bells <= layer.hi, 'round is in the wrong layer ' + id); }
    else if (mode === 'mystery') {
      kind = layer.kind; check(r.bells === (kind ? BELLS_OF[kind] : 2), 'Mystery bells ' + id);
      FIRST2.books++; if (r.first2 >= 2) FIRST2.ok++; else check(false, 'Mystery buy spin without 2 bells in columns 1-2 ' + id);
      if (!kind) { FIRST2.none++; if (r.bells === 2) FIRST2.noneTwo++; }
    }
    else { kind = mode; check(r.bells === BELLS_OF[kind], 'bought bonus bells ' + id); }
    if (r.capped) { const w = want('wincap'); if (w && w.type === 'wincap') i++; capped = true; kind = null; }
    else if (kind) { const f = free(kind, total); if (!f) return {}; bonusWin = f.win; total += f.win; }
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
    if (m.name === 'lash') check(hitW === W, 'a One Lash round pays nothing');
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
      firstTwoColumns = { books: FIRST2.books, atLeastTwo: FIRST2.ok, pct: FIRST2.books ? +(FIRST2.ok / FIRST2.books * 100).toFixed(4) : 0, noneBooks: FIRST2.none, noneExactlyTwo: FIRST2.noneTwo };
      check(FIRST2.books === n && FIRST2.ok === n && FIRST2.noneTwo === FIRST2.none, 'Mystery first two columns: not every book shows 2 bells');
    }
    let overtime;
    if (OVERTIME.books) { overtime = { longBooks: OVERTIME.books, withExtraSpins: OVERTIME.withExtra, extraSpins: OVERTIME.extraSpins, maxExtra: OVERTIME.maxExtra, topUps: OVERTIME.topUps, minRoundTotalX: OVERTIME.minTotal / 100 }; check(OVERTIME.minTotal >= LONG_FLOOR, 'Long Night floor not met'); Object.assign(OVERTIME, { books: 0, withExtra: 0, extraSpins: 0, maxExtra: 0, topUps: 0, minTotal: Infinity }); }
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
