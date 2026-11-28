#!/usr/bin/env node
/* Bar diagnosis frames (qa/BAR-TANI.md): the idle game at 1280x720, 720x1280 and 390x844 on the manual clock, plus the
   numbers the picture cannot give: the bar's DOM boxes, the gate/frame box (SahneOyun.kutu), the scene props' screen boxes.
     node tools/bar-olc.js [--etiket once|sonra] [--port 8614]
   Writes qa/bar/<etiket>-<w>x<h>.jpg and qa/bar/<etiket>.json; tools/bar-tani.py turns them into numbers. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, AYAR, KITS, args, tmpOn, tmpOff, cdp, mockBaslat } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 4), ET = A.etiket || 'sonra', OUT = path.join(ROOT, 'qa', 'bar');
const S = 1000000;
const BOY = [[1280, 720], [720, 1280], [390, 844]];
let p, mock;
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
const OLC = `(() => {
  const r = el => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden' ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) } : null; };
  const ui = {}; for (const el of document.querySelectorAll('[data-ui^="bar"]')) { const k = el.getAttribute('data-ui'), b = r(el); if (b) ui[k] = b; }
  const all = Object.values(ui); const bar = all.length ? { x: Math.min(...all.map(b => b.x)), y: Math.min(...all.map(b => b.y)), x1: Math.max(...all.map(b => b.x + b.w)), y1: Math.max(...all.map(b => b.y + b.h)) } : null;
  const props = {}; try { const Y = Sahne.yerlesim, cv = document.querySelector('canvas').getBoundingClientRect();
    const sc = cv.width / Sahne.app.screen.width;
    const kutuOf = o => { const b = o.getBounds(); return { x: Math.round(cv.x + b.x * sc), y: Math.round(cv.y + b.y * sc), w: Math.round(b.width * sc), h: Math.round(b.height * sc) }; };
    const SO = window.SahneOyun || {}; const arka = SO.__arka; if (arka && arka.prop) for (const [k, s] of Object.entries(arka.prop)) if (s.visible) props[k] = kutuOf(s);
    if (SO.__kaide) props.kaide = kutuOf(SO.__kaide);
  } catch (e) { props.hata = String(e); }
  return { w: innerWidth, h: innerHeight, ui, bar, kutu: (() => { try { return Sahne.test.durum().oyun.kutu; } catch (e) { return null; } })(), props };
})()`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); tmpOn(); const sonuc = {}; let kotu = 0;
  try {
    if (A.kok) {   // another game's folder, read only (its own engine), e.g. a published game for comparison
      mock = await require(path.join(KITS, 'ui-core', 'tools', 'mock-rgs.js')).baslat({ port: PORT, motor: path.resolve(A.motor), kok: path.resolve(A.kok) });
      mock.url = q => 'http://127.0.0.1:' + mock.port + '/index.html?' + Object.entries(Object.assign({ sessionID: 't' + Date.now() % 1e6, rgs_url: '127.0.0.1:' + mock.port, currency: 'USD', lang: 'en' }, q)).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
    } else mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const [w, h] of BOY) {
      mock.sifirla(true); mock.ayar({ balance: 100000 * S });
      await p.size(w, h, false);
      await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
      if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
      await adim(800); await adim(2500);
      const f = path.join(OUT, ET + '-' + w + 'x' + h + '.jpg'); await p.shot(f);
      sonuc[w + 'x' + h] = Object.assign({ kare: path.relative(ROOT, f) }, await p.eval(OLC));
      console.log(w + 'x' + h, JSON.stringify(sonuc[w + 'x' + h].bar), JSON.stringify(sonuc[w + 'x' + h].kutu && sonuc[w + 'x' + h].kutu.cerceve));
      if (p.errors.length) { console.error('page errors: ' + p.errors.splice(0).slice(0, 3).join(' | ')); kotu++; }
    }
    fs.writeFileSync(path.join(OUT, ET + '.json'), JSON.stringify(sonuc, null, 1));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  process.exit(kotu ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
