// prints the phase metrics of one clip:  node tools/anim_evre.js game/anim/semboller/X2.json win
const path = require('path'), fs = require('fs'), K = path.join(__dirname, '..', '..', '..', '..', 'studio-kit', 'kits', 'sahne');
require(path.join(K, 'saat.js')); const S = require(path.join(K, 'kukla.js'));
const def = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), d = def.states ? def : S.Sembol.tanimla(def.name, def);
for (const c of (process.argv[3] || 'win').split(',')) { const m = S.Denetim.olc(d, c); if (!m) { console.log(c, 'missing'); continue; }
  console.log(c, JSON.stringify(m.evre), 'peakSpeed', m.hizTepe, '@', m.hizTepeT, 'jump', m.atlama, '@', m.atlamaT, 'end', m.sonPoz, 'drift', m.yanKacis, 'box', m.kutuKacis, JSON.stringify(m.tasma), m.ihlal, m.uyari, m.uyarilar); }
