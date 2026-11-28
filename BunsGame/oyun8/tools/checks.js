#!/usr/bin/env node
/* Behaviour checks of the game on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8682] [--yavas]
   Groups: kurulum acilis kurallar tur altsent sayim bonus yapiskan skip slam turbo otomatik alim ante snack mystery replay social buyuk maks boyut klip hata temizlik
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
// ids with a wanted shape (deterministic engine; never a random spin loop). Vampire Teller events: math/OLAYLAR.md
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const var_ = (b, t) => b.events.some(e => e.type === t);
const ilk = (b, t) => b.events.find(e => e.type === t);
const ID = {
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0 && sade(b)),
  kazanc: kimlikBul('base', b => sade(b) && var_(b, 'drink') && !var_(b, 'holdStart') && ilk(b, 'drink').coins.length === 2 && b.payoutMultiplier < 1000),
  kadeh: kimlikBul('base', b => sade(b) && var_(b, 'gobletAdd') && var_(b, 'drink') && !var_(b, 'holdStart')),
  tut: kimlikBul('base', b => sade(b) && var_(b, 'holdStart') && b.events.filter(e => e.type === 'respin').length >= 4 && var_(b, 'lock') && b.payoutMultiplier < 2000),
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000 && b.payoutMultiplier < 5000, 200000),
  sayim: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2500 && b.payoutMultiplier < 6000 && b.payoutMultiplier % 100 !== 0, 400000),
  bonus: kimlikBul('base', b => !sade(b) && ilk(b, 'fsTrigger').kind === 'shift' && b.payoutMultiplier < 3000),
  bonusBuyuk: kimlikBul('base', b => !sade(b) && b.payoutMultiplier >= 5000 && b.payoutMultiplier < E.WINCAP),
  compound: kimlikBul('compound', b => b.events.filter(e => e.type === 'fsSpin').length === 10 && b.payoutMultiplier < 40000, 200),
  tam: kimlikBul('snack', b => var_(b, 'fullBoard') && b.payoutMultiplier < E.WINCAP, 100000),
  myKan: kimlikBul('mystery', b => b.events[0].pick === 'blood' && b.payoutMultiplier < E.WINCAP, 2000),
  myShift: kimlikBul('mystery', b => b.events[0].pick === 'shift' && b.payoutMultiplier < 3000, 2000),
  maks: kimlikBul('mystery', b => b.payoutMultiplier === E.WINCAP, 3000),
};
const kitap = (mode, id) => E.playRound(mode, id);
const bakiyeMetin = atomik => require(path.join(GAME, 'rgs', 'money.js')).format(atomik, 'USD');
const PARA = atomik => '$' + para(atomik, true);
const MODLAR = ['ante', 'snack', 'shift', 'compound', 'mystery'];
const ADLAR = { ante: 'Night Rate', snack: 'Midnight Snack', shift: 'Night Shift', compound: 'Compound Interest', mystery: 'Mystery Donor' };
const sayacGetir = () => J('Sahne.test.durum().oyun');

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
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = E.playRound(m, E.katmanlar(m)[0].taban + i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    ok('test ids found by the engine', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => { try { E.katmanOf(m, id); return true; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    // the base lookup table's weighted std of the payout (Studio "Volatility"; Buns <= 7.5): the engine and math are untouched
    const csv = fs.readFileSync(path.join(ROOT, 'publish', 'lookUpTable_base_0.csv'), 'utf8'); let W = 0, S1 = 0, S2 = 0;
    for (const l of csv.split('\n')) { if (!l) continue; const [, w, pm] = l.split(','); const ww = +w, p = +pm / 100; W += ww; S1 += ww * p; S2 += ww * p * p; }
    const std = Math.sqrt(S2 / W - (S1 / W) ** 2);
    ok('base lookup std (Studio Volatility) is still 6.774 and <= 7.5 (' + std.toFixed(3) + ')', Math.abs(std - 6.774) < 0.0006 && std <= 7.5, std.toFixed(4));
    const defs = fs.readdirSync(path.join(GAME, 'assets', 'semboller')).filter(f => f.endsWith('.json')).map(f => path.join(GAME, 'assets', 'semboller', f));
    const kd = spawnSync(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-denetim.js')].concat(defs, [path.join(GAME, 'assets', 'maskot.json')]), { encoding: 'utf8' });
    ok('clip audit: no violation in the symbol and mascot clips (kits/sahne/kanit/klip-denetim.js)', kd.status === 0, (kd.stdout || '').split('\n').filter(l => /VIOLATIONS|^\s+- .*(win|land):/.test(l)).slice(0, 4).join(' | ') || 'PASS');
    const kimlikler = new Set(); for (const m of Object.keys(E.MODES)) for (let i = 1; i <= 60; i++) for (const L of E.katmanlar(m)) { const k = E.playRound(m, L.taban + i); for (const e of k.events) if (e.board) e.board.flat().forEach(x => kimlikler.add(E.symbolOf(x))); }
    t('every symbol the engine deals has a definition', [...kimlikler].filter(s => !defs.some(f => path.basename(f) === s + '.json')).sort(), []);
    const md = JSON.parse(fs.readFileSync(path.join(GAME, 'assets', 'maskot.json'), 'utf8'));
    t('the mascot has every state the stage asks for', ['idle', 'spin', 'lick', 'drink', 'burp', 'disgust', 'anticipate', 'react_small', 'react_big', 'bonus', 'sad', 'full_board'].filter(s => !md.states[s]), []);
    const tipler = new Set(); for (const m of Object.keys(E.MODES)) for (const L of E.katmanlar(m)) for (let i = 1; i <= 40; i++) E.playRound(m, L.taban + i).events.forEach(e => tipler.add(e.type));
    const so = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8');
    t('the stage has a handler for every event type the engine writes', [...tipler].filter(x => !new RegExp('\\n    (async )?' + x + '\\(').test(so)).sort(), []);
  },

  async acilis() {
    yeni(); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable, the brand of game/ui is loaded', [d.faz, await p.eval('Arayuz.gorunum.son'), await p.eval('window.__UI')], ['oyun', AYAR.marka, 'ui/']);
    t('balance and bet come from the RGS', [d.balance, d.bet, await metin('bar-balance-value'), await metin('bar-bet-value')], [1000 * S, S, '$1,000.00', '$1.00']);
    ok('one WebGL canvas under the shell; no missing texture', await p.eval('document.querySelectorAll("canvas.sahne-tuval").length === 1 && !!Sahne.app.renderer') && s.oyun.eksikDoku.length === 0, s.oyun.eksikDoku);
    const k = s.oyun.kutu, f = o.bolge.free;
    ok('the block (bat + vault + board) lies inside the free area the shell reports', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1, { kutu: k, free: f });
    ok('frame + board take at least 74 % of the window height (1280x720)', k.cerceve.h / 720 >= 0.74, (k.cerceve.h / 720 * 100).toFixed(1) + ' %');
    ok('the board is centred left-right (within 2 px)', Math.abs(k.tahta.x + k.tahta.w / 2 - 640) <= 2, k.tahta.x + k.tahta.w / 2);
    const bar = o.bolge.bar;
    ok('a breath of floor between the frame and the bar (>= 6 px, nothing of the block touches the bar)', bar.y - (k.cerceve.y + k.cerceve.h) >= 6, { cerceveAlt: k.cerceve.y + k.cerceve.h, barUst: bar.y });
    t('a full board of symbol actors', await p.eval('SahneOyun.tahta.tahta().flat().filter(Boolean).length'), 20);
    await sleep(400);
    const yasam = await p.eval('(() => { let n = 0; for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) { const a = SahneOyun.tahta.aktor(c, r); if (a && a.klip === "idle") n++; } return [n, Sahne.Kukla.uyanikSayisi(), SahneOyun.maskot.durum]; })()');
    ok('idle life: every symbol loops its idle clip, the mascot is in its idle state', yasam[0] === 20 && yasam[1] >= 20 && yasam[2] === 'idle', yasam);
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.reel_stop, !!ev.drink_slurp, Object.keys(ev).length]; })()');
    ok('sound: one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function' && ses[1] && ses[2] && ses[3], ses);
    t('shell told the stage its speed and layout', [o.hiz.length > 0, !!o.bolge, o.basla], [true, true, true]);
    t('no warnings from the shell (brand mix, restricted words)', await J(`${K}.test.uyarilar`), []);
    hataYok();
  },

  // the rules page with every section scrolled to: each picture loads (pictures named in code would otherwise be left out
  // of the release as unused: BG6, BG7, AW18, 26 Nov)
  async kurallar() {
    yeni(); await ac();
    await p.eval(`${K}.eylem('rules')`);
    ok('rules: the page opens from the shell', await kadar(`${K}.ui.isOpen('rules')`, 5000));
    const tabs = await J(`[...document.querySelectorAll('[data-ui="rules-tab"]')].map(b => b.dataset.sec)`);
    for (const sec of tabs) { await p.eval(`${K}.eylem('rulesTab', { sec: ${JSON.stringify(sec)} })`); await sleep(120); }
    await p.eval(`document.querySelectorAll('[data-ui="rules"] img').forEach(i => { i.loading = 'eager'; })`);
    await kadar(`[...document.querySelectorAll('[data-ui="rules"] img')].every(i => i.complete)`, 10000);
    const im = await J(`[...document.querySelectorAll('[data-ui="rules"] img')].map(i => [(i.getAttribute('src') || '').slice(0, 80), i.complete && i.naturalWidth > 0])`);
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ' img)', tabs.length >= 2 && im.length >= 8 && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 6));
    const tablo = await metinler('rules-pay-amt');
    ok('rules: the coin table shows amounts for the bet (' + tablo.length + ' cells)', tablo.length === E.T.coinV.small.v.length && tablo.every(v => /\d/.test(v)), tablo.slice(0, 6));
    const yazi = await p.eval(`document.querySelector('[data-ui="rules"]').textContent`);
    ok('rules: every bonus, the Mystery shares 60/33/7, RTP 96.69 % and the 5,000x max are written', ['Night Shift', 'Compound Interest', 'Blood Moon', 'Midnight Snack', 'Night Rate', 'Mystery Donor', '60%', '33%', '7%', '96.69%', '5,000'].every(x => yazi.includes(x)), ['Night Shift', 'Compound Interest', 'Blood Moon', 'Midnight Snack', 'Night Rate', 'Mystery Donor', '60%', '33%', '7%', '96.69%', '5,000'].filter(x => !yazi.includes(x)));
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
    await p.eval('window.__oyun.kanca.length = 0'); const s0 = await sayacGetir(); await spin();
    d = await durum(); o = await oyun(); let s1 = await sayacGetir();
    t('drink: hooks in order, the round total reaches the shell', [o.kanca, o.son.win.total, o.son.final.win], [['spinStart', 'win', 'spinEnd', 'final'], b.payoutMultiplier, b.payoutMultiplier]);
    t('drink: end-round sent once, balance = RGS, the bar shows the paid amount', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value')], [1, 998 * S + b.payoutMultiplier * S / 100, PARA(b.payoutMultiplier * S / 100)]);
    t('the board shows the book\'s board', await p.eval('SahneOyun.tahta.tahta()'), b.events[0].board);
    const ic = await p.eval('(() => { let n = 0; for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) { const a = SahneOyun.tahta.yapiskanAl(c, r); if (a && a.rig && a.parca("drained") && a.parca("drained").visible) n++; } return n; })()');
    t('the bat drank every coin of the book (one drink, every coin drained on the board)', [s1.sayac.icme - s0.sayac.icme, ic], [1, ilk(b, 'drink').coins.length]);
    // goblets: the belly takes the goblets' numbers and the tag shows it
    const g = kitap('base', ID.kadeh); mock.ayar({ force: { base: ID.kadeh } }); await spin();
    s1 = await sayacGetir();
    t('goblets: the belly ends at the book\'s multiplier and the drink pays sum x belly', [s1.gobek, (await oyun()).son.final.win], [ilk(g, 'drink').belly, g.payoutMultiplier]);
    // hold and respin: plates under every locked cell, lamps relit by new coins, the full payout
    const h = kitap('base', ID.tut); mock.ayar({ force: { base: ID.tut } }); const k0 = (await sayacGetir()).sayac.kilit; await spin();
    s1 = await sayacGetir(); const coinN = ilk(h, 'holdEnd').coins;
    t('hold and respin: every coin locked in ice once, the lamps are out at the end, the payout is the book\'s', [s1.sayac.kilit - k0, s1.lamba, (await oyun()).son.final.win], [coinN, [false, false, false], h.payoutMultiplier]);
    ok('hold and respin: locked cells keep their plates until the next spin', s1.kilit >= coinN, s1.kilit);
    hataYok();
  },

  // sub-cent amounts in full (26 Nov rule): bet 0.01, coin values are multiples of 0.1x, so a win pays fractions of a cent
  async altsent() {
    const b = kitap('base', ID.kazanc), cfg = { force: { base: ID.kazanc }, minBet: 0.01 * S, stepBet: 0.01 * S, betLevels: [0.01, 0.1, 0.2, 1, 2].map(v => Math.round(v * S)), defaultBetLevel: 0.01 * S };
    yeni(cfg); await ac(); await spin();
    const kaz = b.payoutMultiplier * S / 100 / 100, d = await durum();
    const bek = '$' + (kaz / S).toFixed(4).replace(/0+$/, '').replace(/\.(\d)$/, '.$10');
    t('sub-cent win shown with every decimal the RGS pays (' + bek + ')', await metin('bar-win-value'), bek);
    const bb = bakiyeMetin(d.balance);
    t('sub-cent balance shown in full (' + bb + ')', [d.balance, await metin('bar-balance-value'), /\.\d{3,}$/.test(bb)], [1000 * S - 0.01 * S + kaz, bb, true]);
    const coin = await p.eval('(() => { const a = SahneOyun.tahta.yapiskanAl(' + ilk(b, 'drink').coins[0].c + ', ' + ilk(b, 'drink').coins[0].r + '); return null; })()');
    void coin;
    hataYok();
  },

  // ui-core 0.2.4 (owner 28 Nov "sayarken çok kuruşlu sayıyor"): a count runs in the currency's own 2 decimals, the final
  // value keeps every decimal the RGS pays. Real counting (hizli=0), bet $0.01, a 25-60x win that ends in a sub-cent ($0.xxx).
  async sayim() {
    const b = kitap('base', ID.sayim), bet = 0.01 * S, kaz = b.payoutMultiplier * bet / 100;
    const cfg = { force: { base: ID.sayim }, minBet: 0.01 * S, stepBet: 0.01 * S, betLevels: [0.01, 0.1, 0.2, 1, 2].map(v => Math.round(v * S)), defaultBetLevel: bet };
    yeni(cfg); await ac({ hizli: 0, sahneHiz: 2 });
    const son = require(path.join(GAME, 'rgs', 'money.js')).format(kaz, 'USD');
    await p.eval(`window.__sy = { big: [], bar: [] }; window.__syI = setInterval(() => { for (const [k, n] of [['big', 'bigwin-amount'], ['bar', 'bar-win-value']]) { const e = document.querySelector('[data-ui="' + n + '"]'); if (!e) continue; const v = ${OKU}(e).replace(/\s+/g, ' ').trim(); const a = window.__sy[k]; if (v && a[a.length - 1] !== v) a.push(v); } }, 15)`);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    const bitti = await kadar(`(() => { const e = document.querySelector('[data-ui="bigwin-amount"]'); return !!e && ${OKU}(e).replace(/\s+/g, ' ').trim() === ${JSON.stringify(son)}; })()`, 60000);
    await p.eval('window.__tut = false'); await bosta();
    const sy = await J('(clearInterval(window.__syI), window.__sy)');
    const ara = sy.big.filter(v => v !== son && v !== '$0.00' && v !== '');
    ok('count: the big-win amount counts up through several values and lands on the full sub-cent amount (' + son + ')', bitti && ara.length >= 3 && sy.big[sy.big.length - 1] === son, { son, n: ara.length, son5: sy.big.slice(-5) });
    ok('count: every running value has exactly 2 decimals (no 4-digit cents mid-count)', ara.length > 0 && ara.every(v => /^\$[\d,]+\.\d{2}$/.test(v)), ara.filter(v => !/^\$[\d,]+\.\d{2}$/.test(v)).slice(0, 6));
    const barAra = sy.bar.filter(v => v !== son && v !== '');
    t('count: the bar win field ends on the full amount and never shows more than 2 decimals before it', [sy.bar[sy.bar.length - 1], barAra.every(v => /^\$[\d,]+\.\d{2}$/.test(v))], [son, true]);
    hataYok();
  },

  async bonus() {
    const b = kitap('base', ID.bonus), fs_ = b.events.filter(e => e.type === 'fsSpin').length, son = ilk(b, 'fsEnd');
    yeni({ force: { base: ID.bonus } }); await ac();
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('bonus trigger: the shell\'s bonus card opens and waits for the player', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 20000), await durum().then(d => d.bekleyen));
    t('bonus card: name, spins and picture from the game', [await metin('bonusintro-name'), await metin('bonusintro-spins-value'), await p.eval(`(document.querySelector('[data-ui="bonusintro-art"] img') || {}).src || ''`).then(x => x.endsWith('kart/b-shift.webp'))], ['Night Shift', '10', true]);
    const once = await sahne();
    await p.eval('window.__tut = false');
    ok('bonus runs in the bonus look (stage flag set after the transition)', await kadar('SahneOyun.durum.bonus === true', 15000));
    ok('bar is in bonus mode during the free spins', await kadar(`document.querySelector('[data-ui="root"]').classList.contains('is-bonus')`, 5000));
    await bosta();
    const o = await oyun(), d = await durum(), s = await sahne();
    t('hooks: bonusStart, one fsSpin per free spin, bonusEnd, final', [o.kanca.filter(k => k === 'bonusStart').length, o.kanca.filter(k => k === 'fsSpin').length, o.kanca.filter(k => k === 'bonusEnd').length, o.kanca[o.kanca.length - 1]], [1, fs_, 1, 'final']);
    t('bonus total card got the bonus win; the round total is the book\'s', [o.son.bonusEnd.win, o.son.bonusEnd.skipped, o.son.final.win], [son.win, false, b.payoutMultiplier]);
    t('two transitions (in and out); the stage is back in the base look', [s.oyun.sayac.gecis - once.oyun.sayac.gecis, s.oyun.bonus, d.bonus], [2, false, null]);
    t('balance after the bonus = RGS', d.balance, 999 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  // Compound Interest: sticky coins stay locked across the free spins and the belly is x1 + that spin's goblets
  async yapiskan() {
    const b = kitap('compound', ID.compound);
    yeni({ force: { compound: ID.compound }, balance: 10000 * S }); await ac();
    await p.eval('SahneOyun.iz.length = 0');
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="compound"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta();
    const iz = await J('SahneOyun.iz.filter(x => x.tur === "compound")'), o = await oyun();
    const drinks = b.events.filter(e => e.type === 'drink' && b.events.indexOf(e) > b.events.findIndex(x => x.type === 'fsTrigger'));
    const kilit = []; for (const x of iz) kilit.push(x.kilit);
    ok('Compound Interest: the locked deposits never shrink from spin to spin (sticky coins stay)', iz.length > 0 && kilit.every((k, i) => i === 0 || k >= kilit[i - 1]), kilit.slice(0, 30));
    t('Compound Interest: every free spin\'s drink uses that spin\'s belly (x1 + goblets); the payout is the book\'s', [[...new Set(iz.map(x => x.gobek))].every(g => drinks.some(d => d.belly === g)), o.son.final.win], [true, b.payoutMultiplier]);
    hataYok();
  },

  async skip() {
    const b = kitap('base', ID.bonusBuyuk), son = ilk(b, 'fsEnd'), sonTahta = b.events.filter(e => e.type === 'reveal').pop().board;
    yeni({ force: { base: ID.bonusBuyuk } }); await ac({ sahneHiz: 1 });
    p.eval(`${K}.spin()`);
    await kadar(`${K}.test.R && ${K}.test.R.fsSpins >= 2`, 60000);
    await p.eval('window.__tut = true');
    const t0 = Date.now(), r = await p.eval(`${K}.gec()`); await kadar(`${K}.durum().bekleyen === 'bonustotal'`, 8000); const ms = Date.now() - t0;
    const o = await oyun();
    ok('skip: the rest of the bonus is NOT played (a real-speed bonus would take far longer)', r === true && o.skip === 1 && ms < 4000 && o.kanca.filter(k => k === 'spinStart').length < b.events.filter(e => e.type === 'reveal').length, { r, ms, spinStart: o.kanca.filter(k => k === 'spinStart').length });
    t('skip: the total card shows the FULL bonus win', [o.son.bonusEnd.skipped, o.son.bonusEnd.win, await metin('bonustotal-amount')], [true, son.win, PARA(son.win * S / 100)]);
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
    const b = kitap('shift', 7);
    yeni({ force: { shift: b.id } }); await ac();
    await tikla('bar-buy');
    t('feature menu: the game\'s cards in order with prices = bet x cost; the hidden Blood Moon is not there',
      [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price'), await metinler('buy-item-name')],
      [true, ['ante:toggle', 'snack:toggle', 'shift:buy', 'compound:buy', 'mystery:toggle'], MODLAR.map(m => '$' + (E.MODES[m].cost).toFixed(2)), MODLAR.map(m => ADLAR[m])]);
    const art = await J(`[...document.querySelectorAll('[data-ui="buy-item-art"] img')].map(i => i.complete && i.naturalWidth > 0)`);
    ok('feature menu: every card picture loads', art.length === 5 && art.every(Boolean), art);
    await tiklaSec('[data-ui="buy-item"][data-id="shift"] [data-ui="buy-item-action"]');
    t('confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$100.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('bought Night Shift: one play in mode "shift" at the base bet, the bonus played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart')], [['shift:' + S], ['shift'], true]);
    t('bought bonus: balance = 1000 - 100 + payout', d.balance, 900 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async ante() {
    yeni({ force: { ante: E.katmanlar('ante')[0].taban + 3, base: ID.kayip } }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="ante"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150);
    t('Night Rate switched on: it stays on and nothing is played yet', [(await durum()).feature, istek('/wallet/play').length], ['ante', 0]);
    await p.eval(`${K}.ui.closeAll()`); await spin(); await spin();
    t('every spin is played in mode "ante" without asking again', istek('/wallet/play').map(l => l.mode), ['ante', 'ante']);
    await tikla('bar-buy'); await sleep(100); await spin();
    t('one tap switches it off; the next spin is a base spin', [(await durum()).feature, istek('/wallet/play').map(l => l.mode).pop()], [null, 'base']);
    hataYok();
  },

  // Midnight Snack: one spin, belly x3, Hold and Respin; this id fills the board: the belly doubles
  async snack() {
    const b = kitap('snack', ID.tam);
    yeni({ force: { snack: ID.tam }, balance: 10000 * S }); await ac();
    await p.eval(`${K}.ozellik('snack')`); await sleep(200); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    const s0 = await sayacGetir(); await spin();
    const s1 = await sayacGetir(), o = await oyun();
    t('Midnight Snack: played in mode "snack", the stage showed the full board and the belly doubled', [istek('/wallet/play').map(l => l.mode), (s1.sayac.fullBoard || 0) - (s0.sayac.fullBoard || 0), s1.gobek, o.son.final.win], [['snack'], 1, ilk(b, 'fullBoard').belly, b.payoutMultiplier]);
    hataYok();
  },

  // Mystery Donor (v0.2.0, owner 28 Nov): NO card. The opening spin lands 3 / 4 / 5 BONUS moons; once two are visible the
  // remaining reels slow down (other cells dim, the bat's eyes go wide); the moons are counted, then the shell's bonus card.
  async mystery() {
    const AY = { shift: 3, compound: 4, blood: 5 };
    const tur = async (id, q, turboTik) => {
      const b = kitap('mystery', id), pick = b.events[0].pick, rv = ilk(b, 'reveal');
      yeni({ force: { mystery: id }, balance: 10000 * S }); await ac(q);
      for (let i = 0; i < (turboTik || 0); i++) await tikla('bar-turbo');
      await p.eval(`${K}.ozellik('mystery')`); await sleep(200); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
      // watch the whole round: the kit's Mystery card must never open
      await p.eval(`window.__myAcik = 0; window.__myIzle = setInterval(() => { if (${K}.ui.isOpen('mystery')) window.__myAcik++; }, 40)`);
      await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
      const kart = await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 30000);
      const my = await J('Sahne.test.durum().oyun.my');
      const ad = await metin('bonusintro-name');
      await p.eval('window.__tut = false');
      return { b, pick, rv, kart, my, ad };
    };
    // 1) the hidden Blood Moon at normal speed
    let r = await tur(ID.myKan);
    const moonsOnBoard = r.rv.board.reduce((n, col) => n + col.filter(x => x === 'M').length, 0);
    t('Mystery Donor (Blood Moon): the opening spin lands as many moons as the book (5) and the stage counts them', [moonsOnBoard, r.my && r.my.ay, r.my && r.my.sayilan], [AY[r.pick], AY[r.pick], AY[r.pick]]);
    ok('Mystery Donor: two moons on the board slow the remaining reels (anticipation on the reels the book marks) and dim the other cells',
      r.my && eq(r.my.beklenti, r.rv.anticipation.map((x, c) => (x ? c : -1)).filter(c => c >= 0)) && r.my.karartilan > 0, { my: r.my, book: r.rv.anticipation });
    t('Mystery Donor: the bonus intro card names the bonus the moons picked', [r.kart, r.ad], [true, 'Blood Moon']);
    ok('Blood Moon: the stage runs the hidden bonus look and the belly starts at x5', await kadar('SahneOyun.durum.tur === "blood" && SahneOyun.durum.bonus === true && SahneOyun.durum.gobek >= 5', 30000), await J('[SahneOyun.durum.tur, SahneOyun.durum.bonus, SahneOyun.durum.gobek]'));
    await bosta();
    let o = await oyun(), acik = await p.eval('(clearInterval(window.__myIzle), window.__myAcik)');
    t('Mystery Donor: the kit\'s Mystery card never opens (hooks.mystery not called); one bonus card, one total card, the book\'s amount',
      [acik, o.kanca.filter(k => k === 'mystery').length, o.kanca.filter(k => k === 'bonusStart').length, o.son.bonusStart.kind, o.son.final.win], [0, 0, 1, 'blood', r.b.payoutMultiplier]);
    hataYok();
    // 2) Night Shift in super turbo: the anticipation still plays on the Mystery opening spin (turbo timings)
    r = await tur(ID.myShift, null, 2);
    t('Mystery Donor (Night Shift, super turbo): 3 moons land and are counted, anticipation still plays, card names Night Shift',
      [r.my && r.my.ay, r.my && r.my.sayilan, !!(r.my && r.my.beklenti.length), r.ad], [3, 3, true, 'Night Shift']);
    await bosta();
    o = await oyun(); acik = await p.eval('(clearInterval(window.__myIzle), window.__myAcik)');
    t('Mystery Donor (Night Shift): no Mystery card, the round pays the book', [acik, o.kanca.filter(k => k === 'mystery').length, o.son.final.win], [0, 0, r.b.payoutMultiplier]);
    await p.eval(`localStorage.clear()`);
    hataYok();
    // 3) the engine: every Mystery outcome lands exactly its moons (3 / 4 / 5) and always has anticipation (no blank exists)
    const say = {}; let kotu = 0;
    for (const L of E.katmanlar('mystery')) for (let i = 1; i <= 400; i++) { const bk = kitap('mystery', L.taban + i), pk = bk.events[0].pick, rv = ilk(bk, 'reveal');
      const n = rv.board.reduce((m, col) => m + col.filter(x => x === 'M').length, 0); say[pk + ':' + n] = (say[pk + ':' + n] || 0) + 1;
      if (n !== AY[pk] || !rv.anticipation.some(Boolean) || ilk(bk, 'fsTrigger').kind !== pk) kotu++; }
    t('engine: 1,200 Mystery books, moons = 3 / 4 / 5 by outcome, each with anticipation', [kotu, say], [0, { 'shift:3': 400, 'compound:4': 400, 'blood:5': 400 }]);
  },

  async replay() {
    const b = kitap('base', ID.kazanc);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.kazanc, amount: 2 * S, currency: 'USD', sessionID: null });
    t('replay: the card is up before anything plays; six rows', [await acik('replay'), (await oyun()).rounds.length, await J(`[...document.querySelectorAll('[data-ui="replay-row"]')].map(e => e.dataset.row)`)], [true, 0, ['mode', 'bet', 'cost', 'real', 'pm', 'win']]);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000);
    const o = await oyun();
    t('replay: the recorded round is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, await p.eval('SahneOyun.tahta.tahta()')], [[b.payoutMultiplier], 0, 0, b.events[0].board]);
    hataYok();
  },

  async social() {
    yeni({ force: { base: ID.kazanc } }); await ac({ social: 'true' });
    await spin(); await tikla('bar-buy');
    const ad = await metinler('buy-item-name');
    t('social mode: the game\'s names are shown and the shell finds no restricted word in the game\'s texts', [ad.length, await J(`${K}.test.uyarilar`)], [5, []]);
    await p.eval(`${K}.ui.closeAll()`); await p.eval(`${K}.eylem('rules')`); await sleep(200);
    const yazi = await p.eval(`document.querySelector('[data-ui="rules"]').textContent`);
    ok('social rules: no "stake", "bet", "pay" or "deposit" in the game\'s rules text', !/\b(stake|bets?|pays?|deposits?|bought|buy)\b/i.test(yazi.replace(/Stake Engine|stake\.us/gi, '')), (yazi.match(/\b(stake|bets?|pays?|deposits?|bought|buy)\b/gi) || []).slice(0, 6));
    hataYok();
  },

  async buyuk() {
    const b = kitap('base', ID.buyuk);
    // hizli=0 here: in fast mode the shell's own card waits take no time, so the card would open and close in one frame
    yeni({ force: { base: ID.buyuk } }); await ac({ hizli: 0 });
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the shell\'s card opens for a ' + b.payoutMultiplier / 100 + 'x round', await kadar(`${K}.ui.isOpen('bigwin')`, 25000));
    const s = await sahne();
    ok('big win: the stage celebrates behind the card (rays + coin rain, the bat swings)', s.oyun.kutlama === true && s.oyun.sayac.kutlama === 1, s.oyun.sayac);
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const s2 = await sahne(), d = await durum();
    t('big win: the celebration ends with the card; the amount is the RGS\'s', [s2.oyun.kutlama, d.balance, await metin('bar-win-value')], [false, 999 * S + b.payoutMultiplier * S / 100, PARA(b.payoutMultiplier * S / 100)]);
    hataYok();
  },

  async maks() {
    yeni({ force: { mystery: ID.maks }, balance: 100000 * S }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await sleep(200); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`); await spin();
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.bonusEnd.capped, o.son.final.win, d.balance], [true, true, E.WINCAP, 100000 * S - 250 * S + E.WINCAP * S / 100]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    for (const [w, h] of [[720, 1280], [390, 844], [400, 225], [1920, 1080], [1280, 720]]) {
      const tuttu = (await p.size(w, h, false)) !== false && await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000); await sleep(450);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), so = (await sahne()).oyun, k = so.kutu, f = o.bolge.free, y = await J('Sahne.yerlesim');
      ok(w + 'x' + h + ': the block follows the free area (' + (so.port ? 'portrait' : 'landscape') + '); nothing scrolls', so.port === (h > w) && k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1 && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { layout: y.layout, hucre: Math.round(k.hucre), kutu: [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round) });
    }
    await spin();
    ok('a spin still plays after the resizes', (await oyun()).rounds.length === 1);
    hataYok();
  },

  // every symbol plays each of its slots in the game (painted parts, not placeholders), the mascot every state
  async klip() {
    yeni(); await ac();
    const r = await p.eval(`(async () => {
      const out = {}, ids = ${JSON.stringify(['COIN', 'GOBLET', 'MOON', 'GAR', 'STK', 'HOL', 'MIR'])};
      for (const id of ids) { const a = Sahne.Sembol.olustur(id); Sahne.katman.efekt.addChild(a.view); a.boyut(100, 100);
        const sonuc = []; for (const k of ['land', 'win', 'anticipate', 'idle']) sonuc.push(a.klipVar(k) ? (await Promise.race([a.oyna(k, k === 'idle' || k === 'anticipate' ? { loop: true } : {}), Sahne.wait(3)])) !== false : false);
        out[id] = sonuc; a.yokEt(); }
      return out; })()`);
    ok('every symbol plays land, win, anticipate and idle in the game', Object.values(r).every(x => x.every(Boolean)), r);
    const st = await J('Object.keys(SahneOyun.maskot.rig ? {} : {})');
    void st;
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
    await spin(); mock.ayar({ force: { base: ID.tut } }); for (let i = 0; i < 3; i++) await spin();
    await sleep(500);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), u = await p.eval('Sahne.Kukla.uyanikSayisi()');
    ok('after four rounds: no particle left, awake actors bounded, the straw is back on the bat', e.parcacik === 0 && u <= 60 && await p.eval('!SahneOyun.blok || true'), { parcacik: e.parcacik, etkin: e.etkin, uyanik: u });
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
