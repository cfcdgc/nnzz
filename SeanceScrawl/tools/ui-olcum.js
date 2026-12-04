#!/usr/bin/env node
/* Bridge to the kit's UI measurement (kits/ui-core/tools/ui-olcum.js): the game's brand skin, every state, the ten window
   sizes Engine Support checks.   node tools/ui-olcum.js [aw|buns ...] [--boyut 305x560,1280x720] [--port 8683]
   With no brand: the game's brand (tools/ayar.json "marka") and, in the template, the second brand too.
   game/ui/ is a byte copy of the kit (tools/checks.js "kurulum" proves it), so the kit's demo page measures exactly what ships;
   the result records which copy it measured (game/ui/SURUM.json hash). tools/package-release.py refuses a package when the
   game's brand has no green measurement newer than game/ui/.
   Output: qa/ui-olcum/<brand>/rapor.json + ozet.txt (+ olcum.json: the bridge's own record). Exit 1 when anything failed. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawnSync } = require('child_process');
const { GAME, QA, KITS, AYAR, args, BOYUTLAR, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 3);
const markalar = A._.length ? A._ : [AYAR.marka].concat(AYAR.ikinciMarka ? [AYAR.ikinciMarka] : []);
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
let kotu = 0;
for (const m of markalar) {
  if (!['aw', 'buns', 'burst-aw', 'burst-ab'].includes(m)) { console.error('ui-olcum: brand must be aw, buns, burst-aw or burst-ab'); process.exit(2); }
  const uiDir = path.join(GAME, m === AYAR.marka ? 'ui' : 'ui-' + m), surum = path.join(uiDir, 'SURUM.json');
  if (!fs.existsSync(surum)) { console.error('ui-olcum: ' + path.relative(GAME, uiDir) + ' is not installed (node tools/kit-kur.js)'); kotu++; continue; }
  const out = path.join(QA, 'ui-olcum', m), bas = Date.now();
  const extra = A.boyut ? ['--boyut', String(A.boyut)] : [];
  console.log('ui-olcum: ' + m + ' (' + (A.boyut || BOYUTLAR.length + ' sizes') + ') ...');
  // the Burst pill bar (burst-aw / burst-ab) is measured by the kit's own pill measurement (kits/burst-ornek/hap/olcum.js: the
  // ui-core checks read from ui-core's tool + the pill's numbers, 13 sizes); the slot skins by ui-core's ui-olcum.js
  const hap = /^burst-/.test(m);
  const r = hap ? spawnSync(process.execPath, [path.join(KITS, 'burst-ornek', 'hap', 'olcum.js'), '--marka', m.slice(6), '--port', String(PORT), '--cikti', out].concat(extra), { stdio: 'inherit' })
    : spawnSync(process.execPath, [path.join(KITS, 'ui-core', 'tools', 'ui-olcum.js'), '--gorunum', m, '--port', String(PORT), '--cikti', out].concat(extra), { stdio: 'inherit' });
  let rapor = null; try { rapor = JSON.parse(fs.readFileSync(path.join(out, 'rapor.json'), 'utf8')); } catch (e) {}
  const tam = !A.boyut, gecti = r.status === 0 && !!rapor && rapor.hatali === 0;
  yaz(path.join(out, 'olcum.json'), { marka: m, tarih: new Date().toISOString(), sure: Math.round((Date.now() - bas) / 1000), tam, boyutlar: A.boyut ? String(A.boyut).split(',') : BOYUTLAR,
    gecti, kontrol: rapor ? rapor.kontrol : 0, hatali: rapor ? rapor.hatali : null, surumSha: sha(surum), kod: r.status });
  console.log('ui-olcum: ' + m + ' ' + (gecti ? 'PASS' : 'FAIL') + '  ' + (rapor ? rapor.kontrol + ' checks, ' + rapor.hatali + ' failed' : 'no report') + '  ' + path.join(out, 'ozet.txt'));
  if (!gecti) kotu++;
}
process.exit(kotu ? 1 : 0);
