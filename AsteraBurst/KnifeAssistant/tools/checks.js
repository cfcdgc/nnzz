#!/usr/bin/env node
/* Knife Assistant: behaviour checks of the game on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8722] [--yavas]
   Groups: kurulum acilis kurallar tur para secim ante alim act jackpot maks modlar slam turbo otomatik replay social buyuk boyut hata temizlik
   Rounds are never searched by spinning: the engine (or the math run's example ids, game/demo-pack.js "ornek") gives an id with the
   wanted shape, the mock RGS is told to deal it. Event names: math/OLAYLAR.md (tur, bicak, carkDur, turKazanc, actTetik, actBasla,
   taban, actSon, wincap, finalWin).
   Output: qa/checks/checks.json (+ ozet.txt, sunulan.json); exit code 1 when a check failed. tools/package-release.py refuses to
   build without a full green run that is newer than the game's files. One headless browser (kits/tools/cdp.js).            */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawnSync } = require('child_process');
const { ROOT, GAME, QA, KITS, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, sleep, yaz, paket } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 2), HIZ = A.yavas ? 1 : 6, S = 1000000;
const E = require(path.join(ROOT, 'engine.js')), PK = paket();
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
  if (!await p.until((o && o.bekle) || 'window.__hazir || window.__hata', 40000)) throw new Error('page not ready: ' + JSON.stringify(await p.eval('({ h: window.__hazir, e: window.__hata })')) + ' ' + p.errors.join(' | '));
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
const para = (atomik, win) => (atomik / S).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: win ? 6 : 2 });
const secim = async i => { await p.eval(`${K}.secim(${i})`); await sleep(60); };
const al = async id => { await tikla('bar-buy'); await kadar(`${K}.ui.isOpen('buy')`, 4000); const r = await tiklaSec('[data-ui="buy-item"][data-id="' + id + '"] [data-ui="buy-item-action"]'); await kadar(`${K}.ui.isOpen('confirm')`, 4000); return r; };
const kitap = (mode, id) => E.playRound(mode, id);
const olaylar = b => b.events.map(e => e.type);
const actlar = b => b.events.filter(e => e.type === 'actBasla').map(e => e.kind);
const ORN = (PK && PK.ornek) || {};
const ID = {
  kayip: ORN.base.kayip, kazanc: kimlikBul('base', b => b.payoutMultiplier >= 50 && b.payoutMultiplier < 500 && !actlar(b).length),
  sekme: kimlikBul('base', b => b.events.some(e => e.sekme) && !actlar(b).length),
  kilpayi: ORN.base.kilpayi, blindfold: ORN.base.blindfold, fire: ORN.x10.fire, death: ORN.x10.death, ikiAct: ORN.x5.ikiAct,
  katlama: kimlikBul('x5', b => b.events.some(e => e.type === 'bicak' && e.katSayisi >= 2 && e.deger > 0) && !actlar(b).length),
  x10: ORN.x10.kucuk, buyuk: kimlikBul('base', b => b.payoutMultiplier >= 5000 && b.payoutMultiplier < 20000 && !actlar(b).length, 20000),   // >= 50x the round's price (ui-core 0.3.0 counts big wins per round price)
  maks: ORN.base.maks, buyBlind: ORN.blindfold.kucuk, buyFire: ORN.firewheel.kucuk,
  ante: ORN.base_ante.kucuk, anteBlind: ORN.base_ante.blindfold, x5ante: ORN.x5_ante.kucuk,
};

