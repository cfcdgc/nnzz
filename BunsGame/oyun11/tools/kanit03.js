#!/usr/bin/env node
/* Fix-round evidence (2 Dec 2026 night, orkestra/k2-2aralik/DUZELTME-2aralik-gece.md §5 and the visual gate) of the real game
   on the manual clock, muted, one browser:
     node tools/kanit03.js [--out <dir>] [--yalniz giris,hat,mystery,maskot,kirpim] [--w 1920 --h 990]
   BG32-giris-<kind>.jpg   each bonus intro scene: start, peak, held last frame with the kit's tap hint (race, court, king)
   BG32-hat.jpg            a cluster win: at the spin's end, +1 s and +3 s; board brightness measured in code
   BG32-mystery.jpg        the Mystery Grate purchase spin, every frame labelled with the board's mean brightness
   qa/kanit/kanit03/maskot/*   full-size King frames (idle + every state) for qa/kanit/anatomi.md and BG32-maskot.jpg
   kirpim: orkestra/kanit03/BG32-kirpim/<w>x<h>/  states (idle, win 0/1/3 s, intros start/peak/tap, Mystery, big win, poses)
           and 1:1 crops of every element (King, pipe+water, lamps, chain+ring, coins, knot, tag, logo, board corners, bar ends)
   Every frame is checked in code (one colour / empty -> shot again, 6 tries). Round ids come from the engine. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), OUT = path.resolve(A.out || path.join(ROOT, '..', '..', '..', 'orkestra', 'kanit03')), TMPD = path.join(QA, 'kanit', 'kanit03');
const YALNIZ = A.yalniz ? String(A.yalniz).split(',') : ['giris', 'hat', 'mystery', 'maskot'];
const W = +(A.w || 1280), H = +(A.h || 720);
const py = process.platform === 'win32' ? 'python' : 'python3';
const hatId = kimlikBul('base', b => { const w = b.events.filter(e => e.type === 'win'); return !b.events.some(e => e.type === 'fsTrigger') && w.length >= 2 && b.payoutMultiplier >= 150 && b.payoutMultiplier < 1500; }, 40000);
const buyukId = kimlikBul('base', b => !b.events.some(e => e.type === 'fsTrigger') && b.payoutMultiplier >= 3000 && b.payoutMultiplier < 20000, 400000);
const myId = kind => kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === kind) && b.payoutMultiplier < 80000, 4000);
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
const pyc = (code, ...a) => { const r = spawnSync(py, ['-c', code, ...a.map(String)], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); return r.stdout.trim(); };
const DENETIM = `import sys\nfrom PIL import Image, ImageStat\nim=Image.open(sys.argv[1]).convert('L').resize((160,90))\nprint(round(ImageStat.Stat(im).stddev[0],1))`;
const PARLAK = `import sys\nfrom PIL import Image, ImageStat\nc=[int(float(x)) for x in sys.argv[2].split(',')]\nprint(round(ImageStat.Stat(Image.open(sys.argv[1]).convert('L').crop(c)).mean[0],2))`;
const parlak = (f, k) => +pyc(PARLAK, f, [k.x, k.y, k.x + k.w, k.y + k.h].join(','));
const KIRP = `import sys, json\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB')\nfor ad,c in json.loads(open(sys.argv[3],encoding='utf8').read()).items():\n    x0,y0,x1,y1=[int(round(v)) for v in c]\n    x0=max(0,x0);y0=max(0,y0);x1=min(im.width,x1);y1=min(im.height,y1)\n    if x1-x0>4 and y1-y0>4: im.crop((x0,y0,x1,y1)).save(sys.argv[2]+'/'+ad+'.png')`;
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
// the peak of each scene: one beat after its big moment (GIRIS[kind].fx in game/sahne-oyun.js: race "fire", court "bang", king "burst")
const TEPE = { race: 1.15, court: 1.32, king: 1.15 };

(async () => {
  tmpOn(); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMPD, { recursive: true });
  let p = null, mock = null; const ozet = { hatId, buyukId, boy: W + 'x' + H, olcum: {} };
  const kare = async (ad, dir) => {
    const f = path.join(dir || TMPD, ad + '.jpg'); fs.mkdirSync(path.dirname(f), { recursive: true });
    for (let i = 0; i < 6; i++) { await p.shot(f); const sd = +pyc(DENETIM, f); if (sd > 6) return f; await adim(p, 16); }
    throw new Error('flat frame 6 times: ' + ad);
  };
  const ac = async (url) => {
    await p.goto(mock.url(Object.assign({ clock: 'manual', giris: 0, mute: 1 }, url || {})));
    if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
    await p.eval(`window.__tut = false; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen && !(window.__toplamTut && d.bekleyen === 'bonustotal')) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
    await adim(p, 1500);
  };
  const izgara = async () => JSON.parse(await p.eval('JSON.stringify(Sahne.test.durum().oyun.kutu.izgara)'));
  const mysteryAl = () => p.eval(`(async () => { const k = Kabuk.son; k.ozellik('mystery'); await new Promise(r => setTimeout(r, 50)); k.eylem('confirmOk', { id: 'mystery' }); await new Promise(r => setTimeout(r, 50)); k.ui.closeAll(); })()`);
  const spinBitti = async () => { let n = 0; while (n++ < 600 && !await p.eval(`window.__oyun.kanca.includes('spinEnd')`)) await adim(p, 20); };
  // one bonus intro: start, peak, held frame with the hint -> [{f, t}]
  const giris = async (kind, dir, onek) => {
    mock.ayar({ force: { mystery: myId(kind) } });
    await ac(); await p.eval('window.__tut = true'); await mysteryAl();
    p.eval('Kabuk.son.spin()').catch(() => {});
    let n = 0; while (n++ < 500 && !await p.eval('!!SahneOyun.sahneGiris')) await adim(p, 60);
    if (!await p.eval('!!SahneOyun.sahneGiris')) throw new Error('intro scene did not start: ' + kind);
    const T = await p.eval('SahneOyun.sahneGiris.D.T'), items = [];
    for (const [hedef, ad] of [[0.35, 'start'], [TEPE[kind], 'peak'], [T + 0.6, 'tap']]) {
      n = 0; while (n++ < 300 && await p.eval('SahneOyun.sahneGiris ? SahneOyun.sahneGiris.t : 99') < hedef) await adim(p, 33);
      if (ad === 'tap') { let m = 0; while (m++ < 100 && !await p.eval(`document.querySelector('[data-ui="bonusintro"]').classList.contains('is-hazir')`)) { await adim(p, 50); await new Promise(r => setTimeout(r, 30)); } await adim(p, 400); }
      const t = await p.eval('SahneOyun.sahneGiris ? SahneOyun.sahneGiris.t.toFixed(2) : "-"');
      // the head clearance (audit 3 Dec R4): CSS px from the name / the count down to the King's head, ears, crown (null: no text yet)
      const bosluk = JSON.parse(await p.eval(`JSON.stringify((() => { const b = SahneOyun.basBosluk ? SahneOyun.basBosluk() : null, h = document.querySelector('[data-ui="bonusintro-hint"]'), r = h && h.getBoundingClientRect();
        if (b && b.ayakAlt != null) { if (r && r.height > 0 && getComputedStyle(h).opacity > 0.05) b.ayakPil = Math.round((r.top - b.ayakAlt) * 10) / 10; delete b.ayakAlt; } return b; })())`));
      items.push({ f: await kare(onek + kind + '-' + ad, dir), t: kind + ' · ' + ad + ' · t=' + t + ' s', bosluk });
    }
    ozet.olcum['bosluk_' + kind] = { kareler: Object.fromEntries(items.map(it => [path.basename(it.f), it.bosluk])), sahneEnAz: JSON.parse(await p.eval('JSON.stringify((SahneOyun.sayac.basBosluk || {})[' + JSON.stringify(kind) + '] ?? null)')), enAzT: JSON.parse(await p.eval('JSON.stringify((SahneOyun.sayac.basBosluk || {})[' + JSON.stringify(kind + '_t') + '] ?? null)')) };
    ozet.olcum['giris_' + kind] = JSON.parse(await p.eval(`JSON.stringify({ T: SahneOyun.sahneGiris && SahneOyun.sahneGiris.D.T, bekleyen: Kabuk.son.durum().bekleyen, ad: document.querySelector('[data-ui="bonusintro-name"]').textContent, hazir: document.querySelector('[data-ui="bonusintro"]').classList.contains('is-hazir'), sahne: document.querySelector('[data-ui="bonusintro"]').classList.contains('is-sahne'), giris: SahneOyun.giris })`));
    // the exit: tap, the lid, the bonus palette; how long bonusGirisBitti took (clock ms)
    const t0 = await p.eval('Sahne.saat ? Sahne.saat.simdi && Sahne.saat.simdi() : 0');
    await p.eval(`Kabuk.son.eylem('continue', { of: 'bonusintro' })`);
    let ms = 0; while (ms < 4000 && !await p.eval('SahneOyun.durum.bonus === true && !SahneOyun.sahneGiris')) { await adim(p, 50); ms += 50; }
    ozet.olcum['giris_' + kind].cikisMs = ms; ozet.olcum['giris_' + kind].t0 = t0;
    await p.eval('window.__tut = false');
    return items;
  };
  // a cluster win: spin end +0/+1/+3 s with the board brightness -> items
  const hat = async (dir, onek) => {
    mock.ayar({ force: { base: hatId } }); await ac();
    const kutu = await izgara(), b0 = parlak(await kare(onek + 'hat-once', dir), kutu);
    p.eval('Kabuk.son.spin()').catch(() => {});
    // the win step as the player sees it (cluster marks + dim on), then the spin's end
    const items = [], olc = {}; let gecen = 0, m = 0;
    while (m++ < 400 && !(await p.eval('(() => { const d = SahneOyun.tahta.durum(); return d.iz > 0 || d.karartilan > 0; })()'))) await adim(p, 20);
    { await adim(p, 120); const f = await kare(onek + 'hat-adim', dir), b = parlak(f, kutu), d = JSON.parse(await p.eval('JSON.stringify(SahneOyun.tahta.durum())'));
      olc.adim = { parlaklik: b, karartilan: d.karartilan, iz: d.iz, etiket: d.etiket }; items.push({ f, t: 'win step (marks on) · board ' + b.toFixed(1) + ' · dim ' + d.karartilan + ' · marks ' + d.iz }); }
    await spinBitti();
    for (const sn of [0, 1, 3]) {
      for (; gecen < sn * 1000; gecen += 100) await adim(p, 100);
      const f = await kare(onek + 'hat-' + sn, dir), b = parlak(f, kutu), d = JSON.parse(await p.eval('JSON.stringify(SahneOyun.tahta.durum())'));
      olc[sn] = { parlaklik: b, karartilan: d.karartilan, iz: d.iz, etiket: d.etiket, kazanan: d.kazanan };
      items.push({ f, t: 'spin end +' + sn + ' s · board ' + b.toFixed(1) + ' (before ' + b0.toFixed(1) + ') · dim ' + d.karartilan + ' · marks ' + d.iz });
    }
    // when exactly did the marks go: step 50 ms from the spin end on a fresh run
    await p.eval('SahneOyun.tahta.kazancTemizle(true)'); await adim(p, 300); const temiz = parlak(await kare(onek + 'hat-temiz', dir), kutu);
    ozet.olcum.hat = { once: b0, temiz, sn: olc, oran3_temiz: +(olc[3].parlaklik / temiz).toFixed(3), oran3_once: +(olc[3].parlaklik / b0).toFixed(3), sondur: await p.eval('SahneOyun.sayac.sondur'), sonen: await p.eval('SahneOyun.sayac.sonen'), sondurIs: await p.eval('SahneOyun.sayac.sondurIs') };
    mock.ayar({ force: { base: hatId } }); await ac();
    p.eval('Kabuk.son.spin()').catch(() => {}); await spinBitti();
    let t = 0; const bos = 'JSON.stringify((() => { const d = SahneOyun.tahta.durum(); return d.iz + d.karartilan + d.etiket + d.kazanan; })())';
    const ilk = +await p.eval(bos); while (t < 4000 && +await p.eval(bos) > 0) { await adim(p, 50); t += 50; }
    ozet.olcum.hat.isaretSonMs = t; ozet.olcum.hat.isaretBitte = ilk;
    return items;
  };
  try {
    mock = await mockBaslat({ port: AYAR.port + 5 });
    p = await cdp().open({ width: W, height: H });

    if (YALNIZ.includes('giris')) for (const kind of ['race', 'court', 'king']) serit(path.join(OUT, 'BG32-giris-' + kind + '.jpg'), 3, 600, await giris(kind, TMPD, 'giris-'));
    if (YALNIZ.includes('hat')) serit(path.join(OUT, 'BG32-hat.jpg'), 4, 480, await hat(TMPD, ''));

    if (YALNIZ.includes('mystery')) {
      const id = myId('race'); ozet.mysteryId = id;
      mock.ayar({ force: { mystery: id } }); await ac();
      const kutu = await izgara(), b0 = parlak(await kare('my-once'), kutu);
      await mysteryAl(); await p.eval(`window.__kart = 0; setInterval(() => { if (Kabuk.son.durum().bekleyen === 'bonusintro') window.__kart = 1; }, 20)`);
      p.eval('Kabuk.son.spin()').catch(() => {});
      const items = [], seri = [];
      for (let i = 0; i < 60; i++) {
        for (let j = 0; j < 5; j++) await adim(p, 40); const f = await kare('my-' + String(i).padStart(2, '0')), b = parlak(f, kutu), d = JSON.parse(await p.eval('JSON.stringify(SahneOyun.tahta.durum())'));
        seri.push({ t: +(0.2 * (i + 1)).toFixed(2), b, yuzde: Math.round(100 * b / b0), karartilan: d.karartilan, gecis: !!(await p.eval('SahneOyun.durum.bonus || !!SahneOyun.sahneGiris')) });
        items.push({ f, t: (0.2 * (i + 1)).toFixed(1) + ' s · board ' + b.toFixed(1) + ' = ' + Math.round(100 * b / b0) + '% · dim ' + d.karartilan });
        if (await p.eval('window.__kart === 1 || !!SahneOyun.sahneGiris')) break;
      }
      const acik = seri.filter(x => !x.gecis).slice(0, -1);
      ozet.olcum.mystery = { once: b0, kare: seri.length, enDusukYuzde: Math.min(...acik.map(x => x.yuzde)), seri, beklenti: await p.eval('SahneOyun.sayac.beklenti'), kolonMs: JSON.parse(await p.eval('JSON.stringify((SahneOyun.sayac.kolonZaman || []).map((t, i, a) => i ? Math.round(t - a[i - 1]) : 0).slice(1))')) };
      serit(path.join(OUT, 'BG32-mystery.jpg'), 5, 360, items.filter((x, i) => i % Math.max(1, Math.ceil(items.length / 25)) === 0 || i === items.length - 1));
    }

    if (YALNIZ.includes('maskot')) {
      await ac(); const durumlar = JSON.parse(await p.eval('JSON.stringify(Object.keys(SahneOyun.maskot.rig.states || SahneOyun.maskot.rig.clips))')), kar = {};
      const kral = JSON.parse(await p.eval('JSON.stringify(SahneOyun.parcaKutulari())')); ozet.maskot = { durumlar, kutular: kral };
      kar.idle = await kare('maskot/idle');
      for (const d of durumlar.filter(x => x !== 'idle')) {
        await p.eval(`void SahneOyun.maskot.tepki(${JSON.stringify(d)})`); await adim(p, 420); kar[d] = await kare('maskot/' + d);
        await p.eval('void (SahneOyun.maskot.birak && SahneOyun.maskot.birak())'); await adim(p, 1600);
      }
      ozet.maskot.kareler = kar;
    }

    // --yalniz toplam: only the bonus total scene (its way in, mid-count, held frame, after), for a quick look at one change
    if (YALNIZ.includes('toplam')) {
      const D = path.join(OUT, String(A.klasor || 'BG32-toplam'), W + 'x' + H); fs.mkdirSync(D, { recursive: true }); const liste = [], notlar = {};
      const PARA = `JSON.stringify((() => { const oku = e => { if (!e) return null; let gizli = false; for (let x = e; x && !gizli; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) gizli = true; }
        return gizli ? '' : (e.classList.contains('is-painted') ? e.getAttribute('aria-label') : e.textContent.trim()); }, q = n => document.querySelector('[data-ui="' + n + '"]');
        return { kart: Kabuk.son.ui.isOpen('bonustotal') ? oku(q('bonustotal-amount')) : null, barWin: oku(q('bar-win-value')), barTotal: oku(q('bar-total-value')) }; })())`;
      const cek = async ad => { const f = await kare(ad, D); liste.push(f); notlar[ad] = JSON.parse(await p.eval(PARA)); };
      const btSinif = c => `document.querySelector('[data-ui="bonustotal"]').classList.contains('${c}')`;
      for (const kind of String(A.tur || 'race,court,king').split(',')) {
        mock.ayar({ force: { mystery: myId(kind) } }); await ac(); await mysteryAl(); await p.eval('window.__toplamTut = true; window.__tut = false');
        p.eval('Kabuk.son.spin()').catch(() => {}); let n = 0; while (n++ < 8000 && !await p.eval(`Kabuk.son.ui.isOpen('bonustotal')`)) await adim(p, 50);
        await adim(p, 600); await cek('bonus-toplam-' + kind + '-giris');
        n = 0; while (n++ < 200 && await p.eval(btSinif('is-giris'))) await adim(p, 50);
        await adim(p, 400); await cek('bonus-toplam-' + kind + '-sayim');
        n = 0; while (n++ < 300 && !await p.eval(btSinif('is-hazir'))) await adim(p, 50);
        await adim(p, 500); await cek('bonus-toplam-' + kind + '-durus');
        await p.eval(`window.__toplamTut = false; Kabuk.son.eylem('continue', { of: 'bonustotal' })`); await adim(p, 3000); await cek('bonus-toplam-' + kind + '-sonra');
      }
      ozet.toplam = { dir: D, kareler: liste.map(f => path.basename(f)), notlar };
      fs.writeFileSync(path.join(D, 'LISTE-toplam.txt'), ['BG32 bonus toplam sahnesi, ' + W + 'x' + H + ', ' + new Date().toISOString() + ' (kit ' + (await p.eval('(window.Kabuk && Kabuk.SURUM) || ""').catch(() => '')) + ')', ''].concat(liste.map(f => { const ad = path.basename(f).replace(/[.]jpg$/, ''), n = notlar[ad] || {}; return path.basename(f) + '   kart ' + JSON.stringify(n.kart) + ' | bar WIN ' + JSON.stringify(n.barWin) + ' | bar TOTAL ' + JSON.stringify(n.barTotal); })).join("\n") + "\n");
    }
    // --yalniz tel: the 4th audit round (R4, S20): the race intro frames with the head clearance, the big win with what lies over its amount
    if (YALNIZ.includes('tel')) {
      const D = path.join(OUT, String(A.klasor || 'BG32-tel'), W + 'x' + H); fs.mkdirSync(D, { recursive: true }); const satir = [];
      // race frames go to the evidence folder; court and king only measured (their frames stay in qa/kanit/kanit03)
      for (const kind of ['race', 'court', 'king']) {
        for (const it of await giris(kind, kind === 'race' ? D : TMPD, '03-giris-')) satir.push(path.basename(it.f) + '   ' + it.t + ' | yazi-bas boslugu (CSS px) ' + JSON.stringify(it.bosluk));
        satir.push(kind + ' sahnesi boyunca yazi gorunurken en az bosluk: ' + JSON.stringify(ozet.olcum['bosluk_' + kind].sahneEnAz) + ' px (t=' + ozet.olcum['bosluk_' + kind].enAzT + ' s)');
      }
      const UST = `JSON.stringify((() => { const a = document.querySelector('[data-ui="bigwin-amount"]'), r = a.getBoundingClientRect(), fx = document.querySelector('[data-ui="fx"]'), o = {};
        o.fxEbeveyn = fx && fx.parentNode && (fx.parentNode.getAttribute('data-ui') || fx.parentNode.className); o.fxZ = fx && getComputedStyle(fx).zIndex; o.tutarZ = getComputedStyle(a).zIndex;
        o.ustteki = []; for (const fx2 of [0.3, 0.5, 0.7]) o.ustteki.push(document.elementsFromPoint(r.left + r.width * fx2, r.top + r.height * 0.5).slice(0, 4).map(e => e.getAttribute('data-ui') || e.tagName.toLowerCase()).join('>'));
        o.tutar = [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; return o; })())`;
      mock.ayar({ force: { base: buyukId } }); await ac(); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()').catch(() => {});
      let n = 0; while (n++ < 600 && !await p.eval(`Kabuk.son.ui.isOpen('bigwin')`)) await adim(p, 50);
      for (const [ms, ad] of [[1200, '05-buyuk-kazanc'], [1500, '05-buyuk-kazanc2']]) {
        await adim(p, ms); const f = await kare(ad, D), u = JSON.parse(await p.eval(UST)); satir.push(path.basename(f) + '   ' + JSON.stringify(u));
        await p.eval(`(() => { const c = document.querySelector('[data-ui="fx"]'); if (c) c.style.visibility = 'hidden'; })()`); await kare(ad + '-fxsiz', TMPD);
        await p.eval(`(() => { const c = document.querySelector('[data-ui="fx"]'); if (c) c.style.visibility = ''; })()`);
      }
      await p.eval('window.__tut = false');
      fs.writeFileSync(path.join(D, 'LISTE.txt'), ['BG32 Rat Knotwork 4. denetim turu (R4, S20), ' + W + 'x' + H + ', ' + new Date().toISOString(), ''].concat(satir).join('\n') + '\n');
      ozet.tel = { dir: D, satir };
    }
    // --yalniz kart: the big win card itself, mid-count and at the count's end while the card still shows (5th audit R5: the
    // kit closes the card 4 s of REAL time after its count, a frame shot later on the manual clock showed no card)
    if (YALNIZ.includes('kart')) {
      const D = path.join(OUT, String(A.klasor || 'BG32-kart'), W + 'x' + H); fs.mkdirSync(D, { recursive: true }); const satir = [];
      const DUR = `JSON.stringify((() => { const q = n => document.querySelector('[data-ui="' + n + '"]'), a = q('bigwin-amount'), w = q('bar-win-value'), r = a.getBoundingClientRect(), gz = e => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return true; } return false; };
        return { acik: Kabuk.son.ui.isOpen('bigwin'), kart: a.getAttribute('aria-label') || a.textContent.trim(), barWin: gz(w) ? '' : w.textContent.trim(), tutarKutu: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }; })())`;
      const ilerle = () => A.gercek ? new Promise(r => setTimeout(r, 40)) : adim(p, 50);
      const sayi = v => +String(v || '').replace(/[^0-9.]/g, '') || 0;
      mock.ayar({ force: { base: buyukId } }); await ac(A.gercek ? { clock: 'real' } : undefined); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()').catch(() => {});
      const iz = [], t0 = Date.now(); let n = 0; while (n++ < 3000) { const x = JSON.parse(await p.eval(DUR)); const bk = await p.eval('(Kabuk.son.durum() || {}).bekleyen || null'); iz.push(n + ':' + (Date.now() - t0) + 'ms:' + (x.acik ? 'A' : '-') + ':' + x.kart + ':' + x.barWin + ':' + bk); if (x.acik) break; await ilerle(); }
      satir.push('saat: ' + (A.gercek ? 'gercek' : 'elle (manual)'));
      satir.push('kabuk gunlugu (son 14): ' + await p.eval('JSON.stringify((Kabuk.son.test.olaylar || []).slice(-14))').catch(e => String(e)));
      let d = null;
      // mid-count: the card's running amount between a third and two thirds of where it stops (the round's payout, from the mock)
      const hedef = await p.eval(`(() => { const k = Kabuk.son; const l = k && k.durum().last; return l ? l.payout / 1e6 : null; })()`).catch(() => null);
      n = 0; let onceki = -1, sabit = 0;
      const iz2 = [], t1 = Date.now(); while (n++ < 400) { await ilerle(); d = JSON.parse(await p.eval(DUR)); const v = sayi(d.kart); iz2.push((Date.now() - t1) + 'ms:' + (d.acik ? 'A' : '-') + ':' + d.kart + ':' + d.barWin);
        if (!d.acik) break; if (d.barWin === '' && v > 0 && onceki > 0 && v > onceki && (hedef ? v >= hedef * 0.33 && v <= hedef * 0.67 : n > 12)) break; onceki = v; }
      satir.push('sayim izi (gercek ms:kart acik:kart:barWin): ' + iz2.filter((z, i) => i % 4 === 0 || i > iz2.length - 3).join(' | '));
      const f1 = await kare('05-buyuk-kazanc-sayim', D); satir.push(path.basename(f1) + '   ' + JSON.stringify(d));
      // the count's end: the bar's WIN comes back with the exact total while the card is still open
      n = 0; while (n++ < 400) { await ilerle(); d = JSON.parse(await p.eval(DUR)); if (!d.acik || d.barWin !== '') break; }
      const f2 = await kare('05-buyuk-kazanc-son', D); const d2 = JSON.parse(await p.eval(DUR)); satir.push(path.basename(f2) + '   ' + JSON.stringify(d2));
      await p.eval('window.__tut = false');
      fs.writeFileSync(path.join(D, 'LISTE.txt'), ['BG32 Rat Knotwork buyuk kazanc karti (5. denetim R5), ' + W + 'x' + H + ', ' + new Date().toISOString(), 'acik = kart acik; kart = kartin tutari; barWin = barin WIN alani (sayim surerken bos); tutarKutu = x, y, en, boy (CSS px)', ''].concat(satir).join('\n') + '\n');
      ozet.kart = { dir: D, satir };
    }
    if (YALNIZ.includes('kirpim')) {
      const D = path.join(OUT, String(A.klasor || 'BG32-kirpim'), W + 'x' + H); fs.mkdirSync(path.join(D, 'kirp'), { recursive: true }); const liste = [], notlar = {};
      // what a card frame shows: the card's counting amount and the bar's WIN / TOTAL as the player sees them (empty = hidden)
      const PARA = `JSON.stringify((() => { const oku = e => { if (!e) return null; const s = getComputedStyle(e); let gizli = s.visibility === 'hidden' || +s.opacity === 0; for (let x = e; x && !gizli; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || +c.opacity === 0) gizli = true; }
        return gizli ? '' : (e.classList.contains('is-painted') ? e.getAttribute('aria-label') : (e.textContent.trim() || [...e.querySelectorAll('img[alt]')].map(i => i.alt).join(' '))); }, q = n => document.querySelector('[data-ui="' + n + '"]');
        return { kart: Kabuk.son.ui.isOpen('bigwin') ? oku(q('bigwin-amount')) : Kabuk.son.ui.isOpen('bonustotal') ? oku(q('bonustotal-amount')) : null, barWin: oku(q('bar-win-value')), barTotal: oku(q('bar-total-value')) }; })())`;
      await ac(); const idle = await kare('01-idle', D); liste.push(idle);
      // 1:1 crops of every element from the idle frame (+ board corners and both bar ends)
      const K = JSON.parse(await p.eval(`JSON.stringify((() => { const R = SahneOyun.parcaKutulari(), k = Sahne.test.durum().oyun.kutu, c = k.tahta, o = {}, pad = 14;
        for (const n in R) { const b = R[n]; o[n] = [b.x - pad, b.y - pad, b.x + b.w + pad, b.y + b.h + pad]; }
        const s = Math.min(220, c.w * 0.3); o.tahta_solust = [c.x - 30, c.y - 30, c.x + s, c.y + s]; o.tahta_sagust = [c.x + c.w - s, c.y - 30, c.x + c.w + 30, c.y + s];
        o.tahta_solalt = [c.x - 30, c.y + c.h - s, c.x + s, c.y + c.h + 30]; o.tahta_sagalt = [c.x + c.w - s, c.y + c.h - s, c.x + c.w + 30, c.y + c.h + 30];
        const bar = document.querySelector('[data-ui="bar"]').getBoundingClientRect(), bw = Math.min(360, bar.width * 0.4);
        o.bar_sol = [bar.left, bar.top - 10, bar.left + bw, bar.bottom]; o.bar_sag = [bar.right - bw, bar.top - 10, bar.right, bar.bottom]; return o; })())`));
      fs.writeFileSync(path.join(D, 'kirp', 'kutular.json'), JSON.stringify(K)); pyc(KIRP, idle, path.join(D, 'kirp'), path.join(D, 'kirp', 'kutular.json'));
      for (const it of await hat(D, '02-')) liste.push(it.f);
      for (const kind of ['race', 'court', 'king']) for (const it of await giris(kind, D, '03-giris-')) liste.push(it.f);
      // Mystery: the purchase spin at the tension drop (two BONUS on screen, the rest dropping)
      mock.ayar({ force: { mystery: myId('court') } }); await ac(); await mysteryAl(); await p.eval('window.__tut = true');
      p.eval('Kabuk.son.spin()').catch(() => {}); let n = 0; while (n++ < 300 && (await p.eval('(SahneOyun.sayac.kolonZaman || []).length')) < 2) await adim(p, 50);
      await adim(p, 250); liste.push(await kare('04-mystery-beklenti', D));
      n = 0; while (n++ < 300 && (await p.eval('(SahneOyun.sayac.kolonZaman || []).length')) < 4) await adim(p, 50);
      await adim(p, 250); liste.push(await kare('04-mystery-beklenti2', D));
      // the spin end (all 7 columns down) +0.8 s and +2 s: the tension dim is gone, the board at its normal light (audit K5)
      n = 0; while (n++ < 400 && (await p.eval('(SahneOyun.sayac.kolonZaman || []).length')) < 7) await adim(p, 50);
      await adim(p, 800); liste.push(await kare('04-mystery-spin-sonu', D)); await adim(p, 1200); liste.push(await kare('04-mystery-spin-sonu2', D));
      // then the bonus is played through to its total card: one frame in the middle of the count, the bar in the shot (red 7)
      await p.eval('window.__toplamTut = true; window.__tut = false'); n = 0; while (n++ < 8000 && !await p.eval(`Kabuk.son.ui.isOpen('bonustotal')`)) await adim(p, 50);
      // the total scene (oyun.sayimSahnesi, ui-core 0.3.3): its way in, the middle of the count, the held frame; then the way out
      const btSinif = c => `document.querySelector('[data-ui="bonustotal"]').classList.contains('${c}')`;
      await adim(p, 600); liste.push(await kare('07-bonus-toplam-giris', D)); notlar['07-bonus-toplam-giris'] = JSON.parse(await p.eval(PARA));
      n = 0; while (n++ < 200 && await p.eval(btSinif('is-giris'))) await adim(p, 50);
      await adim(p, 400); liste.push(await kare('07-bonus-toplam-sayim', D)); notlar['07-bonus-toplam-sayim'] = JSON.parse(await p.eval(PARA));
      n = 0; while (n++ < 300 && !await p.eval(btSinif('is-hazir'))) await adim(p, 50);
      await adim(p, 500); liste.push(await kare('07-bonus-toplam-durus', D)); notlar['07-bonus-toplam-durus'] = JSON.parse(await p.eval(PARA));
      await p.eval(`window.__toplamTut = false; Kabuk.son.eylem('continue', { of: 'bonustotal' })`); await adim(p, 3000); liste.push(await kare('07-bonus-toplam-sonra', D)); notlar['07-bonus-toplam-sonra'] = JSON.parse(await p.eval(PARA));
      // big win (the stage's celebration behind the kit card)
      mock.ayar({ force: { base: buyukId } }); await ac(); await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()').catch(() => {});
      n = 0; while (n++ < 600 && !await p.eval(`Kabuk.son.ui.isOpen('bigwin')`)) await adim(p, 50);
      await adim(p, 1200); liste.push(await kare('05-buyuk-kazanc', D)); notlar['05-buyuk-kazanc'] = JSON.parse(await p.eval(PARA));
      await adim(p, 1500); liste.push(await kare('05-buyuk-kazanc2', D)); notlar['05-buyuk-kazanc2'] = JSON.parse(await p.eval(PARA)); await p.eval('window.__tut = false');
      // every King pose at this size
      await ac(); const durumlar = JSON.parse(await p.eval('JSON.stringify(Object.keys(SahneOyun.maskot.rig.states || SahneOyun.maskot.rig.clips))'));
      for (const d of ['idle'].concat(durumlar.filter(x => x !== 'idle'))) {
        if (d !== 'idle') await p.eval(`void SahneOyun.maskot.tepki(${JSON.stringify(d)})`); await adim(p, 420); const f = await kare('06-poz-' + d, D); liste.push(f);
        const kb = JSON.parse(await p.eval('JSON.stringify(SahneOyun.parcaKutulari().kral || null)'));
        if (kb) { fs.writeFileSync(path.join(D, 'kirp', 'k.json'), JSON.stringify({ ['kral_' + d]: [kb.x - 30, kb.y - 60, kb.x + kb.w + 30, kb.y + kb.h + 30] })); pyc(KIRP, f, path.join(D, 'kirp'), path.join(D, 'kirp', 'k.json')); }
        await p.eval('void (SahneOyun.maskot.birak && SahneOyun.maskot.birak())'); await adim(p, 1600);
      }
      ozet.kirpim = { dir: D, kareler: liste.map(f => path.basename(f)), kirp: fs.readdirSync(path.join(D, 'kirp')).filter(f => f.endsWith('.png')), notlar };
      // LISTE.txt: every frame and crop of this size; for the card frames the card amount next to the bar's WIN / TOTAL
      const satir = liste.map(f => { const ad = path.basename(f).replace(/\.[a-z]+$/, ''), n = notlar[ad]; return path.basename(f) + (n ? '   kart ' + JSON.stringify(n.kart) + ' | bar WIN ' + JSON.stringify(n.barWin) + ' | bar TOTAL ' + JSON.stringify(n.barTotal) : ''); });
      fs.writeFileSync(path.join(D, 'LISTE.txt'), ['BG32 Rat Knotwork, ' + W + 'x' + H + ', ' + new Date().toISOString(), '', 'Tam ekran kareler:'].concat(satir, ['', 'Kirpimlar (kirp/):'], ozet.kirpim.kirp).join('\n') + '\n');
    }
    ozet.hatalar = p.errors.slice(0, 6);
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  fs.writeFileSync(path.join(QA, 'kanit', 'kanit03-' + YALNIZ.join('-') + '-' + W + 'x' + H + '.json'), JSON.stringify(ozet, null, 1));
  console.log(JSON.stringify(ozet.olcum), 'errors', JSON.stringify(ozet.hatalar));
})().catch(e => { console.error(e); process.exit(1); });
