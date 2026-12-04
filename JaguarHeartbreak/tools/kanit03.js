#!/usr/bin/env node
/* Proof frames for the chief, round 3 (orkestra/kanit03/AW29-*.jpg), real game on the mock RGS, manual clock:
     node tools/kanit03.js [maskot giris hat mystery]
     maskot   the jaguar at full size in the game (1280x720): idle and two moves as big 2x panels, the anatomy count written on it
     giris    each bonus's own intro scene: start, middle, held last frame with the hint -> AW29-giris-<kind>.jpg
     hat      a winning spin at 0 / 1 / 3 s after the spin end (+ 0.5 / 1.5 / 2), board brightness against the frame before the spin
     mystery  a Mystery Sun buy spin, 24 frames 300 ms apart, each with the board's brightness and its darkest reel vs. before the spin
   Every frame is checked in code (tools/kare-olc.py): a blank or single-colour frame is taken again (up to 3 times).
   Numbers -> qa/kanit03/olcum.json. One browser (kits/tools/cdp.js); mock closed and temp profile removed at the end. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), OUT = path.resolve(path.join(ROOT, '..', '..', 'orkestra', 'kanit03')), TMPD = path.join(QA, 'kanit03');
const E = require(path.join(ROOT, 'engine.js'));
const sec = A._.length ? A._ : ['maskot', 'giris', 'hat', 'mystery'];
const py = process.platform === 'win32' ? 'python' : 'python3';
const fsOf = b => b.events.find(e => e.type === 'fsTrigger');
const sade = b => !fsOf(b);
const wins = b => b.events.filter(e => e.type === 'win');
const ID = {
  fifth: kimlikBul('base', b => (fsOf(b) || {}).kind === 'fifth'),
  serpent: kimlikBul('base', b => (fsOf(b) || {}).kind === 'serpent'),
  night: kimlikBul('base', b => (fsOf(b) || {}).kind === 'night'),
  hat: kimlikBul('base', b => sade(b) && wins(b).length === 1 && wins(b)[0].wins.length >= 3 && wins(b)[0].wins.length <= 4),
  mystery: kimlikBul('mystery', b => (fsOf(b) || {}).kind === 'fifth'),
};
// the peak of each scene (sahne-oyun.js section 5): Fifth Sun ignites, the serpent strikes, the jaguar roars under the moon
const DORUK = { fifth: 1.3, serpent: 1.25, night: 1.65 };
const olcum = { tarih: new Date().toISOString(), id: ID };
let p, mock;
// Sahne.test.ilerlet: 50 ms frames with every await chain let through between them (Sahne.step runs one chain link per call)
const adim = ms => p.eval(`Sahne.test.ilerlet(${Math.max(1, Math.round(ms))}).then(() => 1)`);
const uyu = ms => new Promise(r => setTimeout(r, ms));
const olc = (files) => {
  const f = path.join(TMPD, 'olc.json'); fs.writeFileSync(f, JSON.stringify(files));
  const r = spawnSync(py, [path.join(__dirname, 'kare-olc.py'), f], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr);
  return JSON.parse(r.stdout);
};
// a shot that is checked at once: blank or single colour -> one more frame and again (up to 3 times)
async function cek(ad, rects) {
  const f = path.join(TMPD, ad + '.png');
  for (let i = 0; i < 4; i++) {
    await p.shot(f); const m = olc([{ file: f, rects: rects || [] }])[0];
    if (!m.bos) return Object.assign(m, { tekrar: i });
    console.log('kanit03: blank frame ' + ad + ' (std ' + m.std + '), taking it again'); await adim(16); await uyu(150);
  }
  throw new Error('frame stays blank: ' + ad);
}
async function ac(cfg, o) {
  o = o || {};
  if (mock) await mock.kapat();
  mock = await mockBaslat({ port: AYAR.port + 6 });
  if (cfg) mock.ayar(cfg);
  await p.size(1280, 720, false);
  await p.goto(mock.url({ clock: 'manual', hizli: o.hizli === false ? 0 : 1, giris: 0, mute: 1 }));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
  const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
  // continue every card by itself, except the bonus intro while a section films it
  await p.eval(`window.__tutGiris = ${!!o.tutGiris}; setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen && !(window.__tutGiris && d.bekleyen === 'bonusintro')) k.eylem('continue', { of: d.bekleyen }); }, 60)`);
  await adim(800);
}
async function bekle(expr, ms, a) { for (let t = 0; t < (ms || 60000); t += (a || 50)) { if (await p.eval(expr)) return true; await adim(a || 50); } return false; }
const oyunD = () => p.eval('Sahne.test.durum().oyun');
const birlestir = (ad, w, h, items) => {
  const f = path.join(TMPD, ad + '.json'), spec = { out: path.join(OUT, 'AW29-' + ad + '.jpg'), w, h, items };
  fs.writeFileSync(f, JSON.stringify(spec));
  const r = spawnSync(py, [path.join(__dirname, 'kare-birlestir.py'), f], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr);
  const m = olc([{ file: spec.out }])[0]; if (m.bos) throw new Error('sheet is blank: ' + spec.out);
  console.log('kare: ' + spec.out);
};
const pct = (a, b) => Math.round(1000 * a / Math.max(1e-6, b)) / 10;

const K = {
  async maskot() {
    const MC = [790, 0, 1190, 400], items = [], s = 2, W = (MC[2] - MC[0]) * s, H = (MC[3] - MC[1]) * s;
    const notlar = fs.existsSync(path.join(QA, 'kanit', 'anatomi-ozet.txt')) ? fs.readFileSync(path.join(QA, 'kanit', 'anatomi-ozet.txt'), 'utf8').trim().split(/\r?\n/) : ['anatomi sayimi: qa/kanit/anatomi.md'];
    await ac(); await adim(1500);
    const tam = await cek('maskot-tam');
    const paneller = [['bosta (idle)', null, 0], ['kalp firlatma (react_small) t=0.45 s', 'react_small', 450], ['sicrama (react_big) t=0.95 s', 'react_big', 950]];
    let x = 0; olcum.maskot = [];
    for (const [lab, d, ms] of paneller) {
      if (d) { await ac(); await adim(1200); await p.eval(`SahneOyun.maskot.tepki(${JSON.stringify(d)}), 1`); await adim(ms); }
      const m = d ? await cek('maskot-' + d) : tam; olcum.maskot.push({ lab, std: m.std });
      items.push({ file: m.file, crop: MC, scale: s, at: [x, 18], label: lab + '  (oyunda 1280x720, x2 buyutulmus)' });
      x += W + 12;
    }
    notlar.forEach((t, i) => items.push({ file: tam.file, crop: [0, 0, 1, 1], scale: 1, at: [0, H + 26 + i * 30], label: t, boyut: 22 }));
    items.push({ file: tam.file, scale: 0.3, at: [x - W - 12, H + 26 + notlar.length * 30 + 6], label: 'ayni an, butun sahne' });
    birlestir('maskot', x - 12, H + 26 + notlar.length * 30 + 6 + 216 + 4, items);
  },
  async giris() {
    olcum.giris = {};
    for (const kind of ['fifth', 'serpent', 'night']) {
      const id = ID[kind]; if (id == null) { console.error('kanit03 giris: no base round for ' + kind); continue; }
      const ft = fsOf(E.playRound('base', id));
      await ac({ force: { base: id } }, { hizli: false, tutGiris: true });
      p.eval('Kabuk.son.spin()').catch(() => {});
      if (!await bekle(`Kabuk.son.durum().bekleyen === 'bonusintro' && !!(Sahne.test.durum().oyun.giris)`, 90000, 50)) throw new Error(kind + ': the intro never opened');
      const items = [], cw = 640, ch = 360, kayit = [];
      const kare = async (lab, i) => { const m = await cek('giris-' + kind + '-' + i); const d = await oyunD(); kayit.push({ lab, std: m.std, giris: d.giris }); items.push({ file: m.file, scale: cw / 1280, at: [i * (cw + 8), 18], label: lab }); };
      await adim(120); await kare('baslangic t=0.1 s', 0);
      const orta = DORUK[kind]; await adim(orta * 1000 - 120); await kare('doruk t=' + orta + ' s', 1);
      let t = orta + 0.02; for (; t < 8; t += 0.1) { const d = await oyunD(); if (d.giris && d.giris.tamam) break; await adim(100); await uyu(30); }
      await uyu(400); await adim(300);
      const ipucu = await p.eval(`(() => { const e = document.querySelector('[data-ui="bonusintro"]'); return e ? e.innerText.replace(/\\s+/g, ' ').trim() : ''; })()`);
      await kare('son kare (tutulan) t=' + t.toFixed(1) + ' s + ipucu', 2);
      const dom = await p.eval(`(() => { const q = s => { const e = document.querySelector('[data-ui="' + s + '"]'); return e ? e.textContent.trim() : null; }; return { ad: q('bonusintro-name'), spins: q('bonusintro-spins-value') }; })()`);
      olcum.giris[kind] = { id, spins: ft.spins, sahneSure: +t.toFixed(2), dom, ipucu, kareler: kayit };
      birlestir('giris-' + kind, 3 * cw + 16, ch + 22, items);
      await p.eval('window.__tutGiris = false, 1'); await bekle(`!!Sahne.test.durum().oyun.bonus`, 20000, 50);
    }
  },
  async hat() {
    const id = ID.hat, b = E.playRound('base', id), w = wins(b)[0];
    await ac({ force: { base: id } }, { hizli: false });
    const kutu = await p.eval('SahneOyun.kutu().tahta'), R = [[kutu.x, kutu.y, kutu.x + kutu.w, kutu.y + kutu.h]];
    const once = await cek('hat-once', R); const ref = once.parlak[0];
    p.eval('Kabuk.son.spin()').catch(() => {});
    if (!await bekle(`(window.__oyun.kanca || []).includes('spinEnd')`, 60000, 20)) throw new Error('no spinEnd');
    const items = [], cw = 400, ch = 225, sat = [];
    let t0 = 0;
    for (const [i, t] of [0, 0.5, 1, 1.5, 2, 3].entries()) {
      await adim((t - t0) * 1000); t0 = t;
      const m = await cek('hat-' + t, R), d = (await oyunD()).tahtaDurum, oran = pct(m.parlak[0], ref);
      sat.push({ t, parlaklik: m.parlak[0], oran, tahta: d });
      items.push({ file: m.file, scale: cw / 1280, at: [(i % 3) * (cw + 8), 18 + Math.floor(i / 3) * (ch + 22)], label: 'spin sonu +' + t + ' s  tahta parlakligi %' + oran + '  karartilan ' + d.karartilan + ' iz ' + d.iz });
    }
    // the same board with every mark removed by hand: the 3 s frame against it says whether anything is left
    await p.eval('SahneOyun.tahta.kazancTemizle(true), 1'); await adim(100);
    const temiz = await cek('hat-temiz', R), son = sat[sat.length - 1]; son.temizeOran = pct(son.parlaklik, temiz.parlak[0]);
    olcum.hat = { id, yollar: w.wins.length, onceParlak: ref, temizParlak: temiz.parlak[0], kareler: sat, gecti: son.temizeOran >= 95 && sat[sat.length - 1].tahta.karartilan === 0 && sat[sat.length - 1].tahta.iz === 0 };
    birlestir('hat', 3 * cw + 16, 2 * (ch + 22) + 4, items);
  },
  async mystery() {
    const items = [], n = 24, cw = 256, ch = 144;
    await ac({ force: { mystery: ID.mystery } });
    const kt = await p.eval('SahneOyun.kutu().tahta'), cwid = kt.w / 6;
    const R = [[kt.x, kt.y, kt.x + kt.w, kt.y + kt.h]].concat([0, 1, 2, 3, 4, 5].map(c => [kt.x + c * cwid + 4, kt.y, kt.x + (c + 1) * cwid - 4, kt.y + kt.h]));
    const once = await cek('mystery-once', R);
    await p.eval(`Kabuk.son.ozellik('mystery')`); await bekle(`Kabuk.son.ui.isOpen('confirm')`, 4000);
    await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(300); await p.eval('Kabuk.son.ui.closeAll()'); await adim(300);
    p.eval('Kabuk.son.spin()').catch(() => {});
    const sat = [];
    for (let i = 0; i < n; i++) {
      const m = await cek('mystery-' + i, R), d = (await oyunD()).tahtaDurum;
      const tum = pct(m.parlak[0], once.parlak[0]), kolon = m.parlak.slice(1).map((v, c) => pct(v, once.parlak[c + 1])), enKoyu = Math.min(...kolon);
      sat.push({ t: +(i * 0.3).toFixed(1), tahta: tum, kolonlar: kolon, enKoyuKolon: enKoyu, karartilan: d.karartilan });
      items.push({ file: m.file, scale: cw / 1280, at: [(i % 6) * cw, 18 + Math.floor(i / 6) * (ch + 20)], label: 't=' + (i * 0.3).toFixed(1) + ' tahta %' + tum + ' en koyu sutun %' + enKoyu });
      await adim(300);
    }
    olcum.mystery = { id: ID.mystery, kareler: sat, enKoyuTahta: Math.min(...sat.map(s => s.tahta)) };
    birlestir('mystery', 6 * cw, 4 * (ch + 20) + 4, items);
  },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMPD, { recursive: true }); tmpOn();
  let kod = 0;
  try {
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { try { await K[s](); } catch (e) { kod = 1; console.error('kanit03 ' + s + ': ' + (e && e.stack || e)); } }
    if (p.errors.length) console.log('page errors: ' + p.errors.slice(0, 4).join(' | '));
    olcum.sayfaHatasi = p.errors.slice(0, 8);
  } finally {
    if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff();
    const f = path.join(TMPD, 'olcum.json'); let eski = {}; try { eski = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { }
    fs.writeFileSync(f, JSON.stringify(Object.assign(eski, olcum), null, 1));
  }
  console.log(JSON.stringify(ID));
  process.exit(kod);
})().catch(e => { console.error(e); process.exit(1); });
