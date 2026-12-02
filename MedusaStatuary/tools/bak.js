#!/usr/bin/env node
/* A quick look at the game during development (one headless browser through kits/tools/cdp.js, mock RGS on P+4):
     node tools/bak.js [--boyut 1280x720,720x1280] [--id <base id> | --mod <mode> --id <id>] [--adim ms,ms,...] [--js "expr"] [--out qa/bak]
   Opens the game on the manual clock, optionally starts the forced round, steps the clock and takes a frame after each step.
   Prints the stage state (Sahne.test.durum().oyun), the shell's free area and page errors. Frames: <out>/<size>-<i>.jpg */
'use strict';
const fs = require('fs'), path = require('path');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat } = require('./ortak.js');
const A = args(), OUT = path.resolve(A.out || path.join(QA, 'bak'));
const boyutlar = String(A.boyut || '1280x720').split(',').map(s => s.split('x').map(Number));
const adimlar = A.adim ? String(A.adim).split(',').map(Number) : [];
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); tmpOn();
  let p = null, mock = null;
  try {
    mock = await mockBaslat({ port: +(A.port || AYAR.port + 4) });
    if (A.id) mock.ayar({ force: { [A.mod || 'base']: +A.id } });
    p = await cdp().open({ width: boyutlar[0][0], height: boyutlar[0][1] });
    for (const [w, h] of boyutlar) {
      await p.size(w, h, false);
      await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
      if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
      const hata = await p.eval('window.__hata || null'); if (hata) throw new Error(hata);
      await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
      const adim = ms => p.eval(`(() => { Sahne.step(${ms}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${ms}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
      await adim(600);
      if (A.js) console.log('js:', await p.eval(String(A.js)));
      if (A.mod && A.mod !== 'base' && A.id) await p.eval(`Kabuk.son.ozellik(${JSON.stringify(A.mod)})`).catch(() => {});
      if (A.id) p.eval('Kabuk.son.spin()').catch(() => {});
      const f0 = path.join(OUT, w + 'x' + h + '-0.jpg'); await p.shot(f0);
      let i = 0; for (const ms of adimlar) { for (let k = 0; k < ms; k += 50) await adim(50); await p.shot(path.join(OUT, w + 'x' + h + '-' + (++i) + '.jpg')); }
      console.log(w + 'x' + h, JSON.stringify(await p.eval('JSON.stringify({ oyun: Sahne.test.durum().oyun, free: window.__oyun.bolge && window.__oyun.bolge.free, eksik: Sahne.test.durum().eksikDoku })')));
    }
    if (p.errors.length) console.log('page errors:', p.errors.slice(0, 5).join(' | '));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})().catch(e => { console.error('bak:', e && e.stack || e); process.exit(1); });
