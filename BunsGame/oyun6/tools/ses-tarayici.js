#!/usr/bin/env node
/* Does the shared sound engine really decode and play this game's packs in a browser? (the checks run with mute=1, so they
   never ask). The game is opened WITHOUT mute=1 in the one headless browser (kits/tools/cdp.js starts it with --mute-audio:
   the Web Audio graph runs, nothing reaches the speakers). A winning base round and an I.O.U. bonus (ids found by the
   engine) are played; then Ses._debug() tells which events played, which failed to load, and what music ran.
     node tools/ses-tarayici.js [--port 8636]      -> qa/ses/tarayici.json; exit 1 when something failed            */
'use strict';
const path = require('path');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 6);
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const ID = {
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000),
  bonus: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'iou') && b.payoutMultiplier < 5000),
};
(async () => {
  tmpOn(); let mock, p, kod = 0, out = { ids: ID };
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    const ac = async () => {
      await p.goto(mock.url({ hizli: 1, giris: 0 }));
      if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
      await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
    };
    const tur = async () => { const n0 = await p.eval('__oyun.rounds.length'); p.eval('Kabuk.son.spin()').catch(() => {}); return p.until(`__oyun.rounds.length > ${n0} && Kabuk.son.durum().bekleyen == null && __oyun.kanca[__oyun.kanca.length - 1] === 'final'`, 120000); };
    mock.sifirla(true); mock.ayar({ force: { base: ID.kazanc } }); await ac();
    await p.click(640, 360);                                               // a real gesture (Input.dispatchMouseEvent): unlocks audio
    await p.until('Ses._debug().context === "running"', 8000);
    out.basta = await p.eval('JSON.stringify((d => ({ context: d.context, manifest: d.manifest, music: d.music, ambience: d.ambience, muted: d.muted }))(Ses._debug()))').then(JSON.parse);
    out.kazancTuru = await tur();
    mock.ayar({ force: { base: ID.bonus } });
    out.bonusTuru = await tur();
    const d = JSON.parse(await p.eval('JSON.stringify(Ses._debug())'));
    const ev = Object.entries(d.events);
    out.son = { context: d.context, muted: d.muted, music: d.music, ambience: d.ambience, volume: d.volume };
    out.olay = ev.length; out.calan = ev.filter(([, e]) => e.last > 0).map(([n]) => n);
    out.hazir = ev.reduce((s, [, e]) => s + e.ready, 0); out.yuklenemeyen = ev.filter(([, e]) => e.failed > 0).map(([n, e]) => n + ' ' + e.failed);
    out.sayfaHatasi = p.errors.slice(0, 5);
    const sorun = [];
    if (d.context !== 'running') sorun.push('audio context ' + d.context);
    if (d.muted) sorun.push('muted');
    if (!out.calan.length) sorun.push('no event played');
    if (out.yuklenemeyen.length) sorun.push('failed takes: ' + out.yuklenemeyen.join(', '));
    if (!(d.music.decoded || []).length) sorun.push('no music decoded');
    out.sorun = sorun; kod = sorun.length ? 1 : 0;
  } catch (e) { out.hata = String(e && e.message || e); kod = 1; }
  finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  yaz(path.join(ROOT, 'qa', 'ses', 'tarayici.json'), out);
  console.log('ses-tarayici: context ' + (out.son && out.son.context) + ', events played ' + (out.calan || []).length + '/' + out.olay + ', takes ready ' + out.hazir +
    ', failed ' + (out.yuklenemeyen || []).length + ', music ' + JSON.stringify(out.son && out.son.music) + (out.sorun && out.sorun.length ? ' | PROBLEMS: ' + out.sorun.join('; ') : '') + (out.hata ? ' | ERROR ' + out.hata : ''));
  process.exit(kod);
})();
