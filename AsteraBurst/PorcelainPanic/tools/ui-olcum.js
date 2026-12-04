#!/usr/bin/env node
/* Porcelain Panic (2 Dec 2026): the game ships its OWN painted skin (game/gorunum/, ad 'porselen', made from the AsteraBurst kit
   skin); the kit's demo page loads it from this game's static server (tools/serve.js, CORS on) through --yol. The core (game/ui/) is
   still the kit's byte copy. Original header:
   Bridge to the kit's UI measurement (kits/ui-core/tools/ui-olcum.js): the game's brand skin, every state, the ten window
   sizes Engine Support checks.   node tools/ui-olcum.js [aw|buns ...] [--boyut 305x560,1280x720] [--port 8683] [--serve 8781]
   With no brand: the game's brand (tools/ayar.json "marka") and, in the template, the second brand too.
   game/ui/ is a byte copy of the kit (tools/checks.js "kurulum" proves it), so the kit's demo page measures exactly what ships;
   the result records which copy it measured (game/ui/SURUM.json hash). tools/package-release.py refuses a package when the
   game's brand has no green measurement newer than game/ui/.
   Output: qa/ui-olcum/<brand>/rapor.json + ozet.txt (+ olcum.json: the bridge's own record). Exit 1 when anything failed. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawnSync, spawn } = require('child_process');
const { GAME, QA, KITS, AYAR, args, BOYUTLAR, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 3), SERVE = +(A.serve || AYAR.port + 1);   // --serve: the static server's port (another session may hold 8781)
const markalar = A._.length ? A._ : [AYAR.marka].concat(AYAR.ikinciMarka ? [AYAR.ikinciMarka] : []);
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
let kotu = 0;
for (const m of markalar) {
  if (!['aw', 'buns', 'burst'].includes(m)) { console.error('ui-olcum: brand must be aw, buns or burst'); process.exit(2); }
  const uiDir = path.join(GAME, m === AYAR.marka ? 'ui' : 'ui-' + m), surum = path.join(uiDir, 'SURUM.json');
  if (!fs.existsSync(surum)) { console.error('ui-olcum: ' + path.relative(GAME, uiDir) + ' is not installed (node tools/kit-kur.js)'); kotu++; continue; }
  const out = path.join(QA, 'ui-olcum', m), bas = Date.now();
  const extra = A.boyut ? ['--boyut', String(A.boyut)] : [];
  console.log('ui-olcum: ' + m + ' (' + (A.boyut || BOYUTLAR.length + ' sizes') + ') ...');
  const yol = 'http://127.0.0.1:' + SERVE + '/game/gorunum/';
  const srv = spawn(process.execPath, [path.join(__dirname, 'serve.js'), '--port', String(SERVE)], { stdio: 'ignore' });
  spawnSync(process.execPath, ['-e', 'setTimeout(() => {}, 800)']);
  const r = spawnSync(process.execPath, [path.join(KITS, 'ui-core', 'tools', 'ui-olcum.js'), '--gorunum', m, '--yol', yol, '--port', String(PORT), '--cikti', out].concat(extra), { stdio: 'inherit' });
  srv.kill();
  let rapor = null; try { rapor = JSON.parse(fs.readFileSync(path.join(out, 'rapor.json'), 'utf8')); } catch (e) {}
  // Tur 3 (bar v2, chief's review: the three temper faces on the phone bar too): on the portrait from 355 px this game's skin shows
  // the core's three option keys (with their words) instead of the core's one "next" key. The kit's measurement requires that key
  // on every portrait size; at 360x640, 375x667 and 390x844 exactly those two "missing" lines are replaced by this skin's rule.
  // Everything else the kit measures there (size >= 44 px of each face key, text in its box, overlap, 9 px) still counts; the
  // three faces' presence with their words is checked by tools/bar-v2.js (qa/bar-v2/olcum.json, "opts").
  const YERINE = { boyut: ['360x640', '375x667', '390x844'], hata: ['missing: bar-secim-next', 'missing: bar-secim-next-value'] };
  if (rapor && rapor.sonuc) {
    fs.copyFileSync(path.join(out, 'rapor.json'), path.join(out, 'rapor-kit.json'));
    let hatali = 0, cikan = 0;
    for (const [sz, st] of Object.entries(rapor.sonuc)) for (const v of Object.values(st)) {
      if (YERINE.boyut.includes(sz)) { const n = v.err.length; v.err = v.err.filter(e => !YERINE.hata.includes(e)); cikan += n - v.err.length; }
      if (v.err.length) hatali++;
    }
    rapor.kitHatali = rapor.hatali; rapor.hatali = hatali; rapor.yerine = Object.assign({ cikan, neden: 'porselen skin: three temper faces (bar-secim-opt) on the portrait bar from 355 px' }, YERINE);
    fs.writeFileSync(path.join(out, 'rapor.json'), JSON.stringify(rapor, null, 1));
    fs.appendFileSync(path.join(out, 'ozet.txt'), '\nporselen (tools/ui-olcum.js): ' + cikan + ' "missing: bar-secim-next(-value)" lines at ' + YERINE.boyut.join(' ') +
      ' replaced (the skin shows the three face keys there); kit count ' + rapor.kitHatali + ' failed, after the replacement ' + hatali + ' failed\n');
  }
  const tam = !A.boyut, gecti = (r.status === 0 || r.status === 1) && !!rapor && rapor.hatali === 0;   // 1 = the kit counted failures (maybe only the replaced ones); 2 = it crashed
  yaz(path.join(out, 'olcum.json'), { marka: m, tarih: new Date().toISOString(), sure: Math.round((Date.now() - bas) / 1000), tam, boyutlar: A.boyut ? String(A.boyut).split(',') : BOYUTLAR,
    gecti, kontrol: rapor ? rapor.kontrol : 0, hatali: rapor ? rapor.hatali : null, surumSha: sha(surum), gorunum: 'game/gorunum', gorunumSha: sha(path.join(GAME, 'gorunum', 'skin.css')) + ':' + sha(path.join(GAME, 'gorunum', 'skin.js')), kod: r.status });
  console.log('ui-olcum: ' + m + ' ' + (gecti ? 'PASS' : 'FAIL') + '  ' + (rapor ? rapor.kontrol + ' checks, ' + rapor.hatali + ' failed' : 'no report') + '  ' + path.join(out, 'ozet.txt'));
  if (!gecti) kotu++;
}
process.exit(kotu ? 1 : 0);
