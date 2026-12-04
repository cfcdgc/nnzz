#!/usr/bin/env node
/* Quick smoke run of the real game (mock RGS, one headless browser via kits/tools/cdp.js, muted):
     node tools/duman.js [--boy 1280x720] [--mod glider] [--id N] [--kare 0.5,1.5,2.5] [--cikti qa/bak/duman] [--tur 1] [--manual]
   Opens the game, closes the intro, forces the round (mode + simulation id), takes screenshots at the given seconds after FLY
   and prints page errors and the stage's state. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, args, tmpOn, tmpOff, cdp, mockBaslat, sleep } = require('./ortak.js');
const A = args(), [W, H] = String(A.boy || '1280x720').split('x').map(Number);
const OUT = path.resolve(ROOT, A.cikti || 'qa/bak/duman'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  tmpOn(); let p = null, m = null;
  try {
    m = await mockBaslat({ port: +(A.port || 8962) });
    if (A.mod && A.id) m.ayar({ force: { [A.mod]: +A.id } });
    p = await cdp().open({ width: W, height: H, mobile: W < H });
    await p.goto(m.url({ giris: '0', mute: '1' }));
    for (let i = 0; i < 80; i++) { if (await p.eval('!!(window.__hazir || window.__hata)')) break; await sleep(250); }
    const hata = await p.eval('window.__hata || null'); if (hata) { console.log('BOOT ERROR', hata); return; }
    await sleep(1500);
    await p.shot(path.join(OUT, 'bosta.png'));
    const turlar = +(A.tur || 1), kareler = String(A.kare || '0.6,1.6,2.4,3.2').split(',').map(Number);
    for (let t = 0; t < turlar; t++) {
      if (A.mod) {
        const fold = A.mod.replace(/\d+$/, ''), n = (A.mod.match(/\d+$/) || ['1'])[0];
        if (fold !== 'express') {
          await p.eval(`Oyun.katlamaSec('${fold}') && SahneOyun.katlamaGoster('${fold}')`);
          await p.eval(`Kabuk.son.secim(${['1', '3', '5'].indexOf(n)})`);
        }
      }
      const t0 = Date.now();
      if (A.mod === 'express') p.eval(`Kabuk.son.ozellik('express')`).catch(() => {}); else p.eval('Kabuk.son.spin()').catch(() => {});
      if (A.mod === 'express') { await sleep(600); await p.eval(`(() => { const b = document.querySelector('[data-ui="confirm-ok"]'); if (b) b.click(); return !!b; })()`); }
      for (const s of kareler) { const w = s * 1000 - (Date.now() - t0); if (w > 0) await sleep(w); await p.shot(path.join(OUT, `t${t}-${s}.png`)); }
      for (let i = 0; i < 60; i++) { if (!(await p.eval('Kabuk.son.durum().busy'))) break; await sleep(250); }
    }
    await sleep(500); await p.shot(path.join(OUT, 'son.png'));
    const d = await p.eval('JSON.stringify({ oyun: Sahne.test.durum().oyun, kayit: { rounds: __oyun.rounds, hata: __oyun.hata, kanca: __oyun.kanca.slice(-12) }, ist: Sahne.istatistik(), eksik: Sahne.doku.eksikler ? Sahne.doku.eksikler() : null, durum: Kabuk.son.durum().turModu })');
    console.log(d);
    console.log('errors', JSON.stringify(p.errors.slice(0, 12)));
  } catch (e) { console.error('FAIL', e && e.stack || e); }
  finally { if (p) await p.close().catch(() => {}); if (m && m.kapat) await m.kapat().catch(() => {}); tmpOff(); }
})();
