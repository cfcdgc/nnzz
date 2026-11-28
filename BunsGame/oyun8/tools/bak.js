#!/usr/bin/env node
/* Quick look at the real game on the mock RGS (development aid; one headless browser through kits/tools/cdp.js).
     node tools/bak.js <script.json | -> [--port 8710]
   script: { size: [w, h], q: { ... query }, force: { mode: id }, bet, adimlar: [ ['eval', 'js'], ['wait', ms], ['until', 'expr', ms],
             ['shot', 'file.jpg'], ['size', w, h], ['log', 'expr'] ] }   (paths relative to the game folder)
   Prints logs, page errors; closes everything at the end. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, sleep } = require('./ortak.js');
const A = args(), src = A._[0];
const sc = JSON.parse(src === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(src, 'utf8'));
(async () => {
  tmpOn(); let p = null, m = null, code = 0;
  try {
    m = await mockBaslat({ port: +(A.port || AYAR.port) });
    if (sc.force || sc.bet || sc.balance) m.ayar(Object.assign({}, sc.force ? { force: sc.force } : null, sc.bet ? { defaultBetLevel: sc.bet } : null, sc.balance ? { balance: sc.balance } : null));
    const [w, h] = sc.size || [1280, 720];
    p = await cdp().open({ width: w, height: h });
    await p.goto(m.url(Object.assign({ giris: 0, mute: 1 }, sc.q || {})));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('not ready');
    const err = await p.eval('window.__hata || null'); if (err) throw new Error(err);
    if (sc.devam !== false) await p.eval(`setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 60)`);
    for (const st of sc.adimlar || []) {
      const [k, a, b, c] = st;
      if (k === 'eval') await p.eval(a);
      else if (k === 'wait') await sleep(a);
      else if (k === 'until') { const ok = await p.until(a, b || 20000); console.log('until ' + a + ' -> ' + ok); }
      else if (k === 'shot') { const f = path.resolve(ROOT, a); fs.mkdirSync(path.dirname(f), { recursive: true }); await p.shot(f); console.log('shot ' + f); }
      else if (k === 'size') await p.size(a, b, !!c);
      else if (k === 'mock') { m.sifirla(true); m.ayar(a); }
      else if (k === 'goto') { await p.goto(m.url(Object.assign({ giris: 0, mute: 1 }, a || {}))); if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('not ready'); if (sc.devam !== false) await p.eval(`setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 60)`); }
      else if (k === 'log') console.log(a + ' = ' + JSON.stringify(await p.eval(`(async () => JSON.stringify(await (${a})))()`)).slice(0, 4000));
    }
    if (p.errors.length) { console.log('PAGE ERRORS:\n' + p.errors.slice(0, 12).join('\n')); code = 1; }
  } catch (e) { console.error('bak: ' + (e && e.stack || e)); if (p) console.log('PAGE ERRORS:\n' + p.errors.slice(0, 12).join('\n')); code = 2; }
  finally { if (p) await p.close().catch(() => {}); if (m) await m.kapat(); tmpOff(); }
  process.exit(code);
})();
