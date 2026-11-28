#!/usr/bin/env node
/* Development look (not a test): opens the game on the mock RGS, runs optional steps, writes screenshots to qa/dev/.
     node qa/dev/bak.js [--size 1280x720] [--q "id=..&mod=.."] [--eval "<js after ready>"] [--wait ms] [--shot name] [--clock manual]
   Port P+6. One headless browser through kits/tools/cdp.js; everything closed and removed at the end. */
'use strict';
const path = require('path'), fs = require('fs');
const { AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, QA } = require('../../tools/ortak.js');
const A = args(), [W, H] = String(A.size || '1280x720').split('x').map(Number), OUT = path.join(QA, 'dev');
(async () => {
  tmpOn(); let p = null, mock = null;
  try {
    mock = await mockBaslat({ port: AYAR.port + 6 });
    if (A.force) mock.ayar({ force: JSON.parse(A.force) });
    p = await cdp().open({ width: W, height: H });
    const q = Object.assign({ hizli: 1, giris: 0, mute: 1 }, Object.fromEntries(new URLSearchParams(A.q || '')));
    await p.goto(mock.url(q));
    const ok = await p.until('window.__hazir || window.__hata', 40000);
    console.log('ready', ok, await p.eval('window.__hata || null'));
    await p.eval(`setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
    for (const ex of [].concat(A.eval || [])) { const r = await p.eval(`(async () => { ${ex} })().then(v => JSON.stringify(v), e => 'ERR ' + (e && e.stack || e))`); console.log('eval:', String(r).slice(0, 3000)); }
    if (A.wait) await new Promise(r => setTimeout(r, +A.wait));
    if (A.shot) { fs.mkdirSync(OUT, { recursive: true }); await p.shot(path.join(OUT, A.shot + '.jpg')); console.log('shot', path.join(OUT, A.shot + '.jpg')); }
    console.log('errors:', p.errors.slice(0, 8).join(' | ') || 'none');
  } catch (e) { console.error('bak:', e && e.stack || e); }
  finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})();
