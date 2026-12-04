/* sahne-oyun.js — Moonskip's stage (AsteraBurst, verb SKIP): one PixiJS canvas on the shared stage core (game/sahne/).
   Not a board, not a reel: a night lake seen from its near shore, drawn in perspective. A flat stone skips away from the viewer
   toward the moon; the camera glides after it, so the lake streams past (glints, lily pads, reeds, the stretch posts) and the
   old stone arch with the Moon Bell grows out of the far water as the stone gets there.
     1. SahneOyun.yukle()      Sahne.kur + the art (game/assets/art, art/build.py) + the painted digits; the lake: the painted plate
                               (moon, cliffs, water), a moon halo that breathes, twinkling stars, mist bands, glints on the moon path
                               that shimmer and stream past, fireflies, swaying pine branches, now and then a fish ring or a
                               falling star (ambient clock: never stops, never speeds up)
     2. SahneOyun.yerlestir()  the lake is fitted into the free area the shell reports (horizon, focal length, the shore pile)
     3. SahneOyun.oynat()      the event player: one handler per event of math/OLAYLAR.md (atis, bolum, sekis su / nilufer / altin /
                               saz / dalga / kaya, bat, can, wincap, finalWin) in the engine's order. Nothing looks ahead: a
                               touch shows what it is only when the stone touches the water (the lily rises and opens, the reeds
                               spring up, the wave rolls in, the rock surfaces).
   The stone total floats above the stone in the painted digit atlas. The stage never touches the bar, the balance or a card:
   it calls the hooks the shell hands to playRound (ui-core API.md §3). The win screens are the lake's own scenes
   (girisSahnesi, sayimSahnesi: ui-core 0.3.1 / 0.3.3), never the kit's cards.                                              */
