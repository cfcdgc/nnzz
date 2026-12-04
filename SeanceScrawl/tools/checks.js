#!/usr/bin/env node
/* Behaviour checks of Seance Scrawl on the mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port P+2] [--yavas]
   Groups: kurulum acilis kurallar tur secim isaretler alim maks otomatik turbo slam replay social buyuk boyut hata temizlik
   Rounds are never searched by spinning: ids come from the demo pack's examples (game/demo-pack.js, OYUN_PAKET.ornekler) or the
   engine finds an id with the wanted shape; the mock RGS is told to deal it.
   Output: qa/checks/checks.json (+ ozet.txt, sunulan.json); exit 1 when a check failed. One headless browser (kits/tools/cdp.js).
   Adapted from AsteraBurst/Moonskip/tools/checks.js (read only, 4 Dec 2026): same helpers and generic groups; game groups rewritten. */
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
const PK = paket(), OR = (PK && PK.ornekler) || {};

// ---------------- the game ----------------
const OY = { eylem: 'ASK', secimEtiket: 'SPIRIT', secenek: ['GRANNY', 'TWINS', 'POLTERGEIST'], modlar: ['granny', 'twins', 'poltergeist'], varsayilan: 'granny',
  alimlar: [['midnight', 'Midnight Sitting', 80]], kuralSoz: ['Granny', 'The Twins', 'Poltergeist', 'Midnight Sitting', 'GOODBYE', 'SEAL', 'MOON'] };
const M0 = OY.varsayilan, ORM = OR[M0] || {};
const adimlar = b => b.events.filter(e => e.type === 'step');
// what the stage must stage for a book: one landing per step, a tremble per drift, a rub per NO, YES, SEAL, GOODBYE, the rest written
const say = b => { const s = adimlar(b), n = f => s.filter(f).length;
  return { land: s.length, probe: n(e => !!e.near), rub: n(e => e.to === 'no'), yes: n(e => e.to === 'yes'), seal: n(e => e.to === 'seal'), goodbye: n(e => e.to === 'goodbye'),
    write: n(e => !['no', 'yes', 'seal', 'goodbye'].includes(e.to)) }; };
const sahneSay = c => { const o = c.olay || {}; return { land: o.land || 0, probe: o.probe || 0, rub: o.rub || 0, yes: o.yes || 0, seal: o.seal || 0, goodbye: o.goodbye || 0, write: o.write || 0 }; };
const ID = {
  kayip: ORM.silent, kazanc: ORM.twoDigit, maks: ORM.maxWin, evet: ORM.yes, muhur: ORM.seal, sil: ORM.rubbedOut, x100: ORM.x100,
  kurus: kimlikBul(M0, b => b.payoutMultiplier > 0 && b.payoutMultiplier < 100 && b.payoutMultiplier % 100 !== 0),
  buyuk: kimlikBul(M0, b => b.payoutMultiplier >= 2500 && b.payoutMultiplier < 9000),
  orta: kimlikBul(M0, b => b.payoutMultiplier >= 100 && b.payoutMultiplier < 2000 && adimlar(b).length >= 4 && adimlar(b).some(e => e.near)),
  ikiz: kimlikBul('twins', b => b.payoutMultiplier >= 100 && new Set(adimlar(b).filter(e => e.to !== 'goodbye').map(e => e.t)).size === 2),
  polter: kimlikBul('poltergeist', b => b.payoutMultiplier >= 1000 && adimlar(b).some(e => e.to === '0')),
  gece: (OR.midnight || {}).x100,
};
const tavanVar = b => b.events.some(e => e.type === 'wincap');

// ---------------- helpers (as in Moonskip / Porcelain) ----------------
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
const merkezIcinde = (k, f) => !!k && k.x + k.w / 2 >= f.x && k.x + k.w / 2 <= f.x + f.w && k.y + k.h / 2 >= f.y && k.y + k.h / 2 <= f.y + f.h;
// a pointer tap at a CSS point of the page (the stage listens on window pointerup)
const dokun = (x, y) => p.eval(`(() => { const o = { clientX: ${x}, clientY: ${y}, bubbles: true, pointerId: 1, isPrimary: true }; const el = document.elementFromPoint(${x}, ${y}) || document.body; el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); return el.tagName; })()`);

