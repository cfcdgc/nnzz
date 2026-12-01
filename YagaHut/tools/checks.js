#!/usr/bin/env node
/* Behaviour checks of the game on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8682] [--yavas]
   Groups: kurulum acilis tur bonus skip slam turbo otomatik alim ante replay social buyuk maks boyut mystery ride gizli hata temizlik
   Bonelegs: ids come from math/ornek-turlar.json (found by the engine in the published books) or from kimlikBul.
   Rounds are never searched by spinning: the engine finds an id with the wanted shape, the mock RGS is told to deal it.
   Output: qa/checks/checks.json (+ ozet.txt); exit code 1 when a check failed. tools/package-release.py refuses to build
   without a full green run that is newer than the game's files. One headless browser (kits/tools/cdp.js).            */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawnSync } = require('child_process');
const { ROOT, GAME, QA, KITS, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, katmanlar, sleep, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 2), HIZ = A.yavas ? 1 : 6, S = 1000000;
const E = require(path.join(ROOT, 'engine.js'));
const sonuc = {}; let G = '', kalan = 0;
const ok = (ad, pass, not) => { const k = G + ': ' + ad; sonuc[k] = { pass: !!pass, note: not === undefined ? '' : (typeof not === 'string' ? not : JSON.stringify(not)).slice(0, 400) }; if (!pass) kalan++; console.log((pass ? 'ok   ' : 'FAIL ') + k + (pass ? '' : '  ' + sonuc[k].note)); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const t = (ad, got, exp) => ok(ad, eq(got, exp), eq(got, exp) ? got : { got, expected: exp });
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
let mock, p, sid = 0;

// ---------- page helpers ----------
const K = 'Kabuk.son';
async function ac(q, o) {
  const params = Object.assign((o && o.ham) ? {} : { sessionID: 's' + (++sid) + '-' + process.pid, rgs_url: '127.0.0.1:' + PORT, lang: 'en' }, { hizli: 1, giris: 0, mute: 1, sahneHiz: HIZ }, q);
  for (const k of Object.keys(params)) if (params[k] === null || params[k] === undefined) delete params[k];
  p.errors.length = 0;
  await p.goto('http://127.0.0.1:' + PORT + '/index.html?' + Object.entries(params).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'));
  if (!await p.until((o && o.bekle) || 'window.__hazir || window.__hata', 30000)) throw new Error('page not ready: ' + JSON.stringify(await p.eval('({ h: window.__hazir, e: window.__hata })')) + ' ' + p.errors.join(' | '));
  const h = await p.eval('window.__hata || null'); if (h) throw new Error('page error: ' + h);
  // cards wait for the player: this keeps pressing "continue" unless a check holds it (window.__tut)
  await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = ${K}, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
}
const J = async expr => JSON.parse(await p.eval(`JSON.stringify(${expr})`));
const durum = () => J(`${K}.durum()`);
const oyun = () => J('window.__oyun');
const sahne = () => J('Sahne.test.durum()');
const bosta = ms => p.eval(`${K}.test.bosta(${ms || 60000}).then(() => true, e => String(e))`);
const olaylar = async ad => (await J(`${K}.test.olaylar`)).filter(o => !ad || o[0] === ad);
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
// ids with a wanted shape (deterministic engine; never a random spin loop)
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const havansiz = b => !b.events.some(e => e.type === 'mortar' || e.type === 'stomp');
const OR = JSON.parse(fs.readFileSync(path.join(ROOT, 'math', 'ornek-turlar.json'), 'utf8')).modes, or = (m, k, i) => (OR[m] && OR[m][k] && OR[m][k][i || 0] ? OR[m][k][i || 0].id : null);
const ID = {
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0 && havansiz(b)),
  kazanc: kimlikBul('base', b => sade(b) && havansiz(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000, 20000),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5),                    // bet 0.10 pays a sub-cent amount
  buyuk: or('base', 'win20x'),                                                               // 20x without a bonus
  bonus: kimlikBul('base', b => b.id > E.STEP && b.id < 2 * E.STEP && b.payoutMultiplier < 2000 && !b.events.some(e => e.type === 'addSpins')),
  bonusBuyuk: kimlikBul('base', b => !sade(b) && b.payoutMultiplier >= 5000 && b.payoutMultiplier < E.WINCAP && b.events.filter(e => e.type === 'fsSpin').length >= 6, 3000),
  uzun: or('base', 'retrigger_turn'),
  maks: or('turn', 'maxWin_turn'),
  carpan: or('base', 'mortarPlusStomp'),                                                     // mortar + STOMP: lanterns, embers, a multiplied win
  fizzle: or('base', 'mortarLanternNoWin'),                                                  // a lantern burns, nothing to multiply
  mysTurn: or('mystery', 'mystery_turn'), mysRider: or('mystery', 'mystery_rider'), mysNone2: or('mystery', 'mystery_none_2bonus'), mysNone0: or('mystery', 'mystery_none_0bonus'),
  ride: or('ride', 'ride_5mortars'), rider: or('base', 'trigger_rider'),
};
// the board after the spin's mortars: every cell a mortar passed shows an ember Wild
function yanmis(b) { const rv = b.events.filter(e => e.type === 'reveal').pop(), t = rv.board.map(c => c.slice()); let gec = false;
  for (const e of b.events) { if (e === rv) gec = true; if (gec && e.type === 'mortar') for (const [c, r] of e.cells) t[c][r] = 'We'; } return t; }
const kitap = (mode, id) => E.playRound(mode, id);
// BONUS symbols on the round's first board
const sSay = b => b.events.find(e => e.type === 'reveal').board.flat().filter(x => x === 'S').length;

// the game info (rules page) measured section by section, as the player sees it: title, blocks, loaded pictures, Symbol Wins
// symbols / rows / amounts, features and mode rows (Engine Support 1 Dec 2026, Underdog: "The win table is missing in Social Mode")
const KURAL_OLC = `[...document.querySelectorAll('[data-ui="rules-section"]')].map(s => { const q = n => [...s.querySelectorAll('[data-ui="' + n + '"]')], h = s.querySelector('[data-ui="rules-h"]'), r = s.getBoundingClientRect();
  return { sec: s.dataset.sec, ad: h ? h.textContent.replace(/\\s+/g, ' ').trim() : '', gorunur: r.width > 0 && r.height > 0, blok: [...s.children].filter(e => e !== h && !e.hasAttribute('data-ui-deco')).length,
    resim: [...s.querySelectorAll('img')].filter(i => !i.closest('[data-ui-deco]') && i.complete && i.naturalWidth > 0).length, sembol: q('rules-pay-item').length, satir: q('rules-pay-row').length,
    tutar: q('rules-pay-amt').map(e => +e.textContent.replace(/[^0-9.]/g, '')), ozellik: q('rules-feature').length, mod: q('rules-mode-name').length }; })`;
async function kuralOlc() {
  await p.eval(`${K}.eylem('rules')`); await kadar(`${K}.ui.isOpen('rules')`, 5000);
  await p.eval(`document.querySelectorAll('[data-ui="rules"] img').forEach(i => { i.loading = 'eager'; })`);
  for (const s of await J(`[...document.querySelectorAll('[data-ui="rules-tab"]')].map(b => b.dataset.sec)`)) { await p.eval(`${K}.eylem('rulesTab', { sec: ${JSON.stringify(s)} })`); await sleep(120); }
  await kadar(`[...document.querySelectorAll('[data-ui="rules"] img')].every(i => i.complete)`, 10000);
  const r = await J(KURAL_OLC); await p.eval(`${K}.ui.closeAll()`); await sleep(60); return r;
}

const GRUPLAR = {
  // ---- no browser: files, copies, rules ----
  async kurulum() {
    t('engine.js and game/engine.js are the same file', sha(path.join(ROOT, 'engine.js')), sha(path.join(GAME, 'engine.js')));
    const surum = JSON.parse(fs.readFileSync(path.join(GAME, 'ui', 'SURUM.json'), 'utf8')), src = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8');
    t('one brand everywhere: tools/ayar.json, game/ui/SURUM.json, Oyun.MARKA', [surum.marka, (src.match(/const MARKA = '([a-z]+)'/) || [])[1]], [AYAR.marka, AYAR.marka]);
    const skin = { aw: 'asteraworks-ui', buns: 'bunsgame-ui' }[surum.marka];
    const eski = Object.entries(surum.dosyalar).filter(([rel, h]) => { const kaynak = rel.startsWith('gorunum/') ? path.join(KITS, skin, 'v3', rel.slice(8)) : rel.startsWith('ses/') ? path.join(KITS, skin, 'ses', rel.slice(4)) : path.join(KITS, 'ui-core', rel); return !fs.existsSync(kaynak) || sha(kaynak) !== h || !fs.existsSync(path.join(GAME, 'ui', rel)) || sha(path.join(GAME, 'ui', rel)) !== h; }).map(x => x[0]);
    ok('game/ui is a byte copy of the current kit (else: node tools/kit-kur.js)', eski.length === 0, eski.slice(0, 6));
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    const ikiz = fs.readdirSync(GAME).filter(d => /^ui(-[a-z0-9]+)?$/.test(d) && fs.existsSync(path.join(GAME, d, 'gorunum', 'ses'))).map(d => d + '/gorunum/ses');
    const gs = (() => { const g = {}; new Function('Arayuz', 'document', 'URL', fs.readFileSync(path.join(GAME, 'ui', 'gorunum', 'skin.js'), 'utf8'))({ gorunum: d => Object.assign(g, d) }, { currentScript: { src: 'file:///g/ui/gorunum/skin.js' }, createElement: () => ({}) }, URL); return g; })();
    const sesYok = Object.values(gs.sesler || {}).flat().filter(f => !fs.existsSync(path.join(GAME, 'ui', 'gorunum', f)));
    ok('UI sounds in one place: game/ui/ses only (no gorunum/ses copy), every file the skin names is there', ikiz.length === 0 && sesYok.length === 0, { ikiz, sesYok: sesYok.slice(0, 4) });
    const a = JSON.stringify(E.playRound('base', ID.bonus)), b = JSON.stringify(E.playRound('base', ID.bonus));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = E.playRound(m, i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    ok('test ids found by the engine', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => id >= 1 && E.stratumOf(m, id) < E.strataFor(m).length)));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const defs = fs.readdirSync(path.join(GAME, 'anim', 'semboller')).filter(f => f.endsWith('.json')).map(f => path.join(GAME, 'anim', 'semboller', f));
    const kd = spawnSync(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-denetim.js')].concat(defs, ['maskot', 'maskot-bonus', 'maskot-atli'].map(f => path.join(GAME, 'anim', f + '.json'))), { encoding: 'utf8' });
    ok('clip audit: no violation in the symbol and mascot clips (kits/sahne/kanit/klip-denetim.js)', kd.status === 0, (kd.stdout || '').split('\n').filter(l => /VIOLATIONS|^\s+- .*(win|land):/.test(l)).slice(0, 4).join(' | ') || 'PASS');
    t('every engine symbol has a definition', E.REG.concat(['W', 'We', 'S', 'X']).filter(s => !defs.some(f => path.basename(f) === s + '.json')), []);
    const sa = require('./ses-adlari.js').kontrol();
    ok('sound names: every clip sfx name, every handler sound and every engine event is in the manifests (tools/ses-adlari.js)', sa.eksik.length === 0, sa.eksik.length ? sa.eksik.slice(0, 6) : sa.kullanilan.length + ' names');
  },

  async acilis() {
    yeni(); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable, the brand of game/ui is loaded', [d.faz, await p.eval('Arayuz.gorunum.son'), await p.eval('window.__UI')], ['oyun', AYAR.marka, 'ui/']);
    t('balance and bet come from the RGS', [d.balance, d.bet, await metin('bar-balance-value'), await metin('bar-bet-value')], [1000 * S, S, '$1,000.00', '$1.00']);
    ok('one WebGL canvas under the shell; no missing texture', await p.eval('document.querySelectorAll("canvas.sahne-tuval").length === 1 && !!Sahne.app.renderer') && s.eksikDoku.length === 0, s.eksikDoku);
    const k = s.oyun.kutu, f = o.bolge.free;
    ok('the composition (board + mascot) lies inside the free area the shell reports', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1, { kutu: k, free: f });
    ok('the board is large: it takes at least 30 % of the window', (k.w * k.h) / (1280 * 720) >= 0.3, ((k.w * k.h) / (1280 * 720) * 100).toFixed(1) + ' %');
    t('a full board of symbol actors', await p.eval('SahneOyun.tahta.tahta().flat().filter(Boolean).length'), 25);
    ok('the board lives inside the hut puppet (between its floor and its frame)', await p.eval('(() => { const k = SahneOyun.maskot, fig = k.view.children[0], t = SahneOyun.tahta.view; let n = t; while (n && n.parent !== fig) n = n.parent; return !!n && fig.getChildIndex(n) < fig.getChildIndex(k.parca("frame")); })()'));
    await sleep(400);
    const yasam = await p.eval('(() => { let n = 0; for (let c = 0; c < 5; c++) for (let r = 0; r < 5; r++) { const a = SahneOyun.tahta.aktor(c, r); if (a && a.klip === "idle") n++; } return [n, Sahne.Kukla.uyanikSayisi(), SahneOyun.maskot.durum, SahneOyun.fenerler.filter(f => f.durum === "idle").length]; })()');
    ok('idle life: every symbol loops its idle clip, the hut is in its idle state, six lanterns idle', yasam[0] === 25 && yasam[1] >= 25 && yasam[2] === 'idle' && yasam[3] === 6, yasam);
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.reel_stop, Object.keys(ev).length]; })()');
    ok('sound: one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function' && ses[1] && ses[2], ses);
    t('shell told the stage its speed and layout', [o.hiz.length > 0, !!o.bolge, o.basla], [true, true, true]);
    t('no warnings from the shell (brand mix, restricted words)', await J(`${K}.test.uyarilar`), []);
    hataYok();
  },

  async tur() {
    yeni({ force: { base: ID.kayip } }); await ac();
    await spin();
    let d = await durum(), o = await oyun();
    t('losing spin: one play request, no end-round, balance = start - bet', [istek('/wallet/play').length, istek('/wallet/end-round').length, d.balance], [1, 0, 999 * S]);
    t('losing spin: hooks in order', o.kanca, ['spinStart', 'spinEnd', 'final']);
    const b = kitap('base', ID.kazanc); mock.ayar({ force: { base: ID.kazanc } });
    await p.eval('window.__oyun.kanca.length = 0'); await spin();
    d = await durum(); o = await oyun();
    t('winning spin: hooks in order, the round total reaches the shell', [o.kanca, o.son.win.total, o.son.final.win], [['spinStart', 'win', 'spinEnd', 'final'], b.payoutMultiplier, b.payoutMultiplier]);
    t('winning spin: end-round sent once, balance = RGS, the bar shows the paid amount', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    t('the board shows the book\'s board', await p.eval('SahneOyun.tahta.tahta()'), b.events[0].board);
    const m = kitap('base', ID.carpan); mock.ayar({ force: { base: ID.carpan } }); await spin();
    const so = await J('Sahne.test.durum().oyun'), sonF = m.events.filter(e => e.lanterns).pop(), w = m.events.find(e => e.type === 'win');
    t('mortar + STOMP: the board shows the burned embers, the lanterns the book\'s values, the dormer the sum, the sill the multiplied win',
      [await p.eval('SahneOyun.tahta.tahta()'), so.fener, so.pencere, so.esik.replace(/[^0-9.]/g, ''), so.sayac.ucus > 0, so.sayac.ates > 0],
      [yanmis(m), sonF.lanterns, 'x' + sonF.total, (w.spinWin / 100).toFixed(2), true, true]);
    const fz = kitap('base', ID.fizzle); mock.ayar({ force: { base: ID.fizzle } }); await p.eval('window.__oyun.kanca.length = 0'); await spin();
    t('"x N - no win": a lantern burns, no win event, nothing is paid', [(await oyun()).kanca, (await J('Sahne.test.durum().oyun')).fener.some(Boolean), fz.payoutMultiplier], [['spinStart', 'spinEnd', 'final'], true, 0]);
    hataYok();
    // sub-cent payout in full: bet 0.10, a multiplier ending in 5 hundredths
    const kb = kitap('base', ID.kurus);
    yeni({ force: { base: ID.kurus }, defaultBetLevel: 0.1 * S }); await ac(); await spin();
    const beklenen = '$' + (kb.payoutMultiplier / 1000).toFixed(3);
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    // the balance is NOT (ui-core 0.2.6, Engine Support 30 Nov 2026 replaces the 26 Nov rule): balance and bet in the currency's
    // own decimals, cut toward zero: 1000 - 0.10 + a sub-cent win reads 2 decimals and never more than the RGS balance
    const kes = v => '$' + (Math.floor(v / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const bakiye = (await durum()).balance, bBek = kes(bakiye);
    t('sub-cent balance shown in 2 decimals, cut (' + bBek + ', RGS ' + bakiye / S + ')', [await metin('bar-balance-value'), await metin('bar-bet-value'), bakiye, bakiye % 10000 !== 0], [bBek, '$0.10', 1000 * S - 0.1 * S + kb.payoutMultiplier * 0.1 * S / 100, true]);
    // and on the cards: the buy confirmation shows the price and the balance after it the same way (2 decimals, cut)
    await p.eval(`${K}.eylem('buyAsk', { id: 'turn' })`); await kadar(`${K}.ui.isOpen('confirm')`, 5000);
    const sonra = kes(bakiye - 100 * 0.1 * S);
    t('buy confirmation card: price and balance after in 2 decimals, cut (balance after ' + sonra + ')', [await metin('confirm-price'), await metin('confirm-after')], ['$10.00', sonra]);
    await p.eval(`${K}.eylem('confirmCancel')`); await sleep(150);
    hataYok();
  },

  // the rules page with every section scrolled to: each picture loads (kit template check, 26 Nov; the pay-table pictures
  // are built in code as SYM + id, so they ship through tools/ayar.json "pakete")
  async kurallar() {
    yeni(); await ac();
    await p.eval(`${K}.eylem('rules')`);
    ok('rules: the page opens from the shell', await kadar(`${K}.ui.isOpen('rules')`, 5000));
    const tabs = await J(`[...document.querySelectorAll('[data-ui="rules-tab"]')].map(b => b.dataset.sec)`);
    for (const sec of tabs) { await p.eval(`${K}.eylem('rulesTab', { sec: ${JSON.stringify(sec)} })`); await sleep(120); }
    await p.eval(`document.querySelectorAll('[data-ui="rules"] img').forEach(i => { i.loading = 'eager'; })`);
    await kadar(`[...document.querySelectorAll('[data-ui="rules"] img')].every(i => i.complete)`, 10000);
    const im = await J(`[...document.querySelectorAll('[data-ui="rules"] img')].map(i => [(i.getAttribute('src') || '').slice(0, 80), i.complete && i.naturalWidth > 0])`);
    const bg = await J(`[...document.querySelectorAll('[data-ui="rules"] *')].map(e => getComputedStyle(e).backgroundImage).filter(b => b && b !== 'none' && b.includes('url(')).length`);
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ' img, ' + bg + ' background pictures)', tabs.length >= 2 && im.length > 0 && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 6));
    const tablo = await metinler('rules-pay-amt');
    ok('rules: the pay table shows amounts for the bet (' + tablo.length + ' cells)', tablo.length > 0 && tablo.every(v => /\d/.test(v)), tablo.slice(0, 6));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async bonus() {
    const b = kitap('base', ID.bonus), fs_ = b.events.filter(e => e.type === 'fsSpin').length, son = b.events.find(e => e.type === 'fsEnd');
    yeni({ force: { base: ID.bonus } }); await ac();
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('bonus trigger: the shell\'s bonus card opens and waits for the player', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 20000), await durum().then(d => d.bekleyen));
    t('bonus card: name and spins from the game', [await metin('bonusintro-name'), await metin('bonusintro-spins-value')], ['Turn, Hut, Turn', '8']);
    t('the hut has turned its back before the card (front face hidden, back face shown)', await J('[Sahne.test.durum().oyun.yuz, SahneOyun.yuzler.on.view.visible, SahneOyun.yuzler.arka.view.visible]'), ['arka', false, true]);
    const once = await sahne();
    await p.eval('window.__tut = false');
    ok('bonus runs in the bonus look (stage flag set after the transition)', await kadar('SahneOyun.durum.bonus === "turn"', 15000));
    ok('bar is in bonus mode during the free spins', await kadar(`document.querySelector('[data-ui="root"]').classList.contains('is-bonus')`, 5000));
    await bosta();
    const o = await oyun(), d = await durum(), s = await sahne();
    t('hooks: bonusStart, one fsSpin per free spin, bonusEnd, final', [o.kanca.filter(k => k === 'bonusStart').length, o.kanca.filter(k => k === 'fsSpin').length, o.kanca.filter(k => k === 'bonusEnd').length, o.kanca[o.kanca.length - 1]], [1, fs_, 1, 'final']);
    t('bonus total card got the bonus win; the round total is the book\'s', [o.son.bonusEnd.win, o.son.bonusEnd.skipped, o.son.final.win], [son.win, false, b.payoutMultiplier]);
    t('two turns of the hut (in and out); the stage is back in the base look, front face', [s.oyun.sayac.gecis, s.oyun.bonus, d.bonus, s.oyun.yuz], [2, null, null, 'on']);
    t('balance after the bonus = RGS', d.balance, 999 * S + b.payoutMultiplier * S / 100);
    hataYok();
    // a retrigger reaches the shell
    const u = kitap('base', ID.uzun); mock.ayar({ force: { base: ID.uzun } }); await p.eval('window.__oyun.kanca.length = 0'); await spin();
    const o2 = await oyun();
    t('retrigger: the shell is told the added spins', [o2.kanca.includes('retrigger'), o2.son.retrigger.added], [true, u.events.find(e => e.type === 'addSpins' && e.add > 0).add]);
    hataYok();
  },

  async skip() {
    const b = kitap('base', ID.bonusBuyuk), son = b.events.find(e => e.type === 'fsEnd'), sonTahta = b.events.filter(e => e.type === 'reveal').pop().board;
    yeni({ force: { base: ID.bonusBuyuk } }); await ac({ sahneHiz: 1 });
    p.eval(`${K}.spin()`);
    await kadar(`${K}.test.R && ${K}.test.R.fsSpins >= 2`, 40000);
    await p.eval('window.__tut = true');
    const t0 = Date.now(), r = await p.eval(`${K}.gec()`); await kadar(`${K}.durum().bekleyen === 'bonustotal'`, 6000); const ms = Date.now() - t0;
    const o = await oyun();
    ok('skip: the rest of the bonus is NOT played (a real-speed bonus would take far longer)', r === true && o.skip === 1 && ms < 3000 && o.kanca.filter(k => k === 'fsSpin').length < b.events.filter(e => e.type === 'fsSpin').length, { r, ms, fsSpin: o.kanca.filter(k => k === 'fsSpin').length });
    t('skip: the total card shows the FULL bonus win', [o.son.bonusEnd.skipped, o.son.bonusEnd.win, await metin('bonustotal-amount')], [true, son.win, '$' + para(son.win * S / 100, true)]);
    t('skip: the board shows the bonus\'s last board', await p.eval('SahneOyun.tahta.tahta()'), sonTahta);
    await p.eval('window.__tut = false'); await bosta();
    t('skip: the payout is not reduced', (await durum()).balance, 999 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async slam() {
    yeni({ force: { base: ID.kayip } }); await ac({ sahneHiz: 1 });
    let t0 = Date.now(); await spin(); const tam = Date.now() - t0;
    t0 = Date.now(); p.eval(`${K}.spin()`); await sleep(250); const r = await p.eval(`${K}.dur()`); await bosta(); const kisa = Date.now() - t0;
    const o = await oyun();
    ok('slam stop: the spin ends at once (the stage is told once)', o.slam === 1 && kisa < tam - 300, { tam, kisa, slam: o.slam, r });
    t('after a slam the clock is back to normal', await J('[Sahne.saat.slamming, Sahne.saat.skipping]'), [false, false]);
    hataYok();
  },

  async turbo() {
    yeni({ force: { base: ID.kayip } }); await ac({ sahneHiz: 1 });
    let t0 = Date.now(); await spin(); const normal = Date.now() - t0;
    await tikla('bar-turbo'); await tikla('bar-turbo');
    t0 = Date.now(); await spin(); const hizli = Date.now() - t0;
    const o = await oyun();
    ok('turbo: the stage is told the speed and the spin is shorter', o.hiz.some(h => h[1] === 2) && hizli < normal - 200, { normal, hizli, hiz: o.hiz.slice(-2) });
    await p.eval(`localStorage.clear()`);
    hataYok();
  },

  async otomatik() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    await p.eval(`${K}.otomatik(3)`); await bosta();
    t('autoplay: three spins, three play requests, then idle', [istek('/wallet/play').length, (await oyun()).rounds.length, (await durum()).auto], [3, 3, 0]);
    hataYok();
  },

  async alim() {
    const b = kitap('turn', 7);
    yeni({ force: { turn: b.id } }); await ac();
    await tikla('bar-buy');
    t('feature menu: the game\'s cards with prices = bet x cost', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')], [true, ['ante:toggle', 'ride:toggle', 'turn:buy', 'scorch:buy', 'mystery:toggle'], ['$3.00', '$100.00', '$100.00', '$300.00', '$300.00']]);
    ok('the hidden bonus is not in the menu', !(await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id)`)).includes('rider'));
    await tiklaSec('[data-ui="buy-item"][data-id="turn"] [data-ui="buy-item-action"]');
    t('confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$100.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('bought bonus: one play in mode "turn" at the base bet, played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart')], [['turn:' + S], ['turn'], true]);
    t('bought bonus: balance = 1000 - 100 + payout', d.balance, 900 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async ante() {
    yeni({ force: { ante: or('ante', 'zeroWin'), base: ID.kayip } }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="ante"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150);
    t('Ante switched on: it stays on and nothing is played yet', [(await durum()).feature, istek('/wallet/play').length], ['ante', 0]);
    await p.eval(`${K}.ui.closeAll()`); await spin(); await spin();
    t('every spin is played in mode "ante" without asking again', istek('/wallet/play').map(l => l.mode), ['ante', 'ante']);
    await tikla('bar-buy'); await sleep(100); await spin();
    t('one tap switches it off; the next spin is a base spin', [(await durum()).feature, istek('/wallet/play').map(l => l.mode).pop()], [null, 'base']);
    hataYok();
  },

  async replay() {
    const b = kitap('base', ID.kazanc);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.kazanc, amount: 2 * S, currency: 'USD', sessionID: null });
    t('replay: the card is up before anything plays; six rows', [await acik('replay'), (await oyun()).rounds.length, await J(`[...document.querySelectorAll('[data-ui="replay-row"]')].map(e => e.dataset.row)`)], [true, 0, ['mode', 'bet', 'cost', 'real', 'pm', 'win']]);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000);
    const o = await oyun();
    t('replay: the recorded round is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, await p.eval('SahneOyun.tahta.tahta()')], [[b.payoutMultiplier], 0, 0, b.events[0].board]);
    hataYok();
    // a sub-cent round replayed at the lowest bet: the card's win row and the bar show every decimal
    const kb = kitap('base', ID.kurus), kw = '$' + (kb.payoutMultiplier / 1000).toFixed(3);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.kurus, amount: 0.1 * S, currency: 'USD', sessionID: null });
    const satir = () => J(`[...document.querySelectorAll('[data-ui="replay-row"]')].map(e => e.dataset.row + '=' + (e.querySelector('[data-ui="replay-row-value"]') || {}).textContent)`);
    t('replay at $0.10: the card shows the sub-cent win in full (' + kw + ')', (await satir()).filter(r => /^(bet|win)=/.test(r)), ['bet=$0.10', 'win=' + kw]);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000);
    t('replay at $0.10: after the round the bar win and the end card show ' + kw, [await metin('bar-win-value'), (await satir()).find(r => r.startsWith('win='))], [kw, 'win=' + kw]);
    hataYok();
  },

  // social mode (stake.us, Engine Support issue 30 Nov): every text the player can meet uses the approved words
  // (tools/sosyal-tara.js): the game's own texts, then every DOM text + aria/alt/title in each screen, a bonus round's
  // cards and the replay window; XGC shows GC, never "$". Hits are written to qa/checks/sosyal-tarama.json.
  async social() {
    // the social game info shows the same sections as the normal one, and the same Symbol Wins symbols, rows, pictures and
    // amounts (only the words change; Underdog 1 Dec 2026: a text replace renamed the pay section and the table was gone)
    yeni(); await ac(); const kN = await kuralOlc();
    yeni({ currency: 'XGC' }); await ac({ social: 'true', currency: 'XGC' }); const kS = await kuralOlc();
    const kFark = [], kAlan = ['gorunur', 'blok', 'resim', 'sembol', 'satir', 'ozellik', 'mod'];
    if (kN.map(x => x.sec).join() !== kS.map(x => x.sec).join()) kFark.push('sections ' + kN.map(x => x.sec).join(',') + ' / ' + kS.map(x => x.sec).join(','));
    for (const n of kN) { const s = kS.find(x => x.sec === n.sec) || {}; if (!s.ad) kFark.push(n.sec + ': no title in social'); for (const a of kAlan) if (n[a] !== s[a]) kFark.push(n.sec + '.' + a + ' ' + n[a] + '/' + s[a]); if (JSON.stringify(n.tutar) !== JSON.stringify(s.tutar)) kFark.push(n.sec + '.amounts differ'); }
    const kPay = kS.find(x => x.sec === 'pay') || {};
    ok('social: the game info shows the same ' + kN.length + ' sections as the normal page (' + kS.map(x => x.ad).join(' · ') + ') and Symbol Wins the same ' + kPay.sembol + ' symbols, ' + kPay.satir + ' rows and amounts, every picture loaded',
      kN.length >= 5 && kPay.sembol > 0 && kPay.satir > 0 && kFark.length === 0, kFark.length ? kFark.slice(0, 8) : { normal: kN.map(x => x.sec + ':' + x.resim + '/' + x.sembol + '/' + x.satir), social: kS.map(x => x.sec + ':' + x.resim + '/' + x.sembol + '/' + x.satir) });
    const ST = require('./sosyal-tara.js'), rows = [];
    const al = async ad => { const r = await J(ST.TOPLA); for (const x of r) rows.push([ad + ':' + x[0], x[1], x[2]]); return r.length; };
    yeni({ force: { base: ID.kazanc }, currency: 'XGC' }); await ac({ social: 'true', currency: 'XGC' });
    const oy = await J(ST.OYUN_METIN), oyHit = ST.tara(oy);
    t('social: the game\'s own texts (' + oy.length + ': modes, bonus names and rules, rules how/pay/feat, panels, Mystery) use no restricted phrase', oyHit, []);
    // kit 0.2.6: the shell's own scan (whole page, every kit screen opened once with live data, both dictionaries, the game object)
    const r = await J('Kabuk.sosyalTara()');
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), taranan: r.taranan, not: r.not });
    t('social: no warning from the shell (restricted words in any game text)', await J(`${K}.test.uyarilar`), []);
    await al('bar'); await spin(); await al('spin');
    const bal = await metin('bar-balance-value'), betv = await metin('bar-bet-value');
    ok('social XGC: balance and play amount in GC, no "$"', /GC/.test(bal + betv) && !/\$/.test(bal + betv), [bal, betv]);
    await p.eval(`${K}.eylem('buy')`); await kadar(`${K}.ui.isOpen('buy')`, 3000); await al('buy');
    const ad = await metinler('buy-item-name'), ids = await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id)`);
    t('social: the game\'s social mode names are used (Ante Boost)', ad[0], 'Ante Boost');
    for (const id of ids) { await p.eval(`${K}.eylem('buyAsk', { id: '${id}' })`); if (await kadar(`${K}.ui.isOpen('confirm')`, 3000)) await al('confirm-' + id); await p.eval(`${K}.eylem('confirmCancel')`); await sleep(60); }
    await p.eval(`${K}.ui.closeAll()`);
    for (const [e, ekran] of [['rules', 'rules'], ['menu', 'settings'], ['auto', 'auto'], ['betPick', 'bet']]) {
      await p.eval(`${K}.eylem('${e}')`); await kadar(`${K}.ui.isOpen('${ekran}')`, 3000);
      if (ekran === 'rules') for (const tab of await J(`[...document.querySelectorAll('[data-ui="rules-tab"]')].map((x, i) => i)`)) { await p.eval(`(document.querySelectorAll('[data-ui="rules-tab"]')[${tab}] || {}).click && document.querySelectorAll('[data-ui="rules-tab"]')[${tab}].click()`); await sleep(80); await al('rules-tab' + tab); }
      await al(ekran); await p.eval(`${K}.ui.closeAll()`); await sleep(60);
    }
    // a bonus round: the bonus intro and total cards are held open and read
    mock.ayar({ force: { base: ID.bonus } }); await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    if (await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 40000)) { await al('bonusintro'); await p.eval(`${K}.eylem('continue', { of: 'bonusintro' })`); }
    const toplam = await kadar(`${K}.durum().bekleyen === 'bonustotal'`, 120000); if (toplam) await al('bonustotal');
    ok('social: a bonus round showed its intro and total cards (read for the scan)', toplam);
    await p.eval('window.__tut = false'); await bosta(120000);
    hataYok();
    // the replay window in social mode (Ante Boost round)
    yeni({ currency: 'XGC' }); await ac({ replay: 'true', social: 'true', game: AYAR.slug, version: '1', mode: 'ante', event: 1, amount: S, currency: 'XGC', sessionID: null });
    await al('replay');
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000); await al('replay-end');
    // control: the same scan in the normal (USD) mode does find the ordinary words (bet, buy, pays...) on the bar, menu and rules
    yeni(); await ac(); await p.eval(`${K}.eylem('buy')`); await sleep(200); const kont = await J(ST.TOPLA); await p.eval(`${K}.ui.closeAll(); ${K}.eylem('rules')`); await sleep(300); const kont2 = kont.concat(await J(ST.TOPLA)), kontHit = ST.tara(kont2.filter(r => r[2]));
    ok('social scan control: in the normal mode the same scan finds restricted words (' + kontHit.length + ', e.g. ' + [...new Set(kontHit.map(h => h[1]))].slice(0, 5).join(', ') + ')', kontHit.length > 0);
    await p.eval(`${K}.ui.closeAll()`);
    const vis = ST.tara(rows.filter(r => r[2])), gizli = ST.tara(rows.filter(r => !r[2]));
    fs.mkdirSync(path.join(QA, 'checks'), { recursive: true });
    fs.writeFileSync(path.join(QA, 'checks', 'sosyal-tarama.json'), JSON.stringify({ tarih: new Date().toISOString(), oyunMetni: oy.length, ekranMetni: rows.length, gorunur: rows.filter(r => r[2]).length, oyunHit: oyHit, gorunurHit: vis, gizliHit: gizli }, null, 1));
    t('social: every visible text in bar, spin, buy menu, ' + ids.length + ' confirm dialogs, rules (all tabs), settings, autoplay, play amount, bonus cards, replay (' + rows.filter(r => r[2]).length + ' texts) has no restricted phrase', vis.slice(0, 12), []);
    ok('social: no restricted phrase in hidden DOM texts either', gizli.length === 0, gizli.slice(0, 8));
    hataYok();
  },
  async buyuk() {
    const b = kitap('base', ID.buyuk);
    // hizli=0 here: in fast mode the shell's own card waits take no time, so the card would open and close in one frame
    yeni({ force: { base: ID.buyuk } }); await ac({ hizli: 0 });
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the shell\'s card opens for a ' + b.payoutMultiplier / 100 + 'x round', await kadar(`${K}.ui.isOpen('bigwin')`, 20000));
    const s = await sahne();
    ok('big win: the stage celebrates behind the card (rays + coin fountain running)', s.oyun.kutlama === true && s.oyun.sayac.kutlama === 1, s.oyun.sayac);
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const s2 = await sahne(), d = await durum();
    t('big win: the celebration ends with the card; the amount is the RGS\'s', [s2.oyun.kutlama, d.balance, await metin('bar-win-value')], [false, 999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
  },

  async maks() {
    yeni({ force: { turn: ID.maks }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="turn"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.bonusEnd.capped, o.son.final.win, d.balance], [true, true, E.WINCAP, 100000 * S - 100 * S + E.WINCAP * S / 100]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    for (const [w, h] of [[390, 844], [400, 225], [1920, 1080], [1280, 720]]) {
      // a size that did not take fails here (it used to be measured at the previous size and pass: BG6, 26 Nov)
      const tuttu = (await p.size(w, h, false)) !== false && await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000); await sleep(350);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free, y = await J('Sahne.yerlesim');
      // the painted logo (bounds settle a frame after the resize: wait until its width is a finite number for this size)
      const LG = `(() => { const l = Sahne.app.stage.getChildByLabel('logo', true); if (!l) return null; let v = l.visible && l.alpha > 0, n = l.parent; while (n) { v = v && n.visible && n.alpha > 0; n = n.parent; } const b = l.getBounds(); return { v, x: b.x, y: b.y, w: b.width, h: b.height, sx: l.scale.x }; })()`;
      await kadar(`(${LG}) && isFinite((${LG}).sx) && (${LG}).w > 0`, 3000); await sleep(300); const lg = await J(LG);
      ok(w + 'x' + h + ': the painted logo is on screen (finite scale, visible, inside the window, at least 60 px or 12 % of the width)', !!lg && lg.v && isFinite(lg.sx) && lg.w >= Math.min(60, w * 0.12) && lg.x >= -1 && lg.y >= -1 && lg.x + lg.w <= w + 1 && lg.y + lg.h <= h + 1, lg);
      ok(w + 'x' + h + ': the composition follows the free area; nothing scrolls', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1 && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { layout: y.layout, hucre: Math.round(k.hucre), kutu: [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round) });
    }
    await spin();
    ok('a spin still plays after the resizes', (await oyun()).rounds.length === 1);
    hataYok();
  },

  // Mystery (v1.1.0, the owner 28 Nov): no card row. The buy spin's BONUS land column by column, with 2 on screen the reels
  // still turning slow down (anticipation), their number names the bonus on the shell's bonus card. The empty outcome shows
  // 0-2 BONUS (natural odds), never a forced 2; the hut stays front.
  async mystery() {
    const izle = `window.__myKart = false; clearInterval(window.__myIz); window.__myIz = setInterval(() => { if (${K}.ui.isOpen('mystery')) window.__myKart = true; }, 30)`;
    const sEkr = () => p.eval(`SahneOyun.tahta.tahta().flat().filter(x => x === 'S').length`), bekS = () => J('SahneOyun.tahta.durum().sayac.beklenti');
    const bb = kitap('mystery', ID.mysNone2);
    yeni({ force: { mystery: ID.mysNone2 }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="mystery"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await p.eval(izle);
    let b0 = await bekS(); await p.eval(`${K}.spin()`); await bosta(60000);
    let o = await oyun(), d = await durum();
    t('Mystery empty outcome: played in mode "mystery", no Mystery card, no mystery hook, no bonus, the hut faces front', [istek('/wallet/play').map(l => l.mode), await p.eval('window.__myKart'), o.kanca.includes('mystery'), o.kanca.includes('bonusStart'), (await sahne()).oyun.yuz], [['mystery'], false, false, false, 'on']);
    t('Mystery empty outcome: the board shows the book\'s 2 BONUS (natural 0-2) and they slowed the remaining reels; paid as the book', [await sEkr(), sSay(bb), (await bekS()) - b0 > 0, o.son.final.win, d.balance], [2, 2, true, bb.payoutMultiplier, 100000 * S - 300 * S + bb.payoutMultiplier * S / 100]);
    // an empty outcome with no BONUS at all: nothing slows down
    const b0b = kitap('mystery', ID.mysNone0);
    mock.ayar({ force: { mystery: ID.mysNone0 } }); await p.eval('window.__oyun.kanca.length = 0'); b0 = await bekS(); await spin();
    t('Mystery empty outcome with 0 BONUS: no anticipation, no bonus, paid as the book', [await sEkr(), (await bekS()) - b0, (await oyun()).kanca.includes('bonusStart'), (await oyun()).son.final.win], [0, 0, false, b0b.payoutMultiplier]);
    // a bonus outcome: 3 BONUS land, the shell's bonus card names Turn, Hut, Turn; still no Mystery card
    const bt = kitap('mystery', ID.mysTurn);
    mock.ayar({ force: { mystery: ID.mysTurn } }); await p.eval('window.__oyun.kanca.length = 0'); await p.eval(izle);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('Mystery -> Turn, Hut, Turn: the shell\'s bonus card opens (no Mystery card before it)', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 40000), await durum().then(x => x.bekleyen));
    t('Mystery -> Turn, Hut, Turn: 3 BONUS on the board, the card names the bonus, the hut turned, the Mystery card never opened', [await sEkr(), sSay(bt), await metin('bonusintro-name'), (await sahne()).oyun.yuz, await p.eval('window.__myKart')], [3, 3, 'Turn, Hut, Turn', 'arka', false]);
    await p.eval('window.__tut = false'); await bosta(180000);
    o = await oyun();
    t('Mystery -> Turn, Hut, Turn: the round ends with the book\'s total, no mystery hook', [o.son.bonusEnd.win, o.son.final.win, o.kanca.includes('mystery')], [bt.events.find(e => e.type === 'fsEnd').win, bt.payoutMultiplier, false]);
    // the hidden bonus from the Mystery: 5 BONUS, Black Rider's Hour
    const br = kitap('mystery', ID.mysRider);
    mock.ayar({ force: { mystery: ID.mysRider } }); await p.eval('window.__oyun.kanca.length = 0'); await p.eval(izle);
    p.eval(`${K}.spin()`);
    ok('Mystery can give the hidden bonus: Black Rider\'s Hour plays from the Mystery', await kadar("Sahne.test.durum().oyun.bonus === 'rider'", 40000));
    await bosta(240000);
    t('Mystery -> Black Rider\'s Hour: 5 BONUS on the opening spin, the round ends with the book\'s total, no Mystery card', [sSay(br), (await oyun()).son.final.win, await p.eval('window.__myKart')], [5, br.payoutMultiplier, false]);
    await p.eval(`clearInterval(window.__myIz); ${K}.ozellik && ${K}.ozellik('mystery', false)`);
    hataYok();
  },  // Wild Ride: one spin with 3 to 5 mortars, no bonus card, the hut stays front
  async ride() {
    const b = kitap('ride', ID.ride), n = b.events.filter(e => e.type === 'mortar').length;
    yeni({ force: { ride: ID.ride }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="ride"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150);
    const once = (await sahne()).oyun.sayac.ucus; await spin();
    const o = await oyun(), s = await sahne();
    t('Wild Ride: one play in mode ride, every mortar flies, no bonus card, the hut faces front, paid as the book', [istek('/wallet/play').map(l => l.mode), s.oyun.sayac.ucus - once, o.kanca.includes('bonusStart'), s.oyun.yuz, o.son.final.win], [['ride'], n, false, 'on', b.payoutMultiplier]);
    hataYok();
  },
  // Black Rider's Hour (hidden, 5 BONUS): its own face (crouched back), its own tone and music, six lanterns burn from the start
  async gizli() {
    const b = kitap('base', ID.rider), fst = b.events.find(e => e.type === 'fsTrigger');
    yeni({ force: { base: ID.rider }, balance: 100000 * S }); await ac();
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('hidden bonus: the shell card shows its name', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 30000) && (await metin('bonusintro-name')) === "Black Rider's Hour");
    const s = await sahne();
    t('hidden bonus: the crouched back face, six lanterns at the start values, the hidden music layer asked for', [s.oyun.yuz, s.oyun.fener, s.oyun.muzik], ['atli', fst.lanterns, 'gizli']);
    await p.eval('window.__tut = false'); await bosta();
    const o = await oyun();
    t('hidden bonus: played to the end and paid as the book', [o.son.bonusEnd.kind, o.son.final.win], ['rider', b.payoutMultiplier]);
    hataYok();
  },

  async hata() {
    const b = kitap('base', ID.kazanc);
    yeni({ force: { base: ID.kazanc } }); await ac({ patla: 1 });
    await spin();
    const d = await durum();
    t('the stage breaks mid-round: the round is still closed at the RGS and paid', [d.fatal || null, istek('/wallet/end-round').length, d.balance], [null, 1, 999 * S + b.payoutMultiplier * S / 100]);
    p.errors.length = 0;
    yeni({ failPlay: 'ERR_IPB', force: { base: ID.kazanc } }); await ac(); await spin();
    t('a refused play is not sent again and nothing is played', [istek('/wallet/play').length, (await oyun()).rounds.length], [1, 0]);
    p.errors.length = 0;
  },

  async temizlik() {
    yeni({ force: { base: ID.bonus } }); await ac();
    await sleep(500); const e0 = await J('Sahne.Efekt.durum()');      // the idle scene keeps its own ambient emitters (fireflies, fog, halo)
    await spin(); mock.ayar({ force: { base: ID.carpan } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(2500);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), u = await p.eval('Sahne.Kukla.uyanikSayisi()');
    ok('after six rounds: no effect handle left beyond the idle scene ambient ones and the one shared colour-grade layer, particles back to the ambient level, awake actors bounded', e.etkin <= e0.etkin + 1 && e.parcacik <= e0.parcacik + 40 && u <= 45, { parcacik: [e0.parcacik, e.parcacik], etkin: [e0.etkin, e.etkin], uyanik: u });
    ok('stage timing: frames arrive (median frame under 50 ms in the headless browser)', s.istatistik.kare > 5 && s.istatistik.ort < 50, s.istatistik);
    const calinan = Object.keys(await J('SahneOyun.sesGunluk')), var_ = require('./ses-adlari.js').adlar();
    ok('every sound name the stage asked for during the run is in the manifests', calinan.length > 10 && calinan.every(n => var_.has(n)), calinan.filter(n => !var_.has(n)).concat([calinan.length + ' names played']));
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
  const meta = { stage: 'real', marka: AYAR.marka, tarih: new Date().toISOString(), sure: Math.round((Date.now() - bas) / 1000), tam, gruplar: sec, sayi: n, kalan, hiz: HIZ };
  // a partial run never replaces the record of a full run (the release gate reads the full one)
  const hedef = path.join(QA, 'checks', tam ? 'checks.json' : 'checks-kismi.json');
  yaz(hedef, Object.assign({ _meta: meta }, sonuc));
  // the files the game loaded during a full run: tools/package-release.py ships only these (and what they name), never an unused asset
  if (tam && mock && mock.sunulan) yaz(path.join(QA, 'checks', 'sunulan.json'), [...mock.sunulan].sort());
  yaz(path.join(QA, 'checks', tam ? 'ozet.txt' : 'ozet-kismi.txt'), `checks  ${meta.tarih}  brand ${meta.marka}  ${tam ? 'full run' : 'groups: ' + sec.join(' ')}\n${n} checks, ${kalan} failed, ${meta.sure} s\n\n` + Object.entries(sonuc).filter(([, v]) => !v.pass).map(([k, v]) => 'FAIL ' + k + '  ' + v.note).join('\n') + '\n');
  console.log(`\n${n} checks, ${kalan} failed (${meta.sure} s)  ${hedef}`);
  process.exit(code || (kalan ? 1 : 0));
})();
