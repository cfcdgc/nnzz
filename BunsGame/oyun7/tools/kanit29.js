#!/usr/bin/env node
/* Before / after proof frames of the 29 Nov motion pass (orkestra/ORTAK-29kasim.md), in the REAL game on the manual clock:
     node tools/kanit29.js <etiket> [--port 8645]          (etiket: once | sonra)
   -> qa/kanit29/<etiket>/ : bosta_0..7.jpg (idle, 4 s, one frame every 0.5 s), kazanc_0..7.jpg (base round 8: a 10 + J + Cowboy
      Cactus win, one frame every 0.14 s from the start of the win event), maskot_*.jpg (1920x1080 window: the beetle at rest and
      four reactions, three frames each), kutu.json (cell / beetle boxes for the crops).
   Then: python tools/kanit29.py (contact sheets into <root>/orkestra/kanit29/BG7-*.jpg).
   One headless browser through kits/tools/cdp.js; mock RGS on its own port; everything closed and removed at the end. */
'use strict';
const fs = require('fs'), path = require('path');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, yaz } = require('./ortak.js');
const A = args(), ETIKET = A._[0] || 'sonra', PORT = +(A.port || AYAR.port + 5), OUT = path.join(QA, 'kanit29', ETIKET);
const KAZANC_ID = 8;                     // base: first win = 10 (5) + J (5) + Cowboy Cactus (6), no bonus (engine.js, found by search)
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);

// a blank capture (the whole window one flat colour: a full-size frame of this game is 150-400 KB as jpeg, a flat one ~12 KB) is
// taken again after one more drawn frame (29 Nov: the first shot after the 1920x1080 resize once came back flat cyan)
let BOS = 0;
async function cek(p, f) { for (let i = 0; i < 4; i++) { await p.shot(f); if (fs.statSync(f).size > 40000) return; BOS++; console.log('kanit29: blank capture, again: ' + path.basename(f)); await adim(p, 16); } throw new Error('blank capture 4 times: ' + f); }

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  tmpOn();
  let p = null, mock = null; const kutu = {};
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    const ac = async () => {
      await p.goto(mock.url({ clock: 'manual', hizli: 0, giris: 0, mute: 1 }));
      if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('game not ready');
      const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
      await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
      await adim(p, 500);
    };
    console.log('kanit29: idle');
    // 1. idle: 4 s, a frame every 0.5 s (after 3 s of settling)
    mock.sifirla(true); await ac(); await adim(p, 3000);
    for (let i = 0; i < 8; i++) { await cek(p, path.join(OUT, 'bosta_' + i + '.jpg')); await adim(p, 500); }
    if (A.sadece === 'bosta') return;                    // quick look while tuning the background
    console.log('kanit29: win');
    // 2. win: the 10 + J + cactus step of round 8, from the frame the win event starts
    mock.sifirla(true); mock.ayar({ force: { base: KAZANC_ID } }); await ac();
    p.eval('void Kabuk.son.spin()').catch(() => {});
    let n = 0; while (n++ < 400 && !await p.eval('(SahneOyun.sayac.olay.win || 0) >= 1')) await adim(p, 40);
    const k = JSON.parse(await p.eval('JSON.stringify(SahneOyun.kutu())'));
    const E = mock.motor, w = E.playRound('base', KAZANC_ID).events.find(e => e.type === 'win');
    kutu.izgara = k.izgara; kutu.hucre = k.hucre; kutu.kumeler = w.clusters.map(c => ({ sym: c.sym, cells: c.cells.map(i => [Math.floor(i / 5), i % 5]) }));
    for (let i = 0; i < 8; i++) { await adim(p, 140); await cek(p, path.join(OUT, 'kazanc_' + i + '.jpg')); }
    console.log('kanit29: beetle');
    // 3. the beetle at full size in a 1920x1080 window: rest + spin start, small win, big win, bonus trigger (3 frames each)
    await p.size(1920, 1080, false); await p.until('innerWidth === 1920 && innerHeight === 1080', 8000);
    mock.sifirla(true); await ac(); await adim(p, 2500);
    const mk = async () => JSON.parse(await p.eval('JSON.stringify(SahneOyun.maskotKutu())'));
    kutu.maskot = await mk(); await cek(p, path.join(OUT, 'maskot_dinlen.jpg'));
    for (let i = 1; i <= 6; i++) { await adim(p, 1000); await cek(p, path.join(OUT, 'maskot_bosta_' + i * 1000 + '.jpg')); }   // the idle loop, 1 s apart
    for (const [ad, ts] of [['spin', [120, 300, 560]], ['kazanc', [120, 280, 560]], ['buyuk', [220, 480, 1000]], ['bonus', [240, 600, 1400]]]) {
      await p.eval(`void SahneOyun.mT(${JSON.stringify(ad)})`); let t = 0;
      for (const ms of ts) { await adim(p, ms - t); t = ms; await cek(p, path.join(OUT, 'maskot_' + ad + '_' + ms + '.jpg')); }
      await p.eval('void SahneOyun.maskot.birak()'); await adim(p, 1600);
    }
    kutu.maskotEkran = [1920, 1080]; kutu.bosKare = BOS;
    yaz(path.join(OUT, 'kutu.json'), kutu);
    console.log('kanit29: ' + ETIKET + ' ' + fs.readdirSync(OUT).length + ' files');
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})().catch(e => { console.error(e); process.exit(2); });
