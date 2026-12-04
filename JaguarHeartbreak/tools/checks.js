#!/usr/bin/env node
/* Behaviour checks of the game on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8682] [--yavas]
   Groups: kurulum ses acilis kurallar tur bonus skip slam turbo otomatik alim ante strike serpent gece mystery replay social buyuk maks
           boyut marka hata temizlik   (Jaguar Heartbreak: 5-6-7-7-6-5 ways, Sun Disk, Feathered Serpent, Night of the Jaguar)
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
async function boyutla(w, h) {
  for (let i = 0; i < 8; i++) {
    if (i) await p.size(w + 1, h, false); await p.size(w, h, false); await sleep(700);
    let dur = 0; for (let j = 0; j < 4; j++) { if (await p.eval(`innerWidth === ${w} && innerHeight === ${h}`)) dur++; await sleep(150); }
    if (dur === 4) return true;
  }
  return false;
}
const sSay = b => b.events.find(e => e.type === 'reveal').board.flat().filter(x => x === 'S').length;
const HUCRE = E.HEIGHTS.reduce((a, b) => a + b, 0);
const spin = async () => { await p.eval(`${K}.spin()`); return bosta(); };
const para = (atomik, win) => (atomik / S).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: win ? 4 : 2 });
// ids with a wanted shape (deterministic engine; never a random spin loop)
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const fsOf = b => b.events.find(e => e.type === 'fsTrigger');
const ID = {
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0),
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000),
  kalp: kimlikBul('base', b => sade(b) && b.events.some(e => e.type === 'win' && e.hearts.length >= 2)),          // a win that lights >= 2 rings
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5),                    // bet 0.10 pays a sub-cent amount
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000, 200000),               // 20x without a bonus
  bonus: kimlikBul('base', b => !sade(b) && fsOf(b).kind === 'fifth' && b.payoutMultiplier < 2000 && !b.events.some(e => e.type === 'addSpins')),
  bonusBuyuk: kimlikBul('base', b => !sade(b) && b.payoutMultiplier >= 5000 && b.payoutMultiplier < E.WINCAP),
  uzun: kimlikBul('base', b => b.events.some(e => e.type === 'addSpins' && e.add > 0)),
  gece: kimlikBul('base', b => b.events.some(e => e.type === 'nightFloor')),                 // Night of the Jaguar topped up to 300x
  maks: kimlikBul('fifth', b => b.payoutMultiplier === E.WINCAP, 40000),
  strike: kimlikBul('strike', b => b.payoutMultiplier > 0 && b.payoutMultiplier < 5000),
  serpent: kimlikBul('serpent', b => b.payoutMultiplier < 20000 && b.events.filter(e => e.type === 'serpent').length >= 3),
  myBos: kimlikBul('mystery', b => !b.events.some(e => e.type === 'fsTrigger') && sSay(b) === 2),
  myFifth: kimlikBul('mystery', b => b.events[0].type === 'mystery' && b.events[0].kind === 'fifth' && b.payoutMultiplier < 3000),
  myNight: kimlikBul('mystery', b => b.events[0].type === 'mystery' && b.events[0].kind === 'night'),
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
    // the rules quote the pay range in thousandths of the bet: it must be the engine's
    const pv = Object.values(E.PAYTABLE).flat(), src2 = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8'), rng = '(' + (Math.min(...pv) / 1000).toFixed(3) + '× to ' + (Math.max(...pv) / 1000).toFixed(3) + '× per way)';
    ok('rules quote the engine\'s pay range ' + rng, src2.includes(rng), rng);
    t('Mystery shares in the engine are 25/33/34/8 %', E.MYSTERY.p.map(x => Math.round(x * 100)), [25, 33, 34, 8]);
  },

  // ---- sound names (no browser): every name the game can ask for exists in a pack ----
  async ses() {
    const pack = d => JSON.parse(fs.readFileSync(path.join(d, 'manifest.json'), 'utf8')), oyunP = pack(path.join(GAME, 'assets', 'ses')), uiP = pack(path.join(GAME, 'ui', 'ses'));
    const var_ = n => n.startsWith('music:') ? !!(oyunP.music && oyunP.music[n.slice(6)]) : !!(oyunP.events[n] || uiP.events[n]);
    const defs = [path.join(GAME, 'assets', 'maskot.json')].concat(fs.readdirSync(path.join(GAME, 'assets', 'semboller')).filter(f => f.endsWith('.json')).map(f => path.join(GAME, 'assets', 'semboller', f)));
    const klip = new Set(); for (const f of defs) { const d = JSON.parse(fs.readFileSync(f, 'utf8')); for (const c of Object.values(d.clips || {})) for (const e of c.events || []) if (e[1] === 'sfx') klip.add(e[2]); }
    t('every sfx name in the symbol and jaguar clips is in the game\'s pack (' + klip.size + ' names)', [...klip].filter(n => !var_(n)), []);
    const src = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8'), m = src.match(/const SESLER = \[([^\]]+)\]/), stage = m ? m[1].match(/'([^']+)'/g).map(x => x.slice(1, -1)) : [];
    t('every sound the stage itself calls is in a pack (SahneOyun.SESLER, ' + stage.length + ' names)', stage.length > 30 ? stage.filter(n => !var_(n)) : ['SESLER not found'], []);
    const cagri = [...new Set([...src.matchAll(/\bses\('([a-z_0-9]+)'/g)].map(x => x[1]))];
    t('every literal ses(\'name\') in sahne-oyun.js is listed in SESLER', cagri.filter(n => !stage.includes(n)), []);
    t('board core hooks (spin_start, reel_stop, anticipation, anticipation_end) exist', ['spin_start', 'reel_stop', 'anticipation', 'anticipation_end'].filter(n => !var_(n)), []);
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
    t('a full pyramid of symbol actors (5-6-7-7-6-5 = ' + HUCRE + ')', [await p.eval('SahneOyun.tahta.tahta().map(c => c.filter(Boolean).length)'), s.oyun.tahta, s.oyun.cerceve], [E.HEIGHTS, 'piramit', { duz: false, blok: 0 }]);
    ok('the Sun Disk: five rings, dark at rest', s.oyun.disk && s.oyun.disk.halka.length === 5 && s.oyun.disk.seviye === 0, s.oyun.disk);
    await sleep(400);
    const yasam = await p.eval('(() => { let n = 0; const H = Motor.HEIGHTS; for (let c = 0; c < H.length; c++) for (let r = 0; r < H[c]; r++) { const a = SahneOyun.tahta.aktor(c, r); if (a && a.klip === "idle") n++; } return [n, Sahne.Kukla.uyanikSayisi(), SahneOyun.maskot.durum]; })()');
    ok('idle life: every symbol loops its idle clip, the jaguar is in its idle state', yasam[0] === HUCRE && yasam[1] >= HUCRE && yasam[2] === 'idle', yasam);
    // the disk rings turn slowly as a pure function of time (no jitter): two samples 0.5 s apart differ, and smoothly
    const h1 = (await sahne()).oyun.disk.halka; await sleep(500); const h2 = (await sahne()).oyun.disk.halka;
    ok('Sun Disk rings turn slowly (each ring moved 0.005-0.5 rad in 0.5 s, alternating directions)', h1.every((v, i) => Math.abs(h2[i] - v) > 0.005 && Math.abs(h2[i] - v) < 0.5) && Math.sign(h2[0] - h1[0]) !== Math.sign(h2[1] - h1[1]), { h1, h2 });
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
    const yazi = await p.eval(`document.querySelector('[data-ui="rules"]').textContent.replace(/\\s+/g, ' ')`);
    const ister = ['thousandths of the bet', 'rounded down to the nearest 0.01× the bet', 'spun again until it lands a win', 'at least 300× the bet', 'topped up to 300×', '25%', '33%', '34%', '8%', '44,100', '117,649', '×500'];
    t('rules: pay unit + rounding, Obsidian Strike respins until it wins, Night 300× floor, Mystery 25/33/34/8 %, ways counts, disk top', ister.filter(w => !yazi.includes(w)), []);
    // pays are thousandths of the bet, so the table is written as feature blocks with x-bet values (karar: ajan; the kit's pay block takes 1/100 only)
    const tablo = await J(`[...document.querySelectorAll('[data-ui="rules-feature"]')].map(e => e.textContent.replace(/\\s+/g, ' ')).filter(t => /\\d\\.\\d{3}×/.test(t))`);
    const sayi = tablo.join(' ').match(/\d\.\d{3}×/g) || [], beklenen = Object.values(E.PAYTABLE).flat().map(v => (v / 1000).toFixed(3) + '×');
    ok('rules: every symbol\'s 3/4/5/6 pays are shown as bet multiples (' + tablo.length + ' symbols, ' + sayi.length + ' values = the engine\'s ' +beklenen.length + ')', tablo.length === Object.keys(E.PAYTABLE).length && sayi.slice().sort().join() === beklenen.slice().sort().join(), { tablo: tablo.slice(0, 2), sayi: sayi.length });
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
    t('the board shows the book\'s board', await p.eval('SahneOyun.tahta.tahta()'), b.events.find(e => e.type === 'reveal').board);
    // chief 2 Dec night: ways shown together, at most one round one by one, then everything gone; 3 s after the spin end the board is clean
    await sleep(3000); const td = await sahne().then(s => [s.oyun.tahtaDurum, s.oyun.sayac.sunumBitti || 0]);
    t('win marks fade: 3 s after the spin end no dimming, no win frames, no way traces', [td[0].karartilan, td[0].kazanan, td[0].iz, td[1] >= 1], [0, 0, 0, true]);
    const m = kitap('base', ID.kalp), mw = m.events.find(e => e.type === 'win'), k0 = (await sahne()).oyun.sayac;
    mock.ayar({ force: { base: ID.kalp } }); await spin();
    const s1 = (await sahne()).oyun;
    t('hearts fly to the Sun Disk: one heart per winning symbol, the disk shows the book\'s rings and multiplier', [s1.sayac.kalp - k0.kalp, s1.disk.seviye, s1.disk.metin], [mw.hearts.length, mw.rings, mw.mult > 1 ? '×' + mw.mult : '']);
    t('the board shows the book\'s board (heart win)', await p.eval('SahneOyun.tahta.tahta()'), m.events.find(e => e.type === 'reveal').board);
    mock.ayar({ force: { base: ID.kayip } }); await spin();
    t('base game: the disk goes dark again on the next spin', (await sahne()).oyun.disk.seviye, 0);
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
    const ft = fsOf(b);
    t('bonus card: name and spins from the engine', [await metin('bonusintro-name'), await metin('bonusintro-spins-value')], [ft.name, String(ft.spins)]);
    // ui-core 0.3.1 (chief 2 Dec night): the game's own full-screen intro scene, the kit card steps aside; the held frame carries the painted count
    const gd = (await sahne()).oyun.giris;
    t('bonus intro: the game\'s own scene (not the kit card) holds its last frame with the painted title and count', [gd && gd.kind, gd && gd.tamam, gd && gd.sayi, gd && gd.ad, await p.eval(`document.querySelector('[data-ui="bonusintro"]').classList.contains('is-sahne')`), await J('window.__oyun.giris || 0')], ['fifth', true, String(ft.spins), 1, true, 1]);
    const once = await sahne();
    await p.eval('window.__tut = false');
    ok('bonus runs in the bonus look (stage flag set after the transition)', await kadar("SahneOyun.durum.bonus === 'fifth'", 15000));
    ok('bar is in bonus mode during the free spins', await kadar(`document.querySelector('[data-ui="root"]').classList.contains('is-bonus')`, 5000));
    await bosta();
    const o = await oyun(), d = await durum(), s = await sahne();
    t('hooks: bonusStart, one fsSpin per free spin, bonusEnd, final', [o.kanca.filter(k => k === 'bonusStart').length, o.kanca.filter(k => k === 'fsSpin').length, o.kanca.filter(k => k === 'bonusEnd').length, o.kanca[o.kanca.length - 1]], [1, fs_, 1, 'final']);
    t('bonus total card got the bonus win; the round total is the book\'s', [o.son.bonusEnd.win, o.son.bonusEnd.skipped, o.son.final.win], [son.win, false, b.payoutMultiplier]);
    t('two transitions (in and out); the stage is back in the base look', [s.oyun.sayac.gecis - once.oyun.sayac.gecis, s.oyun.bonus, d.bonus], [2, null, null]);
    // ui-core 0.3.3 (denetim3 red 5): the bonus total is the game's own scene, not the kit card; it is gone once the base look is back
    t('bonus total: the game own count scene played once and left the screen', [await J('window.__oyun.toplamSahne || 0'), s.oyun.sayac.toplamSahne || 0, s.oyun.toplam], [1, 1, null]);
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
    const b = kitap('fifth', 7);
    yeni({ force: { fifth: b.id } }); await ac();
    await tikla('bar-buy');
    t('feature menu: the game\'s cards with prices = bet x cost', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')], [true, ['ante:toggle', 'strike:toggle', 'fifth:buy', 'serpent:buy', 'mystery:toggle'], ['$3.00', '$100.00', '$100.00', '$300.00', '$300.00']]);
    t('feature menu: the hidden bonus is not for sale', await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].some(e => e.dataset.id === 'night')`), false);
    await tiklaSec('[data-ui="buy-item"][data-id="fifth"] [data-ui="buy-item-action"]');
    t('confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$100.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('bought bonus: one play in mode "bonus" at the base bet, played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart')], [['fifth:' + S], ['fifth'], true]);
    t('bought bonus: balance = 1000 - 100 + payout', d.balance, 900 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async ante() {
    yeni({ force: { ante: E.katmanlar('ante')[0].taban + 3, base: ID.kayip } }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="ante"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150);
    t('War Drums switched on: it stays on and nothing is played yet', [(await durum()).feature, istek('/wallet/play').length], ['ante', 0]);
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
    t('replay: the recorded round is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, await p.eval('SahneOyun.tahta.tahta()')], [[b.payoutMultiplier], 0, 0, b.events.find(e => e.type === 'reveal').board]);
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
      kN.length >= 5 && (kPay.sembol > 0 && kPay.satir > 0 || kPay.ozellik >= 10) && kFark.length === 0, kFark.length ? kFark.slice(0, 8) : { normal: kN.map(x => x.sec + ':' + x.resim + '/' + x.sembol + '/' + x.satir), social: kS.map(x => x.sec + ':' + x.resim + '/' + x.sembol + '/' + x.satir) });
    yeni({ currency: 'XGC', force: { base: ID.kazanc } }); await ac({ social: 'true', currency: 'XGC' });
    await spin(); await tikla('bar-buy');
    const ad = await metinler('buy-item-name');
    t('social mode: the game\'s social names are used and the shell finds no restricted word in ANY game text (ui-core 0.2.6)', [ad[0], await J(`${K}.test.uyarilar`)], ['War Drums', []]);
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
    yeni({ force: { fifth: ID.maks }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="fifth"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.bonusEnd.capped, o.son.final.win, d.balance], [true, true, E.WINCAP, 100000 * S - 100 * S + E.WINCAP * S / 100]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    for (const [w, h] of [[390, 844], [400, 225], [1920, 1080], [1280, 720]]) {
      // a size that did not take fails here (it used to be measured at the previous size and pass: BG6, 26 Nov)
      const tuttu = await boyutla(w, h); await sleep(350);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free, y = await J('Sahne.yerlesim');
      const barUst = await J(`Math.min(...[...document.querySelectorAll('[data-ui^="bar-"]')].map(e => e.getBoundingClientRect()).filter(b => b.width > 0 && b.height > 0).map(b => b.top))`);
      ok(w + 'x' + h + ': the frame ends above the bar; board + frame <= 88 % of the height; cell ' + k.hucreTasarim.toFixed(1) + ' design px', k.cerceve.y + k.cerceve.h <= barUst + 0.5 && k.cerceve.h <= 0.88 * h + 0.5, { cerceveAlt: Math.round(k.cerceve.y + k.cerceve.h), barUst: Math.round(barUst), pay: +(k.cerceve.h / h * 100).toFixed(1), hucreCss: +k.hucre.toFixed(1) });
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

  // ---- Obsidian Strike: a toggle; the spin starts with the disk lit and reel 1 all WILD, and it always pays
  async strike() {
    const b = kitap('strike', ID.strike), st0 = b.events.find(e => e.type === 'strike'), rv = b.events.find(e => e.type === 'reveal');
    yeni({ force: { strike: ID.strike }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="strike"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    p.eval(`${K}.spin()`);
    ok('Obsidian Strike: the disk is lit to ×' + st0.mult + ' before the reels stop', await kadar(`Sahne.test.durum().oyun.disk.seviye >= ${st0.rings}`, 15000), (await sahne()).oyun.disk);
    await bosta();
    const o = await oyun(), tb = await p.eval('SahneOyun.tahta.tahta()');
    t('Obsidian Strike: played in mode "strike", reel 1 all WILD on the board, the round pays the book', [istek('/wallet/play').map(l => l.mode), tb[0].every(x => x === 'W'), tb, o.son.final.win > 0, o.son.final.win], [['strike'], true, rv.board, true, b.payoutMultiplier]);
    await p.eval(`${K}.ozellik('strike', false)`);
    hataYok();
  },

  // ---- Feathered Serpent: the serpent turns cells WILD and is gone before any win is shown (chief note)
  async serpent() {
    const b = kitap('serpent', ID.serpent), sv = b.events.filter(e => e.type === 'serpent'), n = sv.length, cells = sv.reduce((a, e) => a + e.cells.length, 0);
    yeni({ force: { serpent: ID.serpent }, balance: 100000 * S }); await ac();
    const k0 = (await sahne()).oyun.sayac;
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="serpent"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200);
    ok('Feathered Serpent: the bonus look (stage flag)', await kadar("SahneOyun.durum.bonus === 'serpent'", 20000));
    await bosta(240000);
    const o = await oyun(), s = (await sahne()).oyun;
    t('Feathered Serpent: one strike per serpent event (' + n + ', ' + cells + ' cells), never on screen while a win is shown, gone at the end', [s.sayac.yilan - k0.yilan, s.sayac.yilanKazancta || 0, s.yilan], [n, 0, false]);
    t('Feathered Serpent: one bonus, the round total is the book\'s, back to the base look', [o.kanca.filter(k => k === 'bonusStart').length, o.son.final.win, s.bonus], [1, b.payoutMultiplier, null]);
    t('Feathered Serpent: its own intro scene ran once and is gone', [(s.sayac.giris || {}).serpent - ((k0.giris || {}).serpent || 0), s.giris], [1, null]);
    hataYok();
  },

  // ---- Night of the Jaguar (hidden): flat 7-row pyramid, the 300x floor is shown on the disk, then back to the stepped pyramid
  async gece() {
    const b = kitap('base', ID.gece), nf = b.events.find(e => e.type === 'nightFloor');
    yeni({ force: { base: ID.gece }, balance: 100000 * S }); await ac();
    const k0 = (await sahne()).oyun.sayac;
    p.eval(`${K}.spin()`);
    ok('Night of the Jaguar: the flat pyramid (7 rows on every reel, blocks sunk)', await kadar("Sahne.test.durum().oyun.gece === true && Sahne.test.durum().oyun.tahta === 'duz' && Sahne.test.durum().oyun.cerceve.duz === true", 40000), (await sahne()).oyun.cerceve);
    await kadar(`${K}.test.R && ${K}.test.R.fsSpins >= 1`, 20000);
    t('Night of the Jaguar: the board has 7 rows on every reel', await p.eval('SahneOyun.tahta.tahta().map(c => c.length)'), E.NIGHT_HEIGHTS);
    await bosta(300000);
    const o = await oyun(), s = (await sahne()).oyun;
    t('Night of the Jaguar: the 300x floor is played on stage (nightFloor, +' + nf.add / 100 + 'x), the round total is the book\'s (' + b.payoutMultiplier / 100 + 'x)', [s.sayac.taban300 - (k0.taban300 || 0), o.son.final.win, o.son.bonusEnd.win], [1, b.payoutMultiplier, b.events.find(e => e.type === 'fsEnd').win]);
    t('after the Night: the stepped pyramid again', [s.gece, s.tahta, s.cerceve], [false, 'piramit', { duz: false, blok: 0 }]);
    t('Night of the Jaguar: its own intro scene ran once and is gone', [(s.sayac.giris || {}).night - ((k0.giris || {}).night || 0), s.giris], [1, null]);
    hataYok();
  },

  // ---- Mystery Sun (owner rule 28 Nov): NO card and NO plaque; the purchase spin's BONUS count is the outcome, two BONUS slow the rest
  async mystery() {
    const izle = `window.__myKart = false; clearInterval(window.__myIz); window.__myIz = setInterval(() => { if (${K}.ui.isOpen('mystery')) window.__myKart = true; }, 30)`;
    const bb = kitap('mystery', ID.myBos);
    yeni({ force: { mystery: ID.myBos }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="mystery"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await p.eval(izle);
    const b0 = await J('SahneOyun.tahta.durum().sayac.beklenti');
    await p.eval(`${K}.spin()`); await bosta(60000);
    let o = await oyun();
    const sEkranda = await p.eval(`SahneOyun.tahta.tahta().flat().filter(x => x === 'S').length`), bek = (await J('SahneOyun.tahta.durum().sayac.beklenti')) - b0;
    t('Mystery empty outcome: played in mode "mystery", no Mystery card, no bonus', [istek('/wallet/play').map(l => l.mode), await p.eval('window.__myKart'), o.kanca.includes('bonusStart')], [['mystery'], false, false]);
    t('Mystery empty outcome: the board shows the book\'s ' + sSay(bb) + ' BONUS and two of them slowed the remaining reels', [sEkranda, bek > 0, o.son.final.win], [sSay(bb), true, bb.payoutMultiplier]);
    const bf = kitap('mystery', ID.myFifth);
    mock.ayar({ force: { mystery: ID.myFifth } }); await p.eval('window.__oyun.kanca.length = 0'); await p.eval(izle);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('Mystery → Fifth Sun: the shell\'s bonus card opens (no Mystery card before it)', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 30000), await durum().then(d => d.bekleyen));
    t('Mystery → Fifth Sun: 3 BONUS on the board, the card says Fifth Sun, no Mystery card', [await p.eval(`SahneOyun.tahta.tahta().flat().filter(x => x === 'S').length`), sSay(bf), await metin('bonusintro-name'), await p.eval('window.__myKart')], [3, 3, 'Fifth Sun', false]);
    await p.eval('window.__tut = false'); await bosta(240000);
    t('Mystery → Fifth Sun: the round ends with the book\'s total', (await oyun()).son.final.win, bf.payoutMultiplier);
    const bn = kitap('mystery', ID.myNight);
    mock.ayar({ force: { mystery: ID.myNight } }); await p.eval('window.__oyun.kanca.length = 0');
    p.eval(`${K}.spin()`);
    ok('Mystery can give the hidden bonus: Night of the Jaguar plays from the Mystery', await kadar('SahneOyun.durum.gece === true', 40000));
    await bosta(300000);
    t('Mystery → Night: 5 BONUS on the opening spin, the round ends with the book\'s total, no Mystery card', [sSay(bn), (await oyun()).son.final.win, await p.eval('window.__myKart')], [5, bn.payoutMultiplier, false]);
    await p.eval(`clearInterval(window.__myIz); ${K}.ozellik('mystery', false)`);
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
    yeni({ force: { base: ID.bonus } }); await ac(); await spin(); await sleep(500);
    const e0 = await J('Sahne.Efekt.durum()');                       // after one bonus: the scene's own ambient handles (brazier embers, mist, light)
    mock.ayar({ force: { base: ID.kazanc } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(800);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), u = await p.eval('Sahne.Kukla.uyanikSayisi()');
    ok('after six rounds (a bonus, wins): no effect handle left beyond the idle scene own, particles bounded (ambient embers only), awake actors bounded', e.etkin <= e0.etkin && e.parcacik <= 90 && u <= 60, { parcacik: e.parcacik, etkin: e.etkin, etkin0: e0.etkin, uyanik: u });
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
