#!/usr/bin/env node
/* 30 Nov 2026 proof strips (orkestra/ORTAK-30kasim.md): the real game on the mock RGS, on the manual clock (?clock=manual,
   Sahne.step), rounds found by the engine (never by spinning):
     node tools/kanit30.js [is ...] [--port 8625] [--onek AW-bonelegs]
   is: mystery-bonus  a Mystery buy that lands 4 BONUS (two early, the last reels slowed), up to the kit's bonus card
       mystery-bos    an empty Mystery: 2 BONUS early, the last reels slowed, no third (natural 0-2), the round ends
       sosyal         social=true, XGC: bar, buy menu, a confirm dialog, rules (every tab); scanned for restricted phrases
       para           USD, bet 0.01: balance and bet with 2 decimals, a sub-cent win in full ($0.0015)
   Output: orkestra/kanit30/<onek>-<is>.jpg (strips) + qa/kanit30/<is>.json (what each frame shows). Browser and mock closed. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const ST = require('./sosyal-tara.js');
const A = args(), PORT = +(A.port || AYAR.port + 5), ONEK = A.onek || 'AW-' + AYAR.slug.replace(/-/g, '');
const OUT = path.join(ROOT, '..', '..', 'orkestra', 'kanit30'), TMP = path.join(ROOT, 'qa', 'kanit30');
const E = require(path.join(ROOT, 'engine.js')), S = 1000000, K = 'Kabuk.son';
const ilk = b => b.events.find(e => e.type === 'reveal');
const sKol = b => ilk(b).board.map((col, c) => (col.includes('S') ? c : -1)).filter(c => c >= 0);
const ID = {
  // 4 BONUS: the first two on reels 1-3, so the reels after them run in anticipation
  myBonus: AYAR.slug === 'bonelegs' ? kimlikBul('mystery', b => b.events[0].kind === 'scorch' && sKol(b).length === 4 && sKol(b)[1] <= 2 && b.payoutMultiplier < 100000, 20000) : null,
  myBos: AYAR.slug === 'bonelegs' ? kimlikBul('mystery', b => b.events[0].kind === 'none' && sKol(b).length === 2 && sKol(b)[1] <= 2, 20000) : null,
  kazanc: kimlikBul('base', b => !b.events.some(e => e.type === 'fsTrigger') && b.payoutMultiplier >= 100 && b.payoutMultiplier < 1000),
  kurus: kimlikBul('base', b => !b.events.some(e => e.type === 'fsTrigger') && b.payoutMultiplier === 15, 200000) || kimlikBul('base', b => !b.events.some(e => e.type === 'fsTrigger') && [25, 35, 45, 5].includes(b.payoutMultiplier), 200000),   // 0.15x: $0.0015 at $0.01 (or another sub-cent amount)
};
const sec = A._.length ? A._ : ['mystery-bonus', 'mystery-bos', 'sosyal', 'para'];
let p, mock;
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function ac(q, w, h) {
  await p.size(w || 1280, h || 720, false);
  const prm = Object.assign({ sessionID: 'k' + Date.now() % 1e6, rgs_url: '127.0.0.1:' + mock.port, currency: 'USD', lang: 'en', clock: 'manual', hizli: 0, giris: 0, mute: 1 }, q || {});
  for (const k of Object.keys(prm)) if (prm[k] === null) delete prm[k];
  await p.goto('http://127.0.0.1:' + mock.port + '/index.html?' + Object.entries(prm).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'));
  if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
  const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
  await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = ${K}, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 40)`);
  await adim(800);
}
async function kadar(expr, maxMs, step) { for (let t = 0; t < (maxMs || 20000); t += (step || 50)) { if (await p.eval(`!!(${expr})`)) return true; await adim(step || 50); } return false; }
const yeni = cfg => { mock.sifirla(true); mock.ayar(Object.assign({ balance: 100000 * S }, cfg || {})); };
const J = async x => JSON.parse(await p.eval(`JSON.stringify(${x})`));
const durumOku = () => J(`{ s: SahneOyun.tahta.tahta().flat().filter(x => x === 'S').length, bek: SahneOyun.tahta.durum().sayac.beklenti, kart: Kabuk.son.ui.isOpen('mystery'), bekleyen: Kabuk.son.durum().bekleyen, yuz: Sahne.test.durum().oyun.yuz }`);
// frames: [file, label] -> one strip (2 rows when long), labels burnt in
function serit(out, kareler, cols) {
  const r = spawnSync('python', ['-c', `
import sys, json
from PIL import Image, ImageDraw
out, cols = sys.argv[1], int(sys.argv[2]); fr = json.loads(sys.argv[3]); W = 480
ims = []
for f, lab in fr:
    i = Image.open(f).convert('RGB'); i = i.resize((W, round(i.height * W / i.width))); d = ImageDraw.Draw(i)
    d.rectangle([0, 0, 7 * len(lab) + 8, 15], fill=(0, 0, 0)); d.text((4, 2), lab, fill=(255, 230, 80)); ims.append(i)
H = max(i.height for i in ims); rows = (len(ims) + cols - 1) // cols
s = Image.new('RGB', (cols * W + 6 * (cols - 1), rows * H + 6 * (rows - 1)), (16, 16, 16))
for n, i in enumerate(ims): s.paste(i, ((n % cols) * (W + 6), (n // cols) * (H + 6)))
s.save(out, quality=82)`, out, String(cols), JSON.stringify(kareler)], { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr);
  console.log('strip ' + out);
}
async function mysteryAl() {
  await p.eval(`(async () => { const k = Kabuk.son; k.eylem('featureAsk', { id: 'mystery' }); await new Promise(r => setTimeout(r, 200)); k.eylem('confirmOk', { id: 'mystery' }); await new Promise(r => setTimeout(r, 150)); k.ui.closeAll(); })()`);
}
// the Mystery spin on the manual clock: a frame every `aralik` ms from the press until `bitti` holds
async function mysteryFilm(ad, id, bitti, aralik) {
  yeni({ force: { mystery: id } }); await ac(); await mysteryAl();
  await p.eval('window.__tut = true'); p.eval(`${K}.spin()`);
  const kayit = [], kareler = []; let t = 0;
  for (let n = 0; n < 60; n++) {
    await adim(aralik); t += aralik;
    const d = await durumOku(); kayit.push(Object.assign({ t }, d));
    const f = path.join(TMP, ad + '-' + String(n).padStart(2, '0') + '.jpg'); await p.shot(f);
    kareler.push([f, (t / 1000).toFixed(2) + ' s' + (d.bek ? '  reels slowed (anticipation x' + d.bek + ')' : '') + (d.kart ? '  MYSTERY CARD' : '') + (d.bekleyen ? '  ' + d.bekleyen : '')]);
    if (await p.eval(`!!(${bitti})`)) { await adim(500); const f2 = path.join(TMP, ad + '-son.jpg'); await p.shot(f2); const d2 = await durumOku(); kayit.push(Object.assign({ t: t + 500 }, d2)); kareler.push([f2, ((t + 500) / 1000).toFixed(2) + ' s  ' + (d2.bekleyen ? 'kit card: ' + d2.bekleyen : 'round over') + '  BONUS on board: ' + d2.s + (d2.kart ? '  MYSTERY CARD' : '  no Mystery card')]); break; }
  }
  await p.eval('window.__tut = false');
  // at most 12 frames: every frame where something changed (BONUS count, anticipation, card), filled evenly
  const deg = kareler.map((k, i) => i === 0 || i === kareler.length - 1 || JSON.stringify([kayit[i].s, kayit[i].bek, kayit[i].bekleyen]) !== JSON.stringify([kayit[i - 1].s, kayit[i - 1].bek, kayit[i - 1].bekleyen]));
  let secilen = kareler.filter((k, i) => deg[i]); if (secilen.length < 12) { const kalan = kareler.filter((k, i) => !deg[i]), adimN = Math.max(1, Math.floor(kalan.length / (12 - secilen.length))); for (let i = 0; i < kalan.length && secilen.length < 12; i += adimN) secilen.push(kalan[i]); }
  secilen = kareler.filter(k => secilen.includes(k)).slice(0, 12);
  serit(path.join(OUT, ONEK + '-' + ad + '.jpg'), secilen, 4);
  const b = E.playRound('mystery', id);
  fs.writeFileSync(path.join(TMP, ad + '.json'), JSON.stringify({ id, kind: b.events[0].kind, bonusKolonlari: sKol(b), pm: b.payoutMultiplier, kartAcildi: kayit.some(k => k.kart), kareler: kayit }, null, 1));
  console.log(ad, JSON.stringify({ id, kind: b.events[0].kind, cols: sKol(b), kart: kayit.some(k => k.kart), bek: kayit[kayit.length - 1].bek, son: kayit[kayit.length - 1] }));
}
const IS = {
  'mystery-bonus': () => mysteryFilm('mystery-bonus', ID.myBonus, `Kabuk.son.durum().bekleyen === 'bonusintro' && Kabuk.son.ui.isOpen('bonusintro')`, 250),
  'mystery-bos': () => mysteryFilm('mystery-bos', ID.myBos, `Kabuk.son.durum().busy === false || (Kabuk.son.test.bosta && Kabuk.son.durum().rounds >= 1 && !Kabuk.son.durum().busy)`, 250),
  async sosyal() {
    yeni({ force: { base: ID.kazanc }, currency: 'XGC' }); await ac({ social: 'true', currency: 'XGC' });
    const kareler = [], rows = [], al = async (ad, lab) => { const f = path.join(TMP, 'sosyal-' + ad + '.jpg'); await p.shot(f); kareler.push([f, lab]); for (const x of await J(ST.TOPLA)) if (x[2]) rows.push([ad + ':' + x[0], x[1]]); };
    p.eval(`${K}.spin()`); await kadar(`${K}.durum().rounds >= 1 && !${K}.durum().busy`, 30000, 80); await adim(600);
    await al('bar', 'social XGC: bar after a win');
    await p.eval(`${K}.eylem('buy')`); await adim(500); await al('menu', 'feature menu');
    await p.eval(`${K}.eylem('buyAsk', { id: 'mystery' })`); await adim(500); await al('onay', 'confirm: Mystery'); await p.eval(`${K}.eylem('confirmCancel')`); await p.eval(`${K}.ui.closeAll()`); await adim(300);
    await p.eval(`${K}.eylem('rules')`); await adim(500);
    const n = await p.eval(`document.querySelectorAll('[data-ui="rules-tab"]').length`);
    for (let i = 0; i < n; i++) { await p.eval(`document.querySelectorAll('[data-ui="rules-tab"]')[${i}].click()`); await adim(400); await al('kurallar' + i, 'rules tab ' + (i + 1) + '/' + n); }
    await p.eval(`${K}.ui.closeAll()`);
    const hit = ST.tara(rows), oy = ST.tara(await J(ST.OYUN_METIN));
    serit(path.join(OUT, ONEK + '-sosyal.jpg'), kareler.map(([f, l]) => [f, l + (hit.length ? '' : '  restricted 0')]), 4);
    fs.writeFileSync(path.join(TMP, 'sosyal.json'), JSON.stringify({ gorunurMetin: rows.length, yasakGorunur: hit, yasakOyunMetni: oy }, null, 1));
    console.log('sosyal', JSON.stringify({ metin: rows.length, yasak: hit.length, oyunYasak: oy.length, ornek: hit.slice(0, 5) }));
  },
  async para() {
    const b = E.playRound('base', ID.kurus);
    yeni({ force: { base: ID.kurus }, balance: 1000 * S + 2500, minBet: 0.01 * S, stepBet: 0.01 * S, defaultBetLevel: 0.01 * S, betLevels: [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10].map(v => Math.round(v * S)) });
    await ac({ currency: 'USD' });
    const oku = () => J(`{ bal: (document.querySelector('[data-ui="bar-balance-value"]') || {}).textContent, bet: (document.querySelector('[data-ui="bar-bet-value"]') || {}).textContent, win: (document.querySelector('[data-ui="bar-win-value"]') || {}).textContent, ham: Kabuk.son.durum().balance }`);
    const once = await oku(); const f1 = path.join(TMP, 'para-once.jpg'); await p.shot(f1);
    p.eval(`${K}.spin()`); await kadar(`${K}.durum().rounds >= 1 && !${K}.durum().busy`, 30000, 80); await adim(1500);
    const sonra = await oku(); const f2 = path.join(TMP, 'para-sonra.jpg'); await p.shot(f2);
    serit(path.join(OUT, ONEK + '-para.jpg'), [[f1, 'USD before: balance ' + once.bal + ' (RGS ' + (once.ham / S) + ')  bet ' + once.bet], [f2, 'after a ' + b.payoutMultiplier / 100 + 'x win: win ' + sonra.win + '  balance ' + sonra.bal + ' (RGS ' + (sonra.ham / S) + ')']], 2);
    fs.writeFileSync(path.join(TMP, 'para.json'), JSON.stringify({ id: ID.kurus, pm: b.payoutMultiplier, once, sonra }, null, 1));
    console.log('para', JSON.stringify({ once, sonra }));
  },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
  console.log('ids', JSON.stringify(ID));
  tmpOn();
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { try { await IS[s](); } catch (e) { console.log(s, 'HATA ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } const er = p.errors.splice(0); if (er.length) console.log(s, 'page errors', er.slice(0, 3).join(' | ')); }
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})();
