#!/usr/bin/env node
/* Missing-name check of the sound wiring (no browser):   node tools/ses-adlar.js [--json qa/ses-adlar.json]
   Every name that can reach the sound engine must exist in a manifest the game loads (game/assets/ses = the game's pack,
   game/ui/ses = the BunsGame interface pack from the kit); a missing name is silence in the game, so it is an ERROR here.
   Names come from:
     1. every "sfx" event of every animation definition in game/anim (symbols, mascot puppets, scene puppets)
     2. SahneOyun.SESLER: the names the stage plays itself (game/sahne-oyun.js; loaded with the engine, no browser)
     3. the board's own names (kits/sahne/tahta.js) that the stage's filter passes on
     4. the shell's sound names (Kabuk.ses.ADLAR + the game's mapping in game/oyun.js) after mapping
   And: every event type the engine writes (engine.js "type: '...'") has a handler in SahneOyun.OLAY.
   Exit 1 on any missing name or handler.                                                                               */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { ROOT, GAME, args, yaz } = require('./ortak.js');
const A = args();
const oku = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const pack = f => { const m = oku(f); return { events: new Set(Object.keys(m.events || {})), music: new Set(Object.keys(m.music || {})) }; };
const OYUN = pack(path.join(GAME, 'assets', 'ses', 'manifest.json')), UI = pack(path.join(GAME, 'ui', 'ses', 'manifest.json'));
const vardir = ad => {
  if (ad.startsWith('music:')) { const t = ad.slice(6) === 'gizli' ? 'hidden' : ad.slice(6); return OYUN.music.has(t) || UI.music.has(t); }
  return OYUN.events.has(ad) || UI.events.has(ad);
};
const kaynak = new Map(); const ekle = (ad, nereden) => { if (!kaynak.has(ad)) kaynak.set(ad, new Set()); kaynak.get(ad).add(nereden); };

// 1. animation definitions
const animDir = path.join(GAME, 'anim'), defs = [];
(function gez(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) gez(p); else if (/\.json$/.test(f) && !/klip-denetim/.test(f)) defs.push(p); } })(animDir);
let klipSes = 0;
for (const f of defs) { const d = oku(f); for (const [cn, c] of Object.entries(d.clips || {})) for (const ev of c.events || []) if (ev[1] === 'sfx') { klipSes++; ekle(ev[2], 'anim/' + path.relative(animDir, f).replace(/\\/g, '/') + '#' + cn); } }

// 2. the stage's own list (and its event handlers), loaded in a sandbox with the engine
const E = require(path.join(ROOT, 'engine.js'));
const ctx = { EyeOweEngine: E, location: { search: '' }, console, URLSearchParams }; ctx.window = ctx; ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8'), ctx, { filename: 'sahne-oyun.js' });
const SO = ctx.SahneOyun; for (const ad of SO.SESLER) ekle(ad, 'sahne-oyun.js SESLER');
// literal names in the stage source must be in SESLER too (catches a name added in code but not listed)
const src = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8'), literal = new Set();
for (const m of src.matchAll(/\b(?:ses|S\.sfx)\(\s*'([a-z0-9_]+)'\s*[,)]/g)) literal.add(m[1]);
for (const m of src.matchAll(/ses\(\s*'([a-z_]+)' \+/g)) literal.add(m[1] + '*');
const listedeYok = [...literal].filter(ad => !ad.endsWith('*') && !SO.SESLER.includes(ad));
const onekler = [...literal].filter(ad => ad.endsWith('*')).map(a => a.slice(0, -1));
const onekYok = onekler.filter(o => !SO.SESLER.some(ad => ad.startsWith(o)));

// 3. the board's names the filter passes on (drop_*, pop, transform and the generic win are swallowed by the stage)
for (const ad of ['spin_start', 'reel_stop', 'anticipation', 'anticipation_end']) ekle(ad, 'kits/sahne/tahta.js');

// 4. the shell: Kabuk.ses.ADLAR defaults overridden by the game's mapping in oyun.js
const kabuk = fs.readFileSync(path.join(GAME, 'ui', 'kabuk.js'), 'utf8'), adlarSrc = (kabuk.match(/ADLAR:\s*(\{[^}]*\})/) || [])[1];
const ADLAR = adlarSrc ? vm.runInNewContext('(' + adlarSrc + ')') : {};
const oyunSrc = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8'), harita = (oyunSrc.match(/\}, (\{ sayim:[^}]*\})\);/) || [])[1];
Object.assign(ADLAR, harita ? vm.runInNewContext('(' + harita + ')') : {});
const kabukAd = { bigwin_kademe: ['bigwin_2', 'bigwin_3'] };
for (const [k, v] of Object.entries(ADLAR)) for (const ad of kabukAd[v] || [v]) ekle(ad, 'kabuk ' + k);
for (const ad of ['music:base', 'music:bonus', 'music:gizli', 'amb_shop', 'amb_rain']) ekle(ad, 'oyun.js / sahne-oyun.js muzik/ortam');

// engine events -> handlers
const tipler = new Set(); for (const m of fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8').matchAll(/type:\s*'([a-zA-Z]+)'/g)) tipler.add(m[1]);
const isleyiciYok = [...tipler].filter(t => !SO.OLAY[t]);

const eksik = [...kaynak.keys()].filter(ad => !vardir(ad)).map(ad => ({ ad, nereden: [...kaynak.get(ad)].slice(0, 4) }));
const sonuc = { tarih: new Date().toISOString(), ad: kaynak.size, klipSesOlayi: klipSes, tanim: defs.length, eksik, listedeYok, onekYok, motorOlaylari: [...tipler], isleyiciYok,
  kullanilmayanOlay: [...OYUN.events].filter(ad => !kaynak.has(ad)) };
yaz(path.join(ROOT, A.json || 'qa/ses-adlar.json'), sonuc);
console.log(`ses-adlar: ${kaynak.size} names (${klipSes} clip sfx events in ${defs.length} definitions), missing ${eksik.length}; not listed in SESLER ${listedeYok.length}; engine events ${tipler.size}, without handler ${isleyiciYok.length}`);
for (const e of eksik) console.log('  MISSING ' + e.ad + '  <- ' + e.nereden.join(', '));
for (const e of listedeYok) console.log('  NOT IN SESLER ' + e);
for (const e of onekYok) console.log('  NO NAME FOR PREFIX ' + e);
for (const t of isleyiciYok) console.log('  NO HANDLER ' + t);
if (sonuc.kullanilmayanOlay.length) console.log('  (pack events nobody calls: ' + sonuc.kullanilmayanOlay.join(', ') + ')');
process.exit(eksik.length || listedeYok.length || onekYok.length || isleyiciYok.length ? 1 : 0);
