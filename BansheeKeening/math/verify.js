#!/usr/bin/env node
/* Banshee Keening: validates the compressed books and integer lookup weights independently of the builder (template
   kits/sablon-oyun/math/verify.js via OgreTenderizer, game part written for this engine). A local copy of what Studio checks
   at upload plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids; Mystery shares exact)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate · One Scream never pays 0
     every book replayed with independent code: the window shape (5-6-6-6-6-5; 6-7-7-7-7-6 in The Last Keen), BONUS cells
     (one per reel, none on a respin, in One Scream or under a banshee), banshee landings (reels 2-6, free reels only, x2,
     counts inside the landing table, two in One Scream, reels 4-6 on The Last Keen's first spin), every banshee covering
     exactly her reel, the walk (one reel left, +1 up to x20, bounces, walking off feeds the rose in the free spins), every
     way found again (pay x ways x the sum of banshee multipliers), the spin total x the rose rounded down, Keen respins,
     One Scream's rose jump, BONUS count and bonus kind, Mystery's two BONUS on reels 1 and 2, spin counters, retriggers
     (+5 spins, rose x2 / x3), the 300x floor of The Last Keen, bonus and round totals · sampled books rebuilt by the engine
   Also writes math/oynaklik.json: the weighted standard deviation of the payout (x bet) of every lookup table
   (Studio "Volatility" = this figure for the base table; AW has no target, it is reported).
     node math/verify.js [--modes base,wake]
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
const LAYOUT = [[5, 6, 6, 6, 6, 5], [6, 7, 7, 7, 7, 6]];
if (JSON.stringify(LAYOUT) !== JSON.stringify(E.LAYOUTS)) result.errors.push('engine window layouts differ from the written rules');
const PAY = E.T.pay, LAND = E.T.land, WALK_CAP = 20, ROSE_CAP = 1000;
if (E.T.walkCap !== WALK_CAP || E.T.roseCap !== ROSE_CAP) result.errors.push('engine banshee / rose limits differ from the written rules');
for (const s of PAYING) check0(PAY[s].every(x => Number.isInteger(x) && x >= 10), 'pay table entry below 0.01x for ' + s);
function check0(ok, m) { if (!ok) result.errors.push(m); }
const FS = { wake: { spins: 10, rose: 1, bounces: 0, layout: 0, retriggerRose: 2 }, storm: { spins: 10, rose: 4, bounces: 1, layout: 0, retriggerRose: 2 },
  lastkeen: { spins: 12, rose: 10, bounces: 1, layout: 1, retriggerRose: 3, opening: [3, 4, 5], floor: 30000, floorSpins: 200 } };
for (const k of Object.keys(FS)) for (const f of Object.keys(FS[k])) if (JSON.stringify(E.T.fs[k][f]) !== JSON.stringify(FS[k][f])) result.errors.push('engine bonus rule differs from the written rules: ' + k + '.' + f);
const RETRIGGER = 5, MAX_SPINS = 40, BONUS_OF = { wake: 3, storm: 4, lastkeen: 5 }, NAME = { wake: 'Wake', storm: 'Storm of Wails', lastkeen: 'The Last Keen' };
if (E.T.retrigger !== RETRIGGER || E.T.maxSpins !== MAX_SPINS) result.errors.push('engine retrigger / spin limit differs from the written rules');
const SCREAM_ROSE = E.T.screamRose.v;
const TYPES = new Set(['mystery', 'roseJump', 'reveal', 'walk', 'ways', 'spinWin', 'fsTrigger', 'expand', 'fsSpin', 'retrigger', 'overtime', 'floorTopUp', 'fsEnd', 'wincap', 'finalWin']);
const key = cells => cells.map(([c, r]) => c + ':' + r).join(',');
const sortCells = a => a.slice().sort((x, y) => x[0] - y[0] || x[1] - y[1]);
const wkey = ws => ws.map(w => w.c + ':' + w.mult + ':' + w.dir).join(',');
// ways of board g[c][r]; wm[c] = banshee multiplier on reel c (0 = none); pays in 1/1000 of the bet
function waysOf(g, wm) {
  const out = [];
  for (const s of PAYING) {
    let n = 0, ways = 1, real = false;
    for (let c = 0; c < COLS; c++) {
      const k = wm[c] ? 1 : g[c].filter(x => x === s).length;
      if (!k) break;
      if (!wm[c]) real = true;
      ways *= k; n++;
    }
    if (n < 3 || !real) continue;
    let m = 0; for (let c = 0; c < n; c++) m += wm[c];
    out.push({ sym: s, n, ways, pay: PAY[s][n - 3], mult: m || 1 });
  }
  return out;
}

function replay(b, mode, layer, check) {
  const ev = b.events, id = b.id;
  let i = 0, total = 0, capped = false;
  const want = (type, msg) => { check(ev[i] && ev[i].type === type, (msg || 'expected ' + type) + ' at event ' + i + ' of ' + id); return ev[i]; };
  for (const e of ev) check(TYPES.has(e.type), 'unknown event ' + e.type + ' ' + id);
  // shared state of the round: the banshees on the window and the rose window
  const S = { walkers: [], rose: 1, roseOn: false, roseGrow: false, bounces: 0, layout: 0 };
  // one walk event: every banshee one reel along her way (+1, at most WALK_CAP); off the window she is gone (her multiplier goes into the rose in the free spins)
  function walkStep() {
    const e = want('walk'); if (!e || e.type !== 'walk') return null; i++;
    const keep = [], steps = [];
    for (const w of S.walkers) {
      let to = w.c + w.dir, dir = w.dir;
      if (to < 0 || to >= COLS) {
        if (w.bounces > 0) { dir = -dir; to = w.c + dir; w.bounces--; }
        else { const add = S.roseGrow ? w.mult : 0; S.rose += add; steps.push({ from: w.c, to: null, mult: w.mult, rose: add }); continue; }
      }
      const mult = Math.min(WALK_CAP, w.mult + 1);
      steps.push({ from: w.c, to, mult });
      keep.push({ c: to, mult, dir, bounces: w.bounces });
    }
    S.walkers = keep;
    check(e.steps.length === steps.length && steps.every((s, k) => e.steps[k].from === s.from && e.steps[k].to === s.to && e.steps[k].mult === s.mult && (s.to !== null || e.steps[k].rose === s.rose)), 'banshee walk ' + id);
    check(wkey(e.walkers) === wkey(S.walkers) && e.rose === (S.roseOn ? S.rose : 1), 'banshees / rose after the walk ' + id);
    return e;
  }
  // one spin from its reveal. st: { gameType, respin, noBonus, firstTwo, landKey, landN, opening, before }
  function spin(st) {
    const r0 = want('reveal'); if (!r0 || r0.type !== 'reveal') return null; i++;
    const L = LAYOUT[S.layout];
    check(r0.gameType === st.gameType && !!r0.respin === !!st.respin && JSON.stringify(r0.rows) === JSON.stringify(L) && r0.board.length === COLS && r0.board.every((col, c) => col.length === L[c]), 'reveal shape ' + id);
    check(r0.rose === (S.roseOn ? S.rose : 1), 'rose window shown at the reveal ' + id);
    const g = r0.board;
    check(g.every(col => col.every(s => PAYING.includes(s) || s === 'W' || s === 'S')), 'unknown symbol ' + id);
    // BONUS: one per reel at most, listed, never on a respin / in One Scream, never on a banshee's reel
    const bonus = []; g.forEach((col, c) => col.forEach((s, r) => { if (s === 'S') bonus.push([c, r]); }));
    check(key(bonus) === key(sortCells(r0.bonus)) && g.every(col => col.filter(s => s === 'S').length <= 1), 'BONUS cells ' + id);
    check(JSON.stringify(r0.bonusCols) === JSON.stringify([0, 1, 2, 3, 4, 5].map(c => (bonus.some(x => x[0] === c) ? 1 : 0))), 'BONUS columns ' + id);
    if (st.noBonus || st.respin) check(bonus.length === 0, 'BONUS where none may land ' + id);
    // banshees: the walking ones stay on their reels; new ones on free reels 2-6 (no banshee, no BONUS), x2
    const before = new Set(S.walkers.map(w => w.c)), landed = r0.landed || [];
    check(landed.every(x => x.c >= 1 && x.c < COLS && !before.has(x.c) && !bonus.some(y => y[0] === x.c) && x.mult === 2 && x.r >= 0 && x.r < L[x.c]) && new Set(landed.map(x => x.c)).size === landed.length, 'banshee landing ' + id);
    if (st.landN != null) { const free = [1, 2, 3, 4, 5].filter(c => !before.has(c) && !bonus.some(y => y[0] === c)).length; check(landed.length === Math.min(st.landN, free), 'One Scream needs two banshees ' + id); }
    else if (st.opening) check(JSON.stringify(landed.map(x => x.c)) === JSON.stringify(st.opening.filter(c => !before.has(c) && !bonus.some(y => y[0] === c))), "The Last Keen's three opening banshees " + id);
    else check(landed.length <= LAND[st.landKey].length - 1, 'more banshees than the table allows ' + id);
    for (const x of landed) S.walkers.push({ c: x.c, mult: 2, dir: -1, bounces: S.bounces });
    S.walkers.sort((x, y) => x.c - y.c);
    check(wkey(r0.walkers) === wkey(S.walkers), 'banshees on the window ' + id);
    const wm = [0, 0, 0, 0, 0, 0]; for (const w of S.walkers) wm[w.c] = w.mult;
    check(g.every((col, c) => (wm[c] ? col.every(s => s === 'W') : col.every(s => s !== 'W'))), 'a banshee covers exactly her reel ' + id);
    // ways, then the spin total x the rose window, rounded down to 1/100
    const W = waysOf(g, wm);
    let win = 0;
    if (W.length) {
      const we = want('ways'); if (!we || we.type !== 'ways') return null; i++;
      check(we.wins.length === W.length, 'way count ' + id);
      let milli = 0;
      W.forEach((x, k) => { const got = we.wins[k] || {}; milli += x.pay * x.ways * x.mult;
        check(got.sym === x.sym && got.n === x.n && got.ways === x.ways && got.pay === x.pay && got.mult === x.mult && got.win === x.pay * x.ways * x.mult, 'way ' + x.sym + ' ' + id); });
      check(we.milli === milli, 'ways total ' + id);
      const sw = want('spinWin'); if (!sw || sw.type !== 'spinWin') return null; i++;
      const rose = S.roseOn ? S.rose : 1;
      win = Math.floor(milli * rose / 10);
      check(sw.milli === milli && sw.rose === rose && sw.win === win && sw.paid === Math.min(win, CAP - st.before), 'spin win ' + id);
    } else check(!(ev[i] && (ev[i].type === 'ways' || ev[i].type === 'spinWin')), 'win events without a way ' + id);
    const cap = st.before + win >= CAP;
    return { win: cap ? CAP - st.before : win, bonus, capped: cap, landed: landed.length };
  }
  // the Keen respins of a base-game round: walk, respin, until the last banshee is gone
  function keen(phase) {
    while (S.walkers.length) {
      if (!walkStep()) return null;
      if (!S.walkers.length) break;
      const r = spin({ gameType: 'basegame', respin: true, landKey: 'respin', before: total }); if (!r) return null;
      total += r.win;
      if (r.capped) return 'cap';
    }
    return 'ok';
  }
  function free(kind, before, cells) {
    const K = FS[kind], e = want('fsTrigger'); if (!e || e.type !== 'fsTrigger') return null; i++;
    S.walkers = []; S.rose = K.rose; S.roseOn = true; S.roseGrow = true; S.bounces = K.bounces;
    check(e.kind === kind && e.name === NAME[kind] && e.spins === K.spins && e.rose === K.rose && e.bounces === K.bounces && JSON.stringify(e.rows) === JSON.stringify(LAYOUT[K.layout]) &&
      e.ways === LAYOUT[K.layout].reduce((a, n) => a * n, 1) && key(sortCells(e.bonus)) === key(sortCells(cells)), 'bonus entry ' + id);
    if (K.layout !== S.layout) { const u = want('expand'); if (u && u.type === 'expand') { check(JSON.stringify(u.to) === JSON.stringify(LAYOUT[1]) && u.ways === 86436, 'the window opens ' + id); i++; } S.layout = K.layout; }
    let left = K.spins, n = 0, win = 0, cap = false, extra = 0;
    for (;;) {
      if (left <= 0) {
        if (!K.floor || win >= K.floor) break;
        if (extra >= K.floorSpins) { const t = want('floorTopUp'); if (t && t.type === 'floorTopUp') { check(t.add === K.floor - win && t.total === K.floor, 'floor top-up ' + id); i++; } win = K.floor; break; }
        extra++; left = 1;
        const o = want('overtime'); if (!o || o.type !== 'overtime') return null; i++;
        check(o.total === win && o.floor === K.floor && o.extra === extra, 'The Last Keen floor spin ' + id);
      }
      left--; n++;
      const s = want('fsSpin'); if (!s || s.type !== 'fsSpin') return null; i++;
      check(s.n === n && s.left === left && s.rose === S.rose, 'free spin counter ' + id);
      if (n > 1 && S.walkers.length) if (!walkStep()) return null;
      const r = spin({ gameType: 'freegame', landKey: kind, opening: n === 1 && K.opening ? K.opening : null, before: before + win }); if (!r) return null;
      win += r.win;
      if (r.capped) { cap = true; break; }
      if (r.bonus.length >= 3) {
        const add = Math.max(0, Math.min(RETRIGGER, MAX_SPINS - n - left)), rt = want('retrigger'); if (!rt || rt.type !== 'retrigger') return null; i++;
        left += add; const from = S.rose; S.rose = Math.min(ROSE_CAP, S.rose * K.retriggerRose);
        check(rt.add === add && rt.left === left && rt.roseFrom === from && rt.rose === S.rose, 'retrigger ' + id);
      }
      check(n + left <= MAX_SPINS + extra, 'more free spins than the limit ' + id);
    }
    if (cap) { const w = want('wincap'); if (w && w.type === 'wincap') { check(w.win === CAP, 'wincap ' + id); i++; } capped = true; }
    else if (K.floor) check(win >= K.floor, 'The Last Keen under its floor ' + id);
    const f = want('fsEnd'); if (f && f.type === 'fsEnd') { check(f.kind === kind && f.spins === n && f.extra === extra && f.win === win && f.rose === S.rose, 'bonus end ' + id); i++; }
    return { win, spins: n };
  }
  let kind = null, bonusWin = 0;
  if (mode === 'scream') {
    const j = want('roseJump'); if (!j || j.type !== 'roseJump') return {}; i++;
    check(SCREAM_ROSE.includes(j.rose), 'One Scream rose level ' + id);
    S.rose = j.rose; S.roseOn = true; S.roseGrow = false;
    const r = spin({ gameType: 'basegame', noBonus: true, landN: 2, before: 0 }); if (!r) return {};
    total = r.win;
    let k = r.capped ? 'cap' : keen('scream'); if (!k) return {};
    if (k === 'cap') { const w = want('wincap'); if (w && w.type === 'wincap') i++; capped = true; total = CAP; }
    check(total > 0, 'a One Scream round pays nothing ' + id);
  } else {
    if (mode === 'mystery') { const m = want('mystery'); if (!m || m.type !== 'mystery') return {}; check(m.kind === layer.ad && m.index === E.T.mystery.kinds.indexOf(layer.ad), 'Mystery result is not its layer ' + id); i++; }
    const r = spin({ gameType: 'basegame', landKey: 'base', before: 0 }); if (!r) return {};
    total = r.win;
    const nb = r.bonus.length;
    if (E.isSpin(mode)) { kind = nb >= 5 ? 'lastkeen' : nb === 4 ? 'storm' : nb === 3 ? 'wake' : null; check(kind === layer.kind && nb >= layer.lo && nb <= layer.hi, 'round is in the wrong layer ' + id); }
    else if (mode === 'mystery') {
      kind = layer.kind; check(nb === (kind ? BONUS_OF[kind] : 2), 'Mystery BONUS count ' + id);
      const two = r.bonus.filter(x => x[0] < 2).length; check(two === 2, 'Mystery opening spin without a BONUS on reels 1 and 2 ' + id);
      MYS.books++; if (two === 2) MYS.firstTwo++; const c = MYS.counts[layer.ad] || (MYS.counts[layer.ad] = {}); c[nb] = (c[nb] || 0) + 1;
    }
    else { kind = mode; check(nb === BONUS_OF[kind], 'bought bonus BONUS count ' + id); }
    let k = r.capped ? 'cap' : keen('base'); if (!k) return {};
    if (k === 'cap') { const w = want('wincap'); if (w && w.type === 'wincap') i++; capped = true; kind = null; total = CAP; }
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
    if (m.name === 'scream') check(hitW === W, 'a One Scream round pays nothing');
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
