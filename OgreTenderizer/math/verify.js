#!/usr/bin/env node
/* Ogre Tenderizer: validates the compressed books and integer lookup weights independently of the builder (template
   kits/sablon-oyun/math/verify.js via WerewolfCurfew, game part written for this engine). A local copy of what Studio checks
   at upload plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids; Mystery shares exact)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate · One Chop never pays 0
     every book replayed with independent code: BONUS cells (one per reel), cleavers (reels 2-6, values, counts, sticky
     cleavers of Butcher's Dozen carried exactly, 4 at most), prime cuts (free spins only, on paying symbols), the Weigh-In
     (weight +1 per cut, every level the weight reaches, +3 spins inside the 40-spin limit, the letter that leaves), letters
     that left the rail never drawn again, every winning line found again on the board (30 lines; 40 in Ogre's Banquet)
     with its pay and cleaver product, the spin total x the scale level, One Chop's scale jump, BONUS count and bonus kind,
     spin counters, retriggers, the sixth row and the 300x floor of Ogre's Banquet, bonus and round totals
     · sampled books rebuilt by the engine
   Also writes math/oynaklik.json: the weighted standard deviation of the payout (x bet) of every lookup table
   (Studio "Volatility" = this figure for the base table; AW has no target, it is reported).
     node math/verify.js [--modes base,market]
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
const COLS = 6, CAP = 2500000;
const PAYING = ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1'];
// the brass scale, as the rules page states it
const LEVEL = { mult: [1, 2, 3, 5, 10, 25], need: [0, 4, 9, 15, 22, 30], name: ['Scraps', 'Light', 'Heavy', 'Monster', 'Banquet', 'Feast'], spins: 3, removes: [null, 'L1', 'L2', 'L3', 'L4', null] };
for (const f of Object.keys(LEVEL)) if (JSON.stringify(E.T.levels[f]) !== JSON.stringify(LEVEL[f])) result.errors.push('engine scale differs from the written rules: levels.' + f);
const gone = level => PAYING.slice(0, Math.min(level, 4));      // letters off the rail at a level
// the 40 fixed lines (row per reel, r = 0 top); 30 on the 6 x 5 rail, all 40 on the 6 x 6 rail of Ogre's Banquet
const LINES = [
  [0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1], [2, 2, 2, 2, 2, 2], [3, 3, 3, 3, 3, 3], [4, 4, 4, 4, 4, 4], [0, 1, 2, 2, 1, 0],
  [4, 3, 2, 2, 3, 4], [1, 2, 3, 3, 2, 1], [3, 2, 1, 1, 2, 3], [2, 1, 0, 0, 1, 2], [2, 3, 4, 4, 3, 2], [0, 1, 0, 1, 0, 1],
  [1, 0, 1, 0, 1, 0], [1, 2, 1, 2, 1, 2], [2, 1, 2, 1, 2, 1], [2, 3, 2, 3, 2, 3], [3, 2, 3, 2, 3, 2], [3, 4, 3, 4, 3, 4],
  [4, 3, 4, 3, 4, 3], [0, 0, 1, 1, 0, 0], [1, 1, 0, 0, 1, 1], [1, 1, 2, 2, 1, 1], [2, 2, 1, 1, 2, 2], [2, 2, 3, 3, 2, 2],
  [3, 3, 2, 2, 3, 3], [3, 3, 4, 4, 3, 3], [4, 4, 3, 3, 4, 4], [0, 1, 2, 3, 4, 4], [4, 3, 2, 1, 0, 0], [1, 0, 0, 0, 0, 1],
  [5, 5, 5, 5, 5, 5], [3, 4, 5, 5, 4, 3], [5, 4, 3, 3, 4, 5], [4, 5, 4, 5, 4, 5], [5, 4, 5, 4, 5, 4], [4, 4, 5, 5, 4, 4],
  [5, 5, 4, 4, 5, 5], [4, 5, 5, 5, 5, 4], [5, 4, 4, 4, 4, 5], [1, 2, 3, 4, 5, 5],
];
if (JSON.stringify(LINES) !== JSON.stringify(E.LINES)) result.errors.push('engine lines differ from the published line table');
const PAY = E.T.pay, CLEAVERS = E.T.cleavers, CUTS = E.T.cuts, CHOP_LEVEL = E.T.chopLevel;
const FS = { market: { spins: 10, start: 0, top: 5, sticky: false, rows: 5 }, dozen: { spins: 13, start: 2, top: 5, sticky: true, rows: 5, maxSticky: 4 },
  banquet: { spins: 15, start: 4, top: 5, sticky: false, rows: 6, floor: 30000, floorSpins: 200 } };
for (const k of Object.keys(FS)) for (const f of Object.keys(FS[k])) if (E.T.fs[k][f] !== FS[k][f]) result.errors.push('engine bonus rule differs from the written rules: ' + k + '.' + f);
const RETRIGGER = 5, MAX_SPINS = 40, BONUS_OF = { market: 3, dozen: 4, banquet: 5 }, NAME = { market: 'Market Day', dozen: "Butcher's Dozen", banquet: "Ogre's Banquet" };
if (E.T.retrigger !== RETRIGGER || E.T.maxSpins !== MAX_SPINS) result.errors.push('engine retrigger / spin limit differs from the written rules');
const TYPES = new Set(['mystery', 'reveal', 'scaleJump', 'weighIn', 'levelUp', 'lines', 'spinWin', 'fsTrigger', 'expand', 'fsSpin', 'retrigger', 'overtime', 'floorTopUp', 'fsEnd', 'wincap', 'finalWin']);
const key = cells => cells.map(([c, r]) => c + ':' + r).join(',');
const sortCells = a => a.slice().sort((x, y) => x[0] - y[0] || x[1] - y[1]);
const linesOn = R => (R >= 6 ? 40 : 30);
// winning lines of board g[c][r] with cleaver values cv['c:r']
function linesOf(g, cv) {
  const R = g[0].length, out = [];
  for (let li = 0; li < linesOn(R); li++) {
    const L = LINES[li], s = g[0][L[0]];
    if (!PAYING.includes(s)) continue;
    let n = 1, mult = 1;
    while (n < COLS) { const t = g[n][L[n]]; if (t === s) n++; else if (t === 'W') { mult *= cv[n + ':' + L[n]]; n++; } else break; }
    if (n >= 3) out.push({ li, s, n, mult, pay: PAY[s][n - 3] });
  }
  return out;
}

function replay(b, mode, layer, check) {
  const ev = b.events, id = b.id;
  let i = 0, total = 0, capped = false;
  const want = (type, msg) => { check(ev[i] && ev[i].type === type, (msg || 'expected ' + type) + ' at event ' + i + ' of ' + id); return ev[i]; };
  for (const e of ev) check(TYPES.has(e.type), 'unknown event ' + e.type + ' ' + id);
  // one spin from its reveal. st: { gameType, rows, level, weight, top, ckey, cutKey, sticky (array or null), maxSticky, sure, noBonus,
  //   exactCleavers, chop, before, planned (free spins played + left, for the level spins' room) }
  function spin(st) {
    const r0 = want('reveal'); if (!r0 || r0.type !== 'reveal') return null; i++;
    const R = st.rows;
    check(r0.gameType === st.gameType && r0.rows === R && r0.board.length === COLS && r0.board.every(col => col.length === R), 'reveal shape ' + id);
    check(r0.level === st.level && r0.levelMult === LEVEL.mult[st.level], 'scale level shown at the reveal ' + id);
    const g = r0.board, off = gone(st.level);
    check(g.every(col => col.every(s => PAYING.includes(s) || s === 'W' || s === 'S')), 'unknown symbol ' + id);
    check(g.every(col => col.every(s => !off.includes(s))), 'a letter that left the rail is back on it ' + id);
    // BONUS: one per reel at most, listed, never in One Chop
    const bonus = []; g.forEach((col, c) => col.forEach((s, r) => { if (s === 'S') bonus.push([c, r]); }));
    check(key(bonus) === key(sortCells(r0.bonus)) && g.every(col => col.filter(s => s === 'S').length <= 1), 'BONUS cells ' + id);
    check(JSON.stringify(r0.bonusCols) === JSON.stringify([0, 1, 2, 3, 4, 5].map(c => (bonus.some(x => x[0] === c) ? 1 : 0))), 'BONUS columns ' + id);
    if (st.noBonus) check(bonus.length === 0, 'BONUS in One Chop ' + id);
    // cleavers: the sticky ones first (exactly the ones carried), then the new ones; reels 2-6, values from the feature's table
    check(JSON.stringify(r0.sticky) === JSON.stringify(st.sticky || []), 'sticky cleavers carried ' + id);
    const C = CLEAVERS[st.ckey], cv = {}, wcells = [];
    for (const k of (st.sticky || []).concat(r0.cleavers)) { check(k.c >= 1 && k.c < COLS && k.r >= 0 && k.r < R && C.v.includes(k.mult) && !cv[k.c + ':' + k.r], 'cleaver cell/value ' + id); cv[k.c + ':' + k.r] = k.mult; wcells.push([k.c, k.r]); }
    check(r0.cleavers.length <= C.n.length - 1, 'number of new cleavers ' + id);
    if (st.maxSticky) check((st.sticky || []).length + r0.cleavers.length <= st.maxSticky, 'more cleavers on the rail than allowed ' + id);
    if (st.exactCleavers) check(r0.cleavers.length === st.exactCleavers, 'One Chop needs exactly ' + st.exactCleavers + ' cleavers ' + id);
    const w = []; g.forEach((col, c) => col.forEach((s, r) => { if (s === 'W') w.push([c, r]); }));
    check(key(w) === key(sortCells(wcells)), 'cleaver cells on the board ' + id);
    // prime cuts: free spins only, on paying symbols, distinct cells
    const cuts = r0.cuts || [];
    if (!st.cutKey) check(cuts.length === 0, 'prime cut outside the free spins ' + id);
    else check(cuts.length <= CUTS[st.cutKey].length - 1 && new Set(cuts.map(([c, r]) => c + ':' + r)).size === cuts.length && cuts.every(([c, r]) => c >= 0 && c < COLS && r >= 0 && r < R && PAYING.includes(g[c][r])), 'prime cut cells ' + id);
    let level = st.level, weight = st.weight, added = 0;
    // One Chop: the scale jumps to its level before the lines are paid
    if (st.chop) {
      const j = want('scaleJump'); if (!j || j.type !== 'scaleJump') return null; i++;
      check(j.level >= 1 && j.level <= 5 && CHOP_LEVEL[j.level] > 0 && j.name === LEVEL.name[j.level] && j.mult === LEVEL.mult[j.level], 'One Chop scale jump ' + id);
      level = j.level;
    }
    // Weigh-In: +1 weight per prime cut, then every level the weight reaches (+3 spins while there is room, a letter leaves)
    if (cuts.length) {
      weight += cuts.length;
      const wi = want('weighIn'); if (!wi || wi.type !== 'weighIn') return null; i++;
      check(wi.cuts === cuts.length && wi.weight === weight && wi.level === level, 'Weigh-In ' + id);
      while (level < st.top && weight >= LEVEL.need[level + 1]) {
        level++;
        const room = Math.max(0, Math.min(LEVEL.spins, MAX_SPINS - st.planned - added)); added += room;
        const u = want('levelUp'); if (!u || u.type !== 'levelUp') return null; i++;
        check(u.level === level && u.name === LEVEL.name[level] && u.mult === LEVEL.mult[level] && u.add === room && u.removed === LEVEL.removes[level] && u.weight === weight, 'level up ' + id);
      }
    }
    check(!(ev[i] && ev[i].type === 'levelUp'), 'level up the weight does not reach ' + id);
    // lines, then the spin total x the scale level
    const L = linesOf(g, cv);
    if (st.sure) check(L.length > 0, 'One Chop spin without a winning line ' + id);
    let win = 0, sum = 0;
    if (L.length) {
      const le = want('lines'); if (!le || le.type !== 'lines') return null; i++;
      check(le.lines.length === L.length, 'line count ' + id);
      L.forEach((x, k) => {
        const got = le.lines[k] || {}, cells = []; for (let c = 0; c < x.n; c++) cells.push([c, LINES[x.li][c]]);
        sum += x.pay * x.mult;
        check(got.line === x.li && got.sym === x.s && got.n === x.n && key(got.cells || []) === key(cells) && got.pay === x.pay && got.cleaver === x.mult && got.win === x.pay * x.mult, 'line ' + x.li + ' ' + id);
      });
      check(le.sum === sum, 'line total ' + id);
      const sw = want('spinWin'); if (!sw || sw.type !== 'spinWin') return null; i++;
      win = sum * LEVEL.mult[level];
      check(sw.sum === sum && sw.level === level && sw.levelMult === LEVEL.mult[level] && sw.win === win && sw.paid === Math.min(win, CAP - st.before), 'spin win ' + id);
    }
    if (st.sticky) for (const k of r0.cleavers) st.sticky.push({ c: k.c, r: k.r, mult: k.mult });
    const cap = st.before + win >= CAP;
    return { win: cap ? CAP - st.before : win, bonus, capped: cap, level, weight, added };
  }
  function free(kind, before, cells) {
    const K = FS[kind], e = want('fsTrigger'); if (!e || e.type !== 'fsTrigger') return null; i++;
    check(e.kind === kind && e.name === NAME[kind] && e.spins === K.spins && e.level === K.start && e.levelName === LEVEL.name[K.start] && e.levelMult === LEVEL.mult[K.start] &&
      e.weight === LEVEL.need[K.start] && e.top === K.top && JSON.stringify(e.removed) === JSON.stringify(gone(K.start)) && e.sticky === K.sticky && e.rows === K.rows &&
      e.lines === linesOn(K.rows) && key(sortCells(e.bonus)) === key(sortCells(cells)), 'bonus entry ' + id);
    let rows = 5;
    if (K.rows > 5) { const u = want('expand'); if (u && u.type === 'expand') { check(u.from === 5 && u.to === 6 && u.lines === 40, 'sixth row ' + id); i++; } rows = 6; }
    const st = { gameType: 'freegame', rows, level: K.start, weight: LEVEL.need[K.start], top: K.top, ckey: kind, cutKey: kind, sticky: K.sticky ? [] : null, maxSticky: K.maxSticky || 0, before };
    let left = K.spins, n = 0, win = 0, cap = false, extra = 0;
    for (;;) {
      if (left <= 0) {
        if (!K.floor || win >= K.floor) break;
        if (extra >= K.floorSpins) { const t = want('floorTopUp'); if (t && t.type === 'floorTopUp') { check(t.add === K.floor - win && t.total === K.floor, 'floor top-up ' + id); i++; } win = K.floor; break; }
        extra++; left = 1;
        const o = want('overtime'); if (!o || o.type !== 'overtime') return null; i++;
        check(o.total === win && o.floor === K.floor && o.extra === extra, "Ogre's Banquet floor spin " + id);
      }
      left--; n++;
      const s = want('fsSpin'); if (!s || s.type !== 'fsSpin') return null; i++;
      check(s.n === n && s.left === left && s.rows === st.rows && s.level === st.level && s.weight === st.weight, 'free spin counter ' + id);
      st.before = before + win; st.planned = n + left;
      const r = spin(st); if (!r) return null;
      st.level = r.level; st.weight = r.weight; win += r.win; left += r.added;
      if (r.capped) { cap = true; break; }
      if (r.bonus.length >= 3) {
        const add = Math.max(0, Math.min(RETRIGGER, MAX_SPINS - n - left)), rt = want('retrigger'); if (!rt || rt.type !== 'retrigger') return null; i++;
        left += add;
        check(rt.add === add && rt.left === left, 'retrigger ' + id);
      }
      check(n + left <= MAX_SPINS + extra, 'more free spins than the limit ' + id);
    }
    if (cap) { const w = want('wincap'); if (w && w.type === 'wincap') { check(w.win === CAP, 'wincap ' + id); i++; } capped = true; }
    else if (K.floor) check(win >= K.floor, "Ogre's Banquet under its floor " + id);
    const f = want('fsEnd'); if (f && f.type === 'fsEnd') { check(f.kind === kind && f.spins === n && f.extra === extra && f.win === win && f.level === st.level && f.weight === st.weight && f.rows === st.rows, 'bonus end ' + id); i++; }
    return { win, spins: n };
  }
  let kind = null, bonusWin = 0;
  if (mode === 'chop') {
    const r = spin({ gameType: 'basegame', rows: 5, level: 0, weight: 0, top: 5, ckey: 'chop', cutKey: null, sticky: null, sure: true, noBonus: true, exactCleavers: 3, chop: true, before: 0, planned: 0 }); if (!r) return {};
    total = r.win; if (r.capped) { const w = want('wincap'); if (w && w.type === 'wincap') i++; capped = true; }
  } else {
    if (mode === 'mystery') { const m = want('mystery'); if (!m || m.type !== 'mystery') return {}; check(m.kind === layer.ad && m.index === E.T.mystery.kinds.indexOf(layer.ad), 'Mystery result is not its layer ' + id); i++; }
    const r = spin({ gameType: 'basegame', rows: 5, level: 0, weight: 0, top: 0, ckey: 'base', cutKey: null, sticky: null, before: 0, planned: 0 }); if (!r) return {};
    total = r.win;
    const nb = r.bonus.length;
    if (E.isSpin(mode)) { kind = nb >= 5 ? 'banquet' : nb === 4 ? 'dozen' : nb === 3 ? 'market' : null; check(kind === layer.kind && nb >= layer.lo && nb <= layer.hi, 'round is in the wrong layer ' + id); }
    else if (mode === 'mystery') {
      kind = layer.kind; check(nb === (kind ? BONUS_OF[kind] : 2), 'Mystery BONUS count ' + id);
      const two = r.bonus.filter(x => x[0] < 2).length; check(two === 2, 'Mystery opening spin without a BONUS on reels 1 and 2 ' + id);
      MYS.books++; if (two === 2) MYS.firstTwo++; const c = MYS.counts[layer.ad] || (MYS.counts[layer.ad] = {}); c[nb] = (c[nb] || 0) + 1;
    }
    else { kind = mode; check(nb === BONUS_OF[kind], 'bought bonus BONUS count ' + id); }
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
    if (m.name === 'chop') check(hitW === W, 'a One Chop round pays nothing');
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
      check(MYS.books === n && MYS.firstTwo === n, 'Mystery books without a BONUS on reels 1 and 2');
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
