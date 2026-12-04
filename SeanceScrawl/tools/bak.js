/* bak.js — quick look at the game in the machine's one headless browser (kits/tools/cdp.js queue, muted).
   node tools/bak.js [--boyut 1280x720,390x844] [--mod granny] [--id 9644] [--kare 0.5,1.5,3] [--cikti qa/bak] [--q "a=1&b=2"]
                     [--secim 1] [--eval "<expression>"]
   Opens the preview (no session: the engine plays the forced round), closes the intro, and per size shoots the idle board,
   then (with --kare) presses ASK and shoots at the given seconds of the round. Prints page errors and the stage's counters. */
'use strict';
const fs = require('fs'), path = require('path');
const O = require('./ortak.js');
const a = O.args();
(async () => {
  O.tmpOn();
  const boyutlar = String(a.boyut || '1280x720').split(',').map(b => b.split('x').map(Number));
  const out = path.resolve(a.cikti || path.join(__dirname, '..', 'qa', 'bak')); fs.mkdirSync(out, { recursive: true });
  const m = await O.mockBaslat({ port: +a.port || 8951 });
  const q = Object.assign({ giris: '0', mute: '1' }, a.mod ? { mod: a.mod } : {}, a.id ? { id: a.id } : {});
  if (a.q) for (const kv of String(a.q).split('&')) { const [k, v] = kv.split('='); q[k] = v; }
  const url = 'http://127.0.0.1:' + m.port + '/index.html?' + Object.entries(q).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  const p = await O.cdp().open({ width: boyutlar[0][0], height: boyutlar[0][1] });
  let code = 0;
  try {
    for (const [w, h] of boyutlar) {
      await p.size(w, h, false); await p.wait(300);
      await p.goto(url);
      const ok = await p.until('window.__hazir || window.__hata', 60000);
      const hata = await p.eval('window.__hata || null');
      if (!ok || hata) { console.log('NOT READY', hata); code = 1; }
      await p.until('window.Kabuk && Kabuk.son && Kabuk.son.durum().faz === "oyun"', 20000);
      await p.wait(1500);
      if (a.secim !== undefined) { await p.eval(`Kabuk.son.secim(${+a.secim})`); await p.wait(900); }
      const tag = `${w}x${h}`;
      await p.shot(path.join(out, `bosta-${tag}.jpg`));
      if (a.eval) console.log(tag + ' eval', await p.eval(String(a.eval)));
      if (a.kare) {
        const kareler = String(a.kare).split(',').map(Number);
        const t0 = Date.now();
        await p.eval('Kabuk.son.spin(), 1');
        for (const s of kareler) { const bek = s * 1000 - (Date.now() - t0); if (bek > 0) await p.wait(bek); await p.shot(path.join(out, `tur-${tag}-${s}.jpg`)); }
        await p.until('!Kabuk.son.durum().busy', 20000);
        await p.wait(400);
        await p.shot(path.join(out, `son-${tag}.jpg`));
      }
      console.log(tag + ' counters', await p.eval('JSON.stringify({ s: SahneOyun.sayac, kutu: SahneOyun.kutu(), f: SahneOyun.f, fps: Sahne.istatistik(), son: __oyun.son.final || null, rounds: __oyun.rounds.length })'));
      if (p.errors.length) { console.log('ERRORS:\n  ' + p.errors.slice(0, 12).join('\n  ')); code = 1; p.errors.length = 0; }
      const kotu = p.logs.filter(l => /HTTP 4|HTTP 5/.test(l) && !/favicon/.test(l)); if (kotu.length) console.log('HTTP:\n  ' + kotu.slice(0, 12).join('\n  '));
    }
  } catch (e) { console.log('FAILED', e && e.stack || e); code = 1; }
  finally { await p.close(); await m.kapat?.(); O.tmpOff(); process.exit(code); }
})();
