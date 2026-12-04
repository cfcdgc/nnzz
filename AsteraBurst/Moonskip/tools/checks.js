#!/usr/bin/env node
/* Behaviour checks of Moonskip and Snow Shaker (one file, the same in both games; the game is chosen by tools/ayar.json "slug")
   on the mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port P+2] [--yavas]
   Groups: kurulum acilis kurallar tur secim olaylar tepe alim maks otomatik turbo slam replay social buyuk boyut hata temizlik
   Rounds are never searched by spinning: ids come from the demo pack's examples (game/demo-pack.js, OYUN_PAKET.ornekler) or the
   engine finds an id with the wanted shape (event names of math/OLAYLAR.md); the mock RGS is told to deal it.
   Output: qa/checks/checks.json (+ ozet.txt, sunulan.json); exit 1 when a check failed. One headless browser (kits/tools/cdp.js).
   Adapted from PorcelainPanic/tools/checks.js (3 Dec 2026): same helpers and generic groups; the game groups rewritten. */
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
const kitap = (mode, id) => E.playRound(mode, id);
const PK = paket(), OR = (PK && PK.ornekler) || {};

// ---------------- the game ----------------
const MOON = AYAR.slug === 'moonskip';
const OY = MOON ? {
  eylem: 'SKIP', secimEtiket: 'THROW', secenek: ['GENTLE', 'STRONG', 'WILD'], modlar: ['gentle', 'strong', 'wild'], varsayilan: 'strong',
  alimlar: [['lantern', 'Lantern Night', 100], ['moon', 'Moon Path', 300]], olaylar: ['atis', 'bolum', 'sekis', 'bat', 'can', 'wincap', 'finalWin'],
  turAlan: 'sekis', turlar: ['su', 'nilufer', 'altin', 'saz', 'dalga', 'kaya'], tepe: 'can', oyunSes: 'skip', boya: ['plaka', 'eylem', 'eylem-bas', 'dugme', 'dugme-on', 'amblem', 'rakam'],
  kuralSoz: ['Moon Bell', 'Lantern Night', 'Moon Path'],
  xOlay: e => e.type === 'sekis' || e.type === 'can',
  say: b => { const s = b.events.filter(e => e.type === 'sekis'), n = tur => s.filter(e => e.tur === tur).length;
    return { sekis: s.length, nilufer: n('nilufer'), altin: n('altin'), saz: n('saz'), dalga: n('dalga'), kaya: n('kaya'), su: n('su'), bat: b.events.filter(e => e.type === 'bat').length,
      bolum: b.events.filter(e => e.type === 'bolum').length, can: b.events.filter(e => e.type === 'can').length }; },
  sahneSay: c => ({ sekis: c.sekis, nilufer: c.nilufer, altin: c.altin, saz: c.saz, dalga: c.dalga, kaya: c.kaya, su: c.su, bat: c.bat, bolum: c.bolum, can: c.can }),
} : {
  eylem: 'SHAKE', secimEtiket: 'STORM', secenek: ['LIGHT', 'HARD', 'WILD'], modlar: ['light', 'hard', 'wild'], varsayilan: 'hard',
  alimlar: [['blizzard', 'Blizzard', 100], ['music', 'Music Box', 300]], olaylar: ['salla', 'kar', 'yildiz', 'wincap', 'finalWin'],
  turAlan: 'kar', turlar: ['ev', 'altin', 'kule', 'ruzgar', 'cam'], tepe: 'yildiz', oyunSes: 'shake', boya: ['plaka', 'eylem', 'eylem-bas', 'dugme', 'dugme-on', 'amblem', 'rakam'],
  kuralSoz: ['Star of the Town', 'Blizzard', 'Music Box'],
  xOlay: e => e.type === 'kar' || e.type === 'yildiz',
  say: b => { const s = b.events.filter(e => e.type === 'kar'), n = tur => s.filter(e => e.tur === tur).length;
    return { salla: b.events.filter(e => e.type === 'salla').length, ev: n('ev'), altin: n('altin'), kule: n('kule'), ruzgar: n('ruzgar'), cam: n('cam'), yildiz: b.events.filter(e => e.type === 'yildiz').length }; },
  sahneSay: c => ({ salla: c.salla, ev: c.ev, altin: c.altin, kule: c.kule, ruzgar: c.ruzgar, cam: c.cam, yildiz: c.yildiz }),
};
const M0 = OY.varsayilan, ORM = OR[M0] || {};
const tepeVar = b => b.events.some(e => e.type === OY.tepe);
const tepeAnahtar = Object.keys(ORM).filter(k => /_x\d+$/.test(k)).sort((a, b) => +a.split('_x')[1] - +b.split('_x')[1]);
const ID = {
  kayip: ORM.kayip, kazanc: ORM.kazanc, maks: ORM.maks, ikiAltin: ORM.ikiAltin, tepe: ORM[tepeAnahtar.find(k => +k.split('_x')[1] >= 10) || tepeAnahtar[0]],
  kurus: kimlikBul(M0, b => b.payoutMultiplier > 0 && b.payoutMultiplier % 100 !== 0 && b.payoutMultiplier < 300 && !tepeVar(b)),
  buyuk: kimlikBul(M0, b => b.payoutMultiplier >= 2500 && b.payoutMultiplier < 9000, 6000),
  orta: kimlikBul(M0, b => b.payoutMultiplier > 0 && b.payoutMultiplier < 1000 && !tepeVar(b) && b.events.filter(OY.xOlay).length >= 4),
  zengin: kimlikBul(M0, b => !tepeVar(b) && OY.turlar.filter(tur => b.events.some(e => e.type === OY.turAlan && e.tur === tur)).length >= Math.min(4, OY.turlar.length - 1) && b.events.length < 40, 8000),
  sec0: (OR[OY.modlar[0]] || {}).kazanc, sec2: (OR[OY.modlar[2]] || {}).kazanc,
  alim0: (OR[OY.alimlar[0][0]] || {}).kazanc, alim1: (OR[OY.alimlar[1][0]] || {}).kazanc,
};
const xSira = b => { const out = []; let x = 0; for (const e of b.events) if (typeof e.x === 'number' && e.x !== x && OY.xOlay(e)) { out.push(e.x); x = e.x; } return out; };

