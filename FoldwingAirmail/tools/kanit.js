#!/usr/bin/env node
/* Proof pack of Foldwing Airmail in the REAL game on the stepped clock (?clock=manual). From AsteraBurst/Moonskip tools/kanit.js
   (read only), the parts rewritten for this game.
     node tools/kanit.js [parca ...] [--port P+4]
   Parts (default: all):
     denetim   a real five-letter round at 60 steps per second of game time: every plane moves smoothly (no jump bigger than
               40 % of its own width between two frames) and planes move on most frames                        -> qa/kanit/denetim.json
     serit     film strips: a five-letter Glider round (24 frames, 120 ms apart), a Stunt round with the loop and the chandelier,
               an Express Post round (12 frames each)                                                            -> qa/kanit/serit.jpg
     gecis     film strip of the top moment (Air Mail: skylight, pigeon, parcel, Quill's stamp), 12 frames at 300 ms -> qa/kanit/gecis.jpg
     hareket   idle game on the stepped clock, 4 s at 10 fps; kits/tools/motion.py marks blocks that never moved -> qa/kanit/hareket.txt
     maskot    Quill full size: rest pose, then the extreme moments (stamp thrust, shrug, caw, flight)            -> qa/kanit/maskot.jpg
     olcum     kits/tools/olcum-cek.js + olcum.py (kit slot statistics; a note in the package, not a gate)  -> qa/kanit/olcum.md
     an        single frames for the chef's sheet: idle, approach (wobble between two cubbies), big win          -> qa/kanit/an-*.jpg
   Summary: qa/kanit/kanit.json. One headless browser through kits/tools/cdp.js; everything closed and removed at the end. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync, spawn } = require('child_process');
const { ROOT, QA, KITS, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 4), OUT = path.join(QA, 'kanit');
const PARCALAR = ['denetim', 'serit', 'gecis', 'hareket', 'maskot', 'an', 'olcum'], sec = A._.length ? A._ : PARCALAR;
for (const s of sec) if (!PARCALAR.includes(s)) { console.error('unknown part ' + s + ' (' + PARCALAR.join(' ') + ')'); process.exit(2); }
const py = process.platform === 'win32' ? 'python' : 'python3';
const ozet = { tarih: new Date().toISOString(), marka: AYAR.marka, parcalar: {} };
const kos = (exe, a, o) => spawnSync(exe, a, Object.assign({ encoding: 'utf8', windowsHide: true, env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }) }, o));
const sheet = (out, cols, cw, files) => { if (!files.length) return; const r = kos(py, [path.join(__dirname, 'sheet.py'), out, String(cols), String(cw)].concat(files)); if (r.status) console.error(r.stderr); };
const temizle = d => { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); };
const busy = p => p.eval('Kabuk.son.durum().busy');
const le = b => b.events.filter(e => e.type === 'letter');
const ID = {
  g5: kimlikBul('glider5', b => le(b).filter(e => e.end === 'land').length >= 3 && le(b).some(e => e.where === 'frame') && le(b).some(e => e.gust)),
  stunt: kimlikBul('stunt', b => le(b).some(e => e.end === 'land' && e.loop && e.graze)),
  express: kimlikBul('express', b => b.payoutMultiplier < 1800 * 100),
  hava: kimlikBul('stunt', b => le(b).some(e => e.end === 'airmail') && b.payoutMultiplier < 1000000),
  altin: kimlikBul('glider', b => le(b)[0].sinif === 'gold'),
  orta: kimlikBul('glider', b => le(b)[0].end === 'land' && le(b)[0].sinif === 'high'),
};
const secKur = async (p, mode) => {
  if (mode === 'express') return;
  const fold = mode.replace(/\d+$/, ''), n = ['1', '3', '5'].indexOf((mode.match(/\d+$/) || ['1'])[0]);
  await p.eval(`Oyun.katlamaSec('${fold}') && SahneOyun.katlamaGoster('${fold}', true); Kabuk.son.secim(${n})`);
};
const oyna = async (p, mock, mode, id) => {
  mock.sifirla(true); mock.ayar({ force: { [mode]: id } }); await ac(p); await secKur(p, mode); await adimCok(p, 200);
  if (mode === 'express') {
    p.eval(`Kabuk.son.ozellik('express')`).catch(() => {}); await adimCok(p, 400);
    await p.eval(`(() => { const b = document.querySelector('[data-ui="confirm-ok"]'); if (b) b.click(); })()`);
  } else p.eval('Kabuk.son.spin()').catch(() => {});
};
const UCAK = `JSON.stringify(SahneOyun.ucaklar.map(u => u.v && !u.v.destroyed ? [u.v.x, u.v.y, Math.abs(u.v.width), u.v.uid] : null))`;

const PARCA = {
  async denetim(p, mock) {
    await oyna(p, mock, 'glider5', ID.g5);
    const iz = [];
    for (let i = 0; i < 900 && await busy(p); i++) { await adim(p, 1000 / 60); iz.push(JSON.parse(await p.eval(UCAK))); }
    let sicra = 0, hareket = 0, kare = 0, enKotu = null;
    for (let i = 1; i < iz.length; i++) {
      const a = iz[i - 1], b = iz[i]; if (!a.length && !b.length) continue; kare++;
      let oynadi = false;
      // the same plane between two frames (planes leave the list when they land: match them by their display object, not by index)
      for (const pb of b) { if (!pb) continue; const pa = a.find(x => x && x[3] === pb[3]); if (!pa) continue; const d = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]); if (d > 0.05) oynadi = true; if (d / Math.max(20, pa[2]) > sicra) { sicra = d / Math.max(20, pa[2]); enKotu = { kare: i, d: +d.toFixed(1), w: +pa[2].toFixed(1), from: pa.slice(0, 2).map(Math.round), to: pb.slice(0, 2).map(Math.round) }; } }
      if (oynadi) hareket++;
    }
    const sonuc = { kimlik: ID.g5, kare, hareketliKare: hareket, enBuyukSicramaOran: +sicra.toFixed(3), enKotu };
    sonuc.gecti = kare > 60 && hareket >= kare * 0.6 && sicra <= 0.4;
    yaz(path.join(OUT, 'denetim.json'), sonuc); console.log(JSON.stringify(sonuc));
    return { gecti: sonuc.gecti, dosya: 'qa/kanit/denetim.json', sonuc };
  },
  async serit(p, mock) {
    const d = path.join(OUT, 'serit'); temizle(d); const jpgs = [];
    for (const [ad, mode, id, n, ara] of [['g5', 'glider5', ID.g5, 24, 120], ['stunt', 'stunt', ID.stunt, 12, 160], ['express', 'express', ID.express, 12, 220]]) {
      await oyna(p, mock, mode, id); await adimCok(p, 150);
      for (let i = 0; i < n; i++) { const f = path.join(d, ad + '-' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); jpgs.push(f); await adimCok(p, ara); }
      for (let i = 0; i < 900 && await busy(p); i++) await adim(p, 100);
    }
    sheet(path.join(OUT, 'serit.jpg'), 6, 300, jpgs);
    return { gecti: jpgs.length === 48, kare: jpgs.length, sayfa: 'qa/kanit/serit.jpg', kimlik: ID };
  },
  async gecis(p, mock) {
    const d = path.join(OUT, 'gecis'); temizle(d);
    await oyna(p, mock, 'stunt', ID.hava);
    let n = 0; while (n++ < 4000 && !await p.eval('Sahne.test.durum().oyun.sayac.hava >= 1')) await adim(p, 25);
    const jpgs = [];
    for (let i = 0; i < 12; i++) { const f = path.join(d, 'f' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); jpgs.push(f); await adimCok(p, 300); }
    sheet(path.join(OUT, 'gecis.jpg'), 4, 400, jpgs);
    for (let i = 0; i < 900 && await busy(p); i++) await adim(p, 100);
    return { gecti: true, kare: jpgs.length, araMs: 300, kimlik: ID.hava, sayfa: 'qa/kanit/gecis.jpg' };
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
  async maskot(p, mock) {
    // Quill alone, full size: a clean stage (the hall hidden), each clip frozen at its extreme moment (Kukla.poz)
    const d = path.join(OUT, 'maskot'); temizle(d);
    mock.sifirla(true); await ac(p); await adimCok(p, 300);
    const POZ = [['rest', null, 0], ['stamp', 'stamp', 0.22], ['shrug', 'shrug', 0.45], ['caw', 'caw', 0.75], ['fly', 'fly', 0.12], ['preen', 'preen', 0.55]];
    const jpgs = [];
    await p.eval(`(() => { const q = SahneOyun.quill, v = q.k.view; window.__qv = { x: v.x, y: v.y, s: v.scale.x };
      Sahne.katman.arka.visible = false; Sahne.katman.efekt.visible = false; Sahne.katman.ust.visible = false;
      for (const c of v.parent.parent.children) if (c !== v.parent) c.visible = false;
      q.k.otomatik = false; q.k.dur(0); return true; })()`);
    for (const [ad, klip, tt] of POZ) {
      await p.eval(`(() => { const q = SahneOyun.quill; ${klip ? `q.k.poz('${klip}', ${tt});` : 'q.k.sifirla(); q.k.dur(0);'} const b = q.k.view.getBounds(); window.__qb = [b.x, b.y, b.width, b.height]; return true; })()`);
      await adim(p, 16);
      const b = JSON.parse(await p.eval('JSON.stringify(window.__qb)'));
      const f = path.join(d, ad + '.png'); await p.shot(f); jpgs.push([f, b]);
    }
    // crop each frame to Quill's box (+margin) with python
    const kes = jpgs.map(([f, b]) => { const o = f.replace('.png', '-k.png'); const r = kos(py, ['-c', `from PIL import Image\nim=Image.open(r'${f}'); x,y,w,h=${JSON.stringify(b)}; m=30\nim.crop((max(0,int(x-m)),max(0,int(y-m)),min(im.width,int(x+w+m)),min(im.height,int(y+h+m)))).save(r'${o}')`]); if (r.status) console.error(r.stderr); return o; });
    sheet(path.join(OUT, 'maskot.jpg'), 6, 260, kes);
    await p.eval(`location.reload()`);
    return { gecti: kes.length === POZ.length, sayfa: 'qa/kanit/maskot.jpg', pozlar: POZ.map(x => x[0]) };
  },
  async an(p, mock) {
    const d = OUT;
    mock.sifirla(true); await ac(p); await adimCok(p, 1500); await p.shot(path.join(d, 'an-bosta.jpg'));
    await oyna(p, mock, 'glider', ID.orta);
    let n = 0; while (n++ < 400 && !(await p.eval('SahneOyun.goz.flat().some(g => g.glow.alpha > 0.5) && SahneOyun.ucaklar.length > 0'))) await adim(p, 20);
    await adimCok(p, 120); await p.shot(path.join(d, 'an-yaklasma.jpg'));
    for (let i = 0; i < 900 && await busy(p); i++) await adim(p, 100);
    await oyna(p, mock, 'glider', ID.altin);
    n = 0; while (n++ < 3000 && !(await p.eval('Sahne.test.durum().oyun.sayac.kutlama > 0'))) await adim(p, 25);
    await adimCok(p, 900); await p.shot(path.join(d, 'an-buyuk.jpg'));
    for (let i = 0; i < 900 && await busy(p); i++) await adim(p, 100);
    return { gecti: true, kareler: ['an-bosta.jpg', 'an-yaklasma.jpg', 'an-buyuk.jpg'] };
  },
  async olcum(p, mock) {
    const d = path.join(OUT, 'olcum'); temizle(d);
    mock.sifirla(true); mock.ayar({ force: {} });
    const url = mock.url({ hizli: 0, giris: 0, mute: 1 });
    const r = await new Promise(res => { let out = ''; const c = spawn(process.execPath, [path.join(KITS, 'tools', 'olcum-cek.js'), '--url', url, '--out', d, '--wait', '6000'], { env: Object.assign({}, process.env, { CDP_JS: path.join(KITS, 'tools', 'cdp.js') }) });
      c.stdout.on('data', b => { out += b; }); c.stderr.on('data', b => { out += b; }); c.on('close', status => res({ status, stdout: out })); });
    fs.writeFileSync(path.join(OUT, 'olcum-cek.log'), r.stdout || '');
    if (r.status) return { gecti: false, not: (r.stdout || '').split(String.fromCharCode(10)).filter(Boolean)[0] + ' (qa/kanit/olcum-cek.log)' };
    const o = kos(py, [path.join(KITS, 'tools', 'olcum.py'), d]);
    fs.writeFileSync(path.join(OUT, 'olcum.md'), (o.stdout || '') + (o.stderr || ''));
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
