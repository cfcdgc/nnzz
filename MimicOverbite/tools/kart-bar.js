#!/usr/bin/env node
/* Mimic Overbite: the big-win card and the bonus total card count from 0; the bar's WIN (or bonus TOTAL) must show the same
   amount at every moment of the count. Three frames per card (desktop 1920x990), the card's amount and the bar's value read
   from the page. node tools/kart-bar.js [out dir] -> PNGs + kart-bar.json */
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..'), OUT = path.resolve(process.argv[2] || path.join(ROOT, 'qa', 'kart-bar'));
const { AYAR, tmpOn, tmpOff, cdp, mockBaslat } = require(path.join(ROOT, 'tools', 'ortak.js'));
const ID = { buyuk: 1119, feed: 10000002 };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); tmpOn(); let p, mock; const sonuc = [];
  const adim1 = ms => p.eval(`(() => { Sahne.step(${ms}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${ms}; } catch (e) {} } return new Promise(r => setTimeout(r, ${ms})); })()`);
  const adim = async ms => { for (let t = 0; t < ms; t += 50) await adim1(50); };
  const oku = kart => p.eval(`(() => { const ui = Kabuk.son.ui, t = e => e ? (e.getAttribute('aria-label') || e.textContent || '').trim() : null;
    return { kart: t(ui.q('${kart}-amount')), barWin: t(ui.q('bar-win-value')), barTotal: t(ui.q('bar-total-value')), win: ui.state.win, total: ui.state.total }; })()`);
  const sayi = s => s == null ? null : +String(s).replace(/[^0-9.]/g, '');
  try {
    mock = await mockBaslat({ port: AYAR.port + 7 });
    p = await cdp().open({ width: 1920, height: 990 });
    for (const [ad, kart, cfg] of [['buyuk-kazanc', 'bigwin', { force: { base: ID.buyuk } }], ['bonus-toplam', 'bonustotal', { force: { base: ID.feed } }]]) {
      mock.sifirla && mock.sifirla(true); mock.ayar(Object.assign({ balance: 100000 * 1e6 }, cfg));
      await p.goto(mock.url({ clock: 'manual', giris: 0, mute: 1 }));
      if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
      await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen === 'bonusintro') k.eylem('continue', { of: 'bonusintro' }); }, 200)`);
      await adim(600); p.eval('Kabuk.son.spin()').catch(() => {});
      let t = 0; while (t < 600000 && !await p.eval(`Kabuk.son.ui.isOpen('${kart}')`)) { await adim(100); t += 100; }
      if (!await p.eval(`Kabuk.son.ui.isOpen('${kart}')`)) throw new Error(kart + ' never opened');
      let k = 0;
      for (const ms of [250, 700, 1200]) {
        await adim(ms); const v = await oku(kart), f = path.join(OUT, ad + '-' + (++k) + '.png'); await p.shot(f);
        const bar = kart === 'bigwin' ? v.barWin : v.barTotal, ayni = sayi(v.kart) === sayi(bar);
        sonuc.push({ ad, kare: path.basename(f), kart: v.kart, bar, ayni }); console.log(ad, k, 'card', v.kart, 'bar', bar, ayni ? 'SAME' : 'DIFFERENT');
      }
      await p.eval('Kabuk.son.ui.closeAll && Kabuk.son.ui.closeAll()').catch(() => {});
    }
    fs.writeFileSync(path.join(OUT, 'kart-bar.json'), JSON.stringify(sonuc, null, 1));
    console.log(sonuc.every(s => s.ayni) ? 'kart-bar: OK, card and bar agree in every frame' : 'kart-bar: MISMATCH');
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
