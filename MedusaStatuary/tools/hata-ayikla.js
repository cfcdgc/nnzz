#!/usr/bin/env node
/* Development probe: opens the game on the manual clock with a forced round, steps the clock, evaluates an expression.
     node tools/hata-ayikla.js --mod base --id 1 --adim 4500 --js "expr" [--boyut 1280x720] [--shot file.jpg]           */
'use strict';
const { AYAR, args, tmpOn, tmpOff, cdp, mockBaslat } = require('./ortak.js');
const A = args(); const [w, h] = String(A.boyut || '1280x720').split('x').map(Number);
(async () => {
  tmpOn(); let p = null, mock = null;
  try {
    mock = await mockBaslat({ port: +(A.port || AYAR.port + 5) });
    if (A.id) mock.ayar({ force: { [A.mod || 'base']: +A.id } });
    p = await cdp().open({ width: w, height: h });
    await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
    if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
    const hata = await p.eval('window.__hata || null'); if (hata) throw new Error(hata);
    await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
    const adim = ms => p.eval(`(() => { Sahne.step(${ms}); return new Promise(r => setTimeout(r, 0)); })()`);
    await adim(600);
    if (A.mod && A.mod !== 'base' && A.id) await p.eval(`Kabuk.son.ozellik(${JSON.stringify(A.mod)})`).catch(() => {});
    if (A.id) p.eval('Kabuk.son.spin()').catch(() => {});
    for (let k = 0; k < +(A.adim || 0); k += 50) await adim(50);
    if (A.shot) await p.shot(A.shot);
    if (A.js) console.log(await p.eval(String(A.js)));
    if (p.errors.length) console.log('page errors:', p.errors.slice(0, 5).join(' | '));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})().catch(e => { console.error('hata-ayikla:', e && e.stack || e); process.exit(1); });
