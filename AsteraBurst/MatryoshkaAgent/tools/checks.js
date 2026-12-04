#!/usr/bin/env node
/* Behaviour checks of Matryoshka Agent on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8742] [--yavas]
   Groups: kurulum acilis kurallar tur secim ante bebek ozel alim maks otomatik turbo slam replay social buyuk boyut hata temizlik
   Rounds are never searched by spinning: ids come from the demo pack's examples (game/demo-pack.js, OYUN_PAKET.ornekler) or the
   engine finds an id with the wanted shape (event names of math/OLAYLAR.md); the mock RGS is told to deal it.
   Output: qa/checks/checks.json (+ ozet.txt, sunulan.json); exit code 1 when a check failed. One headless browser (kits/tools/cdp.js). */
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
const OLC = {};      // measured numbers for the report (round durations)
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
  await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = ${K}, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
}
const J = async expr => JSON.parse(await p.eval(`JSON.stringify(${expr})`));
const durum = () => J(`${K}.durum()`);
const oyun = () => J('window.__oyun');
const sahne = () => J('Sahne.test.durum()');
const bosta = ms => p.eval(`${K}.test.bosta(${ms || 90000}).then(() => true, e => String(e))`);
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
const kitap = (mode, id) => E.playRound(mode, id);
const olaylar = b => b.events.map(e => e.type);
const bebekler = b => b.events.filter(e => e.type === 'bebek');
// ids: the demo pack's examples (math/OLAYLAR.md table) and a few searched by shape
const PK = paket(), OR = (PK && PK.ornekler) || {};
const sade = b => !b.events.some(e => e.type === 'tetik' || e.type === 'ozelBasla');
const ID = {
  kayip: OR.base && OR.base.kayip, kucuk: OR.base && OR.base.kucuk, ciftAjan: OR.base && OR.base.ciftAjan, altin: OR.base && OR.base.altinBebek,
  safehouse: OR.base && OR.base.safehouse, deepcover: OR.base && OR.base.deepcover, redsquare: OR.base && OR.base.redsquare,
  zincir: OR.base && OR.base.safehouse_redsquare, maks: OR.base && OR.base.maks,
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 100 !== 0 && b.payoutMultiplier < 1000),        // at a 0.01 bet: under a cent
  buyuk: kimlikBul('base', b => b.payoutMultiplier >= 5000 && b.payoutMultiplier < 20000 && b.events.some(e => e.type === 'ozelBasla' && e.kind === 'safehouse') && !b.events.some(e => e.kind === 'redsquare'), 4000),
  x5: kimlikBul('x5', b => sade(b) && b.payoutMultiplier > 0 && bebekler(b).some(e => e.ciftAjan > 1 && e.odeme > 0) && bebekler(b).some(e => e.katmanlar.length >= 3)),
  x10: OR.x10 && OR.x10.masaKazanc,
  x5ante: kimlikBul('x5_ante', b => sade(b) && b.payoutMultiplier > 0),
};
const ALIM = { safehouse: E.katmanlar('safehouse')[0].taban + 1, deepcover: E.katmanlar('deepcover')[0].taban + 1 };

