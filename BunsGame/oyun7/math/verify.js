#!/usr/bin/env node
'use strict';
/* Roll Model (BunsGame game 7) — validates the published files independently of the builder (adapted from Ishtar's Gate verify.js).
   - file format: index.json, CSV integers (uint64), book / CSV agreement and order, finalWin last
   - every round is replayed from its events with the copy of the rules in math/verify_rules.js (it never calls the engine's
     evaluators): board, clusters and their pays, the ball (stuck symbols, nuggets, steps, size), gravity, pays x ball
     multiplier, the bonuses (Steamroller schedule, extra spins, Golden Mile steps) and the max-win cap
   - strata: every id sits in the stratum its opening board says; Mystery shares exactly as T.mystery.p
   - One Big Roll: every buy pays, the starting sizes come as often as their table says
   - honesty: a Gold Nugget lies on the opening board as often as its weight and the stacking rule say (computed from T), on
     all spins; the shares on losing and on winning spins are reported; BONUS counts follow their table
   - weights: every integer weight is rebuilt from the natural frequency of the round and the tilt of the mode
   - RTP recomputed from the integer table: 96.69% +- 0.005 in every mode, never above 96.70%
   - risk: P(>= 5,000x) <= 1% and P(>= 10,000x) <= 0.2% in every mode, base hit rate >= 35%, base max win more often than 1 in 10 million
   - natural rounds only: sampled books, every max-win round and every tail-search round are regenerated with the
     engine and must match byte for byte; the engine has no boost path; both engine copies are identical
   Prints "All checks passed." when clean.      node math/verify.js [--modes base,night]                          */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), crypto = require('crypto');
