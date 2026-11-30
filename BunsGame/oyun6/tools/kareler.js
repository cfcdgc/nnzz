#!/usr/bin/env node
/* Proof frames of the real game on the mock RGS (one headless browser through kits/tools/cdp.js, rounds found by the engine,
   never by spinning):   node tools/kareler.js [ad ...] [--port 8635] [--out <folder>] [--kod BG6]
   Frames (default: all): bosta spin kazanc buyuk-kazanc bonus-giris bonus mystery gizli dikey dikey-390 alim-menu replay maskot-*
   Output: <out>/<kod>-oyun-<ad>.jpg (default out: <root>/orkestra/kanit). The manual clock (clock=manual) is stepped, so a
   frame shows the same moment on every run.                                                                            */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 5), KOD = A.kod || 'BG6';
const OUT = path.resolve(A.out || path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit'));
const E = require(path.join(ROOT, 'engine.js'));
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const ID = {
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0 && b.events[0].value < 10),
  carpan: kimlikBul('base', b => sade(b) && b.events.some(e => e.type === 'win' && e.lines.some(l => l.mult >= 5)) && b.payoutMultiplier < 1500),
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 5000 && b.payoutMultiplier < 15000, 200000),
  iou: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'iou') && b.events.some(e => e.type === 'ledger' && e.add != null)),
  tag: kimlikBul('tag', b => b.payoutMultiplier < 30000),
  paid: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'paid') && b.payoutMultiplier < 200000),
  mystery: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'tag')),
  myIou: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'iou')),
  // sub-cent at the lowest bet (0.10): a plain win, a big win and a bonus whose multiplier ends in 5 hundredths
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5 && b.payoutMultiplier < 200),
  kurusBuyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5 && b.payoutMultiplier >= 2000 && b.payoutMultiplier < 15000, 200000),
  kurusBonus: kimlikBul('base', b => !sade(b) && b.payoutMultiplier % 10 === 5 && b.payoutMultiplier < 10000, 200000),
};
let p, mock;
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function ac(q, w, h) {
  if (w) await p.size(w, h, false);
  const u = new URL(mock.url(Object.assign({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }, q))); for (const [k, v] of [...u.searchParams]) if (v === 'null') u.searchParams.delete(k);
  await p.goto(u.toString());
  if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
  const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
  await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
  await adim(1200);
}
const kare = async ad => { const f = path.join(OUT, KOD + (/^mystery-/.test(ad) ? '-' : '-oyun-') + ad + '.jpg'); await p.shot(f); console.log(f); return f; };
// step the clock until a condition holds (max ms of game time)
async function kadar(expr, ms, step) { for (let t = 0; t < ms; t += (step || 50)) { if (await p.eval(expr)) return true; await adim(step || 50); } return !!await p.eval(expr); }
const spinle = () => p.eval('Kabuk.son.spin()').catch(() => {});

