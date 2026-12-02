#!/usr/bin/env node
/* Frame timing of the real game (Sahne.istatistik(): the last 600 frame intervals) idle and during a big win with the card open
   and the stage celebrating behind it. Real clock, 1280x720, mute. Writes qa/kanit/fps.json (+ the environment).
     node tools/fps-olc.js [--port 8877]      GPU: CDP_FLAGS="" node tools/fps-olc.js  (the kit's cdp.js uses --disable-gpu by default) */
'use strict';
const path = require('path'), os = require('os');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 7);
(async () => {
  tmpOn(); let mock, p; const out = { tarih: new Date().toISOString(), ortam: { tarayici: 'headless Edge (kits/tools/cdp.js)', bayrak: process.env.CDP_FLAGS === undefined ? 'varsayılan (--disable-gpu: yazılım çizimi)' : (process.env.CDP_FLAGS || 'GPU açık'), cpu: os.cpus()[0].model, cekirdek: os.cpus().length, ram: Math.round(os.totalmem() / 1e9) + ' GB', yuk: os.loadavg(), not: 'makine paylaşımlı: başka oturumların testleri aynı anda koşuyor olabilir' } };
  try {
    const id = kimlikBul('base', b => !b.events.some(e => e.type === 'fsTrigger') && b.payoutMultiplier >= 6000, 200000);
    mock = await mockBaslat({ port: PORT }); mock.ayar({ force: { base: id } });
    p = await cdp().open({ width: 1280, height: 720 });
    await p.goto(mock.url({ giris: 0, mute: 1 }));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('not ready');
    await sleep(11000);
    out.bosta = JSON.parse(await p.eval('JSON.stringify(Sahne.istatistik())'));
    await p.eval('Kabuk.son.spin()');
    if (!await p.until(`Kabuk.son.ui.isOpen('bigwin') && Sahne.test.durum().oyun.kutlama === true`, 90000)) throw new Error('no big win card');
    await sleep(10500);
    out.buyukKazanc = Object.assign({ kimlik: id, x: kimlikBul ? undefined : undefined }, JSON.parse(await p.eval('JSON.stringify(Sahne.istatistik())')));
    out.gecti = { bosta: out.bosta.ort <= 18.2 && out.bosta.p95 <= 25, buyukKazanc: out.buyukKazanc.ort <= 18.2 && out.buyukKazanc.p95 <= 25 };
    console.log(JSON.stringify(out));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  yaz(path.join(QA, 'kanit', process.env.CDP_FLAGS === '' ? 'fps-gpu.json' : 'fps.json'), out);
})().catch(e => { console.error(e); process.exit(2); });
