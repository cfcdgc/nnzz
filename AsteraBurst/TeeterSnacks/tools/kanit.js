#!/usr/bin/env node
/* Proof pack of Teeter Snacks, in the REAL game on the stepped clock (?clock=manual). Adapted from Moonskip/tools/kanit.js (4 Dec 2026).
     node tools/kanit.js [parca ...] [--port P+4]
   Parts (default: all):
     denetim   a real round (soda1, a kick) at 60 steps per second of game time: the machine and the number move smoothly (no jump
               bigger than 12 % of the machine's size between two frames)                                      -> qa/kanit/denetim.json
     serit     film strips of a pull with a kick (24 frames, 120 ms apart) and of Shake The Machine (12 frames, 300 ms) -> qa/kanit/serit.jpg
     gecis     film strip of the NIGHT SHIFT box falling (12 frames at 230 ms)                                  -> qa/kanit/gecis.jpg
     maskot    the girl cropped full size: rest, watch, wince, the kick's contact frame, the shoulder, joy       -> qa/kanit/maskot.jpg
     hareket   idle game on the stepped clock, 4 s at 10 fps; kits/tools/motion.py marks blocks that never moved -> qa/kanit/hareket.txt
     olcum     kits/tools/olcum-cek.js + olcum.py on the game: image statistics against the 3-star range      -> qa/kanit/olcum.md
   Summary: qa/kanit/kanit.json. One headless browser through kits/tools/cdp.js; everything closed and removed at the end. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync, spawn } = require('child_process');
const { ROOT, QA, KITS, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, paket, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 4), OUT = path.join(QA, 'kanit');
const PARCALAR = ['denetim', 'serit', 'gecis', 'maskot', 'hareket', 'olcum'], sec = A._.length ? A._ : PARCALAR;
for (const s of sec) if (!PARCALAR.includes(s)) { console.error('unknown part ' + s + ' (' + PARCALAR.join(' ') + ')'); process.exit(2); }
const py = process.platform === 'win32' ? 'python' : 'python3';
const OR = (paket() || {}).ornekler || {};
const OY = { m0: 'soda1', alim: 'shake' };
const ozet = { tarih: new Date().toISOString(), marka: AYAR.marka, parcalar: {} };
const kos = (exe, a, o) => spawnSync(exe, a, Object.assign({ encoding: 'utf8', windowsHide: true, env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }) }, o));
const sheet = (out, cols, cw, files) => { if (!files.length) return; const r = kos(py, [path.join(__dirname, 'sheet.py'), out, String(cols), String(cw)].concat(files)); if (r.status) console.error(r.stderr); };
const temizle = d => { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); };
const busy = p => p.eval('Kabuk.son.durum().busy');
const oyna = async (p, mock, mode, id) => {
  mock.sifirla(true); mock.ayar({ force: { [mode]: id } }); await ac(p);
  if (mode === OY.alim) {
    await p.eval(`Kabuk.son.eylem('buy')`); await adimCok(p, 200);
    await p.eval(`(() => { const b = document.querySelector('[data-ui="buy-item"][data-id="${mode}"] [data-ui="buy-item-action"]'); if (b) b.click(); })()`); await adimCok(p, 200);
    await p.eval(`(() => { const b = document.querySelector('[data-ui="confirm-ok"]'); if (b) b.click(); })()`);
  } else p.eval('Kabuk.son.spin()').catch(() => {});
};
const KUTU = `(() => { const k = SahneOyun.kutu(); if (!k) return null; return [k.x + k.w / 2, k.y + k.h / 2, k.w, k.h, k.sayi ? k.sayi.x : 0, k.sayi ? k.sayi.y : 0]; })()`;
const SAY = ad => `(SahneOyun.sayac.${ad} || 0)`;

const PARCA = {
  async denetim(p, mock) {
    await oyna(p, mock, OY.m0, OR[OY.m0].tekme);
    const iz = [];
    for (let i = 0; i < 1500 && await busy(p); i++) { await adim(p, 1000 / 60); const k = JSON.parse(await p.eval('JSON.stringify(' + KUTU + ')')); if (k) iz.push(k); }
    let sicra = 0, hareket = 0;
    for (let i = 1; i < iz.length; i++) {
      const a = iz[i - 1], b = iz[i], boy = Math.max(8, Math.min(a[2], a[3])), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d > 0.05) hareket++; sicra = Math.max(sicra, d / boy);
    }
    const sonuc = { kare: iz.length, hareketliKare: hareket, enBuyukSicramaOran: +sicra.toFixed(3), ornek: [iz[0], iz[Math.floor(iz.length / 8)], iz[Math.floor(iz.length / 2)]] };
    // the camera leans in and the kick rocks the cabinet: it moves, but never teleports
    sonuc.gecti = iz.length > 60 && sicra <= 0.12;
    yaz(path.join(OUT, 'denetim.json'), sonuc); console.log(JSON.stringify(sonuc));
    return { gecti: sonuc.gecti, dosya: 'qa/kanit/denetim.json', sonuc };
  },
  async serit(p, mock) {
    const d = path.join(OUT, 'serit'); temizle(d); const jpgs = [];
    for (const [ad, mode, id, n, ara] of [['tur', OY.m0, OR[OY.m0].tekme, 24, 120], ['salla', OY.alim, OR[OY.alim].bosalma, 12, 300]]) {
      await oyna(p, mock, mode, id); await adimCok(p, 300);
      for (let i = 0; i < n; i++) { const f = path.join(d, ad + '-' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); jpgs.push(f); await adimCok(p, ara); }
      for (let i = 0; i < 900 && await busy(p); i++) await adim(p, 100);
    }
    sheet(path.join(OUT, 'serit.jpg'), 6, 300, jpgs);
    return { gecti: jpgs.length === 36, kare: jpgs.length, sayfa: 'qa/kanit/serit.jpg' };
  },
  async gecis(p, mock) {
    const d = path.join(OUT, 'gecis'); temizle(d);
    const id = OR[OY.m0].geceVardiyasi;
    await oyna(p, mock, OY.m0, id);
    const var_ = `(${SAY('gece')} >= 1)`;
    let n = 0; while (n++ < 4000 && !await p.eval(var_)) await adim(p, 25);
    if (!await p.eval(var_)) return { gecti: false, not: 'the NIGHT SHIFT moment never came' };
    const jpgs = [];
    for (let i = 0; i < 12; i++) { const f = path.join(d, 'f' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); jpgs.push(f); await adimCok(p, 230); }
    sheet(path.join(OUT, 'gecis.jpg'), 4, 400, jpgs);
    for (let i = 0; i < 900 && await busy(p); i++) await adim(p, 100);
    return { gecti: true, kare: jpgs.length, araMs: 230, kimlik: id, sayfa: 'qa/kanit/gecis.jpg' };
  },
  async maskot(p, mock) {
    const d = path.join(OUT, 'maskot'); temizle(d); const kareler = [];
    const al = async ad => { const f = path.join(d, ad + '.png'); await p.shot(f); const b = JSON.parse(await p.eval('JSON.stringify(SahneOyun.kutu().kiz)')); kareler.push([f, b, ad]); };
    mock.sifirla(true); await ac(p); await adimCok(p, 2500); await al('1-dinlenme');
    // a kick round: watch while it teeters, wince when it sticks, the contact frame of the kick, joy when the snacks land
    const KLIP = 'SahneOyun.kiz.klip';
    const bekle = async (kosul, adimMs, en) => { let n = 0; while (n++ < (en || 600) && !await p.eval(kosul)) await adim(p, adimMs || 20); return p.eval(kosul); };
    await oyna(p, mock, OY.m0, OR[OY.m0].tekme);
    if (await bekle(`${KLIP} === 'watch'`)) { await adimCok(p, 400); await al('2-izliyor'); }
    if (await bekle(`${KLIP} === 'wince'`)) { await adimCok(p, 220); await al('3-yuzunu-burusturuyor'); }
    if (await bekle(`${KLIP} === 'kick'`, 10)) { await adimCok(p, Math.round(1000 * 0.46)); await al('4-tekme-temas'); }
    if (await bekle(`['yay', 'joy'].includes(${KLIP})`)) { await adimCok(p, 300); await al('5-sevinc'); }
    for (let i = 0; i < 900 && await busy(p); i++) await adim(p, 100);
    // Shake The Machine: the shoulder
    await oyna(p, mock, OY.alim, OR[OY.alim].bosalma);
    if (await bekle(`${KLIP} === 'shove'`, 10, 900)) { await adimCok(p, Math.round(1000 * 0.36)); await al('6-omuz'); }
    for (let i = 0; i < 900 && await busy(p); i++) await adim(p, 100);
    fs.writeFileSync(path.join(d, 'kutular.json'), JSON.stringify(kareler.map(([f, b, ad]) => ({ f: path.basename(f), b, ad }))));
    const r = kos(py, ['-c', `
import json, sys, os
from PIL import Image
d = sys.argv[1]; K = json.load(open(os.path.join(d, 'kutular.json')))
outs = []
for k in K:
    im = Image.open(os.path.join(d, k['f'])).convert('RGB'); b = k['b']; pad = 30
    box = (max(0, int(b['x'] - pad)), max(0, int(b['y'] - pad)), min(im.width, int(b['x'] + b['w'] + pad)), min(im.height, int(b['y'] + b['h'] + pad)))
    c = im.crop(box); c.save(os.path.join(d, k['ad'] + '.jpg'), quality=88); outs.append(c)
    os.remove(os.path.join(d, k['f']))
h = max(c.height for c in outs); W = sum(c.width for c in outs) + 8 * (len(outs) - 1)
s = Image.new('RGB', (W, h), (30, 30, 30)); x = 0
for c in outs: s.paste(c, (x, 0)); x += c.width + 8
s.save(sys.argv[2], quality=86); print(sys.argv[2], s.size)
`, d, path.join(OUT, 'maskot.jpg')]);
    if (r.status) return { gecti: false, not: (r.stderr || '').split('\n').slice(-3).join(' ') };
    return { gecti: kareler.length === 6, kare: kareler.map(k => k[2]), sayfa: 'qa/kanit/maskot.jpg' };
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
      if (s === 'olcum' && p) { await p.close(); p = null; }                      // olcum-cek opens its own browser (one at a time)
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
