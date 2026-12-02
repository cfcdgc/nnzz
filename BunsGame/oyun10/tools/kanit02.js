#!/usr/bin/env node
/* Orchestra evidence sheets of the real game on the manual clock (one headless browser through kits/tools/cdp.js, muted):
     node tools/kanit02.js [--out <dir>]      (default <root>/orkestra/kanit02)
   BG30-maskot.jpg   the mascot at full size in the game: idle and a big reaction (crop of the 1280x720 frame, no scaling)
   BG30-bosta.jpg    the idle game, 8 frames over 4 s
   BG30-kazanc.jpg   a base round whose win shows a letter line and a high-symbol line (frames every 300 ms)
   BG30-mystery.jpg  the Mystery Deck purchase spin (dice counted reel by reel, slow reels after the second die)
   Round ids come from the engine (never a random spin loop). Frames are kept in qa/kanit/kanit02/. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), OUT = path.resolve(A.out || path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit02')), TMPD = path.join(QA, 'kanit', 'kanit02');
const py = process.platform === 'win32' ? 'python' : 'python3';
const E = require(path.join(ROOT, 'engine.js'));
const HARF = 'TJQKA', YUKSEK = 'CGRP';
const kazancId = kimlikBul('base', b => { const w = b.events.find(e => e.type === 'win'); return !b.events.some(e => e.type === 'fsTrigger') && w && w.lines.some(l => HARF.includes(l.sym)) && w.lines.some(l => YUKSEK.includes(l.sym)) && b.payoutMultiplier < 2000; }, 20000);
const mysteryId = kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'arms') && b.payoutMultiplier < 60000);
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
const sheet = (out, cols, cw, files) => { const r = spawnSync(py, [path.join(__dirname, 'sheet.py'), out, String(cols), String(cw)].concat(files), { encoding: 'utf8' }); if (r.status) console.error(r.stderr); };

(async () => {
  tmpOn(); fs.mkdirSync(OUT, { recursive: true }); fs.rmSync(TMPD, { recursive: true, force: true }); fs.mkdirSync(TMPD, { recursive: true });
  let p = null, mock = null; const ozet = { kazancId, mysteryId };
  try {
    mock = await mockBaslat({ port: AYAR.port + 5 });
    p = await cdp().open({ width: 1280, height: 720 });
    const ac = async () => {
      await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
      if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
      await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
      await adim(p, 1500);
    };
    const kare = async (ad, i) => { const f = path.join(TMPD, ad + '-' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); return f; };
    // the mascot: idle, then a big reaction mid-clip; crop around the mascot box (stage px -> CSS px)
    await ac();
    const kut = await p.eval(`JSON.stringify((() => { const M = SahneOyun.maskot, b = M.view.getBounds(), r = Sahne.app.canvas.getBoundingClientRect(), k = r.width / Sahne.app.screen.width; return [b.x * k + r.left, b.y * k + r.top, b.width * k, b.height * k]; })())`);
    const [bx, by, bw, bh] = JSON.parse(kut), crop = [Math.max(0, Math.round(bx - 40)), Math.max(0, Math.round(by - 10)), Math.min(1280, Math.round(bx + bw + 40)), Math.min(720, Math.round(by + bh + 10))];
    const m1 = await kare('maskot-idle', 0);
    const POZ = `JSON.stringify((() => { const M = SahneOyun.maskot, f = n => { const q = M.nokta(n, 0, 0); return [Math.round((q.x + M.view.x) * 10) / 10, Math.round((q.y + M.view.y) * 10) / 10]; }; return { govde: f('govde'), bas: f('bas'), kokL: f('kokL'), kokR: f('kokR') }; })())`;
    const aralik = l => { const o = {}; for (const k of Object.keys(l[0])) { const xs = l.map(v => v[k][0]), ys = l.map(v => v[k][1]); o[k] = [Math.round(Math.max(...xs) - Math.min(...xs)), Math.round(Math.max(...ys) - Math.min(...ys))]; } return o; };
    await p.eval('void SahneOyun.maskot.tepki("react_big")'); const rb = [JSON.parse(await p.eval(POZ))];
    for (let i = 0; i < 5; i++) { await adim(p, 105); rb.push(JSON.parse(await p.eval(POZ))); }
    const m2 = await kare('maskot-react', 0);
    for (let i = 0; i < 6; i++) { await adim(p, 100); rb.push(JSON.parse(await p.eval(POZ))); }
    ozet.hareketReactBig = aralik(rb);
    await p.eval('void (SahneOyun.maskot.birak && SahneOyun.maskot.birak())'); await adim(p, 900);
    await p.eval('void SahneOyun.maskot.tepki("react_small")'); await adim(p, 500); const m3 = await kare('maskot-small', 0);
    const kes = spawnSync(py, ['-c', `import sys\nfrom PIL import Image\nc=[int(x) for x in sys.argv[1].split(',')]\nims=[Image.open(f).crop(c) for f in sys.argv[3:]]\nw=sum(i.width for i in ims)+8*(len(ims)-1); h=max(i.height for i in ims)\no=Image.new('RGB',(w,h),(20,20,20)); x=0\nfor i in ims: o.paste(i,(x,0)); x+=i.width+8\no.save(sys.argv[2],quality=86)`, crop.join(','), path.join(OUT, 'BG30-maskot.jpg'), m1, m2, m3], { encoding: 'utf8' });
    if (kes.status) console.error(kes.stderr);
    ozet.maskot = { kutu: crop };
    // idle: 8 frames over 4 s
    await adim(p, 1500); const bp = [], bos = [];
    for (let i = 0; i < 8; i++) { for (let j = 0; j < 5; j++) { await adim(p, 100); bp.push(JSON.parse(await p.eval(POZ))); } bos.push(await kare('bosta', i)); }
    ozet.hareketBosta = aralik(bp);
    const fark = spawnSync(py, ['-c', `import sys
from PIL import Image, ImageChops
c=[int(x) for x in sys.argv[1].split(',')]
ims=[Image.open(f).convert('L').crop(c) for f in sys.argv[2:]]
r=[]
for a,b in zip(ims,ims[1:]):
  d=ImageChops.difference(a,b).point(lambda v:255 if v>18 else 0)
  r.append(round(100*sum(1 for v in d.getdata() if v)/(d.width*d.height),1))
print(r)`, crop.join(','), ...bos], { encoding: 'utf8' });
    ozet.maskotKareFarkYuzde = (fark.stdout || fark.stderr).trim();
    sheet(path.join(OUT, 'BG30-bosta.jpg'), 4, 480, bos);
    // a win with a letter line and a high-symbol line
    mock.ayar({ force: { base: kazancId } }); await ac();
    p.eval('Kabuk.son.spin()').catch(() => {});
    let n = 0; while (n++ < 200 && !await p.eval('(SahneOyun.sayac.olay.win || 0) > 0')) await adim(p, 50);
    const kz = []; for (let i = 0; i < 12; i++) { kz.push(await kare('kazanc', i)); await adim(p, 300); }
    ozet.kazancKol = JSON.parse(await p.eval('JSON.stringify({ hatKolu: SahneOyun.sayac.hatKolu, kolEnUzun: SahneOyun.sayac.kolEnUzun, tepki: SahneOyun.tepkiSay })'));
    sheet(path.join(OUT, 'BG30-kazanc.jpg'), 4, 480, kz);
    // the Mystery Deck purchase spin: from the spin to the bonus card
    mock.ayar({ force: { mystery: mysteryId } }); await ac();
    await p.eval(`(async () => { const k = Kabuk.son; k.ozellik('mystery'); await new Promise(r => setTimeout(r, 50)); k.eylem('confirmOk', { id: 'mystery' }); await new Promise(r => setTimeout(r, 50)); k.ui.closeAll(); })()`);
    await p.eval(`window.__kart = 0; setInterval(() => { if (Kabuk.son.durum().bekleyen === 'bonusintro') window.__kart = 1; }, 20)`);
    await p.eval(`(() => { window.__tutKart = true; })()`);
    p.eval('Kabuk.son.spin()').catch(() => {});
    const my = []; for (let i = 0; i < 14; i++) { await adim(p, 380); my.push(await kare('mystery', i)); if (await p.eval('window.__kart === 1')) break; }
    sheet(path.join(OUT, 'BG30-mystery.jpg'), 4, 480, my);
    ozet.kare = { bosta: bos.length, kazanc: kz.length, mystery: my.length }; ozet.hatalar = p.errors.slice(0, 4);
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  console.log(JSON.stringify(ozet));
})().catch(e => { console.error(e); process.exit(1); });
