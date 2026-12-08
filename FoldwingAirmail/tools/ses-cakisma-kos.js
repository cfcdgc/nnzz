#!/usr/bin/env node
/* Runs studio-kit/orkestra/araclar/ses-cakisma.js on Foldwing Airmail in every scenario the brief names (turbo, slam, the special
   round), one after the other through the machine's browser queue:
     normal   taban, spin, buyuk, bonus (Air Mail), ruzgar (a WIND round), spin-slam      turbo 0
     turbo    the same                                                                    turbo 2
     express  Express Post (the 90x special round) through the kit confirm card: plain, turbo 2, and slammed at once
   Round ids: tools/ses-senaryo.json (found with the engine). Output: qa/ses/cakisma-*.json and qa/ses/cakisma.txt (exit 1 on a violation). */
'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { ROOT, QA, AYAR, mockBaslat } = require('./ortak.js');
const ARAC = path.join(ROOT, '..', '..', 'studio-kit', 'orkestra', 'araclar', 'ses-cakisma.js');
const ID = JSON.parse(fs.readFileSync(path.join(__dirname, 'ses-senaryo.json'), 'utf8'));
const OUT = path.join(QA, 'ses'); fs.mkdirSync(OUT, { recursive: true });
const kos1 = a => new Promise(res => { let o = ''; const c = spawn(process.execPath, [ARAC].concat(a), { windowsHide: true });
  c.stdout.on('data', b => { o += b; }); c.stderr.on('data', b => { const s = String(b); if (!/waiting for a test slot/.test(s)) o += s; }); c.on('close', code => res({ code, o })); });
// the machine's browser queue gives up after 30 min: try again (another session may hold the browser for long)
const kos = async a => { let r; for (let i = 0; i < 6; i++) { r = await kos1(a); if (!/no free test slot/.test(r.o)) return r; } return r; };
const SEC = process.argv.slice(2);                       // optional: only these runs (normal turbo express express-turbo express-slam)
const ister = ad => !SEC.length || SEC.includes(ad);
(async () => {
  const log = [], ozet = (() => { try { return SEC.length ? JSON.parse(fs.readFileSync(path.join(OUT, 'cakisma-ozet.json'), 'utf8')) : {}; } catch (e) { return {}; } })();
  const SEN = 'taban,spin,buyuk,bonus,ruzgar,spin-slam';
  for (const [ad, T] of [['normal', 0], ['turbo', 2]]) {
    if (!ister(ad)) continue;
    const f = path.join(OUT, 'cakisma-' + ad + '.json');
    const r = await kos(['--oyun', ROOT, '--senaryo', SEN, '--turbo', String(T), '--port', String(AYAR.port + 6), '--cikti', f]);
    log.push('#### ' + ad + ' (exit ' + r.code + ')', r.o); ozet[ad] = r.code; console.log(ad + ': exit ' + r.code);
  }
  // The tool's --turbo calls Kabuk.son.turbo(n), which ui-core 0.4.0 does not have (only eylem('turbo')): its turbo run plays at normal
  // speed. 'turbo-url' plays the same rounds one after the other at super turbo through --url, the speed set with eylem('turbo').
  const m0 = ister('turbo-url') ? await mockBaslat({ port: AYAR.port + 8 }) : null;
  if (m0) try {
    m0.sifirla(true); m0.ayar({ balance: 100000 * 1000000 });
    const sira = ['taban', 'buyuk', 'bonus', 'ruzgar', 'spin', 'spin-slam'].map(k => [k, ID[k.replace(/-slam$/, '')]]);
    const js = `(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const K = Kabuk.son;
      for (let i = 0; i < 3 && K.durum().turbo !== 2; i++) { K.eylem('turbo'); await w(350); }
      setInterval(() => { const d = K.durum(); if (d.bekleyen) K.eylem('continue', { of: d.bekleyen }); }, 600);
      for (const [ad, id] of ${JSON.stringify(sira)}) {
        await fetch('/mock/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ force: { glider: id } }) });
        K.spin(); if (/slam/.test(ad)) { await w(120); K.dur(); }
        await w(300); await K.test.bosta(30000); await w(500);
      }
      return 1; })()`;
    const f = path.join(OUT, 'cakisma-turbo-url.json');
    const r = await kos(['--url', m0.url({ giris: 0 }), '--js', js, '--cikti', f]);
    log.push('#### turbo-url (exit ' + r.code + ')', r.o); ozet['turbo-url'] = r.code; console.log('turbo-url: exit ' + r.code);
  } finally { await m0.kapat(); }
  // Express Post: the special round is bought through the kit's confirm card
  const m = await mockBaslat({ port: AYAR.port + 7 });
  try {
    for (const [ad, T, slam] of [['express', 0, false], ['express-turbo', 2, false], ['express-slam', 0, true]]) {
      if (!ister(ad)) continue;
      m.sifirla(true); m.ayar({ force: { express: ID.express }, balance: 100000 * 1000000 });
      const url = m.url({ giris: 0 });
      // a player presses continue on the total card after a moment (as the tool's own --oyun scenarios do)
      const js = `(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const K = Kabuk.son;
        // the speed button pressed the way a player does (not three presses in the same instant: that is the test's own clicks)
        for (let i = 0; i < 3 && K.durum().turbo !== ${T}; i++) { K.eylem('turbo'); await w(350); }
        setInterval(() => { const d = K.durum(); if (d.bekleyen) K.eylem('continue', { of: d.bekleyen }); }, 600);
        K.ozellik('express'); await w(700); const b = document.querySelector('[data-ui="confirm-ok"]'); if (b) b.click();
        ${slam ? 'await w(450); K.dur();' : ''} await w(400); await K.test.bosta(60000); return 1; })()`;
      const f = path.join(OUT, 'cakisma-' + ad + '.json');
      const r = await kos(['--url', url, '--js', js, '--cikti', f]);
      log.push('#### ' + ad + ' (exit ' + r.code + ')', r.o); ozet[ad] = r.code; console.log(ad + ': exit ' + r.code);
    }
  } finally { await m.kapat(); }
  fs[SEC.length ? 'appendFileSync' : 'writeFileSync'](path.join(OUT, 'cakisma.txt'), log.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'cakisma-ozet.json'), JSON.stringify(ozet, null, 1) + '\n');
  console.log(JSON.stringify(ozet));
  process.exit(Object.values(ozet).some(c => c) ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