(function (root) {
  'use strict';
  const S = root.Sahne, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI;
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const TAU = Math.PI * 2;
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const FONT = 'AB Saira';

  const SO = { hazir: false, esikler: { big: 20, mega: 50, epic: 100 },
    sayac: { tur: 0, olay: {}, sekis: 0, halka: 0, nilufer: 0, altin: 0, saz: 0, dalga: 0, kaya: 0, su: 0, bat: 0, fener: 0, can: 0, bolum: 0, kutlama: 0, gecis: 0, sayi: 0, damga: 0, yasam: 0, giris: 0, sayim: 0 } };
  let st = null, bolge = null;
  const durum = { mesgul: false, turbo: 0, hizli: false, yon: 'land', atis: 'strong', bolum: 0, ozel: null, can: 0, nisan: 0 };

  // ===================================================================================================================
  // the lake in world units: x across (0 = the moon path), z away from the viewer, h above the water; camera 1 unit high
  // ===================================================================================================================
  const L = {
    Z0: 2.4, D: 1, N: 20, ADIM: 5, SERIT: 0.42, KAM_H: 1, KAM_D: 2.15,
    TAS_W: 0.3, NIL_W: 0.5, ALTIN_W: 0.56, SAZ_W: 0.62, DALGA_W: 0.7, KAYA_W: 0.42, SICRA_W: 0.5, DIREK_W: 0.32, KEMER_W: 2.1, PED_W: 0.36,
  };
  const zK = k => L.Z0 + k * L.D;
  const Z_KEMER = () => zK(L.N) + 0.7;
  const BOLUM = ['shallows', 'lilypond', 'deep', 'moonpath'];
  const BOLUM_AD = ['SHALLOWS', 'LILY POND', 'DEEP WATER', 'MOON PATH'];
  const TEMPO = { gentle: 1.08, strong: 1, wild: 1, lantern: 1.12, moon: 1.12 };
  // the painted plates: horizon line and moon centre as fractions of the picture
  const PLAKA = { land: { ad: 'world/bg-land', ufuk: 0.468, ay: [0.495, 0.268, 0.105] }, port: { ad: 'world/bg-port', ufuk: 0.414, ay: [0.49, 0.19, 0.115] } };

  const DOKULAR = ['world/bg-land', 'world/bg-port', 'world/fg-branch-l', 'world/fg-branch-r', 'world/fg-shore-l', 'world/fg-shore-r',
    'props/stone', 'props/stone-edge', 'props/bud', 'props/lily', 'props/lily-gold', 'props/reeds', 'props/rock', 'props/wave', 'props/post',
    'props/lantern', 'props/arch', 'props/splash', 'props/pad', 'ui/logo',
    'ui/title-lantern', 'ui/title-moon', 'ui/title-big', 'ui/title-mega', 'ui/title-epic', 'ui/title-max', 'ui/title-total'];
  const EFEKT_DOKU = /^(yumusak|yildiz|kivilcim|duman|halka|halkaGenis|isin|bant|iz)$/;
  const tex = ad => (EFEKT_DOKU.test(ad) ? S.Efekt.doku(ad) : S.doku.al(ad));
  const spr = (ad, ax, ay) => { const s = new (PX().Sprite)(tex(ad)); s.anchor.set(ax === undefined ? 0.5 : ax, ay === undefined ? 0.5 : ay); return s; };
  const sfx = (ad, o) => S.sfx(ad, o);
  const tz = () => (st ? st.tz : 1);
  const T = (sn, fn, e) => S.tween(sn * tz(), (a, b) => { try { fn(a, b); } catch (er) { if (!/null|destroyed/i.test(String(er && er.message))) throw er; } }, e);
  const TA = (sn, fn, e) => S.tween(sn, (a, b) => { try { fn(a, b); } catch (er) { if (!/null|destroyed/i.test(String(er && er.message))) throw er; } }, e, { ambient: true });
  const W8 = sn => S.wait(sn * tz());
  const say = ad => { SO.sayac.olay[ad] = (SO.sayac.olay[ad] || 0) + 1; };
  const metin = (s, boy, renk, kontur, agirlik) => {
    const t = new (PX().Text)({ text: s, style: { fontFamily: FONT, fontWeight: agirlik || '700', fontSize: boy, fill: renk === undefined ? 0xffffff : renk,
      stroke: { color: kontur === undefined ? 0x06182c : kontur, width: Math.max(3, boy * 0.16), join: 'round' }, letterSpacing: 1 } });
    t.anchor.set(0.5); return t;
  };

  let RAKAM = null, sahne = null, dunya = null, ust = null, sayi = null, iz = null, fenerler = null, logoSp = null, bant = null;
  const k = {};                                   // named containers and the lake's fixed parts
  const cam = { z: 0, x: 0, hy: 300, F: 400, cx: 640, f: { x: 0, y: 0, w: 1280, h: 620 } };
  const nesneler = [];                            // world objects: { v, x, z, h, w (world width), tex w, kind, ... }
  const halkalar = [];                            // world ripples: { g, x, z, r, r1, a, t, sure, renk, kal }
  const parilti = [];                             // glints on the moon path
  let tas = null;                                 // the stone
  let dekorZ = 0;

  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#050b1a' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.08);
    const r = await fetch('gorunum/boya/rakam.json'); if (!r.ok) throw new Error('not found: gorunum/boya/rakam.json'); RAKAM = await r.json();
    ilerleme(0.15);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOKULAR });
    await S.doku.yukle({ taban: 'gorunum/boya/', dosyalar: ['rakam'] });
    ilerleme(0.85);
    const P = PX();
    sahne = S.katman.sahne;
    for (const ad of ['plaka', 'dalga', 'gok', 'ayIsik', 'su', 'sis']) { k[ad] = new P.Container(); k[ad].label = ad; S.katman.arka.addChild(k[ad]); }
    dunya = new P.Container(); dunya.label = 'dunya'; dunya.sortableChildren = true; sahne.addChild(dunya);
    k.on = new P.Container(); k.on.label = 'on'; S.katman.on.addChild(k.on);
    ust = new P.Container(); ust.label = 'ust'; S.katman.ust.addChild(ust);
    golKur(); tasKur(); sayiKur(); izKur(); fenerKur(); bantKur();
    S.dinle('fit', diz); diz();
    dunyaSifirla();
    S.every(ortamAdim);                                 // ambient clock: stars, moon, glints, fireflies, branches
    S.every(oyunAdim, { ambient: false });              // game clock: the stone, the camera, the ripples
    yasamKur();
    girisDinle(o.host);
    S.test.kaydet('oyun', () => ({ mesgul: durum.mesgul, turbo: durum.turbo, yon: durum.yon, atis: durum.atis, bolum: durum.bolum, ozel: durum.ozel, can: durum.can,
      nisan: +durum.nisan.toFixed(2), sayac: SO.sayac, sayi: sayi ? sayi.deger : null, tas: tas ? { x: +tas.x.toFixed(2), z: +tas.z.toFixed(2), h: +tas.h.toFixed(2), durum: tas.durum } : null,
      kamera: +cam.z.toFixed(2), nesne: nesneler.length, halka: halkalar.length, kutu: kutu() }));
    ilerleme(1); SO.hazir = true;
  }

  // ===================================================================================================================
  // 1. the lake
  // ===================================================================================================================
  function golKur() {
    const P = PX();
    k.plakaSp = spr('world/bg-land', 0, 0); k.plaka.addChild(k.plakaSp);
    suKur();
    // the moon breathes: two soft halos on the painted moon, slow and out of step
    k.hale1 = spr('yumusak'); k.hale1.tint = 0xffe7a8; k.hale1.blendMode = 'add';
    k.hale2 = spr('yumusak'); k.hale2.tint = 0xfff6dc; k.hale2.blendMode = 'add';
    k.ayIsik.addChild(k.hale1, k.hale2);
    // stars that twinkle (the sky above the horizon)
    k.yildiz = []; for (let i = 0; i < 46; i++) { const s = spr('yildiz'); s.tint = i % 5 ? 0xdfe9ff : 0xfff1c0; s.blendMode = 'add'; s.faz = rnd(0, TAU); s.hz = rnd(0.25, 0.9); s.boy = rnd(0.05, 0.13); s.ux = Math.random(); s.uy = Math.random(); k.gok.addChild(s); k.yildiz.push(s); }
    // the moon path's light on the water: a long soft streak that sways
    k.yol = spr('yumusak'); k.yol.tint = 0xffd890; k.yol.blendMode = 'add'; k.yol.alpha = 0.16; k.ayIsik.addChild(k.yol);
    // glints: world points on the moon path that sparkle; they stream past as the camera moves (oyunAdim respawns them ahead)
    for (let i = 0; i < 70; i++) { const g = spr('yumusak'); g.blendMode = 'add'; g.tint = i % 3 ? 0xfff0c8 : 0xffd27a; k.su.addChild(g); parilti.push({ g, x: 0, z: 0, faz: rnd(0, TAU), hz: rnd(0.6, 2.2) }); }
    // foreground: the shore at the bottom corners and pine branches at the top, in front of everything on the lake
    k.kiyiL = spr('world/fg-shore-l', 0, 1); k.kiyiR = spr('world/fg-shore-r', 1, 1); k.dalL = spr('world/fg-branch-l', 0, 0); k.dalR = spr('world/fg-branch-r', 1, 0);
    k.on.addChild(k.kiyiL, k.kiyiR, k.dalL, k.dalR);
    // fireflies over the shore and the near water, behind the pines: they wander slowly and blink (alive at every moment, idle too)
    k.ates = []; for (let i = 0; i < 34; i++) { const f = spr('yumusak'); f.tint = i % 4 ? 0xd8ff8a : 0xfff0a0; f.blendMode = 'add'; f.ux = Math.random(); f.uy = rnd(0.08, 1); f.ax = rnd(18, 60); f.ay = rnd(10, 34); f.hx = rnd(0.08, 0.22); f.hy = rnd(0.12, 0.3); f.bz = rnd(0.35, 0.8); f.faz = rnd(0, TAU); f.boy = rnd(0.05, 0.09); k.on.addChildAt(f, 0); k.ates.push(f); }
    k.dalL.salin = S.Efekt.ortam.salinan(k.dalL, { genlik: 1.4, periyot: 5.2 }); k.dalR.salin = S.Efekt.ortam.salinan(k.dalR, { genlik: 1.2, periyot: 6.1, faz: 1.3 });
    // the aim line: dots on the water from the shore toward the moon (idle only; it never changes a result)
    k.nisan = new P.Graphics(); k.nisan.blendMode = 'add'; S.katman.arka.addChild(k.nisan);
  }

  // the lake moves everywhere: a copy of the painted water below the horizon, pushed by a scrolling ripple map
  // (DisplacementFilter); horizontal streaks, stronger near the shore, so the whole lake and the moon path ripple all the time
  function suKur() {
    const P = PX(), N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
    const W = [[1, 4, 0.9, 0.3], [2, 7, 0.6, 1.7], [3, 3, 0.5, 4.1], [5, 11, 0.35, 2.2], [1, 13, 0.3, 5.3], [7, 5, 0.25, 0.9]], S0 = W.reduce((a, w) => a + w[2], 0);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let a = 0, b = 0; for (const [fx, fy, A, ph] of W) { a += A * Math.sin(TAU * (fx * x + fy * y) / N + ph); b += A * Math.cos(TAU * (fy * x - fx * y) / N + ph * 1.3); }
      const i = (y * N + x) * 4; d[i] = 128 + 120 * a / S0; d[i + 1] = 128 + 120 * b / S0; d[i + 2] = 128; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const t = P.Texture.from(c); t.source.addressMode = 'repeat';
    k.dalgaHarita = new P.Sprite(t); k.dalgaHarita.alpha = 0; k.dalgaHarita.scale.set(3.2, 1.1);
    k.suSp = new P.Sprite(tex('world/bg-land')); k.suMaske = new P.Graphics();
    k.dalga.addChild(k.dalgaHarita, k.suSp, k.suMaske); k.suSp.mask = k.suMaske;
    k.dalgaF = new P.DisplacementFilter({ sprite: k.dalgaHarita, scale: { x: 16, y: 6 } });
    k.dalga.filters = [k.dalgaF];
  }

  // the painted plate covers the window; its horizon sits on the lake's horizon line
  function plakaDiz() {
    const Y = S.yerlesim, G = Y.gorunen, p = PLAKA[durum.yon], s = k.plakaSp, t = tex(p.ad);
    s.texture = t; const tw = t.width, th = t.height;
    const sc = Math.max(G.w / tw, G.h / th, (cam.hy - G.y) / (p.ufuk * th), (G.y + G.h - cam.hy) / ((1 - p.ufuk) * th));
    s.scale.set(sc); s.position.set(G.x + (G.w - tw * sc) / 2, cam.hy - p.ufuk * th * sc);
    if (k.suSp) {
      k.suSp.texture = t; k.suSp.scale.set(sc); k.suSp.position.copyFrom(s.position);
      const y0 = cam.hy + 4; k.suMaske.clear().rect(G.x - 40, y0, G.w + 80, G.y + G.h + 40 - y0).fill(0xffffff);
      k.dalga.filterArea = new (PX().Rectangle)(G.x - 40, y0 - 30, G.w + 80, G.y + G.h + 70 - y0);
    }
    k.ayX = s.x + p.ay[0] * tw * sc; k.ayY = s.y + p.ay[1] * th * sc; k.ayR = p.ay[2] * tw * sc;
    k.hale1.position.set(k.ayX, k.ayY); k.hale2.position.set(k.ayX, k.ayY);
    k.yol.position.set(k.ayX, lerp(cam.hy, G.y + G.h, 0.5)); k.yol.height = (G.y + G.h - cam.hy) * 1.1; k.yol.width = k.ayR * 2.4;
    for (const y of k.yildiz) y.position.set(G.x + y.ux * G.w, G.y + y.uy * (cam.hy - G.y) * 0.62);
    for (const f of k.ates) { f.bx = G.x + f.ux * G.w; f.by = G.y + f.uy * (cam.hy - G.y) * 1.25; }
  }

  function diz() {
    const Y = S.yerlesim; if (!Y || !dunya) return;
    const yon = Y.layout === 'port' ? 'port' : 'land'; durum.yon = yon;
    let f = { x: Y.gorunen.x, y: Y.gorunen.y, w: Y.gorunen.w, h: Y.gorunen.h * (yon === 'port' ? 0.8 : 0.86) };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    cam.f = f; cam.cx = f.x + f.w / 2;
    cam.hy = f.y + f.h * (yon === 'port' ? 0.4 : 0.42);
    cam.F = (f.y + f.h - cam.hy) * (yon === 'port' ? 1.5 : 1.12);
    plakaDiz();
    const G = Y.gorunen;
    // shore pieces at the bottom corners (on the bar's line in landscape; above the two-row bar in portrait), branches at the top
    const kk = yon === 'port' ? clamp(f.w / 1500, 0.3, 0.7) : clamp(f.h / 1300, 0.32, 0.62);
    const altY = yon === 'port' ? f.y + f.h + 40 * kk : G.y + G.h;
    k.kiyiL.scale.set(kk); k.kiyiR.scale.set(kk); k.kiyiL.position.set(G.x - 20, altY); k.kiyiR.position.set(G.x + G.w + 20, altY);
    const dk = yon === 'port' ? clamp(f.w / 1300, 0.3, 0.7) : clamp(f.h / 1100, 0.34, 0.7);
    k.dalL.scale.set(dk); k.dalR.scale.set(dk); k.dalL.position.set(G.x - 10, G.y - 10); k.dalR.position.set(G.x + G.w + 10, G.y - 10);
    // the stone's resting place: on top of the little stack on the right shore
    const tw = k.kiyiR.texture.width * kk, th = k.kiyiR.texture.height * kk;
    cam.yigin = { x: k.kiyiR.x - tw * 0.37, y: k.kiyiR.y - th * 0.66, s: kk };
    sisKur();
    // the track and the stretch banner: under the kit's top strip (TOTAL x / BEST)
    const canliEl = typeof document !== 'undefined' && document.querySelector('[data-ui="canli"]');
    let ustBos = f.y + 8;
    if (canliEl && canliEl.getClientRects().length) { const r = canliEl.getBoundingClientRect(), host = canliEl.closest('[data-ui="root"]'), hr = host ? host.getBoundingClientRect() : { top: 0 }; ustBos = Math.max(ustBos, (r.bottom - hr.top - Y.y) / Y.k + 4); }
    const izS = yon === 'port' ? clamp(f.w / 520, 0.6, 1.2) : clamp(f.h / 680, 0.5, 1.2);
    iz.W = clamp((f.w / izS) * (yon === 'port' ? 0.72 : 0.34), 200, 470); izCiz();
    iz.view.scale.set(izS); iz.view.position.set(cam.cx, ustBos + 30 * izS);
    SO.izAlt = ustBos + 66 * izS;
    fenerler.view.scale.set(izS); fenerler.view.position.set(cam.cx, SO.izAlt + 26 * izS);
    bant.view.scale.set(izS); bant.view.position.set(cam.cx, SO.izAlt + (durum.ozel === 'lantern' ? 96 : 26) * izS);
    if (logoSp) {
      const lw = yon === 'port' ? f.w * 0.42 : f.w * 0.19, lk = lw / logoSp.texture.width; logoSp.scale.set(lk);
      if (yon === 'port') logoSp.position.set(f.x + (f.w - lw) / 2, SO.izAlt + 4);
      else {
        const jur = typeof document !== 'undefined' && document.querySelector('[data-ui="jur"]');
        let y0 = f.y + Math.max(6, f.h * 0.014);
        if (jur && jur.getClientRects().length && !jur.hidden) { const r = jur.getBoundingClientRect(), hr = (jur.closest('[data-ui="root"]') || jur).getBoundingClientRect(); y0 = Math.max(y0, (r.bottom - hr.top - Y.y) / Y.k + 4); }
        logoSp.position.set(f.x + f.w * 0.014, y0);
      }
    }
    sayi.taban = yon === 'port' ? clamp(f.w / 900, 0.6, 1.1) : clamp(f.h / 760, 0.6, 1.2);
    if (tas && tas.durum === 'yigin') tasYigina();
    dekorUret(); projeksiyon(); nisanCiz();
    if (S.MANUAL) S.step(0);
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  function sisKur() {
    if (k.sisler) for (const s of k.sisler) s.yokEt && s.yokEt();
    const G = S.yerlesim.gorunen;
    const gY = G.y + (cam.hy - G.y) * 0.18, gH = (cam.hy - G.y) * 0.5;
    k.sisler = [S.Efekt.ortam.sis({ katman: k.gok, y: gY, yukseklik: gH, hiz: 16, alfa: 0.2, renk: 0x9fb2d6, kat: 2 }),   // thin clouds drift over the sky and the moon
      S.Efekt.ortam.sis({ katman: k.sis, y: cam.hy - 40, yukseklik: 80, hiz: 15, alfa: 0.42, renk: 0xb8c8e8, kat: 2 }),
      S.Efekt.ortam.sis({ katman: k.sis, y: lerp(cam.hy, G.y + G.h, 0.3), yukseklik: 90, hiz: -5, alfa: 0.12, renk: 0xa8bcdc, kat: 1 })];
  }

  // perspective: a world point (x across, z away, h up) on the screen; s = pixels per world unit there
  function pr(x, z, h) {
    const dz = Math.max(0.06, z - cam.z);
    return { x: cam.cx + cam.F * (x - cam.x) / dz, y: cam.hy + cam.F * (L.KAM_H - (h || 0)) / dz, s: cam.F / dz, dz };
  }
  // a world object: a sprite whose width is `w` world units, standing on the water at (x, z) (anchor at its foot)
  function nesne(ad, x, z, w, o) {
    o = o || {}; const s = spr(ad, 0.5, o.ay === undefined ? 0.92 : o.ay);
    const n = { v: s, x, z, h: o.h || 0, w, tw: s.texture.width, kind: o.kind || ad, sabit: !!o.sabit, alfa: o.alfa === undefined ? 1 : o.alfa, olcek: 1, salin: o.salin || 0, faz: rnd(0, TAU) };
    dunya.addChild(s); nesneler.push(n); return n;
  }
  function nesneSil(n) { const i = nesneler.indexOf(n); if (i >= 0) nesneler.splice(i, 1); if (n.v && !n.v.destroyed) n.v.destroy({ children: true }); }

  // the decor that streams past: pads, buds, reeds and rocks well off the stone's lines; the three stretch posts; the arch
  function dekorUret() {
    const bas = cam.z + 0.8, son = cam.z + 26;
    if (dekorZ < bas) dekorZ = bas;
    while (dekorZ < son) {
      dekorZ += rnd(0.35, 0.8);
      const yan = Math.random() < 0.5 ? -1 : 1, r = Math.random();
      if (r < 0.46) nesne(Math.random() < 0.8 ? 'props/pad' : 'props/bud', yan * rnd(1.05, 3.2), dekorZ, L.PED_W * rnd(0.8, 1.25), { kind: 'dekor', ay: 0.7 });
      else if (r < 0.66) nesne('props/reeds', yan * rnd(2.1, 3.8), dekorZ, L.SAZ_W * rnd(0.9, 1.4), { kind: 'dekor', salin: 1 });
      else if (r < 0.74) nesne('props/rock', yan * rnd(1.6, 3.4), dekorZ, L.KAYA_W * rnd(0.7, 1.1), { kind: 'dekor', ay: 0.8 });
    }
  }
  function sabitKur() {
    // the stretch posts (on the right of the moon path, at the start of Lily Pond, Deep Water and the Moon Path) and the arch
    for (let s = 1; s < 4; s++) {
      const n = nesne('props/post', 0.98, zK(s * L.ADIM) - 0.45, L.DIREK_W, { kind: 'direk', sabit: true });
      const t = metin(String(s + 1), 96, 0x3a2a10, 0xf6d27a); t.position.set(-6, -n.v.texture.height * 0.68); t.scale.set(0.9); n.v.addChild(t);
    }
    k.kemer = nesne('props/arch', 0, Z_KEMER(), L.KEMER_W, { kind: 'kemer', sabit: true, ay: 0.96 });
    k.kemerHale = spr('yumusak'); k.kemerHale.tint = 0xffe2a0; k.kemerHale.blendMode = 'add'; k.kemerHale.alpha = 0.5; k.kemer.v.addChildAt(k.kemerHale, 0);
    k.kemerHale.position.set(0, -k.kemer.v.texture.height * 0.5); k.kemerHale.scale.set(7);
  }

  // every frame: world objects, ripples and glints to the screen; things behind the camera go
  function projeksiyon() {
    if (!dunya) return;
    for (let i = nesneler.length - 1; i >= 0; i--) {
      const n = nesneler[i], p = pr(n.x, n.z, n.h);
      if (p.dz < 0.32 || (p.dz > 40 && !n.sabit)) { if (!n.sabit || p.dz < 0.32) { if (n.sabit) { n.v.visible = false; continue; } nesneSil(n); } continue; }
      n.v.visible = true; n.v.position.set(p.x, p.y); n.v.scale.set(n.w * p.s / n.tw * n.olcek); n.v.zIndex = -p.dz * 100 + (n.z0 || 0);
      // far things fade into the haze at the horizon, near things fade out as the camera passes them
      n.v.alpha = n.alfa * clamp((24 - p.dz) / 6, 0, 1) * clamp((p.dz - 0.32) / 0.5, 0, 1);
      if (n.salin) n.v.rotation = Math.sin(S.saat.ambient / 1000 * 0.7 + n.faz) * 0.035;
    }
    for (const r of halkalar) {
      const p = pr(r.x, r.z, 0), rx = r.r * p.s, ry = rx * L.KAM_H / p.dz;
      r.g.clear().ellipse(p.x, p.y, rx, ry).stroke({ color: r.renk, width: Math.max(1, r.kal * p.s * (1 - r.t * 0.6)), alpha: r.a });
      r.g.zIndex = -p.dz * 100 - 1; r.g.visible = p.dz > 0.3;
    }
    if (tas) tasCiz();
  }

  // ===================================================================================================================
  // 2. the stone and its number
  // ===================================================================================================================
  function tasKur() {
    const P = PX(), v = new P.Container(), golge = spr('yumusak'), s = spr('props/stone'), parla = spr('yumusak');
    golge.tint = 0x01040c; golge.alpha = 0.5; parla.tint = 0x9ff4ff; parla.blendMode = 'add'; parla.alpha = 0;
    v.addChild(s, parla); golge.zIndex = -1;
    tas = { view: v, sp: s, golge, parla, x: 0, z: 0, h: 0, durum: 'yigin', don: 0, yigin: true, iz: null, bob: 0 };
    dunya.addChild(golge, v);
  }
  function tasYigina() {
    const t = tas, y = cam.yigin; if (!y) return;
    t.durum = 'yigin'; t.view.visible = true; t.golge.visible = false; t.sp.texture = tex('props/stone'); t.sp.rotation = 0.08; t.view.alpha = 1;
    t.ekranX = y.x; t.ekranY = y.y; t.ekranS = (240 * y.s) / t.sp.texture.width;
    // the stone on the shore is in front of the lake: it lives on the foreground layer until it is thrown
    k.on.addChild(t.view);
  }
  function tasCiz() {
    const t = tas;
    if (t.durum === 'yigin') {
      const b = Math.sin(S.saat.ambient / 1000 * 1.6) * 1.5;
      t.view.position.set(t.ekranX, t.ekranY + b); t.view.scale.set(t.ekranS); t.parla.alpha = 0.2 + 0.12 * Math.sin(S.saat.ambient / 1000 * 2.3);
      t.parla.scale.set(3.2);
      sayi.view.visible = false; return;
    }
    if (t.durum === 'gecis') return;           // the throw's first beat is drawn by its own tween
    const p = pr(t.x, t.z, t.h), g = pr(t.x, t.z, 0);
    t.view.position.set(p.x, p.y); t.view.scale.set(L.TAS_W * p.s / t.sp.texture.width); t.view.zIndex = -p.dz * 100 + 5;
    t.golge.position.set(g.x, g.y); t.golge.width = L.TAS_W * g.s * 1.1; t.golge.height = L.TAS_W * g.s * 0.3; t.golge.zIndex = -g.dz * 100 + 1;
    t.golge.alpha = t.durum === 'batti' ? 0 : 0.45 * clamp(1 - t.h * 1.6, 0.2, 1);
    t.sp.rotation = Math.sin(t.don) * 0.18; t.sp.scale.y = 1 - 0.12 * Math.abs(Math.sin(t.don * 2));
    if (t.iz) t.iz.takip(...izNokta(p));
    sayiYer(p);
  }
  const izNokta = p => [p.x, p.y];
  function sayiKur() {
    sayi = S.Efekt.sayi(S.Efekt.sayiAtlas(RAKAM, tex('rakam')), { yukseklik: 64, hizala: 0.5, bicim: v => fmtX(v) });
    sayi.kur(0); ust.addChild(sayi.view); sayi.taban = 1; sayi.sars = 0; sayi.ek = 1; sayi.view.visible = false;
    // a dark soft pad behind the digits so they read on the moon path's bright water
    const P = PX(); sayi.alt = spr('yumusak'); sayi.alt.tint = 0x020814; sayi.alt.alpha = 0.55; ust.addChildAt(sayi.alt, 0);
  }
  // value in hundredths of the base bet -> '×0', '×1.25', '×120.5', '×2,500'
  function fmtX(v) {
    if (!(v > 0)) return '×0';
    const x = v / 100;
    if (x >= 1000) return '×' + Math.floor(x).toLocaleString('en-US');
    if (x >= 100) return '×' + trim(x, 1);
    return '×' + trim(x, 2);
  }
  const trim = (v, d) => { const p = 10 ** d; return String(Math.floor(v * p + 1e-6) / p); };
  function sayiYer(p) {
    if (!sayi) return;
    const f = cam.f, s = sayi.taban * sayi.ek;
    sayi.view.scale.set(s);
    const x = clamp(p.x, f.x + 120 * s, f.x + f.w - 120 * s), y = clamp(p.y - 30 - 70 * s, SO.izAlt + 40 * s, f.y + f.h - 50 * s);
    sayi.view.position.set(x + (sayi.sars ? rnd(-sayi.sars, sayi.sars) : 0), y);
    sayi.alt.position.set(x, y); sayi.alt.width = Math.max(140, sayi.view.width * 1.5); sayi.alt.height = 92 * s; sayi.alt.alpha = sayi.view.visible ? 0.5 : 0;
  }

  // ===================================================================================================================
  // 3. the track (top: Shallows · Lily Pond · Deep Water · Moon Path · the bell), the lanterns, the stretch banner
  // ===================================================================================================================
  const IZ_DURAK = ['props/splash', 'props/lily', 'props/wave', 'props/lily-gold', 'props/arch'];
  function izKur() {
    const P = PX(), v = new P.Container(); iz = { view: v, ikon: [], cizgi: new P.Graphics(), dolu: new P.Graphics(), W: 420, ilerleme: 0, hedef: 0 };
    v.addChild(iz.cizgi, iz.dolu);
    IZ_DURAK.forEach((ad, i) => {
      const son = i === IZ_DURAK.length - 1, r = son ? 23 : 18, kap = new P.Container();
      const halka = new P.Graphics().circle(0, 0, r + 2).fill({ color: 0x030a16, alpha: 0.9 }).circle(0, 0, r).stroke({ color: son ? 0xf6d98a : 0x9fc8e8, width: son ? 2.5 : 1.6 });
      const isik = spr('yumusak'); isik.tint = son ? 0xffd890 : 0x8fefff; isik.blendMode = 'add'; isik.alpha = 0; isik.scale.set(son ? 1.1 : 0.9);
      const s = spr(ad); s.scale.set((son ? 38 : 30) / Math.max(s.texture.width, s.texture.height)); s.tint = 0x7c8ca4;
      kap.addChild(isik, halka, s); kap.isik = isik; kap.s = s; v.addChild(kap); iz.ikon.push(kap);
    });
    const bas = new P.Container(), ok = new P.Graphics().poly([0, -14, -5, -7, 5, -7]).fill({ color: 0x9ff4ff });
    const tsp = spr('props/stone'); tsp.scale.set(34 / tsp.texture.width);
    bas.addChild(ok, tsp); bas.y = 26; iz.bas = bas; v.addChild(bas);
    ust.addChild(v); izCiz();
    logoSp = spr('ui/logo', 0, 0); logoSp.alpha = 0; ust.addChild(logoSp);
  }
  function izCiz() {
    const W = iz.W, n = iz.ikon.length;
    iz.cizgi.clear().roundRect(-W / 2 - 3, -3, W + 6, 6, 3).fill({ color: 0x030a16, alpha: 0.85 }).roundRect(-W / 2 - 3, -3, W + 6, 6, 3).stroke({ color: 0x5a7898, width: 1 });
    iz.ikon.forEach((c, i) => c.position.set(-W / 2 + W * i / (n - 1), 0));
    izAdim(0, true);
  }
  // progress 0..1 along the rail (k skips of 20; the bell = 1)
  function izHedef(v) { iz.hedef = clamp(v, 0, 1); }
  function izAdim(dt, hemen) {
    if (!iz) return;
    iz.ilerleme = hemen ? iz.hedef : iz.ilerleme + (iz.hedef - iz.ilerleme) * Math.min(1, dt / 160);
    const W = iz.W, x = -W / 2 + W * iz.ilerleme;
    iz.dolu.clear(); if (iz.ilerleme > 0.001) iz.dolu.roundRect(-W / 2 - 2, -2, W * iz.ilerleme + 2, 4, 2).fill({ color: 0x9ff4ff, alpha: 0.9 });
    iz.bas.x = x;
    iz.ikon.forEach((c, i) => { const on = iz.ilerleme >= i / (iz.ikon.length - 1) - 0.001 && i > 0 ? 1 : i === 0 ? 1 : 0; c.s.tint = on ? 0xffffff : 0x7c8ca4; c.isik.alpha = on ? 0.35 : 0; });
  }
  function fenerKur() {
    const P = PX(), v = new P.Container(); fenerler = { view: v, l: [] };
    for (let i = 0; i < 3; i++) { const c = new P.Container(), h = spr('yumusak'), s = spr('props/lantern', 0.5, 0.5); h.tint = 0xffa040; h.blendMode = 'add'; h.scale.set(1.2); h.alpha = 0.7;
      s.scale.set(46 / s.texture.height); c.addChild(h, s); c.x = (i - 1) * 46; c.h = h; c.s = s; v.addChild(c); fenerler.l.push(c); }
    v.visible = false; ust.addChild(v);
  }
  function fenerGoster(n) { fenerler.view.visible = n > 0; fenerler.l.forEach((c, i) => { c.s.tint = 0xffffff; c.h.alpha = 0.7; c.alpha = 1; c.yandi = true; }); void n; }
  function bantKur() { const P = PX(), v = new P.Container(), t = metin('', 30, 0xe8f6ff, 0x06182c); v.addChild(t); v.alpha = 0; bant = { view: v, t }; ust.addChild(v); }
  async function bantGoster(s) {
    bant.t.text = BOLUM_AD[s]; bant.view.alpha = 0; bant.view.y0 = bant.view.y;
    await T(0.2, kk => { bant.view.alpha = kk; });
    W8(1.0).then(() => T(0.35, kk => { bant.view.alpha = 1 - kk; }));
  }

  // ===================================================================================================================
  // 4. the clocks: ambient life and the game's motion
  // ===================================================================================================================
  function ortamAdim(dt) {
    const t = S.saat.ambient / 1000;
    if (k.dalgaHarita) { k.dalgaHarita.position.set((t * 22) % (256 * 3.2), (t * 9) % (256 * 1.1)); k.dalgaF.scale.x = 16 + 4 * Math.sin(t * 0.4); }
    if (k.hale1) {
      const r = k.ayR || 80;
      k.hale1.width = k.hale1.height = r * (5.2 + 0.25 * Math.sin(t * 0.7)); k.hale1.alpha = 0.22 + 0.05 * Math.sin(t * 0.7);
      k.hale2.width = k.hale2.height = r * (2.6 + 0.12 * Math.sin(t * 1.3 + 1)); k.hale2.alpha = 0.2 + 0.06 * Math.sin(t * 1.1);
      k.yol.alpha = 0.13 + 0.04 * Math.sin(t * 0.9); k.yol.x = k.ayX + Math.sin(t * 0.5) * 6;
    }
    for (const y of k.yildiz || []) { const a = Math.sin(t * y.hz * TAU + y.faz); y.alpha = 0.25 + 0.55 * Math.max(0, a) ** 3; y.scale.set(y.boy * (0.8 + 0.4 * Math.max(0, a))); }
    // glints: shimmer in place; they drift a little across, and the far ones are smaller and dimmer
    for (const p of parilti) {
      const q = pr(p.x + Math.sin(t * 0.3 + p.faz) * 0.04, p.z, 0), sh = Math.max(0, Math.sin(t * p.hz * TAU + p.faz)) ** 4;
      p.g.position.set(q.x, q.y); p.g.width = clamp(0.22 * q.s, 3, 70); p.g.height = p.g.width * 0.18; p.g.alpha = sh * clamp(q.dz / 1.5, 0, 1) * clamp((30 - q.dz) / 12, 0, 1) * 0.85;
    }
    for (const f of k.ates || []) {
      if (f.bx === undefined) continue;
      const b = Math.max(0, Math.sin(t * f.bz * TAU + f.faz));
      f.position.set(f.bx + f.ax * Math.sin(t * f.hx * TAU + f.faz), f.by + f.ay * Math.sin(t * f.hy * TAU + f.faz * 1.7));
      f.alpha = 0.12 + 0.88 * b * b; f.scale.set(f.boy * (0.7 + 0.5 * b));
    }
    izAdim(dt);
    if (fenerler.view.visible) fenerler.l.forEach((c, i) => { if (c.yandi) c.h.alpha = 0.55 + 0.2 * Math.sin(t * 5 + i * 2.1) * Math.sin(t * 3.3 + i); });
  }
  function oyunAdim(dt) {
    // the camera glides after the stone (and comes back to the shore while idle)
    const hedefZ = tas && tas.durum !== 'yigin' && tas.durum !== 'gecis' ? tas.z - L.KAM_D : 0;
    cam.z += (hedefZ - cam.z) * Math.min(1, dt / 150);
    const hedefX = tas && tas.durum !== 'yigin' ? tas.x * 0.55 : 0;
    cam.x += (hedefX - cam.x) * Math.min(1, dt / 300);
    for (const p of parilti) { if (p.z - cam.z < 0.45 || p.z - cam.z > 30) { p.z = cam.z + (p.z - cam.z < 0.45 ? rnd(14, 30) : rnd(0.6, 30)); p.x = rnd(-0.5, 0.5) * (0.5 + (p.z - cam.z) * 0.06); } }
    for (let i = halkalar.length - 1; i >= 0; i--) {
      const r = halkalar[i]; r.t += dt / 1000 / (r.sure * (r.ambient ? 1 : 1));
      if (r.t >= 1) { r.g.destroy(); halkalar.splice(i, 1); continue; }
      r.r = lerp(r.r0, r.r1, S.ease.out(r.t)); r.a = r.a0 * (1 - r.t) ** 1.4;
    }
    if (tas && tas.durum === 'ucus') tas.don += dt / 1000 * 22;
    dekorUret(); projeksiyon();
    if (sayi) { sayi.view.scale.set(sayi.taban * sayi.ek); }
  }
  // a ripple ring on the water at a world point (r0 -> r1 world units in `sure` seconds)
  function halka(x, z, o) {
    o = o || {}; const g = new (PX().Graphics)(); g.blendMode = o.harman || 'add'; dunya.addChild(g); SO.sayac.halka++;
    const r = { g, x, z, r0: o.r0 || 0.05, r1: o.r1 || 0.6, r: o.r0 || 0.05, a0: o.a === undefined ? 0.9 : o.a, a: 1, t: 0, sure: (o.sure || 0.9) * (o.ortam ? 1 : tz()), renk: o.renk || 0x9ff4ff, kal: o.kal || 0.03 };
    halkalar.push(r); return r;
  }
  function yasamKur() {
    S.Efekt.ortam.yasam({ aralik: [2.5, 6], ilk: 1.5, olaylar: [
      { agirlik: 3, yap: () => { SO.sayac.yasam++; const x = rnd(-2.6, 2.6), z = cam.z + rnd(2.5, 9); halka(x, z, { r1: 0.5, sure: 2.2, a: 0.45, ortam: true, renk: 0xbfe6ff }); W8(0.25).then(() => halka(x, z, { r1: 0.32, sure: 1.8, a: 0.3, ortam: true, renk: 0xbfe6ff })); } },
      { agirlik: 1, yap: () => kayanYildiz() },
      { agirlik: 1, yap: () => atesbocekleri() },
    ] });
    // fireflies over both shores, always
    const G = () => S.yerlesim.gorunen;
    for (const yan of [-1, 1]) {
      const g = G(); S.Efekt.yayici('koz', { x: yan < 0 ? g.x + g.w * 0.12 : g.x + g.w * 0.88, y: cam.hy + (g.y + g.h - cam.hy) * 0.45, alan: [g.w * 0.2, (g.y + g.h - cam.hy) * 0.5],
        oran: 1.6, renk: [0xd8ff7a, 0xfff2a0], olcek: [0.12, 0.26], omur: [2.5, 4.5], hiz: [8, 30], katman: S.katman.on, ambient: true }).baslat();
    }
  }
  function kayanYildiz() {
    SO.sayac.yasam++; const G = S.yerlesim.gorunen, s = spr('bant'); s.tint = 0xe8f0ff; s.blendMode = 'add'; s.height = 3; s.width = 90; s.alpha = 0;
    const x0 = G.x + rnd(0.1, 0.7) * G.w, y0 = G.y + rnd(0.05, 0.25) * (cam.hy - G.y), a = rnd(0.25, 0.5); s.rotation = a; k.gok.addChild(s);
    return TA(0.9, kk => { s.position.set(x0 + kk * 380 * Math.cos(a), y0 + kk * 380 * Math.sin(a)); s.alpha = Math.sin(Math.PI * kk) * 0.9; }, S.ease.lin).then(() => s.destroy());
  }
  function atesbocekleri() {
    SO.sayac.yasam++; const G = S.yerlesim.gorunen;
    return S.Efekt.patlat('koz', G.x + G.w * rnd(0.2, 0.8), cam.hy + 30, { adet: 6, renk: [0xd8ff7a, 0xfff2a0], olcek: [0.1, 0.2], omur: [2, 3.5], hiz: [10, 40], yon: -90, yayilim: 120, katman: S.katman.on, ambient: true });
  }

  // the aim: dragging across the lake while idle moves the line the stone will fly along (on screen only)
  function girisDinle(host) {
    let basX = null, bas0 = 0;
    const tuval = () => S.app && S.app.canvas;
    const ic = e => { const c = tuval(); if (!c) return false; const r = c.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
    const kontrol = e => e.target && e.target.closest && e.target.closest('button, [data-ui^="bar"], [role="dialog"], input');
    root.addEventListener('pointerdown', e => { if (durum.mesgul || kontrol(e) || !ic(e)) return; basX = e.clientX; bas0 = durum.nisan; });
    root.addEventListener('pointermove', e => { if (basX === null || durum.mesgul) return; const w = (S.app.canvas.clientWidth || 1); durum.nisan = clamp(bas0 + (e.clientX - basX) / w * 2.4, -0.8, 0.8); nisanCiz(); });
    root.addEventListener('pointerup', () => { basX = null; }); root.addEventListener('pointercancel', () => { basX = null; });
    void host;
  }
  function nisanCiz() {
    const g = k.nisan; if (!g) return; g.clear(); if (durum.mesgul) return;
    for (let i = 0; i < 9; i++) { const z = L.Z0 + i * 1.3, p = pr(durum.nisan * (1 - i * 0.05), z, 0); g.ellipse(p.x, p.y, 0.05 * p.s, 0.05 * p.s * L.KAM_H / p.dz).fill({ color: 0x9ff4ff, alpha: 0.5 * (1 - i / 10) }); }
  }

  // ===================================================================================================================
  // 5. the event player (math/OLAYLAR.md)
  // ===================================================================================================================
  const seritX = s => durum.nisan + (s - 1) * L.SERIT;
  function sayiZincir(fn) { st.zincir = st.zincir.then(fn).catch(e => { console.error(e); }); return st.zincir; }
  function sayiGit(v, o) {
    o = o || {};
    return sayiZincir(async () => {
      const a = sayi.deger || 0; SO.sayac.sayi++;
      if (o.asagi) sayi.sars = 7;
      if (o.pop) T(0.32, kk => { sayi.ek = 1 + 0.5 * Math.sin(Math.PI * kk); }).then(() => { sayi.ek = 1; });
      await sayi.say(a, v, { sure: (o.sure || 0.22) * tz(), sonZiplama: true });
      sayi.sars = 0; sayi.kur(v);
      st.toplam = v; st.hooks.win({ total: v });
    });
  }
  // the number changes in the book's order: each change waits for its own flight AND the change before it
  function sirala(p, v, o) { const onceki = st.sira; st.sira = Promise.all([onceki, p]).then(() => sayiGit(v, o)); st.bekleyen.push(st.sira); return st.sira; }
  // a value floats from the touch to the number ("+0.40" in the kit font)
  function deger(p, v, renk) {
    const P = PX(), c = new P.Container(), t = metin('+' + trim(v / 100, 2), 34, renk || 0xffffff, 0x06223a); c.addChild(t);
    c.position.set(p.x, p.y - 20); ust.addChild(c);
    return T(0.16, kk => { c.y = p.y - 20 - 30 * kk; c.scale.set(0.6 + 0.4 * S.ease.back(kk)); })
      .then(() => S.Efekt.uc({ x: c.x, y: c.y }, { x: sayi.view.x, y: sayi.view.y }, { sprite: c, sure: 0.22 * tz(), yay: 0.3, renk: renk || 0x9ff4ff, olcekSon: 0.5, katman: ust }))
      .then(() => { if (!c.destroyed) c.destroy({ children: true }); sfx('count_up'); });
  }
  // a stamp ('×3', '×½'): pops at the touch, then flies into the number
  async function damga(yazi, p, renk, buyuk) {
    const P = PX(), c = new P.Container(); SO.sayac.damga++;
    const t = metin(yazi, buyuk ? 140 : 92, renk || 0xffd23a, 0x2a1400); t.skew.x = -0.12; c.addChild(t);
    c.position.set(p.x, p.y - 40); c.scale.set(0.2); ust.addChild(c); sfx('stamp');
    await T(0.14, kk => { c.scale.set(lerp(0.2, 1.05, S.ease.back(kk))); c.rotation = (1 - kk) * -0.25; });
    await W8(buyuk ? 0.5 : 0.08);
    await S.Efekt.uc({ x: c.x, y: c.y }, { x: sayi.view.x, y: sayi.view.y }, { sprite: c, sure: 0.2 * tz(), yay: 0.2, renk: renk || 0xffd23a, olcekSon: 0.35, katman: ust });
    if (!c.destroyed) c.destroy({ children: true });
  }

  // one flight of the stone: from where it is to the water at skip k (lane x), an arc that gets lower as the throw goes on
  async function uc(kHedef, x1, o) {
    o = o || {}; const t = tas, x0 = t.x, z0 = t.z, z1 = o.z !== undefined ? o.z : zK(kHedef), h0 = t.h, h1 = o.h || 0;
    const yuk = o.yuk !== undefined ? o.yuk : 0.34 * (1 - kHedef / 32);
    const sure = (o.sure || 0.4 * (1 - kHedef * 0.009)) * Math.max(0.6, Math.min(1.4, (z1 - z0) / L.D));
    t.durum = 'ucus';
    await T(sure, (kk, raw) => { const r = raw === undefined ? kk : raw; t.z = lerp(z0, z1, r); t.x = lerp(x0, x1, S.ease.sine(r)); t.h = lerp(h0, h1, r) + yuk * 4 * r * (1 - r); }, S.ease.lin);
    t.z = z1; t.x = x1; t.h = h1;
  }
  // the touch: ripple rings, a crown of droplets, a cyan flash
  function dokun(x, z, guc) {
    guc = guc || 1; const p = pr(x, z, 0);
    halka(x, z, { r1: 0.5 * guc, sure: 0.9, a: 0.95, kal: 0.028 });
    W8(0.08).then(() => halka(x, z, { r1: 0.32 * guc, sure: 0.75, a: 0.7, kal: 0.02 }));
    const sp = nesne('props/splash', x, z + 0.01, L.SICRA_W * guc, { kind: 'sicra', ay: 0.85 }); sp.olcek = 0.3;
    T(0.32, kk => { sp.olcek = 0.3 + 0.9 * S.ease.out(kk); sp.alfa = 1 - kk * kk; }).then(() => nesneSil(sp));
    S.Efekt.patlat('kivilcim', p.x, p.y, { adet: Math.round(8 * guc), renk: [0xcff8ff, 0x7fe6ff], hiz: [120, 320], yon: -90, yayilim: 120, olcek: [0.15, 0.3], omur: [0.25, 0.45], yercekimi: 900, katman: S.katman.efekt });
    SO.sayac.sekis++;
  }
  function basla(hooks) { if (st.basladi) return; st.basladi = true; hooks.spinStart({ first: true, free: false }); }

  const OLAY = {
    // the throw: the lake back at the shore if the last throw went out; the stone leaves the pile in a whip and flies
    async atis(e, sonraki, hooks) {
      basla(hooks);
      if (st.sifirla) { SO.sayac.gecis++; await S.Efekt.gecis.silme({ yon: 'asagi', renk: 0x050b1a, sure: 0.2 * tz(), acSure: 0.26 * tz(), orta: () => dunyaSifirla() }); }
      if (st.ozel && hooks.bonusStart) await hooks.bonusStart({ kind: st.mod, spins: 1 });
      durum.ozel = st.ozel ? st.mod : null; durum.can = e.can;
      sayi.kur(0); izHedef(0); k.nisan.clear();
      if (st.mod === 'lantern') { fenerGoster(e.can); diz(); }
      if (st.ozel) { S.Efekt.gecis.renk(st.mod === 'moon' ? 0xffe0a0 : 0xffb070, { guc: 0.06, vinyet: 0.35, sure: 0.4 }); if (root.Ses && root.Ses.muzik) root.Ses.muzik('bonus'); }
      // the whip: the stone lifts off the stack, swings back a little, then out over the water
      const t = tas, y = cam.yigin, a = { x: t.view.x, y: t.view.y, s: t.view.scale.x };
      t.durum = 'gecis'; sfx('throw');
      await T(0.14, kk => { t.view.position.set(a.x + 18 * kk, a.y - 10 * kk); t.sp.rotation = 0.08 + 0.5 * kk; }, S.ease.out);
      dunya.addChild(t.view); t.x = seritX(1) + 0.55; t.z = cam.z + 0.55; t.h = 0.55; t.don = 0;
      const b = pr(t.x, t.z, t.h), bs = L.TAS_W * b.s / t.sp.texture.width;
      await T(0.12, kk => { t.view.position.set(lerp(a.x + 18, b.x, kk), lerp(a.y - 10, b.y, kk)); t.view.scale.set(lerp(a.s, bs, kk)); }, S.ease.inOut);
      t.durum = 'ucus'; t.golge.visible = true; sayi.view.visible = true;
      t.iz = S.Efekt.iz({ renk: st.mod === 'moon' ? 0xffe6a0 : 0x9ff4ff, kalinlik: 10, uzunluk: 0.22, katman: S.katman.efekt });
      if (y) void y;
      st.serit = 1;
    },
    // a new stretch: the banner, the track lights its stop
    async bolum(e) {
      durum.bolum = e.s; SO.sayac.bolum++;
      if (e.s > 0) { sfx('stretch'); bantGoster(e.s); }
      iz.ikon[e.s].isik.alpha = 0.9; T(0.3, kk => { iz.ikon[e.s].scale.set(1 + 0.35 * Math.sin(Math.PI * kk)); });
    },
    // one skip
    async sekis(e) {
      const x1 = seritX(st.serit);
      await uc(e.k, x1);
      dokun(x1, zK(e.k), e.tur === 'altin' ? 1.3 : 1);
      sfx('skip', { n: Math.min(e.k, 19) });
      izHedef((e.k + 1) / (L.N + 1));
      const p = pr(x1, zK(e.k), 0), z = zK(e.k);
      SO.sayac[e.tur] = (SO.sayac[e.tur] || 0) + 1;
      if (e.tur === 'su') { sirala(deger(p, e.deger, 0xcff8ff), e.x); return; }
      if (e.tur === 'nilufer') {
        const n = nesne('props/lily', x1 + 0.02, z + 0.02, L.NIL_W, { kind: 'nilufer', ay: 0.8 }); n.olcek = 0.1; n.z0 = -1;
        sfx('lily');
        T(0.32, kk => { n.olcek = 0.1 + 0.9 * S.ease.back(kk); });
        S.Efekt.patlat('koz', p.x, p.y - 10, { adet: 10, renk: [0xffb6e0, 0xfff0f8], hiz: [40, 140], yon: -90, yayilim: 140, olcek: [0.15, 0.3], omur: [0.5, 0.9], katman: S.katman.efekt });
        const h = spr('yumusak'); h.tint = 0xff9ad0; h.blendMode = 'add'; h.alpha = 0.8; n.v.addChildAt(h, 0); h.y = -n.v.texture.height * 0.35; h.scale.set(4);
        T(0.6, kk => { h.alpha = 0.8 * (1 - kk) + 0.25 * kk; });
        sirala(W8(0.12).then(() => deger(p, e.deger, 0xffd0ec)), e.x, { pop: e.deger >= 300 });
        return;
      }
      if (e.tur === 'altin') {
        const n = nesne('props/lily-gold', x1 + 0.02, z + 0.02, L.ALTIN_W, { kind: 'altin', ay: 0.8 }); n.olcek = 0.1;
        sfx('gold_lily');
        T(0.36, kk => { n.olcek = 0.1 + 0.9 * S.ease.back(kk); });
        const isin = S.Efekt.isinlar(p.x, p.y - 20, { adet: 12, yaricap: 260, renk: 0xffd060, alfa: 0.35, katman: S.katman.efekt, sure: 1.1 });
        S.Efekt.patlat('isilti', p.x, p.y - 20, { adet: 16, renk: [0xffe080, 0xffffff], katman: S.katman.efekt });
        halka(x1, z, { r1: 0.9, sure: 0.8, a: 1, renk: 0xffd870, kal: 0.04 });
        S.Efekt.sarsinti(5, 0.25, { hedef: S.katman.sahne });
        void isin;
        sirala(damga('×' + e.deger, p, 0xffd23a, e.deger >= 5), e.x, { pop: true, sure: 0.35 });
        return;
      }
      if (e.tur === 'saz') {
        // the reeds spring up around the touch; the stone scrapes through them (a wobble), the number drops
        const n = nesne('props/reeds', x1, z + 0.05, L.SAZ_W, { kind: 'saz', ay: 0.92, salin: 1 }); n.olcek = 0.2; n.z0 = 1;
        sfx('reeds');
        T(0.22, kk => { n.olcek = 0.2 + 0.8 * S.ease.back(kk); });
        T(0.4, kk => { n.v.rotation = Math.sin(kk * Math.PI * 4) * 0.12 * (1 - kk); });
        S.Efekt.patlat('toz', p.x, p.y - 30, { adet: 6, renk: [0x6a8a4a, 0x9ab87a], olcek: [0.2, 0.4], hiz: [60, 160], katman: S.katman.efekt });
        sirala(damga('×½', p, 0x9fd0ff), e.x, { asagi: true, sure: 0.3 });
        return;
      }
      if (e.tur === 'dalga') {
        // a wave rolls in from the side and pushes the stone onto another line (the next flight goes there)
        const yan = e.serit > st.serit ? -1 : 1, n = nesne('props/wave', x1 + yan * 0.9, z + 0.1, L.DALGA_W, { kind: 'dalga', ay: 0.85 }); n.olcek = 0.4;
        if (yan > 0) n.v.scale.x *= -1;
        sfx('wave');
        T(0.4, kk => { n.x = x1 + yan * lerp(0.9, 0.15, S.ease.out(kk)); n.olcek = 0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, kk * 1.3)); n.alfa = 1 - kk * kk; }).then(() => nesneSil(n));
        st.serit = e.serit;
        return;
      }
      if (e.tur === 'kaya') {
        const n = nesne('props/rock', x1, z + 0.03, L.KAYA_W, { kind: 'kaya', ay: 0.8 }); n.olcek = 0.3;
        sfx('rock');
        T(0.18, kk => { n.olcek = 0.3 + 0.7 * S.ease.back(kk); });
        S.Efekt.patlat('kivilcim', p.x, p.y - 12, { adet: 8, renk: [0xffffff, 0xcfe0ff], hiz: [160, 380], yon: -90, yayilim: 160, katman: S.katman.efekt });
        tas.h = 0.06;
      }
    },
    // the stone sinks at skip k; with lanterns left, a spark lifts it back up and the throw goes on
    async bat(e, sonraki, hooks) {
      const x1 = seritX(st.serit), z1 = zK(e.k) - 0.25;
      await uc(e.k, x1, { z: z1, yuk: 0.2 });
      const t = tas, p = pr(x1, z1, 0);
      sfx('sink'); SO.sayac.bat++;
      halka(x1, z1, { r1: 0.35, sure: 1.2, a: 0.8, kal: 0.02 });
      S.Efekt.patlat('kivilcim', p.x, p.y, { adet: 5, renk: [0xcff8ff, 0x7fe6ff], hiz: [60, 160], yon: -90, yayilim: 60, olcek: [0.12, 0.2], omur: [0.2, 0.35], katman: S.katman.efekt });
      t.durum = 'batti'; if (t.iz) { t.iz.bitir(); t.iz = null; }
      await T(0.38, kk => { t.h = -0.25 * kk; t.view.alpha = 1 - kk; t.sp.rotation = kk * 0.9; });
      // bubbles
      for (let i = 0; i < 3; i++) W8(0.15 + i * 0.22).then(() => halka(x1 + rnd(-0.05, 0.05), z1, { r1: 0.12, sure: 0.6, a: 0.6, kal: 0.012 }));
      durum.can = e.can;
      if (e.can > 0) {
        // the lantern on the strip goes out; its spark flies to the water and lifts the stone back up
        SO.sayac.fener++;
        const f = fenerler.l.filter(c => c.yandi).pop();
        if (f) {
          f.yandi = false; sfx('lantern');
          const a = ust.toLocal(f.toGlobal({ x: 0, y: 0 }));
          T(0.3, kk => { f.s.tint = lerp(255, 80, kk) << 16 | lerp(255, 80, kk) << 8 | lerp(255, 110, kk); f.h.alpha = 0.7 * (1 - kk); });
          const top = spr('yumusak'); top.tint = 0xffc060; top.blendMode = 'add'; top.scale.set(0.8);
          await S.Efekt.uc(a, { x: p.x, y: p.y }, { sprite: top, sure: 0.4 * tz(), yay: 0.4, renk: 0xffb050, katman: ust });
          top.destroy();
        }
        halka(x1, z1, { r1: 0.6, sure: 0.8, a: 1, renk: 0xffc070, kal: 0.03 });
        S.Efekt.patlat('koz', p.x, p.y, { adet: 14, renk: [0xffc070, 0xfff0c0], hiz: [80, 220], yon: -90, yayilim: 80, katman: S.katman.efekt });
        t.view.alpha = 1; t.durum = 'ucus';
        await T(0.3, kk => { t.h = lerp(-0.2, 0.25, S.ease.out(kk)); });
        t.iz = S.Efekt.iz({ renk: 0xffc070, kalinlik: 10, uzunluk: 0.22, katman: S.katman.efekt });
      }
      void hooks; void sonraki;
    },
    // the Moon Bell: the stone runs up the moon path, strikes the bell under the old arch, the lake lights up
    async can(e) {
      SO.sayac.can++; izHedef(1);
      const kz = Z_KEMER(), kemer = k.kemer, bellH = 0.72 * (L.KEMER_W * kemer.v.texture.height / kemer.v.texture.width);
      sfx('bell_run');
      await uc(L.N, 0, { z: kz - 0.04, h: bellH, yuk: 0.5, sure: 0.75 });
      const p = pr(0, kz, bellH);
      sfx('bell');
      if (tas.iz) { tas.iz.bitir(); tas.iz = null; }
      T(0.9, kk => { kemer.v.rotation = Math.sin(kk * Math.PI * 5) * 0.04 * (1 - kk); });
      tas.durum = 'batti'; T(0.4, kk => { tas.view.alpha = 1 - kk; tas.h = bellH * (1 - kk); });
      S.Efekt.gecis.parlama({ renk: 0xfff2c8 });
      S.Efekt.sokHalkasi(p.x, p.y, { yaricap: 520, renk: 0xfff0b0, sure: 0.8, katman: S.katman.efekt });
      S.Efekt.isinlar(p.x, p.y, { yaricap: 700, renk: 0xffd890, alfa: 0.3, katman: S.katman.efekt, sure: 2.4 });
      for (let i = 0; i < 4; i++) W8(i * 0.12).then(() => halka(0, kz - 0.2, { r1: 2.4 + i * 0.6, sure: 1.6, a: 0.9, renk: 0xffe2a0, kal: 0.05 }));
      T(1.2, kk => { k.kemerHale.alpha = 0.5 + 0.5 * Math.sin(Math.PI * kk); });
      S.Efekt.sarsinti(14, 0.6, { hedef: S.katman.sahne });
      await sirala(damga('×' + e.carpan, { x: p.x, y: p.y }, 0xffe080, true), e.x, { pop: true, sure: 0.6 });
    },
    async wincap(e, sonraki, hooks) { st.tavan = true; await st.sira; return sayiZincir(() => { st.toplam = e.win; sayi.kur(e.win); hooks.wincap({ win: e.win }); S.Efekt.sarsinti(12, 0.5, { hedef: S.katman.sahne }); }); },
    // the end of the throw: the lake's own total scene (bought rounds, and every round at or over the big-win line), then final
    async finalWin(e, sonraki, hooks) {
      while (st.bekleyen.length) await Promise.all(st.bekleyen.splice(0));
      await st.zincir;
      if (st.toplam !== e.win && !st.tavan) { sayi.kur(e.win); st.toplam = e.win; }
      hooks.spinEnd({ win: e.win, total: e.win });
      const x = e.win / 100 / (st.maliyet || 1), kutla = st.ozel || st.tavan || x >= SO.esikler.big;
      if (kutla && hooks.bonusEnd) await hooks.bonusEnd({ kind: st.ozel ? st.mod : 'gol', win: e.win, total: e.win, capped: !!st.tavan });
      else if (e.win > 0) kucukKutla(e.win);
      await hooks.final({ win: e.win });
    },
  };
  // a small win: the number pulses, a few sparks, the ring of light under it
  function kucukKutla(v) {
    sfx(v >= 500 ? 'win_mid' : 'win_small');
    T(0.4, kk => { sayi.ek = 1 + 0.25 * Math.sin(Math.PI * kk); }).then(() => { sayi.ek = 1; });
    S.Efekt.patlat('isilti', sayi.view.x, sayi.view.y, { adet: 10, renk: [0x9ff4ff, 0xffffff], katman: S.katman.efekt });
  }

  // the lake back at the shore: the camera at the start, the stone on its stack, fresh decor
  function dunyaSifirla() {
    for (let i = nesneler.length - 1; i >= 0; i--) nesneSil(nesneler[i]);
    for (const r of halkalar) r.g.destroy(); halkalar.length = 0;
    cam.z = 0; cam.x = 0; dekorZ = 0; durum.bolum = 0; durum.ozel = null;
    sabitKur(); dekorUret();
    for (const p of parilti) { p.z = rnd(0.6, 30); p.x = rnd(-0.5, 0.5) * (0.5 + p.z * 0.06); }
    tas.view.alpha = 1; if (tas.iz) { tas.iz.bitir(); tas.iz = null; }
    tasYigina(); fenerler.view.visible = false;
    if (sayi) { sayi.kur(0); sayi.view.visible = false; }
    if (iz) { izHedef(0); izAdim(0, true); iz.ikon.forEach(c => { c.isik.alpha = 0; c.scale.set(1); }); }
    S.Efekt.renkKatmani().sifirla(0.01);
    projeksiyon(); nisanCiz();
  }

  /* oynat(round, hooks, ctx): plays one round's events in order. round.events is the engine's book. */
  async function oynat(round, hooks, ctx) {
    const ev = round.events || [], E = root.Motor, mod = round.mode || (ctx && ctx.mode) || 'strong', M = (E && E.MODES && E.MODES[mod]) || {};
    const sifirla = !!(st && st.bitti);
    st = { bekleyen: [], sira: Promise.resolve(), toplam: 0, basladi: false, tavan: false, slam: false, gec: false, hooks, zincir: Promise.resolve(), ctx: ctx || {}, sifirla,
      tz: 1 / (TEMPO[mod] || 1), maliyet: M.cost || 1, mod, ozel: !!M.ozel, serit: 1 };
    if (!M.ozel) durum.atis = mod;
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false); SO.zaman = [];
    try {
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i], h = OLAY[e.type]; say(e.type); const t0 = S.saat.game;
        if (h) await h(e, ev[i + 1], hooks); else console.warn('sahne-oyun: no handler for event "' + e.type + '"');
        SO.zaman.push([e.type === 'sekis' ? e.tur : e.type, Math.round(S.saat.game - t0)]);
      }
    } finally {
      st.bitti = true;
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false);
      if (tas.iz) { tas.iz.bitir(); tas.iz = null; }
      if (st.ozel) { S.Efekt.renkKatmani().sifirla(0.5); if (root.Ses && root.Ses.muzik) root.Ses.muzik('base'); }
      st.tz = 1;
      // the next throw starts from the shore: the stone comes back to its stack at once (the lake resets under a wipe on the next throw)
      if (tas.durum !== 'yigin') { tas.view.alpha = 0; tasYigina(); TA(0.4, kk => { tas.view.alpha = kk; }); }
    }
  }

  // ===================================================================================================================
  // 6. the lake's own scenes for the kit's intro and total (ui-core 0.3.1 / 0.3.3)
  // ===================================================================================================================
  let sahneUst = null;
  function sahneTemizle(hemen) {
    const s = sahneUst; sahneUst = null; if (!s) return Promise.resolve();
    const kapat = () => { for (const h of s.tut) { try { h.kapat ? h.kapat(0.3) : h.durdur && h.durdur(); } catch (e) { /* gone */ } } if (!s.v.destroyed) s.v.destroy({ children: true }); };
    if (hemen) { kapat(); return Promise.resolve(); }
    return TA(0.35, kk => { s.v.alpha = 1 - kk; }).then(kapat);
  }
  function baslikSp(ad, genis) {
    const s = spr(ad); const f = cam.f; s.scale.set(Math.min(f.w * genis / s.texture.width, f.h * 0.22 / s.texture.height)); return s;
  }
  // the bought round opens: the lanterns rise over the lake / the moon path lights up; the painted name drops in
  async function girisSahnesi(c) {
    SO.sayac.giris++;
    await sahneTemizle(true);
    const P = PX(), v = new P.Container(), f = cam.f, tut = []; sahneUst = { v, tut }; ust.addChild(v);
    const ay = c.kind === 'moon', ad = ay ? 'ui/title-moon' : 'ui/title-lantern';
    const kar = new P.Graphics().rect(S.yerlesim.gorunen.x, S.yerlesim.gorunen.y, S.yerlesim.gorunen.w, S.yerlesim.gorunen.h).fill({ color: 0x020612, alpha: 0.5 }); v.addChild(kar);
    const b = baslikSp(ad, 0.7); b.position.set(cam.cx, f.y + f.h * 0.36); v.addChild(b);
    const kalan = [];
    if (ay) {
      tut.push(S.Efekt.isinlar(k.ayX, k.ayY, { adet: 16, yaricap: 900, renk: 0xffe0a0, alfa: 0.3, katman: S.katman.efekt }));
      for (let i = 0; i < 7; i++) { const z = cam.z + 1.6 + i * 1.7, n = nesne('props/lily-gold', (i % 2 ? 0.2 : -0.2), z, L.ALTIN_W * 0.9, { kind: 'giris' }); n.olcek = 0; kalan.push([n, i]); }
    } else {
      for (let i = 0; i < 3; i++) { const s = spr('props/lantern'); s.scale.set(f.h * 0.2 / s.texture.height); s.position.set(cam.cx + (i - 1) * f.w * 0.2, f.y + f.h * 0.78); s.alpha = 0;
        const h = spr('yumusak'); h.tint = 0xffa040; h.blendMode = 'add'; h.scale.set(3); h.alpha = 0; h.position.copyFrom(s.position); v.addChild(h, s); kalan.push([s, i, h]); }
    }
    let atla = false; c.atla && c.atla(() => { atla = true; });
    const son = () => { b.alpha = 1; b.scale.set(b.scale.x); for (const [n, , h] of kalan) { if (ay) n.olcek = 1; else { n.alpha = 1; n.y = f.y + f.h * 0.66; h.alpha = 0.7; h.y = n.y; } } };
    if (c.hizli) { son(); return; }
    sfx(ay ? 'moon_path' : 'lantern_night');
    b.alpha = 0; const b0 = b.scale.x;
    TA(0.5, kk => { if (atla) return; b.alpha = kk; b.scale.set(b0 * lerp(1.3, 1, S.ease.back(kk))); });
    for (const [n, i, h] of kalan) {
      if (atla) break;
      await S.wait(0.18);
      if (ay) { TA(0.35, kk => { n.olcek = S.ease.back(kk); }); halka(n.x, n.z, { r1: 0.7, sure: 0.9, renk: 0xffd870, ortam: true }); sfx('gold_lily', { vol: 0.5 }); }
      else { sfx('lantern', { vol: 0.7 }); TA(0.5, kk => { n.alpha = kk; n.y = f.y + f.h * lerp(0.78, 0.66, S.ease.out(kk)); h.alpha = 0.7 * kk; h.y = n.y; }); }
    }
    await S.wait(atla ? 0 : 0.35);
    son();
    sahneUst.giris = kalan.filter(x => ay).map(x => x[0]);
  }
  async function girisBitti() {
    const s = sahneUst; if (s && s.giris) for (const n of s.giris) T(0.3, kk => { n.alfa = 1 - kk; }).then(() => nesneSil(n));
    await sahneTemizle(false);
  }
  // the total: the whole lake lights up (the moon flares, rays, lanterns of light rise off the water), the painted title on top;
  // the kit's counted amount sits under the title (ctx.yer)
  async function sayimSahnesi(tur, c) {
    SO.sayac.sayim++; SO.sayac.kutlama++;
    await sahneTemizle(true);
    sayi.view.visible = false; sayi.alt.alpha = 0;            // the kit counts the amount here: one number on the screen
    const P = PX(), v = new P.Container(), f = cam.f, tut = []; sahneUst = { v, tut }; ust.addChild(v);
    const x = (c.carpan || 0) / (st ? st.maliyet || 1 : 1);
    const ad = c.capped ? 'ui/title-max' : (st && st.ozel && x < SO.esikler.big) ? 'ui/title-total' : x >= SO.esikler.epic ? 'ui/title-epic' : x >= SO.esikler.mega ? 'ui/title-mega' : x >= SO.esikler.big ? 'ui/title-big' : 'ui/title-total';
    const kar = new P.Graphics().rect(S.yerlesim.gorunen.x, S.yerlesim.gorunen.y, S.yerlesim.gorunen.w, S.yerlesim.gorunen.h).fill({ color: 0x020612, alpha: 0.42 }); v.addChild(kar);
    const b = baslikSp(ad, 0.62); b.position.set(cam.cx, f.y + f.h * 0.34); v.addChild(b);
    if (c.yer) c.yer(clamp((f.y + f.h * 0.56 - S.yerlesim.gorunen.y) / S.yerlesim.gorunen.h, 0.2, 0.85));
    const hizli = c.hizli;
    if (!hizli) {
      tut.push(S.Efekt.isinlar(k.ayX, k.ayY, { adet: 18, yaricap: 1000, renk: 0xffe6b0, alfa: 0.32, katman: S.katman.efekt }));
      tut.push(S.Efekt.isinlar(b.x, b.y, { adet: 12, yaricap: 520, renk: 0x9ff4ff, alfa: 0.22, katman: S.katman.efekt }));
      const y = S.Efekt.yayici('koz', { x: cam.cx, y: f.y + f.h * 0.9, alan: [f.w * 0.9, 40], oran: 26 + Math.min(60, x), renk: [0xffd890, 0x9ff4ff], olcek: [0.18, 0.4], omur: [2, 3.6], hiz: [60, 160], yon: -90, yayilim: 30, katman: S.katman.efekt, ambient: true });
      y.baslat(); tut.push({ durdur: () => y.durdur() });
      for (let i = 0; i < 5; i++) S.wait(i * 0.2).then(() => halka(rnd(-1.2, 1.2), cam.z + rnd(2, 6), { r1: 1.6, sure: 1.8, renk: 0xffe2a0, ortam: true, a: 0.8, kal: 0.03 }));
      sfx(c.capped ? 'max_win' : 'total');
      const b0 = b.scale.x; b.alpha = 0;
      let atla = false; c.atla && c.atla(() => { atla = true; b.alpha = 1; b.scale.set(b0); });
      await TA(0.55, kk => { if (atla) return; b.alpha = kk; b.scale.set(b0 * lerp(1.5, 1, S.ease.back(kk))); });
      // the title breathes while the kit counts
      const dur = S.every(() => { if (b.destroyed) return; b.scale.set(b0 * (1 + 0.025 * Math.sin(S.saat.ambient / 1000 * 3))); });
      tut.push({ durdur: dur });
      if (c.sayim) c.sayim((a, bitti) => { if (bitti && !b.destroyed) { S.Efekt.patlat('isilti', b.x, b.y, { adet: 24, renk: [0xffe080, 0xffffff], katman: S.katman.efekt, ambient: true }); } });
    }
  }
  async function sayimBitti() { await sahneTemizle(false); }

  // ---- what the shell tells the stage ----
  function slam() { if (!st || st.slam) return; st.slam = true; S.saat.slam(true); }
  function skip() { if (!st || !st.ozel) return; st.gec = true; S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; durum.hizli = !!quick; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 3.6 : durum.turbo === 1 ? 2.1 : durum.hizli ? 1.5 : 1)); }
  function bosta(d) { if (d === 'bosta' || d === undefined) nisanCiz(); }
  // the player picked a throw: the stone on the stack gives a little hop, the aim dots pulse
  function secim(mod) {
    durum.atis = mod;
    if (!durum.mesgul && tas && tas.durum === 'yigin') { const y0 = tas.ekranY; TA(0.3, kk => { tas.ekranY = y0 - 14 * Math.sin(Math.PI * kk); }).then(() => { tas.ekranY = y0; }); sfx('select_stone', { vol: 0.6 }); }
  }
  // the stone and the number in CSS px (tests compare them with the free area)
  function kutu() {
    const Y = S.yerlesim; if (!Y || !tas || !S.app) return null;
    const kb = tas.view.getBounds(), cv = S.app.canvas, cr = cv.getBoundingClientRect(), host = document.querySelector('[data-ui="root"]'), hr = host ? host.getBoundingClientRect() : cr;
    const kx = cv.clientWidth / S.app.screen.width, ky = cv.clientHeight / S.app.screen.height, dx = cr.left - hr.left, dy = cr.top - hr.top;
    const nb = sayi.view.getBounds();
    return { x: kb.x * kx + dx, y: kb.y * ky + dy, w: kb.width * kx, h: kb.height * ky,
      sayi: { x: nb.x * kx + dx, y: nb.y * ky + dy, w: nb.width * kx, h: nb.height * ky, gorunur: sayi.view.visible }, pencere: [cv.clientWidth, cv.clientHeight] };
  }
  function logoAc() { if (!logoSp || logoSp.alpha > 0) return; TA(0.45, kk => { logoSp.alpha = kk; }, S.ease.out); }

  Object.assign(SO, { logoAc, yukle, yerlestir, oynat, slam, skip, hiz, bosta, secim, kutu, OLAY, fmtX, girisSahnesi, girisBitti, sayimSahnesi, sayimBitti, L, pr });
  Object.defineProperties(SO, { durum: { get: () => durum }, tas: { get: () => tas }, sayi: { get: () => sayi }, kamera: { get: () => cam }, nesneler: { get: () => nesneler }, iz: { get: () => iz } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
