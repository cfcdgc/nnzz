#!/usr/bin/env node
/* Behaviour checks of Porcelain Panic on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8782] [--yavas]
   Groups: kurulum acilis kurallar tur secim olaylar taht alim maks otomatik turbo slam replay social buyuk boyut hata temizlik
   Rounds are never searched by spinning: ids come from the demo pack's examples (game/demo-pack.js, OYUN_PAKET.ornekler) or the
   engine finds an id with the wanted shape (event names of math/OLAYLAR.md); the mock RGS is told to deal it.
   Output: qa/checks/checks.json (+ ozet.txt, sunulan.json); exit code 1 when a check failed. One headless browser (kits/tools/cdp.js).
   Adapted from MatryoshkaAgent/tools/checks.js (same helpers; groups rewritten for the run's events). */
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
const adimlar = (b, tur) => b.events.filter(e => e.type === 'adim' && (!tur || e.tur === tur));
// the totals the number goes through: every event that changes x (raf, vazo, catlak, taht), in the book's order
const xSira = b => { const out = []; let x = 0; for (const e of b.events) if (typeof e.x === 'number' && e.x !== x && (e.type === 'adim' || e.type === 'taht')) { out.push(e.x); x = e.x; } return out; };
const PK = paket(), OR = (PK && PK.ornekler) || {};
const ID = {
  kayip: OR.angry && OR.angry.kayip, kazanc: OR.angry && OR.angry.kazanc, teyze: OR.angry && OR.angry.teyzeGecti, taht: OR.angry && OR.angry.taht_x5,
  maks: OR.angry && OR.angry.maks, calm: OR.calm && OR.calm.kazanc, raging: OR.raging && OR.raging.kazanc, stampede: OR.stampede && OR.stampede.kazanc,
  kurus: kimlikBul('angry', b => b.payoutMultiplier > 0 && b.payoutMultiplier % 100 !== 0 && b.payoutMultiplier < 300 && !b.events.some(e => e.type === 'taht')),
  buyuk: kimlikBul('angry', b => b.payoutMultiplier >= 2500 && b.payoutMultiplier < 9000, 4000),
  orta: kimlikBul('angry', b => b.payoutMultiplier > 0 && b.payoutMultiplier < 1000 && b.events.filter(e => e.type === 'adim').length === 6 && !b.events.some(e => e.type === 'taht')),
  muzlu: kimlikBul('angry', b => adimlar(b, 'muz').length >= 1 && adimlar(b, 'catlak').length >= 1 && adimlar(b, 'vazo').length >= 1 && b.events.length < 22),
};
const ALIM = { stampede: ID.stampede };

