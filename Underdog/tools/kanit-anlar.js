#!/usr/bin/env node
/* Proof frames of the real game at its key moments, on the manual clock (the stage stepped, CSS animations stepped):
     node tools/kanit-anlar.js [an ...] [--out <folder>] [--kod AW17] [--port 8615]
   Moments: bosta spin kazanc buyuk-kazanc bonus-giris bonus mystery gizli dikey alim-menu replay maskot-<state>...
   Rounds are found with the engine (never by spinning). Frames: <out>/<KOD>-oyun-<an>.jpg (default out: orkestra/kanit).
   One headless browser through kits/tools/cdp.js; mock RGS on its own port; everything closed and removed at the end. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 5), KOD = A.kod || 'AW17';
const OUT = path.resolve(A.out || path.join(ROOT, '..', '..', 'orkestra', 'kanit'));
const E = require(path.join(ROOT, 'engine.js')), S = 1000000;
const ev = (b, t) => b.events.filter(e => e.type === t);
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const ID = {
  kemik: kimlikBul('base', b => sade(b) && ev(b, 'bones').length === 1 && ev(b, 'bones')[0].grabs.length >= 2 && ev(b, 'win').length === 1 && b.payoutMultiplier >= 300 && b.payoutMultiplier < 2000),
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 5000 && ev(b, 'bones').length === 1, 300000),
  dinner: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'dinner') && b.payoutMultiplier > 1500 && b.payoutMultiplier < 8000),
  leash: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'leash') && b.payoutMultiplier < E.WINCAP),
  myDinner: kimlikBul('mystery', b => b.events[0].kind === 'frenzy'),
  // v0.3.0: a Mystery spin whose first two BONUS stop on reels 1-3, so reels 4-5 run in anticipation (the third lands late)
  myBek: kimlikBul('mystery', b => { if (b.events[0].kind !== 'dinner') return false; const r = b.events.find(e => e.type === 'reveal'), cs = r.board.map((col, c) => col.includes('S') ? c : -1).filter(c => c >= 0); return cs.length === 3 && cs[1] <= 2 && b.payoutMultiplier < 20000; }),
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5 && b.payoutMultiplier < 100),   // at bet 0.10: a sub-cent payout
};
const ANLAR = ['bosta', 'spin', 'kazanc', 'buyuk-kazanc', 'bonus-giris', 'bonus', 'mystery', 'gizli', 'dikey', 'alim-menu', 'replay', 'altsent', 'v030-kazanc', 'v030-mystery-spin', 'v030-bonus-toplam'];
const sec = A._.length ? A._ : ANLAR;
let p, mock;
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function ac(q, w, h) {
  await p.size(w || 1280, h || 720, false);
  const prm = Object.assign({ sessionID: 'k' + Date.now() % 1e6, rgs_url: '127.0.0.1:' + mock.port, currency: 'USD', lang: 'en', clock: 'manual', hizli: 1, giris: 0, mute: 1 }, q || {});
  for (const k of Object.keys(prm)) if (prm[k] === null) delete prm[k];
  await p.goto('http://127.0.0.1:' + mock.port + '/index.html?' + Object.entries(prm).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'));
  if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
  const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
  await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 40)`);
  await adim(800);
}
async function kadar(expr, maxMs, step) { for (let t = 0; t < (maxMs || 20000); t += (step || 50)) { if (await p.eval(`!!(${expr})`)) return true; await adim(step || 50); } return false; }
const cek = async ad => { const f = path.join(OUT, KOD + '-oyun-' + ad + '.jpg'); await p.shot(f); console.log('frame ' + f); return f; };
const cek2 = async ad => { const f = path.join(OUT, KOD + '-' + ad + '.jpg'); await p.shot(f); console.log('frame ' + f); return f; };   // v0.3.0 frames: <KOD>-v030-*.jpg
const yeni = cfg => { mock.sifirla(true); mock.ayar(Object.assign({ balance: 100000 * S }, cfg || {})); };

const AN = {
  async bosta() { yeni(); await ac(); await adim(3000); console.log('kutu ' + JSON.stringify(await p.eval('Sahne.test.durum().oyun.kutu'))); await cek('bosta'); },
  async spin() { yeni({ force: { base: ID.kemik } }); await ac(); p.eval('Kabuk.son.spin()'); await kadar('(Sahne.test.durum().oyun.sayac.olay.reveal || 0) >= 1', 20000, 30); await adim(380); await cek('spin'); },
  async kazanc() {
    yeni({ force: { base: ID.kemik } }); await ac(); p.eval('Kabuk.son.spin()');
    await kadar('Sahne.test.durum().oyun.sayac.ses.mult_stamp >= 1', 30000, 40); await adim(120); await cek('kazanc');
  },
  async 'buyuk-kazanc'() {
    yeni({ force: { base: ID.buyuk } }); await ac({ hizli: 0 }); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()');
    await kadar("Kabuk.son.ui.isOpen('bigwin')", 40000, 60); await adim(1600); await cek('buyuk-kazanc');
  },
  async 'bonus-giris'() {
    yeni({ force: { base: ID.dinner } }); await ac(); p.eval('Kabuk.son.spin()');
    await kadar('Sahne.test.durum().oyun.sayac.gecis >= 1', 40000, 40); await adim(330); await cek('bonus-giris');
  },
  async bonus() {
    yeni({ force: { base: ID.dinner } }); await ac(); p.eval('Kabuk.son.spin()');
    await kadar("Sahne.test.durum().oyun.bonus === 'dinner'", 40000, 60); await adim(1200);
    await kadar('Sahne.test.durum().oyun.sayac.kapma >= 2', 40000, 40); await adim(260); await cek('bonus');
  },
  async mystery() {
    yeni({ force: { mystery: ID.myDinner } }); await ac();
    await p.eval(`(async () => { const k = Kabuk.son; k.eylem('featureAsk', { id: 'mystery' }); await new Promise(r => setTimeout(r, 200)); k.eylem('confirmOk', { id: 'mystery' }); await new Promise(r => setTimeout(r, 150)); k.ui.closeAll(); })()`);
    await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()');
    await kadar('Sahne.test.durum().oyun.sayac.olay.mystery >= 1', 20000, 40); await adim(800); await cek('mystery');
    await p.eval('window.__tut = false');
  },
  async gizli() {
    yeni({ force: { base: ID.leash } }); await ac(); p.eval('Kabuk.son.spin()');
    await kadar("Sahne.test.durum().oyun.bonus === 'leash'", 60000, 60); await adim(1500);
    await kadar('Sahne.test.durum().oyun.sayac.ses.mult_stamp >= 1', 60000, 40); await adim(100); await cek('gizli');
  },
  async dikey() {
    yeni({ force: { base: ID.kemik } }); await ac({}, 720, 1280); await adim(2500); await cek('dikey');
    await ac({}, 390, 844); await adim(2000); await cek('dikey-390');
  },
  async 'alim-menu'() { yeni(); await ac(); await p.eval(`document.querySelector('[data-ui="bar-buy"]').click()`); await adim(700); await cek('alim-menu'); },
  // the lowest bet level (0.10) and a round the engine found paying a sub-cent amount: bar WIN and BALANCE in full
  async altsent() {
    yeni({ force: { base: ID.kurus }, defaultBetLevel: 0.1 * S }); await ac(); p.eval('Kabuk.son.spin()');
    await kadar('Sahne.test.durum().oyun.sayac.tur >= 1 && Sahne.test.durum().oyun.mesgul === false', 20000, 60); await adim(900);
    console.log('altsent bar', await p.eval(`['bar-win-value','bar-balance-value','bar-bet-value'].map(n => (document.querySelector('[data-ui="' + n + '"]') || {}).textContent)`));
    await cek('altsent');
  },
  // ---- v0.3.0 frames (orkestra/kanit27/<KOD>-v030-*.jpg): the gauge off the board, the Mystery spin, the bonus total card
  async 'v030-kazanc'() {
    yeni({ force: { base: ID.kemik } }); await ac(); p.eval('Kabuk.son.spin()');
    await kadar('Sahne.test.durum().oyun.sayac.ses.mult_stamp >= 1', 30000, 40); await adim(420);
    console.log('v030-kazanc gauge', JSON.stringify(await p.eval('Sahne.test.durum().oyun.gosterge')), await p.eval('Sahne.test.durum().oyun.serit'));
    await cek2('v030-kazanc');
  },
  async 'v030-mystery-spin'() {
    yeni({ force: { mystery: ID.myBek } }); await ac();
    await p.eval(`(async () => { const k = Kabuk.son; k.eylem('featureAsk', { id: 'mystery' }); await new Promise(r => setTimeout(r, 200)); k.eylem('confirmOk', { id: 'mystery' }); await new Promise(r => setTimeout(r, 150)); k.ui.closeAll(); })()`);
    await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()');
    await kadar('SahneOyun.tahta.durum().sayac.beklenti >= 2', 30000, 30); await adim(350);
    console.log('v030-mystery-spin', JSON.stringify({ kart: await p.eval("Kabuk.son.ui.isOpen('mystery')"), beklenti: await p.eval('SahneOyun.tahta.durum().sayac.beklenti') }));
    await cek2('v030-mystery-spin');
    await p.eval('window.__tut = false');
  },
  async 'v030-bonus-toplam'() {
    yeni({ force: { base: ID.dinner } }); await ac(); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()');
    await kadar("Kabuk.son.durum().bekleyen === 'bonusintro'", 40000, 60); await p.eval("Kabuk.son.eylem('continue', { of: 'bonusintro' })");
    await kadar("Kabuk.son.ui.isOpen('bonustotal')", 120000, 80); await adim(Number(A.toplamMs || 700));
    console.log('v030-bonus-toplam', await p.eval(`(document.querySelector('[data-ui="bonustotal-amount"]') || document.querySelector('[data-ui^="bonustotal"]') || {}).textContent`));
    await cek2('v030-bonus-toplam');
    await p.eval('window.__tut = false');
  },
  async replay() {
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.kazanc, amount: 1 * S, currency: 'USD', sessionID: null, rgs_url: '127.0.0.1:' + PORT });
    await adim(600); await cek('replay');
  },
};

(async () => {
  for (const s of sec) if (!AN[s]) { console.error('unknown moment ' + s + ' (' + ANLAR.join(' ') + ')'); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true }); tmpOn(); let kotu = 0;
  console.log('ids', JSON.stringify(ID));
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { try { await AN[s](); } catch (e) { kotu++; console.error(s + ': ' + (e && e.message || e)); } if (p.errors.length) { console.error(s + ' page errors: ' + p.errors.splice(0).slice(0, 3).join(' | ')); kotu++; } }
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  process.exit(kotu ? 1 : 0);
})();
