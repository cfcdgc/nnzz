#!/usr/bin/env node
/* The game's proof frames for the conductor (orkestra/kanit/<KOD>-oyun-<what>.jpg), taken from the REAL game on the mock RGS
   at real speed (no manual clock), rounds chosen by the engine (math/ornek-turlar.json), never by spinning at random:
     node tools/kanit-oyun.js [what ...] [--kod AW18] [--port 8625]
   what: bosta spin kazanc buyuk-kazanc bonus-giris bonus mystery gizli dikey alim-menu replay alt-sent   (default: all)
   One headless browser (kits/tools/cdp.js); the mock RGS and the browser are closed at the end.                      */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, sleep } = require('./ortak.js');
const A = args(), KOD = A.kod || 'AW18', PORT = +(A.port || AYAR.port + 5);
const OUT = path.join(ROOT, '..', '..', 'orkestra', 'kanit'), TMP = path.join(ROOT, 'qa', 'kanit-oyun');
const OR = JSON.parse(fs.readFileSync(path.join(ROOT, 'math', 'ornek-turlar.json'), 'utf8')).modes, or = (m, k) => OR[m][k][0].id;
const HEPSI = ['bosta', 'spin', 'kazanc', 'buyuk-kazanc', 'bonus-giris', 'bonus', 'mystery', 'gizli', 'alim-menu', 'replay', 'dikey', 'alt-sent'];
const sec = A._.length ? A._ : HEPSI;
let p, m;
const K = 'Kabuk.son';
const hedef = ne => path.join(OUT, KOD + '-oyun-' + ne + '.jpg');
async function ac(q, w, h) {
  if (w) await p.size(w, h, false);
  await p.goto(m.url(Object.assign({ giris: 0, mute: 1 }, q)));
  if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('not ready');
  await p.until(`${K}.durum().faz === 'oyun' || ${K}.durum().faz === 'replay'`, 20000);
  await p.eval(`window.__tut = false; setInterval(() => { const k = ${K}, d = k && k.durum(); if (d && d.bekleyen && !window.__tut) k.eylem('continue', { of: d.bekleyen }); }, 120)`);
  await sleep(1200);
}
const bosta = () => p.eval(`${K}.test.bosta(180000).then(() => true, e => String(e))`);
const zorla = (mode, id) => m.ayar({ force: { [mode]: id } });
const ozellik = async id => { await p.eval(`${K}.eylem('featureAsk', { id: '${id}' })`); await sleep(200); await p.eval(`${K}.eylem('confirmOk', { id: '${id}' })`); await sleep(200); };
const sonuc = {};
const IS = {
  async bosta() { await ac({}, 1280, 720); await sleep(2500); await p.shot(hedef('bosta'));
    const kutu = await p.eval(`JSON.stringify((() => { const r = b => ({ x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }); const SO = window.SahneOyun; return { tahta: r(SO.tahta.view.getBounds()), cerceve: r(SO.maskot.parca('frame').getBounds()), maskot: r(SO.maskot.view.getBounds()), ekran: [innerWidth, innerHeight] }; })())`);
    fs.writeFileSync(path.join(ROOT, 'qa', 'kanit', 'kutu.json'), kutu + String.fromCharCode(10)); console.log('kutu', kutu); },
  async spin() { await ac({}, 1280, 720); zorla('base', or('base', 'mostMortarsBaseSpin')); p.eval(`${K}.spin()`); await sleep(650); await p.shot(hedef('spin')); await bosta(); },
  async kazanc() { await ac({}, 1280, 720); zorla('base', or('base', 'lantern250BaseSpin')); p.eval(`${K}.spin()`); await p.until('Sahne.test.durum().oyun.sayac.ates >= 1', 30000); await sleep(1500); await p.shot(hedef('kazanc')); await bosta(); },
  async 'buyuk-kazanc'() { await ac({}, 1280, 720); zorla('base', or('base', 'win150x')); await p.eval('window.__tut = true'); p.eval(`${K}.spin()`); await p.until(`${K}.ui.isOpen('bigwin')`, 40000); await sleep(1600); await p.shot(hedef('buyuk-kazanc')); await p.eval('window.__tut = false'); await bosta(); },
  async 'bonus-giris'() { await ac({}, 1280, 720); zorla('base', or('base', 'trigger_turn')); await p.eval('window.__tut = true'); p.eval(`${K}.spin()`); await p.until('Sahne.test.durum().oyun.sayac.gecis >= 1', 40000); await sleep(1150); await p.shot(hedef('bonus-giris')); await p.until(`${K}.durum().bekleyen === 'bonusintro'`, 20000); await sleep(500); await p.shot(path.join(TMP, 'bonus-kart.jpg')); await p.eval('window.__tut = false'); await bosta(); },
  async bonus() { await ac({}, 1280, 720); zorla('scorch', or('scorch', 'mostEmbers_scorch')); await p.eval(`${K}.eylem('buyAsk', { id: 'scorch' })`); await sleep(200); p.eval(`${K}.eylem('confirmOk', { id: 'scorch' })`); await p.until(`${K}.test.R && ${K}.test.R.fsSpins >= 6`, 120000); await sleep(1800); await p.shot(hedef('bonus')); await bosta(); },
  async mystery() { await ac({}, 1280, 720); zorla('mystery', or('mystery', 'mystery_scorch')); await ozellik('mystery'); await p.eval('window.__tut = true'); p.eval(`${K}.spin()`); await p.until(`${K}.durum().bekleyen === 'mystery'`, 40000); await sleep(1400); await p.shot(hedef('mystery')); await p.eval(`${K}.ui.closeAll && 0`); await p.eval('window.__tut = false'); await sleep(2500); await p.shot(path.join(TMP, 'mystery-sonra.jpg')); await bosta(); },
  async gizli() { await ac({}, 1280, 720); zorla('base', or('base', 'trigger_rider')); p.eval(`${K}.spin()`); await p.until(`${K}.test.R && ${K}.test.R.fsSpins >= 2`, 120000); await sleep(2200); await p.shot(hedef('gizli')); await bosta(); },
  async 'alim-menu'() { await ac({}, 1280, 720); await p.eval(`${K}.eylem('buy')`); await sleep(900); await p.shot(hedef('alim-menu')); },
  async replay() { await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: or('base', 'mortarPlusStomp'), amount: 100000, currency: 'USD', sessionID: undefined, rgs_url: '127.0.0.1:' + PORT }, 1280, 720); await sleep(800); await p.shot(path.join(TMP, 'replay-kart.jpg'));
    await p.eval(`(document.querySelector('[data-ui="replay-start"]') || {}).click && document.querySelector('[data-ui="replay-start"]').click()`); await sleep(2600); await p.shot(path.join(TMP, 'replay-oyun.jpg'));
    await p.until(`${K}.ui.isOpen('replay')`, 60000); await sleep(600); await p.shot(path.join(TMP, 'replay-son.jpg'));
    yanYana(hedef('replay'), [path.join(TMP, 'replay-kart.jpg'), path.join(TMP, 'replay-oyun.jpg'), path.join(TMP, 'replay-son.jpg')]); },
  // sub-cent payout at the lowest bet: an engine-found base round (id 17: 1.25x, no bonus) at $0.10 pays $0.125 on a $1,000
  // balance; the bar win, the BALANCE ($1,000.025, 26 Nov chief's rule), the buy confirmation card (balance after the price)
  // and the replay card must show every decimal (never $0.12 / $1,000.02). Frame: orkestra/kanit/<KOD>-oyun-altsent.jpg
  async 'alt-sent'() {
    const E = require(path.join(ROOT, 'engine.js')), MO = require(path.join(ROOT, 'game', 'rgs', 'money.js'));
    const ID = 17, b = E.playRound('base', ID), BET = 100000, win = b.payoutMultiplier * BET / 100, BAL = 1000 * 1e6;
    m.ayar({ balance: BAL, defaultBetLevel: BET, force: { base: ID } }); await ac({}, 1280, 720);
    const oku = n => p.eval(`(() => { const e = document.querySelector('[data-ui="${n}"]'); return e ? (e.getAttribute('aria-label') || e.textContent).trim() : null; })()`);
    const once = await oku('bar-balance-value');
    await p.eval(`${K}.spin()`); await bosta(); await sleep(400);
    const bal = await p.eval(`${K}.durum().balance`);
    const r = { id: ID, payoutMultiplier: b.payoutMultiplier, bet: '0.10', expectedWin: MO.format(win, 'USD'), expectedBalance: MO.format(BAL - BET + win, 'USD'), rgsBalance: bal,
      balanceBefore: once, bar: { win: await oku('bar-win-value'), balance: await oku('bar-balance-value'), bet: await oku('bar-bet-value') } };
    const f1 = path.join(TMP, 'alt-sent-oyun.jpg'); await p.shot(f1);
    await p.eval(`${K}.eylem('buyAsk', { id: 'turn' })`); await p.until(`${K}.ui.isOpen('confirm')`, 5000); await sleep(500);
    r.confirmCard = { price: await oku('confirm-price'), balanceAfter: await oku('confirm-after'), expectedAfter: MO.format(bal - 100 * BET, 'USD') };
    const f3 = path.join(TMP, 'alt-sent-onay.jpg'); await p.shot(f3); await p.eval(`${K}.eylem('confirmCancel')`);
    await ac({ replay: 'true', game: AYAR.slug, version: '1', mode: 'base', event: ID, amount: BET, currency: 'USD', sessionID: undefined, rgs_url: '127.0.0.1:' + PORT }, 1280, 720); await sleep(800);
    const satir = () => p.eval(`[...document.querySelectorAll('[data-ui="replay-row"]')].map(e => e.dataset.row + '=' + (e.querySelector('[data-ui="replay-row-value"]') || {}).textContent)`);
    r.replayCard = await satir();
    await p.eval(`(document.querySelector('[data-ui="replay-start"]') || {}).click && document.querySelector('[data-ui="replay-start"]').click()`);
    await p.until(`${K}.durum().rounds === 1 && ${K}.ui.isOpen('replay')`, 60000); await sleep(600);
    r.replayEnd = { card: await satir(), barWin: await oku('bar-win-value'), barBalance: await oku('bar-balance-value') };
    const f2 = path.join(TMP, 'alt-sent-replay.jpg'); await p.shot(f2);
    r.gecti = r.bar.win === r.expectedWin && r.bar.balance === r.expectedBalance && r.confirmCard.balanceAfter === r.confirmCard.expectedAfter && r.replayCard.includes('win=' + r.expectedWin) && r.replayEnd.card.includes('win=' + r.expectedWin);
    yanYana(hedef('altsent'), [f1, f3, f2]); fs.writeFileSync(path.join(ROOT, 'qa', 'kanit', 'alt-sent.json'), JSON.stringify(r, null, 1) + String.fromCharCode(10)); console.log(JSON.stringify(r));
    if (!r.gecti) throw new Error('sub-cent amounts not shown in full');
  },
  async dikey() { const f = []; for (const [w, h] of [[720, 1280], [390, 844]]) { await ac({}, w, h); await sleep(1500); const x = path.join(TMP, 'dikey-' + w + '.jpg'); await p.shot(x); f.push(x); }
    zorla('base', or('base', 'mortarPlusStomp')); p.eval(`${K}.spin()`); await p.until('Sahne.test.durum().oyun.sayac.ates >= 1', 30000); await sleep(900); const x = path.join(TMP, 'dikey-390-kazanc.jpg'); await p.shot(x); f.push(x); await bosta();
    yanYana(hedef('dikey'), f); await p.size(1280, 720, false); },
};
function yanYana(out, files) {
  const r = require('child_process').spawnSync('python', ['-c', `
import sys
from PIL import Image
fs = sys.argv[2:]; ims = [Image.open(f).convert('RGB') for f in fs]; H = 720
ims = [i.resize((round(i.width * H / i.height), H)) for i in ims]
s = Image.new('RGB', (sum(i.width for i in ims) + 8 * (len(ims) - 1), H), (20, 20, 20)); x = 0
for i in ims: s.paste(i, (x, 0)); x += i.width + 8
s.save(sys.argv[1], quality=84)`, out].concat(files), { encoding: 'utf8' });
  if (r.status) console.error(r.stderr);
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
  tmpOn();
  try {
    m = await mockBaslat({ port: PORT }); m.ayar({ balance: 1000000 * 1e6 });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { try { await IS[s](); sonuc[s] = 'ok'; } catch (e) { sonuc[s] = 'HATA ' + String(e && e.message || e).split('\n')[0]; } console.log(s, sonuc[s], p.errors.splice(0).slice(0, 2).join(' | ')); }
  } finally { if (p) await p.close().catch(() => {}); if (m) await m.kapat(); tmpOff(); }
  console.log(JSON.stringify(sonuc));
})();
