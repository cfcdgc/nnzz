#!/usr/bin/env node
/* Proof frames for the chief (orkestra/kanit02/AW31-*.jpg), real game on the mock RGS, manual clock:
     node tools/kanit02.js [maskot bosta kazanc mystery]
     maskot   Medusa at full size in the game (1280x720, 1:1 crop) + the petrify and react_big clips as strips -> AW31-maskot.jpg
     bosta    4 s of idle, 8 frames 500 ms apart (1280x720) and 8 frames of the portrait layout (720x1280)    -> AW31-bosta.jpg
     kazanc   a letter line win and a high-symbol line win (engine rounds): band, gaze, petrify, plinth number,
              12 frames 300 ms apart around the run                                                         -> AW31-kazanc.jpg
     mystery  a Mystery Stare buy spin that lands 3 medallions: no card, the columns slow down at 2,
              24 frames 300 ms apart                                                                          -> AW31-mystery.jpg
   One browser through kits/tools/cdp.js; the mock server is closed and the temp profile removed at the end. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), OUT = path.resolve(path.join(ROOT, '..', '..', 'orkestra', 'kanit02')), TMPD = path.join(QA, 'kanit02');
const E = require(path.join(ROOT, 'engine.js'));
const sec = A._.length ? A._ : ['maskot', 'bosta', 'kazanc', 'mystery'];
const py = process.platform === 'win32' ? 'python' : 'python3';
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const ilkWin = b => b.events.find(e => e.type === 'win');
const tekHat = (b, re) => { const w = ilkWin(b); return sade(b) && w && w.lines.length === 1 && re.test(w.lines[0].sym) && w.lines[0].n >= 4; };
const ID = {
  harf: kimlikBul('base', b => tekHat(b, /^L/)),
  yuksek: kimlikBul('base', b => tekHat(b, /^H[12]/)),
  mystery: kimlikBul('mystery', b => (b.events.find(e => e.type === 'fsTrigger') || {}).kind === 'garden'),
};
let p, mock;
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function ac(cfg, w, h) {
  if (mock) await mock.kapat();
  mock = await mockBaslat({ port: AYAR.port + 5 });
  if (cfg) mock.ayar(cfg);
  await p.size(w || 1280, h || 720, false);
  await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
  const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
  await adim(800);
}
async function bekle(expr, ms, a) { for (let t = 0; t < (ms || 60000); t += (a || 50)) { if (await p.eval(expr)) return true; await adim(a || 50); } return false; }
const birlestir = (ad, w, h, items) => {
  const f = path.join(TMPD, ad + '.json'), spec = { out: path.join(OUT, 'AW31-' + ad + '.jpg'), w, h, items };
  fs.writeFileSync(f, JSON.stringify(spec));
  const r = spawnSync(py, [path.join(__dirname, 'kare-birlestir.py'), f], { encoding: 'utf8' }); if (r.status) console.error(r.stderr);
  console.log('kare: ' + spec.out);
};
const MCROP = [830, 0, 1280, 470];                                   // Medusa in 1280x720 (bbox 894..1271 x 6..416 + reach)

const K = {
  async maskot() {
    const items = [], n = 8, cw = 225, ch = Math.round(cw * (MCROP[3] - MCROP[1]) / (MCROP[2] - MCROP[0]));
    await ac(); await adim(1500);
    const tam = path.join(TMPD, 'maskot-tam.png'); await p.shot(tam);
    items.push({ file: tam, crop: MCROP, scale: 1, at: [0, 18], label: 'Medusa tam boy, oyunda 1280x720, 1:1' });
    const tamGenis = path.join(TMPD, 'maskot-sahne.png'); await p.shot(tamGenis);
    items.push({ file: tamGenis, scale: 0.6, at: [MCROP[2] - MCROP[0] + 20, 18], label: 'ayni an, butun sahne (x0.6)' });
    let y = Math.max(MCROP[3] - MCROP[1], 432) + 40;
    for (const [klip, araMs] of [['petrify', 140], ['react_big', 160], ['idle', 400]]) {
      await ac(); await adim(1200);
      if (klip !== 'idle') await p.eval(`SahneOyun.maskot.tepki(${JSON.stringify(klip)}), 1`);
      for (let i = 0; i < n; i++) {
        const f = path.join(TMPD, 'maskot-' + klip + '-' + i + '.png'); await p.shot(f);
        items.push({ file: f, crop: MCROP, scale: cw / (MCROP[2] - MCROP[0]), at: [i * cw, y + 18], label: i === 0 ? klip + '  t=0' : 't=' + i * araMs });
        await adim(araMs);
      }
      y += ch + 22;
    }
    birlestir('maskot', n * cw, y + 4, items);
  },
  async bosta() {
    const items = [], n = 8, cw = 240, ch = 135, pw = 120, ph = 213;
    await ac(); await adim(3000);
    for (let i = 0; i < n; i++) {
      const f = path.join(TMPD, 'bosta-' + i + '.png'); await p.shot(f);
      items.push({ file: f, scale: cw / 1280, at: [i * cw, 18], label: i === 0 ? 'bosta 1280x720  t=0' : 't=' + i * 500 });
      await adim(500);
    }
    await ac(null, 720, 1280); await adim(3000);
    for (let i = 0; i < n; i++) {
      const f = path.join(TMPD, 'bosta-p-' + i + '.png'); await p.shot(f);
      items.push({ file: f, scale: pw / 720, at: [i * cw, ch + 40], label: i === 0 ? '720x1280 t=0' : 't=' + i * 500 });
      await adim(500);
    }
    birlestir('bosta', n * cw, ch + 40 + ph + 6, items);
  },
  async kazanc() {
    const items = [], n = 12, cw = 200; let y = 0;
    for (const [ad, id] of [['harf', ID.harf], ['yuksek', ID.yuksek]]) {
      const l = ilkWin(E.playRound('base', id)).lines[0];
      await ac({ force: { base: id } }); p.eval('Kabuk.son.spin()').catch(() => {});
      await bekle('(Sahne.test.durum().oyun.sayac.olay.win || 0) >= 1', 60000, 20);
      const kutu = JSON.parse(await p.eval(`JSON.stringify((() => { const t = SahneOyun.tahta, pts = ${JSON.stringify(l.cells)}.map(([c, r]) => t.view.toGlobal(t.cellCenter(c, r)));
        const xs = pts.map(q => q.x), ys = pts.map(q => q.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
        const cell = SahneOyun.kutu().hucre, s = Math.min(420, Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + cell * 1.6);
        return [cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2].map(Math.round); })())`));
      for (let i = 0; i < n; i++) {
        const f = path.join(TMPD, 'kazanc-' + ad + '-' + i + '.png'); await p.shot(f);
        items.push({ file: f, crop: kutu, scale: cw / (kutu[2] - kutu[0]), at: [i * cw, y + 18], label: i === 0 ? (ad === 'harf' ? 'harf ' : 'yuksek ') + l.sym + ' x' + l.n + ' id ' + id : 't=' + i * 300 });
        await adim(300);
      }
      y += cw + 22;
    }
    birlestir('kazanc', n * cw, y + 4, items);
  },
  async mystery() {
    const items = [], n = 24, cw = 256, ch = 144;
    await ac({ force: { mystery: ID.mystery } });
    await p.eval(`Kabuk.son.ozellik('mystery')`); await bekle(`Kabuk.son.ui.isOpen('confirm')`, 4000);
    await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(300); await p.eval('Kabuk.son.ui.closeAll()'); await adim(300);
    p.eval('Kabuk.son.spin()').catch(() => {});
    for (let i = 0; i < n; i++) {
      const f = path.join(TMPD, 'mystery-' + i + '.png'); await p.shot(f);
      items.push({ file: f, scale: cw / 1280, at: [(i % 6) * cw, 18 + Math.floor(i / 6) * (ch + 20)], label: i === 0 ? 'Mystery Stare alim spini id ' + ID.mystery + '  t=0' : 't=' + i * 300 });
      await adim(300);
    }
    birlestir('mystery', 6 * cw, 4 * (ch + 20) + 4, items);
  },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMPD, { recursive: true }); tmpOn();
  try {
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { try { await K[s](); } catch (e) { console.error('kanit02 ' + s + ': ' + (e && e.stack || e)); } }
    if (p.errors.length) console.log('page errors: ' + p.errors.slice(0, 4).join(' | '));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  console.log(JSON.stringify(ID));
})().catch(e => { console.error(e); process.exit(1); });
