#!/usr/bin/env node
/* Proof frames of the real game for the chief (orkestra/kanit27/AW21-*.jpg), on the mock RGS, manual clock, one browser:
     node tools/kareler.js [ad ...] [--out <dir>]
   ad: bosta kazanc isirik buyuk bonus mystery gizli dikey alim altsent maskot   (default: all)
   Rounds are the engine's (the same ids tools/checks.js uses), never a random spin. Frames are 1280x720 (dikey 720x1280);
   maskot is a sheet of full-size chest crops (every pose of the lid). */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep } = require('./ortak.js');
const A = args(), OUT = path.resolve(A.out || path.join(ROOT, '..', '..', 'orkestra', 'kanit27')), TMPD = path.join(QA, 'kareler');
const E = require(path.join(ROOT, 'engine.js')), S = 1000000;
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const ID = {
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 300 && b.payoutMultiplier < 3000 && b.events.some(e => e.type === 'bite' && e.teeth.some(v => v >= 10))),
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 3000, 200000),
  bonus: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'feed') && b.payoutMultiplier >= 1500 && b.payoutMultiplier < 20000),
  mystery: kimlikBul('mystery', b => b.events[0].kind === 'gold'),
  gizli: kimlikBul('mystery', b => b.events[0].kind === 'open' && b.events.some(e => e.type === 'jawOpen' && e.reason === 'retrigger')),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5 && b.payoutMultiplier < 1000),
  myAltin: kimlikBul('mystery', b => b.events[0].kind === 'gold' && b.payoutMultiplier < 60000 && !b.events.some(e => e.type === 'retrigger')),
};
const HEPSI = ['bosta', 'kazanc', 'isirik', 'buyuk', 'bonus', 'mystery', 'gizli', 'dikey', 'alim', 'altsent', 'maskot', 'v020disler', 'v020bonus', 'v020mystery', 'v020bosta', 'v020zincir'], sec = A._.length ? A._ : HEPSI;
let p, mock;
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function ac(cfg, q) {
  mock.sifirla(true); if (cfg) mock.ayar(cfg);
  await p.goto(mock.url(Object.assign({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }, q || {})));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
  const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
  await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 30)`);
  await adim(800);
}
async function bekle(expr, ms, adimMs) { for (let t = 0; t < (ms || 60000); t += (adimMs || 50)) { if (await p.eval(expr)) return true; await adim(adimMs || 50); } return false; }
const py = process.platform === 'win32' ? 'python' : 'python3';
// a contact sheet through tools/kare-birlestir.py (crops, scales, labels; optional luminance boxes)
const birlestir = (ad, w, h, items, olcum) => {
  const spec = { out: path.join(OUT, 'AW21-' + ad + '.jpg'), w, h, items, olcum: olcum || [] }, f = path.join(TMPD, ad + '.json');
  fs.mkdirSync(TMPD, { recursive: true }); fs.writeFileSync(f, JSON.stringify(spec));
  const r = require('child_process').spawnSync(py, [path.join(__dirname, 'kare-birlestir.py'), f], { encoding: 'utf8' });
  if (r.status) console.error(r.stderr); else if (r.stdout.trim() !== '{}') console.log(ad + ' olcum: ' + r.stdout.trim());
  console.log('kare: ' + spec.out);
};
const kaydet = async ad => { const f = path.join(OUT, 'AW21-' + ad + '.jpg'); await p.shot(f); console.log('kare: ' + f); return f; };
const al = async mod => { await p.eval(`Kabuk.son.ozellik(${JSON.stringify(mod)})`); await bekle(`Kabuk.son.ui.isOpen('confirm')`, 4000); await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(300); await p.eval('Kabuk.son.ui.closeAll()'); };
const K = {
  async bosta() { await ac(); await adim(1600); await kaydet('bosta'); },
  async kazanc() {
    await ac({ force: { base: ID.kazanc } }); p.eval('Kabuk.son.spin()').catch(() => {});
    await bekle('(Sahne.test.durum().oyun.sayac.olay.clusterWin || 0) >= 2', 60000); await adim(650); await kaydet('kazanc');
  },
  async isirik() {
    await ac({ force: { base: ID.kazanc } }); p.eval('Kabuk.son.spin()').catch(() => {});
    await bekle('(Sahne.test.durum().oyun.sayac.isirik || 0) >= 2', 60000, 20); await adim(40); await kaydet('isirik');
  },
  async buyuk() {
    await ac({ force: { base: ID.buyuk } }, { hizli: 0 }); p.eval('Kabuk.son.spin()').catch(() => {});
    await p.eval('window.__tut = true');
    await bekle(`Kabuk.son.ui.isOpen('bigwin')`, 120000, 100); await adim(1800); await kaydet('buyuk-kazanc');
  },
  async bonus() {
    await ac({ force: { base: ID.bonus } }); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()').catch(() => {});
    await bekle(`Kabuk.son.durum().bekleyen === 'bonusintro'`, 120000, 100); await adim(1400); await kaydet('bonus-giris');
    await p.eval('window.__tut = false');
    await bekle('(Sahne.test.durum().oyun.sayac.olay.fsSpin || 0) >= 3 && (Sahne.test.durum().oyun.sayac.olay.clusterWin || 0) >= 2', 240000, 100);
    await bekle('(Sahne.test.durum().oyun.sayac.akis || 0) >= 1', 60000); await adim(500); await kaydet('bonus');
  },
  async mystery() {
    await ac({ force: { mystery: ID.mystery }, balance: 100000 * S }); await al('mystery'); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()').catch(() => {});
    await bekle(`Kabuk.son.durum().bekleyen === 'bonusintro'`, 120000, 100); await adim(1400); await kaydet('mystery');      // v0.2.0: no Mystery card, the bonus card
  },
  async gizli() {
    await ac({ force: { mystery: ID.gizli }, balance: 100000 * S }); await al('mystery'); p.eval('Kabuk.son.spin()').catch(() => {});
    await bekle('Sahne.test.durum().oyun.satir === 8', 400000, 100);
    const n0 = await p.eval('Sahne.test.durum().oyun.sayac.akis'); await bekle(`Sahne.test.durum().oyun.sayac.akis > ${n0}`, 120000, 100); await adim(400); await kaydet('gizli');
  },
  async dikey() { await p.size(720, 1280, false); await ac(); await adim(1600); await kaydet('dikey'); await p.size(1280, 720, false); },
  async alim() { await ac(); await p.eval(`document.querySelector('[data-ui="bar-buy"]').click()`); await adim(900); await kaydet('alim-menu'); },
  async altsent() {
    // real clock (sahneHiz 6) here: the shell's own idle promise closes the round, then the bar shows the RGS's amounts
    mock.sifirla(true); mock.ayar({ force: { base: ID.kurus }, defaultBetLevel: 0.1 * S });
    const q = mock.url({ hizli: 1, giris: 0, mute: 1, sahneHiz: 6 }); await p.goto(q);
    await p.until('window.__hazir || window.__hata', 30000);
    await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 30)`);
    await p.eval('Kabuk.son.spin()'); await p.eval('Kabuk.son.test.bosta(60000).then(() => true, e => String(e))'); await sleep(600);
    const v = await p.eval(`[document.querySelector('[data-ui="bar-win-value"]').textContent, document.querySelector('[data-ui="bar-balance-value"]').textContent].join(' | ')`);
    console.log('altsent: ' + v + ' (pm ' + E.playRound('base', ID.kurus).payoutMultiplier + ', bet 0.10)');
    await kaydet('altsent');
  },
  // ---- v0.2.0 proof frames (orkestra/kanit27/AW21-v020-*.jpg) ----
  async v020disler() {
    // the teeth's numbers at 1280x720 (a tooth is ~60 px wide there): ivory x1/x5, gold x10/x50, crowned x100/x250/x500
    await ac(); fs.mkdirSync(TMPD, { recursive: true });
    await p.eval('SahneOyun.dislerKur([1, 5, 10, 50, 100, 250, 500], false), 1'); await adim(1200);
    const f = path.join(TMPD, 'disler.png'); await p.shot(f);
    const bilgi = JSON.parse(await p.eval('JSON.stringify(SahneOyun.disler.map(d => { const b = d.fil.getBounds(), n = d.sayi.view.getBounds(); return { metin: d.sayi.metin, disGenislik: Math.round(b.width), rakamGenislik: Math.round(n.width), rakamYukseklik: Math.round(n.height) }; }))'));
    const kutu = JSON.parse(await p.eval('JSON.stringify(SahneOyun.disler.map(d => { const b = d.fil.getBounds(); return [b.x, b.y, b.width, b.height]; }))'));
    const L = Math.floor(Math.min(...kutu.map(k => k[0])) - 14), R = Math.ceil(Math.max(...kutu.map(k => k[0] + k[2])) + 14), T = 60, B = 132;
    const cw = R - L, ch = B - T;
    birlestir('v020-disler', 1280, 720 + ch * 3 + 40, [
      { file: f, crop: [L, T, R, B], scale: 1, at: [8, 4], label: '1:1 (1280x720)' },
      { file: f, crop: [L, T, R, B], scale: 2, at: [8, ch + 12], label: '2x' },
      { file: f, crop: null, scale: 1, at: [0, ch * 3 + 36], label: '1280x720' }]);
    console.log('disler: ' + JSON.stringify(bilgi) + ' crop ' + cw + 'x' + ch);
  },
  async v020bonus() {
    // the bonus entry card in both layouts, with the floor band off (v0.1.0 look) and on (v0.2.0); luminance of the bottom band
    fs.mkdirSync(TMPD, { recursive: true }); const items = [], olcum = [];
    let x = 0;
    for (const [w, h] of [[1280, 720], [720, 1280]]) {
      await p.size(w, h, false);
      for (const zemin of [false, true]) {
        await ac({ force: { base: ID.bonus } }); await p.eval(`SahneOyun.zeminGoster(${zemin}), 1`); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()').catch(() => {});
        await bekle(`Kabuk.son.durum().bekleyen === 'bonusintro'`, 120000, 100); await adim(1400);
        const f = path.join(TMPD, 'bonus-' + w + '-' + (zemin ? 'v020' : 'v010') + '.png'); await p.shot(f);
        const g = JSON.parse(await p.eval('JSON.stringify({ bar: window.__oyun.bolge.bar, free: window.__oyun.bolge.free, kutu: SahneOyun.kutu() })'));
        const k = w === 1280 ? 0.5 : 0.5, bar = g.bar, kt = g.kutu;
        // the floor band: from the chest's foot down to the bottom of the screen, left of the bar (the bar itself stays bright by design)
        // floor only (no coin pile, no button): 16:9 the strip right of the bar up to the gold pile; 9:16 the band between the
        // chest's foot and the bar. Compared with a box of the same size higher up the dimmed wall.
        const fb = w > h ? [Math.round(bar.x + bar.w + 8), Math.round(Math.max(kt.y + kt.h, bar.y) + 4), Math.round(bar.x + bar.w + 100), Math.round(Math.max(kt.y + kt.h, bar.y) + 26)]
          : [8, Math.round(kt.y + kt.h + 4), w - 8, Math.round(bar.y - 3)];
        const ub = [fb[0], Math.round(h * (w > h ? 0.3 : 0.06)), fb[2], Math.round(h * (w > h ? 0.3 : 0.06)) + (fb[3] - fb[1])];
        olcum.push({ file: f, ad: w + 'x' + h + (zemin ? ' v0.2.0' : ' v0.1.0') + ' floor band', box: fb });
        olcum.push({ file: f, ad: w + 'x' + h + (zemin ? ' v0.2.0' : ' v0.1.0') + ' dimmed wall above', box: ub });
        items.push({ file: f, crop: null, scale: k, at: [x, 0], label: w + 'x' + h + (zemin ? ' v0.2.0' : ' v0.1.0 (floor band off)') });
        x += Math.round(w * k) + 6;
      }
    }
    await p.size(1280, 720, false);
    birlestir('v020-bonus-giris', x, 640, items.map((it, i) => (i < 2 ? Object.assign({}, it, { at: [it.at[0], 140] }) : it)), olcum);
  },
  async v020mystery() {
    // a Mystery buy spin that turns into Gold Fillings: no card; 2 padlocks on screen slow the columns still turning; 4 land;
    // the kit's bonus card names the bonus. Frames with their time from the spin press.
    fs.mkdirSync(TMPD, { recursive: true });
    await ac({ force: { mystery: ID.myAltin }, balance: 100000 * S }); await al('mystery'); await p.eval('window.__tut = true');
    await p.eval(`window.__myKart = 0; setInterval(() => { if (Kabuk.son.ui.isOpen('mystery')) window.__myKart++; }, 20)`);
    p.eval('Kabuk.son.spin()').catch(() => {});
    let t = 0; const items = [], shot = async ad => { const f = path.join(TMPD, 'my-' + items.length + '.png'); await p.shot(f); items.push({ file: f, ad: ad + ' (t=' + t + ' ms)' }); };
    const kadar2 = async (expr, ms) => { for (let i = 0; i < ms; i += 50) { if (await p.eval(expr)) return true; await adim(50); t += 50; } return false; };
    await kadar2('(SahneOyun.sesGunluk.lock_land_2 || 0) >= 1', 20000); await adim(120); t += 120; await shot('2 padlocks: the columns left slow down');
    await adim(500); t += 500; await shot('anticipation');
    await kadar2('(SahneOyun.sesGunluk.lock_land_3 || 0) >= 2', 20000); await adim(200); t += 200; await shot('4 padlocks');
    await kadar2(`Kabuk.son.durum().bekleyen === 'bonusintro'`, 60000); await adim(1400); t += 1400; await shot('bonus card: Gold Fillings');
    const kart = await p.eval('window.__myKart');
    birlestir('v020-mystery-spin', 1292, 736, items.map((it, i) => ({ file: it.file, scale: 0.5, at: [(i % 2) * 646, Math.floor(i / 2) * 368], label: it.ad })));
    console.log('mystery: Mystery card seen ' + kart + ' times (0 = never); id ' + ID.myAltin);
  },
  async v020bosta() { await ac(); await adim(1600); await kaydet('v020-bosta'); },
  async v020zincir() {
    // the chains: 8 frames over 3.5 s of idle, then a big-win kick and 4 frames; the angles of every link are logged
    fs.mkdirSync(TMPD, { recursive: true }); await ac(); await adim(3000);
    const items = [], log = []; let t = 0;
    const kare = async ad => { const f = path.join(TMPD, 'zincir-' + items.length + '.png'); await p.shot(f); const z = JSON.parse(await p.eval('JSON.stringify(SahneOyun.zincir())')); log.push({ t, ad, z }); items.push({ f, ad: ad + ' t=' + t + ' (' + z.map(c => (c.uc >= 0 ? '+' : '') + c.uc.toFixed(1) + '°').join(' / ') + ')' }); };
    for (let i = 0; i < 8; i++) { await kare('idle'); await adim(500); t += 500; }
    await p.eval('SahneOyun.zincirSars(1.8), 1');
    for (let i = 0; i < 4; i++) { await kare('kick'); await adim(400); t += 400; }
    // per frame: the left and the right chain side by side
    const cw = 150, chh = 430, it = [];
    items.forEach((x, i) => { const col = i % 6, row = Math.floor(i / 6), X = col * (cw * 2 + 10), Y = row * (chh + 22);
      it.push({ file: x.f, crop: [36, 0, 36 + cw, chh], scale: 1, at: [X, Y + 18], label: null });
      it.push({ file: x.f, crop: [1280 - 36 - cw, 0, 1280 - 36, chh], scale: 1, at: [X + cw, Y + 18], label: null });
      it.push({ file: x.f, crop: [0, 0, 1, 1], scale: 1, at: [X, Y], label: x.ad.replace('idle ', '').replace('kick ', 'KICK ') }); });
    birlestir('v020-zincir', 6 * (cw * 2 + 10), 2 * (chh + 22), it);
    fs.writeFileSync(path.join(ROOT, 'qa', 'v020', 'zincir.json'), JSON.stringify(log, null, 1));
    console.log('zincir: tops ' + JSON.stringify(log.map(l => l.z.map(c => c.tepe))[0]) + ' ... ' + JSON.stringify(log.map(l => l.z.map(c => c.tepe)).slice(-1)[0]));
  },
  async maskot() {
    // the chest at full size in every pose of the lid: rest, lift (pre-tension), slam, bounce, lick, gape (bonus), sad
    await ac(); fs.mkdirSync(TMPD, { recursive: true });
    const pozlar = [['idle', null, 0], ['bite_L', 'kalkis', 200], ['bite_L', 'isirik', 150], ['bite_L', 'sekme', 90], ['lick', 'yalama', 700], ['bonus', 'agiz', 1100], ['react_big', 'buyuk', 1400], ['sad', 'uzgun', 500]];
    const files = [];
    for (const [klip, ad, ms] of pozlar) {
      if (klip !== 'idle') { await p.eval(`SahneOyun.maskot.tepki(${JSON.stringify(klip)}), 1`); await adim(ms); }
      const f = path.join(TMPD, (ad || 'dinlenme') + '.png'); await p.shot(f); files.push(f);
      await p.eval('SahneOyun.maskot.birak()'); await adim(2500);
    }
    const kod = `from PIL import Image, ImageDraw\nfs=${JSON.stringify(files)}\nW=Image.new('RGB',(680*4,620*2),(24,22,30))\nfor i,f in enumerate(fs):\n  im=Image.open(f).convert('RGB').crop((300,0,980,620)); d=ImageDraw.Draw(im); d.rectangle([0,0,150,18],fill=(0,0,0)); d.text((4,3),f.split('\\\\')[-1].split('/')[-1],fill=(255,255,0)); W.paste(im,((i%4)*680,(i//4)*620))\nW.save(${JSON.stringify(path.join(OUT, 'AW21-maskot.jpg'))},quality=86)\n`;
    fs.writeFileSync(path.join(TMPD, 'maskot.py'), kod);
    require('child_process').spawnSync(process.platform === 'win32' ? 'python' : 'python3', [path.join(TMPD, 'maskot.py')], { stdio: 'inherit' });
    console.log('kare: ' + path.join(OUT, 'AW21-maskot.jpg'));
  },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); tmpOn();
  try {
    mock = await mockBaslat({ port: AYAR.port + 5 });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { try { await K[s](); } catch (e) { console.error('kare ' + s + ': ' + (e && e.message || e)); } }
    if (p.errors.length) console.log('page errors: ' + p.errors.slice(0, 4).join(' | '));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  console.log(JSON.stringify(ID));
})().catch(e => { console.error(e); process.exit(1); });
