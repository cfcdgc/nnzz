#!/usr/bin/env node
/* Bar v2 check shots (Tur 3, 2 Dec 2026): the real game at every size, idle and mid-run, with small and big amounts.
     node tools/bar-v2.js [--port 8786] [--boyut 390x844,1280x720] [--durum bosta,kosu,buyuk,buyuk-kosu] [--cikti qa/bar-v2]
   States: bosta (USD 1,000.00, idle)  kosu (USD, a winning Angry run, mid-run)
           buyuk (social XGC, balance 1,000,000.00 GC, after a winning run at bet 100: WIN holds a big amount)
           buyuk-kosu (social XGC, 1,000,000.00, mid-run)
   Manual clock (?clock=manual), the kit's headless browser (kits/tools/cdp.js), the kit's mock RGS on this game's engine.
   Output: <cikti>/<size>-<state>.jpg + <cikti>/bar-v2.jpg (one contact sheet) + olcum.json (bar rects, text overflow, bull box). */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, args, tmpOn, tmpOff, cdp, mockBaslat, paket, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || 8786), OUT = A.cikti ? path.resolve(ROOT, A.cikti) : path.join(QA, 'bar-v2'), OR = (paket() || {}).ornekler || {};
const S = 1000000;
const BOYUT = (A.boyut ? String(A.boyut).split(',') : ['360x640', '375x667', '390x844', '412x915', '400x225', '800x450', '1280x720', '1920x1080']).map(s => s.split('x').map(Number));
const DURUM = A.durum ? String(A.durum).split(',') : ['bosta', 'kosu', 'buyuk', 'buyuk-kosu'];
// every visible bar text: does it fit its own box, and does it stay inside its painted window (the field it belongs to)?
const OLC = `(() => {
  const root = document.querySelector('[data-ui="root"]'), hr = root.getBoundingClientRect(), out = { tasma: [], rect: {} };
  const R = e => { const r = e.getBoundingClientRect(); return [Math.round(r.left - hr.left), Math.round(r.top - hr.top), Math.round(r.width), Math.round(r.height)]; };
  const vis = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  for (const ad of ['bar', 'bar-plate-a', 'bar-plate-b', 'bar-balance', 'bar-win', 'bar-total', 'bar-bet', 'bar-secim', 'bar-spin', 'bar-buy', 'bar-auto', 'bar-turbo', 'bar-menu', 'bar-sound', 'bar-bet-plus', 'bar-bet-minus', 'canli']) {
    const e = document.querySelector('[data-ui="' + ad + '"]'); if (vis(e)) out.rect[ad] = R(e); }
  out.rect.opts = [...document.querySelectorAll('[data-ui="bar-secim-opt"]')].filter(vis).map(R);
  // text inside its window: a label/value must sit inside the field's inner box (the field box minus 2 px)
  for (const f of document.querySelectorAll('[data-ui="bar"] .ui-field')) {
    if (!vis(f)) continue; const fr = f.getBoundingClientRect();
    for (const t of f.querySelectorAll('.ui-label, .ui-value')) { if (!vis(t)) continue; const r = t.getBoundingClientRect();
      if (t.scrollWidth > t.clientWidth + 1) out.tasma.push(t.dataset.ui + ' wider than its box');
      const cs = getComputedStyle(f), pl = parseFloat(cs.paddingLeft) - 3, pr = parseFloat(cs.paddingRight) - 3; if (r.left < fr.left + pl || r.right > fr.right - pr || r.top < fr.top || r.bottom > fr.bottom) out.tasma.push(t.dataset.ui + ' outside ' + f.dataset.ui); } }
  for (const t of document.querySelectorAll('[data-ui="bar"] [data-ui-fit]')) if (vis(t) && t.scrollWidth > t.clientWidth + 1) out.tasma.push(t.dataset.ui + ' clipped');
  try { out.boga = SahneOyun.test ? null : null; const k = Sahne.test && Sahne.test.durum && Sahne.test.durum().oyun; out.kutu = k && k.kutu; } catch (e) {}
  out.W = innerWidth; out.H = innerHeight; return out; })()`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  tmpOn(); let p, m; const kayit = {}, jpgs = [];
  try {
    m = await mockBaslat({ port: PORT });
    for (const [w, h] of BOYUT) {
      p = await cdp().open({ width: w, height: h });
      const adim = ms => p.eval(`(() => { Sahne.step(${ms}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${ms}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
      const cok = async ms => { for (let t = 0; t < ms; t += 50) await adim(50); };
      const shot = async ad => { const f = path.join(OUT, w + 'x' + h + '-' + ad + '.jpg'); await p.shot(f); jpgs.push(f); kayit[w + 'x' + h + '-' + ad] = await p.eval(OLC); };
      const bitir = async () => { for (let i = 0; i < 600 && await p.eval('Kabuk.son.durum().busy'); i++) await adim(50); await cok(400); };
      const ac = async q => {
        await p.goto(m.url(Object.assign({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }, q)));
        await p.until('window.__hazir || window.__hata', 40000);
        await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
        await cok(1200);
      };
      for (const d of DURUM) {
        const buyuk = d.startsWith('buyuk');
        m.sifirla(true);
        m.ayar(buyuk ? { currency: 'XGC', balance: 1000000 * S, defaultBetLevel: 100 * S, force: { angry: OR.angry.kazanc } } : { currency: 'USD', balance: 1000 * S, defaultBetLevel: 1 * S, force: { angry: OR.angry.kazanc } });
        await ac(buyuk ? { social: 'true', currency: 'XGC' } : {});
        if (d === 'bosta') { await shot(d); continue; }
        if (d === 'buyuk') { p.eval('Kabuk.son.spin()').catch(() => {}); await bitir(); await shot(d); continue; }
        p.eval('Kabuk.son.spin()').catch(() => {}); await cok(1500); await shot(d); await bitir();
      }
      await p.close(); p = null;
    }
  } finally { if (p) await p.close().catch(() => {}); if (m) await m.kapat(); tmpOff(); }
  const cols = Math.min(4, DURUM.length);
  spawnSync('python', [path.join(__dirname, 'sheet.py'), path.join(OUT, 'bar-v2.jpg'), String(cols), '330'].concat(jpgs), { stdio: 'inherit' });
  yaz(path.join(OUT, 'olcum.json'), kayit);
  const kotu = Object.entries(kayit).filter(([, v]) => v.tasma.length);
  for (const [k, v] of kotu) console.log(k + ': ' + v.tasma.join('; '));
  console.log(kotu.length ? kotu.length + ' shots with text outside its window' : 'every bar text inside its window in every shot');
  process.exit(kotu.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
