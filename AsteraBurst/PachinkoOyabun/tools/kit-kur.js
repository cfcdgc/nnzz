#!/usr/bin/env node
/* Installs (or refreshes) every shared part of this game from studio-kit/kits, byte for byte:
     node tools/kit-kur.js [aw|buns] [--ikinci buns|yok] [--kuru]
   game/ui/      UI core + the brand skin + the brand's interface sound pack      (kits/tools/kit-kur.js <brand> --tam)
                 The UI sounds live ONCE, in game/ui/ses/ (engine and skin both read it); game/ui/gorunum/ holds no sound file.
   game/sahne/   stage core, game/ses/ses.js, game/rgs/                           (same call)
   The brand is the first argument, else "marka" in tools/ayar.json (the argument is written back to ayar.json).
   The TEMPLATE also keeps a second brand in game/ui-<brand>/ ("ikinciMarka" in ayar.json) to show that both kits fit
   (?marka=buns picks it). A real game has ONE brand: delete "ikinciMarka" from ayar.json (or pass --ikinci yok) and the
   second folder is removed. Never edit the copies: fix the kit, then run this again.                                  */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, GAME, KITS, AYAR, args } = require('./ortak.js');
const A = args(), marka = A._[0] || AYAR.marka, ikinci = A.ikinci === 'yok' ? null : (A.ikinci || (A._[0] && A._[0] !== AYAR.marka ? null : AYAR.ikinciMarka)) || null;
if (!['aw', 'buns', 'burst'].includes(marka)) { console.error('kit-kur: brand must be aw, buns or burst'); process.exit(2); }
if (ikinci && (ikinci === marka || !['aw', 'buns'].includes(ikinci))) { console.error('kit-kur: the second brand must be the other one of aw / buns'); process.exit(2); }
const kur = extra => { const r = spawnSync(process.execPath, [path.join(KITS, 'tools', 'kit-kur.js')].concat(extra, A.kuru ? ['--kuru'] : []), { stdio: 'inherit' }); if (r.status) process.exit(r.status); };
kur([marka, ROOT, '--tam']);
// second brands: only the one asked for stays
for (const d of fs.readdirSync(GAME)) if (/^ui-[a-z0-9]+$/.test(d) && d !== 'ui-' + ikinci && !A.kuru) { fs.rmSync(path.join(GAME, d), { recursive: true, force: true }); console.log('kit-kur: removed game/' + d); }
if (ikinci) kur([ikinci, ROOT, '--hedef', 'ui-' + ikinci]);
// one place for the UI sounds: a sound file under a skin folder (an old kit's ses/ mirror) would be a second copy in the package
if (!A.kuru) for (const d of fs.readdirSync(GAME)) if (/^ui(-[a-z0-9]+)?$/.test(d)) {
  const ikiz = path.join(GAME, d, 'gorunum', 'ses');
  if (fs.existsSync(ikiz)) { console.error('kit-kur: game/' + d + '/gorunum/ses/ exists: the UI sounds must come from game/' + d + '/ses/ only (fix the kit)'); process.exit(1); }
}
if (!A.kuru && (AYAR.marka !== marka || (AYAR.ikinciMarka || null) !== ikinci)) {
  const yeni = Object.assign({}, AYAR, { marka }); if (ikinci) yeni.ikinciMarka = ikinci; else delete yeni.ikinciMarka;
  fs.writeFileSync(path.join(__dirname, 'ayar.json'), JSON.stringify(yeni, null, 2) + '\n'); console.log('kit-kur: tools/ayar.json -> marka ' + marka + (ikinci ? ', ikinciMarka ' + ikinci : ''));
}
