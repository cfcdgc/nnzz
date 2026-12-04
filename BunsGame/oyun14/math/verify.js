#!/usr/bin/env node
'use strict';
/* Peacock Limelight (BunsGame game 14) — validates the published files independently of the builder (adapted from game 12's verify.js).
   - file format: index.json, CSV integers (uint64), book / CSV agreement and order, finalWin last
   - every round is replayed from its events with the copy of the rules in math/verify_rules.js (it never calls the engine's
     evaluators): board, spotlights, held wilds, Fan Spread feathers, the Final Bow columns, every line re-found and re-priced
     (product of the wild multipliers x the Limelight), the free spins (sticky wilds, the Limelight, retriggers, the Full
     Plumage prize and floor) and the max-win cap
   - strata: every id sits in the stratum its opening board says; Mystery shares exactly as T.mystery.p, spotlights on
     columns 1 and 2 in every Mystery spin
   - honesty: on the natural spins without a bonus the Fan Spread comes as often as its table says, throws as many feathers
     as its table says and spreads them over the columns (it never looks at the symbols)
   - Final Bow: every buy pays at least 20% of its price; Mystery Curtain: its top result (Full Plumage) never pays below the
     Mystery price, p10 >= 1.5x price
   - weights: every integer weight is rebuilt from the natural frequency of the round and the tilt of the mode
   - RTP recomputed from the integer table: 96.69% +- 0.005 in every mode, never above 96.70%
   - risk: P(>= 5,000x) at most 1% in every mode, nothing above the 5,000x cap, base max win more often than 1 in 10 million,
     base hit rate >= 35%, base standard deviation (Studio "Volatility") at most 7.5, the Fan Spread in >= 8% of base rounds
     and at most 30% of the Fan Spreads without a win
   - natural rounds only: sampled books, every max-win round and every tail-search round are regenerated with the
     engine and must match byte for byte; both engine copies are identical
   Prints "All checks passed." when clean.      node math/verify.js [--modes base,bow]                          */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), crypto = require('crypto');
