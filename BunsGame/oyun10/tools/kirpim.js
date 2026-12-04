#!/usr/bin/env node
/* Shots for the visual audit gate (studio-kit/gorsel-denetim/GORSEL-DENETIM.md): the real game on the manual clock, two sizes,
   every required state as a full frame, and every element of the screen as a 1:1 crop of that frame (no scaling).
     node tools/kirpim.js [--boyut 1920x990,390x844] [--out <dir>]      (default <root>/orkestra/kanit03/BG30-kirpim)
   <out>/<size>/NN-<state>.jpg          full frames
   <out>/<size>/kirp/NN-<state>--<element>.png   1:1 crops (CSS box of the element + a margin, in device pixels of the frame)
   <out>/LISTE.md                       one line per file: state, element, size (no verdicts: the auditor is someone else)
   States: idle; a line win at +0/+1/+2/+3 s after the spin end (board brightness and the dimmed-cell / line counts measured); each bonus intro (start, peak, tap hint); the Mystery Deck purchase
   spin; a big win; every mascot clip. Round ids come from the engine. Every frame is checked (flat -> shot again). Muted. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), OUT = path.resolve(A.out || path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit03', 'BG30-kirpim'));
// --yalniz buyuk: only the big-win frames, written over the same files of an existing set (LISTE.md gets a note line)
// --yalniz a,b: only those sections (dekor, hat, buyuk, toplam, mystery, giris); into an existing set the frames replace theirs and
// LISTE.md gets a note line, into a new folder a LISTE.md of its own is written. --giris stacked: only those intro scenes.
const YALNIZ = A.yalniz ? String(A.yalniz).split(',') : null, bol = k => !YALNIZ || YALNIZ.includes(k), EK = !!YALNIZ && fs.existsSync(path.join(OUT, 'LISTE.md'));
const GIRISLER = String(A.giris || 'river,arms,stacked').split(',');
const BOYUT = String(A.boyut || '1920x990,390x844').split(',').map(s => s.split('x').map(Number));
const py = process.platform === 'win32' ? 'python' : 'python3';
const pyc = (code, ...a) => { const r = spawnSync(py, ['-c', code, ...a.map(String)], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); return r.stdout.trim(); };
const STD = `import sys\nfrom PIL import Image, ImageStat\nprint(round(ImageStat.Stat(Image.open(sys.argv[1]).convert('L').resize((160,90))).stddev[0],1))`;
// crops: [[src, out, x, y, w, h], ...] in CSS px; the frame's own pixel scale is applied, the box is clamped to the frame
const KIRP = `import sys, json
from PIL import Image
for src, out, x, y, w, h in json.load(open(sys.argv[1], encoding='utf8')):
    im = Image.open(src); k = im.width / float(sys.argv[2])
    b = (max(0, int(x * k)), max(0, int(y * k)), min(im.width, int((x + w) * k + 0.999)), min(im.height, int((y + h) * k + 0.999)))
    if b[2] - b[0] >= 8 and b[3] - b[1] >= 8: im.crop(b).save(out)`;

const HARF = 'TJQKA', YUKSEK = 'CGRP';
const PARLAK = `import sys\nfrom PIL import Image, ImageStat\nim = Image.open(sys.argv[1]); k = im.width / float(sys.argv[2]); x, y, w, h = map(float, sys.argv[3:7])\nprint(round(ImageStat.Stat(im.convert('L').crop((int(x * k), int(y * k), int((x + w) * k), int((y + h) * k)))).mean[0], 2))`;
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const hatId = kimlikBul('base', b => { const w = b.events.find(e => e.type === 'win'); return sade(b) && !b.events.some(e => e.type === 'sleeve') && w && w.lines.length >= 2 && w.lines.some(l => HARF.includes(l.sym)) && w.lines.some(l => YUKSEK.includes(l.sym)) && b.payoutMultiplier < 1500; }, 40000);
const buyukId = kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2500 && b.payoutMultiplier < 8000, 200000);
const myId = kind => kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === kind) && b.payoutMultiplier < 80000, 4000);
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
// page helpers: CSS box of a Pixi object (union of several), of a DOM element
const YARDIM = `window.__kutu = (...os) => { const r = Sahne.app.canvas.getBoundingClientRect(), k = r.width / Sahne.app.screen.width; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const o of os) { if (!o || o.destroyed || !o.visible || o.worldVisible === false) continue; const b = o.getBounds(); if (!(b.width > 0 && b.height > 0)) continue; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); }
  return x1 > x0 ? [x0 * k + r.left, y0 * k + r.top, (x1 - x0) * k, (y1 - y0) * k] : null; };
  window.__dom = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width ? [b.left, b.top, b.width, b.height] : null; };`;

// every frame of an intro scene: the dealer's arms, hands and body measured against the screen edges (the bar hides the
// bottom on purpose, so only left / right / top count) and the hands against the painted name and count
const UC_OLC = `(() => { const g0 = SahneOyun.sahneGiris, W = Sahne.app.screen.width, H = Sahne.app.screen.height, o = window.__uc = { kare: 0, sol: 1e9, sag: -1e9, ust: 1e9, yaziUstu: 0, kesik: [] };
  const kes = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const dur = Sahne.every(() => { const g = SahneOyun.sahneGiris; if (!g || g !== g0) return; o.kare++;
    const parca = [g.P ? g.P.view : g.F].concat(...(g.kollar || []).map(k => [k.g, k.sp])).filter(x => x && !x.destroyed && x.visible && x.worldVisible !== false);
    for (const x of parca) { const b = x.getBounds(); if (!(b.width > 0)) continue; o.sol = Math.min(o.sol, b.x); o.sag = Math.max(o.sag, b.x + b.width); o.ust = Math.min(o.ust, b.y); }
    const yazi = [g.ad, g.say].filter(x => x && x.visible && x.worldVisible !== false && x.alpha > 0.5).map(x => x.getBounds());
    for (const k of g.kollar || []) if (k.sp && k.sp.visible && k.sp.worldVisible !== false && yazi.some(y => kes(k.sp.getBounds(), y))) o.yaziUstu++;
  }, { ambient: false });
  window.__ucOlc = () => { dur(); return { kare: o.kare, solTasma: Math.round(Math.max(0, -o.sol)), sagTasma: Math.round(Math.max(0, o.sag - W)), ustTasma: Math.round(Math.max(0, -o.ust)), elYaziUstunde: o.yaziUstu, ekran: [W, H], ayakMasaPx: g0.ayakPay == null ? null : g0.ayakPay, sayacBasPx: g0.sayBas == null ? null : g0.sayBas }; }; })()`;
(async () => {
  tmpOn(); if (!YALNIZ) fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const liste = [], ozet = { hatId, buyukId, boyut: {} };
  let mock = null;
  try {
    mock = await mockBaslat({ port: AYAR.port + 6 });
    for (const [W, H] of BOYUT) {
      const ad0 = W + 'x' + H, D = path.join(OUT, ad0), DK = path.join(D, 'kirp'); fs.mkdirSync(DK, { recursive: true });
      const p = await cdp().open({ width: W, height: H }); let no = 0; const kirpIs = [];
      const kare = async ad => {
        let f = path.join(D, String(++no).padStart(2, '0') + '-' + ad + '.jpg');
        if (EK) { const eski = fs.readdirSync(D).find(x => x.slice(3) === ad + '.jpg'); if (eski) f = path.join(D, eski); }
        for (let i = 0; i < 6; i++) { await p.shot(f); if (+pyc(STD, f) > 6) { liste.push([f, `| ${ad0} | ${path.basename(f)} | ${ad} | full frame |`]); return f; } await adim(p, 16); }
        throw new Error('flat frame 6 times: ' + ad);
      };
      // one crop per element: [name, box, margin]; boxes from the page at the moment of the frame
      const kirp = (f, ogeler) => { for (const [oge, b, m] of ogeler) { if (!b) continue; const pay = m == null ? 24 : m, o = path.join(DK, path.basename(f, '.jpg') + '--' + oge + '.png');
        kirpIs.push([f, o, b[0] - pay, b[1] - pay, b[2] + 2 * pay, b[3] + 2 * pay]); liste.push([o, `| ${ad0} | kirp/${path.basename(o)} | ${path.basename(f, '.jpg').slice(3)} | ${oge} (1:1) |`]); } };
      const barYazi = sel => p.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return e ? (e.getAttribute('aria-label') || e.innerText || e.textContent || '').replace(/\\s+/g, ' ').trim() : null; })()`);
      const kutu = expr => p.eval(`JSON.stringify(window.__kutu(${expr}))`).then(JSON.parse);
      const dom = s => p.eval(`JSON.stringify(window.__dom(${JSON.stringify(s)}))`).then(JSON.parse);
      const ac = async (o) => {
        await p.goto(mock.url(Object.assign({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }, o || {})));
        if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
        await p.eval(YARDIM + `window.__tut = false; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
        await adim(p, 1500);
      };
      const mysteryAl = () => p.eval(`(async () => { const k = Kabuk.son; k.ozellik('mystery'); await new Promise(r => setTimeout(r, 50)); k.eylem('confirmOk', { id: 'mystery' }); await new Promise(r => setTimeout(r, 50)); k.ui.closeAll(); })()`);
      const maskotK = () => kutu('SahneOyun.maskot.view, SahneOyun.dekor.arkaKolKap, SahneOyun.dekor.hatKolKap');
      const tahtaK = () => p.eval('JSON.stringify((() => { const c = SahneOyun.tahtaKutu(); return c && [c.x, c.y, c.w, c.h]; })())').then(JSON.parse);
      // the board's four edges (frame strips), the bar's two ends
      const kenarlar = async () => { const t = await tahtaK(); if (!t) return []; const s = Math.max(60, Math.round(t[3] * 0.12));
        return [['tahta-ust-kenar', [t[0], t[1], t[2], s]], ['tahta-alt-kenar', [t[0], t[1] + t[3] - s, t[2], s]], ['tahta-sol-kenar', [t[0], t[1], s, t[3]]], ['tahta-sag-kenar', [t[0] + t[2] - s, t[1], s, t[3]]]]; };
      const barUclar = async () => { const b = await dom('[data-ui="bar"]'); if (!b) return []; const u = Math.min(b[2] / 2, Math.max(160, b[2] * 0.22));
        return [['bar-sol-uc', [b[0], b[1], u, b[3]], 12], ['bar-sag-uc', [b[0] + b[2] - u, b[1], u, b[3]], 12]]; };
      const dekor = async () => { const o = [['maskot', await maskotK()], ['logo', await kutu('SahneOyun.dekor.sar.logo')], ['perde', await kutu('SahneOyun.dekor.sar.perde')]];
        // (the soft wall light has no edge of its own: it is in the full frame, not cropped; the chandelier is no longer shown, audit 2 K9)
        const n = await p.eval('SahneOyun.dekor.sar.lombozlar.length');
        for (let i = 0; i < n; i++) o.push(['lomboz-' + (i + 1), await kutu(`SahneOyun.dekor.sar.lombozlar[${i}].kap`), 48]);
        o.push(['lomboz-kesik', await kutu('SahneOyun.dekor.sar.lombozKes'), 24]);
        return o.concat(await kenarlar(), await barUclar()); };

      if (bol('dekor')) {
      // 1. idle: the whole screen and every element
      await ac(); await adim(p, 3000);
      { const f = await kare('bosta'); kirp(f, await dekor()); }
      // 2. every mascot clip at its strongest moment (the whole figure with every arm)
      for (const [d, ms] of [['idle', 900], ['puff', 420], ['spin', 300], ['anticipate', 380], ['react_small', 380], ['react_big', 520], ['sad', 450], ['bonus', 380], ['multiplier', 380]]) {
        await p.eval(`void SahneOyun.maskot.tepki(${JSON.stringify(d)})`); await adim(p, ms);
        const f = await kare('maskot-' + d), mb = await maskotK(); kirp(f, [['maskot', mb]]);
        if (mb) { ozet.maskot = ozet.maskot || {}; ozet.maskot[ad0 + ' ' + d] = [Math.round(Math.max(0, -mb[0])), Math.round(Math.max(0, mb[0] + mb[2] - W)), Math.round(Math.max(0, -mb[1]))]; }
        await p.eval('void (SahneOyun.maskot.birak && SahneOyun.maskot.birak())'); await adim(p, 1400);
      }
      }
      if (bol('hat')) {
      // 3. a line win: the spin's end, +1, +2, +3 s; the board's brightness against the same board forced clean
      mock.ayar({ force: { base: hatId } }); await ac();
      const parlak = (f, t) => +pyc(PARLAK, f, W, ...t), hat = {};
      p.eval('Kabuk.son.spin()').catch(() => {});
      { let n = 0; while (n++ < 400 && !await p.eval(`window.__oyun.kanca.includes('spinEnd')`)) await adim(p, 20); }
      let gecen = 0;
      for (const sn of [0, 1, 2, 3]) {
        for (; gecen < sn * 1000; gecen += 100) await adim(p, 100);
        const f = await kare('hat-kazanci-plus' + sn + 's'); const t = await tahtaK();
        const d = JSON.parse(await p.eval('JSON.stringify(SahneOyun.tahta.durum ? SahneOyun.tahta.durum() : {})'));
        hat[sn] = { parlaklik: parlak(f, t), karartilan: d.karartilan, iz: d.iz, etiket: d.etiket };
        kirp(f, [['tahta', t, 30], ['maskot', await maskotK()]]);
      }
      { await p.eval('SahneOyun.tahta.kazancTemizle(true)'); await adim(p, 300); const f = path.join(D, 'tmp-temiz.jpg'); await p.shot(f); const temiz = parlak(f, await tahtaK()); fs.rmSync(f);
        for (const sn in hat) hat[sn].oran = +(hat[sn].parlaklik / temiz).toFixed(3);
        ozet.hat = ozet.hat || {}; ozet.hat[ad0] = { temiz, sn: hat }; }
      }
      if (bol('buyuk')) {
      // 4. a big win (the shell's card held open; the stage celebrates behind it)
      mock.ayar({ force: { base: buyukId } }); await ac({ hizli: 0 });
      await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()').catch(() => {});
      { let n = 0; while (n++ < 600 && !await p.eval(`Kabuk.son.ui.isOpen('bigwin')`)) await adim(p, 50); }
      await adim(p, 900);      // mid-count: the bar's WIN shows nothing of its own while the card counts (ui-core 0.3.2)
      { const f = await kare('buyuk-kazanc-sayim-ortasi'); kirp(f, [['maskot', await maskotK()], ['kart', await dom('[data-ui="bigwin"]'), 0]].concat(await barUclar()));
        ozet.para = ozet.para || {}; ozet.para[ad0 + ' buyuk-kazanc'] = { kart: await barYazi('[data-ui="bigwin-amount"]'), barWin: await barYazi('[data-ui="bar-win-value"]') }; }
      await adim(p, 1500);
      { const f = await kare('buyuk-kazanc'); kirp(f, [['kart', await dom('[data-ui="bigwin"]'), 0]]); }
      // (audit 4, S16) after the count has ended: the card's final amount and the bar's WIN
      { let n = 0; while (n++ < 300 && await p.eval(`!!document.querySelector('.is-counting [data-ui="bigwin-amount"], [data-ui="bigwin"].is-counting')`)) await adim(p, 50);
        await adim(p, 600);
        const f = await kare('buyuk-kazanc-sayim-sonu'); kirp(f, [['kart', await dom('[data-ui="bigwin"]'), 0]].concat(await barUclar()));
        ozet.para = ozet.para || {}; ozet.para[ad0 + ' buyuk-kazanc-sonu'] = { kart: await barYazi('[data-ui="bigwin-amount"]'), barWin: await barYazi('[data-ui="bar-win-value"]') }; }
      await p.eval('window.__tut = false');
      }
      if (bol('toplam')) {
      // 4b. a bonus played through to its total card; one frame mid-count with the bar in view
      { mock.ayar({ force: { mystery: myId('river') } }); await ac({ hizli: 0 }); await p.eval('window.__tut = true'); await mysteryAl(); p.eval('Kabuk.son.spin()').catch(() => {});
        // only the intro is answered; the total card is held open and caught while it counts
        let n = 0; while (n++ < 3000 && !await p.eval(`Kabuk.son.ui.isOpen('bonustotal')`)) { await adim(p, 100);
          await p.eval(`(() => { const k = Kabuk.son, d = k.durum(); if (d.bekleyen === 'bonusintro') k.eylem('continue', { of: 'bonusintro' }); })()`); }
        if (!await p.eval(`Kabuk.son.ui.isOpen('bonustotal')`)) throw new Error('bonus total card did not open');
        // 0.3.3: the game's own total scene (sayimSahnesi): its way in, the count's middle, the held frame
        const TK = async () => [['krupiye', await kutu('(SahneOyun.sahneGiris && (SahneOyun.sahneGiris.P ? SahneOyun.sahneGiris.P.view : SahneOyun.sahneGiris.F))')],
          ['baslik', await kutu('SahneOyun.sahneGiris && SahneOyun.sahneGiris.ad')], ['tutar', await dom('[data-ui="bonustotal-amount"]'), 16]];
        await adim(p, 350);
        { const f = await kare('bonus-toplam-giris'); kirp(f, await TK()); }
        n = 0; while (n++ < 100 && !await p.eval(`document.querySelector('[data-ui="bonustotal"]').classList.contains('is-giris') === false`)) await adim(p, 50);
        await adim(p, 700);
        { const f = await kare('bonus-toplam-sayim-ortasi'); kirp(f, (await TK()).concat(await barUclar()));
          ozet.para = ozet.para || {}; ozet.para[ad0 + ' bonus-toplam'] = { kart: await barYazi('[data-ui="bonustotal-amount"]'), barWin: await barYazi('[data-ui="bar-win-value"]'), barTotal: await barYazi('[data-ui="bar-total-value"]') }; }
        n = 0; while (n++ < 200 && !await p.eval(`document.querySelector('[data-ui="bonustotal"]').classList.contains('is-hazir')`)) await adim(p, 50);
        await adim(p, 500);
        { const f = await kare('bonus-toplam-durus'); kirp(f, (await TK()).concat([['ipucu', await dom('[data-ui="bonustotal-hint"]'), 12]], await barUclar()));
          ozet.toplamSahne = ozet.toplamSahne || {}; ozet.toplamSahne[ad0] = JSON.parse(await p.eval('JSON.stringify({ sahne: SahneOyun.toplamSahne, kart: !!document.querySelector(\'[data-ui="bonustotal"].is-sahne\') })')); }
        await p.eval('window.__tut = false'); }
      }
      if (bol('mystery')) {
      // 5. the Mystery Deck purchase spin: frames every 250 ms until the curtain (timeline: board busy, dimmed cells); kept: two moments
      //    of the spin, the spin's end (reels stopped), +2 s after it (or the last frame before the curtain). The dimming is measured
      //    per cell: the same frame with every board tint and the Mystery light switched off is the reference (1.000 = not dimmed).
      { const id = myId('arms'); ozet.mysteryId = id;
        const basla = async () => { mock.ayar({ force: { mystery: id } }); await ac(); await mysteryAl(); p.eval('Kabuk.son.spin()').catch(() => {}); };
        await basla();
        const zaman = []; for (let i = 0; i < 80; i++) { await adim(p, 250);
          const z = JSON.parse(await p.eval('JSON.stringify({ son: Kabuk.son.durum().bekleyen === "bonusintro" || !!SahneOyun.sahneGiris || !!(SahneOyun.st && SahneOyun.st.perde), d: SahneOyun.tahta.durum() })'));
          if (z.son) break; zaman.push({ mesgul: z.d.mesgul || !!z.d.makara, kar: z.d.karartilan, iz: z.d.iz || 0 }); }
        let bit = zaman.findIndex((z, i) => i > 2 && !z.mesgul && zaman.slice(0, i).some(q => q.mesgul)); if (bit < 0) bit = zaman.length - 1;
        const en = zaman.reduce((b, z, i) => (i < bit && z.kar > zaman[b].kar ? i : b), 0), son = zaman.length - 1;
        const sec = [[Math.round(bit * 0.3), 'spin'], [en, 'en-karanlik'], [bit, 'spin-sonu'], [Math.min(bit + 8, son), bit + 8 <= son ? 'spin-sonu-plus2s' : 'perdeden-once']];
        // (audit 4, S15) the win shown after the aces turned into WILDs: the first frame with line traces, and 2 s after it
        const kz = zaman.findIndex((z, i) => i >= bit && z.iz > 0);
        if (kz >= 0) { sec.push([kz, 'kazanc-basi']); sec.push([Math.min(kz + 8, son), kz + 8 <= son ? 'kazanc-plus2s' : 'kazanc-perdeden-once']); }
        const CELLS = `JSON.stringify((() => { const r = Sahne.app.canvas.getBoundingClientRect(), k = r.width / Sahne.app.screen.width, t = SahneOyun.tahta, s = t.view.worldTransform.a * k, cs = [];
          for (let c = 0; c < 7; c++) for (let rr = 0; rr < 5; rr++) { const q = t.view.toGlobal(t.cellCenter(c, rr)); cs.push([q.x * k + r.left - 36 * s, q.y * k + r.top - 36 * s, 72 * s, 72 * s]); } return cs; })())`;
        // only the dimming family of tints is lifted (the kit's grey-blue cell tint and a clip's dim: r = g <= b); the art's own coloured
        // tints stay (whitening them made the reference brighter than the game ever draws). The others are counted for the table.
        const TEMIZLE = `JSON.stringify((() => { const say = { karartma: 0, diger: 0, ornek: [] }; const w = o => { const t = o.tint;
            if (t !== undefined && t !== 0xffffff && o.worldVisible !== false) { const r = t >> 16 & 255, g = t >> 8 & 255, b = t & 255;
              if (r === g && b >= r) { o.tint = 0xffffff; say.karartma++; } else { say.diger++; if (say.ornek.length < 6) say.ornek.push((o.label || o.constructor.name) + ':' + t.toString(16)); } }
            for (const c of o.children || []) w(c); }; w(SahneOyun.tahta.view);
          const v = Sahne.Efekt.renkKatmani().view; if (v) v.visible = false; Sahne.ciz && Sahne.ciz(); return say; })())`;
        const ORAN = `import sys, json\nfrom PIL import Image, ImageStat\na, b = Image.open(sys.argv[1]).convert('L'), Image.open(sys.argv[2]).convert('L'); k = a.width / float(sys.argv[3]); out = []\nfor x, y, w, h in json.loads(sys.argv[4]):\n    bx = (int(x * k), int(y * k), int((x + w) * k), int((y + h) * k)); m1 = ImageStat.Stat(a.crop(bx)).mean[0]; m2 = ImageStat.Stat(b.crop(bx)).mean[0]; out.append(round(m1 / max(1, m2), 3))\nprint(json.dumps(out))`;
        ozet.mystery = ozet.mystery || {}; const M = ozet.mystery[ad0] = { adim: 0.25, spinSonu: (bit + 1) * 0.25, son: (son + 1) * 0.25, kareler: {} };
        for (const [s0, nm] of sec) {
          await basla(); for (let i = -1; i < s0; i++) await adim(p, 250);
          const f = await kare('mystery-' + nm + '-' + ((s0 + 1) * 0.25).toFixed(2) + 's'); kirp(f, [['tahta', await tahtaK(), 30]]);
          const td = JSON.parse(await p.eval('JSON.stringify(SahneOyun.tahta.durum())'));
          const cs = JSON.parse(await p.eval(CELLS));
          // (audit 4, K1) every WILD on the board: a 1:1 crop of its cell (the "×N" badge) and the badge text's height on screen
          const wl = JSON.parse(await p.eval('JSON.stringify((() => { const b = SahneOyun.tahta.durum().tahta, o = []; for (let c = 0; c < b.length; c++) for (let r = 0; r < b[c].length; r++) if (b[c][r] === "W") o.push(c * 5 + r); return o; })())'));
          kirp(f, wl.slice(0, 3).map((i, j) => ['wild-' + (j + 1), cs[i], 10]));
          const rozetPx = wl.length ? await p.eval('SahneOyun.sayac.rozetPx || null') : null;
          const ton = JSON.parse(await p.eval(TEMIZLE)); const g = path.join(D, 'tmp-ref.jpg'); await p.shot(g);
          const r = JSON.parse(pyc(ORAN, f, g, W, JSON.stringify(cs))); fs.rmSync(g);
          const kar = r.filter(v => v < 0.95);
          M.kareler[nm] = { sn: +((s0 + 1) * 0.25).toFixed(2), karartilanHucre: kar.length, ortOran: kar.length ? +(kar.reduce((a, b) => a + b, 0) / kar.length).toFixed(3) : 1, enKoyu: Math.min(...r), tahtaOrt: +(r.reduce((a, b) => a + b, 0) / r.length).toFixed(3), ton, iz: td.iz, etiket: td.etiket, wild: wl.length, rozetPx };
        }
      }
      }
      if (bol('giris')) {
      // 6. each bonus intro scene: start, peak (the count lands), last frame with the tap hint
      for (const kind of GIRISLER) {
        mock.ayar({ force: { mystery: myId(kind) } }); await ac({ hizli: 0 });
        await p.eval('window.__tut = true'); await mysteryAl(); p.eval('Kabuk.son.spin()').catch(() => {});
        let n = 0; while (n++ < 600 && !await p.eval('!!SahneOyun.sahneGiris')) await adim(p, 60);
        if (!await p.eval('!!SahneOyun.sahneGiris')) throw new Error('intro scene did not start: ' + kind);
        await p.eval(UC_OLC);
        const D0 = JSON.parse(await p.eval('JSON.stringify({ T: SahneOyun.sahneGiris.D.T, say: SahneOyun.sahneGiris.D.sayAn })'));
        for (const [hedef, ad] of [[0.45, 'baslangic'], [D0.say + 0.25, 'doruk'], [D0.T + 0.6, 'dokun']]) {
          n = 0; while (n++ < 300 && await p.eval('SahneOyun.sahneGiris ? SahneOyun.sahneGiris.t : 99') < hedef) await adim(p, 33);
          if (ad === 'dokun') { let m = 0; while (m++ < 100 && !await p.eval(`document.querySelector('[data-ui="bonusintro"]').classList.contains('is-hazir')`)) { await adim(p, 50); await new Promise(r => setTimeout(r, 30)); } await adim(p, 400); }
          const f = await kare('giris-' + kind + '-' + ad);
          kirp(f, [['krupiye', await kutu('(SahneOyun.sahneGiris.P ? SahneOyun.sahneGiris.P.view : SahneOyun.sahneGiris.F)')], ['bonus-adi', await kutu('SahneOyun.sahneGiris.ad')], ['sayac', await kutu('SahneOyun.sahneGiris.say')],
            ['vapur', await kutu('SahneOyun.sahneGiris.vapur')], ['ucan-kartlar', await kutu('SahneOyun.sahneGiris.on, SahneOyun.sahneGiris.parc'), 8], ['ipucu', await dom('[data-ui="bonusintro"] .is-hazir, [data-ui="bonusintro-hint"]'), 12]].concat(await barUclar()));
        }
        const uc = JSON.parse(await p.eval('JSON.stringify(window.__ucOlc())')); ozet.uc = ozet.uc || {}; ozet.uc[ad0 + ' ' + kind] = uc;
        await p.eval('window.__tut = false');
      }
      }
      ozet.boyut[ad0] = { kare: no, hatalar: p.errors.slice(0, 6) };
      await p.close().catch(() => {});
      const j = path.join(D, 'kirp.json'); fs.writeFileSync(j, JSON.stringify(kirpIs)); pyc(KIRP, j, W); fs.rmSync(j);
    }
  } finally { if (mock) await mock.kapat(); tmpOff(); }
  if (EK) { fs.appendFileSync(path.join(OUT, 'LISTE.md'), '\nReshot later with tools/kirpim.js --yalniz ' + YALNIZ.join(',') + ' (ui-core ' + JSON.parse(fs.readFileSync(path.join(ROOT, 'game', 'ui', 'SURUM.json'), 'utf8')).cekirdek + '): ' + JSON.stringify({ para: ozet.para, uc: ozet.uc, mystery: ozet.mystery }) + '\n'); console.log(JSON.stringify(ozet)); return; }
  fs.writeFileSync(path.join(OUT, 'LISTE.md'), '# BG30 Octopus Underhand: shots for the visual audit\n\nSizes ' + BOYUT.map(b => b.join('x')).join(', ') +
    '. Full frames NN-<state>.jpg; 1:1 crops kirp/NN-<state>--<element>.png (margin around the element box, no scaling). Made by tools/kirpim.js.\n' +
    'Only files that exist are listed (an element that was off screen or under 8 px has no crop).\n\n' +
    '## Line win: the board after the spin end\n\nBrightness of the board crop against the same board forced clean (1.000 = full brightness); dimmed cells and line traces still drawn.\n\n| size | +s | brightness ratio | dimmed cells | lines |\n|---|---|---|---|---|\n' +
    Object.entries(ozet.hat || {}).map(([b, h]) => Object.entries(h.sn).map(([sn, v]) => `| ${b} | +${sn} s | ${v.oran} | ${v.karartilan} | ${v.iz} |`).join('\n')).join('\n') +
    '\n\n## Money while a card counts (ui-core 0.3.2: the bar shows no amount of its own)\n\n| size / card | card amount | bar WIN | bar TOTAL |\n|---|---|---|---|\n' +
    Object.entries(ozet.para || {}).map(([k, v]) => `| ${k} | ${v.kart == null ? '-' : v.kart} | ${v.barWin || '(empty)'} | ${v.barTotal == null ? '-' : (v.barTotal || '(empty)')} |`).join('\n') +
    '\n\n## Mystery Deck spin: dimming per cell (frame against the same frame with the dimming tints (grey-blue, r = g <= b) and the violet light off; the art own coloured tints stay and are counted)\n\n| size | frame | s | dimmed cells (<0.95) | their mean ratio | darkest cell | board mean | dimming tints lifted | other tints (kept) | line traces | labels | WILDs | ×N text px |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n' +
    Object.entries(ozet.mystery || {}).map(([b, m]) => Object.entries(m.kareler).map(([k, v]) => `| ${b} | ${k} | ${v.sn} | ${v.karartilanHucre} | ${v.ortOran} | ${v.enKoyu} | ${v.tahtaOrt} | ${v.ton ? v.ton.karartma : ''} | ${v.ton ? v.ton.diger + (v.ton.ornek.length ? ' (' + v.ton.ornek.join(', ') + ')' : '') : ''} | ${v.iz == null ? '-' : v.iz} | ${v.etiket == null ? '-' : v.etiket} | ${v.wild == null ? '-' : v.wild} | ${v.rozetPx == null ? '-' : v.rozetPx} |`).join('\n')).join('\n') +
    '\n\n## The dealer in every clip: past the screen edge (css px; 0 = inside)\n\n| size / clip | left | right | top |\n|---|---|---|---|\n' +
    Object.entries(ozet.maskot || {}).map(([k, v]) => `| ${k} | ${v[0]} | ${v[1]} | ${v[2]} |`).join('\n') +
    '\n\n## Bonus intros: the dealer against the screen edges, every frame\n\nUnion box of the body, every arm and every hand on each game frame of the scene, in screen px past the edge (0 = inside); the bottom is under the bar on purpose. "hand over text": frames where a hand box overlaps the painted name or count.\n\n| size / scene | frames | left | right | top | hand over text | feet: ground line below the felt edge, px (>0 on the felt; Stacked) | count above the head, px (>0 clear; phone Stacked) |\n|---|---|---|---|---|---|---|---|\n' +
    Object.entries(ozet.uc || {}).map(([k, v]) => `| ${k} | ${v.kare} | ${v.solTasma} | ${v.sagTasma} | ${v.ustTasma} | ${v.elYaziUstunde} | ${v.ayakMasaPx == null ? '-' : v.ayakMasaPx} | ${v.sayacBasPx == null ? '-' : v.sayacBasPx} |`).join('\n') +
    '\n\n## Files\n\n| size | file | state | what |\n|---|---|---|---|\n' + liste.filter(([f]) => fs.existsSync(f)).map(x => x[1]).join('\n') + '\n');
  fs.writeFileSync(path.join(QA, 'kanit', 'kirpim.json'), JSON.stringify(ozet, null, 1));
  console.log(JSON.stringify(ozet));
})().catch(e => { console.error(e); process.exit(1); });
