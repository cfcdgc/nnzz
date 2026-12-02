#!/usr/bin/env node
/* Görsel denetim kapısı çekimleri (studio-kit/gorsel-denetim/GORSEL-DENETIM.md), the real game on the mock RGS, manual clock:
     node tools/denetim.js [--out qa/denetim]
   Two sizes: 1920x990 (the owner's screen) and 390x844 (phone). States: idle; a winning spin 0 / 1 / 3 s after it ends;
   every bonus entry (start, peak, after the press); the Mystery spin (2 padlocks in columns 1-2, the tension, the result:
   blank and Gold Fillings); the Mystery Open Wide extra spin (300x); big win; every pose of the mascot.
   Every element on screen is also cropped 1:1 (mascot, chains, lantern, gold piles, logo, the board's edges, both ends of
   the bar), with bounds read from the Pixi tree (never guessed). Rounds are the engine's (fixed ids), never a random spin. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), OUT = path.resolve(A.out || path.join(ROOT, 'qa', 'denetim'));
const S = 1000000;
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const ID = {
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 300 && b.payoutMultiplier < 3000 && b.events.some(e => e.type === 'bite' && e.teeth.some(v => v >= 10))),
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 3000, 200000),
  feed: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'feed') && b.payoutMultiplier >= 1500 && b.payoutMultiplier < 20000),
  bos: kimlikBul('mystery', b => b.events[0].kind === 'none' && b.events[1].locks.length === 2),
  myAltin: kimlikBul('mystery', b => b.events[0].kind === 'gold' && b.payoutMultiplier < 60000 && !b.events.some(e => e.type === 'retrigger')),
  acik: kimlikBul('mystery', b => b.events[0].kind === 'open' && !b.events.some(e => e.type === 'retrigger') && b.events.some(e => e.type === 'overtime')),
};
const BOYUT = [[1920, 990, 'masaustu'], [390, 844, 'telefon']];
let p, mock, B, listem = [];
// the clock moves in 50 ms steps with a turn of the page's event loop between them: chained tweens (the iris: close, wait,
// open) each get their time; one big step would leave them stuck half way (the first capture's c/d frames)
const adim1 = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
const adim = async ms => { for (let t = 0; t < ms; t += 50) await adim1(Math.min(50, ms - t)); };
async function bekle(expr, ms, a) { for (let t = 0; t < (ms || 60000); t += (a || 50)) { if (await p.eval(expr)) return true; await adim(a || 50); } return false; }
async function ac(cfg) {
  mock.sifirla(true); mock.ayar(Object.assign({ balance: 100000 * S }, cfg || {}));
  await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
  const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
  await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 30)`);
  await adim(1500);
}
const al = async mod => { await p.eval(`Kabuk.son.ozellik(${JSON.stringify(mod)})`); await bekle(`Kabuk.son.ui.isOpen('confirm')`, 4000); await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(300); await p.eval('Kabuk.son.ui.closeAll()'); };
const bitti = `(() => { const d = Kabuk.son.durum(); return !d.busy && !d.playing && !d.bekleyen; })()`;
async function kare(ad, not) {
  const f = path.join(OUT, B[2], ad + '.png'); fs.mkdirSync(path.dirname(f), { recursive: true });
  // (audit 3: two phone frames came out one flat colour, the headless compositor had not drawn yet: a flat PNG is tiny, retake)
  await p.shot(f); for (let i = 0; i < 6 && fs.statSync(f).size < 30000; i++) { await adim(50); await p.shot(f); }
  listem.push({ boyut: B[2], ad, dosya: path.relative(OUT, f).replace(/\\/g, '/'), not: not || '' }); return f;
}
// bounds of the named elements, from the Pixi tree (screen px of this viewport)
const SINIR = `(() => { const st = Sahne.app.stage, out = {}, W = innerWidth, H = innerHeight;
  const kutu = o => { const g = o.getBounds(); return [g.x, g.y, g.x + g.width, g.y + g.height]; };
  const ekle = (ad, k) => { if (!k || k[2] - k[0] < 4 || k[3] - k[1] < 4) return; out[ad] = [Math.max(0, Math.floor(k[0]) - 6), Math.max(0, Math.floor(k[1]) - 6), Math.min(W, Math.ceil(k[2]) + 6), Math.min(H, Math.ceil(k[3]) + 6)]; };
  const yuru = (o, f) => { if (!o || o.visible === false) return; f(o); (o.children || []).forEach(c => yuru(c, f)); };
  yuru(st, o => { const tl = (o.texture && (o.texture.label || (o.texture.source && o.texture.source.label))) || '', ad = o.label || '';
    if (ad === 'sandik') ekle('maskot', kutu(o));
    if (ad === 'zincir0' || ad === 'zincir1') ekle(ad === 'zincir0' ? 'zincir-sol' : 'zincir-sag', kutu(o));
    if (ad === 'logo') ekle('logo', kutu(o));
    if (/bg\\/coins1/.test(tl)) ekle('altin-sol', kutu(o));
    if (/bg\\/coins2/.test(tl)) ekle('altin-sag', kutu(o));
    if (/bg\\/lantern/.test(tl)) ekle('fener', kutu(o));
    if (ad === 'duvar0') { const k = kutu(o); ekle('tahta-sol-kenar', [k[0] - 40, k[1] - 30, k[2] + 140, k[3] + 30]); }
    if (ad === 'duvar1') { const k = kutu(o); ekle('tahta-sag-kenar', [k[0] - 140, k[1] - 30, k[2] + 40, k[3] + 30]); } });
  const b = window.__oyun && window.__oyun.bolge && window.__oyun.bolge.bar;
  if (b && b.w > 0) { const u = Math.min(b.w / 2, Math.max(160, b.w * 0.3)); ekle('bar-sol-uc', [b.x - 30, b.y - 30, b.x + u, b.y + b.h + 10]); ekle('bar-sag-uc', [b.x + b.w - u, b.y - 30, b.x + b.w + 30, b.y + b.h + 10]); }
  return JSON.stringify(out); })()`;
const kirpimlar = [];   // { dosya, kutu, ad }
async function kirp(f, onEk, sec) {
  const k = JSON.parse(await p.eval(SINIR));
  for (const [ad, kt] of Object.entries(k)) if (!sec || sec.includes(ad)) kirpimlar.push({ kaynak: f, kutu: kt, hedef: path.join(OUT, 'kirpim', B[2] + '-' + onEk + '-' + ad + '.png') });
  return k;
}
const D = {
  async bosta() { await ac(); await adim(1600); const f = await kare('01-bosta', 'idle'); await kirp(f, 'bosta'); },
  async kazanc() {
    await ac({ force: { base: ID.kazanc } }); p.eval('Kabuk.son.spin()').catch(() => {});
    await adim(300); await bekle(bitti, 120000, 50);
    const f0 = await kare('02-kazanc-bitis-0sn', 'winning spin, the moment it ends'); await kirp(f0, 'kazanc0', ['maskot']);
    await adim(1000); await kare('03-kazanc-bitis-1sn', '1 s after the end');
    await adim(2000); const f3 = await kare('04-kazanc-bitis-3sn', '3 s after the end: the board must be back to normal'); await kirp(f3, 'kazanc3', ['maskot']);
  },
  async buyuk() {
    await ac({ force: { base: ID.buyuk } }); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()').catch(() => {});
    await bekle(`Kabuk.son.ui.isOpen('bigwin')`, 150000, 100); await adim(1800); await kare('05-buyuk-kazanc', 'big win');
  },
  // a bonus entry: start (card just up), peak, after the press (the stage's own transition)
  async girisler() {
    const yap = async (ad, cfg, mod, not) => {
      await ac(cfg); if (mod) await al(mod); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()').catch(() => {});
      await bekle(`Kabuk.son.durum().bekleyen === 'bonusintro'`, 200000, 100);
      await adim(200); await kare(ad + '-a-baslangic', not + ': the bonus card just up');
      await adim(1200); await kare(ad + '-b-doruk', not + ': the card at its peak');
      await p.eval(`Kabuk.son.eylem('continue', { of: 'bonusintro' })`); await adim(600); await kare(ad + '-c-dokun', not + ': 0.6 s after the press');
      await adim(1400); await kare(ad + '-d-dokun-2sn', not + ': 2 s after the press (first free spin)');
    };
    await yap('06-bonus-feeding', { force: { base: ID.feed } }, null, 'Feeding Time from the base game (3 padlocks)');
    await yap('07-bonus-gold-mystery', { force: { mystery: ID.myAltin } }, 'mystery', 'Gold Fillings from the Mystery Chest');
    await yap('08-bonus-openwide-mystery', { force: { mystery: ID.acik } }, 'mystery', 'Open Wide from the Mystery Chest');
  },
  // the Mystery spin's three moments: 2 padlocks in columns 1-2, the tension, the result
  async mystery() {
    const yap = async (ad, id, not, sonuc) => {
      await ac({ force: { mystery: id } }); await al('mystery'); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()').catch(() => {});
      await bekle('(SahneOyun.sesGunluk.lock_land_2 || 0) >= 1', 30000, 20); await adim(80);
      const f1 = await kare(ad + '-1-iki-scatter', not + ': the 2 padlocks of columns 1-2 have landed'); await kirp(f1, ad + '-1', ['maskot']);
      await adim(600); const f2 = await kare(ad + '-2-gerilim', not + ': columns 3-7 turning slowly under tension (dimming <= ~35%)'); await kirp(f2, ad + '-2', ['maskot']);
      await sonuc(); const f3 = await kare(ad + '-3-sonuc', not + ': the result'); await kirp(f3, ad + '-3', ['maskot']);
    };
    await yap('09-mystery-bos', ID.bos, 'blank Mystery', async () => { await p.eval('window.__tut = false'); await bekle(bitti, 60000, 50); await adim(400); });
    await yap('10-mystery-gold', ID.myAltin, 'Mystery -> Gold Fillings', async () => { await bekle('(SahneOyun.sesGunluk.lock_land_3 || 0) >= 2', 30000, 20); await adim(250); });
  },
  // v0.5.0: the Mystery Open Wide extra spin ('+1 SPIN' over the top rows)
  async uzatma() {
    await ac({ force: { mystery: ID.acik } }); await al('mystery'); p.eval('Kabuk.son.spin()').catch(() => {});
    await bekle('(Sahne.test.durum().oyun.sayac.uzatma || 0) > 0', 400000, 50);
    await adim(400); const f = await kare('11-openwide-ek-spin', 'Open Wide under 300x: an extra spin'); await kirp(f, 'uzatma', ['maskot']);
    // this round has 4 extra spins; the sign stands ~1.2 s at each. 12: 1.6 s later, the sign is gone, the extra spin rolls
    await adim(1600); await kare('12-openwide-ek-spin-sonra', '1.6 s later: the sign is gone and the extra spin rolls (this round has 4 extra spins; the sign shows ~1.2 s at each)');
  },
  async maskot() {
    await ac();
    const pozlar = [['idle', 'dinlenme', 0], ['spin', 'spin', 300], ['anticipate', 'gerilim', 500], ['bite_L', 'kalkis', 200], ['bite_L', 'isirik', 150], ['bite', 'isirik-orta', 150], ['bite_R', 'isirik-sag', 150],
      ['lick', 'yalama', 700], ['bonus', 'agiz', 1100], ['react_small', 'tepki-kucuk', 500], ['react_big', 'tepki-buyuk', 1400], ['sad', 'uzgun', 500]];
    for (const [klip, ad, ms] of pozlar) {
      if (klip !== 'idle') { await p.eval(`SahneOyun.maskot.tepki(${JSON.stringify(klip)}), 1`); await adim(ms); }
      const f = path.join(OUT, B[2], 'maskot', ad + '.png'); fs.mkdirSync(path.dirname(f), { recursive: true }); await p.shot(f);
      await kirp(f, 'maskot-' + ad, ['maskot']);
      await p.eval('SahneOyun.maskot.birak()'); await adim(2500);
    }
  },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); tmpOn();
  const hatalar = [];
  try {
    mock = await mockBaslat({ port: AYAR.port + 9 });
    for (const b of BOYUT) {
      B = b; p = await cdp().open({ width: b[0], height: b[1] });
      try { for (const [ad, f] of Object.entries(D)) { try { await f(); } catch (e) { hatalar.push(b[2] + ' ' + ad + ': ' + (e && e.message || e)); console.error(hatalar[hatalar.length - 1]); } } }
      finally { if (p.errors.length) hatalar.push(b[2] + ' page errors: ' + p.errors.slice(0, 4).join(' | ')); await p.close().catch(() => {}); p = null; }
    }
  } finally { if (mock) await mock.kapat(); tmpOff(); }
  // 1:1 crops (PIL), no scaling
  fs.mkdirSync(path.join(OUT, 'kirpim'), { recursive: true });
  const spec = path.join(OUT, 'kirpim', '_kirp.json'); fs.writeFileSync(spec, JSON.stringify(kirpimlar));
  const py = `import json,sys\nfrom PIL import Image\nfor k in json.load(open(sys.argv[1])):\n  im=Image.open(k['kaynak']); x0,y0,x1,y1=k['kutu']; im.crop((x0,y0,x1,y1)).save(k['hedef'])\n`;
  const pf = path.join(OUT, 'kirpim', '_kirp.py'); fs.writeFileSync(pf, py);
  const r = require('child_process').spawnSync(process.platform === 'win32' ? 'python' : 'python3', [pf, spec], { encoding: 'utf8' });
  if (r.status) hatalar.push('crop: ' + r.stderr);
  fs.unlinkSync(pf); fs.unlinkSync(spec);
  fs.writeFileSync(path.join(OUT, 'liste.json'), JSON.stringify({ ids: ID, kareler: listem, kirpimlar: kirpimlar.map(k => path.relative(OUT, k.hedef).replace(/\\/g, '/')), hatalar }, null, 1));
  console.log('kare ' + listem.length + ', kirpim ' + kirpimlar.length + ', hata ' + hatalar.length + (hatalar.length ? '\n' + hatalar.join('\n') : ''));
  console.log(JSON.stringify(ID));
})().catch(e => { console.error(e); process.exit(1); });
