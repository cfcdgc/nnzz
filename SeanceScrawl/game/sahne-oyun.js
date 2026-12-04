/* sahne-oyun.js — Seance Scrawl's stage (AsteraWorks Burst, verb ASK): one PixiJS canvas on the shared stage core (game/sahne/).
   A candle-lit parlour: a painted talking board on the table, the three spirits in oval portraits on the wall (they ARE the
   choice), the grandfather clock with the MIDNIGHT plaque (the special round), and Madame, the medium, who stamps every answer
   that pays at least the bet. The planchette is held by the called spirit's ghostly hands and writes the answer in chalk.
     1. SahneOyun.yukle()      Sahne.kur + the art (game/assets/art, art/tools/kes-hepsi.py) + the room's life (curtains, sconce
                               light, dust, mist, a bat now and then, breathing portraits, the clock's hands, Madame's idle)
     2. SahneOyun.yerlestir()  the composition (land 1280 x 600, port 720 x 1000) is fitted into the free area of the shell
     3. SahneOyun.oynat()      the book -> zaman.js timeline (planchette keyframes + effects), played on the game clock;
                               the shell's hooks (spinStart, win, wincap, spinEnd, final, ozelTur, ozelTurBitti)
   The stage never touches the bar, the balance or a card.                                                                  */
