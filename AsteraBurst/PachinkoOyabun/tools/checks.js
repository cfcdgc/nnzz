#!/usr/bin/env node
/* Behaviour checks of Pachinko Oyabun on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8732] [--yavas]
   Groups: kurulum acilis yol kurallar tur secim ante alim ozel jackpot maks buyuk slam turbo otomatik replay social boyut hata temizlik
   Rounds are never searched by playing: the engine finds an id with the wanted shape (events by name, math/OLAYLAR.md), the mock
   RGS is told to deal it. Output: qa/checks/checks.json (+ ozet.txt, sunulan.json); exit 1 when a check failed.
   tools/package-release.py refuses to build without a full green run newer than the game's files. One headless browser.      */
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
const xYaz = pm => (pm / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '×';

// ---------- ids by event shape (deterministic engine; never a random play loop) ----------
const drop = b => b.events.find(e => e.type === 'drop');
const ozelYok = b => !b.events.some(e => e.type === 'bonusStart');
const kinds = b => b.events.filter(e => e.type === 'bonusStart').map(e => e.kind);
const ID = {
  kayip: kimlikBul('medium', b => b.payoutMultiplier === 0),
  kazanc: kimlikBul('medium', b => ozelYok(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000 && drop(b).balls.some(x => x.lale)),
  reach: kimlikBul('medium', b => ozelYok(b) && drop(b).balls.some(x => x.sonuc === 'reach')),
  kurus: kimlikBul('medium', b => ozelYok(b) && b.payoutMultiplier % 10 !== 0 && b.payoutMultiplier > 0),
  low: kimlikBul('low', b => ozelYok(b) && b.payoutMultiplier > 0),
  high: kimlikBul('high', b => ozelYok(b)),
  buyuk: kimlikBul('high', b => ozelYok(b) && b.payoutMultiplier >= 2000, 200000),
  fever: kimlikBul('medium', b => eq(kinds(b), ['fever']) && b.payoutMultiplier < E.WINCAP),
  feverKakuhen: kimlikBul('fever', b => eq(kinds(b), ['fever', 'kakuhen']) && b.payoutMultiplier < E.WINCAP),
  kakuhen: kimlikBul('kakuhen', b => b.payoutMultiplier < E.WINCAP && b.events.some(e => e.type === 'bonusBall' && e.ball.sonuc === 'uc')),
  jackpot: kimlikBul('medium', b => kinds(b).includes('jackpot') && !b.events.some(e => e.type === 'bonusEnd' && e.tamamlama > 0) && b.payoutMultiplier < E.WINCAP),
  tamamlama: kimlikBul('medium', b => b.events.some(e => e.type === 'bonusEnd' && e.tamamlama > 0)),
  maks: kimlikBul('kakuhen', b => b.payoutMultiplier === E.WINCAP, 40000),
  anteDusuk: kimlikBul('low_ante', b => ozelYok(b)),
};
const kitap = (mode, id) => E.playRound(mode, id);
const katman = (mode, ad) => E.katmanlar(mode).find(l => l.ad === ad).taban;

// the game info (rules page) measured section by section, as the player sees it
const KURAL_OLC = `[...document.querySelectorAll('[data-ui="rules-section"]')].map(s => { const q = n => [...s.querySelectorAll('[data-ui="' + n + '"]')], h = s.querySelector('[data-ui="rules-h"]'), r = s.getBoundingClientRect();
  return { sec: s.dataset.sec, ad: h ? h.textContent.replace(/\\s+/g, ' ').trim() : '', gorunur: r.width > 0 && r.height > 0, blok: [...s.children].filter(e => e !== h && !e.hasAttribute('data-ui-deco')).length,
    resim: [...s.querySelectorAll('img')].filter(i => !i.closest('[data-ui-deco]') && i.complete && i.naturalWidth > 0).length, tablo: s.querySelectorAll('table td').length, ozellik: q('rules-feature').length, mod: q('rules-mode-name').length }; })`;
async function kuralOlc() {
  await p.eval(`${K}.eylem('rules')`); await kadar(`${K}.ui.isOpen('rules')`, 5000);
  await p.eval(`document.querySelectorAll('[data-ui="rules"] img').forEach(i => { i.loading = 'eager'; })`);
  for (const s of await J(`[...document.querySelectorAll('[data-ui="rules-tab"]')].map(b => b.dataset.sec)`)) { await p.eval(`${K}.eylem('rulesTab', { sec: ${JSON.stringify(s)} })`); await sleep(120); }
  await kadar(`[...document.querySelectorAll('[data-ui="rules"] img')].every(i => i.complete)`, 10000);
  const r = await J(KURAL_OLC); await p.eval(`${K}.ui.closeAll()`); await sleep(60); return r;
}
// the book's balls (drop + every feature) in book order; the stage's landings [i, pocket, tulip] in landing order
const toplar = b => b.events.flatMap(e => e.type === 'drop' ? e.balls : e.type === 'bonusBall' ? [e.ball] : []);
const cepCoklu = list => list.map(x => x.cep).sort().join(',');

const GRUPLAR = {
  // ---- no browser: files, copies, math, clip audit ----
  async kurulum() {
    t('engine.js and game/engine.js are the same file', sha(path.join(ROOT, 'engine.js')), sha(path.join(GAME, 'engine.js')));
    const surum = JSON.parse(fs.readFileSync(path.join(GAME, 'ui', 'SURUM.json'), 'utf8')), src = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8');
    t('one brand everywhere: tools/ayar.json, game/ui/SURUM.json, Oyun.MARKA (AsteraBurst)', [surum.marka, (src.match(/const MARKA = '([a-z]+)'/) || [])[1]], [AYAR.marka, AYAR.marka]);
    const skin = { aw: ['asteraworks-ui', 'v3'], buns: ['bunsgame-ui', 'v3'], burst: ['asteraburst-ui', 'v1'] }[surum.marka];
    const eski = Object.entries(surum.dosyalar).filter(([rel, h]) => { const kaynak = rel.startsWith('gorunum/') ? path.join(KITS, skin[0], skin[1], rel.slice(8)) : rel.startsWith('ses/') ? path.join(KITS, skin[0], 'ses', rel.slice(4)) : path.join(KITS, 'ui-core', rel); return !fs.existsSync(kaynak) || sha(kaynak) !== h || !fs.existsSync(path.join(GAME, 'ui', rel)) || sha(path.join(GAME, 'ui', rel)) !== h; }).map(x => x[0]);
    ok('game/ui is a byte copy of the current kit (core ' + surum.cekirdek + ', skin ' + surum.gorunum + ' ' + surum.gorunumSurum + ')', eski.length === 0, eski.slice(0, 6));
    const ikiz = fs.readdirSync(GAME).filter(d => /^ui(-[a-z0-9]+)?$/.test(d) && fs.existsSync(path.join(GAME, d, 'gorunum', 'ses'))).map(d => d + '/gorunum/ses');
    ok('UI sounds in one place (game/ui/ses), no second brand folder', ikiz.length === 0 && !fs.readdirSync(GAME).some(d => /^ui-[a-z0-9]+$/.test(d)), ikiz);
    const kitler = JSON.parse(fs.readFileSync(path.join(GAME, 'KITLER.json'), 'utf8')), eski2 = Object.entries(kitler.dosyalar).filter(([rel, h]) => sha(path.join(KITS, rel)) !== h || sha(path.join(GAME, rel)) !== h).map(x => x[0]);
    ok('game/sahne, game/ses, game/rgs are byte copies of the current kits', eski2.length === 0, eski2);
    const a = JSON.stringify(E.playRound('medium', ID.fever)), b = JSON.stringify(E.playRound('medium', ID.fever));
    ok('the engine is deterministic and every book ends with finalWin = payoutMultiplier (8 modes)', a === b && Object.keys(E.MODES).every(m => [1, 2, 3, 50].every(i => { const k = E.playRound(m, i), s = k.events[k.events.length - 1]; return s.type === 'finalWin' && s.win === k.payoutMultiplier; })));
    t('8 modes in the engine: 3 risks, 3 Wide Tulip, Fever, Kakuhen', Object.keys(E.MODES).sort(), ['fever', 'high', 'high_ante', 'kakuhen', 'low', 'low_ante', 'medium', 'medium_ante']);
    ok('test ids found by the engine (event names of math/OLAYLAR.md)', Object.values(ID).every(Boolean), ID);
    const pk = mock.paket;
    ok('demo pack: every mode has ids and every id belongs to a layer', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].every(id => { try { E.katmanOf(m, id); return true; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.fullVerification === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, full: v.fullVerification } : 'no math/validation.json');
    const rp = JSON.parse(fs.readFileSync(path.join(ROOT, 'math', 'report.json'), 'utf8'));
    ok('RTP of every mode in 96.15-96.30 % and max win 10,000x (math/report.json)', Object.values(rp.modes).every(m => m.rtp >= 96.15 && m.rtp <= 96.30 && m.maxWin === 10000), Object.fromEntries(Object.entries(rp.modes).map(([k, m]) => [k, m.rtp])));
    const defs = fs.readdirSync(path.join(GAME, 'assets', 'semboller')).filter(f => f.endsWith('.json')).map(f => path.join(GAME, 'assets', 'semboller', f));
    const kd = spawnSync(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-denetim.js')].concat(defs, [path.join(GAME, 'assets', 'maskot.json')]), { encoding: 'utf8' });
    ok('clip audit: no violation in the pocket, tulip and oyabun clips (kits/sahne/kanit/klip-denetim.js)', kd.status === 0, (kd.stdout || '').split('\n').filter(l => /VIOLATIONS|^\s+- /.test(l)).slice(0, 4).join(' | ') || 'PASS');
    t('every object the stage defines has its file (3 pocket materials, the tulip)', ['CEP_CAM', 'CEP_CELIK', 'CEP_NEON', 'LALE'].filter(s => !defs.some(f => path.basename(f) === s + '.json')), []);
    const oy = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8') + fs.readFileSync(path.join(GAME, 'sahne-oyun.js'), 'utf8');
    ok('no slot words in the game\'s player texts (spin, reel, scatter, free spins, payline)', !/['"`][^'"`]*\b(free spins?|scatters?|reels?|paylines?|spins?)\b[^'"`]*['"`]/i.test(fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')), 'oyun.js');
    ok('no Mystery anywhere in the game (AsteraBurst rule)', !/mystery/i.test(oy.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')));
  },

  async acilis() {
    yeni(); await ac();
    const d = await durum(), s = await sahne(), o = await oyun();
    t('ready on the mock RGS: playable, the AsteraBurst skin of game/ui is loaded', [d.faz, await p.eval('Arayuz.gorunum.son'), await p.eval('window.__UI')], ['oyun', 'burst', 'ui/']);
    t('balance and bet come from the RGS', [d.balance, d.bet, await metin('bar-balance-value'), await metin('bar-bet-value')], [1000 * S, S, '$1,000.00', '$1.00']);
    ok('one WebGL canvas under the shell; no missing texture', await p.eval('document.querySelectorAll("canvas.sahne-tuval").length === 1 && !!Sahne.app.renderer') && s.eksikDoku.length === 0, s.eksikDoku);
    const k = s.oyun.kutu, f = o.bolge.free;
    ok('the machine lies inside the free area the shell reports', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1, { kutu: k, free: f });
    ok('the machine is the main mass: at least 74 % of the window height at 1280x720 (' + (k.h / 720 * 100).toFixed(1) + ' %)', k.h / 720 >= 0.74, k.h / 720);
    ok('the machine is centred horizontally (centre within 3 % of the window centre)', Math.abs(k.x + k.w / 2 - 640) <= 1280 * 0.03, k.x + k.w / 2);
    ok('pockets are readable: each pocket at least 50 px wide (' + k.cep.toFixed(1) + ' px)', k.cep >= 50, k.cep);
    t('the verb DROP on the play button, RISK LOW / MEDIUM / HIGH with MEDIUM picked', [await metin('bar-spin-word'), await metinler('bar-secim-opt'), d.secimMod], ['DROP', ['LOW', 'MEDIUM', 'HIGH'], 'medium']);
    ok('live TOTAL x and BEST are on screen', !!(await metin('canli-x')) && !!(await metin('canli-best')), [await metin('canli-x'), await metin('canli-best')]);
    await sleep(500);
    const yasam = await J('[SahneOyun.cepler.map(c => c.aktor.klip), SahneOyun.lale.klip, SahneOyun.kukla.durum, Sahne.Kukla.uyanikSayisi()]');
    ok('idle life: every pocket and the tulip loop their idle clips, the oyabun is in his idle state', yasam[0].every(c => c === 'idle') && yasam[1] === 'idle' && yasam[2] === 'idle' && yasam[3] >= 10, yasam);
    t('the pockets show the Medium table', await J('SahneOyun.cepler.map(c => c.deger)'), E.T.val.medium.map(v => v / 100));
    const ses = await p.eval('(() => { const d = Ses._debug ? Ses._debug() : null, ev = d && (d.events || d.ev) || {}; return [typeof Kabuk.ses.motor, !!ev.ui_click, !!ev.pin, !!ev.punch, Object.keys(ev).length]; })()');
    ok('sound: one engine for shell and stage; the brand pack and the game pack are both loaded', ses[0] === 'function' && ses[1] && ses[2] && ses[3], ses);
    t('shell told the stage its speed and layout', [o.hiz.length > 0, !!o.bolge, o.basla], [true, true, true]);
    t('no warnings from the shell (brand mix, restricted words)', await J(`${K}.test.uyarilar`), []);
    hataYok();
  },

  // ball paths: every ball of many books ends in its pocket, tulip balls pass the tulip and the others never do; same seed, same path
  async yol() {
    yeni(); await ac();
    const kitaplar = [['medium', ID.kazanc], ['medium', ID.reach], ['medium', ID.fever], ['fever', ID.feverKakuhen], ['kakuhen', ID.kakuhen], ['medium', ID.jackpot], ['high', ID.buyuk]];
    for (const m of ['low', 'medium', 'high']) for (let i = 1; i <= 40; i++) kitaplar.push([m, i]);
    const balls = kitaplar.flatMap(([m, id]) => toplar(kitap(m, id)));
    for (const [w, h] of [[1280, 720], [390, 844]]) {
      await p.size(w, h, false); await kadar(`innerWidth === ${w}`, 4000); await sleep(400);
      const r = await J(`(() => { const G = SahneOyun.geo, B = ${JSON.stringify(balls)}, bad = [], sp = G.sp; let lale = 0, maxAdim = 0, ayni = true;
        const iz = q => JSON.stringify(q.map(d => [d.tip, Math.round(d.x * 10), Math.round(d.y * 10), Math.round(d.t * 1000)]));
        for (const b of B) { const n = SahneOyun.yolCoz(b), m = SahneOyun.yolCoz(b), son = n[n.length - 2];
          if (iz(n) !== iz(m)) ayni = false;
          const pc = G.cep.x[b.cep], laleVar = n.some(d => d.tip === 'lale'); if (laleVar) lale++;
          if (Math.abs(son.x - pc) > 0.5) bad.push(['pocket', b.tohum, b.cep]);
          if (laleVar !== !!b.lale) bad.push(['tulip', b.tohum, b.lale]);
          const pins = n.filter(d => d.tip === 'civi'); for (let i = 1; i < n.length; i++) if (n[i].tip === 'civi' && n[i - 1].tip === 'civi') maxAdim = Math.max(maxAdim, Math.abs(n[i].pin.x - n[i - 1].pin.x) / sp);
          if (pins.length < 4) bad.push(['short', b.tohum]); }
        return { n: B.length, lale, bad: bad.slice(0, 6), nbad: bad.length, ayni, maxAdim: +maxAdim.toFixed(2), duzen: SahneOyun.duzen, satir: G.rows.length }; })()`);
      ok(w + 'x' + h + ' (' + r.duzen + ', ' + r.satir + ' pin rows): all ' + r.n + ' balls end in the book\'s pocket, ' + r.lale + ' tulip balls pass the tulip, no other ball does', r.nbad === 0 && r.n === balls.length, r.bad);
      ok(w + 'x' + h + ': same seed, same path; no bounce longer than 2.6 pin spacings (' + r.maxAdim + ')', r.ayni && r.maxAdim <= 2.6, r);
    }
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
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ' img)', tabs.length >= 5 && im.length >= 6 && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 6));
    const tx = await p.eval(`document.querySelector('[data-ui="rules"]').innerText`);
    const rp = JSON.parse(fs.readFileSync(path.join(ROOT, 'math', 'report.json'), 'utf8'));
    ok('rules: every mode\'s RTP from math/report.json is on the page (96.22%)', Object.values(rp.modes).every(m => tx.includes(m.rtp.toFixed(2) + '%')));
    ok('rules: the pocket table (Low x6 ... High x250), Jackpot floor 300x and the Fever odds are written', /x250/.test(tx) && /x0\.45/.test(tx) && /at least 300x/.test(tx) && tx.includes('1 in ' + Math.round(rp.modes.medium.bonuses.fever.oneIn).toLocaleString('en-US')), tx.slice(0, 200));
    ok('rules: no slot words (spin, reel, scatter, free spins) and no Mystery', !/\b(free spins?|scatters?|reels?|paylines?|mystery)\b/i.test(tx), (tx.match(/\b(free spins?|scatters?|reels?|paylines?|mystery)\b/gi) || []).slice(0, 5));
    ok('rules: the mode table lists the 8 modes of the math (3 risks, 3 Wide Tulip, Fever, Kakuhen)', (await metinler('rules-mode-name')).length === 8, await metinler('rules-mode-name'));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  async tur() {
    yeni({ force: { medium: ID.kayip } }); await ac();
    await spin();
    let d = await durum(), o = await oyun(), s = await sahne();
    t('losing DROP: one play request in mode medium, no end-round, balance = start - bet', [istek('/wallet/play').map(l => l.mode), istek('/wallet/end-round').length, d.balance], [['medium'], 0, 999 * S]);
    t('losing DROP: hooks in order, 5 balls dropped, the oyabun thumped the glass once', [o.kanca, s.oyun.sayac.top, s.oyun.sayac.yumruk], [['spinStart', 'spinEnd', 'final'], 5, 1]);
    const b = kitap('medium', ID.kazanc); mock.ayar({ force: { medium: ID.kazanc } });
    await p.eval('window.__oyun.kanca.length = 0'); await spin();
    d = await durum(); o = await oyun();
    const inis = await J('SahneOyun.inis'), dr = drop(b);
    ok('winning DROP: hooks spinStart, win (one per paying ball), spinEnd, final', o.kanca[0] === 'spinStart' && o.kanca.filter(k => k === 'win').length === dr.balls.filter(x => x.deger > 0).length && eq(o.kanca.slice(-2), ['spinEnd', 'final']), o.kanca);
    t('every ball landed in the book\'s pocket; the tulip balls went through the tulip', [inis.length, cepCoklu(inis.map(x => ({ cep: x[1] }))), inis.filter(x => x[2]).length], [5, cepCoklu(dr.balls), dr.balls.filter(x => x.lale).length]);
    t('the lights show the book\'s lights for each tulip ball', (await J('SahneOyun.isikLog')).map(x => x[1]).sort(), dr.balls.filter(x => x.lale).map(x => x.makara.join('')).sort());
    t('winning DROP: end-round once, balance = RGS, bar WIN = paid amount, live TOTAL = payout x', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value'), await metin('canli-x-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true), xYaz(b.payoutMultiplier)]);
    const r = kitap('medium', ID.reach); mock.ayar({ force: { medium: ID.reach } }); await spin();
    const rb = drop(r).balls.find(x => x.sonuc === 'reach');
    ok('Reach: left = right on the lights (the only tension shown), that ball\'s pocket x5', (await J('SahneOyun.isikLog')).some(x => x[1] === rb.makara.join('') && x[1][0] === x[1][2] && x[1][1] !== x[1][0]) && rb.deger === rb.taban * 5 / 5, rb);
    hataYok();
    // sub-cent payout in full: bet 0.10
    const kb = kitap('medium', ID.kurus);
    yeni({ force: { medium: ID.kurus }, defaultBetLevel: 0.1 * S }); await ac(); await spin();
    const win = kb.payoutMultiplier * 0.1 * S / 100, beklenen = '$' + para(win, true);
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    const bakiye = (await durum()).balance, bBek = '$' + (Math.floor(bakiye / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    t('balance and bet in 2 decimals, cut (' + bBek + ', RGS ' + bakiye / S + ')', [await metin('bar-balance-value'), await metin('bar-bet-value'), bakiye % 10000 !== 0], [bBek, '$0.10', true]);
    ok('BEST shows the session\'s best win in full', (await metin('canli-best-value')) === beklenen, await metin('canli-best-value'));
    hataYok();
  },

  // the risk choice: the next round's mode; the pockets change with it while idle
  async secim() {
    yeni({ force: { low: ID.low, high: ID.high, medium: ID.kayip } }); await ac();
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="0"]'); await sleep(150);
    t('LOW picked: the pockets show the Low table, BET stays $1.00', [await J('SahneOyun.cepler.map(c => c.deger)'), await metin('bar-bet-value'), (await durum()).secimMod], [E.T.val.low.map(v => v / 100), '$1.00', 'low']);
    await spin();
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="2"]'); await sleep(150);
    t('HIGH picked: the pockets show the High table (outer x250)', (await J('SahneOyun.cepler.map(c => c.deger)'))[0], 250);
    await spin();
    t('each DROP is played in the picked risk mode, all at the base bet', istek('/wallet/play').map(l => l.mode + ':' + l.amount), ['low:' + S, 'high:' + S]);
    t('the game heard the picks (oyun.secildi)', (await oyun()).secim.map(x => x.mod), ['low', 'high']);
    t('balance = RGS after the two risk rounds', (await durum()).balance, 998 * S + (kitap('low', ID.low).payoutMultiplier + kitap('high', ID.high).payoutMultiplier) * S / 100);
    hataYok();
  },

  async ante() {
    yeni({ force: { low_ante: ID.anteDusuk, medium_ante: 1, medium: ID.kayip } }); await ac();
    await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="medium_ante"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(150);
    t('Wide Tulip on: it stays on, nothing is played yet, BET shows the round\'s price $1.50', [(await durum()).feature, istek('/wallet/play').length, await metin('bar-bet-value')], ['medium_ante', 0, '$1.50']);
    await p.eval(`${K}.ui.closeAll()`); await spin();
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="0"]'); await sleep(150); await spin();
    t('with Wide Tulip on, every DROP plays the picked risk\'s ante mode at 1.5x (choice stays usable)', istek('/wallet/play').map(l => l.mode), ['medium_ante', 'low_ante']);
    await tikla('bar-buy'); await sleep(100); await spin();
    t('one tap switches it off; the next DROP is a plain Low DROP', [(await durum()).feature, istek('/wallet/play').map(l => l.mode).pop(), await metin('bar-bet-value')], [null, 'low', '$1.00']);
    hataYok();
  },

  async alim() {
    const b = kitap('fever', 1);
    yeni({ force: { fever: 1 } }); await ac();
    await tikla('bar-buy');
    t('feature menu: Wide Tulip (switch), Fever and Kakuhen with prices = bet x price', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')], [true, ['medium_ante:toggle', 'fever:buy', 'kakuhen:buy'], ['$1.50', '$100.00', '$300.00']]);
    await tiklaSec('[data-ui="buy-item"][data-id="fever"] [data-ui="buy-item-action"]');
    t('confirmation before anything is played', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, '$100.00', 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum(), s = await sahne();
    t('Fever played directly: one play in mode fever at the base bet; 20 balls; no DROP; no free-spin card (in-scene)', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), s.oyun.sayac.top, o.kanca.includes('bonusStart'), o.kanca.includes('bonusEnd')], [['fever:' + S], ['fever'], 20, false, false]);
    t('Fever: balance = 1000 - 100 + payout, every Fever wins something', [d.balance, b.payoutMultiplier > 0], [900 * S + b.payoutMultiplier * S / 100, true]);
    hataYok();
  },

  // special rounds inside the scene: Fever from a DROP, Fever -> Kakuhen, bought Kakuhen with its multiplier plaque
  async ozel() {
    let b = kitap('medium', ID.fever);
    yeni({ force: { medium: ID.fever } }); await ac();
    p.eval(`${K}.spin()`);
    ok('Fever from a DROP: the scene changes its look (in-scene, no card)', await kadar('SahneOyun.durum.bonus === "fever"', 30000), await J('SahneOyun.durum'));
    t('Fever: the pockets show the Fever values (Medium table x2), the tulip is held open', [await J('SahneOyun.cepler.map(c => c.deger)'), await J('SahneOyun.lale.klip')], [E.T.val.medium.map(v => v * 2 / 100), 'acik']);
    await bosta();
    let o = await oyun(), d = await durum(), s = await sahne();
    t('Fever from a DROP: 5 + 20 balls, two scene transitions, back to the base look, no bonus hooks', [s.oyun.sayac.top, s.oyun.sayac.gecis, s.oyun.bonus, o.kanca.includes('bonusStart'), o.kanca[o.kanca.length - 1]], [25, 2, null, false, 'final']);
    t('Fever from a DROP: the round total is the book\'s; balance = RGS; live TOTAL closes on it', [o.son.final.win, d.balance, await metin('canli-x-value')], [b.payoutMultiplier, 999 * S + b.payoutMultiplier * S / 100, xYaz(b.payoutMultiplier)]);
    hataYok();
    b = kitap('fever', ID.feverKakuhen);
    yeni({ force: { fever: ID.feverKakuhen }, balance: 10000 * S }); await ac();
    await p.eval(`${K}.eylem('buyAsk', { id: 'fever' })`); await tikla('confirm-ok');
    ok('Fever -> Kakuhen: three gold lights in Fever lead straight into Kakuhen (plaque on the crown)', await kadar('SahneOyun.durum.bonus === "kakuhen" && SahneOyun.plaka.kap.visible', 40000), await J('SahneOyun.durum'));
    await bosta(); o = await oyun(); s = await sahne(); d = await durum();
    t('Fever -> Kakuhen: 40 balls, the look changed three times (in, Kakuhen, out), total = book', [s.oyun.sayac.top, s.oyun.sayac.gecis, o.son.final.win, d.balance], [40, 3, b.payoutMultiplier, 10000 * S - 100 * S + b.payoutMultiplier * S / 100]);
    hataYok();
    b = kitap('kakuhen', ID.kakuhen);
    yeni({ force: { kakuhen: ID.kakuhen }, balance: 10000 * S }); await ac();
    await p.eval(`${K}.eylem('buyAsk', { id: 'kakuhen' })`); await tikla('confirm-ok'); await bosta();
    const kb = b.events.filter(e => e.type === 'bonusBall'), log = await J('SahneOyun.isikLog');
    t('Kakuhen: the plaque counts the book\'s multiplier at every Start entry, in order', log.map(x => x[2]), kb.filter(e => e.ball.lale).map(e => e.ball.carpan));
    t('Kakuhen: three the same lights shown for the uc balls; total = book; balance = RGS', [log.filter(x => x[1][0] === x[1][1] && x[1][1] === x[1][2]).length >= kb.filter(e => e.ball.sonuc === 'uc').length, (await oyun()).son.final.win, (await durum()).balance], [true, b.payoutMultiplier, 10000 * S - 300 * S + b.payoutMultiplier * S / 100]);
    hataYok();
  },

  async jackpot() {
    let b = kitap('medium', ID.jackpot);
    yeni({ force: { medium: ID.jackpot } }); await ac();
    p.eval(`${K}.spin()`);
    ok('Oyabun\'s Jackpot: a gold ball in the DROP, the oyabun kicks the machine', await kadar('Sahne.test.durum().oyun.sayac.tekme === 1', 30000), (await sahne()).oyun.sayac);
    ok('Jackpot: gold light rays behind the machine, pockets x30', await kadar('SahneOyun.durum.bonus === "jackpot"', 10000) && eq(await J('SahneOyun.cepler.map(c => c.deger)'), E.T.val.medium.map(v => v * 30 / 100)), await J('SahneOyun.cepler.map(c => c.deger)'));
    await bosta();
    let s = await sahne(), o = await oyun();
    t('Jackpot: 5 + 15 balls, total = book (at least 300x), balance = RGS', [s.oyun.sayac.top, o.son.final.win, o.son.final.win >= 30000, (await durum()).balance], [20, b.payoutMultiplier, true, 999 * S + b.payoutMultiplier * S / 100]);
    hataYok();
    b = kitap('medium', ID.tamamlama);
    const tam = b.events.find(e => e.type === 'bonusEnd' && e.tamamlama > 0);
    yeni({ force: { medium: ID.tamamlama } }); await ac(); await spin();
    o = await oyun();
    t('Jackpot top-up: the oyabun adds the difference to 300x (written in the rules); total = book', [o.son.final.win, (await durum()).balance, tam.win], [b.payoutMultiplier, 999 * S + b.payoutMultiplier * S / 100, 30000]);
    hataYok();
  },

  async maks() {
    yeni({ force: { kakuhen: ID.maks }, balance: 100000 * S }); await ac();
    await p.eval(`${K}.eylem('buyAsk', { id: 'kakuhen' })`); await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('max win: a natural Kakuhen reaches 10,000x; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.final.win, d.balance], [true, E.WINCAP, 100000 * S - 300 * S + E.WINCAP * S / 100]);
    hataYok();
  },

  async buyuk() {
    const b = kitap('high', ID.buyuk);
    yeni({ force: { high: ID.buyuk } }); await ac({ hizli: 0 });
    await tiklaSec('[data-ui="bar-secim-opt"][data-i="2"]'); await sleep(100);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the shell\'s card opens for a ' + b.payoutMultiplier / 100 + 'x DROP', await kadar(`${K}.ui.isOpen('bigwin')`, 30000));
    const s = await sahne();
    ok('big win: the stage celebrates behind the card (rays + silver balls out of the tray)', s.oyun.kutlama === true && s.oyun.sayac.kutlama === 1, s.oyun.sayac);
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const s2 = await sahne(), d = await durum();
    t('big win: the celebration ends with the card; the amount is the RGS\'s', [s2.oyun.kutlama, d.balance, await metin('bar-win-value')], [false, 999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
  },

  // slam: the play button during a round hurries the rest of it (DROP and a whole Fever)
  async slam() {
    yeni({ force: { medium: ID.kazanc } }); await ac({ sahneHiz: 1 });
    let t0 = Date.now(); await spin(); const tam = Date.now() - t0;
    t0 = Date.now(); p.eval(`${K}.spin()`); await sleep(500); await p.eval(`${K}.dur()`); await bosta(); const kisa = Date.now() - t0;
    let o = await oyun();
    ok('slam on a DROP: the round ends at once (the stage is told once); same pockets', o.slam === 1 && kisa < tam - 500, { tam, kisa, slam: o.slam });
    t('after a slam the clock is back to normal', await J('[Sahne.saat.slamming, Sahne.saat.skipping]'), [false, false]);
    const b = kitap('medium', ID.fever); mock.ayar({ force: { medium: ID.fever } });
    t0 = Date.now(); p.eval(`${K}.spin()`); await kadar('SahneOyun.durum.bonus === "fever"', 30000); await p.eval(`${K}.dur()`); await bosta(); const f = Date.now() - t0;
    o = await oyun();
    ok('slam in a Fever: the rest of the special round hurries (whole round ' + f + ' ms), the payout is not reduced', f < 15000 && o.son.final.win === b.payoutMultiplier, { f, win: o.son.final.win });
    hataYok();
  },

  // round length at real speed: normal 2-6 s, turbo <= 2 s (hizli=1 only skips the shell's own waits)
  async turbo() {
    yeni({ force: { medium: ID.kazanc } }); await ac({ sahneHiz: 1 });
    const sure = async () => { const t0 = Date.now(); await spin(); return Date.now() - t0; };
    const normal = [await sure(), await sure()];
    await tikla('bar-turbo'); await tikla('bar-turbo');
    const turbo = [await sure(), await sure()];
    const o = await oyun();
    fs.mkdirSync(path.join(QA, 'checks'), { recursive: true }); yaz(path.join(QA, 'checks', 'tur-sure.json'), { id: ID.kazanc, normalMs: normal, turboMs: turbo });
    ok('normal DROP takes 2-6 s at real speed (' + normal.join(', ') + ' ms)', normal.every(x => x >= 2000 && x <= 6000), normal);
    ok('turbo: the stage is told the speed and a DROP takes at most 2 s (' + turbo.join(', ') + ' ms)', o.hiz.some(h => h[1] === 2) && turbo.every(x => x <= 2000), { turbo, hiz: o.hiz.slice(-2) });
    await p.eval(`localStorage.clear()`);
    hataYok();
  },

  async otomatik() {
    yeni({ force: { medium: ID.kazanc } }); await ac();
    await p.eval(`${K}.otomatik(3)`); await bosta();
    t('autoplay: three DROPs, three play requests, then idle', [istek('/wallet/play').length, (await oyun()).rounds.length, (await durum()).auto], [3, 3, 0]);
    hataYok();
  },

  async replay() {
    const b = kitap('medium', ID.kazanc);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'medium', event: ID.kazanc, amount: 2 * S, currency: 'USD', sessionID: null });
    t('replay: the card is up before anything plays; six rows', [await acik('replay'), (await oyun()).rounds.length, await J(`[...document.querySelectorAll('[data-ui="replay-row"]')].map(e => e.dataset.row)`)], [true, 0, ['mode', 'bet', 'cost', 'real', 'pm', 'win']]);
    const rows = await metinler('replay-row');
    ok('replay: the amounts are not rounded (win $' + para(b.payoutMultiplier * 2 * S / 100, true) + ')', rows.join(' ').includes(para(b.payoutMultiplier * 2 * S / 100, true)), rows);
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 30000);
    const o = await oyun(), inis = await J('SahneOyun.inis');
    t('replay: the recorded DROP is played on the stage (same pockets), no wallet call', [o.rounds.map(r => r.pm), istek('/wallet/play').length, istek('/wallet/authenticate').length, cepCoklu(inis.map(x => ({ cep: x[1] })))], [[b.payoutMultiplier], 0, 0, cepCoklu(drop(b).balls)]);
    hataYok();
  },

  async social() {
    yeni(); await ac(); const kN = await kuralOlc();
    yeni({ currency: 'XGC' }); await ac({ social: 'true', currency: 'XGC' }); const kS = await kuralOlc();
    const kFark = [], kAlan = ['gorunur', 'blok', 'resim', 'tablo', 'ozellik', 'mod'];
    if (kN.map(x => x.sec).join() !== kS.map(x => x.sec).join()) kFark.push('sections ' + kN.map(x => x.sec).join(',') + ' / ' + kS.map(x => x.sec).join(','));
    for (const n of kN) { const s = kS.find(x => x.sec === n.sec) || {}; if (!s.ad) kFark.push(n.sec + ': no title in social'); for (const a of kAlan) if (n[a] !== s[a]) kFark.push(n.sec + '.' + a + ' ' + n[a] + '/' + s[a]); }
    ok('social: the game info shows the same ' + kN.length + ' sections, pictures, pocket table and mode rows as the normal page', kN.length >= 5 && kFark.length === 0, kFark.length ? kFark.slice(0, 8) : kS.map(x => x.sec + ':' + x.resim + '/' + x.tablo));
    yeni({ currency: 'XGC', force: { medium: ID.kazanc } }); await ac({ social: 'true', currency: 'XGC' });
    await spin();
    t('social mode: the shell finds no restricted word in ANY game text', await J(`${K}.test.uyarilar`), []);
    const r = await J('Kabuk.sosyalTara()');
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), taranan: r.taranan, not: r.not });
    hataYok();
  },

  async boyut() {
    yeni({ force: { medium: ID.kazanc } }); await ac();
    for (const [w, h, lay] of [[390, 844, 'port'], [400, 225, 'land'], [1920, 1080, 'land'], [1280, 720, 'land']]) {
      const tuttu = (await p.size(w, h, false)) !== false && await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000); await sleep(400);
      ok(w + 'x' + h + ': the window size took effect', tuttu && await p.eval(`innerWidth === ${w} && innerHeight === ${h}`), await J('[innerWidth, innerHeight]'));
      const o = await oyun(), k = (await sahne()).oyun.kutu, f = o.bolge.free, du = await J('SahneOyun.duzen');
      ok(w + 'x' + h + ': the ' + du + ' machine follows the free area; nothing scrolls', du === lay && k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1 && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { du, kutu: [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round) });
    }
    await spin();
    ok('a DROP still plays after the resizes (portrait and back)', (await oyun()).rounds.length === 1);
    hataYok();
  },

  // Engine's own self-check (orkestra/burst/ai-review/prompt.md) run against the real game: currencies [219], dynamic bet levels [242],
  // zero balance [222], space bar [228], autoplay confirmation [104], lang fallback [240], invalid rgs_url [274], social replay at 400x225
  // [188, 243], no external host and no Stake Engine loader [275] (qa/AI-REVIEW.md cites these lines)
  async inceleme() {
    const PARA = { USD: '$', EUR: '€', CAD: 'CA$', MXN: 'MX$', JPY: '¥', USDT: 'USDT', BTC: 'BTC', XSC: 'SC', XGC: 'GC' };
    const kb = kitap('medium', ID.kazanc);
    for (const [cur, sem] of Object.entries(PARA)) {
      const soc = cur === 'XSC' || cur === 'XGC';
      yeni({ currency: cur, force: { medium: ID.kazanc } }); await ac(soc ? { currency: cur, social: 'true' } : { currency: cur }); await spin();
      const bal = await metin('bar-balance-value'), bet = await metin('bar-bet-value'), win = await metin('bar-win-value');
      const dolar = cur !== 'USD' && !['CAD', 'MXN'].includes(cur) && [bal, bet, win].some(x => /\$/.test(x || ''));
      const des = cur === 'JPY' ? !/[.,]\d/.test((bet || '').replace(/,(?=\d{3})/g, '')) : cur === 'BTC' ? /\d\.\d{6}/.test(bet || '') :      // Engine's table: BTC 6 decimals (kit money.js fixed 1 Dec)
                   /\d\.\d{2}/.test(bet || '');
      ok('[219] ' + cur + ': balance, bet and win show ' + sem + ' with the right decimals (' + [bal, bet, win].join(' | ') + ')', [bal, bet, win].every(x => x && x.includes(sem)) && !dolar && des && (await durum()).balance === 999 * S + kb.payoutMultiplier * S / 100, [bal, bet, win]);
    }
    hataYok();
    yeni({ betLevels: [1, 1.5, 2].map(v => v * S), minBet: 1 * S, maxBet: 2 * S, stepBet: 0.5 * S, defaultBetLevel: 1.5 * S, force: { medium: ID.kayip } }); await ac();
    const b0 = await metin('bar-bet-value'); await p.eval(`${K}.eylem('betUp')`); await p.eval(`${K}.eylem('betUp')`); const b1 = await metin('bar-bet-value');
    await p.eval(`${K}.eylem('betDown')`); await p.eval(`${K}.eylem('betDown')`); await p.eval(`${K}.eylem('betDown')`); const b2 = await metin('bar-bet-value');
    await spin();
    t('[242] bet levels come from authenticate: opens on defaultBetLevel, stops at both ends, sends only listed levels', [b0, b1, b2, istek('/wallet/play').map(l => l.amount)], ['$1.50', '$2.00', '$1.00', [1 * S]]);
    yeni({ balance: 0, force: { medium: ID.kazanc } }); await ac();
    await p.eval(`${K}.spin()`); await sleep(400); await p.eval(`${K}.eylem('buyAsk', { id: 'fever' })`); await sleep(300); await p.eval(`${K}.ui.closeAll()`);
    ok('[222] zero balance: no /wallet/play leaves the browser (DROP, Fever) and the player is told', istek('/wallet/play').length === 0 && !!(await p.eval(`(document.querySelector('[data-ui="toast"]') || {}).textContent || ''`)), istek('/wallet/play').length);
    yeni({ force: { medium: ID.kayip } }); await ac();
    await p.key('Space', ' '); await bosta();
    t('[228] the space bar plays one round', istek('/wallet/play').length, 1);
    await p.eval(`${K}.eylem('auto')`); await sleep(300);
    t('[104] one press of autoplay opens its panel and plays nothing', [await acik('auto'), istek('/wallet/play').length], [true, 1]);
    await p.eval(`${K}.ui.closeAll()`);
    yeni(); await ac({ lang: 'zz' });
    const tx = await p.eval('document.body.innerText');
    ok('[240] lang=zz: loads in English, no key, undefined, NaN or {placeholder}', (await durum()).faz === 'oyun' && !/undefined|NaN|\{\w+\}|\b[a-z]+\.[a-z]+\.[a-z]+\b/.test(tx) && /BALANCE/i.test(tx), tx.slice(0, 160));
    yeni(); await ac({ rgs_url: 'example.com' }, { bekle: `window.__hazir || window.__hata || (Kabuk.son && Kabuk.son.durum().faz === 'hata')` });
    await kadar(`Kabuk.son && Kabuk.son.durum().faz === 'hata'`, 30000);
    ok('[274] rgs_url=example.com: a clear error, nothing played, no call reaches the real RGS', (await durum()).faz === 'hata' && istek('/wallet/authenticate').length === 0, await durum().then(d => d.faz));
    p.errors.length = 0;
    await p.size(400, 225, false); await kadar('innerWidth === 400', 4000);
    yeni({ currency: 'XSC' }); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'fever', event: 1, amount: 1 * S, currency: 'XSC', social: 'true', sessionID: null });
    const rtx = await p.eval(`document.querySelector('[data-ui="replay"]').innerText`), bad = await J(`Arayuz.metin.findRestricted(${JSON.stringify(rtx)})`);
    ok('[188][174][243] social replay at 400x225: no restricted word, no "$", cost 100.00 SC shown, no scroll', bad.length === 0 && !/\$/.test(rtx) && /100\.00 SC/.test(rtx) && await p.eval('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'), { bad, rtx: rtx.replace(/\s+/g, ' ').slice(0, 200) });
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 60000);
    ok('[171][173] the replay plays the Fever round, no wallet call, then offers to watch again', istek('/wallet/play').length === 0 && (await oyun()).rounds[0].pm === kitap('fever', 1).payoutMultiplier && await acik('replay'), (await oyun()).rounds);
    await p.size(1280, 720, false);
    const dosyalar = []; const gez = d => { for (const f of fs.readdirSync(d)) { const q = path.join(d, f); if (fs.statSync(q).isDirectory()) gez(q); else if (/\.(js|html|css|json)$/.test(f) && !/sahne[\/]lib/.test(q) && !/[\/]denetim[\/]/.test(q)) dosyalar.push(q); } }; gez(GAME);
    const dis = dosyalar.filter(f => { const x = fs.readFileSync(f, 'utf8'); return /(src|href)\s*=\s*["']https?:|fetch\(\s*["']https?:/i.test(x) || /url\(\s*["']?https?:/.test(x); }).map(f => path.relative(GAME, f));
    const loader = dosyalar.filter(f => /powered by stake|engine-?loader|stake-?engine.*loader/i.test(fs.readFileSync(f, 'utf8'))).map(f => path.relative(GAME, f));
    ok('static files only and no "Powered by Stake Engine" loader [275]', dis.length === 0 && loader.length === 0, { dis, loader });
    hataYok();
  },

  async hata() {
    const b = kitap('medium', ID.kazanc);
    yeni({ force: { medium: ID.kazanc } }); await ac({ patla: 1 });
    await spin();
    const d = await durum();
    t('the stage breaks mid-round: the round is still closed at the RGS and paid', [d.fatal || null, istek('/wallet/end-round').length, d.balance], [null, 1, 999 * S + b.payoutMultiplier * S / 100]);
    p.errors.length = 0;
    yeni({ failPlay: 'ERR_IPB', force: { medium: ID.kazanc } }); await ac(); await spin();
    t('a refused play is not sent again and nothing is played', [istek('/wallet/play').length, (await oyun()).rounds.length], [1, 0]);
    p.errors.length = 0;
  },

  async temizlik() {
    yeni({ force: { medium: ID.fever } }); await ac();
    await spin(); mock.ayar({ force: { medium: ID.kazanc } }); for (let i = 0; i < 4; i++) await spin();
    await sleep(600);
    const s = await sahne(), e = await J('Sahne.Efekt.durum()'), u = await p.eval('Sahne.Kukla.uyanikSayisi()');
    ok('after five rounds: no ball, no particle left; awake actors bounded; base look', s.oyun.toplar === 0 && e.parcacik === 0 && u <= 30 && s.oyun.bonus === null, { toplar: s.oyun.toplar, parcacik: e.parcacik, etkin: e.etkin, uyanik: u });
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
  const hedef = path.join(QA, 'checks', tam ? 'checks.json' : 'checks-kismi.json');
  yaz(hedef, Object.assign({ _meta: meta }, sonuc));
  if (tam && mock && mock.sunulan) yaz(path.join(QA, 'checks', 'sunulan.json'), [...mock.sunulan].sort());
  yaz(path.join(QA, 'checks', tam ? 'ozet.txt' : 'ozet-kismi.txt'), `checks  ${meta.tarih}  brand ${meta.marka}  ${tam ? 'full run' : 'groups: ' + sec.join(' ')}\n${n} checks, ${kalan} failed, ${meta.sure} s\n\n` + Object.entries(sonuc).filter(([, v]) => !v.pass).map(([k, v]) => 'FAIL ' + k + '  ' + v.note).join('\n') + '\n');
  console.log(`\n${n} checks, ${kalan} failed (${meta.sure} s)  ${hedef}`);
  process.exit(code || (kalan ? 1 : 0));
})();
