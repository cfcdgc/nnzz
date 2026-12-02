#!/usr/bin/env node
/* Still frames for a visual check (merge agent's tool), manual clock, 1280x720:
     mascot poses (clip@t frozen with poz) -> qa/kare/maskot-<clip>-<t>.jpg
     the serpent mid-strike in a forced Feathered Serpent round -> qa/kare/yilan-<n>.jpg
   node tools/kare.js [--yilan 0] [--poz throw@0.26,throw@0.5,leap@0.5,roar@0.8,sad@0.6,idle@0]                      */
'use strict';
const path = require('path'), fs = require('fs');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, sleep } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 3), OUT = path.join(QA, 'kare');
const POZ = String(A.poz || 'idle@0,throw@0.26,throw@0.5,leap@0.26,leap@0.5,leap@1.3,roar@0.8,sad@0.6').split(',').map(s => s.split('@'));
(async () => {
  tmpOn(); let p = null, mock = null, kod = 0;
  try {
    fs.mkdirSync(OUT, { recursive: true });
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    await p.goto(mock.url({ hizli: 1, giris: 0, mute: 1, clock: 'manual' }));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
    await p.eval('Sahne.step(600)');
    for (const [klip, t] of POZ) {
      await p.eval(`SahneOyun.maskot.poz(${JSON.stringify(klip)}, ${+t}); Sahne.step(1)`);
      await p.shot(path.join(OUT, `maskot-${klip}-${t}.jpg`));
    }
    if (A.yilan !== '0') {
      await p.eval(`(() => { const m = SahneOyun.maskot; m.oyna && m.oyna('idle', { loop: true }); })()`);
      await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 60)`);
      mock.ayar({ force: { serpent: +(A.id || 4341) } });
      await p.eval(`Kabuk.son.ozellik('serpent', true)`); await sleep(200); await p.eval(`Kabuk.son.eylem('confirmOk')`);
      let n = 0, onceki = false;
      for (let i = 0; i < 4000 && n < 4; i++) {
        const r = await p.eval(`(() => { Sahne.step(20); const y = SahneOyun.yilan; return y ? { v: y.v.visible, c: y.cene.rotation } : null; })()`);
        if (r && r.v && r.c > 0.38 && !onceki) { await p.shot(path.join(OUT, `yilan-${++n}.jpg`)); onceki = true; }
        if (r && r.c < 0.1) onceki = false;
        if (i % 25 === 0) await sleep(15);
      }
      console.log('serpent frames', n);
    }
  } catch (e) { console.error('kare:', e.stack || e); kod = 1; }
  finally { if (p) await p.close(); if (mock) await mock.kapat(); tmpOff(); process.exit(kod); }
})();