(function (root) {
  'use strict';
  const S = root.Sahne, Z = root.Zaman, Q = new URLSearchParams(root.location ? root.location.search : '');
  const PX = () => root.PIXI;
  const HIZ = Math.max(0.1, +(Q.get('sahneHiz') || 1));
  const TAU = Math.PI * 2;
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const FONT = 'AW Archivo';
  const SOSYAL = Q.get('social') === 'true';
  const RENK = { granny: 0x5fd1b4, twins: 0xb48cf0, poltergeist: 0xff7a3d, midnight: 0x49e07a };
  const ADLAR = { granny: 'GRANNY', twins: 'THE TWINS', poltergeist: 'POLTERGEIST' };
  const RUHLAR = ['granny', 'twins', 'poltergeist'];
  const EL = { granny: 'granny', twins: 'twins', poltergeist: 'polter', midnight: 'granny' };
  const DOKULAR = ['room', 'board', 'planchette', 'logo', 'clock', 'plaque', 'frame-oval', 'candle-a', 'candle-b', 'flame', 'curtain-l', 'curtain-r',
    'spirit-granny', 'spirit-twins', 'spirit-polter', 'hand-granny-l', 'hand-granny-r', 'hand-twins-l', 'hand-twins-r', 'hand-polter-l', 'hand-polter-r',
    'madame-body', 'madame-arm', 'head-calm', 'head-trance', 'head-startled', 'head-delighted', 'stamp-red', 'stamp-gold', 'mist', 'dust-red', 'sparkle',
    'glow', 'cartouche', 'mark-yes', 'mark-no', 'mark-goodbye', 'mark-moon', 'mark-seal', 'chalk-dot', 'chalk-x', 'chalk-dust']
    .concat('0123456789'.split('').map(d => 'mark-' + d), '0123456789'.split('').map(d => 'chalk-' + d));
  const EFEKT_DOKU = /^(yumusak|yildiz|kivilcim|duman|halka|halkaGenis|isin|bant|iz|yarasa)$/;
  const tex = ad => (EFEKT_DOKU.test(ad) ? S.Efekt.doku(ad) : S.doku.al(ad));
  const spr = (ad, ax, ay) => { const s = new (PX().Sprite)(tex(ad)); s.anchor.set(ax === undefined ? 0.5 : ax, ay === undefined ? 0.5 : ay); return s; };
  const sfx = (ad, o) => S.sfx(ad, o);
  const guard = fn => (a, b) => { try { fn(a, b); } catch (er) { if (!/null|destroyed/i.test(String(er && er.message))) throw er; } };
  const T = (sn, fn, e) => S.tween(sn, guard(fn), e);
  const TA = (sn, fn, e) => S.tween(sn, guard(fn), e, { ambient: true });
  const W8 = sn => S.wait(sn);
  const metin = (s, boy, renk, kontur, agirlik) => {
    const t = new (PX().Text)({ text: s, style: { fontFamily: FONT, fontWeight: agirlik || '800', fontSize: boy, fill: renk === undefined ? 0xfff1d0 : renk,
      stroke: { color: kontur === undefined ? 0x2a1030 : kontur, width: Math.max(3, boy * 0.18), join: 'round' }, letterSpacing: 1 } });
    t.anchor.set(0.5); return t;
  };
  const acik = (c, k) => { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; return (Math.round(lerp(255, r, k)) << 16) | (Math.round(lerp(255, g, k)) << 8) | Math.round(lerp(255, b, k)); };

  const SO = { hazir: false, esikler: { big: 20, mega: 50, epic: 100 },
    sayac: { tur: 0, olay: {}, yaz: 0, sil: 0, evet: 0, muhur: 0, veda: 0, damga: 0, kayma: 0, titreme: 0, secim: 0, yasam: 0, gece: 0 } };
  const durum = { mesgul: false, ruh: 'granny', yon: 'land', turbo: 0, ozel: false, zoom: 0 };
  let st = null, bolge = null, RAKAM = null, ATLAS = null;
  const k = {};                                     // named containers and parts

  // the composition, in its own logical frame (scaled into the free area as one piece)
  const KOMP = {
    land: { w: 1280, h: 600, tahta: { x: 640, y: 300, s: 0.64 }, logo: { x: 125, y: 56, w: 178 },
      portre: { h: 140, yer: [[140, 196], [140, 346], [140, 496]] }, saat: { x: 1150, y: 64, h: 128 }, plaka: { x: 1150, y: 188, w: 128 },
      madam: { x: 1000, alt: 600, s: 0.585 } },
    port: { w: 720, h: 1000, tahta: { x: 360, y: 525, s: 0.56 }, logo: { x: 360, y: 52, w: 160 },
      portre: { h: 150, yer: [[150, 192], [360, 192], [570, 192]] }, saat: { x: 120, y: 830, h: 122 }, plaka: { x: 120, y: 948, w: 130 },
      madam: { x: 486, alt: 1000, s: 0.46 } },
  };

  // ===================================================================================================================
  // load
  // ===================================================================================================================
  async function yukle(o, ilerleme) {
    ilerleme = ilerleme || (() => {});
    await S.kur(o.host, { design: { land: [1280, 720], port: [720, 1280] }, arkaRenk: '#1b0f26' });
    S.saat.setSpeed(HIZ);
    ilerleme(0.06);
    try { if (root.document && document.fonts) await Promise.race([document.fonts.load('800 24px "' + FONT + '"'), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* font later */ }
    const r = await fetch('ui/gorunum/boya/rakam.json'); if (!r.ok) throw new Error('not found: ui/gorunum/boya/rakam.json'); RAKAM = await r.json();
    ilerleme(0.12);
    SO.dokular = await S.doku.yukle({ taban: 'assets/art/', dosyalar: DOKULAR });
    await S.doku.yukle({ taban: 'ui/gorunum/boya/', dosyalar: ['rakam'] });
    ATLAS = S.Efekt.sayiAtlas(RAKAM, 'rakam');
    ilerleme(0.85);
    odaKur(); kompKur(); tahtaKur(); portreKur(); saatKur(); madamKur(); perdeKur();
    S.dinle('fit', diz); diz();
    yuzKur(durum.ruh, true);
    S.every(ortamAdim);
    S.every(oyunAdim, { ambient: false });
    yasamKur(); dokunusDinle();
    S.test.kaydet('oyun', () => ({ mesgul: durum.mesgul, ruh: durum.ruh, yon: durum.yon, ozel: durum.ozel, sayac: SO.sayac, kutu: kutu(), sayi: st ? st.toplam : null, son: SO.son || null }));
    ilerleme(1); SO.hazir = true;
  }

  // ===================================================================================================================
  // 1. the room (background plate with parallax, sconce light, window glow, dust, floor mist) and the curtains (front)
  // ===================================================================================================================
  function odaKur() {
    const P = PX();
    k.oda = new P.Container(); k.oda.label = 'oda'; S.katman.arka.addChild(k.oda);
    k.odaSp = spr('room', 0.5, 0.5); k.oda.addChild(k.odaSp);
    k.odaIsik = new P.Container(); k.oda.addChild(k.odaIsik);
    // two sconces painted on the wall (fractions of the room picture) and the moon in the window
    k.aplik = [[0.19, 0.27], [0.81, 0.27]].map(([u, v], i) => {
      const h = spr('yumusak'); h.tint = 0xffc070; h.blendMode = 'add'; h.u = u; h.v = v; h.faz = i * 2.3; k.odaIsik.addChild(h);
      const h2 = spr('yumusak'); h2.tint = 0xffe2a8; h2.blendMode = 'add'; h2.u = u; h2.v = v - 0.02; h2.faz = i * 1.7 + 1; k.odaIsik.addChild(h2);
      return [h, h2];
    });
    k.pencere = spr('yumusak'); k.pencere.tint = 0xcfe8ff; k.pencere.blendMode = 'add'; k.pencere.u = 0.515; k.pencere.v = 0.085; k.odaIsik.addChild(k.pencere);
    // a slow candle-light pool that drifts over the wall (the whole room is alive, never a still plate)
    k.havuz = []; for (let i = 0; i < 3; i++) { const h = spr('yumusak'); h.tint = [0xff9a50, 0xffcf7a, 0xd78cff][i]; h.blendMode = 'add'; h.faz = i * 2.1; h.hz = 0.05 + i * 0.017; k.odaIsik.addChild(h); k.havuz.push(h); }
    // dust motes floating in the candle light
    k.toz = []; for (let i = 0; i < 56; i++) { const t = spr('yumusak'); t.tint = i % 3 ? 0xffe9c0 : 0xffffff; t.blendMode = 'add'; t.ux = Math.random(); t.uy = Math.random(); t.hx = rnd(0.02, 0.06); t.hy = rnd(0.015, 0.05); t.faz = rnd(0, TAU); t.boy = rnd(0.025, 0.06); k.odaIsik.addChild(t); k.toz.push(t); }
  }
  function perdeKur() {
    const P = PX();
    k.perde = new P.Container(); k.perde.label = 'perde'; S.katman.on.addChild(k.perde);
    k.perdeL = spr('curtain-l', 0, 0); k.perdeR = spr('curtain-r', 1, 0); k.perde.addChild(k.perdeL, k.perdeR);
    k.perdeL.salin = S.Efekt.ortam.salinan(k.perdeL, { genlik: 1.6, periyot: 6.4 });
    k.perdeR.salin = S.Efekt.ortam.salinan(k.perdeR, { genlik: 1.4, periyot: 7.3, faz: 1.9 });
  }

  // ===================================================================================================================
  // 2. the composition: wall decor (back), the board (middle), Madame (front)
  // ===================================================================================================================
  function kompKur() {
    const P = PX();
    k.komp = new P.Container(); k.komp.label = 'komp'; S.katman.sahne.addChild(k.komp);
    k.duvar = new P.Container(); k.duvar.label = 'duvar';
    k.tahtaK = new P.Container(); k.tahtaK.label = 'tahta';
    k.onK = new P.Container(); k.onK.label = 'madam';
    k.komp.addChild(k.duvar, k.tahtaK, k.onK);
    k.logo = spr('logo'); k.duvar.addChild(k.logo);
  }

  // ---- the board ----
  const MARK_H = { digit: 88, yes: 78, no: 78, seal: 104, moon: 86, goodbye: 84 };
  function tahtaKur() {
    const P = PX(), b = k.tahtaK;
    // the spirit's colour around the board (rim glow) and the warm light the candles throw on it
    k.kenar = spr('yumusak'); k.kenar.blendMode = 'add'; b.addChild(k.kenar);
    k.golge = spr('yumusak'); k.golge.tint = 0x000000; k.golge.alpha = 0.55; b.addChild(k.golge);
    k.tahta = spr('board'); b.addChild(k.tahta);
    k.cerceve = spr('board'); k.cerceve.blendMode = 'add'; k.cerceve.alpha = 0; b.addChild(k.cerceve);
    k.isikK = new P.Container(); b.addChild(k.isikK);
    k.tahtaIsik = [0, 1].map(i => { const h = spr('yumusak'); h.tint = 0xffd9a0; h.blendMode = 'add'; h.faz = i * 1.9; k.isikK.addChild(h); return h; });
    k.tarama = spr('yumusak'); k.tarama.tint = 0xfff0d0; k.tarama.blendMode = 'add'; k.tarama.alpha = 0; k.isikK.addChild(k.tarama);
    // the marks: each its own sprite (the spirit changes their size and colour), a soft glow under each one
    k.isaretK = new P.Container(); b.addChild(k.isaretK);
    k.isaret = {};
    const yap = (ad, tx, tur) => { const c = new P.Container(), g = spr('yumusak'), s = spr(tx); g.blendMode = 'add'; g.alpha = 0; c.addChild(g, s); c.g = g; c.s = s; c.tur = tur;
      c.taban = MARK_H[tur] / s.texture.height; c.ek = 1; c.vurgu = 0; c.faz = Math.random() * TAU; k.isaretK.addChild(c); return c; };
    for (const d of '0123456789') k.isaret[d] = yap(d, 'mark-' + d, 'digit');
    k.isaret.yes = yap('yes', 'mark-yes', 'yes'); k.isaret.no = yap('no', 'mark-no', 'no'); k.isaret.seal = yap('seal', 'mark-seal', 'seal');
    k.aylar = [0, 1, 2].map(() => yap('.', 'mark-moon', 'moon'));
    k.vedalar = [0, 1].map(() => yap('goodbye', 'mark-goodbye', 'goodbye'));
    // the nail of the Midnight Sitting: a red chalk cross over NO
    k.civi = spr('chalk-x'); k.civi.tint = 0xd8402c; k.civi.alpha = 0; k.isaret.no.addChild(k.civi);
    // the slate: chalk answers (one row, or two halves for the twins), the multiplier written after them, a divider
    k.tebesir = new P.Container(); b.addChild(k.tebesir);
    k.bolucu = new P.Graphics(); k.tebesir.addChild(k.bolucu);
    k.satirlar = [0, 1].map(() => { const c = new P.Container(); k.tebesir.addChild(c); return { view: c, harfler: [], metin: '', ek: null, cx: 0, w: Z.SLATE.w }; });
    k.etiket = metin(SOSYAL ? 'ANSWER  =  × PLAY' : 'ANSWER  =  × BET', 22, 0xe9d3a4, 0x2a1030, '700'); k.etiket.alpha = 0.85; b.addChild(k.etiket);
    k.donus = metin('', 26, 0xd9d2c4, 0x2a1030, '800'); k.donus.alpha = 0; b.addChild(k.donus);
    // candles in the board's top corners (their flames go out on GOODBYE)
    k.mumlar = [[-545, -246, 'candle-a'], [545, -246, 'candle-b']].map(([x, y, ad], i) => {
      const c = new P.Container(); c.position.set(x, y);
      const mum = spr(ad, 0.5, 1); mum.scale.set(118 / mum.texture.height);
      const hale = spr('yumusak'); hale.tint = 0xffb050; hale.blendMode = 'add'; hale.position.set(0, -132);
      const alev = spr('flame', 0.5, 0.9); alev.scale.set(58 / alev.texture.height); alev.position.set(0, -104);
      c.addChild(hale, mum, alev); c.alev = alev; c.hale = hale; c.yanik = 1; c.faz = i * 2.7; c.renk = 0xffffff; b.addChild(c); return c;
    });
    k.damgalar = new P.Container(); b.addChild(k.damgalar);
    // the planchettes (Twins: two) with the spirit's hands
    k.plancK = new P.Container(); b.addChild(k.plancK);
    k.planc = [0, 1].map(i => {
      const c = new P.Container(), gol = spr('yumusak'), p = spr('planchette', 0.5, 0.33), lens = spr('yumusak');
      gol.tint = 0x1a0a10; gol.alpha = 0.45; gol.scale.set(1.2, 0.5); gol.position.set(8, 70);
      p.scale.set(176 / p.texture.width); lens.blendMode = 'add'; lens.alpha = 0; lens.scale.set(0.55);
      c.addChild(gol, p, lens);
      const elL = spr('hand-granny-l', 0.62, 0.18), elR = spr('hand-granny-r', 0.38, 0.18);
      k.plancK.addChild(elL, elR, c);
      return { view: c, p, gol, lens, elL, elR, x: 0, y: Z.REST_Y, hx: 0, hy: Z.REST_Y, egim: 0, i, gorunur: i === 0, yuzer: 0 };
    });
  }

  // ---- the portraits on the wall (the spirit choice) ----
  function portreKur() {
    const P = PX();
    k.portre = RUHLAR.map((ruh, i) => {
      const c = new P.Container(); c.ruh = ruh; c.i = i;
      const ic = new P.Container(), fon = new P.Graphics(), ruhSp = spr('spirit-' + EL[ruh], 0.5, 0.5), sis = spr('mist'), maske = new P.Graphics(), cer = spr('frame-oval');
      const ow = cer.texture.width, oh = cer.texture.height;
      fon.ellipse(0, 6, ow * 0.38, oh * 0.37).fill({ color: 0x150a1c });
      maske.ellipse(0, 6, ow * 0.38, oh * 0.37).fill(0xffffff);
      ruhSp.scale.set(oh * 0.74 / ruhSp.texture.height); ruhSp.y = oh * 0.04;
      sis.tint = RENK[ruh]; sis.blendMode = 'add'; sis.alpha = 0.35; sis.scale.set(ow * 0.9 / sis.texture.width); sis.y = oh * 0.28;
      const isik = spr('yumusak'); isik.tint = RENK[ruh]; isik.blendMode = 'add'; isik.alpha = 0.25; isik.scale.set(ow * 0.0075, oh * 0.0068);
      ic.addChild(fon, isik, ruhSp, sis); ic.mask = maske;
      const hale = spr('yumusak'); hale.tint = RENK[ruh]; hale.blendMode = 'add'; hale.alpha = 0; hale.scale.set(ow * 0.012, oh * 0.0105);
      const ad = metin(ADLAR[ruh], 34, 0xfff1d0, 0x2a1030, '800'); ad.y = oh * 0.47;
      c.addChild(hale, ic, maske, cer, ad);
      Object.assign(c, { ic, ruhSp, sis, isik, cer, hale, ad, oh, faz: i * 1.3, sec: 0 });
      k.duvar.addChild(c); return c;
    });
  }

  // ---- the grandfather clock and the MIDNIGHT plaque (the special round) ----
  function saatKur() {
    const P = PX();
    k.saat = new P.Container(); k.duvar.addChild(k.saat);
    k.saatSp = spr('clock'); k.saat.addChild(k.saatSp);
    const w = k.saatSp.texture.width, h = k.saatSp.texture.height;
    k.kadran = { x: 0, y: -h * 0.5 + h * 0.465, r: w * 0.22 };
    k.ibre = new P.Graphics(); k.saat.addChild(k.ibre);
    k.saatIsik = spr('yumusak'); k.saatIsik.tint = 0x49e07a; k.saatIsik.blendMode = 'add'; k.saatIsik.alpha = 0; k.saatIsik.position.set(k.kadran.x, k.kadran.y); k.saatIsik.scale.set(w * 0.009); k.saat.addChild(k.saatIsik);
    k.saatAci = { akrep: rnd(0, TAU), yelkovan: rnd(0, TAU), hedef: null };
    k.plaka = new P.Container(); k.duvar.addChild(k.plaka);
    k.plakaIsik = spr('yumusak'); k.plakaIsik.tint = 0x49e07a; k.plakaIsik.blendMode = 'add'; k.plakaIsik.alpha = 0.3;
    k.plakaSp = spr('plaque');
    const pw = k.plakaSp.texture.width, ph = k.plakaSp.texture.height;
    k.plakaIsik.scale.set(pw * 0.011, ph * 0.009);
    k.plakaYazi = metin('MIDNIGHT', 30, 0xd8ffd8, 0x0b2a14, '800'); k.plakaYazi.y = ph * 0.12;
    k.plakaFiyat = metin('80×', 30, 0xffe08a, 0x2a1406, '800'); k.plakaFiyat.y = ph * 0.34;
    k.plakaYazi.scale.set(Math.min(1, pw * 0.7 / k.plakaYazi.width));
    k.plaka.addChild(k.plakaIsik, k.plakaSp, k.plakaYazi, k.plakaFiyat);
  }

  // ---- Madame: a cut-out puppet (Sahne.Kukla). The raised stamp arm starts UNDER the shawl (z below the body). ----
  const MADAM = {
    name: 'madame', size: [640, 840], base: [0, 420], fade: 0.14,
    parts: [
      { name: 'body', x: 0, y: 418, size: [479, 373], pivot: [0.5, 1], z: 0, tex: 'madame-body' },
      { name: 'arm', parent: 'body', x: 124, y: -298, size: [249, 508], pivot: [0.24, 0.96], z: -1, tex: 'madame-arm', arc: [-40, 25] },
      { name: 'head', parent: 'body', x: 24, y: -358, size: [204, 231], pivot: [0.42, 0.95], z: 1, tex: 'head-calm', arc: [-10, 10] },
    ],
    layers: {
      breath: { period: 3.8, parts: { body: { sy: 0.012 }, head: { y: -2, lag: 0.1 }, arm: { rot: 1.4, lag: 0.22 } } },
      look: { origin: 'head', range: 420, speed: 6, wander: true, parts: { head: { rot: 3 } } },
    },
    clips: {
      idle: { dur: 4.2, loop: true, tracks: {
        arm: { rot: [[0, 0], [1.1, 3.5], [2.3, -2], [3.3, 2], [4.2, 0]] },
        head: { rot: [[0, 0], [1.4, -2.5], [2.8, 2.5], [4.2, 0]] },
        $root: { y: [[0, 0], [2.1, -3], [4.2, 0]] } } },
      blink: { dur: 0.22, tracks: { head: { tex: [[0, 'head-trance'], [0.14, 'head-calm']] } } },
      trance: { dur: 1.2, loop: true, tracks: {
        head: { tex: [[0, 'head-trance'], [1.2, 'head-trance']], rot: [[0, 0], [0.6, -3.5], [1.2, 0]] },
        arm: { rot: [[0, 0], [0.3, -2.5], [0.6, 1.5], [0.9, -1.5], [1.2, 0]] },
        $root: { y: [[0, 0], [0.6, -2], [1.2, 0]] } } },
      startled: { dur: 0.95, tracks: {
        head: { tex: [[0, 'head-startled'], [0.85, 'head-calm']], rot: [[0, 0], [0.1, -5], [0.5, 1], [0.95, 0]] },
        arm: { rot: [[0, 0], [0.12, 9, 'out'], [0.4, -2], [0.95, 0]] },
        $root: { sy: [[0, 1], [0.07, 0.95], [0.2, 1.04, 'out'], [0.45, 0.99], [0.95, 1]] } } },
      delighted: { dur: 1.3, tracks: {
        head: { tex: [[0, 'head-delighted'], [1.22, 'head-calm']], rot: [[0, 0], [0.22, 5], [0.48, -3.5], [0.78, 2], [1.3, 0]] },
        arm: { rot: [[0, 0], [0.25, -7], [0.6, 4], [0.95, -1.5], [1.3, 0]] },
        $root: { y: [[0, 0], [0.2, 3], [0.42, -7, 'out'], [0.7, 0], [1.3, 0]] } } },
      tsk: { dur: 0.8, tracks: {
        head: { rot: [[0, 0], [0.12, -6], [0.28, 6], [0.44, -5], [0.6, 3], [0.8, 0]] },
        arm: { rot: [[0, 0], [0.2, 3], [0.8, 0]] } } },
      stamp: { dur: 1.2, tracks: {
        arm: { rot: [[0, 0], [0.22, 12, 'out'], [0.42, -32, [0.6, 0, 0.9, 1]], [0.56, -27], [0.74, -31], [1.2, 0, 'inOut']] },
        head: { tex: [[0, 'head-trance'], [0.4, 'head-delighted'], [1.14, 'head-calm']], rot: [[0, 0], [0.22, 3], [0.44, -4], [0.8, 1], [1.2, 0]] },
        $root: { sy: [[0, 1], [0.22, 1.02], [0.44, 0.955], [0.62, 1.015], [0.85, 1]] } },
        events: [[0.42, 'fx', 'stamp']] },
    },
    initial: 'idle',
    states: { idle: { fidgets: [{ clip: 'blink', every: [2.6, 5.2] }] }, trance: { loop: true }, startled: { priority: 2 },
      delighted: { priority: 2 }, tsk: { priority: 1 }, stamp: { priority: 3 } },
  };
  function madamKur() {
    k.madam = S.Kukla.olustur(MADAM, {});
    k.onK.addChild(k.madam.view);
    k.madam.on('fx', e => { if (e && (e.name === 'stamp' || e.ad === 'stamp') && k.damgaBekle) { const f = k.damgaBekle; k.damgaBekle = null; f(); } });
  }

  // ===================================================================================================================
  // 3. layout
  // ===================================================================================================================
  function diz() {
    const Y = S.yerlesim; if (!Y || !k.komp) return;
    const yon = Y.layout === 'port' ? 'port' : 'land'; durum.yon = yon;
    const G = Y.gorunen;
    let f = { x: G.x, y: G.y, w: G.w, h: G.h * (yon === 'port' ? 0.8 : 0.86) };
    if (bolge && bolge.free && bolge.free.w > 0 && bolge.free.h > 0) f = { x: (bolge.free.x - Y.x) / Y.k, y: (bolge.free.y - Y.y) / Y.k, w: bolge.free.w / Y.k, h: bolge.free.h / Y.k };
    // 40 px of air above the bar; the kit's top strip (TOTAL x / BEST) stays clear
    const hava = 40 / (Y.k || 1); f.h -= hava;
    const sr = seritler(Y); if (sr.ust > f.y) { f.h -= sr.ust - f.y; f.y = sr.ust; }
    if (sr.alt < f.y + f.h) f.h = Math.max(f.h * 0.6, sr.alt - f.y);
    SO.f = f;
    const L = KOMP[yon], u = Math.min(f.w / L.w, f.h / L.h);
    k.kompU = u;
    k.komp.scale.set(u); k.komp.position.set(f.x + (f.w - L.w * u) / 2, f.y + (f.h - L.h * u) / 2);
    // room: cover the visible window (+ a margin for the parallax drift)
    const rt = k.odaSp.texture, rs = Math.max(G.w / rt.width, G.h / rt.height) * 1.06;
    k.odaSp.scale.set(rs); k.oda.position.set(G.x + G.w / 2, G.y + G.h / 2); k.oda.taban = { x: k.oda.x, y: k.oda.y };
    const RW = rt.width * rs, RH = rt.height * rs;
    k.odaOlcu = { w: RW, h: RH };
    for (const [h, h2] of k.aplik) { h.position.set((h.u - 0.5) * RW, (h.v - 0.5) * RH); h2.position.set((h2.u - 0.5) * RW, (h2.v - 0.5) * RH); h.r = RW * 0.11; h2.r = RW * 0.045; }
    k.pencere.position.set((k.pencere.u - 0.5) * RW, (k.pencere.v - 0.5) * RH); k.pencere.r = RW * 0.09;
    // curtains: the left and right edges of the window, only a strip shows (never over the portraits)
    const ph = G.h * 1.02, pk = ph / k.perdeL.texture.height, gor = yon === 'port' ? 46 : 70;
    k.perdeL.scale.set(pk); k.perdeR.scale.set(pk);
    k.perdeL.position.set(G.x - Math.max(0, k.perdeL.texture.width * pk - gor), G.y - 6); k.perdeR.position.set(G.x + G.w + Math.max(0, k.perdeR.texture.width * pk - gor), G.y - 6);
    // the board
    const B = L.tahta; k.tahtaK.position.set(B.x, B.y); k.tahtaK.scale.set(B.s); k.tahtaTaban = { x: B.x, y: B.y, s: B.s };
    k.kenar.width = Z.BOARD.w * 1.32; k.kenar.height = Z.BOARD.h * 1.36;
    k.golge.width = Z.BOARD.w * 1.2; k.golge.height = Z.BOARD.h * 1.1; k.golge.position.set(14, 40);
    for (const [i, h] of k.tahtaIsik.entries()) { h.width = 900; h.height = 620; h.taban = { x: i ? 380 : -380, y: -180 }; }
    k.tarama.width = 520; k.tarama.height = 1000;
    const sl = Z.SLATE;
    // the label sits inside the slate's lower left corner (under the board's seal there is no room); 'returns' right of the seal
    k.etiket.anchor.set(0, 0.5); k.etiket.scale.set(0.82); k.etiket.alpha = 0.6; k.etiket.position.set(sl.x + 18, sl.y + sl.h - 17);
    k.donus.position.set(190, sl.y + sl.h + 34);
    // the logo
    const lg = L.logo; k.logo.scale.set(lg.w / k.logo.texture.width); k.logo.position.set(lg.x, lg.y);
    // portraits
    for (const [i, c] of k.portre.entries()) { const [x, y] = L.portre.yer[i]; c.position.set(x, y); c.scale.set(L.portre.h / c.oh); c.taban = c.scale.x; }
    // clock + plaque
    k.saat.scale.set(L.saat.h / k.saatSp.texture.height); k.saat.position.set(L.saat.x, L.saat.y);
    k.plaka.scale.set(L.plaka.w / k.plakaSp.texture.width); k.plaka.position.set(L.plaka.x, L.plaka.y);
    // Madame: the body's left edge on the board's right rim (land) / under the board's right corner (port)
    const M = L.madam, ms = M.s; k.madam.boyut(MADAM.size[0] * ms, MADAM.size[1] * ms);
    k.madam.view.position.set(M.x + 240 * ms, M.alt - 418 * ms);
    plakaGoster();
    kenarVurgu();
    if (S.MANUAL) S.step(0);
  }
  function yerlestir(b) { bolge = b || bolge; diz(); }
  // the kit's strips (live TOTAL x / BEST, jurisdiction line) in design units: those in the upper half push the stage down,
  // those in the lower half (the AW Burst skin puts TOTAL x / BEST right over the bar) lift its floor
  function seritler(Y) {
    const o = { ust: 0, alt: Infinity };
    if (typeof document === 'undefined') return o;
    for (const ad of ['canli', 'jur']) {
      const el = document.querySelector('[data-ui="' + ad + '"]');
      if (!el || !el.getClientRects().length || el.hidden) continue;
      const r = el.getBoundingClientRect(), host = el.closest('[data-ui="root"]'), hr = host ? host.getBoundingClientRect() : { top: 0, height: innerHeight };
      if (r.height <= 0) continue;
      const ust = (r.top - hr.top - Y.y) / Y.k, alt = (r.bottom - hr.top - Y.y) / Y.k;
      if (r.top - hr.top < (hr.height || innerHeight) * 0.5) o.ust = Math.max(o.ust, alt + 4); else o.alt = Math.min(o.alt, ust - 4);
    }
    return o;
  }
  function plakaGoster() {
    let kapali = false; try { const KS = root.Kabuk && root.Kabuk.son; kapali = !!(KS && KS.test && KS.test.S && KS.test.S.J && KS.test.S.J.disabledBuyFeature); } catch (e) { /* no shell */ }
    k.plaka.visible = !kapali;
  }
  // the board rim in the spirit's colour (kit frame glow in the effect layer, rebuilt on every fit)
  function kenarVurgu() {
    if (k.vurgu) { try { k.vurgu.yokEt(); } catch (e) { /* gone */ } k.vurgu = null; }
    if (!k.tahta || !S.Efekt.hucreVurgu) return;
    const a = gp(k.tahtaK, -Z.BOARD.w / 2 + 8, -Z.BOARD.h / 2 + 8), b = gp(k.tahtaK, Z.BOARD.w / 2 - 8, Z.BOARD.h / 2 - 8);
    k.vurgu = S.Efekt.hucreVurgu({ x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }, { renk: RENK[durum.ozel ? 'midnight' : durum.ruh], nabiz: 0.35 });
    if (k.vurgu && k.vurgu.view) k.vurgu.view.alpha = 0.75;
  }
  // a point of a container in the effect layer's space
  function gp(c, x, y) { const P = PX(); return S.katman.efekt.toLocal(c.toGlobal(new P.Point(x, y))); }

  // ===================================================================================================================
  // 4. the board's face for a spirit (marks: places, sizes, colours; hands; second planchette; split slate)
  // ===================================================================================================================
  function yuzKur(ruh, hemen) {
    const M = Z.marks(ruh), renk = RENK[ruh], dt = hemen ? 0.01 : 0.45;
    const boy = d => (ruh === 'granny' ? ({ 1: 1.2, 2: 1.16, 3: 1.12, 9: 0.84 })[d] || 1 : ruh === 'poltergeist' ? (d === '0' ? 1.34 : 1) : 1);
    const koy = (c, p, ek, tint, gorunur) => {
      c.hedef = { x: p.x, y: p.y, ek, gorunur }; c.s.tint = tint;
      if (hemen || !c.visible) { c.position.set(p.x, p.y); c.ek = ek; }
      c.visible = gorunur || c.visible; c.alpha = c.visible && !gorunur ? c.alpha : c.alpha;
    };
    const rakamRenk = acik(renk, 0.62);
    for (const d of '0123456789') koy(k.isaret[d], M[d], boy(d), rakamRenk, true);
    koy(k.isaret.yes, M.yes, 1, 0xffffff, true); koy(k.isaret.no, M.no, 1, 0xffffff, true); koy(k.isaret.seal, M.seal, 1, 0xffffff, true);
    k.aylar.forEach((c, i) => koy(c, M.moons[i] || M.moons[0], 1, ruh === 'granny' ? acik(renk, 0.25) : 0xffffff, i < M.moons.length));
    k.vedalar.forEach((c, i) => koy(c, M.goodbyes[i] || M.goodbyes[0], M.goodbyes.length > 1 ? 0.82 : 1, 0xffffff, i < M.goodbyes.length));
    // fade marks in/out and glide them to their places
    const hepsi = Object.values(k.isaret).concat(k.aylar, k.vedalar);
    for (const c of hepsi) { const h = c.hedef, x0 = c.x, y0 = c.y, e0 = c.ek, a0 = c.alpha, a1 = h.gorunur ? 1 : 0; T(dt, q => { c.position.set(lerp(x0, h.x, q), lerp(y0, h.y, q)); c.ek = lerp(e0, h.ek, q); c.alpha = lerp(a0, a1, q); }).then(() => { c.visible = h.gorunur; }); }
    k.isaret['0'].polter = ruh === 'poltergeist';
    // hands of the spirit; the twins have a second planchette; the slate splits for them
    const el = EL[ruh];
    for (const p of k.planc) { p.elL.texture = tex('hand-' + el + '-l'); p.elR.texture = tex('hand-' + el + '-r'); const hs = 122 / p.elL.texture.width; p.elL.scale.set(hs); p.elR.scale.set(hs); p.elL.tint = acik(renk, 0.25); p.elR.tint = acik(renk, 0.25); p.lens.tint = renk; }
    const iki = ruh === 'twins';
    k.planc.forEach((p, i) => { const r = M.rest[i] || M.rest[0]; p.gorunur = i === 0 || iki; if (hemen || !durum.mesgul) { p.hedefX = r.x; p.hedefY = r.y; } });
    satirDiz(iki ? 2 : 1);
    k.kenar.tint = renk;
    kenarVurgu();
  }
  function satirDiz(n) {
    const sl = Z.SLATE, cx = sl.x + sl.w / 2;
    k.satirSayisi = n;
    k.satirlar.forEach((s, i) => { s.w = sl.w / n; s.cx = n === 1 ? cx : sl.x + s.w * (i + 0.5); s.view.visible = i < n; harfDiz(s, true); });
    k.bolucu.clear();
    if (n === 2) { k.bolucu.moveTo(cx, sl.y + 14).lineTo(cx, sl.y + sl.h - 14).stroke({ color: 0xf4efe6, width: 4, alpha: 0.5 }); }
  }

  // ===================================================================================================================
  // 5. chalk on the slate
  // ===================================================================================================================
  const HARF_H = 84;
  function harfSp(ch) {
    const ad = ch === '.' ? 'chalk-dot' : ch === '×' ? 'chalk-x' : 'chalk-' + ch, s = spr(ad, 0.5, 1);
    const h = ch === '.' ? 16 : ch === '×' ? HARF_H * 0.55 : HARF_H; s.scale.set(h / s.texture.height); s.ch = ch; s.gen = ch === '.' ? 22 : s.texture.width * s.scale.x * 0.9;
    return s;
  }
  function harfDiz(sat, hemen) {
    const sl = Z.SLATE, taban = sl.y + sl.h / 2 + HARF_H / 2 - 2;
    const ek = sat.ek ? sat.ek.gen + 18 : 0;
    const top = sat.harfler.reduce((a, s) => a + s.gen, 0) + ek, sig = Math.min(1, (sat.w - 40) / Math.max(1, top));
    let x = sat.cx - top * sig / 2;
    for (const s of sat.harfler) {
      const hx = x + s.gen * sig / 2, hy = s.ch === '.' ? taban - 2 : taban; x += s.gen * sig;
      s.hedef = { x: hx, y: hy, k: sig };
      if (hemen || s.yeni) { s.position.set(hx, hy); }
      else { const x0 = s.x; T(0.14, q => { s.x = lerp(x0, hx, q); }); s.y = hy; }
    }
    if (sat.ek) { const e = sat.ek; e.position.set(x + 18 * sig + e.gen * sig / 2, taban - 8); e.scale.set(e.taban * sig); }
  }
  // write the difference between the old and the new text: rubbed-out marks go, new marks are written one by one
  async function yaz(t, yeni, altin) {
    const sat = k.satirlar[t] || k.satirlar[0];
    const eski = sat.metin; let ortak = 0; while (ortak < eski.length && ortak < yeni.length && eski[ortak] === yeni[ortak]) ortak++;
    const sil = sat.harfler.splice(ortak);
    for (const s of sil) silHarf(s);
    sat.metin = yeni.slice(0, ortak);
    for (let i = ortak; i < yeni.length; i++) {
      const s = harfSp(yeni[i]); s.yeni = true; s.tint = altin ? 0xffe08a : 0xf4efe6; sat.view.addChild(s); sat.harfler.push(s); sat.metin += yeni[i];
      harfDiz(sat); s.yeni = false;
      const sx = s.scale.x * (s.hedef ? s.hedef.k : 1), sy = s.scale.y * (s.hedef ? s.hedef.k : 1); s.alpha = 0;
      T(0.13, q => { s.alpha = q; s.scale.set(sx * lerp(0.35, 1, q), sy); });
      const g = gp(sat.view, s.x, s.y - HARF_H * 0.45);
      S.Efekt.patlat('toz', g.x, g.y, { adet: 7, renk: [0xffffff, 0xe9e2d4], olcek: [0.08, 0.18], hiz: [20, 70], omur: [0.3, 0.7], katman: S.katman.efekt });
      sfx('chalk', { vol: 0.8, semis: Math.min(6, sat.metin.length) });
      SO.sayac.yaz++;
      if (i < yeni.length - 1) await W8(0.06);
    }
    if (!sil.length) harfDiz(sat);
    else harfDiz(sat);
  }
  function silHarf(s) {
    SO.sayac.sil++;
    const g = gp(s.parent, s.x, s.y - HARF_H * 0.45);
    S.Efekt.patlat('toz', g.x, g.y, { adet: 14, renk: [0xd8402c, 0xff8a6a], olcek: [0.1, 0.24], hiz: [40, 120], omur: [0.3, 0.8], katman: S.katman.efekt });
    s.tint = 0xff6a50; const x0 = s.x, sx = s.scale.x, sy = s.scale.y;
    T(0.22, q => { s.alpha = 1 - q; s.x = x0 + 14 * q; s.scale.set(sx * (1 + 0.25 * q), sy * (1 - 0.3 * q)); }).then(() => { if (!s.destroyed) s.destroy(); });
  }
  function ekYaz(t, carpan) {
    const sat = k.satirlar[t] || k.satirlar[0];
    if (sat.ek) { sat.ek.destroy({ children: true }); sat.ek = null; }
    if (!carpan) { harfDiz(sat); return; }
    const P = PX(), c = new P.Container(); let x = 0;
    for (const ch of '×' + carpan) { const s = harfSp(ch); s.tint = 0xffd36b; s.x = x + s.gen / 2; x += s.gen * 0.95; c.addChild(s); }
    c.children.forEach(s => { s.x -= x / 2; });
    c.gen = x * 0.62; c.taban = 0.62; c.scale.set(0.62); sat.view.addChild(c); sat.ek = c; harfDiz(sat);
    c.alpha = 0; T(0.2, q => { c.alpha = q; });
  }
  function tebesirTemizle(hemen) {
    for (const sat of k.satirlar) {
      const eski = sat.harfler.splice(0); sat.metin = '';
      const e = sat.ek; sat.ek = null;
      const git = eski.concat(e ? [e] : []);
      if (hemen) git.forEach(s => s.destroy({ children: true }));
      else git.forEach(s => { const a0 = s.alpha; T(0.25, q => { s.alpha = a0 * (1 - q); }).then(() => { if (!s.destroyed) s.destroy({ children: true }); }); });
    }
    k.donus.alpha = 0;
  }

  // ===================================================================================================================
  // 6. per-frame life
  // ===================================================================================================================
  function ortamAdim(dt) {
    const t = S.saat.ambient / 1000;
    // the room drifts slowly (big, slow background motion), the light pools breathe and wander
    if (k.oda.taban) { k.oda.x = k.oda.taban.x + Math.sin(t * 0.13) * 16; k.oda.y = k.oda.taban.y + Math.sin(t * 0.09 + 1) * 7; k.odaSp.scale.y = k.odaSp.scale.x; }
    const RW = k.odaOlcu ? k.odaOlcu.w : 1280, RH = k.odaOlcu ? k.odaOlcu.h : 720;
    for (const [h, h2] of k.aplik) {
      const f = 0.85 + 0.1 * Math.sin(t * 7.1 + h.faz) + 0.06 * Math.sin(t * 12.7 + h.faz * 2);
      h.width = h.height = (h.r || 100) * 2 * f; h.alpha = 0.42 * f; h2.width = h2.height = (h2.r || 50) * 2 * (0.9 + 0.12 * Math.sin(t * 9.3 + h2.faz)); h2.alpha = 0.55;
    }
    k.pencere.width = k.pencere.height = (k.pencere.r || 100) * 2 * (1 + 0.06 * Math.sin(t * 0.6)); k.pencere.alpha = 0.28 + 0.06 * Math.sin(t * 0.6);
    for (const h of k.havuz) { h.position.set(Math.sin(t * h.hz * TAU + h.faz) * RW * 0.32, RH * (-0.05 + 0.18 * Math.sin(t * h.hz * 1.7 * TAU + h.faz * 1.3))); h.width = RW * 0.42; h.height = RH * 0.5; h.alpha = 0.13 + 0.05 * Math.sin(t * 0.8 + h.faz); }
    for (const p of k.toz) { p.position.set((p.ux - 0.5) * RW + Math.sin(t * p.hx * TAU + p.faz) * 60, (p.uy - 0.5) * RH + Math.sin(t * p.hy * TAU + p.faz * 1.3) * 40 - ((t * 9 + p.faz * 40) % 80)); const b = 0.5 + 0.5 * Math.sin(t * 1.7 + p.faz); p.alpha = 0.15 + 0.55 * b; p.scale.set(p.boy * (0.7 + 0.5 * b)); }
    // the board: the rim glow breathes in the spirit's colour, the candle light wanders over the cream, a slow sheen passes
    const renk = RENK[durum.ozel ? 'midnight' : durum.ruh];
    k.kenar.alpha = 0.42 + 0.14 * Math.sin(t * 1.6) + (st && st.parla ? st.parla : 0); k.kenar.tint = renk;
    k.tahtaIsik.forEach((h, i) => { const m = k.mumlar[i] ? k.mumlar[i].yanik : 1; h.position.set(h.taban.x + Math.sin(t * 0.37 + h.faz) * 150, h.taban.y + 60 + Math.sin(t * 0.29 + h.faz) * 190); h.alpha = (0.13 + 0.05 * Math.sin(t * 6.3 + h.faz) + 0.03 * Math.sin(t * 11 + h.faz)) * m; });
    const tp = (t % 3.6) / 3.6; k.tarama.position.set(lerp(-900, 900, tp), 0); k.tarama.rotation = 0.35; k.tarama.alpha = 0.14 * Math.sin(Math.PI * tp);
    // the marks breathe a little, each on its own phase; the active one glows; Poltergeist's 0 throbs
    for (const c of Object.values(k.isaret).concat(k.aylar, k.vedalar)) {
      const nefes = 1 + 0.018 * Math.sin(t * 1.3 + c.faz), pol = c.polter ? 0.08 * Math.max(0, Math.sin(t * 2.4)) : 0;
      c.s.scale.set(c.taban * c.ek * (nefes + pol + 0.22 * c.vurgu));
      c.g.tint = c.tur === 'no' ? 0xff4030 : c.tur === 'yes' ? 0x3cff8a : c.tur === 'goodbye' ? 0xc070ff : renk;
      c.g.width = c.s.width * 1.7; c.g.height = c.s.height * 1.7; c.g.alpha = 0.55 * c.vurgu + (c.polter ? 0.25 + 0.15 * Math.sin(t * 2.4) : 0);
      c.vurgu = Math.max(0, c.vurgu - dt / 1000 * 1.4);
    }
    // candles: flames flicker (code-driven, every frame), the halo follows
    for (const m of k.mumlar) {
      const fl = 1 + 0.08 * Math.sin(t * 13 + m.faz) + 0.05 * Math.sin(t * 23 + m.faz * 2) + (st && st.titre ? 0.12 * Math.sin(t * 40) : 0);
      m.alev.scale.set(58 / m.alev.texture.height * (0.92 + 0.08 * Math.sin(t * 9 + m.faz)) * m.yanik, 58 / m.alev.texture.height * fl * m.yanik);
      m.alev.rotation = 0.05 * Math.sin(t * 3.1 + m.faz); m.alev.tint = m.renk;
      m.hale.width = m.hale.height = 260 * (0.9 + 0.1 * fl) * (0.2 + 0.8 * m.yanik); m.hale.alpha = 0.5 * m.yanik; m.hale.tint = m.renk === 0xffffff ? 0xffb050 : m.renk;
    }
    // portraits: the spirits breathe and sway inside their frames; the chosen one is lit
    for (const c of k.portre) {
      const sec = c.ruh === durum.ruh && !durum.ozel;
      c.sec += ((sec ? 1 : 0) - c.sec) * Math.min(1, dt / 220);
      c.ruhSp.rotation = 0.03 * Math.sin(t * 0.7 + c.faz); c.ruhSp.scale.y = c.ruhSp.scale.x * (1 + 0.02 * Math.sin(t * 1.4 + c.faz));
      c.ruhSp.x = Math.sin(t * 0.5 + c.faz) * 6; c.sis.x = Math.sin(t * 0.33 + c.faz) * 24; c.sis.alpha = 0.25 + 0.15 * Math.sin(t * 0.9 + c.faz);
      c.ruhSp.tint = c.sec > 0.5 ? 0xffffff : 0x9a90a8; c.isik.alpha = 0.18 + 0.25 * c.sec + 0.06 * Math.sin(t * 1.1 + c.faz);
      c.hale.alpha = c.sec * (0.5 + 0.15 * Math.sin(t * 2 + c.faz)); c.cer.tint = c.sec > 0.5 ? 0xffffff : 0xb8a890;
      c.ad.tint = c.sec > 0.5 ? 0xffffff : 0xa89c88; c.scale.set(c.taban * (1 + 0.05 * c.sec));
    }
    // the clock: the hands move (and race to twelve at midnight), the plaque breathes green
    if (k.saatAci) {
      const A = k.saatAci;
      if (A.hedef) { A.yelkovan += (A.hedef.y - A.yelkovan) * Math.min(1, dt / 140); A.akrep += (A.hedef.a - A.akrep) * Math.min(1, dt / 140); }
      else { A.yelkovan += dt / 1000 * TAU / 40; A.akrep += dt / 1000 * TAU / 480; }
      const r = k.kadran.r, g = k.ibre; g.clear();
      g.moveTo(k.kadran.x, k.kadran.y).lineTo(k.kadran.x + Math.sin(A.akrep) * r * 0.55, k.kadran.y - Math.cos(A.akrep) * r * 0.55).stroke({ color: 0x2b1a10, width: r * 0.09, cap: 'round' });
      g.moveTo(k.kadran.x, k.kadran.y).lineTo(k.kadran.x + Math.sin(A.yelkovan) * r * 0.82, k.kadran.y - Math.cos(A.yelkovan) * r * 0.82).stroke({ color: 0x2b1a10, width: r * 0.06, cap: 'round' });
      g.circle(k.kadran.x, k.kadran.y, r * 0.07).fill(0xb8862e);
      k.saat.rotation = 0.012 * Math.sin(t * Math.PI);                // the tick sways the clock a hair
      k.plakaIsik.alpha = 0.28 + 0.14 * Math.sin(t * 1.9); k.plaka.rotation = 0.03 * Math.sin(t * 0.8);
    }
    // the planchette hovers while idle
    for (const p of k.planc) { p.yuzer = Math.sin(t * 1.6 + p.i * 2) * 3; }
  }
  function oyunAdim(dt) {
    const t = S.saat.game / 1000;
    // planchettes: follow the timeline; the hands follow with a lag (they hold it, they are not glued to it)
    for (const p of k.planc) {
      let x = p.hedefX === undefined ? p.x : p.hedefX, y = p.hedefY === undefined ? p.y : p.hedefY, egim = 0, hareket = false;
      if (st && st.tl && p.i < st.tl.tracks) { const q = Z.at(st.tl, p.i, st.s); x = q.x; y = q.y; hareket = q.moving; if (q.dx !== undefined) egim = clamp(q.dx / 900, -1, 1) * 0.16 * Math.sin(Math.PI * q.u); }
      else { x = lerp(p.x, x, Math.min(1, dt / 160)); y = lerp(p.y, y, Math.min(1, dt / 160)); }
      p.x = x; p.y = y; p.egim += (egim - p.egim) * Math.min(1, dt / 90);
      const vy = p.yuzer || 0;
      p.view.position.set(x, y + vy); p.view.rotation = p.egim; p.view.visible = p.gorunur; p.view.alpha += ((p.gorunur ? 1 : 0) - p.view.alpha) * Math.min(1, dt / 200);
      p.lens.alpha = Math.max(0, p.lens.alpha - dt / 1000 * 2);
      const lag = Math.min(1, dt / (hareket ? 85 : 140));
      p.hx += (x - p.hx) * lag; p.hy += (y - p.hy) * lag;
      const elGor = p.gorunur && !durum.ozel;
      p.elL.visible = p.elR.visible = elGor;
      p.elL.position.set(p.hx - 64, p.hy + 52 + vy + Math.sin(t * 2.1 + p.i) * 2); p.elR.position.set(p.hx + 64, p.hy + 52 + vy + Math.sin(t * 2.3 + p.i + 1) * 2);
      p.elL.rotation = -0.22 + p.egim * 0.6 + 0.03 * Math.sin(t * 1.7); p.elR.rotation = 0.22 + p.egim * 0.6 - 0.03 * Math.sin(t * 1.9);
    }
    // zoom toward the board while a sitting runs (4 %)
    const zHedef = durum.mesgul ? 0.04 : 0; durum.zoom += (zHedef - durum.zoom) * Math.min(1, dt / 400);
    if (k.tahtaTaban) { const s = k.tahtaTaban.s * (1 + durum.zoom) * (st && st.flip !== undefined ? 1 : 1); k.tahtaK.scale.set(s * (st && st.flipX !== undefined ? st.flipX : 1), s); }
  }
  function yasamKur() {
    // now and then a bat crosses the window, a candle gutters, a portrait's spirit stirs
    S.Efekt.ortam.yasam({ aralik: [5, 11], ilk: 3, olaylar: [
      { agirlik: 3, yap: () => { SO.sayac.yasam++; const G = S.yerlesim.gorunen, y = G.y + G.h * rnd(0.08, 0.25), sag = Math.random() < 0.5;
        return S.Efekt.ortam.ucus('yarasa', { from: { x: sag ? G.x + G.w + 60 : G.x - 60, y }, to: { x: sag ? G.x - 60 : G.x + G.w + 60, y: y + rnd(-60, 60) }, sure: rnd(3.5, 5.5), dalga: [18, 0.7], olcek: rnd(0.35, 0.55), katman: S.katman.arka }); } },
      { agirlik: 2, yap: () => { SO.sayac.yasam++; const c = k.portre[Math.floor(Math.random() * 3)]; const s0 = c.ruhSp.scale.x; return TA(0.9, q => { c.ruhSp.scale.set(s0 * (1 + 0.06 * Math.sin(Math.PI * q)), c.ruhSp.scale.y); c.isik.alpha += 0.02; }); } },
      { agirlik: 1, yap: () => { SO.sayac.yasam++; if (durum.mesgul) return; const m = k.mumlar[Math.floor(Math.random() * 2)]; return TA(0.6, q => { m.yanik = 1 - 0.45 * Math.sin(Math.PI * q); }).then(() => { m.yanik = 1; }); } },
    ] });
    // floor mist in front of the wall
    k.sis = S.Efekt.ortam.sis({ y: 0.8, yukseklik: 0.4, hiz: 26, alfa: 0.32, renk: 0xb9a0ff, kat: 2, katman: S.katman.arka });
  }

  // ===================================================================================================================
  // 7. taps on the stage: a portrait = the spirit choice; the plaque = the Midnight Sitting
  // ===================================================================================================================
  function dokunusDinle() {
    if (typeof root.addEventListener !== 'function') return;
    const kontrol = e => e.target && e.target.closest && e.target.closest('button, [data-ui^="bar"], [role="dialog"], input, [data-ui="intro"], [data-ui-page]');
    let bas = null;
    root.addEventListener('pointerdown', e => { bas = kontrol(e) ? null : { x: e.clientX, y: e.clientY }; });
    root.addEventListener('pointerup', e => {
      if (!bas || Math.hypot(e.clientX - bas.x, e.clientY - bas.y) > 14) { bas = null; return; } bas = null;
      if (durum.mesgul || !S.app) return;
      const KS = root.Kabuk && root.Kabuk.son; if (!KS) return;
      const d = KS.durum ? KS.durum() : {}; if (d.busy || (d.acik && d.acik.length) || d.faz !== 'oyun') return;
      const c = S.app.canvas, r = c.getBoundingClientRect(), gx = (e.clientX - r.left) * S.app.screen.width / r.width, gy = (e.clientY - r.top) * S.app.screen.height / r.height;
      const icinde = o => { const b = o.getBounds(); return gx >= b.x && gx <= b.x + b.width && gy >= b.y && gy <= b.y + b.height; };
      for (const p of k.portre) if (icinde(p.cer)) { if (KS.secim) KS.secim(p.i); else KS.eylem('secim', { i: String(p.i) }); return; }
      if (k.plaka.visible && (icinde(k.plakaSp) || icinde(k.saatSp))) { sfx('select', { vol: 0.6 }); KS.ozellik('midnight'); }
    });
  }

  // ===================================================================================================================
  // 8. the round
  // ===================================================================================================================
  const KIND_SES = { digit: 'land', moon: 'moon', yes: 'land', no: 'land', seal: 'land', goodbye: 'land' };
  function isaretOf(mark, p) {
    if (mark === '.') return k.aylar.filter(c => c.visible).reduce((b, c) => (Math.hypot(c.x - p.x, c.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? c : b), k.aylar[0]);
    if (mark === 'goodbye') return k.vedalar.filter(c => c.visible).reduce((b, c) => (Math.hypot(c.x - p.x, c.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? c : b), k.vedalar[0]);
    return k.isaret[mark];
  }
  async function etki(f, hooks) {
    SO.sayac.olay[f.kind] = (SO.sayac.olay[f.kind] || 0) + 1;
    const p = k.planc[f.at] || k.planc[0];
    if (f.kind === 'probe') {
      SO.sayac.titreme++; st.titre = true;
      sfx('tremble', { vol: 0.7 }); if (k.madam.durum !== 'trance') k.madam.tepki('trance');
      W8(0.75).then(() => { if (st) st.titre = false; });
      return;
    }
    if (f.kind === 'land') {
      const c = isaretOf(f.mark, p); if (c) { c.vurgu = 1; }
      p.lens.alpha = 0.85; SO.sayac.kayma++;
      sfx(f.mark === '.' ? 'moon' : 'land', { vol: 0.8, semis: f.mark >= '0' && f.mark <= '9' ? (+f.mark) * 0.3 : 0 });
      return;
    }
    if (f.kind === 'write') { await yaz(f.at, f.text); return toplamBildir(f, hooks); }
    if (f.kind === 'rub') { SO.sayac.sil++; sfx('rub'); k.madam.tepki('tsk'); await yaz(f.at, f.text); return toplamBildir(f, hooks); }
    if (f.kind === 'yes') {
      SO.sayac.evet++; sfx('yes');
      const c = k.isaret.yes, g = gp(c, 0, 0); S.Efekt.patlat('isilti', g.x, g.y, { adet: 16, renk: [0x3cff8a, 0xffffff], katman: S.katman.efekt });
      ekYaz(f.at, (st.carpan[f.at] = 2)); return toplamBildir(f, hooks);
    }
    if (f.kind === 'seal') {
      SO.sayac.muhur++; sfx('seal'); k.madam.tepki('startled');
      const g = gp(k.tahtaK, 0, 0);
      const ray = S.Efekt.isinlar(g.x, g.y, { adet: 14, yaricap: 700, renk: 0xffd36b, alfa: 0.35, katman: S.katman.efekt });
      // the board flips over (0.8 s): it turns edge-on, the gold flash, it comes back with the answer x10
      await T(0.3, q => { st.flipX = 1 - 1.95 * q; }, S.ease.inOut);
      st.flipX = -0.95; S.Efekt.sarsinti(8, 0.35);
      await T(0.35, q => { st.flipX = lerp(-0.95, 1, q); }, S.ease.out);
      st.flipX = undefined; if (ray && ray.kapat) ray.kapat(0.6);
      ekYaz(f.at, (st.carpan[f.at] = (st.carpan[f.at] || 1) * 10)); return toplamBildir(f, hooks);
    }
    if (f.kind === 'goodbye') {
      SO.sayac.veda++; sfx('goodbye');
      for (const m of k.mumlar) { const y0 = m.yanik; T(0.3, q => { m.yanik = lerp(y0, 0.12, q); }); const g = gp(m, 0, -118); S.Efekt.patlat('duman', g.x, g.y, { adet: 6, katman: S.katman.efekt }); }
      return;
    }
  }
  function toplamBildir(f, hooks) {
    st.x[f.at] = f.x;
    const top = Math.max(...st.x);
    if (top !== st.toplam) { st.toplam = top; hooks.win({ total: top }); }
    if (f.x >= (root.Motor ? root.Motor.WINCAP : 1e6) && !st.tavan) { st.tavan = true; hooks.wincap({ win: f.x }); }
  }

  async function oynat(round, hooks, ctx) {
    const E = root.Motor, mod = round.mode || (ctx && ctx.mode) || 'granny', M = (E && E.MODES && E.MODES[mod]) || {};
    const ev = round.events || [];
    const ozel = !!M.ozel, ruh = ozel ? durum.ruh : mod;
    if (!ozel && ruh !== durum.ruh) { durum.ruh = ruh; yuzKur(ruh, true); }
    st = { tl: null, s: 0, x: [0, 0], carpan: [1, 1], toplam: 0, tavan: false, slam: false, maliyet: M.cost || 1, mod, ozel, flipX: undefined, parla: 0, titre: false };
    durum.mesgul = true; SO.sayac.tur++; S.saat.skip(false); S.saat.slam(false);
    try {
      // a fresh slate: last round's chalk and stamps fade, the candles relight
      tebesirTemizle(false);
      for (const d of k.damgalar.children.slice()) { T(0.3, q => { d.alpha = 1 - q; }).then(() => { if (!d.destroyed) d.destroy({ children: true }); }); }
      for (const m of k.mumlar) { const y0 = m.yanik; T(0.25, q => { m.yanik = lerp(y0, 1, q); }); }
      hooks.spinStart({ first: true, free: false });
      if (ozel) { await gece(true); hooks.ozelTur({ kind: mod, ad: M.label || 'Midnight Sitting' }); }
      sfx('ask'); k.madam.tepki('trance');
      for (const m of k.mumlar) { const g = gp(m, 0, -118); S.Efekt.patlat('koz', g.x, g.y, { adet: 5, katman: S.katman.efekt }); }
      const tl = Z.build({ id: round.id || 0, events: ev }, ozel ? 'midnight' : mod, 1);
      st.tl = tl; SO.son = { total: tl.total, near: tl.near, drifts: tl.drifts };
      // play the timeline on the game clock: effects fire as their moment passes (in order, each awaited before the next)
      let i = 0, kaymaSes = -1;
      const fx = tl.fx;
      await new Promise((res, rej) => {
        let calisan = Promise.resolve();
        const dur = S.every(dt => {
          st.s += dt / 1000;
          for (const m of tl.moves) { if (m.kind !== 'wobble' && m.t0 <= st.s && m.t0 > kaymaSes && m.t1 - m.t0 > 0.12) { kaymaSes = m.t0; sfx('slide', { vol: 0.55, hiz: 1 / Math.max(0.3, m.t1 - m.t0) }); } }
          while (i < fx.length && fx[i].t <= st.s) { const f = fx[i++]; calisan = calisan.then(() => etki(f, hooks)); }
          if (st.s >= tl.total && i >= fx.length) { dur(); calisan.then(res, rej); }
        }, { ambient: false });
      });
      // the payoff
      const win = (ev.find(e => e.type === 'finalWin') || {}).win || 0;
      hooks.spinEnd({ win, total: win });
      await odul(win);
      if (k.madam.durum === 'trance') k.madam.birak();
      await hooks.final({ win });
      if (ozel) { hooks.ozelTurBitti({ kind: mod }); }
    } finally {
      durum.mesgul = false; S.saat.skip(false); S.saat.slam(false);
      if (st) { st.tl = null; st.flipX = undefined; }
      if (ozel) await gece(false);
      for (const [i, p] of k.planc.entries()) { const r = Z.marks(durum.ruh).rest[i] || Z.marks(durum.ruh).rest[0]; p.hedefX = r.x; p.hedefY = r.y; }
    }
  }

  // the answer is paid: below the bet a grey "returns", at or over the bet Madame stamps it (gold from x10)
  async function odul(win) {
    const kat = win / 100 / (st.maliyet || 1);
    if (win <= 0) { k.madam.tepki('tsk'); for (const sat of k.satirlar) for (const h of sat.harfler) h.tint = 0x9a948a; return; }
    if (kat < 1) {
      const v = win / 100; k.donus.text = 'returns ×' + fmt(v); k.donus.alpha = 0; T(0.25, q => { k.donus.alpha = q; });
      sfx('return_small'); return;
    }
    SO.sayac.damga++;
    const altin = kat >= 10;
    const vur = new Promise(res => { k.damgaBekle = res; });
    k.madam.tepki('stamp');
    await Promise.race([vur, W8(0.6)]); k.damgaBekle = null;
    // the stamp flies from her hand to the slate's corner and slams
    const P = PX(), d = new P.Container(), im = spr(altin ? 'stamp-gold' : 'stamp-red'), sc = 210 / im.texture.width;
    im.scale.set(sc); d.addChild(im);
    const val = S.Efekt.sayi(ATLAS, { yukseklik: 54, hizala: 0.5 });
    val.kur('×' + fmt(win / 100)); val.view.y = -2; if (val.view.width > 150) val.view.scale.set(150 / val.view.width); d.addChild(val.view);
    d.position.set(Z.SLATE.x + Z.SLATE.w - 60, Z.SLATE.y + Z.SLATE.h + 40); d.rotation = -0.18;
    k.damgalar.addChild(d);
    d.alpha = 0; d.scale.set(1.7);
    const g = gp(k.damgalar, d.x, d.y);
    sfx(altin ? 'stamp_gold' : 'stamp', { vol: 1 });
    await T(0.14, q => { d.alpha = q; d.scale.set(lerp(1.7, 0.94, q)); }, S.ease.quadIn);
    S.Efekt.sarsinti(altin ? 12 : 6, 0.32); S.Efekt.sokHalkasi(g.x, g.y, { yaricap: altin ? 260 : 160, renk: altin ? 0xffd36b : 0xff6a4a, sure: 0.45 });
    S.Efekt.patlat(altin ? 'isilti' : 'kivilcim', g.x, g.y, { adet: altin ? 34 : 16, renk: altin ? [0xffe08a, 0xffffff] : [0xff8a6a, 0xffd0a0], katman: S.katman.efekt });
    T(0.16, q => { d.scale.set(lerp(0.94, 1, q)); });
    for (const sat of k.satirlar) for (const h of sat.harfler) h.tint = altin ? 0xffe08a : 0xffd0b0;
    if (altin) { st.parla = 0.25; const ray = S.Efekt.isinlar(gp(k.tahtaK, 0, Z.SLATE.y + Z.SLATE.h / 2).x, gp(k.tahtaK, 0, Z.SLATE.y + Z.SLATE.h / 2).y, { adet: 16, yaricap: 520, renk: 0xffe0a0, alfa: 0.3, katman: S.katman.efekt }); W8(1.2).then(() => { if (ray && ray.kapat) ray.kapat(0.5); if (st) st.parla = 0; }); }
    await W8(0.3);
  }
  function fmt(v) { return Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }

  // the Midnight Sitting: the clock races to twelve and glows, the candles turn green, the NO is crossed out, the hands withdraw
  async function gece(ac) {
    durum.ozel = ac;
    if (ac) {
      SO.sayac.gece++;
      sfx('midnight');
      const A = k.saatAci; A.hedef = { y: Math.ceil(A.yelkovan / TAU + 0.5) * TAU, a: Math.ceil(A.akrep / TAU + 0.5) * TAU };
      TA(0.4, q => { k.saatIsik.alpha = 0.7 * q; });
      for (const m of k.mumlar) m.renk = 0x7dffa0;
      k.civi.alpha = 1; k.civi.scale.set(1.25 * (k.isaret.no.s.texture.height / k.civi.texture.height) * k.isaret.no.taban);
      S.Efekt.gecis.renk && S.Efekt.gecis.renk(0x2a6a48, { guc: 0.35, sure: 0.5, vinyet: 0.5 });
      kenarVurgu();
      if (!S.saat.skipping) await W8(0.9);
    } else {
      const A = k.saatAci; A.hedef = null;
      TA(0.6, q => { k.saatIsik.alpha = 0.7 * (1 - q); });
      for (const m of k.mumlar) m.renk = 0xffffff;
      k.civi.alpha = 0;
      try { S.Efekt.renkKatmani().sifirla(0.6); } catch (e) { /* none */ }
      kenarVurgu();
    }
  }

  // ---- what the shell tells the stage ----
  const sesKes = () => { try { if (root.Ses && root.Ses.dur) root.Ses.dur('tremble', 0.08); } catch (e) { /* no sound */ } };   // the anticipation stops with a slam/skip
  function slam() { if (!st || st.slam || !durum.mesgul) return; st.slam = true; sesKes(); S.saat.slam(true); }
  function skip() { if (!st || !durum.mesgul) return; sesKes(); S.saat.skip(true); }
  function hiz(carpanK, durumNo, quick) { durum.turbo = durumNo | 0; S.saat.setSpeed(HIZ * (durum.turbo === 2 ? 3.6 : durum.turbo === 1 ? 2.2 : quick ? 1.5 : 1)); }
  function bosta(d) { if ((d === 'bosta' || d === undefined) && k.madam && k.madam.durum === 'trance') k.madam.birak(); }
  // the player picked a spirit: the board's face changes, the hands change, the portrait lights up
  function secim(mod) {
    if (!RUHLAR.includes(mod)) return;
    SO.sayac.secim++;
    const eski = durum.ruh; durum.ruh = mod;
    if (!SO.hazir) return;
    yuzKur(mod, false);
    if (eski !== mod) {
      sfx('select', { vol: 0.8, semis: RUHLAR.indexOf(mod) * 2 });
      const c = k.portre[RUHLAR.indexOf(mod)], g = gp(c, 0, 0);
      S.Efekt.patlat('isilti', g.x, g.y, { adet: 14, renk: [RENK[mod], 0xffffff], katman: S.katman.efekt });
      for (const p of k.planc) if (p.gorunur) { const q = gp(k.plancK, p.x, p.y); S.Efekt.patlat('duman', q.x, q.y, { adet: 6, renk: [RENK[mod], 0xffffff], katman: S.katman.efekt }); }
    }
  }
  // the board, the slate and Madame in CSS px (tests compare them with the free area and the bar)
  function kutu() {
    const Y = S.yerlesim; if (!Y || !S.app || !k.tahta) return null;
    const cv = S.app.canvas, cr = cv.getBoundingClientRect(), host = document.querySelector('[data-ui="root"]'), hr = host ? host.getBoundingClientRect() : cr;
    const kx = cv.clientWidth / S.app.screen.width, ky = cv.clientHeight / S.app.screen.height, dx = cr.left - hr.left, dy = cr.top - hr.top;
    const c = b => ({ x: b.x * kx + dx, y: b.y * ky + dy, w: b.width * kx, h: b.height * ky });
    return { tahta: c(k.tahta.getBounds()), madam: c(k.madam.view.getBounds()), komp: c(k.komp.getBounds()), plaka: c(k.plakaSp.getBounds()), portre: k.portre.map(p => c(p.cer.getBounds())), pencere: [cv.clientWidth, cv.clientHeight] };
  }
  function logoAc() { }

  Object.assign(SO, { yukle, yerlestir, oynat, slam, skip, hiz, bosta, secim, kutu, logoAc, gece, MADAM, RENK });
  Object.defineProperties(SO, { durum: { get: () => durum }, k: { get: () => k }, st: { get: () => st } });
  root.SahneOyun = SO;
})(typeof window !== 'undefined' ? window : globalThis);
