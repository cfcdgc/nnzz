#!/usr/bin/env node
/* Captures the moments of qa/SEF-TABAKA.jpg in the real game (kit mock RGS, muted), one browser run; the sheet is built by tools/tabaka.py.
     node tools/tabaka.js            -> qa/tabaka/*.png                                                                                   */
'use strict';
const fs = require('fs'), path = require('path');
const { QA, AYAR, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep } = require('./ortak.js');
const OUT = path.join(QA, 'tabaka'); fs.mkdirSync(OUT, { recursive: true });
const K = 'Kabuk.son', S = 1000000, PORT = AYAR.port + 6;
const ev = (b, t) => b.events.filter(e => e.type === t), fsMu = b => b.events.some(e => e.type === 'fsTrigger');
(async () => {
  tmpOn(); let p, mock; const kutu = {};
  const log = (...a) => console.log(...a);
  try {
    const ID = {
      kazanc: kimlikBul('base', b => !fsMu(b) && b.payoutMultiplier >= 300 && b.payoutMultiplier < 1500 && ev(b, 'reveal').some(r => r.pluck) && ev(b, 'collect').length === 0 && ev(b, 'paths').some(e => e.paths.some(q => q.drops && q.drops.length))),
      bonus: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'duet') && b.payoutMultiplier < 3000),
      finale: kimlikBul('finale', b => b.payoutMultiplier >= 3000 && b.payoutMultiplier < 20000),
      buyuk: kimlikBul('base', b => !fsMu(b) && b.payoutMultiplier >= 5000, 400000),
    };
    log('ids', JSON.stringify(ID));
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    const url = q => 'http://127.0.0.1:' + PORT + '/index.html?' + Object.entries(Object.assign({ sessionID: 'tb' + Date.now() % 1e6, rgs_url: '127.0.0.1:' + PORT, lang: 'en', mute: 1 }, q))
      .map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
    const ac = async (q, force) => { mock.sifirla(true); mock.ayar({ force: force || {}, balance: 100000 * S }); p.errors.length = 0; await p.goto(url(q || { giris: 0 }));
      await p.until('window.__hazir || window.__hata', 40000);
      await p.eval(`setInterval(() => { if (window.__tut) return; const k = ${K}, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`); };
    const bekle = (js, ms) => p.until(js, ms || 60000);
    const shot = async ad => { await p.shot(path.join(OUT, ad + '.png')); log('shot', ad); };
    const bosta = () => p.eval(`${K}.test.bosta(90000).then(() => 1, () => 0)`);
    const al = async kind => { await p.eval(`document.querySelector('[data-ui="bar-buy"]').click()`); await sleep(500);
      await p.eval(`document.querySelector('[data-ui="buy-item"][data-id="${kind}"] [data-ui="buy-item-action"]').click()`); await sleep(400);
      await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); };

    // 01 welcome (the kit's intro cards)
    mock.sifirla(true); mock.ayar({ balance: 100000 * S }); await p.goto(url({})); await p.until('window.__hazir || window.__hata', 40000); await sleep(4000); await shot('01-giris');
    // 02 idle board (also the welcome card's background frame, 03 the mascot at rest in full size)
    await ac(); await sleep(1500); await shot('02-bosta');
    await p.size(1920, 1080); await sleep(1200); await shot('02b-bosta-1080'); kutu['02b'] = JSON.parse(await p.eval('JSON.stringify(SahneOyun.kutu())')); await p.size(1280, 720); await sleep(800);
    // 04 win moment: a pluck spin, drops ride a silk path
    await ac({ giris: 0 }, { base: ID.kazanc }); p.eval(`${K}.spin()`).catch(() => {});
    await bekle('(SahneOyun.sayac.yol || 0) >= 1', 40000); await sleep(900); await shot('04-kazanc'); await bosta();
    // 05 bonus intro (Duet from three cocoons)
    await ac({ giris: 0 }, { base: ID.bonus }); p.eval(`${K}.spin()`).catch(() => {});
    await bekle('(() => { const g = SahneOyun.girisDurum(); return !!(g && g.t > 1.3); })()', 60000); await shot('05-bonus-giris');
    await p.eval(`${K}.test.bosta(1).catch(() => 0)`); await sleep(200);
    // 06 extra bonus moment: Finale bought, sticky drops pile up spin by spin
    await ac({ giris: 0 }, { finale: ID.finale }); await al('finale');
    await bekle('(SahneOyun.sayac.olay.fsSpin || 0) >= 4', 120000); await sleep(1500); await shot('06-ek-bonus');
    await bekle('(SahneOyun.sayac.olay.fsEnd || 0) >= 1 || !!SahneOyun.toplamDurum()', 240000); await sleep(1800); await shot('06b-toplam');
    await bosta();
    // 07 big win, the Queen's top pose
    await ac({ giris: 0 }, { base: ID.buyuk }); await p.eval('window.__tut = true'); p.eval(`${K}.spin()`).catch(() => {});
    await bekle('(SahneOyun.sayac.kutlama || 0) >= 1', 60000); await sleep(1800); await shot('07-buyuk'); await p.eval('window.__tut = false'); await bosta();
    // 08 extreme pose: the bonus clip at its peak (both arms up)
    await ac(); await p.eval(`SahneOyun.maskot.tepki('bonus')`); await sleep(560); await shot('08-uc-poz'); kutu['08'] = JSON.parse(await p.eval('JSON.stringify(SahneOyun.kutu())'));
    // 09 buy menu
    await ac(); await sleep(600); await p.eval(`document.querySelector('[data-ui="bar-buy"]').click()`); await sleep(1500); await shot('09-alim');
    // 10 bar: phone and popout
    await p.size(390, 844); await ac({ giris: 0, device: 'mobile' }); await sleep(2000); await shot('10-telefon');
    await p.size(640, 360); await ac(); await sleep(2000); await shot('11-popout');
    log('errors', JSON.stringify(p.errors.slice(0, 6)));
    fs.writeFileSync(path.join(OUT, 'kutu.json'), JSON.stringify(kutu, null, 1));
  } catch (e) { log('ERR', e && e.stack || e, p ? JSON.stringify(p.errors.slice(0, 6)) : ''); process.exitCode = 1; }
  finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); log('bitti'); }
})();