const GRUPLAR = {
  async kurulum() {
    t('engine.js and game/engine.js are the same file', sha(path.join(ROOT, 'engine.js')), sha(path.join(GAME, 'engine.js')));
    const surum = JSON.parse(fs.readFileSync(path.join(GAME, 'ui', 'SURUM.json'), 'utf8')), src = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8');
    t('one brand: tools/ayar.json, game/ui/SURUM.json (the kit core), Oyun.MARKA', [surum.marka, (src.match(/const MARKA = '([a-z]+)'/) || [])[1]], [AYAR.marka, AYAR.marka]);
    const eski = Object.entries(surum.dosyalar).filter(([rel, h]) => { const kaynak = rel.startsWith('gorunum/') ? path.join(KITS, 'asteraburst-ui', 'v1', rel.slice(8)) : rel.startsWith('ses/') ? path.join(KITS, 'asteraburst-ui', 'ses', rel.slice(4)) : path.join(KITS, 'ui-core', rel); return !fs.existsSync(kaynak) || sha(kaynak) !== h || !fs.existsSync(path.join(GAME, 'ui', rel)) || sha(path.join(GAME, 'ui', rel)) !== h; }).map(x => x[0]);
    ok('game/ui is a byte copy of the current AsteraBurst kit (core + UI sounds)', eski.length === 0, eski.slice(0, 6));
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    const idx = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8'), skin = fs.readFileSync(path.join(GAME, 'gorunum', 'skin.js'), 'utf8');
    ok('the game\'s own painted skin is loaded (game/gorunum, ad porselen), not the kit bar', /'gorunum\/skin\.css'/.test(idx) && /'gorunum\/skin\.js'/.test(idx) && /ad: 'porselen'/.test(skin) && !/UI \+ 'gorunum\//.test(idx));
    const boya = ['panel', 'cam', 'tus', 'charge', 'charge-koyu', 'pelerin', 'halka', 'halka-on', 'sekme', 'face-calm', 'face-angry', 'face-raging', 'rakam'].filter(n => !fs.existsSync(path.join(GAME, 'gorunum', 'boya', n + '.webp')));
    ok('every painted bar piece is there (game/gorunum/boya)', boya.length === 0, boya);
    ok('no second brand folder, no template leftovers (assets/semboller, maskot.json)', !fs.readdirSync(GAME).some(d => /^ui-/.test(d)) && !fs.existsSync(path.join(GAME, 'assets', 'semboller')) && !fs.existsSync(path.join(GAME, 'assets', 'maskot.json')));
    const a = JSON.stringify(kitap('angry', ID.kazanc)), b = JSON.stringify(kitap('angry', ID.kazanc));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = kitap(m, E.katmanlar(m)[0].taban + i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    const bilinen = new Set(['kosu', 'bolum', 'adim', 'dur', 'taht', 'wincap', 'finalWin']), sahneSrc = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8');
    const turler = new Set(), adimT = new Set(); for (const m of Object.keys(E.MODES)) for (const L of E.katmanlar(m)) for (let i = 1; i <= 60; i++) for (const e of kitap(m, L.taban + i).events) { turler.add(e.type); if (e.type === 'adim') adimT.add(e.tur); }
    ok('every event type of the engine has a stage handler (math/OLAYLAR.md)', [...turler].every(x => bilinen.has(x) && new RegExp('\\b' + x + '\\(e').test(sahneSrc)), [...turler]);
    ok('every step kind is staged (raf, vazo, catlak, muz, teyze)', [...adimT].every(x => new RegExp("e\\.tur === '" + x + "'").test(sahneSrc)), [...adimT]);
    t('4 modes: Calm, Angry, Raging (1 each) and the Stampede (100)', Object.entries(E.MODES).map(([k, v]) => k + ':' + v.cost).sort(), ['angry:1', 'calm:1', 'raging:1', 'stampede:100']);
    ok('test ids found (demo pack examples + engine search)', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => { try { E.katmanOf(m, id); return true; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const dok = (sahneSrc.match(/const DOKULAR = \[([\s\S]*?)\]\s*\.concat/) || [])[1] || '', adlar = (dok.match(/'([a-z0-9_\-\/.]+)'/g) || []).map(x => x.slice(1, -1));
    const yok = adlar.filter(n => !fs.existsSync(path.join(GAME, 'assets', 'art', /\.(jpg|webp)$/.test(n) ? n : n + '.webp')));
    ok('every texture the stage lists is in game/assets/art', adlar.length > 30 && yok.length === 0, yok);
  },

  async acilis() {
    yeni(); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable, the game\'s painted skin is loaded', [d.faz, await p.eval('Arayuz.gorunum.son'), await p.eval('!!document.querySelector(".ui-skin-porselen .pp-charge")')], ['oyun', 'porselen', true]);
    t('balance and the bet come from the RGS (BET $1.00)', [d.balance, d.bet, await metin('bar-balance-value'), await metin('bar-bet-value')], [1000 * S, S, '$1,000.00', '$1.00']);
    ok('one WebGL canvas under the shell; no missing texture', await p.eval('document.querySelectorAll("canvas.sahne-tuval").length === 1 && !!Sahne.app.renderer') && s.eksikDoku.length === 0, s.eksikDoku);
    t('the action word is CHARGE; the choice is TEMPER: CALM / ANGRY / RAGING, Angry first', [await metin('bar-spin-word'), await metin('bar-secim-label'), await metinler('bar-secim-opt'), d.secimMod], ['CHARGE', 'TEMPER', ['CALM', 'ANGRY', 'RAGING'], 'angry']);
    const k = s.oyun.kutu, f = o.bolge.free;
    ok('the bull stands inside the free area, the number over him too', k.x + k.w * 0.5 >= f.x && k.x + k.w * 0.5 <= f.x + f.w && k.y >= f.y - 1 && k.alt <= f.y + f.h + 2 && k.sayi.y >= f.y - 1 && k.sayi.y + k.sayi.h <= k.y + k.h * 0.15, { kutu: k, free: f });
    ok('the bull is big (K2: 35-45 % of the window height; >= 30 %)', k.h / k.pencere[1] >= 0.3, (100 * k.h / k.pencere[1]).toFixed(1) + ' %');
    ok('the live number is large and readable (>= 40 px high at 1280x720)', k.sayi.h >= 40, k.sayi.h);
    t('waiting: the bull paws (paw pose), the shopkeeper sweeps, shelves stand', [s.oyun.boga.durum, s.oyun.teyze, s.oyun.raf > 2], ['bosta', 'bosta', true]);
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.crash_cups, Object.keys(ev).length]; })()');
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
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ' img)', tabs.length >= 3 && im.length >= 5 && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 6));
    const tx = await p.eval(`document.querySelector('[data-ui="rules"]').textContent`), r = PK.report.modes;
    const istenen = [r.angry.rtp.toFixed(2) + '%', '10,000×', '24 steps', '3 times', 'Grand Ming Vase', 'Stampede', 'Teacups', 'Imperial Hall', 'halved', String(Math.round(r.angry.reach.reachOneIn.throne))];
    ok('rules: the numbers come from the report (RTP, max win, throne odds, Stampede lives)', istenen.every(x => tx.includes(x)), istenen.filter(x => !tx.includes(x)));
    ok('rules: no slot words (spin, reel, scatter, free spins, payline)', !/\b(spins?|reels?|scatters?|free spins|paylines?)\b/i.test(tx), (tx.match(/\b(spins?|reels?|scatters?|free spins|paylines?)\b/ig) || []).slice(0, 5));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async tur() {
    yeni({ force: { angry: ID.kayip } }); await ac();
    await spin();
    let d = await durum(), o = await oyun();
    t('losing run: one play request, no end-round, balance = start - bet', [istek('/wallet/play').length, istek('/wallet/end-round').length, d.balance], [1, 0, 999 * S]);
    t('losing run: hooks in order', o.kanca, ['spinStart', 'spinEnd', 'final']);
    t('losing run: the shopkeeper stopped him, he sits dazed', [(await sahne()).oyun.boga.durum, (await sahne()).oyun.sayac.dur >= 1], ['sersem', true]);
    const b = kitap('angry', ID.kazanc); mock.ayar({ force: { angry: ID.kazanc } });
    await p.eval('window.__oyun.kanca.length = 0'); await spin();
    d = await durum(); o = await oyun();
    const w = o.kanca.filter(k => k === 'win').length;
    t('winning run: hooks in order (spinStart, win per change of the total, spinEnd, final)', [o.kanca[0], o.kanca.slice(-2), w, o.son.final.win], ['spinStart', ['spinEnd', 'final'], xSira(b).length, b.payoutMultiplier]);
    t('winning run: end-round once, balance = RGS, the bar shows the paid amount', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    t('the number over the bull ends on the book\'s total; the live TOTAL x strip too', [(await sahne()).oyun.sayi, await metin('canli-x-value')], [b.payoutMultiplier, (b.payoutMultiplier / 100).toFixed(2) + '×']);
    hataYok();
    const kb = kitap('angry', ID.kurus);
    yeni({ force: { angry: ID.kurus }, minBet: 0.01 * S, stepBet: 0.01 * S, betLevels: [0.01, 0.1, 1, 10].map(v => Math.round(v * S)), defaultBetLevel: 0.01 * S }); await ac(); await spin();
    const beklenen = '$' + (kb.payoutMultiplier / 10000).toFixed(4).replace(/0+$/, '');
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    const bakiye = (await durum()).balance, bBek = '$' + (Math.floor(bakiye / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    t('balance and bet in 2 decimals, cut (' + bBek + ')', [await metin('bar-balance-value'), await metin('bar-bet-value')], [bBek, '$0.01']);
    hataYok();
  },

  // the temper: Calm / Raging = modes calm / raging, one base bet each; the track shows the face
  async secim() {
    yeni({ force: { calm: ID.calm, raging: ID.raging } }); await ac();
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="0"]'); await sleep(300);
    t('Calm: mode calm, BET stays $1.00, the stage knows (track face)', [(await durum()).secimMod, await metin('bar-bet-value'), (await sahne()).oyun.ofke, (await oyun()).secim.pop()], ['calm', '$1.00', 'calm', [0, 'calm']]);
    await spin();
    t('Calm: one play in mode calm for the base bet; total = book', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), (await oyun()).son.final.win], [['calm:' + S], kitap('calm', ID.calm).payoutMultiplier]);
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="2"]'); await sleep(300);
    await spin();
    t('Raging: one play in mode raging; total = book; he ran at 15 frames a second', [istek('/wallet/play').map(l => l.mode).pop(), (await oyun()).son.final.win], ['raging', kitap('raging', ID.raging).payoutMultiplier]);
    hataYok();
  },

  // every event staged as the book says, the number in the book's order
  async olaylar() {
    for (const [ad, id] of [['kazanc', ID.kazanc], ['muz+catlak+vazo', ID.muzlu], ['teyze', ID.teyze]]) {
      const b = kitap('angry', id);
      yeni({ force: { angry: id } }); await ac();
      await p.eval(`window.__x = []; window.__kare = new Set(); Sahne.every(() => { const o = Sahne.test.durum().oyun; if (o.sayi !== window.__x[window.__x.length - 1]) window.__x.push(o.sayi); if (o.boga && o.boga.durum === 'kos') window.__kare.add(o.boga.kare); }, { ambient: false })`);
      await spin();
      const s = (await sahne()).oyun, c = s.sayac, x = (await J('window.__x')).filter(v => v !== null), kare = await J('[...window.__kare]');
      const say = tur => adimlar(b, tur).length;
      t(ad + ': every step staged (shelves broken = raf + vazo, gold vases, cracked plates, bananas, auntie passed, stops)', [c.kirik, c.vazo, c.catlak, c.muz, c.teyzeGecti, c.dur],
        [say('raf') + say('vazo'), say('vazo'), say('catlak'), say('muz'), say('teyze'), b.events.filter(e => e.type === 'dur').length]);
      t(ad + ': sections entered = bolum events; arches passed', c.bolum, b.events.filter(e => e.type === 'bolum').length);
      const xs = xSira(b), seen = x.filter((v, i) => i === 0 || v !== x[i - 1]);
      ok(ad + ': the number visits the book\'s totals in order (' + xs.map(v => v / 100).join(' > ') + ')', xs.every(v => seen.includes(v)) && xs.every((v, i) => i === 0 || seen.lastIndexOf(v) >= seen.indexOf(xs[i - 1])), { book: xs, shown: seen.slice(0, 30) });
      ok(ad + ': the gallop cycle ran through the painted frames (>= 5 of 6 seen at 6x game speed; ' + c.kare + ' frame changes)', kare.length >= 5 && c.kare >= 12, [kare, c.kare]);
      ok(ad + ': coins flew for the shelves, stamps for the gold vases and plates', c.sikke === say('raf') && c.damga >= say('vazo') + say('catlak'), [c.sikke, c.damga]);
      hataYok();
    }
  },

  async taht() {
    const b = kitap('angry', ID.taht), te = b.events.find(e => e.type === 'taht');
    yeni({ force: { angry: ID.taht } }); await ac();
    await spin();
    const s = (await sahne()).oyun, o = await oyun();
    t('throne: 24 steps, the Grand Ming Vase broken, the stamp x' + te.carpan + ', the total = book, he rears up in victory', [s.sayac.taht, s.sayac.bolum, s.sayi, o.son.final.win, s.boga.poz], [1, 4, b.payoutMultiplier, b.payoutMultiplier, 'zafer']);
    hataYok();
  },

  async alim() {
    const b = kitap('stampede', ALIM.stampede), duruslar = b.events.filter(e => e.type === 'dur');
    yeni({ force: { stampede: b.id } }); await ac();
    await tikla('bar-buy');
    t('FEATURES menu: one card, Stampede, price = 100 x bet', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')], [true, ['stampede:buy'], ['$100.00']]);
    await tiklaSec('[data-ui="buy-item"][data-id="stampede"] [data-ui="buy-item-action"]');
    t('Stampede: confirmation before anything is played', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$100.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum(), s = (await sahne()).oyun;
    t('Stampede: one play in mode stampede at the base bet; no free-spin card; ozelTur / ozelTurBitti once', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.kanca.includes('bonusStart'), o.kanca.filter(k => k === 'ozelTur').length, o.kanca.filter(k => k === 'ozelTurBitti').length], [['stampede:' + S], false, 1, 1]);
    t('Stampede: ' + duruslar.length + ' stops, the red cape got him up ' + (duruslar.length - 1) + ' times; balance = 1000 - 100 + payout (x' + b.payoutMultiplier / 100 + ')', [s.sayac.dur, s.sayac.pelerin, d.balance], [duruslar.length, duruslar.filter(e => e.can > 0).length, 900 * S + b.payoutMultiplier * S / 100]);
    hataYok();
  },

  async maks() {
    yeni({ force: { angry: ID.maks }, balance: 100000 * S }); await ac({ hizli: 0, sahneHiz: 14 });
    await spin();
    const o = await oyun(), d = await durum();
    t('max win: a natural run reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.final.win, d.balance], [true, E.WINCAP, 100000 * S - S + E.WINCAP * S / 100]);
    ok('max win: the shell\'s MAX WIN card ran', (await J(`${K}.test.olaylar`)).some(x => x[0] === 'an' && x[1] === 'bigwin'));
    hataYok();
  },

  async otomatik() {
    yeni({ force: { angry: ID.kazanc } }); await ac();
    await p.eval(`${K}.otomatik(3)`); await bosta();
    t('autoplay: three runs, three play requests, then idle; the shop is reset to its door between runs', [istek('/wallet/play').length, (await oyun()).rounds.length, (await durum()).auto, (await sahne()).oyun.sayac.gecis], [3, 3, 0, 2]);
    hataYok();
  },

  // run length at real speed: normal 2-6 s for an average run, the fast modes <= 2 s
  async turbo() {
    yeni({ force: { angry: ID.orta } }); await ac({ sahneHiz: 1 });
    let t0 = Date.now(); await spin(); const normal = Date.now() - t0;
    await tikla('bar-turbo'); await tikla('bar-turbo');
    t0 = Date.now(); await spin(); const hizli = Date.now() - t0;
    const o = await oyun(); OLC.tur = { normal6: normal, turbo6: hizli };
    ok('normal speed: an average run (6 steps) takes 2-6 s (' + normal + ' ms)', normal >= 2000 && normal <= 6000, normal);
    ok('super turbo: the stage is told the speed; the same run <= 2 s (' + hizli + ' ms)', o.hiz.some(h => h[1] === 2) && hizli <= 2000, { hizli, hiz: o.hiz.slice(-2) });
    await p.eval(`localStorage.clear()`);
    hataYok();
  },

  async slam() {
    yeni({ force: { angry: ID.taht } }); await ac({ sahneHiz: 1 });
    const t0 = Date.now(); p.eval(`${K}.spin()`); await sleep(600); const r = await p.eval(`${K}.dur()`); await bosta(); const kisa = Date.now() - t0;
    const o = await oyun(); OLC.slam = { kisa };
    ok('slam stop: a 24-step throne run ends fast (' + kisa + ' ms) and pays the book', o.slam === 1 && kisa < 7000 && o.son.final.win === kitap('angry', ID.taht).payoutMultiplier, { kisa, slam: o.slam, r });
    t('after a slam the clock is back to normal', await J('[Sahne.saat.slamming, Sahne.saat.skipping]'), [false, false]);
    hataYok();
  },

  async replay() {
    const b = kitap('angry', ID.kazanc);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'angry', event: ID.kazanc, amount: 2 * S, currency: 'USD', sessionID: null });
    t('replay: the card is up before anything plays; six rows', [await acik('replay'), (await oyun()).rounds.length, await J(`[...document.querySelectorAll('[data-ui="replay-row"]')].map(e => e.dataset.row)`)], [true, 0, ['mode', 'bet', 'cost', 'real', 'pm', 'win']]);
    const satir = await metinler('replay-row');
    ok('replay: amounts not rounded (bet $2, win $' + (2 * b.payoutMultiplier / 100) + ')', satir.some(x => x.includes('$2.00')) && satir.some(x => x.includes('$' + para(2 * b.payoutMultiplier * S / 100, true))), satir);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000);
    const o = await oyun();
    t('replay: the recorded run is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, (await sahne()).oyun.sayi], [[b.payoutMultiplier], 0, 0, b.payoutMultiplier]);
    hataYok();
  },

  async social() {
    yeni({ currency: 'XGC', force: { angry: ID.kazanc } }); await ac({ social: 'true', currency: 'XGC' });
    await spin(); await tikla('bar-buy');
    t('social mode: mode names clean and the shell finds no restricted word in any game text', [await metinler('buy-item-name'), await J(`${K}.test.uyarilar`)], [['Stampede'], []]);
    await p.eval(`${K}.ui.closeAll()`);
    const r = await J('Kabuk.sosyalTara()');
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), taranan: r.taranan, not: r.not });
    hataYok();
  },

  async buyuk() {
    const b = kitap('angry', ID.buyuk);
    yeni({ force: { angry: ID.buyuk } }); await ac({ hizli: 0, sahneHiz: 12 });
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the shell\'s card opens for a ' + b.payoutMultiplier / 100 + 'x run', await kadar(`${K}.ui.isOpen('bigwin')`, 60000));
    const s = await sahne();
    ok('big win: the stage celebrates behind the card (rays + coin fountain), the bull rears up', s.oyun.kutlama === true && s.oyun.sayac.kutlama >= 1 && ['zafer', 'sersem'].includes(s.oyun.boga.poz), [s.oyun.sayac.kutlama, s.oyun.boga.poz]);
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const s2 = await sahne(), d = await durum();
    t('big win: the celebration ends with the card; the amount is the RGS\'s', [s2.oyun.kutlama, d.balance, await metin('bar-win-value')], [false, 999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { angry: ID.kazanc } }); await ac(); await p.size(1280, 721, false); await sleep(500);
    for (const [w, h] of [[390, 844], [400, 225], [800, 450], [1920, 1080], [1280, 720]]) {
      let tuttu = false; for (let k = 0; k < 8 && !tuttu; k++) { await sleep(300 + 200 * k); await p.size(w, h, false); tuttu = await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 3000); }
      await sleep(500);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free;
      ok(w + 'x' + h + ': the bull and his number are inside the free area; nothing scrolls', k.x + k.w / 2 >= f.x && k.x + k.w / 2 <= f.x + f.w && k.sayi.y >= f.y - 2 && k.alt <= f.y + f.h + 4 && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'),
        { kutu: [k.x, k.y, k.w, k.h, k.alt].map(Math.round), sayi: k.sayi, free: [f.x, f.y, f.w, f.h].map(Math.round) });
    }
    await spin();
    ok('a run still plays after the resizes', (await oyun()).rounds.length === 1);
    hataYok();
  },

  async hata() {
    const b = kitap('angry', ID.kazanc);
    yeni({ force: { angry: ID.kazanc } }); await ac({ patla: 1 });
    await spin();
    const d = await durum();
    t('the stage breaks mid-round: the round is still closed at the RGS and paid', [d.fatal || null, istek('/wallet/end-round').length, d.balance], [null, 1, 999 * S + b.payoutMultiplier * S / 100]);
    p.errors.length = 0;
    yeni({ failPlay: 'ERR_IPB', force: { angry: ID.kazanc } }); await ac(); await spin();
    t('a refused play is not sent again and nothing is played', [istek('/wallet/play').length, (await oyun()).rounds.length], [1, 0]);
    p.errors.length = 0;
  },

  async temizlik() {
    yeni({ force: { angry: ID.taht } }); await ac();
    await spin(); mock.ayar({ force: { angry: ID.kazanc } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(2500);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), n = await p.eval('SahneOyun.dunya.children.reduce((a, c) => a + c.children.length, 0)');
    ok('after six runs: the world does not grow (world children ' + n + '), few particles left (' + e.parcacik + ')', n < 120 && e.parcacik < 120, { parcacik: e.parcacik, n, raf: s.oyun.raf, nesne: s.oyun.nesne });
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
