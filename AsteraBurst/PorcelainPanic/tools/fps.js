#!/usr/bin/env node
/* Frame rate of the real game (Porcelain Panic): idle 4 s and during a 24-step throne run (gallop, shards, slow motion, the Ming vase), real clock.
     CDP_FLAGS="--use-gl=angle" node tools/fps.js      (GPU path; without CDP_FLAGS the kit's browser draws in software)
   Writes qa/kanit/fps.json: Sahne.istatistik() of each window + the browser flags used.                                   */
'use strict';
const path = require('path');
const { QA, AYAR, tmpOn, tmpOff, cdp, mockBaslat, paket, yaz, sleep } = require('./ortak.js');
const OR = (paket() || {}).ornekler || {};
(async () => {
  tmpOn(); let p, m; const out = { tarih: new Date().toISOString(), bayraklar: process.env.CDP_FLAGS === undefined ? '(kit default: --disable-gpu)' : process.env.CDP_FLAGS };
  try {
    m = await mockBaslat({ port: AYAR.port + 1 }); m.ayar({ force: { angry: OR.angry.taht_x5 } });
    p = await cdp().open({ width: 1280, height: 720 });
    await p.goto(m.url({ giris: 0, mute: 1 }));
    await p.until('window.__hazir', 40000);
    await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 100);
      window.__kare = []; (function f(t) { window.__kare.push(t); requestAnimationFrame(f); })(performance.now());`);
    const olc = async ms => { await p.eval('window.__kare.length = 0'); await sleep(ms); return p.eval(`(() => { const k = window.__kare, d = []; for (let i = 1; i < k.length; i++) d.push(k[i] - k[i - 1]); d.sort((a, b) => a - b);
      const ort = d.reduce((a, b) => a + b, 0) / Math.max(1, d.length); return { kare: d.length, ortMs: +ort.toFixed(2), fps: +(1000 / ort).toFixed(1), p95Ms: +(d[Math.floor(d.length * 0.95)] || 0).toFixed(2), enKotuMs: +(d[d.length - 1] || 0).toFixed(2) }; })()`); };
    await sleep(2500);
    out.bosta = await olc(4000);
    p.eval('Kabuk.son.spin()').catch(() => {});
    await sleep(1500);
    out.buyukTur = await olc(6000);
    out.sahneIstatistik = await p.eval('Sahne.istatistik()');
  } catch (e) { out.hata = String(e && e.message || e); }
  finally { if (p) await p.close().catch(() => {}); if (m) await m.kapat(); tmpOff(); }
  yaz(path.join(QA, 'kanit', 'fps.json'), out); console.log(JSON.stringify(out));
})();