const E = require('../engine.js'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const { T, KIND, SYMBOLS, replayRound, replaySpin, winners } = require('./verify_rules.js');
const args = process.argv.slice(2), only = args.includes('--modes') ? args[args.indexOf('--modes') + 1].split(',') : null;
const U64 = (1n << 64n) - 1n;
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const pct = (n, d) => Number(n * 100000000000n / d) / 1000000000;
const CAP = T.wincap;

async function main() {
  const build = JSON.parse(fs.readFileSync(path.join(ROOT, 'math/report.json'), 'utf8'));
  const index = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8'));
  const result = { checkedAt: new Date().toISOString(), fullVerification: !only, engineSha256: sha(path.join(ROOT, 'engine.js')), targetRtp: 96.69, modes: {}, errors: [] };
  if (!fs.existsSync(path.join(ROOT, 'game/engine.js')) || sha(path.join(ROOT, 'engine.js')) !== sha(path.join(ROOT, 'game/engine.js'))) result.errors.push('engine.js and game/engine.js differ');
  if (result.engineSha256 !== build.engineSha256) result.errors.push('math/report.json was built from another engine.js');
  if (!build.fullBuild) result.errors.push('math/report.json is not from a full build');
  if (/boost|forced|rigged/i.test(fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8'))) result.errors.push('engine.js mentions scripted rounds');
  if (E.REG.join('') !== SYMBOLS || E.COLS !== 6 || E.ROWS !== 5 || E.LINES.length !== 25) result.errors.push('the symbols or the stage in engine.js differ from verify_rules.js');
  for (const m of index.modes) {
    if (only && !only.includes(m.name)) continue;
    const errors = [], check = (ok, message) => { if (!ok && errors.length < 30) errors.push(message); };
    const B = build.modes[m.name];
    check(!!E.MODES[m.name] && m.cost === E.MODES[m.name].cost && !!B, 'mode/cost mismatch');
    for (const k of ['events', 'weights']) check(typeof m[k] === 'string' && path.basename(m[k]) === m[k], 'invalid index path ' + k);
    if (errors.length) { result.modes[m.name] = { passed: false, errors }; continue; }
    const S = E.strataFor(m.name), shares = E.strataShares(m.name), plan = B.strata;
    const rows = fs.readFileSync(path.join(OUT, m.weights), 'utf8').trim().split('\n').map((l, i) => {
      const p = l.trim().split(',');
      check(p.length === 3 && p.every(x => /^\d+$/.test(x)), 'invalid CSV row ' + i);
      return { id: Number(p[0]), weight: BigInt(p[1]), payout: Number(p[2]) };
    });
    let baseStd = null;
    let W = 0n, WP = 0n, capW = 0n, hitW = 0n, w5k = 0n, prev = 0, caps = 0, minPay = Infinity;
    const classW = S.map(() => 0n), inBody = S.map(() => 0), tails = S.map(() => 0), bodies = S.map(() => 0), idSet = new Set();
    for (const r of rows) {
      check(Number.isSafeInteger(r.id) && r.id > prev, 'ids are not rising / duplicate id ' + r.id); prev = r.id; idSet.add(r.id);
      check(r.weight > 0n && r.weight <= U64, 'weight outside uint64 ' + r.id);
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= CAP, 'invalid payout ' + r.id);
      W += r.weight; WP += r.weight * BigInt(r.payout); if (r.payout === CAP) { capW += r.weight; caps++; } if (r.payout) hitW += r.weight;
      if (r.payout >= 500000) w5k += r.weight;
      if (r.payout < minPay) minPay = r.payout;
      // the stratum of the id, and the tail-search rule: after the first `sims` ids only rounds of `keepX` bets or more are published
      const k = E.stratumOf(m.name, r.id), p = plan[k]; r.k = k;
      check(r.id >= S[k].from && r.id < S[k].from + p.search, 'id outside the simulated range ' + r.id);
      const tail = p.keepX != null && r.payout >= p.keepX * 100; r.tail = tail;
      if (r.id < S[k].from + p.sims) inBody[k]++; else check(tail, 'a round from the tail search that pays less than its threshold ' + r.id);
      if (tail) tails[k]++; else bodies[k]++;
      classW[k] += r.weight;
    }
    check(W <= U64, 'total weight exceeds uint64');
    plan.forEach((p, k) => check(inBody[k] === p.sims && tails[k] === p.kept, 'stratum ' + p.key + ' does not hold every simulated round'));
    // RTP = WP / (W * cost * 100); must be 96.69% +- 0.005 and never above Stake's 96.70% ceiling
    check(WP * 100000n >= W * BigInt(m.cost) * 9668500n && WP * 100000n <= W * BigInt(m.cost) * 9669500n, 'RTP is not 96.69%');
    check(WP * 100000n <= W * BigInt(m.cost) * 9670000n, 'RTP above 96.70%');
    const rtp = Number(WP * 1000000n / (W * BigInt(m.cost))) / 1000000;
    check(Math.abs(rtp - B.rtp) < 0.0006, 'report RTP mismatch');
    check(caps > 0, 'no natural max-win round in this mode');
    check(caps === B.maxWinRounds && (caps === 0 || Math.abs(Number(W) / Number(capW) - B.maxWinOneIn) <= 0.51 + 3e-6 * B.maxWinOneIn), 'report max-win odds mismatch');
    // Stake risk checks (local copy): P(>= 5,000x) <= 1% (strict class); nothing can pay 10,000x because the cap is 5,000x
    check(w5k * 100n <= W, 'P(>= 5,000x) above 1%');
    if (m.name === 'base') {
      check(hitW * 100n >= W * 35n, 'base hit rate below 35%');
      check(capW * 10000000n >= W, 'base max win rarer than 1 in 10 million');
    }
    if (m.name === 'bow') check(minPay >= 0.2 * m.cost * 100, 'a Final Bow buy that pays below 20% of its price');
    if (m.name === 'base') {
      // Studio "Volatility": weighted standard deviation of the base table, in bets
      let s1 = 0, s2 = 0; const Wf = Number(W);
      for (const r of rows) { const x = r.payout / 100, wf = Number(r.weight) / Wf; s1 += wf * x; s2 += wf * x * x; }
      baseStd = Math.sqrt(s2 - s1 * s1);
      check(baseStd <= 7.5, 'base standard deviation above 7.5: ' + baseStd);
    }
    // every weight, rebuilt: natural frequency of the round inside its stratum x tilt, scaled to the stratum share
    {
      const lam = B.weightModel.lambda, scale = B.weightModel.scale, n = rows.length;
      const f = new Float64Array(n), nat = new Float64Array(n), mx = new Float64Array(S.length).fill(-Infinity), ws = new Float64Array(S.length);
      for (let i = 0; i < n; i++) {
        const r = rows[i], p = plan[r.k];
        f[i] = Math.log1p(r.payout / 100 / m.cost); nat[i] = r.tail ? 1 / p.search : (1 - tails[r.k] / p.search) / bodies[r.k];
        if (lam * f[i] > mx[r.k]) mx[r.k] = lam * f[i];
      }
      for (let i = 0; i < n; i++) ws[rows[i].k] += nat[i] * Math.exp(lam * f[i] - mx[rows[i].k]);
      let bad = 0;
      for (let i = 0; i < n; i++) {
        const r = rows[i], want = Math.max(1, Math.round(shares[r.k] * nat[i] * Math.exp(lam * f[i] - mx[r.k]) / ws[r.k] * scale));
        if (Math.abs(Number(r.weight) - want) > 1 + want * 1e-9) bad++;
      }
      check(bad === 0, bad + ' weights differ from natural frequency x tilt');
      check(Math.abs(lam) <= 0.10, 'tilt above the limit');
    }
    // the tail search: a sample of the ids that were searched but not published must pay less than the threshold
    let searched = 0;
    plan.forEach((p, k) => {
      if (p.search === p.sims) return;
      const span = p.search - p.sims, tries = Math.min(span, S[k].key === 'none' || m.name === 'bow' ? 4000 : 800);
      for (let j = 0; j < tries; j++) {
        const id = S[k].from + p.sims + Math.floor((j + 0.5) * span / tries), pay = E.playRound(m.name, id).payoutMultiplier;
        searched++;
        check((pay >= p.keepX * 100) === idSet.has(id), 'tail search and table disagree on id ' + id);
      }
    });
    // the books
    const kinds = {}; let n = 0, engineSamples = 0;
    // honesty: the Fan Spread never looks at the symbols; on the natural (unweighted) spins of the no-bonus stratum its draws
    // match its table. sig = weighted rounds whose opening spin shows a Fan Spread (the signature event), dead = those without a win
    const seen = { spins: 0, fanned: 0, feathers: 0, col: [0, 0, 0, 0, 0, 0] }, sig = { w: 0n, fan: 0n, dead: 0n };
    const mystTop = { w: 0n, below: 0n, rows: [] };
    const examples = {};
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(OUT, m.events)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      const b = JSON.parse(line), r = rows[n];
      check(!!r && b.id === r.id && b.payoutMultiplier === r.payout, 'book/CSV/order mismatch at ' + n);
      check(Array.isArray(b.events) && b.events.length >= 2 && b.events.at(-1).type === 'finalWin', 'finalWin missing ' + b.id);
      if (!r) { n++; continue; }
      const p = plan[r.k];
      if (n % 400 === 0 || r.payout === CAP || r.id >= S[r.k].from + p.sims) { engineSamples++; check(JSON.stringify(E.playRound(m.name, b.id)) === line, 'book differs from the deterministic engine ' + b.id); }
      const o = replayRound(b, msg => check(false, msg + ' (id ' + b.id + ')'), m.name);
      if (o) {
        // the stratum the id belongs to must be the one its opening board shows
        const key = S[r.k].key, tickets = o.scat.length;
        if (m.name === 'mystery') check(tickets === E.T.need[r.k] && KIND(tickets) === key, 'Mystery result differs from its stratum ' + b.id);
        // Mystery Curtain (kurallar.md §6): the buy spin always shows a spotlight on columns 1 and 2
        if (m.name === 'mystery') check(o.scat.some(x => x[0] === 0) && o.scat.some(x => x[0] === 1), 'Mystery spin without spotlights on columns 1 and 2 ' + b.id);
        else if (m.name === 'bow') check(tickets === 0 && o.kind === 'none' && !!o.bow, 'Final Bow differs ' + b.id);
        else if (key === 'buy') check(tickets === (m.name === 'revue' ? 4 : 3) && (o.kind === m.name || o.capped), 'bought bonus differs ' + b.id);
        else check(KIND(tickets) === key, 'stratum differs from the opening board ' + b.id);
        // three or more spotlights always start their bonus (unless the round already reached the max win), fewer never do
        check(o.kind === KIND(tickets) || (o.capped && o.kind === 'none'), 'bonus does not follow the spotlight count ' + b.id);
        // the hidden bonus never pays below its floor
        if (o.kind === 'plume' && !o.capped) check(o.fsWin >= E.T.cost.mystery * 100, 'Full Plumage below its floor ' + b.id);
        if (E.isSpin(m.name)) {
          sig.w += r.weight; if (o.fan.length) { sig.fan += r.weight; if (!o.win0) sig.dead += r.weight; }
          if (key === 'none' && !r.tail) {
            seen.spins++; if (o.fan.length) seen.fanned++;
            for (const [c] of o.fan) { seen.feathers++; seen.col[c]++; }
          }
        }
        if (m.name === 'mystery' && key === 'plume') { mystTop.w += r.weight; if (b.payoutMultiplier < m.cost * 100) mystTop.below += r.weight; mystTop.rows.push([b.payoutMultiplier, r.weight]); }
        if (o.kind !== 'none') { const s = kinds[o.kind] || (kinds[o.kind] = { weight: 0n, win: 0n }); s.weight += r.weight; s.win += r.weight * BigInt(o.fsWin); if (!examples[o.kind]) examples[o.kind] = b.id; }
        if (!examples.loss && !b.payoutMultiplier) examples.loss = b.id;
        if (!examples.maxWin && b.payoutMultiplier === CAP) examples.maxWin = b.id;
      }
      n++;
    }
    check(n === rows.length, 'book and CSV row counts differ');
    const bonuses = {};
    for (const [kind, s] of Object.entries(kinds)) {
      const meanX = Number(s.win * 10000n / (s.weight * 100n)) / 10000;
      bonuses[kind] = { meanX, oneIn: Number(W * 100n / s.weight) / 100 };
      const expected = B.bonuses[kind];
      check(!!expected && Math.abs(expected.meanX - meanX) < 0.01, 'bonus report mismatch ' + kind);
    }
    const strata = S.map((s, k) => ({ key: plan[k].key, pct: pct(classW[k], W), expectedPct: shares[k] * 100 }));
    strata.forEach(g => check(Math.abs(g.pct - g.expectedPct) <= g.expectedPct * 2e-5, 'stratum share mismatch ' + g.key + ' ' + g.pct + ' vs ' + g.expectedPct));
    if (m.name === 'mystery') check(strata.every((g, k) => Math.abs(g.pct - E.T.mystery.p[k] * 100) < 0.001), 'Mystery shares are not ' + E.T.mystery.p.join(' / '));
    let honesty = null;
    if (E.isSpin(m.name) && seen.spins > 0 && seen.feathers > 0) {
      const fw = T.fan.base, ft = fw.reduce((a, x) => a + x, 0);
      const ruleFan = 1 - fw[0] / ft, ruleFeathers = fw.reduce((a, x, k) => a + k * x, 0) / ft;
      const fan = seen.fanned / seen.spins, feathers = seen.feathers / seen.spins, cols = seen.col.map(x => x / seen.feathers);
      const signature = Number(sig.fan * 1000000n / sig.w) / 1e6, dead = Number(sig.dead * 1000000n / sig.fan) / 1e6;
      honesty = { naturalSpins: seen.spins, spinsWithFanSpreadByRule: ruleFan, spinsWithFanSpread: fan, feathersPerSpinByRule: ruleFeathers, feathersPerSpin: feathers,
        featherShareByColumn: cols, roundsShowingFanSpread: signature, fanSpreadsWithoutWin: dead };
      check(Math.abs(fan / ruleFan - 1) < 0.04, 'the Fan Spread comes not as often as its table says: ' + fan + ' vs ' + ruleFan);
      check(Math.abs(feathers / ruleFeathers - 1) < 0.04, 'the Fan Spread throws not as many feathers as its table says: ' + feathers + ' vs ' + ruleFeathers);
      // column 1 never shows a landed wild, so it keeps a little more room for a feather (about +3%): 8% tolerance
      check(cols.every(x => Math.abs(x * 6 - 1) < 0.08), 'the Fan Spread does not spread its feathers over the columns');
      check(signature >= 0.08, 'the Fan Spread shows in fewer than 8% of rounds: ' + signature);
      check(dead <= 0.30, 'more than 30% of the Fan Spreads pay nothing: ' + dead);
    }
    let mysteryTop = null;
    if (m.name === 'mystery' && mystTop.w > 0n) {
      mystTop.rows.sort((a, b) => a[0] - b[0]);
      let acc = 0n, p10 = null; for (const [x, wt] of mystTop.rows) { acc += wt; if (p10 === null && acc * 10n >= mystTop.w) p10 = x / 100; }
      mysteryTop = { belowPricePct: Number(mystTop.below * 10000000n / mystTop.w) / 100000, minX: mystTop.rows[0][0] / 100, p10X: p10 };
      check(mystTop.below === 0n, 'Mystery Curtain top result (Full Plumage) pays below the Mystery price');
      check(p10 >= 1.5 * m.cost, 'Mystery Curtain top result p10 below 1.5x the price');
    }
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, tailSearchSamples: searched, honesty, baseStd, mysteryTop, rtp, hitPct: pct(hitW, W), minWin: minPay / 100, maxWin: CAP / 100, maxWinRounds: caps, maxWinOneIn: capW ? Number(W / capW) : null,
      pAtLeast5000x: Number(w5k * 1000000000000n / W) / 1e12, bonuses, strata, examples, errors };
    console.log(m.name.padEnd(8) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  hit ' + pct(hitW, W).toFixed(2) + '%  max win 1 in ' + (capW ? Number(W / capW) : '-') + ' (' + caps + ' natural rounds)  engine samples ' + engineSamples + '  shares ' + strata.map(g => g.key + ' ' + g.pct.toFixed(5) + '%').join(' / ') + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
  }
  if (!only && index.modes.length !== Object.keys(E.MODES).length) result.errors.push('not all modes published');
  if (!only) {
    const r = Object.values(result.modes).map(x => x.rtp);
    if (Math.max(...r) - Math.min(...r) > 0.1) result.errors.push('RTP differs by more than 0.1% between modes');
  }
  result.passed = !result.errors.length && Object.values(result.modes).every(m => m.passed);
  fs.writeFileSync(path.join(ROOT, 'math/validation.json'), JSON.stringify(result, null, 2));
  if (result.errors.length) console.log(result.errors.join('\n'));
  console.log(result.passed ? 'All checks passed.' : 'Some checks failed.');
  process.exitCode = result.passed ? 0 : 1;
}
// the replay is also used by tests (books damaged on purpose must fail)
if (require.main === module) main().catch(e => { console.error(e); process.exitCode = 1; });
else module.exports = { replayRound, replaySpin, winners };
