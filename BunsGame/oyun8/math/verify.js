#!/usr/bin/env node
/* Validates the actual compressed books and integer lookup weights, independently of the builder (template; generalised
   from UndertakersToll/math/verify.js). A local copy of what Studio checks at upload, plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate
     every book replayed with independent code: board tokens, moons and layers, goblets and the belly, hold and respin (open
     cells, counter, full board), every drink re-priced (sum of the coins x belly), sticky coins, bonus counters and totals ·
     sampled books rebuilt by the engine, byte for byte
   The game-specific part is the function `replay` (events of THIS engine): a new game rewrites it with its own rules.
     node math/verify.js [--modes base,snack]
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
const TYPES = new Set(['mystery', 'reveal', 'gobletAdd', 'holdStart', 'respin', 'lock', 'fullBoard', 'holdEnd', 'drink', 'fsTrigger', 'fsSpin', 'fsEnd', 'wincap', 'finalWin']);
const T = E.T, NC = E.N, NR = E.ROWS, CAP = E.WINCAP, BL = new Set(E.BLANKS);
const tokOk = s => s === 'M' || BL.has(s) || /^C[1-9]\d*$/.test(s) || /^G[1-9]\d*$/.test(s);
const coinT = s => /^C\d+$/.test(s), gobT = s => /^G\d+$/.test(s), num = s => +s.slice(1);
const COINVALS = new Set([].concat(...Object.values(T.coinV).map(d => d.v))), GOBVALS = new Set([].concat(...Object.values(T.gobV).map(d => d.v)));
const coinsOn = b => { const o = []; for (let c = 0; c < NC; c++) for (let r = 0; r < NR; r++) if (coinT(b[c][r])) o.push({ c, r, v: num(b[c][r]) }); return o; };
const openOf = b => { const o = []; for (let c = 0; c < NC; c++) for (let r = 0; r < NR; r++) { const s = b[c][r]; if (!coinT(s) && !gobT(s) && s !== 'M') o.push(c * 10 + r); } return o; };
const sameCoins = (x, y) => Array.isArray(x) && x.length === y.length && x.every((e, i) => e.c === y[i].c && e.r === y[i].r && e.v === y[i].v);
const KIND_OF = { 3: 'shift', 4: 'compound', 5: 'blood' };
/* Rules re-checked from the board, independent of the engine:
   tokens and moons (one per reel, base reveals only, count = layer / bought mode); anticipation; goblets add their number to the
   belly; 3+ coins in a base-type reveal start a hold (never in Compound Interest / Blood Moon); a respin spins exactly the open
   cells; the counter goes back to 3 on a new coin, else down by 1; the hold ends at 0 or on a full board, which doubles the belly;
   every drink is (sum of all coins on the board) x belly; Night Shift keeps the belly, Compound Interest starts every spin at x1,
   Blood Moon starts at x5 and keeps it; sticky coins stay; every free spin shows a coin; Midnight Snack opens with 6-8 coins and
   x3; totals, the max-win cut and the bonus win. */
