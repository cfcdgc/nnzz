#!/usr/bin/env node
/* Behaviour checks of Teeter Snacks on the mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port P+2] [--yavas]
   Groups: kurulum acilis giris kurallar tur secim olaylar alim maks otomatik turbo slam replay social buyuk boyut rgs hata temizlik
   Rounds are never searched by spinning: ids come from the demo pack's examples (game/demo-pack.js, OYUN_PAKET.ornekler) or the
   engine finds an id with the wanted shape (math/OLAYLAR.md); the mock RGS is told to deal it.
   Output: qa/checks/checks.json (+ ozet.txt, sunulan.json); exit 1 when a check failed. One headless browser (kits/tools/cdp.js).
   Helpers adapted from Moonskip/Porcelain (4 Dec 2026); the groups written for Teeter Snacks. */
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
const OY = { eylem: 'VEND', secimEtiket: 'COINS', secenek: ['1', '3', '5'], varsayilan: 'soda1', alim: ['shake', 'Shake The Machine', 60],
  olaylar: ['insert', 'key', 'stuck', 'drop', 'kick', 'dump', 'ticket', 'nightShift', 'shake', 'wincap', 'finalWin'], oyunSes: 'drop_thunk',
  kuralSoz: ['Gold Row', 'Candy', 'Soda', 'Chips', 'NIGHT SHIFT', 'Shake The Machine', 'GOLDEN TICKET', 'DUMP', 'KICK'] };
const M0 = OY.varsayilan, ORM = OR[M0] || {};
const n = (b, t) => b.events.filter(e => e.type === t).length;
const ID = {
  kayip: ORM.kayip, kazanc: ORM.kazanc, tekme: ORM.tekme, dump: ORM.bosalma, bilet: ORM.bilet, gece: ORM.geceVardiyasi, maks: ORM.maks,
  kurus: kimlikBul(M0, b => b.payoutMultiplier > 0 && b.payoutMultiplier % 100 !== 0 && b.payoutMultiplier < 300 && !n(b, 'kick')),
  orta: kimlikBul(M0, b => n(b, 'drop') === 1 && !n(b, 'dump')),
  soda5: (OR.soda5 || {}).kazanc, candy1: (OR.candy1 || {}).kazanc, bes: (OR.chips5 || {}).tekme, gold3: (OR.goldrow3 || {}).kazanc, shake: (OR.shake || {}).bosalma, shakeGece: (OR.shake || {}).geceVardiyasi,
};
const xSira = b => { const out = []; let x = 0; for (const e of b.events) if (typeof e.x === 'number' && e.x !== x) { out.push(e.x); x = e.x; } return out; };
// what the stage must count for a book (SahneOyun.sayac)
const beklenen = b => { const sh = n(b, 'shake') > 0; return { damga: n(b, 'drop') + n(b, 'dump') + n(b, 'kick') + n(b, 'ticket'), tekme: sh ? 2 : n(b, 'kick'), itme: sh ? 1 : 0, gece: n(b, 'nightShift'), bilet: n(b, 'ticket') }; };
const sahneSay = c => ({ damga: c.damga, tekme: c.tekme, itme: c.itme, gece: c.gece, bilet: c.bilet });
const sifirSayac = () => p.eval('(() => { const c = SahneOyun.sayac; for (const k of ["damga", "tekme", "itme", "gece", "bilet"]) c[k] = 0; })()');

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
const ICINDE_MAK = (k, f) => !!k && k.x + k.w / 2 >= f.x && k.x + k.w / 2 <= f.x + f.w && k.y >= f.y - 2 && k.y + k.h <= f.y + f.h + 2;
// the gap between the machine's foot and the pill's painted top (CSS px): K2 condition 5 asks for exactly 40
// the gap between the machine's foot and the pill's painted top (.hap-zemin, CSS px); band = the skin's empty band above the
// pill (40 px on desktop, smaller on phone rows and pop-outs). K2 condition 5 asks for exactly 40 on desktop.
const BOSLUK = `(() => { const bar = document.querySelector('[data-ui="bar"]'), z = bar.querySelector('.hap-zemin'), top = (z || bar).getBoundingClientRect().top, bt = bar.getBoundingClientRect().top;
  const k = SahneOyun.kutu(), host = document.querySelector('[data-ui="root"]').getBoundingClientRect(); return { pill: Math.round(top - host.top), band: Math.round(top - bt), mak: Math.round(k.y + k.h), kiz: k.kiz ? Math.round(k.kiz.y + k.kiz.h) : null, gap: Math.round(top - host.top - (k.y + k.h)) }; })()`;

