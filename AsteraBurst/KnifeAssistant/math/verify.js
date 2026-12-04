#!/usr/bin/env node
/* Validates the actual compressed books and integer lookup weights of Knife Assistant, independently of the builder
   (skeleton from studio-kit/kits/sablon-oyun/math/verify.js). A local copy of what Studio checks at upload, plus what only we can:
     file format · book / CSV agreement and order · every weight a uint64 · payouts inside the max win
     RTP recomputed from the CSV in integer math, inside the band of this build (math/report.json: rtpBand)
     every layer's share of the table equals the engine's exact probability (layered ids)
     max win reachable and not rarer than the limit (math/ayar.json) · base hit rate · bought acts always pay · Death Wheel >= 300x
     every book replayed by independent code: knife values from the painted wheel, stacking counted again, golden knives and the
     acts they start (innermost ring first), act parameters, applause, covered 0 slices, Death Wheel floor, running totals,
     max-win stop, the round's layer · sampled books rebuilt by the engine, byte for byte
     node math/verify.js [--modes base,blindfold]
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
const TYPES = new Set(['tur', 'bicak', 'carkDur', 'turKazanc', 'actTetik', 'actBasla', 'taban', 'actSon', 'wincap', 'finalWin']);
const CAP = E.WINCAP, WHEEL = E.CARK, ACTP = E.T.act;
const RING_ACT = { dis: 'blindfold', orta: 'fire', ic: 'death' }, DEPTH = { dis: 0, orta: 1, ic: 2 };
function replay(b, mode, layer, check) {
  const M = E.MODES[mode], ev = b.events; let i = 0, total = 0, capped = false;
  const next = () => ev[i++] || {};
  const capNow = () => { if (!capped && total >= CAP) { const e = next(); check(e.type === 'wincap' && e.win === CAP, 'wincap event missing ' + b.id); total = CAP; capped = true; } };
  for (const e of ev) check(TYPES.has(e.type), 'unknown event ' + e.type + ' ' + b.id);
  const acts = [], kindsWin = {};
  if (!M.act) {
    const t = next(); check(t.type === 'tur' && t.bicakSayisi === M.bicak && t.ante === !!M.ante && (t.yon === 1 || t.yon === -1), 'round start ' + b.id);
    const stack = {}, golds = []; let rank = 0;
    for (let k = 1; k <= M.bicak; k++) {
      const e = next();
      check(e.type === 'bicak' && e.sira === k && e.act === null && e.alkis === 1 && Math.abs(e.sapma) <= 0.8 && e.yaricap >= 0.25 && e.yaricap <= 0.75, 'knife event ' + b.id);
      if (e.sekme) check(!e.altin && e.halka === null && e.dilim === -1 && e.deger === 0 && e.katSayisi === 0 && e.kazanc === 0, 'bounce ' + b.id);
      else {
        check(!!WHEEL[e.halka] && Number.isInteger(e.dilim) && e.dilim >= 0 && e.dilim < WHEEL[e.halka].length, 'slice ' + b.id);
        const key = e.halka + e.dilim, s = stack[key] || (stack[key] = { n: 0, t: 0 }); s.n++;
        const v = WHEEL[e.halka][e.dilim], win = v * 2 ** (s.n - 1); s.t += win;
        check(e.deger === v && e.katSayisi === 2 ** (s.n - 1) && e.kazanc === win && e.dilimToplam === s.t, 'knife value / stacking ' + b.id);
        if (!capped) total += win;
        if (e.altin) { golds.push(e); rank = Math.max(rank, 2 + DEPTH[e.halka]); } else if (e.halka === 'ic') rank = Math.max(rank, 1);
      }
      check(e.toplam === Math.min(total, CAP), 'running total ' + b.id);
      capNow();
    }
    check(rank === layer.hedef, 'round is in the wrong layer ' + b.id);
    const cd = next(); check(cd.type === 'carkDur' && cd.aci >= 0 && cd.aci < 360, 'wheel stop ' + b.id);
    const tk = next(); check(tk.type === 'turKazanc' && tk.win === total, 'round knife total ' + b.id);
    if (golds.length) {
      const want = golds.slice().sort((a, c) => DEPTH[c.halka] - DEPTH[a.halka] || a.sira - c.sira).map(g => ({ kind: RING_ACT[g.halka], sira: g.sira, halka: g.halka }));
      const at = next(); check(at.type === 'actTetik' && JSON.stringify(at.acts) === JSON.stringify(want), 'act trigger ' + b.id);
      for (const w of want) acts.push(w.kind);
    }
  } else acts.push(M.act);
  let inner = false;
  acts.forEach((kind, ai) => {
    if (capped) return;
    const A = ACTP[kind], st = next(), before = total;
    check(st.type === 'actBasla' && st.kind === kind && st.sira === ai + 1 && st.actSayisi === acts.length && st.satin === !!M.act && st.atis === A.atis &&
      st.alkisBas === A.alkisBas && st.alkisArtis === A.alkisArtis && st.disCarpan === A.disCarpan && st.taban === A.taban, 'act start ' + b.id);
    const stack = {}; let played = 0;
    for (let t = 0; t < A.atis && !capped; t++) {
      const e = next(), ap = A.alkisBas + A.alkisArtis * t;
      check(e.type === 'bicak' && e.sira === t + 1 && e.act === kind && !e.altin && !e.sekme && e.alkis === ap && e.kalan === A.atis - t - 1, 'act throw ' + b.id);
      check(!!WHEEL[e.halka] && A.halka[e.halka] > 0 && e.dilim >= 0 && e.dilim < (WHEEL[e.halka] || []).length && WHEEL[e.halka][e.dilim] > 0, 'act throw on a covered or closed slice ' + b.id);
      if (e.halka === 'ic') inner = true;
      const key = e.halka + e.dilim, s = stack[key] || (stack[key] = { n: 0, t: 0 }); s.n++;
      const v = WHEEL[e.halka][e.dilim] * (e.halka === 'dis' ? A.disCarpan : 1), win = v * 2 ** (s.n - 1) * ap; s.t += win;
      check(e.deger === v && e.katSayisi === 2 ** (s.n - 1) && e.kazanc === win && e.dilimToplam === s.t, 'act value / stacking / applause ' + b.id);
      total += win; played++;
      check(e.toplam === Math.min(total, CAP), 'act running total ' + b.id);
      capNow();
    }
    const cd = next(); check(cd.type === 'carkDur' && cd.aci >= 0 && cd.aci < 360, 'act wheel stop ' + b.id);
    if (!capped && A.taban && total - before < A.taban) {
      const f = next(); check(f.type === 'taban' && f.kind === kind && f.onceki === total - before && f.yeni === A.taban, 'floor top-up ' + b.id);
      total = before + A.taban; capNow();
    }
    const en = next(); check(en.type === 'actSon' && en.kind === kind && en.atis === played && en.win === total - before && en.kalanAct === acts.length - ai - 1, 'act end ' + b.id);
    if (kind === 'death') check(capped || en.win >= 30000, 'Death Wheel below 300x ' + b.id);
    kindsWin[kind] = (kindsWin[kind] || 0) + en.win;
  });
  if (M.act) check((layer.hedef === 1) === inner, 'bought act is in the wrong layer ' + b.id);
  const fw = next(); check(fw.type === 'finalWin' && fw.win === total && total === b.payoutMultiplier && i === ev.length, 'final win / trailing events ' + b.id);
  return kindsWin;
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
      check(Number.isSafeInteger(r.payout) && r.payout >= 0 && r.payout <= CAP, 'invalid payout ' + r.id);
      const L = layerOf(r.id); check(!!L, 'id outside every layer ' + r.id);
      W += r.weight; WP += r.weight * BigInt(r.payout); if (r.payout === CAP) capW += r.weight; if (r.payout) hitW += r.weight; if (L) Wl[layers.indexOf(L)] += r.weight;
    }
    check(W <= U64, 'total weight exceeds uint64');
    // RTP = WP / (W * cost * 100); cost may have one decimal (1.5, 7.5): integer math on cost * 100
    const cost100 = BigInt(Math.round(m.cost * 100)), lo = BigInt(Math.round(BANT[0] * 10000)), hi = BigInt(Math.round(BANT[1] * 10000)), den = W * cost100;
    check(WP * 1000000n >= den * lo && WP * 1000000n <= den * hi, 'RTP outside ' + BANT[0] + '%-' + BANT[1] + '%');
    const rtp = Number(WP * 100000000n / den) / 1000000;
    check(!!build.modes[m.name] && Math.abs(rtp - build.modes[m.name].rtp) < 0.0006, 'report RTP mismatch');
    if (AYAR.maksKazanc.zorunlu) check(capW > 0n && capW * BigInt(AYAR.maksKazanc.enSeyrek) >= W, 'max win unavailable or rarer than 1 in ' + AYAR.maksKazanc.enSeyrek);
    if (m.name === (AYAR.tabanMod || 'base')) check(hitW * BigInt(Math.round(AYAR.tabanIsabet * 1000)) >= W * 1000n, 'base hit rate below 1 in ' + AYAR.tabanIsabet);
    if (E.MODES[m.name].act) check(hitW === W, 'a bought act that pays nothing');
    const layerShare = layers.map((L, k) => ({ ad: L.ad, pct: pct(Wl[k], W), want: +(L.olasilik * 100).toFixed(6) }));
    for (const s of layerShare) check(Math.abs(s.pct - s.want) < 0.0005, 'layer share mismatch ' + s.ad + ' (' + s.pct + '% in the table, ' + s.want + '% by the rules)');

    const kinds = {}; let n = 0, engineSamples = 0, sumSq = 0, sum = 0, Wn = 0;
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(OUT, m.events)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue;
      const b = JSON.parse(line), r = rows[n];
      check(!!r && b.id === r.id && b.payoutMultiplier === r.payout, 'book/CSV/order mismatch at ' + n);
      check(Array.isArray(b.events) && b.events.length > 0 && b.events[b.events.length - 1].type === 'finalWin' && b.events[b.events.length - 1].win === b.payoutMultiplier, 'finalWin mismatch ' + b.id);
      if (!r) { n++; continue; }
      if (n % 500 === 0 || b.payoutMultiplier === CAP) { engineSamples++; check(JSON.stringify(E.playRound(m.name, b.id)) === line, 'book differs from the deterministic engine ' + b.id); }
      const kw = replay(b, m.name, layerOf(b.id), check);
      for (const [k, win] of Object.entries(kw)) { const s = kinds[k] || (kinds[k] = { weight: 0n, win: 0n }); s.weight += r.weight; s.win += r.weight * BigInt(win); }
      const wf = Number(r.weight), x = b.payoutMultiplier / 100; Wn += wf; sum += wf * x; sumSq += wf * x * x;
      n++;
    }
    check(n === rows.length, 'book and CSV row counts differ');
    const acts = {};
    for (const [kind, s] of Object.entries(kinds)) {
      const meanWinX = Number(s.win * 10000n / (s.weight * 100n)) / 10000;
      acts[kind] = { meanWinX, oneIn: Number(W * 100n / s.weight) / 100 };
      const expected = build.modes[m.name].acts[kind];
      check(!!expected && Math.abs(expected.meanWinX - meanWinX) < 0.001, 'act report mismatch ' + kind);
    }
    const std = Math.sqrt(sumSq / Wn - (sum / Wn) ** 2);
    if (m.name === (AYAR.tabanMod || 'base')) check(std >= AYAR.tabanStd[0] && std <= AYAR.tabanStd[1], 'base lookup std ' + std.toFixed(3) + ' outside ' + AYAR.tabanStd);
    result.modes[m.name] = { passed: !errors.length, books: n, engineSamples, rtp, hitPct: pct(hitW, W), maxWin: CAP / 100, maxWinOneIn: capW ? Number(W / capW) : null, lookupStd: +std.toFixed(3), layers: layerShare, acts, errors };
    console.log(m.name.padEnd(9) + ' books ' + n + '  rtp ' + rtp.toFixed(6) + '%  std ' + std.toFixed(3) + '  engine samples ' + engineSamples + '  ' + (errors.length ? 'FAIL ' + errors.join('; ') : 'ok'));
  }
  if (!only && index.modes.length !== Object.keys(E.MODES).length) result.errors.push('not all modes published');
  for (const [k, v] of Object.entries(build.checks || {})) if (!v) result.errors.push('report check failed: ' + k);
  const rtps = Object.values(result.modes).map(x => x.rtp).filter(x => x !== undefined);
  if (!only && rtps.length && Math.max(...rtps) - Math.min(...rtps) > AYAR.modFarki) result.errors.push('RTP differs by more than ' + AYAR.modFarki + '% between modes');
  result.passed = !result.errors.length && Object.values(result.modes).every(m => m.passed);
  fs.writeFileSync(path.join(__dirname, 'validation.json'), JSON.stringify(result, null, 2));
  if (result.errors.length) console.log(result.errors.join('\n'));
  console.log(result.passed && !only ? 'All checks passed.' : result.passed ? 'Checked modes passed (partial verification: not a release gate).' : 'Some checks failed.');
  process.exitCode = result.passed ? 0 : 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
