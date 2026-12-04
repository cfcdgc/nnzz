#!/usr/bin/env node
/* Proof frames for the chief (orkestra/kanit02/AW27-*.jpg), the real game on the mock RGS, manual clock (Sahne.step):
     node tools/kanit02.js [olc maskot tam bosta kazanc mystery]
     olc      the werewolf's motion measured BEFORE any strip is taken: key points of the puppet (Kukla.nokta, design px of
              the 1280x720 layout) sampled at 30 fps in idle and in every reaction; range, largest reach from the rest
              pose, largest single-frame step                                                    -> qa/kanit/maskot-hareket.json
     maskot   the werewolf at full size in the game (1280x720, 1:1 crop) + idle / react_small / react_big / slash strips,
              pixel motion of the mascot region between strip frames is added to the same json   -> AW27-maskot.jpg
     tam      one full 1280x720 frame (AW27-tam.jpg) + how much of the symbols the werewolf covers at rest and in the slash
     bosta    4 s of idle, 8 frames 500 ms apart (1280x720) and 8 frames of the portrait layout (720x1280)  -> AW27-bosta.jpg
     kazanc   a base win with claws (engine round): lines raked, the moon climbs, x amounts; 12 frames 300 ms apart -> AW27-kazanc.jpg
     mystery  a Mystery Moon buy spin that lands 3 BONUS (2 early, the last reels slowed), no card; 24 frames -> AW27-mystery.jpg
   Rounds come from the engine (never a random spin). One browser through kits/tools/cdp.js; mock closed, profile removed. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, yaz } = require('./ortak.js');
const A = args(), OUT = path.resolve(path.join(ROOT, '..', '..', 'orkestra', 'kanit02')), TMPD = path.join(QA, 'kanit02');
const E = require(path.join(ROOT, 'engine.js'));
const sec = A._.length ? A._ : ['olc', 'maskot', 'tam', 'bosta', 'kazanc', 'mystery'], SADECE = A.klip ? String(A.klip).split(',') : null;
const py = process.platform === 'win32' ? 'python' : 'python3';
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const satirlar = b => (b.events.find(e => e.type === 'lines') || { lines: [] }).lines;
const ID = {
  kazanc: kimlikBul('base', b => sade(b) && satirlar(b).length >= 3 && satirlar(b).some(l => l.claw > 1) && b.payoutMultiplier < 5000),
  mystery: kimlikBul('mystery', b => { const r = b.events.find(e => e.type === 'reveal'), c = r.bonusCols.map((v, i) => v ? i : -1).filter(i => i >= 0); return b.events[0].kind === 'bell' && c.length === 3 && c[1] <= 2; }, 20000),
};
let p, mock;
const adim = ms => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function ac(cfg, w, h) {
  if (mock) await mock.kapat();
  mock = await mockBaslat({ port: AYAR.port + 5 });
  if (cfg) mock.ayar(cfg);
  await p.size(w || 1280, h || 720, false);
  await p.goto(mock.url({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
  const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
  await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 30)`);
  await adim(800);
}
// a frame from the headless browser sometimes comes back as one flat colour (a ~5 KB PNG; chief, 2 Dec: the 1:1 panels were
// empty). Every frame is checked: a flat one is drawn again (one more stage step) and taken again; still flat = the part fails.
async function cek(f) {
  for (let i = 0; i < 6; i++) {
    await p.shot(f);
    if (fs.statSync(f).size >= 40000 && duzMu(f) === false) return f;
    await adim(17);
  }
  throw new Error('flat frame after 6 tries: ' + f);
}
function duzMu(f) {
  // not flat = the brightness spread (std) above 18 and more than 200 colours (16 levels per channel)
  const r = spawnSync(py, ['-c', `import sys, numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert("RGB"), dtype=np.float32)
q = (a // 16).astype(np.int32)
n = len(np.unique(q[..., 0] * 256 + q[..., 1] * 16 + q[..., 2]))
print(int(a.std() > 18 and n > 200))`, f], { encoding: 'utf8' });
  return r.status ? null : r.stdout.trim() !== '1';
}
async function bekle(expr, ms, a) { for (let t = 0; t < (ms || 60000); t += (a || 50)) { if (await p.eval(expr)) return true; await adim(a || 50); } return false; }
const birlestir = (ad, w, h, items) => {
  const f = path.join(TMPD, ad + '.json'), spec = { out: path.join(OUT, 'AW27-' + ad + '.jpg'), w, h, items };
  fs.writeFileSync(f, JSON.stringify(spec));
  const r = spawnSync(py, [path.join(__dirname, 'kare-birlestir.py'), f], { encoding: 'utf8' }); if (r.status) console.error(r.stderr);
  console.log('kare: ' + spec.out);
};
const MCROP = [830, 0, 1280, 640];   // the werewolf in 1280x720 (head, torso, arm, hand on the frame)
// key points of the puppet, part-local (Kukla.nokta answers in the view's own space = design px of the door group)
const NOKTA = { basUst: ['head', 0, -110], boyun: ['torso', 0, -386], omuz: ['torso', -100, -331], el: ['handR', 0, 40], kulakL: ['earL', 0, -30], ponpon: ['pompom', 0, 0] };
const KLIPLER = ['idle', 'react_small', 'react_big', 'slash', 'bonus', 'multiplier', 'spin', 'anticipate', 'sad'];
const HAREKET = path.join(QA, 'kanit', 'maskot-hareket.json');
async function ornekle(klip, sureMs) {
  const kare = 1000 / 30, n = Math.ceil(sureMs / kare), iz = [];
  if (klip !== 'idle') await p.eval(`SahneOyun.maskot.tepki(${JSON.stringify(klip)}), 1`);
  for (let i = 0; i <= n; i++) {
    iz.push(JSON.parse(await p.eval(`JSON.stringify((() => { const m = SahneOyun.maskot, o = {}; for (const [k, v] of Object.entries(${JSON.stringify(NOKTA)})) { const q = m.nokta(v[0], v[1], v[2]); o[k] = q ? [+q.x.toFixed(2), +q.y.toFixed(2)] : null; } o.durum = m.durum; return o; })())`)));
    await adim(kare);
  }
  const out = { kare: iz.length, fps: 30, noktalar: {} };
  for (const k of Object.keys(NOKTA)) {
    const pts = iz.map(f => f[k]).filter(Boolean); if (!pts.length) continue;
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    let uzak = 0, adimMax = 0, adimAt = 0;
    for (let i = 0; i < pts.length; i++) { uzak = Math.max(uzak, Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1])); if (i) { const a = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (a > adimMax) { adimMax = a; adimAt = i; } } }
    out.noktalar[k] = { xAralik: +(Math.max(...xs) - Math.min(...xs)).toFixed(1), yAralik: +(Math.max(...ys) - Math.min(...ys)).toFixed(1), enUzak: +uzak.toFixed(1), enBuyukKareAdimi: +adimMax.toFixed(1), adimKare: adimAt };
  }
  out.enUzak = Math.max(...Object.values(out.noktalar).map(v => v.enUzak));
  return out;
}

const K = {
  async olc() {
    const tanim = JSON.parse(fs.readFileSync(path.join(ROOT, 'game', 'assets', 'maskot.json'), 'utf8')), sonuc = { tarih: new Date().toISOString(), birim: 'design px (1280x720 layout), puppet points via Kukla.nokta, 30 fps sampling', klip: {} };
    for (const k of KLIPLER) {
      if (SADECE && !SADECE.includes(k)) continue;
      await ac(); await adim(1500);
      const dur = (tanim.clips[k] && tanim.clips[k].dur || 1) * 1000;
      sonuc.klip[k] = await ornekle(k, k === 'idle' ? 4800 : k === 'anticipate' ? 1800 : dur + 300);
      if (k === 'anticipate') await p.eval('SahneOyun.maskot.birak && SahneOyun.maskot.birak()');
      console.log(k.padEnd(12), 'enUzak ' + sonuc.klip[k].enUzak + ' px', Object.entries(sonuc.klip[k].noktalar).map(([a, v]) => a + ' ' + v.enUzak + '/' + v.yAralik + 'y/' + v.enBuyukKareAdimi + 'adim').join('  '));
    }
    if (SADECE) { console.log(JSON.stringify(sonuc.klip)); return; }
    const i = sonuc.klip.idle.noktalar, tep = ['react_small', 'react_big', 'slash', 'bonus', 'multiplier'];
    sonuc.hedef = {
      'idle: torso breath (neck point y range) 12-20 px (= +-6..10)': [i.boyun.yAralik, i.boyun.yAralik >= 12 && i.boyun.yAralik <= 20],
      'idle: ear and arm swing visible (ear tip and hand move >= 8 px)': [[i.kulakL.enUzak, i.el.enUzak], i.kulakL.enUzak >= 8 && i.el.enUzak >= 8],
      'reactions: >= 60 design px of motion toward the board (largest point reach)': [tep.map(k => k + ' ' + sonuc.klip[k].enUzak), tep.every(k => sonuc.klip[k].enUzak >= 60)],
      'no single-frame jump: at 30 fps no point (reach >= 15 px) moves more than 55 % of its reach in one frame: the action spreads over 2+ frames at 30 fps (4+ at 60)': [KLIPLER.map(k => k + ' ' + Math.max(...Object.values(sonuc.klip[k].noktalar).map(v => v.enUzak >= 15 ? Math.round(v.enBuyukKareAdimi / v.enUzak * 100) : 0)) + '%'), KLIPLER.every(k => Object.values(sonuc.klip[k].noktalar).every(v => v.enUzak < 15 || v.enBuyukKareAdimi <= 0.55 * v.enUzak))],
    };
    const eski = fs.existsSync(HAREKET) ? JSON.parse(fs.readFileSync(HAREKET, 'utf8')) : {};
    yaz(HAREKET, Object.assign(eski, { nokta: sonuc }));
    for (const [k, v] of Object.entries(sonuc.hedef)) console.log((v[1] ? 'ok   ' : 'FAIL ') + k + '  ' + JSON.stringify(v[0]));
  },
  async maskot() {
    const items = [], n = 8, cw = 220, ch = Math.round(cw * (MCROP[3] - MCROP[1]) / (MCROP[2] - MCROP[0]));
    await ac(); await adim(1500);
    const tam = path.join(TMPD, 'maskot-tam.png'); await cek(tam);
    items.push({ file: tam, crop: MCROP, scale: 1, at: [0, 18], label: 'kurt adam tam boy, oyunda 1280x720, 1:1' });
    items.push({ file: tam, scale: 0.75, at: [MCROP[2] - MCROP[0] + 20, 18], label: 'ayni an, butun sahne (x0.75)' });
    let y = Math.max(MCROP[3] - MCROP[1], 540) + 40;
    const piks = {};
    for (const [klip, araMs] of [['idle', 600], ['react_small', 140], ['react_big', 280], ['slash', 140]]) {
      await ac(); await adim(1200);
      if (klip !== 'idle') await p.eval(`SahneOyun.maskot.tepki(${JSON.stringify(klip)}), 1`);
      for (let i = 0; i < n; i++) {
        const f = path.join(TMPD, 'maskot-' + klip + '-' + i + '.png'); await cek(f);
        items.push({ file: f, crop: MCROP, scale: cw / (MCROP[2] - MCROP[0]), at: [i * cw, y + 18], label: i === 0 ? klip + '  t=0' : 't=' + i * araMs });
        await adim(araMs);
      }
      y += ch + 22;
    }
    birlestir('maskot', Math.max(n * cw, MCROP[2] - MCROP[0] + 20 + 960), y + 4, items);
    // pixel motion of the mascot region between consecutive strip frames (mean abs difference 0..255, share of pixels > 12)
    const r = spawnSync(py, ['-c', `
import glob, json, sys
import numpy as np
from PIL import Image
d, crop = sys.argv[1], tuple(json.loads(sys.argv[2]))
out = {}
for k in ('idle', 'react_small', 'react_big', 'slash'):
    fs = sorted(glob.glob(d + '/maskot-%s-*.png' % k), key=lambda f: int(f.rsplit('-', 1)[1].split('.')[0]))
    a = [np.asarray(Image.open(f).convert('L').crop(crop), dtype=np.int16) for f in fs]
    m = [float(np.abs(a[i + 1] - a[i]).mean()) for i in range(len(a) - 1)]
    c = [float((np.abs(a[i + 1] - a[i]) > 12).mean() * 100) for i in range(len(a) - 1)]
    out[k] = {'ortFark': round(sum(m) / len(m), 2), 'enAzFark': round(min(m), 2), 'degisenPikselYuzde': round(sum(c) / len(c), 1), 'enAzDegisenYuzde': round(min(c), 1)}
print(json.dumps(out))`, TMPD, JSON.stringify(MCROP)], { encoding: 'utf8' });
    if (r.status) console.error(r.stderr); else { Object.assign(piks, JSON.parse(r.stdout)); console.log('piksel hareketi', JSON.stringify(piks)); }
    const eski = fs.existsSync(HAREKET) ? JSON.parse(fs.readFileSync(HAREKET, 'utf8')) : {};
    yaz(HAREKET, Object.assign(eski, { piksel: { tarih: new Date().toISOString(), bolge: MCROP, aralik: { idle: 600, react_small: 140, react_big: 280, slash: 140 }, sonuc: piks } }));
  },
  /* tam: one full 1280x720 frame of the game at rest -> AW27-tam.jpg, and how much of the board's symbols the werewolf covers:
     every frame is taken twice, with the puppet's parts and with them hidden (Kukla.boya alpha 0; the board, frame and moon
     window live between the puppet's layers and stay), the share of each cell's symbol face (centre 84 %) that changes is the
     cover. At rest, and through the slash clip at 30 fps: how long any symbol face is more than 25 % covered. */
  async tam() {
    await ac(); await adim(1500);
    const f = path.join(TMPD, 'tam.png'); await cek(f);
    const r0 = spawnSync(py, ['-c', 'import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=90)', f, path.join(OUT, 'AW27-tam.jpg')], { encoding: 'utf8' });
    if (r0.status) throw new Error(r0.stderr); console.log('kare: ' + path.join(OUT, 'AW27-tam.jpg'));
    const hucreler = JSON.parse(await p.eval(`JSON.stringify((() => { const T = SahneOyun.tahta, Y = Sahne.yerlesim, k = SahneOyun.kutu(), h = k.hucre * 0.84, out = [];
      for (let c = 0; c < 6; c++) for (let r = 0; r < k.satir; r++) { const q = T.cellIn(c, r, Sahne.app.stage); out.push([c, r, Y.x + q.x * Y.k - h / 2, Y.y + q.y * Y.k - h / 2, h]); } return out; })())`));
    const gizle = v => p.eval(`(() => { const m = SahneOyun.maskot; for (const q of m.rig.parts) if (q.name && q.name[0] !== '$') m.boya(q.name, { alpha: ${v ? '0' : 'null'} }); Sahne.step(0); Sahne.ciz(); return new Promise(r => requestAnimationFrame(() => r(1))); })()`);
    const cift = async ad => { const a = path.join(TMPD, ad + '-a.png'), b = path.join(TMPD, ad + '-b.png'); await cek(a); await gizle(true); await cek(b); await gizle(false); return [a, b]; };
    const olc = `import sys, json, numpy as np
from PIL import Image
cells = json.loads(sys.argv[1]); out = []
for a, b in zip(sys.argv[2::2], sys.argv[3::2]):
    A = np.asarray(Image.open(a).convert('L'), dtype=np.int16); B = np.asarray(Image.open(b).convert('L'), dtype=np.int16); d = np.abs(A - B) > 24
    out.append([max(float(d[int(y):int(y + h), int(x):int(x + h)].mean()) for c, r, x, y, h in cells), float(d.mean())])
print(json.dumps(out))`;
    const kareler = [await cift('ortme-dinlenme')];
    await p.eval(`SahneOyun.maskot.tepki('slash'), 1`);
    const kare = 1000 / 30, n = Math.ceil(1250 / kare);
    for (let i = 0; i < n; i++) { await adim(kare); kareler.push(await cift('ortme-slash-' + i)); }
    const r = spawnSync(py, ['-c', olc, JSON.stringify(hucreler)].concat(kareler.flat()), { encoding: 'utf8' });
    if (r.status) throw new Error(r.stderr);
    const oo = JSON.parse(r.stdout), o = oo.map(v => v[0]), dinlenme = o[0], slash = o.slice(1), ortulu = slash.filter(v => v > 0.25).length;
    // the control: hiding the puppet must change the frame (his body is ~20 % of it); otherwise the cover numbers mean nothing
    if (!(oo[0][1] > 0.05)) throw new Error('hiding the werewolf did not change the frame (' + oo[0][1] + '): cover not measured');
    const sonuc = { tarih: new Date().toISOString(), gizlenenPay: +(oo[0][1] * 100).toFixed(1), hucre: 'symbol face = centre 84 % of the cell; covered = pixels changing > 24 when the puppet is hidden',
      dinlenmeEnCokYuzde: +(dinlenme * 100).toFixed(1), slashKareYuzde: slash.map(v => +(v * 100).toFixed(1)), slashOrtuluMs: Math.round(ortulu * kare),
      hedef: { 'rest: no symbol face more than 10 % covered': dinlenme <= 0.10, 'slash: a symbol face more than 25 % covered for at most 500 ms': ortulu * kare <= 500 } };
    const eski = fs.existsSync(HAREKET) ? JSON.parse(fs.readFileSync(HAREKET, 'utf8')) : {};
    yaz(HAREKET, Object.assign(eski, { ortme: sonuc }));
    console.log('ortme: dinlenme ' + sonuc.dinlenmeEnCokYuzde + ' %, slash ' + sonuc.slashOrtuluMs + ' ms > 25 %  ' + JSON.stringify(sonuc.slashKareYuzde));
    for (const [k, v] of Object.entries(sonuc.hedef)) console.log((v ? 'ok   ' : 'FAIL ') + k);
    if (!Object.values(sonuc.hedef).every(Boolean)) process.exitCode = 1;
  },
  async bosta() {
    const items = [], n = 8, cw = 240, ch = 135, pw = 120, ph = 213;
    await ac(); await adim(3000);
    for (let i = 0; i < n; i++) {
      const f = path.join(TMPD, 'bosta-' + i + '.png'); await cek(f);
      items.push({ file: f, scale: cw / 1280, at: [i * cw, 18], label: i === 0 ? 'bosta 1280x720  t=0' : 't=' + i * 500 });
      await adim(500);
    }
    await ac(null, 720, 1280); await adim(3000);
    for (let i = 0; i < n; i++) {
      const f = path.join(TMPD, 'bosta-p-' + i + '.png'); await cek(f);
      items.push({ file: f, scale: pw / 720, at: [i * cw, ch + 40], label: i === 0 ? '720x1280 t=0' : 't=' + i * 500 });
      await adim(500);
    }
    birlestir('bosta', n * cw, ch + 40 + ph + 6, items);
  },
  async kazanc() {
    const items = [], n = 12, b = E.playRound('base', ID.kazanc), mw = b.events.find(e => e.type === 'moonWin');
    const CROP = [300, 0, 980, 620], cw = 300, ch = Math.round(cw * (CROP[3] - CROP[1]) / (CROP[2] - CROP[0]));
    await ac({ force: { base: ID.kazanc } }); p.eval('Kabuk.son.spin()').catch(() => {});
    await bekle('(Sahne.test.durum().oyun.sayac.kazima || 0) >= 1', 60000, 20);
    for (let i = 0; i < n; i++) {
      const f = path.join(TMPD, 'kazanc-' + i + '.png'); await cek(f);
      items.push({ file: f, crop: CROP, scale: cw / (CROP[2] - CROP[0]), at: [(i % 6) * cw, 18 + Math.floor(i / 6) * (ch + 20)], label: i === 0 ? 'id ' + ID.kazanc + ': ' + satirlar(b).length + ' hat, ay x' + mw.moonMult + ', ' + b.payoutMultiplier / 100 + 'x  t=0' : 't=' + i * 300 });
      await adim(300);
    }
    birlestir('kazanc', 6 * cw, 2 * (ch + 20) + 4, items);
  },
  async mystery() {
    const items = [], n = 24, cw = 256, ch = 144;
    await ac({ force: { mystery: ID.mystery }, balance: 100000 * 1e6 });
    await p.eval(`Kabuk.son.ozellik('mystery')`); await bekle(`Kabuk.son.ui.isOpen('confirm')`, 4000);
    await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(300); await p.eval('Kabuk.son.ui.closeAll()'); await adim(300);
    p.eval('Kabuk.son.spin()').catch(() => {});
    for (let i = 0; i < n; i++) {
      const f = path.join(TMPD, 'mystery-' + i + '.png'); await cek(f);
      items.push({ file: f, scale: cw / 1280, at: [(i % 6) * cw, 18 + Math.floor(i / 6) * (ch + 20)], label: i === 0 ? 'Mystery Moon alim spini id ' + ID.mystery + '  t=0' : 't=' + i * 300 });
      await adim(300);
    }
    birlestir('mystery', 6 * cw, 4 * (ch + 20) + 4, items);
  },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMPD, { recursive: true }); tmpOn();
  try {
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { try { await K[s](); } catch (e) { console.error('kanit02 ' + s + ': ' + (e && e.stack || e)); process.exitCode = 1; } }
    if (p.errors.length) console.log('page errors: ' + p.errors.slice(0, 4).join(' | '));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  console.log(JSON.stringify(ID));
})().catch(e => { console.error(e); process.exit(1); });
