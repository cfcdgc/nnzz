#!/usr/bin/env node
/* Runtime evidence for the Engine self-review (qa/AI-REVIEW.md) that tools/checks.js does not already cover:
   invalid rgs_url (#274), zero balance + space bar (#222, #228), short bet config (#242), open round restores its bet (#187),
   currencies (#219, #78), lang=zz (#240), rules text: RTP / max win per mode, disclaimer, controls (#25, #185, #235),
   sizes 1024x576 / 800x450 / 425x812 (#193-195, #227), social replay at 400x225 with a restricted-word scan (#188, #243), no loader brand (#275).
     node tools/ai-denetim.js            -> qa/ai/ai.json (+ printed summary)                                                   */
'use strict';
const fs = require('fs'), path = require('path');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 3), S = 1000000, K = 'Kabuk.son';
const out = {}; let p, mock, sid = 0;
const url = q => 'http://127.0.0.1:' + PORT + '/index.html?' + Object.entries(Object.assign({ sessionID: 'ai' + (++sid) + '-' + process.pid, rgs_url: '127.0.0.1:' + PORT, lang: 'en', hizli: 1, giris: 0, mute: 1, sahneHiz: 6 }, q))
  .filter(([, v]) => v !== null && v !== undefined).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
const J = async e => JSON.parse(await p.eval(`JSON.stringify(${e})`));
const metin = n => p.eval(`(() => { const e = document.querySelector('[data-ui="${n}"]'); return e ? (e.classList.contains('is-painted') ? e.getAttribute('aria-label') : e.textContent).replace(/\\s+/g, ' ').trim() : null; })()`);
const istek = yol => mock.log.filter(l => l.path === yol);
async function ac(q, bekle) {
  p.errors.length = 0; await p.goto(url(q));
  await p.until(bekle || 'window.__hazir || window.__hata', 30000);
  await p.eval(`setInterval(() => { const k = ${K}, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`).catch(() => {});
}
const bosta = () => p.eval(`${K}.test.bosta(60000).then(() => true, e => String(e))`);
async function boyutla(w, h) { for (let i = 0; i < 8; i++) { if (i) await p.size(w + 1, h, false); await p.size(w, h, false); await sleep(600); if (await p.eval(`innerWidth === ${w} && innerHeight === ${h}`)) return true; } return false; }
const YASAK = ['at the cost of', 'be awarded', 'bet', 'bets', 'betting', 'bonus buy', 'bought', 'buy', 'cash', 'cost of', 'credit', 'currency', 'deposit', 'fund', 'gamble', 'money', 'paid', 'pay', 'payer', 'pays', 'purchase', 'rebet', 'stake', 'total bet', 'wager', 'withdraw', 'win feature', 'paytable', 'pay table'];
const tara = txt => YASAK.filter(w => new RegExp('\\b' + w.replace(/ /g, '\\s+') + '\\b', 'i').test(txt));

