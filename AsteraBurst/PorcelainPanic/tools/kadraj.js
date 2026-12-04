#!/usr/bin/env node
/* Framing screenshots of the real game (chief, 2 Dec 2026): the portrait frame and the moment the shopkeeper stops the bull.
     node tools/kadraj.js [--port 8785]
   For every size: the idle shop, a running moment, and the stop (Angry, a run the shopkeeper ends at its first step) at
   her face-off, at the broom and at the end. Manual clock (?clock=manual), headless browser through kits/tools/cdp.js.
   Output: qa/kadraj/<size>-<moment>.jpg + qa/kadraj/kadraj.jpg (one contact sheet) + kadraj.json (was the shopkeeper on screen?) */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, paket, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 5), OUT = path.join(QA, 'kadraj'), OR = (paket() || {}).ornekler || {};
const BOYUT = [[360, 640], [375, 667], [390, 844], [412, 915], [400, 225], [1280, 720]];
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  tmpOn(); let p, m; const kayit = {}, jpgs = [];
  try {
    m = await mockBaslat({ port: PORT });
    for (const [w, h] of BOYUT) {
      p = await cdp().open({ width: w, height: h });
      const adim = ms => p.eval(`(() => { Sahne.step(${ms}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${ms}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
      const cok = async ms => { for (let t = 0; t < ms; t += 50) await adim(50); };
      // opaque extent of a sprite on screen (the painted frames carry transparent margins): its texture's alpha box, cached per texture
      const ekran = () => p.eval(`(() => { const kut = window.__kut = window.__kut || new Map(); const opak = sp => { const tx = sp.texture; let f = kut.get(tx);
          if (!f) { const c = document.createElement('canvas'); c.width = tx.width; c.height = tx.height; const g = c.getContext('2d'); g.drawImage(tx.source.resource, -tx.frame.x, -tx.frame.y); const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, x1 = -1;
            for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; } f = [x0 / c.width, (x1 + 1) / c.width]; kut.set(tx, f); }
          const bb = sp.getBounds(); return { x: bb.x + f[0] * bb.width, width: (f[1] - f[0]) * bb.width }; };
        const t = SahneOyun.teyze, b = SahneOyun.boga, W = Sahne.app.screen.width; const tb = opak(t.pozlar[t.poz] || t.pozlar.dur), bb = opak(b.goster === 'kare' ? b.kare : b.pozlar[b.goster] || b.kare);
        return { teyze: t.view.visible ? [Math.round(tb.x), Math.round(tb.x + tb.width)] : null, boga: [Math.round(bb.x), Math.round(bb.x + bb.width)], W, teyzeIcinde: t.view.visible && tb.x >= -2 && tb.x + tb.width <= W + 2, bogaIcinde: bb.x >= -2 && bb.x + bb.width <= W + 2 }; })()`);
      const shot = async ad => { const f = path.join(OUT, w + 'x' + h + '-' + ad + '.jpg'); await p.shot(f); jpgs.push(f); kayit[w + 'x' + h + '-' + ad] = await ekran(); };
      m.sifirla(true); m.ayar({ force: { angry: OR.angry.kayip } });
      await p.goto(m.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
      await p.until('window.__hazir || window.__hata', 40000);
      await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
      await cok(1500); await shot('bosta');
      p.eval('Kabuk.son.spin()').catch(() => {});
      for (let i = 0; i < 400 && !await p.eval('(Sahne.test.durum().oyun.sayac.olay.dur || 0) >= 1'); i++) await adim(20);
      await cok(380); await shot('teyze-karsilasma');
      for (let i = 0; i < 200 && !await p.eval('(Sahne.test.durum().oyun.sayac.dur || 0) >= 1'); i++) await adim(20);
      await cok(60); await shot('teyze-supurge');
      for (let i = 0; i < 300 && await p.eval('Kabuk.son.durum().busy'); i++) await adim(50);
      await cok(300); await shot('teyze-son');
      m.ayar({ force: { angry: OR.angry.kazanc } }); p.eval('Kabuk.son.spin()').catch(() => {}); await cok(1300); await shot('kosu');
      for (let i = 0; i < 400 && await p.eval('Kabuk.son.durum().busy'); i++) await adim(50);
      await p.close(); p = null;
    }
  } finally { if (p) await p.close().catch(() => {}); if (m) await m.kapat(); tmpOff(); }
  spawnSync('python', [path.join(__dirname, 'sheet.py'), path.join(OUT, 'kadraj.jpg'), '5', '300'].concat(jpgs), { stdio: 'inherit' });
  yaz(path.join(OUT, 'kadraj.json'), kayit);
  const kotu = Object.entries(kayit).filter(([k, v]) => !v.bogaIcinde || (/teyze/.test(k) && !v.teyzeIcinde));
  console.log(kotu.length ? 'cut or missing: ' + kotu.map(x => x[0]).join(', ') : 'every character whole on screen in every shot');
  process.exit(kotu.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
