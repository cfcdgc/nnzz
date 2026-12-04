#!/usr/bin/env node
/* Validates the actual compressed books and integer lookup weights, independently of the builder (Matryoshka Agent;
   skeleton from kits/sablon-oyun). A local copy of what Studio checks at upload, plus what only we can check:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate
     every book replayed with independent code (function `replay`): plate sets, shell limits, double agent multipliers, the
     microfilm -> special round mapping (strongest one), the FILE multiplier, doll / special / round totals, the max win,
     Red Square floor, bought rounds always win · sampled books rebuilt by the engine, byte for byte
     node math/verify.js [--modes base,safehouse]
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
// The rules are re-implemented here from the rules text (not by calling the engine): plate sets, shell limits, the
// microfilm -> special round mapping, the FILE multiplier, doll and round totals, the max win.
const T = E.T, CAP = E.WINCAP;
const TYPES = new Set(['masa', 'bebek', 'tetik', 'ozelBasla', 'ozelBitti', 'wincap', 'finalWin']);
const setOf = D => new Set(D.v);
const PL = {
  basegame: { normal: new Set([0, ...T.masa.levha.v]), altin: new Set([0, ...T.masa.levhaAltin.v]), ca: setOf(T.masa.ciftAjan) },
  safehouse: { normal: setOf(T.safehouse.levha), altin: setOf(T.safehouse.levhaAltin), ca: setOf(T.safehouse.ciftAjan) },
  deepcover: { normal: setOf(T.deepcover.levha), altin: setOf(T.deepcover.levhaAltin), ca: setOf(T.deepcover.ciftAjan) },
  redsquare: { normal: new Set(), altin: setOf(T.redsquare.levhaAltin), ca: new Set([1]) },
};
const START = { safehouse: 1, deepcover: 3, redsquare: 3 }, MINL = { basegame: 1, safehouse: 1, deepcover: 4, redsquare: 6 };
const FACES = new Set(['general', 'balerin', 'sifreci', 'kozmonot']);
const plateLabel = v => (v === 0 ? 'bos' : v < 100 ? 'mavi' : v < 500 ? 'mor' : 'altin');
// which special round a table microfilm opens (rules text): gold + 6 shells -> Red Square, 5-6 shells -> Deep Cover, else Safehouse
const RANK = { safehouse: 1, deepcover: 2, redsquare: 3 };
const pointsTo = d => (d.altin && d.L === 6 ? 'redsquare' : d.L >= 5 ? 'deepcover' : 'safehouse');

function replay(b, mode, layer, check) {
  const Mo = E.MODES[mode], ev = b.events; let i = 0, total = 0, capped = false;
  const next = () => ev[i++] || {};
  const chain = [], wins = {};
  function addWin(w) { if (capped) return; total += w; if (total >= CAP) { total = CAP; capped = true; } }
  // one group of dolls: masa event + bebek events
  function group(gameType, n) {
    const m = next();
    check(m.type === 'masa' && m.gameType === gameType && Array.isArray(m.bebekler) && m.bebekler.length === n, 'masa event ' + b.id);
    check(m.dosya === (gameType === 'basegame' ? null : START[gameType]), 'masa FILE start ' + b.id);
    check(JSON.stringify(m.sira) === JSON.stringify((m.bebekler || []).map((_, k) => k)), 'opening order ' + b.id);
    let D = m.dosya; const dolls = [];
    for (let k = 0; k < n; k++) {
      if (capped) break;
      const e = next(), c = (m.bebekler || [])[k] || {};
      check(e.type === 'bebek' && e.gameType === gameType && e.i === k && e.i === c.i && e.yuz === c.yuz && e.siyah === c.siyah && e.altin === c.altin, 'doll event ' + b.id);
      if (e.type !== 'bebek') return { dolls, D };
      check(!(e.siyah && e.altin) && (e.siyah ? e.yuz === 'siyah' : e.altin ? e.yuz === 'altin' : FACES.has(e.yuz)), 'doll face ' + b.id);
      if (gameType === 'redsquare') check(e.altin, 'Red Square doll not gold ' + b.id);
      const L = e.katmanlar.length; check(L >= MINL[gameType] && L <= 6 && (gameType !== 'redsquare' || L === 6), 'shell count ' + b.id);
      const set = PL[gameType][e.altin ? 'altin' : 'normal']; let s = 0;
      e.katmanlar.forEach((l, j) => {
        check(l.k === j + 1 && set.has(l.deger) && l.levha === plateLabel(l.deger), 'plate ' + b.id);
        if (gameType === 'basegame') check(l.dosya === null, 'FILE on the table ' + b.id);
        else { D++; check(l.dosya === D, 'FILE counter ' + b.id); }
        s += l.deger;
      });
      check(e.toplam === s, 'doll plate sum ' + b.id);
      check(e.siyah ? PL[gameType].ca.has(e.ciftAjan) : e.ciftAjan === 1, 'double agent multiplier ' + b.id);
      check(e.dosya === (gameType === 'basegame' ? null : D), 'doll FILE ' + b.id);
      check(e.odeme === s * e.ciftAjan * (gameType === 'basegame' ? 1 : D), 'doll win ' + b.id);
      // microfilm: anywhere on the table; in Safehouse / Deep Cover only in a gold doll with 6 shells; never in Red Square
      if (gameType === 'redsquare') check(!e.mikrofilm, 'microfilm in Red Square ' + b.id);
      if (gameType === 'safehouse' || gameType === 'deepcover') check(!e.mikrofilm || (e.altin && L === 6), 'microfilm in a special round ' + b.id);
      addWin(e.odeme);
      check(e.kazanc === total, 'running total ' + b.id);
      if (capped) { const w = next(); check(w.type === 'wincap' && w.win === CAP, 'wincap event ' + b.id); }
      dolls.push({ i: k, L, altin: e.altin, mikrofilm: e.mikrofilm });
    }
    return { dolls, D };
  }
  function special(kind) {
    const s = next(), before = total;
    check(s.type === 'ozelBasla' && s.kind === kind && s.bebek === 8 && s.dosya === START[kind], 'special start ' + b.id);
    chain.push(kind);
    const g = group(kind, 8), end = next();
    check(end.type === 'ozelBitti' && end.kind === kind && end.win === total - before && end.dosya === g.D, 'special end ' + b.id);
    wins[kind] = total - before;
    return g.dolls;
  }
  function trigger(dolls, gameType, kind) {
    const mf = dolls.filter(d => d.mikrofilm), t = next();
    check(t.type === 'tetik' && t.kind === kind && t.gameType === gameType && JSON.stringify(t.bebekler) === JSON.stringify(mf.map(d => d.i)), 'trigger event ' + b.id);
    const src = dolls.find(d => d.i === t.kaynak);
    check(!!src && src.mikrofilm && pointsTo(src) === kind, 'trigger source ' + b.id);
  }
  function afterSpecial(kind, dolls) {
    if (dolls.some(d => d.mikrofilm) && !capped) { trigger(dolls, kind, 'redsquare'); special('redsquare'); }
  }
  if (Mo.ozel) { const d = special(Mo.ozel); afterSpecial(Mo.ozel, d); }
  else {
    const g = group('basegame', Mo.bebek), mf = g.dolls.filter(d => d.mikrofilm);
    if (mf.length && !capped) {
      const kind = mf.map(pointsTo).sort((a, c) => RANK[c] - RANK[a])[0];          // the strongest one is played
      trigger(g.dolls, 'basegame', kind); const d = special(kind);
      if (kind !== 'redsquare') afterSpecial(kind, d);
    }
  }
  const f = next();
  check(f.type === 'finalWin' && f.win === total && f.win === b.payoutMultiplier && i === ev.length, 'round total / event order ' + b.id);
  for (const e of ev) check(TYPES.has(e.type), 'unknown event ' + e.type);
  // the layer names the chain of special rounds this round plays (a round stopped by the max win may end before the chain does)
  const want = Mo.ozel ? (chain.length === 2 ? Mo.ozel + '_rs' : Mo.ozel) : !chain.length ? 'masa' : chain.length === 2 ? chain[0] + '_rs' : chain[0];
  check(layer.ad === want || (capped && layer.ad === want + '_rs'), 'round is in the wrong layer ' + b.id + ' (' + layer.ad + ' / ' + want + ')');
  if (Mo.ozel) check(b.payoutMultiplier > 0, 'a bought special round won nothing ' + b.id);
  if (wins.redsquare !== undefined && !capped) check(wins.redsquare >= E.RS_TABAN && E.RS_TABAN >= AYAR.kirmiziTaban * 100, 'Red Square below its floor ' + b.id);
  return { chain, wins };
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
    const lo = BigInt(Math.round(BANT[0] * 10000)), hi = BigInt(Math.round(BANT[1] * 10000)), den = W * BigInt(Math.round(m.cost * 100));   // cost may be 1.5 / 7.5: cost x 100 is an integer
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
      for (const kind of x.chain) { const s = kinds[kind] || (kinds[kind] = { weight: 0n, win: 0n }); s.weight += r.weight; s.win += r.weight * BigInt(x.wins[kind] || 0); if (!examples[kind]) examples[kind] = b.id; }
      if (!examples.loss && !b.payoutMultiplier) examples.loss = b.id;
      if (!examples.win && b.payoutMultiplier > 0 && !x.chain.length) examples.win = b.id;
      if (!examples.maxWin && b.payoutMultiplier === E.WINCAP) examples.maxWin = b.id;
      n++;
    }
    check(n === rows.length, 'book and CSV row counts differ');
    const bonuses = {};
    for (const [kind, s] of Object.entries(kinds)) {
      const meanWinX = Number(s.win * 10000n / (s.weight * 100n)) / 10000;
      bonuses[kind] = { meanWinX, oneIn: Number(W * 100n / s.weight) / 100 };
      const expected = build.modes[m.name].specialRounds[kind];
      check(!!expected && Math.abs(expected.meanWinX - meanWinX) < 0.001, 'special round report mismatch ' + kind);
    }
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, rtp, hitPct: pct(hitW, W), maxWin: E.WINCAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, layers: layerShare, bonuses, examples, errors };
    console.log(m.name.padEnd(10) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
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