const GRUPLAR = {
  // ---- no browser: files, copies, rules ----
  async kurulum() {
    t('engine.js and game/engine.js are the same file', sha(path.join(ROOT, 'engine.js')), sha(path.join(GAME, 'engine.js')));
    const surum = JSON.parse(fs.readFileSync(path.join(GAME, 'ui', 'SURUM.json'), 'utf8')), src = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8');
    t('one brand everywhere: tools/ayar.json, game/ui/SURUM.json, Oyun.MARKA', [surum.marka, (src.match(/const MARKA = '([a-z]+)'/) || [])[1]], [AYAR.marka, AYAR.marka]);
    const skin = { aw: ['asteraworks-ui', 'v3'], buns: ['bunsgame-ui', 'v3'], burst: ['asteraburst-ui', 'v1'] }[surum.marka];
    const eski = Object.entries(surum.dosyalar).filter(([rel, h]) => { const kaynak = rel.startsWith('gorunum/') ? path.join(KITS, skin[0], skin[1], rel.slice(8)) : rel.startsWith('ses/') ? path.join(KITS, skin[0], 'ses', rel.slice(4)) : path.join(KITS, 'ui-core', rel); return !fs.existsSync(kaynak) || sha(kaynak) !== h || !fs.existsSync(path.join(GAME, 'ui', rel)) || sha(path.join(GAME, 'ui', rel)) !== h; }).map(x => x[0]);
    ok('game/ui is a byte copy of the current AsteraBurst kit (else: kit-kur burst)', eski.length === 0, eski.slice(0, 6));
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    ok('no second brand folder, no template leftovers (assets/semboller, maskot.json)', !fs.readdirSync(GAME).some(d => /^ui-/.test(d)) && !fs.existsSync(path.join(GAME, 'assets', 'semboller')) && !fs.existsSync(path.join(GAME, 'assets', 'maskot.json')));
    const a = JSON.stringify(kitap('base', ID.safehouse)), b = JSON.stringify(kitap('base', ID.safehouse));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = kitap(m, E.katmanlar(m)[0].taban + i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    const bilinen = new Set(['masa', 'bebek', 'tetik', 'ozelBasla', 'ozelBitti', 'wincap', 'finalWin']), sahneSrc = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8');
    const turler = new Set(); for (const m of Object.keys(E.MODES)) for (const L of E.katmanlar(m)) for (let i = 1; i <= 30; i++) for (const e of kitap(m, L.taban + i).events) turler.add(e.type);
    ok('every event type of the engine has a stage handler (math/OLAYLAR.md)', [...turler].every(x => bilinen.has(x) && new RegExp('\\b' + x + '\\(e, sonraki, hooks\\)').test(sahneSrc)), [...turler]);
    t('8 modes: 1 / 5 / 10 dolls, their Double Agents modes, Safehouse, Deep Cover', Object.entries(E.MODES).map(([k, v]) => k + ':' + v.cost).sort(), ['base:1', 'base_ante:1.5', 'deepcover:300', 'safehouse:100', 'x10:10', 'x10_ante:15', 'x5:5', 'x5_ante:7.5']);
    ok('test ids found (demo pack examples + engine search)', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => { try { E.katmanOf(m, id); return true; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const dok = (sahneSrc.match(/const DOKULAR = \[([\s\S]*?)\]\s*\n/) || [])[1] || '', adlar = (dok.match(/'([a-z0-9_]+)'/g) || []).map(x => x.slice(1, -1));
    const yok = adlar.filter(n => !fs.existsSync(path.join(GAME, 'assets', 'art', n + '.webp')) && !/^(general|balerin|casus|bilim|satranc|astronot|siyah|altin)$/.test(n));
    ok('every texture the stage lists is in game/assets/art (webp)', adlar.length > 30 && yok.length === 0, yok);
  },

  async acilis() {
    yeni(); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable, the AsteraBurst skin is loaded', [d.faz, await p.eval('Arayuz.gorunum.son'), await p.eval('window.__UI')], ['oyun', 'burst', 'ui/']);
    t('balance and the round price come from the RGS (1 doll: TOTAL $1.00)', [d.balance, d.bet, await metin('bar-balance-value'), await metin('bar-bet-value')], [1000 * S, S, '$1,000.00', '$1.00']);
    ok('one WebGL canvas under the shell; no missing texture', await p.eval('document.querySelectorAll("canvas.sahne-tuval").length === 1 && !!Sahne.app.renderer') && s.eksikDoku.length === 0, s.eksikDoku);
    t('the action word is OPEN; the choice is DOLLS 1 / 5 / 10', [await metin('bar-spin-word'), await metin('bar-secim-label'), await metinler('bar-secim-opt')], ['OPEN', 'DOLLS', ['1', '5', '10']]);
    const k = s.oyun.kutu, f = o.bolge.free;
    ok('the dolls lie inside the free area the shell reports', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.bebekAlt <= f.y + f.h + 1, { kutu: k, free: f });
    ok('1 doll: the table and the giant doll take >= 74 % of the height (doll top to the bottom)', k.yuzdeY >= 0.74, (k.yuzdeY * 100).toFixed(1) + ' %');
    for (const [i, n] of [[1, 5], [2, 10]]) {
      await p.eval(`${K}.secim(${i})`); await kadar(`SahneOyun.slotlar.length === ${n}`, 4000); await sleep(400);
      const kk = (await sahne()).oyun.kutu;
      ok(n + ' dolls: the table shows ' + n + ' closed dolls; table + dolls >= 74 % of the height', (await p.eval('SahneOyun.slotlar.length')) === n && kk.yuzdeY >= 0.74, (kk.yuzdeY * 100).toFixed(1) + ' %');
    }
    await p.eval(`${K}.secim(0)`); await sleep(300);
    const c = await J('(() => { const c = SahneOyun.casus; return { d: c.durum, sol: c.el.sol.bilek, sag: c.el.sag.bilek, a: c.parca.govde.alpha }; })()');
    ok('the spy stands behind the table, idle, both hands placed', c.d === 'bosta' && c.a === 1 && !!c.sol && !!c.sag, c);
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.shell_open, Object.keys(ev).length]; })()');
    ok('sound: one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function' && ses[1] && ses[2], ses);
    t('shell told the stage its speed and layout', [o.hiz.length > 0, !!o.bolge, o.basla], [true, true, true]);
    t('no warnings from the shell (brand mix, restricted words)', await J(`${K}.test.uyarilar`), []);
    hataYok();
  },

  // the rules page: every section, every picture loads (the release ships only files loaded in a full run), numbers from the report
  async kurallar() {
    yeni(); await ac();
    await p.eval(`${K}.eylem('rules')`);
    ok('rules: the page opens from the shell', await kadar(`${K}.ui.isOpen('rules')`, 5000));
    const tabs = await J(`[...document.querySelectorAll('[data-ui="rules-tab"]')].map(b => b.dataset.sec)`);
    for (const sec of tabs) { await p.eval(`${K}.eylem('rulesTab', { sec: ${JSON.stringify(sec)} })`); await sleep(120); }
    await p.eval(`document.querySelectorAll('[data-ui="rules"] img').forEach(i => { i.loading = 'eager'; })`);
    await kadar(`[...document.querySelectorAll('[data-ui="rules"] img')].every(i => i.complete)`, 10000);
    const im = await J(`[...document.querySelectorAll('[data-ui="rules"] img')].map(i => [(i.getAttribute('src') || '').slice(0, 80), i.complete && i.naturalWidth > 0])`);
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ' img)', tabs.length >= 3 && im.length >= 5 && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 6));
    const tx = await p.eval(`document.querySelector('[data-ui="rules"]').textContent`), r = PK.report.modes;
    const istenen = [r.base.rtp.toFixed(2) + '%', '10,000×', '720×', String(Math.round(r.base.specialRounds.safehouse.oneInDolls)), String(Math.round(r.base.specialRounds.deepcover.oneInDolls).toLocaleString('en-US')), 'Safehouse', 'Deep Cover', 'Red Square', 'Double Agents'];
    ok('rules: the numbers come from the report (RTP, max win, Red Square floor, special round odds)', istenen.every(x => tx.includes(x)), istenen.filter(x => !tx.includes(x)));
    ok('rules: no slot words (spin, reel, scatter, free spins, payline)', !/\b(spins?|reels?|scatters?|free spins|paylines?)\b/i.test(tx), (tx.match(/\b(spins?|reels?|scatters?|free spins|paylines?)\b/ig) || []).slice(0, 5));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async tur() {
    yeni({ force: { base: ID.kayip } }); await ac();
    await spin();
    let d = await durum(), o = await oyun();
    t('losing round: one play request, no end-round, balance = start - bet', [istek('/wallet/play').length, istek('/wallet/end-round').length, d.balance], [1, 0, 999 * S]);
    t('losing round: hooks in order', o.kanca, ['spinStart', 'spinEnd', 'final']);
    t('losing round: the spy is disappointed', (await sahne()).oyun.casus, 'hayal');
    const b = kitap('base', ID.kazanc); mock.ayar({ force: { base: ID.kazanc } });
    await p.eval('window.__oyun.kanca.length = 0'); await spin();
    d = await durum(); o = await oyun();
    t('winning round: hooks in order, the round total reaches the shell', [o.kanca, o.son.win.total, o.son.final.win], [['spinStart', 'win', 'spinEnd', 'final'], b.payoutMultiplier, b.payoutMultiplier]);
    t('winning round: end-round once, balance = RGS, the bar shows the paid amount', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    const e = bebekler(b)[0], s = await sahne();
    t('the doll is opened shell by shell; its label shows the book\'s win', [s.oyun.etiket[0], s.oyun.sayac.kabuk - bebekler(kitap('base', ID.kayip))[0].katmanlar.length], [e.odeme, e.katmanlar.length]);
    t('the live TOTAL x strip shows the round\'s multiplier', await metin('canli-x-value'), (b.payoutMultiplier / 100).toFixed(2) + '×');
    hataYok();
    const kb = kitap('base', ID.kurus);
    yeni({ force: { base: ID.kurus }, minBet: 0.01 * S, stepBet: 0.01 * S, betLevels: [0.01, 0.1, 1, 10].map(v => Math.round(v * S)), defaultBetLevel: 0.01 * S }); await ac(); await spin();
    const beklenen = '$' + (kb.payoutMultiplier / 10000).toFixed(4).replace(/0+$/, '');
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    const bakiye = (await durum()).balance, bBek = '$' + (Math.floor(bakiye / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    t('balance and bet in 2 decimals, cut (' + bBek + ', RGS ' + bakiye / S + ')', [await metin('bar-balance-value'), await metin('bar-bet-value'), bakiye % 10000 !== 0], [bBek, '$0.01', true]);
    hataYok();
  },

  // the count choice: 1 / 5 / 10 dolls = modes base / x5 / x10, the price on the bar, the dolls on the table
  async secim() {
    const b5 = kitap('x5', ID.x5);
    yeni({ force: { x5: ID.x5, x10: ID.x10 } }); await ac();
    t('start: 1 doll (mode base)', [(await durum()).secimMod, await p.eval('SahneOyun.slotlar.length')], ['base', 1]);
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="1"]'); await sleep(500);
    t('5 dolls: mode x5, TOTAL $5.00, five closed dolls on the table', [(await durum()).secimMod, await metin('bar-bet-value'), await p.eval('SahneOyun.slotlar.length'), (await oyun()).secim.pop()], ['x5', '$5.00', 5, [1, 'x5', 'x5_ante']]);
    await spin();
    const d = await durum(), o = await oyun();
    t('5 dolls: one play in mode x5 for 5 x the base bet; balance = RGS', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), d.balance], [['x5:' + S], 995 * S + b5.payoutMultiplier * S / 100]);
    t('5 dolls: every doll opened, its label = its win; the total = the book', [(await sahne()).oyun.etiket, o.son.final.win], [bebekler(b5).map(e => e.odeme), b5.payoutMultiplier]);
    const ca = bebekler(b5).filter(e => e.ciftAjan > 1 && e.odeme > 0).length;
    t('5 dolls: the double agent multiplies on screen (' + ca + ' black doll(s))', (await sahne()).oyun.sayac.ciftAjan, ca);
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="2"]'); await sleep(500);
    t('10 dolls: mode x10, TOTAL $10.00, ten dolls in two rows', [(await durum()).secimMod, await metin('bar-bet-value'), await p.eval('SahneOyun.slotlar.length'), await p.eval('new Set(SahneOyun.slotlar.map(s => s.base)).size')], ['x10', '$10.00', 10, 2]);
    const b10 = kitap('x10', ID.x10); await spin();
    t('10 dolls: one play in mode x10; total = book', [istek('/wallet/play').map(l => l.mode).pop(), (await oyun()).son.final.win], ['x10', b10.payoutMultiplier]);
    const px = await J('SahneOyun.slotlar.filter(s => s.etiket).map(s => +(s.etiket.h * SahneOyun.komp.scale.x * Sahne.yerlesim.k).toFixed(1))');
    ok('10 dolls at 1280x720: every value label number is >= 28 px high (smallest ' + Math.min(...px) + ' px)', px.length > 0 && Math.min(...px) >= 28, px);
    hataYok();
  },

  async ante() {
    const id = ID.x5ante;
    yeni({ force: { x5_ante: id, base: ID.kayip } }); await ac();
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="1"]'); await sleep(200);
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="base_ante"] [data-ui="buy-item-action"]');
    t('Double Agents: confirmation shows the price per round of the chosen count ($7.50)', [await acik('confirm'), await metin('confirm-price')], [true, '$7.50']);
    await tikla('confirm-ok'); await sleep(150);
    t('Double Agents on: it stays on, nothing played yet; TOTAL = $7.50', [(await durum()).feature, istek('/wallet/play').length, await metin('bar-bet-value')], ['base_ante', 0, '$7.50']);
    await p.eval(`${K}.ui.closeAll()`); await spin();
    t('Double Agents: the round is played in mode x5_ante', istek('/wallet/play').map(l => l.mode), ['x5_ante']);
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="0"]'); await sleep(200);
    t('Double Agents stays on when the count changes: 1 doll -> $1.50', [(await durum()).feature, await metin('bar-bet-value')], ['base_ante', '$1.50']);
    await tikla('bar-buy'); await sleep(100); await spin();
    t('one tap switches it off; the next round is a plain 1-doll round', [(await durum()).feature, istek('/wallet/play').map(l => l.mode).pop()], [null, 'base']);
    hataYok();
  },

  // the opening story on the stage: shells, plates, double agent, gold doll, nothing drifts sideways, nothing left behind
  async bebek() {
    const b = kitap('base', ID.ciftAjan), e = bebekler(b)[0];
    yeni({ force: { base: ID.ciftAjan } }); await ac();
    await p.eval(`window.__x = []; Sahne.every(() => { const s = SahneOyun.slotlar[0]; if (s && s.cur && !s.cur.view.destroyed) window.__x.push([s.view.x, s.cur.view.x, s.cur.view.y]); })`);
    await spin();
    const x = await J('window.__x'), s = await sahne();
    const yan = Math.max(...x.map(r => Math.abs(r[1]))), dik = Math.max(...x.map(r => Math.abs(r[2])));
    ok('the doll does not drift: its base stays where it stands while it opens (lateral <= 5 % of its width)', x.length > 10 && new Set(x.map(r => r[0])).size === 1 && yan <= 0.05 * 200, { kare: x.length, yan, dik });
    t('double agent doll: ' + e.katmanlar.length + ' shells opened, x' + e.ciftAjan + ' shown, label = win', [s.oyun.sayac.kabuk, s.oyun.sayac.ciftAjan, s.oyun.etiket[0]], [e.katmanlar.length, 1, e.odeme]);
    const ga = kitap('base', ID.altin), g = bebekler(ga)[0]; mock.ayar({ force: { base: ID.altin } }); await spin();
    t('gold doll: gold outside, ' + g.katmanlar.length + ' shells, label = win', [await p.eval('SahneOyun.slotlar[0].yuz'), (await sahne()).oyun.etiket[0]], ['altin', g.odeme]);
    const v = await J('(() => { const s = SahneOyun.slotlar[0]; return [s.cur.H > s.H0 * 0.55, !!s.cur.view.parent, Sahne.Efekt.durum().parcacik]; })()');
    ok('after the round the innermost doll stands on the table, readable (>= 55 % of the first size), no particle left', v[0] && v[1] && v[2] === 0, v);
    hataYok();
  },

  // the special rounds won on the table: microfilm, the stage's own entry (no free-spin card), the FILE counter, the round total
  async ozel() {
    for (const [ad, id, kind] of [['Safehouse', ID.safehouse, 'safehouse'], ['Deep Cover', ID.deepcover, 'deepcover'], ['Red Square', ID.redsquare, 'redsquare'], ['Safehouse -> Red Square chain', ID.zincir, 'redsquare']]) {
      const b = kitap('base', id), ev = b.events, son = ev.filter(e => e.type === 'ozelBitti').pop(), sonBebek = ev.filter(e => e.type === 'bebek').pop();
      yeni({ force: { base: id }, balance: 100000 * S }); await ac();
      await p.eval(`window.__ozel = []; window.__dos = []; Sahne.every(() => { const o = Sahne.test.durum().oyun; window.__ozel.push(o.ozel); if (o.dosya) window.__dos.push(o.dosya); })`);
      await spin();
      const o = await oyun(), s = await sahne(), oz = new Set((await J('window.__ozel')).filter(Boolean)), dos = await J('window.__dos');
      const kinds = ev.filter(e => e.type === 'ozelBasla').map(e => e.kind);
      ok(ad + ': microfilm came out on the table and every special round of the book was played on the stage (' + kinds.join(' > ') + ')', s.oyun.sayac.mikrofilm >= 1 && kinds.every(k => oz.has(k)) && s.oyun.sayac.olay.ozelBasla === kinds.length, { mf: s.oyun.sayac.mikrofilm, oz: [...oz], kinds });
      ok(ad + ': the FILE counter ran up to the book\'s last FILE (x' + sonBebek.dosya + ')', dos.length > 0 && Math.max(...dos) === sonBebek.dosya, { max: Math.max(...dos), son: sonBebek.dosya });
      t(ad + ': no free-spin style card (owner, 1 Dec): no bonusStart / bonusEnd; ozelTur / ozelTurBitti once per special round (kit 1.0.1); the total = the book', [o.kanca.includes('bonusStart'), o.kanca.includes('bonusEnd'), o.kanca.filter(k => k === 'ozelTur').length, o.kanca.filter(k => k === 'ozelTurBitti').length, o.son.final.win, (await durum()).balance], [false, false, kinds.length, kinds.length, b.payoutMultiplier, 99999 * S + b.payoutMultiplier * S / 100]);
      ok(ad + ': the special round\'s win (x' + son.win / 100 + ') reached the live total', o.son.win && o.son.win.total === b.payoutMultiplier, o.son.win);
      t(ad + ': the room light is back to normal afterwards', [s.oyun.ozel, await p.eval('SahneOyun.durum.ozel')], [null, null]);
      if (kind === 'redsquare') ok(ad + ': Red Square: 8 gold dolls, at least ' + PK.report.rsFloorRule + 'x', ev.filter(e => e.type === 'masa' && e.gameType === 'redsquare')[0].bebekler.every(x => x.altin) && son.win >= PK.report.rsFloorRule * 100, son.win / 100);
      hataYok();
    }
  },

  async alim() {
    for (const [mod, fiyat] of [['safehouse', 100], ['deepcover', 300]]) {
      const b = kitap(mod, ALIM[mod]);
      yeni({ force: { [mod]: b.id } }); await ac();
      await tikla('bar-buy');
      t(mod + ': feature menu with the game\'s cards, prices = bet x cost', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')], [true, ['base_ante:toggle', 'safehouse:buy', 'deepcover:buy'], ['$1.50', '$100.00', '$300.00']]);
      await tiklaSec(`[data-ui="buy-item"][data-id="${mod}"] [data-ui="buy-item-action"]`);
      t(mod + ': confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$' + fiyat + '.00', 0]);
      await tikla('confirm-ok'); await sleep(200); await bosta();
      const o = await oyun(), d = await durum(), s = await sahne();
      t(mod + ': one play in mode ' + mod + ' at the base bet, played on the stage (8 dolls, its own light)', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), s.oyun.sayac.olay.ozelBasla >= 1, s.oyun.sayac.olay.bebek >= 8], [[mod + ':' + S], [mod], true, true]);
      t(mod + ': balance = 1000 - ' + fiyat + ' + payout (every buy wins something: x' + b.payoutMultiplier / 100 + ')', [d.balance, b.payoutMultiplier > 0], [(1000 - fiyat) * S + b.payoutMultiplier * S / 100, true]);
      hataYok();
    }
  },

  async maks() {
    yeni({ force: { base: ID.maks }, balance: 100000 * S }); await ac({ hizli: 0, sahneHiz: 12 });
    await spin();
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.final.win, d.balance], [true, E.WINCAP, 100000 * S - S + E.WINCAP * S / 100]);
    ok('max win: the shell\'s MAX WIN card ran', (await J(`${K}.test.olaylar`)).some(x => x[0] === 'an' && x[1] === 'bigwin'));
    hataYok();
  },

  async otomatik() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    await p.eval(`${K}.otomatik(3)`); await bosta();
    t('autoplay: three rounds, three play requests, then idle', [istek('/wallet/play').length, (await oyun()).rounds.length, (await durum()).auto], [3, 3, 0]);
    yeni({ force: { base: ID.safehouse }, balance: 100000 * S }); await ac();
    await p.eval(`${K}.otomatik(5, { stopOnBonus: true })`); await bosta();
    t('autoplay with "stop on a special round": the Safehouse round ends the autoplay (hooks.ozelTur)', [istek('/wallet/play').length, (await durum()).auto], [1, 0]);
    hataYok();
  },

  // round length at real speed: normal 2-6 s, turbo <= 2 s (x5 with a double agent and a 3+ shell doll)
  async turbo() {
    yeni({ force: { x5: ID.x5, base: ID.kucuk } }); await ac({ sahneHiz: 1 });
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="1"]'); await sleep(300);
    let t0 = Date.now(); await spin(); const normal = Date.now() - t0;
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="0"]'); await sleep(300);
    t0 = Date.now(); await spin(); const bir = Date.now() - t0;
    await tikla('bar-turbo'); await tikla('bar-turbo');
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="1"]'); await sleep(300);
    t0 = Date.now(); await spin(); const hizli = Date.now() - t0;
    const o = await oyun(); OLC.tur = { normal5: normal, normal1: bir, turbo5: hizli };
    ok('normal speed: a round takes 2-6 s (5 dolls ' + normal + ' ms, 1 doll ' + bir + ' ms)', normal >= 1500 && normal <= 6000 && bir <= 6000, { normal, bir });
    ok('turbo: the stage is told the speed; a 5-doll round <= 2 s (' + hizli + ' ms)', o.hiz.some(h => h[1] === 2) && hizli <= 2000, { hizli, hiz: o.hiz.slice(-2) });
    await p.eval(`localStorage.clear()`);
    hataYok();
  },

  async slam() {
    yeni({ force: { x5: ID.x5 } }); await ac({ sahneHiz: 1 });
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="1"]'); await sleep(300);
    let t0 = Date.now(); await spin(); const tam = Date.now() - t0;
    t0 = Date.now(); p.eval(`${K}.spin()`); await sleep(350); const r = await p.eval(`${K}.dur()`); await bosta(); const kisa = Date.now() - t0;
    const o = await oyun(); OLC.slam = { tam, kisa };
    ok('slam stop: the round ends at once (the stage is told once)', o.slam === 1 && kisa < tam - 500, { tam, kisa, slam: o.slam, r });
    t('after a slam the clock is back to normal; the labels still show the book', [await J('[Sahne.saat.slamming, Sahne.saat.skipping]'), (await sahne()).oyun.etiket], [[false, false], bebekler(kitap('x5', ID.x5)).map(e => e.odeme)]);
    // a slam inside a special round shortens it as well
    yeni({ force: { base: ID.safehouse } }); await ac({ sahneHiz: 1 });
    t0 = Date.now(); p.eval(`${K}.spin()`); await kadar('SahneOyun.durum.ozel', 30000); await sleep(400); await p.eval(`${K}.dur()`); await bosta(); const oz = Date.now() - t0;
    ok('slam in a Safehouse: it finishes fast (' + oz + ' ms) and pays the book', oz < 9000 && (await oyun()).son.final.win === kitap('base', ID.safehouse).payoutMultiplier, oz);
    hataYok();
  },

  async replay() {
    const b = kitap('base', ID.kazanc);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.kazanc, amount: 2 * S, currency: 'USD', sessionID: null });
    t('replay: the card is up before anything plays; six rows', [await acik('replay'), (await oyun()).rounds.length, await J(`[...document.querySelectorAll('[data-ui="replay-row"]')].map(e => e.dataset.row)`)], [true, 0, ['mode', 'bet', 'cost', 'real', 'pm', 'win']]);
    const satir = await metinler('replay-row');
    ok('replay: amounts not rounded (bet $2, win $' + (2 * b.payoutMultiplier / 100) + ')', satir.some(x => x.includes('$2.00')) && satir.some(x => x.includes('$' + para(2 * b.payoutMultiplier * S / 100, true))), satir);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000);
    const o = await oyun();
    t('replay: the recorded round is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, (await sahne()).oyun.etiket], [[b.payoutMultiplier], 0, 0, bebekler(b).map(e => e.odeme)]);
    hataYok();
  },

  async social() {
    yeni({ currency: 'XGC', force: { base: ID.kazanc } }); await ac({ social: 'true', currency: 'XGC' });
    await spin(); await tikla('bar-buy');
    t('social mode: mode names clean and the shell finds no restricted word in any game text', [await metinler('buy-item-name'), await J(`${K}.test.uyarilar`)], [['Double Agents', 'Safehouse', 'Deep Cover'], []]);
    await p.eval(`${K}.ui.closeAll()`);
    const r = await J('Kabuk.sosyalTara()');
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), taranan: r.taranan, not: r.not });
    hataYok();
  },

  async buyuk() {
    const b = kitap('base', ID.buyuk);
    yeni({ force: { base: ID.buyuk } }); await ac({ hizli: 0, sahneHiz: 10 });
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the shell\'s card opens for a ' + b.payoutMultiplier / 100 + 'x round', await kadar(`${K}.ui.isOpen('bigwin')`, 40000));
    const s = await sahne();
    ok('big win: the stage celebrates behind the card (rays + coin fountain), the spy reacts', s.oyun.kutlama === true && s.oyun.sayac.kutlama >= 1 && s.oyun.casus === 'buyuk', [s.oyun.sayac.kutlama, s.oyun.casus]);
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const s2 = await sahne(), d = await durum();
    t('big win: the celebration ends with the card; the amount is the RGS\'s', [s2.oyun.kutlama, d.balance, await metin('bar-win-value')], [false, 999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { base: ID.kazanc } }); await ac(); await p.size(1280, 721, false); await sleep(500);      // a throwaway resize: the first one after a load can be dropped
    for (const [w, h] of [[390, 844], [400, 225], [1920, 1080], [1280, 720]]) {
      let tuttu = false; for (let k = 0; k < 8 && !tuttu; k++) { await sleep(300 + 200 * k); await p.size(w, h, false); tuttu = await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 3000); }      // the first resize after a load can be dropped (cdp)
      await sleep(400);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free, y = await J('Sahne.yerlesim');
      ok(w + 'x' + h + ': the dolls follow the free area; nothing scrolls', k.x >= f.x - 2 && k.y >= f.y - 2 && k.x + k.w <= f.x + f.w + 2 && k.bebekAlt <= f.y + f.h + 2 && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { layout: y.layout, kutu: [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round) });
    }
    await spin();
    ok('a round still plays after the resizes', (await oyun()).rounds.length === 1);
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
    yeni({ force: { base: ID.safehouse } }); await ac();
    await spin(); mock.ayar({ force: { base: ID.kazanc } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(600);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), n = await p.eval('SahneOyun.komp.children.reduce((a, c) => a + c.children.length, 0)');
    ok('after six rounds: no particle left, the stage does not grow (komp children ' + n + ')', e.parcacik === 0 && n < 60, { parcacik: e.parcacik, etkin: e.etkin, n });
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
