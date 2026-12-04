#!/usr/bin/env node
/* The welcome screen (ui-core 0.4.0 intro cards) full size at 1280x720, 390x844 and 400x225: qa/giris/giris-<w>x<h>.jpg.
     node tools/giris-kare.js [--port 8919]
   Manual clock, mock RGS, muted; the cards are given ~6 s to come in, then each size is taken (the intro stays open). */
'use strict';
const fs = require('fs'), path = require('path');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 9), OUT = path.join(QA, 'giris');
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  tmpOn(); let p, mock;
  try {
    mock = await mockBaslat({ port: PORT }); p = await cdp().open({ width: 1280, height: 720 });
    await p.goto(mock.url({ clock: 'manual', hizli: 1, mute: 1 }));
    if (!await p.until('window.__hata || (window.Kabuk && Kabuk.son && Kabuk.son.ui.isOpen("intro"))', 40000)) throw new Error('no intro');
    for (let i = 0; i < 16; i++) { await adim(p, 400); await new Promise(r => setTimeout(r, 400)); }
    for (const [w, h] of [[1280, 720], [390, 844], [400, 225]]) {
      if (w !== 1280) { await p.size(w, h, false); for (let i = 0; i < 4; i++) { await adim(p, 300); await new Promise(r => setTimeout(r, 300)); } }
      const f = path.join(OUT, 'giris-' + w + 'x' + h + '.jpg'); await p.shot(f);
      const olc = await p.eval(`(() => { const c = [...document.querySelectorAll('[data-ui="intro-card"]')]; return c.map(k => { const r = k.getBoundingClientRect(), a = k.querySelector('[data-ui="intro-card-art"]'), ra = a ? a.getBoundingClientRect() : null,
        im = a ? [...a.querySelectorAll('img')].map(i => { const q = i.getBoundingClientRect(); return Math.round(q.width) + 'x' + Math.round(q.height); }) : []; return { tur: k.dataset.tur, kart: Math.round(r.width) + 'x' + Math.round(r.height), sanat: ra ? Math.round(ra.width) + 'x' + Math.round(ra.height) : null, resim: im }; }); })()`);
      console.log('giris ' + w + 'x' + h + ': ' + JSON.stringify(olc));
    }
    if (p.errors.length) console.log('page errors: ' + p.errors.slice(0, 4).join(' | '));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})().catch(e => { console.error(e); process.exit(2); });
