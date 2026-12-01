#!/usr/bin/env node
/* Behaviour checks of the game on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8682] [--yavas]
   Groups: kurulum acilis tur klip bonus tag mystery gizli offer skip slam turbo otomatik alim ante replay social sosyal buyuk maks boyut hata temizlik
   (Eye Owe You: adapted from kits/sablon-oyun; the engine's events are reveal / win / ledger / fsTrigger / fsSpin / retrigger /
   wincap / fsEnd / finalWin, its layers E.strataFor(mode), its pack window.BUNS_PACK)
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
// the installed ui-core version (game/ui/SURUM.json): money rules changed in 0.2.6 (balance and bet in the currency's own decimals)
const KIT_SURUM = (() => { try { return JSON.parse(fs.readFileSync(path.join(GAME, 'ui', 'SURUM.json'), 'utf8')).cekirdek; } catch (e) { return '0'; } })();
const surumEn = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return true; };
const KIT026 = surumEn(KIT_SURUM, '0.2.6');
// stake.us restricted phrases: the kit's newest list (studio-kit/kits/ui-core/metin.js; the Stake list + cost / costs + inflections)
const METIN = require(path.join(KITS, 'ui-core', 'metin.js'));
// every visible text of the page (text nodes + aria-label / alt / title / placeholder), as the kit's sosyalTara reads it
const DOM_METIN = `(() => { const out = [], W = e => getComputedStyle(e);
  for (const e of [document.body, ...document.body.querySelectorAll('*')]) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.tagName) || !e.getClientRects().length || W(e).visibility === 'hidden') continue;
    const u = e.closest('[data-ui]'), yer = u ? u.dataset.ui : e.tagName.toLowerCase();
    let t = ''; for (const n of e.childNodes) if (n.nodeType === 3) t += n.nodeValue;
    if (t.trim()) out.push([yer, t.trim()]);
    for (const a of ['aria-label', 'alt', 'title', 'placeholder']) { const v = e.getAttribute(a); if (v && v.trim()) out.push([yer + '@' + a, v.trim()]); }
  } return out; })()`;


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
// USD with every significant RGS decimal (at least 2, at most 4, trailing zeros dropped): the rule the kit's money.format follows
const tamPara = atomik => '$' + (atomik / S).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const para = (atomik, win) => (atomik / S).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: win ? 4 : 2 });
// ids with a wanted shape (deterministic engine; never a random spin loop)
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const VAL = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'math', 'validation.json'), 'utf8')); } catch (e) { return null; } })();
const katman = (mode, k) => E.strataFor(mode)[k].from;
const REG_W = () => E.REG.concat(['W']);
const tahtaDiz = b => [0, 1, 2, 3, 4].map(c => [0, 1, 2, 3].map(r => { const ch = b[c * 4 + r]; return ch === 'S' || ch === 'W' ? ch : E.REG[+ch - 1]; }));
const ID = {
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0),
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5),                    // bet 0.10 pays a sub-cent amount
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000, 200000),               // 20x without a bonus
  bonus: kimlikBul('base', b => !sade(b) && b.payoutMultiplier < 2000 && !b.events.some(e => e.type === 'retrigger') && b.events.some(e => e.type === 'ledger' && e.add != null)),
  bonusBuyuk: kimlikBul('base', b => !sade(b) && b.payoutMultiplier >= 5000 && b.payoutMultiplier < E.WINCAP),
  uzun: kimlikBul('base', b => b.events.some(e => e.type === 'retrigger' && e.add > 0)),
  maks: VAL && VAL.modes.tag.examples.maxWin,                                                 // a natural max-win Tag Sale (math/validation.json)
  carpan: kimlikBul('base', b => sade(b) && b.events.some(e => e.type === 'win' && e.lines.some(l => l.mult > 1))),
  tag: kimlikBul('tag', b => b.payoutMultiplier < 30000),
  mysteryIou: katman('mystery', 0) + 3,
  mysteryTag: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'tag') && b.payoutMultiplier < 100000),
  mysteryPaid: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'paid') && b.payoutMultiplier < 200000),
  offer: kimlikBul('offer', b => b.payoutMultiplier < 10000),
};
// rounds whose wins show every paying symbol and the WILD at least once (the 'klip' group plays them)
const KLIP_IDS = (() => { const need = new Set(REG_W()), ids = []; for (let id = 1; id < 6000 && need.size; id++) { const b = E.playRound('base', id); if (!sade(b)) continue; const w = b.events.find(e => e.type === 'win'); if (!w) continue;
  const rv = b.events[0], got = new Set(); for (const l of w.lines) { got.add(l.sym); E.LINES[l.line].slice(0, l.count).forEach((r, c) => { if (rv.board[c * 4 + r] === 'W') got.add('W'); }); }
  let n = 0; for (const g of got) if (need.delete(g)) n++; if (n) ids.push(id); } return ids; })();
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
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    const a = JSON.stringify(E.playRound('base', ID.bonus)), b = JSON.stringify(E.playRound('base', ID.bonus));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = E.playRound(m, i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    ok('test ids found by the engine', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => Number.isInteger(id) && id >= 1 && E.stratumOf(m, id) >= 0)));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const defs = fs.readdirSync(path.join(GAME, 'anim', 'semboller')).filter(f => f.endsWith('.json')).map(f => path.join(GAME, 'anim', 'semboller', f));
    const kd = spawnSync(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-denetim.js')].concat(defs, ['maskot', 'maskot_on', 'maskot_lup'].map(n => path.join(GAME, 'anim', n + '.json'))), { encoding: 'utf8' });
    ok('clip audit: no violation in the symbol and mascot clips (kits/sahne/kanit/klip-denetim.js)', kd.status === 0, (kd.stdout || '').split('\n').filter(l => /VIOLATIONS|^\s+- .*(win|land):/.test(l)).slice(0, 4).join(' | ') || 'PASS');
    t('every engine symbol has a definition', REG_W().concat(['S']).filter(s => !defs.some(f => path.basename(f) === s + '.json')), []);
    const sa = spawnSync(process.execPath, [path.join(__dirname, 'ses-adlar.js')], { encoding: 'utf8' });
    ok('sound wiring: every engine event has a handler, every clip / stage / shell sound name is in a manifest (tools/ses-adlar.js)', sa.status === 0, (sa.stdout || sa.stderr || '').trim().split('\n').slice(0, 4).join(' | '));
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
    t('a full board of symbol actors', await p.eval('SahneOyun.tahta.tahta().flat().filter(Boolean).length'), 20);
    const tk = s.oyun.tahtaKutu;
    ok('16:9: board + frame centred, showcase block (head + board) at least 80 % of the window height', Math.abs(tk.x + tk.w / 2 - 640) < 3 && (k.h / 720) >= 0.8, { tahtaY: (tk.h / 720 * 100).toFixed(1) + ' %', blokY: (k.h / 720 * 100).toFixed(1) + ' %', merkez: (tk.x + tk.w / 2).toFixed(1) });
    await sleep(400);
    const yasam = await p.eval('(() => { let n = 0; for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) { const a = SahneOyun.tahta.aktor(c, r); if (a && a.klip === "idle") n++; } return [n, Sahne.Kukla.uyanikSayisi(), SahneOyun.maskot.durum]; })()');
    ok('idle life: every symbol loops its idle clip, the mascot is in its idle state', yasam[0] === 20 && yasam[1] >= 20 && yasam[2] === 'idle', yasam);
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.reel_stop, Object.keys(ev).length]; })()');
    ok('sound: one engine for shell and stage (Kabuk.ses bound, Sahne.sfx filtered by the stage)', ses[0] === 'function' && await p.eval('typeof SahneOyun.sesSuz === "function"'), ses);
    t('shell told the stage its speed and layout', [o.hiz.length > 0, !!o.bolge, o.basla], [true, true, true]);
    t('no warnings from the shell (brand mix, restricted words)', await J(`${K}.test.uyarilar`), []);
    // the rules pages: every picture they name loads (pay table symbols, feature art); this also puts them on the served list
    // that tools/package-release.py ships (they are built from a prefix in oyun.js, so no scan of the source finds them)
    await p.eval(`${K}.eylem('rules')`); await kadar(`${K}.ui.isOpen('rules')`, 5000);
    await p.eval(`document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; if (!i.complete) i.src = i.src; })`);
    await kadar(`[...document.querySelectorAll('img')].every(i => i.complete)`, 10000);
    const res = await J(`[...document.querySelectorAll('img')].filter(i => i.offsetParent !== null || i.closest('[data-ui^="rules"]')).map(i => [i.getAttribute('src'), i.naturalWidth])`);
    const kart = res.filter(r => (r[0] || '').includes('kart/sym-'));
    ok('rules: every picture loads, the pay table shows all 11 symbol cards', res.length > 0 && res.every(r => r[1] > 0) && new Set(kart.map(r => r[0])).size === 11, { resim: res.length, bozuk: res.filter(r => !(r[1] > 0)).map(r => r[0]), kart: kart.length });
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
    t('the board shows the book\'s board', await p.eval('SahneOyun.tahta.tahta()'), tahtaDiz(b.events[0].board));
    const m = kitap('base', ID.carpan); mock.ayar({ force: { base: ID.carpan } }); await spin();
    const L = m.events[0].lens, hucre = L[2] === 1 ? 'h' + L[0] + L[1] : L[2] === 2 ? 'p' + L[0] + L[1] : 'teklif', ty = await J('SahneOyun.tepkiSay');
    t('the loupe appraised the book\'s cell and its tag flew onto the win (the pawnbroker winced)', [(await J('SahneOyun.kuklalar.lup.durum')).replace(/_.*$/, ''), (ty.odeme_acisi || 0) + (ty.odeme_acisi_x50 || 0) > 0], [hucre, true]);
    hataYok();
    // sub-cent payout in full: bet 0.10, a multiplier ending in 5 hundredths
    const kb = kitap('base', ID.kurus);
    yeni({ force: { base: ID.kurus }, defaultBetLevel: 0.1 * S }); await ac(); await spin();
    const beklenen = '$' + (kb.payoutMultiplier / 1000).toFixed(3);
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    // ... and the BALANCE: Engine Support issue 30 Nov (kit ui-core 0.2.6): balance and bet in the currency's own decimals (USD 2),
    // sub-cent cut toward zero (never shown higher than it is); before 0.2.6 the kit showed every RGS decimal (chief's rule 26 Nov)
    const bakiyeK = 1000 * S - 0.1 * S + kb.payoutMultiplier * 0.1 * S / 100, dK = await durum();
    const bakiyeMetin = KIT026 ? '$' + (Math.floor(bakiyeK / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : tamPara(bakiyeK);
    t('balance in the bar (' + bakiyeMetin + (KIT026 ? ', 2 decimals, cut' : ', every RGS decimal') + ', kit ' + KIT_SURUM + ')', [dK.balance, await metin('bar-balance-value')], [bakiyeK, bakiyeMetin]);
    t('bet in the bar: 2 decimals ($0.10)', await metin('bar-bet-value'), '$0.10');
    hataYok();
  },

  async bonus() {
    const b = kitap('base', ID.bonus), fs_ = b.events.filter(e => e.type === 'fsSpin').length, son = b.events.find(e => e.type === 'fsEnd');
    yeni({ force: { base: ID.bonus } }); await ac();
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('bonus trigger: the shell\'s bonus card opens and waits for the player', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 20000), await durum().then(d => d.bekleyen));
    t('bonus card: name and spins from the game', [await metin('bonusintro-name'), await metin('bonusintro-spins-value')], ['I.O.U. Spins', '10']);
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
    const sy = await J('SahneOyun.sayac.olay'), ty = await J('SahneOyun.tepkiSay');
    t('I.O.U.: every ledger event played (notes to the spike), the pawnbroker wrote them down, bonus then base music', [sy.ledger, ty.deftere_yaz > 0, (await J('SahneOyun.muzikGunluk')).slice(-2)], [b.events.filter(e => e.type === 'ledger').length, true, ['bonus', 'base']]);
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
    const b = kitap('iou', katman('iou', 0) + 7);
    yeni({ force: { iou: b.id } }); await ac();
    await tikla('bar-buy');
    t('feature menu: every mode (Mystery included; the hidden Paid in Full has no card) with prices = bet x cost', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')],
      [true, ['ante:toggle', 'offer:toggle', 'iou:buy', 'tag:buy', 'mystery:toggle'], ['$2.00', '$100.00', '$50.00', '$150.00', '$200.00']]);
    await tiklaSec('[data-ui="buy-item"][data-id="iou"] [data-ui="buy-item-action"]');
    t('confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$50.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('bought bonus: one play in mode "iou" at the base bet, played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart')], [['iou:' + S], ['iou'], true]);
    t('bought bonus: balance = 1000 - 50 + payout', d.balance, 950 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async ante() {
    yeni({ force: { ante: 3, base: ID.kayip } }); await ac();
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
    t('replay: the recorded round is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, await p.eval('SahneOyun.tahta.tahta()')], [[b.payoutMultiplier], 0, 0, tahtaDiz(b.events[0].board)]);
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
    yeni({ force: { base: ID.kazanc }, currency: 'XGC' }); await ac({ social: 'true', currency: 'XGC' });
    await spin(); await tikla('bar-buy');
    const ad = await metinler('buy-item-name');
    t('social mode: the game\'s social names are used and the shell finds no restricted word in the game\'s texts', [ad[0], await J(`${K}.test.uyarilar`)], ['Extra Tickets', []]);
    await p.eval(`${K}.ui.closeAll()`); const r = await J(`${K}.sosyalTara()`);
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), taranan: r.taranan, not: r.not });
    hataYok();
  },

  async sosyal() {
    // 1. the game object (node, no browser): every mode name / line / id, bonus name / rule, panel, rules page (how / pay / feat), dictionary
    const yerler = [];
    { const g = { location: { search: '?social=true' }, Motor: E, OYUN_PAKET: mock.paket, SahneOyun: { esikler: {} }, Kabuk: { baslat: ({ oyun }) => oyun } }; g.window = g;
      const kod = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8'); new Function('window', 'globalThis', kod)(g, g);
      const o = g.Oyun.baslat({ host: null }), sv = (x, k) => (x ? x[k + 'Social'] || x[k] : '');
      const add = (y, v) => { if (v) yerler.push(['oyun.' + y, String(v)]); };
      add('ad', o.ad);
      for (const m of o.modlar) { add('modlar.' + m.id + '.id', String(m.id).replace(/[_-]+/g, ' ')); add('modlar.' + m.id + '.ad', sv(m, 'ad')); add('modlar.' + m.id + '.cumle', sv(m, 'cumle')); }
      for (const [k, b] of Object.entries(o.bonuslar || {})) { add('bonuslar.' + k + '.ad', sv(b, 'ad')); add('bonuslar.' + k + '.kural', sv(b, 'kural')); }
      (o.paneller || []).forEach((x, i) => { add('paneller.' + i + '.baslik', sv(x, 'baslik')); add('paneller.' + i + '.metin', sv(x, 'metin')); });
      const KR = o.kurallar({ social: true, dil: 'en' });
      for (const sec of ['how', 'pay', 'feat', 'gen']) (KR[sec] || []).forEach((x, i) => { add('kurallar.' + sec + i + '.html', x.html); add('kurallar.' + sec + i + '.ad', x.ad); (x.semboller || []).forEach((y, j) => add('kurallar.' + sec + i + '.sym' + j, y.ad)); });
      const MT = o.metin || {}; for (const [k, v] of Object.entries(Object.assign({}, MT.en || {}, MT.social || {}))) add('metin.' + k, v);
      const ac2 = (o.modlar.find(m => m.id === 'mystery') || {}).cumleSocial || '';
      ok('social copy: the hidden bonus is "Settled in Full" and the Mystery line names it', /Settled in Full/.test(ac2) && (o.bonuslar.full || {}).adSocial === 'Settled in Full', ac2); }
    // 2. the running game, social=true, currency XGC: the idle screen, the feature menu, each confirmation, the rules page, settings,
    //    the kit's own sweep (Kabuk sosyalTara, ui-core 0.2.6+) and a Mystery round that ends in the hidden bonus (bonus card, total card)
    const b = kitap('mystery', ID.mysteryPaid);
    yeni({ force: { mystery: b.id }, balance: 100000 * S, currency: 'XGC' }); await ac({ social: 'true', currency: 'XGC' });
    const al = async on => { for (const [y, m] of await J(DOM_METIN)) yerler.push([on + ':' + y, m]); };
    await al('idle');
    await tikla('bar-buy'); await kadar(`${K}.ui.isOpen('buy')`, 5000); await al('buy');
    const itemler = await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id)`);
    for (const id of itemler) {
      await tiklaSec(`[data-ui="buy-item"][data-id="${id}"] [data-ui="buy-item-action"]`);
      if (await kadar(`${K}.ui.isOpen('confirm')`, 3000)) { await al('confirm.' + id); await tikla('confirm-cancel'); await kadar(`!${K}.ui.isOpen('confirm')`, 3000); }
      if (!await acik('buy')) { await tikla('bar-buy'); await kadar(`${K}.ui.isOpen('buy')`, 5000); }
    }
    await p.eval(`${K}.ui.closeAll()`);
    await p.eval(`${K}.eylem('rules')`); await kadar(`${K}.ui.isOpen('rules')`, 5000); await al('rules'); await p.eval(`${K}.ui.closeAll()`);
    const tara = await p.eval(`typeof ${K}.sosyalTara === 'function'`);
    let kit = null;
    if (tara) { kit = await J(`${K}.sosyalTara({ ekranlar: true })`); ok('kit sweep (Kabuk.sosyalTara): clean in social mode, XGC, no "$"', kit.temiz === true, { bulunan: kit.bulunan.slice(0, 6), dolar: kit.dolar.slice(0, 4), taranan: kit.taranan, not: kit.not }); }
    // the Mystery round: the cards it opens are read every 60 ms
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="mystery"] [data-ui="buy-item-action"]'); await al('confirm.mystery.ok'); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await p.eval(`window.__tut = false; window.__metin = new Map(); window.__metinT = setInterval(() => { for (const [y, m] of ${DOM_METIN}) window.__metin.set(y + '|' + m, [y, m]); }, 60)`);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    // the bonus card and the total card are held open and read whole (the painted name is read through its aria-label)
    const kartlar = {};
    for (const kart of ['bonusintro', 'bonustotal']) {
      if (await kadar(`${K}.durum().bekleyen === '${kart}'`, 120000)) { await sleep(400); kartlar[kart] = await metin(kart + '-name'); await al('kart.' + kart); }
      await p.eval(`${K}.eylem('continue', { of: '${kart}' })`);
    }
    await p.eval('window.__tut = false'); await bosta(180000);
    const tur = await J(`(clearInterval(window.__metinT), [...window.__metin.values()])`);
    for (const [y, m] of tur) yerler.push(['round:' + y, m]);
    t('social Mystery round: the bonus card names the hidden bonus "Settled in Full"', kartlar.bonusintro, 'Settled in Full');
    // the kit's sweep once more in XSC (the other social currency)
    if (kit) { yeni({ currency: 'XSC' }); await ac({ social: 'true', currency: 'XSC' }); const k2 = await J(`${K}.sosyalTara({ ekranlar: true })`);
      ok('kit sweep in XSC too: clean, the balance ends in SC', k2.temiz === true && / SC$/.test(await metin('bar-balance-value') || ''), { bulunan: k2.bulunan.slice(0, 4), dolar: k2.dolar.slice(0, 4), bakiye: await metin('bar-balance-value') }); }
    // 3. the replay card in social mode
    yeni(); await ac({ replay: 'true', social: 'true', game: AYAR.slug, version: '1', mode: 'mystery', event: ID.mysteryIou, amount: S, currency: 'XGC', sessionID: null });
    await kadar(`${K}.ui.isOpen('replay')`, 10000); await al('replay');
    // every text against the kit's list; and no "$" in XGC
    const bulunan = [], dolar = [];
    for (const [y, m] of yerler) { const f = METIN.findRestricted(m); if (f.length) bulunan.push(y + ' [' + f.join(',') + ']: ' + m.replace(/<[^>]+>/g, ' ').slice(0, 90)); if (!y.startsWith('oyun.') && m.includes('$')) dolar.push(y + ': ' + m.slice(0, 60)); }
    const say = { oyun: yerler.filter(x => x[0].startsWith('oyun.')).length, ekran: yerler.filter(x => !x[0].startsWith('oyun.')).length, kit: kit ? kit.taranan : 'kit < 0.2.6' };
    const alan = {}; for (const [y] of yerler) { const k = y.split(/[:.]/)[0]; alan[k] = (alan[k] || 0) + 1; }
    yaz(path.join(QA, 'checks', 'sosyal.json'), { tarih: new Date().toISOString(), kit: KIT_SURUM, say, alan, bulunan, dolar, metinler: yerler.length });
    ok('social mode: no restricted phrase in any text a player can read (' + yerler.length + ' texts: game object ' + say.oyun + ', screens ' + say.ekran + ')', bulunan.length === 0, bulunan.slice(0, 5));
    ok('social mode (XGC): no "$" on any screen, the balance ends in GC', dolar.length === 0 && /GC$/.test(await metin('bar-balance-value') || 'GC'), dolar.slice(0, 4));
    t('social mode: the shell has no warning', await J(`${K}.test.uyarilar`), []);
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
    yeni({ force: { tag: ID.maks }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="tag"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.bonusEnd.capped, o.son.final.win, d.balance], [true, true, E.WINCAP, 100000 * S - 150 * S + E.WINCAP * S / 100]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    await p.size(1279, 719, false); await sleep(400);            // the first resize after a load is dropped by the headless driver: spend it here
    for (const [w, h] of [[720, 1280], [390, 844], [400, 225], [1920, 1080], [1280, 720]]) {
      await p.size(w, h, false); await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000);
      // the shell reports the new free area a frame or two later: wait for it (else the previous size is measured)
      const uyar = `window.__oyun.bolge && Math.abs(window.__oyun.bolge.free.w - innerWidth) < 2 && Sahne.yerlesim && Math.abs(Sahne.yerlesim.gorunen.w * Sahne.yerlesim.k - innerWidth) < 3`;
      // the headless driver drops some resizes of an open page (390x844 stays 1280 wide): then the page is opened again at that size
      if (!await p.eval(`innerWidth === ${w} && innerHeight === ${h}`)) { await p.size(w, h, false); await ac(); await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000); }
      // ... and the stage must have re-placed itself for this orientation (SahneOyun.durum.port); a resize the driver half-applies
      // (innerWidth right, no resize event reached the stage) is the same dropped resize: open the page again at that size
      const yerlesti = `${uyar} && SahneOyun.durum.port === ${h > w}`;
      await p.eval(`${K}.ui.relayout()`);
      if (!await kadar(yerlesti, 4000)) { await p.size(w, h, false); await ac(); await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000); await p.eval(`${K}.ui.relayout()`); await kadar(yerlesti, 6000); }
      await sleep(350);
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free, y = await J('Sahne.yerlesim');
      if (h > w) { const tk = (await sahne()).oyun.tahtaKutu; ok(w + 'x' + h + ': portrait layout, the showcase (head + board) fills the width, the head sits on the frame', (await J('SahneOyun.durum.port')) === true && k.w >= w * 0.9 && tk.y > k.y, { kutu: [k.x, k.y, k.w, k.h].map(Math.round), tahta: [tk.x, tk.y, tk.w, tk.h].map(Math.round) }); }
      ok(w + 'x' + h + ': the composition follows the free area; nothing scrolls', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1 && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { layout: y.layout, hucre: Math.round(k.hucre), kutu: [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round) });
    }
    await spin();
    ok('a spin still plays after the resizes', (await oyun()).rounds.length === 1);
    hataYok();
  },

  // every symbol plays its own land and win clip in the game; the mascot answers the engine's events
  async klip() {
    yeni(); await ac();
    for (const id of KLIP_IDS) { mock.ayar({ force: { base: id } }); await spin(); }
    mock.ayar({ force: { base: ID.bonus } }); await spin();
    const k = await J('SahneOyun.klipSay'), hepsi = REG_W().concat(['S']), eksik = hepsi.filter(id => !(k[id + '.land'] > 0) || !(k[id + '.win'] > 0));
    ok('every symbol (9 paying + WILD + BONUS) played its own land AND win clip in real rounds', eksik.length === 0, eksik.length ? { eksik, k } : hepsi.map(id => id + ' ' + k[id + '.land'] + '/' + k[id + '.win']).join(' '));
    ok('I.O.U. note (X2) played its clips', k['X2.land'] > 0 && k['X2.win'] > 0, k);
    const ty = await J('SahneOyun.tepkiSay'), gerek = ['ekspertiz', 'kayip', 'bonus_giris', 'bonus_durus', 'deftere_yaz'];
    ok('the mascot reacted to the engine events (appraisal, loss, win, bonus entry, ledger)', gerek.every(d => ty[d] > 0) && (ty.kucuk_kazanc > 0 || ty.odeme_acisi > 0), ty);
    const sg = await J('SahneOyun.sesGunluk');
    ok('stage sounds reached the engine (landing per reel, win family, ledger)', ['reel_stop', 'spin_start'].every(a => sg.includes(a)) && sg.some(a => /^land_/.test(a)) && sg.some(a => /^win_(small|mid|big)$/.test(a)) && sg.includes('iou_stick'), [...new Set(sg)].slice(0, 40));
    hataYok();
  },

  async tag() {
    const b = kitap('tag', ID.tag), tr = b.events.find(e => e.type === 'fsTrigger');
    yeni({ force: { tag: b.id } }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="tag"] [data-ui="buy-item-action"]'); await tikla('confirm-ok');
    ok('Tag Sale: the starting tags hang on their cells during the bonus', await kadar('Sahne.test.durum().oyun.etiket >= ' + tr.tags.length + ' && SahneOyun.durum.tur === "tag"', 30000), await J('Sahne.test.durum().oyun'));
    await bosta();
    const o = await oyun(), d = await durum();
    t('Tag Sale: bonus played to the end, tags taken off, balance = RGS', [o.son.bonusEnd.kind, await J('Sahne.test.durum().oyun.etiket'), d.balance], ['tag', 0, 850 * S + b.payoutMultiplier * S / 100]);
    ok('Tag Sale: price tag (X1) clips played', (await J('SahneOyun.klipSay'))['X1.land'] > 0);
    hataYok();
  },

  // Mystery Ticket without a card (v0.2.0, owner 28 Nov; BASLA §9.1): the opening spin lands 2 tickets on reels 1-2, reels 3-5
  // stop under the kit's anticipation (2 tickets on screen), the tickets are counted on the board, the count is the bonus
  async mystery() {
    const ADI = { [E.T.need[0]]: 'iou', [E.T.need[1]]: 'tag', [E.T.need[2]]: 'full' };
    for (const [kind, id] of [['iou', ID.mysteryIou], ['tag', ID.mysteryTag], ['full', ID.mysteryPaid]]) {
      const b = kitap('mystery', id), rv = b.events.find(e => e.type === 'reveal'), ft = b.events.find(e => e.type === 'fsTrigger'), n = [...rv.board].filter(c => c === 'S').length;
      yeni({ force: { mystery: b.id }, balance: 10000 * S }); await ac();
      await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="mystery"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150);
      if (kind === 'iou') t('Mystery Ticket switched on from the buy menu; nothing played yet', [(await durum()).feature, istek('/wallet/play').length], ['mystery', 0]);
      await p.eval(`${K}.ui.closeAll()`);
      await p.eval(`window.__bek = []; window.__ant = []; SahneOyun.tahta.dinle('beklenti', x => { if (x.acik && !window.__ant.includes(x.c)) window.__ant.push(x.c); });
        window.__say = null; setInterval(() => { const d = ${K}.durum(), z = window.__bek; if (d.bekleyen && !z.includes(d.bekleyen)) z.push(d.bekleyen); if (${K}.ui.isOpen('mystery') && !z.includes('mystery-open')) z.push('mystery-open');
          const sy = SahneOyun.sayac.bonusSay || 0; if (sy && (!window.__say || sy > window.__say.n)) window.__say = { n: sy, S: SahneOyun.tahta.tahta().flat().filter(x => x === 'S').length, etiket: SahneOyun.tahta.durum().etiket }; }, 20)`);
      p.eval(`${K}.spin()`);
      ok('Mystery ' + kind + ': the bonus starts (' + n + ' tickets)', await kadar(`window.__oyun.kanca.includes('bonusStart')`, 60000));
      await bosta(120000);
      const o = await oyun(), bek = await J('window.__bek'), ant = await J('window.__ant'), say = await J('window.__say');
      ok('Mystery ' + kind + ': no Mystery card (hooks.mystery never called, the card never opened, nothing waited on "mystery")', !o.kanca.includes('mystery') && !bek.includes('mystery') && !bek.includes('mystery-open'), { kanca: o.kanca.filter(k => k === 'mystery').length, bek });
      t('Mystery ' + kind + ': tickets on the board = the count shown on screen (numbers on the tickets) = the outcome = the bonus card', [rv.scatters, ft.pos.length, say && say.S, say && say.n, say && say.etiket, (await J('SahneOyun.sayac.bonusSayKind')), ADI[n], o.son.bonusStart && o.son.bonusStart.kind], [n, n, n, n, n, ft.kind, kind, kind]);
      t('Mystery ' + kind + ': tickets on reels 1 and 2, reels 3-5 under anticipation (2 tickets on screen)', [rv.board.slice(0, 4).includes('S'), rv.board.slice(4, 8).includes('S'), [2, 3, 4].every(c => ant.includes(c))], [true, true, true]);
      t('Mystery ' + kind + ': the round pays the book, back to base', [o.son.final.win, await J('SahneOyun.durum.bonus'), istek('/wallet/play').map(l => l.mode)], [b.payoutMultiplier, false, ['mystery']]);
    }
    hataYok();
  },

  // the hidden bonus: only through 5 tickets or the Mystery Ticket; its own scene (open safe, debt book, 2x2 loupe, hidden music)
  async gizli() {
    const b = kitap('mystery', ID.mysteryPaid);
    yeni({ force: { mystery: b.id } }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="mystery"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    p.eval(`${K}.spin()`);
    ok('Paid in Full: the hidden bonus plays with its own scene (paid look, 2x2 loupe)', await kadar('SahneOyun.durum.tur === "paid" && /^p\\d\\d/.test(SahneOyun.kuklalar.lup.durum || "")', 40000), await J('[SahneOyun.durum, SahneOyun.kuklalar.lup.durum]'));
    // the bloody eye opens through the kit's Kukla.boya(goz_kanli, { goster }) (26 Nov), not a rig.parts hide patch
    const goz = 'SahneOyun.maskot.parca("goz_kanli")';
    ok('Paid in Full: the bloody eye is shown on the pawnbroker (Kukla.boya goster)', await kadar(`${goz} && ${goz}.visible && ${goz}.alpha > 0.5`, 6000), await p.eval(`${goz} ? [${goz}.visible, ${goz}.alpha] : null`));
    await bosta();
    ok('back to base: the bloody eye is hidden again', await kadar(`${goz} && !${goz}.visible`, 6000), await p.eval(`${goz} ? [${goz}.visible, ${goz}.alpha] : null`));
    const o = await oyun(), d = await durum();
    t('Paid in Full: bonus card kind, hidden music asked, back to base, balance = RGS', [o.son.bonusStart.kind, (await J('SahneOyun.muzikGunluk')).includes('gizli'), await J('SahneOyun.durum.bonus'), d.balance], ['full', true, false, 800 * S + b.payoutMultiplier * S / 100]);
    hataYok();
  },

  async offer() {
    const b = kitap('offer', ID.offer);
    yeni({ force: { offer: b.id } }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="offer"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await spin();
    const d = await durum();
    t('Final Offer: one play, the loupe covers reels 1-3 (teklif), every line paid through it, balance = RGS', [istek('/wallet/play').map(l => l.mode), (await J('SahneOyun.kuklalar.lup.durum')).replace(/_.*$/, ''), b.events.find(e => e.type === 'win').lines.length, d.balance], [['offer'], 'teklif', 40, 900 * S + b.payoutMultiplier * S / 100]);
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
    await sleep(500); const e0 = await J('Sahne.Efekt.durum()');          // the game's own ambient life (lamp dust, headlights) is the baseline
    await spin(); mock.ayar({ force: { base: ID.kazanc } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(500);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), u = await p.eval('Sahne.Kukla.uyanikSayisi()');
    ok('after six rounds: only the ambient particles left (lamp dust), no effect handle beyond the base scene own ones, awake actors bounded', e.parcacik <= 40 && e.etkin <= e0.etkin + 1 && u <= 45, { parcacik: e.parcacik, etkin: e.etkin, etkin0: e0.etkin, uyanik: u });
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
