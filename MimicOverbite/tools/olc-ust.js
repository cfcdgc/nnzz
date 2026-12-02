'use strict';
// lid's highest point over the Open Wide entry (every 50 ms, 8 s after START) at 3 sizes; phone: chains' extents over 12 s
const path = require('path');
const ROOT = path.resolve(process.argv[2]);
const { AYAR, tmpOn, tmpOff, cdp, mockBaslat } = require(path.join(ROOT, 'tools', 'ortak.js'));
const ACIK = 30000025;
(async () => {
  tmpOn(); let p, mock; const out = {};
  const adim = ms => p.eval(`(() => { Sahne.step(${ms}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${ms}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
  const step = async ms => { for (let t = 0; t < ms; t += 50) await adim(50); };
  const ust = `(() => { const m = SahneOyun.maskot; let y = 1e9; for (const n of ['lid', 'eyeL', 'eyeR', 'hingeL', 'hingeR']) { const d = m.parca(n); if (d && d.visible) { const b = d.getBounds(); if (n === 'lid' || n.startsWith('hinge')) y = Math.min(y, b.y); } } return y; })()`;
  try {
    mock = await mockBaslat({ port: AYAR.port + 8 });
    for (const [w, h] of [[1920, 990], [1280, 720], [390, 844]]) {
      p = await cdp().open({ width: w, height: h });
      mock.sifirla && mock.sifirla(true); mock.ayar({ balance: 100000 * 1e6, force: { mystery: ACIK } });
      await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
      await p.until('window.__hazir || window.__hata', 30000); await step(800);
      const idle = await p.eval(ust);
      await p.eval(`Kabuk.son.ozellik('mystery')`); for (let i = 0; i < 60 && !await p.eval(`Kabuk.son.ui.isOpen('confirm')`); i++) await adim(50);
      await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await step(300); await p.eval('Kabuk.son.ui.closeAll()');
      p.eval('Kabuk.son.spin()').catch(() => {});
      let enAz = idle, nerede = 'idle', t = 0;
      for (; t < 200000; t += 50) { await adim(50); const y = await p.eval(ust); if (y < enAz) { enAz = y; nerede = 'before-card ' + t; } if (await p.eval(`Kabuk.son.durum().bekleyen === 'bonusintro'`)) break; }
      await p.eval(`Kabuk.son.eylem('continue', { of: 'bonusintro' })`);
      for (let k = 0; k < 160; k++) { await adim(50); const y = await p.eval(ust); if (y < enAz) { enAz = y; nerede = 'after-start ' + k * 50 + 'ms'; } }
      const r = { idle: Math.round(idle), enAz: Math.round(enAz * 10) / 10, nerede };
      if (w === 390) {
        const z = `(() => { const r = {}; const walk = d => { if (!d) return; if (/^(zincir|golge)[01]$/.test(d.label || '')) { const b = d.getBounds(); r[d.label] = [b.x, b.x + b.width]; } for (const c of d.children || []) walk(c); }; walk(Sahne.app.stage); return r; })()`;
        const ext = {}; for (let k = 0; k < 240; k++) { await adim(50); const q = await p.eval(z); for (const [n, [a, b]] of Object.entries(q)) { ext[n] = ext[n] || [1e9, -1e9]; ext[n][0] = Math.min(ext[n][0], a); ext[n][1] = Math.max(ext[n][1], b); } }
        r.zincir = Object.fromEntries(Object.entries(ext).map(([n, [a, b]]) => [n, [Math.round(a), Math.round(b)]]));
      }
      { mock.sifirla && mock.sifirla(true); mock.ayar({ balance: 100000 * 1e6, force: { base: 1119 } });
        await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 })); await p.until('window.__hazir || window.__hata', 30000); await step(800);
        p.eval('Kabuk.son.spin()').catch(() => {}); let bz = 1e9, bn = '';
        for (let k = 0; k < 400; k++) { await adim(50); const y = await p.eval(ust); if (y < bz) { bz = y; bn = k * 50 + 'ms'; } }
        r.buyukKazanc = { enAz: Math.round(bz * 10) / 10, nerede: bn }; }
      out[w + 'x' + h] = r; await p.close(); p = null;
    }
    console.log(JSON.stringify(out));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})().catch(e => { console.error(e); process.exit(1); });
