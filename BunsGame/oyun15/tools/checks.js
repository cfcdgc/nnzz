#!/usr/bin/env node
/* Behaviour checks of the game on its mock RGS, on the REAL stage, in fast mode (hizli=1, giris=0, mute=1, sahneHiz=6).
     node tools/checks.js [group ...] [--port 8682] [--yavas]
   Groups: kurulum ses acilis tur altsent sayim beklenti bonus skip slam turbo otomatik alim onejug mystery ante replay social sosyal buyuk betmod kart kademe kurallar dokun maks boyut dikey maskot hata temizlik
   (copied from BunsGame/oyun11 Rat Knotwork and adapted to Alligator Distillery: the copper still's window, lid and pressure gauge)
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
const para = (atomik, win) => (atomik / S).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: win ? 4 : 2 });
// ids with a wanted shape (deterministic engine; never a random spin loop)
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const ROWS = E.ROWS0, COLS = E.COLS, MAXR = E.MAXR, ac0 = b => b.events.find(e => e.type === 'reveal');
const ilkBeklenti = b => { const s = ac0(b).board; let n = 0; for (let c = 0; c < COLS; c++) { n += s[c].filter(x => x === 'S').length; if (n >= 2) return c < COLS - 1; } return false; };
const kindVar = (b, k) => b.events.some(e => e.type === 'fsTrigger' && e.kind === k);
const ID = {
  kayip: kimlikBul('base', b => b.payoutMultiplier === 0),
  kazanc: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000),
  kurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier % 10 === 5),                    // bet 0.10 pays a sub-cent amount
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000, 200000),               // 20x without a bonus
  carpan: kimlikBul('base', b => sade(b) && b.events.filter(e => e.type === 'boil' && e.newRow).length >= 1 && b.payoutMultiplier < 2000),
  beklenti: kimlikBul('base', b => sade(b) && ilkBeklenti(b), 40000),
  bonus: kimlikBul('base', b => !sade(b) && b.payoutMultiplier < 2000 && !b.events.some(e => e.type === 'retrigger')),
  bonusBuyuk: kimlikBul('base', b => !sade(b) && b.payoutMultiplier >= 5000 && b.payoutMultiplier < E.WINCAP),
  uzun: kimlikBul('base', b => b.events.some(e => e.type === 'retrigger')),
  maks: kimlikBul('fullboil', b => b.payoutMultiplier === E.WINCAP, 40000),
  onejug: kimlikBul('onejug', b => b.payoutMultiplier < 3000),
  myHundred: kimlikBul('mystery', b => kindVar(b, 'hundred') && b.payoutMultiplier < E.WINCAP),
  myBoil: kimlikBul('mystery', b => kindVar(b, 'boil') && b.payoutMultiplier < E.WINCAP),
  myBayou: kimlikBul('mystery', b => kindVar(b, 'bayou') && b.payoutMultiplier < E.WINCAP),
  sayim: kimlikBul('base', b => sade(b) && b.events.some(e => e.type === 'boil') && b.payoutMultiplier >= 2000 && b.payoutMultiplier % 10 === 5, 200000),   // bet 0.10: a sub-cent BIG win counted by the sign
  fullboil: kimlikBul('fullboil', b => b.payoutMultiplier < 3000),
  anteKayip: kimlikBul('ante', b => b.payoutMultiplier === 0),
  buyukKurus: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2000 && b.payoutMultiplier % 10 === 5, 200000),   // bet 0.10: a sub-cent BIG win
  epik: kimlikBul('onejug', b => b.payoutMultiplier >= 20000 && b.payoutMultiplier < E.WINCAP),                          // count passes BIG -> MEGA -> EPIC
};
const kitap = (mode, id) => E.playRound(mode, id);
// the board a book leaves on screen: the last reveal followed through its tumbles and lid lifts (math/OLAYLAR.md). Cells are
// in the 8-row window (open rows MAXR-rows..MAXR-1); a lid lift puts the new row on top. In the base game the still cools back
// after the spin: the window closes to 7x6 and keeps the bottom six rows (oyun = false keeps the bonus's last window).
function sonTahta(b, kapanir) {
  let t = null, kalkan = new Set(), R = ROWS;
  for (const e of b.events) {
    if (e.type === 'reveal') { t = e.board.map(c => c.slice()); R = e.rows; kalkan = new Set(); }
    else if (e.type === 'win') kalkan = new Set(e.clusters.flatMap(k => k.cells.map(h => h[0] * R + h[1] - (MAXR - R))));
    else if (e.type === 'tumble') { t = t.map((col, c) => (e.drop[c] || []).concat(col.filter((id, r) => !kalkan.has(c * R + r)))); kalkan = new Set(); }
    else if (e.type === 'boil' && e.newRow && e.rows > R) { t = t.map((col, c) => [e.newRow[c]].concat(col)); R = e.rows; }
  }
  return kapanir === false ? t : t.map(col => col.slice(col.length - ROWS));
}
const satinAl = async (id) => { await tikla('bar-buy'); await tiklaSec('[data-ui="buy-item"][data-id="' + id + '"] [data-ui="buy-item-action"]'); await tikla('confirm-ok'); await sleep(200); };

const PARA = atomik => '$' + para(atomik, true);
// ---------- ui-core 0.2.5 (owner, 28 Nov 2026): the cards dim the WHOLE screen (the bar strip too) and nothing of the
// stage or of the particles passes in front of a card. Measured on real screenshots: the same frame is shot with the card
// open (A) and with the card's moment hidden for two frames (B); the dim factor A/B of the bar strip must match the dim
// factor of the strip just above it (an undimmed strip would read ~1.0 against ~0.4).
const zlib = require('zlib');
function pngOku(file) {
  const b = fs.readFileSync(file); let o = 8, w = 0, h = 0, ct = 0, idat = [];
  while (o < b.length) { const n = b.readUInt32BE(o), tip = b.toString('ascii', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + n);
    if (tip === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12]) throw new Error('png: only 8-bit, non-interlaced'); }
    else if (tip === 'IDAT') idat.push(d); else if (tip === 'IEND') break; o += 12 + n; }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0; if (!bpp) throw new Error('png: colour type ' + ct);
  const raw = zlib.inflateSync(Buffer.concat(idat)), st = w * bpp, px = Buffer.alloc(w * h * bpp);
  for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)], s = y * (st + 1) + 1, r = y * st;
    for (let x = 0; x < st; x++) { const a = x >= bpp ? px[r + x - bpp] : 0, u = y ? px[r - st + x] : 0, c = x >= bpp && y ? px[r - st + x - bpp] : 0, v = raw[s + x];
      let p; if (f === 0) p = v; else if (f === 1) p = v + a; else if (f === 2) p = v + u; else if (f === 3) p = v + ((a + u) >> 1); else { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); p = v + (pa <= pb && pa <= pc ? a : pb <= pc ? u : c); }
      px[r + x] = p & 255; } }
  return { w, h, L: (x, y) => { const i = (y * w + x) * bpp; return 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; } };
}
// in the page: paint order of two elements (> 0: a paints over b), from the stacking contexts on the way to their common ancestor
const BOYA = `window.__boya = (a, b) => {
  const yol = e => { const L = []; for (let x = e; x && x.nodeType === 1; x = x.parentElement) L.unshift(x); return L; };
  const baglam = e => { const c = getComputedStyle(e); return (c.position !== 'static' && c.zIndex !== 'auto') || c.position === 'fixed' || c.position === 'sticky' || +c.opacity < 1 || c.transform !== 'none' || c.filter !== 'none' || c.isolation === 'isolate' || c.mixBlendMode !== 'normal'; };
  const z = (L, i) => { for (let k = i; k < L.length; k++) if (baglam(L[k])) { const v = parseInt(getComputedStyle(L[k]).zIndex, 10); return isNaN(v) ? 0 : v; } return getComputedStyle(L[i]).position !== 'static' ? 0 : -0.5; };
  const A = yol(a), B = yol(b); let i = 0; while (i < A.length && i < B.length && A[i] === B[i]) i++;
  if (i === A.length) return -1; if (i === B.length) return 1;
  const za = z(A, i), zb = z(B, i); if (za !== zb) return za - zb;
  return A[i].compareDocumentPosition(B[i]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1; };`;
// one open card, measured at the current size: { katman, alan, oran, dosya }
async function kartOlc(ad, kare) {
  await p.eval(BOYA);
  const k = await J(`(() => { const m = document.querySelector('[data-ui="${ad}"]'), bar = document.querySelector('[data-ui="bar"]'), W = innerWidth, H = innerHeight;
    if (!m || m.hidden) return { yok: true };
    const zb = parseFloat(getComputedStyle(document.querySelector('[data-ui="root"]')).getPropertyValue('--ui-zone-b')) || 0;
    const icerik = [...m.children].filter(c => !c.hasAttribute('data-ui-deco') && c.dataset.ui !== 'fx');
    const kutu = icerik.map(c => c.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0).map(r => [r.left, r.top, r.right, r.bottom].map(Math.round));
    const tuvaller = [...document.querySelectorAll('canvas')].map(c => ({ ad: c.dataset.ui || c.className || 'canvas', icte: m.contains(c),
      ustte: m.contains(c) ? icerik.filter(x => !x.contains(c)).some(x => __boya(c, x) > 0) : __boya(c, m) > 0 }));
    // hit test over the bar strip: every point must land on the card's moment (its dim), none on the bar
    const br = bar.getBoundingClientRect(), y0 = Math.max(0, Math.min(H - 8, Math.round(Math.min(br.top, H - zb)))), delik = [];
    for (let y = y0 + 1; y < H; y += Math.max(3, Math.round((H - y0) / 6))) for (let x = 1; x < W; x += Math.max(4, Math.round(W / 40))) { const e = document.elementFromPoint(x, y); if (!e || !m.contains(e)) delik.push([x, y, e ? (e.dataset.ui || e.tagName) : null]); }
    return { W, H, zb, y0, barUstte: __boya(bar, m) > 0, kutu, tuvaller, delik: delik.slice(0, 6), delikSayi: delik.length }; })()`);
  if (k.yok) return { yok: true };
  const fa = path.join(process.env.TMP, 'kart-a.png'), fb = path.join(process.env.TMP, 'kart-b.png');
  // the frame as the player sees it (kept as evidence), then A and B with the card's particles hidden in both (they fly over the
  // dim on purpose: the card's own celebration) so that the two shots differ by the dim only
  if (kare) await p.shot(kare);
  const iki = `new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`;
  // the stage is held on one frame for the pair (its coin rain behind the dim would otherwise move between the shots)
  await p.eval(`(Sahne.app.__render = Sahne.app.render, Sahne.app.render = () => {}, document.querySelector('[data-ui="fx"]').style.visibility = 'hidden', ${iki})`);
  await p.shot(fa);
  await p.eval(`(document.querySelector('[data-ui="${ad}"]').style.visibility = 'hidden', ${iki})`);
  await p.shot(fb);
  await p.eval(`(document.querySelector('[data-ui="${ad}"]').style.visibility = '', document.querySelector('[data-ui="fx"]').style.visibility = '', Sahne.app.render = Sahne.app.__render, true)`);
  const A_ = pngOku(fa), B_ = pngOku(fb), sx = A_.w / k.W, sy = A_.h / k.H;
  const icinde = (x, y) => k.kutu.some(r => x >= r[0] - 6 && x <= r[2] + 6 && y >= r[1] - 6 && y <= r[3] + 6);
  // cells of 16 x 8 css px: dim factor A/B per cell (cells too dark in B to read, or under the card's own content, skipped)
  const bant = k.H - k.y0, alt0 = k.H - bant, ust0 = Math.max(0, alt0 - Math.min(bant, 90));
  const hucre = (y0, y1) => { const out = []; for (let y = y0; y + 4 <= y1; y += 8) for (let x = 0; x + 8 <= k.W; x += 16) {
    if (icinde(x + 8, y + 4)) continue; let a = 0, b = 0, n = 0;
    for (let yy = y; yy < Math.min(y1, y + 8); yy += 2) for (let xx = x; xx < Math.min(k.W, x + 16); xx += 2) { const X = Math.min(A_.w - 1, Math.round(xx * sx)), Y = Math.min(A_.h - 1, Math.round(yy * sy)); a += A_.L(X, Y); b += B_.L(X, Y); n++; }
    if (b / n >= 14) out.push(a / b); } return out.sort((u, v) => u - v); };
  const med = L => L.length ? L[L.length >> 1] : null, alt = hucre(alt0, k.H), ust = hucre(ust0, alt0);
  const mAlt = med(alt), mUst = med(ust), esik = (mUst == null ? 0.85 : mUst) + 0.22;
  const acik = alt.filter(r => r > Math.max(esik, 0.9)).length;
  return { katman: k, bant, oran: { alt: mAlt && +mAlt.toFixed(3), ust: mUst && +mUst.toFixed(3), hucre: alt.length, acik } };
}
// the verdicts for one card at one size
function kartYargi(ad, boy, r) {
  if (r.yok) { ok(ad + ' ' + boy + ': the card is open', false, 'not open'); return; }
  const k = r.katman, o = r.oran;
  ok(ad + ' ' + boy + ': the dim covers the bar strip (every point of the strip hits the card, the bar paints under it)', !k.barUstte && k.delikSayi === 0, { bar: k.barUstte, delik: k.delik, zb: k.zb });
  ok(ad + ' ' + boy + ': no canvas (stage, particles) paints over the card or outside its dim', k.tuvaller.every(c => !c.ustte), k.tuvaller);
  ok(ad + ' ' + boy + ': screenshot: the bar strip is dimmed like the strip above it (no undimmed band)', o.alt != null && o.ust != null && o.alt <= 0.85 && Math.abs(o.alt - o.ust) <= 0.15 && o.acik <= Math.max(1, Math.round(o.hucre * 0.03)), Object.assign({ bant: r.bant }, o));
}
const KART_BOY = [[1280, 720], [720, 1280], [390, 844]];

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
    ok('demo pack: every mode has ids and every id plays', !!pk && Object.keys(E.MODES).every(m => pk.modes[m] && pk.modes[m].length > 100 && pk.modes[m].slice(0, 40).every(id => { try { return E.playRound(m, id).events.length > 1; } catch (e) { return false; } })));
    const vf = path.join(ROOT, 'math', 'validation.json'), v = fs.existsSync(vf) ? JSON.parse(fs.readFileSync(vf, 'utf8')) : null;
    ok('math verification passed for this engine (node math/verify.js)', !!v && v.passed === true && v.engineSha256 === sha(path.join(ROOT, 'engine.js')), v ? { passed: v.passed, sha: (v.engineSha256 || '').slice(0, 12) } : 'no math/validation.json');
    const SD = path.join(GAME, 'assets', 'semboller'), defs = fs.readdirSync(SD).filter(f => f.endsWith('.json')).map(f => path.join(SD, f));
    const kd = spawnSync(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-denetim.js')].concat(defs, [path.join(GAME, 'assets', 'maskot.json')]), { encoding: 'utf8' });
    ok('clip audit: no violation in the symbol and alligator clips (kits/sahne/kanit/klip-denetim.js)', kd.status === 0, (kd.stdout || '').split('\n').filter(l => /VIOLATIONS|^\s+- .*(win|land):/.test(l)).slice(0, 4).join(' | ') || 'PASS');
    t('every engine symbol has a definition', E.SYMBOLS.filter(s => !defs.some(f => path.basename(f) === s + '.json')), []);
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
    ok('the composition (logo | gauge | still | alligator) lies inside the free area the shell reports', k.x >= f.x - 1 && k.y >= f.y - 1 && k.x + k.w <= f.x + f.w + 1 && k.y + k.h <= f.y + f.h + 1, { kutu: k, free: f });
    ok('16:9: the still with its frame takes >= 74 % of the height (DALGA3-4 C.4, chef note 1)', k.tahta.h / 720 >= 0.74, { tahtaCerceve: (k.tahta.h / 720 * 100).toFixed(1) + ' %' });
    ok('16:9: the base 7x6 window fills the height: cells at least 84 px at 1280x720 (chef 4 Dec)', k.rows === 6 && k.hucre >= 84, { hucre: +k.hucre.toFixed(1), rows: k.rows });
    const kr = s.oyun.kral;
    ok('16:9: the alligator is whole on screen (hat to feet), above the bar', kr.y >= 0 && kr.x >= 0 && kr.x + kr.w <= 1280 && kr.y + kr.h <= f.y + f.h + 1, { kral: [kr.x, kr.y, kr.w, kr.h].map(Math.round), free: f });
    ok('the 7x8 window and the still do not reach into the bar', k.tahta.y + k.tahta.h <= f.y + f.h + 1 && k.izgara.y + k.izgara.h <= f.y + f.h + 1, { tahtaAlt: k.tahta.y + k.tahta.h, free: f.y + f.h });
    t('a full board of symbol actors', await p.eval('SahneOyun.tahta.tahta().flat().filter(Boolean).length'), COLS * ROWS);
    await sleep(1500);
    const yasam = await p.eval('new Promise(r => { const g = new Set(); const t0 = Date.now(); const i = setInterval(() => { for (let c = 0; c < 7; c++) for (let q = 0; q < 6; q++) { const a = SahneOyun.tahta.aktor(c, q); if (a && a.klip === "idle") g.add(c + "," + q); } if (Date.now() - t0 > 2500) { clearInterval(i); r([g.size, SahneOyun.maskot.durum, Sahne.test.durum().oyun.sayac.bosta]); } }, 50); })');
    ok('idle life: symbols take turns playing their idle clip (one at a time, never all at once), the alligator is in his idle', yasam[0] >= 3 && /^idle|^kavanoz|^sniff/.test(yasam[1]), yasam);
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
    const b = kitap('base', ID.kazanc), adim = b.events.filter(e => e.type === 'win').length; mock.ayar({ force: { base: ID.kazanc } });
    await p.eval('window.__oyun.kanca.length = 0'); await spin();
    d = await durum(); o = await oyun();
    t('winning spin: hooks in order (one win per winning step), the round total reaches the shell', [o.kanca, o.son.win.total, o.son.final.win], [['spinStart'].concat(Array(adim).fill('win'), ['spinEnd', 'final']), b.payoutMultiplier, b.payoutMultiplier]);
    t('winning spin: end-round sent once, balance = RGS, the bar shows the paid amount', [istek('/wallet/end-round').length, d.balance, await metin('bar-win-value')], [1, 998 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    t('the board shows the book\'s last board (opening drop followed through its tumbles)', await p.eval('SahneOyun.tahta.tahta()'), sonTahta(b));
    // a Pressure Boil spin: every boil event turns the valve, the needle climbs a notch, the lid lifts a row; after the spin the still cools
    const m = kitap('base', ID.carpan), s0 = (await sahne()).oyun.sayac;
    await p.eval(`window.__pk = { rows: 0, pressure: 0 }; (function f() { const d = Sahne.test.durum().oyun; window.__pk.rows = Math.max(window.__pk.rows, d.rows); window.__pk.pressure = Math.max(window.__pk.pressure, d.pressure); if (!window.__pkDur) requestAnimationFrame(f); })()`);
    mock.ayar({ force: { base: ID.carpan } }); await spin(); await p.eval('window.__pkDur = true');
    const so = (await sahne()).oyun, kay = m.events.filter(e => e.type === 'boil'), kap = kay.filter(e => e.newRow).length, adim2 = m.events.filter(e => e.type === 'win').length, pk = await J('window.__pk');
    t('Pressure Boil spin: one needle notch per boil (' + kay.length + '), one lid lift per new row (' + kap + '), one stamp per winning step (' + adim2 + ')', [so.sayac.ibre - s0.ibre >= kay.length, so.sayac.kapak - s0.kapak >= kap, so.sayac.damga - s0.damga], [true, true, adim2]);
    t('Pressure Boil spin: the window opened to the book\'s rows and the gauge reached its pressure', [pk.rows, pk.pressure], [kay[kay.length - 1].rows, kay[kay.length - 1].pressure]);
    t('base game: after the spin the still cools (7x6, gauge x1)', [so.rows, so.pressure, so.proof, so.sayac.sogu - s0.sogu >= 1], [6, 0, 1, true]);
    // owner 2 Dec night ("after the spin it stays on like lines"): outlines, labels and the dimming go out by themselves (<= ~2 s)
    ok('after the spin: the cluster marks, labels and the dimming go out by themselves', await kadar('(() => { const d = SahneOyun.tahta.durum(); return d.iz === 0 && d.karartilan === 0 && d.etiket === 0 && d.kazanan === 0; })()', 3000), await J('SahneOyun.tahta.durum()'));
    ok('the fade ran to its end (sondur -> sonen)', await kadar('(SahneOyun.sayac.sonen || 0) >= 1', 3000), await J('[SahneOyun.sayac.sondur, SahneOyun.sayac.sonen]'));
    hataYok();
    // sub-cent payout in full: bet 0.10, a multiplier ending in 5 hundredths
    const kb = kitap('base', ID.kurus);
    yeni({ force: { base: ID.kurus }, defaultBetLevel: 0.1 * S }); await ac(); await spin();
    const beklenen = '$' + (kb.payoutMultiplier / 1000).toFixed(3);
    t('sub-cent win shown with every decimal the RGS pays (' + beklenen + ')', await metin('bar-win-value'), beklenen);
    hataYok();
  },

  // ---- sub-cent amounts in full (Stake: $0.145 never $0.14): bar win, balance (kit 0.2.6+: 2 decimals, cut), big-win card,
  //      replay card and replay bar at bet 0.10. Expected text is built here from the atomic amount (not by the kit's formatter).
  async altsent() {
    const kb = kitap('base', ID.kurus), kk = kitap('base', ID.buyukKurus), tam = pm => '$' + (pm / 1000).toFixed(3);
    const tamBak = a => { if (KIT026) return '$' + (Math.floor(a / 10000) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); const f = String(a % S).padStart(6, '0').slice(0, 4).replace(/0+$/, ''); return '$' + Math.floor(a / S).toLocaleString('en-US') + '.' + (f.length < 2 ? f.padEnd(2, '0') : f); };
    yeni({ force: { base: ID.kurus }, defaultBetLevel: 0.1 * S }); await ac(); await spin();
    let bal = 1000 * S - 0.1 * S + kb.payoutMultiplier * S / 1000;
    t('bet 0.10, ' + kb.payoutMultiplier / 100 + 'x: the bar win shows every decimal the RGS pays', [await metin('bar-win-value'), (await durum()).balance], [tam(kb.payoutMultiplier), bal]);
    t('the bar BALANCE (' + (bal / S) + ' -> ' + tamBak(bal) + (KIT026 ? ', 2 decimals, cut' : ', every RGS decimal') + ', kit ' + KIT_SURUM + ') and the bet ($0.10)', [await metin('bar-balance-value'), await metin('bar-bet-value')], [tamBak(bal), '$0.10']);
    mock.ayar({ force: { base: ID.buyukKurus } }); await ac({ hizli: 0 }); await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('sub-cent BIG win: the card opens', await kadar(`${K}.ui.isOpen('bigwin')`, 60000));
    const kart = await kadar(`(() => { const e = document.querySelector('[data-ui="bigwin-amount"]'); return !!e && ${OKU}(e).replace(/\\s+/g, '') === ${JSON.stringify(tam(kk.payoutMultiplier))}; })()`, 20000);
    ok('the big-win card ends on the full sub-cent amount (' + tam(kk.payoutMultiplier) + ')', kart, await metin('bigwin-amount'));
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    bal = 1000 * S - 0.1 * S + kk.payoutMultiplier * S / 1000;
    { const man = n => Object.keys(JSON.parse(fs.readFileSync(path.join(GAME, n), 'utf8')).events), VAR = new Set(man('assets/ses/manifest.json').concat(man('ui/ses/manifest.json')));
      const sl = (await oyun()).sesler, cal = Object.keys(sl);
      ok('big-win round: every sound played is in a pack; the card\'s count end (kit sayimBitti) plays the game\'s count_end', cal.every(a => VAR.has(a)) && (sl.count_end || 0) >= 1, { yok: cal.filter(a => !VAR.has(a)), count_end: sl.count_end || 0 }); }
    t('after the card: bar win and BALANCE in full, balance = RGS', [await metin('bar-win-value'), await metin('bar-balance-value'), (await durum()).balance], [tam(kk.payoutMultiplier), tamBak(bal), bal]);
    yeni(); await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID.kurus, amount: 0.1 * S, currency: 'USD', sessionID: null });
    const satir = () => J(`Object.fromEntries([...document.querySelectorAll('[data-ui="replay-row"]')].map(e => [e.dataset.row, e.querySelector('[data-ui="replay-row-value"]').textContent.trim()]))`);
    const r0 = await satir();
    await tikla('replay-start'); await kadar(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 40000);
    const r1 = await satir();
    t('replay at 0.10: card bet and win rows, bar win after the round, all in full', [r0.bet, r0.win, r1.win, await metin('bar-win-value')], ['$0.10', tam(kb.payoutMultiplier), tam(kb.payoutMultiplier), tam(kb.payoutMultiplier)]);
    hataYok();
  },

  // a running count shows the currency's own decimals (USD 2); the final value every decimal: the bar win field and the big-win card
  async sayim() {
    const b = kitap('base', ID.sayim), son = '$' + (b.payoutMultiplier / 1000).toFixed(3), on = s => ((s || '').split('.')[1] || '').length;
    yeni({ force: { base: ID.sayim }, defaultBetLevel: 0.1 * S }); await ac({ hizli: 0, sahneHiz: 2 });
    await p.eval(`window.__say = { bar: [], kart: [] }; (function f() { const z = window.__say, ek = (a, v) => { if (v && a[a.length - 1] !== v) a.push(v); };
      const w = document.querySelector('[data-ui="bar-win-value"]'), k = document.querySelector('[data-ui="bigwin-amount"]');
      if (w) ek(z.bar, ${OKU}(w).replace(/\\s+/g, '')); if (k && ${K}.ui.isOpen('bigwin')) ek(z.kart, ${OKU}(k).replace(/\\s+/g, '')); requestAnimationFrame(f); })()`);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('sub-cent BIG win (' + son + ' at 0.10): the card opens', await kadar(`${K}.ui.isOpen('bigwin')`, 60000));
    await kadar(`(() => { const e = document.querySelector('[data-ui="bigwin-amount"]'); return !!e && ${OKU}(e).replace(/\\s+/g, '') === ${JSON.stringify(son)}; })()`, 20000);
    await sleep(400); await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const z = await J('window.__say'), ara = (a, f) => a.filter(v => v !== f);
    const sBar = ara(z.bar, son), sKart = ara(z.kart, son);
    // kit 0.2.4+: a step's settled total (the hook's own amount) is shown with every decimal; only the running count is cut to 2
    const adimlar = new Set(b.events.filter(e => e.type === 'win').map(e => '$' + (e.spinWin / 1000).toFixed(3)));
    ok('the bar win field: every running value at most 2 decimals (a settled step total in full), the final ' + son, sBar.every(v => on(v) <= 2 || adimlar.has(v)) && z.bar[z.bar.length - 1] === son, { ara: sBar.slice(-8), adimlar: [...adimlar], son: z.bar.slice(-1) });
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
    t('bonus card: name and spins from the game', [await metin('bonusintro-name'), await metin('bonusintro-spins-value')], [E.KIND_LABEL[tr.kind], String(tr.spins)]);
    // ui-core 0.3.1: the game's own intro scene for this bonus kind is on, the kit's card stepped aside (only its tap layer and hint)
    t('bonus intro: the scene of the game for this bonus kind, not the kit card', await J(`[document.querySelector('[data-ui="bonusintro"]').classList.contains('is-sahne'), !!SahneOyun.sahneGiris && SahneOyun.sahneGiris.kind, SahneOyun.giris && SahneOyun.giris.ad, getComputedStyle(document.querySelector('[data-ui="bonusintro-panel"]')).visibility !== 'visible' || getComputedStyle(document.querySelector('[data-ui="bonusintro-panel"]')).opacity === '0']`), [true, tr.kind, { boil: 'ad_full_boil', bayou: 'ad_bayou_proof', hundred: 'ad_hundred_proof' }[tr.kind], true]);
    const once = await sahne();
    t('the bonus palette waits under the scene (the lid rolls it in on the way out)', [once.oyun.bonus, once.oyun.palet], [false, 'base']);
    await p.eval('window.__tut = false');
    ok('bonus runs in its own palette (stage flag set after the lid)', await kadar(`SahneOyun.durum.bonus === true && SahneOyun.durum.palet === '${tr.kind}'`, 15000), await J('[SahneOyun.durum.bonus, SahneOyun.durum.palet]'));
    ok('bar is in bonus mode during the free spins', await kadar(`document.querySelector('[data-ui="root"]').classList.contains('is-bonus')`, 5000));
    await bosta();
    const o = await oyun(), d = await durum(), s = await sahne();
    t('hooks: bonusStart, one fsSpin per free spin, bonusEnd, final', [o.kanca.filter(k => k === 'bonusStart').length, o.kanca.filter(k => k === 'fsSpin').length, o.kanca.filter(k => k === 'bonusEnd').length, o.kanca[o.kanca.length - 1]], [1, fs_, 1, 'final']);
    t('bonus total shows the round total (= the bar after it = the book; the bonus alone is ' + son.win + ')', [o.son.bonusEnd.win, o.son.bonusEnd.total, o.son.bonusEnd.skipped, o.son.final.win], [b.payoutMultiplier, b.payoutMultiplier, false, b.payoutMultiplier]);
    // checks run in the shell's fast path (hizli=1): the scene ends at once and the lid in is skipped by design (also for reduced
    // motion); the lid in at real speed is in tools/kanit03.js (giris_<kind>.cikisMs). Here: the lid out, back in the base look.
    t('one transition here (the lid out; the fast path skips the lid in); the stage is back in the base look', [s.oyun.sayac.gecis - once.oyun.sayac.gecis, s.oyun.bonus, s.oyun.palet, d.bonus], [1, false, 'base', null]);
    t('bonus intro scene removed once the bonus started', await J('SahneOyun.sahneGiris === null'), true);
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
    t('skip: the total shows the FULL round total (bonus + the trigger spin)', [o.son.bonusEnd.skipped, o.son.bonusEnd.win, await metin('bonustotal-amount')], [true, b.payoutMultiplier, '$' + para(b.payoutMultiplier * S / 100, true)]);
    t('skip: the board shows the bonus\'s last board', await p.eval('SahneOyun.tahta.tahta()'), sonTahta(b, false));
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
    const b = kitap('fullboil', ID.fullboil), c = E.MODES.fullboil.cost;
    yeni({ force: { fullboil: b.id } }); await ac();
    await tikla('bar-buy');
    t('feature menu: every mode for sale (Hundred Proof hidden), prices = bet x cost', [await acik('buy'), await J(`[...document.querySelectorAll('[data-ui="buy-item"]')].map(e => e.dataset.id + ':' + e.dataset.kind)`), await metinler('buy-item-price')],
      [true, ['ante:toggle', 'onejug:toggle', 'fullboil:buy', 'bayouproof:buy', 'mystery:toggle'], ['ante', 'onejug', 'fullboil', 'bayouproof', 'mystery'].map(m => PARA(E.MODES[m].cost * S))]);
    await tiklaSec('[data-ui="buy-item"][data-id="fullboil"] [data-ui="buy-item-action"]');
    t('confirmation before anything is bought', [await acik('confirm'), await metin('confirm-price'), istek('/wallet/play').length], [true, PARA(c * S), 0]);
    await tikla('confirm-ok'); await sleep(200); await bosta();
    const o = await oyun(), d = await durum();
    t('bought Full Boil: one play in mode "fullboil" at the base bet, played on the stage', [istek('/wallet/play').map(l => l.mode + ':' + l.amount), o.rounds.map(r => r.mode), o.kanca.includes('bonusStart')], [['fullboil:' + S], ['fullboil'], true]);
    t('bought bonus: balance = 1000 - ' + c + ' + payout', d.balance, (1000 - c) * S + b.payoutMultiplier * S / 100);
    hataYok();
  },

  // One Jug (on/off, 60x): every spin is played with the lid off (7x8), the gauge starts high, the jug tops a small win up
  async onejug() {
    const b = kitap('onejug', ID.onejug), jg = b.events.find(e => e.type === 'jug');
    yeni({ force: { onejug: b.id, base: ID.kayip } }); await ac();
    await satinAl('onejug'); await p.eval(`${K}.ui.closeAll()`);
    t('One Jug switched on: it stays on, nothing played yet', [(await durum()).feature, istek('/wallet/play').length], ['onejug', 0]);
    await p.eval(`window.__jk = { rows: 0, pressure: 0, palet: [] }; (function f() { const d = Sahne.test.durum().oyun, z = window.__jk; z.rows = Math.max(z.rows, d.rows); z.pressure = Math.max(z.pressure, d.pressure); if (!z.palet.includes(d.palet)) z.palet.push(d.palet); if (d.rows === 8 && d.kutu) z.h8 = Math.min(z.h8 || 1e9, d.kutu.hucre); if (!window.__jkDur) requestAnimationFrame(f); })()`);
    await spin(); await p.eval('window.__jkDur = true');
    const o = await oyun(), s = (await sahne()).oyun, z = await J('window.__jk');
    t('One Jug: the lid flies off (' + jg.rows + ' rows), the gauge starts at its notch, the round pays the book, the still cools back', [s.sayac.olay.jug, z.rows, z.pressure >= jg.pressure, o.son.final.win, s.rows, s.palet, istek('/wallet/play').map(l => l.mode)], [1, jg.rows, true, b.payoutMultiplier, 6, 'base', ['onejug']]);
    ok('One Jug: the 7x8 window zooms out but its cells stay at least 60 px at 1280x720 (chef 4 Dec)', z.h8 >= 60, { hucre8: z.h8 && +z.h8.toFixed(1) });
    await tikla('bar-buy'); await sleep(100);
    t('one tap switches it off', (await durum()).feature, null);
    hataYok();
  },

  // ORTAK-2aralik §2.9: Mystery Jug shows NO Mystery card; the BONUS that land on the purchase spin are counted on the board and
  // that number is the outcome (engine T.need: 3 Full Boil, 4 Bayou Proof, 5 Hundred Proof), then the shell's bonus card
  async mystery() {
    const ADI = { [E.T.need[0]]: 'boil', [E.T.need[1]]: 'bayou', [E.T.need[2]]: 'hundred' };
    for (const [kind, id] of [['boil', ID.myBoil], ['bayou', ID.myBayou], ['hundred', ID.myHundred]]) {
      const b = kitap('mystery', id), rv = b.events.find(e => e.type === 'reveal'), ft = b.events.find(e => e.type === 'fsTrigger'), n = rv.board.flat().filter(c => c === 'S').length;
      yeni({ force: { mystery: b.id }, balance: 10000 * S }); await ac();
      await satinAl('mystery'); await p.eval(`${K}.ui.closeAll()`);
      await p.eval(`window.__bek = []; window.__palet = []; setInterval(() => { const d = ${K}.durum(), z = window.__bek; if (d.bekleyen && !z.includes(d.bekleyen)) z.push(d.bekleyen); if (${K}.ui.isOpen('mystery') && !z.includes('mystery-open')) z.push('mystery-open'); const pl = Sahne.test.durum().oyun.palet; if (!window.__palet.includes(pl)) window.__palet.push(pl); }, 20)`);
      p.eval(`${K}.spin()`);
      ok(kind + ': the bonus starts (' + n + ' BONUS)', await kadar(`${K}.test.R && ${K}.test.R.fsSpins >= 1`, 60000));
      const s1 = (await sahne()).oyun;
      await p.eval(`${K}.gec()`); await bosta(120000);
      const o = await oyun(), bek = await J('window.__bek'), pal = await J('window.__palet');
      ok(kind + ': no Mystery card (hooks.mystery never called, the card never opened, nothing waited on "mystery")', !o.kanca.includes('mystery') && !bek.includes('mystery') && !bek.includes('mystery-open'), { kanca: o.kanca.filter(k => k === 'mystery').length, bek });
      t(kind + ': BONUS on the board = the count shown on screen = the outcome = the bonus card', [rv.bonus.length, ft.bonus.length, s1.sayac.bonusSay, s1.sayac.bonusSayKind, ADI[n], o.son.bonusStart && o.son.bonusStart.kind], [n, n, n, kind, kind, kind]);
      t(kind + ': once 2 BONUS are on screen the other columns drop one by one (tension drop ran), the screen took the Mystery palette', [ilkBeklenti(b), s1.sayac.beklenti >= 1, pal.includes('mystery')], [true, true, true]);
      t(kind + ': the round pays the book, back to base' + (kind === 'hundred' ? ', the hidden Hundred Proof had its own palette' : ''), [o.son.final.win, (await sahne()).oyun.palet, kind === 'hundred' ? pal.includes('hundred') : true], [b.payoutMultiplier, 'base', true]);
    }
    hataYok();
  },

  async ante() {
    yeni({ force: { ante: ID.anteKayip, base: ID.kayip } }); await ac();
    await satinAl('ante');
    t(E.MODES.ante.label + ' switched on: it stays on and nothing is played yet', [(await durum()).feature, istek('/wallet/play').length], ['ante', 0]);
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
    t('social mode: names shown and the shell finds no restricted word in the game\'s texts', [ad[0], await J(`${K}.test.uyarilar`)], [E.MODES.ante.label, []]);
    await p.eval(`${K}.ui.closeAll()`); const r = await J(`${K}.sosyalTara()`);
    ok('social scan (Kabuk.sosyalTara): clean, no "$" in XGC', r.temiz === true, { bulunan: r.bulunan.slice(0, 12), dolar: r.dolar.slice(0, 6), taranan: r.taranan, not: r.not });
    hataYok();
  },

  async sosyal() {
    // 1. the game object (node, no browser): every mode name / line / id, bonus name / rule, panel, rules page (how / pay / feat), dictionary
    const yerler = [];
    { const g = { location: { search: '?social=true' }, Motor: E, AlligatorDistilleryEngine: E, OYUN_PAKET: mock.paket, BUNS_PACK: mock.paket, SahneOyun: { esikler: {} }, Kabuk: { baslat: ({ oyun }) => oyun } }; g.window = g;
      const kod = fs.readFileSync(path.join(GAME, 'oyun.js'), 'utf8'); new Function('window', 'globalThis', kod)(g, g);
      const o = g.Oyun.baslat({ host: null }), sv = (x, k) => (x ? x[k + 'Social'] || x[k] : '');
      const add = (y, v) => { if (v) yerler.push(['oyun.' + y, String(v)]); };
      add('ad', o.ad);
      for (const m of o.modlar) { add('modlar.' + m.id + '.id', String(m.id).replace(/[_-]+/g, ' ')); add('modlar.' + m.id + '.ad', sv(m, 'ad')); add('modlar.' + m.id + '.cumle', sv(m, 'cumle')); }
      for (const [k, b] of Object.entries(o.bonuslar || {})) { add('bonuslar.' + k + '.ad', sv(b, 'ad')); add('bonuslar.' + k + '.kural', sv(b, 'kural')); }
      (o.paneller || []).forEach((x, i) => { add('paneller.' + i + '.baslik', sv(x, 'baslik')); add('paneller.' + i + '.metin', sv(x, 'metin')); });
      let KR = typeof o.kurallar === 'function' ? o.kurallar({ social: true, dil: 'en' }) : o.kurallar; if (KR && KR.social) KR = Object.assign({}, KR, KR.social);
      for (const sec of ['how', 'pay', 'feat', 'gen']) (KR[sec] || []).forEach((x, i) => { add('kurallar.' + sec + i + '.html', sv(x, 'html')); add('kurallar.' + sec + i + '.ad', sv(x, 'ad')); (x.semboller || []).forEach((y, j) => add('kurallar.' + sec + i + '.sym' + j, sv(y, 'ad'))); });
      const MT = o.metin || {}; for (const [k, v] of Object.entries(Object.assign({}, MT.en || {}, MT.social || {}))) add('metin.' + k, v); }
    // 2. the running game, social=true, currency XGC: idle screen, feature menu, each confirmation, rules page, the kit's own sweep
    //    (Kabuk sosyalTara, ui-core 0.2.6+) and a Mystery Jug that ends in the hidden Hundred Proof (bonus card, total card)
    const b = kitap('mystery', ID.myHundred);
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
    let kit = null;
    if (await p.eval(`typeof ${K}.sosyalTara === 'function'`)) { kit = await J(`${K}.sosyalTara({ ekranlar: true })`); ok('kit sweep (Kabuk.sosyalTara): clean in social mode, XGC, no "$"', kit.temiz === true, { bulunan: kit.bulunan.slice(0, 6), dolar: kit.dolar.slice(0, 4), taranan: kit.taranan, not: kit.not }); }
    await satinAl('mystery'); await p.eval(`${K}.ui.closeAll()`);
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
    t('social Mystery Jug: the bonus card names the hidden Hundred Proof', kartlar.bonusintro, 'Hundred Proof');
    // the kit's sweep once more in XSC (the other social currency)
    if (kit) { yeni({ currency: 'XSC' }); await ac({ social: 'true', currency: 'XSC' }); const k2 = await J(`${K}.sosyalTara({ ekranlar: true })`);
      ok('kit sweep in XSC too: clean, the balance ends in SC', k2.temiz === true && / SC$/.test(await metin('bar-balance-value') || ''), { bulunan: k2.bulunan.slice(0, 4), dolar: k2.dolar.slice(0, 4), bakiye: await metin('bar-balance-value') }); }
    // 3. the replay card in social mode
    yeni(); await ac({ replay: 'true', social: 'true', game: AYAR.slug, version: '1', mode: 'mystery', event: ID.myBoil, amount: S, currency: 'XGC', sessionID: null });
    await kadar(`${K}.ui.isOpen('replay')`, 10000); await al('replay');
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
    yeni({ force: { base: ID.buyuk } }); await ac({ hizli: 0 });
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('big win: the shell\'s card opens for a ' + b.payoutMultiplier / 100 + 'x round', await kadar(`${K}.ui.isOpen('bigwin')`, 40000));
    const s = await sahne();
    ok('big win: the stage celebrates behind the card (rays + cork fountain from the still, the alligator laughing)', s.oyun.kutlama === true && s.oyun.sayac.kutlama === 1 && /^(react_big|bonus)/.test(s.oyun.maskot), [s.oyun.sayac.kutlama, s.oyun.maskot]);
    await p.eval('window.__tut = false'); await bosta(); await sleep(300);
    const s2 = await sahne(), d = await durum();
    t('big win: the celebration ends with the card; the amount is the RGS\'s', [s2.oyun.kutlama, d.balance, await metin('bar-win-value')], [false, 999 * S + b.payoutMultiplier * S / 100, '$' + para(b.payoutMultiplier * S / 100, true)]);
    hataYok();
  },

  // ---- the shell's count passes MEGA and EPIC: the stage escalates (tier title in the logo column, coin burst, the EPIC lift-off)
  async kademe() {
    const b = kitap('onejug', ID.epik);
    yeni({ force: { onejug: b.id }, balance: 10000 * S }); await ac({ hizli: 0 });
    await satinAl('onejug'); await p.eval(`${K}.ui.closeAll()`);
    await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
    ok('EPIC round (' + b.payoutMultiplier / 100 + 'x): the card opens with the stage celebrating', await kadar(`${K}.ui.isOpen('bigwin')`, 120000) && await kadar('Sahne.test.durum().oyun.kutlama === true', 5000));
    const iki = await kadar('(Sahne.test.durum().oyun.sayac.kademe || 0) >= 2', 30000), s = (await sahne()).oyun;
    ok('the count passes MEGA and EPIC: two tier steps on stage (cork burst from the still, the alligator cheers)', iki && /^(react_big|bonus)/.test(s.maskot || ''), { kademe: s.sayac.kademe, maskot: s.maskot });
    await p.eval('window.__tut = false'); await bosta(180000); await sleep(400);
    const s2 = (await sahne()).oyun;
    t('after the card: the celebration is over, the still has cooled (7x6, x1)', [s2.kutlama, s2.rows, s2.proof], [false, 6, 1]);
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
    const sym = im.filter(([s]) => /assets\/art\/semboller\//.test(s)).length;
    ok('rules: ' + tabs.length + ' sections; every picture loads (' + im.length + ', pay table and features ' + sym + ' symbols)', tabs.length >= 2 && im.length > 0 && sym === E.SYMBOLS.length && im.every(x => x[1]), im.filter(x => !x[1]).map(x => x[0]).slice(0, 5));
    const tablo = await metinler('rules-pay-amt');
    ok('rules: the pay table shows amounts for the bet (' + tablo.length + ' cells)', tablo.length >= E.REG.length * 3 && tablo.every(v => /^\$\d/.test(v)), tablo.slice(0, 6));
    await p.eval(`${K}.ui.closeAll()`);
    hataYok();
  },

  // ---- the player taps the alligator: the shell's DOM lies over the canvas, the stage hit-tests the host's pointerdown
  async dokun() {
    yeni(); await ac(); await sleep(400);
    const nokta = async () => J(`(() => { const b = SahneOyun.maskotKutu(), c = Sahne.app.renderer.canvas.getBoundingClientRect(); return { x: c.left + b.x + b.w * 0.5, y: c.top + b.y + b.h * 0.55 }; })()`);
    const bas = async (x, y) => p.eval(`(() => { const e = document.elementFromPoint(${x}, ${y}); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: ${x}, clientY: ${y}, pointerType: 'touch' })); return e.tagName + '.' + (e.className || ''); })()`);
    // the mascot's state is sampled every frame from before the tap: at sahneHiz=6 the short tap clip can be over before one read
    await p.eval(`window.__mk = []; (function iz() { const m = Sahne.test.durum().oyun.maskot; if (window.__mk[window.__mk.length - 1] !== m) window.__mk.push(m); if (window.__mk.length < 40) requestAnimationFrame(iz); })()`);
    const n = await nokta(), hedef = await bas(n.x, n.y); await sleep(300);
    const s = (await sahne()).oyun, mk = await J('window.__mk');
    ok('a tap on the alligator plays his tap reaction, whatever DOM element lies over the canvas', s.sayac.dokun === 1 && mk.some(m => /^tap/.test(m)), { hedef, dokun: s.sayac.dokun, maskot: mk });
    await bas(20, 20); await sleep(120);
    t('a tap away from the alligator does nothing', (await sahne()).oyun.sayac.dokun, 1);
    hataYok();
  },

  // ui-core 0.2.5 (owner, 28 Nov 2026): while an on/off mode is on, BET in the bar is what one spin really costs
  // (base bet x the mode's cost, what the balance drops by); switched off it is the base bet again
  async betmod() {
    const ADLAR = { ante: E.MODES.ante.label, onejug: E.MODES.onejug.label, mystery: E.MODES.mystery.label }, kayipA = ID.anteKayip, snackId = ID.onejug;
    yeni({ force: { base: ID.kayip, ante: kayipA, onejug: snackId }, balance: 10000 * S }); await ac();
    const bet = () => metin('bar-bet-value'), ac_ = async m => { await p.eval(`${K}.ozellik('${m}')`); await sleep(200); await tikla('confirm-ok'); await sleep(150); await p.eval(`${K}.ui.closeAll()`); await sleep(100); };
    t('base: BET is the base bet', await bet(), '$1.00');
    for (const m of ['ante', 'onejug', 'mystery']) {
      const c = E.MODES[m].cost;
      await ac_(m);
      t(ADLAR[m] + ' on: BET = $1.00 x ' + c, [(await durum()).feature, await bet(), await p.eval(`document.querySelector('[data-ui="bar-bet"]').classList.contains('is-mode')`)], [m, PARA(c * S), true]);
      if (m !== 'mystery') {
        const b0 = (await durum()).balance; await spin(); const d = await durum(), r = mock.log.filter(l => l.path === '/wallet/play').pop();
        t(ADLAR[m] + ': the spin is played in its mode at the base bet (the RGS charges x' + c + ') and BET stays on the mode', [r && r.mode, r && r.amount, await bet()], [m, S, PARA(c * S)]);
        ok(ADLAR[m] + ': the balance dropped by what BET showed (and rose by the win)', d.balance === b0 - c * S + kitap(m, m === 'ante' ? kayipA : snackId).payoutMultiplier * S / 100, { b0, b1: d.balance, cost: c * S });
      }
      if (m === 'ante') {
        const i = (await durum()).levels.indexOf(0.1 * S); await p.eval(`${K}.bahis(${i})`); await sleep(150);
        t(ADLAR.ante + ' on at a $0.10 bet: BET = $0.10 x ' + c, await bet(), PARA(0.1 * c * S));
        await p.eval(`${K}.bahis(${(await durum()).levels.indexOf(S)})`); await sleep(150);
      }
      await tikla('bar-buy'); await sleep(200); await p.eval(`${K}.ui.closeAll()`);
      t(ADLAR[m] + ' off (one tap): BET is the base bet again', [(await durum()).feature, await bet(), await p.eval(`document.querySelector('[data-ui="bar-bet"]').classList.contains('is-mode')`)], [null, '$1.00', false]);
    }
    hataYok();
  },

  // ui-core 0.2.5 (owner, 28 Nov 2026): the bonus intro card, the bonus total card and the big win card dim the whole screen
  // (the bar strip too) and nothing of the stage (coin rain, rays, bats) or of the particles passes in front of them;
  // at 1280x720, 720x1280 and 390x844. Frames of 1280x720 go to qa/kart/.
  async kart() {
    fs.mkdirSync(path.join(QA, 'kart'), { recursive: true });
    for (const [w, h] of KART_BOY) {
      const boy = w + 'x' + h;
      await p.size(w, h, false); await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000);
      // a bonus round: intro card, then the total card
      yeni({ force: { base: ID.bonus } }); await ac(); await p.size(w, h, false); await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000); await sleep(300);
      await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
      ok(boy + ': bonus intro card open', await kadar(`${K}.durum().bekleyen === 'bonusintro'`, 30000)); await sleep(500);
      // ui-core 0.3.1: the intro is the game's own full-screen scene (the kit card is only its tap layer): the tap layer covers the
      // bar strip, the bar paints under it, the scene is on the stage
      { await sleep(2500); const r = await kartOlc('bonusintro', w === 1280 ? path.join(QA, 'kart', 'bonusintro-' + boy + '.png') : null), k = r.katman || {};
        ok('bonus intro ' + boy + ': the scene of the game is on, the tap layer covers the bar strip (the bar paints under it)', !r.yok && !k.barUstte && k.delikSayi === 0 && await J(`document.querySelector('[data-ui="bonusintro"]').classList.contains('is-sahne') && !!SahneOyun.sahneGiris`), { bar: k.barUstte, delik: k.delik }); }
      await p.eval(`${K}.eylem('continue', { of: 'bonusintro' })`);
      ok(boy + ': bonus total card open', await kadar(`${K}.durum().bekleyen === 'bonustotal' && ${K}.ui.isOpen('bonustotal')`, 60000)); await sleep(700);
      // ui-core 0.3.3: the total is the game's own scene (oyun.sayimSahnesi): the bonus's plate and King, the kit's amount as text on
      // the line the scene gives (ctx.yer); no card box, no dim; the tap layer covers the bar strip; while it counts the bar shows no amount
      { await kadar(`document.querySelector('[data-ui="bonustotal"]').classList.contains('is-sahne') && !document.querySelector('[data-ui="bonustotal"]').classList.contains('is-giris')`, 8000);
        const sayarken = await J(`(() => { const g = e => { if (!e) return ''; let x = e; while (x) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return ''; x = x.parentElement; } return e.textContent.trim(); };
          return { win: g(document.querySelector('[data-ui="bar-win-value"]')), total: g(document.querySelector('[data-ui="bar-total-value"]')), sayiyor: !document.querySelector('[data-ui="bonustotal"]').classList.contains('is-hazir') }; })()`);
        const r = await kartOlc('bonustotal', w === 1280 ? path.join(QA, 'kart', 'bonustotal-' + boy + '.png') : null), k = r.katman || {};
        const sahne = await J(`(() => { const a = document.querySelector('[data-ui="bonustotal-amount"]'), b = a.getBoundingClientRect(), g = SahneOyun.sahneGiris;
          return { sahne: !!(g && g.toplam), kind: g && g.kind, yer: SahneOyun.toplam && SahneOyun.toplam.yer, hedef: SahneOyun.toplam && SahneOyun.toplam.hedef, px: parseFloat(getComputedStyle(a).fontSize), ortaY: (b.top + b.bottom) / 2 / innerHeight }; })()`);
        ok('bonus total ' + boy + ': the game scene is on (oyun.sayimSahnesi) under the kit amount (the bar strip is the kit one in this mode)', !r.yok && sahne.sahne, { bar: k.barUstte, delik: (k.delik || []).length, sahne });
        ok('bonus total ' + boy + ': the kit amount stands on the scene line (its middle within 3 % of the height; yer 0.15-0.9), at least 9 px', sahne.yer >= 0.15 && sahne.yer <= 0.9 && Math.abs(sahne.ortaY - sahne.hedef) < 0.03 && sahne.px >= 9, sahne);
        ok('bonus total ' + boy + ': while the count runs the bar shows no second amount (WIN and TOTAL empty)', !sayarken.sayiyor || (!sayarken.win && !sayarken.total), sayarken); }
      await p.eval('window.__tut = false'); await bosta();
      // a big win (real speed: the stage's celebration runs behind the card)
      yeni({ force: { base: ID.buyuk } }); await ac({ hizli: 0 }); await p.size(w, h, false); await kadar(`innerWidth === ${w} && innerHeight === ${h}`, 4000); await sleep(300);
      await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
      ok(boy + ': big win card open with the stage celebrating behind it', await kadar(`${K}.ui.isOpen('bigwin') && SahneOyun && Sahne.test.durum().oyun.kutlama === true`, 30000)); await sleep(900);
      kartYargi('big win', boy, await kartOlc('bigwin', w === 1280 ? path.join(QA, 'kart', 'bigwin-' + boy + '.png') : null));
      await p.eval('window.__tut = false'); await bosta();
      hataYok();
    }
    await p.size(1280, 720, false);
  },

  async maks() {
    yeni({ force: { fullboil: ID.maks }, balance: 100000 * S }); await ac();
    await satinAl('fullboil'); await bosta(180000);
    const o = await oyun(), d = await durum();
    t('max win: a natural round reaches it; the stage tells the shell (wincap), the total is the cap', [o.kanca.includes('wincap'), o.son.bonusEnd.capped, o.son.final.win, d.balance], [true, true, E.WINCAP, 100000 * S - E.MODES.fullboil.cost * S + E.WINCAP * S / 100]);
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

  // ---- portrait 9:16: still, gauge, alligator and logo inside the shell's free area, the alligator standing on the still's header
  async dikey() {
    yeni({ force: { base: ID.kazanc } });
    for (const [w, h] of [[720, 1280], [390, 844]]) {
      await p.size(w, h, false); await ac(); await kadar(`innerWidth === ${w}`, 4000); await kadar(`Sahne.test.durum().yerlesim.width === ${w} && SahneOyun.maskotKutu().w < ${w} && SahneOyun.maskotKutu().x + SahneOyun.maskotKutu().w <= ${w}`, 6000); await sleep(400);
      const o = await oyun(), s = (await sahne()).oyun, k = s.kutu, f = o.bolge.free, l = s.logo, m = await J('SahneOyun.maskotKutu()');
      const ic = (a, pay) => a.x >= f.x - (pay || 1) && a.y >= f.y - (pay || 1) && a.x + a.w <= f.x + f.w + (pay || 1) && a.y + a.h <= f.y + f.h + (pay || 1);
      ok(w + 'x' + h + ': board and composition inside the free area, board at least 90 % of the width', ic(k) && k.tahta.w / w >= 0.9, { kutu: [k.x, k.y, k.w, k.h].map(Math.round), free: [f.x, f.y, f.w, f.h].map(Math.round), en: (k.tahta.w / w * 100).toFixed(1) + ' %' });
      ok(w + 'x' + h + ': the logo is inside the free area, above the still', ic(l) && l.y + l.h <= k.tahta.y + 6, { logo: [l.x, l.y, l.w, l.h].map(Math.round), tahtaUst: Math.round(k.tahta.y) });
      ok(w + 'x' + h + ': the alligator is on screen and stands on the still\'s header', m.y >= 0 && m.x >= 0 && m.x + m.w <= w && m.y + m.h >= k.tahta.y && m.y + m.h <= k.izgara.y + 8, { maskot: [m.x, m.y, m.w, m.h].map(Math.round), kiris: Math.round(k.tahta.y), izgara: Math.round(k.izgara.y) });
      await spin();
      ok(w + 'x' + h + ': a winning spin plays in portrait', (await oyun()).rounds.length === 1);
    }
    await p.size(1280, 720, false);
    hataYok();
  },

  // ---- the alligator at full size in the real game: in his widest states nothing leaves the screen (hat, raised jar, tail)
  async maskot() {
    yeni(); const sonuc = [];
    for (const [w, h] of [[1280, 720], [720, 1280], [390, 844]]) {
      await p.size(w, h, false); await ac(); await kadar(`innerWidth === ${w}`, 4000); await sleep(300);
      for (const st of ['react_big', 'bonus', 'vana', 'spin', 'tap', 'anticipate', 'sad', 'react_small']) {
        // the King's real outline every 30 ms (the frame he holds is not part of it): Kukla bounds of the view minus the frame
        const r = await p.eval(`new Promise(res => { const m = SahneOyun.maskot; m.tepki(${JSON.stringify(st)}); let ust = 1e9, sol = 1e9, sag = -1e9; const t0 = Date.now(), c = Sahne.app.renderer.canvas.getBoundingClientRect(), k = c.width / Sahne.app.renderer.width * (Sahne.app.renderer.resolution || 1);
          const i = setInterval(() => { const fr = SahneOyun.komp.children.find(x => x.label === 'kralKap'); const b = SahneOyun.maskotKutu(); ust = Math.min(ust, b.y); sol = Math.min(sol, b.x); sag = Math.max(sag, b.x + b.w); if (Date.now() - t0 > 2300) { clearInterval(i); m.birak(); res([ust, sol, sag]); } }, 30); })`);
        sonuc.push([w + 'x' + h, st].concat(r.map(Math.round)));
      }
    }
    const kotu = sonuc.filter(r => { const W = +r[0].split('x')[0]; return r[2] < 0 || r[3] < 0 || r[4] > W; });
    ok('the alligator never leaves the screen in his widest states (3 sizes x 8 states, sampled every 30 ms): 0 px over', kotu.length === 0, kotu.length ? kotu : sonuc.slice(0, 3));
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
    ok('after five rounds: no particle left, awake actors bounded, the still has cooled (7x6, x1)', e.parcacik === 0 && u <= 80 && s.oyun.rows === 6 && s.oyun.pressure === 0, { parcacik: e.parcacik, etkin: e.etkin, uyanik: u, rows: s.oyun.rows, pressure: s.oyun.pressure });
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
