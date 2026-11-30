#!/usr/bin/env node
'use strict';
/* Bonelegs — validates the actual compressed books and integer lookup weights, independently of the builder
   (a local stand-in for the Stake Engine Studio checks plus our own rules):
   - file format, book/CSV agreement and order, uint64 weights;
   - every round replayed from its events with its OWN rule code: board shape, one BONUS per column, one mortar per row,
     one STOMP per spin, each flight re-burnt from the board (BONUS/STOMP do not burn), each lantern action recomputed
     (first dark lantern lights, else the lowest climbs; STOMP lifts every burning lantern), every run re-priced with an
     independent line evaluator, sticky embers, spin counters, retriggers, win cap, round total;
   - mode shape (Wild Ride: 3-5 mortars on separate rows, trails of 3+, always pays; bought bonuses open with a plain spin;
     Scorched Trail's first spin and every Black Rider spin have a mortar);
   - RTP recomputed from the CSV in integer math: inside 96.15%-96.30% in every mode, spread <= 0.15;
   - strata weights equal the exact natural shares, Mystery odds exact;
   - max win reached by a natural round in every mode and not rarer than 1 in 10M; base hit rate >= 1 in 20;
   - risk: P(>=5000x) <= 1%, P(>=10000x) <= 0.2%.
   Writes math/validation.json and math/ornek-turlar.json (example round ids for tests).   Usage: node math/verify.js [--modes base,turn] [--test <folder>] */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), crypto = require('crypto');
const args = process.argv.slice(2), only = args.includes('--modes') ? args[args.indexOf('--modes') + 1].split(',') : null;
const TEST = args.includes('--test') ? path.resolve(args[args.indexOf('--test') + 1]) : null;      // a trial build made by run.js --test
const E = require('../engine.js'), ROOT = path.join(__dirname, '..'), OUT = TEST || path.join(ROOT, 'publish');
const U64 = (1n << 64n) - 1n;
const build = JSON.parse(fs.readFileSync(TEST ? path.join(OUT, 'report.json') : path.join(ROOT, 'math/report.json'), 'utf8'));
const index = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8'));
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const result = { checkedAt: new Date().toISOString(), fullVerification: !only, engineSha256: sha(path.join(ROOT, 'engine.js')), rtpBand: [96.15, 96.30], modes: {}, errors: [] };
if (!TEST && (!fs.existsSync(path.join(ROOT, 'game/engine.js')) || sha(path.join(ROOT, 'engine.js')) !== sha(path.join(ROOT, 'game/engine.js')))) result.errors.push('engine.js and game/engine.js differ');
const pct = (n, d) => Number(n * 100000000n / d) / 1000000;
const TYPES = new Set(['reveal', 'mortar', 'stomp', 'win', 'trigger', 'mystery', 'fsTrigger', 'fsSpin', 'addSpins', 'wincap', 'fsEnd', 'finalWin']);
const T = E.T, LADDER = T.ladder, REG = E.REG, SYMS = new Set([...REG, 'W', 'We', 'S', 'X']);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sumL = L => { const lit = L.filter(v => v > 0); return lit.length ? lit.reduce((a, v) => a + v, 0) : 1; };
const up = v => LADDER[Math.min(LADDER.length - 1, LADDER.indexOf(v) + 1)];

// independent line evaluator: every window of 3+ cells on the 5 rows and 5 columns; a window pays when all its cells are
// wild or one regular symbol (all wild = H1); the line pays its best window (ties: higher symbol)
function evalBoard(g) {
  const out = [], rank = s => REG.indexOf(s);
  for (let line = 0; line < 10; line++) {
    const t = []; for (let i = 0; i < 5; i++) t.push(line < 5 ? g[i][line] : g[line - 5][i]);
    let best = null;
    for (let n = 5; n >= 3; n--) for (let a = 0; a + n <= 5; a++) {
      const w = t.slice(a, a + n), reg = [...new Set(w.filter(x => x !== 'We' && x !== 'W'))];
      if (reg.length > 1 || (reg.length === 1 && !REG.includes(reg[0]))) continue;
      const sym = reg.length ? reg[0] : 'H1', pay = T.pay[sym][n - 3];
      if (!best || pay > best.pay || (pay === best.pay && rank(sym) > rank(best.sym))) best = { line, sym, n, start: a, pay };
    }
    if (best) out.push(best);
  }
  return out;
}

