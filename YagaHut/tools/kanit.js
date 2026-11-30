#!/usr/bin/env node
/* Proof pack of the stage, in the REAL game (except the clip strips, which come from the kit's preview page):
     node tools/kanit.js [parca ...] [--port 8684]
   Parts (default: all):
     denetim   clip audit table of every symbol and the mascot (kits/sahne/kanit/klip-denetim.js)  -> qa/kanit/klip-denetim.txt/.json
     serit     per symbol a land strip and a win strip (kits/sahne/kanit/klip-serit.js)            -> qa/kanit/serit/<id>-<clip>.png
     maskot    every mascot state at full size in the game (manual clock, mid-clip)                -> qa/kanit/maskot/<state>.jpg
     gecis     film strip of the bonus entry transition (manual clock, 12 frames at 80 ms)          -> qa/kanit/gecis/f*.jpg + gecis.jpg
     hareket   idle game on the stepped clock, 4 s at 10 fps; kits/tools/motion.py marks the blocks
               that never moved in the worst second (the "4 s still block" measure)                -> qa/kanit/hareket/ (+ map.png, hareket.txt)
     olcum     kits/tools/olcum-cek.js on the game + olcum.py: image statistics against the 3-star range -> qa/kanit/olcum/ (+ olcum.md)
   Contact sheets (small, one look each): qa/kanit/serit.jpg, maskot.jpg, gecis.jpg. Summary: qa/kanit/kanit.json.
   One headless browser through kits/tools/cdp.js; mock RGS on its own port; everything closed and removed at the end. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync, spawn } = require('child_process');
const { ROOT, GAME, QA, KITS, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, yaz } = require('./ortak.js');
const A = args(), PORT = +(A.port || AYAR.port + 4), OUT = path.join(QA, 'kanit');
const PARCALAR = ['denetim', 'serit', 'maskot', 'gecis', 'hareket', 'olcum'], sec = A._.length ? A._ : PARCALAR;
for (const s of sec) if (!PARCALAR.includes(s)) { console.error('unknown part ' + s + ' (' + PARCALAR.join(' ') + ')'); process.exit(2); }
const py = process.platform === 'win32' ? 'python' : 'python3';
const SEMBOL_DIR = path.join(GAME, 'anim', 'semboller'), MASKOT = path.join(GAME, 'anim', 'maskot.json');      // Bonelegs: the clip definitions live in game/anim
const defs = fs.readdirSync(SEMBOL_DIR).filter(f => f.endsWith('.json')).map(f => path.join(SEMBOL_DIR, f));
const ozet = { tarih: new Date().toISOString(), marka: AYAR.marka, parcalar: {} };
const kos = (exe, a, o) => spawnSync(exe, a, Object.assign({ encoding: 'utf8', windowsHide: true, env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }) }, o));
const sheet = (out, cols, cw, files) => { if (!files.length) return; const r = kos(py, [path.join(__dirname, 'sheet.py'), out, String(cols), String(cw)].concat(files)); if (r.status) console.error(r.stderr); };
const temizle = d => { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); };

const PARCA = {
  async denetim() {
    const r = kos(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-denetim.js')].concat(defs, [MASKOT, '--out', path.join(OUT, 'klip-denetim.txt'), '--json', path.join(OUT, 'klip-denetim.json')]));
    console.log((r.stdout || '').split('\n').slice(-6).join('\n'));
    return { gecti: r.status === 0, dosya: 'qa/kanit/klip-denetim.txt' };
  },
  async serit() {
    const d = path.join(OUT, 'serit'); temizle(d); const pngs = [];
    for (const f of defs) {
      const id = path.basename(f, '.json');
      const r = kos(process.execPath, [path.join(KITS, 'sahne', 'kanit', 'klip-serit.js'), f, 'land,win', path.join(d, id + '.png'), '--n', '10', '--cell', '120', '--id', id, '--port', String(PORT + 1)], { stdio: ['ignore', 'pipe', 'pipe'] });
      if (r.status) { console.error('serit ' + id + ': ' + (r.stderr || r.stdout).split('\n')[0]); continue; }
      for (const c of ['land', 'win']) { const p = path.join(d, id + '-' + c + '.png'); if (fs.existsSync(p)) pngs.push(p); }
    }
    sheet(path.join(OUT, 'serit.jpg'), 2, 600, pngs);
    return { gecti: pngs.length === defs.length * 2, serit: pngs.length, sayfa: 'qa/kanit/serit.jpg' };
  },
  async maskot(p) {
    // every state of the three hut faces (front, bonus back, Black Rider back) at full size in the real game, mid-clip
    const d = path.join(OUT, 'maskot'); temizle(d);
    await ac(p);
    const jpgs = [], durumlar = [];
    for (const [yuz, dosya] of [['on', 'maskot'], ['arka', 'maskot-bonus'], ['atli', 'maskot-atli']]) {
      await p.eval(`SahneOyun.yuzGoster(${JSON.stringify(yuz)}, true)`); await adim(p, 300);
      for (const s of Object.keys(JSON.parse(fs.readFileSync(path.join(GAME, 'anim', dosya + '.json'), 'utf8')).states || {})) {
        const t = await p.eval(`(() => { const m = SahneOyun.maskot; m.tepki(${JSON.stringify(s)}); const k = m.klipSuresi ? m.klipSuresi(m.klip) : 1.2; return Math.min(0.6, (k || 1.2) / 2); })()`);
        await adim(p, t * 1000); const f = path.join(d, yuz + '-' + s + '.jpg'); await p.shot(f); jpgs.push(f); durumlar.push(yuz + ':' + s);
        await p.eval('SahneOyun.maskot.birak()'); await adim(p, 600);
      }
    }
    await p.eval(`SahneOyun.yuzGoster('on', true)`);
    sheet(path.join(OUT, 'maskot.jpg'), 6, 400, jpgs);
    return { gecti: jpgs.length === durumlar.length && jpgs.length > 0, durum: durumlar, sayfa: 'qa/kanit/maskot.jpg' };
  },
  async gecis(p, mock) {
    const d = path.join(OUT, 'gecis'); temizle(d);
    const id = kimlikBul('base', b => b.events.some(e => e.type === 'fsTrigger') && b.payoutMultiplier < 2000);
    mock.sifirla(true); mock.ayar({ force: { base: id } });
    await ac(p);
    p.eval('Kabuk.son.spin()').catch(() => {});
    // step until the transition has started (the shell's bonus card is pressed by the page loop)
    let n = 0; while (n++ < 900 && !await p.eval('SahneOyun.sayac.gecis >= 1')) await adim(p, 50);
    if (!await p.eval('SahneOyun.sayac.gecis >= 1')) return { gecti: false, not: 'the transition never started' };
    const jpgs = [];
    for (let i = 0; i < 12; i++) { const f = path.join(d, 'f' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); jpgs.push(f); await adim(p, 80); }
    sheet(path.join(OUT, 'gecis.jpg'), 6, 320, jpgs);
    return { gecti: true, kare: jpgs.length, araMs: 80, kimlik: id, sayfa: 'qa/kanit/gecis.jpg' };
  },
  async hareket(p, mock) {
    const d = path.join(OUT, 'hareket'); temizle(d);
    mock.sifirla(true); await ac(p); await adim(p, 3000);
    const times = [];
    for (let i = 0; i < 40; i++) { await adim(p, 100); await p.shot(path.join(d, 'f' + String(i).padStart(3, '0') + '.jpg')); times.push(i * 100); }
    const bar = await p.eval(`(() => { const r = document.querySelector('[data-ui="bar"]').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); })()`);
    fs.writeFileSync(path.join(d, 'times.json'), JSON.stringify({ size: [1280, 720], times, stepped: true, bar }));
    const r = kos(py, [path.join(KITS, 'tools', 'motion.py'), d]);
    // the 4 s measure without the control bar (HTML, never animated): blocks of the scene that never moved in the whole run
    const r2 = kos(py, ['-c', `
import json, sys, glob, numpy as np
from PIL import Image
d = sys.argv[1]; m = json.load(open(d + '/times.json')); fs = sorted(glob.glob(d + '/f*.jpg')); B = 40
F = [np.asarray(Image.open(f).convert('L'), dtype=np.int16) for f in fs]; H, W = F[0].shape; gy, gx = H // B, W // B
acc = np.zeros((H, W), bool)
for i in range(len(F) - 1): acc |= np.abs(F[i + 1] - F[i]) > 9; acc |= np.abs(F[i + 1] - F[0]) > 9
mv = acc[:gy * B, :gx * B].reshape(gy, B, gx, B).mean(axis=(1, 3)) >= .015
x0, y0, x1, y1 = m['bar']; inbar = np.zeros((gy, gx), bool); inbar[max(0, y0 // B):min(gy, -(-y1 // B)), max(0, x0 // B):min(gx, -(-x1 // B))] = True
print('  4 s, outside the control bar: blocks that never moved %.1f%%' % (100 * ((~mv) & (~inbar)).sum() / max(1, (~inbar).sum())))`, d]);
    r.stdout = (r.stdout || '') + (r2.stdout || '') + (r2.stderr || '');
    fs.writeFileSync(path.join(OUT, 'hareket.txt'), (r.stdout || '') + (r.stderr || ''));
    console.log((r.stdout || '').trim().split('\n').slice(-4).join('\n'));
    for (const f of fs.readdirSync(d)) if (/^f\d+\.jpg$/.test(f)) fs.unlinkSync(path.join(d, f));          // the map stays, the frames go
    return { gecti: r.status === 0, rapor: 'qa/kanit/hareket.txt', harita: 'qa/kanit/hareket/map.png' };
  },
  async olcum(p, mock) {
    const d = path.join(OUT, 'olcum'); temizle(d);
    mock.sifirla(true); mock.ayar({ force: {} });
    const url = mock.url({ hizli: 0, giris: 0, mute: 1 });
    // async: the mock RGS lives in this process, a blocking spawn would stop it from serving the page
    const r = await new Promise(res => { let out = ''; const c = spawn(process.execPath, [path.join(KITS, 'tools', 'olcum-cek.js'), '--url', url, '--out', d, '--wait', '6000'], { env: Object.assign({}, process.env, { CDP_JS: path.join(KITS, 'tools', 'cdp.js') }), windowsHide: true });
      c.stdout.on('data', b => { out += b; }); c.stderr.on('data', b => { out += b; }); c.on('close', status => res({ status, stdout: out, stderr: '' })); });
    fs.writeFileSync(path.join(OUT, 'olcum-cek.log'), (r.stdout || '') + (r.stderr || ''));
    if (r.status) return { gecti: false, not: (r.stderr || r.stdout || '').split('\n').filter(Boolean)[0] + ' (qa/kanit/olcum-cek.log)' };
    const o = kos(py, [path.join(KITS, 'tools', 'olcum.py'), d]);
    fs.writeFileSync(path.join(OUT, 'olcum.md'), (o.stdout || '') + (o.stderr || ''));
    console.log((o.stdout || '').trim().split('\n').slice(-12).join('\n'));
    return { gecti: o.status === 0, rapor: 'qa/kanit/olcum.md', not: 'statistics against the 3-star range: a measure, not a verdict (placeholder art)' };
  },
};

// the game on the mock RGS, the manual clock, cards pressed by the page; Sahne.step + the shell's CSS animations stepped together
async function ac(p) {
  await p.goto(PORTURL({ clock: 'manual', hizli: 1, giris: 0, mute: 1 }));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('game not ready');
  const h = await p.eval('window.__hata || null'); if (h) throw new Error(h);
  await p.eval(`setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 50)`);
  await adim(p, 500);
}
const adim = (p, ms) => p.eval(`(() => { Sahne.step(${Math.round(ms)}); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
let PORTURL = null;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const tarayici = sec.some(s => ['maskot', 'gecis', 'hareket', 'olcum'].includes(s));
  tmpOn();
  let p = null, mock = null, kotu = 0;
  try {
    if (tarayici) { mock = await mockBaslat({ port: PORT }); PORTURL = q => mock.url(q); }
    for (const s of sec) {
      console.log('kanit: ' + s + ' ...');
      if (['maskot', 'gecis', 'hareket'].includes(s) && !p) p = await cdp().open({ width: 1280, height: 720 });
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
