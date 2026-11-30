#!/usr/bin/env node
/* Missing sound names = an error. Checks, without a browser, that every sound name the game can ask for exists in the two
   manifests the engine loads (game/ui/ses/manifest.json = the AsteraWorks interface pack, game/assets/ses/manifest.json =
   the game's pack; aliases and music layers count):
     1. every "sfx" event of every clip definition in game/anim (symbols, hut faces, lanterns, mortar, rider)
     2. every name the stage's handlers play per engine event (SahneOyun.OLAY_SES in game/sahne-oyun.js)
     3. every engine event type that occurs in the example rounds of every mode (math/ornek-turlar.json) has an entry there
     4. every name passed as a literal to sesCal(...) in game/sahne-oyun.js
     5. frequent events (p <= 2, not a loop) have at least 3 takes
       node tools/ses-adlari.js            -> qa/ses/adlar.txt, exit code 1 when a name is missing
   tools/checks.js "kurulum" runs this; "ses" compares the names the stage played during the run with the manifests. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), GAME = path.join(ROOT, 'game');
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));

function adlar() {
  const set = new Map();                                       // name -> { takes, loop, p }
  for (const f of [path.join(GAME, 'ui', 'ses', 'manifest.json'), path.join(GAME, 'assets', 'ses', 'manifest.json')]) {
    if (!fs.existsSync(f)) continue; const m = J(f);
    for (const [k, v] of Object.entries(m.events || {})) set.set(k, { takes: (v.files || []).length || (v.alias ? 3 : 0), loop: !!v.loop, p: v.p || 9, kaynak: path.relative(ROOT, f) });
    for (const k of Object.keys(m.music || {})) set.set('music:' + k, { takes: 1, loop: true, p: 9 });
  }
  if (set.has('music:hidden')) set.set('music:gizli', set.get('music:hidden'));
  return set;
}

function kontrol() {
  const var_ = adlar(), eksik = [], az = [], satir = [];
  // 1. clip sfx events
  const animDir = path.join(GAME, 'anim'), klipler = new Map();
  const tara = dir => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) { if (e.name !== 'tools' && e.name !== 'qa') tara(p); } else if (e.name.endsWith('.json') && !/denetim/.test(e.name)) {
    const d = J(p); for (const [klip, c] of Object.entries(d.clips || {})) for (const ev of (c.events || [])) if (ev[1] === 'sfx') { const k = ev[2]; if (!klipler.has(k)) klipler.set(k, []); klipler.get(k).push(path.relative(GAME, p).replace(/\\/g, '/') + ':' + klip); } } } };
  tara(animDir);
  for (const [ad, yer] of klipler) if (!var_.has(ad)) eksik.push(ad + '  (clip: ' + yer.slice(0, 3).join(', ') + ')');
  satir.push('clip sfx names: ' + klipler.size + ' (' + [...klipler.keys()].sort().join(' ') + ')');
  // 2. + 3. the stage's event -> sound table, and the engine's event types
  const src = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8');
  const m = src.match(/const OLAY_SES = (\{[\s\S]*?\n  \});/); if (!m) { eksik.push('OLAY_SES table not found in game/sahne-oyun.js'); return { eksik, az, satir }; }
  const OLAY_SES = Function('return ' + m[1])();
  for (const [olay, list] of Object.entries(OLAY_SES)) for (const ad of list) if (!var_.has(ad)) eksik.push(ad + '  (handler of engine event "' + olay + '")');
  const E = require(path.join(ROOT, 'engine.js')), ornek = J(path.join(ROOT, 'math', 'ornek-turlar.json')).modes, turler = new Set();
  for (const [mode, keys] of Object.entries(ornek)) for (const list of Object.values(keys)) for (const r of list.slice(0, 2)) for (const e of E.playRound(mode, r.id).events) turler.add(e.type);
  for (const t of turler) if (!OLAY_SES[t]) eksik.push('engine event "' + t + '" has no entry in OLAY_SES');
  satir.push('engine event types in the example rounds: ' + [...turler].sort().join(' '));
  // 4. literal names in the stage's code
  const kod = new Set(); for (const x of src.matchAll(/sesCal\('([a-z0-9_:]+)'[,)]/g)) kod.add(x[1]); for (const x of src.matchAll(/sesCal\(([a-z_.]+) === [^?]+\? '([a-z0-9_]+)' : '([a-z0-9_]+)'/g)) { kod.add(x[2]); kod.add(x[3]); }
  for (const x of src.matchAll(/'(run_win_five|run_win_four|run_win|mystery_blank|mystery_reveal|bigwin_mega|bigwin_epic|scatter_land_[0-9])'/g)) kod.add(x[1]);
  for (const ad of kod) if (!var_.has(ad)) eksik.push(ad + '  (game/sahne-oyun.js)');
  satir.push('names in the stage code: ' + kod.size);
  // 5. takes of frequent events
  const kullanilan = new Set([...klipler.keys(), ...Object.values(OLAY_SES).flat(), ...kod]);
  for (const ad of kullanilan) { const v = var_.get(ad); if (v && v.p <= 2 && !v.loop && v.takes < 3 && !ad.startsWith('music:')) az.push(ad + ' (' + v.takes + ' takes)'); }
  return { eksik, az, satir, kullanilan: [...kullanilan].sort(), manifest: var_.size };
}

if (require.main === module) {
  const r = kontrol();
  const txt = ['sound names  ' + new Date().toISOString(), ...r.satir, 'names used: ' + (r.kullanilan || []).length + ', names in the manifests: ' + r.manifest,
    'MISSING (' + r.eksik.length + '):', ...r.eksik.map(x => '  ' + x), 'warning: p <= 2 events with fewer than 3 takes (' + r.az.length + '; the engine never plays the same take twice in a row):', ...r.az.map(x => '  ' + x)].join('\n') + '\n';
  fs.mkdirSync(path.join(ROOT, 'qa', 'ses'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'qa', 'ses', 'adlar.txt'), txt);
  console.log(txt); process.exit(r.eksik.length ? 1 : 0);      // fewer than 3 takes is a warning (rare voice events), a missing name is an error
}
module.exports = { kontrol, adlar };
