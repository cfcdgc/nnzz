// dev: idle shot, then a forced bonus round with full error stacks.  node qa/dev/hata.js <id> [mode]
'use strict';
const path = require('path'), T = require('../../tools/ortak.js');
(async () => {
  T.tmpOn(); const m = await T.mockBaslat({ port: T.AYAR.port + 4 }); const p = await T.cdp().open({ width: 1280, height: 720 });
  try {
    const id = +process.argv[2], mode = process.argv[3] || 'base';
    m.ayar({ force: { [mode]: id }, balance: 100000 * 1e6 });
    await p.eval('1');
    await p.goto(m.url({ mute: 1, giris: 0, hizli: 1, sahneHiz: 4 }));
    await p.until('window.__hazir || window.__hata', 40000); await T.sleep(2500);
    await p.shot(path.resolve('qa/dev/bosta.png'));
    await p.eval(`window.__st = []; addEventListener('error', e => window.__st.push(String(e.error && e.error.stack || e.message))); addEventListener('unhandledrejection', e => window.__st.push(String(e.reason && e.reason.stack || e.reason))); const ce = console.error; console.error = (...a) => { window.__st.push(a.map(x => x && x.stack || String(x)).join(' ')); ce(...a); }; setInterval(() => { const k = Kabuk.son, d = k.durum(); if (d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 60); 1`);
    if (mode === 'base') await p.eval('Kabuk.son.spin()'); else { await p.eval(`Kabuk.son.eylem('buyAsk', { id: '${mode}' })`); await T.sleep(400); await p.eval(`(document.querySelector('[data-ui="confirm-ok"]')||{click(){}}).click()`); }
    await p.eval('Kabuk.son.test.bosta(240000).then(() => 1, e => String(e))');
    console.log('stacks', await p.eval('JSON.stringify(window.__st)'));
    console.log('errors', p.errors.slice(0, 10).join('\n'));
  } finally { await p.close(); await m.kapat(); T.tmpOff(); process.exit(0); }
})().catch(e => { console.error('FATAL', e); process.exit(1); });
