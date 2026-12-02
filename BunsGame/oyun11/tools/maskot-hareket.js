#!/usr/bin/env node
/* Mascot motion measure (chief note 2 Dec: "only the face changes" = Poor animations risk). In the real game on the manual
   clock, at 1280x720, every part of the Rat King is sampled at 30 fps; displacement is in 1280-screen design px.
     node tools/maskot-hareket.js [--port 8876]
   Per state: body (torso/head) peak-to-peak, the largest limb travel, the claw/hand travel toward the board (-x), the share of
   frames where something moved > 0.3 px (motion fps). Output qa/kanit/maskot-hareket.json + .md */
'use strict';
const fs = require('fs'), path = require('path');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 6);
const DURUMLAR = [['idle', 4000], ['spin', 900], ['anticipate', 1500], ['react_small', 1100], ['react_big', 1900], ['sad', 1800], ['bonus', 2200], ['carpan', 1300], ['grab', 1600], ['bite', 1300], ['tap', 900]];
(async () => {
  tmpOn(); let mock, p; const sonuc = {};
  try {
    mock = await mockBaslat({ port: PORT }); p = await cdp().open({ width: 1280, height: 720 });
    await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
    if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
    await p.eval('Sahne.step(1500)');
    for (const [st, ms] of DURUMLAR) {
      const r = JSON.parse(await p.eval(`(() => { const S = SahneOyun, m = S.maskot, k = S.komp, Y = Sahne.yerlesim;
        const parts = ${JSON.stringify(['torso', 'head', 'capeL', 'capeR', 'legL', 'legR', 'armR_up', 'armR_lo', 'armL_up', 'armL_lo', 'crown', 'earL', 'earR', 'jaw', 'coinSlot', 'clawTip', 'tailRoot'])};
        if (${JSON.stringify(st)} !== "idle") S.mT(${JSON.stringify(st)}); else m.birak();
        const iz = {}; for (const q of parts) iz[q] = [];
        const al = () => { for (const q of parts) { const n = m.nokta(q, 0, 0); if (!n) continue; const g = k.toLocal(m.view.toGlobal(n)); iz[q].push([g.x * k.scale.x, g.y * k.scale.x]); } };
        al(); for (let t = 0; t < ${ms}; t += 33) { Sahne.step(33); al(); }
        const out = {}; let hareketli = 0, n = iz.torso.length;
        for (let i = 1; i < n; i++) { let mx = 0; for (const q of parts) { const a = iz[q][i - 1], b = iz[q][i]; if (a && b) mx = Math.max(mx, Math.hypot(b[0] - a[0], b[1] - a[1])); } if (mx > 0.3) hareketli++; }
        for (const q of parts) { const L = iz[q]; if (!L.length) continue; const x0 = L[0][0], y0 = L[0][1]; let ptp = 0, sol = 0; const xs = L.map(v => v[0]), ys = L.map(v => v[1]);
          ptp = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); sol = x0 - Math.min(...xs); out[q] = [Math.round(ptp * 10) / 10, Math.round(sol * 10) / 10]; }
        m.birak(); Sahne.step(1200); return JSON.stringify({ parca: out, hareketliKare: hareketli, kare: n - 1 }); })()`));
      const govde = Math.max(r.parca.torso[0], r.parca.head[0]), uzuv = Math.max(...Object.entries(r.parca).filter(([q]) => !/torso|head/.test(q)).map(([, v]) => v[0]));
      const tahtaya = Math.max(r.parca.armL_lo[1], r.parca.clawTip[1], r.parca.armR_lo[1], r.parca.coinSlot[1], r.parca.head[1]);
      sonuc[st] = { govde, uzuv, tahtaya, fps: Math.round(r.hareketliKare / r.kare * 30), parca: r.parca };
      console.log(st.padEnd(12), 'body p-p', govde, ' limb max', uzuv, ' toward board', tahtaya, ' motion fps', sonuc[st].fps);
    }
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  yaz(path.join(QA, 'kanit', 'maskot-hareket.json'), sonuc);
  const md = ['# Fare Kral hareket ölçümü (oyun içinde, 1280×720, adımlı saat 30 fps; tasarım px)', '', '| Durum | Gövde/baş tepe-tepe | En büyük uzuv yolu | Tahtaya doğru (−x) | Hareketli kare (fps) |', '|---|---|---|---|---|']
    .concat(Object.entries(sonuc).map(([k, v]) => `| ${k} | ${v.govde} | ${v.uzuv} | ${v.tahtaya} | ${v.fps} |`));
  yaz(path.join(QA, 'kanit', 'maskot-hareket.md'), md.join('\n') + '\n');
})().catch(e => { console.error(e); process.exit(2); });
