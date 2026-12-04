#!/usr/bin/env node
/* The chef's single contact sheet: node tools/sef-tabaka.js [--port 8985] [--sadece kare1,kare2]
   Frames from the REAL game on the mock RGS, manual clock (Sahne.step + the shell's CSS animations stepped), rounds chosen by the
   engine (never a random spin loop): welcome, idle board, win, Fan Spread (the tail feathers fly onto the reels as WILDs), bonus
   entry, big win, the showgirl at full size at rest and with her fanless arm at the extreme of every clip, feature menu, bar on a phone and in a pop-out,
   the cover preview.  -> qa/sef/*.jpg and qa/SEF-TABAKA.jpg (one sheet, 4 columns). One headless browser (kits/tools/cdp.js). */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 5), OUT = path.join(QA, 'sef');
const sec = A.sadece ? String(A.sadece).split(',') : null;
const py = process.platform === 'win32' ? 'python' : 'python3';
let p, mock;
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function ac(q, w, h) {
  await p.size(w || 1280, h || 720, false);
  await p.goto(mock.url(Object.assign({ clock: 'manual', hizli: 0, giris: 0, mute: 1 }, q)));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('game not ready');
  const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
  await adim(600);
}
const surekli = () => p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 40); true`);
async function kadar(expr, maxMs, step) { for (let t = 0; t < maxMs; t += (step || 50)) { if (await p.eval(expr)) return true; await adim(step || 50); } return !!await p.eval(expr); }
const kare = async ad => { const f = path.join(OUT, ad + '.jpg'); await p.shot(f); return f; };
async function kirp(ad, kutu, pad) {
  const f = path.join(OUT, ad + '.png'); await p.shot(f);
  const r = spawnSync(py, ['-c', `import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB');x,y,w,h,pd=[float(v) for v in sys.argv[2:7]]\nim.crop((max(0,int(x-pd)),max(0,int(y-pd)),min(im.width,int(x+w+pd)),min(im.height,int(y+h+pd)))).save(sys.argv[7],quality=90)`, f, kutu.x, kutu.y, kutu.w, kutu.h, pad || 12, f.replace('.png', '.jpg')].map(String), { encoding: 'utf8' });
  if (r.status) console.error(r.stderr); fs.unlinkSync(f); return f.replace('.png', '.jpg');
}
// the showgirl's box on screen (the puppet with her swing seat), in CSS pixels
const maskotKutu = () => p.eval(`(() => { const b = SahneOyun.maskot.view.getBounds(), cv = Sahne.app.canvas, r = cv.getBoundingClientRect(), k = r.width / Sahne.app.screen.width; return { x: r.left + b.x * k, y: r.top + b.y * k, w: b.width * k, h: b.height * k }; })()`);

const fsT = b => b.events.some(e => e.type === 'fsTrigger'), fanOf = b => b.events.find(e => e.type === 'fan');
const ID = {
  kazanc: kimlikBul('base', b => !fsT(b) && !fanOf(b) && b.payoutMultiplier >= 300 && b.payoutMultiplier < 1500),
  fan: kimlikBul('base', b => !fsT(b) && fanOf(b) && fanOf(b).feathers.length >= 3 && b.payoutMultiplier >= 200 && b.payoutMultiplier < 2000),
  bonus: kimlikBul('base', b => fsT(b) && b.payoutMultiplier < 3000, 200000) || 10000001,
  buyuk: kimlikBul('base', b => !fsT(b) && b.payoutMultiplier >= 2000, 200000),
};

