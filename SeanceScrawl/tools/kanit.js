#!/usr/bin/env node
/* Proof pack of Seance Scrawl, in the REAL game on the stepped clock (?clock=manual). Adapted from AsteraBurst/Moonskip/tools/kanit.js
   (4 Dec 2026), with a mascot part for Madame Odile.
     node tools/kanit.js [parca ...] [--port P+4]
   Parts (default: all):
     denetim   a real round (granny, two digits) at 60 steps per second: the planchette glides (no jump over a third of its size
               between two frames) and moves on most frames                                                  -> qa/kanit/denetim.json
     serit     the round frame sequence: a base round (24 frames, 150 ms) and a bought Midnight Sitting (12 frames, 400 ms) -> qa/kanit/serit.jpg
     maskot    Madame at full size in the game, every state at 30/50/75 % of its clip, cropped to her box      -> qa/kanit/maskot.jpg
     gecis     the top moment: the SEAL lands and the board flips, 12 frames at 90 ms                        -> qa/kanit/gecis.jpg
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
const OR = (paket() || {}).ornekler || {};
const ozet = { tarih: new Date().toISOString(), marka: AYAR.marka, parcalar: {} };
const kos = (exe, a, o) => spawnSync(exe, a, Object.assign({ encoding: 'utf8', windowsHide: true, env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }) }, o));
const sheet = (out, cols, cw, files) => { if (!files.length) return; const r = kos(py, [path.join(__dirname, 'sheet.py'), out, String(cols), String(cw)].concat(files)); if (r.status) console.error(r.stderr); };
const temizle = d => { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); };
const busy = p => p.eval('Kabuk.son.durum().busy');
// a round on the mock RGS: base modes by the spin button, the Midnight Sitting through the buy menu (as a player buys it)
const oyna = async (p, mock, mode, id) => {
  mock.sifirla(true); mock.ayar({ force: { [mode]: id } }); await ac(p);
  if (mode === 'midnight') {
    await p.eval(`Kabuk.son.eylem('buy')`); await adimCok(p, 200);
    await p.eval(`(() => { const b = document.querySelector('[data-ui="buy-item"][data-id="midnight"] [data-ui="buy-item-action"]'); if (b) b.click(); })()`); await adimCok(p, 200);
    await p.eval(`(() => { const b = document.querySelector('[data-ui="confirm-ok"]'); if (b) b.click(); })()`);
  } else {
    if (mode !== 'granny') { const i = ['granny', 'twins', 'poltergeist'].indexOf(mode); await p.eval(`Kabuk.son.secim(${i})`); await adimCok(p, 900); }
    p.eval('Kabuk.son.spin()').catch(() => {});
  }
};
// the first planchette (the sprite, not the hands that follow it with a lag), in window pixels
const KUTU = `(() => { const p = SahneOyun.k.planc[0].p, b = p.getBounds(); return [b.x + b.width / 2, b.y + b.height / 2, b.width, b.height]; })()`;
const kirp = (girdi, cikti, k, pay) => kos(py, ['-c', `import sys; from PIL import Image; im = Image.open(sys.argv[1]); x, y, w, h, m = [float(v) for v in sys.argv[3:8]]; im.crop((max(0, int(x - m)), max(0, int(y - m)), min(im.width, int(x + w + m)), min(im.height, int(y + h + m)))).convert('RGB').save(sys.argv[2], quality=90)`, girdi, cikti, String(k.x), String(k.y), String(k.w), String(k.h), String(pay)]);

const PARCA = {
  async denetim(p, mock) {
    // a real round (granny, a two-digit answer: drift, near-misses, chalk) at 60 steps per second of game time
    await oyna(p, mock, 'granny', OR.granny.twoDigit);
    const iz = [];
    for (let i = 0; i < 1500 && await busy(p); i++) { await adim(p, 1000 / 60); iz.push(JSON.parse(await p.eval('JSON.stringify(' + KUTU + ')'))); }
    let sicra = 0, hareket = 0;
    for (let i = 1; i < iz.length; i++) {
      const a = iz[i - 1], b = iz[i], boy = Math.max(8, Math.min(a[2], a[3])), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d > 0.05) hareket++; sicra = Math.max(sicra, d / boy);
    }
    const son = JSON.parse(await p.eval('JSON.stringify(SahneOyun.sayac)'));
    const sonuc = { kare: iz.length, hareketliKare: hareket, enBuyukSicramaOran: +sicra.toFixed(3), sayac: son, ornek: [iz[0], iz[Math.floor(iz.length / 8)], iz[Math.floor(iz.length / 2)]] };
    // the planchette glides (it never teleports: at most a third of its size per 1/60 s) and moves on most of the round
    sonuc.gecti = iz.length > 60 && hareket >= iz.length * 0.3 && sicra <= 0.34;
    yaz(path.join(OUT, 'denetim.json'), sonuc); console.log(JSON.stringify(sonuc));
    return { gecti: sonuc.gecti, dosya: 'qa/kanit/denetim.json', sonuc: { kare: sonuc.kare, hareketliKare: hareket, enBuyukSicramaOran: sonuc.enBuyukSicramaOran } };
  },
  async serit(p, mock) {
    // the round frame sequence: a base round (granny, two digits) 24 frames 150 ms apart, a bought Midnight Sitting 12 frames 400 ms apart
    const d = path.join(OUT, 'serit'); temizle(d); const jpgs = [];
    for (const [ad, mode, id, n, ara] of [['tur', 'granny', OR.granny.twoDigit, 24, 150], ['alim', 'midnight', OR.midnight.x100, 12, 400]]) {
      await oyna(p, mock, mode, id); await adimCok(p, 300);
      for (let i = 0; i < n; i++) { const f = path.join(d, ad + '-' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); jpgs.push(f); await adimCok(p, ara); }
      for (let i = 0; i < 900 && await busy(p); i++) await adim(p, 100);
    }
    sheet(path.join(OUT, 'serit.jpg'), 6, 300, jpgs);
    return { gecti: jpgs.length === 36, kare: jpgs.length, sayfa: 'qa/kanit/serit.jpg' };
  },
  async maskot(p) {
    // Madame at full size in the game: every state at three moments of its clip (the extreme pose is among them), cropped to her box
    const d = path.join(OUT, 'maskot'); temizle(d);
    await ac(p); await adimCok(p, 600);
    const durumlar = Object.keys(await p.eval('SahneOyun.MADAM.states'));
    const jpgs = [];
    for (const s of durumlar) {
      const sure = s === 'idle' ? 1.2 : await p.eval(`(() => { const m = SahneOyun.k.madam; m.tepki(${JSON.stringify(s)}); return m.klipSuresi(${JSON.stringify(s)}) || 1.2; })()`);
      let t = 0;
      for (const u of (s === 'idle' ? [0.5] : [0.3, 0.5, 0.75])) {
        await adimCok(p, (u * sure - t) * 1000); t = u * sure;
        const tam = path.join(d, s + '-' + Math.round(u * 100) + '-tam.jpg'); await p.shot(tam);
        const k = JSON.parse(await p.eval('JSON.stringify(SahneOyun.kutu().madam)'));
        const f = path.join(d, s + '-' + Math.round(u * 100) + '.jpg'); kirp(tam, f, k, 24); fs.unlinkSync(tam); jpgs.push(f);
      }
      await p.eval('SahneOyun.k.madam.birak()'); await adimCok(p, Math.max(0, sure - t) * 1000 + 800);
    }
    sheet(path.join(OUT, 'maskot.jpg'), 8, 220, jpgs);
    return { gecti: jpgs.length >= durumlar.length && jpgs.every(f => fs.existsSync(f)), durum: durumlar, kare: jpgs.length, sayfa: 'qa/kanit/maskot.jpg' };
  },
  async gecis(p, mock) {
    // the top moment: the SEAL lands and the board flips (granny, a sealed answer), 12 frames 90 ms apart from the seal
    const d = path.join(OUT, 'gecis'); temizle(d);
    const id = OR.granny.seal;
    await oyna(p, mock, 'granny', id);
    const var_ = '((SahneOyun.sayac.muhur || 0) >= 1)';
    let n = 0; while (n++ < 4000 && !await p.eval(var_)) await adim(p, 25);
    if (!await p.eval(var_)) return { gecti: false, not: 'the seal never came' };
    const jpgs = [];
    for (let i = 0; i < 12; i++) { const f = path.join(d, 'f' + String(i).padStart(2, '0') + '.jpg'); await p.shot(f); jpgs.push(f); await adimCok(p, 90); }
    sheet(path.join(OUT, 'gecis.jpg'), 4, 400, jpgs);
    return { gecti: true, kare: jpgs.length, araMs: 90, kimlik: id, sayfa: 'qa/kanit/gecis.jpg' };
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
    // the brief's measure: blocks that never moved in the whole 4 s, outside the control bar (tools/durgun.py)
    const ek = kos(py, [path.join(__dirname, 'durgun.py'), d]);
    let durgun = null; try { durgun = JSON.parse((ek.stdout || '').trim().split('\n').pop()); } catch (e) { console.error(ek.stderr); }
    if (durgun) { const l = '  whole 4 s, outside the control bar: blocks that never moved ' + (100 * durgun.barDisindaHicKipirdamayan).toFixed(1) + '%'; fs.appendFileSync(path.join(OUT, 'hareket.txt'), l + '\n'); console.log(l); }
    for (const f of fs.readdirSync(d)) if (/^f\d+\.jpg$/.test(f)) fs.unlinkSync(path.join(d, f));          // the map stays, the frames go
    return { gecti: r.status === 0, rapor: 'qa/kanit/hareket.txt', harita: 'qa/kanit/hareket/map.png', durgun };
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
    return { gecti: o.status === 0, rapor: 'qa/kanit/olcum.md', not: 'statistics against the 3-star range: a measure, not a verdict ' };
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
const adimCok = async (p, ms) => { for (let t = 0; t < ms; t += 50) await adim(p, Math.min(50, ms - t)); };
let PORTURL = null;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const tarayici = true;
  tmpOn();
  let p = null, mock = null, kotu = 0;
  try {
    if (tarayici) { mock = await mockBaslat({ port: PORT }); PORTURL = q => mock.url(q); }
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
