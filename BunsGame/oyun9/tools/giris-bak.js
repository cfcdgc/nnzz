/* giris-bak.js — this game's welcome screen as the player sees it, phone sizes included (owner 6 Dec 2026: on a phone the
   card pictures ran out of their cards and over the logo). The kit's kabuk-test runs the kit's own mini game, not ours.
   node tools/giris-bak.js [--boyut 390x844,...] [--cikti qa/giris]
   Per size: shot, then checks: every picture inside its own card (0 px out), cards do not overlap each other or the logo,
   texts not cut, continue inside the window, a tap on continue opens the game. Writes qa/giris/giris.txt; exit 1 on a failure. */
'use strict';
const fs = require('fs'), path = require('path'); const O = require('./ortak.js'); const a = O.args();
const BOY = String(a.boyut || '1280x720,1920x1080,800x450,400x225,390x844,390x700,375x667,305x560').split(',');
(async () => {
  O.tmpOn();
  const out = path.resolve(a.cikti || path.join(O.QA, 'giris')); fs.mkdirSync(out, { recursive: true });
  const m = await O.mockBaslat({ port: +a.port || 8839 });
  const satir = ['# giris-bak.js ' + new Date().toISOString()]; let kotu = 0;
  const t = (b, ad, ok, v) => { satir.push((ok ? 'ok   ' : 'FAIL ') + b.padEnd(10) + ad + (v === undefined ? '' : '  ' + JSON.stringify(v))); if (!ok) kotu++; };
  for (const b of BOY) {
    const [w, h] = b.split('x').map(Number);
    const p = await O.cdp().open({ width: w, height: h });
    try {
      await p.goto(m.url({ mute: 1 })); await p.until('window.__hazir || window.__hata', 60000);
      await p.until(`document.querySelector('[data-ui="intro"].is-ready')`, 30000); await p.wait(+a.bekle || 2500);
      await p.shot(path.join(out, b + '.jpg'));
      const r = JSON.parse(await p.eval(`JSON.stringify((() => {
        const R = e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
        const ic = (i, o) => i.x >= o.x - 1 && i.y >= o.y - 1 && i.r <= o.r + 1 && i.b <= o.b + 1;
        const kes = (p, q) => Math.max(0, Math.min(p.r, q.r) - Math.max(p.x, q.x)) * Math.max(0, Math.min(p.b, q.b) - Math.max(p.y, q.y)) > 4;
        const cards = [...document.querySelectorAll('[data-ui="intro-panel"], [data-ui="intro-card"]')].filter(e => e.offsetParent);
        const logoEl = document.querySelector('[data-ui="intro-logo"] img') || document.querySelector('[data-ui="intro-logo"]');
        const logo = logoEl ? R(logoEl) : null, C = cards.map(R);
        const disari = cards.map((c, k) => [...c.querySelectorAll('img, [data-ui="intro-panel-layer"], [data-ui="intro-layer"]')].filter(i => i.offsetParent)
          .map(i => { const q = R(i); return ic(q, C[k]) ? 0 : Math.round(Math.max(C[k].x - q.x, C[k].y - q.y, q.r - C[k].r, q.b - C[k].b)); }).reduce((x, y) => Math.max(x, y), 0));
        let ust = 0; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) if (kes(C[i], C[j])) ust++;
        const texts = cards.map(c => [...c.querySelectorAll('[data-ui$="-title"], [data-ui$="-text"]')].every(e => e.scrollHeight <= e.clientHeight + 2 && e.scrollWidth <= e.clientWidth + 2));
        const cont = document.querySelector('[data-ui="intro-continue"]'); const cr = cont ? R(cont) : null;
        return { n: cards.length, disari, ust, logoUst: logo ? C.filter(c => kes(c, logo)).length : -1, texts,
          cont: cr && cr.w > 0 && cr.x >= 0 && cr.y >= 0 && cr.r <= innerWidth && cr.b <= innerHeight, W: innerWidth, H: innerHeight }; })())`));
      t(b, '3 cards', r.n === 3, r.n);
      t(b, 'every picture inside its card (px out)', r.disari.every(x => x === 0), r.disari);
      t(b, 'cards do not overlap', r.ust === 0, r.ust);
      t(b, 'cards do not cover the logo', r.logoUst === 0, r.logoUst);
      t(b, 'card texts not cut', r.texts.every(Boolean), r.texts);
      t(b, 'continue inside the window', r.cont);
      await p.eval(`document.querySelector('[data-ui="intro-continue"]').click(), 1`);
      const acildi = await p.until('Kabuk.son && Kabuk.son.durum().faz === "oyun" && !Kabuk.son.ui.isOpen("intro")', 15000);
      t(b, 'continue opens the game', !!acildi);
      t(b, 'no page errors', !p.errors.length, p.errors.slice(0, 3));
    } catch (e) { t(b, 'run', false, String(e && e.message || e)); }
    finally { await p.close(); }
  }
  satir.push(kotu ? kotu + ' FAILED' : 'all passed');
  fs.writeFileSync(path.join(out, 'giris.txt'), satir.join('\n') + '\n'); console.log(satir.join('\n'));
  await m.kapat?.(); O.tmpOff(); process.exit(kotu ? 1 : 0);
})();