const GRUPLAR = {
  async kurulum() {
    t('engine.js and game/engine.js are the same file', sha(path.join(ROOT, 'engine.js')), sha(path.join(GAME, 'engine.js')));
    const surum = JSON.parse(fs.readFileSync(path.join(GAME, 'ui', 'SURUM.json'), 'utf8')), src = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8');
    t('one brand: tools/ayar.json, game/ui/SURUM.json (the kit core), Oyun.MARKA', [surum.marka, (src.match(/const MARKA = '([a-z-]+)'/) || [])[1]], [AYAR.marka, AYAR.marka]);
    const eski = Object.entries(surum.dosyalar).filter(([rel, h]) => !fs.existsSync(path.join(GAME, 'ui', rel)) || sha(path.join(GAME, 'ui', rel)) !== h).map(x => x[0]);
    ok('game/ui is unchanged since kit-kur (' + Object.keys(surum.dosyalar).length + ' files, core ' + surum.cekirdek + ', skin ' + surum.gorunum + ' ' + surum.gorunumSurum + ')', eski.length === 0, eski.slice(0, 6));
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    const a = JSON.stringify(kitap(M0, ID.kazanc)), b = JSON.stringify(kitap(M0, ID.kazanc));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = kitap(m, E.katmanlar(m)[0].taban + i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    const turler = new Set(); for (const m of Object.keys(E.MODES)) for (const L of E.katmanlar(m)) for (let i = 1; i <= 60; i++) for (const e of kitap(m, L.taban + i).events) turler.add(e.type);
    ok('every event type of the engine is known to the stage (math/OLAYLAR.md)', [...turler].every(x => OY.olaylar.includes(x)), [...turler]);
    t('modes and prices (12 shelf modes at 1/3/5 coins + shake 60)', Object.entries(E.MODES).map(([k, v]) => k + ':' + v.cost).sort(),
      ['goldrow', 'candy', 'soda', 'chips'].flatMap(s => [1, 3, 5].map(n => s + n + ':' + n)).concat(['shake:60']).sort());
    ok('test ids found (demo pack examples + engine search)', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => { try { E.katmanOf(m, id); return true; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const sahneSrc = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8');
    const dok = (sahneSrc.match(/const DOKULAR = \[([\s\S]*?)\]/) || [])[1] || '', adlar = (dok.match(/'([a-z0-9_\-\/.]+)'/g) || []).map(x => x.slice(1, -1));
    const yok = adlar.filter(n => !['webp', 'png', 'jpg'].some(x => fs.existsSync(path.join(GAME, 'assets', 'art', n + '.' + x))));
    ok('every texture the stage lists is in game/assets/art (' + adlar.length + ')', adlar.length > 8 && yok.length === 0, yok);
    ok('shake: always pays something, never the price back for sure (min ' + Math.min(...[1, 2, 3, 4, 5].map(i => kitap('shake', i).payoutMultiplier)) / 100 + 'x)', [1, 2, 3, 4, 5].every(i => kitap('shake', i).payoutMultiplier > 0));
  },

  async acilis() {
    yeni({ force: { [M0]: ID.kazanc } }); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable', d.faz, 'oyun');
    t('balance and the bet come from the RGS (BET $1.00)', [d.balance, d.bet, await metin('bar-balance-value'), await metin('bar-bet-value')], [1000 * S, S, '$1,000.00', '$1.00']);
    ok('one WebGL canvas under the shell', await p.eval('document.querySelectorAll("canvas").length >= 1 && !!Sahne.app.renderer'));
    t('the action word is ' + OY.eylem + '; the choice is ' + OY.secimEtiket + ': ' + OY.secenek.join(' / ') + ', ' + M0 + ' first', [await metin('bar-spin-word'), await metin('bar-secim-label'), await metinler('bar-secim-opt-label'), d.secimMod], [OY.eylem, OY.secimEtiket, OY.secenek, M0]);
    const k = s.oyun.kutu, f = o.bolge.free;
    ok('the machine is inside the free area (centre in, foot above the bar)', ICINDE_MAK(k, f), { mak: k && [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round) });
    const g = await J(BOSLUK); OLC.bosluk1280 = g;
    ok('40 px between the machine\'s foot and the pill (K2 condition 5): ' + g.gap + ' px; the girl\'s feet are not lower', Math.abs(g.gap - 40) <= 2 && (g.kiz === null || g.kiz <= g.mak + 2), g);
    p.eval(`${K}.spin()`).catch(() => {});
    await kadar('(() => { const k = SahneOyun.kutu(); return !!(k && k.sayi && k.sayi.gorunur && k.sayi.h > 0); })()', 20000);
    const sy = await J('SahneOyun.kutu().sayi'); await bosta();
    ok('the live number is inside the free area and readable (>= 28 px high at 1280x720)', !!sy && sy.h >= 28 && icinde(sy, f, 4), sy);
    const ses = await p.eval(`(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev[${JSON.stringify(OY.oyunSes)}], Object.keys(ev).length]; })()`);
    ok('sound: one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function' && ses[1] && ses[2], ses);
    t('shell told the stage its speed and layout', [o.hiz.length > 0, !!o.bolge, o.basla], [true, true, true]);
    t('no warnings from the shell (brand mix, restricted words)', await J(`${K}.test.uyarilar`), []);
    hataYok();
  },

  async giris() {
    yeni(); await ac({ giris: 1 }, { bekle: `window.__hazir || window.__hata || (window.Kabuk && Kabuk.son && Kabuk.son.ui.isOpen('intro'))` });
    ok('welcome screen opens (oyun.giris)', await kadar(`${K}.ui.isOpen('intro')`, 15000));
    const kart = await J(`[...document.querySelectorAll('[data-ui="intro"] [data-ui="intro-cards"] > *, [data-ui="intro"] .ui-intro-card')].length`);
    const tx = await p.eval(`(() => { const r = document.querySelector('[data-ui="intro"]'), n = r.querySelector('[data-ui="intro-card-num"]'); return (r.textContent + ' ' + (n ? (n.dataset.sayi || n.getAttribute('aria-label') || '') : '')).replace(/\\s+/g, ' '); })()`);
    ok('welcome: the special round and the max win are on it', /Shake The Machine/i.test(tx) && /NIGHT SHIFT/i.test(tx) && /5,000/.test(tx), tx.slice(0, 300));
    OLC.giris = { kart };
    await p.eval(`${K}.ui.closeAll()`);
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
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ' img)', tabs.length >= 2 && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 6));
    const tx = await p.eval(`document.querySelector('[data-ui="rules"]').textContent`), r = PK.report.modes;
    const istenen = [String(r[M0].rtp), (E.WINCAP / 100).toLocaleString('en-US') + '×'].concat(OY.kuralSoz);
    ok('rules: the numbers come from the report (RTP, max win) and every feature is named', istenen.every(x => tx.includes(x)), istenen.filter(x => !tx.includes(x)));
    ok('rules: no slot words (reel, scatter, free spins, payline, wild, bonus buy, mystery, lives)', !/\b(reels?|scatters?|free spins?|paylines?|wilds?|bonus buy|mystery|lives)\b/i.test(tx), (tx.match(/\b(reels?|scatters?|free spins?|paylines?|wilds?|bonus buy|mystery|lives)\b/ig) || []).slice(0, 5));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async tur() {
    yeni({ force: { [M0]: ID.kayip } }); await ac();
    await spin();
    let d = await durum(), o = await oyun();
    t('losing round: one play request, no end-round, balance = start - bet', [istek('/wallet/play').length, istek('/wallet/end-round').length, d.balance], [1, 0, 999 * S]);
    t('losing round: hooks in order', o.kanca, ['spinStart', 'spinEnd', 'final']);
    const b = kitap(M0, ID.kazanc); mock.ayar({ force: { [M0]: ID.kazanc } });
    await p.eval('window.__oyun.kanca.length = 0'); await spin();
    d = await durum(); o = await oyun();
    const w = o.kanca.filter(k => k === 'win').length;
    t('winning round: hooks in order (spinStart, a win per change of the total, spinEnd, final)', [o.kanca[0], o.kanca.slice(-2), w, o.son.final.win], ['spinStart', ['spinEnd', 'final'], xSira(b).length, b.payoutMultiplier]);
    t('winning round: end-round once, balance = RGS, the bar shows the paid amount', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    t('the stage number ends on the book\'s total', (await sahne()).oyun.sayi, b.payoutMultiplier);
    hataYok();
    const kb = kitap(M0, ID.kurus);
    yeni({ force: { [M0]: ID.kurus }, minBet: 0.01 * S, stepBet: 0.01 * S, betLevels: [0.01, 0.1, 1, 10].map(v => Math.round(v * S)), defaultBetLevel: 0.01 * S }); await ac(); await spin();
    const bek = '$' + (kb.payoutMultiplier / 10000).toFixed(4).replace(/0+$/, '');
    t('sub-cent win shown with every decimal the RGS pays (' + bek + ')', await metin('bar-win-value'), bek);
    const bakiye = (await durum()).balance, bBek = '$' + (Math.floor(bakiye / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    t('balance and bet in 2 decimals, cut (' + bBek + ')', [await metin('bar-balance-value'), await metin('bar-bet-value')], [bBek, '$0.01']);
    hataYok();
  },

  async secim() {
    const b5 = kitap('soda5', ID.soda5), bc = kitap('candy1', ID.candy1);
    yeni({ force: { soda5: ID.soda5, candy1: ID.candy1 } }); await ac();
    // [31] 3/5 COINS raise the price per round: the first switch from 1 asks with the kit's card (new price), Cancel keeps 1 coin
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="2"]'); await sleep(300);
    t('[31] 5 COINS from 1: the confirmation card with the new price per round; nothing switched yet', [await acik('confirm'), await metin('confirm-price'), (await durum()).secimMod, istek('/wallet/play').length], [true, '$5.00', 'soda1', 0]);
    await tikla('confirm-cancel'); await sleep(250);
    t('[31] Cancel: still 1 coin (soda1)', [await acik('confirm'), (await durum()).secimMod], [false, 'soda1']);
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="1"]'); await sleep(300);
    t('[31] 3 COINS from 1 asks too ($3.00)', [await acik('confirm'), await metin('confirm-price')], [true, '$3.00']);
    await tikla('confirm-ok'); await sleep(300);
    t('[31] Confirm: 3 coins on (soda3)', [await acik('confirm'), (await durum()).secimMod], [false, 'soda3']);
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="2"]'); await sleep(300);
    t('5 COINS: mode soda5, no second question while coins stay on; BET stays $1.00 (the coins are the price of the pull, not a bet multiplier); the stage is told', [await acik('confirm'), (await durum()).secimMod, (await oyun()).secim.pop()], [false, 'soda5', [2, 'soda5']]);
    const fiyat5 = await metin('bar-bet-value');
    await spin();
    t('5 COINS: one play in mode soda5; total = book (' + b5.payoutMultiplier / 100 + 'x)', [istek('/wallet/play').map(l => l.mode), (await oyun()).son.final.win], [['soda5'], b5.payoutMultiplier]);
    OLC.bet5 = fiyat5;
    // the shelf is picked on the machine (a colour card); the shell's COINS keep their count
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="0"]'); await sleep(200);
    ok('[31] back on 1 coin: no card', !await acik('confirm'));
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="2"]'); await sleep(300);
    ok('[31] 5 COINS again after 1: it asks again', await acik('confirm'));
    await tikla('confirm-cancel'); await sleep(250);
    await p.eval(`SahneOyun.rafSec('candy')`); await sleep(400);
    t('shelf card Candy: the stage shows the Candy shelf, the pill keeps 1 coin, the mode is candy1', [(await sahne()).oyun.raf, (await durum()).secimMod, (await oyun()).raf.pop()], ['candy', 'candy1', 'candy']);
    await spin();
    t('Candy 1 coin: one play in mode candy1; total = book', [istek('/wallet/play').map(l => l.mode).pop(), (await oyun()).son.final.win], ['candy1', bc.payoutMultiplier]);
    const kilit = await p.eval(`(async () => { const r0 = SahneOyun.durum.raf; ${K}.spin(); await new Promise(r => setTimeout(r, 150)); SahneOyun.rafSec('chips'); const r1 = SahneOyun.durum.raf; return [r0, r1]; })()`);
    await bosta();
    t('a shelf card does nothing while a round runs', kilit[0] === kilit[1], true);
    hataYok();
  },

  async olaylar() {
    for (const [ad, mode, id] of [['kazanc', M0, ID.kazanc], ['tekme', M0, ID.tekme], ['dump', M0, ID.dump], ['bilet', M0, ID.bilet], ['bes', 'soda5', ID.soda5], ['chips5', 'chips5', ID.bes]]) {
      const b = kitap(mode, id);
      yeni({ force: { [mode]: id } }); await ac();
      if (mode !== M0) { const i = ['1', '3', '5'].indexOf(mode.slice(-1)); await p.eval(`SahneOyun.rafSec(${JSON.stringify(mode.slice(0, -1))})`); await sleep(200); await tiklaSec('[data-ui="bar-secim-opt"][data-i="' + i + '"]'); await sleep(300); if (await acik('confirm')) { await tikla('confirm-ok'); await sleep(300); } }
      await p.eval(`window.__x = []; Sahne.every(() => { const v = SahneOyun.sayi ? SahneOyun.sayi.deger : null; if (v !== null && v !== window.__x[window.__x.length - 1]) window.__x.push(v); }, { ambient: false })`);
      await sifirSayac();
      await spin();
      const s = (await sahne()).oyun, x = await J('window.__x');
      t(ad + ' (' + mode + ' ' + id + '): every event staged as the book says (stamps, kicks, night shift, tickets)', sahneSay(s.sayac), beklenen(b));
      t(ad + ': played in mode ' + mode, istek('/wallet/play').map(l => l.mode), [mode]);
      const xs = xSira(b), seen = x.filter((v, i) => i === 0 || v !== x[i - 1]);
      ok(ad + ': the number visits the book\'s totals in order (' + xs.map(v => v / 100).join(' > ') + ')', xs.every(v => seen.includes(v)) && xs.every((v, i) => i === 0 || seen.lastIndexOf(v) >= seen.indexOf(xs[i - 1])), { book: xs, shown: seen.slice(0, 30) });
      t(ad + ': the stage ends on the book\'s total', s.sayi, b.payoutMultiplier);
      if (ad === 'kazanc') OLC.dususler = { sallanma: s.sayac.sallanma, dusus: s.sayac.dusus };
      hataYok();
    }
  },

  async alim() {
    const [mode, ad, fiyat] = OY.alim, id = ID.shake, b = kitap(mode, id);
    yeni({ force: { [mode]: id } }); await ac();
    await tikla('bar-buy');
    const items = await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id)`);
    ok('FEATURES menu lists Shake The Machine (' + items.join(', ') + ')', items.includes(mode), items);
    await tiklaSec('[data-ui="buy-item"][data-id="' + mode + '"] [data-ui="buy-item-action"]');
    t(ad + ': confirmation before anything is played; price = ' + fiyat + ' x bet', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$' + fiyat + '.00', 0]);
    await sifirSayac();
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum(), s = (await sahne()).oyun;
    t(ad + ': one play in mode ' + mode + ' at the base bet; the special round opened and closed once', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.kanca.filter(k => k === 'ozelTur').length, o.kanca.filter(k => k === 'ozelTurBitti').length], [[mode + ':' + S], 1, 1]);
    t(ad + ': total = book; balance = 1000 - ' + fiyat + ' + payout (x' + b.payoutMultiplier / 100 + '); the bar shows it', [o.son.final.win, d.balance, await metin('bar-win-value')], [b.payoutMultiplier, (1000 - fiyat) * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    t(ad + ': kick, shoulder, kick; every drop stamped as the book says', sahneSay(s.sayac), beklenen(b));
    hataYok();
    // the SHAKE flyer on the stage opens the same confirmation (Kabuk.son.ozellik)
    yeni({ force: { [mode]: ID.shakeGece } }); await ac();
    await p.eval(`${K}.ozellik('shake')`);
    t('the SHAKE flyer path: the same confirmation, nothing played yet', [await acik('confirm'), istek('/wallet/play').length], [true, 0]);
    await sifirSayac(); await tikla('confirm-ok'); await sleep(200); await bosta();
    const b2 = kitap(mode, ID.shakeGece), s2 = (await sahne()).oyun;
    t('shake with the NIGHT SHIFT box: staged once; total = book (x' + b2.payoutMultiplier / 100 + ')', [s2.sayac.gece, (await oyun()).son.final.win], [1, b2.payoutMultiplier]);
    hataYok();
  },

  async maks() {
    yeni({ force: { [M0]: ID.maks }, balance: 100000 * S }); await ac({ hizli: 0, sahneHiz: 14 });
    await sifirSayac(); await spin();
    const o = await oyun(), d = await durum(), s = (await sahne()).oyun;
    t('max win: a natural round (the NIGHT SHIFT box) reaches it; the stage tells the shell (wincap); the total is the cap', [o.kanca.includes('wincap'), s.sayac.gece, o.son.final.win, d.balance], [true, 1, E.WINCAP, 100000 * S - S + E.WINCAP * S / 100]);
    ok('max win: the shell\'s MAX WIN moment ran', (await J(`${K}.test.olaylar`)).some(x => x[0] === 'an' && /big|maks|max/.test(x[1])), (await J(`${K}.test.olaylar`)).slice(-8));
    hataYok();
  },

  async otomatik() {
    yeni({ force: { [M0]: ID.kazanc } }); await ac();
    await p.eval(`${K}.otomatik(3)`); await bosta();
    t('autoplay: three rounds, three play requests, then idle', [istek('/wallet/play').length, (await oyun()).rounds.length, (await durum()).auto], [3, 3, 0]);
    hataYok();
  },

  async turbo() {
    yeni({ force: { [M0]: ID.orta } }); await ac({ sahneHiz: 1 });
    let t0 = Date.now(); await spin(); const normal = Date.now() - t0;
    await tikla('bar-turbo'); await tikla('bar-turbo');
    t0 = Date.now(); await spin(); const hizli = Date.now() - t0;
    const o = await oyun(); OLC.tur = { normal, turbo: hizli, mode: M0, id: ID.orta };
    ok('normal speed: an ordinary pull takes 2-12 s (' + normal + ' ms)', normal >= 2000 && normal <= 12000, normal);
    ok('super turbo: the stage is told the speed; the same round is at least twice as fast (' + hizli + ' ms)', o.hiz.some(h => h[1] === 2) && hizli * 2 <= normal, { hizli, hiz: o.hiz.slice(-2) });
    await p.eval(`localStorage.clear()`);
    hataYok();
  },

  async slam() {
    yeni({ force: { [M0]: ID.dump } }); await ac({ sahneHiz: 1 });
    const t0 = Date.now(); p.eval(`${K}.spin()`); await sleep(900); const r = await p.eval(`${K}.dur()`); await bosta(); const kisa = Date.now() - t0;
    const o = await oyun(); OLC.slam = { kisa };
    ok('slam stop: a long round ends fast (' + kisa + ' ms) and pays the book', o.slam === 1 && kisa < 7000 && o.son.final.win === kitap(M0, ID.dump).payoutMultiplier, { kisa, slam: o.slam, r });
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
    t('replay: the recorded round is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, (await sahne()).oyun.sayi], [[b.payoutMultiplier], 0, 0, b.payoutMultiplier]);
    hataYok();
  },

  async social() {
    yeni({ currency: 'XGC', force: { [M0]: ID.kazanc } }); await ac({ social: 'true', currency: 'XGC' });
    await spin(); await tikla('bar-buy');
    t('social mode: the buy name is clean and the shell finds no restricted word in any game text', [await metinler('buy-item-name'), await J(`${K}.test.uyarilar`)], [[OY.alim[1]], []]);
    await p.eval(`${K}.ui.closeAll()`);
    const r = await J('Kabuk.sosyalTara()');
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), taranan: r.taranan, not: r.not });
    await p.eval(`${K}.eylem('rules')`); await kadar(`${K}.ui.isOpen('rules')`, 5000);
    const tx = await p.eval(`document.querySelector('[data-ui="rules"]').textContent`);
    ok('social rules: no buy / bet / cost / purchase words', !/\b(buy|bet|bets|cost|purchase|wager)\b/i.test(tx), (tx.match(/.{20}\b(buy|bet|bets|cost|purchase|wager)\b.{20}/ig) || []).slice(0, 5));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async buyuk() {
    const b = kitap(M0, ID.dump);
    yeni({ force: { [M0]: ID.dump } }); await ac({ hizli: 0, sahneHiz: 12 });
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the celebration opens for a ' + b.payoutMultiplier / 100 + 'x round (a dump)', await kadar(`${K}.ui.isOpen('bigwin')`, 60000));
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const d = await durum();
    t('big win: the amount is the RGS\'s; the bar shows it like the stage', [d.balance, await metin('bar-win-value')], [999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { [M0]: ID.kazanc } }); await ac(); await p.size(1280, 721, false); await sleep(500);
    OLC.boyut = {};
    for (const [w, h] of [[390, 844], [400, 225], [640, 360], [800, 450], [1920, 1080], [1280, 720]]) {
      let tuttu = false; for (let k = 0; k < 8 && !tuttu; k++) { await sleep(300 + 200 * k); await p.size(w, h, false); tuttu = await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 3000); }
      await sleep(600);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free, g = await J(BOSLUK); OLC.boyut[w + 'x' + h] = g;
      ok(w + 'x' + h + ': the machine is inside the free area; nothing scrolls', ICINDE_MAK(k, f) && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { mak: k && [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round) });
      const masa = w === 1280 && h === 720;   // the skin's band scales with the window (36 px at 800x450, 60 at 1920x1080): 40 is the 1280x720 value
      ok(w + 'x' + h + ': the machine stands on the empty band above the pill: gap ' + g.gap + ' px = band ' + g.band + (masa ? ' = 40 (1280x720)' : ''), Math.abs(g.gap - g.band) <= 3 && (!masa || Math.abs(g.gap - 40) <= 3) && (g.kiz === null || g.kiz <= g.mak + 3), g);
    }
    await spin();
    ok('a round still plays after the resizes', (await oyun()).rounds.length === 1);
    hataYok();
  },

  // Engine self-review (studio.engine.io/docs-content/prompt.md) items checked on the mock RGS: #242 #187 #222 #228 #104 #240 #274
  async rgs() {
    yeni({ betLevels: [1, 1.5, 2].map(v => v * S), minBet: S, maxBet: 2 * S, stepBet: 0.5 * S, defaultBetLevel: 1.5 * S }); await ac();
    const b0 = await metin('bar-bet-value');
    await tikla('bar-bet-plus'); await sleep(150); await tikla('bar-bet-plus'); await sleep(150); const b1 = await metin('bar-bet-value');
    await tikla('bar-bet-minus'); await sleep(150); await tikla('bar-bet-minus'); await sleep(150); await tikla('bar-bet-minus'); await sleep(150); const b2 = await metin('bar-bet-value');
    t('#242 bet levels from authenticate: opens on the default, stops at both ends', [b0, b1, b2], ['$1.50', '$2.00', '$1.00']);
    hataYok();
    // #187: a winning round whose end-round never reached the RGS; the page is reloaded with the same session
    const sess = 'r187-' + process.pid, b = kitap(M0, ID.kazanc);
    yeni({ betLevels: [1, 2, 5].map(v => v * S), defaultBetLevel: S, holdEndRound: true, force: { [M0]: ID.kazanc } }); await ac({ sessionID: sess });
    await tikla('bar-bet-plus'); await sleep(200); await spin();
    mock.ayar({ holdEndRound: false }); p.errors.length = 0;
    await ac({ sessionID: sess }); await bosta();
    const d = await durum();
    t('#187 an open round is resumed with its own bet ($2.00), closed once, paid', [await metin('bar-bet-value'), d.bet, istek('/wallet/end-round').filter(l => l.sessionID === sess).length >= 1, d.balance], ['$2.00', 2 * S, true, 998 * S + 2 * b.payoutMultiplier * S / 100]);
    p.errors.length = 0;
    // #222: balance below the bet: no play request leaves the page, the player is told
    yeni({ balance: 0.5 * S }); await ac();
    await p.eval(`${K}.spin()`); await sleep(600); await p.eval(`window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }))`); await sleep(600);
    const uy = await p.eval(`document.body.innerText.match(/balance|insufficient|low/i) ? true : false`);
    t('#222 balance too low: no play request; a message is shown', [istek('/wallet/play').length, uy], [0, true]);
    hataYok();
    // #228: Space places a round; #104: one press on autoplay does not start it
    yeni({ force: { [M0]: ID.kayip } }); await ac();
    await p.eval(`window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }))`); await sleep(300); await bosta();
    t('#228 Space bar plays one round', istek('/wallet/play').length, 1);
    await tikla('bar-auto'); await sleep(800);
    t('#104 one press on AUTO opens a choice, plays nothing', istek('/wallet/play').length, 1);
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
    // #240: an unknown language falls back to English
    yeni(); await ac({ lang: 'zz' });
    const tx = await p.eval(`document.body.innerText`);
    t('#240 lang=zz: English, no keys or placeholders', [await metin('bar-spin-word'), /\{[a-z]+\}|undefined|NaN|\b[a-z]+\.[a-z]+\.[a-z]+\b/.test(tx)], [OY.eylem, false]);
    hataYok();
    // #274: an rgs_url that is not an RGS: an error, not a game
    yeni(); let err = null;
    try { await ac({ rgs_url: 'example.com' }, { bekle: `window.__hata || (window.Kabuk && Kabuk.son && Kabuk.son.durum().fatal) || /connection problem|cannot reach|not valid/i.test(document.body.innerText)` }); } catch (e) { err = String(e.message || e); }
    await sleep(1500);
    const st = await p.eval(`(() => { const t = document.body.innerText, m = t.match(/[^\\n]*(connect|error|unable|could not|reach|not valid)[^\\n]*/i); return { hazir: !!window.__hazir && !!(window.Kabuk && Kabuk.son && Kabuk.son.durum().faz === 'oyun'), fatal: !!(window.Kabuk && Kabuk.son && Kabuk.son.durum().fatal), metin: m ? m[0].slice(0, 160) : t.slice(0, 120) }; })()`);
    ok('#274 rgs_url=example.com: an error is shown, the game does not start', !st.hazir && (st.fatal || /connect|error|unable|could not|reopen|reach|not valid/i.test(st.metin)), { err, st });
    p.errors.length = 0;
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
    yeni({ force: { [M0]: ID.dump } }); await ac();
    await spin(); mock.ayar({ force: { [M0]: ID.kazanc } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(2500);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), n = await p.eval('Sahne.app.stage.children.reduce((a, c) => a + c.children.length, 0)');
    const tepsi = await p.eval('SahneOyun.k.tepsi ? SahneOyun.k.tepsi.children.length : -1');
    ok('after six rounds: the stage does not grow (layer children ' + n + ', tray ' + tepsi + '), few particles left (' + e.parcacik + ')', n < 600 && e.parcacik < 150 && tepsi <= 16, { parcacik: e.parcacik, n, tepsi });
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
