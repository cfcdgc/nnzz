#!/usr/bin/env node
/* 29 Nov proof strips (orkestra/ORTAK-29kasim.md), real game on the manual clock:
     node tools/kanit29.js [bosta] [kazanc] [maskot] [--ek -once] [--port 8614]
   bosta  : idle, 4 s, 8 frames every 500 ms, whole screen          -> orkestra/kanit29/AW17-bosta<ek>.jpg
   kazanc : one round with a letter way and a high-symbol way (no bones), 2 x 8 frames every 120 ms from the win, board crop
                                                                     -> AW17-kazanc<ek>.jpg
   maskot : the dog full size in the game (1920x1080 crop) + a reaction strip (spin start, small win bark, big win, bonus howl)
                                                                     -> AW17-maskot<ek>.jpg
   Rounds are found with the engine. One headless browser (kits/tools/cdp.js), the mock RGS on its own port, both closed. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 4), EK = A.ek || '', S = 1000000;
const OUT = path.resolve(path.join(ROOT, '..', '..', 'orkestra', 'kanit29')), TMPD = path.join(ROOT, 'qa', 'kanit29');
const ev = (b, t) => b.events.filter(e => e.type === t), sade = b => !b.events.some(e => e.type === 'fsTrigger');
const LOW = /^L\d$/, HIGH = /^H\d$/;
let p, mock;
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function kadar(expr, maxMs, step) { for (let t = 0; t < (maxMs || 20000); t += (step || 40)) { if (await p.eval(`!!(${expr})`)) return true; await adim(step || 40); } return false; }
async function ac(w, h, force) {
  mock.sifirla(true); mock.ayar(Object.assign({ balance: 100000 * S }, force ? { force } : {}));
  await p.size(w, h, false);
  await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
  if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
  const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
  await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 40)`);
  await adim(800);
}
const kare = async (ad) => { const f = path.join(TMPD, ad + '.jpg'); await p.shot(f); return f; };
function sheet(out, cols, cw, crop, ms, files) { execFileSync('python', [path.join(__dirname, 'film-sheet.py'), out, String(cols), String(cw), crop, String(ms), ...files], { stdio: 'inherit' }); }

const AN = {
  async bosta() {
    await ac(1280, 720); await adim(2500); const fs_ = [];
    for (let i = 0; i < 8; i++) { fs_.push(await kare('bosta' + i)); await adim(500); }
    sheet(path.join(OUT, 'AW17-bosta' + EK + '.jpg'), 4, 400, '0,0,1280,720', 500, fs_);
  },
  async kazanc() {
    const id = kimlikBul('base', b => { if (!sade(b) || ev(b, 'bones').length || ev(b, 'win').length !== 1) return false; const w = ev(b, 'win')[0].wins;
      return w.length === 2 && w.some(x => LOW.test(x.sym)) && w.some(x => HIGH.test(x.sym)); }, 20000);
    if (!id) throw new Error('no round with a letter way and a high way');
    const b = mock ? require(path.join(ROOT, 'engine.js')).playRound('base', id) : null; console.log('round', id, JSON.stringify(ev(b, 'win')[0].wins.map(w => w.sym + ':' + w.cells.length)));
    await ac(1920, 1080, { base: id }); p.eval('void Kabuk.son.spin()');
    if (!await kadar('(Sahne.test.durum().oyun.sayac.olay.win || 0) >= 1', 30000, 30)) throw new Error('no win');
    const k = await p.eval('Sahne.test.durum().oyun.kutu.cerceve'); const crop = [k.x, k.y, k.x + k.w, k.y + k.h].map(Math.round).join(',');
    const fs_ = []; for (let i = 0; i < 16; i++) { fs_.push(await kare('kazanc' + i)); await adim(120); }
    sheet(path.join(OUT, 'AW17-kazanc' + EK + '.jpg'), 8, 300, crop, 120, fs_);
  },
  async maskot() {
    const id = kimlikBul('base', b => sade(b) && ev(b, 'win').length === 1 && !ev(b, 'bones').length && ev(b, 'win')[0].wins.some(w => w.heads >= 3) && b.payoutMultiplier < 500, 20000);
    await ac(1920, 1080, { base: id }); await adim(1500);
    const k = await p.eval('Sahne.test.durum().oyun.kutu'), c = k.cerceve;
    // full size: the heads and the lintel, 1:1 pixels of a 1920x1080 screen
    const dog = [Math.round(c.x - 60), Math.max(0, Math.round(k.y - 10)), Math.round(c.x + c.w + 60), Math.round(c.y + c.h * 0.36)].join(',');
    const full = await kare('maskot-full');
    execFileSync('python', [path.join(__dirname, 'film-sheet.py'), path.join(TMPD, 'maskot-full-crop.jpg'), '1', '1100', dog, '0', full], { stdio: 'inherit' });
    // reaction strip: spin start then the 3-head bark of a small win, 8 frames every 160 ms; then the big win reaction, 8 frames
    const fs_ = []; p.eval('void Kabuk.son.spin()'); await adim(60);
    for (let i = 0; i < 8; i++) { fs_.push(await kare('m-spin' + i)); await adim(110); }
    await kadar('(Sahne.test.durum().oyun.sayac.olay.win || 0) >= 1', 30000, 30);
    for (let i = 0; i < 8; i++) { fs_.push(await kare('m-bark' + i)); await adim(130); }
    await kadar('!Sahne.test.durum().oyun.mesgul', 30000, 60); await adim(800);
    await p.eval(`void SahneOyun.maskot.tepki('react_big')`);
    for (let i = 0; i < 8; i++) { fs_.push(await kare('m-big' + i)); await adim(200); }
    await adim(1500); await p.eval(`void SahneOyun.maskot.tepki('bonus_trigger')`);
    for (let i = 0; i < 8; i++) { fs_.push(await kare('m-trig' + i)); await adim(280); }
    // full size at the peaks of three reactions (body up / howl / proud): seams, gaps, detached parts are looked for here
    const tepe = [];
    await adim(1500); await p.eval(`void SahneOyun.maskot.tepki('react_big')`); await adim(260); tepe.push(await kare('tepe-big'));
    await adim(2000); await p.eval(`void SahneOyun.maskot.tepki('bonus_trigger')`); await adim(900); tepe.push(await kare('tepe-trig'));
    await adim(2500); await p.eval(`void SahneOyun.maskot.tepki('proud')`); await adim(420); tepe.push(await kare('tepe-proud'));
    sheet(path.join(TMPD, 'maskot-tepe.jpg'), 3, 700, dog, 0, tepe);
    const yakin = [Math.round(c.x + c.w * 0.12), Math.max(0, Math.round(k.y - 10)), Math.round(c.x + c.w * 0.88), Math.round(c.y + c.h * 0.24)].join(',');
    sheet(path.join(TMPD, 'maskot-strip.jpg'), 8, 260, yakin, 120, fs_);
    execFileSync('python', ['-c', `from PIL import Image
a=Image.open(r'${path.join(TMPD, 'maskot-full-crop.jpg')}'); b=Image.open(r'${path.join(TMPD, 'maskot-strip.jpg')}')
import os
c=Image.open(r'${path.join(TMPD, 'maskot-tepe.jpg')}') if os.path.exists(r'${path.join(TMPD, 'maskot-tepe.jpg')}') else Image.new('RGB',(1,1))
W=max(a.width,b.width,c.width); s=Image.new('RGB',(W,a.height+b.height+c.height),(30,30,30)); s.paste(a,(0,0)); s.paste(c,(0,a.height)); s.paste(b,(0,a.height+c.height)); s.save(r'${path.join(OUT, 'AW17-maskot' + EK + '.jpg')}',quality=82); print('maskot', s.size)`], { stdio: 'inherit' });
  },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.rmSync(TMPD, { recursive: true, force: true }); fs.mkdirSync(TMPD, { recursive: true }); tmpOn();
  const sec = A._.length ? A._ : ['bosta', 'kazanc', 'maskot'];
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const a of sec) { console.log('--', a); await AN[a](); }
    if (p.errors.length) console.error('page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
