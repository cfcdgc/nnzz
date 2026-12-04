#!/usr/bin/env node
/* ses-cakisma-kos.js: runs studio-kit/orkestra/araclar/ses-cakisma.js (rule 19/28) on Seance Scrawl's scenarios. The tool's --oyun
   mode assumes a slot's 'base' and 'mystery' modes, so this game uses its --url mode: one mock RGS here (port P+5), the round forced
   per scenario, the page opened by the tool (sound not muted) and the scenario played by --js.
     node tools/ses-cakisma-kos.js [senaryo ...]      -> qa/ses/cakisma-<senaryo>.json + qa/ses/cakisma.txt
   Scenarios: taban (a plain granny round), turbo (three rounds in a row at super turbo), slam (a long round, stop tapped at once),
   seal (the SEAL flip), gece (a bought Midnight Sitting), gece-slam (the same, stop tapped during the sitting). */
'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { QA, AYAR, args, tmpOn, tmpOff, mockBaslat, paket } = require('./ortak.js');
const A = args(), OR = (paket() || {}).ornekler || {};
const ARAC = path.join(__dirname, '..', '..', '..', 'studio-kit', 'orkestra', 'araclar', 'ses-cakisma.js');
const DEVAM = `setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 600);`;
const BOS = `await Kabuk.son.test.bosta(120000).catch(() => {});`;
const AL = `Kabuk.son.eylem('buy'); await w(400); { const b = document.querySelector('[data-ui="buy-item"][data-id="midnight"] [data-ui="buy-item-action"]'); b && b.click(); } await w(300); { const b = document.querySelector('[data-ui="confirm-ok"]'); b && b.click(); } await w(300);`;
// the tool waits a fixed 3 s after opening the page; on a loaded machine the game may not be in play yet: wait for it first
const HAZIR = `for (let i = 0; i < 300 && !(window.Kabuk && Kabuk.son && Kabuk.son.durum().faz === 'oyun' && !Kabuk.son.ui.isOpen()); i++) await w(100); await w(400);`;
const kod = govde => `(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); ${HAZIR} ${DEVAM} ${govde} return 1; })()`;
const SEN = {
  taban: { force: { granny: OR.granny.twoDigit }, js: kod(`Kabuk.son.spin(); ${BOS}`) },
  turbo: { force: { granny: OR.granny.yes }, js: kod(`Kabuk.son.eylem('turbo'); Kabuk.son.eylem('turbo'); for (let i = 0; i < 3; i++) { Kabuk.son.spin(); ${BOS} await w(150); }`) },
  slam: { force: { granny: OR.granny.x100 }, js: kod(`Kabuk.son.spin(); await w(500); Kabuk.son.dur(); ${BOS}`) },
  seal: { force: { granny: OR.granny.seal }, js: kod(`Kabuk.son.spin(); ${BOS}`) },
  gece: { force: { midnight: OR.midnight.x1000 }, js: kod(`${AL} ${BOS}`) },
  'gece-slam': { force: { midnight: OR.midnight.x100 }, js: kod(`${AL} await w(2500); Kabuk.son.dur(); await w(900); Kabuk.son.dur(); ${BOS}`) },
};
const sec = A._.length ? A._ : Object.keys(SEN);
(async () => {
  tmpOn();
  const mock = await mockBaslat({ port: +(A.port || AYAR.port + 5) });
  const ozet = []; let kotu = 0;
  try {
    for (const s of sec) {
      const S = SEN[s]; if (!S) { console.error('unknown scenario ' + s); continue; }
      mock.sifirla(true); mock.ayar({ force: S.force, balance: 100000 * 1e6 });
      const url = mock.url({ giris: 0 }), cikti = path.join(QA, 'ses', 'cakisma-' + s + '.json'); fs.rmSync(cikti, { force: true });   // a failed run must not leave the old result
      const r = await new Promise(res => { let out = ''; const c = spawn(process.execPath, [ARAC, '--url', url, '--js', S.js, '--cikti', cikti], { windowsHide: true });
        c.stdout.on('data', b => { out += b; }); c.stderr.on('data', b => { out += b; }); c.on('close', code => res({ code, out })); });
      let j = null; try { j = JSON.parse(fs.readFileSync(cikti, 'utf8')); } catch (e) {}
      const u = j && j.senaryolar && j.senaryolar.url;
      const satir = s.padEnd(10) + (u ? 'en çok aynı anda ' + u.tepeAyniAnda + ', süre ' + u.sureMs + ' ms, ' + (u.ihlal.length ? 'İHLAL: ' + u.ihlal.join(' | ') : 'ihlal yok') + (u.hatalar && u.hatalar.length ? ' | sayfa hatası: ' + u.hatalar[0] : '') : 'ÇALIŞMADI (çıkış ' + r.code + '): ' + r.out.split('\n').filter(Boolean).slice(-2).join(' / '));
      if (!u || u.ihlal.length || r.code) kotu++;
      console.log(satir); ozet.push(satir);
    }
  } finally { await mock.kapat(); tmpOff(); }
  fs.mkdirSync(path.join(QA, 'ses'), { recursive: true });
  fs.writeFileSync(path.join(QA, 'ses', 'cakisma.txt'), '# ses-cakisma.js (--url), ' + new Date().toISOString() + '\n' + ozet.join('\n') + '\n');
  process.exit(kotu ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
