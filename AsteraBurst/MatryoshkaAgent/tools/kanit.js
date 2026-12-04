#!/usr/bin/env node
/* Proof pack of Matryoshka Agent's stage, in the REAL game on the stepped clock (?clock=manual):
     node tools/kanit.js [parca ...] [--port 8744]
   Parts (default: all):
     denetim   doll motion audit: a 6-shell doll (1 doll) and a 5-doll table opened frame by frame; the base never drifts
               (lateral <= 5 % of the doll width), no accumulated offset, the lid comes back to nothing, no jump > 18 %   -> qa/kanit/denetim.json
     serit     film strip of one doll opening shell by shell (12 frames, 90 ms apart) and of a double agent      -> qa/kanit/serit.jpg
     maskot    every spy state at full size in the game (idle, tension, small / big reaction, disappointment,
               surprise, special pose) + qa/kukla-tam.jpg (the spy at full size: hands, arms, face)         -> qa/kanit/maskot.jpg
     gecis     film strip of the Safehouse entry (microfilm -> iris -> title -> deal), 12 frames at 120 ms   -> qa/kanit/gecis.jpg
     hareket   idle game on the stepped clock, 4 s at 10 fps; kits/tools/motion.py marks blocks that never moved -> qa/kanit/hareket.txt
     olcum     kits/tools/olcum-cek.js + olcum.py on the game: image statistics against the 3-star range      -> qa/kanit/olcum.md
   Summary: qa/kanit/kanit.json. One headless browser through kits/tools/cdp.js; everything closed and removed at the end. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync, spawn } = require('child_process');
const { ROOT, GAME, QA, KITS, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, paket, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 4), OUT = path.join(QA, 'kanit');
const PARCALAR = ['denetim', 'serit', 'maskot', 'gecis', 'hareket', 'olcum'], sec = A._.length ? A._ : PARCALAR;
for (const s of sec) if (!PARCALAR.includes(s)) { console.error('unknown part ' + s + ' (' + PARCALAR.join(' ') + ')'); process.exit(2); }
const py = process.platform === 'win32' ? 'python' : 'python3';
const E = require(path.join(ROOT, 'engine.js')), OR = (paket() || {}).ornekler || {};
const ozet = { tarih: new Date().toISOString(), marka: AYAR.marka, parcalar: {} };
const kos = (exe, a, o) => spawnSync(exe, a, Object.assign({ encoding: 'utf8', windowsHide: true, env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }) }, o));
const sheet = (out, cols, cw, files) => { if (!files.length) return; const r = kos(py, [path.join(__dirname, 'sheet.py'), out, String(cols), String(cw)].concat(files)); if (r.status) console.error(r.stderr); };
const temizle = d => { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); };
// a 1-doll id whose doll has 6 shells (and one with a double agent), searched with the engine
const bul = (mode, f) => { for (const L of E.katmanlar(mode)) for (let i = 1; i < 20000; i++) { const b = E.playRound(mode, L.taban + i); if (f(b)) return b.id; } return null; };
const ilkBebek = b => b.events.find(e => e.type === 'bebek');
const ID6 = bul('base', b => { const e = ilkBebek(b); return e && e.katmanlar.length === 6 && !e.siyah && !e.altin && e.odeme > 0 && !b.events.some(x => x.type === 'tetik'); });
const IDCA = OR.base && OR.base.ciftAjan;

const PARCA = {
  async denetim(p, mock) {
    const sonuc = {};
    for (const [ad, mode, id, secim] of [['1 doll, 6 shells', 'base', ID6, 0], ['5 dolls', 'x5', OR.x5 && OR.x5.masaKazanc, 1]]) {
      mock.sifirla(true); mock.ayar({ force: { [mode]: id } }); await ac(p);
      if (secim) { await p.eval(`Kabuk.son.secim(${secim})`); await adim(p, 800); }
      await p.eval(`window.__iz = []; Sahne.every(() => { for (const s of SahneOyun.slotlar) { const c = s.cur; if (!c || c.view.destroyed) continue; if (Sahne.test.durum().oyun.sayac.kabuk < 1) continue; window.__iz.push([s.i, s.view.x, s.view.y - s.base, c.view.x, c.view.y, c.w, c.ustK ? c.ustK.x : 0, c.ustK ? c.ustK.y : 0, c.ustK && c.ustK.visible ? 1 : 0, c.uid || 0]); } }, { ambient: false })`);
      p.eval('Kabuk.son.spin()').catch(() => {});
      for (let i = 0; i < 400 && !await p.eval('!Kabuk.son.durum().busy && (window.__iz.length > 20)'); i++) await adim(p, 1000 / 60);
      const iz = JSON.parse(await p.eval('JSON.stringify(window.__iz)'));
      const sl = {}; for (const r of iz) (sl[r[0]] = sl[r[0]] || []).push(r);
      let yan = 0, sicrama = 0, kayma = 0, son = 0;
      for (const rows of Object.values(sl)) {
        const x0 = rows[0][1];
        for (let k = 0; k < rows.length; k++) {
          const r = rows[k], w = r[5] || 1;
          yan = Math.max(yan, (Math.abs(r[1] - x0) + Math.abs(r[3])) / w);
          kayma = Math.max(kayma, Math.abs(r[2]));
          if (k && rows[k - 1][8] && r[8] && rows[k - 1][9] === r[9]) sicrama = Math.max(sicrama, Math.hypot(r[6] - rows[k - 1][6], r[7] - rows[k - 1][7]) / w);
        }
        son = Math.max(son, Math.abs(rows[rows.length - 1][3]) + Math.abs(rows[rows.length - 1][4]));
      }
      sonuc[ad] = { kare: iz.length, yanKacisYuzde: +(yan * 100).toFixed(2), tabanKaymaPx: +kayma.toFixed(2), kapakSicramaYuzde: +(sicrama * 100).toFixed(2), sonOffsetPx: +son.toFixed(2),
        gecti: iz.length > 30 && yan <= 0.05 && kayma < 0.5 && sicrama <= 0.18 && son < 0.5 };
    }
    yaz(path.join(OUT, 'denetim.json'), sonuc);
    console.log(JSON.stringify(sonuc));
    return { gecti: Object.values(sonuc).every(s => s.gecti), dosya: 'qa/kanit/denetim.json', sonuc };
  },
  async serit(p, mock) {
    const d = path.join(OUT, 'serit'); temizle(d); const jpgs = [];
    for (const [ad, id, ara] of [['acilis', ID6, 90], ['ciftajan', IDCA, 110]]) {
      mock.sifirla(true); mock.ayar({ force: { base: id } }); await ac(p);
      p.eval('Kabuk.son.spin()').catch(() => {});
      for (let i = 0; i < 200 && !await p.eval('Sahne.test.durum().oyun.sayac.kabuk >= 1'); i++) await adim(p, 20);
      for (let i = 0; i < 12; i++) { const f = path.join(d, ad + '-' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); jpgs.push(f); await adimCok(p, ara); }
      for (let i = 0; i < 300 && await p.eval('Kabuk.son.durum().busy'); i++) await adim(p, 100);
    }
    sheet(path.join(OUT, 'serit.jpg'), 6, 260, jpgs);
    return { gecti: jpgs.length === 24, kare: jpgs.length, sayfa: 'qa/kanit/serit.jpg' };
  },
  async maskot(p) {
    const d = path.join(OUT, 'maskot'); temizle(d);
    await ac(p);
    const durumlar = ['bosta', 'ongerilim', 'kucuk', 'buyuk', 'hayal', 'saskin', 'ozel'], jpgs = [];
    for (const s of durumlar) {
      await p.eval(`SahneOyun.casusDurum(${JSON.stringify(s)})`);
      await adimCok(p, s === 'ozel' ? 700 : 380); const f = path.join(d, s + '.jpg'); await p.shot(f); jpgs.push(f);
      await p.eval('SahneOyun.casusDurum("bosta")'); await adimCok(p, 2600); await new Promise(r => setTimeout(r, 2300));
    }
    sheet(path.join(OUT, 'maskot.jpg'), 4, 480, jpgs);
    await p.eval('Kabuk.son.secim(1)'); await adimCok(p, 1500);
    // the spy at full size in the game (1280x720 screenshot cropped around her, no scaling): arms, both hands, face
    const r = await p.eval(`(() => { const c = SahneOyun.casus, k = SahneOyun.komp, Y = Sahne.yerlesim, g = q => k.toGlobal(q); const a = g({ x: c.R.x - 330, y: c.R.y - 330 }), b = g({ x: c.R.x + 330, y: c.R.y + 260 }); return [a.x, a.y, b.x, b.y].map(Math.round); })()`);
    const tam = path.join(d, 'tam.png'); await p.shot(tam);
    const kt = path.join(QA, 'kukla-tam.jpg');
    kos(py, ['-c', `from PIL import Image; im=Image.open(r'${tam}').convert('RGB'); b=[max(0,${r[0]}),max(0,${r[1]}),min(im.width,${r[2]}),min(im.height,${r[3]})]; im.crop(b).save(r'${kt}', quality=90)`]);
    return { gecti: jpgs.length === durumlar.length && fs.existsSync(kt), durum: durumlar, sayfa: 'qa/kanit/maskot.jpg', tam: 'qa/kukla-tam.jpg' };
  },
  async gecis(p, mock) {
    const d = path.join(OUT, 'gecis'); temizle(d);
    const id = OR.base && OR.base.safehouse;
    mock.sifirla(true); mock.ayar({ force: { base: id } });
    await ac(p);
    p.eval('Kabuk.son.spin()').catch(() => {});
    let n = 0; while (n++ < 1500 && !await p.eval('(Sahne.test.durum().oyun.sayac.olay.tetik || 0) >= 1')) await adim(p, 50);
    if (!await p.eval('(Sahne.test.durum().oyun.sayac.olay.tetik || 0) >= 1')) return { gecti: false, not: 'the special round never started' };
    const jpgs = [];
    for (let i = 0; i < 12; i++) { const f = path.join(d, 'f' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); jpgs.push(f); await adimCok(p, 230); }
    sheet(path.join(OUT, 'gecis.jpg'), 4, 400, jpgs);
    return { gecti: true, kare: jpgs.length, araMs: 230, kimlik: id, sayfa: 'qa/kanit/gecis.jpg' };
  },
  async hareket(p, mock) {
    const d = path.join(OUT, 'hareket'); temizle(d);
    mock.sifirla(true); await ac(p); await p.eval('Kabuk.son.secim(1)'); await adimCok(p, 3000);
    const times = [];
    for (let i = 0; i < 40; i++) { await adim(p, 100); await p.shot(path.join(d, 'f' + String(i).padStart(3, '0') + '.jpg')); times.push(i * 100); }
    const bar = await p.eval(`(() => { const r = document.querySelector('[data-ui="bar"]').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); })()`);
    fs.writeFileSync(path.join(d, 'times.json'), JSON.stringify({ size: [1280, 720], times, stepped: true, bar }));
    const r = kos(py, [path.join(KITS, 'tools', 'motion.py'), d]);
    fs.writeFileSync(path.join(OUT, 'hareket.txt'), (r.stdout || '') + (r.stderr || ''));
    console.log((r.stdout || '').trim().split('\n').slice(-4).join('\n'));
    for (const f of fs.readdirSync(d)) if (/^f\d+\.jpg$/.test(f)) fs.unlinkSync(path.join(d, f));
    return { gecti: r.status === 0, rapor: 'qa/kanit/hareket.txt', harita: 'qa/kanit/hareket/map.png' };
  },
  async olcum(p, mock) {
    const d = path.join(OUT, 'olcum'); temizle(d);
    mock.sifirla(true); mock.ayar({ force: {} });
    const url = mock.url({ hizli: 0, giris: 0, mute: 1 });
    const r = await new Promise(res => { let out = ''; const c = spawn(process.execPath, [path.join(KITS, 'tools', 'olcum-cek.js'), '--url', url, '--out', d, '--wait', '6000'], { env: Object.assign({}, process.env, { CDP_JS: path.join(KITS, 'tools', 'cdp.js') }), windowsHide: true });
      c.stdout.on('data', b => { out += b; }); c.stderr.on('data', b => { out += b; }); c.on('close', status => res({ status, stdout: out })); });
    fs.writeFileSync(path.join(OUT, 'olcum-cek.log'), r.stdout || '');
    if (r.status) return { gecti: false, not: (r.stdout || '').split('\n').filter(Boolean)[0] + ' (qa/kanit/olcum-cek.log)' };
    const o = kos(py, [path.join(KITS, 'tools', 'olcum.py'), d]);
    fs.writeFileSync(path.join(OUT, 'olcum.md'), (o.stdout || '') + (o.stderr || ''));
    console.log((o.stdout || '').trim().split('\n').slice(-12).join('\n'));
    return { gecti: o.status === 0, rapor: 'qa/kanit/olcum.md', not: 'statistics against the 3-star range: a measure, not a verdict' };
  },
};

async function ac(p) {
  await p.goto(PORTURL({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
  if (!await p.until('window.__hazir || window.__hata', 40000)) throw new Error('game not ready');
  const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
  await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
  await adim(p, 600);
}
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
const adimCok = async (p, ms) => { for (let t = 0; t < ms; t += 50) await adim(p, Math.min(50, ms - t)); };
let PORTURL = null;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  tmpOn();
  let p = null, mock = null, kotu = 0;
  try {
    mock = await mockBaslat({ port: PORT }); PORTURL = q => mock.url(q);
    for (const s of sec) {
      console.log('kanit: ' + s + ' ...');
      if (s !== 'olcum' && !p) p = await cdp().open({ width: 1280, height: 720 });
      if (s === 'olcum' && p) { await p.close(); p = null; }
      try { ozet.parcalar[s] = await PARCA[s](p, mock); } catch (e) { ozet.parcalar[s] = { gecti: false, not: String(e && e.message || e).split('\n')[0] }; }
      if (p && p.errors.length) { ozet.parcalar[s].sayfaHatasi = p.errors.splice(0).slice(0, 3); ozet.parcalar[s].gecti = false; }
      if (!ozet.parcalar[s].gecti) kotu++;
      console.log('kanit: ' + s + ' ' + (ozet.parcalar[s].gecti ? 'ok' : 'FAIL ' + (ozet.parcalar[s].not || JSON.stringify(ozet.parcalar[s].sayfaHatasi || ''))));
    }
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  const eski = (() => { try { return JSON.parse(fs.readFileSync(path.join(OUT, 'kanit.json'), 'utf8')); } catch (e) { return null; } })();
  if (eski && A._.length) ozet.parcalar = Object.assign({}, eski.parcalar, ozet.parcalar);
  yaz(path.join(OUT, 'kanit.json'), ozet);
  console.log(JSON.stringify(Object.fromEntries(Object.entries(ozet.parcalar).map(([k, v]) => [k, v.gecti]))));
  process.exit(kotu ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
