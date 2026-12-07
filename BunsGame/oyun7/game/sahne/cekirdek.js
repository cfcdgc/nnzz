/* Sahne core (PixiJS 8). Loads after saat.js. Owns: the Pixi application (Sahne.kur), the design-space fit (Sahne.fit),
   the named layers (Sahne.katman.*), the texture/atlas store (Sahne.doku), timeline helpers (Sahne.seq), the sound hook
   (Sahne.sfx), test hooks (Sahne.test) and the frame statistics (Sahne.istatistik).
   No game rules, no money formatting, no audio playback here. API: API-cekirdek-tahta.md.                              */
(function (root) {
  'use strict';
  const S = root.Sahne = root.Sahne || {};
  if (!S.tween || !S.saat) throw new Error('cekirdek.js: load saat.js first');
  const P = () => root.PIXI;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  // one macrotask turn: every pending promise continuation (await chains) runs before it resolves; not throttled like timers
  const makro = () => new Promise(res => { const ch = new MessageChannel(); ch.port1.onmessage = () => { ch.port1.close(); res(); }; ch.port2.postMessage(0); });

  // ---------------- small event bus ----------------
  const subs = {};
  S.dinle = (ad, fn) => { (subs[ad] = subs[ad] || new Set()).add(fn); return () => subs[ad].delete(fn); };
  S.yay = (ad, veri) => { for (const fn of [...(subs[ad] || [])]) { try { fn(veri); } catch (e) { console.error(e); } } };

  // ---------------- sound hook ----------------
  // Modules call Sahne.sfx(name, opts) and never play audio themselves. The game connects its player with
  // Sahne.sfx.bagla((name, opts) => ...). Nothing is sent while the round is being skipped (opts.hep overrides).
  {
    let fn = typeof S.sfx === 'function' && !S.sfx.bagla ? S.sfx : null;
    const log = [];
    const sfx = function (ad, o) {
      if (S.saat.skipping && !(o && o.hep)) return;
      log.push({ ad, o: o || null, t: S.saat.game }); if (log.length > 500) log.shift();
      sfx.sayi++;
      if (fn) { try { fn(ad, o); } catch (e) { console.error(e); } }
    };
    sfx.bagla = f => { fn = f || null; }; sfx.log = log; sfx.sayi = 0;
    S.sfx = sfx;
  }

  // ---------------- timeline helpers (all on the game clock: turbo, slam, skip and the manual clock apply) ----------------
  // A step is: a function (may return a promise), a number (seconds to wait), an array (its steps run in parallel) or a promise.
  const kos = st => typeof st === 'function' ? st() : typeof st === 'number' ? S.wait(st) : Array.isArray(st) ? Promise.all(st.map(kos)) : st;
  const seq = async function (...adimlar) { let son; for (const a of adimlar) son = await kos(a); return son; };
  seq.sirali = seq;
  seq.paralel = (...adimlar) => Promise.all(adimlar.map(kos));
  seq.yaris = (...adimlar) => Promise.race(adimlar.map(kos));
  seq.gecik = (sn, adim) => (sn > 0 ? S.wait(sn).then(() => kos(adim)) : Promise.resolve(kos(adim)));
  // kademeli(list, gapSeconds, fn(item, i)): fn starts for item i after i * gap; resolves when every fn has finished
  seq.kademeli = (liste, ara, fn) => Promise.all(liste.map((x, i) => seq.gecik(i * ara, () => fn(x, i))));
  // cizelge([[seconds, step], ...]): each step starts at its own offset; resolves when all have finished
  seq.cizelge = girdiler => Promise.all(girdiler.map(([t, a]) => seq.gecik(t, a)));
  seq.tekrar = async (n, fn) => { for (let i = 0; i < n; i++) await fn(i); };
  // jeton(): a cancel token for long chains: `if (!j.canli) return;` after each await
  seq.jeton = () => ({ canli: true, iptal() { this.canli = false; } });
  S.seq = seq;

  // ---------------- textures ----------------
  const dk = { map: new Map(), meta: new Map(), eksik: new Set(), ph: new Map() };
  const hue = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (Math.imul(h, 2654435761) >>> 0) % 360; };   // neighbouring keys get far-apart hues
  /* yerTutucu(key, w, h, {etiket, renk}): a flat grey-ish box with the key written on it; used for every missing texture
     and for the grey-box stage. Cached per key and size. */
  function yerTutucu(key, w, h, o) {
    w = Math.max(8, Math.round(w || 128)); h = Math.max(8, Math.round(h || 128)); o = o || {};
    const id = key + '|' + w + 'x' + h; if (dk.ph.has(id)) return dk.ph.get(id);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    const hu = hue(key), r = Math.min(w, h) * 0.14, b = Math.max(2, Math.min(w, h) * 0.035);
    g.fillStyle = o.renk || `hsl(${hu},22%,46%)`; g.strokeStyle = `hsl(${hu},24%,22%)`; g.lineWidth = b;
    g.beginPath(); g.roundRect(b / 2, b / 2, w - b, h - b, r); g.fill(); g.stroke();
    g.strokeStyle = `hsla(${hu},30%,80%,0.55)`; g.lineWidth = Math.max(1, b * 0.5);
    g.beginPath(); g.roundRect(b * 1.8, b * 1.8, w - b * 3.6, h - b * 3.6, r * 0.7); g.stroke();
    const txt = String(o.etiket !== undefined ? o.etiket : key).slice(0, 8);
    if (txt) {
      let fs = Math.min(h * 0.46, (w * 0.8) / Math.max(1, txt.length * 0.62));
      g.font = `bold ${Math.round(fs)}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(txt, w / 2 + 1.5, h / 2 + 2.5); g.fillStyle = '#f4f1ea'; g.fillText(txt, w / 2, h / 2 + 1);
    }
    const t = P().Texture.from(c); t.yerTutucu = true; dk.ph.set(id, t); return t;
  }
  const anahtar = f => String(f).replace(/^.*\//, '').replace(/\.(webp|png|jpe?g|avif)$/i, '');
  async function gorselYukle(url) {
    // data: URLs and files go through Pixi's loader; a missing or broken file is reported to the caller, never thrown further
    const t = await P().Assets.load(url); if (!t || !t.source) throw new Error('not a texture: ' + url); return t;
  }
  async function ilkYuklenen(urls) { let son; for (const u of urls) { try { return await gorselYukle(u); } catch (e) { son = e; } } throw son || new Error('no url'); }
  // frame record -> texture. Accepts TexturePacker/Pixi "hash" and "array" json, or the compact form { key: [x, y, w, h] }.
  function kareDoku(taban, f) {
    const R = P().Rectangle, fr = f.frame || f;
    const [x, y, w, h] = Array.isArray(fr) ? fr : [fr.x, fr.y, fr.w, fr.h];
    if (f.rotated) console.warn('Sahne.doku: rotated atlas frames are not supported (export without rotation)');
    const o = { source: taban.source, frame: new R(x, y, w, h) };
    if (f.sourceSize && f.spriteSourceSize) { o.orig = new R(0, 0, f.sourceSize.w, f.sourceSize.h); o.trim = new R(f.spriteSourceSize.x, f.spriteSourceSize.y, w, h); }
    return new (P().Texture)(o);
  }
  async function atlasYukle(taban, a, sonuc) {
    // a: 'symbols' (symbols.json next to symbols.webp/png) or { json: url|object, gorsel: url }
    const ad = typeof a === 'string' ? a.replace(/\.json$/i, '') : (a.ad || 'atlas');
    try {
      let j = typeof a === 'string' ? await (await fetch(taban + ad + '.json')).json() : (typeof a.json === 'string' ? await (await fetch(taban + a.json)).json() : a.json);
      const meta = j.meta || {}, kare = j.frames || j;
      const urls = typeof a === 'object' && a.gorsel ? [/^data:|^blob:|^https?:/.test(a.gorsel) ? a.gorsel : taban + a.gorsel]
        : meta.image ? [taban + meta.image] : [taban + ad + '.webp', taban + ad + '.png'];
      const tex = await ilkYuklenen(urls);
      const liste = Array.isArray(kare) ? kare.map(f => [f.filename, f]) : Object.entries(kare);
      for (const [k, f] of liste) { if (k === 'meta') continue; const key = anahtar(k); dk.map.set(key, kareDoku(tex, f)); dk.meta.set(key, f); dk.eksik.delete(key); sonuc.yuklenen.push(key); }
    } catch (e) { dk.eksik.add(ad); sonuc.eksik.push(ad); sonuc.hata.push(ad + ': ' + (e && e.message || e)); }
  }
  const doku = S.doku = {
    /* yukle({ taban: 'assets/art/', dosyalar: ['bg.jpg', 'sym_A.webp'], atlaslar: ['symbols'] }) -> { yuklenen, eksik, hata }.
       Never rejects: a missing file is listed in `eksik` and drawn as a placeholder. Keys are file names without extension. */
    async yukle(m) {
      if (Array.isArray(m)) m = { dosyalar: m };
      const taban = m.taban || '', sonuc = { yuklenen: [], eksik: [], hata: [] };
      const tek = async f => { const key = anahtar(f); try { const t = await ilkYuklenen(/\.\w+$/.test(f) ? [taban + f] : [taban + f + '.webp', taban + f + '.png']); dk.map.set(key, t); dk.eksik.delete(key); sonuc.yuklenen.push(key); } catch (e) { dk.eksik.add(key); sonuc.eksik.push(key); sonuc.hata.push(key + ': ' + (e && e.message || e)); } };
      await Promise.all((m.dosyalar || []).map(tek).concat((m.atlaslar || []).map(a => atlasYukle(taban, a, sonuc))));
      return sonuc;
    },
    var: key => dk.map.has(anahtar(key)),
    koy(key, tex) { dk.map.set(anahtar(key), tex); dk.eksik.delete(anahtar(key)); return tex; },
    /* al(keyOrTexture, w, h): a PIXI.Texture passes through; a known key gives its texture; anything else gives a placeholder
       of w x h (default 128) and is remembered in eksikler(). */
    al(k, w, h) {
      if (k && typeof k === 'object' && k.source) return k;
      const key = anahtar(k), t = dk.map.get(key); if (t) return t;
      dk.eksik.add(key); return yerTutucu(key, w, h);
    },
    meta: key => dk.meta.get(anahtar(key)) || null,
    yerTutucu,
    eksikler: () => [...dk.eksik],
    anahtarlar: () => [...dk.map.keys()],
  };

  // ---------------- application, layers, fit ----------------
  const KATMANLAR = ['arka', 'sahne', 'tahta', 'on', 'efekt', 'ust'];
  const frames = []; let lastFrame = 0, kurulum = null, render = () => {};
  S.katman = {}; S.yerlesim = null;

  /* kur(host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk, antialias, enCokCoz, altPay: { land, port },
                 otoFit, katmanlar }) -> Promise<Sahne>
     One WebGL canvas that always covers the host element. Pixi's autoDensity writes inline width/height on the canvas at
     every resize; a canvas that is sized by CSS would keep the stale inline size, so the kit's rule carries !important. */
  S.kur = async function (host, o) {
    if (S.app) throw new Error('Sahne.kur: already set up');
    o = o || {}; const PX = P(); if (!PX) throw new Error('Sahne.kur: PIXI is not loaded');
    host = host || document.body;
    const design = Object.assign({ land: [1280, 720], port: [720, 1280] }, o.design);
    kurulum = { host, design, altPay: Object.assign({ land: 0, port: 0 }, o.altPay), sonEk: {} };
    if (!document.getElementById('sahne-stil')) {
      const st = document.createElement('style'); st.id = 'sahne-stil';
      st.textContent = 'canvas.sahne-tuval{position:absolute;left:0;top:0;width:100% !important;height:100% !important;display:block;touch-action:none;outline:none}';
      document.head.appendChild(st);
    }
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    /* Renderer ladder (7 Dec 2026, Engine review of Roll Model: "Connection problem ... WebGL is off or not supported" on older
       iPhones, iOS 18.6.2 Safari). Pixi's WebGL probe passed but the real context, asked with antialias + high-performance,
       came back null and the game stopped. Each step asks for less: no antialias and the default GPU, then WebGL 1 at 1x.
       Pixi's canvas renderer is not a step: it cannot draw the kit's meshes (tested: the stage went blank in a bonus), so a
       device with no WebGL at all keeps the clear WebGL message. S.renderTuru tells which step started. */
    const coz = Math.min(o.enCokCoz || 2, root.devicePixelRatio || 1);
    const ortak = { autoStart: false, sharedTicker: false, background: o.arkaRenk !== undefined ? o.arkaRenk : '#050407',
      autoDensity: true, width: design.land[0], height: design.land[1] };
    const basamaklar = [
      { ad: 'webgl', preference: ['webgl'], antialias: o.antialias !== false, resolution: coz, powerPreference: 'high-performance' },
      { ad: 'webgl-sade', preference: ['webgl'], antialias: false, resolution: coz, powerPreference: 'default' },
      { ad: 'webgl1', preference: ['webgl'], antialias: false, resolution: 1, powerPreference: 'default', webgl: { preferWebGLVersion: 1 } }];
    let app = null, sonHata = null;
    for (const b of basamaklar) {
      const a = new PX.Application(), sec = Object.assign({}, ortak, b); delete sec.ad;
      try { await a.init(sec); app = a; S.renderTuru = b.ad; break; } catch (err) {
        sonHata = err; root.console && root.console.warn('Sahne.kur: renderer step "' + b.ad + '" failed:', String(err && err.message || err));
        try { a.destroy(true); } catch (e) { /* half-built app */ }
      }
    }
    if (!app) throw new Error('Sahne.kur: WebGL could not start (' + String(sonHata && sonHata.message || sonHata) + ')');
    app.canvas.classList.add('sahne-tuval'); host.appendChild(app.canvas);
    S.app = app;
    const kok = S.kok = new PX.Container(); kok.label = 'kok'; app.stage.addChild(kok);
    for (const ad of (o.katmanlar || KATMANLAR)) { const c = new PX.Container(); c.label = ad; kok.addChild(c); S.katman[ad] = c; }
    render = () => {
      if (!S.MANUAL) { const t = now(); if (lastFrame) { frames.push(t - lastFrame); if (frames.length > 600) frames.shift(); } lastFrame = t; }
      app.render();
    };
    S.ciz = () => render();
    S.saat.start(render);
    gizliPompa();
    const olc = () => ({ width: host.clientWidth || root.innerWidth, height: host.clientHeight || root.innerHeight });
    S.fit(olc());
    if (o.otoFit !== false) {
      const yeniden = () => S.fit(Object.assign({}, kurulum.sonEk, olc()));
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(yeniden).observe(host); else root.addEventListener('resize', yeniden);
    }
    if (S.MANUAL) render();
    return S;
  };
  /* katmanEkle('isik', { once: 'efekt' }): a new named layer, inserted before `once` (default: on top) */
  S.katmanEkle = function (ad, o) {
    if (S.katman[ad]) return S.katman[ad];
    const c = new (P().Container)(); c.label = ad; const ref = o && o.once && S.katman[o.once];
    if (ref) S.kok.addChildAt(c, S.kok.getChildIndex(ref)); else S.kok.addChild(c);
    S.katman[ad] = c; return c;
  };
  /* fit({ width, height, layout, kenar: { ust, alt, sol, sag }, bar, altPay }) -> { x, y, k, layout, design, guvenli, gorunen }
       width/height : the host size in CSS px
       layout       : 'land' | 'port' (default: portrait when width < 0.8 * height)
       kenar        : CSS px kept free at each edge (notch, system bars)
       bar          : CSS px taken off the bottom before fitting (a bet bar that sits under the stage)
       altPay       : design px at the bottom of the design that a bar covers (the stage keeps content out of it)
     Returned rectangles are in design px: `guvenli` is where content must stay, `gorunen` is the whole window (it can be
     larger than the design; backgrounds cover it). The result is also kept in Sahne.yerlesim and sent as the 'fit' event. */
  S.fit = function (o) {
    if (!S.app) throw new Error('Sahne.fit: call Sahne.kur first');
    o = o || {};
    const w = Math.max(1, Math.round(o.width)), h = Math.max(1, Math.round(o.height));
    const ke = Object.assign({ ust: 0, alt: 0, sol: 0, sag: 0 }, o.kenar), bar = o.bar || 0;
    const aw = Math.max(1, w - ke.sol - ke.sag), ah = Math.max(1, h - ke.ust - ke.alt - bar);
    const layout = o.layout || (aw < 0.8 * ah ? 'port' : 'land');
    const [dw, dh] = kurulum.design[layout];
    const k = Math.min(aw / dw, ah / dh), x = ke.sol + (aw - dw * k) / 2, y = ke.ust + (ah - dh * k) / 2;
    S.app.renderer.resize(w, h);
    S.kok.scale.set(k); S.kok.position.set(x, y);
    const pay = o.altPay !== undefined ? (typeof o.altPay === 'number' ? o.altPay : o.altPay[layout] || 0) : kurulum.altPay[layout] || 0;
    kurulum.sonEk = { layout: o.layout, kenar: o.kenar, bar: o.bar, altPay: o.altPay };
    const r = S.yerlesim = { x, y, k, layout, width: w, height: h, design: [dw, dh],
      guvenli: { x: 0, y: 0, w: dw, h: dh - pay },
      gorunen: { x: -x / k, y: -y / k, w: w / k, h: h / k } };
    S.yay('fit', r);
    if (S.MANUAL) render();
    return r;
  };

  // ---------------- frame statistics ----------------
  S.istatistik = function () {
    const s = frames.slice().sort((a, b) => a - b), n = s.length, avg = n ? s.reduce((a, b) => a + b, 0) / n : 0;
    return { kare: n, ort: +avg.toFixed(2), fps: avg ? +(1000 / avg).toFixed(1) : 0, p95: +(s[Math.floor(n * 0.95)] || 0).toFixed(2), enKotu: +(s[n - 1] || 0).toFixed(2) };
  };

  // ---------------- no frames (hidden or occluded window) ----------------
  // saat.js keeps the clocks going with a timer when no frames arrive, but in ticks of up to 1 s: a round that is a chain
  // of N awaited steps would then need N ticks (N seconds, more with timer throttling). While no frame has arrived for
  // 600 ms this pump adds fine 50 ms ticks with a macrotask turn between them, so the chain keeps moving and the round
  // ends. Nobody is watching then, so the game clock may run ahead of real time (about 2x).
  function gizliPompa() {
    if (S.MANUAL || gizliPompa.acik) return; gizliPompa.acik = true;
    let mesgul = false;
    const kareYok = () => now() - lastFrame > 600;
    setInterval(async () => {
      if (mesgul || !kareYok()) return; mesgul = true;
      try { for (let i = 0; i < 20 && kareYok(); i++) { S.saat.tick(50); gizliPompa.sayi++; await makro(); } } finally { mesgul = false; }
    }, 500);
  }
  gizliPompa.sayi = 0;

  // ---------------- test hooks ----------------
  const saglayici = new Map();
  const T = S.test = {
    nefes: makro,
    /* kaydet('tahta', () => state): modules add their own state to durum() */
    kaydet(ad, fn) { saglayici.set(ad, fn); return () => saglayici.delete(ad); },
    durum() {
      const d = { saat: { oyun: S.saat.game, ortam: S.saat.ambient, hiz: S.saat.speed, slam: S.saat.slamming, skip: S.saat.skipping, manuel: S.MANUAL },
        yerlesim: S.yerlesim, istatistik: S.istatistik(), sfx: S.sfx.sayi, eksikDoku: doku.eksikler(), pompa: gizliPompa.sayi };
      for (const [ad, fn] of saglayici) { try { d[ad] = fn(); } catch (e) { d[ad] = { hata: String(e) }; } }
      return d;
    },
    /* ilerlet(ms, { adim, herAdim }): manual clock only. Advances in ticks of exactly `adim` ms (one tick = one frame of
       that length, so adim: 100 is a 10 fps run), renders after each and lets every await chain continue. */
    async ilerlet(ms, o) {
      o = o || {}; const adim = o.adim || 50; let gecen = 0;
      while (gecen < ms - 1e-6) { const d = Math.min(adim, ms - gecen); S.saat.tick(d); render(); gecen += d; if (o.herAdim) o.herAdim(gecen); await makro(); }
      return gecen;
    },
    /* bitene(promise, { adim, enCok, herAdim }) -> { bitti, ms, adimlar, oyunMs, hata }: steps the manual clock until the
       promise settles (or enCok ms have passed). With the live clock it only waits and measures. */
    async bitene(p, o) {
      o = o || {}; const adim = o.adim || 50, enCok = o.enCok || 60000;
      let bitti = false, hata = null; Promise.resolve(p).then(() => { bitti = true; }, e => { bitti = true; hata = String(e && e.stack || e); });
      const g0 = S.saat.game; let ms = 0, n = 0;
      if (!S.MANUAL) { const t0 = now(); while (!bitti && now() - t0 < enCok) await new Promise(r => setTimeout(r, 20)); return { bitti, ms: Math.round(now() - t0), adimlar: 0, oyunMs: S.saat.game - g0, hata }; }
      await makro();
      while (!bitti && ms < enCok) { S.saat.tick(adim); render(); ms += adim; n++; if (o.herAdim) o.herAdim(ms); await makro(); }
      return { bitti, ms, adimlar: n, oyunMs: S.saat.game - g0, hata };
    },
    /* filmCek(run, { kare, sutun, genislik, adim, bolge, kuyruk, enCok, herAdim }) -> { url, ms, kareMs, hata }
       Manual clock: runs `run()` (returns a promise), steps until it settles (+ kuyruk ms), keeps a thumbnail of every
       step and lays `kare` evenly spaced ones (first and last included) out as one contact sheet (JPEG data URL).
       bolge: { x, y, w, h } in design px (default: the whole design). */
    async filmCek(calistir, o) {
      o = o || {}; const adim = o.adim || 50, enCok = o.enCok || 30000, gen = o.genislik || 256, kareN = o.kare || 12, sutun = o.sutun || 6;
      const cv = S.app.canvas, Y = S.yerlesim, res = cv.width / Y.width;
      const b = o.bolge || { x: 0, y: 0, w: Y.design[0], h: Y.design[1] };
      const src = { x: (Y.x + b.x * Y.k) * res, y: (Y.y + b.y * Y.k) * res, w: b.w * Y.k * res, h: b.h * Y.k * res };
      const kh = Math.round(gen * b.h / b.w); let kareler = [], atla = 1, sayac = 0;
      const cek = ms => {
        if (sayac++ % atla) return;
        const c = document.createElement('canvas'); c.width = gen; c.height = kh; c.getContext('2d').drawImage(cv, src.x, src.y, src.w, src.h, 0, 0, gen, kh); kareler.push({ ms, c });
        if (kareler.length > 320) { kareler = kareler.filter((_, i) => i % 2 === 0); atla *= 2; }
      };
      render(); cek(0);
      let bitti = false, hata = null, ms = 0; Promise.resolve().then(calistir).then(() => { bitti = true; }, e => { bitti = true; hata = String(e && e.stack || e); });
      await makro();
      const adimAt = async () => { S.saat.tick(adim); render(); ms += adim; cek(ms); if (o.herAdim) o.herAdim(ms); await makro(); };
      while (!bitti && ms < enCok) await adimAt();
      const son = ms + (o.kuyruk || 0); while (ms < son) await adimAt();
      if (kareler[kareler.length - 1].ms !== ms) { sayac = 0; atla = 1; cek(ms); }
      const sec = []; for (let i = 0; i < kareN; i++) sec.push(kareler[Math.round(i * (kareler.length - 1) / Math.max(1, kareN - 1))]);
      const satir = Math.ceil(kareN / sutun), bos = 4, sheet = document.createElement('canvas');
      sheet.width = sutun * (gen + bos) + bos; sheet.height = satir * (kh + bos) + bos;
      const g = sheet.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, sheet.width, sheet.height); g.font = 'bold 13px Arial, sans-serif'; g.textBaseline = 'top';
      sec.forEach((k, i) => { const x = bos + (i % sutun) * (gen + bos), y = bos + Math.floor(i / sutun) * (kh + bos); g.drawImage(k.c, x, y);
        const et = (k.ms / 1000).toFixed(2) + ' s'; g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(x, y, g.measureText(et).width + 8, 18); g.fillStyle = '#fff'; g.fillText(et, x + 4, y + 3); });
      return { url: sheet.toDataURL('image/jpeg', 0.82), ms, kareMs: sec.map(k => k.ms), hata };
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
