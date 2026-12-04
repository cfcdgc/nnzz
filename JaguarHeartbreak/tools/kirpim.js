#!/usr/bin/env node
/* Shots for the visual audit gate (studio-kit/gorsel-denetim/GORSEL-DENETIM.md), taken by the tool, not chosen by the agent:
     node tools/kirpim.js [--boyut 1920x990,390x844] [--durum bosta,maskot,kazanc,giris,mystery,buyuk]
   -> orkestra/kanit03/AW29-kirpim/<WxH>/
        <durum>.jpg                full frames (real game, mock RGS, manual clock)
        kirp-<durum>-<oge>.png     1:1 crops of every element on screen: the jaguar, each decor piece, the logo, the frame
                                   (board edges), the disk, both ends of the bar; in the intro the scene's own pieces
      LISTE.txt                    what each file is
   Every file is checked in code: a blank or single-colour full frame is taken again (up to 3 times). */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), OUT = path.resolve(A.out ? String(A.out) : path.join(ROOT, '..', '..', 'orkestra', 'kanit03', 'AW29-kirpim')), TMPD = path.join(QA, 'kirpim');
const E = require(path.join(ROOT, 'engine.js'));
const BOYUT = String(A.boyut || '1920x990,390x844').split(',').map(s => s.split('x').map(Number));
const DURUM = String(A.durum || 'bosta,maskot,kazanc,giris,mystery,buyuk,toplam').split(',');
// --ek v2: add shots next to the existing ones (no folder wipe, names get '-v2', LISTE.txt is appended to)
const EK = A.ek ? String(A.ek) : '';
const py = process.platform === 'win32' ? 'python' : 'python3';
const fsOf = b => b.events.find(e => e.type === 'fsTrigger');
const sade = b => !fsOf(b);
const wins = b => b.events.filter(e => e.type === 'win');
const ID = {
  fifth: kimlikBul('base', b => (fsOf(b) || {}).kind === 'fifth'),
  serpent: kimlikBul('base', b => (fsOf(b) || {}).kind === 'serpent'),
  night: kimlikBul('base', b => (fsOf(b) || {}).kind === 'night'),
  kazanc: kimlikBul('base', b => sade(b) && wins(b).length === 1 && wins(b)[0].wins.length >= 3 && wins(b)[0].wins.length <= 4),
  mystery: kimlikBul('mystery', b => (fsOf(b) || {}).kind === 'fifth'),
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000, 200000),
  tavan: kimlikBul('serpent', b => b.events.some(e => e.type === 'wincap'), 20000),
};
const DORUK = { fifth: 1.3, serpent: 1.25, night: 1.65 };
const POZ = [['react_small', 0.45], ['react_big', 0.95], ['carpan', 0.5], ['bonus', 1.0], ['sad', 0.7], ['anticipate', 0.4], ['bonus_trigger', 0.6]];
let p, mock, dir, liste = [];
// Sahne.test.ilerlet: 50 ms frames with every await chain let through between them (Sahne.step runs one chain link per call)
const adim = ms => p.eval(`Sahne.test.ilerlet(${Math.max(1, Math.round(ms))}).then(() => 1)`);
const uyu = ms => new Promise(r => setTimeout(r, ms));
const kes = spec => { const f = path.join(TMPD, 'kes.json'); fs.writeFileSync(f, JSON.stringify(spec)); const r = spawnSync(py, [path.join(__dirname, 'kirp-kes.py'), f], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); return JSON.parse(r.stdout); };
async function ac(W, H, cfg, o) {
  o = o || {};
  if (mock) await mock.kapat();
  mock = await mockBaslat({ port: AYAR.port + 7 });
  if (cfg) mock.ayar(cfg);
  await p.size(W, H, false);
  await p.goto(mock.url({ clock: 'manual', hizli: o.hizli === false ? 0 : 1, giris: 0, mute: 1 }));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
  const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
  await p.eval(`window.__tut = ${JSON.stringify(o.tut || [])}; setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen && !window.__tut.includes(d.bekleyen)) k.eylem('continue', { of: d.bekleyen }); }, 60)`);
  await adim(800);
}
async function bekle(expr, ms, a) { for (let t = 0; t < (ms || 60000); t += (a || 50)) { if (await p.eval(expr)) return true; await adim(a || 50); } return false; }
// one full frame (checked, retaken when blank) + 1:1 crops of the elements the stage reports (and both ends of the bar)
async function kare(ad, aciklama, o) {
  o = o || {}; const png = path.join(TMPD, 'k.png');
  let m;
  for (let i = 0; i < 4; i++) { await p.shot(png); m = kes([{ src: png, out: path.join(dir, ad + '.jpg') }])[0]; if (!m.bos) break; console.log('kirpim: blank frame ' + ad + ', again'); await adim(16); await uyu(200); }
  if (m.bos) throw new Error('frame stays blank: ' + ad);
  liste.push(path.basename(dir) + '/' + ad + '.jpg  ' + aciklama);
  if (!o.kirp) return;
  const og = await p.eval(`(() => { const L = SahneOyun.ogeler(), bar = document.querySelector('[data-ui="bar"]'); if (bar) { const r = bar.getBoundingClientRect(), u = Math.min(r.width / 2, 420); L.push({ ad: 'bar_sol', x: r.left, y: r.top - 60, w: u, h: r.height + 60 }, { ad: 'bar_sag', x: r.right - u, y: r.top - 60, w: u, h: r.height + 60 }); } return L; })()`);
  const spec = og.filter(e => !o.kirp.length || o.kirp.some(k => e.ad.startsWith(k))).map(e => ({ src: png, out: path.join(dir, 'kirp-' + ad + '-' + e.ad + '.png'), rect: [e.x - 12, e.y - 12, e.x + e.w + 12, e.y + e.h + 12] }));
  for (const r of kes(spec)) liste.push(path.basename(dir) + '/' + path.basename(r.out) + '  1:1 kirpim ' + r.w + 'x' + r.h + (r.bos ? '  (DUZ RENK)' : ''));
}
/* the extreme points of the named pieces over every frame they are sampled in (audit rule: an element that may touch the
   window edge is measured in code across the whole transition): min/max of their boxes vs the window and the bar top */
