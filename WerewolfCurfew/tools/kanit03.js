#!/usr/bin/env node
/* Proof frames of the 2 Dec night round (orkestra/kanit03/AW27-*.jpg), the real game on the mock RGS, manual clock (Sahne.step):
     node tools/kanit03.js [maskot giris hat mystery kirpim]
     maskot   the werewolf at full size (1280x720, 1:1): idle and the claw swipe as two big panels, every reaction at its peak,
              the anatomy count written on the sheet                                                  -> AW27-maskot.jpg
     giris    each bonus intro scene (bell / full / unh) on the real trigger: start, peak, last frame with the kit's hint;
              1280x720 and 390x844                                                                    -> AW27-giris-<id>.jpg
     hat      a line-win spin: the board at 0, 1 and 3 s after the spin end, mean board brightness vs before the spin
                                                                                                      -> AW27-hat.jpg
     mystery  the Mystery buy spin, a frame every 250 ms with the board's mean brightness (vs the board at rest)
                                                                                                      -> AW27-mystery.jpg
     kirpim   frames for the independent visual audit (orkestra/kanit03/AW27-kirpim/): 1920x990 and 390x844, idle, a win at
              0/1/3 s after the spin end, every bonus intro (start, peak, tap), the Mystery spin, a big win, every reaction
              pose, and 1:1 crops of the werewolf, the logo, the door frame's edges, the bar's two ends
   Rounds come from the engine (never a random spin). Every frame is checked (a flat frame is taken again). Mock closed,
   profile removed (tmpOn / tmpOff). */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { ROOT, QA, AYAR, args, tmpOn, tmpOff, cdp, mockBaslat, kimlikBul, yaz } = require('./ortak.js');
const A = args(), OUT = path.resolve(path.join(ROOT, '..', '..', 'orkestra', 'kanit03')), TMPD = path.join(QA, 'kanit03'), KIRP = path.join(OUT, 'AW27-kirpim-v2');
const E = require(path.join(ROOT, 'engine.js'));
const sec = A._.length ? A._ : ['maskot', 'giris', 'hat', 'mystery', 'kirpim', 'uc'];
const py = process.platform === 'win32' ? 'python' : 'python3';
const sade = b => !b.events.some(e => e.type === 'fsTrigger');
const satirlar = b => (b.events.find(e => e.type === 'lines') || { lines: [] }).lines;
const tetik = k => b => { const t = b.events.find(e => e.type === 'fsTrigger'); return !!t && t.kind === k; };
const ID = {
  hat: kimlikBul('base', b => sade(b) && satirlar(b).length >= 3 && b.payoutMultiplier < 3000),
  buyuk: kimlikBul('base', b => sade(b) && b.payoutMultiplier >= 3000 && b.payoutMultiplier < 20000, 20000),
  bell: kimlikBul('base', tetik('bell')), full: kimlikBul('base', tetik('full')), unh: kimlikBul('base', tetik('unh')),
  mystery: kimlikBul('mystery', b => b.events.some(e => e.type === 'fsTrigger'), 20000),
  maks: kimlikBul('full', b => b.events.some(e => e.type === 'wincap'), 20000),
};
let p, mock;
// in steps of at most 17 ms: the ambient clock (idle life, the win-line fade) advances at most 50 ms per tick
// and promise continuations run between steps (as between real frames): a stage .then() chain must not wait for the whole step
const adim = ms => p.eval(`(async () => { for (let t = 0, M = ${Math.round(ms)}; t < M; t += 17) { Sahne.step(Math.min(17, M - t)); for (let i = 0; i < 6; i++) await null; } for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = (+a.currentTime || 0) + ${Math.round(ms)}; } catch (e) {} } return new Promise(r => setTimeout(r, 0)); })()`);
async function ac(cfg, w, h, otoDevam) {
  if (mock) await mock.kapat();
  mock = await mockBaslat({ port: AYAR.port + 6 });
  if (cfg) mock.ayar(cfg);
  await p.size(w || 1280, h || 720, false);
  await p.until(`innerWidth === ${w || 1280} && innerHeight === ${h || 720}`, 4000);
  await p.goto(mock.url({ clock: 'manual', hizli: 0, giris: 0, mute: 1 }));
  if (!await p.until('window.__hazir || window.__hata', 30000)) throw new Error('not ready');
  const e = await p.eval('window.__hata || null'); if (e) throw new Error(e);
  if (otoDevam !== false) await p.eval(`window.__oto = setInterval(() => { const k = Kabuk.son, d = k && k.durum(); if (d && d.bekleyen) k.eylem('continue', { of: d.bekleyen }); }, 30)`);
  await adim(800);
}
async function cek(f) {
  for (let i = 0; i < 6; i++) {
    await p.shot(f);
    if (fs.statSync(f).size >= 30000 && duzMu(f) === false) return f;
    await adim(17);
  }
  throw new Error('flat frame after 6 tries: ' + f);
}
/* the bonus total scene (kit 0.3.3, oyun.sayimSahnesi) of one bonus at one size: the way in (title landing), the middle of the
   kit's count, the held frame with its hint; kind 'maks' = a Full Moon buy that hits the max win (MAX WIN). kaydet(png, name) */
