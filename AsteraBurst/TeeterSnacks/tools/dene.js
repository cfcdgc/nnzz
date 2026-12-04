#!/usr/bin/env node
/* Development look at the real game (preview on the local engine, no RGS): opens game/index.html in the one test browser
   (kits/tools/cdp.js queue, muted), optionally plays forced rounds and takes screenshots at given moments.
     node tools/dene.js [--boyut 1280x720] [--mod soda1 --id 12] [--anlar 0,1.2,2.5] [--cikti qa/tmp-dene] [--eval "js"] [--manual]
   With --anlar the round runs on the manual clock and a screenshot is taken at every given second of game time.
   Prints page errors, the stage's state and the round's hooks.                                                         */
'use strict';
const path = require('path'), fs = require('fs');
const O = require('./ortak.js'), A = O.args();
(async () => {
  O.tmpOn();
  const srv = await require('./serve.js').baslat({ port: O.AYAR.port + 1 });
  const [w, h] = String(A.boyut || '1280x720').split('x').map(Number);
  const out = path.resolve(O.ROOT, A.cikti || 'qa/tmp-dene'); fs.mkdirSync(out, { recursive: true });
  const q = { giris: 0, mute: 1 }; if (A.mod) q.mod = A.mod; if (A.id) q.id = A.id; if (A.anlar || A.manual) q.clock = 'manual'; if (A.q) for (const kv of String(A.q).split('&')) { const [k, v] = kv.split('='); q[k] = v; }
  const url = 'http://127.0.0.1:' + srv.port + '/game/index.html?' + Object.entries(q).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  const p = await O.cdp().open({ width: w, height: h, mobile: w < h });
  try {
    await p.goto(url);
    for (let i = 0; i < 120; i++) { const r = await p.eval('[!!window.__hazir, window.__hata || null]'); if (r[0] || r[1]) { if (r[1]) throw new Error(r[1]); break; } await p.wait(250); }
    if (A.anlar || A.manual) await p.eval('Sahne.test.ilerlet(1500, { adim: 16 })'); else await p.wait(1500);
    if (A.eval) console.log('eval:', JSON.stringify(await p.eval(A.eval)));
    await p.shot(path.join(out, 'bosta.png'));
    if (A.mod) {
      const anlar = String(A.anlar || '').split(',').filter(Boolean).map(Number);
      await p.eval('window.__tur = Promise.resolve(__k.spin()).then(() => "bitti", e => "hata " + e)');
      let t = 0;
      for (const a of anlar) { await p.eval('Sahne.test.ilerlet(' + Math.round((a - t) * 1000) + ', { adim: 16 })'); t = a; await p.shot(path.join(out, 'an-' + a.toFixed(2) + '.png')); }
      if (A.anlar) await p.eval('Sahne.test.ilerlet(12000, { adim: 33 })'); else await p.wait(+(A.bekle || 9000));
      console.log('tur:', await p.eval('Promise.race([window.__tur, new Promise(r => setTimeout(() => r("suruyor"), 3000))])'));
      console.log('kanca:', JSON.stringify(await p.eval('window.__oyun.kanca')));
      console.log('son:', JSON.stringify(await p.eval('({ win: __oyun.son.win, final: __oyun.son.final, toplam: SahneOyun.sayi && SahneOyun.sayi.deger })')));
      await p.shot(path.join(out, 'son.png'));
    }
    console.log('durum:', JSON.stringify(await p.eval('Sahne.test.durum().oyun || null')).slice(0, 1500));
    console.log('fps:', JSON.stringify(await p.eval('Sahne.istatistik()')));
    console.log('hatalar:', JSON.stringify(p.errors.slice(0, 12)));
  } catch (e) { console.error('HATA', e && e.stack || e); console.log('hatalar:', JSON.stringify(p.errors.slice(0, 12))); process.exitCode = 1; }
  finally { await p.close(); await srv.kapat(); O.tmpOff(); }
})();
