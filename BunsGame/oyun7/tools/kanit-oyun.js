#!/usr/bin/env node
/* Proof frames of the whole game for the orchestra (real stage, real clock, mock RGS, rounds found by the engine):
     node tools/kanit-oyun.js [ad ...] [--kod BG7] [--out <folder>]
   Frames: bosta spin kazanc tumble buyuk-kazanc bonus-giris bonus mystery (+ mystery-giris) gizli dikey alim-menu replay altsent altsent-kart kademe dokun
   -> <out>/<KOD>-oyun-<ad>.jpg (default out: <root>/orkestra/kanit). One headless browser through kits/tools/cdp.js. */
'use strict';
const path = require('path'), fs = require('fs');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep } = require('./ortak.js');
const A = args(), KOD = A.kod || 'BG7', OUT = path.resolve(A.out || path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit')), PORT = +(A.port || AYAR.port + 6);
const E = require(path.join(ROOT, 'engine.js'));
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const ID = {
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0),
  carpan: kimlikBul('base', b => sade(b) && b.events.some(e => e.type === 'spinEnd' && e.mult >= 3) && b.payoutMultiplier < 2000, 20000),
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000, 200000),
  bonus: kimlikBul('base', b => !sade(b) && b.payoutMultiplier >= 1500 && b.payoutMultiplier < 8000),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5),
  buyukKurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000 && b.payoutMultiplier % 10 === 5, 200000),
  epik: kimlikBul('roll', b => b.payoutMultiplier >= 20000 && b.payoutMultiplier < E.WINCAP),
  mile: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'mile') && b.payoutMultiplier < E.WINCAP),
};
const HEPSI = ['bosta', 'spin', 'kazanc', 'tumble', 'buyuk-kazanc', 'bonus-giris', 'bonus', 'mystery', 'gizli', 'dikey', 'alim-menu', 'replay', 'altsent', 'altsent-kart', 'kademe', 'dokun'];
const sec = A._.length ? A._ : HEPSI;
let p, mock;
const J = async e => JSON.parse(await p.eval(`JSON.stringify(${e})`));
const shot = async ad => { const f = path.join(OUT, KOD + '-oyun-' + ad + '.jpg'); await p.shot(f); console.log('kanit-oyun: ' + path.basename(f)); return f; };
async function ac(q) {
  await p.goto(mock.url(Object.assign({ hizli: 0, giris: 0, mute: 1 }, q)));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
  await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 60)`);
  await sleep(1200);
}
const bosta = ms => p.eval(`Kabuk.son.test.bosta(${ms || 120000}).then(() => true, e => String(e))`);
const kadar = (e, ms) => p.until(e, ms || 30000);
const satinAl = async id => { await p.eval(`Kabuk.son.eylem('buyAsk', { id: '${id}' })`); await sleep(300); await p.eval(`Kabuk.son.eylem('confirmOk', { id: '${id}' })`); await sleep(300); await p.eval('Kabuk.son.ui.closeAll()'); };
const ADIM = {
  async bosta() { mock.sifirla(true); await ac(); await sleep(2500); await shot('bosta');
    // the board boxes of this frame for tools/k6-kiyas.py (bizim-fark-olcum.py: outer = billboard, inner = symbol grid)
    const k = await J('SahneOyun.kutu()'), b = r => ({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h });
    fs.writeFileSync(path.join(ROOT, 'qa', 'kanit', 'k6-kutu.json'), JSON.stringify({ tahta: b(k.tahta), izgara: b(k.izgara), hucre: k.hucre }, null, 1)); },
  async spin() { mock.sifirla(true); mock.ayar({ force: { base: ID.kayip } }); await ac(); p.eval('Kabuk.son.spin()'); await sleep(330); await shot('spin'); await bosta(); },
  async kazanc() { mock.sifirla(true); mock.ayar({ force: { base: ID.carpan } }); await ac(); p.eval('Kabuk.son.spin()');
    await kadar('Sahne.test.durum().oyun.sayac.ucus >= 5', 30000); await sleep(120); await shot('kazanc'); await bosta(); },
  async tumble() { mock.sifirla(true); mock.ayar({ force: { base: ID.carpan } }); await ac(); p.eval('Kabuk.son.spin()');   // v1.1.0: the first refill falling in
    await kadar('(Sahne.test.durum().oyun.sayac.olay.tumble || 0) >= 1', 30000); await sleep(140); await shot('tumble'); await bosta(); },
  async 'buyuk-kazanc'() { mock.sifirla(true); mock.ayar({ force: { base: ID.buyuk } }); await ac(); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()');
    await kadar("Kabuk.son.ui.isOpen('bigwin')", 60000); await sleep(1800); await shot('buyuk-kazanc'); await p.eval('window.__tut = false'); await bosta(); },
  async 'bonus-giris'() { mock.sifirla(true); mock.ayar({ force: { base: ID.bonus } }); await ac(); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()');
    await kadar("Kabuk.son.durum().bekleyen === 'bonusintro'", 60000); await sleep(700); await shot('bonus-giris');
    await p.eval('window.__tut = false'); await kadar('Kabuk.son.test.R && Kabuk.son.test.R.fsSpins >= 3', 90000);
    await kadar('Sahne.test.durum().oyun.top.durum === "don" || Sahne.test.durum().oyun.sayac.ucus > 0 && SahneOyun.top.k.durum !== "idle"', 60000); await sleep(150); await shot('bonus'); await bosta(); },
  // v1.2.0: no Mystery card. 'mystery' = the buy spin's BONUS counted on the board (the outcome), 'mystery-giris' = the bonus card that follows
  async mystery() { mock.sifirla(true); mock.ayar({ force: { mystery: ID.mile }, balance: 100000 * 1e6 }); await ac(); await satinAl('mystery');
    const n = [...E.playRound('mystery', ID.mile).events.find(e => e.type === 'reveal').board].filter(c => c === 'S').length;
    await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()'); await kadar('Sahne.test.durum().oyun.sayac.bonusSay >= ' + n, 60000); await sleep(150); await shot('mystery');
    await kadar("Kabuk.son.durum().bekleyen === 'bonusintro'", 60000); await sleep(900); await shot('mystery-giris');
    await p.eval('window.__tut = false'); await kadar('Sahne.test.durum().oyun.palet === "mile" && Kabuk.son.test.R && Kabuk.son.test.R.fsSpins >= 2', 90000);
    await kadar('Sahne.test.durum().oyun.sayac.ucus > 0 && SahneOyun.top.cikartmalar.length > 3', 90000); await sleep(200); await shot('gizli'); await p.eval('Kabuk.son.gec()'); await bosta(); },
  async dikey() { mock.sifirla(true); mock.ayar({ force: { base: ID.carpan } }); await ac(); await p.size(720, 1280, false); await kadar('innerWidth === 720 && innerHeight === 1280', 8000); await sleep(800); p.eval('Kabuk.son.spin()');
    await kadar('Sahne.test.durum().oyun.sayac.ucus >= 5', 30000); await sleep(150); await shot('dikey'); await bosta(); await p.size(1280, 720, false); },
  async altsent() { mock.sifirla(true); mock.ayar({ force: { base: ID.kurus }, defaultBetLevel: 0.1 * 1e6 }); await ac(); p.eval('Kabuk.son.spin()'); await bosta(); await sleep(500); await shot('altsent'); },
  async 'altsent-kart'() { mock.sifirla(true); mock.ayar({ force: { base: ID.buyukKurus }, defaultBetLevel: 0.1 * 1e6 }); await ac(); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()');
    await kadar("Kabuk.son.ui.isOpen('bigwin')", 60000); const v = '$' + (E.playRound('base', ID.buyukKurus).payoutMultiplier / 1000).toFixed(3);
    await kadar(`(() => { const e = document.querySelector('[data-ui="bigwin-amount"]'); return (e.getAttribute('aria-label') || e.textContent).replace(/\\s+/g, '') === '${v}'; })()`, 20000); await sleep(150); await shot('altsent-kart');
    await p.eval('window.__tut = false'); await bosta(); },
  async kademe() { mock.sifirla(true); mock.ayar({ force: { roll: ID.epik }, balance: 100000 * 1e6 }); await ac(); await satinAl('roll'); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()');
    await kadar('Sahne.test.durum().oyun.ucus > 1.5', 120000); await sleep(100); await shot('kademe'); await p.eval('window.__tut = false'); await bosta(180000); await p.eval(`document.querySelector('[data-ui="bar-buy"]').click()`); },
  async dokun() { mock.sifirla(true); await ac(); const n = await J(`(() => { const b = SahneOyun.maskotKutu(), c = Sahne.app.renderer.canvas.getBoundingClientRect(); return { x: c.left + b.x + b.w * 0.5, y: c.top + b.y + b.h * 0.55 }; })()`);
    await p.eval(`document.elementFromPoint(${n.x}, ${n.y}).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: ${n.x}, clientY: ${n.y} }))`); await sleep(350); await shot('dokun'); },
  async 'alim-menu'() { mock.sifirla(true); await ac(); await p.eval(`document.querySelector('[data-ui="bar-buy"]').click()`); await sleep(900); await shot('alim-menu'); },
  async replay() { mock.sifirla(true); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.carpan, amount: 1e6, currency: 'USD', sessionID: undefined, rgs_url: '127.0.0.1:' + PORT });
    await kadar("Kabuk.son.ui.isOpen('replay')", 20000); await sleep(600); await shot('replay'); },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); tmpOn(); let kotu = 0;
  try {
    mock = await mockBaslat({ port: PORT });
    const u = mock.url; mock.url = q => { const s = u(q); return q && q.replay ? s.replace(/sessionID=[^&]*&?/, '') : s; };
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { if (s === 'gizli' || s === 'bonus') continue; try { await ADIM[s](); } catch (e) { kotu++; console.error('kanit-oyun: ' + s + ' FAILED ' + (e && e.message || e)); } if (p.errors.length) console.error('page errors: ' + p.errors.splice(0).slice(0, 3).join(' | ')); }
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  process.exit(kotu ? 1 : 0);
})();
