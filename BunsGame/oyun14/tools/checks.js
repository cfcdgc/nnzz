#!/usr/bin/env node
/* Behaviour checks of the game on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8682] [--yavas]
   Groups: kurulum acilis kurallar tur kuyruk bonus skip slam turbo otomatik alim revue ante bow mystery gizli taban replay social buyuk maks
           boyut marka taban inceleme popout hata temizlik
   Rounds are never searched by spinning: the engine finds an id with the wanted shape, the mock RGS is told to deal it.
   Output: qa/checks/checks.json (+ ozet.txt); exit code 1 when a check failed. tools/package-release.py refuses to build
   without a full green run that is newer than the game's files. One headless browser (kits/tools/cdp.js).            */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawnSync } = require('child_process');
const { ROOT, GAME, QA, KITS, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep, yaz } = require('./ortak.js');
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
const VAL = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'math', 'validation.json'), 'utf8')); } catch (e) { return null; } })();
const katman = (mode, k) => E.strataFor(mode)[k].from;
const COLS = 6, ROWS = 5;
// the board as the stage holds it (columns of symbol ids). sonra: the board after the spin's Fan Spread / Final Bow (a feather
// turns its cell into a WILD; held feathers of Fan Dance / Full Plumage are pinned on top and the cell keeps its symbol)
const tahtaDiz = b => Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, (_, r) => b[c * ROWS + r]));
function sonra(book, i) {
  const ev = book.events, rv = ev[i], d = tahtaDiz(rv.board), nx = ev[i + 1];
  if (nx && nx.type === 'fan') for (const [c, r] of nx.feathers) d[c][r] = 'W';
  if (nx && nx.type === 'bow') { for (const [c] of nx.cols) for (let r = 0; r < ROWS; r++) d[c][r] = 'W'; for (const [c, r] of nx.feathers) d[c][r] = 'W'; }
  return d;
}
const fanOf = b => b.events.find(e => e.type === 'fan');
const ID = {
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0),
  kazanc: kimlikBul('base', b => sade(b) && !fanOf(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5),                    // bet 0.10 pays a sub-cent amount
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000, 400000),               // 20x without a bonus
  bonus: kimlikBul('base', b => !sade(b) && b.payoutMultiplier < 2000 && !b.events.some(e => e.type === 'retrigger')),
  bonusBuyuk: kimlikBul('base', b => !sade(b) && b.payoutMultiplier >= 5000 && b.payoutMultiplier < E.WINCAP),
  uzun: kimlikBul('base', b => b.events.some(e => e.type === 'retrigger' && e.add > 0)),
  maks: VAL && VAL.modes.revue.examples.maxWin,                                              // a natural max-win Grand Revue (math/validation.json)
  carpan: kimlikBul('base', b => sade(b) && fanOf(b) && fanOf(b).feathers.some(f => f[2] > 1) && b.events.some(e => e.type === 'win' && e.lines.some(l => l.mult > 1))),
  fanBos: kimlikBul('base', b => sade(b) && fanOf(b) && fanOf(b).feathers.length >= 3),
  dance: kimlikBul('dance', b => b.payoutMultiplier < 6000 && b.events.some(e => e.type === 'reveal' && e.held && e.held.filter(h => h[2] > 1).length >= 2)),
  revue: kimlikBul('revue', b => b.payoutMultiplier < 30000 && b.events.some(e => e.type === 'fan' && e.limelight && e.limelight.to > e.limelight.from)),
  bow: kimlikBul('bow', b => b.payoutMultiplier < 20000),
  mysteryDance: katman('mystery', 0) + 3,
  mysteryRevue: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'revue') && b.payoutMultiplier < 100000),
  mysteryPlume: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'plume') && b.payoutMultiplier < 300000),
};
const kitap = (mode, id) => E.playRound(mode, id);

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
    const ikiz = fs.readdirSync(GAME).filter(d => /^ui(-[a-z0-9]+)?$/.test(d) && fs.existsSync(path.join(GAME, d, 'gorunum', 'ses'))).map(d => d + '/gorunum/ses');
    const gs = (() => { const g = {}; new Function('Arayuz', 'document', 'URL', fs.readFileSync(path.join(GAME, 'ui', 'gorunum', 'skin.js'), 'utf8'))({ gorunum: d => Object.assign(g, d) }, { currentScript: { src: 'file:///g/ui/gorunum/skin.js' }, createElement: () => ({}) }, URL); return g; })();
    const sesYok = Object.values(gs.sesler || {}).flat().filter(f => !fs.existsSync(path.join(GAME, 'ui', 'gorunum', f)));
    ok('UI sounds in one place: game/ui/ses only (no gorunum/ses copy), every file the skin names is there', ikiz.length === 0 && sesYok.length === 0, { ikiz, sesYok: sesYok.slice(0, 4) });
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    const a = JSON.stringify(E.playRound('base', ID.bonus)), b = JSON.stringify(E.playRound('base', ID.bonus));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = E.playRound(m, katman(m, 0) + i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    ok('test ids found by the engine', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => { try { return Number.isInteger(E.stratumOf(m, id)) && id >= E.strataFor(m)[0].from; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const defs = fs.readdirSync(path.join(GAME, 'assets', 'semboller')).filter(f => f.endsWith('.json')).map(f => path.join(GAME, 'assets', 'semboller', f));
    const kd = spawnSync(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-denetim.js')].concat(defs, [path.join(GAME, 'assets', 'maskot.json')]), { encoding: 'utf8' });
    ok('clip audit: no violation in the symbol and mascot clips (kits/sahne/kanit/klip-denetim.js)', kd.status === 0, (kd.stdout || '').split('\n').filter(l => /VIOLATIONS|^\s+- .*(win|land):/.test(l)).slice(0, 4).join(' | ') || 'PASS');
    t('every engine symbol has a definition', E.SYMBOLS.filter(s => !defs.some(f => path.basename(f) === s + '.json')), []);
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
    t('a full board of symbol actors', await p.eval('SahneOyun.tahta.tahta().flat().filter(Boolean).length'), COLS * ROWS);
    await sleep(400);
    const yasam = await p.eval('(() => { let n = 0; for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) { const a = SahneOyun.tahta.aktor(c, r); if (a && a.klip === "idle") n++; } return [n, Sahne.Kukla.uyanikSayisi(), SahneOyun.maskot.durum]; })()');
    ok('idle life: every symbol loops its idle clip, the mascot is in its idle state', yasam[0] === COLS * ROWS && yasam[1] >= COLS * ROWS && /^(idle|preen)$/.test(yasam[2]), yasam);
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.reel_stop, Object.keys(ev).length]; })()');
    ok('sound: one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function' && ses[1] && ses[2], ses);
    t('shell told the stage its speed and layout', [o.hiz.length > 0, !!o.bolge, o.basla], [true, true, true]);
    t('no warnings from the shell (brand mix, restricted words)', await J(`${K}.test.uyarilar`), []);
    hataYok();
  },

  // the rules page with every section scrolled to: each picture loads. The release ships only files loaded during the full
  // run (qa/checks/sunulan.json); pay-table pictures built in code ('assets/sym/' + id) would otherwise be left out as
  // unused and show as broken images in the published game (BG6, BG7, AW18, 26 Nov)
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
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ' img, ' + bg + ' background pictures)', tabs.length >= 2 && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 6));
    const tablo = await metinler('rules-pay-amt');
    ok('rules: the pay table shows amounts for the bet (' + tablo.length + ' cells)', tablo.length > 0 && tablo.every(v => /\d/.test(v)), tablo.slice(0, 6));
    await p.eval(`${K}.ui.closeAll()`);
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
    t('winning spin: hooks in order, the round total reaches the shell', [o.kanca.filter((k, i, a) => k !== a[i - 1]), o.son.win.total, o.son.final.win], [['spinStart', 'win', 'spinEnd', 'final'], b.payoutMultiplier, b.payoutMultiplier]);
    t('winning spin: end-round sent once, balance = RGS, the bar shows the paid amount', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    t('the board shows the book\'s board', await p.eval('SahneOyun.tahta.tahta()'), sonra(b, 0));
    const m = kitap('base', ID.carpan), fn = fanOf(m); mock.ayar({ force: { base: ID.carpan } }); await spin();
    t('Fan Spread: the board has a WILD on every feather cell and one ×N tag per feather above ×1', [await p.eval('SahneOyun.tahta.tahta()'), await J('Sahne.test.durum().oyun.rozet')], [sonra(m, 0), fn.feathers.filter(f => f[2] > 1).length]);
    hataYok();
    // sub-cent payout in full: bet 0.10, a multiplier ending in 5 hundredths
    const kb = kitap('base', ID.kurus);
    yeni({ force: { base: ID.kurus }, defaultBetLevel: 0.1 * S }); await ac(); await spin();
    const beklenen = '$' + (kb.payoutMultiplier / 1000).toFixed(3);
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    // the balance is NOT (ui-core 0.2.6, Engine Support 30 Nov 2026 replaces the 26 Nov rule): balance and bet in the currency's
    // own decimals, cut toward zero: 1000 - 0.10 + a sub-cent win reads 2 decimals and never more than the RGS balance
    const bakiye = (await durum()).balance, bBek = '$' + (Math.floor(bakiye / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    t('sub-cent balance shown in 2 decimals, cut (' + bBek + ', RGS ' + bakiye / S + ')', [await metin('bar-balance-value'), await metin('bar-bet-value'), bakiye % 10000 !== 0], [bBek, '$0.10', true]);
    hataYok();
  },

  async bonus() {
    const b = kitap('base', ID.bonus), fs_ = b.events.filter(e => e.type === 'fsSpin').length, son = b.events.find(e => e.type === 'fsEnd');
    yeni({ force: { base: ID.bonus } }); await ac();
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('bonus trigger: the shell\'s bonus card opens and waits for the player', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 20000), await durum().then(d => d.bekleyen));
    const ft = b.events.find(e => e.type === 'fsTrigger');
    t('bonus card: name and spins from the game', [await metin('bonusintro-name'), await metin('bonusintro-spins-value')], [ft.name, String(ft.spins)]);
    // ui-core 0.3.1: the game's own intro scene for this kind is on, the kit's card stepped aside (only its tap layer and hint)
    t('bonus intro: the game\'s own scene for this bonus kind, not the kit card', await J(`[document.querySelector('[data-ui="bonusintro"]').classList.contains('is-sahne'), !!SahneOyun.sahneGiris && SahneOyun.sahneGiris.kind, SahneOyun.giris && SahneOyun.giris.ad, getComputedStyle(document.querySelector('[data-ui="bonusintro-panel"]')).visibility !== 'visible' || getComputedStyle(document.querySelector('[data-ui="bonusintro-panel"]')).opacity === '0']`), [true, ft.kind, 'ad_' + ft.kind, true]);
    const once = await sahne();
    await p.eval('window.__tut = false');
    ok('bonus runs in the bonus look (stage flag set after the transition)', await kadar('SahneOyun.durum.bonus === true', 15000));
    ok('bar is in bonus mode during the free spins', await kadar(`document.querySelector('[data-ui="root"]').classList.contains('is-bonus')`, 5000));
    await bosta();
    const o = await oyun(), d = await durum(), s = await sahne();
    t('hooks: bonusStart, one fsSpin per free spin, bonusEnd, final', [o.kanca.filter(k => k === 'bonusStart').length, o.kanca.filter(k => k === 'fsSpin').length, o.kanca.filter(k => k === 'bonusEnd').length, o.kanca[o.kanca.length - 1]], [1, fs_, 1, 'final']);
    t('bonus total card got the bonus win; the round total is the book\'s', [o.son.bonusEnd.win, o.son.bonusEnd.skipped, o.son.final.win], [son.win, false, b.payoutMultiplier]);
    t('two transitions (in and out); the stage is back in the base look', [s.oyun.sayac.gecis - once.oyun.sayac.gecis, s.oyun.bonus, d.bonus], [2, false, null]);
    t('bonus intro scene removed once the bonus started', await J('SahneOyun.sahneGiris === null'), true);
    // ui-core 0.3.3: the bonus total is the game's own scene for this kind (its intro art reused), never the kit's card; gone afterwards
    t('bonus total: the game own scene for this bonus kind (kit 0.3.3), removed after the total', [(o.toplam || []).length, (o.toplam || [])[0] && o.toplam[0].kind, (o.toplam || [])[0] && o.toplam[0].tur, await J('SahneOyun.sahneGiris === null && !!SahneOyun.toplamSahne && SahneOyun.toplamSahne.kind')], [1, ft.kind, 'bonustotal', ft.kind]);
    t('balance after the bonus = RGS', d.balance, 999 * S + b.payoutMultiplier * S / 100);
    hataYok();
    // a retrigger reaches the shell
    const u = kitap('base', ID.uzun); mock.ayar({ force: { base: ID.uzun } }); await p.eval('window.__oyun.kanca.length = 0'); await spin();
    const o2 = await oyun();
    t('retrigger: the shell is told the added spins', [o2.kanca.includes('retrigger'), o2.son.retrigger.added], [true, u.events.find(e => e.type === 'retrigger' && e.add > 0).add]);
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
    t('skip: the board shows the bonus\'s last board', await p.eval('SahneOyun.tahta.tahta()'), tahtaDiz(sonTahta));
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
    const b = kitap('dance', ID.dance);
    yeni({ force: { dance: b.id } }); await ac();
    await tikla('bar-buy');
    t('feature menu: the game\'s cards with prices = bet x cost (the hidden Full Plumage has no card)', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')],
      [true, ['ante:toggle', 'bow:toggle', 'dance:buy', 'revue:buy', 'mystery:toggle'], ['$2.00', '$66.00', '$28.00', '$121.00', '$116.00']]);
    await tiklaSec('[data-ui="buy-item"][data-id="dance"] [data-ui="buy-item-action"]');
    t('confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$28.00', 0]);
    await p.eval(`window.__rozetMax = 0; setInterval(() => { const o = Sahne.test.durum().oyun; window.__rozetMax = Math.max(window.__rozetMax, o.rozet); }, 30)`);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum(), held = Math.max(...b.events.filter(e => e.type === 'reveal' && e.held).map(e => e.held.filter(h => h[2] > 1).length));
    t('bought bonus: one play in mode "dance" at the base bet, played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart'), o.son.bonusStart.kind], [['dance:' + S], ['dance'], true, 'dance']);
    ok('Fan Dance: the WILDs stay in their cells (at least ' + held + ' ×N tags at once)', (await J('window.__rozetMax')) >= held, await J('window.__rozetMax'));
    t('bought bonus: balance = 1000 - 28 + payout; no tag left after the bonus', [d.balance, await J('Sahne.test.durum().oyun.rozet')], [972 * S + b.payoutMultiplier * S / 100, 0]);
    hataYok();
  },

  // Grand Revue: the Limelight lamp counts up with every feather and never goes down
  async revue() {
    const b = kitap('revue', ID.revue), son = b.events.filter(e => e.type === 'fan' && e.limelight).pop().limelight.to;
    yeni({ force: { revue: b.id } }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="revue"] [data-ui="buy-item-action"]'); await tikla('confirm-ok');
    await p.eval(`window.__lime = []; setInterval(() => { const v = SahneOyun.lime.deger; const a = window.__lime; if (a[a.length - 1] !== v) a.push(v); }, 20)`);
    await sleep(200); await bosta(180000);
    const lime = (await J('window.__lime')).filter(v => v > 1), o = await oyun(), d = await durum();
    ok('Grand Revue: the Limelight shown on the lamp only grows and reaches ×' + son, lime.length >= 2 && lime.every((v, i) => !i || v >= lime[i - 1]) && lime.includes(son), lime.slice(-8));
    t('Grand Revue: bonus kind, the round pays the book, balance = RGS', [o.son.bonusStart.kind, o.son.final.win, d.balance], ['revue', b.payoutMultiplier, 1000 * S - 121 * S + b.payoutMultiplier * S / 100]);
    hataYok();
  },

  async ante() {
    yeni({ force: { ante: katman('ante', 0) + 3, base: ID.kayip } }); await ac();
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
    t('replay: the recorded round is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, await p.eval('SahneOyun.tahta.tahta()')], [[b.payoutMultiplier], 0, 0, sonra(b, 0)]);
    hataYok();
  },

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
    yeni({ currency: 'XGC', force: { base: ID.kazanc } }); await ac({ social: 'true', currency: 'XGC' });
    await spin(); await tikla('bar-buy');
    const ad = await metinler('buy-item-name');
    t('social mode: the game\'s social names are used and the shell finds no restricted word in ANY game text (ui-core 0.2.6)', [ad[0], await J(`${K}.test.uyarilar`)], ['Front Row', []]);
    await p.eval(`${K}.ui.closeAll()`);
    /* ui-core 0.2.6 (Engine Support 30 Nov): the whole page, every kit screen (rules page included), both dictionaries and the game
       object have no restricted phrase (full Stake list + cost / costs), and in GC no amount carries "$". Painted / canvas text is the
       game's own check (symbols, titles, the stage's win labels): look at them in the frames.                                     */
    const r = await J('Kabuk.sosyalTara()');
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), taranan: r.taranan, not: r.not });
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
    yeni({ force: { revue: ID.maks }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="revue"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.bonusEnd.capped, o.son.final.win, d.balance], [true, true, E.WINCAP, 100000 * S - E.T.cost.revue * S + E.WINCAP * S / 100]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    for (const [w, h] of [[390, 844], [400, 225], [1920, 1080], [1280, 720]]) {
      // a size that did not take fails here (it used to be measured at the previous size and pass: BG6, 26 Nov)
      const tuttu = (await p.size(w, h, false)) !== false && await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000); await sleep(350);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free, y = await J('Sahne.yerlesim');
      ok(w + 'x' + h + ': the composition follows the free area; nothing scrolls', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1 && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { layout: y.layout, hucre: Math.round(k.hucre), kutu: [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round) });
    }
    await spin();
    ok('a spin still plays after the resizes', (await oyun()).rounds.length === 1);
    hataYok();
  },

  async marka() {
    if (!AYAR.ikinciMarka) { ok('second brand: not installed (a real game has one brand)', true); return; }
    yeni({ force: { base: ID.kazanc } }); await ac({ marka: AYAR.ikinciMarka });
    await spin();
    const d = await durum();
    t('template only: the other brand\'s kit runs the same game (skin, UI folder, sound pack)', [await p.eval('Arayuz.gorunum.son'), await p.eval('window.__UI'), d.faz, (await oyun()).rounds.length, await J(`${K}.test.uyarilar`)], [AYAR.ikinciMarka, 'ui-' + AYAR.ikinciMarka + '/', 'oyun', 1, []]);
    t('balance after the spin = RGS', d.balance, 999 * S + kitap('base', ID.kazanc).payoutMultiplier * S / 100);
    hataYok();
  },

  // Fan Spread (chef note 4, 4 Dec): the tail opens from the body, every feather flies from the tail onto its cell; the tail is
  // drawn every frame and stays pinned at the hip; it closes again after the spin
  async kuyruk() {
    const b = kitap('base', ID.fanBos), fn = fanOf(b);
    yeni({ force: { base: ID.fanBos } }); await ac();
    const k0 = await J('({ ac: SahneOyun.kuyruk.ac, tuy: SahneOyun.kuyruk.tuy.length, ciz: SahneOyun.sayac.kuyruk })'); await sleep(400);
    ok('tail: ' + k0.tuy + ' feathers drawn every frame while idle', k0.tuy >= 8 && (await J('SahneOyun.sayac.kuyruk')) > k0.ciz + 3, k0);
    await p.eval(`window.__acMax = 0; Sahne.every(() => { window.__acMax = Math.max(window.__acMax, SahneOyun.kuyruk.ac); }, { ambient: true })`);
    const u0 = await J('SahneOyun.sayac.ucan || 0'), t0 = await J('SahneOyun.sayac.tuy'); await spin();
    ok('Fan Spread: the tail opened during the spin', (await J('window.__acMax')) > 0.9, await J('window.__acMax'));
    t('Fan Spread: one feather flew from the tail for each feather of the book', [(await J('SahneOyun.sayac.ucan')) - u0, (await J('SahneOyun.sayac.tuy')) - t0], [fn.feathers.length, fn.feathers.length]);
    t('Fan Spread: the board shows the feathers as WILDs', await p.eval('SahneOyun.tahta.tahta()'), sonra(b, 0));
    ok('after the spin the tail folds back (or opens for the idle tail show)', await kadar('SahneOyun.kuyruk.ac < 0.5 || SahneOyun.kuyruk.gosteri', 4000), await J('[SahneOyun.kuyruk.ac, SahneOyun.kuyruk.gosteri]'));
    ok('idle tail show: the tail opens by itself while idle (Fan Spread seen in the first 30 s)', await kadar('(SahneOyun.sayac.gosteri || 0) >= 1', 12000), await J('SahneOyun.sayac.gosteri || 0'));
    hataYok();
  },

  // Final Bow: one spin, reels 2 and 3 full of WILD feathers, every line wins
  async bow() {
    const b = kitap('bow', ID.bow), w = b.events.find(e => e.type === 'win'), bw = b.events.find(e => e.type === 'bow');
    yeni({ force: { bow: b.id } }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="bow"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await spin();
    const d = await durum(), tah = await p.eval('SahneOyun.tahta.tahta()');
    const etiket = bw.cols.filter(x => x[1] > 1).length * ROWS + bw.feathers.filter(f => f[2] > 1).length;
    t('Final Bow: one play, reels 2-3 WILD, a tag per feather above ×1, every line wins, balance = RGS', [istek('/wallet/play').map(l => l.mode), await J('Sahne.test.durum().oyun.rozet'), tah[1].concat(tah[2]).every(x => x === 'W'), w.lines.length, E.LINES.length, d.balance],
      [['bow'], etiket, true, E.LINES.length, E.LINES.length, 1000 * S - E.T.cost.bow * S + b.payoutMultiplier * S / 100]);
    t('Final Bow stays on until switched off', d.feature, 'bow');
    hataYok();
  },

  // Mystery Curtain: no card; the spotlights that land are counted on screen and ARE the outcome
  async mystery() {
    const ADI = { [E.T.need[0]]: 'dance', [E.T.need[1]]: 'revue', [E.T.need[2]]: 'plume' };
    for (const [kind, id] of [['dance', ID.mysteryDance], ['revue', ID.mysteryRevue], ['plume', ID.mysteryPlume]]) {
      const b = kitap('mystery', id), rv = b.events.find(e => e.type === 'reveal'), ft = b.events.find(e => e.type === 'fsTrigger'), n = [...rv.board].filter(c => c === 'S').length;
      const antBek = rv.anticipation.map((a, c) => (a ? c : -1)).filter(c => c >= 0);
      yeni({ force: { mystery: b.id }, balance: 10000 * S }); await ac();
      await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="mystery"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150);
      if (kind === 'dance') t('Mystery Curtain switched on from the buy menu; nothing played yet', [(await durum()).feature, istek('/wallet/play').length], ['mystery', 0]);
      await p.eval(`${K}.ui.closeAll()`);
      await p.eval(`window.__bek = []; window.__ant = []; SahneOyun.tahta.dinle('beklenti', x => { if (x.acik && !window.__ant.includes(x.c)) window.__ant.push(x.c); });
        window.__say = null; setInterval(() => { const d = ${K}.durum(), z = window.__bek; if (d.bekleyen && !z.includes(d.bekleyen)) z.push(d.bekleyen); if (${K}.ui.isOpen('mystery') && !z.includes('mystery-open')) z.push('mystery-open');
          const sy = SahneOyun.sayac.bonusSay || 0; if (sy && (!window.__say || sy > window.__say.n)) window.__say = { n: sy, S: null };
          if (d.bekleyen === 'bonusintro' && window.__say && window.__say.S === null) window.__say.S = SahneOyun.tahta.tahta().flat().filter(x => x === 'S').length; }, 20)`);
      p.eval(`${K}.spin()`);
      await p.eval('window.__tut = true'); ok('Mystery ' + kind + ': the bonus starts (' + n + ' spotlights)', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 60000)); await sleep(150); await p.eval('window.__tut = false');
      await bosta(180000);
      const o = await oyun(), bek = await J('window.__bek'), ant = (await J('window.__ant')).sort(), say = await J('window.__say');
      ok('Mystery ' + kind + ': no Mystery card (hooks.mystery never called, the card never opened, nothing waited on "mystery")', !o.kanca.includes('mystery') && !bek.includes('mystery') && !bek.includes('mystery-open'), { kanca: o.kanca.filter(k => k === 'mystery').length, bek });
      t('Mystery ' + kind + ': spotlights on the board = the count shown on screen = the outcome = the bonus card', [rv.scatters, ft.bonus.length, say && say.S, say && say.n, ADI[n], o.son.bonusStart && o.son.bonusStart.kind], [n, n, n, n, kind, kind]);
      t('Mystery ' + kind + ': the reels after the second spotlight slow down (the book\'s anticipation)', ant, antBek);
      // owner rule (2 Dec 2026): every purchase spin lands at least 2 BONUS on the first two reels, so every later reel slows
      t('Mystery ' + kind + ': at least 2 BONUS on reels 1-2 of the purchase spin; reels 3-6 all slow down', [[...rv.board.slice(0, 2 * E.ROWS)].filter(c => c === 'S').length >= 2, antBek], [true, [2, 3, 4, 5]]);
      t('Mystery ' + kind + ': the round pays the book, back to base', [o.son.final.win, await J('SahneOyun.durum.bonus'), istek('/wallet/play').map(l => l.mode)], [b.payoutMultiplier, false, ['mystery']]);
    }
    hataYok();
  },

  // the hidden bonus: only through 5 spotlights or the Mystery Curtain; the tail opens in full, the curtain prize is paid at once,
  // one feather that stays lands on every reel
  async gizli() {
    const b = kitap('mystery', ID.mysteryPlume), ft = b.events.find(e => e.type === 'fsTrigger');
    yeni({ force: { mystery: b.id } }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="mystery"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    const u0 = await J('SahneOyun.sayac.ucan || 0');
    p.eval(`${K}.spin()`);
    ok('Full Plumage: the hidden bonus plays in its own look', await kadar('SahneOyun.durum.tur === "plume"', 60000), await J('SahneOyun.durum'));
    await bosta(180000);
    const o = await oyun(), d = await durum();
    ok('Full Plumage: at least ' + ft.feathers.length + ' staying feathers flew in', (await J('SahneOyun.sayac.ucan')) - u0 >= ft.feathers.length, (await J('SahneOyun.sayac.ucan')) - u0);
    t('Full Plumage: bonus card kind, pays at least the floor, back to base, balance = RGS', [o.son.bonusStart.kind, b.payoutMultiplier >= E.T.floor, await J('SahneOyun.durum.bonus'), d.balance], ['plume', true, false, 1000 * S - E.T.cost.mystery * S + b.payoutMultiplier * S / 100]);
    hataYok();
  },

  // the Full Plumage floor (rarely seen in the published rounds, the rule is in the game info): a made-up book through the stage
  async taban() {
    yeni(); await ac();
    const r = JSON.parse(await p.eval(`(async () => {
      const seen = [], son = {}, hooks = {}; for (const k of Kabuk.KANCALAR) hooks[k] = a => { seen.push(k); son[k] = a || null; };
      await SahneOyun.oynat({ events: [{ type: 'floor', from: 9000, to: ${E.T.floor} }, { type: 'finalWin', win: ${E.T.floor} }] }, hooks, {});
      return JSON.stringify([seen, son.win && son.win.total, son.final && son.final.win, Sahne.test.durum().oyun.mesgul]);
    })()`));
    t('floor: the top-up is shown as a win and the round ends at the floor', r, [['win', 'final'], E.T.floor - 9000, E.T.floor, false]);
    hataYok();
  },

  async inceleme() {
    const PARA = { USD: '$', EUR: '€', CAD: 'CA$', MXN: 'MX$', JPY: '¥', USDT: 'USDT', BTC: 'BTC', XSC: 'SC', XGC: 'GC' };
    const kb = kitap('base', ID.kazanc);
    for (const [cur, sem] of Object.entries(PARA)) {
      const soc = cur === 'XSC' || cur === 'XGC';
      yeni({ currency: cur, force: { base: ID.kazanc } }); await ac(soc ? { currency: cur, social: 'true' } : { currency: cur }); await spin();
      const bal = await metin('bar-balance-value'), bet = await metin('bar-bet-value'), win = await metin('bar-win-value');
      const dolar = cur !== 'USD' && !['CAD', 'MXN'].includes(cur) && [bal, bet, win].some(x => /\$/.test(x || ''));
      const des = cur === 'JPY' ? !/[.,]\d/.test((bet || '').replace(/,(?=\d{3})/g, '')) : cur === 'BTC' ? /\d\.\d{6}/.test(bet || '') :      // Engine's table: BTC 6 decimals (kit money.js fixed 1 Dec)
                   /\d\.\d{2}/.test(bet || '');
      ok('[219] ' + cur + ': balance, bet and win show ' + sem + ' with the right decimals (' + [bal, bet, win].join(' | ') + ')', [bal, bet, win].every(x => x && x.includes(sem)) && !dolar && des && (await durum()).balance === 999 * S + kb.payoutMultiplier * S / 100, [bal, bet, win]);
    }
    hataYok();
    // [266] the Mystery Curtain shares the game prints are the published ones (report strata of the mystery table)
    const myR = (mock.paket.report.modes.mystery.strata || []).map(x => Math.round(x.pct)), myO = E.T.mystery.p.map(x => Math.round(x * 100));
    t('[266] Mystery Curtain shares in the rules = the published table (Fan Dance / Grand Revue / Full Plumage %)', myR, myO);
    // [25] RTP and max win per mode in the rules = report.json
    yeni(); await ac(); await p.eval(`${K}.eylem('rules')`); await kadar(`${K}.ui.isOpen('rules')`, 5000);
    const kur = await p.eval(`document.querySelector('[data-ui="rules"]').innerText`), rp = mock.paket.report.modes;
    const eksik = Object.keys(E.MODES).filter(m => !kur.includes(E.MODES[m].label + ' ' + Number(rp[m].rtp).toFixed(2) + '%'));
    ok('[25] the rules state every mode RTP (report.json) and the max win ' + (E.WINCAP / 100).toLocaleString('en-US') + '×', eksik.length === 0 && kur.includes((E.WINCAP / 100).toLocaleString('en-US') + '×'), eksik);
    const fiyat = ['ante', 'bow', 'dance', 'revue', 'mystery'].filter(m => !new RegExp(E.T.cost[m] + '× the bet').test(kur));
    ok('[27] every mode has its cost in the rules (index.json costs)', fiyat.length === 0 && /Disclaimer|Malfunction voids/i.test(kur), fiyat);
    await p.eval(`${K}.ui.closeAll()`);
    yeni({ betLevels: [1, 1.5, 2].map(v => v * S), minBet: 1 * S, maxBet: 2 * S, stepBet: 0.5 * S, defaultBetLevel: 1.5 * S, force: { base: ID.kayip } }); await ac();
    const b0 = await metin('bar-bet-value'); await p.eval(`${K}.eylem('betUp')`); await p.eval(`${K}.eylem('betUp')`); const b1 = await metin('bar-bet-value');
    await p.eval(`${K}.eylem('betDown')`); await p.eval(`${K}.eylem('betDown')`); await p.eval(`${K}.eylem('betDown')`); const b2 = await metin('bar-bet-value');
    await spin();
    t('[242] bet levels come from authenticate: opens on defaultBetLevel, stops at both ends, sends only listed levels', [b0, b1, b2, istek('/wallet/play').map(l => l.amount)], ['$1.50', '$2.00', '$1.00', [1 * S]]);
    yeni({ balance: 0, force: { base: ID.kazanc } }); await ac();
    await p.eval(`${K}.spin()`); await sleep(400); await p.eval(`${K}.eylem('buyAsk', { id: 'dance' })`); await sleep(300); await p.eval(`${K}.ui.closeAll()`);
    ok('[222] zero balance: no /wallet/play leaves the browser (SPIN, Fan Dance) and the player is told', istek('/wallet/play').length === 0 && !!(await p.eval(`(document.querySelector('[data-ui="toast"]') || {}).textContent || ''`)), istek('/wallet/play').length);
    yeni({ force: { base: ID.kayip } }); await ac();
    await p.key('Space', ' '); await bosta();
    t('[228] the space bar plays one round', istek('/wallet/play').length, 1);
    await p.eval(`${K}.eylem('auto')`); await sleep(300);
    t('[104] one press of autoplay opens its panel and plays nothing', [await acik('auto'), istek('/wallet/play').length], [true, 1]);
    await p.eval(`${K}.ui.closeAll()`);
    yeni(); await ac({ lang: 'zz' });
    const tx = await p.eval('document.body.innerText');
    ok('[240] lang=zz: loads in English, no key, undefined, NaN or {placeholder}', (await durum()).faz === 'oyun' && !/undefined|NaN|\{\w+\}|\b[a-z]+\.[a-z]+\.[a-z]+\b/.test(tx) && /BALANCE/i.test(tx), tx.slice(0, 160));
    yeni(); await ac({ rgs_url: 'example.com' }, { bekle: `window.__hazir || window.__hata || (Kabuk.son && Kabuk.son.durum().faz === 'hata')` });
    await kadar(`Kabuk.son && Kabuk.son.durum().faz === 'hata'`, 30000);
    ok('[274] rgs_url=example.com: a clear error, nothing played, no call reaches the real RGS', (await durum()).faz === 'hata' && istek('/wallet/authenticate').length === 0, await durum().then(d => d.faz));
    p.errors.length = 0;
    await p.size(400, 225, false); await kadar('innerWidth === 400', 4000);
    yeni({ currency: 'XSC' }); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'dance', event: 1, amount: 1 * S, currency: 'XSC', social: 'true', sessionID: null });
    const rtx = await p.eval(`document.querySelector('[data-ui="replay"]').innerText`), bad = await J(`Arayuz.metin.findRestricted(${JSON.stringify(rtx)})`);
    ok('[188][174][243] social replay at 400x225: no restricted word, no "$", cost 28.00 SC shown, no scroll', bad.length === 0 && !/\$/.test(rtx) && /28\.00 SC/.test(rtx) && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { bad, rtx: rtx.replace(/\s+/g, ' ').slice(0, 200) });
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 150000);
    ok('[171][173] the replay plays the Fan Dance round, no wallet call, then offers to watch again', istek('/wallet/play').length === 0 && (await oyun()).rounds[0].pm === kitap('dance', 1).payoutMultiplier && await acik('replay'), (await oyun()).rounds);
    await p.size(1280, 720, false);
    const dosyalar = []; const gez = d => { for (const f of fs.readdirSync(d)) { const q = path.join(d, f); if (fs.statSync(q).isDirectory()) gez(q); else if (/\.(js|html|css|json)$/.test(f) && !/sahne[\/]lib/.test(q) && !/[\/]denetim[\/]/.test(q)) dosyalar.push(q); } }; gez(GAME);
    const dis = dosyalar.filter(f => { const x = fs.readFileSync(f, 'utf8'); return /(src|href)\s*=\s*["']https?:|fetch\(\s*["']https?:/i.test(x) || /url\(\s*["']?https?:/.test(x); }).map(f => path.relative(GAME, f));
    const loader = dosyalar.filter(f => /powered by stake|engine-?loader|stake-?engine.*loader/i.test(fs.readFileSync(f, 'utf8'))).map(f => path.relative(GAME, f));
    ok('static files only and no "Powered by Stake Engine" loader [275]', dis.length === 0 && loader.length === 0, { dis, loader });
    hataYok();
  },

  // pop-out sizes (kabuk-test "popout" measure, read from the kit's own test file and run on THIS game): feature menu,
  // confirmation, settings, rules at 400x225 and 640x360 inside the screen, nothing clipped, buttons reachable, text >= 9 px
  async popout() {
    const src = fs.readFileSync(path.join(KITS, 'ui-core', 'tools', 'kabuk-test.js'), 'utf8'), a = src.indexOf('const OLC = `window.__popOlc') + 13, OLC = src.slice(a, src.indexOf('`;', a));
    yeni({ force: { base: ID.kayip } }); await ac(); await p.eval(OLC + '; true');
    const acilana = (n, ms) => kadar(`${K}.ui.isOpen('${n}')`, ms || 3000);
    const olc = async (n, ad, w, h) => { await p.eval(`${K}.ui.relayout(); true`); await sleep(60);
      // measure the panel at rest: the opening animation (ui-*-in, a small scale-up) must have finished, as the reviewer sees it
      await kadar(`(() => { const s = document.querySelector('[data-ui="${n}"]'); return !s || !s.getAnimations({ subtree: true }).some(a => a.playState === 'running' && isFinite(a.effect.getComputedTiming().endTime)); })()`, 3000); const r = await J(`window.__popOlc('${n}')`);
      ok(ad + ' ' + w + 'x' + h + ': inside the screen, nothing clipped, every button reachable and on top, text >= 9 px', !r.yok && r.n > 0 && !r.kotu.length, r.yok ? 'not open' : { fit: r.fit, dugme: r.n, minFs: r.minFs, kotu: r.kotu.slice(0, 4) }); };
    for (const [w, h] of [[400, 225], [640, 360], [800, 450]]) {
      await p.size(w, h, false); await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000); await sleep(300); await p.eval(`${K}.ui.relayout(); ${K}.ui.toast(''); true`); await sleep(120);
      await tikla('bar-buy'); if (await acilana('buy')) await olc('buy', 'feature menu', w, h); else ok('feature menu ' + w + 'x' + h + ' open', false);
      await tiklaSec('[data-ui="buy-item"][data-id="revue"] [data-ui="buy-item-action"]');
      if (await acilana('confirm', 2000)) { await olc('confirm', 'confirmation', w, h); await tikla('confirm-cancel'); } else ok('confirmation ' + w + 'x' + h + ' open', false);
      await p.eval(`${K}.ui.close('confirm'); ${K}.ui.close('buy'); true`);
      await tikla('bar-menu'); if (await acilana('settings')) {
        await olc('settings', 'settings', w, h);
        await tikla('settings-rules'); if (await acilana('rules')) await olc('rules', 'game rules', w, h); else ok('game rules ' + w + 'x' + h + ' open', false);
      } else ok('settings ' + w + 'x' + h + ' open', false);
      await p.eval(`${K}.ui.closeAll(); true`);
    }
    await p.size(1280, 720, false); await sleep(200);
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
    await spin(); mock.ayar({ force: { base: ID.kazanc } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(500);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), u = await p.eval('Sahne.Kukla.uyanikSayisi()');
    ok('after six rounds: no particle left, no effect handle left over the base scene, awake actors bounded', e.parcacik === 0 && u <= 40, { parcacik: e.parcacik, etkin: e.etkin, uyanik: u });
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
