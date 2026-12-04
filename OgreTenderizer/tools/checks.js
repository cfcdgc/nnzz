#!/usr/bin/env node
/* Behaviour checks of the game on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8682] [--yavas]
   Groups: kurulum acilis yer kurallar tur sayim satir ilk30 tartim bonus dozen gizli mystery chop sifir skip slam turbo otomatik alim ante replay social buyuk maks para boyut hata temizlik bet kart
   (Ogre Tenderizer: Werewolf Curfew's checks with this game's rules: 6 x 5 lines, cleavers, the brass scale (Weigh-In), Ogre's Banquet 6 x 6)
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
// a count, watched value by value (ui-core 0.2.4 kabuk-test helpers)
const izle = names => p.eval(`(() => { const OKU = ${OKU}; window.__iz = {}; for (const n of ${JSON.stringify(names)}) { const e = document.querySelector('[data-ui="' + n + '"]'); if (!e) continue; const a = window.__iz[n] = []; const f = () => { const v = OKU(e).replace(/\\s+/g, ' ').trim(); if (v && a[a.length - 1] !== v) a.push(v); }; new MutationObserver(f).observe(e, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label'] }); } return true; })()`);
const izler = async () => JSON.parse(await p.eval('JSON.stringify(window.__iz || {})'));
const DESEN = { USD: /^\$[\d,]+\.\d{2}$/ }, sayiOf = v => +String(v).replace(/[^0-9.]/g, ''), izgara = v => Math.floor(sayiOf(v) * 100 + 1e-6);
function sayimTesti(ad, seri, son, cur, izinli) {
  seri = seri || []; const ok2 = new Set(izinli || []), ara = seri.slice(0, -1), sonuncu = seri[seri.length - 1];
  const kotu = ara.filter(v => !DESEN[cur].test(v) && !ok2.has(v)), geri = seri.filter((v, i) => i && izgara(v) < izgara(seri[i - 1])), ust = ara.filter(v => sayiOf(v) > sayiOf(son));
  const kosan = ara.filter(v => !ok2.has(v)).length;
  ok(ad, ara.length >= 2 && kosan >= 2 && !kotu.length && !geri.length && !ust.length && sonuncu === son,
    { n: seri.length, kosan, bas: seri.slice(0, 3), ara: seri.slice(Math.floor(seri.length / 2), Math.floor(seri.length / 2) + 2), son: seri.slice(-2), kotu: kotu.slice(0, 3), geri: geri.slice(0, 2), ust: ust.slice(0, 2) });
}
const hataYok = () => { const e = p.errors.splice(0); ok('no page error', e.length === 0, e.length ? e.join(' | ') : '0 errors'); };
const spin = async () => { await p.eval(`${K}.spin()`); return bosta(); };
const para = (atomik, win) => (atomik / S).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: win ? 4 : 2 });
// ids with a wanted shape (deterministic engine; never a random spin loop)
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const satir = b => (b.events.find(e => e.type === 'lines') || { lines: [] }).lines;
const ilk = b => b.events.find(e => e.type === 'reveal');
const sKol = b => ilk(b).bonusCols.map((v, c) => v ? c : -1).filter(c => c >= 0);
const VAL = JSON.parse(fs.readFileSync(path.join(ROOT, 'math', 'validation.json'), 'utf8'));
const fr = b => b.events.filter(e => e.type === 'reveal' && e.gameType === 'freegame');
const ID = {   // Ogre Tenderizer events (math/OLAYLAR.md)
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0),
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000 && satir(b).length >= 2),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5 && b.payoutMultiplier < 1000),          // bet 0.10 pays a sub-cent amount
  sayim: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5 && b.payoutMultiplier >= 2500 && b.payoutMultiplier < 6000, 200000),   // a sub-cent big win (20x+) at bet 0.10
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000, 200000),                                  // 20x without a bonus
  bonus: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'market') && b.payoutMultiplier < 2000 && !b.events.some(e => e.type === 'retrigger') && b.events.some(e => e.type === 'levelUp')),
  bonusBuyuk: kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === 'market') && b.payoutMultiplier >= 5000 && b.payoutMultiplier < E.WINCAP),
  uzun: kimlikBul('base', b => b.events.some(e => e.type === 'retrigger' && e.add > 0) && !b.events.some(e => e.type === 'overtime')),
  maks: VAL.modes.dozen.examples.maxWin,                                                                      // Butcher's Dozen reaches the cap (math/validation.json)
  satir: kimlikBul('base', b => sade(b) && ilk(b).cleavers.length >= 2 && satir(b).some(l => l.cleaver > 1) && b.payoutMultiplier < 3000),   // cleavers strike and multiply a line
  tartim: kimlikBul('market', b => b.events.filter(e => e.type === 'levelUp').length >= 2 && b.payoutMultiplier < 20000 && !b.events.some(e => e.type === 'wincap'), 20000),   // Weigh-In: two level-ups
  dozen: kimlikBul('dozen', b => fr(b).some(r => r.sticky.length >= 2) && b.payoutMultiplier < 60000 && !b.events.some(e => e.type === 'wincap'), 20000),
  sifir: kimlikBul('market', b => { const e = b.events.find(x => x.type === 'fsEnd'); return e && e.win === 0; }, 200000),   // Market Day that pays 0 (rare)
  ban: kimlikBul('mystery', b => b.events[0].kind === 'banquet' && b.events.some(e => e.type === 'overtime') && b.payoutMultiplier < E.WINCAP, 200000) || kimlikBul('mystery', b => b.events[0].kind === 'banquet' && b.payoutMultiplier < E.WINCAP, 200000),
  bos: kimlikBul('mystery', b => b.events[0].kind === 'none' && sKol(b).length === 2),   // blank Mystery: the 2 BONUS of reels 1-2, reels 3-6 turning
  myMarket: kimlikBul('mystery', b => b.events[0].kind === 'market' && b.payoutMultiplier < 60000 && !b.events.some(e => e.type === 'retrigger')),   // Mystery -> Market Day
  chop: kimlikBul('chop', b => b.payoutMultiplier > 0 && b.payoutMultiplier < 20000),
};
// the board a book shows at its end: its last opening reveal (no tumble in this game)
const sonTahta = b => { let t = null; for (const e of b.events) if (e.type === 'reveal') t = e.board; return t; };
// the scale level at the end of a book: base spins start at 0 each time, One Chop jumps, bonuses climb and never drop
const sonSeviye = b => { let m = 0; for (const e of b.events) { if (e.type === 'reveal' && e.level !== undefined) m = e.level; else if (e.type === 'scaleJump' || e.type === 'levelUp' || e.type === 'fsEnd') m = e.level; else if (e.type === 'fsTrigger') m = e.level; } return m; };
const kitap = (mode, id) => E.playRound(mode, id);

// ---- card dim measurement (group kart): what hides the card's dim, and the in-page pixel comparison ----
const KART_GIZLE = '.ui .ui-moment, .ui .ui-moment *, .ui [data-ui="fx"], .ui [data-ui-scrim], .ui [data-ui="scrim"], .ui [data-ui="dim"] { visibility: hidden !important; }';
const KART_OLC = `window.__kartOlc = async (a64, b64, kart) => {
  const yukle = s => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error('image')); i.src = 'data:image/png;base64,' + s; });
  const A = await yukle(a64), B = await yukle(b64), W = A.width, H = A.height, k = W / innerWidth;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, W, H).data; g.clearRect(0, 0, W, H); g.drawImage(B, 0, 0); const db = g.getImageData(0, 0, W, H).data;
  const root = document.querySelector('[data-ui="root"]'), zb = parseFloat(getComputedStyle(root).getPropertyValue('--ui-zone-b')) || 0, barTop = innerHeight - zb;
  // the card's own content (panel, art, title, amount, hint) with a margin: not measured
  const m = document.querySelector('[data-ui="' + kart + '"]'), PAD = 18;
  const haric = [...m.querySelectorAll('*')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0 && r.width * r.height < innerWidth * innerHeight * 0.6)
    .map(r => [(r.left - PAD) * k, (r.top - PAD) * k, (r.right + PAD) * k, (r.bottom + PAD) * k]);
  const disari = (x, y) => { for (const r of haric) if (x >= r[0] && x < r[2] && y >= r[1] && y < r[3]) return false; return true; };
  const L = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  const bolge = (y0, y1) => { let sa = 0, sb = 0, n = 0, nb = 0, acik = 0, onde = 0; const ornek = [];
    for (let y = Math.max(0, Math.round(y0 * k)); y < Math.min(H, Math.round(y1 * k)); y += 2) for (let x = 0; x < W; x += 2) {
      if (!disari(x, y)) continue; const i = (y * W + x) * 4, la = L(da, i), lb = L(db, i); n++;
      if (lb >= 14) { sa += la; sb += lb; }
      if (lb >= 40) { nb++; if (la >= 0.85 * lb) acik++; }
      if (la > lb + 40) { onde++; if (ornek.length < 4) ornek.push([Math.round(x / k), Math.round(y / k), Math.round(la), Math.round(lb)]); }
    }
    return { n, oran: sb ? +(sa / sb).toFixed(3) : 0, acik: nb ? +(acik / nb).toFixed(4) : 0, onde: n ? +(onde / n).toFixed(5) : 0, ornek }; };
  // layers (kit API §4): fx inside the open moment and before every visible content child of it; nothing outside the root above z 10
  const fx = document.querySelector('[data-ui="fx"]'), kids = [...m.children].filter(e => e !== fx && !e.hasAttribute('data-ui-deco') && e.getBoundingClientRect().width > 0);
  const z = e => { const v = getComputedStyle(e).zIndex; return v === 'auto' ? 0 : +v; };
  const ustte = [...document.querySelectorAll('body *')].filter(e => !root.contains(e) && !e.contains(root) && getComputedStyle(e).position !== 'static' && z(e) >= 10 && e.getBoundingClientRect().width > 0).map(e => e.tagName + (e.className ? '.' + String(e.className).split(' ')[0] : '')).slice(0, 5);
  const katman = { fxIcinde: m.contains(fx), fxOnce: kids.every(e => (fx.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) && z(e) >= z(fx)), ustte, kartlar: kids.map(e => e.dataset.ui) };
  return { katman, zoneB: Math.round(zb), alt: bolge(barTop + 2, innerHeight), ust: bolge(barTop - 90, barTop - 8), tum: bolge(0, innerHeight) };
}; 1`;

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
    // the ogre (rule 29, chef note 3): head on the torso, both arms behind the
    // torso (they come out from under the shoulder fur), each hand on its arm, jaw/lids/cap on the head; exactly two arms, nothing loose
    const mk = JSON.parse(fs.readFileSync(path.join(GAME, 'assets', 'maskot.json'), 'utf8')), z = n => (mk.parts.find(q => q.name === n) || {}).z;
    const par = n => (mk.parts.find(q => q.name === n) || {}).parent, adlar0 = mk.parts.map(q => q.name);
    t('ogre assembly: arms behind the torso (under the fur), hands on their arms, head parts on the head, two arms, nothing loose',
      [z('armR') < z('torso'), z('armL') < z('torso'), par('head'), par('armR'), par('armL'), par('handR'), par('handL'), par('jaw'), par('cap'), adlar0.filter(n => /^arm/.test(n)).length,
        adlar0.filter(n => /spl|rim|forearm|shoulder|^hand$/.test(n))],
      [true, true, 'torso', 'torso', 'torso', 'armR', 'armL', 'head', 'head', 2, []]);
    const man = ['ui/ses/manifest.json', 'assets/ses/manifest.json'].map(f => JSON.parse(fs.readFileSync(path.join(GAME, f), 'utf8')));
    const W = {}; new Function('window', fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8'))(Object.assign(W, { Sahne: {}, location: { search: '' } }));
    const adlar = [...new Set(Object.values(W.SahneOyun.OLAY_SES).flat())];
    const var_ = a => a.startsWith('music:') ? man.some(m => m.music && m.music[a.slice(6)]) : man.some(m => m.events && m.events[a] && ((m.events[a].files && m.events[a].files.length) || m.events[a].alias));
    t('every sound the handlers play is in a pack with files (' + adlar.length + ' names)', adlar.filter(a => !var_(a)), []);
  },

  async acilis() {
    yeni(); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable, the brand of game/ui is loaded', [d.faz, await p.eval('Arayuz.gorunum.son'), await p.eval('window.__UI')], ['oyun', AYAR.marka, 'ui/']);
    t('balance and bet come from the RGS', [d.balance, d.bet, await metin('bar-balance-value'), await metin('bar-bet-value')], [1000 * S, S, '$1,000.00', '$1.00']);
    ok('one WebGL canvas under the shell; no missing texture', await p.eval('document.querySelectorAll("canvas.sahne-tuval").length === 1 && !!Sahne.app.renderer') && s.eksikDoku.length === 0, s.eksikDoku);
    const k = s.oyun.kutu, f = o.bolge.free;
    ok('the rail frame lies inside the free area the shell reports', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1, { kutu: k, free: f });
    ok('the board is large: the rail frame alone takes at least 30 % of the window', (k.w * k.h) / (1280 * 720) >= 0.30, ((k.w * k.h) / (1280 * 720) * 100).toFixed(1) + ' %');
    t('a full board of symbol actors (6 x 5)', await p.eval('SahneOyun.tahta.tahta().flat().filter(Boolean).length'), 30);
    await sleep(400);
    const yasam = await p.eval('(() => { let n = 0; for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) { const a = SahneOyun.tahta.aktor(c, r); if (a && a.klip === "idle") n++; } return [n, Sahne.Kukla.uyanikSayisi(), SahneOyun.maskot.durum]; })()');
    ok('idle life: every symbol loops its idle clip, the ogre is in its idle state', yasam[0] === 30 && yasam[1] >= 30 && yasam[2] === 'idle', yasam);
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.reel_stop, Object.keys(ev).length]; })()');
    ok('sound: one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function' && ses[1] && ses[2], ses);
    t('shell told the stage its speed and layout', [o.hiz.length > 0, !!o.bolge, o.basla], [true, true, true]);
    t('no warnings from the shell (brand mix, restricted words)', await J(`${K}.test.uyarilar`), []);
    hataYok();
  },

  async yer() {
    yeni(); await ac();
    const k = (await sahne()).oyun.kutu, bar = await J(`(() => { const r = document.querySelector('[data-ui="bar"]').getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom }; })()`);
    // chef 4 Dec: the rail frame ALONE >= 74 % of the height, the cell >= 88 px; the ogre beside the board, mirrored, in front of it,
    // seen from the waist up at >= 55 % of the height (his rest figure, cleaver included, clipped to the screen), not over the opening
    ok('16:9: rail frame alone >= 74 % of the height (' + (k.h / 720 * 100).toFixed(1) + ' %)', k.h / 720 >= 0.74, k);
    ok('16:9: the cell is at least 88 px (' + k.hucre.toFixed(1) + ')', k.hucre >= 88 - 0.01, k.hucre);
    const md = k.maskotDinlen, mGor = md ? Math.min(md.y + md.h, 720) - Math.max(md.y, 0) : 0;
    ok('16:9: the ogre at rest is seen large: >= 55 % of the height (' + (mGor / 720 * 100).toFixed(1) + ' %), his box on screen', !!md && mGor / 720 >= 0.55 && md.x >= -1 && md.y >= -1, md);
    ok('16:9: the ogre stands beside the board: left of it, mirrored to face it, in front of the rail, his rest figure off the symbol opening (' + (md ? (k.acik.x - (md.x + md.w)).toFixed(1) : '-') + ' px)',
      !!md && md.x + md.w / 2 < k.x && k.ayna === true && k.maskotOn === true && md.x + md.w <= k.acik.x + 1, { md, acik: k.acik, ayna: k.ayna, on: k.maskotOn });
    ok('16:9: the frame ends above the bar (' + (bar.y - (k.y + k.h)).toFixed(1) + ' px)', bar.y - (k.y + k.h) >= 0, { alt: k.y + k.h, bar: bar.y });
    ok('16:9: the logo sits top left, about 20 % of the width', k.logo.x < 40 && k.logo.y < 40 && Math.abs(k.logo.w / 1280 - 0.2) <= 0.02, k.logo);
    // the bar sits on a dark calm base: the floor band (zeminKoyu + zeminKoyuAlt) and the front band cover the bar's strip, dark and still
    const taban = await J(`(() => { const bar = document.querySelector('[data-ui="bar"]').getBoundingClientRect(), k = Sahne.yerlesim, out = {};
      const kutu = o => { const b = o.getBounds(); return { x: k.x + b.x * k.k, y: k.y + b.y * k.k, r: k.x + (b.x + b.width) * k.k, b: k.y + (b.y + b.height) * k.k }; };
      const L = t => { const r = (t >> 16) & 255, g = (t >> 8) & 255, b = t & 255; return Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b); };
      const bul = (c, ad) => { if (c.label === ad) return c; for (const x of c.children || []) { const y = bul(x, ad); if (y) return y; } return null; };
      for (const ad of ['zeminKoyu', 'zeminKoyuAlt']) { const o = bul(Sahne.app.stage, ad); if (o) { const b = kutu(o); out[ad] = { gorunur: (() => { for (let x = o; x; x = x.parent) if (!x.visible || x.alpha <= 0) return false; return true; })(), alfa: +o.alpha.toFixed(2), isik: L(o.tint), kaplar: b.x <= bar.left + 1 && b.r >= bar.right - 1 && b.y <= bar.top + 1 && b.b >= bar.bottom - 1, b }; } }
      // the two floor sprites are stacked (gradient top + solid rest): together they must span the bar with no gap
      const a = out.zeminKoyu && out.zeminKoyu.b, c2 = out.zeminKoyuAlt && out.zeminKoyuAlt.b;
      out.birlikteKaplar = !!(a && c2 && c2.y <= a.b + 1 && Math.max(a.x, c2.x) <= bar.left + 1 && Math.min(a.r, c2.r) >= bar.right - 1 && a.y <= bar.top + 1 && c2.b >= bar.bottom - 1);
      out.bar = { x: Math.round(bar.left), y: Math.round(bar.top), r: Math.round(bar.right), b: Math.round(bar.bottom) };
      for (const ad of ['zeminKoyu', 'zeminKoyuAlt']) if (out[ad]) { const q = out[ad].b; out[ad].b = [q.x, q.y, q.r, q.b].map(Math.round); }
      const c = SahneOyun.cerceve && kutu(SahneOyun.cerceve); out.cerceveAlt = c ? Math.round(c.b) : null; out.barUst = Math.round(bar.top); return out; })()`);
    const z = taban.zeminKoyu || {}, za = taban.zeminKoyuAlt || {};
    ok('the bar sits on a dark, calm floor band (luminance < 40, it spans the bar) and the frame art ends above the bar', z.gorunur && (z.kaplar || za.kaplar || taban.birlikteKaplar) && z.isik < 40 && za.isik < 40 && taban.cerceveAlt <= taban.barUst + 1, taban);
    await p.size(720, 1280, false); await kadar('innerWidth === 720', 4000); await sleep(400);
    const kp = (await sahne()).oyun.kutu, fp = (await oyun()).bolge.free;
    ok('9:16: the rail frame stays on the screen and above the bar', kp.x >= -1 && kp.x + kp.w <= 721 && kp.y + kp.h <= fp.y + fp.h + 1, { kutu: kp, free: fp });
    ok('9:16: the logo is above the frame', kp.logo.y + kp.logo.h <= kp.y + 8, { logo: kp.logo, kutu: kp });
    const mp = kp.maskotDinlen;
    ok('9:16: the ogre stands behind the rail, his head over the beam, under the logo and on the screen', !!mp && kp.maskotOn === false && mp.y < kp.y && mp.y >= kp.logo.y + kp.logo.h - 4 && mp.x >= -1 && mp.x + mp.w <= 721, { mp, logo: kp.logo, y: kp.y });
    await p.size(1280, 720, false); await sleep(300);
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
    t('the board shows the book\'s board', await p.eval('SahneOyun.tahta.tahta()'), sonTahta(b));
    t('the brass scale shows the book\'s level after the spin (a base spin weighs nothing)', await J('Sahne.test.durum().oyun.seviye'), sonSeviye(b));
    const so = (await sahne()).oyun.sayac;
    ok('every winning line was sliced on the stage', so.satir >= satir(b).length, so);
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

  // ui-core 0.2.4 (the owner, 28 Nov: "sayım kuruşları"): a count runs in the currency's own decimals (2 for USD, cut, never
  // above the end, never back) and ends on the exact amount. A sub-cent big win at bet 0.10: the big-win card and the bar's WIN.
  async sayim() {
    const kb = kitap('base', ID.sayim), MONEY = require(path.join(GAME, 'rgs', 'money.js')), bet = 0.1 * S;
    const son = MONEY.format(MONEY.payout(bet, kb.payoutMultiplier), 'USD', { win: true });
    // the bar's WIN counts to every cluster's running total: each of those ends exact (allowed in between)
    const izinli = kb.events.filter(e => e.type === 'spinWin').map(e => MONEY.format(MONEY.payout(bet, e.paid), 'USD', { win: true }));
    yeni({ force: { base: ID.sayim }, defaultBetLevel: bet }); await ac({ hizli: null, sahneHiz: 1 });
    await izle(['bigwin-amount', 'bar-win-value']);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('sub-cent big win: the big-win card opens', await kadar(`${K}.durum().bekleyen === 'bigwin' && !document.querySelector('[data-ui="bigwin"]').classList.contains('is-counting')`, 60000), await durum().then(d => d.bekleyen));
    await p.eval('window.__tut = false'); await bosta();
    const iz = await izler();
    sayimTesti('big-win card count to ' + son + ': 2 decimals mid-count, the exact amount at the end', iz['bigwin-amount'], son, 'USD');
    sayimTesti('bar WIN count to ' + son + ': 2 decimals mid-count, the spin total and the end exact', iz['bar-win-value'], son, 'USD', izinli);
    hataYok();
  },

  async bonus() {
    const b = kitap('base', ID.bonus), fs_ = b.events.filter(e => e.type === 'fsSpin').length, son = b.events.find(e => e.type === 'fsEnd');
    yeni({ force: { base: ID.bonus } }); await ac();
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('bonus trigger: the shell\'s bonus card opens and waits for the player', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 20000), await durum().then(d => d.bekleyen));
    const tr = b.events.find(e => e.type === 'fsTrigger');
    t('bonus card: name and spins from the game', [await metin('bonusintro-name'), await metin('bonusintro-spins-value')], ['Market Day', String(tr.spins)]);
    const once = await sahne();
    await p.eval('window.__tut = false');
    ok('bonus runs in the bonus look (stage flag set after the transition)', await kadar('Sahne.test.durum().oyun.bonus === "market"', 15000));
    ok('bar is in bonus mode during the free spins', await kadar(`document.querySelector('[data-ui="root"]').classList.contains('is-bonus')`, 5000));
    await bosta();
    const o = await oyun(), d = await durum(), s = await sahne();
    t('hooks: bonusStart, one fsSpin per free spin, bonusEnd, final', [o.kanca.filter(k => k === 'bonusStart').length, o.kanca.filter(k => k === 'fsSpin').length, o.kanca.filter(k => k === 'bonusEnd').length, o.kanca[o.kanca.length - 1]], [1, fs_, 1, 'final']);
    t('bonus total card got the bonus win; the round total is the book\'s', [o.son.bonusEnd.win, o.son.bonusEnd.skipped, o.son.final.win], [son.win, false, b.payoutMultiplier]);
    t('two transitions (in and out); the stage is back in the base look', [s.oyun.sayac.gecis - once.oyun.sayac.gecis, s.oyun.bonus, d.bonus], [2, null, null]);
    t('balance after the bonus = RGS', d.balance, 999 * S + b.payoutMultiplier * S / 100);
    hataYok();
    // a retrigger reaches the shell
    const u = kitap('base', ID.uzun); mock.ayar({ force: { base: ID.uzun } }); await p.eval('window.__oyun.kanca.length = 0'); await spin();
    const o2 = await oyun();
    t('retrigger: the shell is told the added spins', [o2.kanca.includes('retrigger'), o2.son.retrigger.added], [true, (r => r.type === 'retrigger' ? r.add : E.LEVELS.spins)(u.events.filter(e => (e.type === 'retrigger' && e.add > 0) || e.type === 'levelUp').pop())]);   // a Weigh-In level's +spins also reach the shell as a retrigger
    hataYok();
  },

  // cleavers: the ogre chops them into the cells as the spin lands; their values come from the events (never fixed)
  async satir() {
    const b = kitap('base', ID.satir), r = ilk(b);
    yeni({ force: { base: ID.satir } }); await ac();
    await p.eval(`window.__etk = []; const T = SahneOyun.tahta, eski = T.etiket.bind(T); T.etiket = function (c, r, txt, o) { window.__etk.push([c, r, String(txt)]); return eski(c, r, txt, o); }; 1`);
    await spin();
    const etk = await J('window.__etk'), so = (await sahne()).oyun.sayac;
    const bek = r.cleavers.map(w => [w.c, w.r, 'x' + w.mult]);
    ok('cleavers: every cleaver of the book is chopped in on the stage with its own value label (' + bek.map(x => x[2]).join(' ') + ')', bek.every(x => etk.some(e => e[0] === x[0] && e[1] === x[1] && e[2].replace(/\s/g, '').toLowerCase().includes(x[2]))) && so.atis >= 1, { bek, etk: etk.slice(0, 8), atis: so.atis });
    t('cleavers: the round pays the book', (await oyun()).son.final.win, b.payoutMultiplier);
    hataYok();
  },
  // the signature moment (chef note 4): within 30 s of the first frame the ogre chops a cleaver into the rail while idle
  async ilk30() {
    yeni(); await ac({ sahneHiz: 1, hizli: null });
    const t0 = Date.now(), gordu = await kadar('Sahne.test.durum().oyun.sayac.bostaAtis >= 1', 30000);
    ok('first 30 s: the ogre chops a cleaver into the rail while the player waits (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)', gordu, await J('Sahne.test.durum().oyun.sayac'));
    hataYok();
  },
  // the Weigh-In (the extra bonus): prime cuts are thrown on the scale, it climbs level by level, every level adds 3 spins
  async tartim() {
    const b = kitap('market', ID.tartim), lv = b.events.filter(e => e.type === 'levelUp'), wi = b.events.filter(e => e.type === 'weighIn');
    yeni({ force: { market: ID.tartim }, balance: 100000 * S }); await ac();
    await p.eval(`window.__sev = []; setInterval(() => { const o = Sahne.test.durum().oyun; if (o.bonus === 'market' && window.__sev[window.__sev.length - 1] !== o.seviye) window.__sev.push(o.seviye); }, 30)`);
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="market"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta(300000);
    const o = await oyun(), so = (await sahne()).oyun.sayac, sev = await J('window.__sev');
    const geri = sev.filter((v, i) => i && v < sev[i - 1]);
    t('Weigh-In: every weigh-in and level-up of the book is played (' + wi.length + ' / ' + lv.length + '); the scale only climbs (' + sev.join(' ') + ') and ends at the book\'s level',
      [so.tartim, so.seviye, geri.length, sev[sev.length - 1]], [wi.length, lv.length, 0, b.events.find(e => e.type === 'fsEnd').level]);
    t('Weigh-In: each level\'s +' + E.LEVELS.spins + ' spins reach the shell as a retrigger; the total is the book\'s', [o.kanca.filter(k => k === 'retrigger').length >= lv.length, o.son.bonusEnd.win, o.son.final.win], [true, b.events.find(e => e.type === 'fsEnd').win, b.payoutMultiplier]);
    t('Weigh-In: the scale is back to empty after the bonus', await J('Sahne.test.durum().oyun.seviye'), 0);
    hataYok();
  },
  // Butcher's Dozen: cleavers stay where they strike (sticky) until the bonus ends; the scale starts at Heavy
  async dozen() {
    const b = kitap('dozen', ID.dozen), f = fr(b);
    const enCok = Math.max(...f.map(r => new Set(r.sticky.concat(r.cleavers).map(w => w.c + ':' + w.r)).size));
    yeni({ force: { dozen: ID.dozen }, balance: 100000 * S }); await ac();
    await p.eval(`window.__yap = 0; window.__sev = []; setInterval(() => { const o = Sahne.test.durum().oyun; window.__yap = Math.max(window.__yap, o.yapiskan); if (o.bonus === 'dozen') window.__sev.push(o.seviye); }, 40)`);
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="dozen"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta(300000);
    const o = await oyun(), sev = await J('[...new Set(window.__sev)]');
    t('Butcher\'s Dozen: the most sticky cleavers on the board = the book\'s (' + enCok + '); the scale never below Heavy (' + E.T.fs.dozen.start + ') in the bonus; total = book', [await J('window.__yap'), sev.every(v => v >= E.T.fs.dozen.start), o.son.bonusEnd.win, o.son.final.win], [enCok, true, b.events.find(e => e.type === 'fsEnd').win, b.payoutMultiplier]);
    t('Butcher\'s Dozen: the sticky cleavers are cleared after the bonus', await J('Sahne.test.durum().oyun.yapiskan'), 0);
    hataYok();
  },
  async gizli() {
    const b = kitap('mystery', ID.ban), son = b.events.find(e => e.type === 'fsEnd'), ot = b.events.filter(e => e.type === 'overtime').length;
    yeni({ force: { mystery: ID.ban }, balance: 100000 * S }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150);
    await p.eval(`${K}.ui.closeAll()`);
    p.eval(`${K}.spin()`);
    ok('Ogre\'s Banquet: the rail drops a sixth row, the board is 6 x 6 during the bonus', await kadar('Sahne.test.durum().oyun.satir === 6', 120000), await J('Sahne.test.durum().oyun.satir'));
    const k = (await sahne()).oyun.kutu, f = (await oyun()).bolge.free;
    ok('Ogre\'s Banquet: with 6 rows the rail still fits the free area above the bar', k.y >= f.y - 1 && k.y + k.h <= f.y + f.h + 1 && k.satir === 6, { kutu: k, free: f });
    ok('Ogre\'s Banquet plays its own music (hidden)', (await sahne()).oyun.muzik === 'hidden');
    await bosta(400000);
    const o = await oyun(), s2 = (await sahne()).oyun;
    t('Ogre\'s Banquet from Mystery: no Mystery card; 5+ BONUS land; the bonus card names it; total >= the ' + E.T.fs.banquet.floor / 100 + 'x floor; ' + ot + ' overtime spin(s) shown; the board is 5 rows again',
      [o.kanca.includes('mystery'), ilk(b).bonus.length >= 5, o.son.bonusStart && o.son.bonusStart.kind, o.son.bonusEnd.win, son.win >= E.T.fs.banquet.floor, (s2.sayac.uzatma || 0) === ot, o.son.final.win, s2.satir],
      [false, true, 'banquet', son.win, true, true, b.payoutMultiplier, 5]);
    t('balance after Ogre\'s Banquet = RGS', (await durum()).balance, 100000 * S - 300 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },
  async mystery() {
    const izle = `window.__myKart = 0; clearInterval(window.__myIz); window.__myIz = setInterval(() => { if (${K}.ui.isOpen('mystery') || document.querySelector('[data-ui="mystery-card"]')) window.__myKart++; }, 20)`;
    const b = kitap('mystery', ID.bos), r0 = b.events.find(e => e.type === 'reveal');
    yeni({ force: { mystery: ID.bos } }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await p.eval(izle);
    await spin();
    const o = await oyun(), s = (await sahne()).oyun, ses = await J('SahneOyun.sesGunluk');
    t('blank Mystery: the Mystery card never opens, hooks.mystery is never called, no bonus follows', [await J('window.__myKart'), o.kanca.includes('mystery'), o.kanca.includes('bonusStart')], [0, false, false]);
    t('blank Mystery: BONUS counted on the board = the book\'s (the 2 of reels 1-2)', [s.sayac.bonusSay, r0.bonus.length, r0.board.flat().filter(x => x === 'S').length], [[2], 2, 2]);
    ok('blank Mystery: with 2 BONUS on screen the reels still turning slow down (anticipation)', (ses.anticipation || 0) > 0, ses.anticipation || 0);
    ok('blank Mystery: no win plaque in the middle of the board (no card, no big-win moment)', !(await J(`${K}.ui.isOpen('bigwin')`)) && !o.kanca.includes('bonusStart'));
    t('balance after a blank Mystery = RGS', (await durum()).balance, 1000 * S - 300 * S + b.payoutMultiplier * S / 100);
    // Mystery -> Market Day: 3 BONUS land, the kit's bonus card says which bonus
    const g = kitap('mystery', ID.myMarket), g0 = g.events.find(e => e.type === 'reveal');
    yeni({ force: { mystery: ID.myMarket }, balance: 10000 * S }); await ac();
    await p.eval(`${K}.ozellik('mystery')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await p.eval(izle);
    await spin();
    const o2 = await oyun(), s2 = (await sahne()).oyun;
    t('Mystery -> Market Day: no Mystery card; 3 BONUS land; the bonus card names Market Day', [await J('window.__myKart'), o2.kanca.includes('mystery'), s2.sayac.bonusSay[0], g0.bonus.length, o2.son.bonusStart && o2.son.bonusStart.kind], [0, false, 3, 3, 'market']);
    t('balance after Mystery -> Market Day = RGS', (await durum()).balance, 10000 * S - 300 * S + g.payoutMultiplier * S / 100);
    hataYok();
  },
  // One Chop: one spin, exactly 3 cleavers, the scale jumps straight to a level, a winning line every time
  async chop() {
    const b = kitap('chop', ID.chop), r = ilk(b), j = b.events.find(e => e.type === 'scaleJump');
    yeni({ force: { chop: ID.chop }, balance: 100000 * S }); await ac();
    await p.eval(`${K}.ozellik('chop')`); await kadar(`${K}.ui.isOpen('confirm')`, 4000); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await spin();
    const o = await oyun(), so = (await sahne()).oyun;
    t('One Chop: one play in mode "chop"; 3 cleavers chopped in; the scale jumps to the book\'s level; it pays the book',
      [istek('/wallet/play').map(l => l.mode), r.cleavers.length, so.sayac.atis >= 1, so.sayac.olay.scaleJump || 0, o.son.final.win], [['chop'], 3, true, 1, b.payoutMultiplier]);
    ok('One Chop: the level the scale jumped to (' + (j && j.name) + ')', !!j && j.level >= 1);
    t('balance after One Chop = RGS', (await durum()).balance, 100000 * S - 100 * S + b.payoutMultiplier * S / 100);
    await p.eval(`${K}.ozellik('chop', false)`);
    hataYok();
  },
  // Market Day pays 0 in a very small share of rounds: the total card shows a clean zero, the round closes, nothing breaks
  async sifir() {
    if (!ID.sifir) return ok('Market Day with a 0 bonus: no such round in the searched ids (skipped)', true);
    const b = kitap('market', ID.sifir);
    yeni({ force: { market: ID.sifir }, balance: 100000 * S }); await ac({ hizli: null });
    await izle(['bonustotal-amount']);
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="market"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200);
    await bosta(240000);
    const o = await oyun(), iz = await izler();
    t('Market Day with a 0 bonus: the total card got 0, it read $0.00, the round total = the buy spin\'s own win', [o.son.bonusEnd && o.son.bonusEnd.win, (iz['bonustotal-amount'] || []).slice(-1)[0], o.son.final.win], [0, '$0.00', b.payoutMultiplier]);
    t('balance after a 0 Market Day = RGS', (await durum()).balance, 100000 * S - 100 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },
  async skip() {
    const b = kitap('base', ID.bonusBuyuk), son = b.events.find(e => e.type === 'fsEnd'), sonT = sonTahta(b);
    yeni({ force: { base: ID.bonusBuyuk } }); await ac({ sahneHiz: 1 });
    p.eval(`${K}.spin()`);
    await kadar(`${K}.test.R && ${K}.test.R.fsSpins >= 2`, 40000);
    await p.eval('window.__tut = true');
    const t0 = Date.now(), r = await p.eval(`${K}.gec()`); await kadar(`${K}.durum().bekleyen === 'bonustotal'`, 6000); const ms = Date.now() - t0;
    const o = await oyun();
    ok('skip: the rest of the bonus is NOT played (a real-speed bonus would take far longer)', r === true && o.skip === 1 && ms < 3000 && o.kanca.filter(k => k === 'fsSpin').length < b.events.filter(e => e.type === 'fsSpin').length, { r, ms, fsSpin: o.kanca.filter(k => k === 'fsSpin').length });
    t('skip: the total card shows the FULL bonus win', [o.son.bonusEnd.skipped, o.son.bonusEnd.win, await metin('bonustotal-amount')], [true, son.win, '$' + para(son.win * S / 100, true)]);
    t('skip: the board shows the bonus\'s last board and the scale its last level', [await p.eval('SahneOyun.tahta.tahta()'), await J('Sahne.test.durum().oyun.seviye')], [sonT, son.level]);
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

  // ---- kit ui-core 0.2.5 (the owner, 28 Nov): while a switch is on, the bar's BET is the real cost of a spin (base x cost);
  // switched off it is the base bet again. Every switch of the feature menu, at two base bets; a spin in between keeps it.
  async bet() {
    yeni({ balance: 100000 * S }); await ac();
    await tikla('bar-buy');
    const anahtar = (await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].filter(e => e.dataset.kind === 'toggle').map(e => e.dataset.id)`));
    await p.eval(`${K}.ui.closeAll()`);
    ok('the feature menu has switches (ante, the one-spin buy, Mystery)', anahtar.length >= 3, anahtar);
    for (const taban of [1, 0.2]) for (const m of anahtar) {
      const c = E.MODES[m].cost, id = kimlikBul(m, b => sade(b) && b.payoutMultiplier < 2000, 20000) || kimlikBul(m, b => b.payoutMultiplier < 2000, 20000);
      yeni({ balance: 100000 * S, defaultBetLevel: taban * S, force: id ? { [m]: id } : {} }); await ac();
      const once = await metin('bar-bet-value');
      await tikla('bar-buy'); await tiklaSec(`[data-ui="buy-item"][data-id="${m}"] [data-ui="buy-item-action"]`); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`); await sleep(100);
      const acik_ = await metin('bar-bet-value'), d = await durum();
      let sonra = null, istekler = [];
      if (id) { await spin(); sonra = await metin('bar-bet-value'); istekler = istek('/wallet/play').map(l => l.mode + ':' + l.amount); }
      await tikla('bar-buy'); await sleep(150); await p.eval(`${K}.ui.closeAll()`); await sleep(100);
      const kapali = await metin('bar-bet-value'), d2 = await durum();
      t(`${m} (${c}x) at base ${para(taban * S)}: BET before / on / after a spin / switched off; the play is sent at the base bet`,
        [once, d.feature, acik_, sonra, istekler, d2.feature, kapali],
        ['$' + para(taban * S), m, '$' + para(c * taban * S), id ? '$' + para(c * taban * S) : null, id ? [m + ':' + taban * S] : [], null, '$' + para(taban * S)]);
    }
    hataYok();
  },

  // ---- kit ui-core 0.2.5 (the owner, 28 Nov): a card (bonus entry, bonus total, big win) dims the WHOLE window, the bar strip
  // included; nothing of the stage (coin rain, bones, rays, particles) stays bright in front of it. Measured on pixels: the stage
  // frame is frozen and the kit's own particle canvas (fx) is hidden, one picture with the card, one with the card's moment (and
  // its dim, .ui-moment::after) hidden; the ratio of the two is the dimming. The bar strip must be dimmed like the band right above
  // it and no pixel outside the card's own content may be brighter with the card than without it. The kit's layer order (API §4
  // "Katmanlar": dim < deco < kit particles < card) is checked on the DOM: fx inside the open moment and before the card, and
  // the game puts nothing above the shell's root. 1280x720, 720x1280, 390x844.
  async kart() {
    const kartBekle = (kart, ms) => p.eval(`new Promise(r => { const t0 = Date.now(), k = ${K}; const f = () => { const d = k.durum(); if (k.ui.isOpen('${kart}') && (d.bekleyen === '${kart}' || '${kart}' === 'bigwin')) return r(true); if (d.bekleyen && d.bekleyen !== '${kart}') k.eylem('continue', { of: d.bekleyen }); if (Date.now() - t0 > ${ms}) return r(false); setTimeout(f, 40); }; f(); })`);
    const dir = path.join(QA, 'checks', 'kart'); fs.mkdirSync(dir, { recursive: true });
    const olc = async (ad, kart) => {
      await sleep(1300);   // the card's entrance is over
      await p.eval('window.__ciz = Sahne.app.render; Sahne.app.render = () => {}; 1');   // freeze the stage frame
      await p.eval(`(() => { const s = document.createElement('style'); s.id = '__fxYok'; s.textContent = '.ui [data-ui="fx"] { visibility: hidden !important; }'; document.head.appendChild(s); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); })()`);
      const fa = path.join(dir, ad + '-a.png'), fb = path.join(dir, ad + '-b.png');
      await p.shot(fa);
      // headless capture glitch (seen 2 Dec on full runs only): the frozen frame comes back as one flat colour (a ~5 KB PNG);
      // draw the frozen stage once more and take it again (the stage itself is not changed)
      for (let i = 0; i < 3 && fs.statSync(fa).size < 40000; i++) { await p.eval(`(() => { window.__ciz.call(Sahne.app); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); })()`); await p.shot(fa); }
      await p.eval(`(() => { const s = document.createElement('style'); s.id = '__kartYok'; s.textContent = ${JSON.stringify(KART_GIZLE)}; document.head.appendChild(s); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); })()`);
      await p.shot(fb);
      // headless capture glitch (3 Dec, full run): both pictures came back byte for byte the same (an old compositor frame, the
      // card's dim not in it). With the card hidden the picture can never be identical: take the pair again (at most 3 times)
      const ayni = () => fs.readFileSync(fa).equals(fs.readFileSync(fb)), iki = 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))))';
      for (let i = 0; i < 3 && ayni(); i++) {
        await p.eval(`(() => { document.getElementById('__kartYok').remove(); window.__ciz.call(Sahne.app); return ${iki}; })()`); await p.shot(fa);
        await p.eval(`(() => { const s = document.createElement('style'); s.id = '__kartYok'; s.textContent = ${JSON.stringify(KART_GIZLE)}; document.head.appendChild(s); return ${iki}; })()`); await p.shot(fb);
      }
      await p.eval(`document.getElementById('__kartYok').remove(); document.getElementById('__fxYok').remove(); Sahne.app.render = window.__ciz; 1`);
      await p.eval(KART_OLC);
      return JSON.parse(await p.eval(`window.__kartOlc(${JSON.stringify(fs.readFileSync(fa).toString('base64'))}, ${JSON.stringify(fs.readFileSync(fb).toString('base64'))}, '${kart}').then(r => JSON.stringify(r))`));
    };
    const dene = async (w, h, kart, r) => {
      if (!r) return ok(`${w}x${h} ${kart}: the card opened`, false);
      // 0.3.1: the bonus intro is the game's own full-screen scene (kit card, star and dim hidden by the kit); the bar stays
      // readable on top of the scene, so the dim rule of the card does not apply: the card must be in scene mode instead
      if (kart === 'bonusintro') {
        const sahneMod = await p.eval(`(() => { const m = document.querySelector('[data-ui="bonusintro"]'); return !!m && m.classList.contains('is-sahne') && !!SahneOyun.girisDurum(); })()`);
        ok(`${w}x${h} bonusintro: the game's own intro scene is on (kit card in scene mode, the scene drawn)`, sahneMod);
        return ok(`${w}x${h} ${kart}: nothing outside the card is brighter with the card than without it`, r.tum.onde <= 0.002, { onde: r.tum.onde, n: r.tum.n });
      }
      // 0.3.3: the bonus total is the game's own scene too (the kit writes only the amount); no dim, no card box: the amount is readable
      // text (>= 9 px), it sits inside the line the scene kept clear for it, the title and the ogre are off it
      if (kart === 'bonustotal') {
        const d = JSON.parse(await p.eval(`(() => { const m = document.querySelector('[data-ui="bonustotal"]'), a = m && m.querySelector('[data-ui="bonustotal-amount"]'), T = SahneOyun.toplamDurum(), Y = Sahne.yerlesim;
          const q = a && document.createRange(); if (q) q.selectNodeContents(a); const r = q && q.getBoundingClientRect(), fs = a ? parseFloat(getComputedStyle(a).fontSize) : 0;   // the text's own box (the element spans the panel)
          const tasma = r && T && Y ? Math.max(0, (T.bant.x0 * Y.k + Y.x) - r.left, r.right - (T.bant.x1 * Y.k + Y.x), (T.bant.y0 * Y.k + Y.y) - r.top - 2, r.bottom - (T.bant.y1 * Y.k + Y.y) - 2) : 99;
          return JSON.stringify({ sahne: !!m && m.classList.contains('is-sahne') && !!T, fs, tasma: Math.round(tasma), kutu: !!(m && m.querySelector('[data-ui="bonustotal-go"]') && m.querySelector('[data-ui="bonustotal-go"]').offsetWidth) }); })()`));
        ok(`${w}x${h} bonustotal: the game's own total scene is on (kit card in scene mode, no CONTINUE button)`, d.sahne && !d.kutu, d);
        ok(`${w}x${h} bonustotal: the amount is text of at least 9 px inside the line the scene kept clear for it`, d.fs >= 9 && d.tasma <= 2, d);
        return ok(`${w}x${h} ${kart}: nothing outside the card is brighter with the card than without it`, r.tum.onde <= 0.002, { onde: r.tum.onde, n: r.tum.n });
      }
      ok(`${w}x${h} ${kart}: the bar strip is dimmed like the band above it (no undimmed strip at the bottom)`, r.alt.n > 200 && r.alt.oran <= r.ust.oran + 0.12 && r.alt.acik <= 0.03, { alt: r.alt, ust: r.ust, zoneB: r.zoneB });
      ok(`${w}x${h} ${kart}: nothing outside the card is brighter with the card than without it (stage and shell effects stay behind the dim)`, r.tum.onde <= 0.002, { onde: r.tum.onde, n: r.tum.n, ornek: r.tum.ornek });
    };
    for (const [w, h] of [[1280, 720], [720, 1280], [390, 844]]) {
      await p.size(w, h, false); await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000);
      yeni({ force: { base: ID.bonus } }); await ac();
      await p.eval('window.__tut = true'); p.eval(`${K}.spin()`).catch(() => {});
      for (const kart of ['bonusintro', 'bonustotal']) {
        const r = await kartBekle(kart, 240000) ? await olc(`${w}x${h}-${kart}`, kart) : null;
        await dene(w, h, kart, r);
        await p.eval(`${K}.eylem('continue', { of: '${kart}' })`);
      }
      await p.eval('window.__tut = false'); await bosta(240000);
      yeni({ force: { base: ID.buyuk } }); await ac({ hizli: 0 });
      await p.eval('window.__tut = true'); p.eval(`${K}.spin()`).catch(() => {});
      const r = await kartBekle('bigwin', 40000) ? await olc(`${w}x${h}-bigwin`, 'bigwin') : null;
      await dene(w, h, 'bigwin', r);
      await p.eval('window.__tut = false'); await bosta();
    }
    await p.size(1280, 720, false);
    hataYok();
  },

  async alim() {
    const b = kitap('market', E.katmanlar('market')[0].taban + 7);
    yeni({ force: { market: b.id } }); await ac();
    await tikla('bar-buy');
    t('feature menu: the game\'s cards with prices = bet x cost', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')], [true, ['fresh:toggle', 'chop:toggle', 'market:buy', 'dozen:buy', 'mystery:toggle'], ['$3.00', '$100.00', '$100.00', '$300.00', '$300.00']]);
    await tiklaSec('[data-ui="buy-item"][data-id="market"] [data-ui="buy-item-action"]');
    t('confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$100.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('bought bonus: one play in mode "market" at the base bet, played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart')], [['market:' + S], ['market'], true]);
    t('bought bonus: balance = 1000 - 100 + payout', d.balance, 900 * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  async ante() {
    yeni({ force: { fresh: E.katmanlar('fresh')[0].taban + 3, base: ID.kayip } }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="fresh"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150);
    t('Fresh Cuts switched on: it stays on and nothing is played yet', [(await durum()).feature, istek('/wallet/play').length], ['fresh', 0]);
    await p.eval(`${K}.ui.closeAll()`); await spin(); await spin();
    t('every spin is played in mode "fresh" without asking again', istek('/wallet/play').map(l => l.mode), ['fresh', 'fresh']);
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
    t('replay: the recorded round is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, await p.eval('SahneOyun.tahta.tahta()')], [[b.payoutMultiplier], 0, 0, sonTahta(b)]);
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
    t('social: the game\'s mode names are used (Fresh Cuts first)', ad[0], E.MODES.fresh.label);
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
    // the replay window in social mode (an ante round)
    yeni({ currency: 'XGC' }); await ac({ replay: 'true', social: 'true', game: AYAR.slug, version: '1', mode: 'fresh', event: 1, amount: S, currency: 'XGC', sessionID: null });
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
    yeni({ force: { dozen: ID.maks }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="dozen"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.bonusEnd.capped, o.son.final.win, d.balance], [true, true, E.WINCAP, 100000 * S - 300 * S + E.WINCAP * S / 100]);
    hataYok();
  },

  // money display (ui-core 0.2.6): balance and bet in the currency's own decimals, cut; wins exact; BTC with 6 decimals
  async para() {
    const kb = kitap('base', ID.kazanc), MONEY = require(path.join(GAME, 'rgs', 'money.js'));
    yeni({ force: { base: ID.kazanc }, currency: 'BTC', balance: 12345678, minBet: 0.001 * S, stepBet: 0.001 * S, defaultBetLevel: 0.001 * S, betLevels: [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1].map(v => Math.round(v * S)) }); await ac({ currency: 'BTC' });
    const bal0 = await metin('bar-balance-value'), bet0 = await metin('bar-bet-value');
    await spin();
    const d = await durum(), win = await metin('bar-win-value'), bal = await metin('bar-balance-value');
    const bek = MONEY.format(MONEY.payout(0.001 * S, kb.payoutMultiplier), 'BTC', { win: true });
    ok('BTC: balance and bet with 6 decimals (' + bal0 + ' / ' + bet0 + '), after a spin the balance is the RGS balance cut to 6 decimals, the win exact (' + win + ')',
      /^12\.345678 ?BTC$/.test(bal0) && /^0\.001000 ?BTC$/.test(bet0) && win === bek && bal === MONEY.format(d.balance, 'BTC'), { bal0, bet0, win, bek, bal, rgs: d.balance });
    hataYok();
  },

  async boyut() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    for (const [w, h] of [[390, 844], [400, 225], [1920, 1080], [1280, 720]]) {
      // a size that did not take fails here (it used to be measured at the previous size and pass: BG6, 26 Nov)
      // the headless browser sometimes drops a size command (lesson: send it again until innerWidth/innerHeight answer, at most 3
      // times); the check below still requires the size to be the real one
      let tuttu = false;
      for (let i = 0; i < 3 && !tuttu; i++) tuttu = (await p.size(w, h, false)) !== false && await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000);
      await sleep(350);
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
    await spin(); mock.ayar({ force: { base: ID.kazanc } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(500);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), u = await p.eval('Sahne.Kukla.uyanikSayisi()');
    // ambient emitters (snow by the door, motes) keep some particles alive: the bound is that, not 0; awake = 30 symbols + the ogre (+ labels)
    ok('after six rounds: only the ambient particles are alive (no round particle left), awake actors bounded (30 symbols + the ogre)', e.parcacik <= 40 && u <= 34, { parcacik: e.parcacik, etkin: e.etkin, uyanik: u });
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
