#!/usr/bin/env node
/* Behaviour checks of Foldwing Airmail on the mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port P+2] [--yavas]
   Groups: kurulum acilis kurallar tur secim olaylar hava express maks otomatik turbo slam replay social buyuk boyut hata temizlik
   Rounds are never searched by spinning: the engine finds an id with the wanted shape (math/OLAYLAR.md) and the mock RGS deals it.
   Output: qa/checks/checks.json (+ ozet.txt, sunulan.json); exit 1 when a check failed. One headless browser (kits/tools/cdp.js).
   Helpers and generic groups from AsteraBurst/Moonskip tools/checks.js (read only); the game groups are this game's. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { ROOT, GAME, QA, KITS, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, paket, sleep, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 2), HIZ = A.yavas ? 1 : 6, S = 1000000;
const E = require(path.join(ROOT, 'engine.js'));
const sonuc = {}; let G = '', kalan = 0;
const ok = (ad, pass, not) => { const k = G + ': ' + ad; sonuc[k] = { pass: !!pass, note: not === undefined ? '' : (typeof not === 'string' ? not : JSON.stringify(not)).slice(0, 400) }; if (!pass) kalan++; console.log((pass ? 'ok   ' : 'FAIL ') + k + (pass ? '' : '  ' + sonuc[k].note)); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const t = (ad, got, exp) => ok(ad, eq(got, exp), eq(got, exp) ? got : { got, expected: exp });
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const OLC = {};
let mock, p, sid = 0;
const kitap = (mode, id) => E.playRound(mode, id);
const PK = paket();
const M0 = 'glider';
const le = b => b.events.filter(e => e.type === 'letter');
const ID = {
  kayip: kimlikBul(M0, b => b.payoutMultiplier === 0),
  kazanc: kimlikBul(M0, b => le(b)[0].end === 'land' && b.payoutMultiplier >= 150 && b.payoutMultiplier < 1000),
  cerceve: kimlikBul(M0, b => le(b)[0].where === 'frame'),
  sepet: kimlikBul(M0, b => le(b)[0].where === 'basket'),
  buyuk: kimlikBul(M0, b => le(b)[0].sinif === 'gold'),
  coklu: kimlikBul('glider5', b => le(b).filter(e => e.end === 'land').length >= 3 && le(b).some(e => e.end === 'miss')),
  hava: kimlikBul('stunt', b => le(b).some(e => e.end === 'airmail') && b.payoutMultiplier < 1000000),
  express: kimlikBul('express', b => b.payoutMultiplier < 1800 * 100),
  maks: kimlikBul(M0, b => b.events.some(e => e.type === 'wincap')),
  kurus: kimlikBul(M0, b => b.payoutMultiplier > 0 && b.payoutMultiplier < 100 && b.payoutMultiplier % 10 !== 0) || kimlikBul(M0, b => b.payoutMultiplier === 20),
  dart: kimlikBul('dart', b => b.payoutMultiplier > 0), stunt3: kimlikBul('stunt3', b => b.payoutMultiplier > 0),
};
const sahneSay = c => ({ mektup: c.mektup, inis: c.inis, iska: c.iska, hava: c.hava });
const say = b => { const l = le(b); return { mektup: l.length, inis: l.filter(e => e.end === 'land').length, iska: l.filter(e => e.end === 'miss').length, hava: l.filter(e => e.end === 'airmail').length }; };
const xSira = b => { const out = []; let s = 0; for (const e of le(b)) if (e.deger) { s = e.total; out.push(s); } return out; };

// ---------------- helpers (as in Porcelain) ----------------
const K = 'Kabuk.son';
async function ac(q, o) {
  const params = Object.assign((o && o.ham) ? {} : { sessionID: 's' + (++sid) + '-' + process.pid, rgs_url: '127.0.0.1:' + PORT, lang: 'en' }, { hizli: 1, giris: 0, mute: 1, sahneHiz: HIZ }, q);
  for (const k of Object.keys(params)) if (params[k] === null || params[k] === undefined) delete params[k];
  p.errors.length = 0;
  await p.goto('http://127.0.0.1:' + PORT + '/index.html?' + Object.entries(params).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'));
  if (!await p.until((o && o.bekle) || 'window.__hazir || window.__hata', 30000)) throw new Error('page not ready: ' + JSON.stringify(await p.eval('({ h: window.__hazir, e: window.__hata })')) + ' ' + p.errors.join(' | '));
  const h = await p.eval('window.__hata || null'); if (h) throw new Error('page error: ' + h);
  await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = ${K}, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
}
const J = async expr => JSON.parse(await p.eval(`JSON.stringify(${expr})`));
const durum = () => J(`${K}.durum()`);
const oyun = () => J('window.__oyun');
const sahne = () => J('Sahne.test.durum()');
const bosta = ms => p.eval(`${K}.test.bosta(${ms || 120000}).then(() => true, e => String(e))`);
const OKU = `(e => (e.classList.contains('is-painted') ? e.getAttribute('aria-label') : (e.textContent.trim() || [...e.querySelectorAll('img[alt]')].map(i => i.alt).join(' '))))`;
const metin = n => p.eval(`(() => { const e = document.querySelector('[data-ui="${n}"]'); return e ? ${OKU}(e).replace(/\\s+/g, ' ').trim() : null; })()`);
const metinler = n => p.eval(`[...document.querySelectorAll('[data-ui="${n}"]')].map(e => ${OKU}(e).replace(/\\s+/g, ' ').trim())`);
const tikla = n => p.eval(`(() => { const e = document.querySelector('[data-ui="${n}"]'); if (!e) return 'yok'; if (e.disabled) return 'kapali'; e.click(); return 'ok'; })()`);
const tiklaSec = sel => p.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return 'yok'; if (e.disabled) return 'kapali'; e.click(); return 'ok'; })()`);
const acik = n => p.eval(`${K}.ui.isOpen('${n}')`);
const kadar = (expr, ms) => p.until(expr, ms || 10000);
const istek = yol => mock.log.filter(l => l.path === yol);
const yeni = cfg => { mock.sifirla(true); if (cfg) mock.ayar(cfg); };
const hataYok = () => { const e = p.errors.splice(0); ok('no page error', e.length === 0, e.length ? e.join(' | ') : '0 errors'); };
const spin = async () => { await p.eval(`${K}.spin()`); return bosta(); };
const para = (atomik, win) => (atomik / S).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: win ? 4 : 2 });
const icinde = (k, f, pay) => { pay = pay || 2; return !!k && k.x >= f.x - pay && k.y >= f.y - pay && k.x + k.w <= f.x + f.w + pay && k.y + k.h <= f.y + f.h + pay; };

const GRUPLAR = {
  async kurulum() {
    t('engine.js and game/engine.js are the same file', sha(path.join(ROOT, 'engine.js')), sha(path.join(GAME, 'engine.js')));
    const surum = JSON.parse(fs.readFileSync(path.join(GAME, 'ui', 'SURUM.json'), 'utf8')), src = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8');
    t('one brand: tools/ayar.json, game/ui/SURUM.json, Oyun.MARKA', [surum.marka, (src.match(/MARKA = '([a-z\-]+)'/) || [])[1]], [AYAR.marka, AYAR.marka]);
    const eski = Object.entries(surum.dosyalar).filter(([rel, h]) => { const kaynak = rel.startsWith('gorunum/') ? path.join(KITS, 'asteraworks-ui', 'burst-v1', rel.slice(8)) : rel.startsWith('ses/') ? path.join(KITS, 'asteraworks-ui', 'ses', rel.slice(4)) : path.join(KITS, 'ui-core', rel); return !fs.existsSync(kaynak) || sha(kaynak) !== h || !fs.existsSync(path.join(GAME, 'ui', rel)) || sha(path.join(GAME, 'ui', rel)) !== h; }).map(x => x[0]);
    ok('game/ui is a byte copy of the current kit (ui-core + burst-aw skin + AW UI sounds)', eski.length === 0, eski.slice(0, 6));
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    const a = JSON.stringify(kitap(M0, ID.kazanc)), b = JSON.stringify(kitap(M0, ID.kazanc));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = kitap(m, E.katmanlar(m)[0].taban + i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    const sahneSrc = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8'), turler = new Set();
    for (const m of Object.keys(E.MODES)) for (const L of E.katmanlar(m)) for (let i = 1; i <= 40; i++) for (const e of kitap(m, L.taban + i).events) turler.add(e.type);
    ok('every event type of the engine has a stage handler (math/OLAYLAR.md)', [...turler].every(x => new RegExp('async ' + x + '\\(').test(sahneSrc)), [...turler]);
    t('modes and prices', Object.entries(E.MODES).map(([k, v]) => k + ':' + v.cost).sort(), ['dart:1', 'dart3:3', 'dart5:5', 'glider:1', 'glider3:3', 'glider5:5', 'stunt:1', 'stunt3:3', 'stunt5:5', 'express:90'].sort());
    ok('test ids found (engine search)', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => { try { E.katmanOf(m, id); return true; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification, sha: v.engineSha256 === sha(path.join(ROOT, 'engine.js')) } : 'no math/validation.json');
    const dok = (sahneSrc.match(/const DOKULAR = \[([\s\S]*?)\];/) || [])[1] || '', adlar = (dok.match(/'([a-z0-9_\-\/.]+)'/g) || []).map(x => x.slice(1, -1));
    const yok = adlar.filter(n => !fs.existsSync(path.join(GAME, 'assets', 'art', n + '.webp')));
    ok('every texture the stage lists is in game/assets/art (' + adlar.length + ')', adlar.length > 20 && yok.length === 0, yok);
    ok('Quill puppet definition present (game/assets/quill.json)', fs.existsSync(path.join(GAME, 'assets', 'quill.json')));
  },

  async acilis() {
    yeni(); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable', d.faz, 'oyun');
    t('balance and the bet come from the RGS (BET $1.00)', [d.balance, d.bet, await metin('bar-balance-value'), await metin('bar-bet-value')], [1000 * S, S, '$1,000.00', '$1.00']);
    ok('one WebGL canvas under the shell; no missing texture', await p.eval('document.querySelectorAll("canvas").length >= 1 && !!Sahne.app.renderer') && (await J('Sahne.doku.eksikler ? Sahne.doku.eksikler() : []')).length === 0, await J('Sahne.doku.eksikler ? Sahne.doku.eksikler() : []'));
    t('the action word is FLY; the choice is LETTERS 1 / 3 / 5, glider first', [await metin('bar-spin-word'), await metin('bar-secim-label'), await metinler('bar-secim-opt'), d.secimMod], ['FLY', 'LETTERS', ['1', '3', '5'], 'glider']);
    const k = s.oyun.kutu, f = o.bolge.free;
    ok('the wall, Quill, the tray and the Express tag are inside the free area', ['duvar', 'quill', 'tepsi', 'etiket'].every(n => icinde(k[n], f, 6)), { k, free: f });
    const ses = await p.eval(`(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.stamp_red, Object.keys(ev).length]; })()`);
    ok('sound: one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function' && ses[1] && ses[2], ses);
    t('shell told the stage its speed and layout', [o.hiz.length > 0, !!o.bolge, o.basla], [true, true, true]);
    t('no warnings from the shell (brand mix, restricted words)', await J(`${K}.test.uyarilar`), []);
    hataYok();
  },

  async kurallar() {
    yeni(); await ac();
    await p.eval(`${K}.eylem('rules')`);
    ok('rules: the page opens from the shell', await kadar(`${K}.ui.isOpen('rules')`, 5000));
    const tabs = await J(`[...document.querySelectorAll('[data-ui="rules-tab"]')].map(b => b.dataset.sec)`);
    for (const sec of tabs) { await p.eval(`${K}.eylem('rulesTab', { sec: ${JSON.stringify(sec)} })`); await sleep(120); }
    await p.eval(`document.querySelectorAll('[data-ui="rules"] img').forEach(i => { i.loading = 'eager'; })`);
    await kadar(`[...document.querySelectorAll('[data-ui="rules"] img')].every(i => i.complete)`, 10000);
    const im = await J(`[...document.querySelectorAll('[data-ui="rules"] img')].map(i => [(i.getAttribute('src') || '').slice(0, 80), i.complete && i.naturalWidth > 0])`);
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ' img)', tabs.length >= 3 && im.length >= 4 && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 6));
    const tx = await p.eval(`document.querySelector('[data-ui="rules"]').textContent`), r = PK.report.modes;
    const istenen = [r[M0].rtp.toFixed(2) + '%', '10,000×', 'Express Post', 'Air Mail', 'Dart', 'Glider', 'Stunt', 'never affects results', 'only change the flight on the screen', '×150', '×500'];
    ok('rules: the numbers come from the report (RTP, max win), every feature and the wall tables are there', istenen.every(x => tx.includes(x)), istenen.filter(x => !tx.includes(x)));
    ok('rules: no slot words (reel, scatter, free spins, payline, symbol)', !/\b(reels?|scatters?|free spins|paylines?|symbols?)\b/i.test(tx), (tx.match(/\b(reels?|scatters?|free spins|paylines?|symbols?)\b/ig) || []).slice(0, 5));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async tur() {
    yeni({ force: { [M0]: ID.kayip } }); await ac();
    await spin();
    let d = await durum(), o = await oyun();
    t('losing round: one play request, no end-round, balance = start - bet', [istek('/wallet/play').length, istek('/wallet/end-round').length, d.balance], [1, 0, 999 * S]);
    t('losing round: hooks start and end in order', [o.kanca[0], o.kanca.slice(-2)], ['spinStart', ['spinEnd', 'final']]);
    const b = kitap(M0, ID.kazanc); mock.ayar({ force: { [M0]: ID.kazanc } });
    await p.eval('window.__oyun.kanca.length = 0'); await spin();
    d = await durum(); o = await oyun();
    t('winning round: hooks (spinStart ... win ... spinEnd, final); final = book', [o.kanca[0], o.kanca.slice(-2), o.kanca.includes('win'), o.son.final.win], ['spinStart', ['spinEnd', 'final'], true, b.payoutMultiplier]);
    t('winning round: end-round once, balance = RGS, the bar shows the paid amount', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
    const kb = kitap(M0, ID.kurus);
    yeni({ force: { [M0]: ID.kurus }, minBet: 0.01 * S, stepBet: 0.01 * S, betLevels: [0.01, 0.1, 1, 10].map(v => Math.round(v * S)), defaultBetLevel: 0.01 * S }); await ac(); await spin();
    const beklenen = '$' + (kb.payoutMultiplier / 10000).toFixed(4).replace(/0+$/, '');
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    const bakiye = (await durum()).balance, bBek = '$' + (Math.floor(bakiye / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    t('balance and bet in 2 decimals, cut (' + bBek + ')', [await metin('bar-balance-value'), await metin('bar-bet-value')], [bBek, '$0.01']);
    hataYok();
  },

  async secim() {
    yeni({ force: { stunt3: ID.stunt3, dart: ID.dart } }); await ac();
    // the fold is picked on the stage (tap a plane in the tray): the options now name that fold's modes
    t('tapping STUNT in the tray: the pill\'s options become stunt / stunt3 / stunt5', [await p.eval(`Oyun.katlamaSec('stunt') && (SahneOyun.katlamaGoster('stunt'), true)`), await J(`Kabuk.son.oyun.secim.secenekler.map(x => x.mod)`), (await sahne()).oyun.fold], [true, ['stunt', 'stunt3', 'stunt5'], 'stunt']);
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="1"]'); await sleep(300);
    t('LETTERS 3: mode stunt3, cost 3 x bet', [(await durum()).secimMod, (await durum()).turModu], ['stunt3', 'stunt3']);
    await spin();
    const b3 = kitap('stunt3', ID.stunt3), s3 = (await sahne()).oyun;
    t('stunt3: one play in mode stunt3 for 3 x the base bet; three letters flown; total = book', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), s3.sayac.mektup, (await oyun()).son.final.win], [['stunt3:' + S], 3, b3.payoutMultiplier]);
    await p.eval(`Oyun.katlamaSec('dart') && SahneOyun.katlamaGoster('dart')`);
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="0"]'); await sleep(300);
    await spin();
    t('dart x1: one play in mode dart; total = book', [istek('/wallet/play').map(l => l.mode).pop(), (await oyun()).son.final.win], ['dart', kitap('dart', ID.dart).payoutMultiplier]);
    const ist = await J(`Kabuk.son.durum().busy`);
    ok('the fold cannot change while a round runs', ist === false && await p.eval(`(() => { Kabuk.son.spin(); const r = Oyun.katlamaSec('glider'); return r === false; })()`));
    await bosta();
    hataYok();
  },

  async olaylar() {
    for (const [ad, mode, id] of [['kazanc', M0, ID.kazanc], ['cerceve', M0, ID.cerceve], ['sepet', M0, ID.sepet], ['coklu', 'glider5', ID.coklu]]) {
      const b = kitap(mode, id), fold = mode.replace(/\d+$/, ''), n = ['1', '3', '5'].indexOf((mode.match(/\d+$/) || ['1'])[0]);
      yeni({ force: { [mode]: id } }); await ac();
      await p.eval(`Oyun.katlamaSec('${fold}') && SahneOyun.katlamaGoster('${fold}')`); await tiklaSec('[data-ui="bar-secim-opt"][data-i="' + n + '"]'); await sleep(200);
      await p.eval(`window.__x = []; const _w = window.__oyun; setInterval(() => { const v = _w.son.win && _w.son.win.total; if (v != null && v !== window.__x[window.__x.length - 1]) window.__x.push(v); }, 10)`);
      await spin();
      const s = (await sahne()).oyun, x = await J('window.__x'), o = await oyun();
      t(ad + ': every letter staged as the book says (letters, lands, misses, air mail)', sahneSay(s.sayac), say(b));
      const xs = xSira(b);
      ok(ad + ': the bar\'s total visits the book\'s totals in order (' + xs.map(v => v / 100).join(' > ') + ')', xs.every((v, i) => x.indexOf(v) >= 0 && (i === 0 || x.indexOf(v) >= x.indexOf(xs[i - 1]))), { book: xs, shown: x });
      t(ad + ': final = book', o.son.final.win, b.payoutMultiplier);
      hataYok();
    }
  },

  async hava() {
    const b = kitap('stunt', ID.hava);
    yeni({ force: { stunt: ID.hava } }); await ac({ sahneHiz: 10 });
    await p.eval(`Oyun.katlamaSec('stunt') && SahneOyun.katlamaGoster('stunt')`); await tiklaSec('[data-ui="bar-secim-opt"][data-i="0"]'); await sleep(200);
    await spin();
    const s = (await sahne()).oyun, o = await oyun();
    t('Air Mail: staged once (skylight, pigeon, parcel stamped); Quill flew down; total = book', [s.sayac.hava, s.sayac.quillUcus >= 1, o.son.final.win], [1, true, b.payoutMultiplier]);
    hataYok();
  },

  async express() {
    const b = kitap('express', ID.express);
    yeni({ force: { express: ID.express } }); await ac();
    ok('the Express Post tag on the stage asks the shell (Kabuk.son.ozellik)', /ozellik\('express'\)/.test(fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8')));
    await p.eval(`Kabuk.son.ozellik('express')`); await sleep(400);
    t('Express Post: the kit\'s confirmation first, nothing played yet; price 90 x bet', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$90.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum(), s = (await sahne()).oyun;
    t('Express Post: one play in mode express; five letters, none missed; ozelTur hooks; total = book', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), s.sayac.mektup, s.sayac.iska, o.kanca.includes('ozelTur'), o.kanca.includes('ozelTurBitti'), o.son.final.win], [['express:' + S], 5, 0, true, true, b.payoutMultiplier]);
    t('Express Post: balance = 1000 - 90 + payout', d.balance, 910 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async maks() {
    yeni({ force: { [M0]: ID.maks }, balance: 100000 * S }); await ac({ hizli: 0, sahneHiz: 14 });
    await spin();
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.final.win, d.balance], [true, E.WINCAP, 100000 * S - S + E.WINCAP * S / 100]);
    ok('max win: the hall\'s own total scene ran', (await sahne()).oyun.sayac.sayim >= 1);
    hataYok();
  },

  async otomatik() {
    yeni({ force: { [M0]: ID.kazanc } }); await ac();
    await p.eval(`${K}.otomatik(3)`); await bosta();
    t('autoplay: three rounds, three play requests, then idle', [istek('/wallet/play').length, (await oyun()).rounds.length, (await durum()).auto], [3, 3, 0]);
    hataYok();
  },

  async turbo() {
    yeni({ force: { [M0]: ID.kazanc } }); await ac({ sahneHiz: 1 });
    let t0 = Date.now(); await spin(); const normal = Date.now() - t0;
    await tikla('bar-turbo'); await tikla('bar-turbo');
    t0 = Date.now(); await spin(); const hizli = Date.now() - t0;
    const o = await oyun(); OLC.tur = { normal, turbo: hizli };
    ok('normal speed: a one-letter round takes 1.5-7 s (' + normal + ' ms)', normal >= 1500 && normal <= 7000, normal);
    ok('super turbo: the stage is told the speed; the same round is at least twice as fast and <= 2.5 s (' + hizli + ' ms)', o.hiz.some(h => h[1] === 2) && hizli <= 2500 && hizli * 2 <= normal, { hizli, hiz: o.hiz.slice(-2) });
    await p.eval(`localStorage.clear()`);
    hataYok();
  },

  async slam() {
    yeni({ force: { glider5: ID.coklu } }); await ac({ sahneHiz: 1 });
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="2"]'); await sleep(200);
    const t0 = Date.now(); p.eval(`${K}.spin()`); await sleep(500); const r = await p.eval(`${K}.dur()`); await bosta(); const kisa = Date.now() - t0;
    const o = await oyun(); OLC.slam = { kisa };
    ok('slam stop: a five-letter round ends fast (' + kisa + ' ms) and pays the book', o.slam === 1 && kisa < 4000 && o.son.final.win === kitap('glider5', ID.coklu).payoutMultiplier, { kisa, slam: o.slam, r });
    t('after a slam the clock is back to normal', await J('[Sahne.saat.slamming, Sahne.saat.skipping]'), [false, false]);
    hataYok();
  },

  async replay() {
    const b = kitap('stunt3', ID.stunt3);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'stunt3', event: ID.stunt3, amount: 2 * S, currency: 'USD', sessionID: null });
    t('replay: the card is up before anything plays', [await acik('replay'), (await oyun()).rounds.length], [true, 0]);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000);
    const o = await oyun(), s = (await sahne()).oyun;
    t('replay: the recorded stunt3 round is played on the stage at the stunt wall, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, s.fold, s.sayac.mektup], [[b.payoutMultiplier], 0, 'stunt', 3]);
    hataYok();
  },

  async social() {
    yeni({ currency: 'XGC', force: { [M0]: ID.kazanc } }); await ac({ social: 'true', currency: 'XGC' });
    await spin();
    t('social mode: the shell finds no restricted word in any game text', await J(`${K}.test.uyarilar`), []);
    const r = await J('Kabuk.sosyalTara()');
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC, same rules sections', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), fark: r.kurallar && r.kurallar.fark, not: r.not });
    hataYok();
  },

  async buyuk() {
    const b = kitap(M0, ID.buyuk);
    yeni({ force: { [M0]: ID.buyuk } }); await ac({ hizli: 0, sahneHiz: 12 });
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the hall\'s celebration opens for a ' + b.payoutMultiplier / 100 + 'x round', await kadar(`Sahne.test.durum().oyun.sayac.kutlama > 0`, 60000));
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const d = await durum(), s = (await sahne()).oyun;
    t('big win: Quill flew down to the gold cubby; the amount is the RGS\'s; the bar shows it', [s.sayac.quillUcus >= 1, d.balance, await metin('bar-win-value')], [true, 999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { [M0]: ID.kazanc } }); await ac(); await p.size(1280, 721, false); await sleep(500);
    for (const [w, h] of [[390, 844], [400, 225], [640, 360], [800, 450], [1920, 1080], [1280, 720]]) {
      let tuttu = false; for (let k = 0; k < 8 && !tuttu; k++) { await sleep(300 + 200 * k); await p.size(w, h, false); tuttu = await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 3000); }
      await sleep(500);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free;
      ok(w + 'x' + h + ': wall, Quill, tray and tag inside the free area; nothing scrolls', ['duvar', 'quill', 'tepsi', 'etiket'].every(n => icinde(k[n], f, 8)) &&
        await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { k: ['duvar', 'quill', 'tepsi', 'etiket'].map(n => [n, k[n] && [k[n].x, k[n].y, k[n].w, k[n].h].map(Math.round)]), free: [f.x, f.y, f.w, f.h].map(Math.round) });
    }
    await spin();
    ok('a round still plays after the resizes', (await oyun()).rounds.length === 1);
    hataYok();
  },

  async hata() {
    const b = kitap(M0, ID.kazanc);
    yeni({ force: { [M0]: ID.kazanc } }); await ac({ patla: 1 });
    await spin();
    const d = await durum();
    t('the stage breaks mid-round: the round is still closed at the RGS and paid', [d.fatal || null, istek('/wallet/end-round').length, d.balance], [null, 1, 999 * S + b.payoutMultiplier * S / 100]);
    p.errors.length = 0;
    yeni({ failPlay: 'ERR_IPB', force: { [M0]: ID.kazanc } }); await ac(); await spin();
    t('a refused play is not sent again and nothing is played', [istek('/wallet/play').length, (await oyun()).rounds.length], [1, 0]);
    p.errors.length = 0;
  },

  async temizlik() {
    yeni({ force: { glider5: ID.coklu } }); await ac();
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="2"]'); await sleep(200);
    for (let i = 0; i < 6; i++) await spin();
    await sleep(3000);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), n = await p.eval('Sahne.app.stage.children.reduce((a, c) => a + c.children.length, 0)');
    const kamN = await p.eval('(() => { let n = 0; const w = o => { n++; (o.children || []).forEach(w); }; w(Sahne.katman.sahne); return n; })()');
    ok('after six five-letter rounds: no plane left in the air, the stage does not grow (' + kamN + ' nodes), few particles (' + e.parcacik + ')', s.oyun.ucak === 0 && kamN < 600 && e.parcacik < 150, { parcacik: e.parcacik, n, kamN, ucak: s.oyun.ucak });
    ok('landed letters stay in their cubbies (session record), at most 3 per cubby', s.oyun.zarf > 0 && s.oyun.zarf <= 90, s.oyun.zarf);
    ok('stage timing: frames arrive (median frame under 50 ms in the headless browser)', s.istatistik.kare > 5 && s.istatistik.ort < 50, s.istatistik);
    hataYok();
  },
};

(async () => {
  const sec = A._.length ? A._ : Object.keys(GRUPLAR), bas = Date.now();
  for (const g of sec) if (!GRUPLAR[g]) { console.error('unknown group ' + g + ' (' + Object.keys(GRUPLAR).join(' ') + ')'); process.exit(2); }
  tmpOn();
  let code = 0;
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const g of sec) {
      G = g;
      try { if (g !== 'kurulum') { await p.size(1280, 720, false); } await GRUPLAR[g](); }
      catch (e) { ok('group ran to the end', false, String(e && e.message || e).split('\n')[0] + ' | ' + p.errors.slice(0, 3).join(' | ')); }
    }
  } catch (e) { console.error('checks stopped: ' + (e && e.stack || e)); code = 2; }
  finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  const n = Object.keys(sonuc).length, tam = !A._.length;
  const meta = { stage: 'real', marka: AYAR.marka, tarih: new Date().toISOString(), sure: Math.round((Date.now() - bas) / 1000), tam, gruplar: sec, sayi: n, kalan, hiz: HIZ, olcum: OLC };
  const hedef = path.join(QA, 'checks', tam ? 'checks.json' : 'checks-kismi.json');
  yaz(hedef, Object.assign({ _meta: meta }, sonuc));
  if (tam && mock && mock.sunulan) yaz(path.join(QA, 'checks', 'sunulan.json'), [...mock.sunulan].sort());
  yaz(path.join(QA, 'checks', tam ? 'ozet.txt' : 'ozet-kismi.txt'), `checks  ${meta.tarih}  brand ${meta.marka}  ${tam ? 'full run' : 'groups: ' + sec.join(' ')}\n${n} checks, ${kalan} failed, ${meta.sure} s\nround times (ms): ${JSON.stringify(OLC)}\n\n` + Object.entries(sonuc).filter(([, v]) => !v.pass).map(([k, v]) => 'FAIL ' + k + '  ' + v.note).join('\n') + '\n');
  console.log(`\n${n} checks, ${kalan} failed (${meta.sure} s)  ${hedef}`);
  process.exit(code || (kalan ? 1 : 0));
})();
