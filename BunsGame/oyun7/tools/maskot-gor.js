#!/usr/bin/env node
/* Is the beetle really on screen? Real clock, real game, mock RGS (coordinator's question, 29 Nov):
     node tools/maskot-gor.js [--port 8647]
   For 1280x720 and 1920x1080: shots at 0.5, 1, 2, 3 s after the game is ready, then after one losing and one winning base spin.
   Each time it records the beetle's state (visible, world alpha, box on screen) and saves the full frame.
   -> qa/kanit29/gor/<w>_<an>.jpg + gor.json. Then python tools/kanit29.py --gor makes the contact sheet. */
'use strict';
const fs = require('fs'), path = require('path');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 7), OUT = path.join(QA, 'kanit29', 'gor');
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const KAYIP = kimlikBul('base', b => b.payoutMultiplier === 0), KAZANC = 8;
  tmpOn(); let p = null, mock = null; const sonuc = [];
  const durum = () => p.eval(`JSON.stringify((() => { const m = SahneOyun.maskot, v = m.view; let a = 1, w = v; while (w) { a *= w.alpha; if (!w.visible) a = 0; w = w.parent; }
    const k = SahneOyun.maskotKutu(); return { durum: m.durum, gorunur: v.visible, dunyaAlfa: +a.toFixed(3), kutu: { x: Math.round(k.x), y: Math.round(k.y), w: Math.round(k.w), h: Math.round(k.h) }, ekran: [innerWidth, innerHeight], mesgul: SahneOyun.durum.mesgul }; })())`).then(JSON.parse);
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const [W, H] of [[1280, 720], [1920, 1080]]) {
      if (W !== 1280) { await p.size(W, H, false); await p.until(`innerWidth === ${W} && innerHeight === ${H}`, 8000); }
      mock.sifirla(true); mock.ayar({ force: { base: KAYIP } });
      await p.goto(mock.url({ hizli: 0, giris: 0, mute: 1 }));
      if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
      await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 60)`);
      const t0 = Date.now();
      for (const t of [500, 1000, 2000, 3000]) { await sleep(Math.max(0, t - (Date.now() - t0))); const d = await durum(); const f = path.join(OUT, W + '_' + t + 'ms.jpg'); await p.shot(f); sonuc.push(Object.assign({ boyut: W, an: t + ' ms', dosya: path.basename(f) }, d)); }
      for (const [ad, id] of [['kayip', KAYIP], ['kazanc', KAZANC]]) {
        mock.ayar({ force: { base: id } }); await p.eval('void Kabuk.son.spin()');
        await sleep(400); await p.until('!SahneOyun.durum.mesgul', 60000); await sleep(700);
        const d = await durum(); const f = path.join(OUT, W + '_spin-' + ad + '.jpg'); await p.shot(f); sonuc.push(Object.assign({ boyut: W, an: 'spin ' + ad, dosya: path.basename(f) }, d));
      }
    }
    yaz(path.join(OUT, 'gor.json'), sonuc);
    for (const s of sonuc) console.log(s.boyut, s.an, s.durum, 'vis', s.gorunur, 'alpha', s.dunyaAlfa, JSON.stringify(s.kutu));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})().catch(e => { console.error(e); process.exit(2); });
