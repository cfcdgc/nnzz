#!/usr/bin/env node
/* Behaviour checks of the game on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8682] [--yavas]
   Groups: kurulum acilis yer kurallar tur pluck bonus toplama gizli mystery bite skip slam turbo otomatik alim ante replay social buyuk maks para boyut hata temizlik
   (Tarantula Overture: the template's checks with this game's rules: 7 x 6 silk paths, the Queen's pluck, dew drops, the Queen's Drop)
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
const ilk = b => b.events.find(e => e.type === 'reveal');
const yollar = b => (b.events.find(e => e.type === 'paths') || { paths: [] }).paths;
const tur_ = (b, t) => b.events.some(e => e.type === t);
const VAL = JSON.parse(fs.readFileSync(path.join(ROOT, 'math', 'validation.json'), 'utf8'));
const ID = {   // Tarantula Overture events (math/OLAYLAR.md)
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0 && !ilk(b).pluck),
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000 && !ilk(b).pluck),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5 && b.payoutMultiplier < 1000),          // bet 0.10 pays a sub-cent amount
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000, 200000),                                  // 20x without a bonus
  pluck: kimlikBul('base', b => sade(b) && ilk(b).pluck && yollar(b).some(p => p.mult > 1) && b.payoutMultiplier < 3000, 200000),   // the Queen plucks, a drop joins a path
  bonus: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'duet') && b.payoutMultiplier < 2000 && !tur_(b, 'retrigger')),
  bonusBuyuk: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'duet') && b.payoutMultiplier >= 5000 && b.payoutMultiplier < E.WINCAP),
  uzun: kimlikBul('base', b => b.events.some(e => e.type === 'retrigger' && e.add > 0)),
  maks: VAL.modes.black.examples.maxWin,                                                                        // Black Opera reaches the cap (math/validation.json)
  toplama: kimlikBul('black', b => b.events.filter(e => e.type === 'collect' && e.drops.length).length >= 2 && tur_(b, 'grow') && b.payoutMultiplier < 60000 && !tur_(b, 'wincap'), 20000),
  bos: kimlikBul('mystery', b => b.events[0].kind === 'none'),                                                 // blank Mystery: only the 2 cocoons of columns 1-2
  myDuet: kimlikBul('mystery', b => b.events[0].kind === 'duet' && b.payoutMultiplier < 60000 && !tur_(b, 'retrigger')),
  acilis: kimlikBul('mystery', b => b.events[0].kind === 'hidden' && tur_(b, 'overtime') && b.payoutMultiplier < E.WINCAP, 200000) || kimlikBul('mystery', b => b.events[0].kind === 'hidden' && b.payoutMultiplier < E.WINCAP, 200000),
  bite: kimlikBul('bite', b => b.payoutMultiplier > 0 && b.payoutMultiplier < 20000),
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
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = E.playRound(m, i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    ok('test ids found by the engine', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => { try { E.katmanOf(m, id); return true; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const defs = fs.readdirSync(path.join(GAME, 'assets', 'semboller')).filter(f => f.endsWith('.json')).map(f => path.join(GAME, 'assets', 'semboller', f));
    const kd = spawnSync(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-denetim.js')].concat(defs, [path.join(GAME, 'assets', 'maskot.json')]), { encoding: 'utf8' });
    ok('clip audit: no violation in the symbol and mascot clips (kits/sahne/kanit/klip-denetim.js)', kd.status === 0, (kd.stdout || '').split('\n').filter(l => /VIOLATIONS|^\s+- .*(win|land):/.test(l)).slice(0, 4).join(' | ') || 'PASS');
    t('every engine symbol has a definition', E.SYMBOLS.filter(s => !defs.some(f => path.basename(f) === s + '.json')), []);
    const man = ['ui/ses/manifest.json', 'assets/ses/manifest.json'].map(f => JSON.parse(fs.readFileSync(path.join(GAME, f), 'utf8')));
    const W = {}; new Function('window', fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8'))(Object.assign(W, { Sahne: {}, location: { search: '' } }));
    const adlar = [...new Set(Object.values(W.SahneOyun.OLAY_SES).flat())];
    const var_ = a => a.startsWith('music:') ? man.some(m => m.music && m.music[a.slice(6)]) : man.some(m => m.events && m.events[a] && ((m.events[a].files && m.events[a].files.length) || m.events[a].alias));
    t('every sound the handlers play is in a pack with files (' + adlar.length + ' names)', adlar.filter(a => !var_(a)), []);
    // the Queen's assembly (rule 18): abdomen and the pillar legs behind the frame, everything else in front; arms on the torso, hands on the arms
    const mk = JSON.parse(fs.readFileSync(path.join(GAME, 'assets', 'maskot.json'), 'utf8')), z = n => (mk.parts.find(q => q.name === n) || {}).z, par = n => (mk.parts.find(q => q.name === n) || {}).parent;
    t('Queen assembly: abdomen and pillar legs behind the frame, near legs / head / arms in front, hands on their arms',
      [z('abdomen') < mk.frameZ, ['legPostL1', 'legPostL2', 'legPostR1', 'legPostR2'].every(n => z(n) < mk.frameZ), ['legNearL1', 'legNearR1', 'head', 'armUpL', 'armUpR', 'torso'].every(n => z(n) > mk.frameZ), par('handPluck'), par('handOpen'), par('armUpL'), par('armUpR')],
      [true, true, true, 'armUpL', 'armUpR', 'torso', 'torso']);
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
    t('a full board of symbol actors (7 x 6)', await p.eval('SahneOyun.tahta.tahta().flat().filter(Boolean).length'), 42);
    await sleep(400);
    const yasam = await p.eval('(() => { let n = 0; for (let c = 0; c < 7; c++) for (let r = 0; r < 6; r++) { const a = SahneOyun.tahta.aktor(c, r); if (a && a.klip === "idle") n++; } return [n, Sahne.Kukla.uyanikSayisi(), SahneOyun.maskot.durum]; })()');
    ok('idle life: every symbol loops its idle clip, the Queen is in her idle state (or her idle pluck)', yasam[0] === 42 && yasam[1] >= 42 && ['idle', 'pluck'].includes(yasam[2]), yasam);   // 'pluck': her first idle act (~3 s) may already be playing
    // the signature move is seen in the first seconds: ~3 s after the game opens the Queen plucks her web (no drops fall)
    ok('the Queen plucks her web within 6 s of the game opening (signature move in the first 30 s)', await kadar('Sahne.test.durum().oyun.sayac.pluckBosta >= 1 && Sahne.test.durum().oyun.sayac.pluck >= 1', 8000), await J('Sahne.test.durum().oyun.sayac'));
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.reel_stop, Object.keys(ev).length]; })()');
    ok('sound: one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function' && ses[1] && ses[2], ses);
    t('shell told the stage its speed and layout', [o.hiz.length > 0, !!o.bolge, o.basla], [true, true, true]);
    t('no warnings from the shell (brand mix, restricted words)', await J(`${K}.test.uyarilar`), []);
    hataYok();
  },

  async yer() {
    yeni(); await ac();
    const k = (await sahne()).oyun.kutu, bar = await J(`(() => { const r = document.querySelector('[data-ui="bar"]').getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom }; })()`);
    ok('16:9: board + frame take at least 74 % of the height (' + (k.h / 720 * 100).toFixed(1) + ' %)', k.h / 720 >= 0.74, k);
    ok('16:9: the frame ends above the bar (' + (bar.y - (k.y + k.h)).toFixed(1) + ' px)', bar.y - (k.y + k.h) >= -0.5, { alt: k.y + k.h, bar: bar.y });
    ok('16:9: the Queen stays on the screen (her highest point in any clip)', k.grupUst >= -1, k.grupUst);
    ok('16:9: the logo sits top left, about 20 % of the width, clear of the frame', k.logo.x < 40 && k.logo.y < 40 && Math.abs(k.logo.w / 1280 - 0.2) <= 0.03 && k.logo.x + k.logo.w <= k.x + 2, k.logo);
    const taban = await J(`(() => { const bar = document.querySelector('[data-ui="bar"]').getBoundingClientRect(), k = Sahne.yerlesim, out = {};
      const kutu = o => { const b = o.getBounds(); return { x: k.x + b.x * k.k, y: k.y + b.y * k.k, r: k.x + (b.x + b.width) * k.k, b: k.y + (b.y + b.height) * k.k }; };
      const bul = (c, ad) => { if (c.label === ad) return c; for (const x of c.children || []) { const y = bul(x, ad); if (y) return y; } return null; };
      for (const ad of ['zeminKoyu', 'zeminKoyuAlt']) { const o = bul(Sahne.app.stage, ad); if (o) { const b = kutu(o); out[ad] = { gorunur: o.visible && o.alpha > 0, b: [b.x, b.y, b.r, b.b].map(Math.round) }; } }
      const c = SahneOyun.cerceve && kutu(SahneOyun.cerceve); out.cerceveAlt = c ? Math.round(c.b) : null; out.barUst = Math.round(bar.top); return out; })()`);
    ok('the bar sits on a calm dark floor band and the frame art ends above the bar', taban.zeminKoyu && taban.zeminKoyu.gorunur && taban.cerceveAlt <= taban.barUst + 1, taban);
    await p.size(720, 1280, false); await kadar('innerWidth === 720', 4000); await sleep(400);
    const kp = (await sahne()).oyun.kutu, fp = (await oyun()).bolge.free;
    ok('9:16: the frame stays on the screen and above the bar', kp.x >= -1 && kp.x + kp.w <= 721 && kp.y + kp.h <= fp.y + fp.h + 1, { kutu: kp, free: fp });
    ok('9:16: the logo is above the Queen', kp.logo.y + kp.logo.h <= kp.grupUst + 8, { logo: kp.logo, grupUst: kp.grupUst });
    await p.size(1280, 720, false); await sleep(300);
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
    t('winning spin: hooks in order, the round total reaches the shell', [o.kanca, o.son.win.total, o.son.final.win], [['spinStart', 'win', 'spinEnd', 'final'], b.payoutMultiplier, b.payoutMultiplier]);
    t('winning spin: end-round sent once, balance = RGS, the bar shows the paid amount', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    t('the board shows the book\'s board', await p.eval('SahneOyun.tahta.tahta()'), b.events[0].board);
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

  // the signature event: the Queen plucks the web on the spin, new drops run down the threads, one joins a path and multiplies it
  async pluck() {
    const b = kitap('base', ID.pluck), r0 = ilk(b), yp = yollar(b), j = yp.filter(q => q.mult > 1);
    yeni({ force: { base: ID.pluck } }); await ac();
    const s0 = (await sahne()).oyun.sayac;
    await spin();
    const s = (await sahne()).oyun, o = await oyun();
    t('pluck spin: the Queen plucks once, the book\'s new drops land, the joined drops multiply their path; the round total is the book\'s',
      [s.sayac.pluckSpin - (s0.pluckSpin || 0), s.sayac.damla - s0.damla >= r0.drops.filter(d => d.new).length, (s.sayac.katilma || 0) - (s0.katilma || 0), o.son.final.win],
      [1, true, j.length, b.payoutMultiplier]);
    t('pluck spin: hooks in order', o.kanca, ['spinStart', 'win', 'spinEnd', 'final']);
    t('pluck spin: the balance = RGS', (await durum()).balance, 999 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async bonus() {
    const b = kitap('base', ID.bonus), fs_ = b.events.filter(e => e.type === 'fsSpin').length, son = b.events.find(e => e.type === 'fsEnd');
    yeni({ force: { base: ID.bonus } }); await ac();
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('bonus trigger: the shell\'s bonus card opens and waits for the player', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 20000), await durum().then(d => d.bekleyen));
    t('bonus intro: name and spins from the game (the game\'s own scene plays: oyun.bonusGiris)', [await metin('bonusintro-name'), await metin('bonusintro-spins-value'), (await oyun()).giris], ['Duet', String(E.T.fs.duet.spins), ['duet']]);
    const once = await sahne();
    await p.eval('window.__tut = false');
    ok('bonus runs in the bonus look (stage flag set after the transition)', await kadar('SahneOyun.durum.bonus === "duet"', 15000));
    ok('bar is in bonus mode during the free spins', await kadar(`document.querySelector('[data-ui="root"]').classList.contains('is-bonus')`, 5000));
    await bosta();
    const o = await oyun(), d = await durum(), s = await sahne();
    t('hooks: bonusStart, one fsSpin per free spin, bonusEnd, final', [o.kanca.filter(k => k === 'bonusStart').length, o.kanca.filter(k => k === 'fsSpin').length, o.kanca.filter(k => k === 'bonusEnd').length, o.kanca[o.kanca.length - 1]], [1, fs_, 1, 'final']);
    t('bonus total card got the bonus win; the round total is the book\'s', [o.son.bonusEnd.win, o.son.bonusEnd.skipped, o.son.final.win], [son.win, false, b.payoutMultiplier]);
    t('two transitions (in and out); the stage is back in the base look; the game\'s own total scene played', [s.oyun.sayac.gecis - once.oyun.sayac.gecis, s.oyun.bonus, d.bonus, (o.toplam || []).length >= 1], [2, null, null, true]);
    t('balance after the bonus = RGS', d.balance, 999 * S + b.payoutMultiplier * S / 100);
    hataYok();
    // a retrigger reaches the shell
    const u = kitap('base', ID.uzun); mock.ayar({ force: { base: ID.uzun } }); await p.eval('window.__oyun.kanca.length = 0'); await spin();
    const o2 = await oyun();
    t('retrigger: the shell is told the added spins', [o2.kanca.includes('retrigger'), o2.son.retrigger.added], [true, u.events.find(e => e.type === 'retrigger' && e.add > 0).add]);
    hataYok();
  },

  // Black Opera: joined drops fly to the Queen's Drop (it never resets), the drops left on the web grow after every spin
  async toplama() {
    const b = kitap('black', ID.toplama), son = b.events.find(e => e.type === 'fsEnd'), nC = b.events.filter(e => e.type === 'collect' && e.drops.length).length, nG = b.events.filter(e => e.type === 'grow').length;
    yeni({ force: { black: ID.toplama }, balance: 10000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="black"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200);
    const s0 = (await sahne()).oyun.sayac;
    await bosta(300000);
    const s = (await sahne()).oyun, o = await oyun();
    t('Black Opera: every collect and every grow is shown; the Queen\'s Drop ends where the book ends; total = book',
      [s.sayac.toplama - s0.toplama, s.sayac.buyume - s0.buyume, o.son.bonusEnd.win, o.son.final.win], [nC, nG, son.win, b.payoutMultiplier]);
    t('balance after Black Opera = RGS', (await durum()).balance, 10000 * S - 300 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },
  // Opening Night (hidden) from the Mystery Cocoon: 5 cocoons, its own music, paths both ways, the 300x floor (ENCORE spins)
  async gizli() {
    const b = kitap('mystery', ID.acilis), son = b.events.find(e => e.type === 'fsEnd'), ot = b.events.filter(e => e.type === 'overtime').length;
    yeni({ force: { mystery: ID.acilis }, balance: 100000 * S }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150);
    await p.eval(`${K}.ui.closeAll()`);
    p.eval(`${K}.spin()`);
    ok('Opening Night plays its own music (hidden)', await kadar('Sahne.test.durum().oyun.muzik === "hidden"', 60000), await J('Sahne.test.durum().oyun.muzik'));
    await bosta(400000);
    const o = await oyun(), s2 = (await sahne()).oyun;
    t('Opening Night from Mystery: no Mystery card; 5 cocoons; the intro names it; total >= the floor; ' + ot + ' ENCORE spin(s) shown',
      [o.kanca.includes('mystery'), ilk(b).bonus.length >= 5, o.son.bonusStart && o.son.bonusStart.kind, o.son.bonusEnd.win, son.win >= E.T.fs.hidden.floor, (s2.sayac.uzatma || 0) === ot, o.son.final.win],
      [false, true, 'hidden', son.win, true, true, b.payoutMultiplier]);
    t('balance after Opening Night = RGS', (await durum()).balance, 100000 * S - 300 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },
  // Mystery Cocoon: NO card; the buy spin tells the result by its cocoons (2 = blank, 3 = Duet)
  async mystery() {
    const izle = `window.__myKart = 0; clearInterval(window.__myIz); window.__myIz = setInterval(() => { if (${K}.ui.isOpen('mystery') || document.querySelector('[data-ui="mystery-card"]')) window.__myKart++; }, 20)`;
    const b = kitap('mystery', ID.bos), r0 = ilk(b);
    yeni({ force: { mystery: ID.bos } }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await p.eval(izle);
    await spin();
    const o = await oyun(), ses = await J('SahneOyun.sesGunluk');
    t('blank Mystery: the Mystery card never opens, hooks.mystery is never called, no bonus follows; 2 cocoons (columns 1 and 2)', [await J('window.__myKart'), o.kanca.includes('mystery'), o.kanca.includes('bonusStart'), r0.bonus.map(q => q[0]).sort()], [0, false, false, [0, 1]]);
    ok('blank Mystery: with 2 cocoons on screen the columns still turning slow down (anticipation)', (ses.anticipation || 0) > 0, ses.anticipation || 0);
    t('balance after a blank Mystery = RGS', (await durum()).balance, 1000 * S - 300 * S + b.payoutMultiplier * S / 100);
    const g = kitap('mystery', ID.myDuet), g0 = ilk(g);
    yeni({ force: { mystery: ID.myDuet }, balance: 10000 * S }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await p.eval(izle);
    await spin();
    const o2 = await oyun();
    t('Mystery -> Duet: no Mystery card; 3 cocoons land; the intro names Duet', [await J('window.__myKart'), o2.kanca.includes('mystery'), g0.bonus.length, o2.son.bonusStart && o2.son.bonusStart.kind], [0, false, 3, 'duet']);
    t('balance after Mystery -> Duet = RGS', (await durum()).balance, 10000 * S - 300 * S + g.payoutMultiplier * S / 100);
    hataYok();
  },
  // One Bite: one spin, the Queen plucks the whole web, the Queen's Drop starts at x20 and collects
  async bite() {
    const b = kitap('bite', ID.bite), nC = b.events.filter(e => e.type === 'collect').length;
    yeni({ force: { bite: ID.bite }, balance: 10000 * S }); await ac();
    await p.eval(`${K}.ozellik('bite')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    const s0 = (await sahne()).oyun.sayac;
    await spin();
    const s = (await sahne()).oyun, o = await oyun();
    t('One Bite: one round in mode bite, the Queen plucks, every collect shown, total = book', [o.rounds.map(r => r.mode), s.sayac.pluckSpin - (s0.pluckSpin || 0), s.sayac.toplama - s0.toplama, o.son.final.win], [['bite'], 1, nC, b.payoutMultiplier]);
    t('balance after One Bite = RGS', (await durum()).balance, 10000 * S - 100 * S + b.payoutMultiplier * S / 100);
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
    const b = kitap('duet', E.katmanlar('duet')[0].taban + 7);
    yeni({ force: { duet: b.id } }); await ac();
    await tikla('bar-buy');
    t('feature menu: the game\'s 7 cards with prices = bet x cost', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')],
      [true, ['ante:toggle', 'bite:toggle', 'aria:buy', 'duet:buy', 'finale:buy', 'black:buy', 'mystery:toggle'], ['$3.00', '$100.00', '$100.00', '$100.00', '$100.00', '$300.00', '$300.00']]);
    await tiklaSec('[data-ui="buy-item"][data-id="duet"] [data-ui="buy-item-action"]');
    t('confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$100.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('bought bonus: one play in mode "duet" at the base bet, played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart')], [['duet:' + S], ['duet'], true]);
    t('bought bonus: balance = 1000 - 100 + payout', d.balance, 900 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async ante() {
    yeni({ force: { ante: E.katmanlar('ante')[0].taban + 3, base: ID.kayip } }); await ac();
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
    t('social mode: the game\'s social names are used and the shell finds no restricted word in ANY game text (ui-core 0.2.6)', [ad[0], await J(`${K}.test.uyarilar`)], ['Silk Thread', []]);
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
    ok('big win: the stage celebrates behind the card (rays + dew-drop fountain running)', s.oyun.kutlama === true && s.oyun.sayac.kutlama === 1, s.oyun.sayac);
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const s2 = await sahne(), d = await durum();
    t('big win: the celebration ends with the card; the amount is the RGS\'s', [s2.oyun.kutlama, d.balance, await metin('bar-win-value')], [false, 999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
  },

  async maks() {
    yeni({ force: { black: ID.maks }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="black"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta(400000);
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.bonusEnd.capped, o.son.final.win, d.balance], [true, true, E.WINCAP, 100000 * S - 300 * S + E.WINCAP * S / 100]);
    hataYok();
  },

  async para() {
    const kb = kitap('base', ID.kazanc), MONEY = require(path.join(GAME, 'rgs', 'money.js'));
    yeni({ force: { base: ID.kazanc }, currency: 'BTC', balance: 12345678, minBet: 0.001 * S, stepBet: 0.001 * S, defaultBetLevel: 0.001 * S, betLevels: [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1].map(v => Math.round(v * S)) }); await ac({ currency: 'BTC' });
    const bal0 = await metin('bar-balance-value'), bet0 = await metin('bar-bet-value');
    await spin();
    const d = await durum(), win = await metin('bar-win-value'), bal = await metin('bar-balance-value');
    const bek = MONEY.format(MONEY.payout(0.001 * S, kb.payoutMultiplier), 'BTC', { win: true });
    ok('BTC: balance and bet in the currency\'s decimals (' + bal0 + ' / ' + bet0 + '), after a spin the balance is the RGS balance cut, the win exact (' + win + ')',
      /^12\.345678 ?BTC$/.test(bal0) && /^0\.001000 ?BTC$/.test(bet0) && win === bek && bal === MONEY.format(d.balance, 'BTC'), { bal0, bet0, win, bek, bal, rgs: d.balance });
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
    await sleep(8000); const e0 = await J('Sahne.Efekt.durum()');   // the ambient layer alone (the dust in the light: ~3 motes/s living 4-7 s)
    await spin(); mock.ayar({ force: { base: ID.kazanc } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(500);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), u = await p.eval('Sahne.Kukla.uyanikSayisi()');
    ok('after six rounds: only the ambient particles are alive (no round particle; effect handles: the ambient ones + the shared colour-grade layer, reset), awake actors bounded (42 symbols + the Queen)', e.parcacik <= Math.max(30, e0.parcacik * 1.6) && e.etkin <= e0.etkin + 1 && u <= 50, { parcacik: e.parcacik, etkin: e.etkin, uyanik: u, ortam: { parcacik: e0.parcacik, etkin: e0.etkin } });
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
