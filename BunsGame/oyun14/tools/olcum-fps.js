#!/usr/bin/env node
/* Frame statistics (Sahne.istatistik) on the REAL clock, idle and during a big win, plus the layout measure of the job spec:
   board + frame height as a share of the window height, and whether the frame stays above the bet bar.
     node tools/olcum-fps.js [--gpu]      -> qa/kanit/olcum-fps.json (+ printed)
   Without --gpu the headless browser renders in software (kits/tools/cdp.js default); the numbers name the environment. */
'use strict';
const path = require('path'), os = require('os');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep, yaz } = require('./ortak.js');
const A = args();
if (A.gpu) process.env.CDP_FLAGS = '';
const buyuk = kimlikBul('base', b => !b.events.some(e => e.type === 'fsTrigger') && b.payoutMultiplier >= 5000, 400000) || kimlikBul('base', b => b.payoutMultiplier >= 2000, 200000);
(async () => {
  tmpOn(); let p = null, mock = null; const out = { tarih: new Date().toISOString(), ortam: { cpu: os.cpus()[0].model, cekirdek: os.cpus().length, gpu: !!A.gpu, tarayici: 'headless Edge (kits/tools/cdp.js)' }, buyukId: buyuk };
  try {
    mock = await mockBaslat({ port: AYAR.port + 3 });
    p = await cdp().open({ width: 1280, height: 720 });
    const J = async e => JSON.parse(await p.eval(`JSON.stringify(${e})`));
    out.yerlesim = {};
    for (const [w, h] of [[1280, 720], [1920, 1080], [1024, 576], [720, 1280], [390, 844], [800, 450]]) {
      await p.size(w, h, false);
      await p.goto(mock.url({ hizli: 0, giris: 0, mute: 1 }));
      await p.until('window.__hazir || window.__hata', 30000); await sleep(600);
      const r = await J(`(() => { const k = { cerceve: SahneOyun.tahtaKutu(), blok: SahneOyun.kutu() }, bar = document.querySelector('[data-ui="bar"]'), b = bar ? bar.getBoundingClientRect() : null;
        return { kutu: k, barUst: b ? Math.round(b.top) : null, innerHeight }; })()`);
      const t = r.kutu.tahta || r.kutu.cerceve || r.kutu, cer = r.kutu.cerceve || t;
      out.yerlesim[w + 'x' + h] = { cerceveY: Math.round(cer.h / h * 1000) / 10, cerceveAlt: Math.round(cer.y + cer.h), barUst: r.barUst, bareGirmez: r.barUst === null || cer.y + cer.h <= r.barUst + 1, kutu: r.kutu };
    }
    await p.size(1280, 720, false);
    mock.ayar({ force: { base: buyuk } });
    await p.goto(mock.url({ hizli: 0, giris: 0, mute: 1 }));
    await p.until('window.__hazir || window.__hata', 30000);
    await sleep(3000); await p.eval('Sahne.istatistik.sifirla ? Sahne.istatistik.sifirla() : 0'); await sleep(4000);
    out.bosta = await J('Sahne.istatistik()');
    await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen === 'bonusintro') k.eylem('continue', { of: d.bekleyen }); }, 100)`);
    p.eval('Kabuk.son.spin()').catch(() => {});
    await p.until('Sahne.test.durum().oyun.kutlama === true', 90000);
    await p.eval('Sahne.istatistik.sifirla ? Sahne.istatistik.sifirla() : 0'); await sleep(3000);
    out.buyukKazanc = await J('Sahne.istatistik()');
    out.hatalar = p.errors.slice(0, 4);
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  yaz(path.join(QA, 'kanit', 'olcum-fps' + (A.gpu ? '-gpu' : '') + '.json'), out);
  console.log(JSON.stringify(out, null, 1).slice(0, 3000));
})().catch(e => { console.error(e); process.exit(1); });
