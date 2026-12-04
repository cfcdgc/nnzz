// dev: the moments of the chef's proof sheet (qa/SEF-TABAKA.jpg), real game on the mock RGS, normal speed, muted.
//   node qa/dev/tabaka.js  -> qa/dev/tabaka/*.jpg
'use strict';
const fs = require('fs'), path = require('path'), T = require('../../tools/ortak.js');
const OUT = path.resolve('qa/dev/tabaka'); fs.mkdirSync(OUT, { recursive: true });
const E = require('../../engine.js');
const ID = {
  kazanc: T.kimlikBul('base', b => b.payoutMultiplier >= 300 && b.payoutMultiplier < 1500 && b.events.some(e => e.type === 'lines') && !b.events.some(e => e.type === 'fsTrigger')),
  satir: T.kimlikBul('base', b => b.events.some(e => e.type === 'reveal' && e.cleavers && e.cleavers.length >= 2) && b.payoutMultiplier >= 200 && !b.events.some(e => e.type === 'fsTrigger')),
  bonus: 10000004,
  buyuk: T.kimlikBul('base', b => b.payoutMultiplier >= 3000 && b.payoutMultiplier < 8000 && !b.events.some(e => e.type === 'fsTrigger')),
};
console.log('ids', JSON.stringify(ID));
(async () => {
  T.tmpOn(); const m = await T.mockBaslat({ port: T.AYAR.port + 6 });
  let p = await T.cdp().open({ width: 1280, height: 720 });
  const D = '(Sahne.test.durum().oyun)';
  const say = k => p.eval(`${D}.sayac.${k} || 0`);
  const bekle = async (k, n0, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await say(k)) > n0) return true; await T.sleep(60); } return false; };
  const shot = async n => { await p.shot(path.join(OUT, n + '.jpg')); console.log('shot', n); };
  const devam = on => p.eval(`window.__oto = ${on}; window.__otoKur || (window.__otoKur = setInterval(() => { if (!window.__oto) return; const k = Kabuk.son, d = k.durum(); if (d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 80)); 1`);
  const bosta = () => p.eval('Kabuk.son.test.bosta(240000).then(() => 1, e => String(e))');
  try {
    m.ayar({ balance: 100000 * 1e6 });
    await p.goto(m.url({ mute: 1 }));
    await p.until(`!!document.querySelector('[data-ui="intro-cards"]') || window.__hata`, 40000); await T.sleep(4000);
    await shot('01-karsilama');
    await p.eval(`Kabuk.son.eylem('introContinue')`); await p.until('window.__hazir || window.__hata', 40000); await T.sleep(4500);
    await shot('02-bosta');
    if (process.env.YALNIZ_BONUS) { m.ayar({ force: { base: ID.bonus } }); const g0 = await say('giris'); await p.eval('Kabuk.son.spin()'); if (await bekle('giris', g0, 30000)) { await T.sleep(2200); await shot('05-bonus-giris'); } return; }
    // a line win
    m.ayar({ force: { base: ID.kazanc } }); let n = await say('satir'); await p.eval('Kabuk.son.spin()');
    if (await bekle('satir', n, 20000)) { await T.sleep(350); await shot('03-kazanc'); }
    await devam(true); await bosta(); await devam(false);
    // cleavers planted on a base spin (the signature event)
    m.ayar({ force: { base: ID.satir } }); n = await say('atis'); await p.eval('Kabuk.son.spin()');
    if (await bekle('atis', n, 20000)) { await T.sleep(500); await shot('04-satir'); }
    await devam(true); await bosta(); await devam(false);
    // bonus entry, then the Weigh-In inside the bonus
    m.ayar({ force: { base: ID.bonus } }); n = await say('giris'); const nt = await say('tartim'); await p.eval('Kabuk.son.spin()');
    if (await bekle('giris', n, 30000)) { await T.sleep(2200); await shot('05-bonus-giris'); }
    await devam(true);
    if (await bekle('tartim', nt, 90000)) { await T.sleep(450); await shot('06-tartim'); }
    await bosta(); await devam(false);
    // big win
    m.ayar({ force: { base: ID.buyuk } }); await p.eval('Kabuk.son.spin()');
    { const t0 = Date.now(); while (Date.now() - t0 < 30000 && !(await p.eval(`!!${D}.kutlama || Kabuk.son.ui.isOpen('bigwin')`))) await T.sleep(80); }
    await T.sleep(1800); await shot('07-buyuk-kazanc');
    await devam(true); await bosta(); await devam(false);
    // buy menu
    await p.eval(`Kabuk.son.eylem('buy')`); await T.sleep(1200); await shot('08-satin-al');
    await p.close();
    for (const [w, h, ad] of [[390, 844, '09-telefon'], [400, 225, '10-popout']]) {
      p = await T.cdp().open({ width: w, height: h });
      await p.goto(m.url({ mute: 1, giris: 0 })); await p.until('window.__hazir || window.__hata', 40000); await T.sleep(4000);
      await shot(ad); await p.close();
    }
    p = null;
  } finally { if (p) await p.close(); await m.kapat(); T.tmpOff(); process.exit(0); }
})().catch(e => { console.error('FATAL', e); process.exit(1); });
