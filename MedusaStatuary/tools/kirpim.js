#!/usr/bin/env node
/* Shots for the visual audit gate (studio-kit/gorsel-denetim/GORSEL-DENETIM.md): the real game on the manual clock, two sizes,
   every required state as a full frame, and every element of the screen as a 1:1 crop of that frame (no scaling).
     node tools/kirpim.js [--boyut 1920x990,390x844] [--out <dir>] [--sadece toplam]      (default <root>/orkestra/kanit03/AW31-kirpim)
   <out>/<size>/NN-<state>.jpg                     full frames
   <out>/<size>/kirp/NN-<state>--<element>.png     1:1 crops (CSS box of the element + a margin, in device pixels of the frame)
   <out>/LISTE.md                                  one line per file: size, file, state, element (no verdicts: the auditor is someone else)
   States: idle; a winning spin at +0/+1/+3 s after the spin end; each bonus intro (start, peak, tap hint); the Mystery Stare
   purchase spin; a big win; every Medusa reaction. Round ids come from the engine. Every frame is checked (flat -> shot again). Muted. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul } = require('./ortak.js');
const A = args(), OUT = path.resolve(A.out || path.join(ROOT, '..', '..', 'orkestra', 'kanit03', 'AW31-kirpim'));
const SADECE = A.sadece === 'toplam';
const BOYUT = String(A.boyut || '1920x990,390x844').split(',').map(s => s.split('x').map(Number));
const py = process.platform === 'win32' ? 'python' : 'python3';
const pyc = (code, ...a) => { const r = spawnSync(py, ['-c', code, ...a.map(String)], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); return r.stdout.trim(); };
const STD = `import sys\nfrom PIL import Image, ImageStat\nprint(round(ImageStat.Stat(Image.open(sys.argv[1]).convert('L').resize((160,90))).stddev[0],1))`;
const KIRP = `import sys, json
from PIL import Image
for src, out, x, y, w, h in json.load(open(sys.argv[1], encoding='utf8')):
    im = Image.open(src); k = im.width / float(sys.argv[2])
    b = (max(0, int(x * k)), max(0, int(y * k)), min(im.width, int((x + w) * k + 0.999)), min(im.height, int((y + h) * k + 0.999)))
    if b[2] - b[0] >= 8 and b[3] - b[1] >= 8: im.crop(b).save(out)`;

const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const hatId = kimlikBul('base', b => { const w = b.events.find(e => e.type === 'win'); return sade(b) && w && w.lines.length >= 2 && b.payoutMultiplier < 1500; }, 40000);
const buyukId = kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 2500 && b.payoutMultiplier < 8000, 200000);
const myId = kind => kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger' && e.kind === kind) && b.payoutMultiplier < 200000, 20000);
const maksId = kimlikBul('glare', b => b.events.some(e => e.type === 'wincap'), 20000);
const myBos = kimlikBul('mystery', b => sade(b) && b.payoutMultiplier > 0, 20000);
// the round is over when the shell has settled it: the game called final() and the shell is no longer busy (balance updated, Spin back)
const BITTI = `window.__oyun.kanca.includes('final') && !Kabuk.son.durum().busy`;
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
const YARDIM = `window.__kutu = (...os) => { const r = Sahne.app.canvas.getBoundingClientRect(), k = r.width / Sahne.app.screen.width; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const o of os) { if (!o || o.destroyed || !o.visible || o.worldVisible === false) continue; const b = o.getBounds(); if (!(b.width > 0 && b.height > 0)) continue; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); }
  return x1 > x0 ? [x0 * k + r.left, y0 * k + r.top, (x1 - x0) * k, (y1 - y0) * k] : null; };
  window.__dom = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width ? [b.left, b.top, b.width, b.height] : null; };`;

(async () => {
  tmpOn(); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const liste = [], ozet = { hatId, buyukId, maksId, boyut: {} };
  let mock = null;
  try {
    mock = await mockBaslat({ port: AYAR.port + 6 });
    for (const [W, H] of BOYUT) {
      const ad0 = W + 'x' + H, D = path.join(OUT, ad0), DK = path.join(D, 'kirp'); fs.mkdirSync(DK, { recursive: true });
      const p = await cdp().open({ width: W, height: H }); let no = 0; const kirpIs = [];
      const kare = async ad => {
        const f = path.join(D, String(++no).padStart(2, '0') + '-' + ad + '.jpg');
        for (let i = 0; i < 6; i++) { await p.shot(f); if (+pyc(STD, f) > 6) { liste.push(`| ${ad0} | ${path.basename(f)} | ${ad} | full frame |`); return f; } await adim(p, 16); }
        throw new Error('flat frame 6 times: ' + ad);
      };
      const kirp = (f, ogeler) => { for (const [oge, b, m] of ogeler) { if (!b) continue; const pay = m == null ? 24 : m, o = path.join(DK, path.basename(f, '.jpg') + '--' + oge + '.png');
        kirpIs.push([f, o, b[0] - pay, b[1] - pay, b[2] + 2 * pay, b[3] + 2 * pay]); liste.push(`| ${ad0} | kirp/${path.basename(o)} | ${path.basename(f, '.jpg').slice(3)} | ${oge} (1:1) |`); } };
      const kutu = expr => p.eval(`JSON.stringify(window.__kutu(${expr}))`).then(JSON.parse);
      const dom = s => p.eval(`JSON.stringify(window.__dom(${JSON.stringify(s)}))`).then(JSON.parse);
      const ac = async (o) => {
        await p.goto(mock.url(Object.assign({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }, o || {})));
        if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
        await p.eval(YARDIM + `window.__tut = false; setInterval(() => { if (window.__tut) return; const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
        await adim(p, 1500);
      };
      const mysteryAl = async () => { await p.eval(`Kabuk.son.ozellik('mystery')`); for (let i = 0; i < 40 && !await p.eval(`Kabuk.son.ui.isOpen('confirm')`); i++) await adim(p, 50);
        await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(p, 300); await p.eval('Kabuk.son.ui.closeAll()'); await adim(p, 300); };
      // the middle of a kit count: the card's amount is counting (real timers) while the stage steps along
      const sayimOrtasi = async an => { const sure = await p.eval(`(Kabuk.SAYIM && Kabuk.SAYIM.${an === 'bigwin' ? 'big' : 'toplam'}) || 2`);
        const bas = Date.now(); while (Date.now() - bas < Math.max(400, sure * 1000 * 0.4)) { await adim(p, 40); await new Promise(r => setTimeout(r, 25)); } };
      // the game's own bonus total scene (ui-core 0.3.3): way in, mid count (bar visible: no second amount), held frame with the hint
      const toplamCek = async (ad, maks) => {
        let m = 0; while (m++ < 4000 && !await p.eval('!!SahneOyun.sahneToplam')) { await adim(p, 50); await new Promise(r => setTimeout(r, 5)); }
        if (!await p.eval('!!SahneOyun.sahneToplam')) throw new Error('bonus total scene did not start: ' + ad + ' ' + await p.eval('JSON.stringify({ d: Kabuk.son.durum(), k: window.__oyun.kanca.slice(-12), e: window.__oyun.hata || null })'));
        const parca = async () => [['medusa', await kutu('SahneOyun.sahneToplam.M.view')], ['baslik', await kutu('SahneOyun.sahneToplam.ad')], ['tutar', await dom('[data-ui="bonustotal-panel"]'), 16], ['bar', await dom('[data-ui="bar"]'), 8]];
        m = 0; while (m++ < 100 && await p.eval('SahneOyun.sahneToplam.t') < 0.5) await adim(p, 33);
        kirp(await kare('bonus-toplam-' + ad + '-giris'), await parca());
        m = 0; while (m++ < 200 && await p.eval(`document.querySelector('[data-ui="bonustotal"]').classList.contains('is-giris')`)) { await adim(p, 40); await new Promise(r => setTimeout(r, 20)); }
        await sayimOrtasi('bonustotal');
        kirp(await kare('bonus-toplam-' + ad + '-sayim-ortasi'), await parca());
        m = 0; while (m++ < 300 && !await p.eval(`document.querySelector('[data-ui="bonustotal"]').classList.contains('is-hazir')`)) { await adim(p, 50); await new Promise(r => setTimeout(r, 20)); }
        await adim(p, 500);
        kirp(await kare('bonus-toplam-' + ad + (maks ? '-maks-win' : '-durus')), (await parca()).concat([['ipucu', await dom('[data-ui="bonustotal-hint"]'), 12]]));
      };
      const maskotK = () => kutu('SahneOyun.maskot.view');
      const tahtaK = () => p.eval('JSON.stringify((() => { const c = SahneOyun.kutu().tahta; return c && [c.x, c.y, c.w, c.h]; })())').then(JSON.parse);
      const kenarlar = async () => { const t = await tahtaK(); if (!t) return []; const s = Math.max(60, Math.round(t[3] * 0.12));
        return [['tahta-ust-kenar', [t[0], t[1], t[2], s]], ['tahta-alt-kenar', [t[0], t[1] + t[3] - s, t[2], s]], ['tahta-sol-kenar', [t[0], t[1], s, t[3]]], ['tahta-sag-kenar', [t[0] + t[2] - s, t[1], s, t[3]]]]; };
      const barUclar = async () => { const b = await dom('[data-ui="bar"]'); if (!b) return []; const u = Math.min(b[2] / 2, Math.max(160, b[2] * 0.22));
        return [['bar-sol-uc', [b[0], b[1], u, b[3]], 12], ['bar-sag-uc', [b[0] + b[2] - u, b[1], u, b[3]], 12]]; };
      const dekor = async () => { const o = [['maskot', await maskotK()], ['logo', await kutu('SahneOyun.dekor.logo')], ['kuyruk-ucu', await kutu('SahneOyun.dekor.kuyruk')],
        ['orta-katman-heykeller-korkuluk', await kutu('SahneOyun.dekor.orta'), 0]];
        const n = await p.eval('SahneOyun.dekor.serviler.length'); for (let i = 0; i < n; i++) o.push(['servi-' + (i + 1), await kutu(`SahneOyun.dekor.serviler[${i}]`)]);
        const m = await p.eval('SahneOyun.dekor.bulutlar.length'); for (let i = 0; i < m; i++) o.push(['bulut-' + (i + 1), await kutu(`SahneOyun.dekor.bulutlar[${i}]`)]);
        o.push(['pegasus', await kutu('SahneOyun.dekor.pegasus')]);
        return o.concat(await kenarlar(), await barUclar()); };

      if (!SADECE) {   // --sadece toplam: only the intro + total scenes (a quick look while working; never the audit set)
      // 1. idle: the whole screen and every element (the pegasus is sent across so it is in the frame)
      await ac(); await adim(p, 2500); await p.eval('void 0');
      { const f = await kare('bosta'); kirp(f, await dekor()); }
      // 2. every Medusa reaction at its strongest moment (the whole figure)
      for (const [d, ms] of [['idle', 900], ['spin', 300], ['anticipate', 380], ['petrify', 420], ['react_small', 380], ['react_big', 520], ['sad', 450], ['bonus', 380], ['multiplier', 380]]) {
        if (d !== 'idle') await p.eval(`void SahneOyun.maskot.tepki(${JSON.stringify(d)})`); await adim(p, ms);
        const f = await kare('maskot-' + d); kirp(f, [['maskot', await maskotK()]]);
        await p.eval('void (SahneOyun.maskot.birak && SahneOyun.maskot.birak())'); await adim(p, 1600);
      }
      // 3. a winning spin: the spin's end, +1 s, +3 s
      mock.ayar({ force: { base: hatId } }); await ac();
      await p.eval('window.__oyun.kanca.length = 0'); p.eval('Kabuk.son.spin()').catch(() => {});
      { let n = 0; while (n++ < 4000 && !await p.eval(BITTI)) await adim(p, 20);
        if (!await p.eval(BITTI)) throw new Error('win: the round was not settled in 80 s of game time'); }
      let gecen = 0;
      for (const sn of [0, 1, 3]) {
        for (; gecen < sn * 1000; gecen += 100) await adim(p, 100);
        const f = await kare('kazanc-tur-sonu-arti' + sn + 'sn'); kirp(f, [['tahta', await tahtaK(), 30], ['maskot', await maskotK()], ['bar', await dom('[data-ui="bar"]'), 8]]);
      }
      // 4. a big win (the shell's card held open; the stage celebrates behind it)
      mock.ayar({ force: { base: buyukId } }); await ac({ hizli: 0 });
      await p.eval('window.__tut = true'); p.eval('Kabuk.son.spin()').catch(() => {});
      { let n = 0; while (n++ < 3000 && !await p.eval(`Kabuk.son.ui.isOpen('bigwin')`)) { await adim(p, 50); await new Promise(r => setTimeout(r, 15)); } }
      if (!await p.eval(`Kabuk.son.ui.isOpen('bigwin')`)) throw new Error('big win card did not open');
      await sayimOrtasi('bigwin');
      { const f = await kare('buyuk-kazanc-sayim-ortasi'); kirp(f, [['kart', await dom('[data-ui="bigwin"]'), 0], ['bar', await dom('[data-ui="bar"]'), 8]]); }
      await adim(p, 1100);
      { const f = await kare('buyuk-kazanc'); kirp(f, [['maskot', await maskotK()], ['kart', await dom('[data-ui="bigwin"]'), 0]]); }
      await p.eval('window.__tut = false');
      // 5. the Mystery Stare purchase spin: 4 moments until the intro starts
      { const id = myId('glare'); ozet.mysteryId = id; mock.ayar({ force: { mystery: id } }); await ac();
        await p.eval('window.__tut = true'); await mysteryAl(); p.eval('Kabuk.son.spin()').catch(() => {});
        let n = 0; for (; n < 60; n++) { await adim(p, 250); if (await p.eval('Kabuk.son.durum().bekleyen === "bonusintro" || !!SahneOyun.sahneGiris')) break; }
        const sec = [...new Set([Math.round(n * 0.3), Math.round(n * 0.55), Math.round(n * 0.8), Math.max(0, n - 1)])];
        mock.ayar({ force: { mystery: id } }); await ac(); await p.eval('window.__tut = true'); await mysteryAl(); p.eval('Kabuk.son.spin()').catch(() => {});
        let i = 0; for (const s of sec) { for (; i < s; i++) await adim(p, 250); const son = s === sec[sec.length - 1];
          const f = await kare('mystery-spini-' + (i * 0.25).toFixed(2) + 'sn' + (son ? '-tetik' : '')); kirp(f, [['tahta', await tahtaK(), 30], ['maskot', await maskotK()]]); }
        await p.eval('window.__tut = false'); }
      { ozet.mysteryBos = myBos; mock.ayar({ force: { mystery: myBos } }); await ac(); await mysteryAl();
        await p.eval('window.__oyun.kanca.length = 0'); p.eval('Kabuk.son.spin()').catch(() => {});
        let n = 0; while (n++ < 4000 && !await p.eval(BITTI)) await adim(p, 20);
        if (!await p.eval(BITTI)) throw new Error('blank Mystery: the round was not settled');
        for (const sn of [0, 2]) { if (sn) await adim(p, sn * 1000); const f = await kare('mystery-bos-tur-sonu-arti' + sn + 'sn'); kirp(f, [['tahta', await tahtaK(), 30], ['bar', await dom('[data-ui="bar"]'), 8]]); } }
      }
      // 6. each bonus intro scene: start, peak (the count lands), last frame with the tap hint
      for (const kind of ['garden', 'glare', 'unveiled']) {
        mock.ayar({ force: { mystery: myId(kind) } }); await ac({ hizli: 0 });
        await p.eval('window.__tut = true'); await mysteryAl(); p.eval('Kabuk.son.spin()').catch(() => {});
        let n = 0; while (n++ < 600 && !await p.eval('!!SahneOyun.sahneGiris')) await adim(p, 60);
        if (!await p.eval('!!SahneOyun.sahneGiris')) throw new Error('intro scene did not start: ' + kind);
        const D0 = JSON.parse(await p.eval('JSON.stringify({ T: SahneOyun.sahneGiris.D.T, say: SahneOyun.sahneGiris.D.sayAn })'));
        for (const [hedef, ad] of [[0.45, 'baslangic'], [D0.say + 0.3, 'doruk'], [D0.T + 0.6, 'dokun']]) {
          n = 0; while (n++ < 300 && await p.eval('SahneOyun.sahneGiris ? SahneOyun.sahneGiris.t : 99') < hedef) await adim(p, 33);
          if (ad === 'dokun') { let m = 0; while (m++ < 100 && !await p.eval(`document.querySelector('[data-ui="bonusintro"]').classList.contains('is-hazir')`)) { await adim(p, 50); await new Promise(r => setTimeout(r, 30)); } await adim(p, 400); }
          const f = await kare('giris-' + kind + '-' + ad);
          const h = await p.eval('SahneOyun.sahneGiris.heykel.length'), hs = [];
          for (let i = 0; i < h; i++) hs.push(['heykel-' + (i + 1), await kutu(`SahneOyun.sahneGiris.heykel[${i}].kap`), 12]);
          kirp(f, [['medusa', await kutu('SahneOyun.sahneGiris.M.view')], ['bonus-adi', await kutu('SahneOyun.sahneGiris.ad')], ['sayac', await kutu('SahneOyun.sahneGiris.say')],
            ['ipucu', await dom('[data-ui="bonusintro-hint"]'), 12]].concat(hs, await barUclar()));
        }
        await p.eval(`Kabuk.son.eylem('continue', { of: 'bonusintro' })`);
        await toplamCek(kind);
        await p.eval('window.__tut = false');
      }
      // 7. MAX WIN: a natural Gorgon Glare buy that reaches the cap, its total scene
      if (maksId) { mock.ayar({ force: { glare: maksId } }); await ac({ hizli: 0 });
        await p.eval('window.__tut = true');
        await p.eval(`Kabuk.son.ozellik('glare')`); for (let i = 0; i < 40 && !await p.eval(`Kabuk.son.ui.isOpen('confirm')`); i++) await adim(p, 50);
        await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`);
        let n = 0; while (n++ < 3000 && !await p.eval('Kabuk.son.durum().bekleyen === "bonusintro"')) { await adim(p, 50); await new Promise(r => setTimeout(r, 5)); }
        if (!await p.eval('Kabuk.son.durum().bekleyen === "bonusintro"')) throw new Error('MAX WIN: the Gorgon Glare buy did not reach its intro: ' + await p.eval('JSON.stringify({ d: Kabuk.son.durum(), k: window.__oyun.kanca })'));
        // the first tap skips the intro scene to its held frame, the next one closes it
        for (let i = 0; i < 300 && await p.eval('Kabuk.son.durum().bekleyen === "bonusintro"'); i++) { await p.eval(`Kabuk.son.eylem('continue', { of: 'bonusintro' })`); await adim(p, 60); await new Promise(r => setTimeout(r, 30)); }
        await toplamCek('maks', true);
        await p.eval('window.__tut = false'); }
      ozet.boyut[ad0] = { kare: no, hatalar: p.errors.slice(0, 6) };
      await p.close().catch(() => {});
      const j = path.join(D, 'kirp.json'); fs.writeFileSync(j, JSON.stringify(kirpIs)); pyc(KIRP, j, W); fs.rmSync(j);
      for (let i = liste.length - 1; i >= 0; i--) { const m = liste[i].match(/^\| (\S+) \| kirp\/(\S+) \|/); if (m && m[1] === ad0 && !fs.existsSync(path.join(DK, m[2]))) liste.splice(i, 1); }
    }
  } finally { if (mock) await mock.kapat(); tmpOff(); }
  fs.writeFileSync(path.join(OUT, 'LISTE.md'), '# AW31 Medusa Statuary: shots for the visual audit\n\nSizes ' + BOYUT.map(b => b.join('x')).join(', ') +
    '. Full frames NN-<state>.jpg; 1:1 crops kirp/NN-<state>--<element>.png (margin around the element box, no scaling). Made by tools/kirpim.js.\n\n| size | file | state | what |\n|---|---|---|---|\n' + liste.join('\n') + '\n');
  // LISTE and the folder must match one to one (audit 2 Dec night)
  { const yaz = new Set(liste.map(l => l.split(' | ')[0].slice(2) + '/' + l.split(' | ')[1])), var_ = new Set();
    for (const [W, H] of BOYUT) { const d = path.join(OUT, W + 'x' + H); for (const f of fs.readdirSync(d)) if (f.endsWith('.jpg')) var_.add(W + 'x' + H + '/' + f);
      for (const f of fs.readdirSync(path.join(d, 'kirp'))) var_.add(W + 'x' + H + '/kirp/' + f); }
    const eksik = [...yaz].filter(x => !var_.has(x)), fazla = [...var_].filter(x => !yaz.has(x)); ozet.liste = { satir: yaz.size, dosya: var_.size, eksik, fazla };
    if (eksik.length || fazla.length) throw new Error('LISTE and folder differ: ' + JSON.stringify({ eksik, fazla })); }
  fs.writeFileSync(path.join(QA, 'kanit', 'kirpim.json'), JSON.stringify(ozet, null, 1));
  console.log(JSON.stringify(ozet));
})().catch(e => { console.error(e); process.exit(1); });
