// node mystery-scan.js <gameDir> <aw|buns> : streams every Mystery book; checks the buy spin's first two reels, BONUS counts per outcome,
// weighted outcome shares and the Mystery RTP from the lookup table (sum w*p / sum w / price).
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline');
const [dir, kind] = process.argv.slice(2), pub = path.join(dir, 'publish');
const E = require(path.resolve(dir, 'engine.js'));
const price = E.MODES.mystery.cost;
const rows = fs.readFileSync(path.join(pub, 'lookUpTable_mystery_0.csv'), 'utf8').trim().split('\n').map(l => l.split(',').map(BigInt));
let W = 0n, WP = 0n; for (const [, w, p] of rows) { W += w; WP += w * p; }
const outcomeOf = (b) => {
  if (kind === 'aw') return b.events[0].kind;
  const S = E.STRATA.mystery; let k = 0; for (let i = 0; i < S.length; i++) if (b.id >= S[i].from) k = i; return S[k].key;
};
(async () => {
  const rl = readline.createInterface({ input: fs.createReadStream(path.join(pub, 'books_mystery.jsonl.zst')).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
  let n = 0, ok = 0; const T = {};
  for await (const line of rl) {
    if (!line) continue;
    const b = JSON.parse(line), [id, w] = rows[n];
    if (BigInt(b.id) !== id) throw new Error('order mismatch at ' + n);
    const rev = b.events.find(e => e.type === 'reveal');
    let first2, total;
    if (kind === 'aw') { first2 = rev.bonusReels[0] + rev.bonusReels[1]; total = rev.bonusReels.reduce((a, x) => a + x, 0); }
    else { first2 = rev.bonus.filter(x => x[0] < 2).length; total = rev.bonus.length; }
    if (first2 >= 2) ok++;
    const o = outcomeOf(b), t = T[o] || (T[o] = { books: 0, w: 0n, counts: {}, first2min: 9 });
    t.books++; t.w += w; t.counts[total] = (t.counts[total] || 0) + 1; t.first2min = Math.min(t.first2min, first2);
    n++;
  }
  if (n !== rows.length) throw new Error('row count');
  console.log(`books ${n}, buy spin with >=2 BONUS on reels 1-2: ${ok} (${(ok / n * 100).toFixed(4)}%)`);
  for (const [o, t] of Object.entries(T)) console.log(`${o.padEnd(8)} books ${String(t.books).padStart(7)}  share ${(Number(t.w * 1000000000n / W) / 1e7).toFixed(6)}%  BONUS total ${JSON.stringify(t.counts)}  min on reels 1-2: ${t.first2min}`);
  console.log(`Mystery RTP = sum(w*p)/sum(w)/price = ${(Number(WP * 100000000n / (W * BigInt(price) * 100n)) / 1e6).toFixed(4)}%  (price ${price}x)`);
})().catch(e => { console.error(e); process.exit(1); });
