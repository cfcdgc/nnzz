#!/usr/bin/env node
'use strict';
/* Underdog — local copy of the Stake Engine upload checks, independent of the builder (math/run.js).
   Reads the actual compressed books and integer lookup weights and checks:
   file format, book/CSV agreement and order; every round replayed from its events with this file's own rules copy
   (bones and tags, every way win re-counted by brute force, multipliers, spin counters, totals, the 10,000x cap);
   the fact each stratum fixes (BONUS reels on the opening spin, Mystery outcome); RTP recomputed from the CSV in integer
   math (96.15%-96.30% in every mode, spread at most 0.15); strata shares equal to their natural probability (so bonus
   frequency and the Mystery odds are exactly the published ones); max win present and more often than 1 in 10M;
   P(>=5,000x) <= 1%, P(>=10,000x) <= 0.2%; One Big Bite never pays nothing; books equal the deterministic engine.
   node math/verify.js [--modes base,bite]                                                                              */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), crypto = require('crypto');
const E = require('../engine.js'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const args = process.argv.slice(2), only = args.includes('--modes') ? args[args.indexOf('--modes') + 1].split(',') : null;
const U64 = (1n << 64n) - 1n;
const build = JSON.parse(fs.readFileSync(path.join(ROOT, 'math/report.json'), 'utf8'));
const index = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8'));
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const result = { checkedAt: new Date().toISOString(), fullVerification: !only, engineSha256: sha(path.join(ROOT, 'engine.js')), rtpBand: [96.15, 96.30], modes: {}, errors: [] };
if (!fs.existsSync(path.join(ROOT, 'game/engine.js')) || sha(path.join(ROOT, 'engine.js')) !== sha(path.join(ROOT, 'game/engine.js'))) result.errors.push('engine.js and game/engine.js differ');
const pct = (n, d) => Number(n * 100000000n / d) / 1000000;
const TYPES = new Set(['reveal', 'bones', 'win', 'trigger', 'mystery', 'fsTrigger', 'fsSpin', 'addSpins', 'wincap', 'fsEnd', 'finalWin']);
const T = E.T, CAP = E.WINCAP, HEAD = [0, 0, 1, 2, 2], SC = { dinner: 3, frenzy: 4, leash: 5 };
const isReg = s => E.REG.includes(s), isBone = s => /^B\d+$/.test(s);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// independent way counter: for every symbol, the longest run of reels from the left that hold it (or a WILD), then every
// combination of one cell per reel is walked; a combination counts when it holds the symbol itself, or (top symbol only)
// when it is all WILD
function countWays(open) {
  const out = [];
  for (const sym of E.REG) {
    const cols = [];
    for (let c = 0; c < 5; c++) { const cells = []; for (let r = 0; r < 4; r++) if (open[c][r] === sym || open[c][r] === 'W') cells.push(open[c][r]); if (!cells.length) break; cols.push(cells); }
    const n = cols.length; if (n < 3) continue;
    let ways = 0;
    const walk = (c, real) => { if (c === n) { if (real || sym === E.TOP) ways++; return; } for (const t of cols[c]) walk(c + 1, real || t !== 'W'); };
    walk(0, false);
    if (!ways) continue;
    const pay = T.pay[sym][n - 3];
    out.push({ sym, n, ways, pay, base: pay * ways });
  }
  return out;
}
function mult(rule, tags, heads) {
  const t = tags.slice(0, heads);
  if (rule === 'prod') return t.reduce((a, x) => a * (x > 0 ? x : 1), 1);
  const s = t.reduce((a, x) => a + x, 0); return s > 0 ? s : 1;
}

(async () => {
  const rtps = [];
  for (const m of index.modes) {
    if (only && !only.includes(m.name)) continue;
    const errors = [], check = (ok, message) => { if (!ok && errors.length < 30) errors.push(message); };
    check(!!E.MODES[m.name] && m.cost === E.MODES[m.name].cost, 'mode/cost mismatch');
    for (const k of ['events', 'weights']) check(typeof m[k] === 'string' && path.basename(m[k]) === m[k], 'invalid index path ' + k);
    if (errors.length) { result.modes[m.name] = { passed: false, errors }; continue; }
    const strata = E.strata(m.name), stW = strata.map(() => 0n);
    const rows = fs.readFileSync(path.join(OUT, m.weights), 'utf8').trim().split('\n').map((l, i) => {
      const p = l.trim().split(',');
      check(p.length === 3 && p.every(x => /^\d+$/.test(x)), 'invalid CSV row ' + i);
      return { id: Number(p[0]), weight: BigInt(p[1]), payout: Number(p[2]) };
    });
    let W = 0n, WP = 0n, capW = 0n, hitW = 0n, w5 = 0n, prev = 0;
    for (const r of rows) {
      check(Number.isSafeInteger(r.id) && r.id > prev, 'duplicate/unordered id ' + r.id); prev = r.id;
      check(r.weight > 0n && r.weight <= U64, 'weight outside uint64 ' + r.id);
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= CAP, 'invalid payout ' + r.id);
      const s = Math.floor(r.id / E.STRATUM); check(s < strata.length && r.id % E.STRATUM > 0, 'id outside the strata ' + r.id);
      if (s < strata.length) stW[s] += r.weight;
      W += r.weight; WP += r.weight * BigInt(r.payout); if (r.payout === CAP) capW += r.weight; if (r.payout) hitW += r.weight; if (r.payout >= 500000) w5 += r.weight;
    }
    check(W <= U64, 'total weight exceeds uint64');
    // RTP = WP / (W * cost * 100) must be inside 96.15%..96.30%
    check(WP * 100000n >= W * BigInt(m.cost) * 9615000n && WP * 100000n <= W * BigInt(m.cost) * 9630000n, 'RTP outside 96.15%-96.30%');
    check(capW > 0n && capW * 10000000n >= W, 'max win unavailable or rarer than 1 in 10M');
    check(w5 * 100n <= W, 'P(>=5,000x) above 1%');
    check(capW * 1000n <= W * 2n, 'P(>=10,000x) above 0.2%');
    const rtp = Number(WP * 1000000n / (W * BigInt(m.cost))) / 1000000; rtps.push(rtp);
    check(Math.abs(rtp - build.modes[m.name].rtp) < 0.0006, 'report RTP mismatch');
    if (m.name === 'base') check(hitW * 20n >= W, 'base hit rate below 1 in 20');
    if (m.name === 'bite') check(hitW === W, 'One Big Bite has a round that pays nothing');
    // every stratum carries exactly its natural probability (bonus frequency, Mystery odds)
    const shares = strata.map((st, k) => ({ key: st.key, pct: Number(stW[k] * 10n ** 15n / W) / 1e13, natural: st.p * 100 }));
    shares.forEach(s => check(Math.abs(s.pct - s.natural) <= Math.min(0.001, s.natural * 1e-3), 'stratum share differs from its natural probability: ' + s.key));

    const kinds = {}; let n = 0, engineSamples = 0, boneW = 0n;
    const examples = {};
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(OUT, m.events)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      const b = JSON.parse(line), r = rows[n];
      check(!!r && b.id === r.id && b.payoutMultiplier === r.payout, 'book/CSV/order mismatch at ' + n);
      check(Array.isArray(b.events) && b.events.at(-1)?.type === 'finalWin' && b.events.at(-1).win === b.payoutMultiplier, 'finalWin mismatch ' + b.id);
      if (!r) { n++; continue; }
      if (n % 500 === 0 || b.payoutMultiplier === CAP) { engineSamples++; check(JSON.stringify(E.playRound(m.name, b.id)) === line, 'book differs from deterministic engine ' + b.id); }
      const stratum = Math.floor(b.id / E.STRATUM), bad = msg => check(false, msg + ' ' + b.id);
      // ---- replay the round from its events ----
      let fsOn = false, kind = null, S = T.state.base, tags = [S.start, S.start, S.start], left = 0, played = 0;
      let total = 0, fsWin = 0, capped = false, spins = 0, exp = null, board = null, myst = null, trig = null, ended = false, firstScat = -1, openBone = false;
      const closeSpin = () => {
        if (!exp) return;
        if (exp.grabs.length && !exp.sawBones) bad('bones on the board without a bones event');
        if (exp.wins.length && !exp.sawWin) bad('a paying board without a win event');
        const w = exp.sawWin ? exp.win : 0;
        if (fsOn) fsWin += w;
        total += w;
        // 3+ BONUS in a free spin always add spins (unless that spin reached the cap and ended the round)
        if (fsOn && exp.scat >= 3 && !exp.retriggered && total < CAP) bad('3+ BONUS in a free spin without addSpins');
        exp = null;
      };
      for (const e of b.events) {
        check(TYPES.has(e.type), 'unknown event ' + e.type);
        if (ended) bad('event after the round ended');
        if (e.type === 'reveal') {
          closeSpin(); spins++;
          if (capped) bad('spin after the cap');
          check(e.gameType === (fsOn ? 'freegame' : 'basegame'), 'gameType ' + b.id);
          const ok = Array.isArray(e.board) && e.board.length === 5 && e.board.every(c => Array.isArray(c) && c.length === 4 && c.every(s => isReg(s) || s === 'W' || s === 'S' || isBone(s)));
          if (!ok) { bad('board shape'); continue; }
          board = e.board;
          const open = board.map(c => c.slice()), grabs = [];
          let scat = 0;
          for (let c = 0; c < 5; c++) {
            let bones = 0;
            if (board[c].filter(s => s === 'S').length > 1) bad('two BONUS on one reel');
            for (let r = 0; r < 4; r++) {
              const s = board[c][r];
              if (s === 'S') scat++;
              if (s === 'W' && c === 0) bad('natural WILD on reel 1');
              if (isBone(s)) {
                const v = +s.slice(1); bones++;
                if (!S.reels.includes(c)) bad('bone on a reel that cannot hold one');
                if (!S.val.v.includes(v)) bad('bone number outside the table');
                tags[HEAD[c]] += v; open[c][r] = 'W';
                grabs.push({ c, r, v, head: HEAD[c], tag: tags[HEAD[c]] });
              }
            }
            if (bones > Math.max(...S.count.v)) bad('too many bones on one reel');
            if (kind === 'bite' && (c >= 1 && c <= 3) && bones < 1) bad('One Big Bite reel without a bone');
          }
          if (kind === 'bite' && scat) bad('BONUS in One Big Bite');
          if (spins === 1 && kind !== 'bite') { firstScat = scat; openBone = grabs.length > 0; }
          const wins = countWays(open);
          let win = 0, base = 0; const parts = [];
          for (const w of wins) {
            w.heads = w.n === 3 ? 2 : 3; w.mult = mult(S.rule, tags, w.heads); w.win = w.base * w.mult; win += w.win; base += w.base;
            let p = parts.find(x => x.heads === w.heads); if (!p) { p = { heads: w.heads, mult: w.mult, base: 0, win: 0 }; parts.push(p); }
            p.base += w.base; p.win += w.win;
          }
          exp = { grabs, tags: tags.slice(), wins, parts, win, base, scat, open, sawBones: false, sawWin: false };
        }
        if (e.type === 'bones') {
          if (!exp || exp.sawBones || exp.sawWin) { bad('bones event out of place'); continue; }
          exp.sawBones = true;
          check(same(e.grabs, exp.grabs) && same(e.tags, exp.tags), 'bones/tags mismatch ' + b.id);
        }
        if (e.type === 'win') {
          if (!exp || exp.sawWin) { bad('win event out of place'); continue; }
          exp.sawWin = true;
          if (exp.grabs.length && !exp.sawBones) bad('win before the bones were taken');
          check(e.wins.length === exp.wins.length && exp.wins.length > 0, 'win count mismatch ' + b.id);
          e.wins.forEach((w, i) => {
            const x = exp.wins[i] || {};
            check(w.sym === x.sym && w.n === x.n && w.ways === x.ways && w.pay === x.pay && w.base === x.base, 'way re-count mismatch ' + b.id);
            check(w.heads === x.heads && w.mult === x.mult && w.win === x.win, 'way multiplier mismatch ' + b.id);
            const cells = []; for (let c = 0; c < w.n; c++) for (let r = 0; r < 4; r++) if (exp.open[c][r] === w.sym || exp.open[c][r] === 'W') cells.push([c, r]);
            check(same(w.cells, cells), 'win cells mismatch ' + b.id);
          });
          check(same(e.parts, exp.parts) && e.base === exp.base && e.spinWin === exp.win && same(e.tags, exp.tags), 'spin win mismatch ' + b.id);
        }
        if (e.type === 'mystery') { myst = e; check(m.name === 'mystery' && spins === 0 && e.index === stratum && E.MYSTERY.kinds[e.index] === e.kind, 'mystery outcome ' + b.id); }
        if (e.type === 'trigger') {
          trig = e;
          const sc = []; if (board) board.forEach((col, c) => col.forEach((s, r) => { if (s === 'S') sc.push([c, r]); }));
          check(!fsOn && spins === 1 && SC[e.kind] === sc.length && same(e.cells, sc), 'trigger BONUS mismatch ' + b.id);
        }
        if (e.type === 'fsTrigger') {
          closeSpin(); kind = e.kind; const K = T.state[kind];
          check(!!K && kind !== 'base' && e.spins === K.spins && e.rule === K.rule && same(e.tags, [K.start, K.start, K.start]), 'bonus entry mismatch ' + b.id);
          check(kind === 'bite' ? (m.name === 'bite' && spins === 0) : (!!trig && trig.kind === kind), 'bonus without its trigger ' + b.id);
          if (!K) continue;
          fsOn = true; S = K; tags = [K.start, K.start, K.start]; left = K.spins; played = 0;
        }
        if (e.type === 'fsSpin') { closeSpin(); left--; played++; check(fsOn && left === e.left && left >= 0 && same(e.tags, tags), 'spin count/tags mismatch ' + b.id); }
        if (e.type === 'addSpins') {
          if (!exp) { bad('addSpins out of place'); continue; }
          const sc = []; board.forEach((col, c) => col.forEach((s, r) => { if (s === 'S') sc.push([c, r]); }));
          const add = Math.max(0, Math.min(T.retrigger, T.maxSpins - played - left));
          check(fsOn && sc.length >= 3 && same(e.cells, sc) && e.add === add, 'retrigger mismatch ' + b.id);
          left += add; check(e.left === left && played + left <= T.maxSpins, 'retrigger state mismatch ' + b.id);
          exp.retriggered = true;
        }
        if (e.type === 'wincap') { closeSpin(); capped = true; check(e.win === CAP && total >= CAP, 'cap event without reaching the cap ' + b.id); }
        if (e.type === 'fsEnd') {
          closeSpin();
          check(fsOn && e.kind === kind && e.spins === played && same(e.tags, tags) && (capped || left === 0), 'bonus end mismatch ' + b.id);
          check(e.win === (capped ? CAP - (total - fsWin) : fsWin), 'bonus win mismatch ' + b.id);
          const s = kinds[kind] || (kinds[kind] = { weight: 0n, win: 0n });
          s.weight += r.weight; s.win += r.weight * BigInt(e.win);
          if (!examples[kind]) examples[kind] = b.id;
          fsOn = false;
        }
        if (e.type === 'finalWin') {
          closeSpin(); ended = true;
          check(e.win === Math.min(CAP, total) && capped === (total >= CAP), 'round total mismatch ' + b.id);
        }
      }
      // ---- the fact the stratum fixes, and the shape of the round ----
      if (m.name === 'bite') check(kind === 'bite' && spins === 1 && !trig, 'One Big Bite is not one spin ' + b.id);
      else {
        let want;                                   // BONUS reels on the opening spin
        if (m.name === 'mystery') { check(!!myst, 'mystery event missing ' + b.id); want = stratum === 0 ? -1 : SC[E.MYSTERY.kinds[stratum]]; }   // v0.3.0: the empty outcome shows 0-2 BONUS (natural)
        else if (m.name === 'dinner') want = 3; else if (m.name === 'frenzy') want = 4; else want = stratum === 0 ? -1 : stratum + 2;
        check(want === -1 ? (firstScat >= 0 && firstScat <= 2) : firstScat === want, 'opening spin BONUS count does not match the stratum ' + b.id);
        const cappedOnOpening = capped && !kind;
        check(firstScat >= 3 ? (cappedOnOpening || (!!trig && (firstScat >= 5 ? 'leash' : firstScat === 4 ? 'frenzy' : 'dinner') === trig.kind && !!kind)) : (!trig && !kind), 'bonus trigger rule broken ' + b.id);
      }
      if (openBone) boneW += r.weight;
      if (!examples.loss && !b.payoutMultiplier) examples.loss = b.id;
      if (!examples.maxWin && b.payoutMultiplier === CAP) examples.maxWin = b.id;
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
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, rtp, hitPct: pct(hitW, W), maxWin: CAP / 100, maxWinOneIn: capW ? Number(W / capW) : null,
      pAtLeast5000xPct: pct(w5, W), pAtLeast10000xPct: pct(capW, W), strata: shares, bonuses, openingSpinWithBonePct: m.name === 'bite' ? null : pct(boneW, W), examples, errors };
    console.log(m.name.padEnd(8) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  max 1 in ' + result.modes[m.name].maxWinOneIn + '  P>=5000x ' + result.modes[m.name].pAtLeast5000xPct.toFixed(4) + '%  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
  }
  if (!only) {
    if (index.modes.length !== Object.keys(E.MODES).length) result.errors.push('not all modes published');
    if (rtps.length && Math.max(...rtps) - Math.min(...rtps) > 0.15) result.errors.push('RTP spread between modes above 0.15');
    result.rtpSpread = +(Math.max(...rtps) - Math.min(...rtps)).toFixed(6);
  }
  result.passed = !result.errors.length && Object.values(result.modes).every(m => m.passed);
  fs.writeFileSync(path.join(ROOT, 'math/validation.json'), JSON.stringify(result, null, 2));
  if (result.errors.length) console.log(result.errors.join('\n'));
  console.log(result.passed ? 'All checks passed.' : 'Some checks failed.');
  process.exitCode = result.passed ? 0 : 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
