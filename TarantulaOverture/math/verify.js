#!/usr/bin/env node
/* Tarantula Overture: validates the compressed books and integer lookup weights independently of the builder (template
   kits/sablon-oyun/math/verify.js via WerewolfCurfew, game part written for this engine). A local copy of what Studio checks
   at upload plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids; Mystery shares exact)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate · One Bite never pays 0
     every book replayed with independent code: COCOON cells (one per column), WILD cells (never column 1), dew drops
     (crossings, values from the feature's table, sticky drops carried exactly, growth), every silk path found again by
     its own flood fill (both ways in Opening Night) with its reach, pay, joined drops and drop product, the Queen Drop
     (collected drops added, every path paid x it), spin win, COCOON count and bonus kind, spin counters, retriggers,
     the Opening Night 300x floor, bonus and round totals · sampled books rebuilt by the engine
   Also writes math/oynaklik.json: the weighted standard deviation of the payout (x bet) of every lookup table
   (Studio "Volatility" = this figure for the base table; AW has no target, it is reported).
     node math/verify.js [--modes base,duet]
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
// Mystery: the opening spin always shows a BONUS on reels 1 and 2; the empty result has exactly those 2, the others 3/4/5
const MYS = { books: 0, firstTwo: 0, counts: {} };
const pct = (n, d) => Number(n * 100000000n / d) / 1000000;

// ---------------- game-specific: the rules written again, without the engine's code ----------------
const COLS = 7, ROWS = 6, CAP = 2500000;
const PAYING = ['L1', 'L2', 'L3', 'L4', 'L5', 'H5', 'H4', 'H3', 'H2', 'H1'];
const PAY = {
  L1: [10, 25, 60, 200], L2: [10, 25, 60, 200], L3: [15, 30, 75, 250], L4: [15, 30, 75, 250], L5: [20, 40, 100, 300],
  H5: [25, 50, 125, 400], H4: [30, 60, 150, 600], H3: [40, 80, 200, 800], H2: [50, 100, 250, 1200], H1: [75, 150, 400, 2500],
};
if (JSON.stringify(PAY) !== JSON.stringify(E.T.pay)) result.errors.push('engine pay table differs from the published pay table');
const FS = {
  aria:   { spins: 15, start: 1,  sticky: false, grow: false, both: false },
  duet:   { spins: 10, start: 2,  sticky: false, grow: false, both: false },
  finale: { spins: 6,  start: 5,  sticky: true,  grow: false, both: false },
  black:  { spins: 10, start: 5,  sticky: true,  grow: true,  both: false },
  hidden: { spins: 12, start: 10, sticky: true,  grow: true,  both: true, floor: 30000, floorSpins: 200 },
};
for (const k of Object.keys(FS)) for (const f of Object.keys(FS[k])) if (E.T.fs[k][f] !== FS[k][f]) result.errors.push('engine bonus rule differs from the written rules: ' + k + '.' + f);
const BITE_QUEEN = 20, RETRIGGER = 5, MAX_SPINS = 30, MAX_DROPS = 12, BONUS_OF = { duet: 3, black: 4, hidden: 5 };
if (E.T.biteQueen !== BITE_QUEEN || E.T.retrigger !== RETRIGGER || E.T.maxSpins !== MAX_SPINS || E.T.maxDrops !== MAX_DROPS) result.errors.push('engine constants differ from the written rules');
const DROPV = Object.fromEntries(Object.entries(E.T.drops).map(([k, d]) => [k, { v: d.v, maxN: d.n.length - 1 }]));
const TYPES = new Set(['mystery', 'reveal', 'paths', 'collect', 'spinWin', 'grow', 'fsTrigger', 'fsSpin', 'retrigger', 'overtime', 'floorTopUp', 'fsEnd', 'wincap', 'finalWin']);
const key = cells => cells.map(([c, r]) => c + ':' + r).sort().join(',');
// the silk path of symbol s from column `start` on board g[c][r]: flood fill over s and W, 4 neighbours
function silk(g, s, start) {
  const seen = new Set(), q = [];
  for (let r = 0; r < ROWS; r++) if (g[start][r] === s) { seen.add(start + ':' + r); q.push([start, r]); }
  if (!q.length) return null;
  for (let k = 0; k < q.length; k++) {
    const [c, r] = q[k];
    for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const x = c + dc, y = r + dr;
      if (x < 0 || x >= COLS || y < 0 || y >= ROWS || seen.has(x + ':' + y)) continue;
      if (g[x][y] === s || g[x][y] === 'W') { seen.add(x + ':' + y); q.push([x, y]); }
    }
  }
  const cs = q.map(p => p[0]), reach = start === 0 ? Math.max(...cs) + 1 : COLS - Math.min(...cs);
  return { cells: q, reach, set: seen };
}
function pathsOf(g, both) {
  const out = [];
  for (const start of both ? [0, COLS - 1] : [0]) for (const s of PAYING) {
    const p = silk(g, s, start); if (p && p.reach >= 4) out.push({ sym: s, from: start === 0 ? 'L' : 'R', reach: p.reach, cells: p.cells, set: p.set, pay: PAY[s][p.reach - 4] });
  }
  return out;
}
const joinsPath = (set, i, j) => [[j - 1, i - 1], [j, i - 1], [j - 1, i], [j, i]].filter(([c, r]) => set.has(c + ':' + r)).length >= 2;

function replay(b, mode, layer, check) {
  const ev = b.events, id = b.id;
  let i = 0, total = 0, capped = false;
  const want = (type, msg) => { check(ev[i] && ev[i].type === type, (msg || 'expected ' + type) + ' at event ' + i + ' of ' + id); return ev[i]; };
  for (const e of ev) check(TYPES.has(e.type), 'unknown event ' + e.type + ' ' + id);
  // st: { gameType, dropKey, F (null in the base game: { M, sticky [{i,j,v,base}] | null, grow }), both, sure, noBonus, firstTwo, before }
  function spin(st) {
    const r0 = want('reveal'); if (!r0 || r0.type !== 'reveal') return null; i++;
    const g = r0.board, F = st.F;
    check(r0.gameType === st.gameType && g.length === COLS && g.every(col => col.length === ROWS), 'reveal shape ' + id);
    check(g.every(col => col.every(s => PAYING.includes(s) || s === 'W' || s === 'S')), 'unknown symbol ' + id);
    const bonus = [], wild = []; g.forEach((col, c) => col.forEach((s, r) => { if (s === 'S') bonus.push([c, r]); if (s === 'W') wild.push([c, r]); }));
    check(key(bonus) === key(r0.bonus) && g.every(col => col.filter(s => s === 'S').length <= 1), 'COCOON cells ' + id);
    check(key(wild) === key(r0.wilds) && g[0].every(s => s !== 'W'), 'WILD cells (never in column 1) ' + id);
    if (st.noBonus) check(bonus.length === 0, 'COCOON in One Bite ' + id);
    if (st.firstTwo) check(bonus.filter(x => x[0] < 2).length === 2, 'Mystery spin without a COCOON in columns 1 and 2 ' + id);
    // dew drops: carried ones exactly as they stayed, new ones from the feature's table, crossings 1..5 x 1..6, one per crossing
    const D = DROPV[st.dropKey], olds = r0.drops.filter(d => !d.new), news = r0.drops.filter(d => d.new);
    check(r0.drops.every(d => d.i >= 1 && d.i <= ROWS - 1 && d.j >= 1 && d.j <= COLS - 1) && new Set(r0.drops.map(d => d.i + ':' + d.j)).size === r0.drops.length, 'drop crossing ' + id);
    check(news.every(d => D.v.includes(d.v)) && news.length <= D.maxN, 'new drop value/count ' + id);
    const carried = F && F.sticky ? F.sticky : [];
    check(JSON.stringify(olds.map(d => [d.i, d.j, d.v])) === JSON.stringify(carried.map(d => [d.i, d.j, d.v])), 'sticky drops carried ' + id);
    check(r0.drops.length <= Math.max(MAX_DROPS, carried.length), 'too many drops on the web ' + id);
    const drops = carried.map(d => Object.assign({}, d)).concat(news.map(d => ({ i: d.i, j: d.j, v: d.v, base: d.v })));
    if (F) check(r0.queen === F.M && r0.pluck === false, 'Queen Drop shown at the reveal ' + id);
    else check(r0.queen === null && r0.pluck === (news.length > 0), 'pluck flag ' + id);
    // paths
    const P = pathsOf(g, st.both);
    if (st.sure) check(P.length > 0, 'One Bite spin without a winning path ' + id);
    let win = 0, sum = 0; const taken = new Set();
    if (P.length) {
      const pe = want('paths'); if (!pe || pe.type !== 'paths') return null; i++;
      check(pe.paths.length === P.length, 'path count ' + id);
      P.forEach((x, k) => {
        const got = pe.paths[k] || {}, joined = drops.filter(d => joinsPath(x.set, d.i, d.j));
        let mult = 1; if (!F) for (const d of joined) mult *= d.v;
        for (const d of joined) taken.add(d);
        sum += x.pay * mult;
        check(got.sym === x.sym && got.from === x.from && got.reach === x.reach && key(got.cells || []) === key(x.cells) && got.pay === x.pay &&
          JSON.stringify(got.drops) === JSON.stringify(joined.map(d => [d.i, d.j, d.v])) && got.mult === mult && got.win === x.pay * mult, 'path ' + x.sym + x.from + ' ' + id);
      });
      check(pe.sum === sum, 'path total ' + id);
      let q = 1;
      if (F) {
        const c = want('collect'); if (!c || c.type !== 'collect') return null; i++;
        let add = 0; const col = drops.filter(d => taken.has(d)); for (const d of col) add += d.v;
        check(JSON.stringify(c.drops) === JSON.stringify(col.map(d => [d.i, d.j, d.v])) && c.from === F.M && c.queen === F.M + add, 'collect ' + id);
        F.M += add; q = F.M;
      }
      const sw = want('spinWin'); if (!sw || sw.type !== 'spinWin') return null; i++;
      win = sum * q;
      check(sw.sum === sum && sw.queen === q && sw.win === win && sw.paid === Math.min(win, CAP - st.before), 'spin win ' + id);
    }
    const cap = st.before + win >= CAP;
    if (F && F.sticky) {
      F.sticky = drops.filter(d => !taken.has(d)).map(d => ({ i: d.i, j: d.j, v: d.v, base: d.base }));
      if (F.grow && F.sticky.length && !cap) {
        for (const d of F.sticky) d.v += d.base;
        const gr = want('grow'); if (!gr || gr.type !== 'grow') return null; i++;
        check(JSON.stringify(gr.drops) === JSON.stringify(F.sticky.map(d => [d.i, d.j, d.v])), 'drops grow ' + id);
      }
    }
    return { win: cap ? CAP - st.before : win, bonus, capped: cap };
  }
  function free(kind, before, cells) {
    const K = FS[kind], e = want('fsTrigger'); if (!e || e.type !== 'fsTrigger') return null; i++;
    check(e.kind === kind && e.spins === K.spins && e.queen === K.start && e.sticky === K.sticky && e.grow === K.grow && e.both === K.both && key(e.bonus) === key(cells), 'bonus entry ' + id);
    const F = { M: K.start, sticky: K.sticky ? [] : null, grow: K.grow };
    let left = K.spins, n = 0, win = 0, cap = false, extra = 0;
    for (;;) {
      if (left <= 0) {
        if (!K.floor || win >= K.floor) break;
        if (extra >= K.floorSpins) { const t = want('floorTopUp'); if (t && t.type === 'floorTopUp') { check(t.add === K.floor - win && t.total === K.floor, 'floor top-up ' + id); i++; } win = K.floor; break; }
        extra++; left = 1;
        const o = want('overtime'); if (!o || o.type !== 'overtime') return null; i++;
        check(o.total === win && o.floor === K.floor && o.extra === extra, 'Opening Night floor spin ' + id);
      }
      left--; n++;
      const s = want('fsSpin'); if (!s || s.type !== 'fsSpin') return null; i++;
      check(s.n === n && s.left === left && s.queen === F.M, 'free spin counter ' + id);
      const r = spin({ gameType: 'freegame', dropKey: kind, F, both: K.both, before: before + win }); if (!r) return null;
      win += r.win;
      if (r.capped) { cap = true; break; }
      if (r.bonus.length >= 3) {
        const add = Math.max(0, Math.min(RETRIGGER, MAX_SPINS - n - left)), rt = want('retrigger'); if (!rt || rt.type !== 'retrigger') return null; i++;
        left += add;
        check(rt.add === add && rt.left === left, 'retrigger ' + id);
      }
    }
    if (cap) { const w = want('wincap'); if (w && w.type === 'wincap') { check(w.win === CAP, 'wincap ' + id); i++; } capped = true; }
    else if (K.floor) check(win >= K.floor, 'Opening Night under its floor ' + id);
    const f = want('fsEnd'); if (f && f.type === 'fsEnd') { check(f.kind === kind && f.spins === n && f.extra === extra && f.win === win && f.queen === F.M, 'bonus end ' + id); i++; }
    return { win, spins: n };
  }
  let kind = null, bonusWin = 0;
  if (mode === 'bite') {
    const r = spin({ gameType: 'basegame', dropKey: 'bite', F: { M: BITE_QUEEN, sticky: null, grow: false }, sure: true, noBonus: true, before: 0 }); if (!r) return {};
    total = r.win; if (r.capped) { const w = want('wincap'); if (w && w.type === 'wincap') i++; capped = true; }
  } else {
    if (mode === 'mystery') { const m = want('mystery'); if (!m || m.type !== 'mystery') return {}; check(m.kind === layer.ad && m.index === E.T.mystery.kinds.indexOf(layer.ad), 'Mystery result is not its layer ' + id); i++; }
    const r = spin({ gameType: 'basegame', dropKey: 'base', F: null, firstTwo: mode === 'mystery', before: 0 }); if (!r) return {};
    total = r.win;
    const nb = r.bonus.length;
    if (E.isSpin(mode)) { kind = nb >= 5 ? 'hidden' : nb === 4 ? 'black' : nb === 3 ? 'duet' : null; check(kind === layer.kind && nb >= layer.lo && nb <= layer.hi, 'round is in the wrong layer ' + id); }
    else if (mode === 'mystery') {
      kind = layer.kind; check(nb === (kind ? BONUS_OF[kind] : 2), 'Mystery COCOON count ' + id);
      const two = r.bonus.filter(x => x[0] < 2).length;
      MYS.books++; if (two >= 2) MYS.firstTwo++; const c = MYS.counts[layer.ad] || (MYS.counts[layer.ad] = {}); c[nb] = (c[nb] || 0) + 1;
    }
    else { kind = mode; check(nb === (mode === 'black' ? 4 : 3), 'bought bonus COCOON count ' + id); }
    if (r.capped) { const w = want('wincap'); if (w && w.type === 'wincap') i++; capped = true; kind = null; }
    else if (kind) { const f = free(kind, total, r.bonus); if (!f) return {}; bonusWin = f.win; total += f.win; }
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
    if (m.name === 'bite') check(hitW === W, 'a One Bite round pays nothing');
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
    let mysteryFirstTwo;
    if (m.name === 'mystery') {
      mysteryFirstTwo = { books: MYS.books, withTwoOnReels12: MYS.firstTwo, bonusCountByResult: MYS.counts };
      check(MYS.books === n && MYS.firstTwo === n, 'Mystery books without 2 BONUS on reels 1-2');
    }
    result.modes[m.name] = { passed: !errors.length, books: n, mysteryFirstTwo, engineSamples, rtp, hitPct: pct(hitW, W), stdDevX: +sd.toFixed(3), maxWin: E.WINCAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, layers: layerShare, bonuses, examples, errors };
    console.log(m.name.padEnd(8) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  sd ' + sd.toFixed(3) + 'x  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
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