const KARE = {
  async bosta() { mock.sifirla(true); await ac({}, 1280, 720); await adim(2500); await kare('bosta');
    // board geometry in 1280x720 px for orkestra/referans/bizim-fark-olcum.py (outer = painted frame, inner = cell area)
    const g = JSON.parse(await p.eval(`JSON.stringify({ tk: SahneOyun.tahtaKutu(), dpr: devicePixelRatio, w: innerWidth, h: innerHeight })`)), k = g.tk.olcek;
    const geo = { dis: [g.tk.x, g.tk.y, g.tk.x + g.tk.w, g.tk.y + g.tk.h].map(Math.round), ic: [g.tk.x + 27.5 * k, g.tk.y + 37 * k, g.tk.x + 597.5 * k, g.tk.y + 493 * k].map(Math.round), olcek: k, ekran: [g.w, g.h] };
    fs.writeFileSync(path.join(ROOT, 'qa', 'kanit', 'geometri.json'), JSON.stringify(geo) + '\n'); console.log('geometri', JSON.stringify(geo)); },
  async spin() { mock.sifirla(true); mock.ayar({ force: { base: ID.carpan } }); await ac({}, 1280, 720); spinle(); await adim(700); await kare('spin'); },
  async kazanc() { mock.sifirla(true); mock.ayar({ force: { base: ID.carpan } }); await ac({}, 1280, 720); spinle();
    await kadar('SahneOyun.sayac.olay.win >= 1', 8000); await adim(1700); await kare('kazanc'); },
  async 'buyuk-kazanc'() { mock.sifirla(true); mock.ayar({ force: { base: ID.buyuk } }); await ac({ hizli: 0 }, 1280, 720); await p.eval('window.__tut = true'); spinle();
    await kadar(`Kabuk.son.ui.isOpen('bigwin')`, 15000); await adim(1500); await kare('buyuk-kazanc'); await p.eval('window.__tut = false'); },
  async 'bonus-giris'() { mock.sifirla(true); mock.ayar({ force: { base: ID.iou } }); await ac({}, 1280, 720); await p.eval('window.__tut = true'); spinle();
    await kadar(`Kabuk.son.durum().bekleyen === 'bonusintro'`, 20000); await adim(400); await kare('bonus-giris'); await p.eval('window.__tut = false'); },
  async bonus() { mock.sifirla(true); mock.ayar({ force: { base: ID.iou } }); await ac({}, 1280, 720); spinle();
    await kadar('SahneOyun.durum.bonus === true && (SahneOyun.sayac.olay.ledger || 0) >= 2', 40000); await adim(600); await kare('bonus'); },
  // Mystery Ticket without a card (v0.2.0): 5 frames per outcome (3 / 4 / 5 tickets): 2 tickets on reels 1-2, a later reel under
  // anticipation, the count running on the board, the count done, the bonus card. Output <kod>-mystery-<n>-<k>.jpg (sheet: kanit30)
  async mystery() {
    for (const [n, id] of [[3, ID.myIou], [4, ID.mystery], [5, ID.paid]]) {
      mock.sifirla(true); mock.ayar({ force: { mystery: id } }); await ac({}, 1280, 720); await p.eval('window.__tut = true');
      await p.eval(`Kabuk.son.ozellik('mystery')`); await adim(300); await p.eval(`Kabuk.son.eylem('confirmOk', { id: 'mystery' })`); await adim(300); await p.eval(`Kabuk.son.ui.closeAll()`);
      await p.eval(`window.__durdu = []; window.__ant = []; SahneOyun.tahta.dinle('makaraDurdu', e => window.__durdu.push(e.c)); SahneOyun.tahta.dinle('beklenti', e => { if (e.acik) window.__ant.push(e.c); })`);
      spinle();
      await kadar('window.__durdu.length >= 2', 15000, 20); await adim(120); await kare('mystery-' + n + '-1');
      await kadar('window.__ant.includes(4) || window.__durdu.length >= 4', 20000, 20); await adim(500); await kare('mystery-' + n + '-2');
      await kadar('(SahneOyun.sayac.bonusSay || 0) >= 2', 20000, 20); await adim(120); await kare('mystery-' + n + '-3');
      await kadar('(SahneOyun.sayac.bonusSay || 0) >= ' + n, 20000, 20); await adim(260); await kare('mystery-' + n + '-4');
      await kadar(`Kabuk.son.durum().bekleyen === 'bonusintro'`, 20000); await adim(1600); await kare('mystery-' + n + '-5');
      await p.eval('window.__tut = false');
    }
  },
  // social mode (stake.us, XGC): a win with the loupe tag on the board, then the hidden bonus scene: the canvas shows numbers only
  async sosyal() { mock.sifirla(true); mock.ayar({ force: { base: ID.carpan }, currency: 'XGC' }); await ac({ social: 'true', currency: 'XGC' }, 1280, 720); spinle();
    await kadar('SahneOyun.sayac.olay.win >= 1', 8000); await adim(1700); await kare('sosyal'); },
  async gizli() { mock.sifirla(true); mock.ayar({ force: { mystery: ID.paid } }); await ac({}, 1280, 720);
    await p.eval(`Kabuk.son.ozellik('mystery')`); await adim(300); await p.eval(`Kabuk.son.eylem('confirmOk', { id: 'mystery' })`); await adim(300); spinle();
    await kadar('SahneOyun.durum.tur === "paid" && (SahneOyun.sayac.olay.fsSpin || 0) >= 3', 50000); await adim(900); await kare('gizli'); },
  async teklif() { mock.sifirla(true); mock.ayar({ force: { offer: kimlikBul('offer', b => b.payoutMultiplier < 10000) } }); await ac({}, 1280, 720);
    await p.eval(`Kabuk.son.ozellik('offer')`); await adim(300); await p.eval(`Kabuk.son.eylem('confirmOk', { id: 'offer' })`); await adim(300); await p.eval(`Kabuk.son.ui.closeAll()`); spinle();
    await kadar('SahneOyun.sayac.olay.win >= 1', 15000); await adim(1500); await kare('teklif'); },
  async tag() { mock.sifirla(true); mock.ayar({ force: { tag: ID.tag } }); await ac({}, 1280, 720);
    await p.eval(`document.querySelector('[data-ui="bar-buy"]').click()`); await adim(400); await p.eval(`document.querySelector('[data-ui="buy-item"][data-id="tag"] [data-ui="buy-item-action"]').click()`); await adim(300); await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`);
    await kadar('SahneOyun.durum.tur === "tag" && (SahneOyun.sayac.olay.fsSpin || 0) >= 4', 50000); await adim(1800); await kare('tag'); },
  async dikey() { mock.sifirla(true); mock.ayar({ force: { base: ID.carpan } }); await ac({}, 720, 1280); await adim(2000); await kare('dikey'); },
  async 'dikey-390'() { mock.sifirla(true); await ac({}, 390, 844); await adim(2000); await kare('dikey-390'); },
  async 'alim-menu'() { mock.sifirla(true); await ac({}, 1280, 720); await p.eval(`document.querySelector('[data-ui="bar-buy"]').click()`); await adim(900); await kare('alim-menu'); },
  // sub-cent payouts in full at bet 0.10 ($0.145 never $0.14): bar win, balance, big-win card, bonus total card, replay card
  async 'alt-sent'() {
    const S = 1000000, bet = 0.1 * S, out = {}, ui = n => p.eval(`(e => e ? (e.getAttribute('aria-label') || e.textContent.trim()) : null)(document.querySelector('[data-ui="${n}"]'))`);
    const tutar = id => (E.playRound('base', id).payoutMultiplier * bet / 100 / S);
    const bekle = async (expr, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.eval(expr)) return true; await adim(100); } return false; };
    mock.sifirla(true); mock.ayar({ force: { base: ID.kurus }, defaultBetLevel: bet }); await ac({}, 1280, 720); spinle();
    await bekle(`(window.__oyun || {}).kanca && __oyun.kanca.includes('final')`, 30000); await adim(1500);
    out.kazanc = { id: ID.kurus, rgs: tutar(ID.kurus), bar: await ui('bar-win-value'), bakiye: await ui('bar-balance-value'), bakiyeRgs: (await p.eval('Kabuk.son.durum().balance')) / S };
    await kare('altsent');
    mock.sifirla(true); mock.ayar({ force: { base: ID.kurusBuyuk }, defaultBetLevel: bet }); await ac({ hizli: 0 }, 1280, 720); await p.eval('window.__tut = true'); spinle();
    await kadar(`Kabuk.son.ui.isOpen('bigwin')`, 20000);
    // the shell counts in real time: step the stage and wait until the card holds its final, exact amount
    const bekleMetin = async (ad, hedef, ms) => { const t0 = Date.now(); let v = null; while (Date.now() - t0 < ms) { v = await ui(ad); if (v === hedef) return v; await adim(100); await sleep(150); } return v; };
    const dolar = x => '$' + x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
    out.buyuk = { id: ID.kurusBuyuk, rgs: tutar(ID.kurusBuyuk), kart: await bekleMetin('bigwin-amount', dolar(tutar(ID.kurusBuyuk)), 60000) }; await kare('alt-sent-buyuk'); await p.eval('window.__tut = false');
    // the balance after the round, once the card is gone (chief's rule 26 Nov: the balance keeps every RGS decimal too)
    await bekle(`(window.__oyun || {}).kanca && __oyun.kanca.includes('final') && !Kabuk.son.ui.isOpen('bigwin')`, 60000); await adim(800);
    out.buyuk.bakiyeRgs = (await p.eval('Kabuk.son.durum().balance')) / S; out.buyuk.bakiye = await bekleMetin('bar-balance-value', dolar(out.buyuk.bakiyeRgs), 20000);
    mock.sifirla(true); mock.ayar({ force: { base: ID.kurusBonus }, defaultBetLevel: bet }); await ac({ hizli: 0 }, 1280, 720); spinle();
    let toplam = null; for (let t = 0; t < 400 && toplam == null; t++) { await adim(300); if (await p.eval(`Kabuk.son.ui.isOpen('bonustotal')`)) { await p.eval('window.__tut = true'); toplam = await bekleMetin('bonustotal-amount', dolar(tutar(ID.kurusBonus)), 60000); } }
    out.bonus = { id: ID.kurusBonus, rgs: tutar(ID.kurusBonus), kart: toplam, bakiyeKartta: await ui('bar-balance-value') }; if (toplam != null) await kare('alt-sent-bonus'); await p.eval('window.__tut = false');
    await bekle(`(window.__oyun || {}).kanca && __oyun.kanca.includes('final') && !Kabuk.son.ui.isOpen('bonustotal')`, 60000); await adim(800);
    out.bonus.bakiyeRgs = (await p.eval('Kabuk.son.durum().balance')) / S; out.bonus.bakiye = await bekleMetin('bar-balance-value', dolar(out.bonus.bakiyeRgs), 20000);
    mock.sifirla(true); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.kurus, amount: bet, currency: 'USD', sessionID: null }, 1280, 720); await adim(800);
    out.replay = { id: ID.kurus, bakiye: await ui('bar-balance-value'), satirlar: JSON.parse(await p.eval(`JSON.stringify([...document.querySelectorAll('[data-ui="replay-row"]')].map(r => r.textContent.split(String.fromCharCode(10)).join(' ').trim()))`)) };
    await kare('alt-sent-replay');
    const f = path.join(ROOT, 'qa', 'kanit', 'alt-sent.json'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out));
  },
  async replay() { mock.sifirla(true); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.carpan, amount: 1000000, currency: 'USD', sessionID: null }, 1280, 720); await adim(800); await kare('replay'); },
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const sec = A._.length ? A._ : Object.keys(KARE);
  console.log('ids', JSON.stringify(ID));
  tmpOn(); let kod = 0;
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const ad of sec) { try { await KARE[ad](); } catch (e) { kod = 1; console.error('FAIL ' + ad + ': ' + String(e && e.message || e).split('\n')[0]); } if (p.errors.length) { console.error('page errors (' + ad + '): ' + p.errors.splice(0).slice(0, 4).join(' | ')); kod = 1; } }
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  process.exit(kod);
})();
