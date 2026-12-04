#!/usr/bin/env node
/* Fix-round evidence (2 Dec 2026 night, orkestra/k2-2aralik/DUZELTME-2aralik-gece.md §5) of the real game on the manual clock:
     node tools/kanit03.js [--out <dir>] [--yalniz giris,hat,mystery,maskot]     (default <root>/orkestra/kanit03)
   BG30-giris-<kind>.jpg  each bonus intro scene: start, middle, held last frame with the kit's hint (river, arms, stacked)
   BG30-hat.jpg           a line win: at the spin's end, +1 s and +3 s; board brightness measured in code
   BG30-mystery.jpg       the Mystery Deck purchase spin, every frame labelled with the board's mean brightness
   BG30-maskot-ham/*      full-size mascot frames (idle, every reaction, the line arm out) for qa/kanit/anatomi.md
   Every frame is checked in code (one colour / empty -> shot again, 6 tries). Round ids come from the engine. Muted, one browser. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), OUT = path.resolve(A.out || path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit03')), TMPD = path.join(QA, 'kanit', 'kanit03');
const YALNIZ = A.yalniz ? String(A.yalniz).split(',') : ['giris', 'hat', 'mystery', 'maskot'];
const py = process.platform === 'win32' ? 'python' : 'python3';
const HARF = 'TJQKA', YUKSEK = 'CGRP';
const hatId = kimlikBul('base', b => { const w = b.events.find(e => e.type === 'win'); return !b.events.some(e => e.type === 'fsTrigger' || e.type === 'sleeve') && w && w.lines.length >= 2 && w.lines.some(l => HARF.includes(l.sym)) && w.lines.some(l => YUKSEK.includes(l.sym)) && b.payoutMultiplier < 1500; }, 40000);
const myId = kind => kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === kind) && b.payoutMultiplier < 80000, 4000);
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
const pyc = (code, ...a) => { const r = spawnSync(py, ['-c', code, ...a.map(String)], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); return r.stdout.trim(); };
// one frame: shot, then checked (std of the luminance; a flat frame is a failed headless shot) -> shot again
const DENETIM = `import sys\nfrom PIL import Image, ImageStat\nim=Image.open(sys.argv[1]).convert('L').resize((160,90))\nprint(round(ImageStat.Stat(im).stddev[0],1))`;
// mean brightness (0..255) of a rectangle of a frame
const PARLAK = `import sys\nfrom PIL import Image, ImageStat\nc=[int(float(x)) for x in sys.argv[2].split(',')]\nprint(round(ImageStat.Stat(Image.open(sys.argv[1]).convert('L').crop(c)).mean[0],2))`;
const parlak = (f, kutu) => +pyc(PARLAK, f, kutu.join(','));
// sheet with a caption under every frame
const SERIT = `import sys, json
from PIL import Image, ImageDraw, ImageFont
out, cols, cw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); items = json.loads(open(sys.argv[4], encoding='utf8').read())
try: font = ImageFont.truetype('arial.ttf', 15)
except Exception: font = ImageFont.load_default()
ims = []
for it in items:
    im = Image.open(it['f']).convert('RGB'); im = im.resize((cw, int(im.height * cw / im.width)))
    c = Image.new('RGB', (cw, im.height + 24), (18, 18, 18)); c.paste(im, (0, 0)); ImageDraw.Draw(c).text((6, im.height + 4), it['t'], fill=(255, 235, 140), font=font); ims.append(c)
rows = (len(ims) + cols - 1) // cols; ch = max(i.height for i in ims)
s = Image.new('RGB', (cols * cw + (cols - 1) * 6, rows * ch + (rows - 1) * 6), (40, 40, 40))
for k, im in enumerate(ims): s.paste(im, ((k % cols) * (cw + 6), (k // cols) * (ch + 6)))
s.save(out, quality=86)`;
const serit = (out, cols, cw, items) => { const j = path.join(TMPD, path.basename(out) + '.json'); fs.writeFileSync(j, JSON.stringify(items)); pyc(SERIT, out, cols, cw, j); };

(async () => {
  tmpOn(); fs.mkdirSync(OUT, { recursive: true }); fs.rmSync(TMPD, { recursive: true, force: true }); fs.mkdirSync(TMPD, { recursive: true });
  let p = null, mock = null; const ozet = { hatId, olcum: {} };
  const kare = async (ad) => {
    const f = path.join(TMPD, ad + '.jpg');
    for (let i = 0; i < 6; i++) { await p.shot(f); const sd = +pyc(DENETIM, f); if (sd > 6) return f; await adim(p, 16); }
    throw new Error('flat frame 6 times: ' + ad);
  };
  const css = async expr => JSON.parse(await p.eval(`JSON.stringify((() => { const r = Sahne.app.canvas.getBoundingClientRect(), k = r.width / Sahne.app.screen.width, b = (${expr}); return [b.x * k + r.left, b.y * k + r.top, (b.x + (b.w || b.width)) * k + r.left, (b.y + (b.h || b.height)) * k + r.top]; })())`));
  try {
    mock = await mockBaslat({ port: AYAR.port + 5 });
    p = await cdp().open(A.dikey ? { width: 720, height: 1280 } : { width: 1280, height: 720 });
    const ac = async () => {
      await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
      if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
      await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
      await adim(p, 1500);
    };
    const mysteryAl = () => p.eval(`(async () => { const k = Kabuk.son; k.ozellik('mystery'); await new Promise(r => setTimeout(r, 50)); k.eylem('confirmOk', { id: 'mystery' }); await new Promise(r => setTimeout(r, 50)); k.ui.closeAll(); })()`);

    if (YALNIZ.includes('giris')) for (const kind of ['river', 'arms', 'stacked']) {
      const id = myId(kind); ozet['giris_' + kind] = id;
      mock.ayar({ force: { mystery: id } });
      await p.goto(mock.url({ clock: 'manual', giris: 0, mute: 1 }));
      if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
      await p.eval(`window.__tut = true; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
      await adim(p, 1500); await mysteryAl();
      p.eval('Kabuk.son.spin()').catch(() => {});
      let n = 0; while (n++ < 400 && !await p.eval('!!SahneOyun.sahneGiris')) await adim(p, 60);
      if (!await p.eval('!!SahneOyun.sahneGiris')) throw new Error('intro scene did not start: ' + kind);
      const T = await p.eval('SahneOyun.sahneGiris.D.T'), items = [];
      for (const [hedef, ad] of [[0.45, 'start'], [1.3, 'middle'], [T + 0.6, 'last frame + hint']]) {
        n = 0; while (n++ < 300 && await p.eval('SahneOyun.sahneGiris ? SahneOyun.sahneGiris.t : 99') < hedef) await adim(p, 33);
        if (ad.startsWith('last')) { let m = 0; while (m++ < 100 && !await p.eval(`document.querySelector('[data-ui="bonusintro"]').classList.contains('is-hazir')`)) { await adim(p, 50); await new Promise(r => setTimeout(r, 30)); } await adim(p, 400); }
        const t = await p.eval('SahneOyun.sahneGiris ? SahneOyun.sahneGiris.t.toFixed(2) : "-"');
        items.push({ f: await kare('giris-' + kind + '-' + items.length), t: kind + ' · ' + ad + ' · t=' + t + ' s' });
      }
      ozet.olcum['giris_' + kind] = JSON.parse(await p.eval(`JSON.stringify({ bekleyen: Kabuk.son.durum().bekleyen, ad: document.querySelector('[data-ui="bonusintro-name"]').textContent, spins: document.querySelector('[data-ui="bonusintro-spins-value"]').getAttribute('aria-label') || document.querySelector('[data-ui="bonusintro-spins-value"]').textContent, hazir: document.querySelector('[data-ui="bonusintro"]').classList.contains('is-hazir'), sahne: document.querySelector('[data-ui="bonusintro"]').classList.contains('is-sahne'), giris: SahneOyun.giris })`));
      serit(A.dikey ? path.join(TMPD, '..', 'BG30-giris-' + kind + '-dikey.jpg') : path.join(OUT, 'BG30-giris-' + kind + '.jpg'), 3, A.dikey ? 300 : 600, items);
      await p.eval('window.__tut = false');
    }

    if (YALNIZ.includes('hat')) {
      mock.ayar({ force: { base: hatId } }); await ac();
      const kutu = await css('SahneOyun.kutu() && (() => { const c = SahneOyun.tahtaKutu(), Y = Sahne.yerlesim; return { x: (c.x - Y.x) / Y.k, y: (c.y - Y.y) / Y.k, w: c.w / Y.k, h: c.h / Y.k }; })()');
      const once = await kare('hat-once'); const b0 = parlak(once, kutu);
      p.eval('Kabuk.son.spin()').catch(() => {});
      let n = 0; while (n++ < 400 && !await p.eval(`window.__oyun.kanca.includes('spinEnd')`)) await adim(p, 20);
      const items = [], olc = {};
      let gecen = 0;
      for (const [sn, ad] of [[0, '0'], [1, '1'], [2, '2'], [3, '3']]) {
        for (; gecen < sn * 1000; gecen += 100) await adim(p, 100);
        const f = await kare('hat-' + ad); const b = parlak(f, kutu), d = JSON.parse(await p.eval('JSON.stringify(SahneOyun.tahta.durum ? SahneOyun.tahta.durum() : {})'));
        olc[ad] = { parlaklik: b, karartilan: d.karartilan, iz: d.iz, etiket: d.etiket, kazanan: d.kazanan };
        items.push({ f, t: 'spin end +' + sn + ' s · board ' + b.toFixed(1) + ' (before ' + b0.toFixed(1) + ') · dim ' + d.karartilan + ' · lines ' + d.iz });
      }
      // the same board, forced clean: the ratio of +3 s against it is the honest "back to full brightness" number
      await p.eval('SahneOyun.tahta.kazancTemizle(true)'); await adim(p, 300); const temiz = parlak(await kare('hat-temiz'), kutu);
      ozet.olcum.hat = { once: b0, temiz, sn: olc, oran2_temiz: +(olc['2'].parlaklik / temiz).toFixed(3), oran3_temiz: +(olc['3'].parlaklik / temiz).toFixed(3), oran3_once: +(olc['3'].parlaklik / b0).toFixed(3), sondur: await p.eval('SahneOyun.sayac.sondur || 0'), sonen: await p.eval('SahneOyun.sayac.sonen || 0'), sondurTur: await p.eval('SahneOyun.sayac.sondurTur || 0') };
      serit(path.join(OUT, 'BG30-hat.jpg'), 4, 600, items);
    }

    if (YALNIZ.includes('mystery')) {
      const id = myId('arms'); ozet.mysteryId = id;
      mock.ayar({ force: { mystery: id } }); await ac();
      const kutu = await css('(() => { const c = SahneOyun.tahtaKutu(), Y = Sahne.yerlesim; return { x: (c.x - Y.x) / Y.k, y: (c.y - Y.y) / Y.k, w: c.w / Y.k, h: c.h / Y.k }; })()');
      const b0 = parlak(await kare('my-once'), kutu);
      await mysteryAl(); await p.eval(`window.__kart = 0; setInterval(() => { if (Kabuk.son.durum().bekleyen === 'bonusintro') window.__kart = 1; }, 20)`);
      p.eval('Kabuk.son.spin()').catch(() => {});
      const items = [], seri = [];
      for (let i = 0; i < 40; i++) {
        await adim(p, 250); const f = await kare('my-' + String(i).padStart(2, '0')), b = parlak(f, kutu); seri.push(b);
        items.push({ f, t: (0.25 * (i + 1)).toFixed(2) + ' s · board ' + b.toFixed(1) + ' = ' + Math.round(100 * b / b0) + '%' });
        if (await p.eval('window.__kart === 1 || !!SahneOyun.sahneGiris')) break;
      }
      // frames covered by the closing curtain at the end are not the board: measured only while the curtain is open
      ozet.olcum.mystery = { once: b0, kare: seri.length, enDusuk: Math.min(...seri.slice(0, -2)), enDusukYuzde: Math.round(100 * Math.min(...seri.slice(0, -2)) / b0), seri };
      serit(path.join(OUT, 'BG30-mystery.jpg'), 5, 360, items.filter((x, i) => i % Math.max(1, Math.ceil(items.length / 20)) === 0 || i === items.length - 1));
    }

    if (YALNIZ.includes('maskot')) {
      const D = path.join(TMPD, 'maskot'); fs.mkdirSync(D, { recursive: true });
      await ac();
      const kutu = await css('(() => { const b = SahneOyun.maskot.view.getBounds(); const r = { x: b.x, y: b.y, w: b.width, h: b.height }; return r; })()');
      const crop = [Math.max(0, kutu[0] - 300), 0, 1280, 720];
      const durumlar = ['idle', 'react_small', 'react_big', 'bonus', 'sad', 'multiplier'], kar = {};
      kar.idle = await kare('maskot/idle');
      for (const d of durumlar.slice(1)) { await p.eval(`void SahneOyun.maskot.tepki(${JSON.stringify(d)})`); await adim(p, d === 'react_big' ? 520 : 380); kar[d] = await kare('maskot/' + d); await p.eval('void (SahneOyun.maskot.birak && SahneOyun.maskot.birak())'); await adim(p, 1400); }
      // the line arm out along the lowest line (the longest way from the dealer), mid-reach
      await p.eval(`window.__kol = SahneOyun.hatKolu(${await p.eval('Motor.LINES.findIndex(l => l[6] === 4)')}, 1); void window.__kol.uzat(0.3)`); await adim(p, 360);
      kar.hatKolu = await kare('maskot/hatKolu');
      // code check: every arm's first point sits on its root under the vest
      ozet.olcum.kollar = JSON.parse(await p.eval(`JSON.stringify(SahneOyun.kollar.map(k => ({ ad: k.d.ad, kok: k.d.kok, kat: k.d.kat })))`));
      await p.eval('window.__kol.kaldir()');
      ozet.maskot = { crop, kareler: kar };
      fs.writeFileSync(path.join(D, 'kareler.json'), JSON.stringify({ crop, kar }));
    }
    ozet.hatalar = p.errors.slice(0, 6);
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  fs.writeFileSync(path.join(QA, 'kanit', 'kanit03.json'), JSON.stringify(ozet, null, 1));
  console.log(JSON.stringify(ozet.olcum), 'errors', JSON.stringify(ozet.hatalar));
})().catch(e => { console.error(e); process.exit(1); });