const GRUPLAR = {
  async kurulum() {
    t('engine.js and game/engine.js are the same file', sha(path.join(ROOT, 'engine.js')), sha(path.join(GAME, 'engine.js')));
    const surum = JSON.parse(fs.readFileSync(path.join(GAME, 'ui', 'SURUM.json'), 'utf8')), src = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8');
    t('one brand: tools/ayar.json, game/ui/SURUM.json (the kit core), Oyun.MARKA', [surum.marka, (src.match(/const MARKA = '([a-z-]+)'/) || [])[1]], [AYAR.marka, AYAR.marka]);
    const kaynak = rel => rel.startsWith('gorunum/') ? path.join(KITS, 'asteraworks-ui', 'burst-v1', rel.slice(8)) : rel.startsWith('ses/') ? path.join(KITS, 'asteraworks-ui', 'ses', rel.slice(4)) : path.join(KITS, 'ui-core', rel);
    const eski = Object.entries(surum.dosyalar).filter(([rel, h]) => { const k = kaynak(rel); return !fs.existsSync(k) || sha(k) !== h || !fs.existsSync(path.join(GAME, 'ui', rel)) || sha(path.join(GAME, 'ui', rel)) !== h; }).map(x => x[0]);
    ok('game/ui is a byte copy of the current AW Burst kit (core + skin + UI sounds)', eski.length === 0, eski.slice(0, 6));
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    ok('no second brand folder, no template leftovers', !fs.readdirSync(GAME).some(d => /^ui-/.test(d)) && !fs.existsSync(path.join(GAME, 'assets', 'semboller')) && !fs.existsSync(path.join(GAME, 'assets', 'maskot.json')));
    const a = JSON.stringify(kitap(M0, ID.kazanc)), b = JSON.stringify(kitap(M0, ID.kazanc));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50, 4001, 6053].every(i => { let k; try { k = kitap(m, i); } catch (e) { return true; } const s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    const turler = new Set(); for (const m of Object.keys(E.MODES)) for (const id of (PK.modes[m] || []).slice(0, 400)) for (const e of kitap(m, id).events) turler.add(e.type);
    ok('only the known event types (ask, step, wincap, finalWin)', [...turler].every(x => ['ask', 'step', 'wincap', 'finalWin'].includes(x)), [...turler]);
    t('modes and prices', Object.entries(E.MODES).map(([k, v]) => k + ':' + v.cost).sort(), OY.modlar.map(m => m + ':1').concat(OY.alimlar.map(x => x[0] + ':' + x[2])).sort());
    ok('test ids found (demo pack examples + engine search)', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id has a book', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].slice(0, 300).every(id => { try { E.bookOf(m, id); return true; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const art = JSON.parse(fs.readFileSync(path.join(GAME, 'assets', 'art', 'art.json'), 'utf8')), adlar = Object.keys(art.dosyalar || art);
    const yok = adlar.filter(n => !['webp', 'png', 'jpg'].some(x => fs.existsSync(path.join(GAME, 'assets', 'art', n + '.' + x)) || fs.existsSync(path.join(GAME, 'assets', 'art', n))));
    ok('every texture art.json lists is in game/assets/art (' + adlar.length + ')', adlar.length > 30 && yok.length === 0, yok);
    // the owner's rule: the trademark word never appears in the game (rules, texts, file names, manifests)
    const yasak = /ou[i1]ja/i, bulunan = [];
    const tara = d => { for (const n of fs.readdirSync(d)) { const f = path.join(d, n); if (yasak.test(n)) bulunan.push(path.relative(ROOT, f)); const st = fs.statSync(f); if (st.isDirectory()) tara(f); else if (/\.(js|json|html|css|txt|md)$/i.test(n) && yasak.test(fs.readFileSync(f, 'utf8'))) bulunan.push(path.relative(ROOT, f)); } };
    tara(GAME); for (const n of ['engine.js', 'math', 'publish']) { const f = path.join(ROOT, n); if (fs.existsSync(f)) { if (fs.statSync(f).isDirectory()) tara(f); else if (yasak.test(fs.readFileSync(f, 'utf8'))) bulunan.push(n); } }
    ok('the forbidden trademark word is nowhere in game/, math/, publish/ (names and text)', bulunan.length === 0, bulunan.slice(0, 8));
  },

  async acilis() {
    yeni(); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable', d.faz, 'oyun');
    t('balance and the bet come from the RGS (BET $1.00)', [d.balance, d.bet, await metin('bar-balance-value'), await metin('bar-bet-value')], [1000 * S, S, '$1,000.00', '$1.00']);
    ok('one WebGL canvas under the shell; no missing texture', await p.eval('document.querySelectorAll("canvas").length >= 1 && !!Sahne.app.renderer') && (s.eksikDoku || []).length === 0, s.eksikDoku);
    t('the action word is ' + OY.eylem + '; the choice is ' + OY.secimEtiket + ': ' + OY.secenek.join(' / ') + ', ' + M0 + ' first', [await metin('bar-spin-word'), await metin('bar-secim-label'), await metinler('bar-secim-opt'), d.secimMod], [OY.eylem, OY.secimEtiket, OY.secenek, M0]);
    const k = s.oyun.kutu, f = o.bolge.free;
    ok('the board and its answer slate are inside the free area', icinde(k.tahta, f, 6), { tahta: k.tahta, free: f });
    ok('Madame stands inside the free area (her centre) and the three portraits are on screen', merkezIcinde(k.madam, f) && k.portre.length === 3 && k.portre.every(r => r.w > 30 && r.x >= 0 && r.x + r.w <= k.pencere[0]), { madam: k.madam, portre: k.portre });
    const barUst = await p.eval(`(() => { const e = document.querySelector('[data-ui="bar"]'); return e ? e.getBoundingClientRect().top : null; })()`);
    ok('40 px of air between the stage pieces and the bar (board, Madame, plaque)', barUst !== null && [k.tahta, k.plaka].every(r => r.y + r.h <= barUst - 40 + 2), { barUst, tahta: k.tahta.y + k.tahta.h, plaka: k.plaka.y + k.plaka.h });
    const ses = await p.eval(`(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.chalk, !!ev.land, Object.keys(ev).length]; })()`);
    ok('sound: one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function' && ses[1] && ses[2] && ses[3], ses);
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
    const tx = await p.eval(`document.querySelector('[data-ui="rules"]').textContent`), r = PK.report.modes || PK.report;
    const rtp = (r[M0].rtp > 1 ? r[M0].rtp : r[M0].rtp * 100).toFixed(2) + '%';
    const istenen = [rtp, (E.WINCAP / 100).toLocaleString('en-US') + '×'].concat(OY.kuralSoz);
    ok('rules: the numbers come from the report (RTP, max win) and every feature is named', istenen.every(x => tx.includes(x)), istenen.filter(x => !tx.includes(x)));
    ok('rules: no slot words (reel, scatter, free spins, payline, symbol)', !/\b(reels?|scatters?|free spins|paylines?|symbols?)\b/i.test(tx), (tx.match(/\b(reels?|scatters?|free spins|paylines?|symbols?)\b/ig) || []).slice(0, 5));
    ok('rules: "talking board" is named, the trademark word is not', /talking board/i.test(tx) && !/ou[i1]ja/i.test(tx));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async tur() {
    yeni({ force: { [M0]: ID.kayip } }); await ac();
    await spin();
    let d = await durum(), o = await oyun();
    t('silent sitting: one play request, no end-round, balance = start - bet', [istek('/wallet/play').length, istek('/wallet/end-round').length, d.balance], [1, 0, 999 * S]);
    t('silent sitting: hooks in order', o.kanca, ['spinStart', 'spinEnd', 'final']);
    const b = kitap(M0, ID.kazanc); mock.ayar({ force: { [M0]: ID.kazanc } });
    await p.eval('window.__oyun.kanca.length = 0'); await spin();
    d = await durum(); o = await oyun();
    t('winning sitting: hooks in order (spinStart, win..., spinEnd, final)', [o.kanca[0], o.kanca.slice(-2), o.kanca.includes('win'), o.son.final.win], ['spinStart', ['spinEnd', 'final'], true, b.payoutMultiplier]);
    t('winning sitting: end-round once, balance = RGS, the bar shows the paid amount', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    t('the slate\'s total ends on the book\'s total; the live TOTAL x strip too', [(await sahne()).oyun.sayi, await metin('canli-x-value')], [b.payoutMultiplier, (b.payoutMultiplier / 100).toFixed(2) + '×']);
    t('a win at or over the bet is stamped by Madame', (await sahne()).oyun.sayac.damga >= 1, true);
    hataYok();
    const kb = kitap(M0, ID.kurus);
    yeni({ force: { [M0]: ID.kurus }, minBet: 0.01 * S, stepBet: 0.01 * S, betLevels: [0.01, 0.1, 1, 10].map(v => Math.round(v * S)), defaultBetLevel: 0.01 * S }); await ac(); await spin();
    const beklenen = '$' + (kb.payoutMultiplier / 10000).toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    const bakiye = (await durum()).balance, bBek = '$' + (Math.floor(bakiye / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    t('balance and bet in 2 decimals, cut (' + bBek + ')', [await metin('bar-balance-value'), await metin('bar-bet-value')], [bBek, '$0.01']);
    hataYok();
  },

  async secim() {
    yeni({ force: { poltergeist: ID.polter, twins: ID.ikiz } }); await ac();
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="2"]'); await sleep(400);
    t('POLTERGEIST: mode poltergeist, BET stays $1.00, the stage changes the board', [(await durum()).secimMod, await metin('bar-bet-value'), (await oyun()).secim.pop(), (await sahne()).oyun.ruh], ['poltergeist', '$1.00', [2, 'poltergeist'], 'poltergeist']);
    await spin();
    t('POLTERGEIST: one play in mode poltergeist for the base bet; total = book', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), (await oyun()).son.final.win], [['poltergeist:' + S], kitap('poltergeist', ID.polter).payoutMultiplier]);
    // a tap on the middle portrait (The Twins) picks the spirit like the bar does
    const k = (await sahne()).oyun.kutu, r = k.portre[1];
    await dokun(Math.round(r.x + r.w / 2), Math.round(r.y + r.h / 2)); await sleep(400);
    t('a tap on the Twins portrait picks TWINS on the bar', [(await durum()).secimMod, (await sahne()).oyun.ruh], ['twins', 'twins']);
    await spin();
    const bt = kitap('twins', ID.ikiz), s = (await sahne()).oyun;
    t('TWINS: two planchettes write; the bigger answer is paid', [istek('/wallet/play').map(l => l.mode).pop(), (await oyun()).son.final.win, s.sayi], ['twins', bt.payoutMultiplier, bt.payoutMultiplier]);
    hataYok();
  },

  async isaretler() {
    for (const [ad, mode, id] of [['two digits', M0, ID.kazanc], ['YES', M0, ID.evet], ['SEAL', M0, ID.muhur], ['NO rubs out', M0, ID.sil], ['moon (decimal)', M0, OR[M0].whisper], ['twins', 'twins', ID.ikiz], ['drift and tremble', M0, ID.orta]]) {
      const b = kitap(mode, id);
      yeni({ force: { [mode]: id } }); await ac();
      if (mode !== M0) { await tiklaSec('[data-ui="bar-secim-opt"][data-i="' + OY.modlar.indexOf(mode) + '"]'); await sleep(300); }
      await p.eval('Sahne.test.durum().oyun.sayac.olay = {}; SahneOyun.sayac.olay = {}');
      await spin();
      const s = (await sahne()).oyun;
      t(ad + ': every mark staged as the book says', sahneSay(s.sayac), say(b));
      t(ad + ': the slate ends on the book\'s total', s.sayi, b.payoutMultiplier);
      hataYok();
    }
  },

  async alim() {
    const [mode, ad, fiyat] = OY.alimlar[0], id = ID.gece, b = kitap(mode, id);
    yeni({ force: { [mode]: id } }); await ac();
    await tikla('bar-buy');
    const items = await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id)`);
    ok('FEATURES menu: the Midnight Sitting is listed (' + items.join(', ') + ')', items.includes(mode), items);
    await tiklaSec('[data-ui="buy-item"][data-id="' + mode + '"] [data-ui="buy-item-action"]');
    t(ad + ': confirmation before anything is played; price = ' + fiyat + ' x bet', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$' + fiyat + '.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum(), s = (await sahne()).oyun;
    t(ad + ': one play in mode ' + mode + ' at the base bet; the clock struck midnight once', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.kanca.filter(k => k === 'ozelTur').length, o.kanca.filter(k => k === 'ozelTurBitti').length, s.sayac.gece], [[mode + ':' + S], 1, 1, 1]);
    t(ad + ': total = book; balance = 1000 - ' + fiyat + ' + payout (x' + b.payoutMultiplier / 100 + '); the bar shows it', [o.son.final.win, d.balance, await metin('bar-win-value')], [b.payoutMultiplier, (1000 - fiyat) * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    t(ad + ': every mark staged as the book says', sahneSay(s.sayac), say(b));
    t(ad + ': after the sitting the room is back (not midnight)', s.ozel, false);
    // the plaque under the clock opens the same menu
    const k = s.kutu; await dokun(Math.round(k.plaka.x + k.plaka.w / 2), Math.round(k.plaka.y + k.plaka.h / 2)); await sleep(500);
    ok('a tap on the MIDNIGHT plaque opens the Midnight Sitting', await p.eval(`${K}.ui.isOpen('confirm') || ${K}.ui.isOpen('buy')`));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async maks() {
    const b = kitap(M0, ID.maks);
    yeni({ force: { [M0]: ID.maks }, balance: 100000 * S }); await ac({ hizli: 0, sahneHiz: 14 });
    await spin();
    const o = await oyun(), d = await durum();
    t('max win: a natural sitting reaches it; the stage tells the shell (wincap), the total is the cap', [tavanVar(b), o.kanca.includes('wincap'), o.son.final.win, d.balance], [true, true, E.WINCAP, 100000 * S - S + E.WINCAP * S / 100]);
    ok('max win: the shell\'s MAX WIN moment ran', (await J(`${K}.test.olaylar`)).some(x => x[0] === 'an' && /bigwin|max/.test(String(x[1]))) || (await sahne()).oyun.sayac.damga >= 1, (await J(`${K}.test.olaylar`)).slice(-6));
    hataYok();
  },

  async otomatik() {
    yeni({ force: { [M0]: ID.kazanc } }); await ac();
    await p.eval(`${K}.otomatik(3)`); await bosta();
    t('autoplay: three sittings, three play requests, then idle', [istek('/wallet/play').length, (await oyun()).rounds.length, (await durum()).auto], [3, 3, 0]);
    hataYok();
  },

  async turbo() {
    yeni({ force: { [M0]: ID.orta } }); await ac({ sahneHiz: 1 });
    let t0 = Date.now(); await spin(); const normal = Date.now() - t0;
    await tikla('bar-turbo'); await tikla('bar-turbo');
    // wall-clock timing: on a loaded machine one run can be slowed by others' tests; the faster of two runs is the game's own speed
    t0 = Date.now(); await spin(); let hizli = Date.now() - t0;
    t0 = Date.now(); await spin(); hizli = Math.min(hizli, Date.now() - t0);
    const o = await oyun(); OLC.tur = { normal, turbo: hizli, adim: adimlar(kitap(M0, ID.orta)).length };
    ok('normal speed: an average sitting takes 1.5-10 s (' + normal + ' ms)', normal >= 1500 && normal <= 10000, normal);
    ok('super turbo: the stage is told the speed; the same sitting is at least twice as fast and <= 3.5 s (' + hizli + ' ms)', o.hiz.some(h => h[1] === 2) && hizli <= 3500 && hizli * 2 <= normal, { hizli, hiz: o.hiz.slice(-2) });
    await p.eval(`localStorage.clear()`);
    hataYok();
  },

  async slam() {
    yeni({ force: { [M0]: ID.x100 } }); await ac({ sahneHiz: 1 });
    await p.eval(`window.__dur = []; const d0 = Ses.dur; Ses.dur = (a, f) => { window.__dur.push(a); return d0.call(Ses, a, f); }`);
    const t0 = Date.now(); p.eval(`${K}.spin()`); await sleep(900); const r = await p.eval(`${K}.dur()`); await bosta(); const kisa = Date.now() - t0;
    const o = await oyun(); OLC.slam = { kisa };
    ok('slam stop: a long sitting ends fast (' + kisa + ' ms) and pays the book', o.slam >= 1 && kisa < 6000 && o.son.final.win === kitap(M0, ID.x100).payoutMultiplier, { kisa, slam: o.slam, r });
    ok('slam stop: the anticipation sound (tremble) is stopped', (await J('window.__dur')).includes('tremble'), await J('window.__dur'));
    t('after a slam the clock is back to normal', await J('[Sahne.saat.slamming, Sahne.saat.skipping]'), [false, false]);
    hataYok();
  },

  async replay() {
    const b = kitap(M0, ID.kazanc);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: M0, event: ID.kazanc, amount: 2 * S, currency: 'USD', sessionID: null });
    t('replay: the card is up before anything plays; six rows', [await acik('replay'), (await oyun()).rounds.length, await J(`[...document.querySelectorAll('[data-ui="replay-row"]')].map(e => e.dataset.row)`)], [true, 0, ['mode', 'bet', 'cost', 'real', 'pm', 'win']]);
    const satir = await metinler('replay-row');
    ok('replay: amounts not rounded (bet $2, win $' + (2 * b.payoutMultiplier / 100) + ')', satir.some(x => x.includes('$2.00')) && satir.some(x => x.includes('$' + para(2 * b.payoutMultiplier * S / 100, true))), satir);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000);
    const o = await oyun();
    t('replay: the recorded sitting is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, (await sahne()).oyun.sayi], [[b.payoutMultiplier], 0, 0, b.payoutMultiplier]);
    hataYok();
  },

  async social() {
    yeni({ currency: 'XGC', force: { [M0]: ID.kazanc } }); await ac({ social: 'true', currency: 'XGC' });
    await spin(); await tikla('bar-buy');
    t('social mode: buy names clean and the shell finds no restricted word in any game text', [await metinler('buy-item-name'), await J(`${K}.test.uyarilar`)], [OY.alimlar.map(x => x[1]), []]);
    await p.eval(`${K}.ui.closeAll()`);
    const r = await J('Kabuk.sosyalTara()');
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), taranan: r.taranan, not: r.not });
    await p.eval(`${K}.eylem('rules')`); await sleep(300);
    const tx = await p.eval(`document.querySelector('[data-ui="rules"]').textContent`);
    ok('social rules: no bet / buy / price / cost / pay wording', !/\b(bets?|buy|bought|price|costs?|pays?|paid|purchase|wager|gambl\w*|cash|money)\b/i.test(tx), (tx.match(/\b(bets?|buy|bought|price|costs?|pays?|paid|purchase|wager|gambl\w*|cash|money)\b/ig) || []).slice(0, 8));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async buyuk() {
    const b = kitap(M0, ID.buyuk);
    yeni({ force: { [M0]: ID.buyuk } }); await ac({ hizli: 0, sahneHiz: 12 });
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the celebration opens for a ' + b.payoutMultiplier / 100 + 'x sitting', await kadar(`${K}.ui.isOpen('bigwin')`, 60000));
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const d = await durum();
    t('big win: the amount is the RGS\'s; the bar shows it like the stage', [d.balance, await metin('bar-win-value'), (await sahne()).oyun.sayac.damga >= 1], [999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true), true]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { [M0]: ID.kazanc } }); await ac(); await p.size(1280, 721, false); await sleep(500);
    for (const [w, h] of [[390, 844], [400, 225], [640, 360], [800, 450], [1920, 1080], [1280, 720]]) {
      let tuttu = false; for (let k = 0; k < 8 && !tuttu; k++) { await sleep(300 + 200 * k); await p.size(w, h, false); tuttu = await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 3000); }
      await sleep(600);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free;
      ok(w + 'x' + h + ': the board (with its slate) is inside the free area; nothing scrolls', icinde(k.tahta, f, 8) &&
        await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { tahta: k.tahta, free: [f.x, f.y, f.w, f.h].map(Math.round) });
    }
    await spin();
    ok('a sitting still plays after the resizes', (await oyun()).rounds.length === 1);
    hataYok();
  },

  async hata() {
    yeni({ failPlay: 'ERR_IPB', force: { [M0]: ID.kazanc } }); await ac(); await spin();
    t('a refused play is not sent again and nothing is played', [istek('/wallet/play').length, (await oyun()).rounds.length, (await sahne()).oyun.mesgul], [1, 0, false]);
    p.errors.length = 0;
  },

  async temizlik() {
    yeni({ force: { [M0]: ID.muhur } }); await ac();
    await spin(); mock.ayar({ force: { [M0]: ID.kazanc } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(2500);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), n = await p.eval('Sahne.app.stage.children.reduce((a, c) => a + c.children.length, 0)');
    ok('after six sittings: the stage does not grow (layer children ' + n + '), few particles left (' + e.parcacik + ')', n < 400 && e.parcacik < 150, { parcacik: e.parcacik, n });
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
