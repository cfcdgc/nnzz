#!/usr/bin/env node
/* Quick smoke run of the real game (merge agent's own tool): opens the game on the mock RGS, plays the given recorded rounds
   (mode:id ...) with every card auto-continued, and reports page errors, hooks, stage counters and the layout box.
     node tools/dene.js [mode:id ...] [--hiz 4] [--shot qa/dene] [--boyut 1280x720]
   Default rounds: base loss, base win, Fifth Sun, Night of the Jaguar, Obsidian Strike, Feathered Serpent, Mystery Night. */
'use strict';
const path = require('path'), fs = require('fs');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, sleep } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 2);
const TURLAR = A._.length ? A._ : ['base:4', 'base:1', 'base:10000001', 'base:30000001', 'strike:14956', 'serpent:4341', 'mystery:30000001'];
const [W, H] = String(A.boyut || '1280x720').split('x').map(Number);
(async () => {
  tmpOn(); let p = null, mock = null, kod = 0;
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: W, height: H });
    await p.goto(mock.url({ hizli: 1, giris: 0, mute: 1, sahneHiz: A.hiz || 4 }));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
    const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
    await p.eval(`window.__errs = []; window.addEventListener('error', e => __errs.push(String(e.message))); window.addEventListener('unhandledrejection', e => __errs.push(String(e.reason && e.reason.stack || e.reason)));
      setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 60)`);
    await sleep(800);
    if (A.shot) { fs.mkdirSync(path.join(QA, A.shot), { recursive: true }); await p.shot(path.join(QA, A.shot, 'bosta.jpg')); }
    console.log('kutu', JSON.stringify(await p.eval('SahneOyun.kutu()')));
    for (const t of TURLAR) {
      const [mode, id] = t.split(':');
      mock.ayar({ force: { [mode]: +id } });
      const tur = mode === 'base' ? 'taban' : await p.eval(`(Kabuk.son.oyun.modlar.find(m => m.id === '${mode}') || {}).tur`);
      if (mode !== 'base') { await p.eval(`Kabuk.son.ozellik('${mode}', true)`).catch(e => console.log('ozellik', e.message)); await sleep(150); }
      const t0 = Date.now();
      if (mode !== 'base') await p.eval(`Kabuk.son.eylem('confirmOk')`).catch(e => console.log('confirm', e.message));
      await sleep(300);
      if (tur !== 'al') await p.eval('Kabuk.son.spin()').catch(e => console.log('spin', e.message));
      await sleep(400);
      const bitti = await p.until('!Kabuk.son.durum().busy && !SahneOyun.durum.mesgul', 240000);
      const r = await p.eval(`(() => { const o = __oyun, s = Sahne.test.durum().oyun; return { hata: o.hata, kanca: o.kanca.slice(-60).join(','), son: o.rounds.slice(-1)[0], errs: __errs.splice(0), disk: s.disk, sayac: { kalp: s.sayac.kalp, halka: s.sayac.halka, yilan: s.sayac.yilan, gece: s.sayac.gece, gecis: s.sayac.gecis, firlat: s.sayac.firlat }, maskot: s.maskot, tahta: s.tahta, bal: Kabuk.son.durum().balance }; })()`);
      console.log('\n== ' + t + (bitti ? '' : ' (NOT FINISHED)') + ' ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
      console.log(JSON.stringify(r).slice(0, 1400));
      if (A.shot) await p.shot(path.join(QA, A.shot, t.replace(':', '-') + '.jpg'));
      if (r.errs.length || r.hata) kod = 1;
      if (mode !== 'base') await p.eval(`Kabuk.son.ozellik('${mode}', false)`).catch(() => {});
    }
  } catch (e) { console.error('dene:', e.stack || e); kod = 1; }
  finally { if (p) await p.close(); if (mock) await mock.kapat(); tmpOff(); process.exit(kod); }
})();
