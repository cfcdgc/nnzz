#!/usr/bin/env node
/* Missing sound name check (no browser): every name the game can ask the sound engine for must be in a pack manifest
   (game/assets/ses/manifest.json = the game's pack, game/ui/ses/manifest.json = the brand's interface pack).
     node tools/ses-adlar.js [--json]
   Sources of names (copied from BunsGame/oyun11 tools/ses-adlar.js, adapted to Alligator Distillery):
     1. every "sfx" event and every "fx ses" hook of the clips (game/assets/semboller/*.json, game/assets/maskot.json)
     2. every literal name the stage and oyun.js pass to cal / Ses.dongu / Ses.dur / Ses.muzik, plus the names the stage builds
        from a prefix (scatter_land_*, win_low_*, tag_up_*, sig_*, bigwin_*)
     3. every engine event (math/OLAYLAR.md) has its handler in SahneOyun.OLAY and its sound list (OLAY_SES below)
     4. every name the board core (game/sahne/tahta.js) sends, through SahneOyun.sesCevir (a null is a deliberate silence)
     5. the shell's names (Kabuk.SESLER) after oyun.js's mapping
   Also: a frequent event (p 1 or 2, not a loop) needs at least 3 takes. Exit code 1 when anything is missing.        */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), GAME = path.join(ROOT, 'game');
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const oyunPaket = J(path.join(GAME, 'assets', 'ses', 'manifest.json')), uiPaket = J(path.join(GAME, 'ui', 'ses', 'manifest.json'));
const VAR = new Set(Object.keys(oyunPaket.events).concat(Object.keys(uiPaket.events)));
const MUZIK = new Set(Object.keys(oyunPaket.music || {}).concat(['gizli']));
const eksik = [], uyari = [], kaynak = {};
const iste = (ad, nereden, muzik) => { (kaynak[ad] = kaynak[ad] || new Set()).add(nereden); if (!(muzik ? MUZIK : VAR).has(ad)) eksik.push((muzik ? 'music ' : '') + ad + '  <- ' + nereden); };

