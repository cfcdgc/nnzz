#!/usr/bin/env node
/* v0.3.0 before/after proof frames for the chief (orkestra/kanit29/AW21-*.jpg), real game on the mock RGS, manual clock:
     node tools/kanit29.js [bosta kazanc maskot] [--eski qa/v021-on]
   "before" = the v0.2.1 front end unpacked from release/v0.2.1 (qa/v021-on), "after" = game/. Same engine, same round ids.
     bosta   4 s of idle, 8 frames 500 ms apart, before row / after row (after: one bat sent at the strip's start, they also
             come on their own every 6-12 s)                                                 -> AW21-bosta.jpg
     kazanc  a letter cluster win and a high-symbol cluster win (engine rounds), 8 frames 160 ms apart around the cluster,
             before / after                                                                   -> AW21-kazanc.jpg
     maskot  the chest at full size (after), then react_big and a bite as strips (before / after) -> AW21-maskot.jpg
   One browser through kits/tools/cdp.js; the mock servers are closed and the temp profile removed at the end. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), OUT = path.resolve(path.join(ROOT, '..', '..', 'orkestra', 'kanit29')), TMPD = path.join(QA, 'kanit29');
const ESKI = path.resolve(A.eski || path.join(QA, 'v021-on'));
const E = require(path.join(ROOT, 'engine.js'));
const sec = A._.length ? A._ : ['bosta', 'kazanc', 'maskot'];
const py = process.platform === 'win32' ? 'python' : 'python3';
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const ilkKume = b => b.events.find(e => e.type === 'clusterWin');
const ID = {
  harf: kimlikBul('base', b => { const k = ilkKume(b); return sade(b) && k && k.clusters.length === 1 && /^L/.test(k.clusters[0].sym) && k.clusters[0].cells.length >= 6; }),
  yuksek: kimlikBul('base', b => { const k = ilkKume(b); return sade(b) && k && k.clusters.length === 1 && /^H[12]/.test(k.clusters[0].sym) && k.clusters[0].cells.length >= 5; }),
};
let p, mock;
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function ac(kok, cfg) {
  if (mock) await mock.kapat();
  mock = await mockBaslat({ port: AYAR.port + 5, kok });
  if (cfg) mock.ayar(cfg);
  await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
  const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
  await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 30)`);
  await adim(800);
}
async function bekle(expr, ms, a) { for (let t = 0; t < (ms || 60000); t += (a || 50)) { if (await p.eval(expr)) return true; await adim(a || 50); } return false; }
const birlestir = (ad, w, h, items) => {
  const f = path.join(TMPD, ad + '.json'), spec = { out: path.join(OUT, 'AW21-' + ad + '.jpg'), w, h, items };
  fs.writeFileSync(f, JSON.stringify(spec));
  const r = spawnSync(py, [path.join(__dirname, 'kare-birlestir.py'), f], { encoding: 'utf8' }); if (r.status) console.error(r.stderr);
  console.log('kare: ' + spec.out);
};
const kok = surum => (surum === 'once' ? ESKI : path.join(ROOT, 'game'));
const SURUM = { once: 'ONCE v0.2.1', sonra: 'SONRA v0.3.0' };

const K = {
  async bosta() {
    const items = [], n = 8, cw = 240, ch = 135;
    for (const [row, s] of [['once', 0], ['sonra', 1]]) {
      await ac(kok(row)); await adim(3000);
      if (row === 'sonra') await p.eval('SahneOyun.yarasa.uc(), 1');
      for (let i = 0; i < n; i++) {
        const f = path.join(TMPD, 'bosta-' + row + '-' + i + '.png'); await p.shot(f);
        items.push({ file: f, scale: cw / 1280, at: [i * cw, 18 + s * (ch + 18)], label: i === 0 ? SURUM[row] + '  t=0 ms' : 't=' + i * 500 });
        await adim(500);
      }
    }
    birlestir('bosta', n * cw, 2 * (ch + 18) + 4, items);
  },
  async kazanc() {
    const items = [], n = 8, cw = 210; let y = 0;
    for (const [ad, id] of [['harf', ID.harf], ['yuksek', ID.yuksek]]) {
      const k = ilkKume(E.playRound('base', id)).clusters[0];
      for (const row of ['once', 'sonra']) {
        await ac(kok(row), { force: { base: id } }); p.eval('Kabuk.son.spin()').catch(() => {});
        await bekle('(Sahne.test.durum().oyun.sayac.olay.clusterWin || 0) >= 1', 60000, 20);
        // the crop: a square around the cluster (page px), the same for every frame
        const kutu = JSON.parse(await p.eval(`JSON.stringify((() => { const t = SahneOyun.tahta, pts = ${JSON.stringify(k.cells)}.map(([c, r]) => t.view.toGlobal(t.cellCenter(c, r)));
          const xs = pts.map(q => q.x), ys = pts.map(q => q.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
          const cell = SahneOyun.kutu().hucre, s = Math.min(300, Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + cell * 1.9);
          return [cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2].map(Math.round); })())`));
        for (let i = 0; i < n; i++) {
          const f = path.join(TMPD, 'kazanc-' + ad + '-' + row + '-' + i + '.png'); await p.shot(f);
          const s = cw / (kutu[2] - kutu[0]);
          items.push({ file: f, crop: kutu, scale: s, at: [i * cw, y + 18], label: i === 0 ? SURUM[row] + ' ' + (ad === 'harf' ? 'harf ' : 'yuksek ') + k.sym + ' id ' + id : 't=' + i * 160 });
          await adim(160);
        }
        y += cw + 20;
      }
    }
    birlestir('kazanc', n * cw, y + 4, items);
  },
  async maskot() {
    const items = [], n = 8, cw = 230, ch = 210;
    // the chest at full size, after (one look at it: no part over the face, no gap at a joint)
    await ac(kok('sonra')); await adim(1500);
    const tam = path.join(TMPD, 'maskot-tam.png'); await p.shot(tam);
    items.push({ file: tam, crop: [300, 0, 980, 620], scale: 1, at: [0, 18], label: 'SONRA v0.3.0 maskot tam boy (1280x720, 1:1)' });
    let y = 640;
    for (const [klip, araMs] of [['react_big', 280], ['bite_L', 100], ['yawn', 300]]) {
      for (const row of ['once', 'sonra']) {
        if (row === 'once' && klip === 'yawn') continue;                       // v0.2.1 has no yawn
        await ac(kok(row)); await adim(1200);
        await p.eval(`SahneOyun.maskot.tepki(${JSON.stringify(klip)}), 1`);
        for (let i = 0; i < n; i++) {
          const f = path.join(TMPD, 'maskot-' + klip + '-' + row + '-' + i + '.png'); await p.shot(f);
          items.push({ file: f, crop: [300, 0, 980, 620], scale: cw / 680, at: [i * cw, y + 18], label: i === 0 ? SURUM[row] + ' ' + klip : 't=' + i * araMs });
          await adim(araMs);
        }
        y += ch + 20;
      }
    }
    birlestir('maskot', Math.max(n * cw, 680), y + 4, items);
  },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMPD, { recursive: true }); tmpOn();
  if (!fs.existsSync(path.join(ESKI, 'index.html'))) { console.error('the old front end is missing: unpack release/v0.2.1/*-frontend.zip to ' + ESKI); process.exit(2); }
  try {
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { try { await K[s](); } catch (e) { console.error('kanit29 ' + s + ': ' + (e && e.stack || e)); } }
    if (p.errors.length) console.log('page errors: ' + p.errors.slice(0, 4).join(' | '));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  console.log(JSON.stringify(ID));
})().catch(e => { console.error(e); process.exit(1); });