const UC = {};
// denetim4: the figure must never stand behind the title: overlap of the jaguar's box and the title's box (CSS px^2, 0 = clear)
// audit 7 (K1): both paws' x (lower-leg boxes, plate px) against the summit block's face, when the scene has one
const ayakMetin = d => { const a = d && d.ayak; if (!a) return 'ayak olcumu yok'; return 'ayaklar plaka x ' + a.x0 + '..' + a.x1 + (a.blok ? ', blok yuzu ' + a.blok[0] + '..' + a.blok[1] + ' -> ' + (a.x0 >= a.blok[0] && a.x1 <= a.blok[1] ? 'IKI AYAK BLOKTA' : 'TASIYOR') : ' (zemin genis, blok siniri yok)') + ', olcek ' + a.olcek; };
// audit 8 (K2): both tail ends' distance (CSS px) to the window's left / right edge and to the bar's top (negative = past it)
const kuyrukMetin = d => { const k = d && d.kuyruk; if (!k) return 'kuyruk olcumu yok'; const f = (n, o) => o ? n + ' kuyruk ucu: sol kenara ' + o.sol + ', sag kenara ' + o.sag + ', bara ' + o.bar + ' px' : ''; return [f('yilan', k.yilan), f('jaguar', k.jaguar)].filter(Boolean).join(', ') + (k.kayma && (k.kayma[0] || k.kayma[1]) ? ' (yilan sola ' + k.kayma[0] + ', yukari ' + k.kayma[1] + ' plaka px kaydi)' : ''); };
const kesisim = (m, a) => p.eval(`(() => { const L = SahneOyun.ogeler(), f = n => L.find(e => e.ad === n); const m = f(${JSON.stringify(m)}), a = f(${JSON.stringify(a)}); if (!m || !a) return 'yok';
  const w = Math.min(m.x + m.w, a.x + a.w) - Math.max(m.x, a.x), h = Math.min(m.y + m.h, a.y + a.h) - Math.max(m.y, a.y); return 'figur alt ' + Math.round(m.y + m.h) + ', baslik ust ' + Math.round(a.y) + ', kesisim ' + (w > 0 && h > 0 ? Math.round(w * h) : 0) + ' px2'; })()`);
