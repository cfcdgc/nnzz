#!/usr/bin/env node
/* Mascot anatomy check in the REAL game (2 Dec night fix round): 1280x720, manual clock. For every state (idle and each
   reaction) the frame at a few points of its clip, cropped around the jaguar and scaled up, twice:
     - as painted (what the player sees)
     - with every part tinted by its limb (arms red/orange, legs blue/cyan, tail green, body grey, head yellow): a part that
       floats or an arm that reads as a leg shows at once
   node tools/anatomi.js [--durum idle,react_small,...] [--out qa/kanit/anatomi]   -> <out>/<state>-<t>.png + <out>/sayfa.jpg
   Numbers (bounds of each limb part, gaps between a child and its parent) -> <out>/anatomi.json                          */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 3), OUT = path.resolve(A.out || path.join(QA, 'kanit', 'anatomi'));
const DURUM = String(A.durum || 'idle,spin,anticipate,react_small,react_big,carpan,bonus,bonus_trigger,sad,giris_gunes,giris_savas,giris_gece').split(',');
const py = process.platform === 'win32' ? 'python' : 'python3';
const RENK = { kol_on_ust: 0xff3030, kol_on_alt: 0xff9090, omuz_on: 0xff3030, kol_arka_ust: 0xff8800, kol_arka_alt: 0xffc060, kalp: 0xffffff,
  bacak_on_ust: 0x2060ff, bacak_on_alt: 0x80a0ff, bacak_arka_ust: 0x00c0d0, bacak_arka_alt: 0x80ffff,
  kuyruk1: 0x20c040, kuyruk2: 0x60e060, kuyruk3: 0xa0ffa0, govde: 0x909090, pestamal: 0x606060 };
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); return new Promise(r => setTimeout(r, 0)); })()`);
(async () => {
  tmpOn(); let p = null, mock = null, kod = 0; const sonuc = { tarih: new Date().toISOString(), kareler: [] };
  try {
    fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    await p.goto(mock.url({ hizli: 1, giris: 0, mute: 1, clock: 'manual' }));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
    await adim(p, 800);
    const files = [];
    for (const d of DURUM) {
      const sure = await p.eval(`(() => { const m = SahneOyun.maskot; m.birak && m.birak(); return 1; })()`);
      await adim(p, 400);
      const k = await p.eval(`(() => { const m = SahneOyun.maskot; ${d === 'idle' ? '' : `m.tepki(${JSON.stringify(d)});`} return m.klipSuresi ? (m.klipSuresi(m.klip) || 1.2) : 1.2; })()`);
      const noktalar = d === 'idle' ? [0.5, 2.0] : [0.3, 0.55, 0.85].map(f => +(k * f).toFixed(2));
      let t0 = 0;
      for (const t of noktalar) {
        await adim(p, (t - t0) * 1000); t0 = t;
        const kutu = await p.eval(`(() => { const b = SahneOyun.maskot.view.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height, klip: SahneOyun.maskot.klip || null, durum: SahneOyun.maskot.durum }; })()`);
        const f1 = path.join(OUT, `${d}-${t}.png`), f2 = path.join(OUT, `${d}-${t}-renk.png`);
        await p.shot(f1);
        await p.eval(`(() => { const m = SahneOyun.maskot, R = ${JSON.stringify(RENK)}; for (const n of m.rig.parts.map(q => q.name)) { const o = m.parca(n); if (!o) continue; o.__t = o.tint; o.tint = R[n] != null ? R[n] : 0xffe040; } Sahne.step(0); })()`);
        await p.shot(f2);
        await p.eval(`(() => { const m = SahneOyun.maskot; for (const n of m.rig.parts.map(q => q.name)) { const o = m.parca(n); if (o && o.__t != null) o.tint = o.__t; } })()`);
        sonuc.kareler.push({ durum: d, t, kutu });
        files.push([f1, f2, kutu, `${d} t=${t}s (${kutu.klip || kutu.durum})`]);
      }
    }
    // crop around the jaguar (bounds + margin), side by side painted | tinted, scaled x2
    const spec = path.join(OUT, 'kirp.json'); fs.writeFileSync(spec, JSON.stringify(files));
    const r = spawnSync(py, [path.join(__dirname, 'anatomi_kirp.py'), spec, path.join(OUT, 'sayfa.jpg')], { encoding: 'utf8' });
    if (r.status) throw new Error(r.stderr); console.log(r.stdout.trim());
    yaz(path.join(OUT, 'anatomi.json'), sonuc);
  } catch (e) { console.error('anatomi:', e.stack || e); kod = 1; }
  finally { if (p) await p.close(); if (mock) await mock.kapat(); tmpOff(); process.exit(kod); }
})();
