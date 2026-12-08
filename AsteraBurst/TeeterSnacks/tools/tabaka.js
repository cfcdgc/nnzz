#!/usr/bin/env node
/* The chef's contact sheet (qa/SEF-TABAKA.jpg): welcome, idle scene, the approach (a snack teetering on the lip, a round that
   sticks), a big win (a 20x DUMP, the kit's celebration), the girl full size at rest and at the kick's contact frame
   (qa/kanit/maskot/), the bar on a phone (390x844) and in the pop-out (400x225), the cover (3:4). Stepped clock (?clock=manual).
     node tools/tabaka.js [--port P+5]        -> qa/tabaka/*.jpg + qa/SEF-TABAKA.jpg (one low-resolution sheet)            */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, paket, sleep } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 5), OUT = path.join(QA, 'tabaka'), OR = (paket() || {}).ornekler || {};
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
const adimCok = async (p, ms) => { for (let t = 0; t < ms; t += 50) await adim(p, Math.min(50, ms - t)); };
async function boy(p, w, h) { for (let i = 0; i < 8; i++) { await p.size(w, h, false); if (await p.until(`innerWidth === ${w} && innerHeight === ${h}`, 1500)) return; await p.size(w + 1, h + 1, false); await sleep(150); } }
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); tmpOn();
  let p = null, m = null, kod = 0;
  try {
    m = await mockBaslat({ port: PORT });
    p = await cdp().open({ width: 1280, height: 720 });
    const ac = async (q) => {
      await p.goto(m.url(Object.assign({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }, q)));
      if (!await p.until('window.__hazir || window.__hata || (window.Kabuk && Kabuk.son && Kabuk.son.ui.isOpen("intro"))', 40000)) throw new Error('game not ready');
      await adimCok(p, 1500);
    };
    const shot = async ad => { await p.eval('new Promise(r => setTimeout(r, 50))'); await p.shot(path.join(OUT, ad + '.jpg')); };
    // welcome
    m.sifirla(true); await ac({ giris: 1 }); await adimCok(p, 2500); await shot('1-giris');
    // idle scene
    m.sifirla(true); await ac({}); await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
    await adimCok(p, 3000); await shot('2-bosta');
    // the approach: a round whose coin sticks, caught while the snack leans over the lip
    m.ayar({ force: { soda1: (OR.soda1 || {}).kayip } }); p.eval('Kabuk.son.spin()').catch(() => {});
    for (let i = 0; i < 80; i++) { await adimCok(p, 50); if (await p.eval('(SahneOyun.slotlar.soda || []).some(s => s.durus && s.durus.ileri > 0.5)')) break; }
    await adimCok(p, 150); await shot('3-yaklasma');
    for (let i = 0; i < 400 && await p.eval('Kabuk.son.durum().busy'); i++) await adim(p, 100);
    // a big win: 20x DUMP, the kit's celebration
    m.ayar({ force: { soda1: (OR.soda1 || {}).bosalma } }); p.eval('Kabuk.son.spin()').catch(() => {});
    for (let i = 0; i < 600; i++) { await adim(p, 50); if (await p.eval(`Kabuk.son.ui.isOpen('bigwin')`)) break; }
    await adimCok(p, 1600); await shot('4-buyuk');
    for (let i = 0; i < 600 && await p.eval('Kabuk.son.durum().busy'); i++) await adim(p, 100);
    // the bar on a phone and in the pop-out
    for (const [w, h, ad] of [[390, 844, '6-telefon'], [400, 225, '7-popout']]) { await boy(p, w, h); m.sifirla(true); await ac({}); await boy(p, w, h); await adimCok(p, 1500); await shot(ad); }
  } catch (e) { console.error('tabaka:', e.stack || e); kod = 1; }
  finally { if (p) await p.close().catch(() => {}); if (m) await m.kapat(); tmpOff(); }
  if (kod) process.exit(kod);
  const py = String.raw`
import sys, os
from PIL import Image, ImageDraw
d, out, mk, kap = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
H = 300
def fit(im, h=H): return im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)
items = []
for f, ad in [('1-giris', 'giris'), ('2-bosta', 'bosta'), ('3-yaklasma', 'yaklasma'), ('4-buyuk', 'buyuk kazanc')]:
    items.append((fit(Image.open(os.path.join(d, f + '.jpg')).convert('RGB')), ad))
for f, ad in [('1-dinlenme', 'kiz dinlenme'), ('4-tekme-temas', 'kiz tekme')]:
    items.append((fit(Image.open(os.path.join(mk, f + '.jpg')).convert('RGB')), ad))
for f, ad in [('6-telefon', '390x844'), ('7-popout', '400x225')]:
    items.append((fit(Image.open(os.path.join(d, f + '.jpg')).convert('RGB')), ad))
items.append((fit(Image.open(kap).convert('RGB')), 'kapak 3:4'))
rows, row, w = [], [], 0
for it in items:
    if row and w + it[0].width > 1900: rows.append(row); row, w = [], 0
    row.append(it); w += it[0].width + 8
rows.append(row)
W = max(sum(i[0].width + 8 for i in r) for r in rows); S = Image.new('RGB', (W, len(rows) * (H + 26)), (24, 24, 28)); g = ImageDraw.Draw(S)
for y, r in enumerate(rows):
    x = 0
    for im, ad in r: S.paste(im, (x, y * (H + 26) + 22)); g.text((x + 4, y * (H + 26) + 5), ad, fill=(255, 230, 120)); x += im.width + 8
S.save(out, quality=80); print(out, S.size)
`;
  const r = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', py, OUT, path.join(QA, 'SEF-TABAKA.jpg'), path.join(QA, 'kanit', 'maskot'), path.join(QA, 'kapak', 'kapak-3x4.jpg')], { encoding: 'utf8' });
  console.log(r.stdout, r.stderr); process.exit(r.status);
})();
