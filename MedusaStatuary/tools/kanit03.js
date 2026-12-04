#!/usr/bin/env node
/* Fix-round evidence (2 Dec 2026 night, orkestra/k2-2aralik/DUZELTME-2aralik-gece.md §5) of the real game on the manual clock:
     node tools/kanit03.js [--out <dir>] [--yalniz giris,hat,mystery,maskot] [--dikey]     (default <root>/orkestra/kanit03)
   AW31-giris-<kind>.jpg  each bonus intro scene (garden, glare, unveiled): start, middle, held last frame with the kit's hint
   AW31-hat.jpg           a winning round: at the spin's end, +1 s and +3 s; board brightness measured in code
   AW31-mystery.jpg       the Mystery Stare purchase spin, every frame labelled with the board's mean brightness
   qa/kanit/kanit03/maskot/*.jpg  full-size Medusa frames (idle and every reaction) for qa/kanit/anatomi.md (sheet: tools/maskot-levha.py)
   Every frame is checked in code (one colour / empty -> shot again, 6 tries). Round ids come from the engine. Muted, one browser. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), OUT = path.resolve(A.out || path.join(ROOT, '..', '..', 'orkestra', 'kanit03')), TMPD = path.join(QA, 'kanit', 'kanit03');
const YALNIZ = A.yalniz ? String(A.yalniz).split(',') : ['giris', 'hat', 'mystery', 'maskot'];
const py = process.platform === 'win32' ? 'python' : 'python3';
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const hatId = kimlikBul('base', b => { const w = b.events.find(e => e.type === 'win'); return sade(b) && w && w.lines.length >= 2 && b.payoutMultiplier < 1500 && !b.events.some(e => e.type === 'wincap'); }, 40000);
const myId = kind => kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === kind) && b.payoutMultiplier < 200000, 20000);
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
const pyc = (code, ...a) => { const r = spawnSync(py, ['-c', code, ...a.map(String)], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); return r.stdout.trim(); };
const DENETIM = `import sys\nfrom PIL import Image, ImageStat\nim=Image.open(sys.argv[1]).convert('L').resize((160,90))\nprint(round(ImageStat.Stat(im).stddev[0],1))`;
const PARLAK = `import sys\nfrom PIL import Image, ImageStat\nc=[int(float(x)) for x in sys.argv[2].split(',')]\nprint(round(ImageStat.Stat(Image.open(sys.argv[1]).convert('L').crop(c)).mean[0],2))`;
const parlak = (f, kutu) => +pyc(PARLAK, f, kutu.join(','));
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
  tmpOn(); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMPD, { recursive: true });
  let p = null, mock = null; const ozet = { hatId, olcum: {} };
  const kare = async (ad) => {
    const f = path.join(TMPD, ad + '.jpg');
    for (let i = 0; i < 6; i++) { await p.shot(f); const sd = +pyc(DENETIM, f); if (sd > 6) return f; await adim(p, 16); }
    throw new Error('flat frame 6 times: ' + ad);
  };
  // the board's reel window in CSS px (SahneOyun.kutu() answers in CSS px of the page)
  const reel = async () => { const r = JSON.parse(await p.eval('JSON.stringify(SahneOyun.kutu().reel)')); return [r.x, r.y, r.x + r.w, r.y + r.h].map(Math.round); };
  try {
    mock = await mockBaslat({ port: AYAR.port + 5 });
    const BOY = A.boyut ? String(A.boyut).split('x').map(Number) : A.dikey ? [720, 1280] : [1280, 720];
    p = await cdp().open({ width: BOY[0], height: BOY[1] });
    const ac = async (o) => {
      await p.goto(mock.url(Object.assign({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }, o || {})));
      if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
      const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
      await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
      await adim(p, 1500);
    };
    // DENETIM-DONGUSU §1: the extreme point of every intro element over every frame, measured in code (gap to the window edge, px of the scene)
    const UC = `window.__uc = window.__uc || {}; (() => { const g = SahneOyun.sahneGiris; if (!g) return 0; const V = g.V, out = window.__uc[g.kind] = window.__uc[g.kind] || {};
      // only what can be seen: the union of the visible leaf sprites/graphics (alpha > 0.05), not empty glow boxes
      const yap = (o, B) => { if (!o || o.destroyed || !o.visible || o.worldAlpha <= 0.05 || o.renderable === false) return B; const ch = (o.children || []).filter(c => c.visible !== false);
        if (!ch.length) { const b = o.getBounds(); if (b.maxX > b.minX) { B.minX = Math.min(B.minX, b.minX); B.minY = Math.min(B.minY, b.minY); B.maxX = Math.max(B.maxX, b.maxX); B.maxY = Math.max(B.maxY, b.maxY); } return B; }
        for (const c of ch) yap(c, B); return B; };
      const ol = (ad, o) => { if (window.__ucCikis) ad = 'cikis:' + ad; const b = yap(o, { minX: 1e9, minY: 1e9, maxX: -1e9, maxY: -1e9 }); if (b.maxX < b.minX) return; const a = g.kap.toLocal({ x: b.minX, y: b.minY }), c = g.kap.toLocal({ x: b.maxX, y: b.maxY });
        const r = { sol: a.x - V.x, ust: a.y - V.y, sag: V.x + V.w - c.x, alt: V.y + V.h - c.y }, q = out[ad] = out[ad] || { sol: 1e9, ust: 1e9, sag: 1e9, alt: 1e9, n: 0 };
        for (const k in r) q[k] = Math.min(q[k], Math.round(r[k])); q.n++; };
      ol('medusa', g.M && g.M.view); ol('sutun', g.sutun); ol('ad', g.ad); ol('sayac', g.say); (g.heykel || []).forEach((h, i) => ol('heykel' + i, h.kap)); return 1; })()`;
    const uc = () => p.eval(UC);
    const mysteryAl = async () => { await p.eval(`Kabuk.son.ozellik('mystery')`); for (let i = 0; i < 40 && !await p.eval(`Kabuk.son.ui.isOpen('confirm')`); i++) await adim(p, 50);
      await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(p, 300); await p.eval('Kabuk.son.ui.closeAll()'); await adim(p, 300); };

    if (YALNIZ.includes('giris')) for (const kind of ['garden', 'glare', 'unveiled']) {
      const id = myId(kind); ozet['giris_' + kind] = id;
      mock.ayar({ force: { mystery: id } }); await ac({ hizli: 0 });
      await p.eval('window.__tut = true'); await mysteryAl();
      p.eval('Kabuk.son.spin()').catch(() => {});
      let n = 0; while (n++ < 600 && !await p.eval('!!SahneOyun.sahneGiris')) await adim(p, 60);
      if (!await p.eval('!!SahneOyun.sahneGiris')) throw new Error('intro scene did not start: ' + kind);
      const T = await p.eval('SahneOyun.sahneGiris.D.T'), items = [];
      for (const [hedef, ad] of [[0.45, 'start'], [1.45, 'middle'], [T + 0.6, 'last frame + hint']]) {
        n = 0; while (n++ < 300 && await p.eval('SahneOyun.sahneGiris ? SahneOyun.sahneGiris.t : 99') < hedef) { await adim(p, 33); await uc(); }
        if (ad.startsWith('last')) { let m = 0; while (m++ < 100 && !await p.eval(`document.querySelector('[data-ui="bonusintro"]').classList.contains('is-hazir')`)) { await adim(p, 50); await new Promise(r => setTimeout(r, 30)); } await adim(p, 400); }
        const t = await p.eval('SahneOyun.sahneGiris ? SahneOyun.sahneGiris.t.toFixed(2) : "-"');
        items.push({ f: await kare('giris-' + kind + '-' + items.length + (A.dikey ? '-d' : '')), t: kind + ' · ' + ad + ' · t=' + t + ' s' });
      }
      ozet.olcum['giris_' + kind] = JSON.parse(await p.eval(`JSON.stringify({ bekleyen: Kabuk.son.durum().bekleyen, ad: document.querySelector('[data-ui="bonusintro-name"]').textContent, spins: (e => e ? (e.getAttribute('aria-label') || e.textContent) : null)(document.querySelector('[data-ui="bonusintro-spins-value"]')), hazir: document.querySelector('[data-ui="bonusintro"]').classList.contains('is-hazir'), sahne: document.querySelector('[data-ui="bonusintro"]').classList.contains('is-sahne'), giris: SahneOyun.giris })`));
      // the way onto the board: tap, then how long until the scene is gone
      await p.eval(`window.__ucCikis = true; Kabuk.son.eylem('continue', { of: 'bonusintro' })`); let ms = 0; while (ms < 4000 && await p.eval('!!SahneOyun.sahneGiris')) { await uc(); await adim(p, 50); ms += 50; }
      ozet.olcum['giris_' + kind].gecisMs = ms;
      await p.eval('window.__ucCikis = false');
      ozet.olcum['giris_' + kind].uc = JSON.parse(await p.eval(`JSON.stringify((window.__uc || {})['${kind}'] || null)`));
      ozet.olcum['giris_' + kind].pencere = BOY.join('x');
      items.push({ f: await kare('giris-' + kind + '-3' + (A.dikey ? '-d' : '')), t: kind + ' · after the tap +' + (ms / 1000).toFixed(2) + ' s: the bonus board' });
      serit(A.dikey || A.boyut ? path.join(TMPD, 'AW31-giris-' + kind + '-' + (A.boyut || 'dikey') + '.jpg') : path.join(OUT, 'AW31-giris-' + kind + '.jpg'), 2, A.dikey ? 360 : 640, items);
      await p.eval('window.__tut = false');
    }

    if (YALNIZ.includes('hat')) {
      mock.ayar({ force: { base: hatId } }); await ac();
      const kutu = await reel();
      const once = await kare('hat-once'); const b0 = parlak(once, kutu);
      await p.eval('window.__oyun.kanca.length = 0');
      p.eval('Kabuk.son.spin()').catch(() => {});
      // the real end of the round: final() called and the shell settled it (balance updated, Spin back), audit 2 Dec night
      const BITTI = `window.__oyun.kanca.includes('final') && !Kabuk.son.durum().busy`;
      let n = 0; while (n++ < 4000 && !await p.eval(BITTI)) await adim(p, 20);
      if (!await p.eval(BITTI)) throw new Error('hat: the round was not settled in 80 s of game time');
      const items = [], olc = {};
      let gecen = 0;
      for (const sn of [0, 1, 3]) {
        for (; gecen < sn * 1000; gecen += 100) await adim(p, 100);
        const f = await kare('hat-' + sn); const b = parlak(f, kutu), d = JSON.parse(await p.eval('JSON.stringify(SahneOyun.tahta.durum ? SahneOyun.tahta.durum() : {})'));
        olc[sn] = { parlaklik: b, karartilan: d.karartilan, iz: d.iz, etiket: d.etiket, kazanan: d.kazanan, heykel: await p.eval('SahneOyun.heykeller.size') };
        items.push({ f, t: 'round end +' + sn + ' s · board ' + b.toFixed(1) + ' (before ' + b0.toFixed(1) + ') · dimmed ' + d.karartilan + ' · bands ' + d.iz + ' · labels ' + d.etiket });
      }
      await p.eval('SahneOyun.tahta.kazancTemizle(true)'); await adim(p, 300); const temiz = parlak(await kare('hat-temiz'), kutu);
      ozet.olcum.hat = { once: b0, temiz, sn: olc, oran3_temiz: +(olc[3].parlaklik / temiz).toFixed(3), oran3_once: +(olc[3].parlaklik / b0).toFixed(3), sondur: await p.eval('SahneOyun.sayac.sondur || 0'), sonen: await p.eval('SahneOyun.sayac.sonen || 0') };
      // the round's own win frame (bands on), for the record
      serit(path.join(OUT, 'AW31-hat.jpg'), 3, 600, items);
    }

    if (YALNIZ.includes('mystery')) {
      const id = myId('glare'); ozet.mysteryId = id;
      mock.ayar({ force: { mystery: id } }); await ac();
      const kutu = await reel();
      const b0 = parlak(await kare('my-once'), kutu);
      await mysteryAl(); await p.eval(`window.__kart = 0; setInterval(() => { if (Kabuk.son.durum().bekleyen === 'bonusintro') window.__kart = 1; }, 20)`);
      p.eval('Kabuk.son.spin()').catch(() => {});
      const items = [], seri = [];
      for (let i = 0; i < 60; i++) {
        await adim(p, 250); if (await p.eval('window.__kart === 1 || !!SahneOyun.sahneGiris')) break;
        const f = await kare('my-' + String(i).padStart(2, '0')), b = parlak(f, kutu); seri.push(b);
        items.push({ f, t: (0.25 * (i + 1)).toFixed(2) + ' s · board ' + b.toFixed(1) + ' = ' + Math.round(100 * b / b0) + '%' });
      }
      ozet.olcum.mystery = { once: b0, kare: seri.length, enDusuk: Math.min(...seri), enDusukYuzde: Math.round(100 * Math.min(...seri) / b0), seri };
      serit(path.join(OUT, 'AW31-mystery.jpg'), 5, 360, items.filter((x, i) => i % Math.max(1, Math.ceil(items.length / 20)) === 0 || i === items.length - 1));
    }

    if (YALNIZ.includes('maskot')) {
      const D = path.join(TMPD, 'maskot'); fs.mkdirSync(D, { recursive: true });
      await ac();
      const durumlar = [['idle', 0], ['spin', 300], ['anticipate', 380], ['petrify', 420], ['react_small', 380], ['react_big', 520], ['sad', 450], ['bonus', 380], ['multiplier', 380]], kar = {};
      for (const [d, ms] of durumlar) {
        if (d !== 'idle') await p.eval(`void SahneOyun.maskot.tepki(${JSON.stringify(d)})`);
        await adim(p, ms || 900); kar[d] = await kare('maskot/' + d);
        await p.eval('void (SahneOyun.maskot.birak && SahneOyun.maskot.birak())'); await adim(p, 1600);
      }
      const b = JSON.parse(await p.eval('JSON.stringify((() => { const r = Sahne.app.canvas.getBoundingClientRect(), k = r.width / Sahne.app.screen.width, b = SahneOyun.maskot.view.getBounds(); return [b.x * k + r.left, b.y * k + r.top, b.width * k, b.height * k]; })())'));
      ozet.maskot = { kutu: b, kareler: kar };
      fs.writeFileSync(path.join(D, 'kareler.json'), JSON.stringify({ kutu: b, kar }));
    }
    ozet.hatalar = p.errors.slice(0, 6);
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  fs.writeFileSync(path.join(QA, 'kanit', 'kanit03' + (A.boyut ? '-' + A.boyut : A.dikey ? '-dikey' : '') + '.json'), JSON.stringify(ozet, null, 1));
  console.log(JSON.stringify(ozet.olcum), 'errors', JSON.stringify(ozet.hatalar));
})().catch(e => { console.error(e); process.exit(1); });
