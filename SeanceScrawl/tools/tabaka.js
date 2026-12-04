#!/usr/bin/env node
/* tabaka.js: the chief's one contact sheet qa/SEF-TABAKA.jpg (brief AWB40 step 7): the intro, the idle scene, the approach moment
   (the planchette trembles on a near-miss), a big win, Madame at full size at rest and at her extreme pose (from qa/kanit/maskot/),
   the bar on a phone (390x844) and in the popout (400x225), the cover (store-art previews).
     node tools/tabaka.js [--port P+6]          (run node tools/kanit.js maskot first)
   One headless browser through kits/tools/cdp.js; the game on the mock RGS; stepped clock except for the intro. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, paket } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 6), OR = (paket() || {}).ornekler || {};
const D = path.join(QA, 'tabaka'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const py = process.platform === 'win32' ? 'python' : 'python3';
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
const adimCok = async (p, ms) => { for (let t = 0; t < ms; t += 50) await adim(p, Math.min(50, ms - t)); };
(async () => {
  tmpOn();
  const mock = await mockBaslat({ port: PORT });
  const p = await cdp().open({ width: 1280, height: 720 });
  const ac = async (q, force) => {
    mock.sifirla(true); mock.ayar({ force: force || {} });
    await p.goto(mock.url(Object.assign({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }, q || {})));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
    const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
    await adimCok(p, 1500);
  };
  const kareler = [];
  const cek = async (ad, etiket) => { const f = path.join(D, ad + '.jpg'); await p.shot(f); kareler.push([f, etiket]); };
  try {
    // 1. the intro on the real clock (the shell's welcome with the game's cards)
    mock.sifirla(true); await p.goto(mock.url({ mute: 1 }));
    await p.until('window.__hazir || window.__hata', 40000); await p.wait(3500); await cek('1-giris', 'intro');
    // 2. idle scene
    await ac(); await adimCok(p, 2500); await cek('2-bosta', 'idle 1280x720');
    // 3. the approach: a two-digit granny round, the first near-miss tremble
    await ac({}, { granny: OR.granny.twoDigit }); p.eval('Kabuk.son.spin()').catch(() => {});
    for (let i = 0; i < 600 && !await p.eval('SahneOyun.sayac.titreme >= 1'); i++) await adim(p, 25);
    await adimCok(p, 250); await cek('3-yaklasma', 'approach (near-miss)');
    // 4. a big win: the x1000 granny round, the shell's big win moment
    await ac({}, { granny: OR.granny.x1000 }); p.eval('Kabuk.son.spin()').catch(() => {});
    const bw = `(() => { const e = document.querySelector('[data-ui="bigwin"]'); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; })()`;
    for (let i = 0; i < 1600 && !await p.eval(bw); i++) await adim(p, 25);
    await adimCok(p, 1600); await cek('4-buyuk', 'big win x1000');
    // 5. the bar on a phone and in the popout
    for (const [w, h, ad] of [[390, 844, '6-telefon'], [400, 225, '7-popout']]) { await p.size(w, h, false); await p.wait(300); await ac(); await adimCok(p, 1200); await cek(ad, 'bar ' + w + 'x' + h); }
  } finally { await p.close().catch(() => {}); await mock.kapat(); tmpOff(); }
  // 6. Madame from the proof pack (rest + the extreme pose), the cover previews
  const M = path.join(QA, 'kanit', 'maskot');
  for (const [f, e] of [['idle-50.jpg', 'Madame at rest (full size)'], ['stamp-50.jpg', 'Madame extreme: stamp'], ['startled-30.jpg', 'Madame extreme: startled']]) if (fs.existsSync(path.join(M, f))) kareler.push([path.join(M, f), e]);
  for (const [f, e] of [['store-art/kapak-3x4-onizleme.jpg', 'cover 3:4'], ['store-art/kapak-16x9-onizleme.jpg', 'cover 16:9']]) if (fs.existsSync(path.join(ROOT, f))) kareler.push([path.join(ROOT, f), e]);
  const prog = `import sys, json
from PIL import Image, ImageDraw
out, items = sys.argv[1], json.loads(sys.argv[2])
CW, CH, COLS = 420, 300, 4
rows = (len(items) + COLS - 1) // COLS
s = Image.new('RGB', (COLS * CW, rows * CH), (30, 30, 34)); d = ImageDraw.Draw(s)
for i, (f, lab) in enumerate(items):
    im = Image.open(f).convert('RGB'); im.thumbnail((CW - 8, CH - 24))
    x, y = (i % COLS) * CW, (i // COLS) * CH
    s.paste(im, (x + (CW - im.width) // 2, y + 20 + (CH - 24 - im.height) // 2))
    d.text((x + 6, y + 4), lab, fill=(255, 230, 120))
s.save(out, quality=85)`;
  const r = spawnSync(py, ['-c', prog, path.join(QA, 'SEF-TABAKA.jpg'), JSON.stringify(kareler)], { encoding: 'utf8' });
  if (r.status) { console.error(r.stderr); process.exit(1); }
  console.log('qa/SEF-TABAKA.jpg: ' + kareler.length + ' frames: ' + kareler.map(k => k[1]).join(' | '));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