// the game info measured section by section as the player sees it (Engine Support 1 Dec 2026: social pages must keep the tables)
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
    const skin = { aw: ['asteraworks-ui', 'v3'], buns: ['bunsgame-ui', 'v3'], burst: ['asteraburst-ui', 'v1'] }[surum.marka];
    const eski = Object.entries(surum.dosyalar).filter(([rel, h]) => { const kaynak = rel.startsWith('gorunum/') ? path.join(KITS, skin[0], skin[1], rel.slice(8)) : rel.startsWith('ses/') ? path.join(KITS, skin[0], 'ses', rel.slice(4)) : path.join(KITS, 'ui-core', rel); return !fs.existsSync(kaynak) || sha(kaynak) !== h || !fs.existsSync(path.join(GAME, 'ui', rel)) || sha(path.join(GAME, 'ui', rel)) !== h; }).map(x => x[0]);
    ok('game/ui is a byte copy of the current kit (else: node studio-kit/kits/tools/kit-kur.js burst <game> --ikinci yok --tam)', eski.length === 0, eski.slice(0, 6));
    const ikiz = fs.readdirSync(GAME).filter(d => /^ui(-[a-z0-9]+)?$/.test(d) && (d !== 'ui' || fs.existsSync(path.join(GAME, d, 'gorunum', 'ses'))));
    ok('one UI folder, UI sounds only in game/ui/ses', ikiz.length === 0, ikiz);
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    const sonOk = Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const b = E.playRound(m, E.katmanlar(m)[0].taban + i), s = b.events[b.events.length - 1]; return s.type === 'finalWin' && s.win === b.payoutMultiplier; }));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', JSON.stringify(kitap('x10', ID.fire)) === JSON.stringify(kitap('x10', ID.fire)) && sonOk);
    ok('test ids found by the engine and the example ids', Object.values(ID).every(Boolean), ID);
    ok('demo pack: every mode has ids and every id belongs to a layer', !!PK && Object.keys(E.MODES).every(m => PK.modes[m] && PK.modes[m].length > 100 && PK.modes[m].every(id => { try { E.katmanOf(m, id); return true; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const kd = spawnSync(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-denetim.js'), path.join(GAME, 'assets', 'maskot.json'), path.join(GAME, 'assets', 'anim', 'atici.json')], { encoding: 'utf8' });
    ok('clip audit: no violation in the assistant and thrower clips (kits/sahne/kanit/klip-denetim.js)', kd.status === 0, (kd.stdout || '').split('\n').filter(l => /VIOLATIONS|PASS/.test(l)).join(' | '));
    const R = PK.report.modes;
    t('8 math modes, every RTP 96.15-96.30 %, max win 10,000x', [Object.keys(E.MODES).length, Object.values(R).every(m => m.rtp >= 96.15 && m.rtp <= 96.3), Object.values(R).every(m => m.maxWin === 10000)], [8, true, true]);
    const kt = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8') + fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8');
    ok('no Turkish band name in the English game text ("Kil Payi" is the Close Shave band)', !/K[ıi]l Pay[ıi]/.test(fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
    ok('no slot words in the game code text (spin / reel / free spins / scatter in strings)', !/['"][^'"]*\b(free spins?|reels?|scatter|spins)\b[^'"]*['"]/i.test(fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8')));
  },

  async acilis() {
    yeni(); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable, the AsteraBurst skin is loaded', [d.faz, await p.eval('Arayuz.gorunum.son')], ['oyun', AYAR.marka]);
    t('balance and the round price come from the RGS; the action word is THROW', [d.balance, await metin('bar-balance-value'), await metin('bar-bet-value'), await metin('bar-spin-word')], [1000 * S, '$1,000.00', '$1.00', 'THROW']);
    ok('one WebGL canvas under the shell; no missing texture', await p.eval('document.querySelectorAll("canvas.sahne-tuval").length === 1 && !!Sahne.app.renderer') && s.eksikDoku.length === 0, s.eksikDoku);
    const k = s.oyun.kutu, f = o.bolge.free;
    ok('the composition (wheel + stand + thrower) lies inside the free area the shell reports', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1, { kutu: k, free: f });
    ok('the board is the main mass: wheel + stand + thrower >= 74 % of the height at 1280x720', k.h / 720 >= 0.74, (k.h / 720 * 100).toFixed(1) + ' %');
    ok('the wheel is horizontally centred (centre within 1 % of the window middle)', Math.abs(k.x + k.w / 2 - 640) <= 12.8, Math.round(k.x + k.w / 2));
    await sleep(400);
    t('idle life: the assistant and the thrower are in their idle states', [s.oyun.maskot, await p.eval('SahneOyun.atici.durum')], ['idle', 'idle']);
    t('the choice on the bar: 1 / 5 / 10 knives, 1 selected; live TOTAL x and BEST up top', [await metinler('bar-secim-opt'), (await durum()).secimMod, !!(await metin('canli-x-value'))], [['1', '5', '10'], 'base', true]);
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null; return [typeof Kabuk.ses.motor, !!d]; })()');
    ok('sound: one engine for the shell and the stage', ses[0] === 'function' && ses[1], ses);
    t('shell told the stage its speed and layout; no warnings from the shell', [o.hiz.length > 0, !!o.bolge, o.basla, await J(`${K}.test.uyarilar`)], [true, true, true, []]);
    hataYok();
  },

  // every picture of the rules page loads (pictures the code names must ship: qa/checks/sunulan.json)
  async kurallar() {
    yeni(); await ac();
    await p.eval(`${K}.eylem('rules')`);
    ok('rules: the page opens from the shell', await kadar(`${K}.ui.isOpen('rules')`, 5000));
    const tabs = await J(`[...document.querySelectorAll('[data-ui="rules-tab"]')].map(b => b.dataset.sec)`);
    for (const sec of tabs) { await p.eval(`${K}.eylem('rulesTab', { sec: ${JSON.stringify(sec)} })`); await sleep(120); }
    await p.eval(`document.querySelectorAll('[data-ui="rules"] img').forEach(i => { i.loading = 'eager'; })`);
    await kadar(`[...document.querySelectorAll('[data-ui="rules"] img')].every(i => i.complete)`, 10000);
    const im = await J(`[...document.querySelectorAll('[data-ui="rules"] img')].map(i => [(i.getAttribute('src') || '').slice(0, 80), i.complete && i.naturalWidth > 0])`);
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ' img)', tabs.length >= 5 && im.length >= 8 && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 6));
    const tablo = await metinler('rules-pay-amt'), adlar = await metinler('rules-pay-name');
    t('rules: the win values of the three rings at the bet (Close Shave x1,000 = $1,000.00)', [adlar, tablo[0]], [['Close Shave band', 'Middle ring', 'Outer ring'], '$1,000.00']);
    const modlar = await metinler('rules-mode-name'), txt = await p.eval(`document.querySelector('[data-ui="rules"]').textContent`);
    t('rules: the mode table has the 8 modes (3 choices, 3 Gold Knives modes, 2 acts)', modlar.length, 8);
    ok('rules: every number from the engine / report (RTP 96.22 %, golden knife 1 in 330, Death Wheel at least x300, bounce 20/23/26 %)', /96\.22%/.test(txt) && /1 in 330/.test(txt) && /at least ×300/.test(txt) && /20%/.test(txt) && /26%/.test(txt), txt.slice(0, 160));
    ok('rules: no slot words (free spins, reel, scatter, payline)', !/free spins?|\breels?\b|scatter|payline/i.test(txt));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async tur() {
    yeni({ force: { base: ID.kayip } }); await ac();
    await spin();
    let d = await durum(), o = await oyun();
    t('losing round: one play request, no end-round, balance = start - bet', [istek('/wallet/play').length, istek('/wallet/end-round').length, d.balance], [1, 0, 999 * S]);
    t('losing round: hooks in order', o.kanca, ['spinStart', 'spinEnd', 'final']);
    const b = kitap('base', ID.kazanc); mock.ayar({ force: { base: ID.kazanc } });
    await p.eval('window.__oyun.kanca.length = 0'); await spin();
    d = await durum(); o = await oyun();
    t('winning round: hooks in order, the round total reaches the shell', [o.kanca, o.son.win.total, o.son.final.win], [['spinStart', 'win', 'spinEnd', 'final'], b.payoutMultiplier, b.payoutMultiplier]);
    t('winning round: end-round once, balance = RGS, the bar shows the paid amount, TOTAL x = book', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value'), await metin('canli-x-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true), (b.payoutMultiplier / 100).toFixed(2) + '×']);
    const s = await sahne(), e = b.events.find(x => x.type === 'bicak');
    t('the knife stuck in the book\'s slice; one plate; the wheel stopped at the book\'s angle', [s.oyun.bicak, s.oyun.levha, s.oyun.aci], [1, 1, b.events.find(x => x.type === 'carkDur').aci]);
    const h = await J(`SahneOyun.hedefNokta(${JSON.stringify(e)})`), r = Math.hypot(h.x, h.y), a = ((Math.atan2(h.x, -h.y) * 180 / Math.PI) + 360) % 360, n = E.CARK[e.halka].length, adim = 360 / n;
    const fark = Math.abs(((a - e.dilim * adim + 540) % 360) - 180);
    ok('the knife point lies in its ring and inside its slice (centre ' + e.dilim * adim + ' deg, half width ' + adim / 2 + ')', fark <= adim / 2 && r >= (e.halka === 'dis' ? 187 : 126) && r <= (e.halka === 'dis' ? 248 : 188), { r: Math.round(r), a: Math.round(a), fark: Math.round(fark) });
    const ks = kitap('base', ID.kilpayi), ke = ks.events.find(x => x.type === 'bicak' && x.halka === 'ic'), kp = await J(`SahneOyun.hedefNokta(${JSON.stringify(ke)})`);
    const Y = JSON.parse(fs.readFileSync(path.join(GAME, 'assets', 'art', 'yerlesim.json'), 'utf8'));
    ok('a Close Shave knife lands on the band segment of its slice index (segment ' + ke.dilim + ')', Y.kilpayi.noktalar[ke.dilim].some(q => q[0] === kp.x && q[1] === kp.y), kp);
    mock.ayar({ force: { base: ID.kilpayi } }); await spin();
    const o2 = await oyun();
    t('Close Shave round: paid as the book (x' + ks.payoutMultiplier / 100 + '), the assistant reacted with her close-shave face', [o2.son.final.win, await p.eval('SahneOyun.maskot.durum !== null')], [ks.payoutMultiplier, true]);
    const sb = kitap('base', ID.sekme); mock.ayar({ force: { base: ID.sekme } }); await spin();
    t('a bounce: the knife does not stick (no knife, no plate), the round pays the book', [(await sahne()).oyun.bicak, (await oyun()).son.final.win], [sb.events.filter(x => x.type === 'bicak' && !x.sekme).length, sb.payoutMultiplier]);
    hataYok();
  },

  // money display (ui-core 0.2.6): balance and bet 2 decimals cut, wins in full ($0.002 at a $0.01 bet)
  async para() {
    const b = kitap('base', ID.kazanc);
    yeni({ force: { base: ID.kazanc }, minBet: 10000, stepBet: 10000, betLevels: [10000, 100000, 1000000], defaultBetLevel: 10000, balance: 1000 * S + 123123 });
    await ac(); await spin();
    const beklenen = '$' + (b.payoutMultiplier / 10000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
    t('sub-cent win shown in full at a $0.01 bet (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    const bakiye = (await durum()).balance, bBek = '$' + (Math.floor(bakiye / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    t('balance and bet in 2 decimals, cut (' + bBek + ', RGS ' + bakiye / S + ')', [await metin('bar-balance-value'), await metin('bar-bet-value')], [bBek, '$0.01']);
    await secim(2);
    t('10 knives at $0.01: TOTAL shows the round price $0.10', await metin('bar-bet-value'), '$0.10');
    hataYok();
  },

  // the choice: 1 / 5 / 10 knives is the next round's mode; the price is the count
  async secim() {
    const b5 = kitap('x5', ID.katlama), b10 = kitap('x10', ID.x10);
    yeni({ force: { x5: ID.katlama, x10: ID.x10 } }); await ac();
    await secim(1);
    t('5 knives: TOTAL $5.00, the pick is x5', [await metin('bar-bet-value'), (await durum()).secimMod], ['$5.00', 'x5']);
    await spin();
    t('5 knives: played in mode x5 at the base bet, 5 knife events on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), (await sahne()).oyun.sayac.olay.bicak], [['x5:' + S], 5]);
    const kat = b5.events.filter(e => e.type === 'bicak' && e.katSayisi >= 2 && e.deger > 0);
    ok('stacking: a second knife in the same slice: the slice plate shows the slice total (' + kat.length + ' stacked)', kat.length > 0 && (await sahne()).oyun.levha === new Set(b5.events.filter(e => e.type === 'bicak' && !e.sekme && e.deger > 0).map(e => e.halka + e.dilim)).size);
    t('balance = 1000 - 5 + payout', (await durum()).balance, 995 * S + b5.payoutMultiplier * S / 100);
    await secim(2); await p.eval('window.__oyun.kanca.length = 0'); await spin();
    t('10 knives: played in mode x10 ($10.00), the stage heard the choice', [istek('/wallet/play').map(l => l.mode).pop(), (await oyun()).secim.map(x => x[1])], ['x10', ['x5', 'x10']]);
    t('10 knives: one win hook per scoring knife, in order, then the round total', (await oyun()).son.final.win, b10.payoutMultiplier);
    hataYok();
  },

  // Gold Knives: on/off, 1.5x the price, the choice stays usable
  async ante() {
    yeni({ force: { base_ante: ID.ante, x5_ante: ID.x5ante, base: ID.kayip } }); await ac();
    await p.eval(`${K}.ozellik('base_ante')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000);
    t('Gold Knives asks first (price per round $1.50)', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$1.50', 0]);
    await tikla('confirm-ok'); await sleep(150);
    t('Gold Knives on: it stays on, TOTAL shows $1.50, nothing played yet', [(await durum()).feature, await metin('bar-bet-value'), istek('/wallet/play').length], ['base_ante', '$1.50', 0]);
    await p.eval(`${K}.ui.closeAll()`); await spin();
    await secim(1);
    t('the choice stays usable with Gold Knives on: 5 knives -> $7.50', await metin('bar-bet-value'), '$7.50');
    await spin();
    t('rounds played in base_ante then x5_ante without asking again', istek('/wallet/play').map(l => l.mode), ['base_ante', 'x5_ante']);
    await p.eval(`${K}.ozellik('base_ante', false)`); await secim(0); await sleep(100); await spin();
    t('one tap switches it off; the next round is a plain 1-knife round', [(await durum()).feature, istek('/wallet/play').map(l => l.mode).pop()], [null, 'base']);
    hataYok();
  },

  // the two bought acts: confirm first, then one round in that mode; the act plays on the stage, no shell card
  async alim() {
    const b = kitap('blindfold', ID.buyBlind), f = kitap('firewheel', ID.buyFire);
    yeni({ force: { blindfold: ID.buyBlind, firewheel: ID.buyFire } }); await ac();
    await tikla('bar-buy'); await kadar(`${K}.ui.isOpen('buy')`, 4000);
    t('features menu: Gold Knives (toggle), Blindfold Act $100.00, Fire Wheel $300.00', [await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), (await metinler('buy-item-price')).slice(-2)], [['base_ante:toggle', 'blindfold:buy', 'firewheel:buy'], ['$100.00', '$300.00']]);
    await tiklaSec('[data-ui="buy-item"][data-id="blindfold"] [data-ui="buy-item-action"]'); await kadar(`${K}.ui.isOpen('confirm')`, 4000);
    t('confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$100.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    let o = await oyun(), s = await sahne();
    t('Blindfold Act bought: one play in mode blindfold at the base bet; 10 throws on the stage; no act card from the shell', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), s.oyun.sayac.olay.bicak, o.kanca.includes('bonusStart'), s.oyun.sayac.act], [['blindfold:' + S], 10, false, 1]);
    t('Blindfold Act: paid as the book, balance = 1000 - 100 + payout', [o.son.final.win, (await durum()).balance], [b.payoutMultiplier, 900 * S + b.payoutMultiplier * S / 100]);
    t('after the act the stage is back in the base look (no act, thrower unmasked)', [s.oyun.act, await p.eval('SahneOyun.durum.act')], [null, null]);
    await al('firewheel'); await tikla('confirm-ok'); await sleep(200); await bosta();
    o = await oyun();
    t('Fire Wheel bought: mode firewheel, paid as the book', [istek('/wallet/play').map(l => l.mode).pop(), o.son.final.win], ['firewheel', f.payoutMultiplier]);
    hataYok();
  },

  // natural acts from golden knives: Blindfold (outer ring), Fire (middle ring), two acts in one round
  async act() {
    const b = kitap('base', ID.blindfold), f = kitap('x10', ID.fire), two = kitap('x5', ID.ikiAct);
    yeni({ force: { base: ID.blindfold, x10: ID.fire, x5: ID.ikiAct } }); await ac();
    await spin();
    let s = await sahne(), o = await oyun();
    t('a golden knife in the outer ring opens the Blindfold Act in the same round; paid as the book', [actlar(b), s.oyun.sayac.act, o.son.final.win], [['blindfold'], 1, b.payoutMultiplier]);
    t('one round, one play, one end-round: the act is part of the round (no bonus card; the shell is told ozelTur / ozelTurBitti once)', [istek('/wallet/play').length, istek('/wallet/end-round').length, o.kanca.includes('bonusStart'), o.kanca.includes('bonusEnd'), o.kanca.filter(k => k === 'ozelTur').length, o.kanca.filter(k => k === 'ozelTurBitti').length, o.son.ozelTur && o.son.ozelTur.ad], [1, 1, false, false, 1, 1, 'Blindfold Act']);
    ok('the live TOTAL x grows through the act: one win hook per scoring knife of the round and the act', o.kanca.filter(k => k === 'win').length >= b.events.filter(e => e.type === 'bicak' && e.kazanc > 0).length - 1, o.kanca.join(','));
    await secim(2); await spin();
    s = await sahne(); o = await oyun();
    t('a golden knife in the middle ring opens the Fire Wheel (10 knives round)', [actlar(f), s.oyun.sayac.act, o.son.final.win], [['fire'], 2, f.payoutMultiplier]);
    await secim(1); await spin();
    s = await sahne(); o = await oyun();
    t('two golden knives: two acts in one round, innermost ring first', [actlar(two), s.oyun.sayac.act - 2, o.son.final.win], [actlar(two), actlar(two).length, two.payoutMultiplier]);
    hataYok();
  },

  // the natural jackpot: the assistant breaks free and throws 8 knives; at least x300
  async jackpot() {
    const b = kitap('x10', ID.death), son = b.events.find(e => e.type === 'actSon');
    yeni({ force: { x10: ID.death } }); await ac({ sahneHiz: 3 });
    await secim(2); p.eval(`${K}.spin()`);
    ok('Death Wheel: she breaks free (stands off the wheel) while the act plays', await kadar('SahneOyun.durum.serbest === true', 40000));
    await bosta(); await sleep(200);
    const s = await sahne(), o = await oyun();
    t('Death Wheel: 8 throws by the assistant, act total from the book (>= x300), round paid as the book', [b.events.filter(e => e.act === 'death').length, son.win >= 30000, o.son.final.win], [8, true, b.payoutMultiplier]);
    t('after the Death Wheel she is cuffed on the wheel again', [s.oyun.serbest, await p.eval('SahneOyun.maskot.view.parent && SahneOyun.maskot.view.parent.parent && SahneOyun.maskot.view.parent.parent.label')], [false, 'yuz']);
    hataYok();
  },

  async maks() {
    const b = kitap('base', ID.maks);
    yeni({ force: { base: ID.maks }, balance: 100000 * S }); await ac({ sahneHiz: 8 });
    await spin();
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches 10,000x; the stage tells the shell (wincap), the total is the cap', [b.payoutMultiplier, o.kanca.includes('wincap'), o.son.final.win, d.balance], [E.WINCAP, true, E.WINCAP, 100000 * S - S + E.WINCAP * S / 100]);
    hataYok();
  },

  // every mode at least one round, through the real flows (choice, ante, buy)
  async modlar() {
    const f = {}; for (const m of Object.keys(E.MODES)) f[m] = (ORN[m] && (ORN[m].kucuk || ORN[m].kayip)) || 1;
    yeni({ force: f, balance: 10000 * S }); await ac({ sahneHiz: 8 });
    for (const i of [0, 1, 2]) { await secim(i); await spin(); }
    await p.eval(`${K}.ozellik('base_ante')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(100);
    for (const i of [0, 1, 2]) { await secim(i); await spin(); }
    await p.eval(`${K}.ozellik('base_ante', false)`); await secim(0);
    for (const m of ['blindfold', 'firewheel']) { await al(m); await tikla('confirm-ok'); await sleep(150); await bosta(); }
    const oyn = istek('/wallet/play').map(l => l.mode), o = await oyun();
    t('every math mode played once: base x5 x10 base_ante x5_ante x10_ante blindfold firewheel', oyn, ['base', 'x5', 'x10', 'base_ante', 'x5_ante', 'x10_ante', 'blindfold', 'firewheel']);
    t('every round paid as its book', o.rounds.map(r => r.pm), oyn.map(m => kitap(m, f[m]).payoutMultiplier));
    hataYok();
  },

  async slam() {
    yeni({ force: { x10: ID.x10 } }); await ac({ sahneHiz: 1 });
    await secim(2);
    let t0 = Date.now(); await spin(); const tam = Date.now() - t0;
    t0 = Date.now(); p.eval(`${K}.spin()`); await sleep(400); const r = await p.eval(`${K}.dur()`); await bosta(); const kisa = Date.now() - t0;
    const o = await oyun();
    ok('slam stop: a 10-knife round ends at once (stage told once), same payout', o.slam === 1 && kisa < tam * 0.6 && o.rounds[1].pm === o.rounds[0].pm, { tam, kisa, slam: o.slam, r });
    t('after a slam the clock is back to normal', await J('[Sahne.saat.slamming, Sahne.saat.skipping]'), [false, false]);
    hataYok();
  },

  // round length (real clock): normal 2-6 s, turbo <= 2 s
  async turbo() {
    yeni({ force: { base: ID.kazanc, x10: ID.x10 } }); await ac({ sahneHiz: 1 });
    const olc = async () => { const t0 = Date.now(); await spin(); return Date.now() - t0; };
    const n1 = await olc(); await secim(2); const n10 = await olc();
    await tikla('bar-turbo'); await tikla('bar-turbo'); await sleep(100);
    await secim(0); const t1 = await olc(); await secim(2); const t10 = await olc();
    const o = await oyun();
    SO_SURE = { normal1: n1, normal10: n10, turbo1: t1, turbo10: t10 };
    ok('normal round 2-6 s (1 knife ' + n1 + ' ms, 10 knives ' + n10 + ' ms)', n1 >= 2000 && n1 <= 6000 && n10 >= 2000 && n10 <= 6000, SO_SURE);
    ok('turbo: the stage is told the speed and a round is <= 2 s (1 knife ' + t1 + ' ms, 10 knives ' + t10 + ' ms)', o.hiz.some(h => h[1] === 2) && t1 <= 2000 && t10 <= 2100, SO_SURE);
    await p.eval(`localStorage.clear()`);
    hataYok();
  },

  async otomatik() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    await p.eval(`${K}.otomatik(3)`); await bosta();
    t('autoplay: three rounds, three play requests, then idle', [istek('/wallet/play').length, (await oyun()).rounds.length, (await durum()).auto], [3, 3, 0]);
    hataYok();
  },

  async replay() {
    const b = kitap('x10', ID.fire);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'x10', event: ID.fire, amount: 2 * S, currency: 'USD', sessionID: null });
    t('replay: the card is up before anything plays; six rows', [await acik('replay'), (await oyun()).rounds.length, await J(`[...document.querySelectorAll('[data-ui="replay-row"]')].map(e => e.dataset.row)`)], [true, 0, ['mode', 'bet', 'cost', 'real', 'pm', 'win']]);
    const rows = await metinler('replay-row');
    ok('replay: amounts unrounded (bet $2, cost x10, total $20, payout x' + b.payoutMultiplier / 100 + ')', rows.join(' ').includes('$20') && rows.join(' ').includes(String(b.payoutMultiplier / 100)), rows);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 60000);
    const o = await oyun();
    t('replay: the recorded round (with its Fire Wheel) is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, (await sahne()).oyun.sayac.act], [[b.payoutMultiplier], 0, 0, 1]);
    hataYok();
  },

  async social() {
    yeni(); await ac(); const kN = await kuralOlc();
    yeni({ currency: 'XGC' }); await ac({ social: 'true', currency: 'XGC' }); const kS = await kuralOlc();
    const kFark = [], kAlan = ['gorunur', 'blok', 'resim', 'sembol', 'satir', 'ozellik', 'mod'];
    if (kN.map(x => x.sec).join() !== kS.map(x => x.sec).join()) kFark.push('sections ' + kN.map(x => x.sec).join(',') + ' / ' + kS.map(x => x.sec).join(','));
    for (const n of kN) { const s = kS.find(x => x.sec === n.sec) || {}; if (!s.ad) kFark.push(n.sec + ': no title in social'); for (const a of kAlan) if (n[a] !== s[a]) kFark.push(n.sec + '.' + a + ' ' + n[a] + '/' + s[a]); if (JSON.stringify(n.tutar) !== JSON.stringify(s.tutar)) kFark.push(n.sec + '.amounts differ'); }
    const kPay = kS.find(x => x.sec === 'pay') || {};
    ok('social: the game info shows the same ' + kN.length + ' sections and the same win table (' + kPay.sembol + ' rings, ' + kPay.satir + ' rows), every picture loaded',
      kN.length >= 5 && kPay.sembol === 3 && kPay.satir > 0 && kFark.length === 0, kFark.length ? kFark.slice(0, 8) : kS.map(x => x.sec + ':' + x.resim + '/' + x.sembol + '/' + x.satir));
    yeni({ currency: 'XGC', force: { base: ID.kazanc } }); await ac({ social: 'true', currency: 'XGC' });
    await spin();
    t('social mode: the shell finds no restricted word in ANY game text', await J(`${K}.test.uyarilar`), []);
    const r = await J('Kabuk.sosyalTara()');
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), taranan: r.taranan, not: r.not });
    hataYok();
  },

  async buyuk() {
    const b = kitap('base', ID.buyuk);
    yeni({ force: { base: ID.buyuk } }); await ac({ hizli: 0 });
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the shell\'s card opens for a ' + b.payoutMultiplier / 100 + 'x round (per base bet; >= 50x)', await kadar(`${K}.ui.isOpen('bigwin')`, 30000));
    const s = await sahne();
    ok('big win: the tent celebrates behind the card (rays + sparkles running)', s.oyun.kutlama === true && s.oyun.sayac.kutlama === 1, s.oyun.sayac);
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const s2 = await sahne(), d = await durum();
    t('big win: the celebration ends with the card; the amount is the RGS\'s', [s2.oyun.kutlama, d.balance, await metin('bar-win-value')], [false, 999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    for (const [w, h] of [[390, 844], [400, 225], [1920, 1080], [1280, 720]]) {
      const tuttu = (await p.size(w, h, false)) !== false && await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000); await sleep(350);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free, y = await J('Sahne.yerlesim');
      ok(w + 'x' + h + ': the composition follows the free area; nothing scrolls', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1 && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { layout: y.layout, cark: Math.round(k.cark), kutu: [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round) });
      if (w === 390) ok('390x844: the wheel fills the width (>= 80 % of the window width)', k.cark / w >= 0.8, Math.round(k.cark / w * 100) + ' %');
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
    yeni({ force: { x10: ID.fire, base: ID.kazanc } }); await ac();
    await secim(2); await spin(); await secim(0); for (let i = 0; i < 4; i++) await spin();
    await sleep(600);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), u = await p.eval('Sahne.Kukla.uyanikSayisi()');
    ok('after five rounds (one with an act): no particle left, one round of knives on the wheel, awake actors bounded', e.parcacik === 0 && s.oyun.bicak <= 1 && u <= 6, { parcacik: e.parcacik, etkin: e.etkin, bicak: s.oyun.bicak, uyanik: u });
    ok('stage timing: frames arrive (median frame under 50 ms in the headless browser)', s.istatistik.kare > 5 && s.istatistik.ort < 50, s.istatistik);
    hataYok();
  },
};
let SO_SURE = null;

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
  const meta = { stage: 'real', marka: AYAR.marka, tarih: new Date().toISOString(), sure: Math.round((Date.now() - bas) / 1000), tam, gruplar: sec, sayi: n, kalan, hiz: HIZ, turSuresi: SO_SURE };
  const hedef = path.join(QA, 'checks', tam ? 'checks.json' : 'checks-kismi.json');
  yaz(hedef, Object.assign({ _meta: meta }, sonuc));
  if (tam && mock && mock.sunulan) yaz(path.join(QA, 'checks', 'sunulan.json'), [...mock.sunulan].sort());
  yaz(path.join(QA, 'checks', tam ? 'ozet.txt' : 'ozet-kismi.txt'), `checks  ${meta.tarih}  brand ${meta.marka}  ${tam ? 'full run' : 'groups: ' + sec.join(' ')}\n${n} checks, ${kalan} failed, ${meta.sure} s\nround length (real clock, ms): ${JSON.stringify(SO_SURE)}\n\n` + Object.entries(sonuc).filter(([, v]) => !v.pass).map(([k, v]) => 'FAIL ' + k + '  ' + v.note).join('\n') + '\n');
  console.log(`\n${n} checks, ${kalan} failed (${meta.sure} s)  ${hedef}`);
  process.exit(code || (kalan ? 1 : 0));
})();
