#!/usr/bin/env node
/* Welcome / loading screen shots (Tur 4, 2 Dec 2026): the real game at every size, three moments.
     node tools/karsilama.js [--port 8786] [--boyut 390x844,1280x720] [--cikti qa/karsilama]
   yukleme   the loading screen (the RGS answers late on purpose: the logo, the panels and the progress track are up)
   karsilama the welcome screen when ready (the live stage behind, every entry animation played to its end)
   oyun      the game after the tap (the logo on the stage)
   Manual stage clock (?clock=manual), the kit's headless browser, the kit's mock RGS on this game's engine.
   Output: <cikti>/<size>-<moment>.jpg + <cikti>/karsilama.jpg (one contact sheet) + olcum.json (what is cut or spills). */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, args, tmpOn, tmpOff, cdp, mockBaslat, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || 8786), OUT = A.cikti ? path.resolve(ROOT, A.cikti) : path.join(QA, 'karsilama');
const BOYUT = (A.boyut ? String(A.boyut).split(',') : ['360x640', '390x844', '412x915', '400x225', '800x450', '1280x720', '1920x1080']).map(s => s.split('x').map(Number));
// every intro element of the core: inside the window? text wider than its box?
const OLC = `(() => {
  const out = { kesik: [], tasma: [] }, W = innerWidth, H = innerHeight, vis = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  for (const e of document.querySelectorAll('[data-ui="intro-game"] [data-ui]')) { if (!vis(e)) continue; const r = e.getBoundingClientRect();
    if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) out.kesik.push(e.dataset.ui + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(','));
    if (/title|text|status|continue/.test(e.dataset.ui) && e.scrollWidth > e.clientWidth + 1) out.tasma.push(e.dataset.ui); }
  const b = document.querySelector('.pp-boga-kap'); if (vis(b)) { const r = b.getBoundingClientRect(); out.boga = [r.left, r.top, r.width, r.height].map(Math.round); if (r.bottom > H + 1 || r.top < -1) out.kesik.push('bull'); }
  const l = document.querySelector('[data-ui="intro-logo"] > img'); if (vis(l)) { const r = l.getBoundingClientRect(); out.logo = [r.left, r.top, r.width, r.height].map(Math.round); }
  return out; })()`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  tmpOn(); let p, m; const kayit = {}, jpgs = [];
  try {
    m = await mockBaslat({ port: PORT });
    for (const [w, h] of BOYUT) {
      p = await cdp().open({ width: w, height: h });
      const anim = ms => p.eval(`(() => { for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${ms}; } catch (e) {} } })()`);
      const sahne = n => p.eval(`(() => { if (window.Sahne && Sahne.step) for (let i = 0; i < ${n}; i++) Sahne.step(50); })()`);
      const shot = async ad => { const f = path.join(OUT, w + 'x' + h + '-' + ad + '.jpg'); await p.shot(f); jpgs.push(f); kayit[w + 'x' + h + '-' + ad] = await p.eval(OLC); };
      const intro = `(document.querySelector('[data-ui="intro"]') || {}).className || ''`;
      // 1. loading: the RGS answers after 8 s
      m.sifirla(true); m.ayar({ currency: 'USD', balance: 1000 * 1000000, delay: 8000 });
      await p.goto(m.url({ clock: 'manual', mute: 1, hizli: 1 }));
      await p.until(`!/is-brand/.test(${intro}) && /is-open/.test(${intro}) || window.__hata`, 30000);
      await new Promise(r => setTimeout(r, 900)); await anim(2500); await shot('yukleme');
      // 2. welcome: no delay; ready
      m.sifirla(true); m.ayar({ delay: 0 });
      await p.goto(m.url({ clock: 'manual', mute: 1, hizli: 1 }));
      await p.until(`/is-ready/.test(${intro}) || window.__hata`, 40000);
      await sahne(30); await anim(2600); await sahne(2); await shot('karsilama');
      // 3. the game after the tap
      await p.eval(`document.querySelector('[data-ui="intro-continue"]').click()`);
      await p.until('window.__hazir || window.__hata', 20000); await sahne(30); await anim(1000); await shot('oyun');
      await p.close(); p = null;
    }
  } finally { if (p) await p.close().catch(() => {}); if (m) { m.ayar({ delay: 0 }); await m.kapat(); } tmpOff(); }
  spawnSync('python', [path.join(__dirname, 'sheet.py'), path.join(OUT, 'karsilama.jpg'), '3', '360'].concat(jpgs), { stdio: 'inherit' });
  yaz(path.join(OUT, 'olcum.json'), kayit);
  const kotu = Object.entries(kayit).filter(([k, v]) => !/oyun$/.test(k) && (v.kesik.length || v.tasma.length));
  for (const [k, v] of kotu) console.log(k + ': ' + v.kesik.concat(v.tasma).join('; '));
  console.log(kotu.length ? kotu.length + ' shots with something cut or spilling' : 'nothing cut, no text spilling, at every size');
  process.exit(kotu.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
