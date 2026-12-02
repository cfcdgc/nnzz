#!/usr/bin/env node
/* Proof frames for the chief (DALGA3-4 C.7), from the REAL game on the mock RGS, on the manual (stepped) clock:
     node tools/kanit02.js [maskot bosta kazanc mystery] [--port 8875]
   maskot  : the Rat King at full size in the game: idle + react_big + grab (frames of the whole 1280x720 window)
   bosta   : 4 s idle strip (8 frames, 0.5 s apart)
   kazanc  : one letter cluster win and one high symbol win (mid-win, then the claw drag and the stamp)
   mystery : Mystery Grate purchase spin strip (BONUS column by column, the count, the lid wipe)
   Output: <root>/orkestra/kanit02/BG32-<part>.jpg (one contact sheet each) + frames in qa/kanit02/. Silent, one browser. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 5), OUT = path.join(QA, 'kanit02');
const KOK = path.resolve(ROOT, '..', '..', '..'), HEDEF = path.join(KOK, 'orkestra', 'kanit02');
const E = require(path.join(ROOT, 'engine.js'));
const sec = A._.length ? A._ : ['maskot', 'bosta', 'kazanc', 'mystery'];
const py = process.platform === 'win32' ? 'python' : 'python3';
const sheet = (out, cols, cw, files) => { const r = spawnSync(py, [path.join(KOK, 'orkestra', 'sheet.py'), out, String(cols), String(cw)].concat(files), { encoding: 'utf8' }); if (r.status) console.error(r.stderr); };
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
let mock, p;
async function ac(q) {
  await p.goto(mock.url(Object.assign({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }, q || {})));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('game not ready');
  const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
  await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
  await adim(p, 800);
}
const kare = async (ad, i) => { const f = path.join(OUT, ad + '-' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); return f; };
const sahne = async () => JSON.parse(await p.eval('JSON.stringify(Sahne.test.durum().oyun)'));
const kadar = async (expr, adimMs, enCok) => { for (let i = 0; i < (enCok || 400); i++) { if (await p.eval(expr)) return true; await adim(p, adimMs || 50); } return false; };

const PARCA = {
  async maskot() {
    await ac(); const f = [];
    f.push(await kare('maskot', 0));
    for (const [i, st, t] of [[1, 'react_big', 700], [2, 'grab', 650], [3, 'bite', 600]]) { await p.eval(`void SahneOyun.mT('${st}')`); await adim(p, t); f.push(await kare('maskot', i)); await p.eval('void SahneOyun.maskot.birak()'); await adim(p, 900); }
    sheet(path.join(HEDEF, 'BG32-maskot.jpg'), 2, 960, f); return f.length;
  },
  async bosta() {
    await ac(); await adim(p, 2000); const f = [];
    for (let i = 0; i < 8; i++) { f.push(await kare('bosta', i)); await adim(p, 500); }
    sheet(path.join(HEDEF, 'BG32-bosta.jpg'), 4, 480, f); return f.length;
  },
  async kazanc() {
    const ilk = b => b.events.find(e => e.type === 'win');
    const harf = kimlikBul('base', b => { const w = ilk(b); return w && !b.events.some(e => e.type === 'fsTrigger') && w.clusters.length === 1 && /^L/.test(w.clusters[0].sym); });
    const yuksek = kimlikBul('base', b => { const w = ilk(b); return w && !b.events.some(e => e.type === 'fsTrigger') && w.clusters.length === 1 && /^H/.test(w.clusters[0].sym) && w.clusters[0].n >= 6; });
    const f = [];
    for (const [ad, id] of [['harf', harf], ['yuksek', yuksek]]) {
      mock.sifirla(true); mock.ayar({ force: { base: id } }); await ac();
      p.eval('Kabuk.son.spin()').catch(() => {});
      await kadar('(Sahne.test.durum().oyun.sayac.olay.win || 0) >= 1', 50);
      for (const t of [350, 450, 500, 450]) { await adim(p, t); f.push(await kare('kazanc-' + ad, f.length)); }
      await kadar('!Kabuk.son.durum().busy', 100);
    }
    sheet(path.join(HEDEF, 'BG32-kazanc.jpg'), 4, 480, f); return { kare: f.length, harf, yuksek };
  },
  async mystery() {
    const id = kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'court'));
    mock.sifirla(true); mock.ayar({ force: { mystery: id }, balance: 10000 * 1e6 }); await ac();
    await p.eval(`Kabuk.son.ozellik('mystery')`); await adim(p, 300);
    await p.eval(`(() => { const b = document.querySelector('[data-ui="confirm-ok"]'); if (b) b.click(); Kabuk.son.ui.closeAll(); })()`); await adim(p, 300);
    p.eval('Kabuk.son.spin()').catch(() => {});
    const f = [];
    // the purchase spin 0.5 s apart (BONUS column by column, the slow drop), the tumbles skipped unshot until the trigger,
    // then the BONUS count, the lid wipe and the kit's bonus card 0.4 s apart
    const tetik = '!!(SahneOyun.st && SahneOyun.st.bonus)';
    for (let i = 0; i < 18 && !await p.eval(tetik); i++) { await adim(p, 500); f.push(await kare('mystery', f.length)); }
    await kadar(tetik, 250, 240);
    for (let i = 0; i < 10; i++) { await adim(p, 400); f.push(await kare('mystery', f.length)); }
    sheet(path.join(HEDEF, 'BG32-mystery.jpg'), 4, 480, f); return { kare: f.length, id };
  },
};

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(HEDEF, { recursive: true });
  tmpOn(); let kotu = 0;
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { try { console.log(s, JSON.stringify(await PARCA[s]())); } catch (e) { kotu++; console.log(s, 'FAIL', String(e && e.message || e).split('\n')[0]); } if (p.errors.length) { kotu++; console.log(s, 'page errors', p.errors.splice(0).slice(0, 3)); } }
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  process.exit(kotu ? 1 : 0);
})();
