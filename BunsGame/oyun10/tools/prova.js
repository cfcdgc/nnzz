#!/usr/bin/env node
/* Dev probe (look at the art while fixing it): the real game on the manual clock at one or more sizes, no rounds played.
     node tools/prova.js [--boyut 1920x990,390x844] [--yalniz maskot,giris,kol,toplam]
   qa/prova/<size>/maskot-<pose>.png   the dealer at full size in some poses (+ the line arm out)
   qa/prova/<size>/giris-<kind>-<t>.jpg the bonus intro scenes (called directly, the shell's ctx faked) at a few moments
   qa/prova/<size>/bilgi.json           arm roots, the visible rectangle and some objects in block units */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat } = require('./ortak.js');
const A = args(), BOYUT = String(A.boyut || '1920x990,390x844').split(',').map(s => s.split('x').map(Number));
const YALNIZ = String(A.yalniz || 'maskot,giris,kol,toplam').split(',');
const py = process.platform === 'win32' ? 'python' : 'python3';
const UC_OLC = `(() => { const g0 = SahneOyun.sahneGiris, W = Sahne.app.screen.width, H = Sahne.app.screen.height, o = window.__uc = { kare: 0, sol: 1e9, sag: -1e9, ust: 1e9, yaziUstu: 0, kesik: [] };
  const kes = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const dur = Sahne.every(() => { const g = SahneOyun.sahneGiris; if (!g || g !== g0) return; o.kare++;
    const parca = [g.P ? g.P.view : g.F].concat(...(g.kollar || []).map(k => [k.g, k.sp])).filter(x => x && !x.destroyed && x.visible && x.worldVisible !== false);
    for (const x of parca) { const b = x.getBounds(); if (!(b.width > 0)) continue; o.sol = Math.min(o.sol, b.x); o.sag = Math.max(o.sag, b.x + b.width); o.ust = Math.min(o.ust, b.y); }
    const yazi = [g.ad, g.say].filter(x => x && x.visible && x.worldVisible !== false && x.alpha > 0.5).map(x => x.getBounds());
    for (const k of g.kollar || []) if (k.sp && k.sp.visible && k.sp.worldVisible !== false && yazi.some(y => kes(k.sp.getBounds(), y))) o.yaziUstu++;
  }, { ambient: false });
  window.__ucOlc = () => { dur(); return { kare: o.kare, solTasma: Math.round(Math.max(0, -o.sol)), sagTasma: Math.round(Math.max(0, o.sag - W)), ustTasma: Math.round(Math.max(0, -o.ust)), elYaziUstunde: o.yaziUstu, ekran: [W, H], ayakMasaPx: g0.ayakPay == null ? null : g0.ayakPay }; }; })()`;
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); return new Promise(r => setTimeout(r, 0)); })()`);
const KIRP = `import sys, json
from PIL import Image
for src, out, x, y, w, h in json.load(open(sys.argv[1], encoding='utf8')):
    im = Image.open(src); k = im.width / float(sys.argv[2])
    im.crop((max(0, int(x * k)), max(0, int(y * k)), min(im.width, int((x + w) * k)), min(im.height, int((y + h) * k)))).save(out)`;
(async () => {
  tmpOn(); let mock = null;
  try {
    mock = await mockBaslat({ port: AYAR.port + 7 });
    for (const [W, H] of BOYUT) {
      const D = path.join(QA, 'prova', W + 'x' + H); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
      const p = await cdp().open({ width: W, height: H }); const is = [];
      await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
      if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
      await adim(p, 2500);
      const kutu = `(o => { const r = Sahne.app.canvas.getBoundingClientRect(), k = r.width / Sahne.app.screen.width, b = o.getBounds(); return [b.x * k + r.left, b.y * k + r.top, b.width * k, b.height * k]; })`;
      const bilgi = JSON.parse(await p.eval(`JSON.stringify((() => { const S = SahneOyun, d = S.dekor, B = d.blok, M = S.maskot, Y = Sahne.yerlesim, G = Y.gorunen;
        const yerel = o => { const b = o.getBounds(), a = B.toLocal({ x: b.x, y: b.y }), c = B.toLocal({ x: b.x + b.width, y: b.y + b.height }); return [Math.round(a.x), Math.round(a.y), Math.round(c.x), Math.round(c.y)]; };
        const kok = n => { const q = M.nokta(n, 70, 40); return q && [Math.round(q.x + M.view.x), Math.round(q.y + M.view.y)]; };
        const v0 = B.toLocal(Sahne.app.stage.toGlobal({ x: G.x, y: G.y })), v1 = B.toLocal(Sahne.app.stage.toGlobal({ x: G.x + G.w, y: G.y + G.h }));
        return { port: S.durum.port, gorunen: [Math.round(v0.x), Math.round(v0.y), Math.round(v1.x), Math.round(v1.y)], kokL: kok('kokL'), kokR: kok('kokR'), maskot: yerel(M.view),
          perde: yerel(d.sar.perde), logo: yerel(d.sar.logo), serbest: S.serbest, olcek: S.durum.s }; })())`));
      fs.writeFileSync(path.join(D, 'bilgi.json'), JSON.stringify(bilgi, null, 1));
      if (YALNIZ.includes('maskot')) for (const [poz, ms] of [['idle', 900], ['sad', 450], ['bonus', 380], ['react_big', 520]]) {
        await p.eval(`void SahneOyun.maskot.tepki(${JSON.stringify(poz)})`); await adim(p, ms);
        const f = path.join(D, 'tam-' + poz + '.png'); await p.shot(f);
        const b = JSON.parse(await p.eval(`JSON.stringify(${kutu}(SahneOyun.maskot.view))`));
        is.push([f, path.join(D, 'maskot-' + poz + '.png'), b[0] - 260, Math.max(0, b[1] - 120), b[2] + 520, H]);
        await p.eval('void (SahneOyun.maskot.birak && SahneOyun.maskot.birak())'); await adim(p, 1400);
      }
      if (YALNIZ.includes('kol')) {
        await p.eval(`window.__kol = SahneOyun.hatKolu(Motor.LINES.findIndex(l => l[6] === 4), 2); void window.__kol.uzat(0.3)`); await adim(p, 400);
        const f = path.join(D, 'tam-hatkolu.png'); await p.shot(f); await p.eval('window.__kol.kaldir()');
      }
      if (YALNIZ.includes('giris')) for (const kind of ['river', 'arms', 'stacked']) {
        await p.eval(`void (window.__g = SahneOyun.bonusGiris({ kind: ${JSON.stringify(kind)}, spins: ${kind === 'arms' ? 8 : 10}, say: cb => new Promise(r => { cb(${kind === 'arms' ? 8 : 10}, true); r(); }) }))`);
        await new Promise(r => setTimeout(r, 400));
        let n = 0; while (n++ < 50 && !await p.eval('!!SahneOyun.sahneGiris')) await adim(p, 50);
        await p.eval(UC_OLC);
        const T = await p.eval('SahneOyun.sahneGiris.D.T');
        for (const t of [0.3, 0.9, 1.4, T + 0.2]) {
          let m = 0; while (m++ < 300 && await p.eval('SahneOyun.sahneGiris.t') < t) await adim(p, 33);
          await p.shot(path.join(D, 'giris-' + kind + '-' + t.toFixed(1) + '.jpg'));
        }
        console.log(W + 'x' + H, kind, 'uc', await p.eval('JSON.stringify(window.__ucOlc())'));
        await p.eval('SahneOyun.bonusGirisBitti({ hizli: true })'); await adim(p, 200);
      }
      if (YALNIZ.includes('toplam')) for (const kind of ['river', 'arms', 'stacked']) {
        // the bonus total scene (0.3.3), the shell's ctx faked: way in, held, the count's end reaction; the kit's amount line is
        // marked by a thin line at ctx.yer
        await p.eval(`void (window.__t = SahneOyun.sayimSahnesi('bonustotal', { kind: ${JSON.stringify(kind)}, capped: ${kind === 'stacked'}, yer: y => { window.__yer = y; }, sayim: cb => { window.__tcb = cb; }, atla: () => {} }))`);
        await new Promise(r => setTimeout(r, 400));
        let n = 0; while (n++ < 50 && !await p.eval('!!SahneOyun.sahneGiris')) await adim(p, 50);
        for (const t of [0.35, 1.2]) { let m = 0; while (m++ < 300 && await p.eval('SahneOyun.sahneGiris.t') < t) await adim(p, 33);
          await p.eval(`(() => { const d = document.createElement('div'); d.id = 'yer-cizgi'; d.style.cssText = 'position:fixed;left:0;right:0;height:2px;background:#0f0;z-index:99;top:' + (window.__yer * innerHeight) + 'px'; document.getElementById('yer-cizgi') || document.body.appendChild(d); })()`);
          await p.shot(path.join(D, 'toplam-' + kind + '-' + t.toFixed(2) + '.jpg')); }
        await p.eval('window.__tcb && window.__tcb(1, true)'); await adim(p, 200); await p.shot(path.join(D, 'toplam-' + kind + '-bitti.jpg'));
        await p.eval("SahneOyun.sayimSahnesiBitti('bonustotal', { hizli: true })"); await adim(p, 200);
      }
      console.log(W + 'x' + H, JSON.stringify(bilgi), 'errors', JSON.stringify(p.errors.slice(0, 4)));
      await p.close().catch(() => {});
      const j = path.join(D, 'k.json'); fs.writeFileSync(j, JSON.stringify(is)); spawnSync(py, ['-c', KIRP, j, W], { stdio: 'inherit' });
    }
  } finally { if (mock) await mock.kapat(); tmpOff(); }
})().catch(e => { console.error(e); process.exit(1); });
