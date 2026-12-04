#!/usr/bin/env node
/* Popout S/L check of the REAL game (ui-core 0.3.7, 5 Dec 2026). Engine Support opened on BG30 Octopus Underhand: "The game does not
   function correctly in Popout S/L mode"; our own measure showed a 5 px overflow in Medusa at the same sizes.
     node tools/popout.js [--port 8864] [--kok <a game/ folder to serve instead of ours: an old copy, measured with these same tests>] [--ek <suffix>]
   1. Panels at 400x225 and 640x360 (and 320x180, 480x270, 560x315, 800x450, 225x400, 360x640): feature menu, confirmation (opened by a
      real mouse click on the second-row BUY), settings, game rules: inside the screen, nothing clipped, every button reachable and on
      top (elementFromPoint), text >= 9 px. Same measure as kits/ui-core/tools/kabuk-test.js "popout".
   2. At 640x360 and 400x225 with real mouse clicks only: load, spin, buy a bonus (BUY + confirm), a base-triggered bonus, replay.
   Output: qa/popout/sonuc<ek>.json + ozet<ek>.txt + frames qa/popout/*.png; exit 1 when anything failed. Rounds are fixed engine ids. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 4), S = 1000000, EK = A.ek ? '-' + A.ek : '', OUT = path.join(QA, 'popout');
const E = require(path.join(ROOT, 'engine.js'));
const out = []; let G = '';
const tt = (ad, pass, note) => { out.push({ grup: G, ad, pass: !!pass, not: note === undefined ? '' : (typeof note === 'string' ? note : JSON.stringify(note)).slice(0, 400) }); console.log((pass ? 'ok   ' : 'FAIL ') + G + ': ' + ad + (pass ? '' : '  ' + out[out.length - 1].not)); };
const K = 'Kabuk.son';
let mock, p, sid = 0;

const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const turu = b => (b.events.find(e => e.type === 'fsTrigger') || {}).kind;
const ID = {
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000),
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0),
  bonus: kimlikBul('base', b => turu(b) === 'garden' && b.payoutMultiplier < 2000, 100000),
  garden: kimlikBul('garden', b => b.payoutMultiplier < E.WINCAP),
  glare: kimlikBul('glare', b => b.payoutMultiplier < E.WINCAP),
};

async function ac(q, w, h) {
  const params = Object.assign({ sessionID: 's' + (++sid) + '-' + process.pid, rgs_url: '127.0.0.1:' + PORT, lang: 'en', hizli: 1, giris: 0, mute: 1, sahneHiz: 6 }, q);
  for (const k of Object.keys(params)) if (params[k] === null || params[k] === undefined) delete params[k];
  if (w) await p.size(w, h, false);
  p.errors.length = 0;
  await p.goto('http://127.0.0.1:' + PORT + '/index.html?' + Object.entries(params).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'));
  const hazir = await p.until('window.__hazir || window.__hata', 30000);
  const h_ = await p.eval('window.__hata || null');
  if (!hazir || h_) throw new Error('page not ready: ' + h_ + ' ' + p.errors.join(' | '));
  await p.eval(OLC + '; true');
  await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = ${K}, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50); true`);
}
const J = async expr => JSON.parse(await p.eval(`JSON.stringify(${expr})`));
const durum = () => J(`${K}.durum()`);
const kadar = (expr, ms) => p.until(expr, ms || 10000);
const acilana = (n, ms) => kadar(`${K}.ui.isOpen('${n}')`, ms || 3000);
const bosta = ms => p.eval(`${K}.test.bosta(${ms || 90000}).then(() => true, e => String(e))`);
const tikla = n => p.eval(`(() => { const e = document.querySelector('[data-ui="${n}"]'); if (!e) return 'yok'; if (e.disabled) return 'kapali'; e.click(); return 'ok'; })()`);
const yeni = cfg => { mock.sifirla(true); if (cfg) mock.ayar(cfg); };
const istek = yol => mock.log.filter(l => l.path === yol);
const hataYok = ad => { const e = p.errors.splice(0); tt((ad ? ad + ': ' : '') + 'no page error', e.length === 0, e.length ? e.join(' | ') : '0 errors'); };
const kare = async ad => { fs.mkdirSync(OUT, { recursive: true }); await sleep(150); await p.shot(path.join(OUT, ad + EK + '.png')); };
// the centre of an element (a scrolling body is scrolled to it first); null when it is not on screen
const merkez = sel => J(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || !e.getClientRects().length) return null;
  for (let a = e.parentElement; a; a = a.parentElement) { const c = getComputedStyle(a); if (/(auto|scroll)/.test(c.overflowY)) { const r = e.getBoundingClientRect(), b = a.getBoundingClientRect(); if (r.bottom > b.bottom) a.scrollTop += r.bottom - b.bottom + 1; } }
  const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
// a real mouse click on an element, only when the element itself is the topmost thing under its centre
async function fare(sel) {
  const c = await merkez(sel); if (!c) return 'yok';
  const ust = await p.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}), h = document.elementFromPoint(${c[0]}, ${c[1]}); return !!h && (h === e || e.contains(h)); })()`);
  if (!ust) return 'ortulu';
  await p.click(c[0], c[1]); return 'ok';
}

// the measure of kits/ui-core/tools/kabuk-test.js "popout" (0.3.7); one addition: a text block taller than the scrolling page
// it sits in (a long rules paragraph at 320x180) is read by scrolling, not counted as clipped
const OLC = `window.__popOlc = function (n) {
  const s = document.querySelector('[data-ui="' + n + '"]'); if (!s || s.hidden) return { yok: true };
  const p = s.querySelector('.ui-panel, .ui-card') || s, W = innerWidth, H = innerHeight, kotu = [], R = b => [b.left, b.top, b.right, b.bottom].map(Math.round).join(',');
  const see = e => { if (!e.getClientRects().length) return false; for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return false; } return true; };
  const kayar = e => { const c = getComputedStyle(e); return /(auto|scroll)/.test(c.overflowY); };
  const kirpar = e => { const c = getComputedStyle(e); return c.overflowX !== 'visible' || c.overflowY !== 'visible'; };
  const ad = e => e.getAttribute('data-ui') || e.tagName.toLowerCase();
  const pr = p.getBoundingClientRect();
  if (pr.left < -1 || pr.top < -1 || pr.right > W + 1 || pr.bottom > H + 1) kotu.push('panel off screen ' + R(pr));
  if (!kayar(p) && p.scrollHeight > p.clientHeight + 1) kotu.push('panel clips ' + (p.scrollHeight - p.clientHeight) + ' px at its bottom (fit ' + p.dataset.fit + ')');
  const oynat = [];
  const ic = (e0, tol) => {
    let e = e0;
    for (let a = e0.parentElement; a && a !== s.parentElement; a = a.parentElement) {
      if (!kirpar(a)) continue;
      // a paragraph taller than its scrolling page is read by scrolling: from here on the page itself must be in view
      if (kayar(a) && e === e0 && e0.getBoundingClientRect().height > a.clientHeight + 1) { e = a; continue; }
      if (kayar(a)) { const r = e.getBoundingClientRect(), b = a.getBoundingClientRect(); if (r.bottom > b.bottom) { a.scrollTop += r.bottom - b.bottom + 1; oynat.push(a); } else if (r.top < b.top) { a.scrollTop -= b.top - r.top + 1; oynat.push(a); } }
      const r = e.getBoundingClientRect(), b = a.getBoundingClientRect();
      if (r.top < b.top - tol || r.bottom > b.bottom + tol || r.left < b.left - tol || r.right > b.right + tol) return 'clipped by ' + ad(a) + ' (' + R(r) + ' in ' + R(b) + ')';
    }
    const r = e.getBoundingClientRect();
    if (r.left < -tol || r.top < -tol || r.right > W + tol || r.bottom > H + tol) return 'off screen ' + R(r);
    return '';
  };
  let adet = 0, kucuk = 0, minFs = 99;
  for (const b of p.querySelectorAll('button, input, label[data-ui="auto-stop"]')) {
    if (!see(b)) continue; adet++;
    const k = ic(b, 1); if (k) { kotu.push(ad(b) + ' ' + k); continue; }
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
    if (!hit || !(hit === b || b.contains(hit) || (b.tagName === 'LABEL' && b.contains(hit)))) kotu.push(ad(b) + ' covered by ' + (hit ? ad(hit) : 'nothing') + ' at ' + Math.round(x) + ',' + Math.round(y));
  }
  for (const e of p.querySelectorAll('*')) {
    if (![...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())) continue;
    if (!see(e)) continue;
    const fs = parseFloat(getComputedStyle(e).fontSize); minFs = Math.min(minFs, fs); if (fs < 8.95) { kucuk++; if (kucuk <= 2) kotu.push(ad(e) + ' text ' + fs + ' px'); }
    const k = ic(e, 2); if (k && !/^clipped by (buy-item-name|buy-item-price|.*-value|.*-amount)/.test(k) && !e.hasAttribute('data-ui-fit')) kotu.push('text ' + ad(e) + ' ' + k);
  }
  for (const a of oynat) a.scrollTop = 0;
  return { fit: p.dataset.fit || '0', n: adet, minFs: Math.round(minFs * 10) / 10, kotu };
};`;
const olc = async (n, ad, w, h, foto) => {
  await p.eval(`${K}.ui.relayout(); true`); await sleep(80);
  const r = await J(`window.__popOlc('${n}')`);
  tt(ad + ' ' + w + 'x' + h + ': inside the screen, nothing clipped, every button reachable and on top, text >= 9 px', !r.yok && r.n > 0 && !r.kotu.length,
    r.yok ? 'not open' : { fit: r.fit, dugme: r.n, minFs: r.minFs, kotu: r.kotu.slice(0, 4) });
  if (foto) await kare(foto);
  return r;
};
const sahneTasma = () => J(`[document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]`);

const BOY = [[400, 225], [640, 360], [320, 180], [480, 270], [560, 315], [800, 450], [225, 400], [360, 640]];
const ANA = new Set(['400x225', '640x360']);

const GRUPLAR = {
  async paneller() {
    for (const [w, h] of BOY) {
      const b = w + 'x' + h, foto = ANA.has(b);
      yeni({ force: { base: ID.kayip } }); await ac({}, w, h); await sleep(250);
      tt(b + ': the window size took effect, the page does not scroll', await p.eval(`innerWidth === ${w} && innerHeight === ${h}`) && (await sahneTasma()).every(v => v <= 0), await sahneTasma());
      // feature menu: a real mouse click on the bar's BUY
      tt(b + ': a mouse click on the bar\'s feature button opens the menu', (await fare('[data-ui="bar-buy"]')) === 'ok' && await acilana('buy'));
      await olc('buy', 'feature menu', w, h, foto && 'menu-' + b);
      // the second row of the menu (Gorgon Glare): a real mouse click on its BUY opens the confirmation
      const f = await fare('[data-ui="buy-item"][data-id="glare"] [data-ui="buy-item-action"]');
      const cf = f === 'ok' && await acilana('confirm', 2000);
      tt('feature menu ' + b + ': a mouse click on the second-row BUY (Gorgon Glare) opens the confirmation', cf, f);
      if (cf) {
        await olc('confirm', 'confirmation', w, h, foto && 'onay-' + b);
        tt('confirmation ' + b + ': a mouse click on Cancel closes it, nothing is played', (await fare('[data-ui="confirm-cancel"]')) === 'ok' && await kadar(`!${K}.ui.isOpen('confirm')`, 2000) && istek('/wallet/play').length === 0);
      }
      await p.eval(`${K}.ui.closeAll(); true`); await sleep(100);
      tt(b + ': a mouse click on the menu button opens the settings', (await fare('[data-ui="bar-menu"]')) === 'ok' && await acilana('settings'));
      await olc('settings', 'settings', w, h, foto && 'ayar-' + b);
      tt(b + ': a mouse click on Game rules opens the rules', (await fare('[data-ui="settings-rules"]')) === 'ok' && await acilana('rules'));
      await olc('rules', 'game rules', w, h, foto && 'kural-' + b);
      await p.eval(`${K}.ui.closeAll(); true`);
      hataYok(b);
    }
  },

  // with real mouse clicks only: load, spin, a bought bonus, a base-triggered bonus, replay
  async oyun() {
    for (const [w, h] of [[640, 360], [400, 225]]) {
      const b = w + 'x' + h, foto = w === 640, kb = kimlikBul, gb = E.playRound('garden', ID.garden), bb = E.playRound('base', ID.bonus), kz = E.playRound('base', ID.kazanc);
      yeni({ force: { base: ID.kazanc, garden: ID.garden } }); await ac({}, w, h); await sleep(300);
      tt(b + ': loads, the bar and the board are up, nothing scrolls', await p.eval(`!!document.querySelector('[data-ui="bar-spin"]').getClientRects().length && !!window.SahneOyun`) && (await sahneTasma()).every(v => v <= 0), await sahneTasma());
      if (foto) await kare('yukleme-' + b);
      tt(b + ': a mouse click on SPIN plays one round', (await fare('[data-ui="bar-spin"]')) === 'ok' && await kadar(`${K}.durum().rounds === 1`, 15000));
      await bosta(); const d1 = await durum();
      tt(b + ': the spin settles, balance = RGS', d1.balance === 999 * S + kz.payoutMultiplier * S / 100 && istek('/wallet/play').length === 1, { bal: d1.balance, exp: 999 * S + kz.payoutMultiplier * S / 100 });
      if (foto) await kare('spin-' + b);
      // buy Stone Garden with the mouse: bar BUY -> garden BUY -> confirm
      let ok1 = (await fare('[data-ui="bar-buy"]')) === 'ok' && await acilana('buy');
      ok1 = ok1 && (await fare('[data-ui="buy-item"][data-id="garden"] [data-ui="buy-item-action"]')) === 'ok' && await acilana('confirm');
      ok1 = ok1 && (await fare('[data-ui="confirm-ok"]')) === 'ok';
      tt(b + ': bar BUY -> Stone Garden BUY -> confirm, all by mouse', ok1);
      if (foto) { await p.eval('window.__tut = true'); await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 20000); await sleep(400); await kare('bonus-giris-' + b); await p.eval('window.__tut = false'); }
      await kadar(`${K}.durum().rounds === 2`, 20000); await bosta(180000); const d2 = await durum(), pl = istek('/wallet/play');
      tt(b + ': the bought bonus played to the end (mode garden, balance = RGS)', pl.length === 2 && pl[1].mode === 'garden' && d2.balance === d1.balance - 100 * S + gb.payoutMultiplier * S / 100 && !d2.busy,
        { modes: pl.map(l => l.mode), bal: d2.balance });
      hataYok(b + ' buy');
      // a base spin that triggers a bonus, by mouse
      yeni({ force: { base: ID.bonus } }); await ac({}, w, h); await sleep(300);
      tt(b + ': a mouse click on SPIN starts a base round that triggers Stone Garden', (await fare('[data-ui="bar-spin"]')) === 'ok' && await kadar(`${K}.durum().rounds === 1`, 15000));
      if (foto) { await kadar(`!!(SahneOyun.durum && SahneOyun.durum.bonus)`, 30000); await sleep(600); await kare('bonus-' + b); }
      await bosta(180000); const d3 = await durum();
      tt(b + ': the bonus ends, balance = RGS', d3.balance === 999 * S + bb.payoutMultiplier * S / 100 && !d3.busy, { bal: d3.balance, exp: 999 * S + bb.payoutMultiplier * S / 100 });
      hataYok(b + ' bonus');
      // replay (a Stake replay link opened in a pop-out): the card fits, a mouse click starts it, no wallet call
      yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.kazanc, amount: 1 * S, currency: 'USD', sessionID: null }, w, h); await sleep(300);
      await olc('replay', 'replay card', w, h, foto && 'replay-' + b);
      tt(b + ': a mouse click on the replay button plays the recorded round, no wallet call', (await fare('[data-ui="replay-start"]')) === 'ok' && await kadar(`${K}.durum().rounds === 1`, 30000) && istek('/wallet/play').length === 0);
      hataYok(b + ' replay');
    }
  },
};

(async () => {
  let code = 0;
  try {
    tmpOn();
    mock = await mockBaslat({ port: PORT, kok: A.kok ? path.resolve(A.kok) : undefined });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const g of Object.keys(GRUPLAR)) {
      if (A._.length && !A._.includes(g)) continue;
      G = g;
      try { await GRUPLAR[g](); } catch (e) { tt('group ran to the end', false, String(e && e.message || e) + (p.errors.length ? ' | page: ' + p.errors.join(' | ') : '')); }
    }
  } catch (e) { console.error(e); code = 2; }
  finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  const fail = out.filter(o => !o.pass);
  yaz(path.join(OUT, 'sonuc' + EK + '.json'), { tarih: new Date().toISOString(), kok: A.kok || 'game', kit: JSON.parse(fs.readFileSync(path.join(A.kok ? path.resolve(A.kok) : path.join(ROOT, 'game'), 'ui', 'SURUM.json'), 'utf8')).cekirdek, gecen: out.length - fail.length, kalan: fail.length, sonuc: out });
  const ozet = ['popout  ' + new Date().toISOString() + '  kit=' + (A.kok || 'game'), out.length + ' checks: ' + (out.length - fail.length) + ' passed, ' + fail.length + ' failed']
    .concat(fail.length ? ['', 'FAILED:'].concat(fail.map(f => '  ' + f.grup + ' · ' + f.ad + ' — ' + f.not)) : []);
  yaz(path.join(OUT, 'ozet' + EK + '.txt'), ozet.join('\n') + '\n');
  console.log('\n' + ozet[1]);
  process.exit(code || (fail.length ? 1 : 0));
})();
