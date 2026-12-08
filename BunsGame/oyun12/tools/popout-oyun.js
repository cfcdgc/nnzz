#!/usr/bin/env node
/* The kit's popout check (kits/ui-core/tools/kabuk-test.js group "popout") run on THIS game, with its own long feature texts:
     node tools/popout-oyun.js [--port 8915]
   Sizes: 320x180 400x225 480x270 640x360 800x450 1024x576 225x400 360x640. In every size: the feature menu, a real mouse click
   on a second-row BUY (Crown Room) -> the confirmation, settings, game rules, autoplay: inside the screen, nothing clipped,
   every button reachable and on top, text >= 9 px. The measuring function is read from the kit file (one source).
   Output: qa/popout/sonuc.json + ozet.txt; exit 1 when anything failed. */
'use strict';
const fs = require('fs'), path = require('path');
const { QA, KITS, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, sleep, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 5), K = 'Kabuk.son', OUT = path.join(QA, 'popout');
const src = fs.readFileSync(path.join(KITS, 'ui-core', 'tools', 'kabuk-test.js'), 'utf8'), i0 = src.indexOf('const OLC = `window.__popOlc'), i1 = src.indexOf('};`;', i0);   // kabuk-test has more than one OLC: take the popout one
if (i0 < 0 || i1 < 0) { console.error('popout-oyun: the measuring function was not found in kabuk-test.js'); process.exit(2); }
const OLC = src.slice(i0 + 'const OLC = `'.length, i1 + 2);
const BOY = [[320, 180], [400, 225], [480, 270], [640, 360], [800, 450], [1024, 576], [225, 400], [360, 640]];
const out = [], ok = (ad, pass, not) => { out.push({ ad, pass: !!pass, not: not || '' }); console.log((pass ? 'PASS ' : 'FAIL ') + ad + (pass ? '' : ' — ' + not)); };
(async () => {
  tmpOn(); let p, mock;
  try {
    mock = await mockBaslat({ port: PORT }); p = await cdp().open({ width: 1280, height: 720 });
    await p.goto(mock.url({ hizli: 1, giris: 0, mute: 1, hareket: 0 }));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('not ready');
    await p.eval(OLC + '; true');
    const acik = async (n, ms) => p.until(`${K}.ui.isOpen('${n}')`, ms || 3000);
    const tikla = n => p.eval(`(() => { const e = document.querySelector('[data-ui="${n}"]'); if (!e) return 'yok'; e.click(); return 'ok'; })()`);
    const olc = async (n, ad, w, h) => { await p.eval(`${K}.ui.relayout(); true`); await sleep(80); const r = await p.eval(`window.__popOlc('${n}')`);
      ok(ad + ' ' + w + 'x' + h, !r.yok && r.n > 0 && !r.kotu.length, r.yok ? 'not open' : JSON.stringify({ fit: r.fit, dugme: r.n, minFs: r.minFs, kotu: r.kotu.slice(0, 4) })); };
    for (const [w, h] of BOY) {
      await p.size(w, h); await sleep(300); await p.eval(`${K}.ui.relayout(); true`); await sleep(120);
      await tikla('bar-buy'); if (await acik('buy')) await olc('buy', 'feature menu', w, h); else ok('feature menu ' + w + 'x' + h + ' open', false, 'not open');
      const c = await p.eval(`(() => { const e = document.querySelector('[data-ui="buy-item"][data-id="crown"] [data-ui="buy-item-action"]'); if (!e) return null; for (let a = e.parentElement; a; a = a.parentElement) { const s = getComputedStyle(a); if (/(auto|scroll)/.test(s.overflowY)) { const r = e.getBoundingClientRect(), b = a.getBoundingClientRect(); if (r.bottom > b.bottom) a.scrollTop += r.bottom - b.bottom + 1; } } const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
      if (c) await p.click(c[0], c[1]);
      const cf = await acik('confirm', 2000);
      ok('feature menu ' + w + 'x' + h + ': a mouse click on Crown Room BUY opens the confirmation', cf, JSON.stringify(c && c.map(Math.round)));
      if (cf) { await olc('confirm', 'confirmation', w, h); await tikla('confirm-cancel'); }
      await p.eval(`${K}.ui.close('confirm'); ${K}.ui.close('buy'); true`);
      await tikla('bar-menu'); if (await acik('settings')) { await olc('settings', 'settings', w, h); await tikla('settings-rules'); if (await acik('rules')) await olc('rules', 'game rules', w, h); else ok('game rules ' + w + 'x' + h + ' open', false, 'not open'); }
      else ok('settings ' + w + 'x' + h + ' open', false, 'not open');
      await p.eval(`${K}.ui.close('rules'); ${K}.ui.close('settings'); true`);
      await tikla('bar-auto'); if (await acik('auto')) await olc('auto', 'autoplay', w, h); else ok('autoplay ' + w + 'x' + h + ' open', false, 'not open');
      await p.eval(`${K}.ui.close('auto'); true`);
    }
    if (p.errors.length) ok('no page error', false, p.errors.slice(0, 3).join(' | '));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  const kalan = out.filter(x => !x.pass).length;
  yaz(path.join(OUT, 'sonuc.json'), { tarih: new Date().toISOString(), gecen: out.length - kalan, kalan, sonuc: out });
  yaz(path.join(OUT, 'ozet.txt'), `popout-oyun ${new Date().toISOString()}\n${out.length} checks, ${kalan} failed\n` + out.filter(x => !x.pass).map(x => 'FAIL ' + x.ad + ' ' + x.not).join('\n') + '\n');
  console.log(out.length + ' checks, ' + kalan + ' failed');
  process.exit(kalan ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