function replay(b, mode, layer, check) {
  const id = b.id; let board = null, belly = 1, total = 0, capped = false, phase = 'base', kind = null, fsStart = 0, spinsDone = 0;
  let hold = null, pendingHold = false, kept = [], pickedKind = null, firstReveal = true, drinks = 0, bonusWin = 0;
  const pay = w => { if (capped) return; total += w; if (total >= CAP) { total = CAP; capped = true; } };
  for (let i = 0; i < b.events.length; i++) {
    const e = b.events[i];
    check(TYPES.has(e.type), 'unknown event ' + e.type);
    if (pendingHold && e.type !== 'gobletAdd') { check(e.type === 'holdStart', 'a reveal with 3+ coins must start a hold ' + id); pendingHold = false; }
    if (capped && e.type !== 'wincap') check(e.type === 'fsEnd' || e.type === 'finalWin', 'events after the max win ' + id);
    switch (e.type) {
      case 'mystery': check(mode === 'mystery' && i === 0 && e.pick === layer.ad, 'mystery pick / layer ' + id); pickedKind = e.pick; break;
      case 'reveal': {
        const free = phase !== 'base';
        check(e.gameType === (free ? 'freegame' : 'basegame'), 'gameType ' + id);
        check(Array.isArray(e.board) && e.board.length === NC && e.board.every(col => col.length === NR && col.every(tokOk)), 'board shape / tokens ' + id);
        board = e.board.map(col => col.slice()); drinks = 0;
        const perReel = board.map(col => col.filter(s => s === 'M').length), moons = perReel.reduce((x, y) => x + y, 0);
        check(perReel.every(n => n <= 1), 'two moons on one reel ' + id);
        for (const col of board) for (const s of col) { if (coinT(s)) check(COINVALS.has(num(s)), 'coin value not in a table ' + id); if (gobT(s)) check(GOBVALS.has(num(s)), 'goblet value not in a table ' + id); }
        if (!free) {
          const want = []; let seen = 0; for (let c = 0; c < NC; c++) { want.push(seen >= 2 ? 1 : 0); seen += perReel[c]; }
          check(JSON.stringify(e.anticipation) === JSON.stringify(want), 'anticipation ' + id);
          check(firstReveal, 'a second base reveal ' + id);
          if (mode === 'snack') { const n = coinsOn(board).length; check(moons === 0 && T.snack.start.v.includes(n), 'snack opening coins ' + id); belly = T.snack.belly; }
          else check(layer.moons.includes(moons), 'round is in the wrong layer (moons ' + moons + ') ' + id);
          firstReveal = false;
        } else {
          check(moons === 0, 'moon in a free spin ' + id);
          check(coinsOn(board).length >= 1, 'a free spin without a coin ' + id);
          if (kind !== 'shift') {   // sticky coins: every coin of the last spin is still there, and listed as sticky
            const st = (e.sticky || []).map(([c, r]) => c * 10 + r).sort((x, y) => x - y), want = kept.map(x => x.c * 10 + x.r).sort((x, y) => x - y);
            check(JSON.stringify(st) === JSON.stringify(want) && kept.every(x => board[x.c][x.r] === 'C' + x.v), 'sticky coins ' + id);
          } else check(!e.sticky, 'sticky cells in Night Shift ' + id);
        }
        check(e.belly === belly, 'belly at reveal ' + id);
        if ((phase === 'base' || kind === 'shift') && coinsOn(board).length >= 3) pendingHold = true;
        break;
      }
      case 'gobletAdd': {
        check(!!board && gobT(board[e.c][e.r]) && num(board[e.c][e.r]) === e.add, 'goblet cell ' + id);
        belly += e.add; check(e.belly === belly, 'belly after a goblet ' + id); break;
      }
      case 'holdStart':
        check(!!board && !hold && sameCoins(e.coins, coinsOn(board)) && e.coins.length >= 3 && e.lives === T.lives && e.belly === belly && (phase === 'base' || kind === 'shift'), 'hold start ' + id);
        hold = { lives: T.lives, n: 0, landed: [], full: false }; break;
      case 'respin': {
        check(!!hold, 'respin outside a hold ' + id); if (!hold) break;
        const open = openOf(board);
        check(hold.lives > 0 && open.length > 0, 'respin after the hold should have ended ' + id);
        check(JSON.stringify(e.cells.map(x => x.c * 10 + x.r)) === JSON.stringify(open) && e.cells.every(x => tokOk(x.s) && x.s !== 'M'), 'respin cells are not the open cells ' + id);
        for (const x of e.cells) { board[x.c][x.r] = x.s; if (coinT(x.s)) check(COINVALS.has(num(x.s)), 'coin value ' + id); if (gobT(x.s)) check(GOBVALS.has(num(x.s)), 'goblet value ' + id); }
        hold.landed = e.cells.filter(x => coinT(x.s)).map(x => ({ c: x.c, r: x.r, v: num(x.s) }));
        hold.n++; hold.lives = hold.landed.length ? T.lives : hold.lives - 1;
        check(e.n === hold.n && e.lives === hold.lives, 'respin counter ' + id); break;
      }
      case 'lock': check(!!hold && hold.landed.length > 0 && sameCoins(e.cells, hold.landed) && e.lives === T.lives, 'lock cells ' + id); break;
      case 'fullBoard':
        check(!!hold && openOf(board).length === 0 && e.from === belly && e.belly === belly * T.fullBoard, 'full board ' + id);
        belly *= T.fullBoard; if (hold) hold.full = true; break;
      case 'holdEnd': {
        const open = openOf(board).length;
        check(!!hold && e.respins === hold.n && e.full === (open === 0) && hold.full === e.full && (e.full || hold.lives === 0) && e.coins === coinsOn(board).length && e.belly === belly, 'hold end ' + id);
        hold = null; break;
      }
      case 'drink': {
        const coins = coinsOn(board), sum = coins.reduce((x, y) => x + y.v, 0);
        check(!hold && !pendingHold && drinks === 0 && sameCoins(e.coins, coins) && e.sum === sum && e.belly === belly && e.win === sum * belly, 'drink ' + id);
        drinks++; pay(e.win); break;
      }
      case 'fsTrigger': {
        const moons = board ? board.flat().filter(s => s === 'M').length : 0;
        check(phase === 'base' && !hold && moons >= 3 && e.kind === KIND_OF[moons] && e.spins === T.fsSpins && (!pickedKind || pickedKind === e.kind), 'bonus trigger ' + id);
        if (mode === 'shift' || mode === 'compound') check(e.kind === mode, 'bought bonus kind ' + id);
        phase = 'fs'; kind = e.kind; fsStart = total; spinsDone = 0; kept = [];
        belly = kind === 'blood' ? T.bloodBelly : 1; break;
      }
      case 'fsSpin': {
        check(phase === 'fs' && !hold, 'free spin outside a bonus ' + id);
        if (kind !== 'shift' && spinsDone > 0) kept = coinsOn(board);
        spinsDone++; if (kind === 'compound') belly = 1;
        check(e.n === spinsDone && e.left === T.fsSpins - spinsDone && e.belly === belly, 'free spin counter / belly ' + id); break;
      }
      case 'wincap': check(capped && e.win === CAP, 'max win cut ' + id); break;
      case 'fsEnd':
        check(phase === 'fs' && e.kind === kind && e.spins === spinsDone && (capped || spinsDone === T.fsSpins) && e.win === total - fsStart && e.belly === belly, 'bonus end ' + id);
        bonusWin = e.win; phase = 'end'; break;
      case 'finalWin': check(i === b.events.length - 1 && e.win === total && phase !== 'fs' && !hold, 'round total ' + id); break;
    }
  }
  check(!capped || b.payoutMultiplier === CAP, 'capped round pays the max win ' + id);
  check(!(layer.moons && layer.moons[0] >= 3) || kind !== null || capped, 'bonus layer without a bonus ' + id);
  if (['snack', 'shift', 'compound', 'mystery'].includes(mode)) check(b.payoutMultiplier > 0, 'a bought round paid nothing ' + id);
  return { kind, bonusWin };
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
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, rtp, hitPct: pct(hitW, W), maxWin: E.WINCAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, layers: layerShare, bonuses, examples, errors };
    console.log(m.name.padEnd(8) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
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
