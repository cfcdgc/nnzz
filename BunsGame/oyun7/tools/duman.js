#!/usr/bin/env node
/* Quick smoke run of the real game on the mock RGS (one headless browser through kits/tools/cdp.js):
     node tools/duman.js [--w 1280 --h 720] [--mode base --id <id>] [--spins n] [--shot qa/dev/x.jpg] [--q k=v,...]
   Prints page errors, the stage state and the hooks seen. A development aid, not a gate.                          */
'use strict';
const path = require('path');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, sleep } = require('./ortak.js');
const A = args(), W = +(A.w || 1280), H = +(A.h || 720), PORT = +(A.port || AYAR.port + 5);
(async () => {
  tmpOn(); let p, mock;
  try {
    mock = await mockBaslat({ port: PORT });
    if (A.id) mock.ayar({ force: { [A.mode || 'base']: +A.id } });
    p = await cdp().open({ width: W, height: H });
    const q = { hizli: A.hizli || 1, giris: 0, mute: 1, sahneHiz: A.hiz || 4 }; if (A.q) for (const kv of String(A.q).split(',')) { const [k, v] = kv.split('='); q[k] = v; }
    await p.goto(mock.url(q));
    const ok = await p.until('window.__hazir || window.__hata', 30000);
    console.log('ready', ok, await p.eval('window.__hata || null'));
    await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
    for (let i = 0; i < +(A.spins || 0); i++) {
      if (A.mode && A.mode !== 'base' && i === 0) { await p.eval(`Kabuk.son.eylem('buyAsk', { id: '${A.mode}' })`); await sleep(250); await p.eval(`Kabuk.son.eylem('confirmOk', { id: '${A.mode}' })`); await sleep(250); }
      if (await p.eval('!Kabuk.son.durum().busy')) await p.eval('Kabuk.son.spin()');
      await sleep(300);
      const r = await p.eval('Kabuk.son.test.bosta(90000).then(() => true, e => String(e))');
      console.log('spin', i, r);
    }
    console.log('state', await p.eval('JSON.stringify(Sahne.test.durum().oyun)'));
    console.log('hooks', await p.eval('JSON.stringify(window.__oyun.kanca.slice(-40))'));
    console.log('sounds', await p.eval('JSON.stringify(window.__oyun.sesler)'));
    console.log('bolge', await p.eval('JSON.stringify(window.__oyun.bolge && window.__oyun.bolge.free)'));
    if (A.shot) { await p.shot(path.resolve(ROOT, A.shot)); console.log('shot', A.shot); }
    console.log('errors', JSON.stringify(p.errors.slice(0, 8)));
  } catch (e) { console.error('duman: ' + (e && e.stack || e)); if (p) console.log('errors', JSON.stringify(p.errors.slice(0, 8))); }
  finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})();
