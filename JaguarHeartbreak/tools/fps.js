#!/usr/bin/env node
/* Frame rate of the real game (real clock, normal speed): idle for 5 s, then a big base win (>= 20x, engine round) while the
   celebration runs. Sahne.istatistik() = the stage's own frame-time window.
     node tools/fps.js            (CDP_FLAGS="" node tools/fps.js for the GPU path)  -> qa/fps.json                          */
'use strict';
const path = require('path');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 3);
(async () => {
  tmpOn(); let p = null, mock = null; const out = { ortam: 'headless Edge (kits/tools/cdp.js), CDP_FLAGS=' + JSON.stringify(process.env.CDP_FLAGS === undefined ? 'varsayilan (--disable-gpu, yazilim cizim)' : process.env.CDP_FLAGS), boyut: '1280x720' };
  try {
    const buyuk = kimlikBul('base', b => !b.events.some(e => e.type === 'fsTrigger') && b.payoutMultiplier >= 2000, 200000);
    mock = await mockBaslat({ port: PORT }); mock.ayar({ force: { base: buyuk } });
    p = await cdp().open({ width: 1280, height: 720 });
    await p.goto(mock.url({ giris: 0, mute: 1 }));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('not ready');
    await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 200)`);
    await sleep(5000); out.bosta = await p.eval('Sahne.istatistik()');
    p.eval('Kabuk.son.spin()').catch(() => {});
    await p.until('Sahne.test.durum().oyun.kutlama === true', 30000);
    await sleep(2500); out.buyukKazanc = Object.assign({ id: buyuk }, await p.eval('Sahne.istatistik()'));
    await p.until('!Kabuk.son.durum().busy', 60000);
  } catch (e) { out.hata = String(e && e.message || e); }
  finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  yaz(path.join(QA, 'fps.json'), out); console.log(JSON.stringify(out, null, 1));
})();
