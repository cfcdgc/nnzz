/* Sahne.Efekt — particles, coin fountain, soft light, camera, shock ring, trail, fly-to-counter, full-screen transitions,
   ambient life and a painted-digit counter. Needs PIXI (v8) and saat.js. With cekirdek.js it binds itself on first use
   (layer = Sahne.katman.efekt, camera = every layer under the UI, size and overscan from the 'fit' event, textures from
   Sahne.doku); without it call Sahne.Efekt.kur({ katman, kamera, genislik, yukseklik }). API: API-efekt.md.
   Rules this file keeps:
     - every effect cleans up after itself (sprites go back to the pool, one-shot views are destroyed);
     - at most 600 live particles (300 on low quality); a spawn over the cap is dropped, never queued;
     - round effects run on the GAME clock (turbo/slam/skip apply, skip ends them at once); ambient life runs on the AMBIENT clock;
     - no filters anywhere (no blur on moving layers); every light texture fades to zero alpha at its border (no hard edge);
     - transforms are always rebuilt from the rest pose (no accumulating +=);
     - no sound, no money formatting, no game rules. Optional `ses` options only call the Sahne.sfx hook.
   Coordinates are local to the layer the effect is added to (opts.katman or the layer given to Sahne.Efekt.kur). */
(function (root) {
  'use strict';
  const S = root.Sahne = root.Sahne || {};
  const PIXI = root.PIXI;
  const E = S.Efekt = {};
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  /* bleed: how far static full-screen sheets reach beyond the design area (always generous); pad: the overscan a MOVING piece
     has to cross before it is on screen (kur/boyut `tasma`; keep it close to the real visible overscan or transitions idle) */
  const st = { layer: null, cam: null, W: 1280, H: 720, bleed: 1280, pad: 200, quality: 'normal', slow: 1, slowN: 0, find: null };
  const relay = new Set();      // re-layout callbacks of persistent full-screen views
  const active = new Set();     // persistent handles (lights, ambient, tint layers) for temizle()

  /* ---------- small helpers ---------- */
  let seed = 0x2545f491;
  const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const rng = v => Array.isArray(v) ? rr(v[0], v[1]) : v;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => { const r = lerp(a >> 16 & 255, b >> 16 & 255, t), g = lerp(a >> 8 & 255, b >> 8 & 255, t), l = lerp(a & 255, b & 255, t); return (r << 16) | (g << 8) | l | 0; };
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const low = () => st.quality === 'dusuk';
  const qmul = () => low() ? 0.5 : 1;
  const cap = () => low() ? 300 : 600;
  const sfx = (name, o) => { if (name && typeof S.sfx === 'function') { try { S.sfx(name, o); } catch (e) {} } };
  /* cekirdek.js present: take its effect layer, camera layers, design size and real overscan (once, on first use) */
  function fitFrom(r) { if (!r || st.sized) return; const g = r.gorunen, d = r.design; setSize(d[0], d[1], Math.ceil(Math.max(0, -g.x, -g.y, g.x + g.w - d[0], g.y + g.h - d[1])) + 24); }
  function autoBind() {
    if (st.bound || !S.katman || !S.katman.efekt) return; st.bound = true;
    if (!st.layer) st.layer = S.katman.efekt;
    if (st.cam === null) st.cam = ['arka', 'sahne', 'tahta', 'on', 'efekt'].map(k => S.katman[k]).filter(Boolean);
    fitFrom(S.yerlesim); if (S.dinle) S.dinle('fit', fitFrom);
    if (S.test && S.test.kaydet) S.test.kaydet('efekt', () => E.durum());
  }
  function L(o) {
    autoBind();
    const l = (o && o.katman) || st.layer || (S.app && S.app.stage);
    if (!l) throw new Error('Sahne.Efekt: no layer; call Sahne.Efekt.kur({ katman }) first or pass { katman }');
    return l;
  }
  const alive = v => v && !v.destroyed;
  const drop = v => { if (!alive(v)) return; if (v.mask) v.mask = null; if (v.parent) v.parent.removeChild(v); v.destroy({ children: true }); };
  function white(tint, blend) { const s = new PIXI.Sprite(PIXI.Texture.WHITE); s.tint = tint == null ? 0xffffff : tint; if (blend) s.blendMode = blend; return s; }
  /* a rectangle that also covers the letterbox bleed around the design area */
  function cover(s) { s.position.set(-st.bleed, -st.bleed); s.width = st.W + st.bleed * 2; s.height = st.H + st.bleed * 2; return s; }

  /* soft vignette that is fully opaque on its border, plus flat sheets beyond it, so there is no visible edge in the overscan */
  function vignette(tint) {
    const c = new PIXI.Container(), s = new PIXI.Sprite(tex('vinyet')), r = [0, 1, 2, 3].map(() => white(tint));
    s.tint = tint; c.addChild(s, ...r);
    c.lay = () => { const p = st.pad, b = st.bleed, x0 = -p, y0 = -p, x1 = st.W + p, y1 = st.H + p;
      s.position.set(x0, y0); s.width = x1 - x0; s.height = y1 - y0;
      const box = (q, ax, ay, bx, by) => { q.position.set(ax, ay); q.width = bx - ax; q.height = by - ay; };
      box(r[0], -b, -b, st.W + b, y0 + 1); box(r[1], -b, y1 - 1, st.W + b, st.H + b); box(r[2], -b, y0, x0 + 1, y1); box(r[3], x1 - 1, y0, st.W + b, y1); };
    c.renk = t => { s.tint = t; for (const q of r) q.tint = t; };
    c.lay(); return c;
  }

  /* ---------- setup ---------- */
  /* kur({ katman, kamera, genislik, yukseklik, tasma (visible overscan px, default 200), dokuBul(key) -> texture, tohum }) */
  E.kur = function (o) {
    o = o || {};
    if (o.katman) st.layer = o.katman;
    if (o.kamera !== undefined) st.cam = o.kamera;
    if (o.dokuBul) st.find = o.dokuBul;
    if (o.tohum != null) seed = o.tohum | 0;
    if (o.genislik) E.boyut(o.genislik, o.yukseklik, o.tasma);
    autoBind();
    return E;
  };
  /* boyut(w, h, tasma): design size and visible overscan; after this call the 'fit' event no longer resizes the effects */
  E.boyut = function (w, h, pad) { st.sized = true; setSize(w, h, pad); };
  function setSize(w, h, pad) { st.W = w; st.H = h; st.bleed = Math.max(w, h); if (pad != null) st.pad = pad; for (const f of [...relay]) { try { f(); } catch (e) { relay.delete(f); } } }
  E.tohum = n => { seed = n | 0; };
  /* kalite('dusuk' | 'normal'); low halves particle counts, ray counts and the particle cap */
  E.kalite = function (v) { if (v !== undefined) st.quality = v === 'dusuk' || v === 'low' ? 'dusuk' : 'normal'; return st.quality; };
  /* kaliteOto(): watch real frame time on the ambient clock; a slow device (avg > 30 ms over 2 s) drops to low quality once */
  E.kaliteOto = function (o) {
    const lim = (o && o.esikMs) || 30; let sum = 0, n = 0;
    const stop = S.every(dt => { sum += dt; n++; if (sum >= 2000) { if (sum / n > lim) { E.kalite('dusuk'); stop(); } sum = 0; n = 0; } });
    return stop;
  };

  /* ---------- code-generated soft textures (placeholders until the theme atlas overrides them) ---------- */
  const texCache = {}, over = {};
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /* white texture whose alpha comes from fn(u, v, x, y); u, v run -1..1 over the canvas */
  function alphaTex(w, h, fn, rgb) {
    const c = cnv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const u = (x + 0.5) / w * 2 - 1, v = (y + 0.5) / h * 2 - 1, a = fn(u, v, x, y);
      const l = rgb ? rgb(u, v, x, y) : 255;
      d[i] = d[i + 1] = d[i + 2] = l; d[i + 3] = clamp(a, 0, 1) * 255;
    }
    g.putImageData(im, 0, 0); return PIXI.Texture.from(c);
  }
  /* periodic value noise (period = cells), used by the tileable fog and the brush edge */
  function pnoise(cells, sd) {
    const v = new Float32Array(cells * cells); let s = sd | 0;
    for (let i = 0; i < v.length; i++) { s = Math.imul(s ^ (s >>> 13), 1274126177) + 0x9e3779b9 | 0; v[i] = ((s >>> 8) & 0xffff) / 65535; }
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const m = (a, b) => v[(((b % cells) + cells) % cells) * cells + (((a % cells) + cells) % cells)];
      return lerp(lerp(m(xi, yi), m(xi + 1, yi), sx), lerp(m(xi, yi + 1), m(xi + 1, yi + 1), sx), sy);
    };
  }
  function poly(g, pts) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }
  function shard(k) {
    const shapes = [[[6, 30], [20, 4], [44, 14], [36, 42], [14, 44]], [[4, 12], [30, 4], [44, 30], [18, 44]], [[10, 6], [40, 10], [44, 24], [24, 44], [4, 34]], [[4, 22], [26, 4], [42, 40]]];
    const c = cnv(48, 48), g = c.getContext('2d'), p = shapes[k % shapes.length];
    poly(g, p); g.fillStyle = '#d9d9d9'; g.fill();
    g.save(); poly(g, p); g.clip(); g.fillStyle = '#ffffff'; poly(g, [[0, 0], [48, 0], [20, 26], [0, 30]]); g.fill();
    g.fillStyle = '#9a9a9a'; poly(g, [[48, 48], [48, 22], [26, 30], [18, 48]]); g.fill(); g.restore();
    return PIXI.Texture.from(c);
  }
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };
  /* placeholder digits: seven-segment shapes drawn by code (no font), cream fill with a dark outline */
  function glyph(ch) {
    const narrow = ch === '.' || ch === ',' || ch === ' ', w = narrow ? 28 : 60, h = 96, c = cnv(w, h), g = c.getContext('2d');
    const ink = '#17131f', fill = '#ffe7a3', hi = '#fff8dc';
    const bar = (x0, y0, x1, y1) => { g.lineCap = 'round'; g.strokeStyle = ink; g.lineWidth = 17; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    const bar2 = (x0, y0, x1, y1) => { g.lineCap = 'round'; g.strokeStyle = fill; g.lineWidth = 9; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = hi; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 1, y0 - 2); g.lineTo(x1 - 1, y1 - 2); g.stroke(); };
    const X0 = 14, X1 = 46, Y0 = 14, Y1 = 48, Y2 = 82;
    const segs = { a: [X0, Y0, X1, Y0], b: [X1, Y0, X1, Y1], c: [X1, Y1, X1, Y2], d: [X0, Y2, X1, Y2], e: [X0, Y1, X0, Y2], f: [X0, Y0, X0, Y1], g: [X0, Y1, X1, Y1] };
    let list = [];
    if (SEG[ch] !== undefined) list = SEG[ch].split('').map(k => segs[k]);
    else if (ch === '.') list = [[14, 80, 14, 83]];                  // a zero-length stroke draws nothing
    else if (ch === ',') list = [[15, 80, 11, 90]];
    else if (ch === 'x' || ch === '×') list = [[16, 44, 44, 80], [44, 44, 16, 80]];
    else if (ch === '+') list = [[14, 56, 46, 56], [30, 40, 30, 72]];
    for (const s of list) bar(s[0], s[1], s[2], s[3]);
    for (const s of list) bar2(s[0], s[1], s[2], s[3]);
    return PIXI.Texture.from(c);
  }
  const GEN = {
    yumusak: () => alphaTex(64, 64, (u, v) => { const r2 = u * u + v * v; return (Math.exp(-r2 * 4) - Math.exp(-4)) / (1 - Math.exp(-4)); }),
    kivilcim: () => alphaTex(64, 16, (u, v) => Math.pow(Math.max(0, 1 - u * u), 1.5) * Math.exp(-v * v * 5) * (1 - v * v)),
    yildiz: () => alphaTex(64, 64, (u, v) => { const r = Math.hypot(u, v); return r >= 1 ? 0 : (1 - r) * (1 - r) * Math.min(1, 0.012 / (Math.abs(u * v) + 0.004)); }),
    duman: () => { const b = [[0, 0, .62], [-.3, -.18, .42], [.28, -.22, .4], [.22, .26, .44], [-.26, .24, .4], [0, -.36, .3]];
      return alphaTex(128, 128, (u, v) => { let a = 0; for (const k of b) { const d = Math.hypot(u - k[0], v - k[1]) / k[2]; if (d < 1) a += (1 - d * d) * (1 - d * d) * 0.55; } const r = Math.hypot(u, v); return Math.min(0.9, a) * smooth(1, 0.55, r); }); },
    halka: () => alphaTex(128, 128, (u, v) => { const r = Math.hypot(u, v), d = (r - 0.8) / 0.07; return r >= 1 ? 0 : Math.exp(-d * d) * smooth(1, 0.93, r); }),
    halkaGenis: () => alphaTex(128, 128, (u, v) => { const r = Math.hypot(u, v), d = r < 0.8 ? (r - 0.8) / 0.3 : (r - 0.8) / 0.07; return r >= 1 ? 0 : Math.exp(-d * d) * smooth(1, 0.93, r) * 0.8; }),
    /* one soft ray: origin at the bottom centre, fades along its length and across its width; zero alpha on every border */
    isin: () => alphaTex(128, 512, (u, v, x, y) => { const d = (511.5 - y) / 512, w = 5 + d * 44, dx = (x + 0.5 - 64) / w; return Math.pow(1 - d, 1.6) * smooth(0, 0.06, d) * Math.exp(-dx * dx * 2.6) * smooth(1, 0.8, Math.abs(u)); }),
    /* soft glowing frame for nine-slice: the glow line sits 24 px inside the texture border */
    cerceve: () => alphaTex(96, 96, (u, v, x, y) => { const px = Math.abs(x + 0.5 - 48) - 12, py = Math.abs(y + 0.5 - 48) - 12, rad = 12;
      const sd = Math.hypot(Math.max(px, 0), Math.max(py, 0)) + Math.min(Math.max(px, py), 0) - rad, e = Math.max(Math.abs(u), Math.abs(v));
      return (Math.exp(-(sd / 6) * (sd / 6)) + (sd < 0 ? 0.16 * Math.exp(sd / 9) : 0)) * smooth(1, 0.82, e); }),
    bant: () => alphaTex(64, 8, u => { const a = (Math.cos(Math.PI * u) + 1) / 2; return a * a; }),
    iz: () => alphaTex(128, 32, (u, v) => { const t = (u + 1) / 2, a = (Math.cos(Math.PI * v) + 1) / 2; return Math.pow(1 - t, 1.3) * smooth(0.004, 0.06, t) * a * a; }),
    /* opaque sheet with a soft round hole (the iris opening) */
    iris: () => alphaTex(512, 512, (u, v) => smooth(0.385, 0.455, Math.hypot(u, v))),
    vinyet: () => alphaTex(256, 256, (u, v) => smooth(0.42, 1, Math.pow(Math.pow(Math.abs(u), 4) + Math.pow(Math.abs(v), 4), 0.25) * 1.02)),
    golge: () => alphaTex(64, 8, u => { const t = (u + 1) / 2; return (1 - t) * (1 - t) * 0.7; }),
    /* fog: tiles horizontally, fades to nothing at the top and bottom (so a fog strip has no hard edge) */
    sis: () => { const n1 = pnoise(4, 11), n2 = pnoise(8, 23), n3 = pnoise(16, 37);
      return alphaTex(512, 256, (u, v, x, y) => { const fx = x / 512, fy = y / 512; const n = n1(fx * 4, fy * 4) * 0.55 + n2(fx * 8, fy * 8) * 0.3 + n3(fx * 16, fy * 16) * 0.15;
        const e = 1 - v * v; return smooth(0.3, 0.8, n) * e * e * 0.9; }); },
    /* brush edge of the wipe: opaque on the left, ragged dry-brush boundary, transparent on the right; tiles vertically */
    silmeKenar: () => { const H = 512, n1 = pnoise(64, 5), n2 = pnoise(128, 9), edge = new Float32Array(H), streak = new Float32Array(H);
      for (let y = 0; y < H; y++) { const t = y / H * TAU;
        edge[y] = 90 + 30 * Math.sin(t * 2 + 1) + 16 * Math.sin(t * 5 + 2.1) + 8 * Math.sin(t * 11 + 0.7) + (n1(y / 8, 0) - 0.5) * 20;
        const s = n2(y / 4, 3); streak[y] = s > 0.62 ? (s - 0.62) / 0.38 * 80 : 0; }
      return alphaTex(256, H, (u, v, x, y) => { const e = edge[y], body = clamp((e - x) / 5 + 0.5, 0, 1); const sl = streak[y];
        const st2 = sl > 0 && x < e + sl ? 0.6 * (1 - Math.max(0, x - e) / sl) : 0; return Math.max(body, st2) * smooth(255, 236, x); }); },
    /* curtain cloth: vertical folds as luminance, tinted by the caller */
    perde: () => alphaTex(256, 256, () => 1, (u, v, x) => { const f = Math.sin(x / 256 * TAU * 5) * 0.5 + 0.5, f2 = Math.sin(x / 256 * TAU * 11 + 1) * 0.5 + 0.5; return 255 * clamp(0.42 + 0.45 * f + 0.13 * f2 - 0.12 * Math.max(0, v), 0, 1); }),
    para: () => { const c = cnv(96, 96), g = c.getContext('2d'); let gr = g.createRadialGradient(38, 34, 6, 48, 48, 46);
      gr.addColorStop(0, '#fff3b0'); gr.addColorStop(0.55, '#f5bd2e'); gr.addColorStop(1, '#a8650c');
      g.fillStyle = gr; g.beginPath(); g.arc(48, 48, 44, 0, TAU); g.fill(); g.lineWidth = 5; g.strokeStyle = '#6b3d07'; g.stroke();
      g.lineWidth = 3; g.strokeStyle = '#c98a14'; g.beginPath(); g.arc(48, 48, 33, 0, TAU); g.stroke();
      g.fillStyle = '#b87611'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, r = i % 2 ? 9 : 22; g.lineTo(48 + Math.cos(a) * r, 50 + Math.sin(a) * r); } g.closePath(); g.fill();
      g.fillStyle = '#ffe58a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, r = i % 2 ? 9 : 22; g.lineTo(48 + Math.cos(a) * r, 47 + Math.sin(a) * r); } g.closePath(); g.fill();
      return PIXI.Texture.from(c); },
    paraKenar: () => { const c = cnv(24, 96), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 24, 0);
      gr.addColorStop(0, '#8a5209'); gr.addColorStop(0.45, '#ffd75a'); gr.addColorStop(1, '#7a4707');
      g.fillStyle = gr; g.beginPath(); g.ellipse(12, 48, 9, 45, 0, 0, TAU); g.fill(); g.lineWidth = 3; g.strokeStyle = '#5c3306'; g.stroke();
      g.strokeStyle = 'rgba(92,51,6,.55)'; g.lineWidth = 2; for (let y = 14; y < 84; y += 7) { g.beginPath(); g.moveTo(6, y); g.lineTo(18, y); g.stroke(); } return PIXI.Texture.from(c); },
    kirik0: () => shard(0), kirik1: () => shard(1), kirik2: () => shard(2), kirik3: () => shard(3),
    /* small dark flyer silhouette for the "life" timer demo (a real game passes its own painted frames) */
    yarasa: () => { const c = cnv(96, 48), g = c.getContext('2d'); g.fillStyle = '#16121d';
      poly(g, [[48, 16], [58, 8], [74, 6], [94, 20], [80, 20], [72, 30], [62, 24], [52, 36], [48, 30], [44, 36], [34, 24], [24, 30], [16, 20], [2, 20], [22, 6], [38, 8]]); g.fill(); return PIXI.Texture.from(c); },
  };
  function tex(name) { if (over[name]) return over[name]; if (!texCache[name]) { if (!GEN[name]) return tex('yumusak'); texCache[name] = GEN[name](); } return texCache[name]; }
  /* texture | generated name | atlas key | null -> PIXI.Texture (missing art becomes a soft placeholder, never a crash) */
  function resolve(t, fb) {
    if (!t) return tex(fb || 'yumusak');
    if (typeof t !== 'string') return t;
    if (over[t]) return over[t];
    if (GEN[t]) return tex(t);
    let r = null;
    try { r = st.find ? st.find(t) : null; if (!r && S.doku && S.doku.var && S.doku.var(t)) r = S.doku.al(t); if (!r && PIXI.Assets && PIXI.Assets.cache.has(t)) r = PIXI.Assets.cache.get(t); } catch (e) {}
    return r || tex(fb || 'yumusak');
  }
  E.doku = name => tex(name);
  E.dokuAdlari = () => Object.keys(GEN);
  /* dokuKoy('para', paintedCoinTexture): the theme atlas replaces a generated texture everywhere */
  E.dokuKoy = function (name, t) { if (t) over[name] = t; else delete over[name]; return E; };

  /* ---------- particles ---------- */
  const PRE = {
    kivilcim: { doku: 'kivilcim', adet: 24, omur: [0.35, 0.8], hiz: [220, 620], yon: -90, yayilim: 360, yercekimi: 700, surtunme: 1.6, olcek: [0.45, 1], olcekSon: 0.25, alfa: 1, gir: 0, cik: 0.45, renk: [0xfff3c4, 0xff8a2a], harman: 'add', hizala: 0.0022 },
    koz: { doku: 'yumusak', adet: 14, omur: [1.6, 3.2], hiz: [20, 70], yon: -90, yayilim: 50, yercekimi: -34, surtunme: 0.4, salinim: [14, 0.9], olcek: [0.12, 0.3], olcekSon: 0.5, alfa: 0.95, gir: 0.12, cik: 0.55, titre: 9, renk: [0xffd27a, 0xff4d1a], harman: 'add' },
    toz: { doku: 'duman', adet: 10, omur: [0.5, 1.1], hiz: [30, 150], yon: -90, yayilim: 170, yercekimi: -12, surtunme: 3, olcek: [0.22, 0.42], olcekSon: 1.8, alfa: 0.5, gir: 0.08, cik: 0.2, renk: [0xd8c7a8, 0xb9a887], donus: [-1.2, 1.2], aci: [0, 6.28] },
    duman: { doku: 'duman', adet: 8, omur: [1.4, 2.6], hiz: [15, 55], yon: -90, yayilim: 40, yercekimi: -20, surtunme: 0.6, olcek: [0.45, 0.8], olcekSon: 2.3, alfa: 0.38, gir: 0.18, cik: 0.4, renk: [0x6a6f7c, 0x2c2f38], donus: [-0.5, 0.5], aci: [0, 6.28] },
    para: { doku: 'para', kenar: 'paraKenar', adet: 16, omur: [1.5, 2.3], hiz: [420, 820], yon: -90, yayilim: 50, yercekimi: 1500, surtunme: 0.1, olcek: [0.42, 0.64], alfa: 1, gir: 0, cik: 0.88, cevir: [5, 11], donus: [-2.5, 2.5], aci: [0, 6.28], sinir: true },
    kirik: { doku: ['kirik0', 'kirik1', 'kirik2', 'kirik3'], adet: 12, omur: [0.6, 1.1], hiz: [160, 520], yon: -90, yayilim: 360, yercekimi: 1400, surtunme: 0.5, olcek: [0.3, 0.8], olcekSon: 0.7, alfa: 1, gir: 0, cik: 0.7, donus: [-10, 10], aci: [0, 6.28], renk: [0xffffff, 0xcfcfcf] },
    /* theme pieces (pass doku: painted leaf, feather, bone, chip...): flutter down instead of generic confetti */
    tema: { doku: 'kirik1', adet: 14, omur: [1.8, 3], hiz: [60, 260], yon: -90, yayilim: 120, yercekimi: 420, surtunme: 1.4, salinim: [26, 0.7], olcek: [0.5, 0.9], alfa: 1, gir: 0.05, cik: 0.8, cevir: [2, 5], donus: [-2, 2], aci: [0, 6.28], sinir: true },
    isilti: { doku: 'yildiz', adet: 8, omur: [0.35, 0.7], hiz: [0, 40], yon: -90, yayilim: 360, yercekimi: 0, surtunme: 1, olcek: [0.3, 0.8], olcekSon: 0.1, alfa: 1, gir: 0.25, cik: 0.4, renk: [0xffffff, 0xfff1b8], harman: 'add', donus: [-1, 1], alan: [60, 60] },
  };
  /* onAyar('kurukafaKozu', { taban: 'koz', renk: [...] }) registers a game preset; onAyar('koz') reads one */
  E.onAyar = function (name, def) { if (def) PRE[name] = Object.assign({}, PRE[def.taban] || {}, def); return PRE[name]; };
  const pool = [], gList = [], aList = [];
  let liveN = 0, peak = 0, made = 0, jobsOn = false;
  function ensureJobs() {
    if (jobsOn) return; jobsOn = true;
    S.every(dt => { sim(gList, dt / 1000 * st.slow); if (liveN > peak) peak = liveN; }, { ambient: false });
    S.every(dt => { sim(aList, dt / 1000); if (liveN > peak) peak = liveN; });
  }
  function sim(list, dt) {
    if (!(dt > 0)) return;
    for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; if (stepP(p, dt)) { list[i] = list[list.length - 1]; list.pop(); freeP(p); } }
  }
  function freeP(p) {
    const s = p.s; liveN--;
    if (alive(s)) {
      if (s.parent) s.parent.removeChild(s);
      if (p.own) { s.texture = PIXI.Texture.EMPTY; p.own.destroy(false); p.own = null; }
      if (pool.length < 600) pool.push(p); else s.destroy();
    }
    const g = p.g; p.g = null;
    if (g && --g.n === 0 && g.closed) g.res();
  }
  function stepP(p, dt) {
    const s = p.s; if (s.destroyed) return true;
    p.age += dt; const k = p.age / p.life; if (k >= 1) return true;
    if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; }
    p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.floor != null && p.y > p.floor && p.vy > 0) { p.y = p.floor; p.vy *= -p.bounce; p.vx *= 0.7; p.vr *= 0.6; }
    if (p.fall != null && p.y > p.fall && p.vy > 0) return true;
    const sw = p.swA ? p.swA * Math.sin(p.ph + p.age * p.swF * TAU) : 0;
    s.position.set(p.x + sw, p.y);
    let a = p.a; if (p.gir > 0 && k < p.gir) a *= k / p.gir; if (k > p.cik) a *= (1 - k) / (1 - p.cik);
    if (p.fl) a *= 0.72 + 0.28 * Math.sin(p.ph + p.age * p.fl);
    s.alpha = a;
    const sc = p.s0 + (p.s1 - p.s0) * k;
    if (p.align) { const sp = Math.hypot(p.vx, p.vy); s.rotation = Math.atan2(p.vy, p.vx); s.scale.set(sc * (1 + sp * p.align), sc); }
    else {
      p.rot += p.vr * dt; s.rotation = p.rot + (p.swA ? Math.cos(p.ph + p.age * p.swF * TAU) * 0.25 : 0);
      if (p.flip) {                                           // coin flip: face <-> edge swap as it turns
        const c = Math.cos(p.ph + p.age * p.flip), thin = Math.abs(c) < 0.24;
        if (p.edge) { const want = thin ? p.edge : p.face; if (s.texture !== want) s.texture = want; s.scale.set(thin ? sc : sc * c, sc); }
        else s.scale.set(sc * (Math.abs(c) < 0.12 ? 0.12 : c), sc);
      } else s.scale.set(sc);
    }
    if (p.t1 >= 0) s.tint = mix(p.t0, p.t1, k);
    return false;
  }
  function conf(name, o) {
    const c = Object.assign({}, typeof name === 'string' ? (PRE[name] || PRE.kivilcim) : name, o);
    const d = Array.isArray(c.doku) ? c.doku : [c.doku];
    c._tex = d.map(t => resolve(t)); c._edge = c.kenar ? resolve(c.kenar) : null; c._layer = L(c);
    return c;
  }
  function spawn(c, x, y, grp, amb, piece) {
    if (liveN >= cap()) return null;
    let p = pool.pop();
    if (p && p.s.destroyed) p = null;
    if (!p) { p = { s: new PIXI.Sprite() }; p.s.anchor.set(0.5); made++; }
    const s = p.s, ang = ((c.yon == null ? -90 : c.yon) + (rnd() - 0.5) * (c.yayilim == null ? 360 : c.yayilim)) * RAD, sp = rng(c.hiz || 0) * (c.guc || 1);
    p.x = x + (c.alan ? (rnd() - 0.5) * c.alan[0] : 0); p.y = y + (c.alan ? (rnd() - 0.5) * c.alan[1] : 0);
    p.vx = Math.cos(ang) * sp; p.vy = Math.sin(ang) * sp;
    p.grav = c.yercekimi || 0; p.drag = c.surtunme || 0; p.age = 0; p.life = Math.max(0.05, rng(c.omur || 1));
    p.s0 = rng(c.olcek || 1) * (c.boy || 1); p.s1 = p.s0 * (c.olcekSon == null ? 1 : c.olcekSon);
    p.a = c.alfa == null ? 1 : c.alfa; p.gir = c.gir || 0; p.cik = c.cik == null ? 0.7 : Math.min(0.999, c.cik);
    p.fl = c.titre || 0; p.ph = rnd() * TAU;
    p.swA = c.salinim ? c.salinim[0] * (0.6 + 0.8 * rnd()) : 0; p.swF = c.salinim ? c.salinim[1] * (0.7 + 0.6 * rnd()) : 0;
    p.align = c.hizala || 0; p.rot = rng(c.aci || 0); p.vr = rng(c.donus || 0);
    p.flip = c.cevir ? rng(c.cevir) : 0;
    p.floor = c.zemin == null ? null : c.zemin; p.bounce = c.sekme == null ? 0.35 : c.sekme;
    p.fall = c.sinir ? (c.dusY != null ? c.dusY : st.H + st.pad + 60) : null;
    p.face = piece || c._tex[c._tex.length > 1 ? Math.floor(rnd() * c._tex.length) : 0]; p.edge = piece ? null : c._edge; p.own = piece || null;
    const col = c.renk == null ? 0xffffff : Array.isArray(c.renk) ? mix(c.renk[0], c.renk[1], rnd()) : c.renk;
    p.t0 = col; p.t1 = c.renkSon == null ? -1 : c.renkSon;
    s.texture = p.face; s.tint = col; s.blendMode = c.harman || 'normal'; s.alpha = p.gir > 0 ? 0 : p.a; s.rotation = p.rot; s.scale.set(p.s0); s.position.set(p.x, p.y);
    p.g = grp; if (grp) grp.n++;
    c._layer.addChild(s); (amb ? aList : gList).push(p); liveN++; if (liveN > peak) peak = liveN;
    return p;
  }
  function group() { const g = { n: 0, closed: false, res: null }; g.done = new Promise(r => { g.res = r; }); g.close = () => { g.closed = true; if (g.n === 0) g.res(); return g.done; }; return g; }
  /* patlat(preset, x, y, opts) -> Promise (resolves when every particle of this burst is gone).
     opts override any preset field: adet, omur, hiz, yon, yayilim, yercekimi, olcek, renk, doku, harman, alan, guc, boy, katman, ambient.
     'kirik' also takes parcaDoku (the symbol's own texture is cut into parca x parca flying pieces). */
  E.patlat = function (name, x, y, o) {
    ensureJobs(); o = o || {};
    const c = conf(name, o), g = group(), amb = !!o.ambient;
    if (c.parcaDoku) {
      const t = resolve(c.parcaDoku), n = c.parca || 3, f = t.frame, cw = f.width / n, ch = f.height / n, W = c.parcaBoyut ? c.parcaBoyut[0] : f.width, Hh = c.parcaBoyut ? c.parcaBoyut[1] : f.height, k = W / f.width;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        if (liveN >= cap()) break;
        const sub = new PIXI.Texture({ source: t.source, frame: new PIXI.Rectangle(f.x + i * cw, f.y + j * ch, cw, ch) });
        const dx = (i + 0.5) / n - 0.5, dy = (j + 0.5) / n - 0.5, a = Math.atan2(dy, dx || 0.001) / RAD;
        const pc = Object.assign({}, c, { yon: a, yayilim: 50, alan: null, olcek: k, olcekSon: 0.55, renk: 0xffffff, hiz: [140, 380] });
        const p = spawn(pc, x + dx * W, y + dy * Hh, g, amb, sub); if (!p) sub.destroy(false);
      }
    }
    const n = Math.max(1, Math.round((c.adet || 1) * qmul()));
    for (let i = 0; i < n; i++) spawn(c, x, y, g, amb, null);
    return g.close();
  };
  /* yayici(preset, { x, y, oran (particles/s), ambient (default true), ...preset overrides }) -> continuous emitter
     { x, y, oran, baslat(), durdur(), yokEt() -> Promise }. Move it by writing x / y. */
  E.yayici = function (name, o) {
    ensureJobs(); o = o || {};
    const c = conf(name, o), g = group(), amb = o.ambient !== false;
    const em = { x: o.x || 0, y: o.y || 0, oran: o.oran == null ? 10 : o.oran, etkin: false };
    let acc = 0, stop = null;
    const job = dt => { if (!alive(c._layer)) { em.durdur(); return; } acc = Math.min(40, acc + em.oran * qmul() * dt / 1000 * (amb ? 1 : st.slow)); while (acc >= 1) { acc -= 1; spawn(c, em.x, em.y, g, amb, null); } };
    em.baslat = () => { if (!stop && !g.closed) { stop = S.every(job, { ambient: amb }); em.etkin = true; } return em; };
    em.durdur = () => { if (stop) { stop(); stop = null; } em.etkin = false; return em; };
    em.yokEt = () => { em.durdur(); active.delete(em); return g.close(); };
    em.kill = em.yokEt; active.add(em);
    return o.bekle ? em : em.baslat();
  };
  /* finite emission with a rate envelope; Promise resolves when emission is over and all its particles are gone */
  function timed(c, x, y, sec, rate, amb, extra) {
    ensureJobs();
    const g = group(); let t = 0, acc = 0, n = 0, stop = null;
    const end = () => { if (stop) { stop(); stop = null; g.close(); } };
    stop = S.every(dt => {
      if (!alive(c._layer)) return end();
      const d = dt / 1000 * (amb ? 1 : st.slow); t += d; if (t >= sec) return end();
      acc = Math.min(40, acc + rate(t / sec) * qmul() * d);
      while (acc >= 1) { acc -= 1; const p = spawn(c, x, y, g, amb, null); if (p && extra && ++n % extra.her === 0) spawn(extra.c, p.x, p.y, g, amb, null); }
    }, { ambient: amb });
    const pr = g.done; pr.durdur = end; return pr;
  }
  /* win multiplier -> 0.08..1 density (x1 -> 0.08, x10 -> 0.33, x100 -> 0.67, x1000+ -> 1) */
  E.yogunluk = carpan => clamp(Math.log10(Math.max(1, carpan || 1)) / 3, 0.08, 1);
  /* paraCesmesi(x, y, { yogunluk 0..1 | kazanc (multiplier), sure, doku, kenar, katman }) -> Promise (+ .durdur()) */
  E.paraCesmesi = function (x, y, o) {
    o = o || {};
    const d = o.yogunluk != null ? clamp(o.yogunluk, 0.02, 1.5) : o.kazanc != null ? E.yogunluk(o.kazanc) : 0.5, sec = o.sure || 1.1 + 1.7 * d;
    const c = conf('para', Object.assign({ hiz: [520 * (0.8 + 0.4 * d), 900 * (0.8 + 0.4 * d)], yayilim: 28 + 18 * d, alan: [18, 0] }, o));
    const glint = conf('isilti', { adet: 1, alan: [30, 30], katman: o.katman });
    return timed(c, x, y, sec, k => (14 + 46 * d) * Math.min(1, k / 0.1) * Math.min(1, (1 - k) / 0.25), false, { c: glint, her: 6 });
  };
  /* kazancYagmuru(carpan, { sure, doku (theme piece instead of coins), kenar, katman }) -> Promise (+ .durdur()); density follows the win */
  E.kazancYagmuru = function (carpan, o) {
    o = o || {};
    const d = o.yogunluk != null ? clamp(o.yogunluk, 0.02, 1.5) : E.yogunluk(carpan), sec = o.sure || 1.2 + 2.3 * d;
    const c = conf(o.doku && !o.kenar ? 'tema' : 'para', Object.assign({ yon: 90, yayilim: 26, hiz: [120, 380], yercekimi: 900, alan: [st.W * 1.05, 0], omur: [3.2, 4.2], sinir: true, cik: 0.97 }, o));
    return timed(c, st.W / 2, -60, sec, k => (5 + 55 * d) * Math.min(1, k / 0.12) * Math.min(1, (1 - k) / 0.15), false, null);
  };

  /* ---------- persistent handle: fade in, optional per-tick motion on the ambient clock, fade out, self-destroy ---------- */
  function handle(view, layer, o, tick, inSec, outSec) {
    const peakA = o.alfa == null ? 1 : o.alfa; let stop = null, closing = null, res;
    const h = { view, bitti: new Promise(r => { res = r; }) };
    view.alpha = 0; if (o.altta) layer.addChildAt(view, 0); else layer.addChild(view);
    const t0 = S.saat.ambient;
    if (tick) { stop = S.every((dt, now) => { if (!alive(view)) { end(); return; } tick((now - t0) / 1000, dt / 1000); }); tick(0, 0); }
    let ended = false;
    function end() { if (ended) return; ended = true; if (stop) { stop(); stop = null; } active.delete(h); if (h.son) { try { h.son(); } catch (e) {} } drop(view); res(); }
    S.tween(inSec == null ? 0.25 : inSec, k => { if (alive(view) && !closing) view.alpha = peakA * k; }, S.ease.quadOut);
    h.kapat = sec => { if (!closing) { const a0 = alive(view) ? view.alpha : 0; closing = S.tween(sec == null ? (outSec == null ? 0.35 : outSec) : sec, k => { if (alive(view)) view.alpha = a0 * (1 - k); }, S.ease.quadIn).then(end); } return closing; };
    h.yokEt = end; h.kill = end; active.add(h);
    if (o.sure) S.wait(o.sure).then(() => h.kapat());
    return h;
  }

  /* ---------- light ---------- */
  /* isinlar(x, y, { adet, yaricap, renk, donus (rad/s), harman 'add'|'screen', sure, alfa, katman }) -> handle { view, kapat(sn), bitti }
     soft rays that fade out from the centre, two sets turning against each other; no hard edge, no filter */
  E.isinlar = function (x, y, o) {
    o = o || {};
    const v = new PIXI.Container(), A = new PIXI.Container(), B = new PIXI.Container(), R = o.yaricap || 420, col = o.renk == null ? 0xffe9b0 : o.renk, t = resolve(o.doku, 'isin');
    const n = Math.max(4, Math.round((o.adet || 14) * qmul())), rays = [], spin = o.donus == null ? 0.1 : o.donus, blend = o.harman || 'add';
    v.position.set(x, y); v.addChild(A, B);
    for (let i = 0; i < n; i++) {
      const s = new PIXI.Sprite(t); s.anchor.set(0.5, 1); s.blendMode = blend; s.tint = col;
      const len = R * (0.6 + 0.4 * rnd()); s.scale.set(len / t.height * (0.7 + 0.9 * rnd()), len / t.height); s.rotation = i / n * TAU + (rnd() - 0.5) * 0.4;
      (i % 2 ? A : B).addChild(s); rays.push({ s, a: 0.3 + 0.4 * rnd(), f: 0.5 + 0.9 * rnd(), p: rnd() * TAU });
    }
    const core = new PIXI.Sprite(tex('yumusak')); core.anchor.set(0.5); core.blendMode = blend; core.tint = col; core.scale.set(R * 0.9 / 32); core.alpha = 0.55; v.addChild(core);
    return handle(v, L(o), o, time => { A.rotation = spin * time; B.rotation = -spin * 0.6 * time; for (const r of rays) r.s.alpha = r.a * (0.7 + 0.3 * Math.sin(time * r.f + r.p)); core.alpha = 0.5 + 0.08 * Math.sin(time * 1.7); }, 0.3, 0.4);
  };
  /* hale(x, y, { yaricap, renk, nabiz (Hz), harman, sure, alfa }) -> handle: a breathing soft halo */
  E.hale = function (x, y, o) {
    o = o || {};
    const v = new PIXI.Container(), R = o.yaricap || 160, col = o.renk == null ? 0xffd27a : o.renk, hz = o.nabiz == null ? 0.8 : o.nabiz, blend = o.harman || 'add';
    const g = new PIXI.Sprite(tex('yumusak')), ring = new PIXI.Sprite(tex('halkaGenis'));
    for (const s of [g, ring]) { s.anchor.set(0.5); s.blendMode = blend; s.tint = col; v.addChild(s); }
    v.position.set(x, y);
    return handle(v, L(o), o, time => { const w = Math.sin(time * hz * TAU) * 0.5 + 0.5; g.scale.set(R / 32 * (0.94 + 0.1 * w)); g.alpha = 0.55 + 0.35 * w; ring.scale.set(R * 0.78 / 51 * (0.9 + 0.16 * w)); ring.alpha = 0.25 + 0.4 * w; }, 0.25, 0.35);
  };
  /* hucreVurgu({ x, y, w, h }, { renk, nabiz, sure, alfa }) -> handle: soft glowing frame + inner glow on a cell rectangle */
  E.hucreVurgu = function (r, o) {
    o = o || {};
    const v = new PIXI.Container(), col = o.renk == null ? 0xffe08a : o.renk, hz = o.nabiz == null ? 1.4 : o.nabiz, pad = 24;
    const fr = new PIXI.NineSliceSprite({ texture: tex('cerceve'), leftWidth: 40, topHeight: 40, rightWidth: 40, bottomHeight: 40 });
    fr.width = r.w + pad * 2; fr.height = r.h + pad * 2; fr.position.set(-r.w / 2 - pad, -r.h / 2 - pad); fr.tint = col; fr.blendMode = 'add';
    const glow = new PIXI.Sprite(tex('yumusak')); glow.anchor.set(0.5); glow.width = r.w * 1.5; glow.height = r.h * 1.5; glow.tint = col; glow.blendMode = 'add';
    v.addChild(glow, fr); v.position.set(r.x + r.w / 2, r.y + r.h / 2);
    return handle(v, L(o), o, time => { const w = Math.sin(time * hz * TAU) * 0.5 + 0.5; fr.alpha = 0.6 + 0.4 * w; glow.alpha = 0.1 + 0.2 * w; v.scale.set(1 + 0.025 * w); }, 0.15, 0.25);
  };
  /* tarama({ x, y, w, h }, { renk, sure, aci (deg), kose, alfa, maske }) -> Promise: one soft light band sweeps across the rectangle */
  E.tarama = function (r, o) {
    o = o || {};
    const layer = L(o), v = new PIXI.Container(), band = new PIXI.Sprite(tex('bant')), bw = Math.max(r.w, r.h) * (o.genislik || 0.4), ang = (o.aci == null ? 20 : o.aci) * RAD;
    let m = o.maske || null;
    if (!m) { m = new PIXI.Graphics().roundRect(0, 0, r.w, r.h, o.kose == null ? 10 : o.kose).fill(0xffffff); v.addChild(m); }
    band.anchor.set(0.5); band.width = bw; band.height = Math.hypot(r.w, r.h) * 1.6; band.rotation = ang; band.blendMode = 'add'; band.tint = o.renk == null ? 0xffffff : o.renk; band.alpha = o.alfa == null ? 0.75 : o.alfa;
    v.addChild(band); v.mask = m; v.position.set(r.x, r.y); layer.addChild(v);
    const x0 = -bw - r.h * Math.abs(Math.tan(ang)) * 0.5, x1 = r.w + bw + r.h * Math.abs(Math.tan(ang)) * 0.5;
    return S.tween(o.sure || 0.55, k => { if (alive(v)) band.position.set(lerp(x0, x1, k), r.h / 2); }, S.ease.sine).then(() => drop(v));
  };

  /* ---------- camera (visual only; never touches Sahne.saat) ---------- */
  const cams = new Map();
  /* a contribution c = { ox, oy (design px), z (zoom factor), dx, dy (design point the zoom holds still) }; a target's
     transform is always rebuilt from its rest transform (captured when its first contribution arrives) */
  function camAdd(t, c) { let m = cams.get(t); if (!m) { m = { bx: t.x, by: t.y, sx: t.scale.x, sy: t.scale.y, list: [] }; cams.set(t, m); } m.list.push(c); }
  function camApply(t) {
    const m = cams.get(t); if (!m || t.destroyed) return;
    let ox = 0, oy = 0, z = 1, px = m.bx, py = m.by;
    for (const c of m.list) { ox += (c.ox || 0) * m.sx; oy += (c.oy || 0) * m.sy; if (c.z) { z *= c.z; px = m.bx + c.dx * m.sx; py = m.by + c.dy * m.sy; } }
    t.scale.set(m.sx * z, m.sy * z); t.position.set(px + (m.bx - px) * z + ox, py + (m.by - py) * z + oy);
  }
  function camDel(t, c) { const m = cams.get(t); if (!m) return; const i = m.list.indexOf(c); if (i >= 0) m.list.splice(i, 1); camApply(t); if (!m.list.length) cams.delete(t); }
  /* camera = one container or a list of layers (kur({ kamera }) or opts.hedef) */
  function cam(o, c) {
    autoBind(); const t = (o && o.hedef) || st.cam, ts = (Array.isArray(t) ? t : t ? [t] : []).filter(alive);
    if (c.z) { c.dx = o && o.x != null ? o.x : st.W / 2; c.dy = o && o.y != null ? o.y : st.H / 2; }
    for (const q of ts) camAdd(q, c);
    return { uygula: () => { for (const q of ts) camApply(q); }, birak: () => { for (const q of ts) camDel(q, c); } };
  }
  /* sarsinti(guc px, sure, { frekans, hedef, eksen 'x'|'y' }) -> Promise: damped shake of the camera, back to rest exactly */
  E.sarsinti = function (guc, sec, o) {
    o = o || {}; guc = guc == null ? 10 : guc; sec = sec || 0.4;
    const c = { ox: 0, oy: 0 }, k0 = cam(o, c), f = (o.frekans || 34) * TAU, p1 = rnd() * TAU, p2 = rnd() * TAU;
    return S.tween(sec, (e, k) => { const a = guc * (1 - k) * (1 - k), tt = k * sec;
      c.ox = o.eksen === 'y' ? 0 : a * Math.sin(tt * f + p1); c.oy = o.eksen === 'x' ? 0 : a * Math.cos(tt * f * 0.83 + p2); k0.uygula(); }, S.ease.lin).then(k0.birak);
  };
  /* vurusZoom(guc 0.05, sure 0.32, { x, y (design point to zoom on), hedef }) -> Promise: quick zoom in, small undershoot, settle */
  E.vurusZoom = function (guc, sec, o) {
    o = o || {}; guc = guc == null ? 0.05 : guc; sec = sec || 0.32;
    const c = { z: 1 }, k0 = cam(o, c);
    return S.tween(sec, (e, k) => { const a = 0.16, env = k < a ? S.ease.out(k / a) : Math.pow(1 - (k - a) / (1 - a), 2) * Math.cos((k - a) / (1 - a) * Math.PI * 1.5); c.z = 1 + guc * env; k0.uygula(); }, S.ease.lin).then(k0.birak);
  };
  /* yavasCekim(sure, { oran 0.3, zoom 0.035, karart 0.4, x, y }) -> Promise: slow-motion FEEL only: this module's game-clock
     particles slow down, the camera eases in a little and a soft vignette closes. The game clock itself is not changed. */
  E.yavasCekim = function (sec, o) {
    o = o || {}; sec = sec || 1.2;
    const rate = o.oran == null ? 0.3 : o.oran, zoom = o.zoom == null ? 0.035 : o.zoom, layer = L(o);
    const vg = vignette(o.renk == null ? 0x05060a : o.renk); vg.alpha = 0; layer.addChild(vg);
    const c = { z: 1 }, k0 = cam(o, c);
    st.slowN++;
    const set = k => { st.slow = lerp(1, rate, k); if (alive(vg)) vg.alpha = (o.karart == null ? 0.4 : o.karart) * k; c.z = 1 + zoom * k; k0.uygula(); };
    const tin = Math.min(0.2, sec * 0.25), tout = Math.min(0.35, sec * 0.35);
    return S.tween(tin, k => set(k), S.ease.quadOut).then(() => S.wait(Math.max(0, sec - tin - tout)))
      .then(() => S.tween(tout, k => set(1 - k), S.ease.sine)).then(() => { if (--st.slowN <= 0) { st.slowN = 0; st.slow = 1; } k0.birak(); drop(vg); });
  };

  /* ---------- shock ring, trail, fly-to-counter ---------- */
  /* sokHalkasi(x, y, { yaricap, renk, sure, harman, katman }) -> Promise: a thin fast ring and a wide soft one behind it */
  E.sokHalkasi = function (x, y, o) {
    o = o || {};
    const layer = L(o), R = o.yaricap || 220, sec = o.sure || 0.5, col = o.renk == null ? 0xffffff : o.renk, v = new PIXI.Container();
    const a = new PIXI.Sprite(tex('halka')), b = new PIXI.Sprite(tex('halkaGenis')), fl = new PIXI.Sprite(tex('yumusak'));
    for (const s of [fl, b, a]) { s.anchor.set(0.5); s.blendMode = o.harman || 'add'; s.tint = col; v.addChild(s); }
    v.position.set(x, y); layer.addChild(v);
    return S.tween(sec, (e, k) => { if (!alive(v)) return;
      a.scale.set(R * e / 51); a.alpha = Math.pow(1 - k, 1.4);
      const kb = clamp(k * 1.25 - 0.12, 0, 1), eb = S.ease.out(kb); b.scale.set(R * 0.85 * eb / 51); b.alpha = 0.7 * (1 - kb) * (kb > 0 ? 1 : 0);
      fl.scale.set(R * 0.5 / 32 * (0.5 + e)); fl.alpha = 0.8 * Math.pow(1 - k, 3); }, S.ease.out).then(() => drop(v));
  };
  /* iz({ renk, kalinlik, uzunluk (seconds of history), doku, harman, katman, ambient }) -> { view, takip(x, y), bitir() -> Promise }
     a tapered ribbon behind a moving point (flying multiplier): call takip every frame, bitir when it lands */
  E.iz = function (o) {
    o = o || {};
    const layer = L(o), N = 16, span = (o.uzunluk || 0.26) * 1000, wid = o.kalinlik || 28, amb = !!o.ambient, now = () => amb ? S.saat.ambient : S.saat.game;
    const pos = new Float32Array(N * 4), uv = new Float32Array(N * 4), idx = new Uint32Array((N - 1) * 6), pts = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { uv[i * 4] = uv[i * 4 + 2] = i / (N - 1); uv[i * 4 + 1] = 0; uv[i * 4 + 3] = 1; }
    for (let i = 0, k = 0; i < N - 1; i++) { const a = i * 2; idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + 2; idx[k++] = a + 2; idx[k++] = a + 1; idx[k++] = a + 3; }
    const geo = new PIXI.MeshGeometry({ positions: pos, uvs: uv, indices: idx }), mesh = new PIXI.Mesh({ geometry: geo, texture: resolve(o.doku, 'iz') });
    mesh.blendMode = o.harman || 'add'; mesh.tint = o.renk == null ? 0xffe9b0 : o.renk; mesh.alpha = o.alfa == null ? 0.9 : o.alfa;
    if (o.altindaki && o.altindaki.parent === layer) layer.addChildAt(mesh, layer.getChildIndex(o.altindaki)); else layer.addChild(mesh);
    const hist = []; let done = null;
    function build() {
      if (!alive(mesh) || !hist.length) return;
      const tn = now(), last = hist[hist.length - 1], first = hist[0]; let j = hist.length - 1;
      for (let i = 0; i < N; i++) {                          // point i = where the head was i/(N-1) * span ago
        const tt = tn - i / (N - 1) * span; let x, y;
        if (tt >= last.t) { x = last.x; y = last.y; }
        else if (tt <= first.t) { x = first.x; y = first.y; }
        else { while (j > 1 && hist[j - 1].t > tt) j--; const a = hist[j - 1], b = hist[j], f = clamp((tt - a.t) / (b.t - a.t || 1), 0, 1); x = lerp(a.x, b.x, f); y = lerp(a.y, b.y, f); }
        pts[i * 2] = x; pts[i * 2 + 1] = y;
      }
      let nx = 0, ny = 0;
      for (let i = 0; i < N; i++) {
        const i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1), dx = pts[i1 * 2] - pts[i0 * 2], dy = pts[i1 * 2 + 1] - pts[i0 * 2 + 1], d = Math.hypot(dx, dy);
        if (d > 1e-4) { nx = -dy / d; ny = dx / d; }
        const w = wid * 0.5 * Math.pow(1 - i / (N - 1), 0.6), x = pts[i * 2], y = pts[i * 2 + 1];
        pos[i * 4] = x + nx * w; pos[i * 4 + 1] = y + ny * w; pos[i * 4 + 2] = x - nx * w; pos[i * 4 + 3] = y - ny * w;
      }
      geo.getBuffer('aPosition').update();
    }
    const tr = { view: mesh };
    tr.takip = (x, y) => { if (done) return; const t = now(); hist.push({ x, y, t }); while (hist.length > 2 && hist[1].t < t - span * 1.2) hist.shift(); build(); };
    tr.bitir = () => done || (done = (a0 => S.tween(span / 1000, k => { if (alive(mesh)) { build(); mesh.alpha = a0 * (1 - k); } }, S.ease.lin, { ambient: amb }))(mesh.alpha).then(() => drop(mesh)));
    return tr;
  };
  /* uc(from {x,y}, to {x,y}, { sprite (display object | texture | key), iz (false | iz opts), sure, yay (arc px), renk, olcekSon,
       donus (rad), patlama (false to skip), ses, bekle, ease, katman }) -> Promise (resolves on arrival; bekle: true also waits for the burst).
     Bezier flight with a trail and an arrival burst. A sprite you pass stays yours (never destroyed; detached only if uc attached it). */
  E.uc = function (from, to, o) {
    o = o || {};
    const layer = L(o), col = o.renk == null ? 0xffe9b0 : o.renk; let sp = o.sprite, own = false, added = false;
    if (!sp || !sp.position || !sp.scale) { const t = resolve(sp, 'yumusak'); own = true; sp = new PIXI.Sprite(t); sp.anchor.set(0.5); if (!o.sprite) { sp.blendMode = 'add'; sp.tint = col; sp.scale.set(0.9); } }
    if (!sp.parent) { layer.addChild(sp); added = true; }
    const dx = to.x - from.x, dy = to.y - from.y, dist = Math.hypot(dx, dy) || 1, sec = o.sure || clamp(dist / 1100, 0.35, 0.9);
    let nx = -dy / dist, ny = dx / dist; if (ny > 0 || (ny === 0 && nx > 0)) { nx = -nx; ny = -ny; }
    const arc = o.yay == null ? dist * 0.28 : o.yay, cx = (from.x + to.x) / 2 + nx * arc, cy = (from.y + to.y) / 2 + ny * arc;
    const s0x = sp.scale.x, s0y = sp.scale.y, r0 = sp.rotation, sEnd = o.olcekSon == null ? 0.7 : o.olcekSon;
    const trail = o.iz === false ? null : E.iz(Object.assign({ renk: col, katman: layer, altindaki: sp.parent === layer ? sp : null }, typeof o.iz === 'object' ? o.iz : null));
    sp.position.set(from.x, from.y);
    return S.tween(sec, (e, k) => {
      if (!alive(sp)) return;
      const u = 1 - e, x = u * u * from.x + 2 * u * e * cx + e * e * to.x, y = u * u * from.y + 2 * u * e * cy + e * e * to.y;
      const s = (1 + 0.28 * Math.sin(Math.PI * Math.min(1, k * 1.6))) * lerp(1, sEnd, e);
      sp.position.set(x, y); sp.scale.set(s0x * s, s0y * s); if (o.donus) sp.rotation = r0 + o.donus * e;
      if (trail) trail.takip(x, y);
    }, o.ease || S.ease.quadIn).then(() => {
      const jobs = []; sfx(o.ses);
      if (trail) jobs.push(trail.bitir());
      if (o.patlama !== false) { jobs.push(E.patlat('kivilcim', to.x, to.y, Object.assign({ adet: 14, katman: layer, renk: [0xffffff, col] }, o.patlama))); jobs.push(E.sokHalkasi(to.x, to.y, { yaricap: 90, sure: 0.35, renk: col, katman: layer })); }
      if (own) drop(sp); else if (added && alive(sp) && sp.parent) sp.parent.removeChild(sp);
      return o.bekle ? Promise.all(jobs).then(() => {}) : undefined;
    });
  };

  /* ---------- full-screen transitions ---------- */
  /* Shared flow. opts: sure (cover seconds), acSure (reveal seconds), orta (called when the screen is fully covered; may be async:
     swap the scene there), bekle (hold seconds while covered), tut (true: resolve while still covered with { ac(sn) -> Promise }), ses.
     Everything runs on Sahne.tween (game clock): under skip the whole transition ends at once. */
  function flow(o, def, make) {
    const layer = L(o), g = make(layer), sec = o.sure == null ? def : o.sure, sec2 = o.acSure == null ? sec : o.acSure;
    layer.addChild(g.view); sfx(o.ses); g.kapat(0);
    const open = s => S.tween(s == null ? sec2 : s, k => { if (alive(g.view)) g.ac(k); }, g.easeAc || S.ease.inOut).then(() => drop(g.view));
    return S.tween(sec, k => { if (alive(g.view)) g.kapat(k); }, g.easeKapat || S.ease.inOut).then(() => {
      if (o.tut) { let p = null; return { view: g.view, ac: s => p || (p = open(s)) }; }
      return Promise.resolve(o.orta ? o.orta() : null).then(() => (o.bekle ? S.wait(o.bekle) : null)).then(() => open());
    });
  }
  E.gecis = {
    /* silme({ yon 'sag'|'sol'|'asagi'|'yukari' | aci (deg), renk, maske (painted brush-edge texture, opaque on its left, tiles
       vertically; generated when missing), doku (tile for the body), ...flow }) : a painted slab wipes across and off the far side */
    silme(o) {
      o = o || {};
      return flow(o, 0.45, () => {
        const v = new PIXI.Container(), m = new PIXI.Container(), col = o.renk == null ? 0x0b0a12 : o.renk, et = resolve(o.maske, 'silmeKenar');
        const ew = et.width, ang = (o.aci != null ? o.aci : ({ sag: 0, asagi: 90, sol: 180, yukari: 270 })[o.yon || 'sag'] || 0) * RAD;
        /* a: half extent of the visible area along the motion axis (the slab travels only that far); D: generous size across it */
        const a = Math.abs(Math.cos(ang)) * (st.W / 2 + st.pad) + Math.abs(Math.sin(ang)) * (st.H / 2 + st.pad), D = Math.hypot(st.W, st.H) + st.bleed * 2;
        et.source.addressMode = 'repeat';
        const body = o.doku ? new PIXI.TilingSprite({ texture: resolve(o.doku), width: a * 2 + 4, height: D }) : white(col);
        if (o.doku) { body.tint = col; } else { body.width = a * 2 + 4; body.height = D; }
        body.position.set(-a - 2, -D / 2);
        const lead = new PIXI.TilingSprite({ texture: et, width: ew, height: D }), trail = new PIXI.TilingSprite({ texture: et, width: ew, height: D });
        lead.tint = trail.tint = o.kenarRenk == null ? col : o.kenarRenk; lead.position.set(a, -D / 2); trail.scale.x = -1; trail.position.set(-a, -D / 2); trail.tilePosition.y = 173;
        m.addChild(body, lead, trail); v.addChild(m); v.position.set(st.W / 2, st.H / 2); v.rotation = ang;
        return { view: v, kapat: k => { m.x = lerp(-(a * 2 + ew), 0, k); }, ac: k => { m.x = lerp(0, a * 2 + ew, k); }, easeKapat: S.ease.sine, easeAc: S.ease.sine };
      });
    },
    /* iris({ x, y, renk, maske (sheet texture with a transparent hole in its centre, e.g. a keyhole), delik (hole radius as a
       fraction of the texture half-size, 0.42 for the generated one), ...flow }) : closes to a point, opens from it */
    iris(o) {
      o = o || {};
      return flow(o, 0.5, () => {
        const v = new PIXI.Container(), col = o.renk == null ? 0x0b0a12 : o.renk, t = resolve(o.maske, 'iris'), x = o.x == null ? st.W / 2 : o.x, y = o.y == null ? st.H / 2 : o.y;
        const hole = new PIXI.Sprite(t), rects = [0, 1, 2, 3].map(() => white(col)), b = st.bleed, hr = (o.delik || 0.42) * t.width / 2;
        hole.anchor.set(0.5); hole.tint = col; hole.position.set(x, y); v.addChild(...rects, hole);
        const X0 = -b, Y0 = -b, X1 = st.W + b, Y1 = st.H + b, Rmax = Math.max(Math.hypot(x - X0, y - Y0), Math.hypot(X1 - x, y - Y0), Math.hypot(x - X0, Y1 - y), Math.hypot(X1 - x, Y1 - y)) * 1.08;
        const set = R => { const sc = R / hr, hw = t.width / 2 * sc, hh = t.height / 2 * sc, ov = 2; hole.scale.set(sc); hole.visible = sc > 0.0005;
          const box = (s, ax, ay, bx, by) => { s.position.set(ax, ay); s.width = Math.max(0, bx - ax); s.height = Math.max(0, by - ay); };
          box(rects[0], X0, Y0, X1, y - hh + ov); box(rects[1], X0, y + hh - ov, X1, Y1); box(rects[2], X0, y - hh, x - hw + ov, y + hh); box(rects[3], x + hw - ov, y - hh, X1, y + hh); };
        return { view: v, kapat: k => set(Rmax * (1 - k)), ac: k => set(Rmax * k), easeKapat: S.ease.quadOut, easeAc: S.ease.quadIn };
      });
    },
    /* perde({ yon 'yatay' (two halves meet in the middle) | 'ust' (one heavy sheet drops and bounces), renk, doku (painted cloth/gate), ...flow }) */
    perde(o) {
      o = o || {};
      return flow(o, 0.55, () => {
        const v = new PIXI.Container(), col = o.renk == null ? 0x3a1020 : o.renk, t = resolve(o.doku, 'perde'), b = st.bleed, pad = st.pad, top = o.yon === 'ust';
        const mk = (w, h) => { const c = new PIXI.Container(), s = new PIXI.Sprite(t); s.width = w; s.height = h; if (!o.doku) s.tint = col; c.addChild(s); return c; };
        const shade = (c, x, y, w, h, rot) => { const s = new PIXI.Sprite(tex('golge')); s.tint = 0; s.width = w; s.height = h; s.rotation = rot; s.position.set(x, y); c.addChild(s); };
        if (top) {
          /* the sheet lands on the design bottom edge (so the bounce is seen); a flat skirt hides any overscan below it */
          const Wf = st.W + b * 2, Hf = st.H + b, p = mk(Wf, Hf), skirt = white(o.doku ? (o.renk == null ? 0x0b0a12 : o.renk) : mix(col, 0, 0.45));
          shade(p, Wf, Hf, 46, Wf, Math.PI / 2); p.x = -b; skirt.position.set(-b, st.H); skirt.width = Wf; skirt.height = b; v.addChild(skirt, p);
          const yOff = -Hf - pad - 60, yOn = -b;
          return { view: v, kapat: k => { p.y = lerp(yOff, yOn, k); skirt.alpha = smooth(0.3, 0.37, k); }, ac: k => { p.y = lerp(yOn, yOff, k); skirt.alpha = 1 - smooth(0, 0.12, k); }, easeKapat: S.ease.bounce, easeAc: S.ease.backIn };
        }
        const half = st.W / 2 + b, Hf = st.H + b * 2, pw = half + 30, l = mk(pw, Hf), r = mk(pw, Hf);
        shade(l, pw, 0, 50, Hf, 0); r.scale.x = -1; shade(r, pw, 0, 50, Hf, 0); l.y = r.y = -b; v.addChild(l, r);
        const set = k => { l.x = lerp(-pad - 60 - pw, -b, k); r.x = lerp(st.W + pad + 60 + pw, st.W + b, k); };
        return { view: v, kapat: set, ac: k => set(1 - k), easeKapat: S.ease.bounce, easeAc: S.ease.in };
      });
    },
    /* parlama({ renk, harman, ...flow }) : flash-cut; fast up (sure 0.09), orta at the peak, slower down (acSure 0.4) */
    parlama(o) {
      o = Object.assign({ sure: 0.09, acSure: 0.4 }, o);
      return flow(o, 0.09, () => { const s = cover(white(o.renk == null ? 0xffffff : o.renk, o.harman)); return { view: s, kapat: k => { s.alpha = k; }, ac: k => { s.alpha = 1 - k; }, easeKapat: S.ease.quadOut, easeAc: S.ease.sine }; });
    },
    /* renk(renk, { guc 0..1, sure, vinyet 0..1, katman }) : scene colour/light change on the shared tint layer (bonus mood). Promise. */
    renk(col, o) { o = o || {}; const t = E.renkKatmani(o.katman ? { katman: o.katman } : null); const jobs = [t.gec(col, o.guc == null ? 1 : o.guc, o.sure)]; if (o.vinyet != null) jobs.push(t.vinyet(o.vinyet, o.sure)); return Promise.all(jobs).then(() => {}); },
  };
  /* renkKatmani({ katman, altta }) -> { view, gec(renk, guc, sure) -> Promise, vinyet(guc, sure, renk) -> Promise, sifirla(sure), yokEt() }
     A multiply tint sheet plus a soft vignette. Put it above the scene and below the UI. Without opts it is one shared layer. */
  let sharedTint = null;
  E.renkKatmani = function (o) {
    if (!o && sharedTint && alive(sharedTint.view)) return sharedTint;
    const own = !!o; o = o || {};
    const layer = L(o), v = new PIXI.Container(), tint = white(0xffffff, 'multiply'), vg = vignette(0x05060a);
    let col = 0xffffff, a = 0, va = 0; tint.alpha = 0; vg.alpha = 0; v.addChild(tint, vg);
    const lay = () => { cover(tint); vg.lay(); }; lay(); relay.add(lay);
    if (o.altta || !own) layer.addChildAt(v, 0); else layer.addChild(v);
    const h = { view: v };
    h.gec = (c, g, sec) => { const c0 = a > 0.001 ? col : c, a0 = a; g = g == null ? 1 : g; return S.tween(sec == null ? 0.6 : sec, k => { col = mix(c0, c, k); a = lerp(a0, g, k); if (alive(v)) { tint.tint = col; tint.alpha = a; } }, S.ease.sine); };
    h.vinyet = (g, sec, c) => { const a0 = va; if (c != null) vg.renk(c); return S.tween(sec == null ? 0.6 : sec, k => { va = lerp(a0, g, k); if (alive(v)) vg.alpha = va; }, S.ease.sine); };
    h.sifirla = sec => Promise.all([h.gec(col, 0, sec), h.vinyet(0, sec)]).then(() => {});
    h.yokEt = () => { relay.delete(lay); active.delete(h); if (sharedTint === h) sharedTint = null; drop(v); };
    h.kill = h.yokEt; active.add(h); if (!own) sharedTint = h;
    return h;
  };

  /* ---------- ambient life (ambient clock: never faster with turbo) ---------- */
  E.ortam = {
    /* paralaks([{ view, derinlik 0 (far) .. 1 (near) }], { genlik [x, y] px at depth 1, periyot (s), otomatik }) ->
       { kaydir(nx, ny) (-1..1 target, smoothed), yokEt() }. Layers drift from their rest position. */
    paralaks(layers, o) {
      o = o || {};
      const amp = o.genlik || [26, 10], per = o.periyot || 18, rest = layers.map(l => ({ v: l.view, d: l.derinlik == null ? 0.5 : l.derinlik, x: l.view.x, y: l.view.y }));
      let tx = 0, ty = 0, ux = 0, uy = 0; const t0 = S.saat.ambient;
      const h = {};
      const stop = S.every((dt, now) => { const t = (now - t0) / 1000, f = 1 - Math.exp(-dt / 1000 * 4); ux += (tx - ux) * f; uy += (ty - uy) * f;
        const ax = o.otomatik === false ? 0 : Math.sin(t / per * TAU), ay = o.otomatik === false ? 0 : Math.sin(t / per * TAU * 1.3 + 1);
        for (const r of rest) if (alive(r.v)) r.v.position.set(r.x + (ax + ux) * amp[0] * r.d, r.y + (ay + uy) * amp[1] * r.d); });
      h.kaydir = (nx, ny) => { tx = clamp(nx, -1, 1); ty = clamp(ny || 0, -1, 1); };
      h.yokEt = () => { stop(); active.delete(h); for (const r of rest) if (alive(r.v)) r.v.position.set(r.x, r.y); };
      h.kill = h.yokEt; active.add(h); return h;
    },
    /* sis({ y, yukseklik, hiz (px/s), alfa, renk, kat (layers), doku (tiles horizontally, soft top/bottom), harman, sure, katman, altta }) -> handle
       scrolling fog/smoke strips (TilingSprite, no filter); the strip spans the whole width plus bleed */
    sis(o) {
      o = o || {};
      const v = new PIXI.Container(), t = resolve(o.doku, 'sis'), n = low() ? 1 : (o.kat || 2), hgt = o.yukseklik || st.H * 0.45, sp = o.hiz == null ? 14 : o.hiz, items = [];
      t.source.addressMode = 'repeat';
      for (let i = 0; i < n; i++) {
        const sc = hgt / t.height * (1 + 0.35 * i), s = new PIXI.TilingSprite({ texture: t, width: st.W + st.bleed * 2, height: t.height * sc });
        s.tileScale.set(sc); s.tint = o.renk == null ? 0xcfd6e6 : o.renk; s.alpha = 1 - 0.3 * i; if (o.harman) s.blendMode = o.harman;
        s.position.set(-st.bleed, (o.y == null ? st.H - hgt : o.y) - (sc * t.height - hgt) * 0.5); v.addChild(s); items.push({ s, v: sp * (1 + 0.7 * i) * (i % 2 ? -0.6 : 1), y: s.y, off: i * 211, p: rnd() * TAU });
      }
      const lay = () => { for (const it of items) { it.s.width = st.W + st.bleed * 2; it.s.x = -st.bleed; } }; relay.add(lay);
      const h = handle(v, L(o), Object.assign({ alfa: 0.4 }, o), time => { for (const it of items) { it.s.tilePosition.x = it.off + it.v * time; it.s.y = it.y + Math.sin(time * 0.23 + it.p) * 6; } }, 0.8, 0.8);
      h.son = () => relay.delete(lay); return h;
    },
    /* titrekIsik(x, y, { yaricap, renk, guc, tur 'mum'|'lav', hiz, harman, sure, katman }) -> handle: flickering soft light */
    titrekIsik(x, y, o) {
      o = o || {};
      const s = new PIXI.Sprite(tex('yumusak')), R = o.yaricap || 140, lava = o.tur === 'lav', sp = (o.hiz || 1) * (lava ? 0.16 : 1), ph = rnd() * 10;
      s.anchor.set(0.5); s.blendMode = o.harman || 'add'; s.tint = o.renk == null ? (lava ? 0xff5a1e : 0xffb45a) : o.renk;
      const v = new PIXI.Container(); v.addChild(s); v.position.set(x, y);
      return handle(v, L(o), Object.assign({ alfa: o.guc == null ? 0.8 : o.guc }, o), time => { const t = time * sp + ph;
        const n = 0.5 + 0.25 * Math.sin(t * 11) + 0.15 * Math.sin(t * 23.7 + 1.3) + 0.1 * Math.sin(t * 41.3 + 4);
        s.alpha = 0.62 + 0.38 * n; s.scale.set(R / 32 * (lava ? 0.9 + 0.2 * n : 0.94 + 0.1 * n)); s.position.set(lava ? 0 : Math.sin(t * 17) * 1.5, lava ? 0 : Math.cos(t * 13) * 1.2); }, 0.3, 0.4);
    },
    /* salinan(view, { genlik (deg), periyot (s), faz }) -> { dur() }: a hanging BACKGROUND prop swings around its pivot
       (lantern, chain, sign). Not for symbols: the contract forbids pendulum motion on symbols. */
    salinan(view, o) {
      o = o || {};
      const r0 = view.rotation, A = (o.genlik == null ? 4 : o.genlik) * RAD, T = o.periyot || 3.2, ph = o.faz == null ? rnd() * TAU : o.faz, t0 = S.saat.ambient, h = {};
      const stop = S.every((dt, now) => { if (!alive(view)) { stop(); active.delete(h); return; } const t = (now - t0) / 1000; view.rotation = r0 + A * Math.sin(t / T * TAU + ph) * (0.78 + 0.22 * Math.sin(t * 0.37 + ph * 2)); });
      h.dur = () => { stop(); active.delete(h); if (alive(view)) view.rotation = r0; }; h.kill = h.dur; active.add(h); return h;
    },
    /* yasam({ olaylar: [{ agirlik, yap() -> Promise? }], aralik [min, max] s, ilk (s) }) -> { dur(), sayac }: at random intervals
       one small event happens (a bat crosses, a spark jumps). The next wait starts when the event's promise settles. */
    yasam(o) {
      o = o || {};
      const evs = o.olaylar || [], gap = o.aralik || [5, 12], h = { sayac: 0 }; let left = (o.ilk == null ? rng(gap) : o.ilk) * 1000, busy = false;
      const total = evs.reduce((s, e) => s + (e.agirlik || 1), 0);
      const stop = S.every(dt => { if (busy || !evs.length) return; left -= dt; if (left > 0) return;
        let r = rnd() * total, ev = evs[0]; for (const e of evs) { r -= e.agirlik || 1; if (r <= 0) { ev = e; break; } }
        busy = true; h.sayac++; let p; try { p = ev.yap(); } catch (e) { console.error(e); }
        Promise.resolve(p).catch(() => {}).then(() => { busy = false; left = rng(gap) * 1000; }); });
      h.dur = () => { stop(); active.delete(h); }; h.kill = h.dur; active.add(h); return h;
    },
    /* ucus(doku | [frames], { from, to, sure, dalga [amp px, Hz], olcek, kanat (Hz, squash flap for a single frame), kareHz, katman }) -> Promise
       a small flyer crosses on the ambient clock and removes itself */
    ucus(t, o) {
      o = o || {};
      const layer = L(o), frames = (Array.isArray(t) ? t : [t]).map(f => resolve(f, 'yarasa')), s = new PIXI.Sprite(frames[0]), from = o.from || { x: -80, y: st.H * 0.25 }, to = o.to || { x: st.W + 80, y: st.H * 0.18 };
      const sec = o.sure || 3.2, wave = o.dalga || [22, 1.1], sc = o.olcek || 1, flap = o.kanat == null ? 5 : o.kanat, dir = to.x < from.x ? -1 : 1;
      s.anchor.set(0.5); if (o.renk != null) s.tint = o.renk; if (o.altta) layer.addChildAt(s, 0); else layer.addChild(s);
      return S.tween(sec, (e, k) => { if (!alive(s)) return; const tt = k * sec;
        s.position.set(lerp(from.x, to.x, k), lerp(from.y, to.y, k) + Math.sin(tt * wave[1] * TAU) * wave[0]);
        if (frames.length > 1) s.texture = frames[Math.floor(tt * (o.kareHz || 10)) % frames.length];
        s.scale.set(sc * dir, sc * (frames.length > 1 || !flap ? 1 : 0.6 + 0.4 * Math.cos(tt * flap * TAU)));
        s.alpha = Math.min(1, k / 0.08, (1 - k) / 0.08); }, S.ease.lin, { ambient: true }).then(() => drop(s));
    },
  };

  /* ---------- painted-digit number ---------- */
  /* sayi(atlas, { yukseklik, aralik, hizala 0..1, esitGenislik, ondalik, bicim(v) -> string }) -> number view.
     atlas: { '0': texture | key, ..., '.': ..., ',': ..., 'x': ... } (painted digits); null -> code-drawn placeholder digits;
     or { dokular: {...}, adv: { '0': 97, ... } }: each glyph steps by its own advance (atlas pixels, the texture height being the
     line) instead of its texture width, so painted glyphs whose texture carries an outline/shadow margin sit tight (the kits'
     boya/rakam.json: w 126, adv 97). With adv the default aralik is 0. sayiAtlas(json, doku) builds that from a kit json.
     This module does not format money: pass bicim (the game's formatter) for currency text. */
  /* sayiAtlas(json, doku) -> { dokular, adv }: the kits' painted-number atlas (boya/rakam.json: { line, glyphs: { ch: { x, y, w,
     adv } } }) cut out of its picture (doku: a texture or a loaded key). A glyph without x/w (a space) only advances. */
  E.sayiAtlas = function (json, doku) {
    const base = resolve(doku), line = json.line || json.height, dokular = {}, adv = {};
    for (const [ch, g] of Object.entries(json.glyphs || {})) {
      if (g.adv != null) adv[ch] = g.adv; else if (g.w != null) adv[ch] = g.w;
      if (g.w == null || g.x == null) continue;
      dokular[ch] = new PIXI.Texture({ source: base.source, frame: new PIXI.Rectangle((base.frame ? base.frame.x : 0) + g.x, (base.frame ? base.frame.y : 0) + (g.y || 0), g.w, g.h || line) });
    }
    return { dokular, adv };
  };
  const KADEME = [[0, 0], [0.4, 0.12], [0.75, 0.45], [1, 1]];     // count-up speeds up in three stages
  E.sayi = function (atlas, o) {
    o = o || {};
    const view = new PIXI.Container(), slots = [], glyphs = {}, BD = 160;
    const map = atlas && atlas.dokular ? atlas.dokular : atlas, advMap = atlas && atlas.dokular && atlas.adv ? atlas.adv : null;
    const G = ch => { if (ch === ' ') return null; if (glyphs[ch] === undefined) { const a = map && map[ch]; glyphs[ch] = a ? resolve(a) : (map ? null : (texCache['g' + ch] || (texCache['g' + ch] = glyph(ch)))); } return glyphs[ch]; };
    const ref = G('0') || G('8'), gh = ref ? ref.height : 96, hgt = o.yukseklik || gh, sc = hgt / gh, gap = (o.aralik == null ? (advMap ? 0 : -0.06) : o.aralik) * hgt, align = o.hizala == null ? 0.5 : o.hizala;
    // a glyph's advance: its own adv when the atlas gives one, else its texture width
    const AV = (ch, t) => (advMap && advMap[ch] != null ? advMap[ch] * sc : t ? t.width * sc : hgt * 0.3);
    let dw = 0; for (let d = 0; d < 10; d++) { const t = G(String(d)); if (t) dw = Math.max(dw, AV(String(d), t)); }
    const fmt = o.bicim || (v => o.ondalik != null ? v.toFixed(o.ondalik) : String(Math.round(v)));
    const n = { view, deger: 0, metin: '' }; let stop = null, cur = null, lastSfx = -1e9;
    function tickB(dt) {
      let any = false;
      for (const s of slots) { if (s.t < 0) continue; s.t += dt; const k = s.t / (BD * (s.big ? 1.6 : 1));
        if (k >= 1) { s.t = -1; s.sp.position.y = 0; s.sp.scale.set(s.sx, sc); continue; } any = true;
        const w = Math.sin(Math.PI * k), amp = s.big ? 0.3 : 0.16; s.sp.position.y = -hgt * (s.big ? 0.16 : 0.09) * w; s.sp.scale.set(s.sx * (1 + amp * w * 0.6), sc * (1 + amp * w)); }
      if (!any && stop) { stop(); stop = null; }
    }
    const kick = (s, big) => { if (s.t >= 0 && s.t < BD * 0.5 && !big) return; s.t = 0; s.big = !!big; if (!stop) stop = S.every(tickB, { ambient: false }); };
    function layout(text, bounce) {
      if (view.destroyed) return;
      const len = text.length; let w = 0; const adv = [];
      for (let i = 0; i < len; i++) { const ch = text[i], t = G(ch), isD = ch >= '0' && ch <= '9'; const a = t ? ((o.esitGenislik !== false && isD) ? dw : AV(ch, t)) : (advMap && advMap[ch] != null ? advMap[ch] * sc : hgt * 0.3); adv.push(a); w += a + (i ? gap : 0); }
      while (slots.length < len) { const sp = new PIXI.Sprite(); sp.anchor.set(0.5); view.addChild(sp); slots.push({ sp, ch: null, t: -1, big: false, sx: sc }); }
      let x = -w * align;
      for (let i = 0; i < len; i++) {                        // slot index counts from the right so a digit keeps its slot while the number grows
        const s = slots[len - 1 - i], ch = text[i], t = G(ch);
        s.sp.visible = !!t; if (t && s.sp.texture !== t) s.sp.texture = t; s.sx = sc;
        s.sp.position.x = x + adv[i] / 2; if (s.t < 0) { s.sp.position.y = 0; s.sp.scale.set(sc); }
        if (s.ch !== ch) { if (bounce && t && s.ch !== null) kick(s, false); s.ch = ch; }
        x += adv[i] + gap;
      }
      for (let i = len; i < slots.length; i++) { slots[i].sp.visible = false; slots[i].ch = null; slots[i].t = -1; }
      n.metin = text; n.genislik = w;
    }
    /* kur(value | text): set at once, no bounce */
    n.kur = v => { if (typeof v === 'number') { n.deger = v; layout(fmt(v), false); } else layout(String(v), false); return n; };
    /* say(from, to, { sure, kademe (false | [[t, v], ...]), ease, sonZiplama, ses, sesAralik }) -> Promise: count-up on the game clock;
       each digit that changes hops; all digits pop at the end */
    n.say = (a, b, q) => {
      q = q || {}; const pts = q.kademe === false ? null : (Array.isArray(q.kademe) ? q.kademe : KADEME), me = {}; cur = me;
      const curve = k => { if (q.ease) return q.ease(k); if (!pts) return S.ease.out(k); for (let i = 1; i < pts.length; i++) if (k <= pts[i][0]) { const p0 = pts[i - 1], p1 = pts[i]; return lerp(p0[1], p1[1], (k - p0[0]) / (p1[0] - p0[0] || 1)); } return 1; };
      return S.tween(q.sure == null ? 1.5 : q.sure, (e, k) => { if (cur !== me) return; n.deger = k >= 1 ? b : a + (b - a) * curve(k); const t = fmt(n.deger);
        if (t !== n.metin) { layout(t, true); if (q.ses && S.saat.game - lastSfx >= (q.sesAralik || 70)) { lastSfx = S.saat.game; sfx(q.ses, { oran: k }); } } }, S.ease.lin)
        .then(() => { if (cur !== me || view.destroyed) return; n.deger = b; layout(fmt(b), false); if (q.sonZiplama === false) return; for (const s of slots) if (s.sp.visible) kick(s, true); return S.wait(BD * 1.6 / 1000); });
    };
    n.atla = v => { cur = null; return n.kur(v == null ? n.deger : v); };
    n.yokEt = () => { cur = null; if (stop) { stop(); stop = null; } drop(view); };
    n.kur(o.deger == null ? 0 : o.deger);
    return n;
  };

  /* ---------- housekeeping ---------- */
  /* durum(): live counters for tests and the debug overlay */
  E.durum = () => ({ parcacik: liveN, tepe: peak, havuz: pool.length, uretilen: made, tavan: cap(), kalite: st.quality, etkin: active.size, kamera: cams.size, yavas: st.slow });
  E.tepeSifirla = () => { peak = liveN; };
  /* temizle(): scene change; every particle, persistent light/ambient handle and camera offset goes at once */
  E.temizle = function () {
    for (const list of [gList, aList]) { for (let i = list.length - 1; i >= 0; i--) freeP(list[i]); list.length = 0; }
    for (const h of [...active]) { try { h.kill(); } catch (e) {} } active.clear();
    for (const [t, m] of cams) { m.list.length = 0; camApply(t); } cams.clear();
    st.slow = 1; st.slowN = 0;
  };
})(typeof window !== 'undefined' ? window : globalThis);
