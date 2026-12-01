#!/usr/bin/env node
/* Behaviour checks of the game on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8682] [--yavas]
   Groups: kurulum ses acilis tur kemik bonus gizli mystery bite skip slam turbo otomatik alim ante replay social buyuk maks boyut dikey maskot arka hata temizlik bet kart
   (Underdog: ways family, BONE B<n> tokens, tags; ids found with the engine's strata, never by spinning)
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
// kits/tools/cdp.js keeps headless Edge awake with a clipped 1-px screenshot every 250 ms; a capture in flight while the
// viewport override is set restores the OLD size when it ends (seen: 720x1280 held ~150 ms, then 1280x720 again).
// So: set, wait past a capture, and accept the size only when it stays for 4 reads; else set again (1 px aside first).
async function boyutla(w, h) {
  for (let i = 0; i < 8; i++) {
    if (i) await p.size(w + 1, h, false); await p.size(w, h, false); await sleep(700);
    let dur = 0; for (let j = 0; j < 4; j++) { if (await p.eval(`innerWidth === ${w} && innerHeight === ${h}`)) dur++; await sleep(150); }
    if (dur === 4) return true;
  }
  return false;
}
const J = async expr => JSON.parse(await p.eval(`JSON.stringify(${expr})`));
const durum = () => J(`${K}.durum()`);
const oyun = () => J('window.__oyun');
const sahne = () => J('Sahne.test.durum()');
const bosta = ms => p.eval(`${K}.test.bosta(${ms || 60000}).then(() => true, e => String(e))`);
const olaylar = async ad => (await J(`${K}.test.olaylar`)).filter(o => !ad || o[0] === ad);
const OKU = `(e => (e.classList.contains('is-painted') ? e.getAttribute('aria-label') : (e.textContent.trim() || [...e.querySelectorAll('img[alt]')].map(i => i.alt).join(' '))))`;
// Game Info as the player sees it, section by section (group social: the social mode against the normal mode)
const BILGI = `({ bolum: [...document.querySelectorAll('[data-ui="rules-section"]')].map(s => ({ sec: s.dataset.sec,
  p: s.querySelectorAll('[data-ui="rules-p"]').length, ozellik: s.querySelectorAll('[data-ui="rules-feature"]').length,
  kalem: s.querySelectorAll('[data-ui="rules-pay-item"]').length, satir: s.querySelectorAll('[data-ui="rules-pay-row"]').length,
  resim: [...s.querySelectorAll('[data-ui="rules-pay-img"] img, [data-ui="rules-feature-img"] img')].map(i => (i.getAttribute('src') || '').split('/').pop()),
  tutar: [...s.querySelectorAll('[data-ui="rules-pay-amt"]')].map(e => e.textContent.replace(/[^0-9.]/g, '')) })) })`;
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
// every significant decimal the RGS gives, at least the currency's 2, trailing zeros dropped (chief's rule 26 Nov, balance included)
// ui-core 0.2.6 (Engine Support 30 Nov): balance and bet in 2 decimals, cut toward zero (wins stay in full: tam)
const kes = atomik => '$' + (Math.floor(atomik / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tam = atomik => { const [w, f = ''] = (atomik / S).toFixed(6).replace(/0+$/, '').replace(/\.$/, '').split('.'); return '$' + (+w).toLocaleString('en-US') + '.' + f.padEnd(2, '0'); };
// ids with a wanted shape (deterministic engine; never a random spin loop)
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const ev = (b, t) => b.events.filter(e => e.type === t);
const sSay = b => { const r = b.events.find(e => e.type === 'reveal'); return r ? r.board.flat().filter(x => x === 'S').length : -1; };   // BONUS on the opening spin
const fsOf = (b, k) => b.events.some(e => e.type === 'fsTrigger' && (!k || e.kind === k));
const ID = {
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0),
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5),                    // bet 0.10 pays a sub-cent amount
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000, 200000),               // 20x without a bonus
  buyukKurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000 && b.payoutMultiplier % 10 === 5, 200000),   // a big win paying sub-cent at bet 0.10
  bonus: kimlikBul('base', b => fsOf(b, 'dinner') && b.payoutMultiplier < 2000 && !b.events.some(e => e.type === 'addSpins')),
  bonusBuyuk: kimlikBul('base', b => fsOf(b) && b.payoutMultiplier >= 5000 && b.payoutMultiplier < E.WINCAP),
  uzun: kimlikBul('base', b => b.events.some(e => e.type === 'addSpins' && e.add > 0)),
  maks: kimlikBul('frenzy', b => b.payoutMultiplier === E.WINCAP, 40000),
  kemik: kimlikBul('base', b => sade(b) && ev(b, 'bones').length === 1 && ev(b, 'bones')[0].grabs.length === 2 && ev(b, 'win').length === 1 && ev(b, 'win')[0].parts.some(x => x.mult > 1)),   // two bones, then a multiplied win
  yollar: kimlikBul('base', b => sade(b) && ev(b, 'bones').length === 0 && ev(b, 'win').length === 1 && ev(b, 'win')[0].wins.length >= 2 && ev(b, 'win')[0].wins.length <= 4),   // 2-4 ways at once
  bosaKunye: kimlikBul('base', b => sade(b) && ev(b, 'bones').length === 1 && !ev(b, 'win').length),                                        // a filled tag wasted
  leash: kimlikBul('base', b => fsOf(b, 'leash') && b.payoutMultiplier < E.WINCAP),
  // v0.3.0: an empty outcome may show 0-2 BONUS; this one shows 2 before the last reel, so at least one reel runs in anticipation
  myBos: kimlikBul('mystery', b => b.events[0].kind === 'none' && sSay(b) === 2 && b.events.find(e => e.type === 'reveal').board.findIndex((col, c) => c > 0 && b.events.find(e => e.type === 'reveal').board.slice(0, c + 1).flat().filter(x => x === 'S').length === 2) <= 3),
  myDinner: kimlikBul('mystery', b => b.events[0].kind === 'dinner' && b.payoutMultiplier < 20000),
  myLeash: kimlikBul('mystery', b => b.events[0].kind === 'leash' && b.payoutMultiplier < E.WINCAP),
  bite: kimlikBul('bite', b => b.payoutMultiplier < 2000),
  pati: kimlikBul('frenzy', b => b.payoutMultiplier < 5000 && ev(b, 'bones').some(x => x.grabs.some(g => g.c === 0 || g.c === 4))),
};
// what the board shows after a spin: the reveal's board with every grabbed bone's cell turned WILD
function gorunenTahta(b, n) {
  const out = []; let cur = null;
  for (const e of b.events) { if (e.type === 'reveal') { cur = e.board.map(c => c.slice()); out.push(cur); } else if (e.type === 'bones' && cur) for (const g of e.grabs) cur[g.c][g.r] = 'W'; }
  return n === undefined ? out[out.length - 1] : out[n];
}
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

const GRUPLAR = {
  // ---- no browser: files, copies, rules ----
  async kurulum() {
    t('engine.js and game/engine.js are the same file', sha(path.join(ROOT, 'engine.js')), sha(path.join(GAME, 'engine.js')));
    const surum = JSON.parse(fs.readFileSync(path.join(GAME, 'ui', 'SURUM.json'), 'utf8')), src = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8');
    t('one brand everywhere: tools/ayar.json, game/ui/SURUM.json, Oyun.MARKA', [surum.marka, (src.match(/const MARKA = '([a-z]+)'/) || [])[1]], [AYAR.marka, AYAR.marka]);
    // v0.6.0 (Engine Support 1 Dec: the title "Underdog" is already live on Stake): one title everywhere the player reads it
    const ht = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8'), pj = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    t('one title and version: tools/ayar.json, Oyun.AD / SURUM, <title>, package.json', [(src.match(/AD = '([^']+)'/) || [])[1], (src.match(/SURUM = '([^']+)'/) || [])[1], (ht.match(/<title>([^<]*)<\/title>/) || [])[1], pj.version],
      [AYAR.ad, AYAR.surum, AYAR.ad, AYAR.surum]);
    t('the old title "Underdog" is in no player text of the game object (oyun.js strings)', (src.match(/'[^'\n]*\b(Under ?dog|UNDER ?DOG)\b[^'\n]*'/g) || []), []);
    const skin = { aw: 'asteraworks-ui', buns: 'bunsgame-ui' }[surum.marka];
    // v0.6.0 (1 Dec): another session is changing kits/ui-core in the working tree (AsteraBurst, no KIT-*-HAZIR flag yet). The
    // released kit is the committed one, so a kit file counts when the working tree OR the last commit (git HEAD) has it.
    // karar: ajan (an unreleased kit is never installed into a game under review)
    // (git keeps LF, the installed copy may have CRLF: the committed text is compared with line ends ignored)
    const lf = b => crypto.createHash('sha256').update(b.toString('latin1').replace(/\r\n/g, '\n')).digest('hex');
    const gitLf = abs => { const r = spawnSync('git', ['-C', path.dirname(KITS), 'show', 'HEAD:' + path.relative(path.dirname(KITS), abs).split(path.sep).join('/')], { encoding: 'buffer', maxBuffer: 64 << 20 }); return r.status === 0 ? lf(r.stdout) : null; };
    const kitte = (abs, h, kopya) => fs.existsSync(abs) && (sha(abs) === h || (fs.existsSync(kopya) && gitLf(abs) === lf(fs.readFileSync(kopya))));
    const eski = Object.entries(surum.dosyalar).filter(([rel, h]) => { const kaynak = rel.startsWith('gorunum/') ? path.join(KITS, skin, 'v3', rel.slice(8)) : rel.startsWith('ses/') ? path.join(KITS, skin, 'ses', rel.slice(4)) : path.join(KITS, 'ui-core', rel); return !kitte(kaynak, h, path.join(GAME, 'ui', rel)) || !fs.existsSync(path.join(GAME, 'ui', rel)) || sha(path.join(GAME, 'ui', rel)) !== h; }).map(x => x[0]);
    ok('game/ui is a byte copy of the released kit (working tree or git HEAD; else: node tools/kit-kur.js)', eski.length === 0, eski.slice(0, 6));
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    const a = JSON.stringify(E.playRound('base', ID.bonus)), b = JSON.stringify(E.playRound('base', ID.bonus));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = E.playRound(m, i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    ok('test ids found by the engine', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => Math.floor(id / E.STRATUM) < E.strata(m).length)));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const defs = fs.readdirSync(path.join(GAME, 'anim', 'semboller')).filter(f => f.endsWith('.json')).map(f => path.join(GAME, 'anim', 'semboller', f));
    const kd = spawnSync(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-denetim.js')].concat(defs, [path.join(GAME, 'anim', 'maskot.json')]), { encoding: 'utf8' });
    ok('clip audit: no violation in the symbol and mascot clips (kits/sahne/kanit/klip-denetim.js)', kd.status === 0, (kd.stdout || '').split('\n').filter(l => /VIOLATIONS|^\s+- .*(win|land):/.test(l)).slice(0, 4).join(' | ') || 'PASS');
    t('every engine symbol has a definition (bones: the four BONE tiers)', E.REG.concat(['W', 'S', 'BONE1', 'BONE2', 'BONE3', 'BONE4']).filter(s => !defs.some(f => path.basename(f) === s + '.json')), []);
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
    await sleep(400);
    const yasam = await p.eval('(() => { let n = 0; for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) { const a = SahneOyun.tahta.aktor(c, r); if (a && a.klip === "idle") n++; } return [n, Sahne.Kukla.uyanikSayisi(), SahneOyun.maskot.durum]; })()');
    ok('idle life: every symbol loops its idle clip, the mascot is in its idle state', yasam[0] === 20 && yasam[1] >= 20 && yasam[2] === 'idle', yasam);
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.reel_stop, Object.keys(ev).length]; })()');
    ok('sound: one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function' && ses[1] && ses[2], ses);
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
    t('the board shows the book\'s board (grabbed bones turned WILD)', await p.eval('SahneOyun.tahta.tahta()'), gorunenTahta(b));
    hataYok();
    // sub-cent payout in full: bet 0.10, a multiplier ending in 5 hundredths
    const kb = kitap('base', ID.kurus);
    yeni({ force: { base: ID.kurus }, defaultBetLevel: 0.1 * S }); await ac(); await spin();
    const beklenen = '$' + (kb.payoutMultiplier / 1000).toFixed(3);
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    // v0.3.0: the stone win plaque in the middle of the board is gone (owner 28 Nov); the amount is the bar's WIN only
    const kaynak = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8');
    t('no stone win plaque: plaque_bar is neither loaded nor drawn, the gauge lives off the board (not in the gate block)', [/plaque_bar/.test(kaynak), await p.eval('SahneOyun.komp.children.some(c => c.children && c.children.some(x => x.texture && /plaque_bar/.test(x.texture.label || "")))')], [false, false]);
    // the balance after that round has a sub-cent part too: shown IN FULL like every amount (chief 26 Nov, Glowfin lesson;
    // kit money.js 26 Nov). The expected value comes from the RGS integer, not from the page.
    // ui-core 0.2.6 (Engine Support 30 Nov 2026) replaces that rule: balance and bet in 2 decimals, cut toward zero
    const bd = (await durum()).balance;
    t('sub-cent balance shown in 2 decimals, cut (' + kes(bd) + ', RGS ' + bd / S + ')', [bd, await metin('bar-balance-value'), await metin('bar-bet-value'), bd % 10000 !== 0], [1000 * S - 0.1 * S + kb.payoutMultiplier * S / 1000, kes(bd), '$0.10', true]);
    hataYok();
  },

  async bonus() {
    const b = kitap('base', ID.bonus), fs_ = b.events.filter(e => e.type === 'fsSpin').length, son = b.events.find(e => e.type === 'fsEnd');
    yeni({ force: { base: ID.bonus } }); await ac();
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('bonus trigger: the shell\'s bonus card opens and waits for the player', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 20000), await durum().then(d => d.bekleyen));
    t('bonus card: name and spins from the game', [await metin('bonusintro-name'), await metin('bonusintro-spins-value')], ['Dinner Bell', String(b.events.find(e => e.type === 'fsTrigger').spins)]);
    const once = await sahne();
    await p.eval('window.__tut = false');
    ok('bonus runs in the bonus look (stage flag set after the transition): Dinner Bell plate, title instead of the logo', await kadar("SahneOyun.durum.bonus === 'dinner' && Sahne.test.durum().oyun.bg === 'bg-dinner' && Sahne.test.durum().oyun.hud === true", 15000));
    ok('bar is in bonus mode during the free spins', await kadar(`document.querySelector('[data-ui="root"]').classList.contains('is-bonus')`, 5000));
    await bosta();
    const o = await oyun(), d = await durum(), s = await sahne();
    t('hooks: bonusStart, one fsSpin per free spin, bonusEnd, final', [o.kanca.filter(k => k === 'bonusStart').length, o.kanca.filter(k => k === 'fsSpin').length, o.kanca.filter(k => k === 'bonusEnd').length, o.kanca[o.kanca.length - 1]], [1, fs_, 1, 'final']);
    t('bonus total card got the bonus win; the round total is the book\'s', [o.son.bonusEnd.win, o.son.bonusEnd.skipped, o.son.final.win], [son.win, false, b.payoutMultiplier]);
    t('two transitions (in and out); the stage is back in the base look', [s.oyun.sayac.gecis - once.oyun.sayac.gecis, s.oyun.bonus, d.bonus, s.oyun.bg, s.oyun.logo], [2, null, null, 'bg-main', true]);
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
      await p.eval(`(() => { const s = document.createElement('style'); s.id = '__kartYok'; s.textContent = ${JSON.stringify(KART_GIZLE)}; document.head.appendChild(s); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); })()`);
      await p.shot(fb);
      await p.eval(`document.getElementById('__kartYok').remove(); document.getElementById('__fxYok').remove(); Sahne.app.render = window.__ciz; 1`);
      await p.eval(KART_OLC);
      return JSON.parse(await p.eval(`window.__kartOlc(${JSON.stringify(fs.readFileSync(fa).toString('base64'))}, ${JSON.stringify(fs.readFileSync(fb).toString('base64'))}, '${kart}').then(r => JSON.stringify(r))`));
    };
    const dene = async (w, h, kart, r) => {
      if (!r) return ok(`${w}x${h} ${kart}: the card opened`, false);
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
    const b = kitap('dinner', 7);
    yeni({ force: { dinner: b.id } }); await ac();
    await tikla('bar-buy');
    t('feature menu: the game\'s cards with prices = bet x cost', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')], [true, ['ante:toggle', 'bite:toggle', 'dinner:buy', 'frenzy:buy', 'mystery:toggle'], ['$3.00', '$100.00', '$100.00', '$300.00', '$300.00']]);
    ok('the hidden bonus (Off the Leash) is never a card', !(await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id)`)).includes('leash'));
    await tiklaSec('[data-ui="buy-item"][data-id="dinner"] [data-ui="buy-item-action"]');
    t('confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$100.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('bought bonus: one play in mode "bonus" at the base bet, played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart')], [['dinner:' + S], ['dinner'], true]);
    t('bought bonus: balance = 1000 - 100 + payout', d.balance, 900 * S + b.payoutMultiplier * S / 100);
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
    t('replay: the recorded round is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, await p.eval('SahneOyun.tahta.tahta()')], [[b.payoutMultiplier], 0, 0, gorunenTahta(b)]);
    hataYok();
    // the sub-cent round replayed at bet 0.10: the card's total and the bar after it in full
    const kb = kitap('base', ID.kurus), kw = tam(kb.payoutMultiplier * S / 1000);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.kurus, amount: 0.1 * S, currency: 'USD', sessionID: null });
    const satir = () => J(`(document.querySelector('[data-ui="replay-row"][data-row="win"] [data-ui="replay-row-value"]') || {}).textContent || null`);
    t('replay at bet 0.10: the card shows the sub-cent total in full before anything plays (' + kw + ')', [await acik('replay'), await satir()], [true, kw]);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000);
    t('replay at bet 0.10: after the round the bar WIN and the card total are in full', [await metin('bar-win-value'), await satir()], [kw, kw]);
    hataYok();
  },

  // social mode (stake.us, Engine Support issue 30 Nov): every text the player can meet uses the approved words
  // (tools/sosyal-tara.js): the game's own texts, then every DOM text + aria/alt/title in each screen, a bonus round's
  // cards and the replay window; XGC shows GC, never "$". Hits are written to qa/checks/sosyal-tarama.json.
  async social() {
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
    t('social: the game\'s social mode names are used (Dog Whistle)', ad[0], 'Dog Whistle');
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
    yeni({ currency: 'XGC' }); await ac({ replay: 'true', social: 'true', game: AYAR.slug, version: '1', mode: 'ante', event: 1, amount: S, currency: 'XGC', sessionID: null });
    await al('replay');
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000); await al('replay-end');
    // control: the same scan in the normal (USD) mode does find the ordinary words (bet, buy, pays...) on the bar, menu and rules
    yeni(); await ac(); await p.eval(`${K}.eylem('buy')`); await sleep(200); const kont = await J(ST.TOPLA); await p.eval(`${K}.ui.closeAll(); ${K}.eylem('rules')`); await sleep(300); const kont2 = kont.concat(await J(ST.TOPLA)), kontHit = ST.tara(kont2.filter(r => r[2]));
    ok('social scan control: in the normal mode the same scan finds restricted words (' + kontHit.length + ', e.g. ' + [...new Set(kontHit.map(h => h[1]))].slice(0, 5).join(', ') + ')', kontHit.length > 0);
    await p.eval(`${K}.ui.closeAll()`);
    // v0.6.0 (Engine Support 1 Dec: "The win table is missing in Social Mode"): Game Info in social mode (XGC) against the
    // normal mode (USD), same bet: the same sections in the same order, and in every section the same number of text
    // blocks, features, Symbol Wins items, pictures (same files), rows and amounts (digits; the currency differs).
    const bilgi = async q => { yeni(q.social ? { currency: 'XGC' } : null); await ac(q); await p.eval(`${K}.eylem('rules')`); await kadar(`${K}.ui.isOpen('rules')`, 3000); await sleep(150);
      const r = await J(BILGI); r.bet = (await metin('bar-bet-value') || '').replace(/[^0-9.]/g, ''); await p.eval(`${K}.ui.closeAll()`); return r; };
    const nb = await bilgi({}), sb = await bilgi({ social: 'true', currency: 'XGC' });
    const iz = b => b.bolum.map(s => s.sec), pay = b => b.bolum.find(s => s.sec === 'pay') || {};
    t('social Game Info: the same sections in the same order as the normal mode (' + iz(nb).join(' ') + ')', iz(sb), iz(nb));
    t('social Game Info: the same bet as the normal mode (amounts comparable)', sb.bet, nb.bet);
    ok('social Symbol Wins: as many symbols as the normal mode (' + (pay(nb).kalem || 0) + ', 9 expected: 4 high + 5 low)', pay(nb).kalem === 9 && pay(sb).kalem === pay(nb).kalem, [pay(nb).kalem, pay(sb).kalem]);
    t('social Symbol Wins: the same pictures (' + (pay(nb).resim || []).length + ')', pay(sb).resim, pay(nb).resim);
    ok('social Symbol Wins: the same rows (' + (pay(nb).satir || 0) + ' = 9 x 3) and amounts', pay(nb).satir === 27 && eq(pay(sb).tutar, pay(nb).tutar) && pay(sb).satir === pay(nb).satir, { normal: (pay(nb).tutar || []).slice(0, 6), social: (pay(sb).tutar || []).slice(0, 6) });
    t('social Game Info: every section has the same counts (text blocks, features, items, rows, pictures)', sb.bolum.map(s => [s.sec, s.p, s.ozellik, s.kalem, s.satir, s.resim.length]), nb.bolum.map(s => [s.sec, s.p, s.ozellik, s.kalem, s.satir, s.resim.length]));    const vis = ST.tara(rows.filter(r => r[2])), gizli = ST.tara(rows.filter(r => !r[2]));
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
    // a big win paying sub-cent at bet 0.10: the card ends on the full amount, the balance after it is in full too
    const bk = kitap('base', ID.buyukKurus), bw = tam(bk.payoutMultiplier * S / 1000);
    yeni({ force: { base: ID.buyukKurus }, defaultBetLevel: 0.1 * S }); await ac({ hizli: 0 });
    // kit ui-core 0.2.4 (owner 28 Nov): while an amount counts, the values in between have the currency's 2 decimals; only
    // the last value is the full sub-cent amount. Sampled every 15 ms on the card and on the bar.
    await p.eval(`window.__say = { kart: [], bar: [] }; clearInterval(window.__sayIz); window.__sayIz = setInterval(() => { for (const [k, n] of [['kart', 'bigwin-amount'], ['bar', 'bar-win-value']]) { const e = document.querySelector('[data-ui="' + n + '"]'); if (!e) continue; const v = ${OKU}(e).replace(/\\s+/g, ''), a = window.__say[k]; if (v && a[a.length - 1] !== v) a.push(v); } }, 15)`);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    await kadar(`${K}.ui.isOpen('bigwin')`, 20000);
    ok('big-win card at bet 0.10 ends on the sub-cent amount in full (' + bw + ')', await kadar(`(e => !!e && ${OKU}(e).replace(/\\s+/g, '') === ${JSON.stringify(bw)})(document.querySelector('[data-ui="bigwin-amount"]'))`, 25000), await metin('bigwin-amount'));
    await sleep(200);
    const say = await J('window.__say'); await p.eval('clearInterval(window.__sayIz)');
    const ara = say.kart.filter(v => v !== bw && v !== '$0.00'), iki = v => /^\$[\d,]+\.\d{2}$/.test(v);
    ok('counting on the big-win card: ' + ara.length + ' values in between, every one with 2 decimals; the last is the full ' + bw, ara.length >= 3 && ara.every(iki) && say.kart[say.kart.length - 1] === bw, { ara: ara.slice(0, 8), kotu: ara.filter(v => !iki(v)).slice(0, 5), son: say.kart[say.kart.length - 1] });
    const araBar = say.bar.filter(v => v !== bw && v !== '$0.00' && v !== '-' && v !== '');
    ok('counting on the bar WIN: ' + araBar.length + ' values in between, every one with 2 decimals; it ends on ' + bw, araBar.every(iki) && say.bar.includes(bw), { ara: araBar.slice(0, 8), kotu: araBar.filter(v => !iki(v)).slice(0, 5), hepsi: say.bar.slice(-4) });
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const bd = (await durum()).balance;
    t('after it: bar WIN in full (' + bw + '), BALANCE in 2 decimals, cut (' + kes(bd) + ')', [bd, await metin('bar-win-value'), await metin('bar-balance-value')], [1000 * S - 0.1 * S + bk.payoutMultiplier * S / 1000, bw, kes(bd)]);
    hataYok();
  },

  async maks() {
    yeni({ force: { frenzy: ID.maks }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="frenzy"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.bonusEnd.capped, o.son.final.win, d.balance], [true, true, E.WINCAP, 100000 * S - 300 * S + E.WINCAP * S / 100]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { base: ID.kazanc } }); await ac();
    for (const [w, h] of [[390, 844], [400, 225], [1920, 1080], [1280, 720]]) {
      await boyutla(w, h); await sleep(200);
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free, y = await J('Sahne.yerlesim');
      const ic = r => r.x >= f.x - 1 && r.y >= f.y - 1 && r.x + r.w <= f.x + f.w + 1 && r.y + r.h <= f.y + f.h + 1;
      ok(w + 'x' + h + ': the composition (gate block + logo) follows the free area; nothing scrolls', ic(k) && ic(k.logo) && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { layout: y.layout, hucre: Math.round(k.hucre), kutu: [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round), logo: [k.logo.x, k.logo.y, k.logo.w, k.logo.h].map(Math.round) });
      // v0.2.0 (qa/BAR-TANI.md): the frame's sill ends above the bar, never behind it; at 16:9 board + frame >= 74 % of the height
      const barUst = await J(`Math.min(...[...document.querySelectorAll('[data-ui^="bar-"]')].map(e => e.getBoundingClientRect()).filter(b => b.width > 0 && b.height > 0).map(b => b.top))`);
      const alt = k.cerceve.y + k.cerceve.h;
      ok(w + 'x' + h + ': the frame ends above the bar (gap >= 0 px)', alt <= barUst + 0.5, { cerceveAlt: Math.round(alt), barUst: Math.round(barUst) });
      if (w * 9 === h * 16 && w >= 1280) ok(w + 'x' + h + ': board + frame >= 74 % of the screen height', k.cerceve.h >= 0.74 * h, { cerceve: Math.round(k.cerceve.h), pay: +(k.cerceve.h / h * 100).toFixed(1) });
    }
    await spin();
    ok('a spin still plays after the resizes', (await oyun()).rounds.length === 1);
    hataYok();
  },

  // ---- sound names (no browser): every name the game can ask for exists in a pack; frequent events have >= 3 takes ----
  async ses() {
    const pack = d => JSON.parse(fs.readFileSync(path.join(d, 'manifest.json'), 'utf8')), oyunP = pack(path.join(GAME, 'assets', 'ses')), uiP = pack(path.join(GAME, 'ui', 'ses'));
    const var_ = n => n.startsWith('music:') ? !!(oyunP.music && oyunP.music[n.slice(6)]) : !!(oyunP.events[n] || uiP.events[n]);
    const defs = [path.join(GAME, 'anim', 'maskot.json')].concat(fs.readdirSync(path.join(GAME, 'anim', 'semboller')).map(f => path.join(GAME, 'anim', 'semboller', f)));
    const klip = new Set(); for (const f of defs) { const d = JSON.parse(fs.readFileSync(f, 'utf8')); for (const c of Object.values(d.clips || {})) for (const e of c.events || []) if (e[1] === 'sfx') klip.add(e[2]); }
    t('every sfx name in the symbol and dog clips is in the game\'s pack', [...klip].filter(n => !var_(n)), []);
    const src = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8'), m = src.match(/const SESLER = \[([^\]]+)\]/), stage = m ? m[1].match(/'([^']+)'/g).map(x => x.slice(1, -1)) : [];
    t('every sound the stage itself calls is in a pack (SahneOyun.SESLER, ' + stage.length + ' names)', stage.length > 30 ? stage.filter(n => !var_(n)) : ['SESLER not found'], []);
    // every engine event has its sound (math/EVENTS.md) and the board core's hooks are known
    const OLAY_SES = { mystery: ['mystery_open', 'mystery_none', 'mystery_dinner', 'mystery_frenzy', 'mystery_leash'], reveal: ['spin_start', 'reel_spin', 'reel_stop'], bones: ['bone_grab_snarl', 'bone_grab_chomp', 'bone_grab_snooze', 'dog_gulp', 'tag_up_1', 'wild_stamp'],
      win: ['win_small', 'win_mid', 'win_big', 'tag_fly', 'mult_stamp', 'count_tick', 'count_end'], trigger: ['bonus_trigger'], fsTrigger: ['gate_open', 'bonus_dinner', 'bonus_frenzy', 'bonus_leash', 'bonus_bite'], fsSpin: ['spin_start'],
      addSpins: ['add_spins'], wincap: ['bigwin_max'], fsEnd: ['bonus_total', 'bonus_out'], finalWin: ['bigwin_big', 'bigwin_mega', 'bigwin_epic'] };
    const motorOlay = new Set(); for (const md of Object.keys(E.MODES)) for (const id of [1, 2, 3, 10000001, 20000001, 30000001]) { try { for (const e of E.playRound(md, id).events) motorOlay.add(e.type); } catch (x) {} }
    t('every engine event type has a handler-sound list and every listed sound exists', [[...motorOlay].filter(t2 => !OLAY_SES[t2]), Object.values(OLAY_SES).flat().filter(n => !var_(n))], [[], []]);
    t('board core hooks (spin_start, reel_stop, anticipation, anticipation_end) exist', ['spin_start', 'reel_stop', 'anticipation', 'anticipation_end'].filter(n => !var_(n)), []);
    const kabuk = fs.readFileSync(path.join(GAME, 'ui', 'kabuk.js'), 'utf8'), ad = kabuk.match(/ADLAR: \{([^}]+)\}/)[1], uiAd = [...ad.matchAll(/'(ui_[a-z_]+)'/g)].map(x => x[1]), oyunJs = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8');
    const ezilen = new Set([...oyunJs.matchAll(/(sayim|sayimBitti|kademe|maks|bonusKart|toplamKart|mystery|uyari): '/g)].map(x => x[1]));
    const kalan = [...ad.matchAll(/(\w+): '(ui_[a-z_]+)'/g)].filter(x => !ezilen.has(x[1])).map(x => x[2]);
    t('every interface sound the shell plays (not taken over by the game) is in the AW pack', kalan.filter(n => !var_(n)), []);
    const sik = Object.entries(oyunP.events).filter(([n, e]) => (e.p || 9) <= 2 && !e.alias && !e.loop && (e.files || []).length < 3).map(([n, e]) => n + ':' + e.files.length);
    t('frequent events (p 1-2, no loop, no alias) have at least 3 takes', sik, []);
    // "never the same take twice in a row": the engine's own pickTake (cut out of game/ses/ses.js, not a re-write) is run
    // 400 times per event with that event's real take count; a repeat is a failure
    {
      const sjs = fs.readFileSync(path.join(GAME, 'ses', 'ses.js'), 'utf8'), i0 = sjs.indexOf('function pickTake(');
      let j = sjs.indexOf('{', i0), d = 0; for (; j < sjs.length; j++) { if (sjs[j] === '{') d++; else if (sjs[j] === '}' && --d === 0) break; }
      const pickTake = i0 >= 0 ? new Function(sjs.slice(i0, j + 1) + '; return pickTake;')() : null, tekrar = [];
      let denenen = 0;
      for (const [n, e] of Object.entries(oyunP.events)) {
        const nf = (e.files || []).length; if (e.alias || nf < 2) continue; denenen++;
        const ev = { n: nf, st: new Array(nf).fill(4), bag: [], last: -1 };
        for (let k = 0; k < 400; k++) { const x = pickTake(ev, 0); if (x === ev.last) { tekrar.push(n); break; } ev.last = x; }
      }
      t('no take plays twice in a row (the engine\'s pickTake, 400 calls on each of ' + denenen + ' multi-take events)', pickTake ? tekrar : ['pickTake not found'], []);
    }
    t('music: base and bonus loops in the pack, the hidden bonus maps to one', [!!oyunP.music.base, !!oyunP.music.bonus, !!oyunP.music.hidden], [true, true, true]);
    const ses_ = JSON.parse(fs.readFileSync(path.join(GAME, 'assets', 'ses', 'denetim', 'ses-denetim.json'), 'utf8'));
    ok('sound audit of the game pack has no red (game/assets/ses/denetim)', !/kirmizi|red/i.test(String(ses_.verdict || '')) , ses_.verdict);
  },

  // ---- a bone spin: heads grab in order, tags show the book's numbers, grabbed cells become WILD, the strip shows the multiplier
  async kemik() {
    const b = kitap('base', ID.kemik), bo = ev(b, 'bones')[0], w = ev(b, 'win')[0];
    yeni({ force: { base: ID.kemik } }); await ac();
    p.eval(`${K}.spin()`);
    // v0.3.0: the "base × multiplier" gauge (no plaque) shows only for a multiplied part, never over the board
    const carpili = w.parts.filter(x => x.mult > 1), sonP = carpili[carpili.length - 1];
    let g = null;
    if (sonP) { await kadar('(Sahne.test.durum().oyun.sayac.gosterge || 0) >= ' + carpili.length, 20000); await sleep(60); g = (await sahne()).oyun; }
    await bosta();
    const s = (await sahne()).oyun;
    t('bones: one grab per bone, the dog bites, each bone flies to its head', [s.sayac.kapma, s.sayac.ucus >= bo.grabs.length, s.sayac.fx.kunye >= bo.grabs.length], [bo.grabs.length, true, true]);
    t('tags show the book\'s tags (×N in the kit\'s painted digits)', s.kunyeMetin, bo.tags.map(v => (v > 0 ? '×' + v : '')));
    t('grabbed cells are WILD on the board', await p.eval('SahneOyun.tahta.tahta()'), gorunenTahta(b));
    ok('the multiplier was stamped (×' + w.parts.map(x => x.mult).join(', ×') + ') and the amount reached the bar (count_end)', s.sayac.damga >= bo.grabs.length + (sonP ? 1 : 0) && (!sonP || s.sayac.ses.mult_stamp >= 1) && s.sayac.ses.count_end >= 1, s.sayac);
    if (sonP) {
      const G = g.gosterge, kes = (a, c) => Math.max(0, Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x)) * Math.max(0, Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y));
      t('the gauge reads "base ×multiplier" of the book (' + g.serit + ')', g.serit, para(sonP.base * S / 100, true) + ' ×' + sonP.mult);
      t('the gauge is visible, inside the window and does not cover the board (overlap px²)', [G.gorunur, G.kutu.x >= 0 && G.kutu.y >= 0 && G.kutu.x + G.kutu.w <= 1280 && G.kutu.y + G.kutu.h <= 720, Math.round(kes(G.kutu, G.tahta))], [true, true, 0]);
    }
    t('the dog barked the win (2 or 3 heads)', s.sayac.ses.bark_snarl >= 1 && s.sayac.ses.bark_chomp >= 1, true);
    // a wasted tag: no win, the dog grumbles; the next base spin empties the tags
    mock.ayar({ force: { base: ID.bosaKunye } }); await spin(); await kadar('(Sahne.test.durum().oyun.sayac.ses.tag_lost || 0) >= 1', 3000);
    const s2 = (await sahne()).oyun;
    t('a filled tag with no win: tag_lost (miss reaction)', s2.sayac.ses.tag_lost >= 1, true);
    mock.ayar({ force: { base: ID.kayip } }); await spin();
    t('the next base spin empties the tags', (await sahne()).oyun.kunyeMetin, ['', '', '']);
    // v0.2.0: several ways are shown one by one (each way alone), then all together: ways + 1 presentations on the board
    const bw = kitap('base', ID.yollar), nw = ev(bw, 'win')[0].wins.length, k0 = await J('SahneOyun.tahta.durum().sayac.kazanc');
    mock.ayar({ force: { base: ID.yollar } }); await spin();
    t('a ' + nw + '-way win: each way shown alone, then all together', (await J('SahneOyun.tahta.durum().sayac.kazanc')) - k0, nw + 1);
    hataYok();
  },

  // ---- the hidden bonus: 5 BONUS; own plate, music, dog stance, the chain snaps; tags multiply in the strip
  async gizli() {
    const b = kitap('base', ID.leash);
    yeni({ force: { base: ID.leash }, balance: 100000 * S }); await ac();
    p.eval(`${K}.spin()`);
    ok('Off the Leash: the leash look (blue plate, dog in its leash stance, chain off the pillar)', await kadar("SahneOyun.durum.bonus === 'leash' && Sahne.test.durum().oyun.bg === 'bg-leash' && Sahne.test.durum().oyun.maskot === 'leash' && Sahne.test.durum().oyun.zincir.bagli === false", 30000), await sahne().then(x => [x.oyun.bonus, x.oyun.bg, x.oyun.maskot]));
    await bosta(180000);
    const o = await oyun(), s = (await sahne()).oyun;
    t('Off the Leash: one bonus, total card, the round total is the book\'s, chain back on the pillar', [o.kanca.filter(k => k === 'bonusStart').length, o.son.final.win, s.bg, s.zincir.bagli], [1, b.payoutMultiplier, 'bg-main', true]);
    hataYok();
  },

  // ---- Mystery Bone (v0.3.0, owner 28 Nov): NO Mystery card. The paid spin's BONUS symbols land reel by reel, two on screen
  // slow the remaining reels (anticipation), their number names the bonus on the shell's bonus card. An empty outcome
  // shows 0-2 BONUS (natural odds), never a forced 2.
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
    t('Mystery empty outcome: played in mode "mystery", no Mystery card, no mystery hook, no bonus', [istek('/wallet/play').map(l => l.mode), await p.eval('window.__myKart'), o.kanca.includes('mystery'), o.kanca.includes('bonusStart')], [['mystery'], false, false, false]);
    t('Mystery empty outcome: the board shows the book\'s BONUS count (' + sSay(bb) + ', natural 0-2) and two of them slowed the remaining reels', [sEkranda, bek > 0, o.son.final.win], [sSay(bb), true, bb.payoutMultiplier]);
    // a bonus outcome: 3 BONUS land, the shell's bonus card names Dinner Bell; still no Mystery card
    const bd = kitap('mystery', ID.myDinner);
    mock.ayar({ force: { mystery: ID.myDinner } }); await p.eval('window.__oyun.kanca.length = 0'); await p.eval(izle);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('Mystery → Dinner Bell: the shell\'s bonus card opens (no Mystery card before it)', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 30000), await durum().then(d => d.bekleyen));
    t('Mystery → Dinner Bell: 3 BONUS on the board, the card says Dinner Bell, the Mystery card never opened', [await p.eval(`SahneOyun.tahta.tahta().flat().filter(x => x === 'S').length`), sSay(bd), await metin('bonusintro-name'), await p.eval('window.__myKart')], [3, 3, 'Dinner Bell', false]);
    await p.eval('window.__tut = false'); await bosta(180000);
    o = await oyun();
    t('Mystery → Dinner Bell: the round ends with the book\'s total, no mystery hook', [o.son.final.win, o.kanca.includes('mystery')], [bd.payoutMultiplier, false]);
    mock.ayar({ force: { mystery: ID.myLeash } }); await p.eval('window.__oyun.kanca.length = 0'); await p.eval(izle);
    p.eval(`${K}.spin()`);
    ok('Mystery can give the hidden bonus: Off the Leash plays from the Mystery', await kadar("SahneOyun.durum.bonus === 'leash'", 40000));
    await bosta(180000);
    t('Mystery → Off the Leash: 5 BONUS on the opening spin, the round ends with the book\'s total, no Mystery card', [sSay(kitap('mystery', ID.myLeash)), (await oyun()).son.final.win, await p.eval('window.__myKart')], [5, kitap('mystery', ID.myLeash).payoutMultiplier, false]);
    await p.eval(`clearInterval(window.__myIz); ${K}.ozellik('mystery', false)`);
    hataYok();
  },

  // ---- One Big Bite: one spin, every head gets a bone, no opening spin
  async bite() {
    const b = kitap('bite', ID.bite);
    yeni({ force: { bite: ID.bite }, balance: 100000 * S }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="bite"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`);
    await spin(); await p.eval(`${K}.ozellik('bite', false)`);
    const o = await oyun(), s = (await sahne()).oyun;
    t('One Big Bite: played in mode "bite", bonus card + total, every head bit', [istek('/wallet/play').map(l => l.mode), o.kanca.includes('bonusStart'), o.son.final.win, s.sayac.kapma >= 3], [['bite'], true, b.payoutMultiplier, true]);
    hataYok();
  },

  // ---- portrait 9:16: logo on top, the gate block below, everything inside the shell's free area, the dog on the board
  async dikey() {
    yeni({ force: { base: ID.kemik } }); await ac();
    for (const [w, h] of [[720, 1280], [390, 844]]) {
      await boyutla(w, h);
      // the shell re-measures its free area and the stage re-fits after a resize: wait for the portrait layout (not a fixed sleep)
      const yatti = await kadar(`innerWidth === ${w} && Sahne.test.durum().oyun.duzen === 'port'`, 6000);
      if (!yatti) console.log('  dikey ' + w + 'x' + h + ': ' + await p.eval('JSON.stringify([innerWidth, innerHeight, Sahne.test.durum().oyun.duzen])'));
      await sleep(200);
      const o = await oyun(), s = (await sahne()).oyun, k = s.kutu, f = o.bolge.free, ic = r => r.x >= f.x - 1 && r.y >= f.y - 1 && r.x + r.w <= f.x + f.w + 1 && r.y + r.h <= f.y + f.h + 1;
      ok(w + 'x' + h + ': portrait layout; gate block and logo inside the free area; logo above the dog', s.duzen === 'port' && ic(k) && ic(k.logo) && k.logo.y + k.logo.h <= k.y + 2, { duzen: s.duzen, kutu: [k.x, k.y, k.w, k.h].map(Math.round), logo: [k.logo.x, k.logo.y, k.logo.w, k.logo.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round) });
      ok(w + 'x' + h + ': the board is wide (frame ≥ 75 % of the width) and the cells are ≥ 44 px', k.cerceve.w >= w * 0.75 && k.hucre >= 44, { cerceve: Math.round(k.cerceve.w), hucre: Math.round(k.hucre) });
      const u = s.zincir && s.zincir.uc;
      ok(w + 'x' + h + ': the far end of the chain (pillar ring) is on screen', !!u && u.x >= 0 && u.x <= u.w && u.y >= 0 && u.y <= u.h, u);
      await spin();
    }
    ok('spins play in portrait', (await oyun()).rounds.length === 2);
    hataYok();
  },

  // ---- the mascot: idle life, the tail visible and wagging, reactions follow the engine events
  async maskot() {
    yeni({ force: { base: ID.kemik } }); await ac();
    const r = [];
    for (let i = 0; i < 6; i++) { r.push(await J('Sahne.test.durum().oyun.kuyruk')); await sleep(250); }
    const rots = r.map(x => x.rot);
    ok('the tail is visible and wags (rotation changes over 1.5 s)', r.every(x => x.gorunur) && Math.max(...rots) - Math.min(...rots) > 0.02, rots.map(v => v.toFixed(3)));
    const ilk = await J('document.querySelectorAll("canvas.sahne-tuval").length');
    await spin();
    const s = (await sahne()).oyun;
    ok('the dog reacted to the spin (grab, bark): head clips fired', (s.sayac.ses.bone_grab_snarl || 0) + (s.sayac.ses.bone_grab_chomp || 0) + (s.sayac.ses.bone_grab_snooze || 0) >= 1 && s.sayac.fx.isirik >= 1, s.sayac.fx);
    const w0 = (await sahne()).oyun.sayac.ses.woof_chomp || 0;
    await p.eval(`SahneOyun.maskot.tepki('poke_chomp')`); await sleep(500);
    t('poking a head plays its own reaction (its own "woof")', ((await sahne()).oyun.sayac.ses.woof_chomp || 0) > w0, true);
    ok('one stage canvas', ilk === 1, ilk);
    hataYok();
  },

  // v0.4.0 (29 Nov): the background lives in big slow moves; the dog answers the multiplier
  async arka() {
    yeni({ force: { base: ID.kemik } }); await boyutla(1280, 720); await ac();
    const r = []; for (let i = 0; i < 8; i++) { r.push(await J('Sahne.test.durum().oyun.arka')); await sleep(300); }
    const aci = r.map(x => x.can.aci), h0 = r[0].huzme, h1 = r[r.length - 1].huzme, zx = r.map(x => x.zincirOrta.x), zy = r.map(x => x.zincirOrta.y);
    ok('the Dinner Bell hangs in the cave (landscape) and swings (angle range over 2.4 s > 4 deg)', r.every(x => x.can.gorunur) && Math.max(...aci) - Math.min(...aci) > 4, aci.map(v => v.toFixed(1)));
    ok('four light shafts sweep the walls (every angle moved)', h0.length === 4 && h0.every((v, i) => Math.abs(v - h1[i]) > 0.01), { h0, h1 });
    ok('the chain to the pillar sways by itself (middle link moves > 3 px)', Math.max(Math.max(...zx) - Math.min(...zx), Math.max(...zy) - Math.min(...zy)) > 3, { zx, zy });
    let olay = 0; for (let i = 0; i < 40 && !olay; i++) { olay = (await J('Sahne.test.durum().oyun.arka')).olay; if (!olay) await sleep(500); }
    ok('a background event (souls / lava geyser / gust) came within 20 s of idle', olay >= 1, olay);
    await spin();
    const s = (await sahne()).oyun;
    ok('the tags multiplied the win: the dog played its proud reaction', (s.sayac.gurur || 0) >= 1, s.sayac.gurur || 0);
    await boyutla(720, 1280); await sleep(400);
    ok('portrait: the bell is hidden (the logo takes the top)', !(await J('Sahne.test.durum().oyun.arka')).can.gorunur, true);
    await boyutla(1280, 720);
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
    const e0 = await J('Sahne.Efekt.durum()');                       // after one bonus: the scene's own ambient handles (embers, fog, lights, the shared tone layer)
    mock.ayar({ force: { base: ID.kemik } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(800);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), u = await p.eval('Sahne.Kukla.uyanikSayisi()');
    ok('after six rounds (a bonus, bone spins): no effect handle left beyond the idle scene\'s own, particles bounded (ambient embers only), awake actors bounded', e.etkin <= e0.etkin && e.parcacik <= 90 && u <= 40, { parcacik: e.parcacik, etkin: e.etkin, etkin0: e0.etkin, uyanik: u });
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
