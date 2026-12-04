#!/usr/bin/env node
/* Dev run of the real game on the manual clock (one headless browser through kits/tools/cdp.js, muted):
     node tools/dene.js [mode:id ...] [--size 1280x720] [--shot qa/tmp-shots/x.jpg] [--every 400] [--port 8852]
   Opens the game, reports page errors, then plays each round (mode:id; the mock RGS is forced to that id), stepping the
   clock until the round is over. --shot writes a frame every --every ms of game time while a round plays (name-NN.jpg).
   Prints the stage counters (SahneOyun.sayac) and the hooks the shell got. */
'use strict';
const path = require('path'), fs = require('fs');
const { AYAR, args, tmpOn, tmpOff, cdp, mockBaslat } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 2), [W, H] = String(A.size || '1280x720').split('x').map(Number);
const turlar = A._.map(s => { const [m, id] = s.split(':'); return { mode: m, id: +id }; });
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);

(async () => {
  tmpOn(); let p = null, mock = null, kotu = 0;
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: W, height: H });
    await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
    const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
    await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
    await adim(p, 800);
    if (p.errors.length) { console.log('page errors at load:', p.errors.splice(0)); kotu++; }
    let n = 0;
    if (A.shot && !turlar.length) { fs.mkdirSync(path.dirname(A.shot), { recursive: true }); await p.shot(A.shot); }
    for (const t of turlar) {
      mock.ayar({ force: { [t.mode]: t.id } });
      const once = await p.eval('__oyun.rounds.length');
      if (t.mode === 'base') p.eval('(() => { const k = Kabuk.son, f = k.durum().feature; if (f) k.ozellik(f, false); k.spin(); })()').catch(() => {});
      else p.eval(`(async () => { const k = Kabuk.son; k.ozellik(${JSON.stringify(t.mode)}); await new Promise(r => setTimeout(r, 30)); k.eylem('confirmOk', { id: ${JSON.stringify(t.mode)} }); const d = k.durum(); if (!d.busy && ${JSON.stringify(t.mode)} !== 'dance' && ${JSON.stringify(t.mode)} !== 'revue') k.spin(); })()`).catch(e => console.log('start', e.message));
      let ms = 0, son = 0; const every = +(A.every || 400), dosyalar = [];
      while (ms < 240000) {
        await adim(p, 50); ms += 50;
        if (A.shot && ms - son >= every) { son = ms; const f = A.shot.replace(/\.jpg$/, '') + '-' + t.mode + t.id + '-' + String(dosyalar.length).padStart(2, '0') + '.jpg'; fs.mkdirSync(path.dirname(f), { recursive: true }); await p.shot(f); dosyalar.push(f); }
        const bitti = await p.eval(`(() => { const d = Kabuk.son.durum(); return __oyun.rounds.length > ${once} && !d.busy && !d.bekleyen; })()`).catch(() => false);
        if (bitti && ms > 600) break;
        if (p.errors.length) break;
      }
      const s = await p.eval('JSON.stringify({ sayac: SahneOyun.sayac, kanca: __oyun.kanca.slice(-40), hata: __oyun.hata, durum: (({ busy, bekleyen, feature }) => ({ busy, bekleyen, feature }))(Kabuk.son.durum()) })');
      console.log('round ' + t.mode + ':' + t.id + ' ' + (ms / 1000).toFixed(1) + ' s game time\n  ' + s);
      if (p.errors.length) { console.log('  page errors:', p.errors.splice(0)); kotu++; }
      n++;
    }
  } catch (e) { console.error('dene: ' + (e && e.stack || e)); kotu++; }
  finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat?.(); tmpOff(); }
  process.exit(kotu ? 1 : 0);
})();
