#!/usr/bin/env node
/* Mystery "2 BONUS on reels 1-2" check (owner rule, 2 Dec 2026; orkestra/k2-2aralik/MYSTERY-2SUTUN.md).
   Streams EVERY Mystery book and reports:
     1. books whose first reveal (the purchase spin) shows >= 2 BONUS on reels 1 and 2
     2. BONUS count of that spin per result (layer)
     3. the result shares in the published weights vs the engine's shares
     6. SHA-256 of every publish/ file vs math/sha-once.json (taken before the change)
     7. Mystery RTP from the lookup table: sum(w * p) / sum(w) / price
   usage: node math/mystery-2sutun.js <mystery mode name>      writes math/mystery-2sutun.json */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'publish');
const E = require(path.join(ROOT, 'engine.js'));
const mode = process.argv[2];
if (!mode || !E.MODES[mode]) { console.error('usage: node math/mystery-2sutun.js <mystery mode>'); process.exit(2); }
const price = E.MODES[mode].cost, layers = E.katmanlar(mode);
(async () => {
  const W = new Map(); let Wt = 0n, WP = 0n; const Wl = layers.map(() => 0n);
  for (const l of fs.readFileSync(path.join(OUT, `lookUpTable_${mode}_0.csv`), 'utf8').trim().split('\n')) {
    const [id, w, p] = l.split(','); const wi = BigInt(w); W.set(+id, wi); Wt += wi; WP += wi * BigInt(p);
    Wl[Math.floor((+id - 1) / E.KATMAN_BOYU)] += wi;
  }
  const res = { mode, price, books: 0, withTwoOnReels12: 0, bonusCount: {}, failures: [] };
  const rl = readline.createInterface({ input: fs.createReadStream(path.join(OUT, `books_${mode}.jsonl.zst`)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line) continue;
    const b = JSON.parse(line), ad = layers[Math.floor((b.id - 1) / E.KATMAN_BOYU)].ad;
    const r = b.events.find(e => e.type === 'reveal'), cols = r.bonusCols || r.lamps;
    const nb = cols.reduce((a, x) => a + x, 0), two = cols[0] + cols[1];
    res.books++; if (two >= 2) res.withTwoOnReels12++; else if (res.failures.length < 20) res.failures.push(b.id);
    const c = res.bonusCount[ad] || (res.bonusCount[ad] = {}); c[nb] = (c[nb] || 0) + 1;
  }
  res.shares = Object.fromEntries(layers.map((L, k) => [L.ad, { table: Number(Wl[k] * 10n ** 12n / Wt) / 1e12, engine: L.olasilik }]));
  res.rtpPct = Number(WP * 10n ** 10n / (Wt * BigInt(price) * 100n)) / 1e8;
  const before = JSON.parse(fs.readFileSync(path.join(__dirname, 'sha-once.json'), 'utf8'));
  res.sha = {};
  for (const f of Object.keys(before)) {
    const p = f === 'engine.js' ? path.join(ROOT, f) : path.join(OUT, f);
    const now = fs.existsSync(p) ? crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') : null;
    res.sha[f] = now === before[f] ? 'same' : 'changed';
  }
  fs.writeFileSync(path.join(__dirname, 'mystery-2sutun.json'), JSON.stringify(res, null, 2) + '\n');
  console.log(JSON.stringify(res, null, 1));
})().catch(e => { console.error(e); process.exitCode = 1; });