// ---------------- helpers (as in Porcelain) ----------------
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
const bosta = ms => p.eval(`${K}.test.bosta(${ms || 120000}).then(() => true, e => String(e))`);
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
const icinde = (k, f, pay) => { pay = pay || 2; return !!k && k.x >= f.x - pay && k.y >= f.y - pay && k.x + k.w <= f.x + f.w + pay && k.y + k.h <= f.y + f.h + pay; };
const anaKutu = k => !k ? null : (k.kure || { x: k.x, y: k.y, w: k.w, h: k.h });   // Snow: the globe; Moonskip: the stone

const GRUPLAR = {
  async kurulum() {
    t('engine.js and game/engine.js are the same file', sha(path.join(ROOT, 'engine.js')), sha(path.join(GAME, 'engine.js')));
    const surum = JSON.parse(fs.readFileSync(path.join(GAME, 'ui', 'SURUM.json'), 'utf8')), src = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8');
    t('one brand: tools/ayar.json, game/ui/SURUM.json (the kit core), Oyun.MARKA', [surum.marka, (src.match(/const MARKA = '([a-z]+)'/) || [])[1]], [AYAR.marka, AYAR.marka]);
    const eski = Object.entries(surum.dosyalar).filter(([rel, h]) => { const kaynak = rel.startsWith('gorunum/') ? path.join(KITS, 'asteraburst-ui', 'v1', rel.slice(8)) : rel.startsWith('ses/') ? path.join(KITS, 'asteraburst-ui', 'ses', rel.slice(4)) : path.join(KITS, 'ui-core', rel); return !fs.existsSync(kaynak) || sha(kaynak) !== h || !fs.existsSync(path.join(GAME, 'ui', rel)) || sha(path.join(GAME, 'ui', rel)) !== h; }).map(x => x[0]);
    ok('game/ui is a byte copy of the current AsteraBurst kit (core + UI sounds)', eski.length === 0, eski.slice(0, 6));
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    const idx = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8'), skin = fs.readFileSync(path.join(GAME, 'gorunum', 'skin.js'), 'utf8'), css = fs.readFileSync(path.join(GAME, 'gorunum', 'skin.css'), 'utf8');
    ok('the game\'s own bar A is loaded (game/gorunum skin with the painted keys and action button), not the kit bar', /'gorunum\/skin\.css'/.test(idx) && /'gorunum\/skin\.js'/.test(idx) && /GKEY/.test(skin) && /Bar A \(3 Dec 2026\)/.test(css) && !/UI \+ 'gorunum\//.test(idx));
    const boya = OY.boya.filter(n => !fs.existsSync(path.join(GAME, 'gorunum', 'boya', n + '.webp')));
    ok('every painted bar piece is there (game/gorunum/boya)', boya.length === 0, boya);
    ok('no second brand folder, no template leftovers', !fs.readdirSync(GAME).some(d => /^ui-/.test(d)) && !fs.existsSync(path.join(GAME, 'assets', 'semboller')) && !fs.existsSync(path.join(GAME, 'assets', 'maskot.json')));
    const a = JSON.stringify(kitap(M0, ID.kazanc)), b = JSON.stringify(kitap(M0, ID.kazanc));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = kitap(m, E.katmanlar(m)[0].taban + i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    const sahneSrc = fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8');
    const turler = new Set(), alt = new Set(); for (const m of Object.keys(E.MODES)) for (const L of E.katmanlar(m)) for (let i = 1; i <= 60; i++) for (const e of kitap(m, L.taban + i).events) { turler.add(e.type); if (e.type === OY.turAlan) alt.add(e.tur); }
    ok('every event type of the engine has a stage handler (math/OLAYLAR.md)', [...turler].every(x => OY.olaylar.includes(x) && new RegExp('async ' + x + '\\(e').test(sahneSrc)), [...turler]);
    ok('every ' + OY.turAlan + ' kind is staged (' + OY.turlar.join(', ') + ')', [...alt].every(x => OY.turlar.includes(x) && sahneSrc.includes("'" + x + "'")), [...alt]);
    t('modes and prices', Object.entries(E.MODES).map(([k, v]) => k + ':' + v.cost).sort(), OY.modlar.map(m => m + ':1').concat(OY.alimlar.map(x => x[0] + ':' + x[2])).sort());
    ok('test ids found (demo pack examples + engine search)', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => { try { E.katmanOf(m, id); return true; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const dok = (sahneSrc.match(/const DOKULAR = \[([\s\S]*?)\]/) || [])[1] || '', adlar = (dok.match(/'([a-z0-9_\-\/.]+)'/g) || []).map(x => x.slice(1, -1));
    const yok = adlar.filter(n => !fs.existsSync(path.join(GAME, 'assets', 'art', /\.(jpg|webp|png)$/.test(n) ? n : n + '.webp')) && !fs.existsSync(path.join(GAME, 'assets', 'art', n + '.jpg')));
    ok('every texture the stage lists is in game/assets/art (' + adlar.length + ')', adlar.length > 8 && yok.length === 0, yok);
  },

  async acilis() {
    yeni(); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable, the bar A pieces are on the page', [d.faz, await p.eval('!!document.querySelector(".ga-eylem") && !!document.querySelector(".ga-cam") && !!document.querySelector(".ga-amblem")')], ['oyun', true]);
    t('balance and the bet come from the RGS (BET $1.00)', [d.balance, d.bet, await metin('bar-balance-value'), await metin('bar-bet-value')], [1000 * S, S, '$1,000.00', '$1.00']);
    ok('one WebGL canvas under the shell; no missing texture', await p.eval('document.querySelectorAll("canvas.sahne-tuval").length === 1 && !!Sahne.app.renderer') && (s.eksikDoku || []).length === 0, s.eksikDoku);
    t('the action word is ' + OY.eylem + '; the choice is ' + OY.secimEtiket + ': ' + OY.secenek.join(' / ') + ', ' + M0 + ' first', [await metin('bar-spin-word'), await metin('bar-secim-label'), await metinler('bar-secim-opt'), d.secimMod], [OY.eylem, OY.secimEtiket, OY.secenek, M0]);
    const k = s.oyun.kutu, f = o.bolge.free, ana = anaKutu(k);
    ok('the stage\'s centre piece and its number are inside the free area', !!ana && ana.x + ana.w / 2 >= f.x && ana.x + ana.w / 2 <= f.x + f.w && icinde(k.sayi, f, 4), { ana, sayi: k && k.sayi, free: f });
    // the number shows only while a round runs: read its height mid-round
    p.eval(`${K}.spin()`).catch(() => {});
    await kadar('(() => { const k = Sahne.test.durum().oyun.kutu; return !!(k && k.sayi.gorunur && k.sayi.h > 0); })()', 15000);
    const nH = await J('Sahne.test.durum().oyun.kutu.sayi.h'); await bosta();
    ok('the live number is readable (>= 28 px high at 1280x720, mid-round)', nH >= 28, nH);
    const ses = await p.eval(`(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev[${JSON.stringify(OY.oyunSes)}], Object.keys(ev).length]; })()`);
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
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ' img)', tabs.length >= 3 && im.length >= 4 && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 6));
    const tx = await p.eval(`document.querySelector('[data-ui="rules"]').textContent`), r = PK.report.modes;
    const istenen = [r[M0].rtp.toFixed(2) + '%', '25,000×'].concat(OY.kuralSoz);
    ok('rules: the numbers come from the report (RTP, max win) and every feature is named', istenen.every(x => tx.includes(x)), istenen.filter(x => !tx.includes(x)));
    ok('rules: no slot words (reel, scatter, free spins, payline, symbol)', !/\b(reels?|scatters?|free spins|paylines?|symbols?)\b/i.test(tx), (tx.match(/\b(reels?|scatters?|free spins|paylines?|symbols?)\b/ig) || []).slice(0, 5));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async tur() {
    yeni({ force: { [M0]: ID.kayip } }); await ac();
    await spin();
    let d = await durum(), o = await oyun();
    t('losing round: one play request, no end-round, balance = start - bet', [istek('/wallet/play').length, istek('/wallet/end-round').length, d.balance], [1, 0, 999 * S]);
    t('losing round: hooks in order', o.kanca, ['spinStart', 'spinEnd', 'final']);
    const b = kitap(M0, ID.kazanc); mock.ayar({ force: { [M0]: ID.kazanc } });
    await p.eval('window.__oyun.kanca.length = 0'); await spin();
    d = await durum(); o = await oyun();
    const w = o.kanca.filter(k => k === 'win').length;
    t('winning round: hooks in order (spinStart, a win per change of the total, spinEnd, final)', [o.kanca[0], o.kanca.slice(-2), w, o.son.final.win], ['spinStart', ['spinEnd', 'final'], xSira(b).length, b.payoutMultiplier]);
    t('winning round: end-round once, balance = RGS, the bar shows the paid amount', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    t('the stage number ends on the book\'s total; the live TOTAL x strip too', [(await sahne()).oyun.sayi, await metin('canli-x-value')], [b.payoutMultiplier, (b.payoutMultiplier / 100).toFixed(2) + '×']);
    hataYok();
    const kb = kitap(M0, ID.kurus);
    yeni({ force: { [M0]: ID.kurus }, minBet: 0.01 * S, stepBet: 0.01 * S, betLevels: [0.01, 0.1, 1, 10].map(v => Math.round(v * S)), defaultBetLevel: 0.01 * S }); await ac(); await spin();
    const beklenen = '$' + (kb.payoutMultiplier / 10000).toFixed(4).replace(/0+$/, '');
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    const bakiye = (await durum()).balance, bBek = '$' + (Math.floor(bakiye / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    t('balance and bet in 2 decimals, cut (' + bBek + ')', [await metin('bar-balance-value'), await metin('bar-bet-value')], [bBek, '$0.01']);
    hataYok();
  },

  async secim() {
    yeni({ force: { [OY.modlar[0]]: ID.sec0, [OY.modlar[2]]: ID.sec2 } }); await ac();
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="0"]'); await sleep(300);
    t(OY.secenek[0] + ': mode ' + OY.modlar[0] + ', BET stays $1.00, the stage is told', [(await durum()).secimMod, await metin('bar-bet-value'), (await oyun()).secim.pop()], [OY.modlar[0], '$1.00', [0, OY.modlar[0]]]);
    await spin();
    t(OY.secenek[0] + ': one play in mode ' + OY.modlar[0] + ' for the base bet; total = book', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), (await oyun()).son.final.win], [[OY.modlar[0] + ':' + S], kitap(OY.modlar[0], ID.sec0).payoutMultiplier]);
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="2"]'); await sleep(300);
    await spin();
    t(OY.secenek[2] + ': one play in mode ' + OY.modlar[2] + '; total = book', [istek('/wallet/play').map(l => l.mode).pop(), (await oyun()).son.final.win], [OY.modlar[2], kitap(OY.modlar[2], ID.sec2).payoutMultiplier]);
    const pick = await J(`(() => { const e = document.querySelector('[data-ui="bar-secim-opt"].is-on .ga-sec'); return e ? getComputedStyle(e).boxShadow.includes('inset') : false; })()`);
    ok('bar A: the pick is filled and ringed in the accent', pick === true, pick);
    hataYok();
  },

  async olaylar() {
    for (const [ad, id] of [['kazanc', ID.kazanc], ['zengin', ID.zengin], ['ikiAltin', ID.ikiAltin]]) {
      const b = kitap(M0, id);
      yeni({ force: { [M0]: id } }); await ac();
      await p.eval(`window.__x = []; Sahne.every(() => { const o = Sahne.test.durum().oyun; if (o.sayi !== window.__x[window.__x.length - 1]) window.__x.push(o.sayi); }, { ambient: false })`);
      await spin();
      const s = (await sahne()).oyun, x = (await J('window.__x')).filter(v => v !== null);
      t(ad + ': every event staged as the book says', OY.sahneSay(s.sayac), OY.say(b));
      const xs = xSira(b), seen = x.filter((v, i) => i === 0 || v !== x[i - 1]);
      ok(ad + ': the number visits the book\'s totals in order (' + xs.map(v => v / 100).join(' > ') + ')', xs.every(v => seen.includes(v)) && xs.every((v, i) => i === 0 || seen.lastIndexOf(v) >= seen.indexOf(xs[i - 1])), { book: xs, shown: seen.slice(0, 30) });
      t(ad + ': the stage ends on the book\'s total', s.sayi, b.payoutMultiplier);
      hataYok();
    }
  },

  async tepe() {
    const b = kitap(M0, ID.tepe), te = b.events.find(e => e.type === OY.tepe);
    yeni({ force: { [M0]: ID.tepe } }); await ac();
    await spin();
    const s = (await sahne()).oyun, o = await oyun();
    t((MOON ? 'Moon Bell' : 'Star of the Town') + ': x' + te.carpan + ' staged once; the total = book', [s.sayac[OY.tepe], s.sayi, o.son.final.win], [1, b.payoutMultiplier, b.payoutMultiplier]);
    hataYok();
  },

  async alim() {
    for (const [i, [mode, ad, fiyat]] of OY.alimlar.entries()) {
      const id = i === 0 ? ID.alim0 : ID.alim1, b = kitap(mode, id);
      yeni({ force: { [mode]: id } }); await ac();
      await tikla('bar-buy');
      const items = await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id)`);
      ok('FEATURES menu: both buys listed (' + items.join(', ') + ')', OY.alimlar.every(x => items.includes(x[0])), items);
      await tiklaSec('[data-ui="buy-item"][data-id="' + mode + '"] [data-ui="buy-item-action"]');
      t(ad + ': confirmation before anything is played; price = ' + fiyat + ' x bet', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$' + fiyat + '.00', 0]);
      await tikla('confirm-ok'); await sleep(200); await bosta();
      const o = await oyun(), d = await durum(), s = (await sahne()).oyun;
      t(ad + ': one play in mode ' + mode + ' at the base bet; the game\'s own intro and total scenes ran once', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.kanca.filter(k => k === 'bonusStart').length, o.kanca.filter(k => k === 'bonusEnd').length, s.sayac.giris >= 1, s.sayac.sayim >= 1], [[mode + ':' + S], 1, 1, true, true]);
      t(ad + ': total = book; balance = 1000 - ' + fiyat + ' + payout (x' + b.payoutMultiplier / 100 + '); the bar shows it', [o.son.final.win, d.balance, await metin('bar-win-value')], [b.payoutMultiplier, (1000 - fiyat) * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
      t(ad + ': every event staged as the book says', OY.sahneSay(s.sayac), OY.say(b));
      hataYok();
    }
  },

  async maks() {
    yeni({ force: { [M0]: ID.maks }, balance: 100000 * S }); await ac({ hizli: 0, sahneHiz: 14 });
    await spin();
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.final.win, d.balance], [true, E.WINCAP, 100000 * S - S + E.WINCAP * S / 100]);
    ok('max win: the shell\'s MAX WIN moment ran (or the game\'s own total scene)', (await J(`${K}.test.olaylar`)).some(x => x[0] === 'an' && x[1] === 'bigwin') || (await sahne()).oyun.sayac.sayim >= 1);
    hataYok();
  },

  async otomatik() {
    yeni({ force: { [M0]: ID.kazanc } }); await ac();
    await p.eval(`${K}.otomatik(3)`); await bosta();
    t('autoplay: three rounds, three play requests, then idle', [istek('/wallet/play').length, (await oyun()).rounds.length, (await durum()).auto], [3, 3, 0]);
    hataYok();
  },

  async turbo() {
    yeni({ force: { [M0]: ID.orta } }); await ac({ sahneHiz: 1 });
    let t0 = Date.now(); await spin(); const normal = Date.now() - t0;
    await tikla('bar-turbo'); await tikla('bar-turbo');
    t0 = Date.now(); await spin(); const hizli = Date.now() - t0;
    const o = await oyun(); OLC.tur = { normal, turbo: hizli, olay: kitap(M0, ID.orta).events.length };
    ok('normal speed: an average round takes 1.5-9 s (' + normal + ' ms)', normal >= 1500 && normal <= 9000, normal);
    ok('super turbo: the stage is told the speed; the same round is at least twice as fast and <= 3 s (' + hizli + ' ms)', o.hiz.some(h => h[1] === 2) && hizli <= 3000 && hizli * 2 <= normal, { hizli, hiz: o.hiz.slice(-2) });
    await p.eval(`localStorage.clear()`);
    hataYok();
  },

  async slam() {
    yeni({ force: { [M0]: ID.tepe } }); await ac({ sahneHiz: 1 });
    const t0 = Date.now(); p.eval(`${K}.spin()`); await sleep(600); const r = await p.eval(`${K}.dur()`); await bosta(); const kisa = Date.now() - t0;
    const o = await oyun(); OLC.slam = { kisa };
    ok('slam stop: a long round ends fast (' + kisa + ' ms) and pays the book', o.slam === 1 && kisa < 7000 && o.son.final.win === kitap(M0, ID.tepe).payoutMultiplier, { kisa, slam: o.slam, r });
    t('after a slam the clock is back to normal', await J('[Sahne.saat.slamming, Sahne.saat.skipping]'), [false, false]);
    hataYok();
  },

  async replay() {
    const b = kitap(M0, ID.kazanc);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: M0, event: ID.kazanc, amount: 2 * S, currency: 'USD', sessionID: null });
    t('replay: the card is up before anything plays; six rows', [await acik('replay'), (await oyun()).rounds.length, await J(`[...document.querySelectorAll('[data-ui="replay-row"]')].map(e => e.dataset.row)`)], [true, 0, ['mode', 'bet', 'cost', 'real', 'pm', 'win']]);
    const satir = await metinler('replay-row');
    ok('replay: amounts not rounded (bet $2, win $' + (2 * b.payoutMultiplier / 100) + ')', satir.some(x => x.includes('$2.00')) && satir.some(x => x.includes('$' + para(2 * b.payoutMultiplier * S / 100, true))), satir);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000);
    const o = await oyun();
    t('replay: the recorded round is played on the stage, no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, (await sahne()).oyun.sayi], [[b.payoutMultiplier], 0, 0, b.payoutMultiplier]);
    hataYok();
  },

  async social() {
    yeni({ currency: 'XGC', force: { [M0]: ID.kazanc } }); await ac({ social: 'true', currency: 'XGC' });
    await spin(); await tikla('bar-buy');
    t('social mode: buy names clean and the shell finds no restricted word in any game text', [await metinler('buy-item-name'), await J(`${K}.test.uyarilar`)], [OY.alimlar.map(x => x[1]), []]);
    await p.eval(`${K}.ui.closeAll()`);
    const r = await J('Kabuk.sosyalTara()');
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), taranan: r.taranan, not: r.not });
    hataYok();
  },

  async buyuk() {
    const b = kitap(M0, ID.buyuk);
    yeni({ force: { [M0]: ID.buyuk } }); await ac({ hizli: 0, sahneHiz: 12 });
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the celebration opens for a ' + b.payoutMultiplier / 100 + 'x round', await kadar(`${K}.ui.isOpen('bigwin') || (Sahne.test.durum().oyun.sayac.kutlama > 0)`, 60000));
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const d = await durum();
    t('big win: the amount is the RGS\'s; the bar shows it like the stage', [d.balance, await metin('bar-win-value')], [999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
  },

  async boyut() {
    yeni({ force: { [M0]: ID.kazanc } }); await ac(); await p.size(1280, 721, false); await sleep(500);
    for (const [w, h] of [[390, 844], [400, 225], [800, 450], [1920, 1080], [1280, 720]]) {
      let tuttu = false; for (let k = 0; k < 8 && !tuttu; k++) { await sleep(300 + 200 * k); await p.size(w, h, false); tuttu = await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 3000); }
      await sleep(500);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free, ana = anaKutu(k);
      ok(w + 'x' + h + ': the centre piece and the number are inside the free area; nothing scrolls', !!ana && ana.x + ana.w / 2 >= f.x && ana.x + ana.w / 2 <= f.x + f.w && icinde(k.sayi, f, 6) &&
        await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { ana, sayi: k && k.sayi, free: [f.x, f.y, f.w, f.h].map(Math.round) });
    }
    await spin();
    ok('a round still plays after the resizes', (await oyun()).rounds.length === 1);
    hataYok();
  },

  async hata() {
    const b = kitap(M0, ID.kazanc);
    yeni({ force: { [M0]: ID.kazanc } }); await ac({ patla: 1 });
    await spin();
    const d = await durum();
    t('the stage breaks mid-round: the round is still closed at the RGS and paid', [d.fatal || null, istek('/wallet/end-round').length, d.balance], [null, 1, 999 * S + b.payoutMultiplier * S / 100]);
    p.errors.length = 0;
    yeni({ failPlay: 'ERR_IPB', force: { [M0]: ID.kazanc } }); await ac(); await spin();
    t('a refused play is not sent again and nothing is played', [istek('/wallet/play').length, (await oyun()).rounds.length], [1, 0]);
    p.errors.length = 0;
  },

  async temizlik() {
    yeni({ force: { [M0]: ID.tepe } }); await ac();
    await spin(); mock.ayar({ force: { [M0]: ID.kazanc } }); for (let i = 0; i < 5; i++) await spin();
    await sleep(2500);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), n = await p.eval('Sahne.app.stage.children.reduce((a, c) => a + c.children.length, 0)');
    ok('after six rounds: the stage does not grow (layer children ' + n + '), few particles left (' + e.parcacik + ')', n < 400 && e.parcacik < 150, { parcacik: e.parcacik, n });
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
