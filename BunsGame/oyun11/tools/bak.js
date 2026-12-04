#!/usr/bin/env node
/* Quick look (also --seri, see below) at the real game on the mock RGS, manual clock, muted:
     node tools/bak.js --out qa/tmp-bak/x.jpg [--w 1280 --h 720] [--adim 1500] [--js "expr"] [--sonra 600] [--force base:123]
   Opens the game, steps --adim ms, runs --js (awaited), steps --sonra ms, takes one shot; prints the value of --js. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat } = require('./ortak.js');
const A = args();
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
(async () => {
  tmpOn(); let p = null, mock = null;
  try {
    mock = await mockBaslat({ port: AYAR.port + 6 });
    if (A.force) { const [m, id] = String(A.force).split(':'); mock.ayar({ force: { [m]: +id } }); }
    p = await cdp().open({ width: +(A.w || 1280), height: +(A.h || 720), mobile: !!A.mobile });
    await p.goto(mock.url({ clock: 'manual', giris: 0, mute: 1 }));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
    await adim(p, +(A.adim || 1500));
    let v = null; if (A.js) v = await p.eval(String(A.js));
    if (A.sonra) { const n = Math.ceil(+A.sonra / 100); for (let i = 0; i < n; i++) await adim(p, 100); }
    const out = path.resolve(ROOT, A.out || 'qa/tmp-bak/bak.jpg'); fs.mkdirSync(path.dirname(out), { recursive: true });
    await p.shot(out); console.log(JSON.stringify({ out, v, hata: p.errors.slice(0, 4) }));
    // --seri "js@ms@file;;js@ms@file": more shots in the same page (js run, ms stepped in 50 ms steps, shot)
    if (A.seri) for (const parca of String(A.seri).split(';;')) {
      const [js, ms, dosya] = parca.split('@'); let v2 = null; if (js) v2 = await p.eval(js);
      for (let i = 0; i < Math.ceil((+ms || 0) / 50); i++) await adim(p, 50);
      const o2 = path.resolve(ROOT, dosya); await p.shot(o2); console.log(JSON.stringify({ out: o2, v: v2, hata: p.errors.slice(0, 4) }));
    }
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})().catch(e => { console.error(e); process.exit(1); });
