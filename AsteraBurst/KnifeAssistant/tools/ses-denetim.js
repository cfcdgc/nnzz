#!/usr/bin/env node
/* Bridge to the sound gate (kits/ses/araclar/ses-denetim.py): measures the game's own pack (game/assets/ses) and the brand's
   interface pack the game ships (game/ui/ses).   node tools/ses-denetim.js [--sayfa-yok]
   "Nobody ships a sound unmeasured": red = no package (tools/package-release.py reads qa/ses/<pack>/ses-denetim.json).
   A pack that has no recording at all (the template's placeholder: every event is an alias of an interface sound) is not
   measured; it is reported as "placeholder" and the release gate refuses it (a real game produces its own pack with kits/ses).
   Runs at low priority (machine rule). Output: qa/ses/oyun/, qa/ses/ui/ (+ qa/ses/ozet.json). Exit 1 when a pack is red. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const { GAME, QA, KITS, args, yaz } = require('./ortak.js');
const A = args(), py = process.platform === 'win32' ? 'python' : 'python3';
const PAKETLER = { oyun: path.join(GAME, 'assets', 'ses'), ui: path.join(GAME, 'ui', 'ses') };
const ozet = { tarih: new Date().toISOString(), paketler: {} };
let kirmizi = 0;
(async () => {
for (const [ad, dir] of Object.entries(PAKETLER)) {
  const mf = path.join(dir, 'manifest.json');
  if (!fs.existsSync(mf)) { ozet.paketler[ad] = { durum: 'yok' }; console.log('ses-denetim: ' + ad + ': no pack (' + path.relative(GAME, dir) + ')'); continue; }
  const m = JSON.parse(fs.readFileSync(mf, 'utf8')), dosya = Object.values(m.events || {}).reduce((n, e) => n + ((e && e.files) || []).length, 0);
  if (!dosya) { ozet.paketler[ad] = { durum: 'yer-tutucu', olay: Object.keys(m.events || {}).length }; console.log('ses-denetim: ' + ad + ': placeholder pack (no recordings, ' + Object.keys(m.events || {}).length + ' aliased events): not measured, the release gate refuses it'); continue; }
  const out = path.join(QA, 'ses', ad);
  const args_ = [path.join(KITS, 'ses', 'araclar', 'ses-denetim.py'), dir, '--cikti', out].concat(A['sayfa-yok'] ? ['--sayfa-yok'] : []);
  console.log('ses-denetim: ' + ad + ': ' + dosya + ' files ...');
  const r = await new Promise(res => { const c = spawn(py, args_, { stdio: 'inherit', windowsHide: true, env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }) }); try { os.setPriority(c.pid, 10); } catch (e) {} c.on('close', status => res({ status })); c.on('error', () => res({ status: 2 })); });
  let j = null; try { j = JSON.parse(fs.readFileSync(path.join(out, 'ses-denetim.json'), 'utf8')); } catch (e) {}
  const renk = j && j.verdict ? j.verdict : (r.status === 0 ? 'yesil' : 'kirmizi');
  ozet.paketler[ad] = { durum: renk, dosya, kod: r.status, rapor: path.relative(path.join(QA, '..'), path.join(out, 'ses-denetim.md')).replace(/\\/g, '/') };
  if (r.status !== 0) kirmizi++;
}
yaz(path.join(QA, 'ses', 'ozet.json'), ozet);
console.log(JSON.stringify(ozet.paketler));
process.exit(kirmizi ? 1 : 0);
})();