const E = require('../engine.js'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const { T, KIND, replayRound, replaySpin, clusters } = require('./verify_rules.js');
const args = process.argv.slice(2), only = args.includes('--modes') ? args[args.indexOf('--modes') + 1].split(',') : null;
const U64 = (1n << 64n) - 1n;
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const pct = (n, d) => Number(n * 100000000000n / d) / 1000000000;
const CAP = T.wincap;

async function main() {
  const build = JSON.parse(fs.readFileSync(path.join(ROOT, 'math/report.json'), 'utf8'));
  const index = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8'));
  const result = { checkedAt: new Date().toISOString(), fullVerification: !only, engineSha256: sha(path.join(ROOT, 'engine.js')), targetRtp: 96.69, modes: {}, errors: [] };
  if (sha(path.join(ROOT, 'engine.js')) !== sha(path.join(ROOT, 'game/engine.js'))) result.errors.push('engine.js and game/engine.js differ');
  if (result.engineSha256 !== build.engineSha256) result.errors.push('math/report.json was built from another engine.js');
  if (!build.fullBuild) result.errors.push('math/report.json is not from a full build');
  if (/boost|forced/i.test(fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8'))) result.errors.push('engine.js mentions boosted or forced rounds');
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
    let W = 0n, WP = 0n, capW = 0n, hitW = 0n, w5k = 0n, w10k = 0n, prev = 0, caps = 0;
    const classW = S.map(() => 0n), inBody = S.map(() => 0), tails = S.map(() => 0), bodies = S.map(() => 0), idSet = new Set();
    for (const r of rows) {
      check(Number.isSafeInteger(r.id) && r.id > prev, 'ids are not rising / duplicate id ' + r.id); prev = r.id; idSet.add(r.id);
      check(r.weight > 0n && r.weight <= U64, 'weight outside uint64 ' + r.id);
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= CAP, 'invalid payout ' + r.id);
      W += r.weight; WP += r.weight * BigInt(r.payout); if (r.payout === CAP) { capW += r.weight; caps++; } if (r.payout) hitW += r.weight;
      if (r.payout >= 500000) w5k += r.weight; if (r.payout >= 1000000) w10k += r.weight;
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
    // Stake risk checks, taken from the integer table
    check(w5k * 100n <= W, 'P(>= 5,000x) above 1%');
    check(w10k * 1000n <= W * 2n, 'P(>= 10,000x) above 0.2%');
    if (m.name === 'base') { check(hitW * 100n >= W * 35n, 'base hit rate below 35%'); check(capW * 10000000n > W, 'base max win is not more frequent than 1 in 10 million'); }
    if (m.name === 'roll') check(hitW === W, 'a One Big Roll buy that pays nothing');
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
      const span = p.search - p.sims, tries = Math.min(span, S[k].key === 'none' || m.name === 'roll' ? 4000 : 800);
      for (let j = 0; j < tries; j++) {
        const id = S[k].from + p.sims + Math.floor((j + 0.5) * span / tries), pay = E.playRound(m.name, id).payoutMultiplier;
        searched++;
        check((pay >= p.keepX * 100) === idSet.has(id), 'tail search and table disagree on id ' + id);
      }
    });
    // the books
    const kinds = {}; let n = 0, engineSamples = 0;
    // honesty: nuggets on the opening board of losing and of winning spins (base game spins without a bonus, natural frequency inside the published body)
    const seen = { loss: 0, lossNug: 0, win: 0, winNug: 0 };
    const scatN = new Float64Array(7); let scatAll = 0;
    const startW = {}; let minPay = Infinity;
    const examples = {};
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(OUT, m.events)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      const b = JSON.parse(line), r = rows[n];
      check(!!r && b.id === r.id && b.payoutMultiplier === r.payout, 'book/CSV/order mismatch at ' + n);
      check(Array.isArray(b.events) && b.events.length >= 2 && b.events.at(-1).type === 'finalWin', 'finalWin missing ' + b.id);
      if (!r) { n++; continue; }
      const p = plan[r.k], body = r.id < S[r.k].from + p.sims;
      if (n % 400 === 0 || r.payout === CAP || !body) { engineSamples++; check(JSON.stringify(E.playRound(m.name, b.id)) === line, 'book differs from the deterministic engine ' + b.id); }
      const o = replayRound(b, msg => check(false, msg + ' (id ' + b.id + ')'), m.name);
      if (o) {
        // the stratum the id belongs to must be the one its opening board shows
        const key = S[r.k].key, sc = o.scat.length;
        if (m.name === 'mystery') check(sc === 3 + r.k && o.scat[0][0] === 0 && o.scat[1][0] === 1 && KIND(sc) === key, 'Mystery result differs from its stratum ' + b.id);
        else if (m.name === 'roll') { check(sc === 0 && o.kind === 'none', 'One Big Roll differs ' + b.id); if (body) startW[o.startSize] = (startW[o.startSize] || 0) + 1; if (r.payout < minPay) minPay = r.payout; }
        else if (key === 'buy') check(sc === (m.name === 'suite' ? T.need[1] : T.need[0]) && (o.kind === m.name || o.openCapped), 'bought bonus differs ' + b.id);
        else check(KIND(sc) === key, 'stratum differs from the opening board ' + b.id);
        // three or more BONUS symbols always start their bonus (unless the opening spin itself reached the max win), fewer never do
        if (m.name !== 'roll') check(o.openCapped ? o.kind === 'none' : o.kind === KIND(sc), 'bonus does not follow the BONUS count ' + b.id);
        if (o.kind === 'none' && E.isSpin(m.name) && body) {
          if (b.payoutMultiplier) { seen.win++; if (o.open.nugAtOpen) seen.winNug++; } else { seen.loss++; if (o.open.nugAtOpen) seen.lossNug++; }
          scatN[sc]++; scatAll++;
        }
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
    let honesty;
    if (E.isSpin(m.name) && seen.loss > 0 && seen.win > 0) {
      // The nugget is drawn cell by cell with the same chance on every spin, whatever the result. What the books must show is
      // that it lies on the opening board as often as the weight table and the stacking rule say (computed here from T alone).
      // A board with a nugget has one paying cell less and a broken stack, so it wins a little less often: the two shares
      // below differ for that reason only, and both are reported.
      const onLoss = seen.lossNug / seen.loss, onWin = seen.winNug / seen.win, all = (seen.lossNug + seen.winNug) / (seen.loss + seen.win);
      const Wt = T.weight.base, tot = Object.values(Wt).reduce((a, x) => a + x, 0), pN = Wt.N / tot, pW = Wt.W / tot, pR = 1 - pN - pW, cl = T.clump.base;
      // per column, bottom to top: chance of no nugget so far, with the last cell a paying symbol (r) or a wild (w)
      let r = pR, w = pW;
      for (let k = 1; k < E.ROWS; k++) { const r2 = r * (cl + (1 - cl) * pR) + w * pR, w2 = r * (1 - cl) * pW + w * pW; r = r2; w = w2; }
      const byRule = 1 - Math.pow(r + w, E.COLS);
      honesty = { nuggetOnOpeningBoard: +all.toFixed(5), byRule: +byRule.toFixed(5), onLosingSpins: +onLoss.toFixed(5), onWinningSpins: +onWin.toFixed(5),
        winChanceWithNugget: +(seen.winNug / (seen.winNug + seen.lossNug)).toFixed(4), winChanceWithoutNugget: +((seen.win - seen.winNug) / (seen.win - seen.winNug + seen.loss - seen.lossNug)).toFixed(4) };
      check(Math.abs(all / byRule - 1) < 0.05, 'nuggets do not land as often as their weight says: ' + all + ' vs ' + byRule);
      // BONUS symbols on spins without a bonus: 0, 1 or 2, as often as the table says
      const tab = E.scatTable(m.name), t012 = tab[0] + tab[1] + tab[2];
      honesty.bonusSymbols = [0, 1, 2].map(k => ({ n: k, table: +(tab[k] / t012).toFixed(5), books: +(scatN[k] / scatAll).toFixed(5) }));
      for (let k = 0; k < 3; k++) check(Math.abs(scatN[k] / scatAll - tab[k] / t012) < 0.004 + 0.05 * tab[k] / t012, 'BONUS count ' + k + ' is not as frequent as its table');
    }
    let roll;
    if (m.name === 'roll') {
      const tot = Object.values(startW).reduce((a, x) => a + x, 0), wt = T.roll.w.reduce((a, x) => a + x, 0);
      roll = { minPayX: minPay / 100, startSizes: T.roll.sizes.map((z, k) => ({ mult: T.mults[z - 1], table: +(T.roll.w[k] / wt).toFixed(4), books: +((startW[z] || 0) / tot).toFixed(4) })) };
      roll.startSizes.forEach(s => check(Math.abs(s.books - s.table) < 0.006, 'One Big Roll start x' + s.mult + ' is not as frequent as its table'));
      check(minPay > 0, 'a One Big Roll round that pays nothing');
    }
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, tailSearchSamples: searched, honesty, roll, rtp, hitPct: pct(hitW, W), pAtLeast5000x: Number(w5k * 1000000000n / W) / 1e9, maxWin: CAP / 100, maxWinRounds: caps, maxWinOneIn: capW ? Number(W / capW) : null, bonuses, strata, examples, errors };
    console.log(m.name.padEnd(8) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  hit ' + pct(hitW, W).toFixed(2) + '%  max win 1 in ' + (capW ? Number(W / capW) : '-') + ' (' + caps + ' natural rounds)  engine samples ' + engineSamples + '  shares ' + strata.map(g => g.key + ' ' + g.pct.toFixed(5) + '%').join(' / ') + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
  }
  if (!only && index.modes.length !== Object.keys(E.MODES).length) result.errors.push('not all modes published');
  if (!only) {
    const rt = Object.values(result.modes).map(x => x.rtp);
    if (Math.max(...rt) - Math.min(...rt) > 0.1) result.errors.push('RTP differs by more than 0.1% between modes');
  }
  result.passed = !result.errors.length && Object.values(result.modes).every(m => m.passed);
  fs.writeFileSync(path.join(ROOT, 'math/validation.json'), JSON.stringify(result, null, 2));
  if (result.errors.length) console.log(result.errors.join('\n'));
  console.log(result.passed ? 'All checks passed.' : 'Some checks failed.');
  process.exitCode = result.passed ? 0 : 1;
}
if (require.main === module) main().catch(e => { console.error(e); process.exitCode = 1; });
else module.exports = { replayRound, replaySpin, clusters };