// ---------------- example rounds (for tests and proof) ----------------
const examples = {};
function note(mode, key, id, extra, limit) {
  const m = examples[mode] || (examples[mode] = {}), a = m[key] || (m[key] = []);
  if (a.length < (limit || 2)) a.push(Object.assign({ id }, extra || {}));
}
function best(mode, key, id, score, extra) {      // keep the round with the highest score
  const m = examples[mode] || (examples[mode] = {});
  if (!m[key] || score > m[key][0].score) m[key] = [Object.assign({ id, score }, extra || {})];
}

(async () => {
  for (const m of index.modes) {
    if (only && !only.includes(m.name)) continue;
    const mode = m.name, errors = [], check = (ok, message) => { if (!ok && errors.length < 30) errors.push(message); };
    check(!!E.MODES[mode] && m.cost === E.MODES[mode].cost, 'mode/cost mismatch');
    for (const k of ['events', 'weights']) check(typeof m[k] === 'string' && path.basename(m[k]) === m[k], 'invalid index path ' + k);
    if (errors.length) { result.modes[mode] = { passed: false, errors }; continue; }
    const S = E.strataFor(mode), shares = E.strataShares(mode);
    const rows = fs.readFileSync(path.join(OUT, m.weights), 'utf8').trim().split('\n').map((l, i) => {
      const p = l.trim().split(',');
      check(p.length === 3 && p.every(x => /^\d+$/.test(x)), 'invalid CSV row ' + i);
      return { id: Number(p[0]), weight: BigInt(p[1]), payout: Number(p[2]) };
    });
    const ids = new Set(); let W = 0n, WP = 0n, capW = 0n, hitW = 0n, w5 = 0n, prev = 0;
    const groupW = S.map(() => 0n);
    for (const r of rows) {
      check(Number.isSafeInteger(r.id) && !ids.has(r.id) && r.id > prev, 'duplicate/unordered id ' + r.id); ids.add(r.id); prev = r.id;
      check(r.weight > 0n && r.weight <= U64, 'weight outside uint64 ' + r.id);
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= E.WINCAP, 'invalid payout ' + r.id);
      const st = E.stratumOf(mode, r.id); check(st >= 0 && st < S.length, 'id outside strata ' + r.id);
      W += r.weight; WP += r.weight * BigInt(r.payout); if (r.payout === E.WINCAP) capW += r.weight; if (r.payout) hitW += r.weight; if (r.payout >= 500000) w5 += r.weight;
      if (st < S.length) groupW[st] += r.weight;
    }
    check(W <= U64, 'total weight exceeds uint64');
    // RTP = WP / (W * cost * 100) must be inside 96.15%..96.30%
    check(WP * 100000n >= W * BigInt(m.cost) * 9615000n && WP * 100000n <= W * BigInt(m.cost) * 9630000n, 'RTP outside 96.15%-96.30%');
    check(capW > 0n && capW * 10000000n >= W, 'max win unavailable or rarer than 1 in 10M');
    check(w5 * 100n <= W, 'P(>=5000x) above 1%');
    check(capW * 1000n <= W * 2n, 'P(>=10000x) above 0.2%');
    const rtp = Number(WP * 1000000n / (W * BigInt(m.cost))) / 1000000;
    check(Math.abs(rtp - build.modes[mode].rtp) < 0.0006, 'report RTP mismatch');
    if (mode === 'base') check(hitW * 20n >= W, 'base hit rate below 1 in 20');
    if (mode === 'ride') check(hitW === W, 'Wild Ride round without a win');
    // strata keep their exact natural shares (Mystery: the published odds)
    const strata = groupW.map((w, k) => ({ key: S[k].key, pct: pct(w, W), wantPct: +(shares[k] * 100).toPrecision(9) }));
    strata.forEach((g, k) => check(Math.abs(g.pct - shares[k] * 100) < Math.max(1e-6, shares[k] * 100 * 1e-4), 'stratum share mismatch ' + g.key));

    const kinds = {}; let n = 0, engineSamples = 0;
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(OUT, m.events)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      const b = JSON.parse(line), r = rows[n];
      check(!!r && b.id === r.id && b.payoutMultiplier === r.payout, 'book/CSV/order mismatch at ' + n);
      check(Array.isArray(b.events) && b.events.at(-1)?.type === 'finalWin' && b.events.at(-1).win === b.payoutMultiplier, 'finalWin mismatch ' + b.id);
      if (!r) { n++; continue; }
      if (n % 500 === 0 || b.payoutMultiplier === E.WINCAP) { engineSamples++; check(JSON.stringify(E.playRound(mode, b.id)) === line, 'book differs from deterministic engine ' + b.id); }
      const st = E.stratumOf(mode, b.id), bad = msg => check(false, msg + ' ' + b.id);

      // ---- replay the round from its events ----
      let fsOn = false, kind = null, K = null, L = [0, 0, 0, 0, 0, 0], sticky = new Set(), left = 0, played = 0, capped = false, group = -1;
      let g = null, open = false, sawWin = false, spinWin = 0, baseWin = 0, fsWin = 0, pendM = [], pendX = null, lastS = [], needAdd = false, spinIdx = 0;
      let spinMortars = 0, firstSpin = null, triggerSeen = false, fsSeen = false, mysterySeen = false, addCount = 0, flights = 0, maxTotal = 1, stomps = 0, embersMax = 0;
      const ex = { fireproof: false, stepByMortar: false, maxAction: false, litNoWin: false, big: 0, mortarCounts: [] };
      const scat = () => { const out = []; for (let c = 0; c < 5; c++) for (let rr = 0; rr < 5; rr++) if (g[c][rr] === 'S') out.push([c, rr]); return out; };
      const closeSpin = () => {
        if (!open) return;
        open = false;
        if (pendM.length || pendX) bad('mortar or STOMP without its event');
        if (!sawWin && evalBoard(g).length) bad('unpaid run');
        const tot = sumL(L);
        if (!sawWin && tot > 1 && spinMortars) ex.litNoWin = true;
        if (fsOn) fsWin += spinWin; else baseWin += spinWin;
        if (fsOn && K.sticky) { let e = 0; for (let c = 0; c < 5; c++) for (let rr = 0; rr < 5; rr++) if (g[c][rr] === 'We') { sticky.add(c * 5 + rr); e++; } if (e > embersMax) embersMax = e; }
        if (fsOn && K.sure === 'all' && !spinMortars) bad('Black Rider spin without a mortar');
        if (fsOn && K.sure === 'first' && played === 1 && !spinMortars) bad('Scorched Trail first spin without a mortar');
        lastS = scat(); needAdd = fsOn && lastS.length >= 3;
        ex.mortarCounts.push(spinMortars);
        if (!firstSpin) firstSpin = { mortars: spinMortars, win: spinWin, total: tot, scatters: lastS.length, stomp: stomps };
        if (tot > maxTotal) maxTotal = tot;
        spinWin = 0;
      };
      for (let ei = 0; ei < b.events.length; ei++) {
        const e = b.events[ei];
        check(TYPES.has(e.type), 'unknown event ' + e.type);
        if (capped && e.type !== 'fsEnd' && e.type !== 'finalWin') bad('event after the win cap: ' + e.type);
        if (e.type === 'reveal') {
          closeSpin();
          if (needAdd) bad('3+ BONUS in a free spin without added spins');
          if (baseWin + fsWin >= E.WINCAP) bad('spin after the cap was reached');
          check(e.gameType === (fsOn ? 'freegame' : 'basegame'), 'gameType ' + b.id);
          check(Array.isArray(e.board) && e.board.length === 5 && e.board.every(c => Array.isArray(c) && c.length === 5 && c.every(s => SYMS.has(s))), 'board shape ' + b.id);
          g = e.board.map(c => c.slice());
          if (!fsOn) L = [0, 0, 0, 0, 0, 0];                                   // base game: lanterns are dark before every spin
          check(same(e.lanterns, L), 'lanterns before the spin ' + b.id);
          pendM = []; pendX = null; let xs = 0;
          for (let c = 0; c < 5; c++) check(g[c].filter(s => s === 'S').length <= 1, 'two BONUS on one column ' + b.id);
          for (let rr = 0; rr < 5; rr++) {
            let ws = 0;
            for (let c = 0; c < 5; c++) {
              const s = g[c][rr];
              if (s === 'W') { ws++; pendM.push([c, rr]); }
              if (s === 'X') { xs++; pendX = [c, rr]; }
              if (s === 'We') check(sticky.has(c * 5 + rr), 'ember that was not left by an earlier flight ' + b.id);
            }
            check(ws <= 1, 'two mortars on one row ' + b.id);
          }
          for (const k of sticky) check(g[(k / 5) | 0][k % 5] === 'We', 'sticky ember missing ' + b.id);
          check(xs <= 1, 'two STOMP symbols ' + b.id);
          spinMortars = pendM.length; open = true; sawWin = false; spinWin = 0; spinIdx++;
          const plainOpen = !fsOn && (mode === 'turn' || mode === 'scorch' || (mode === 'mystery' && st > 0));
          if (plainOpen) check(!pendM.length && !pendX, 'opening spin of a bought bonus is not plain ' + b.id);
          if (kind === 'ride') {
            check(pendM.length >= 3 && pendM.length <= 5 && !scat().length, 'Wild Ride board ' + b.id);
            if (pendX) check(!pendM.some(p => p[1] === pendX[1]), 'Wild Ride STOMP on a mortar row ' + b.id);
          }
        }
        if (e.type === 'mortar') {
          const p = pendM.shift();
          if (!p || p[0] !== e.c || p[1] !== e.r) { bad('mortar event does not match the board'); continue; }
          check(fsOn && K.both ? e.dir === 'B' : (e.dir === 'L' || e.dir === 'R'), 'mortar direction ' + b.id);
          const cells = [], burn = c => { const t = g[c][e.r]; if (t === 'S' || t === 'X') { ex.fireproof = true; return; } if (t === 'We') return; g[c][e.r] = 'We'; cells.push([c, e.r]); };
          burn(e.c);
          if (e.dir !== 'R') for (let c = e.c - 1; c >= 0; c--) burn(c);
          if (e.dir !== 'L') for (let c = e.c + 1; c < 5; c++) burn(c);
          check(same(cells, e.cells), 'trail mismatch ' + b.id);
          if (kind === 'ride') check(cells.length >= 3, 'Wild Ride trail shorter than 3 ' + b.id);
          const sides = e.dir === 'B' ? ['L', 'R'] : [e.dir];
          check(Array.isArray(e.exits) && e.exits.length === sides.length, 'exits ' + b.id);
          sides.forEach((side, i) => {
            const x = (e.exits || [])[i] || {}, o = side === 'L' ? 0 : 3;
            let dark = -1; for (let j = o; j < o + 3; j++) if (!L[j]) { dark = j; break; }
            if (dark >= 0) {
              const vi = LADDER.indexOf(x.to);
              check(x.side === side && x.lantern === dark && x.action === 'light' && x.from === 0 && vi >= 0 && T.lantern[vi] > 0, 'lantern light ' + b.id);
              L[dark] = x.to;
            } else {
              let lo = o; for (let j = o + 1; j < o + 3; j++) if (L[j] < L[lo]) lo = j;
              const to = up(L[lo]);
              check(x.side === side && x.lantern === lo && x.from === L[lo] && x.to === to && x.action === (to > L[lo] ? 'step' : 'max'), 'lantern step ' + b.id);
              if (to > L[lo]) ex.stepByMortar = true; else ex.maxAction = true;
              L[lo] = to;
            }
          });
          check(same(e.lanterns, L) && e.total === sumL(L), 'lantern state after a mortar ' + b.id);
          flights++;
        }
        if (e.type === 'stomp') {
          check(!pendM.length, 'STOMP before the mortars finished ' + b.id);
          check(!!pendX && same(e.cell, pendX), 'STOMP event does not match the board ' + b.id);
          pendX = null; stomps++;
          if (!L.some(v => v > 0)) {
            const x = (e.ups || [])[0] || {};
            check(e.ups.length === 1 && x.lantern >= 0 && x.lantern < 6 && Number.isInteger(x.lantern) && x.action === 'light' && x.from === 0 && x.to === LADDER[0], 'STOMP on dark lanterns ' + b.id);
            if (x.lantern >= 0 && x.lantern < 6) L[x.lantern] = LADDER[0];
          } else {
            const want = []; for (let j = 0; j < 6; j++) if (L[j]) { const to = up(L[j]); want.push({ lantern: j, action: to > L[j] ? 'step' : 'max', from: L[j], to }); L[j] = to; }
            check(same(e.ups, want), 'STOMP steps ' + b.id);
          }
          check(same(e.lanterns, L) && e.total === sumL(L), 'lantern state after a STOMP ' + b.id);
        }
        if (e.type === 'win') {
          check(open && !pendM.length && !pendX && !sawWin, 'win before the board settled ' + b.id);
          const want = evalBoard(g);
          check(same(e.lines, want), 'run re-price mismatch ' + b.id);
          const base = want.reduce((a, l) => a + l.pay, 0), mult = sumL(L);
          check(base > 0 && e.base === base && e.mult === mult && e.spinWin === base * mult, 'spin win mismatch ' + b.id);
          spinWin = base * mult; sawWin = true;
        }
        if (e.type === 'mystery') {
          check(mode === 'mystery' && ei === 0 && e.index === st && E.MYSTERY.kinds[e.index] === e.kind, 'mystery result ' + b.id);
          group = e.index; mysterySeen = true;
        }
        if (e.type === 'trigger') {
          closeSpin(); needAdd = false;
          check(!fsOn && !triggerSeen && lastS.length >= 3 && E.KIND_BY_SCATTERS(lastS.length) === e.kind && same(e.cells, lastS), 'trigger ' + b.id);
          triggerSeen = true;
        }
        if (e.type === 'fsTrigger') {
          closeSpin();
          K = E.BONUS[e.kind];
          check(!!K && !fsSeen, 'bonus entry ' + b.id); if (!K) break;
          check(e.kind === 'ride' ? (mode === 'ride' && ei === 0) : (triggerSeen && b.events[ei - 1].type === 'trigger' && b.events[ei - 1].kind === e.kind), 'bonus without its trigger ' + b.id);
          check(e.spins === K.spins && same(e.lanterns, K.start) && e.total === sumL(K.start) && e.sticky === K.sticky && e.both === K.both, 'bonus entry fields ' + b.id);
          fsOn = true; fsSeen = true; kind = e.kind; L = K.start.slice(); left = K.spins; sticky = new Set();
        }
        if (e.type === 'fsSpin') {
          closeSpin();
          if (needAdd) bad('3+ BONUS in a free spin without added spins');
          left--; played++;
          check(fsOn && left === e.left && left >= 0 && e.n === played, 'spin count mismatch ' + b.id);
          check(b.events[ei + 1] && b.events[ei + 1].type === 'reveal', 'free spin without a board ' + b.id);
        }
        if (e.type === 'addSpins') {
          closeSpin();
          check(fsOn && needAdd && same(e.cells, lastS), 'retrigger BONUS symbols ' + b.id);
          const add = Math.max(0, Math.min(T.retrigger, T.maxSpins - played - left));
          left += add; needAdd = false; addCount++;
          check(e.add === add && e.left === left && played + left <= T.maxSpins, 'added spins mismatch ' + b.id);
        }
        if (e.type === 'wincap') { closeSpin(); check(e.win === E.WINCAP && baseWin + fsWin >= E.WINCAP, 'win cap event ' + b.id); capped = true; }
        if (e.type === 'fsEnd') {
          closeSpin();
          if (needAdd && !capped) bad('3+ BONUS in the last free spin without added spins');
          check(fsOn && e.kind === kind && e.spins === played && same(e.lanterns, L) && e.total === sumL(L) && (capped || left === 0), 'bonus end mismatch ' + b.id);
          check(capped ? e.win === E.WINCAP - baseWin : e.win === fsWin, 'bonus win mismatch ' + b.id);
          check(b.events[ei + 1] && b.events[ei + 1].type === 'finalWin', 'events after the bonus ' + b.id);
          const s = kinds[kind] || (kinds[kind] = { weight: 0n, win: 0n });
          s.weight += r.weight; s.win += r.weight * BigInt(e.win);
        }
        if (e.type === 'finalWin') {
          closeSpin();
          check(ei === b.events.length - 1, 'finalWin is not the last event ' + b.id);
          check(capped === (baseWin + fsWin >= E.WINCAP), 'win cap not applied ' + b.id);
          check(e.win === Math.min(E.WINCAP, baseWin + fsWin), 'round total mismatch ' + b.id);
          if (fsSeen) check(b.events[ei - 1].type === 'fsEnd', 'bonus did not end ' + b.id);
        }
      }
      // ---- round shape per mode ----
      const sc = firstSpin ? firstSpin.scatters : 0;
      if (E.isSpin(mode)) {
        check(b.events[0].type === 'reveal' && (S[st].n ? sc === S[st].n : sc <= 2), 'BONUS count does not fit the stratum ' + b.id);
        check((sc >= 3) === fsSeen || capped, 'trigger missing ' + b.id);
        if (fsSeen) check(kind === E.KIND_BY_SCATTERS(sc), 'bonus kind ' + b.id);
      } else if (mode === 'ride') check(kind === 'ride' && spinIdx === 1 && !triggerSeen && b.payoutMultiplier > 0, 'Wild Ride shape ' + b.id);
      else {
        const want = mode === 'mystery' ? S[st].key : mode;
        if (mode === 'mystery') check(mysterySeen && group === st, 'mystery event missing ' + b.id);
        // v1.1.0: the empty outcome shows 0-2 BONUS (natural base-game odds), never 3
        if (want === 'none') check(!fsSeen && !triggerSeen && spinIdx === 1 && sc <= 2, 'empty Mystery shape ' + b.id);
        else check(fsSeen && kind === want && sc === E.SCATTERS_OF[want], 'bought bonus shape ' + b.id);
      }
      // ---- examples ----
      const pm = b.payoutMultiplier, x = pm / 100, fs1 = firstSpin || {};
      if (pm === 0) note(mode, 'zeroWin', b.id);
      if (pm > 0 && pm <= 50 && !fsSeen) note(mode, 'smallWin', b.id, { x });
      if ([5, 15, 25, 145, 1445].includes(pm)) note(mode, 'subCent_' + pm, b.id, { x, at010Bet: +(x * 0.1).toFixed(4) });
      if (pm >= 2000 && pm < 2500) note(mode, 'win20x', b.id, { x });
      if (pm >= 5000 && pm < 6000) note(mode, 'win50x', b.id, { x });
      if (pm >= 15000 && pm < 17000) note(mode, 'win150x', b.id, { x });
      if (pm >= 100000 && pm < 130000) note(mode, 'win1000x', b.id, { x });
      if (pm === E.WINCAP) note(mode, 'maxWin' + (kind ? '_' + kind : ''), b.id, { spins: played }, 3);
      if (fsSeen && E.isSpin(mode)) note(mode, 'trigger_' + kind, b.id, { x, spins: played }, 3);
      if (mode === 'mystery') note(mode, 'mystery_' + S[st].key, b.id, { x }, 3);
      if (mode === 'mystery' && S[st].key === 'none') note(mode, 'mystery_none_' + sc + 'bonus', b.id, { x }, 3);
      if (fsSeen && addCount) note(mode, 'retrigger_' + kind, b.id, { x, spins: played, retriggers: addCount });
      if (fsSeen && kind !== 'ride') best(mode, 'longestBonus_' + kind, b.id, played, { x, spins: played });
      if (fsSeen) best(mode, 'highestLanternTotal_' + kind, b.id, maxTotal, { x, total: maxTotal });
      if (kind === 'scorch') best(mode, 'mostEmbers_scorch', b.id, embersMax, { x, embers: embersMax });
      if (kind === 'ride') { note(mode, 'ride_' + fs1.mortars + 'mortars', b.id, { x }); if (stomps) note(mode, 'ride_withStomp', b.id, { x }); best(mode, 'ride_lowestWin', b.id, -pm, { x }); }
      if (!fsSeen || E.isSpin(mode)) {
        if (fs1.mortars) best(mode, 'mostMortarsBaseSpin', b.id, fs1.mortars * 1e7 + Math.min(pm, 9999999), { x, mortars: fs1.mortars });
        if (fs1.mortars && ex.litNoWin && !fsSeen) note(mode, 'mortarLanternNoWin', b.id, { total: fs1.total });
        if (fs1.mortars === 0 && fs1.stomp && !fsSeen) note(mode, pm ? 'stompAloneWin' : 'stompAloneNoWin', b.id, { x });
        if (fs1.mortars && fs1.stomp && !fsSeen) note(mode, 'mortarPlusStomp', b.id, { x, total: fs1.total });
        if (!fsSeen && fs1.total >= 500) note(mode, 'lantern500BaseSpin', b.id, { x, total: fs1.total });
        else if (!fsSeen && fs1.total >= 250) note(mode, 'lantern250BaseSpin', b.id, { x, total: fs1.total });
        if (sc === 2 && !fsSeen) note(mode, 'twoBonusNoTrigger', b.id, { x });
      }
      if (ex.fireproof) note(mode, 'trailOverBonusOrStomp', b.id, { x });
      if (ex.stepByMortar) note(mode, 'sideFullLowestClimbs', b.id, { x });
      if (ex.maxAction) note(mode, 'lanternAlreadyAtTop', b.id, { x });
      if (fsSeen) best(mode, 'mostFlights', b.id, flights, { x, flights });
      if (pm < E.WINCAP) best(mode, 'biggestBelowCap', b.id, pm, { x });
      n++;
    }
    check(n === rows.length, 'book and CSV row counts differ');
    const bonuses = {};
    for (const [kind, s] of Object.entries(kinds)) {
      const meanWinX = Number(s.win * 10000n / (s.weight * 100n)) / 10000;
      bonuses[kind] = { meanWinX, oneIn: Number(W * 100n / s.weight) / 100 };
      const expected = build.modes[mode].bonuses[kind];
      check(!!expected && Math.abs(expected.meanWinX - meanWinX) < 0.01, 'bonus report mismatch ' + kind);
    }
    result.modes[mode] = { passed: !errors.length, books: n, engineSamples, rtp, hitPct: pct(hitW, W), maxWin: E.WINCAP / 100, maxWinOneIn: capW ? Number(W / capW) : null,
      pAtLeast5000xPct: pct(w5, W), pAtLeast10000xPct: pct(capW, W), strata, bonuses, errors };
    console.log(mode.padEnd(8) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
  }
  if (!only) {
    if (index.modes.length !== Object.keys(E.MODES).length) result.errors.push('not all modes published');
    const rtps = Object.values(result.modes).map(x => x.rtp).filter(x => x != null);
    if (Math.max(...rtps) - Math.min(...rtps) > 0.15) result.errors.push('RTP spread between modes above 0.15');
  }
  result.passed = !result.errors.length && Object.values(result.modes).every(m => m.passed);
  fs.writeFileSync(TEST ? path.join(OUT, 'validation.json') : path.join(ROOT, 'math/validation.json'), JSON.stringify(result, null, 2));
  if (!only && !TEST) {
    for (const m of Object.values(examples)) for (const a of Object.values(m)) for (const o of a) delete o.score;
    fs.writeFileSync(path.join(ROOT, 'math/ornek-turlar.json'), JSON.stringify({
      note: 'Example round ids from the published books (engine.playRound(mode, id) rebuilds each one). x = payout in bets. Written by math/verify.js.',
      builtFromEngineSha256: result.engineSha256, modes: examples }, null, 1));
  }
  if (result.errors.length) console.log(result.errors.join('\n'));
  console.log(result.passed ? 'All checks passed.' : 'Some checks failed.');
  process.exitCode = result.passed ? 0 : 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
