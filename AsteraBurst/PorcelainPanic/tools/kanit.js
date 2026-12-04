#!/usr/bin/env node
/* Proof pack of Porcelain Panic's stage, in the REAL game on the stepped clock (?clock=manual):
     node tools/kanit.js [parca ...] [--port 8744]
   Parts (default: all):
     denetim   gallop audit on a real run: the six painted frames share one ground line and one size (hooves never jump between
               frames by > 4 % of the bull's height, no width jump > 8 %), the bull's root never jumps, the frame rate of the cycle
               >= 12 / s of game time                                                                                  -> qa/kanit/denetim.json
     serit     film strips of a run (24 frames, 110 ms apart) and of the stop / the red cape (Stampede)              -> qa/kanit/serit.jpg
     maskot    every bull and shopkeeper state at full size in the game + qa/kukla-tam.jpg (the bull and the shopkeeper
               side by side at full size: horns, legs, face, broom)                                                     -> qa/kanit/maskot.jpg
     gecis     film strip of the throne: the slow motion, the Grand Ming Vase, the stamp, 12 frames at 150 ms        -> qa/kanit/gecis.jpg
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
const oyna = async (p, mock, mode, id, q) => { mock.sifirla(true); mock.ayar({ force: { [mode]: id } }); await ac(p, q); if (mode === 'stampede') { await p.eval(`Kabuk.son.eylem('buy')`); await adimCok(p, 200); await p.eval(`(() => { const b = document.querySelector('[data-ui="buy-item"][data-id="stampede"] [data-ui="buy-item-action"]'); if (b) b.click(); })()`); await adimCok(p, 200); await p.eval(`(() => { const b = document.querySelector('[data-ui="confirm-ok"]'); if (b) b.click(); })()`); } else { if (mode !== 'angry') await p.eval(`Kabuk.son.secim(${['calm', 'angry', 'raging'].indexOf(mode)})`); p.eval('Kabuk.son.spin()').catch(() => {}); } };
const busy = p => p.eval('Kabuk.son.durum().busy');

const PARCA = {
  async denetim(p, mock) {
    await oyna(p, mock, 'angry', OR.angry.kazanc);
    await p.eval(`window.__iz = []; Sahne.every((dt) => { const b = SahneOyun.boga; if (!b || b.goster !== 'kare') return; const k = b.kare, bb = k.getLocalBounds(); window.__iz.push([b.kareNo, Math.round(k.texture.width), Math.round(k.texture.height), b.x, b.ic.y, dt]); }, { ambient: false })`);
    for (let i = 0; i < 600 && await busy(p); i++) await adim(p, 1000 / 60);
    const iz = JSON.parse(await p.eval('JSON.stringify(window.__iz)'));
    // per painted frame: the bounding box of its opaque pixels (measured in the page from the texture source)
    const kutular = JSON.parse(await p.eval(`JSON.stringify(SahneOyun.boga.kareler.map(t => { const c = document.createElement('canvas'), r = t.source.resource; c.width = t.width; c.height = t.height; const g = c.getContext('2d'); g.drawImage(r, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1, c.width, c.height]; }))`));
    // the hooves' line and the head's front edge (frames are aligned on head + back; legs and tail change the width on purpose)
    const H = Math.max(...kutular.map(k => k[3] - k[1])), alt = kutular.map(k => k[3]), bas = kutular.map(k => k[2]), W = Math.max(...kutular.map(k => k[2] - k[0]));
    let altSicra = 0, genSicra = 0; for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; altSicra = Math.max(altSicra, Math.abs(alt[i] - alt[j]) / H); genSicra = Math.max(genSicra, Math.abs(bas[i] - bas[j]) / W); }
    const ayniTuval = new Set(kutular.map(k => k[4] + 'x' + k[5])).size === 1;
    // the code bob between ticks (no jump) and the cycle's rate in game time over the ticks the cycle showed
    let kok = 0, degis = 0, sure = 0; for (let i = 1; i < iz.length; i++) { kok = Math.max(kok, Math.abs(iz[i][4] - iz[i - 1][4])); sure += iz[i][5]; if (iz[i][0] !== iz[i - 1][0]) degis++; }
    const fps = sure > 0 ? degis / (sure / 1000) : 0;
    const sonuc = { kare: iz.length, kutular, ayniTuval, toynakSicramaYuzde: +(altSicra * 100).toFixed(2), basKaymaYuzde: +(genSicra * 100).toFixed(2), zipPxKare: +kok.toFixed(2), kareHiziOyunSaati: +fps.toFixed(1) };
    sonuc.gecti = iz.length > 30 && ayniTuval && altSicra <= 0.04 && genSicra <= 0.06 && kok <= 6 && fps >= 11.5;
    yaz(path.join(OUT, 'denetim.json'), sonuc); console.log(JSON.stringify(sonuc));
    return { gecti: sonuc.gecti, dosya: 'qa/kanit/denetim.json', sonuc };
  },
  async serit(p, mock) {
    const d = path.join(OUT, 'serit'); temizle(d); const jpgs = [];
    for (const [ad, mode, id, n, ara, bas] of [['kosu', 'angry', OR.angry.kazanc, 24, 110, 0], ['pelerin', 'stampede', OR.stampede.kazanc, 12, 120, 'dur']]) {
      await oyna(p, mock, mode, id);
      if (bas === 'dur') { for (let i = 0; i < 1500 && !await p.eval('(Sahne.test.durum().oyun.sayac.dur || 0) >= 1'); i++) await adim(p, 20); }
      for (let i = 0; i < n; i++) { const f = path.join(d, ad + '-' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); jpgs.push(f); await adimCok(p, ara); }
      for (let i = 0; i < 600 && await busy(p); i++) await adim(p, 100);
    }
    sheet(path.join(OUT, 'serit.jpg'), 6, 300, jpgs);
    return { gecti: jpgs.length === 36, kare: jpgs.length, sayfa: 'qa/kanit/serit.jpg' };
  },
  async maskot(p, mock) {
    const d = path.join(OUT, 'maskot'); temizle(d);
    mock.sifirla(true); await ac(p);
    const boga = ['bosta', 'kos', 'tosla', 'fren', 'kay', 'sersem', 'zafer', 'ofke'], teyze = ['bosta', 'dur', 'savrul', 'dik'], jpgs = [];
    await p.eval(`(() => { const t = SahneOyun.teyze; t.view.visible = true; t.x = SahneOyun.boga.x + 760; t.y = SahneOyun.G.serit[1]; })()`);
    for (let i = 0; i < boga.length; i++) {
      await p.eval(`(() => { SahneOyun.bogaDurum(${JSON.stringify(boga[i])}); SahneOyun.teyzePoz(${JSON.stringify(teyze[i % 4])}); })()`);
      await adimCok(p, 450); const f = path.join(d, boga[i] + '.jpg'); await p.shot(f); jpgs.push(f);
    }
    sheet(path.join(OUT, 'maskot.jpg'), 4, 480, jpgs);
    // the bull and the shopkeeper at full size (no scaling): the 1280x720 frame cropped around them
    await p.eval(`(() => { SahneOyun.bogaDurum('kos'); SahneOyun.teyzePoz('dur'); })()`); await adimCok(p, 300);
    const r = await p.eval(`(() => { const b = SahneOyun.boga.view.getBounds(), t = SahneOyun.teyze.view.getBounds(), k = Sahne.app.canvas.clientWidth / Sahne.app.screen.width; return [Math.min(b.x, t.x) * k - 20, Math.min(b.y, t.y) * k - 90, Math.max(b.x + b.width, t.x + t.width) * k + 20, Math.max(b.y + b.height, t.y + t.height) * k + 10].map(Math.round); })()`);
    const tam = path.join(d, 'tam.png'); await p.shot(tam);
    const kt = path.join(QA, 'kukla-tam.jpg');
    kos(py, ['-c', `from PIL import Image; im=Image.open(r'${tam}').convert('RGB'); b=[max(0,${r[0]}),max(0,${r[1]}),min(im.width,${r[2]}),min(im.height,${r[3]})]; im.crop(b).save(r'${kt}', quality=90)`]);
    return { gecti: jpgs.length === boga.length && fs.existsSync(kt), durum: boga, teyze, sayfa: 'qa/kanit/maskot.jpg', tam: 'qa/kukla-tam.jpg' };
  },
  async gecis(p, mock) {
    const d = path.join(OUT, 'gecis'); temizle(d);
    await oyna(p, mock, 'angry', OR.angry.taht_x5);
    let n = 0; while (n++ < 3000 && !await p.eval('(Sahne.test.durum().oyun.sayac.olay.taht || 0) >= 1')) await adim(p, 25);
    if (!await p.eval('(Sahne.test.durum().oyun.sayac.olay.taht || 0) >= 1')) return { gecti: false, not: 'the throne never came' };
    const jpgs = [];
    for (let i = 0; i < 12; i++) { const f = path.join(d, 'f' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); jpgs.push(f); await adimCok(p, 230); }
    sheet(path.join(OUT, 'gecis.jpg'), 4, 400, jpgs);
    return { gecti: true, kare: jpgs.length, araMs: 230, kimlik: OR.angry.taht_x5, sayfa: 'qa/kanit/gecis.jpg' };
  },
  async hareket(p, mock) {
    const d = path.join(OUT, 'hareket'); temizle(d);
    mock.sifirla(true); await ac(p); await adimCok(p, 3000);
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
