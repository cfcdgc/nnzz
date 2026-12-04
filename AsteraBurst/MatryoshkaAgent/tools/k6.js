#!/usr/bin/env node
/* K6 board: four frames of the real game on the stepped clock -> qa/K6.jpg (1600 px wide, 2 x 2):
   1 main screen (5 dolls, idle) · 2 a win (5 dolls opened, labels, live TOTAL) · 3 special round entry (Safehouse title on the
   stage) · 4 Red Square (gold dolls, crimson light).      node tools/k6.js [--port 8745]                                       */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, paket } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 5), OR = (paket() || {}).ornekler || {};
const D = path.join(QA, 'k6'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function ac(p, m) {
  await p.goto(m.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
  if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('not ready');
  await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
  await adim(p, 600);
}
const adimCok = async (p, ms) => { for (let t = 0; t < ms; t += 50) await adim(p, Math.min(50, ms - t)); };
const kadar = async (p, expr, max) => { for (let i = 0; i < (max || 2000) && !await p.eval(expr); i++) await adim(p, 40); };
(async () => {
  tmpOn(); let p, m; const f = [];
  try {
    m = await mockBaslat({ port: PORT }); p = await cdp().open({ width: 1280, height: 720 });
    m.ayar({ force: { x5: OR.x5.ciftAjan } }); await ac(p, m);
    await p.eval('Kabuk.son.secim(1)'); await adimCok(p, 2000); f.push(path.join(D, '1-ana.png')); await p.shot(f[0]);
    p.eval('Kabuk.son.spin()').catch(() => {}); await kadar(p, '!Kabuk.son.durum().busy && Sahne.test.durum().oyun.sayac.tur >= 1'); await adim(p, 400);
    f.push(path.join(D, '2-kazanc.png')); await p.shot(f[1]);
    m.sifirla(true); m.ayar({ force: { base: OR.base.safehouse } }); await ac(p, m);
    p.eval('Kabuk.son.spin()').catch(() => {}); await kadar(p, 'SahneOyun.baslik === "safehouse"'); await adimCok(p, 300);
    f.push(path.join(D, '3-ozel-giris.png')); await p.shot(f[2]);
    m.sifirla(true); m.ayar({ force: { base: OR.base.redsquare } }); await ac(p, m);
    p.eval('Kabuk.son.spin()').catch(() => {}); await kadar(p, 'Sahne.test.durum().oyun.ozel === "redsquare" && Sahne.test.durum().oyun.sayac.olay.bebek >= 4', 6000); await adimCok(p, 600);
    f.push(path.join(D, '4-redsquare.png')); await p.shot(f[3]);
  } finally { if (p) await p.close().catch(() => {}); if (m) await m.kapat(); tmpOff(); }
  const r = spawnSync('python', ['-c', `from PIL import Image
fs=${JSON.stringify(f)}
S=Image.new('RGB',(1600,900))
for i,x in enumerate(fs):
  im=Image.open(x).convert('RGB').resize((800,450)); S.paste(im,((i%2)*800,(i//2)*450))
S.save(r'${path.join(QA, 'K6.jpg')}',quality=86)
print('K6', S.size)`], { encoding: 'utf8' });
  console.log(r.stdout, r.stderr);
})();