async function toplamKareler(w, h, kind, kaydet) {
  if (kind === 'maks') {
    if (!ID.maks) { console.error('toplam: no max win round'); return false; }
    await ac({ force: { full: ID.maks }, balance: 100000 * 1e6 }, w, h, false);
    await p.eval(`Kabuk.son.ozellik('full')`); await bekle(`Kabuk.son.ui.isOpen('confirm')`, 4000);
    await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(300); await p.eval('Kabuk.son.ui.closeAll()'); await adim(300);
  } else await ac({ force: { base: ID[kind] } }, w, h, false);
  p.eval('Kabuk.son.spin()').catch(() => {});
  // through the intro (continue) and the bonus (one skip once the free spins run) to the total scene; never a skip on the scene itself
  const yol = `(() => { if (SahneOyun.toplamDurum()) return true; const d = Kabuk.son.durum(); if (d.bekleyen && d.bekleyen !== 'bonustotal') Kabuk.son.eylem('continue', { of: d.bekleyen });
    if (!window.__gecti && window.__oyun.kanca.includes('bonusStart') && !SahneOyun.girisDurum()) { window.__gecti = 1; Kabuk.son.eylem('skip'); } return false; })()`;
  if (!await bekle(yol, 240000, 60)) { console.error('toplam: no total scene (' + kind + ' ' + w + 'x' + h + ')'); return false; }
  const g = path.join(TMPD, 'k-toplam.png');
  await bekle(`SahneOyun.toplamDurum().u >= 0.5`, 6000, 17); await cek(g); kaydet(g, 'bonus-toplam-' + kind + '-giris');
  await bekle(`SahneOyun.toplamDurum().u >= SahneOyun.toplamDurum().gir`, 6000, 17); await adim(600); await cek(g); kaydet(g, 'bonus-toplam-' + kind + '-sayim-ortasi');
  await bekle(`document.querySelector('[data-ui="bonustotal"]').classList.contains('is-hazir')`, 30000, 50); await adim(500); await cek(g); kaydet(g, 'bonus-toplam-' + kind + '-durus');
  const d = JSON.parse(await p.eval(`JSON.stringify(SahneOyun.toplamDurum())`)); console.log('toplam ' + w + 'x' + h + ' ' + kind + ' ' + JSON.stringify(d));
  return true;
}
function pyc(code, argv) { const r = spawnSync(py, ['-c', code].concat(argv), { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); return r.stdout.trim(); }
function duzMu(f) {
  try { return pyc(`import sys, numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert("RGB"), dtype=np.float32)
q = (a // 16).astype(np.int32)
n = len(np.unique(q[..., 0] * 256 + q[..., 1] * 16 + q[..., 2]))
print(int(a.std() > 18 and n > 200))`, [f]) !== '1'; } catch (e) { return null; }
}
// mean luminance (Rec.709, 0..255) of a box of a frame (CSS px = image px at DPR 1)
const parlak = (f, box) => +pyc(`import sys, json, numpy as np
from PIL import Image
b = json.loads(sys.argv[2]); a = np.asarray(Image.open(sys.argv[1]).convert("RGB").crop(tuple(int(round(v)) for v in b)), dtype=np.float32)
print(round(float((a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722).mean()), 2))`, [f, JSON.stringify(box)]);
async function bekle(expr, ms, a) { for (let t = 0; t < (ms || 60000); t += (a || 50)) { if (await p.eval(expr)) return true; await adim(a || 50); } return false; }
const birlestir = (ad, w, h, items, metin) => {
  const f = path.join(TMPD, ad + '.json'), spec = { out: path.join(OUT, 'AW27-' + ad + '.jpg'), w, h, items, metin: metin || [] };
  fs.writeFileSync(f, JSON.stringify(spec));
  const r = spawnSync(py, [path.join(__dirname, 'kare-birlestir.py'), f], { encoding: 'utf8' }); if (r.status) console.error(r.stderr);
  console.log('kare: ' + spec.out);
};
// the board's cells (CSS px) and the werewolf's box (his own parts only: the door frame and the board live between them)
const PARCALAR = JSON.parse(fs.readFileSync(path.join(ROOT, 'game', 'assets', 'maskot.json'), 'utf8')).parts.map(q => q.name);
const tahtaKutu = async () => JSON.parse(await p.eval(`JSON.stringify((() => { const T = SahneOyun.tahta, Y = Sahne.yerlesim, k = SahneOyun.kutu(), n = k.satir;
  const a = T.cellIn(0, 0, Sahne.app.stage), b = T.cellIn(5, n - 1, Sahne.app.stage), h = k.hucre / 2;
  return [Y.x + a.x * Y.k - h, Y.y + a.y * Y.k - h, Y.x + b.x * Y.k + h, Y.y + b.y * Y.k + h]; })())`));
const maskotKutu = async () => JSON.parse(await p.eval(`JSON.stringify((() => { const m = SahneOyun.maskot, ad = ${JSON.stringify(PARCALAR)}; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const n of ad) { const o = m.parca(n); if (!o || !o.visible) continue; const b = o.getBounds(); if (!(b.width > 0)) continue; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); }
  return [Math.max(0, x0 - 12), Math.max(0, y0 - 12), Math.min(innerWidth, x1 + 12), Math.min(innerHeight, y1 + 12)].map(Math.round); })())`));
// the extreme points (CSS px, unclamped) of the elements that must stay whole on the screen, measured every frame:
// the werewolf's own parts (head + cap separately), the logo; in the intro the painted name, the count row, the bell / moon, the intro werewolf
const UC_OLC = `(() => { const W = innerWidth, H = innerHeight, ad = ${JSON.stringify(PARCALAR)}, out = {};
  const gor = o => { for (let x = o; x; x = x.parent) if (!x.visible || x.alpha <= 0.02) return false; return true; };
  // the painted pixels only: each texture's opaque box (alpha > 24) is found once, its four corners go through the sprite's transform
  const KUT = window.__ucKut || (window.__ucKut = new Map()), cv = window.__ucCv || (window.__ucCv = document.createElement('canvas'));
  const opak = t => { const key = t.uid; if (KUT.has(key)) return KUT.get(key); let r = null;
    try { const f = t.frame, src = t.source && t.source.resource, sk = (t.source.pixelWidth || t.source.width) / (t.source.width || 1);
      const fw = Math.max(1, Math.round(f.width * sk)), fh = Math.max(1, Math.round(f.height * sk)); cv.width = fw; cv.height = fh;
      const c = cv.getContext('2d', { willReadFrequently: true }); c.clearRect(0, 0, fw, fh); c.drawImage(src, f.x * sk, f.y * sk, fw, fh, 0, 0, fw, fh);
      const d = c.getImageData(0, 0, fw, fh).data; let x0 = fw, y0 = fh, x1 = -1, y1 = -1;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (d[(y * fw + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      r = x1 < 0 ? 'bos' : [x0 / fw, y0 / fh, (x1 + 1) / fw, (y1 + 1) / fh]; } catch (e) { r = null; }
    KUT.set(key, r); return r; };
  const ekleP = (k, xs, ys) => { const q = out[k] || (out[k] = [1e9, 1e9, -1e9, -1e9]); for (const x of xs) { q[0] = Math.min(q[0], x); q[2] = Math.max(q[2], x); } for (const y of ys) { q[1] = Math.min(q[1], y); q[3] = Math.max(q[3], y); } };
  const sprite = (o, k) => { const t = o.texture; if (!t || !o.anchor) { const b = o.getBounds(); if (b.width > 0) ekleP(k, [b.x, b.x + b.width], [b.y, b.y + b.height]); return; }
    let u = opak(t); if (u === 'bos') return; if (!u) u = [0, 0, 1, 1];
    const w = t.width, h = t.height, ax = o.anchor.x, ay = o.anchor.y, xs = [], ys = [];
    for (const [ux, uy] of [[u[0], u[1]], [u[2], u[1]], [u[0], u[3]], [u[2], u[3]]]) { const g = o.toGlobal({ x: (ux - ax) * w, y: (uy - ay) * h }); xs.push(g.x); ys.push(g.y); }
    ekleP(k, xs, ys); };
  const hepsi = (o, k) => { if (!o.visible || o.alpha <= 0.02) return; if (o.label && String(o.label).startsWith('araya:')) return; if (o.texture && o.anchor) sprite(o, k); for (const c of o.children || []) hepsi(c, k); };
  const kukla = (v, on) => { const yur = o => { if (o.label && String(o.label).startsWith('araya:')) return; if (ad.includes(o.label) && o.renderable !== false && gor(o)) { hepsi(o, on); if (o.label === 'head' || o.label === 'cap' || o.label === 'pompom' || o.label === 'earL' || o.label === 'earR') hepsi(o, on + '-bas'); } for (const c of o.children || []) yur(c); }; yur(v); };
  const bul = (c, f) => { if (f(c)) return c; for (const x of c.children || []) { const y = bul(x, f); if (y) return y; } return null; };
  const gk = bul(Sahne.katman.ust, o => o.label === 'giris');
  if (gk) { for (const l of ['girisAd', 'girisSira', 'girisCan', 'girisAy']) { const o = bul(gk, x => x.label === l); if (o && gor(o)) hepsi(o, l); }
    const kv = bul(gk, x => x.label && String(x.label).startsWith('kukla:')); if (kv && gor(kv)) kukla(kv, 'girisKurt'); }
  else { kukla(SahneOyun.maskot.view, 'maskot'); const L = bul(Sahne.katman.on, x => x.label === 'logo'); if (L) hepsi(L, 'logo'); }
  for (const k in out) out[k] = { sol: out[k][0], ust: out[k][1], sag: W - out[k][2], alt: H - out[k][3] };
  return JSON.stringify(out); })()`;
const TEPKI = ['react_small', 'react_big', 'bonus', 'sad', 'multiplier', 'slash'];
const SURE = JSON.parse(fs.readFileSync(path.join(ROOT, 'game', 'assets', 'maskot.json'), 'utf8')).clips;

const K = {
  /* maskot: idle and the swipe as two big 1:1 panels, then every reaction at 30 / 55 / 80 % of its clip at half size */
  async maskot() {
    await ac(); await adim(1500);
    const kutu = await maskotKutu(), cw = kutu[2] - kutu[0], ch = kutu[3] - kutu[1], items = [];
    const bos = path.join(TMPD, 'maskot-idle.png'); await cek(bos);
    items.push({ file: bos, crop: kutu, scale: 1, at: [0, 40], label: 'bosta (idle), oyunda 1280x720, 1:1' });
    await p.eval(`SahneOyun.maskot.tepki('slash'), 1`); await adim(SURE.slash.dur * 1000 * 0.42);
    const sw = path.join(TMPD, 'maskot-slash.png'); await cek(sw);
    items.push({ file: sw, crop: kutu, scale: 1, at: [cw + 20, 40], label: 'pence savurma (slash) dorugu, 1:1' });
    let y = ch + 70; const k = 0.5, kw = Math.round(cw * k) + 8;
    for (const [j, klip] of TEPKI.entries()) {
      await ac(); await adim(1200); await p.eval(`SahneOyun.maskot.tepki(${JSON.stringify(klip)}), 1`);
      let gecen = 0;
      for (const [i, u] of [0.3, 0.55, 0.8].entries()) {
        const hedef = SURE[klip].dur * 1000 * u; await adim(hedef - gecen); gecen = hedef;
        const f = path.join(TMPD, 'maskot-' + klip + '-' + i + '.png'); await cek(f);
        items.push({ file: f, crop: kutu, scale: k, at: [(j % 3) * 3 * kw + i * kw, y + Math.floor(j / 3) * (Math.round(ch * k) + 26) + 18], label: i ? '' + Math.round(u * 100) + '%' : klip + ' ' + Math.round(u * 100) + '%' });
      }
    }
    const H = y + 2 * (Math.round(ch * k) + 26) + 8, W = Math.max(2 * cw + 20, 9 * kw);
    const anat = fs.existsSync(path.join(QA, 'kanit', 'anatomi.md')) ? fs.readFileSync(path.join(QA, 'kanit', 'anatomi.md'), 'utf8').split('\n').filter(l => /^- /.test(l)).map(l => l.slice(2)).slice(0, 6) : [];
    birlestir('maskot', W + 460, H, items, [{ at: [W + 16, 50], satirlar: ['ANATOMI SAYIMI (1:1, 1280x720)'].concat(anat.length ? anat : ['qa/kanit/anatomi.md yok']) }]);
  },
  /* giris: start (0.3 s), peak (the name lands), last frame with the kit's hint; then the way out (0.3 s after the tap) */
  async giris() {
    const sonuc = {};
    for (const kind of ['bell', 'full', 'unh']) {
      const items = []; let x = 0; const satir = [];
      for (const [w, h] of [[1280, 720], [390, 844]]) {
        await ac({ force: { base: ID[kind] } }, w, h, false);
        p.eval('Kabuk.son.spin()').catch(() => {});
        if (!await bekle(`(() => { const d = Kabuk.son.durum(); if (d.bekleyen && d.bekleyen !== 'bonusintro') Kabuk.son.eylem('continue', { of: d.bekleyen }); return !!SahneOyun.girisDurum(); })()`, 90000, 40)) throw new Error(kind + ': the intro scene did not start');
        const G = await p.eval('JSON.stringify(SahneOyun.girisDurum())').then(JSON.parse);
        const zor = { bell: 1.75, full: 1.55, unh: 1.47 }[kind], sc = w > h ? 400 / w : 180 / w, kareler = [];
        for (const [ad, t] of [['baslangic', 0.3], ['doruk', zor]]) {
          await bekle(`SahneOyun.girisDurum().t >= ${t}`, 6000, 17);
          const f = path.join(TMPD, `giris-${kind}-${w}-${ad}.png`); await cek(f); kareler.push([f, ad + ' t=' + t + ' s']);
        }
        if (!await bekle(`document.querySelector('[data-ui="bonusintro"]').classList.contains('is-hazir') && SahneOyun.girisDurum().t >= SahneOyun.girisDurum().son`, 20000, 50)) throw new Error(kind + ': no hint');
        await adim(400);
        const fs3 = path.join(TMPD, `giris-${kind}-${w}-son.png`); await cek(fs3); kareler.push([fs3, 'son kare + ipucu (sure ' + G.son + ' s)']);
        const dom = JSON.parse(await p.eval(`JSON.stringify({ ad: document.querySelector('[data-ui="bonusintro-name"]').textContent, spins: document.querySelector('[data-ui="bonusintro-spins-value"]').textContent, adGorunur: getComputedStyle(document.querySelector('[data-ui="bonusintro-name"]')).visibility })`));
        await p.eval(`Kabuk.son.eylem('continue', { of: 'bonusintro' })`); await adim(300);
        const fs4 = path.join(TMPD, `giris-${kind}-${w}-cikis.png`); await cek(fs4); kareler.push([fs4, 'dokunduktan 0,3 s sonra']);
        await adim(1200);
        const bitti = JSON.parse(await p.eval(`JSON.stringify({ giris: SahneOyun.girisDurum(), bonus: SahneOyun.durum.bonus })`));
        sonuc[kind + '-' + w + 'x' + h] = { dom, sahneSilindi: bitti.giris === null, bonusGorunum: bitti.bonus };
        for (const [i, [f, l]] of kareler.entries()) items.push({ file: f, scale: sc, at: [x + i * (Math.round(w * sc) + 10), 22 + satir.length * 0], label: (i ? '' : w + 'x' + h + ' ') + l });
        x += 4 * (Math.round(w * sc) + 10) + 20; satir.push(Math.round(h * sc));
      }
      birlestir('giris-' + kind, x, Math.max(...satir) + 30, items);
    }
    yaz(path.join(QA, 'kanit', 'giris-olcum.json'), { tarih: new Date().toISOString(), id: { bell: ID.bell, full: ID.full, unh: ID.unh }, sonuc });
    console.log(JSON.stringify(sonuc));
  },
  /* hat: the board before the spin, then 0 / 1 / 3 s after the spin end; brightness of the board box */
  async hat() {
    const items = [], olc = {};
    await ac({ force: { base: ID.hat } }); await adim(600);
    const box = await tahtaKutu(), crop = box.map((v, i) => Math.round(v + (i < 2 ? -20 : 20)));
    const f0 = path.join(TMPD, 'hat-once.png'); await cek(f0); olc.once = parlak(f0, box);
    p.eval('Kabuk.son.spin()').catch(() => {});
    if (!await bekle(`window.__oyun.kanca.includes('spinEnd')`, 60000, 17)) throw new Error('no spin end');
    const sc = 0.5, cw = Math.round((crop[2] - crop[0]) * sc) + 12;
    items.push({ file: f0, crop, scale: sc, at: [0, 22], label: 'spinden once  L=' + olc.once });
    let gecen = 0;
    for (const [i, t] of [0, 1, 3].entries()) {
      await adim(t * 1000 - gecen); gecen = t * 1000;
      const f = path.join(TMPD, 'hat-' + t + '.png'); await cek(f); olc['t' + t] = parlak(f, box);
      olc['dur' + t] = JSON.parse(await p.eval(`JSON.stringify({ a: Sahne.saat.ambient | 0, son: SahneOyun.sayac.hatSonme, iz: SahneOyun.tahta.view.children.find(c => c.label === 'iz').children.length, kanca: window.__oyun.kanca.slice(-3) })`));
      items.push({ file: f, crop, scale: sc, at: [(i + 1) * cw, 22], label: 'spin bitti +' + t + ' s  L=' + olc['t' + t] + ' (' + Math.round(olc['t' + t] / olc.once * 100) + '%)' });
    }
    await adim(3000); const f6 = path.join(TMPD, 'hat-6.png'); await cek(f6); olc.t6 = parlak(f6, box);
    olc.oran3_once = +(olc.t3 / olc.once).toFixed(3); olc.oran3_6 = +(olc.t3 / olc.t6).toFixed(3); olc.oran0_6 = +(olc.t0 / olc.t6).toFixed(3);
    olc.hat = satirlar(E.playRound('base', ID.hat)).length; olc.id = ID.hat;
    olc.hedef = { '3 s after the spin end the board is at >= 95 % of its brightness before the spin': olc.oran3_once >= 0.95 };
    birlestir('hat', 4 * cw, Math.round((crop[3] - crop[1]) * sc) + 30, items);
    yaz(path.join(QA, 'kanit', 'hat-olcum.json'), Object.assign({ tarih: new Date().toISOString(), kutu: box }, olc));
    console.log(JSON.stringify(olc));
  },
  /* mystery: the buy spin, a frame every 250 ms, the board's mean brightness vs the board at rest */
  async mystery() {
    const items = [], n = 24, cw = 256, ch = 144, L = [];
    await ac({ force: { mystery: ID.mystery }, balance: 100000 * 1e6 });
    const box = await tahtaKutu(); const f0 = path.join(TMPD, 'mystery-dinlenme.png'); await cek(f0); const L0 = parlak(f0, box);
    await p.eval(`Kabuk.son.ozellik('mystery')`); await bekle(`Kabuk.son.ui.isOpen('confirm')`, 4000);
    await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(300); await p.eval('Kabuk.son.ui.closeAll()'); await adim(300);
    p.eval('Kabuk.son.spin()').catch(() => {});
    for (let i = 0; i < n; i++) {
      const f = path.join(TMPD, 'mystery-' + i + '.png'); await cek(f); const l = parlak(f, box); L.push(l);
      items.push({ file: f, scale: cw / 1280, at: [(i % 6) * cw, 18 + Math.floor(i / 6) * (ch + 20)], label: (i ? 't=' + i * 250 : 'id ' + ID.mystery + ' t=0') + '  ' + Math.round(l / L0 * 100) + '%' });
      await adim(250);
    }
    birlestir('mystery', 6 * cw, 4 * (ch + 20) + 4, items);
    const o = { tarih: new Date().toISOString(), id: ID.mystery, dinlenme: L0, kareler: L, oran: L.map(l => +(l / L0).toFixed(3)), enKaranlik: +(Math.min(...L) / L0).toFixed(3) };
    o.hedef = { 'no frame of the board darker than 65 % of the board at rest (<= 35 % dim)': o.enKaranlik >= 0.65 };
    yaz(path.join(QA, 'kanit', 'mystery-olcum.json'), o); console.log(JSON.stringify(o));
  },
  /* kirpim: raw frames for the independent visual audit */
  async toplam() {
    const D = path.join(OUT, 'AW27-toplam'); fs.rmSync(D, { recursive: true, force: true });
    for (const [w, h] of [[1920, 990], [390, 844]]) {
      const dir = path.join(D, w + 'x' + h); fs.mkdirSync(dir, { recursive: true });
      for (const kind of ['bell', 'full', 'unh', 'maks']) await toplamKareler(w, h, kind, (g, ad) => pyc(`import sys
from PIL import Image
Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=88)`, [g, path.join(dir, ad + '.jpg')]));
    }
    console.log('erisim ' + await p.eval(`JSON.stringify({ ust: SahneOyun.erisim && Math.round(SahneOyun.erisim.ust * 10) / 10, kim: SahneOyun.erisim && SahneOyun.erisim.ustKim })`));
  },
  /* kirpim3 (3 Dec, audit 3): only the frames of the two reds and two yellows -> orkestra/kanit03/AW27-kirpim-v3/ + LISTE.txt:
     the max-win total (way in, mid-count, held) at both sizes; the phone Unhinged intro (start, peak, tap) with the intro werewolf's
     distance to each window edge measured on his painted pixels (UC_OLC, CSS px; target >= 8); the desktop big win (mid-count, later) */
  async kirpim3() {
    const D = path.join(OUT, 'AW27-kirpim-v3'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
    const liste = [], olc = [];
    const jpg = (src, boy, ad) => { const dir = path.join(D, boy); fs.mkdirSync(dir, { recursive: true }); liste.push(boy + '/' + ad + '.jpg   full screen');
      return pyc(`import sys
from PIL import Image
Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=90)`, [src, path.join(dir, ad + '.jpg')]); };
    for (const [w, h] of [[1920, 990], [390, 844]]) await toplamKareler(w, h, 'maks', (g, ad) => jpg(g, w + 'x' + h, ad));
    { const [w, h] = [390, 844], B = w + 'x' + h;
      await ac({ force: { base: ID.unh } }, w, h, false); p.eval('Kabuk.son.spin()').catch(() => {});
      await bekle(`(() => { const d = Kabuk.son.durum(); if (d.bekleyen && d.bekleyen !== 'bonusintro') Kabuk.son.eylem('continue', { of: d.bekleyen }); return !!SahneOyun.girisDurum(); })()`, 90000, 40);
      const yaz2 = (ad, o, b) => olc.push(ad + ': ' + (o ? 'figur sol ' + Math.round(o.sol) + ' / ust ' + Math.round(o.ust) + ' / sag ' + Math.round(o.sag) + ' px' : 'kurt gorunmuyor') + (b ? '; bas+sapka+kulaklar sol ' + Math.round(b.sol) + ' / ust ' + Math.round(b.ust) + ' / sag ' + Math.round(b.sag) + ' px' : ''));
      const kenar = async ad => { const q = JSON.parse(await p.eval(UC_OLC)); yaz2(ad, q.girisKurt, q['girisKurt-bas']); return q; };
      for (const [ad, t] of [['baslangic', 0.3], ['doruk', 1.47]]) { await bekle(`SahneOyun.girisDurum().t >= ${t}`, 6000, 17); const g = path.join(TMPD, 'k3-giris.png'); await cek(g); jpg(g, B, 'giris-unh-' + ad); await kenar(B + ' giris-unh-' + ad); }
      await bekle(`document.querySelector('[data-ui="bonusintro"]').classList.contains('is-hazir') && SahneOyun.girisDurum().t >= SahneOyun.girisDurum().son`, 20000, 50); await adim(400);
      const g = path.join(TMPD, 'k3-giris.png'); await cek(g); jpg(g, B, 'giris-unh-dokun'); await kenar(B + ' giris-unh-dokun');
      // every 0.1 s of the held frame for 2 s (his breath and springs move the ear): the smallest distance
      let en = 1e9, enG = 1e9; for (let i = 0; i < 20; i++) { await adim(100); const q = JSON.parse(await p.eval(UC_OLC)), o = q['girisKurt-bas'], g2 = q.girisKurt; if (o) en = Math.min(en, o.sol, o.ust, o.sag); if (g2) enG = Math.min(enG, g2.sol, g2.ust); }
      olc.push(B + ' giris-unh-dokun, 2 s of the held frame every 0.1 s: head, cap and ears, smallest edge distance ' + Math.round(en) + ' px (target >= 8); whole figure left/top ' + Math.round(enG) + ' px (the right arm runs off the right edge by design on the phone)'); }
    { const [w, h] = [1920, 990], B = w + 'x' + h;
      await ac({ force: { base: ID.buyuk } }, w, h); p.eval('Kabuk.son.spin()').catch(() => {}); await p.eval('clearInterval(window.__oto), 1');
      if (await bekle(`Kabuk.son.ui.isOpen('bigwin')`, 60000, 40)) {
        await adim(700); const g0 = path.join(TMPD, 'k3-buyuk0.png'); await cek(g0); jpg(g0, B, 'buyuk-kazanc-sayim-ortasi');
        await adim(800); const g = path.join(TMPD, 'k3-buyuk.png'); await cek(g); jpg(g, B, 'buyuk-kazanc'); } }
    const NL = String.fromCharCode(10);
    fs.writeFileSync(path.join(D, 'LISTE.txt'), 'AW27 Werewolf Curfew: 3. denetim hedefli kirpimlar (' + new Date().toISOString() + ', tools/kanit03.js kirpim3)' + NL
      + 'tam ekran kareler; Y6 maks toplam, Y7 telefon Unhinged girisi, sari: buyuk kazancta tabela' + NL + NL + liste.join(NL) + NL + NL
      + 'Unhinged giris kurdu, boyali piksellerin pencere kenarina uzakligi (CSS px):' + NL + olc.join(NL) + NL);
    console.log('kirpim3: ' + liste.length + ' files in ' + D); console.log(olc.join(NL));
  },
  async kirpim() {
    // the auditor's layout: AW27-kirpim/<size>/<name>.jpg + LISTE.txt (the old flat files of this folder are removed first)
    fs.mkdirSync(KIRP, { recursive: true });
    for (const d of fs.readdirSync(KIRP)) { const q = path.join(KIRP, d); if (/\.jpg$/i.test(d) || d === 'LISTE.txt' || /^\d+x\d+$/.test(d)) fs.rmSync(q, { recursive: true, force: true }); }
    const liste = [];
    const jpg = (src, ad, crop) => { const i = ad.indexOf('-'), boy = ad.slice(0, i), ad2 = ad.slice(i + 1), dir = path.join(KIRP, boy); fs.mkdirSync(dir, { recursive: true });
      liste.push(boy + '/' + ad2 + '.jpg' + (crop ? '   1:1 crop [' + crop.map(Math.round).join(', ') + ']' : '   full screen'));
      return pyc(`import sys, json
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB"); c = json.loads(sys.argv[3])
if c: im = im.crop(tuple(int(round(v)) for v in c))
im.save(sys.argv[2], quality=90)`, [src, path.join(dir, ad2 + '.jpg'), JSON.stringify(crop || null)]); };
    for (const [w, h] of [[1920, 990], [390, 844]]) {
      const B = w + 'x' + h;
      // idle + 1:1 crops of the parts
      await ac(null, w, h); await adim(1500);
      const f = path.join(TMPD, 'k-bosta.png'); await cek(f); jpg(f, B + '-bosta');
      const parca = JSON.parse(await p.eval(`JSON.stringify((() => { const bb = o => { if (!o) return null; const b = o.getBounds(); return [Math.max(0, b.x), Math.max(0, b.y), Math.min(innerWidth, b.x + b.width), Math.min(innerHeight, b.y + b.height)].map(Math.round); };
        const k = SahneOyun.kutu(), bar = document.querySelector('[data-ui="bar"]') || document.querySelector('[data-ui="root"] .ui-bar'), r = bar ? bar.getBoundingClientRect() : null, out = {};
        out.maskot = bb(SahneOyun.maskot.view); out.logo = k.logo ? [k.logo.x, k.logo.y, k.logo.x + k.logo.w, k.logo.y + k.logo.h].map(Math.round) : null;
        const fw = Math.min(160, k.w * 0.3);
        out.cerceveSol = [k.x - 10, k.y, k.x + fw, k.y + k.h].map(Math.round); out.cerceveSag = [k.x + k.w - fw, k.y, k.x + k.w + 10, k.y + k.h].map(Math.round);
        out.cerceveUst = [k.x, k.y - 10, k.x + k.w, k.y + Math.min(200, k.h * 0.3)].map(Math.round);
        if (r) { const bw = Math.min(r.width / 2, 420); out.barSol = [r.left, r.top - 10, r.left + bw, r.bottom].map(Math.round); out.barSag = [r.right - bw, r.top - 10, r.right, r.bottom].map(Math.round); }
        Sahne.sahne && 0; for (const c of [Sahne.katman.arka, Sahne.katman.sahne, Sahne.katman.on]) for (const ch of c.children) if (ch.label && /tabela|fener|bracket|lantern|sign|barikat|logo/i.test(ch.label)) out['dekor-' + ch.label] = bb(ch);
        return out; })())`));
      for (const [ad, c] of Object.entries(parca)) if (c && c[2] - c[0] > 8 && c[3] - c[1] > 8) jpg(f, B + '-1e1-' + ad, c.map(v => Math.max(0, v)));
      // every reaction pose at its peak
      for (const klip of TEPKI.concat(['anticipate', 'spin'])) {
        await ac(null, w, h); await adim(1200); await p.eval(`SahneOyun.maskot.tepki(${JSON.stringify(klip)}), 1`); await adim(SURE[klip].dur * 1000 * 0.45);
        const g = path.join(TMPD, 'k-' + klip + '.png'); await cek(g); jpg(g, B + '-tepki-' + klip); const mb = await maskotKutu(); jpg(g, B + '-1e1-maskot-' + klip, mb);
      }
      // a line win at 0 / 1 / 3 s after the spin end
      await ac({ force: { base: ID.hat } }, w, h); p.eval('Kabuk.son.spin()').catch(() => {});
      await bekle(`window.__oyun.kanca.includes('spinEnd')`, 60000, 17);
      let gecen = 0; for (const t of [0, 1, 3]) { await adim(t * 1000 - gecen); gecen = t * 1000; const g = path.join(TMPD, 'k-hat.png'); await cek(g); jpg(g, B + '-kazanc-sonra-' + t + 's'); }
      // a big win
      await ac({ force: { base: ID.buyuk } }, w, h); p.eval('Kabuk.son.spin()').catch(() => {}); await p.eval('clearInterval(window.__oto), 1');
      if (await bekle(`Kabuk.son.ui.isOpen('bigwin')`, 60000, 40)) {
        await adim(700); const g0 = path.join(TMPD, 'k-buyuk0.png'); await cek(g0); jpg(g0, B + '-buyuk-kazanc-sayim-ortasi');   // mid-count: card and bar
        await adim(800); const g = path.join(TMPD, 'k-buyuk.png'); await cek(g); jpg(g, B + '-buyuk-kazanc'); }
      // every bonus intro: start, peak, tap
      for (const kind of ['bell', 'full', 'unh']) {
        await ac({ force: { base: ID[kind] } }, w, h, false); p.eval('Kabuk.son.spin()').catch(() => {});
        await bekle(`(() => { const d = Kabuk.son.durum(); if (d.bekleyen && d.bekleyen !== 'bonusintro') Kabuk.son.eylem('continue', { of: d.bekleyen }); return !!SahneOyun.girisDurum(); })()`, 90000, 40);
        for (const [ad, t] of [['baslangic', 0.3], ['doruk', { bell: 1.75, full: 1.55, unh: 1.47 }[kind]]]) { await bekle(`SahneOyun.girisDurum().t >= ${t}`, 6000, 17); const g = path.join(TMPD, 'k-giris.png'); await cek(g); jpg(g, B + '-giris-' + kind + '-' + ad); }
        await bekle(`document.querySelector('[data-ui="bonusintro"]').classList.contains('is-hazir') && SahneOyun.girisDurum().t >= SahneOyun.girisDurum().son`, 20000, 50); await adim(400);
        const g = path.join(TMPD, 'k-giris.png'); await cek(g); jpg(g, B + '-giris-' + kind + '-dokun');
      }
      // the bonus total scene of every bonus and of a max win: way in, the middle of the count (bar visible), the held frame
      for (const kind of ['bell', 'full', 'unh', 'maks']) await toplamKareler(w, h, kind, (g, ad) => jpg(g, B + '-' + ad));
      // the Mystery buy spin (only when the math round of 2 Dec night is over: math/DURUM.md)
      if (ID.mystery) {
        await ac({ force: { mystery: ID.mystery }, balance: 100000 * 1e6 }, w, h);
        await p.eval(`Kabuk.son.ozellik('mystery')`); await bekle(`Kabuk.son.ui.isOpen('confirm')`, 4000);
        await p.eval(`document.querySelector('[data-ui="confirm-ok"]').click()`); await adim(300); await p.eval('Kabuk.son.ui.closeAll()'); await adim(300);
        p.eval('Kabuk.son.spin()').catch(() => {});
        for (let i = 0; i < 6; i++) { await adim(i ? 600 : 300); const g = path.join(TMPD, 'k-mys.png'); await cek(g); jpg(g, B + '-mystery-' + i); }
      }
    }
    const NL = String.fromCharCode(10);
    fs.writeFileSync(path.join(KIRP, 'LISTE.txt'), 'AW27 Werewolf Curfew: denetim kirpimlari (' + new Date().toISOString() + ', tools/kanit03.js kirpim)' + NL
      + 'tam ekran = o anin tam karesi; 1:1 = ayni karenin kirpimi (css px kutusu)' + NL + NL + liste.join(NL) + NL);
    console.log('kirpim: ' + liste.length + ' files in ' + KIRP);
  },
  /* uc: every frame (50 ms) of idle, every reaction clip and every bonus intro (start to the hold + 0.3 s), 1920x990 and 390x844:
     the smallest margin of each element to each screen edge (negative = past the edge) */
  async uc() {
    const sonuc = {};
    const kat = (boy, durum, m) => { const S = sonuc[boy] || (sonuc[boy] = {}); for (const [k, v] of Object.entries(m)) { const q = S[k] || (S[k] = {}); for (const y of ['sol', 'ust', 'sag', 'alt']) if (!q[y] || v[y] < q[y].px) q[y] = { px: Math.round(v[y] * 10) / 10, durum }; } };
    const olc = async (boy, durum) => kat(boy, durum, JSON.parse(await p.eval(UC_OLC)));
    for (const [w, h] of [[1920, 990], [390, 844]]) {
      const boy = w + 'x' + h;
      // bounds need no drawing: the renderer is switched off while measuring (getBounds walks the transforms itself)
      const cizme = `(() => { const r = Sahne.app.renderer; if (!r.__ciz) { r.__ciz = r.render; r.render = () => {}; } return 1; })()`;
      await ac(null, w, h); await p.eval(cizme);
      for (let t = 0; t < 4000; t += 50) { await adim(50); await olc(boy, 'bosta'); }
      for (const klip of TEPKI.concat(['anticipate', 'spin'])) {
        await p.eval(`SahneOyun.maskot.tepki(${JSON.stringify(klip)}), 1`);
        for (let t = 0; t < SURE[klip].dur * 1000 + 300; t += 50) { await adim(50); await olc(boy, klip + ' t=' + (t / 1000).toFixed(2)); } console.log('uc ' + boy + ' ' + klip); yaz(path.join(QA, 'kanit', 'uc-olcum.json'), { yarim: true, sonuc });
      }
      for (const kind of ['bell', 'full', 'unh']) {
        // the intros need drawing (they hung with the renderer off), but not sharpness: a quarter-resolution canvas keeps the
        // css-px geometry and makes a 1920x990 software frame cheap (the full-resolution run crawled for 15 min under load)
        await ac({ force: { base: ID[kind] } }, w, h, false);
        await p.eval(`(() => { const r = Sahne.app.renderer; r.resize(r.screen.width, r.screen.height, 0.25); return 1; })()`);
        p.eval('Kabuk.son.spin()').catch(() => {});
        await bekle(`(() => { const d = Kabuk.son.durum(); if (d.bekleyen && d.bekleyen !== 'bonusintro') Kabuk.son.eylem('continue', { of: d.bekleyen }); return !!SahneOyun.girisDurum(); })()`, 90000, 40);
        let son = 9; while (true) { const G = JSON.parse(await p.eval('JSON.stringify(SahneOyun.girisDurum())')); if (!G) break; son = G.son; await olc(boy, 'giris-' + kind + ' t=' + G.t.toFixed(2)); if (G.t >= son + 0.3) break; await adim(50); } console.log('uc ' + boy + ' giris-' + kind); yaz(path.join(QA, 'kanit', 'uc-olcum.json'), { yarim: true, sonuc });
      }
    }
    yaz(path.join(QA, 'kanit', 'uc-olcum.json'), { tarih: new Date().toISOString(), not: 'px to each screen edge, smallest over every 50 ms frame; negative = past the edge', sonuc });
    for (const [boy, S] of Object.entries(sonuc)) for (const [k, q] of Object.entries(S)) console.log(boy.padEnd(9) + k.padEnd(16) + ['sol', 'ust', 'sag', 'alt'].map(y => y + ' ' + String(q[y].px).padStart(7) + ' (' + q[y].durum + ')').join('  '));
  },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMPD, { recursive: true }); tmpOn();
  try {
    p = await cdp().open({ width: 1280, height: 720 });
    for (const s of sec) { try { await K[s](); } catch (e) { console.error('kanit03 ' + s + ': ' + (e && e.stack || e)); process.exitCode = 1; } }
    if (p.errors.length) console.log('page errors: ' + p.errors.slice(0, 4).join(' | '));
  } finally { if (p) await p.close().catch(() => {}); if (mock) await mock.kapat(); tmpOff(); }
  console.log(JSON.stringify(ID));
})().catch(e => { console.error(e); process.exit(1); });