async function ucOrnek(etiket, onek) {
  const r = await p.eval(`(() => { const L = SahneOyun.ogeler().filter(e => ${JSON.stringify(onek)}.some(k => e.ad.startsWith(k))), bar = document.querySelector('[data-ui="bar"]'); return { L, barUst: bar ? bar.getBoundingClientRect().top : innerHeight, W: innerWidth, H: innerHeight }; })()`);
  for (const e of r.L) {
    const k = etiket + ' ' + e.ad, u = UC[k] || (UC[k] = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, kare: 0, W: r.W, H: r.H, barUst: r.barUst });
    u.x0 = Math.min(u.x0, e.x); u.y0 = Math.min(u.y0, e.y); u.x1 = Math.max(u.x1, e.x + e.w); u.y1 = Math.max(u.y1, e.y + e.h); u.kare++;
  }
}
const D = {
  async bosta(W, H) { await ac(W, H); await adim(3000); await kare('bosta', 'bosta, acilistan 3 sn sonra; ekrandaki her oge 1:1', { kirp: [] }); },
  async maskot(W, H) {
    await ac(W, H); await adim(1500);
    await kare('maskot-idle', 'maskot bosta pozu', { kirp: ['maskot'] });
    for (const [d, t] of POZ.filter(([d]) => !A.poz || String(A.poz).split(',').includes(d))) {   // --poz carpan,bonus_trigger: only these
      await p.eval(`(() => { const m = SahneOyun.maskot; m.birak && m.birak(); return 1; })()`); await adim(600); await p.eval(`SahneOyun.maskot.tepki(${JSON.stringify(d)}), 1`); await adim(t * 1000);
      await kare('maskot-' + d, 'maskot tepki pozu ' + d + ' t=' + t + ' s', { kirp: ['maskot'] });
      for (let q = 0; q < 12; q++) { await adim(100); await ucOrnek(W + 'x' + H + ' maskot', ['maskot']); }
    }
  },
  async kazanc(W, H) {
    const w = wins(E.playRound('base', ID.kazanc))[0];
    await ac(W, H, { force: { base: ID.kazanc } }, { hizli: false });
    p.eval('Kabuk.son.spin()').catch(() => {});
    if (!await bekle(`(window.__oyun.kanca || []).includes('spinEnd')`, 60000, 20)) throw new Error('no spinEnd');
    let t0 = 0;
    for (const t of [0, 1, 3]) {
      await adim((t - t0) * 1000); t0 = t;
      const d = await p.eval('Sahne.test.durum().oyun.tahtaDurum');
      await kare('kazanc-' + t + 's', 'kazancli spin (' + w.wins.length + ' yol) bitiminden ' + t + ' sn sonra; tahta: karartilan ' + d.karartilan + ', kazanan ' + d.kazanan + ', iz ' + d.iz, { kirp: t === 0 ? ['cerceve'] : null });
    }
  },
  async giris(W, H) {
    for (const kind of ['fifth', 'serpent', 'night']) {
      await ac(W, H, { force: { base: ID[kind] } }, { hizli: false, tut: ['bonusintro'] });
      p.eval('Kabuk.son.spin()').catch(() => {});
      if (!await bekle(`Kabuk.son.durum().bekleyen === 'bonusintro' && !!(Sahne.test.durum().oyun.giris)`, 90000, 50)) throw new Error(kind + ': the intro never opened');
      const et = W + 'x' + H + ' giris-' + kind, parca = ['giris_maskot', 'giris_yilan'];
      await adim(120); await ucOrnek(et, parca); await kare('giris-' + kind + '-1-baslangic', kind + ' bonus girisi: baslangic t=0.1 s', { kirp: ['giris'] });
      for (let t = 120; t < DORUK[kind] * 1000; t += 100) { await adim(Math.min(100, DORUK[kind] * 1000 - t)); await ucOrnek(et, parca); }
      await kare('giris-' + kind + '-2-doruk', kind + ' bonus girisi: doruk t=' + DORUK[kind] + ' s', { kirp: ['giris'] });
      for (let t = 0; t < 80; t++) { const d = await p.eval('Sahne.test.durum().oyun.giris'); if (d && d.tamam) break; await adim(100); await ucOrnek(et, parca); await uyu(30); }
      await uyu(400); await adim(300);
      await kare('giris-' + kind + '-3-dokun', kind + ' bonus girisi: tutulan son kare + "dokun" ipucu; ' + await kesisim('giris_maskot', 'giris_ad'), { kirp: ['giris'] });
      // 3 Dec audit: the board shot is taken once the way out has finished (the intro is gone) and before the first free spin turns
      await p.eval('window.__tut = [], 1'); await bekle('(d => !!d.bonus && !d.giris)(Sahne.test.durum().oyun)', 20000, 20);
      const d4 = await p.eval('Sahne.test.durum().oyun.tahtaDurum');
      const h4 = await p.eval(`(() => { const b = Kabuk.son.durum().bonus; return { hud: Sahne.test.durum().oyun.hudMetin, bar: b ? b.left : null }; })()`);
      await kare('giris-' + kind + '-4-tahta', kind + ' girisinden sonra bonus tahtasi (gecis bitti, makara ' + (d4 && d4.donuyor ? 'DONUYOR' : 'duruyor') + '; HUD ' + h4.hud + ', bar kalan ' + h4.bar + ')', { kirp: kind === 'night' ? ['cerceve', 'hud'] : ['cerceve', 'hud'] });
      // the first free spin: the board mask must cut the reels at the frame edges
      if (await bekle('!!(Sahne.test.durum().oyun.tahtaDurum || {}).donuyor', 20000, 20)) {
        let t0 = 0;
        for (const t of [0.15, 0.3, 0.45]) { await adim((t - t0) * 1000); t0 = t; await ucOrnek(W + 'x' + H + ' ' + kind + '-bonus', ['maskot']); await kare('giris-' + kind + '-5-donus-' + t + 's', kind + ' ilk bedava spin, donmeye baslayistan ' + t + ' sn sonra (maske kontrolu)', { kirp: ['cerceve'] }); }
      }
    }
  },
  async mystery(W, H) {
    await ac(W, H, { force: { mystery: ID.mystery } });
    await p.eval(`Kabuk.son.ozellik('mystery')`); await bekle(`Kabuk.son.ui.isOpen('confirm')`, 4000);
    await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(300); await p.eval('Kabuk.son.ui.closeAll()'); await adim(300);
    p.eval('Kabuk.son.spin()').catch(() => {});
    for (const t of [0.6, 1.5, 2.4, 3.3, 4.2]) { await adim(t === 0.6 ? 600 : 900); await kare('mystery' + (EK ? '-' + EK : '') + '-' + t + 's', 'Mystery Sun alim spini t=' + t + ' s' + (EK ? ' (' + EK + ': karartma 0xb8b8c0)' : '')); }
  },
  // the bonus total scene (kit 0.3.3: oyun.sayimSahnesi) of each bonus + a capped one: way in, mid-count, held frame. The bonus is
  // skipped after its first free spin (the shell's skip goes straight to the total: same scene, a fraction of the time)
  async toplam(W, H) {
    const oku = () => p.eval(`(() => { const t = s => { const e = document.querySelector('[data-ui="' + s + '"]'); return e ? (e.getAttribute('aria-label') || e.textContent).trim() : null; }; return { kart: t('bonustotal-amount'), win: t('bar-win-value'), total: t('bar-total-value') }; })()`);
    const sec = A.toplam ? String(A.toplam).split(',') : null;          // --toplam max: re-take only these scenes
    for (const [ad, mod, id] of [['fifth', 'base', ID.fifth], ['serpent', 'base', ID.serpent], ['night', 'base', ID.night], ['max', 'serpent', ID.tavan]].filter(x => !sec || sec.includes(x[0]))) {
      await ac(W, H, { force: { [mod]: id } }, { hizli: false, tut: ['bonustotal'] });
      if (mod !== 'base') {
        await p.eval(`Kabuk.son.ozellik('${mod}')`); await bekle(`Kabuk.son.ui.isOpen('confirm')`, 4000);
        await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(300); await p.eval('Kabuk.son.ui.closeAll()'); await adim(300);
      }
      p.eval('Kabuk.son.spin()').catch(() => {});
      if (!await bekle(`!!(Kabuk.son.test.R && Kabuk.son.test.R.fsSpins >= 1)`, 600000, 100)) throw new Error(ad + ': the bonus never started');
      await p.eval('Kabuk.son.gec()');
      if (!await bekle(`Kabuk.son.ui.isOpen('bonustotal') && !!Sahne.test.durum().oyun.toplam`, 120000, 50)) throw new Error(ad + ': no bonus total scene');
      const et = W + 'x' + H + ' toplam-' + ad, parca = ['toplam_maskot', 'toplam_yilan', 'toplam_ad', 'toplam_disk'];
      await adim(150); await ucOrnek(et, parca);
      await kare('bonus-toplam-' + ad + '-1-giris', ad + ' bonus toplam sahnesi: giris t=0.15 s (tutar henuz yok); ' + kuyrukMetin(await p.eval('Sahne.test.durum().oyun.toplam')), { kirp: ['toplam'] });
      for (let i = 0; i < 40; i++) { const d = await p.eval('Sahne.test.durum().oyun.toplam'); if (d && d.tamam) break; await adim(100); await ucOrnek(et, parca); }
      await adim(350); await ucOrnek(et, parca);
      const w = await oku();
      await kare('bonus-toplam-' + ad + '-2-sayim', ad + ' bonus toplam: sayim ortasi; ' + await kesisim('toplam_maskot', 'toplam_ad') + '; tutar ' + w.kart + ', bar WIN "' + (w.win || '') + '", TOTAL "' + (w.total || '') + '"; ' + kuyrukMetin(await p.eval('Sahne.test.durum().oyun.toplam')), { kirp: ['toplam'] });
      await bekle(`document.querySelector('[data-ui="bonustotal"]').classList.contains('is-hazir')`, 30000, 100);
      await adim(600); await uyu(300);
      const w2 = await oku(), d2 = await p.eval('Sahne.test.durum().oyun.toplam');
      await kare('bonus-toplam-' + ad + '-3-durus', ad + ' bonus toplam: durus karesi + ipucu; ' + await kesisim('toplam_maskot', 'toplam_ad') + '; tutar ' + w2.kart + (d2 && d2.capped ? ' (MAX WIN)' : '') + ', satir y=' + (d2 && d2.yer) + ' olcum ' + JSON.stringify(d2 && d2.olcum) + '; ' + ayakMetin(d2) + '; ' + kuyrukMetin(d2) + (d2 && d2.adYilan ? '; baslik sag ucu x ' + d2.adYilan.sag + ', yilan govdesi sol x ' + d2.adYilan.yilanSol : ''), { kirp: ['toplam'] });
    }
  },
  async buyuk(W, H) {
    await ac(W, H, { force: { base: ID.buyuk } }, { hizli: false, tut: ['bigwin'] });
    // the card's 4 s real-time hold must outlast the 1920 shots (v6/v7: the screenshot + crop took longer, the card closed)
    await p.eval(`(() => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms === 4000 ? 600000 : ms, ...a); return 1; })()`);
    p.eval('Kabuk.son.spin()').catch(() => {});
    // mid-count: the card is counting up, the bar's WIN field must not show a second amount (kit 0.3.2)
    if (!await bekle(`Kabuk.son.ui.isOpen('bigwin')`, 60000, 20)) throw new Error('no big win card');
    // audit 6 (S13/S22): the jaguar's box against the card's title plate and against the board, worst value over the frames
    const kartOlc = { levha: 0, tahta: 0, kare: 0 }, olc = async () => { const r = await p.eval(`(() => {
      const m = SahneOyun.ogeler().find(e => e.ad === 'maskot'), i = document.querySelector('[data-ui="bigwin"].is-open [data-ui="bigwin-title"] > img'), k = Sahne.test.durum().oyun.kutu;
      if (!m || !i) return null; const l = i.getBoundingClientRect(), ort = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      const L = { x: l.left, y: l.top, w: l.width, h: l.height }, kes = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), w = Math.min(a.x + a.w, b.x + b.w) - x, h = Math.min(a.y + a.h, b.y + b.h) - y; return w > 0 && h > 0 ? { x, y, w, h } : { x: 0, y: 0, w: 0, h: 0 }; };
      // the board part counts only where the card's plate does not cover it (the soles and tail behind the plate are hidden)
      return { levha: Math.round(ort(m, L)), tahta: k && k.tahta ? Math.round(ort(m, k.tahta) - ort(kes(m, k.tahta), L)) : null };
    })()`); if (r) { kartOlc.levha = Math.max(kartOlc.levha, r.levha); kartOlc.tahta = Math.max(kartOlc.tahta, r.tahta || 0); kartOlc.kare++; } };
    const tabanMetin = async () => { const t = await p.eval('(Sahne.test.durum().oyun.kutlamaYer || {}).taban || null'); return t ? '; taban alt y ' + t.alt + ', levha ust y ' + t.levhaUst + ', levhanin arkasinda kalan ayak alani ' + t.gizli + ' px2' : ''; };
    const olcMetin = () => 'maskot kutusu ile levha kesisimi en cok ' + kartOlc.levha + ' px2 (levhanin arkasinda kalan taban/kuyruk), levhanin ortmedigi tahta kesisimi en cok ' + kartOlc.tahta + ' px2 (' + kartOlc.kare + ' ornek)';
    await uyu(350);                                     // the card's drop-in / stamp run on the real clock (0.26 s), as in the game
    for (let q = 0; q < 7; q++) { await adim(100); await ucOrnek(W + 'x' + H + ' buyuk-kazanc', ['maskot']); await olc(); }
    await uyu(300);
    { const w = await p.eval(`(() => { const e = document.querySelector('[data-ui="bar-win-value"]'), c = document.querySelector('[data-ui="bigwin-amount"]'); return { bar: e ? e.textContent.trim() : null, kart: c ? (c.getAttribute('aria-label') || c.textContent).trim() : null }; })()`);
      if (A.tani) console.log('tani ' + W + ': ' + JSON.stringify(await p.eval(`(() => { const i = document.querySelector('[data-ui="bigwin"].is-open [data-ui="bigwin-title"] > img'), r = i && i.getBoundingClientRect(); let x = 0; for (let o = i; o; o = o.offsetParent) x += o.offsetLeft; return { yer: Sahne.test.durum().oyun.kutlamaYer, rect: r && [r.left, r.right, r.top], ofs: i && [x, x + i.offsetWidth], m: SahneOyun.ogeler().find(e => e.ad === 'maskot') }; })()`)));
      await olc(); await kare('buyuk-kazanc-sayim', 'buyuk kazanc karti sayarken (0,7 sn): kart ' + w.kart + ', bar WIN "' + (w.bar || '') + '"; ' + olcMetin() + await tabanMetin(), { kirp: ['maskot'] }); }
    if (!await bekle(`Kabuk.son.durum().bekleyen === 'bigwin'`, 60000, 50)) throw new Error('no big win card');
    // audit 7: the hold frame is taken while the card is still open (v6 at 1920 caught the screen after the card had closed)
    for (let q = 0; q < 2; q++) { await adim(100); await olc(); }
    await uyu(150); await olc();
    if (!await p.eval(`Kabuk.son.ui.isOpen('bigwin')`)) throw new Error('big win card closed before the hold frame');
    await kare('buyuk-kazanc', 'kart acik, sayim bitti, durus: buyuk kazanc (' + (E.playRound('base', ID.buyuk).payoutMultiplier / 100) + 'x) kutlamasi; ' + olcMetin() + await tabanMetin(), { kirp: ['maskot', 'disk'] });
  },
};
(async () => {
  fs.mkdirSync(TMPD, { recursive: true }); tmpOn(); let kod = 0;
  try {
    p = await cdp().open({ width: BOYUT[0][0], height: BOYUT[0][1] });
    for (const [W, H] of BOYUT) {
      dir = path.join(OUT, W + 'x' + H); if (!EK) fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      for (const d of DURUM) { try { await D[d](W, H); } catch (e) { kod = 1; console.error('kirpim ' + W + 'x' + H + ' ' + d + ': ' + (e && e.stack || e)); liste.push(W + 'x' + H + ' ' + d + ': CEKILEMEDI ' + String(e && e.message || e)); } }
    }
    if (p.errors.length) console.log('page errors: ' + p.errors.slice(0, 4).join(' | '));
  } finally {
    if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff();
    fs.mkdirSync(OUT, { recursive: true });
    const ucS = Object.entries(UC).map(([k, u]) => `${k}: x ${u.x0.toFixed(0)}..${u.x1.toFixed(0)} / ${u.W}, y ${u.y0.toFixed(0)}..${u.y1.toFixed(0)} (bar ust ${u.barUst.toFixed(0)}), ${u.kare} kare` +
      ((u.x0 < 0 || u.x1 > u.W || u.y0 < 0 || u.y1 > u.barUst) ? '  KENAR: ' + [u.x0 < 0 ? 'sol' : '', u.x1 > u.W ? 'sag' : '', u.y0 < 0 ? 'ust' : '', u.y1 > u.barUst ? 'bar' : ''].filter(Boolean).join(',') : '  icerde'));
    fs.writeFileSync(path.join(OUT, 'UC-OLCUM.txt'), 'en uc noktalar (her adimli karede SahneOyun.ogeler kutusu)\n' + ucS.join('\n') + '\n'); console.log(ucS.join('\n'));
    if (EK) fs.appendFileSync(path.join(OUT, 'LISTE.txt'), '\n' + EK + ' (' + new Date().toISOString() + ', ' + DURUM.join(',') + '):\n' + liste.join('\n') + '\n');
    else fs.writeFileSync(path.join(OUT, 'LISTE.txt'), 'AW29 Jaguar Heartbreak gorsel denetim cekimleri (tools/kirpim.js, ' + new Date().toISOString() + ')\nturlar: ' + JSON.stringify(ID) + '\n\n' + liste.join('\n') + '\n');
  }
  console.log(liste.length + ' files'); process.exit(kod);
})().catch(e => { console.error(e); process.exit(1); });
