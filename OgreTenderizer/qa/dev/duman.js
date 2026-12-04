// smoke: open the game on the mock RGS, report errors and state; optional screenshot.  node qa/dev/duman.js [shot.png] [w h] [query]
'use strict';
const path = require('path'), T = require('../../tools/ortak.js');
(async () => {
  T.tmpOn(); const m = await T.mockBaslat({ port: T.AYAR.port + 3 });
  const a = process.argv.slice(2), shot = a[0], w = +(a[1] || 1280), h = +(a[2] || 720), q = a[3] ? Object.fromEntries(new URLSearchParams(a[3])) : {};
  const p = await T.cdp().open({ width: w, height: h });
  try {
    await p.goto(m.url(Object.assign({ mute: 1 }, q)));
    const ok = await p.until('window.__hazir || window.__hata', 40000);
    await T.sleep(+(process.env.BEKLE || 2500));
    console.log('ready', ok, await p.eval('JSON.stringify({h: window.__hata||null, faz: window.Kabuk&&Kabuk.son&&Kabuk.son.durum().faz, eksik: window.Sahne&&Sahne.test&&Sahne.test.durum().eksikDoku})'));
    if (process.env.JS) console.log('js', await p.eval(process.env.JS));
    if (shot) await p.shot(path.resolve(shot));
    console.log('errors', p.errors.slice(0, 15).join('\n'));
  } finally { await p.close(); m.kapat ? m.kapat() : m.close && m.close(); T.tmpOff(); process.exit(0); }
})().catch(e => { console.error('FATAL', e); process.exit(1); });
