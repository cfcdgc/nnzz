#!/usr/bin/env node
/* Runtime evidence for the Engine self-review (qa/AI-REVIEW.md) that tools/checks.js does not already cover:
   currencies (#219, #78), rules text: RTP / max win per mode, disclaimer, controls (#25, #185, #235), no loader brand (#275),
   sizes 1024x576 / 425x812 (#193, #194, #227), social replay of a Shake round at 400x225 with a restricted-word scan (#188, #243),
   and the frame statistics (Sahne.istatistik) idle and during a 20x DUMP round.
     node tools/ai-denetim.js [--gpu]      -> qa/ai/ai.json (+ printed summary)
   Without --gpu the headless browser renders in software (kits/tools/cdp.js default); ai.json names the environment.   */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, paket, sleep, yaz } = require('./ortak.js');
const A = args(); if (A.gpu) process.env.CDP_FLAGS = '';
const PORT = +(A.port || AYAR.port + 7), S = 1000000, K = 'Kabuk.son', M0 = 'soda1';
const OR = (paket() || {}).ornekler || {};
const out = { tarih: new Date().toISOString(), ortam: { cpu: os.cpus()[0].model, gpu: !!A.gpu, tarayici: 'headless Edge (kits/tools/cdp.js)' } };
let p, mock, sid = 0;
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
const bosta = () => p.eval(`${K}.test.bosta(90000).then(() => true, e => String(e))`);
async function boyutla(w, h) { for (let i = 0; i < 8; i++) { if (i) await p.size(w + 1, h, false); await p.size(w, h, false); await sleep(600); if (await p.eval(`innerWidth === ${w} && innerHeight === ${h}`)) return true; } return false; }
const YASAK = ['at the cost of', 'be awarded', 'bet', 'bets', 'betting', 'bonus buy', 'bought', 'buy', 'cash', 'cost of', 'credit', 'currency', 'deposit', 'fund', 'gamble', 'money', 'paid', 'pay', 'payer', 'pays', 'purchase', 'rebet', 'stake', 'total bet', 'wager', 'withdraw', 'win feature', 'paytable', 'pay table'];
const tara = txt => YASAK.filter(w => new RegExp('\\b' + w.replace(/ /g, '\\s+') + '\\b', 'i').test(txt));

(async () => {
  tmpOn(); let kod = 0;
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    const kazanc = (OR[M0] || {}).kazanc, dump = (OR[M0] || {}).bosalma, shakeId = (OR.shake || {}).bosalma;
    out.idler = { kazanc, dump, shakeId };

    // frame statistics on the real clock (sahneHiz 1): idle 11 s (the 600-frame window is full), then a 20x DUMP round
    await boyutla(1280, 720); mock.sifirla(true); mock.ayar({ force: { [M0]: dump } });
    await ac({ hizli: 0, sahneHiz: 1 }); await sleep(11000);
    out.fpsBosta = await J('Sahne.istatistik()');
    p.eval(`${K}.spin()`).catch(() => {}); await sleep(9000);
    out.fpsTur = await J('Sahne.istatistik()');
    await bosta();

    // #219 / #78 currencies: balance and bet 2 decimals (truncated), the win at full precision
    out.para = {};
    for (const c of ['USD', 'EUR', 'CAD', 'JPY', 'USDT', 'BTC', 'XSC', 'XGC']) {
      mock.sifirla(true); mock.ayar({ currency: c, balance: 1237.5178 * S, force: { [M0]: kazanc } }); await ac({ currency: c, social: c.startsWith('X') ? 'true' : null });
      await p.eval(`${K}.spin()`); await bosta();
      out.para[c] = { balance: await metin('bar-balance-value'), bet: await metin('bar-bet-value'), win: await metin('bar-win-value'), dollar: c.startsWith('X') ? await p.eval(`document.body.innerText.includes('$')`) : undefined };
    }

    // #25 #185 #235 rules text
    mock.sifirla(true); await ac();
    await p.eval(`${K}.eylem('rules')`); await sleep(300);
    for (const s of await J(`[...document.querySelectorAll('[data-ui="rules-tab"]')].map(b => b.dataset.sec)`)) { await p.eval(`${K}.eylem('rulesTab', { sec: ${JSON.stringify(s)} })`); await sleep(80); }
    const kural = await p.eval(`document.querySelector('[data-ui="rules"]').innerText`);
    fs.mkdirSync(path.join(QA, 'ai'), { recursive: true }); fs.writeFileSync(path.join(QA, 'ai', 'kurallar.txt'), kural);
    const disc = ['Malfunction', 'internet connection', 'reload', 'expected return', 'illustrative', 'Remote Game Server', '©'];
    out.kurallar = { rtpSatir: (kural.match(/96\.\d+%/g) || []).length, maks: (kural.match(/5,000×/g) || []).length, disclaimer: disc.filter(d => kural.includes(d)).length + '/' + disc.length, eksik: disc.filter(d => !kural.includes(d)),
      kontrollerEksik: ['VEND', 'COINS', 'TOTAL', 'Auto', 'Turbo', 'Sound', 'Shake'].filter(w => !new RegExp(w, 'i').test(kural)), anahtar: /undefined|NaN|\{[a-z]+\}/.test(kural) };
    await p.eval(`${K}.ui.closeAll()`).catch(() => {});

    // #275 no Stake Engine loader text anywhere on the page
    out.loader = await p.eval(`/stake\\s*engine|powered by stake/i.test(document.documentElement.outerHTML)`);

    // #193 #194 #227 sizes: a round plays, nothing scrolls
    out.boyut = {};
    for (const [w, h, dev] of [[1024, 576, 'desktop'], [425, 812, 'mobile']]) {
      mock.sifirla(true); mock.ayar({ force: { [M0]: kazanc } }); await boyutla(w, h); await ac({ device: dev }); await boyutla(w, h); await sleep(300);
      await p.eval(`${K}.spin()`); await bosta();
      out.boyut[w + 'x' + h] = { plays: istek('/wallet/play').length, scroll: await p.eval('document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight'), errors: p.errors.length };
      await p.shot(path.join(QA, 'ai', 'boyut-' + w + 'x' + h + '.jpg'));
    }

    // #188 #243 social replay of a Shake The Machine round (cost 60x) at 400x225 (XSC)
    mock.sifirla(true); await boyutla(400, 225);
    await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'shake', event: shakeId, amount: 2 * S, currency: 'XSC', social: 'true', sessionID: null });
    await sleep(800); const kart = await p.eval(`document.querySelector('[data-ui="replay"]').innerText.replace(/\\s+/g, ' ')`);
    await p.eval(`document.querySelector('[data-ui="replay-start"]').click()`); await p.until(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 90000);
    const kart2 = await p.eval(`document.querySelector('[data-ui="replay"]').innerText.replace(/\\s+/g, ' ')`);
    out.replay400 = { card: kart.slice(0, 300), restricted: tara(kart + ' ' + kart2), dollar: (kart + kart2).includes('$'), wallet: istek('/wallet/play').length + istek('/wallet/authenticate').length, again: kart2.slice(0, 160),
      scroll: await p.eval('document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight') };
    await p.shot(path.join(QA, 'ai', 'replay-400x225.jpg'));
    out.errors = p.errors.slice(0, 5);
  } catch (e) { console.error('ai-denetim:', e.stack || e); out.hata = String(e && e.message || e); kod = 1; }
  finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  yaz(path.join(QA, 'ai', 'ai.json'), out);
  console.log(JSON.stringify(out, null, 1));
  process.exit(kod);
})();
