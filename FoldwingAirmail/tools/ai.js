#!/usr/bin/env node
/* Extra checks for the Engine AI-review self check (qa/AI-REVIEW.md) that tools/checks.js does not cover:
   invalid rgs_url, zero balance (space + FLY send nothing), space bar plays one round, nine currencies, lang=zz, the rules text
   (disclaimer, controls), social replay at 400x225, laptop 1024x576, popout 800x450, phone 425x812.
     node tools/ai.js [--port P+5]          -> qa/ai/ai.json + ai.log            (one headless browser via kits/tools/cdp.js) */
'use strict';
const fs = require('fs'), path = require('path');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 5), OUT = path.join(QA, 'ai');
const S = 1000000, out = {}, log = [];
const L = (k, v) => { out[k] = v; log.push(k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v))); console.log(k, typeof v === 'string' ? v.slice(0, 300) : JSON.stringify(v).slice(0, 300)); };
const ID = { kazanc: kimlikBul('glider', b => b.payoutMultiplier >= 150 && b.payoutMultiplier < 1000) };
(async () => {
  tmpOn(); fs.mkdirSync(OUT, { recursive: true });
  let p = null, m = null;
  try {
    m = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    const ac = async (q, ham) => {
      p.errors.length = 0;
      const url = ham ? 'http://127.0.0.1:' + m.port + '/index.html?' + Object.entries(q).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&') : m.url(Object.assign({ hizli: 1, giris: 0, mute: 1 }, q));
      await p.goto(url); await p.until('window.__hazir || window.__hata || document.querySelector(".ui-error, [data-ui=\\"error\\"]")', 30000);
      await p.until('Kabuk.son && ["oyun", "replay", "hata"].includes(Kabuk.son.durum().faz)', 15000); await sleep(600);
    };
    const gorunur = () => p.eval(`document.querySelector('[data-ui="root"]').innerText.replace(/\\s+/g, ' ').slice(0, 400)`);
    const istek = y => m.log.filter(l => l.path === y).length;
    // the welcome screen (the chef's sheet)
    m.sifirla(true); await p.goto(m.url({ hizli: 1, mute: 1 })); await p.until('window.__hazir || window.__hata', 30000); await sleep(2500);
    await p.shot(path.join(OUT, 'giris-1280x720.jpg'));
    // invalid rgs_url
    await ac({ sessionID: 'x1', rgs_url: 'example.invalid', lang: 'en', giris: 0, mute: 1 }, true); await sleep(4000);
    L('invalidRgs', await gorunur());
    // zero balance: space and FLY
    m.sifirla(true); m.ayar({ balance: 0 }); await ac({});
    await p.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true }))`);
    await sleep(500); await p.eval(`Kabuk.son.spin()`).catch(() => {}); await sleep(800);
    L('zeroBalance', { play: istek('/wallet/play'), text: (await gorunur()).slice(0, 200) });
    // space bar plays one round, no scroll
    m.sifirla(true); m.ayar({ force: { glider: ID.kazanc } }); await ac({});
    await p.eval(`window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true }))`);
    for (let i = 0; i < 160 && !(await p.eval('Kabuk.son.durum().rounds >= 1 && !Kabuk.son.durum().busy')); i++) { await sleep(250); await p.eval(`(() => { const k = Kabuk.son, d = k.durum(); if (d.bekleyen) k.eylem('continue', { of: d.bekleyen }); })()`).catch(() => {}); }
    L('space', { play: istek('/wallet/play'), rounds: await p.eval('Kabuk.son.durum().rounds'), scrollY: await p.eval('scrollY') });
    // currencies
    const para = {};
    for (const c of ['USD', 'EUR', 'CAD', 'MXN', 'JPY', 'USDT', 'BTC', 'XGC', 'XSC']) {
      m.sifirla(true); m.ayar({ currency: c, balance: 1237517800 }); await ac({ currency: c, social: /^X/.test(c) ? 'true' : 'false' });
      para[c] = [await p.eval(`(document.querySelector('[data-ui="bar-balance-value"]') || {}).textContent`), await p.eval(`(document.querySelector('[data-ui="bar-bet-value"]') || {}).textContent`)];
    }
    L('para', para);
    // lang=zz
    m.sifirla(true); await ac({ lang: 'zz' }); L('langZz', (await gorunur()).slice(0, 200));
    // rules text
    m.sifirla(true); await ac({});
    await p.eval(`Kabuk.son.eylem('rules')`); await sleep(400);
    const tabs = JSON.parse(await p.eval(`JSON.stringify([...document.querySelectorAll('[data-ui="rules-tab"]')].map(b => b.dataset.sec))`));
    let kural = '';
    for (const s of tabs) { await p.eval(`Kabuk.son.eylem('rulesTab', { sec: ${JSON.stringify(s)} })`); await sleep(150); kural += '\n## ' + s + '\n' + await p.eval(`document.querySelector('[data-ui="rules"]').innerText`); }
    fs.writeFileSync(path.join(OUT, 'kurallar.txt'), kural);
    L('kurallar', { tabs, len: kural.length, malfunction: /malfunction/i.test(kural), rtp: (kural.match(/\d+\.\d+%/g) || []).slice(0, 12) });
    // social replay at 400x225
    await p.size(400, 225, false); await sleep(400);
    m.sifirla(true);
    await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'glider', event: ID.kazanc, amount: 2 * S, currency: 'XSC', social: 'true', sessionID: '' });
    await p.until('!!document.querySelector("[data-ui=replay-start]")', 20000); await sleep(500);
    const rp = await gorunur(); await p.shot(path.join(OUT, 'replay-400x225.jpg'));
    await p.eval(`(() => { const b = document.querySelector('[data-ui="replay-start"]'); if (b) b.click(); })()`); await sleep(6000);
    L('replay400', { kart: rp.slice(0, 300), rounds: await p.eval('Kabuk.son.durum().rounds'), yasak: /\b(bet|buy|pay|cost|wager|stake)\b/i.test(rp), scroll: await p.eval('document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight') });
    // sizes: laptop, popout, phone: a round plays and nothing scrolls
    for (const [w, h, mob] of [[1024, 576, false], [800, 450, false], [425, 812, true], [640, 360, false], [400, 225, false], [390, 844, false]]) {
      await p.size(w, h, mob); await sleep(400);
      m.sifirla(true); m.ayar({ force: { glider: ID.kazanc } }); await ac({});
      await p.eval(`Kabuk.son.spin()`).catch(() => {});
      for (let i = 0; i < 160 && !(await p.eval('Kabuk.son.durum().rounds >= 1 && !Kabuk.son.durum().busy')); i++) { await sleep(250); await p.eval(`(() => { const k = Kabuk.son, d = k.durum(); if (d.bekleyen) k.eylem('continue', { of: d.bekleyen }); })()`).catch(() => {}); }
      await p.shot(path.join(OUT, 'boy-' + w + 'x' + h + '.jpg'));
      L('boy' + w + 'x' + h, { rounds: await p.eval('Kabuk.son.durum().rounds'), scroll: await p.eval('document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight'), errors: p.errors.splice(0).slice(0, 3) });
    }
  } catch (e) { L('hata', String(e && e.stack || e)); }
  finally { if (p) await p.close().catch(() => {}); if (m) await m.kapat(); tmpOff(); }
  yaz(path.join(OUT, 'ai.json'), out); fs.writeFileSync(path.join(OUT, 'ai.log'), log.join('\n') + '\n');
})();
