#!/usr/bin/env node
/* v0.6.0 proof (Engine Support 1 Dec 2026: title already live on Stake -> Hellfetch; win table missing in social mode):
     node tools/kanit60.js [logo] [sosyal-tablo] [--port 8614]
   logo          the first game screen at 1280x720 and 720x1280 (the new logo, top left / top centre), side by side
   sosyal-tablo  Game Info opened on the Symbol Wins section: normal mode (USD) next to social mode (XGC), same bet
   Output: <root>/orkestra/kanit30/AW17-hellfetch-logo.jpg, AW17-sosyal-tablo.jpg (+ qa/kanit60/*.json). Browser and mock closed. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 4);
const OUT = path.join(ROOT, '..', '..', 'orkestra', 'kanit30'), TMP = path.join(ROOT, 'qa', 'kanit60'), K = 'Kabuk.son', S = 1000000;
const sec = A._.length ? A._ : ['logo', 'sosyal-tablo'];
let p, mock;
// a capture sometimes comes back as one flat dark frame (~5 KB, seen on a busy machine): step the clock and take it again
const shot = async f => { for (let i = 0; i < 6; i++) { await p.shot(f); if (fs.statSync(f).size > 20000) return; await adim(300); await new Promise(r => setTimeout(r, 500)); } throw new Error('blank capture: ' + f); };
const J = async x => JSON.parse(await p.eval(`JSON.stringify(${x})`));
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function ac(q, w, h) {
  await p.size(w, h, false);
  for (let i = 0; i < 20 && !(await p.eval(`innerWidth === ${w} && innerHeight === ${h}`)); i++) { await p.size(w, h, false); await new Promise(r => setTimeout(r, 200)); }
  const prm = Object.assign({ sessionID: 'k' + Date.now() % 1e6, rgs_url: '127.0.0.1:' + mock.port, currency: 'USD', lang: 'en', clock: 'manual', hizli: 0, giris: 0, mute: 1 }, q || {});
  await p.goto('http://127.0.0.1:' + mock.port + '/index.html?' + Object.entries(prm).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'));
  if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
  const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
  await adim(1500);
}
// frames [file, label] -> one image, every frame scaled to the same height, labels burnt in
function birlestir(out, kareler, H) {
  const r = spawnSync('python', ['-c', `
import sys, json
from PIL import Image, ImageDraw
out, H = sys.argv[1], int(sys.argv[2]); fr = json.loads(sys.argv[3]); ims = []
for f, lab in fr:
    i = Image.open(f).convert('RGB'); i = i.resize((round(i.width * H / i.height), H)); d = ImageDraw.Draw(i)
    d.rectangle([0, 0, 7 * len(lab) + 8, 15], fill=(0, 0, 0)); d.text((4, 2), lab, fill=(255, 230, 80)); ims.append(i)
s = Image.new('RGB', (sum(i.width for i in ims) + 8 * (len(ims) - 1), H), (16, 16, 16)); x = 0
for i in ims: s.paste(i, (x, 0)); x += i.width + 8
s.save(out, quality=84)`, out, String(H), JSON.stringify(kareler)], { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr);
  console.log('wrote ' + out);
}
const IS = {
  async logo() {
    const kareler = [], kayit = {};
    for (const [w, h] of [[1280, 720], [720, 1280]]) {
      mock.sifirla(true); await ac({}, w, h);
      const f = path.join(TMP, 'logo-' + w + 'x' + h + '.jpg'); await shot(f);
      const d = await J(`{ title: document.title, ad: Oyun.AD, logo: Sahne.test.durum().oyun.logo, kutu: SahneOyun.testDurum ? (SahneOyun.testDurum().logo || null) : null }`);
      kayit[w + 'x' + h] = d; kareler.push([f, w + 'x' + h + '  title "' + d.title + '"  logo ' + (d.logo ? 'shown' : 'hidden')]);
    }
    birlestir(path.join(OUT, 'AW17-hellfetch-logo.jpg'), kareler, 720);
    fs.writeFileSync(path.join(TMP, 'logo.json'), JSON.stringify(kayit, null, 1));
    console.log('logo', JSON.stringify(kayit));
  },
  async 'sosyal-tablo'() {
    const kareler = [], kayit = {};
    for (const [ad, q] of [['normal', {}], ['social', { social: 'true', currency: 'XGC' }]]) {
      mock.sifirla(true); if (q.currency) mock.ayar({ currency: q.currency });
      await ac(q, 1280, 720);
      await p.eval(`${K}.eylem('rules')`); await adim(400);
      await p.eval(`(() => { const t = [...document.querySelectorAll('[data-ui="rules-tab"]')].find(x => x.dataset.sec === 'pay'); if (t) t.click(); })()`); await adim(600);
      const d = await J(`(() => { const s = document.querySelector('[data-ui="rules-section"][data-sec="pay"]'); return { tab: ([...document.querySelectorAll('[data-ui="rules-tab"]')].find(x => x.dataset.sec === 'pay') || {}).textContent, bolumler: [...document.querySelectorAll('[data-ui="rules-section"]')].map(x => x.dataset.sec), kalem: s ? s.querySelectorAll('[data-ui="rules-pay-item"]').length : 0, satir: s ? s.querySelectorAll('[data-ui="rules-pay-row"]').length : 0, resim: s ? s.querySelectorAll('[data-ui="rules-pay-img"] img').length : 0, ilk: s ? [...s.querySelectorAll('[data-ui="rules-pay-amt"]')].slice(0, 3).map(e => e.textContent) : [] }; })()`);
      const f = path.join(TMP, 'tablo-' + ad + '.jpg'); await shot(f);
      kayit[ad] = d; kareler.push([f, ad + ': tab "' + d.tab + '"  ' + d.kalem + ' symbols, ' + d.resim + ' pictures, ' + d.satir + ' rows  first ' + d.ilk.join(' / ')]);
    }
    birlestir(path.join(OUT, 'AW17-sosyal-tablo.jpg'), kareler, 720);
    fs.writeFileSync(path.join(TMP, 'sosyal-tablo.json'), JSON.stringify(kayit, null, 1));
    console.log('sosyal-tablo', JSON.stringify(kayit));
  },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
  tmpOn();
  try {
    mock = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { try { await IS[s](); } catch (e) { console.log(s, 'HATA ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); process.exitCode = 1; } const er = p.errors.splice(0); if (er.length) console.log(s, 'page errors', er.slice(0, 3).join(' | ')); }
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
})();