const KARE = {
  async karsilama() {   // real clock: the brand splash runs on real timers, then the game's own welcome card opens
    await p.size(1280, 720, false); await p.goto(mock.url({ hizli: 0, giris: 1, mute: 1 }));
    await p.until('!!(window.Kabuk && Kabuk.son && Kabuk.son.ui && Kabuk.son.ui.isOpen("intro")) || window.__hata', 45000);
    await new Promise(r => setTimeout(r, 6000)); return [await kare("01-karsilama")]; },
  async bosta() { await ac(); await adim(2500); return [await kare('02-bosta-tahta')]; },
  async kazanc() {
    mock.ayar({ force: { base: ID.kazanc } }); await ac(); await surekli();
    p.eval('Kabuk.son.spin()').catch(() => {});
    await kadar('(SahneOyun.sayac.olay.win || 0) >= 1', 15000); await adim(450);
    return [await kare('03-kazanc')];
  },
  async ekbonus() {     // Fan Spread: the tail opens and the feathers fly from its eyes onto the reels as WILDs
    mock.ayar({ force: { base: ID.fan } }); await ac(); await surekli();
    p.eval('Kabuk.son.spin()').catch(() => {});
    const out = [];
    if (await kadar('(SahneOyun.sayac.olay.fan || 0) >= 1', 20000)) { await adim(620); out.push(await kare('04-fan-spread')); await adim(900); out.push(await kare('04b-fan-sonra')); }
    return out;
  },
  async bonusgiris() {
    mock.ayar({ force: { base: ID.bonus } }); await ac(); await surekli();
    p.eval('Kabuk.son.spin()').catch(() => {});
    if (await kadar('!!SahneOyun.giris', 40000)) { await adim(1300); return [await kare('05-bonus-girisi')]; }
    return [];
  },
  async buyuk() {
    mock.ayar({ force: { base: ID.buyuk } }); await ac(); await p.eval('window.__tut = true; true');
    p.eval('Kabuk.son.spin()').catch(() => {});
    await kadar(`Kabuk.son.ui.isOpen('bigwin') || (SahneOyun.sayac.kutlama || 0) >= 1`, 30000); await adim(1800);
    return [await kare('06-buyuk-kazanc')];
  },
  async maskot() {
    mock.ayar({ force: {} }); await ac({}, 1920, 1080); await adim(1200);
    const out = [await kirp('07-maskot-dinlenme', await maskotKutu(), 20)];
    // the near (fanless) arm at the extreme of every clip (k.poz = the exact pose at that time, drawn once with Sahne.ciz)
    const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'game', 'assets', 'maskot.json'), 'utf8')).clips, D = {};
    for (const n in C) { let b = [C[n].dur / 2, 0];
      for (const part of ['onL', 'ustL']) for (const k of ((C[n].tracks[part] || {}).rot || [])) if (Math.abs(k[1]) > Math.abs(b[1])) b = [k[0], k[1]];
      D[n] = b[0]; }
    for (const [n, t] of Object.entries(D)) {
      if (n === 'fan') { await p.eval('SahneOyun.kuyrukAc(1, 0.3); true'); await adim(600); }
      await p.eval(`SahneOyun.maskot.poz(${JSON.stringify(n)}, ${t}); Sahne.ciz(); true`);
      out.push(await kirp('08-kol-' + n, await maskotKutu(), 20));
    }
    await p.eval('SahneOyun.maskot.poz(null, 0); SahneOyun.maskot.oyna("idle"); true');
    return out;
  },
  async alim() { mock.ayar({ force: {} }); await ac(); await p.eval(`document.querySelector('[data-ui="bar-buy"]').click(); true`); await adim(700); return [await kare('09-alim-menusu')]; },
  async telefon() { await ac({}, 390, 844); await adim(1200); return [await kare('10-bar-telefon')]; },
  async popout() { await ac({}, 400, 225); await adim(1200); return [await kare('11-bar-popout-400x225')]; },
};

(async () => {
  if (!sec) fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  console.log('sef: ids ' + JSON.stringify(ID));
  tmpOn(); const files = [];
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const [ad, f] of Object.entries(KARE)) {
      if (sec && !sec.includes(ad)) continue;
      try { mock.sifirla(true); const r = await f(); files.push(...r); console.log('sef: ' + ad + ' ok ' + r.length); }
      catch (e) { console.log('sef: ' + ad + ' FAIL ' + String(e && e.message || e).split('\n')[0]); }
      if (p.errors.length) console.log('  page errors: ' + p.errors.splice(0).slice(0, 3).join(' | '));
    }
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  if (sec) { files.length = 0; for (const f of fs.readdirSync(OUT)) if (f.endsWith('.jpg')) files.push(path.join(OUT, f)); }
  const kapak = path.join(ROOT, 'store', 'kapak-3x4-onizleme.jpg'); if (fs.existsSync(kapak)) files.push(kapak);
  files.sort((a, b) => path.basename(a).localeCompare(path.basename(b)));
  const r = spawnSync(py, [path.join(__dirname, 'sheet.py'), path.join(QA, 'SEF-TABAKA.jpg'), '4', '480'].concat(files), { encoding: 'utf8' });
  if (r.status) console.error(r.stderr);
  console.log('qa/SEF-TABAKA.jpg  ' + files.length + ' frames');
})().catch(e => { console.error(e); process.exit(2); });
