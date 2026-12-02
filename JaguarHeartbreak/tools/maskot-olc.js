#!/usr/bin/env node
/* Mascot motion measurement in the real game (manual clock): for idle and each reaction clip, the travel of key parts
   in design px (board composition space), sampled at 30 fps. Writes qa/maskot-olcum.json and prints a short table.
     node tools/maskot-olc.js [--port 8843]                                                                           */
'use strict';
const path = require('path'), fs = require('fs');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 3);
const PARCA = ['govde', 'bas', 'kuyruk3', 'kol_on_alt', 'kol_arka_alt', 'kalp', 'tac_on', 'pestamal'];
const KLIP = [['idle', 4.4], ['react_small', 1.5], ['react_big', 2.1], ['carpan', 1.4], ['bonus_trigger', 2.0], ['sad', 1.6]];
(async () => {
  tmpOn(); let p = null, mock = null, kod = 0;
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    await p.goto(mock.url({ hizli: 1, giris: 0, mute: 1, clock: 'manual' }));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
    const sonuc = {};
    for (const [durum, sure] of KLIP) {
      sonuc[durum] = await p.eval(`(() => {
        const k = SahneOyun.maskot, komp = SahneOyun.komp, P = ${JSON.stringify(PARCA)};
        if (${JSON.stringify(durum)} !== 'idle') k.tepki(${JSON.stringify(durum)}); else Sahne.step(500);
        const iz = {}; P.forEach(n => iz[n] = []);
        const kok = [];
        for (let i = 0; i <= ${Math.round(sure * 30)}; i++) {
          Sahne.step(1000 / 30);
          for (const n of P) { const o = k.parca(n); if (!o) continue; const g = komp.toLocal(o.getGlobalPosition()); iz[n].push([g.x, g.y]); }
          const v = komp.toLocal(k.view.getGlobalPosition()); kok.push([v.x, v.y]);
        }
        const out = {};
        for (const n of P) { const a = iz[n]; if (!a.length) continue;
          const xs = a.map(q => q[0]), ys = a.map(q => q[1]);
          let adim = 0; for (let i = 1; i < a.length; i++) adim = Math.max(adim, Math.hypot(a[i][0] - a[i-1][0], a[i][1] - a[i-1][1]));
          out[n] = { dx: +(Math.max(...xs) - Math.min(...xs)).toFixed(1), dy: +(Math.max(...ys) - Math.min(...ys)).toFixed(1), maxAdim: +adim.toFixed(1) };
        }
        out.durumSonu = k.durum;
        return out;
      })()`);
      await p.eval('Sahne.step(3000)');
    }
    fs.writeFileSync(path.join(QA, 'maskot-olcum.json'), JSON.stringify(sonuc, null, 1));
    for (const [d] of KLIP) console.log(d.padEnd(14), Object.entries(sonuc[d]).filter(([k]) => k !== 'durumSonu').map(([n, v]) => n + ' ' + v.dx + 'x' + v.dy + '/' + v.maxAdim).join('  '));
  } catch (e) { console.error('maskot-olc:', e.stack || e); kod = 1; }
  finally { if (p) await p.close(); if (mock) await mock.kapat(); tmpOff(); process.exit(kod); }
})();