// 1: animation definitions
const SD = path.join(GAME, 'assets', 'semboller');
const tanimlar = fs.readdirSync(SD).filter(f => f.endsWith('.json')).map(f => path.join(SD, f)).concat([path.join(GAME, 'assets', 'maskot.json')]);
const FX_SES = { win_low: ['win_low_1', 'win_low_2', 'win_low_3'], scatter_land: ['scatter_land_1', 'scatter_land_2', 'scatter_land_3'] };
for (const f of tanimlar) {
  const d = J(f), rel = path.relative(ROOT, f);
  for (const [klip, c] of Object.entries(d.clips || {})) for (const e of c.events || []) {
    if (e[1] === 'sfx') iste(e[2], rel + ' ' + klip);
    if (e[1] === 'fx' && e[2] === 'ses' && e[3] && e[3].ad) for (const ad of FX_SES[e[3].ad] || [e[3].ad]) iste(ad, rel + ' ' + klip + ' (fx ses)');
  }
}
// 2: literal names in the stage and the game object
const sahne = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8'), oyun = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8');
for (const [src, ad] of [[sahne, 'sahne-oyun.js'], [oyun, 'oyun.js']]) {
  for (const m of src.matchAll(/\b(?:cal|Ses\.cal|Ses\.dongu|Ses\.sayim|Ses\.dur|Ses\.ortam|root\.Ses\.dongu|root\.Ses\.sayim|root\.Ses\.dur|root\.Ses\.ortam)\(\s*'([a-z0-9_]+)'/g)) if (!m[1].endsWith('_') && !(m[1] === 'anticipation' && m[0].includes('dur('))) iste(m[1], ad);   // Ses.dur('anticipation') only stops the board core's tension loop (rule 28)
  for (const m of src.matchAll(/\b(?:Ses\.muzik|root\.Ses\.muzik)\(\s*'([a-z0-9_]+)'/g)) iste(m[1], ad + ' (music)', true);
}
for (const m of ['base', 'bonus', 'gizli']) iste(m, 'sahne-oyun.js bonusGecis (music)', true);
const TUREV = { 'scatter_land_': ['1', '2', '3'], 'sig_': ['boil', 'bayou', 'hundred', 'mystery'], 'bigwin_': ['1', '2', '3', 'max'], 'win_low_': ['1', '2', '3'] };
for (const [on, sonlar] of Object.entries(TUREV)) if (sahne.includes("'" + on) || oyun.includes("'" + on)) for (const s of sonlar) iste(on + s, 'built from ' + on + '*');
// 3: engine events -> handlers and their sounds
const OLAY_SES = {
  mystery: ['sig_mystery', 'mystery_open'], jug: ['jug_open', 'lid_lift', 'gauge_tick'],
  reveal: ['spin_start', 'col_stop', 'land_high', 'scatter_land_1', 'antic_loop', 'antic_miss', 'gator_hmm'],
  win: ['cluster_mark', 'pop', 'mult_hit'], heat: ['heat_tick'], tumble: ['tumble_fall'], boil: ['valve_turn', 'gauge_tick', 'press_lo', 'press_mid', 'press_hi', 'lid_lift'],
  spinEnd: ['heat_cool'], fsTrigger: ['bonus_trigger', 'bonus_wipe', 'sig_boil', 'sig_bayou', 'sig_hundred'], fsSpin: [], retrigger: ['retrigger'],
  topUp: ['topup'], wincap: ['bigwin_max'], fsEnd: ['total_screen', 'bonus_exit'], finalWin: ['bigwin_1', 'bigwin_2', 'bigwin_3'],
};
const E = require(path.join(ROOT, 'engine.js')), turler = new Set();
for (const m of Object.keys(E.MODES)) for (const L of E.katmanlar(m)) for (let i = 1; i <= 60; i++) for (const e of E.playRound(m, L.taban + i).events) turler.add(e.type);
const olayBlok = sahne.slice(sahne.indexOf('const OLAY = {'), sahne.indexOf('// the still cools: the lid comes down'));
const isleyici = new Set([...olayBlok.matchAll(/^ {4}(?:async )?(\w+)\(e/gm)].map(m => m[1]));
for (const t of turler) { if (!isleyici.has(t)) eksik.push('handler for engine event "' + t + '" (SahneOyun.OLAY)'); for (const ad of OLAY_SES[t] || []) iste(ad, 'engine event ' + t); if (!(t in OLAY_SES)) eksik.push('sound list for engine event "' + t + '" (tools/ses-adlar.js OLAY_SES)'); }
// 4: the board core's names through the stage's mapping (the stage file loaded with a stub root: sesCevir needs no Pixi)
const kok = { Sahne: {}, location: { search: '' }, AlligatorDistilleryEngine: E }; new Function('window', 'globalThis', sahne)(kok, kok);
const tahtaSrc = fs.readFileSync(path.join(GAME, 'sahne', 'tahta.js'), 'utf8');
for (const ad of new Set([...tahtaSrc.matchAll(/S\.sfx\('([a-z_]+)'/g)].map(m => m[1]))) { const c = kok.SahneOyun.sesCevir(ad, { reel: 0 }); if (c) iste(c[0], 'tahta.js ' + ad); }
// 5: the shell's names after the mapping in oyun.js
const kabuk = fs.readFileSync(path.join(GAME, 'ui', 'kabuk.js'), 'utf8'), ADLAR = Function('return ' + (kabuk.match(/ADLAR: (\{[\s\S]*?\}),\r?\n/) || [])[1])();
const YEDEK = Function('return ' + ((kabuk.match(/YEDEK: (\{[^}]*\})/) || [])[1] || '{}'))();
const ozel = { sayim: 'bigwin_1', kademe: 'bigwin_2', bonusKart: 'sig_boil' };
for (const m of (kabuk.match(/const SESLER = \[([^\]]*)\]/) || [])[1].match(/'(\w+)'/g).map(s => s.slice(1, -1))) {
  const bizim = (oyun.match(new RegExp("\\b" + m + ": '([A-Za-z0-9_]+)'")) || [])[1];
  let ad = bizim ? (bizim.startsWith('__') ? ozel[m] : bizim) : ADLAR[m];
  if (!bizim && !VAR.has(ad) && YEDEK[m]) ad = ADLAR[YEDEK[m]];          // the shell falls back to its own name (kabuk.js YEDEK)
  iste(ad, 'shell ' + m);
}
// takes of frequent events
for (const [ad, ev] of Object.entries(oyunPaket.events)) if ((ev.p || 3) <= 2 && !ev.loop && !ev.alias && (ev.files || []).length < 3) (ev.p === 1 ? eksik : uyari).push(ad + ': ' + (ev.files || []).length + ' take(s) for a ' + (ev.p === 1 ? 'every-spin' : 'frequent') + ' event');
const kullanilmayan = Object.keys(oyunPaket.events).filter(a => !kaynak[a]);
const sonuc = { gecti: eksik.length === 0, istenen: Object.keys(kaynak).length, eksik, uyari, kullanilmayan, olaylar: [...turler].sort() };
if (process.argv.includes('--json')) console.log(JSON.stringify(sonuc, null, 1));
else {
  console.log('sound names asked for: ' + sonuc.istenen + ', missing: ' + eksik.length + ', warnings: ' + uyari.length + ', engine events: ' + sonuc.olaylar.join(' '));
  for (const m of eksik) console.log('MISSING ' + m);
  for (const m of uyari) console.log('warn    ' + m);
  if (kullanilmayan.length) console.log('in the pack but never asked for: ' + kullanilmayan.join(' '));
}
process.exit(eksik.length ? 1 : 0);