(async () => {
  tmpOn(); let kod = 0;
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    const kazanc = kimlikBul('base', b => b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000 && !b.events.some(e => e.type === 'fsTrigger'));

    // #274 invalid rgs_url
    mock.sifirla(true); await ac({ rgs_url: 'example.com' }, 'window.__hata || document.querySelector(\'[data-ui="fatal"]:not([hidden])\') || (window.Kabuk && Kabuk.son && Kabuk.son.durum().fatal)');
    await sleep(3000);
    out.invalidRgs = { fatal: await J(`(window.Kabuk && Kabuk.son && Kabuk.son.durum().fatal) || null`), text: (await p.eval(`document.body.innerText.replace(/\\s+/g, ' ').trim()`)).slice(0, 200), rgsCalls: mock.log.length };

    // #222 + #228 zero balance: space and SPIN send nothing
    mock.sifirla(true); mock.ayar({ balance: 0 }); await ac();
    await p.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }))`); await sleep(400);
    await p.eval(`${K}.spin()`).catch(() => {}); await sleep(600);
    out.zeroBalance = { plays: istek('/wallet/play').length, toast: (await p.eval(`document.body.innerText.match(/[^\\n]*too low[^\\n]*/i)`)) || null };
    // #228 space bar spins once, page does not scroll
    mock.sifirla(true); mock.ayar({ force: { base: kazanc } }); await ac();
    await p.eval(`(() => { const ev = new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }); document.dispatchEvent(ev); return ev.defaultPrevented; })()`).then(v => { out.space = { prevented: v }; });
    await sleep(400); await bosta();
    out.space.plays = istek('/wallet/play').length; out.space.scrollY = await p.eval('scrollY');

    // #242 short bet config: opens on the default, steps only inside the levels
    mock.sifirla(true); mock.ayar({ betLevels: [1, 1.5, 2].map(v => v * S), minBet: S, maxBet: 2 * S, stepBet: 0.5 * S, defaultBetLevel: 1.5 * S }); await ac();
    const b0 = await metin('bar-bet-value'); for (let i = 0; i < 4; i++) await p.eval(`${K}.eylem('betUp')`).catch(() => {}); const bUst = await metin('bar-bet-value');
    for (let i = 0; i < 6; i++) await p.eval(`${K}.eylem('betDown')`).catch(() => {}); const bAlt = await metin('bar-bet-value');
    out.betLevels = { open: b0, top: bUst, bottom: bAlt };

    // #187 an open round restores its bet: win at 2.00 with end-round held, reload the same session
    mock.sifirla(true); mock.ayar({ force: { base: kazanc }, holdEndRound: true }); const sabit = 'ai-open-' + process.pid;
    await ac({ sessionID: sabit }); await p.eval(`${K}.bahis(${await p.eval(`${K}.durum().levels.indexOf(${2 * S})`)})`).catch(() => {}); await sleep(200);
    await p.eval(`${K}.spin()`).catch(() => {}); await sleep(4000);
    mock.ayar({ holdEndRound: false }); await ac({ sessionID: sabit }); await sleep(1500); await bosta();
    out.activeRound = { betAfterResume: await metin('bar-bet-value'), plays: istek('/wallet/play').map(l => l.amount / S), endRounds: istek('/wallet/end-round').length };

    // #219 / #78 currencies
    out.para = {};
    for (const c of ['USD', 'EUR', 'CAD', 'MXN', 'JPY', 'USDT', 'BTC', 'XSC', 'XGC']) {
      mock.sifirla(true); mock.ayar({ currency: c, balance: 1237.5178 * S, force: { base: kazanc } }); await ac({ currency: c, social: c.startsWith('X') ? 'true' : null });
      await p.eval(`${K}.spin()`); await bosta();
      out.para[c] = { balance: await metin('bar-balance-value'), bet: await metin('bar-bet-value'), win: await metin('bar-win-value'), dollar: c.startsWith('X') ? await p.eval(`document.body.innerText.includes('$')`) : undefined };
    }

    // #240 lang=zz
    mock.sifirla(true); await ac({ lang: 'zz' });
    out.langZz = { bal: await p.eval(`(document.querySelector('[data-ui="bar-balance-label"]') || {}).textContent || ''`), keys: await p.eval(`/\\b[a-z]+\\.[a-z]+[A-Za-z.]*\\b|undefined|NaN/.test(document.body.innerText)`) };

    // #25 #185 #235 rules text
    mock.sifirla(true); await ac();
    await p.eval(`${K}.eylem('rules')`); await sleep(300);
    for (const s of await J(`[...document.querySelectorAll('[data-ui="rules-tab"]')].map(b => b.dataset.sec)`)) { await p.eval(`${K}.eylem('rulesTab', { sec: ${JSON.stringify(s)} })`); await sleep(80); }
    const kural = await p.eval(`document.querySelector('[data-ui="rules"]').innerText`);
    fs.mkdirSync(path.join(QA, 'ai'), { recursive: true }); fs.writeFileSync(path.join(QA, 'ai', 'kurallar.txt'), kural);
    const disc = ['Malfunction', 'internet connection', 'reload', 'expected return', 'illustrative', 'Remote Game Server', '©'];
    out.kurallar = { rtpSatir: (kural.match(/96\.\d\d%/g) || []).length, maks: (kural.match(/25,000×/g) || []).length, disclaimer: disc.filter(d => kural.includes(d)).length + '/' + disc.length, eksik: disc.filter(d => !kural.includes(d)),
      kontroller: ['Spin', 'Bet', 'Autoplay', 'Turbo', 'Features', 'Sound', 'Menu', 'Skip'].filter(w => !new RegExp(w, 'i').test(kural)), anahtar: /undefined|NaN|\{[a-z]+\}/.test(kural) };
    await p.eval(`${K}.ui.closeAll()`);

    // #275 no Stake Engine loader text anywhere on the page
    out.loader = await p.eval(`/stake\\s*engine|powered by stake/i.test(document.documentElement.outerHTML)`);

    // #193-195 #227 sizes: a spin plays, nothing scrolls
    out.boyut = {};
    for (const [w, h, dev] of [[1024, 576, 'desktop'], [800, 450, 'desktop'], [425, 812, 'mobile']]) {
      mock.sifirla(true); mock.ayar({ force: { base: kazanc } }); await boyutla(w, h); await ac({ device: dev }); await boyutla(w, h); await sleep(300);
      await p.eval(`${K}.spin()`); await bosta();
      out.boyut[w + 'x' + h] = { plays: istek('/wallet/play').length, scroll: await p.eval('document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight'), errors: p.errors.length };
      await p.shot(path.join(QA, 'ai', 'boyut-' + w + 'x' + h + '.jpg'));
    }

    // #188 #243 social replay at 400x225 (XSC), One Scream mode (cost 100x)
    const sid2 = kimlikBul('scream', b => b.payoutMultiplier > 0);
    mock.sifirla(true); await boyutla(400, 225);
    await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'scream', event: sid2, amount: 2 * S, currency: 'XSC', social: 'true', sessionID: null });
    await sleep(800); const kart = await p.eval(`document.querySelector('[data-ui="replay"]').innerText.replace(/\\s+/g, ' ')`);
    await p.eval(`document.querySelector('[data-ui="replay-start"]').click()`); await p.until(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 60000);
    const kart2 = await p.eval(`document.querySelector('[data-ui="replay"]').innerText.replace(/\\s+/g, ' ')`);
    out.replay400 = { card: kart.slice(0, 300), restricted: tara(kart + ' ' + kart2), dollar: (kart + kart2).includes('$'), wallet: istek('/wallet/play').length + istek('/wallet/authenticate').length, again: kart2.slice(0, 120),
      scroll: await p.eval('document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight') };
    await p.shot(path.join(QA, 'ai', 'replay-400x225.jpg'));
    out.errors = p.errors.slice(0, 5);
  } catch (e) { console.error('ai-denetim:', e.stack || e); out.hata = String(e && e.message || e); kod = 1; }
  finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  yaz(path.join(QA, 'ai', 'ai.json'), out);
  console.log(JSON.stringify(out, null, 1));
  process.exit(kod);
})();
