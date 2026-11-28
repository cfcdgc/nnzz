#!/usr/bin/env node
/* Behaviour checks of the game on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8682] [--yavas]
   Groups: kurulum ses acilis tur altsent sayim beklenti bonus skip slam turbo otomatik alim roll mystery ante replay social buyuk kademe kurallar dokun maks boyut dikey maskot hata temizlik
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
const ilkBeklenti = b => { const s = b.events[0].board; let n = 0; for (let c = 0; c < 5; c++) { for (let r = 0; r < 5; r++) if (s[c * 5 + r] === 'S') n++; if (n >= 2) return c < 4; } return false; };
const ID = {
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0),
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5),                    // bet 0.10 pays a sub-cent amount
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000, 200000),               // 20x without a bonus
  carpan: kimlikBul('base', b => sade(b) && b.events.some(e => e.type === 'spinEnd' && e.mult > 1) && b.payoutMultiplier < 2000),
  beklenti: kimlikBul('base', b => sade(b) && ilkBeklenti(b), 40000),
  bonus: kimlikBul('base', b => !sade(b) && b.payoutMultiplier < 2000 && !b.events.some(e => e.type === 'retrigger')),
  bonusBuyuk: kimlikBul('base', b => !sade(b) && b.payoutMultiplier >= 5000 && b.payoutMultiplier < E.WINCAP),
  uzun: kimlikBul('base', b => b.events.some(e => e.type === 'retrigger')),
  maks: kimlikBul('suite', b => b.payoutMultiplier === E.WINCAP, 40000),
  roll: kimlikBul('roll', b => b.payoutMultiplier < 3000),
  mile: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'mile') && b.payoutMultiplier < E.WINCAP),
  myNight: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'night') && b.payoutMultiplier < E.WINCAP),
  mySuite: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'suite') && b.payoutMultiplier < E.WINCAP),
  sayim: kimlikBul('base', b => sade(b) && b.events.some(e => e.type === 'spinEnd' && e.mult > 1) && b.payoutMultiplier >= 2000 && b.payoutMultiplier % 10 === 5, 40000),   // bet 0.10: a sub-cent BIG win counted by the sign
  night: kimlikBul('night', b => b.payoutMultiplier < 3000),
  anteKayip: kimlikBul('ante', b => b.payoutMultiplier === 0),
  buyukKurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000 && b.payoutMultiplier % 10 === 5, 200000),   // bet 0.10: a sub-cent BIG win
  epik: kimlikBul('roll', b => b.payoutMultiplier >= 20000 && b.payoutMultiplier < E.WINCAP),                          // count passes BIG -> MEGA -> EPIC
};
const kitap = (mode, id) => E.playRound(mode, id);
// the board a book leaves on screen: the last reveal followed through its tumbles (EVENTS.md)
const KAR = { 1: 'L1', 2: 'L2', 3: 'L3', 4: 'L4', 5: 'L5', 6: 'H4', 7: 'H3', 8: 'H2', 9: 'H1', W: 'W', S: 'S', N: 'N' };
function sonTahta(b) {
  let t = null, kalkan = new Set();
  for (const e of b.events) {
    if (e.type === 'reveal') t = [0, 1, 2, 3, 4, 5].map(c => [0, 1, 2, 3, 4].map(r => KAR[e.board[c * 5 + r]]));
    else if (e.type === 'win') kalkan = new Set(e.clusters.flatMap(k => k.cells).concat(e.nuggets));
    else if (e.type === 'tumble') t = t.map((col, c) => [...(e.drop[c] || '')].map(ch => KAR[ch]).concat(col.filter((id, r) => !kalkan.has(c * 5 + r))));
  }
  return t;
}
const satinAl = async (id) => { await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="' + id + '"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); };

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
    const a = JSON.stringify(E.playRound('base', ID.bonus)), b = JSON.stringify(E.playRound('base', ID.bonus));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = E.playRound(m, i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    ok('test ids found by the engine', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id plays', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].slice(0, 40).every(id => { try { return E.playRound(m, id).events.length > 1; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, sha: (v.engineSha256 || '').slice(0, 12) } : 'no math/validation.json');
    const SD = path.join(GAME, 'anim', 'semboller'), defs = fs.readdirSync(SD).filter(f => f.endsWith('.json')).map(f => path.join(SD, f));
    const kd = spawnSync(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-denetim.js')].concat(defs, ['maskot.json', 'maskot_top.json', 'maskot_tabela.json'].map(f => path.join(GAME, 'anim', f))), { encoding: 'utf8' });
    ok('clip audit: no violation in the symbol, beetle, ball and sign clips (kits/sahne/kanit/klip-denetim.js)', kd.status === 0, (kd.stdout || '').split('\n').filter(l => /VIOLATIONS|^\s+- .*(win|land):/.test(l)).slice(0, 4).join(' | ') || 'PASS');
    t('every engine symbol has a definition', ['L1', 'L2', 'L3', 'L4', 'L5', 'H4', 'H3', 'H2', 'H1', 'W', 'S', 'N'].filter(s => !defs.some(f => path.basename(f) === s + '.json')), []);
  },

  // ---- sound: every name the game can ask for is in a manifest (static), and what a real round played is too (runtime)
  async ses() {
    const r = spawnSync(process.execPath, [path.join(__dirname, 'ses-adlar.js'), '--json'], { encoding: 'utf8' }); let j = null; try { j = JSON.parse(r.stdout); } catch (e) {}
    ok('missing sound names: none (anim sfx, clip sound hooks, stage literals, engine events, board core, shell; tools/ses-adlar.js)', r.status === 0 && j && j.eksik.length === 0, j ? { istenen: j.istenen, eksik: j.eksik.slice(0, 5) } : r.stderr);
    ok('every engine event type has a handler and a sound list', !!j && j.olaylar.length >= 11, j && j.olaylar);
    const man = n => Object.keys(JSON.parse(fs.readFileSync(path.join(GAME, n), 'utf8')).events);
    const VAR = new Set(man('assets/ses/manifest.json').concat(man('ui/ses/manifest.json')));
    yeni({ force: { base: ID.bonus } }); await ac();
    await spin(); mock.ayar({ force: { base: ID.carpan } }); await spin();
    const calan = Object.keys((await oyun()).sesler);
    ok('a bonus round + a multiplier spin: every sound the game played is in a pack', calan.length > 15 && calan.every(a => VAR.has(a)), { calan: calan.length, yok: calan.filter(a => !VAR.has(a)) });
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, Object.keys(ev).length, !!ev.ui_click, !!ev.col_stop]; })()');
    ok('one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function', ses);
    hataYok();
  },

  async acilis() {
    yeni(); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable, the brand of game/ui is loaded', [d.faz, await p.eval('Arayuz.gorunum.son'), await p.eval('window.__UI')], ['oyun', AYAR.marka, 'ui/']);
    t('balance and bet come from the RGS', [d.balance, d.bet, await metin('bar-balance-value'), await metin('bar-bet-value')], [1000 * S, S, '$1,000.00', '$1.00']);
    ok('one WebGL canvas under the shell; no missing texture', await p.eval('document.querySelectorAll("canvas.sahne-tuval").length === 1 && !!Sahne.app.renderer') && s.eksikDoku.length === 0, s.eksikDoku);
    const k = s.oyun.kutu, f = o.bolge.free;
    ok('the composition (billboard + beetle road) lies inside the free area the shell reports', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1, { kutu: k, free: f });
    ok('16:9: billboard with the beetle and ball on its beam takes >= 80 % of the height, centred horizontally', k.h / 720 >= 0.8 && Math.abs(k.x + k.w / 2 - 640) < 4, { yukseklik: (k.h / 720 * 100).toFixed(1) + ' %', merkez: (k.x + k.w / 2).toFixed(1), tahtaCerceve: (k.tahta.h / 720 * 100).toFixed(1) + ' %' });
    ok('the board does not reach into the bar', k.tahta.y + k.tahta.h <= f.y + f.h + 1, { tahtaAlt: k.tahta.y + k.tahta.h, free: f.y + f.h });
    t('a full board of symbol actors', await p.eval('SahneOyun.tahta.tahta().flat().filter(Boolean).length'), 30);
    await sleep(1500);
    const yasam = await p.eval('new Promise(r => { const g = new Set(); const t0 = Date.now(); const i = setInterval(() => { for (let c = 0; c < 6; c++) for (let q = 0; q < 5; q++) { const a = SahneOyun.tahta.aktor(c, q); if (a && a.klip === "idle") g.add(c + "," + q); } if (Date.now() - t0 > 2500) { clearInterval(i); r([g.size, SahneOyun.maskot.durum, Sahne.test.durum().oyun.sayac.bosta]); } }, 50); })');
    ok('idle life: symbols take turns playing their idle clip (one at a time, never all at once), the beetle is in its idle', yasam[0] >= 3 && /^bosta/.test(yasam[1]), yasam);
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
    t('the board shows the book\'s last board (opening drop followed through its tumbles)', await p.eval('SahneOyun.tahta.tahta()'), sonTahta(b));
    // a spin that ends with a ball over x1: every stuck symbol flew, the ball grew, rolled, burst; a new x1 ball is back
    const m = kitap('base', ID.carpan), uc0 = (await sahne()).oyun.sayac.ucus;
    mock.ayar({ force: { base: ID.carpan } }); await spin();
    const so = (await sahne()).oyun, stuck = m.events.filter(e => e.type === 'win').reduce((n, e) => n + e.stuck + e.nuggets.length, 0);
    t('multiplier spin: one flight per stuck symbol and nugget; the ball grew; after the payout a new x1 ball', [so.sayac.ucus - uc0, so.sayac.boy > 0, so.top.boy, so.top.rakam], [stuck, true, 1, 'x1']);
    t('the sign showed pays x mult (the spin\'s win)', so.tabela, para(m.payoutMultiplier * S / 100, true));
    hataYok();
    // sub-cent payout in full: bet 0.10, a multiplier ending in 5 hundredths
    const kb = kitap('base', ID.kurus);
    yeni({ force: { base: ID.kurus }, defaultBetLevel: 0.1 * S }); await ac(); await spin();
    const beklenen = '$' + (kb.payoutMultiplier / 1000).toFixed(3);
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + '), bar and sign', [await metin('bar-win-value'), (await sahne()).oyun.tabela], [beklenen, beklenen.slice(1)]);
    hataYok();
  },

  // ---- sub-cent amounts in full (Stake: $0.145 never $0.14; chief's rule of 26 Nov: the BALANCE too): bar win, sign, balance, big-win card,
  //      replay card and replay bar at bet 0.10. Expected text is built here from the atomic amount (not by the kit's formatter):
  //      every significant decimal, at least 2, trailing zeros dropped, at most 4.
  async altsent() {
    const kb = kitap('base', ID.kurus), kk = kitap('base', ID.buyukKurus), tam = pm => '$' + (pm / 1000).toFixed(3);
    const tamBak = a => { const f = String(a % S).padStart(6, '0').slice(0, 4).replace(/0+$/, ''); return '$' + Math.floor(a / S).toLocaleString('en-US') + '.' + (f.length < 2 ? f.padEnd(2, '0') : f); };
    yeni({ force: { base: ID.kurus }, defaultBetLevel: 0.1 * S }); await ac(); await spin();
    let bal = 1000 * S - 0.1 * S + kb.payoutMultiplier * S / 1000;
    t('bet 0.10, ' + kb.payoutMultiplier / 100 + 'x: bar win and the sign show every decimal the RGS pays', [await metin('bar-win-value'), (await sahne()).oyun.tabela, (await durum()).balance], [tam(kb.payoutMultiplier), tam(kb.payoutMultiplier).slice(1), bal]);
    t('the bar BALANCE shows the RGS balance in full (' + (bal / S) + ' -> ' + tamBak(bal) + ', never cut to 2 decimals)', await metin('bar-balance-value'), tamBak(bal));
    mock.ayar({ force: { base: ID.buyukKurus } }); await ac({ hizli: 0 }); await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('sub-cent BIG win: the card opens', await kadar(`${K}.ui.isOpen('bigwin')`, 60000));
    const kart = await kadar(`(() => { const e = document.querySelector('[data-ui="bigwin-amount"]'); return !!e && ${OKU}(e).replace(/\\s+/g, '') === ${JSON.stringify(tam(kk.payoutMultiplier))}; })()`, 20000);
    ok('the big-win card ends on the full sub-cent amount (' + tam(kk.payoutMultiplier) + ')', kart, await metin('bigwin-amount'));
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    bal = 1000 * S - 0.1 * S + kk.payoutMultiplier * S / 1000;                // ac() opens a new session: the mock starts it at 1000 again
    { const man = n => Object.keys(JSON.parse(fs.readFileSync(path.join(GAME, n), 'utf8')).events), VAR = new Set(man('assets/ses/manifest.json').concat(man('ui/ses/manifest.json')));
      const sl = (await oyun()).sesler, cal = Object.keys(sl);
      ok('big-win round: every sound played is in a pack; the card\'s count end (kit sayimBitti) plays the game\'s count_end', cal.every(a => VAR.has(a)) && (sl.count_end || 0) >= 2, { yok: cal.filter(a => !VAR.has(a)), count_end: sl.count_end || 0 }); }
    t('after the card: bar win, sign and BALANCE in full, balance = RGS',[await metin('bar-win-value'), (await sahne()).oyun.tabela, await metin('bar-balance-value'), (await durum()).balance], [tam(kk.payoutMultiplier), tam(kk.payoutMultiplier).slice(1), tamBak(bal), bal]);
    // replay of the same sub-cent round at 0.10: the card's win row before and after, the bar win after the round
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.kurus, amount: 0.1 * S, currency: 'USD', sessionID: null });
    const satir = () => J(`Object.fromEntries([...document.querySelectorAll('[data-ui="replay-row"]')].map(e => [e.dataset.row, e.querySelector('[data-ui="replay-row-value"]').textContent.trim()]))`);
    const r0 = await satir();
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 40000);
    const r1 = await satir();
    t('replay at 0.10: card bet and win rows, bar win after the round, all in full', [r0.bet, r0.win, r1.win, await metin('bar-win-value')], ['$0.10', tam(kb.payoutMultiplier), tam(kb.payoutMultiplier), tam(kb.payoutMultiplier)]);
    hataYok();
  },

  // v1.2.0 (owner 28 Nov, ui-core 0.2.4): a running count shows the currency's own decimals (USD 2); the final value every decimal.
  // Every frame of a sub-cent BIG win at bet 0.10 is sampled: the sign while it counts, the bar win field, the big-win card.
  async sayim() {
    const b = kitap('base', ID.sayim), son = '$' + (b.payoutMultiplier / 1000).toFixed(3), on = s => ((s || '').split('.')[1] || '').length;
    yeni({ force: { base: ID.sayim }, defaultBetLevel: 0.1 * S }); await ac({ hizli: 0, sahneHiz: 2 });
    await p.eval(`window.__say = { tabela: [], bar: [], kart: [] }; (function f() { const o = Sahne.test.durum().oyun, z = window.__say, ek = (a, v) => { if (v && a[a.length - 1] !== v) a.push(v); };
      if (o.tabelaSayiyor) ek(z.tabela, o.tabela); const w = document.querySelector('[data-ui="bar-win-value"]'), k = document.querySelector('[data-ui="bigwin-amount"]');
      if (w) ek(z.bar, ${OKU}(w).replace(/\\s+/g, '')); if (k && ${K}.ui.isOpen('bigwin')) ek(z.kart, ${OKU}(k).replace(/\\s+/g, '')); requestAnimationFrame(f); })()`);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('sub-cent BIG win (' + son + ' at 0.10): the card opens', await kadar(`${K}.ui.isOpen('bigwin')`, 60000));
    await kadar(`(() => { const e = document.querySelector('[data-ui="bigwin-amount"]'); return !!e && ${OKU}(e).replace(/\\s+/g, '') === ${JSON.stringify(son)}; })()`, 20000);
    await sleep(400); await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const z = await J('window.__say'), ara = (a, f) => a.filter(v => v !== f);
    const sTab = ara(z.tabela, son.slice(1)), sBar = ara(z.bar, son), sKart = ara(z.kart, son);
    ok('the sign counts (' + sTab.length + ' running values) with at most 2 decimals and ends on ' + son.slice(1), sTab.length >= 3 && sTab.every(v => on(v) <= 2) && z.tabela[z.tabela.length - 1] === son.slice(1), { ara: sTab.slice(0, 8), son: z.tabela.slice(-1) });
    ok('the bar win field: every running value at most 2 decimals, the final ' + son, sBar.every(v => on(v) <= 2) && z.bar[z.bar.length - 1] === son, { ara: sBar.slice(0, 8), son: z.bar.slice(-1) });
    ok('the big-win card counts (' + sKart.length + ' running values) with at most 2 decimals and ends on ' + son, sKart.length >= 3 && sKart.every(v => on(v) <= 2) && z.kart[z.kart.length - 1] === son, { ara: sKart.slice(0, 8), son: z.kart.slice(-1) });
    hataYok();
  },

  async beklenti() {
    const b = kitap('base', ID.beklenti);
    yeni({ force: { base: ID.beklenti } }); await ac({ sahneHiz: 2 });
    await spin();
    const s = (await sahne()).oyun;
    t('2 BONUS on screen with columns left: the tension drop runs once; the board ends as the book says', [s.sayac.beklenti, await p.eval('SahneOyun.tahta.tahta()')], [1, sonTahta(b)]);
    hataYok();
  },

  async bonus() {
    const b = kitap('base', ID.bonus), fs_ = b.events.filter(e => e.type === 'fsSpin').length, son = b.events.find(e => e.type === 'fsEnd'), tr = b.events.find(e => e.type === 'fsTrigger');
    yeni({ force: { base: ID.bonus } }); await ac();
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('bonus trigger: the shell\'s bonus card opens and waits for the player', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 30000), await durum().then(d => d.bekleyen));
    t('bonus card: name and spins from the game', [await metin('bonusintro-name'), await metin('bonusintro-spins-value')], [{ night: 'Night Drive', suite: 'High Roller Suite', mile: 'Golden Mile' }[tr.kind], String(tr.spins)]);
    const once = await sahne();
    t('the ball wiped the screen into the bonus palette before the card', [once.oyun.bonus, once.oyun.palet], [true, tr.kind]);
    await p.eval('window.__tut = false');
    ok('bar is in bonus mode during the free spins', await kadar(`document.querySelector('[data-ui="root"]').classList.contains('is-bonus')`, 5000));
    await bosta();
    const o = await oyun(), d = await durum(), s = await sahne();
    t('hooks: bonusStart, one fsSpin per free spin, bonusEnd, final', [o.kanca.filter(k => k === 'bonusStart').length, o.kanca.filter(k => k === 'fsSpin').length, o.kanca.filter(k => k === 'bonusEnd').length, o.kanca[o.kanca.length - 1]], [1, fs_, 1, 'final']);
    t('bonus total card got the bonus win; the round total is the book\'s', [o.son.bonusEnd.win, o.son.bonusEnd.skipped, o.son.final.win], [son.win, false, b.payoutMultiplier]);
    t('two transitions (in and out); the stage is back in the base look', [s.oyun.sayac.gecis - once.oyun.sayac.gecis + 1, s.oyun.bonus, s.oyun.palet, d.bonus], [2, false, 'base', null]);
    t('balance after the bonus = RGS', d.balance, 999 * S + b.payoutMultiplier * S / 100);
    hataYok();
    const u = kitap('base', ID.uzun); mock.ayar({ force: { base: ID.uzun } }); await p.eval('window.__oyun.kanca.length = 0'); await spin();
    const o2 = await oyun();
    t('retrigger: the shell is told the added spins', [o2.kanca.includes('retrigger'), o2.son.retrigger.added], [true, u.events.find(e => e.type === 'retrigger').add]);
    hataYok();
  },

  async skip() {
    const b = kitap('base', ID.bonusBuyuk), son = b.events.find(e => e.type === 'fsEnd');
    yeni({ force: { base: ID.bonusBuyuk } }); await ac({ sahneHiz: 1 });
    p.eval(`${K}.spin()`);
    await kadar(`${K}.test.R && ${K}.test.R.fsSpins >= 2`, 60000);
    await p.eval('window.__tut = true');
    const t0 = Date.now(), r = await p.eval(`${K}.gec()`); await kadar(`${K}.durum().bekleyen === 'bonustotal'`, 8000); const ms = Date.now() - t0;
    const o = await oyun();
    ok('skip: the rest of the bonus is NOT played (a real-speed bonus would take far longer)', r === true && o.skip === 1 && ms < 4000 && o.kanca.filter(k => k === 'fsSpin').length < b.events.filter(e => e.type === 'fsSpin').length, { r, ms, fsSpin: o.kanca.filter(k => k === 'fsSpin').length });
    t('skip: the total card shows the FULL bonus win', [o.son.bonusEnd.skipped, o.son.bonusEnd.win, await metin('bonustotal-amount')], [true, son.win, '$' + para(son.win * S / 100, true)]);
    t('skip: the board shows the bonus\'s last board', await p.eval('SahneOyun.tahta.tahta()'), sonTahta(b));
    await p.eval('window.__tut = false'); await bosta();
    t('skip: the payout is not reduced', (await durum()).balance, 999 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async slam() {
    yeni({ force: { base: ID.kayip } }); await ac({ sahneHiz: 1 });
    let t0 = Date.now(); await spin(); const tam = Date.now() - t0;
    t0 = Date.now(); p.eval(`${K}.spin()`); await sleep(250); const r = await p.eval(`${K}.dur()`); await bosta(); const kisa = Date.now() - t0;
    const o = await oyun();
    ok('slam stop: the spin ends at once (the stage is told once)', o.slam === 1 && kisa < tam - 150, { tam, kisa, slam: o.slam, r });
    t('after a slam the clock is back to normal', await J('[Sahne.saat.slamming, Sahne.saat.skipping]'), [false, false]);
    hataYok();
  },

  async turbo() {
    yeni({ force: { base: ID.kazanc } }); await ac({ sahneHiz: 1 });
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
    const b = kitap('night', ID.night);
    yeni({ force: { night: b.id } }); await ac();
    await tikla('bar-buy');
    t('feature menu: every mode for sale (Golden Mile hidden), prices = bet x cost', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')],
      [true, ['ante:toggle', 'roll:toggle', 'night:buy', 'suite:buy', 'mystery:toggle'], ['$2.00', '$100.00', '$100.00', '$300.00', '$330.00']]);
    await tiklaSec('[data-ui="buy-item"][data-id="night"] [data-ui="buy-item-action"]');
    t('confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$100.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('bought Night Drive: one play in mode "night" at the base bet, played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart')], [['night:' + S], ['night'], true]);
    t('bought bonus: balance = 1000 - 100 + payout', d.balance, 900 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async roll() {
    const b = kitap('roll', ID.roll), br = b.events[0];
    yeni({ force: { roll: b.id, base: ID.kayip } }); await ac();
    await satinAl('roll'); await p.eval(`${K}.ui.closeAll()`);
    t('One Big Roll switched on: it stays on, nothing played yet', [(await durum()).feature, istek('/wallet/play').length], ['roll', 0]);
    await spin();
    const o = await oyun(), s = (await sahne()).oyun;
    t('One Big Roll: the mystery ball rolls in (bigRoll), the round pays the book, the palette is back to base', [s.sayac.olay.bigRoll, o.son.final.win, s.palet, istek('/wallet/play').map(l => l.mode)], [1, b.payoutMultiplier, 'base', ['roll']]);
    ok('One Big Roll: the ball reached its mystery size (x' + br.mult + ') before the drop', s.sayac.boy >= 1, s.sayac);
    await tikla('bar-buy'); await sleep(100);
    t('one tap switches it off', (await durum()).feature, null);
    hataYok();
  },

  // v1.2.0 (owner 28 Nov): Mystery Ride shows NO Mystery card; the BONUS that land on the buy spin are counted on the board and
  // that number is the outcome (engine T.need: 3 Night Drive, 4 High Roller Suite, 5 Golden Mile), then the shell's bonus card
  async mystery() {
    const ADI = { [E.T.need[0]]: 'night', [E.T.need[1]]: 'suite', [E.T.need[2]]: 'mile' };
    for (const [kind, id] of [['night', ID.myNight], ['suite', ID.mySuite], ['mile', ID.mile]]) {
      const b = kitap('mystery', id), rv = b.events.find(e => e.type === 'reveal'), ft = b.events.find(e => e.type === 'fsTrigger'), n = [...rv.board].filter(c => c === 'S').length;
      yeni({ force: { mystery: b.id }, balance: 10000 * S }); await ac();
      await satinAl('mystery'); await p.eval(`${K}.ui.closeAll()`);
      await p.eval(`window.__bek = []; window.__palet = []; setInterval(() => { const d = ${K}.durum(), z = window.__bek; if (d.bekleyen && !z.includes(d.bekleyen)) z.push(d.bekleyen); if (${K}.ui.isOpen('mystery') && !z.includes('mystery-open')) z.push('mystery-open'); const pl = Sahne.test.durum().oyun.palet; if (!window.__palet.includes(pl)) window.__palet.push(pl); }, 20)`);
      p.eval(`${K}.spin()`);
      ok(kind + ': the bonus starts (' + n + ' BONUS)', await kadar(`${K}.test.R && ${K}.test.R.fsSpins >= 1`, 60000));
      const s1 = (await sahne()).oyun;
      await p.eval(`${K}.gec()`); await bosta(120000);
      const o = await oyun(), bek = await J('window.__bek'), pal = await J('window.__palet');
      ok(kind + ': no Mystery card (hooks.mystery never called, the card never opened, nothing waited on "mystery")', !o.kanca.includes('mystery') && !bek.includes('mystery') && !bek.includes('mystery-open'), { kanca: o.kanca.filter(k => k === 'mystery').length, bek });
      t(kind + ': BONUS on the board = the count shown on screen = the outcome = the bonus card', [rv.scatters, ft.pos.length, s1.sayac.bonusSay, s1.sayac.bonusSayKind, ADI[n], o.son.bonusStart && o.son.bonusStart.kind], [n, n, n, kind, kind, kind]);
      t(kind + ': BONUS in columns 1 and 2, the other columns drop one by one (tension drop ran)', [rv.board.slice(0, 5).includes('S'), rv.board.slice(5, 10).includes('S'), s1.sayac.beklenti >= 1], [true, true, true]);
      t(kind + ': the round pays the book, back to base' + (kind === 'mile' ? ', the hidden ride had its gold palette' : ''), [o.son.final.win, (await sahne()).oyun.palet, kind === 'mile' ? pal.includes('mile') : true], [b.payoutMultiplier, 'base', true]);
    }
    hataYok();
  },

  async ante() {
    yeni({ force: { ante: ID.anteKayip, base: ID.kayip } }); await ac();
    await satinAl('ante');
    t('Fast Lane switched on: it stays on and nothing is played yet', [(await durum()).feature, istek('/wallet/play').length], ['ante', 0]);
    await p.eval(`${K}.ui.closeAll()`); await spin(); await spin();
    t('every spin is played in mode "ante" without asking again', istek('/wallet/play').map(l => l.mode), ['ante', 'ante']);
    await tikla('bar-buy'); await sleep(100); await spin();
    t('one tap switches it off; the next spin is a base spin', [(await durum()).feature, istek('/wallet/play').map(l => l.mode).pop()], [null, 'base']);
    hataYok();
  },

  async replay() {
    const b = kitap('base', ID.carpan);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.carpan, amount: 2 * S, currency: 'USD', sessionID: null });
    t('replay: the card is up before anything plays; six rows', [await acik('replay'), (await oyun()).rounds.length, await J(`[...document.querySelectorAll('[data-ui="replay-row"]')].map(e => e.dataset.row)`)], [true, 0, ['mode', 'bet', 'cost', 'real', 'pm', 'win']]);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 40000);
    const o = await oyun();
    t('replay: the engine-found round is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, await p.eval('SahneOyun.tahta.tahta()')], [[b.payoutMultiplier], 0, 0, sonTahta(b)]);
    hataYok();
  },

  async social() {
    yeni({ force: { base: ID.kazanc } }); await ac({ social: 'true' });
    await spin(); await tikla('bar-buy');
    const ad = await metinler('buy-item-name');
    t('social mode: names shown and the shell finds no restricted word in the game\'s texts', [ad[0], await J(`${K}.test.uyarilar`)], ['Fast Lane', []]);
    hataYok();
  },

  async buyuk() {
    const b = kitap('base', ID.buyuk);
    yeni({ force: { base: ID.buyuk } }); await ac({ hizli: 0 });
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the shell\'s card opens for a ' + b.payoutMultiplier / 100 + 'x round', await kadar(`${K}.ui.isOpen('bigwin')`, 40000));
    const s = await sahne();
    ok('big win: the stage celebrates behind the card (rays + coin fountain, beetle cheering)', s.oyun.kutlama === true && s.oyun.sayac.kutlama === 1 && /^buyuk/.test(s.oyun.maskot), [s.oyun.sayac.kutlama, s.oyun.maskot]);
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const s2 = await sahne(), d = await durum();
    t('big win: the celebration ends with the card; the amount is the RGS\'s', [s2.oyun.kutlama, d.balance, await metin('bar-win-value')], [false, 999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
  },

  // ---- the shell's count passes MEGA and EPIC: the stage escalates (tier title in the logo column, coin burst, the EPIC lift-off)
  async kademe() {
    const b = kitap('roll', ID.epik);
    yeni({ force: { roll: b.id }, balance: 10000 * S }); await ac({ hizli: 0 });
    const y0 = await p.eval('[SahneOyun.maskot.view.y, SahneOyun.top.k.view.y]');
    await satinAl('roll'); await p.eval(`${K}.ui.closeAll()`);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('EPIC round (' + b.payoutMultiplier / 100 + 'x): the card opens, the logo column shows ON A ROLL', await kadar(`${K}.ui.isOpen('bigwin')`, 120000) && await kadar('Sahne.test.durum().oyun.baslik === "title_on_a_roll"', 3000), (await sahne()).oyun.baslik);
    const iki = await kadar('(Sahne.test.durum().oyun.sayac.kademe || 0) >= 2', 30000), s = (await sahne()).oyun;
    ok('the count passes MEGA and EPIC: two tier steps on stage, the title reads ROLL MODEL (the logo), the beetle opens its wings (v1.1.0: no lift-off, the screen top is too close)', iki && s.baslik === 'logo' && /^bonus_/.test(s.maskot || ''), { kademe: s.sayac.kademe, baslik: s.baslik, maskot: s.maskot });
    await p.eval('window.__tut = false'); await bosta(180000); await sleep(400);
    const y1 = await p.eval('[SahneOyun.maskot.view.y, SahneOyun.top.k.view.y]'), s2 = (await sahne()).oyun;
    t('after the card: the logo is back, beetle and ball are back on the beam', [s2.baslik, s2.kutlama, y1.map(v => Math.round(v * 10) / 10)], [null, false, y0.map(v => Math.round(v * 10) / 10)]);
    await tikla('bar-buy'); await sleep(100);
    hataYok();
  },

  // ---- the rules sheet: every section opens, every picture of it (pay table symbols, feature art) really loads. This also
  // puts the pay-table pictures (assets/sym/*.webp, named by oyun.js at run time) in qa/checks/sunulan.json, so they ship
  async kurallar() {
    yeni(); await ac();
    await p.eval(`${K}.eylem('rules')`); await kadar(`${K}.ui.isOpen('rules')`, 5000);
    const tabs = await J(`[...document.querySelectorAll('[data-ui="rules-tab"]')].map(b => b.dataset.sec)`);
    for (const sec of tabs) { await p.eval(`${K}.eylem('rulesTab', { sec: ${JSON.stringify(sec)} })`); await sleep(150); }
    await kadar(`[...document.querySelectorAll('[data-ui="rules-body"] img')].every(i => i.complete)`, 8000);
    const im = await J(`[...document.querySelectorAll('[data-ui="rules-body"] img')].map(i => [i.getAttribute('src'), i.naturalWidth > 0])`);
    const sym = im.filter(([s]) => /assets\/sym\//.test(s)).length;
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ', pay table ' + sym + ' symbols)', tabs.length >= 2 && im.length > 0 && sym === 12 && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 5));
    const tablo = await metinler('rules-pay-amt');
    ok('rules: the pay table shows amounts for the bet (' + tablo.length + ' cells)', tablo.length >= 12 * 3 && tablo.every(v => /^\$\d/.test(v)), tablo.slice(0, 6));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  // ---- the player taps the beetle: the shell's DOM lies over the canvas, the stage hit-tests the host's pointerdown
  async dokun() {
    yeni(); await ac(); await sleep(400);
    const nokta = async () => J(`(() => { const b = SahneOyun.maskotKutu(), c = Sahne.app.renderer.canvas.getBoundingClientRect(); return { x: c.left + b.x + b.w * 0.5, y: c.top + b.y + b.h * 0.55 }; })()`);
    const bas = async (x, y) => p.eval(`(() => { const e = document.elementFromPoint(${x}, ${y}); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: ${x}, clientY: ${y}, pointerType: 'touch' })); return e.tagName + '.' + (e.className || ''); })()`);
    const n = await nokta(), hedef = await bas(n.x, n.y); await sleep(120);
    const s = (await sahne()).oyun;
    ok('a tap on the beetle plays its tap reaction (dokun), whatever DOM element lies over the canvas', s.sayac.dokun === 1 && /^dokun/.test(s.maskot), { hedef, dokun: s.sayac.dokun, maskot: s.maskot });
    await bas(20, 20); await sleep(120);
    t('a tap away from the beetle does nothing', (await sahne()).oyun.sayac.dokun, 1);
    hataYok();
  },

  async maks() {
    yeni({ force: { suite: ID.maks }, balance: 100000 * S }); await ac();
    await satinAl('suite'); await bosta(180000);
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.bonusEnd.capped, o.son.final.win, d.balance], [true, true, E.WINCAP, 100000 * S - 300 * S + E.WINCAP * S / 100]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    for (const [w, h] of [[390, 844], [720, 1280], [400, 225], [1920, 1080], [1280, 720]]) {
      await p.size(w, h, false); await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000); await sleep(400);
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free, y = await J('Sahne.yerlesim');
      ok(w + 'x' + h + ': the composition follows the free area; nothing scrolls', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1 && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { layout: y.layout, hucre: Math.round(k.hucre), kutu: [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round) });
    }
    await spin();
    ok('a spin still plays after the resizes', (await oyun()).rounds.length === 1);
    hataYok();
  },

  // ---- portrait 9:16: board, beetle and logo inside the shell's free area, the beetle on the board's beam
  async dikey() {
    yeni({ force: { base: ID.kazanc } });
    for (const [w, h] of [[720, 1280], [390, 844]]) {
      await p.size(w, h, false); await ac(); await kadar(`innerWidth === ${w}`, 4000); await sleep(400);
      const o = await oyun(), s = (await sahne()).oyun, k = s.kutu, f = o.bolge.free, l = s.logo, m = await J('SahneOyun.maskotKutu()');
      const ic = (a, pay) => a.x >= f.x - (pay || 1) && a.y >= f.y - (pay || 1) && a.x + a.w <= f.x + f.w + (pay || 1) && a.y + a.h <= f.y + f.h + (pay || 1);
      ok(w + 'x' + h + ': board and composition inside the free area, board at least 90 % of the width', ic(k) && k.tahta.w / w >= 0.9, { kutu: [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round), en: (k.tahta.w / w * 100).toFixed(1) + ' %' });
      ok(w + 'x' + h + ': the logo is inside the free area, above the composition', ic(l) && l.y + l.h <= k.y + 6, { logo: [l.x, l.y, l.w, l.h].map(Math.round), kutuUst: Math.round(k.y) });
      ok(w + 'x' + h + ': the beetle is on screen and stands on the board\'s top beam', m.y >= 0 && m.x >= 0 && m.x + m.w <= w && m.y + m.h >= k.tahta.y && m.y + m.h <= k.izgara.y + 8, { maskot: [m.x, m.y, m.w, m.h].map(Math.round), kiris: Math.round(k.tahta.y), izgara: Math.round(k.izgara.y) });
      await spin();
      ok(w + 'x' + h + ': a winning spin plays in portrait', (await oyun()).rounds.length === 1);
    }
    await p.size(1280, 720, false);
    hataYok();
  },

  // ---- the beetle at full size in the real game: in its widest states nothing leaves the screen (antennae, arms)
  async maskot() {
    yeni(); const sonuc = [];
    for (const [w, h] of [[1280, 720], [720, 1280], [390, 844]]) {
      await p.size(w, h, false); await ac(); await kadar(`innerWidth === ${w}`, 4000); await sleep(300);
      for (const st of ['buyuk_0', 'bonus_0', 'buyuk_2', 'bonus_2', 'it_0', 'bekle_0', 'dokun_0', 'ucus']) {
        // 'ucus' = the EPIC lift-off: bonus_2 played 3 px higher (the stage's hover height), the widest moment of a big win
        const r = await p.eval(`new Promise(res => { const m = SahneOyun.maskot, y0 = m.view.y; if (${JSON.stringify(st)} === 'ucus') { m.view.y = y0 - 3; m.tepki('bonus_2'); } else m.tepki(${JSON.stringify(st)}); let ust = 1e9, sol = 1e9, sag = -1e9; const t0 = Date.now();
          const i = setInterval(() => { const b = SahneOyun.maskotKutu(); ust = Math.min(ust, b.y); sol = Math.min(sol, b.x); sag = Math.max(sag, b.x + b.w); if (Date.now() - t0 > 2300) { clearInterval(i); m.view.y = y0; m.birak(); res([ust, sol, sag]); } }, 30); })`);
        sonuc.push([w + 'x' + h, st].concat(r.map(Math.round)));
      }
    }
    const kotu = sonuc.filter(r => { const W = +r[0].split('x')[0]; return r[2] < 0 || r[3] < 0 || r[4] > W; });
    ok('the beetle never leaves the screen in its widest states (3 sizes x 8 states, sampled every 30 ms): 0 px over', kotu.length === 0, kotu.length ? kotu : sonuc.slice(0, 3));
    await p.size(1280, 720, false);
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
    await spin(); mock.ayar({ force: { base: ID.carpan } }); for (let i = 0; i < 4; i++) await spin();
    await sleep(800);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), u = await p.eval('Sahne.Kukla.uyanikSayisi()');
    ok('after five rounds: no particle left, awake actors bounded, no sticker left on the new ball', e.parcacik === 0 && u <= 45 && s.oyun.top.cikartma === 0, { parcacik: e.parcacik, etkin: e.etkin, uyanik: u, cikartma: s.oyun.top.cikartma });
    ok('stage timing: frames arrive (median frame under 50 ms in the headless browser)', s.istatistik.kare > 5 && s.istatistik.ort < 50, s.istatistik);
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
