#!/usr/bin/env node
/* Frame strips of the real game on the manual clock (qa/ANIM-TANI.md): one forced round, N frames every `ms` from the moment
   an expression turns true. Frames are cropped to the gate and joined into one contact sheet by tools/sheet.py.
     node tools/film.js <ad> --tur kemik|buyuk|ways --an "<expr>" [--n 24] [--ms 100] [--port 8615] [--w 1280 --h 720]
   Output: qa/film/<ad>/f00.jpg ... and qa/film/<ad>.jpg (sheet). */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), AD = A._[0] || 'film', PORT = +(A.port || AYAR.port + 5), N = +(A.n || 24), MS = +(A.ms || 100);
const W = +(A.w || 1280), H = +(A.h || 720), S = 1000000;
const ev = (b, t) => b.events.filter(e => e.type === t), sade = b => !b.events.some(e => e.type === 'fsTrigger');
const TUR = {
  kemik: () => kimlikBul('base', b => sade(b) && ev(b, 'bones').length === 1 && ev(b, 'bones')[0].grabs.length >= 2 && ev(b, 'win').length === 1 && b.payoutMultiplier >= 300 && b.payoutMultiplier < 2000),
  ways: () => kimlikBul('base', b => sade(b) && ev(b, 'win').length === 1 && ev(b, 'win')[0].wins.length >= 3 && ev(b, 'bones').length === 0),
  buyuk: () => kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 5000 && ev(b, 'bones').length === 1, 300000),
  olu: () => kimlikBul('base', b => sade(b) && b.payoutMultiplier === 0 && ev(b, 'bones').length === 0),
};
const OUT = path.join(ROOT, 'qa', 'film', AD);
let p, mock;
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); tmpOn();
  const id = TUR[A.tur || 'kemik'](); console.log('round', A.tur || 'kemik', id);
  try {
    mock = await mockBaslat({ port: PORT }); mock.sifirla(true); mock.ayar({ balance: 100000 * S, force: { base: id } });
    p = await cdp().open({ width: W, height: H });
    await p.goto(mock.url({ clock: 'manual', hizli: A.hizli || 1, giris: 0, mute: 1 }));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
    await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (!window.__tut && d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 40)`);
    if (A.tut) await p.eval('window.__tut = true');
    await adim(1500); p.eval('Kabuk.son.spin()');
    const an = A.an || 'true'; let ok = false;
    for (let t = 0; t < 40000; t += 40) { if (await p.eval(`!!(${an})`)) { ok = true; break; } await adim(40); }
    if (!ok) throw new Error('moment never came: ' + an);
    const files = [];
    for (let i = 0; i < N; i++) { const f = path.join(OUT, 'f' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); files.push(f); await adim(MS); }
    if (p.errors.length) console.error('page errors: ' + p.errors.slice(0, 3).join(' | '));
    const crop = A.crop || '250,0,1030,610';
    execFileSync('python', [path.join(__dirname, 'film-sheet.py'), path.join(ROOT, 'qa', 'film', AD + '.jpg'), String(A.sutun || 6), String(A.gen || 300), crop, String(MS), ...files], { stdio: 'inherit' });
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})().catch(e => { console.error(e && e.message || e); process.exit(1); });
